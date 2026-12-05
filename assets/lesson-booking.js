const booking = document.querySelector('.lesson-booking');
function reportBookingVisibility() {
  if (window.parent === window) return;
  const parentOrigin = location.protocol === 'file:' ? '*' : location.origin;
  window.parent.postMessage({ type: 'lesson-booking-visibility', open: booking.open }, parentOrigin);
}
booking.addEventListener('close', reportBookingVisibility);
const bulgarian = document.documentElement.lang === 'bg';
const bookingLanguage = bulgarian ? 'bg-BG' : 'en-GB';
const lesson = document.querySelector('#lesson-booking-subject');
const request = document.querySelector('#lesson-request');
const sendButton = request.querySelector('button[type="submit"]');
const sendStatus = request.querySelector('.lesson-send-status');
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
const dayLabel = new Intl.DateTimeFormat(bookingLanguage, {
  weekday: 'long', day: 'numeric', month: 'short', timeZone: 'UTC',
});
const dateLabel = new Intl.DateTimeFormat(bookingLanguage, {
  day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
});
const hourSlots = Array.from({ length: 6 }, (_, index) => index + 8);
let weekOffset = 0;
let selectedSlot;
let datedSeminar;
const bookingParams = new URLSearchParams(location.search);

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
      button.dataset.slotKey = key;
      button.disabled = state !== 'Free';
      button.setAttribute('aria-pressed', String(selectedSlot?.key === key));
      const stateLabel = bulgarian ? { Free: 'Свободен', Booked: 'Зает', Past: 'Изтекъл' }[state] ?? state : state;
      button.setAttribute('aria-label', `${heading.textContent}, ${time}, ${stateLabel}`);
      button.textContent = `${time} · ${stateLabel}`;
      button.addEventListener('click', () => {
        weekGrid.querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed', 'false');
        button.setAttribute('aria-pressed', 'true');
        selectedSlot = { key, date: dateKey, time };
        slotStatus.textContent = bulgarian
          ? `Избран час: ${dateLabel.format(date)} в ${time} (софийско време).`
          : `Selected: ${dateLabel.format(date)} at ${time} (Sofia time).`;
      });
      column.append(button);
    }
    weekGrid.append(column);
  }
}

for (const button of document.querySelectorAll('[data-book-lesson]')) {
  button.addEventListener('click', () => {
    datedSeminar = undefined;
    booking.querySelector('.lesson-seminar-date')?.remove();
    seminarTimes.forEach(input => { input.disabled = false; });
    const heading = button.closest('.lesson-subheading');
    const title = button.dataset.lessonSubject ?? heading?.dataset.lessonSubject
      ?? heading.querySelector('.lesson-heading-button').textContent.trim();
    lesson.textContent = kind === 'seminar' ? title.replace(/^(For|За) /, '') : title;
    for (const option of seminarTimes) option.checked = option.dataset.program === lesson.textContent;
    if (availability) {
      selectedSlot = undefined;
      const now = sofiaNow();
      const weekday = new Date(now.date + 'T00:00:00Z').getUTCDay();
      weekOffset = weekday === 0 || weekday === 6 || (weekday === 5 && now.time >= '13:00') ? 1 : 0;
      slotStatus.textContent = '';
      renderWeek();
    }
    const dialogTitle = booking.querySelector('#lesson-booking-title');
    dialogTitle.tabIndex = -1;
    dialogTitle.autofocus = true;
    booking.showModal();
    dialogTitle.focus({ preventScroll: true });
    reportBookingVisibility();
    if (!sendButton.disabled) sendStatus.textContent = '';
  });
}

