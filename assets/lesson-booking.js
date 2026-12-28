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
const verificationContainer = request.querySelector('.booking-verification');
const verificationMessage = bulgarian
  ? 'Завършете проверката, че не сте робот, и опитайте отново.'
  : 'Complete the human verification and try again.';

function prepareBookingVerification() {
  bookingAvailability.prepareVerification(verificationContainer, bulgarian ? 'bg' : 'en')?.catch(() => {
    sendStatus.textContent = bulgarian
      ? 'Проверката е недостъпна. Опитайте отново или използвайте формуляра за връзка.'
      : 'Verification is unavailable. Try again or use the contact form.';
  });
}
if (bookingAvailability.preview) {
  sendButton.disabled = true;
  sendStatus.textContent = bulgarian
    ? 'Локален преглед. Резервациите са достъпни в публикувания сайт.'
    : 'Local preview. Booking is available on the published site.';
}
const kind = booking.dataset.bookingKind;
const availability = booking.querySelector('.lesson-availability');
const weekGrid = availability?.querySelector('.lesson-week-grid');
const weekLabel = availability?.querySelector('.lesson-week-label');
const slotStatus = availability?.querySelector('.lesson-slot-status');
const previousWeek = availability?.querySelector('[data-week-step="-1"]');
const contactInput = request.elements.contact;
const seminarTimes = [...request.querySelectorAll('[name="seminar-time"]')];
const availabilityUnavailable = bulgarian
  ? 'Свободните часове не могат да се проверят. Моля, опитайте отново или ми пишете.'
  : 'Availability could not be checked. Please try again or contact me.';
const justBooked = bulgarian ? 'Този час вече е зает. Изберете друг час.' : 'This time is now booked. Please choose another.';
let availabilityCheck = 0;
let seminarSlot;
let attempt;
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

