import { createHash } from 'node:crypto';
import { getStore } from '@netlify/blobs';
import { calendarToken } from '../lib/google-bookings.mjs';

const timeZone = 'Europe/Sofia';
const dayMs = 86_400_000;
const weekMs = 7 * dayMs;
const clock = new Intl.DateTimeFormat('sv-SE', {
  timeZone, dateStyle: 'short', timeStyle: 'short',
});
const lessons = new Map([
  ['piano-lessons-booking', 'Piano lesson'],
  ['music-theory-booking', 'Music theory lesson'],
  ['academic-reading-writing-booking', 'Academic reading or writing lesson'],
  ['academic-writing-seminars-booking', 'Academic writing seminar'],
]);

const json = (body, status = 200) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

function dayValue(date) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return NaN;
  const value = Date.parse(date + 'T00:00:00Z');
  return Number.isFinite(value) && new Date(value).toISOString().slice(0, 10) === date ? value : NaN;
}

function localTime(date, hour) {
  const local = date + 'T' + String(hour).padStart(2, '0') + ':00';
  const nominal = Date.parse(local + 'Z');
  if (!Number.isFinite(nominal)) return NaN;
  const displayed = Date.parse(clock.format(nominal).replace(' ', 'T') + 'Z');
  return nominal - (displayed - nominal);
}

function interval(date, hour, duration) {
  return { start: localTime(date, hour), end: localTime(date, hour + duration) };
}

function overlaps(slot, events) {
  return events.some(event => slot.start < event.end && event.start < slot.end);
}

async function eventsIn(url, headers, { start, end }) {
  const query = new URLSearchParams({
    timeMin: new Date(start).toISOString(),
    timeMax: new Date(end).toISOString(),
    singleEvents: 'true',
    fields: 'nextPageToken,items(id,start,end,status,transparency)',
  });
  const busy = [];
  do {
    const response = await fetch(url + '?' + query, { headers, signal: AbortSignal.timeout(3500) });
    if (!response.ok) throw new Error('Booking Calendar could not be read');
    const page = await response.json();
    for (const event of page.items ?? []) {
      if (event.status === 'cancelled' || event.transparency === 'transparent') continue;
      const start = event.start?.dateTime ? Date.parse(event.start.dateTime) : localTime(event.start?.date, 0);
      const end = event.end?.dateTime ? Date.parse(event.end.dateTime) : localTime(event.end?.date, 0);
      if (Number.isFinite(start) && Number.isFinite(end)) busy.push({ id: event.id, start, end });
    }
    if (!page.nextPageToken) break;
    query.set('pageToken', page.nextPageToken);
  } while (true);
  return busy;
}

async function acquireSlot(key) {
  const store = getStore({ name: 'lesson-slot-locks', consistency: 'strong' });
  const prior = await store.getWithMetadata(key, { type: 'json' });
  if (prior?.data > Date.now()) return false;
  const options = prior ? { onlyIfMatch: prior.etag } : { onlyIfNew: true };
  const lease = Date.now() + 60_000;
  return (await store.setJSON(key, lease, options)).modified;
}