if (location.hash.startsWith('#book-')) {
  const target = document.getElementById(location.hash.slice('#book-'.length));
  const trigger = target?.matches('[data-book-lesson]') ? target : target?.querySelector('[data-book-lesson]');
  trigger?.click();
  if (booking.open && availability) {
    const key = bookingParams.get('slot') ?? '';
    if (/^\d{4}-\d{2}-\d{2}T(?:0[89]|1[0-3]):00$/.test(key)) {
      const now = sofiaNow();
      const today = new Date(now.date + 'T00:00:00Z');
      const monday = shiftDays(today, -((today.getUTCDay() + 6) % 7));
      const date = new Date(key.slice(0, 10) + 'T00:00:00Z');
      const offset = Math.floor((date - monday) / (7 * 86400000));
      if (Number.isFinite(offset) && offset >= 0) {
        weekOffset = offset;
        renderWeek();
        [...weekGrid.querySelectorAll('button:not(:disabled)')].find(button => button.dataset.slotKey === key)?.click();
      }
    }
  } else if (booking.open && seminarTimes.length) {
    const key = bookingParams.get('seminar-date') ?? '';
    const option = seminarTimes.find(input => input.checked);
    const date = new Date(key + 'T00:00:00Z');
    if (option && /^\d{4}-\d{2}-\d{2}$/.test(key) && !Number.isNaN(date.getTime()) &&
        date.toISOString().slice(0, 10) === key &&
        date.getUTCDay() === (option.value.startsWith('Thursday') ? 4 : 5)) {
      const now = sofiaNow();
      if (key + 'T17:00' > now.date + 'T' + now.time) {
        datedSeminar = key;
        seminarTimes.forEach(input => { input.disabled = input !== option; });
        const dateLine = document.createElement('p');
        dateLine.textContent = dateLabel.format(date) + ' · 17:00–19:00';
        dateLine.className = 'lesson-seminar-date';
        option.closest('fieldset').after(dateLine);
      }
    }
  }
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

request.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (sendButton.disabled) return;
  const now = sofiaNow();
  if (availability && (!selectedSlot || selectedSlot.key <= `${now.date}T${now.time}`)) {
    slotStatus.textContent = bulgarian ? 'Изберете свободен час, преди да изпратите заявката.' : 'Choose a free hour before sending your request.';
    renderWeek();
    weekGrid.querySelector('button:not(:disabled)')?.focus();
    return;
  }

  if (datedSeminar && datedSeminar + 'T17:00' <= now.date + 'T' + now.time) {
    sendStatus.textContent = bulgarian ? 'Изберете предстояща дата за семинара.' : 'Choose a future seminar date.';
    return;
  }

  const fields = new FormData(request);
  const name = fields.get('name').trim();
  const contact = contactInput.value.trim();
  const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact);
  const isPhone = /^\+?[\d ().-]+$/.test(contact) && /^(\d{7,15})$/.test(contact.replace(/\D/g, ''));
  if (!isEmail && !isPhone) {
    contactInput.setCustomValidity(bulgarian ? 'Въведете имейл адрес или телефонен номер.' : 'Enter an email address or phone number.');
    contactInput.reportValidity();
    return;
  }
  fields.set('name', name);
  fields.set('contact', contact);
  fields.set('lesson', lesson.textContent.trim());
  fields.set('requested-time', availability
    ? `${selectedSlot.date} at ${selectedSlot.time} (Sofia time)`
    : datedSeminar ? `${datedSeminar} at 17:00–19:00 (Sofia time)`
    : `${fields.get('seminar-time')} (Sofia time)`);

  sendButton.disabled = true;
  sendStatus.textContent = bulgarian ? 'Изпращане на заявката…' : 'Sending your booking request…';
  try {
    const response = await fetch(request.action, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams(fields).toString(),
    });
    if (!response.ok) throw new Error('Booking request failed');
    request.reset();
    if (availability) {
      selectedSlot = undefined;
      slotStatus.textContent = '';
      renderWeek();
    } else {
      for (const option of seminarTimes) option.checked = option.dataset.program === lesson.textContent;
    }
    sendStatus.textContent = bulgarian ? 'Заявката е изпратена. Ще получите отговор за потвърждение.' : 'Request submitted. You’ll receive a reply to confirm your booking.';
  } catch {
    sendStatus.textContent = bulgarian
      ? 'Заявката не беше изпратена. Опитайте отново или използвайте посочените данни за контакт.'
      : 'Your request could not be sent. Please try again or use the contact details above.';
  } finally {
    sendButton.disabled = false;
  }
});
