import { createHash, sign } from 'node:crypto';

const lessonNames = new Map([
  ['piano-lessons-booking', 'Piano lesson'],
  ['music-theory-booking', 'Music theory lesson'],
  ['academic-reading-writing-booking', 'Academic reading or writing lesson'],
]);
const tokenUrl = 'https://oauth2.googleapis.com/token';
const timeZone = 'Europe/Sofia';
const emptyResponse = () => new Response(null, { status: 204 });

async function calendarToken() {
  let assertion;
  try {
    const key = JSON.parse(process.env.BOOKING_GOOGLE_SERVICE_ACCOUNT_JSON || '');
    if (key.type !== 'service_account' || !key.client_email || !key.private_key) {
      throw new Error('Invalid service account key');
    }

    const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url');
    const issued = Math.floor(Date.now() / 1000);
    const claims = {
      iss: key.client_email,
      scope: 'https://www.googleapis.com/auth/calendar.events',
      aud: tokenUrl,
      iat: issued,
      exp: issued + 300,
    };
    const header = { alg: 'RS256', typ: 'JWT', kid: key.private_key_id };
    const unsigned = encode(header) + '.' + encode(claims);
    assertion = unsigned + '.' + sign('RSA-SHA256', Buffer.from(unsigned), key.private_key).toString('base64url');
  } catch {
    throw new Error('Booking service account credentials are missing or invalid');
  }

  const response = await fetch(tokenUrl, {
    method: 'POST',
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }),
    signal: AbortSignal.timeout(3500),
  });
  if (!response.ok) throw new Error(`Booking Google authentication failed (HTTP ${response.status})`);
  const { access_token: token } = await response.json();
  if (!token) throw new Error('Google did not return a booking access token');
  return token;
}

export default async function handleBooking(request) {
  const { payload } = await request.json();
  const data = payload?.data;
  const title = lessonNames.get(payload?.form_name || data?.['form-name']);
  const date = /^(\d{4}-\d{2}-\d{2}) at ((?:0[89]|1[0-3])):00 \(Sofia time\)$/.exec(data?.['requested-time'] || '');
  if (!title || !date || !payload?.id) return emptyResponse();

  const midnight = new Date(date[1] + 'T00:00:00Z');
  if (Number.isNaN(midnight.getTime()) || midnight.toISOString().slice(0, 10) !== date[1] ||
      ![3, 4, 5].includes(midnight.getUTCDay())) return emptyResponse();

  const calendarId = process.env.BOOKING_GOOGLE_CALENDAR_ID;
  if (!calendarId) throw new Error('Booking Calendar ID is missing');
  const endHour = String(Number(date[2]) + 1).padStart(2, '0');
  const event = {
    id: 'netlify' + createHash('sha256').update(String(payload.id)).digest('hex'),
    summary: title + ' — pending',
    description: 'Booking request. See the Netlify notification in ABV Mail for the details.',
    start: { dateTime: `${date[1]}T${date[2]}:00:00`, timeZone },
    end: { dateTime: `${date[1]}T${endHour}:00:00`, timeZone },
    reminders: { useDefault: true },
  };

  const token = await calendarToken();
  const response = await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events`,
    {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: JSON.stringify(event),
      signal: AbortSignal.timeout(3500),
    },
  );
  if (!response.ok && response.status !== 409) {
    throw new Error(`Booking calendar event creation failed (HTTP ${response.status})`);
  }

  return emptyResponse();
}