async function renderWeek(showLoading = true) {
  const check = ++availabilityCheck;
  const now = sofiaNow();
  const today = new Date(now.date + 'T00:00:00Z');
  const daysSinceMonday = (today.getUTCDay() + 6) % 7;
  const monday = shiftDays(today, weekOffset * 7 - daysSinceMonday);

  previousWeek.disabled = weekOffset === 0;
  weekLabel.textContent = dateLabel.formatRange(monday, shiftDays(monday, 6));
  if (showLoading) weekGrid.textContent = bulgarian ? 'Проверяваме свободните часове…' : 'Checking available times…';
  let bookedSlots;
  try {
    bookedSlots = await bookingAvailability.loadWeek(monday);
  } catch {
    if (check === availabilityCheck) weekGrid.textContent = availabilityUnavailable;
    return;
  }
  if (check !== availabilityCheck) return;
  if (selectedSlot && bookedSlots.has(selectedSlot.key)) {
    selectedSlot = undefined;
    slotStatus.textContent = justBooked;
  }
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

async function checkSeminar() {
  const check = ++availabilityCheck;
  seminarSlot = undefined;
  const option = seminarTimes.find(input => input.checked);
  const dateLine = booking.querySelector('.lesson-seminar-date') ?? document.createElement('p');
  dateLine.className = 'lesson-seminar-date';
  dateLine.setAttribute('role', 'status');
  option?.closest('fieldset').after(dateLine);
  if (!option) return;
  const now = sofiaNow();
  const weekday = option.value.startsWith('Thursday') ? 4 : 5;
  let date = new Date((datedSeminar ?? now.date) + 'T00:00:00Z');
  if (!datedSeminar) {
    date = shiftDays(date, (weekday - date.getUTCDay() + 7) % 7);
    if (date.toISOString().slice(0, 10) + 'T17:00' <= now.date + 'T' + now.time) date = shiftDays(date, 7);
  }
  const key = date.toISOString().slice(0, 10) + 'T17:00';
  dateLine.textContent = bulgarian ? 'Проверяваме часа…' : 'Checking availability…';
  const monday = shiftDays(date, -((date.getUTCDay() + 6) % 7));
  try {
    const booked = await bookingAvailability.loadWeek(monday);
    if (check !== availabilityCheck) return;
    if (booked.has(key)) {
      dateLine.textContent = dateLabel.format(date) + ' · 17:00–19:00 · ' + (bulgarian ? 'Зает' : 'Booked');
      return;
    }
    seminarSlot = key;
    dateLine.textContent = dateLabel.format(date) + ' · 17:00–19:00';
  } catch {
    if (check === availabilityCheck) dateLine.textContent = availabilityUnavailable;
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
    if (kind === 'seminar') checkSeminar();
    if (!sendButton.disabled) sendStatus.textContent = '';
    prepareBookingVerification();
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
        renderWeek().then(() => {
          if (!booking.open || selectedSlot || weekOffset !== offset) return;
          const slot = weekGrid.querySelector(`[data-slot-key="${key}"]`);
          if (slot?.dataset.state === 'booked') slotStatus.textContent = justBooked;
          if (slot && !slot.disabled) slot.click();
        });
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
        checkSeminar();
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
  option.addEventListener('change', () => {
    lesson.textContent = option.dataset.program;
    checkSeminar();
  });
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

  if (kind === 'seminar' && (!seminarSlot || seminarSlot <= now.date + 'T' + now.time)) {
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
  const slot = availability ? selectedSlot.key : seminarSlot;
  fields.set('requested-time', availability
    ? `${selectedSlot.date} at ${selectedSlot.time} (Sofia time)`
    : `${slot.slice(0, 10)} at 17:00–19:00 (Sofia time)`);
  if (attempt?.slot !== slot) attempt = { slot, requestId: crypto.randomUUID() };

  const verificationToken = bookingAvailability.verificationToken();
  if (!verificationToken || !fields.get('g-recaptcha-response')) {
    sendStatus.textContent = verificationMessage;
    prepareBookingVerification();
    return;
  }
  sendButton.disabled = true;
  sendStatus.textContent = bulgarian ? 'Изпращане на заявката…' : 'Sending your booking request…';
  let reserved = false;
  try {
    const reservation = await bookingAvailability.reserve({
      ...attempt,
      verificationToken,
      form: fields.get('form-name'),
      lesson: fields.get('lesson'),
      name,
      contact,
      message: fields.get('message') ?? '',
      format: fields.get('format') ?? '',
      honeypot: fields.get('bot-field') ?? '',
    });
    if (!reservation) {
      selectedSlot = undefined;
      sendStatus.textContent = justBooked;
      if (availability) renderWeek();
      else checkSeminar();
      return;
    }
    reserved = true;
    fields.set('calendar-reservation', reservation);
    const response = await fetch(request.action, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams(fields).toString(),
    });
    if (!response.ok) throw new Error('Booking request failed');
  } catch (error) {
    if (!reserved && error.message === 'verification') {
      sendStatus.textContent = verificationMessage;
      return;
    }
    if (!reserved && error.message === 'rate-limited') {
      sendStatus.textContent = bulgarian ? 'Изчакайте малко и опитайте отново.' : 'Wait a moment and try again.';
      return;
    }
    if (!reserved) {
      sendStatus.textContent = bulgarian
        ? 'Часът не можа да бъде запазен. Опитайте отново или ми пишете.'
        : 'The time could not be reserved. Please try again or contact me.';
      return;
    }
    // The pending event already contains the request if email delivery fails.
  } finally {
    bookingAvailability.resetVerification();
    sendButton.disabled = false;
  }

  attempt = undefined;
  window.grecaptcha?.reset();
  request.reset();
  if (availability) {
    selectedSlot = undefined;
    slotStatus.textContent = '';
    renderWeek();
  } else {
    for (const option of seminarTimes) option.checked = option.dataset.program === lesson.textContent;
    checkSeminar();
  }
  sendStatus.textContent = bulgarian
    ? 'Часът е запазен и очаква потвърждение.'
    : 'Your time is reserved and awaiting confirmation.';
});

function refreshBookingAvailability() {
  if (document.hidden || !booking.open || sendButton.disabled) return;
  if (availability && !weekGrid.contains(document.activeElement)) renderWeek(false);
  if (kind === 'seminar') checkSeminar();
}

document.addEventListener('visibilitychange', refreshBookingAvailability);
setInterval(refreshBookingAvailability, 30_000);