export default async function bookingAvailability(request) {
  if (!['GET', 'POST'].includes(request.method)) return json({ error: 'method' }, 405);
  const target = new URL(request.url);
  const now = Date.now();
  const today = dayValue(clock.format(now).slice(0, 10));
  let booking;
  let monday;
  if (request.method === 'GET') {
    monday = dayValue(target.searchParams.get('week') ?? '');
    if (new Date(monday).getUTCDay() !== 1 || monday < today - weekMs || monday > today + 53 * weekMs) {
      return json({ error: 'invalid-week' }, 400);
    }
  } else {
    if (request.headers.get('origin') !== target.origin ||
        !request.headers.get('content-type')?.startsWith('application/json')) {
      return json({ error: 'invalid-origin' }, 403);
    }
    const raw = await request.text();
    if (raw.length > 10_000) return json({ error: 'invalid-request' }, 400);
    let fields;
    try { fields = JSON.parse(raw); } catch { return json({ error: 'invalid-request' }, 400); }
    const { slot, form, requestId, name, contact, message, lesson, format, honeypot } = fields ?? {};
    const match = /^(\d{4}-\d{2}-\d{2})T(0[89]|1[0-3]|17):00$/.exec(slot ?? '');
    const weekday = match && new Date(dayValue(match[1])).getUTCDay();
    const seminar = form === 'academic-writing-seminars-booking';
    const hour = Number(match?.[2]);
    if (typeof slot !== 'string' || !match || !lessons.has(form) || honeypot ||
        ![3, 4, 5].includes(weekday) ||
        (seminar ? hour !== 17 || weekday === 3 : hour > 13) ||
        typeof requestId !== 'string' || !/^[0-9a-f-]{36}$/.test(requestId) ||
        typeof name !== 'string' || !name.trim() || name.length > 160 ||
        typeof contact !== 'string' || contact.length > 200 ||
        !(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact) || /^\+?[\d ().-]{7,30}$/.test(contact)) ||
        typeof message !== 'string' || message.length > 4000 ||
        typeof lesson !== 'string' || lesson.length > 160 ||
        typeof format !== 'string' || format.length > 80) {
      return json({ error: 'invalid-request' }, 400);
    }
    const date = match[1];
    const duration = seminar ? 2 : 1;
    const time = interval(date, hour, duration);
    if (time.start <= now || time.start > today + 53 * weekMs) return json({ error: 'invalid-time' }, 400);
    const id = createHash('sha256').update(slot + ':' + requestId).digest('hex');
    booking = { id, slot, date, hour, duration, time, title: lessons.get(form), name, contact, message, lesson, format };
  }

  try {
    const calendarId = process.env.BOOKING_GOOGLE_CALENDAR_ID;
    if (!calendarId) throw new Error('Booking Calendar is not configured');
    const url = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events`;
    const headers = { Authorization: 'Bearer ' + await calendarToken(), 'Content-Type': 'application/json' };

    if (!booking) {
      const first = new Date(monday).toISOString().slice(0, 10);
      const last = new Date(monday + weekMs).toISOString().slice(0, 10);
      const events = await eventsIn(url, headers, { start: localTime(first, 0), end: localTime(last, 0) });
      const booked = [];
      for (const weekday of [2, 3, 4]) {
        const date = new Date(monday + weekday * dayMs).toISOString().slice(0, 10);
        for (const hour of weekday === 2 ? [8, 9, 10, 11, 12, 13] : [8, 9, 10, 11, 12, 13, 17]) {
          if (overlaps(interval(date, hour, hour === 17 ? 2 : 1), events)) {
            booked.push(date + 'T' + String(hour).padStart(2, '0') + ':00');
          }
        }
      }
      return json({ booked });
    }

    const slotEvents = await eventsIn(url, headers, booking.time);
    if (slotEvents.some(event => event.id === booking.id)) return json({ reservation: booking.id });
    if (overlaps(booking.time, slotEvents)) return json({ error: 'occupied' }, 409);
    if (!await acquireSlot(booking.slot)) return json({ error: 'occupied' }, 409);

    // Check once more after acquiring the lock for concurrent calendar edits.
    if (overlaps(booking.time, await eventsIn(url, headers, booking.time))) {
      return json({ error: 'occupied' }, 409);
    }

    const event = {
      id: booking.id,
      summary: booking.title + ' — pending',
      description: [booking.lesson, booking.name, booking.contact, booking.format, booking.message].filter(Boolean).join('\n'),
      start: { dateTime: new Date(booking.time.start).toISOString(), timeZone },
      end: { dateTime: new Date(booking.time.end).toISOString(), timeZone },
      transparency: 'opaque',
      visibility: 'private',
      reminders: { useDefault: true },
    };
    const response = await fetch(url, {
      method: 'POST', headers, body: JSON.stringify(event), signal: AbortSignal.timeout(3500),
    });
    if (!response.ok) throw new Error('Booking Calendar could not save the reservation');
    return json({ reservation: booking.id }, 201);
  } catch (error) {
    console.error(error.message);
    return json({ error: 'unavailable' }, 503);
  }
}
