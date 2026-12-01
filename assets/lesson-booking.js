const booking = document.querySelector('.lesson-booking');
const lesson = document.querySelector('#lesson-booking-subject');
const request = document.querySelector('#lesson-request');
const emailLink = booking.querySelector('a[href^="mailto:"]');
const kind = booking.dataset.bookingKind;
const availability = booking.querySelector('.lesson-availability');
const weekGrid = availability?.querySelector('.lesson-week-grid');
const weekLabel = availability?.querySelector('.lesson-week-label');
const slotStatus = availability?.querySelector('.lesson-slot-status');
const previousWeek = availability?.querySelector('[data-week-step="-1"]');
const contactInput = request.elements.contact;
const seminarTimes = [...request.querySelectorAll('[name="seminar-time"]')];
const bookedSlots = new Set(JSON.parse(availability?.dataset.bookedSlots ?? '[]'));
const sofiaClock = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Sofia', year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});
const dayLabel = new Intl.DateTimeFormat('en-GB', {
  weekday: 'long', day: 'numeric', month: 'short', timeZone: 'UTC',
});
const dateLabel = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
});
const hourSlots = Array.from({ length: 6 }, (_, index) => index + 8);
let weekOffset = 0;
let selectedSlot;

function sofiaNow() {
  const parts = Object.fromEntries(sofiaClock.formatToParts().map(({ type, value }) => [type, value]));
  return { date: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute}` };
}

function shiftDays(date, days) {
  const shifted = new Date(date);
  shifted.setUTCDate(shifted.getUTCDate() + days);
  return shifted;
}

function renderWeek() {
  const now = sofiaNow();
  const today = new Date(now.date + 'T00:00:00Z');
  const daysSinceMonday = (today.getUTCDay() + 6) % 7;
  const monday = shiftDays(today, weekOffset * 7 - daysSinceMonday);

  previousWeek.disabled = weekOffset === 0;
  weekLabel.textContent = dateLabel.formatRange(monday, shiftDays(monday, 6));
  weekGrid.replaceChildren();

  for (const weekday of [2, 3, 4]) {
    const date = shiftDays(monday, weekday);
    const dateKey = date.toISOString().slice(0, 10);
    const column = document.createElement('section');
    const heading = document.createElement('h3');
    heading.textContent = dayLabel.format(date);
    column.append(heading);
    for (const hour of hourSlots) {
      const time = String(hour).padStart(2, '0') + ':00';
      const key = `${dateKey}T${time}`;
      const state = bookedSlots.has(key) ? 'Booked' : key <= `${now.date}T${now.time}` ? 'Past' : 'Free';
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'lesson-slot';
      button.dataset.state = state.toLowerCase();
      button.disabled = state !== 'Free';
      button.setAttribute('aria-pressed', String(selectedSlot?.key === key));
      button.setAttribute('aria-label', `${heading.textContent}, ${time}, ${state}`);
      button.textContent = `${time} · ${state}`;
      button.addEventListener('click', () => {
        weekGrid.querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed', 'false');
        button.setAttribute('aria-pressed', 'true');
        selectedSlot = { key, date: dateKey, time };
        slotStatus.textContent = `Selected: ${dateLabel.format(date)} at ${time} (Sofia time).`;
      });
      column.append(button);
    }
    weekGrid.append(column);
  }
}

for (const button of document.querySelectorAll('[data-book-lesson]')) {
  button.addEventListener('click', () => {
    const heading = button.closest('.lesson-subheading');
    const title = button.dataset.lessonSubject ?? heading?.dataset.lessonSubject
      ?? heading.querySelector('.lesson-heading-button').textContent.trim();
    lesson.textContent = kind === 'seminar' ? title.replace(/^For /, '') : title;
    for (const option of seminarTimes) option.checked = option.dataset.program === lesson.textContent;
    if (availability) {
      selectedSlot = undefined;
      const now = sofiaNow();
      const weekday = new Date(now.date + 'T00:00:00Z').getUTCDay();
      weekOffset = weekday === 0 || weekday === 6 || (weekday === 5 && now.time >= '13:00') ? 1 : 0;
      slotStatus.textContent = '';
      renderWeek();
    }
    booking.showModal();
  });
}

for (const button of availability?.querySelectorAll('[data-week-step]') ?? []) {
  button.addEventListener('click', () => {
    weekOffset += Number(button.dataset.weekStep);
    renderWeek();
  });
}

for (const option of seminarTimes) {
  option.addEventListener('change', () => { lesson.textContent = option.dataset.program; });
}

contactInput.addEventListener('input', () => contactInput.setCustomValidity(''));

request.addEventListener('submit', (event) => {
  event.preventDefault();
  const now = sofiaNow();
  if (availability && (!selectedSlot || selectedSlot.key <= `${now.date}T${now.time}`)) {
    slotStatus.textContent = 'Choose a free hour before opening the email.';
    renderWeek();
    weekGrid.querySelector('button:not(:disabled)')?.focus();
    return;
  }

  const fields = new FormData(request);
  const timeRequest = availability
    ? `Preferred date and time: ${selectedSlot.date} at ${selectedSlot.time} (Sofia time).`
    : `Seminar time: ${fields.get('seminar-time')} (Sofia time).`;
  const name = fields.get('name').trim();
  const contact = contactInput.value.trim();
  const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact);
  const isPhone = /^\+?[\d ().-]+$/.test(contact) && /^(\d{7,15})$/.test(contact.replace(/\D/g, ''));
  if (!isEmail && !isPhone) {
    contactInput.setCustomValidity('Enter an email address or phone number.');
    contactInput.reportValidity();
    return;
  }
  const message = fields.get('message').trim();
  const format = fields.get('format');
  const body = [
    `I would like to book a ${kind} ${availability ? 'in' : 'for'} ${lesson.textContent}.`,
    timeRequest,
    format && `Format: ${format}.`,
    `Name: ${name}\nContact: ${contact}`,
    message,
  ].filter(Boolean).join('\n\n');
  const subject = encodeURIComponent(`Booking request: ${lesson.textContent}`);
  location.href = `${emailLink.href}?subject=${subject}&body=${encodeURIComponent(body)}`;
});
