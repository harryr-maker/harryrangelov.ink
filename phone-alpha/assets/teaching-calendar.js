const isBG = document.documentElement.lang === 'bg';
const suffix = isBG ? '.bg.html' : '.html';
const lessonChoice = document.querySelector('#calendar-lesson');
const weekName = document.querySelector('#calendar-week');
const slots = document.querySelector('#calendar-slots');
if (bookingAvailability.preview) {
  const notice = document.createElement('p');
  notice.textContent = isBG
    ? 'Локален преглед на графика. Проверката на свободните часове и резервациите са достъпни в публикувания сайт.'
    : 'Local timetable preview. Live availability and booking are available on the published site.';
  slots.before(notice);
}
const previous = document.querySelector('[data-calendar-step="-1"]');
const localDay = new Intl.DateTimeFormat(isBG ? 'bg-BG' : 'en-GB', {
  timeZone: 'UTC', weekday: 'long', month: 'short', day: 'numeric',
});
const sofiaClock = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Europe/Sofia', dateStyle: 'short', timeStyle: 'short',
});
const lessons = [
  ['academic-reading-writing', 'academic-reading'],
  ['academic-reading-writing', 'academic-writing'],
  ['academic-reading-writing', 'poetic-writing'],
  ['piano-lessons', 'lesson-intro'],
  ['music-theory', 'music-theory-booking'],
];
const dayMs = 86400000;
const [initialDate, initialTime] = sofiaClock.format(new Date()).split(' ');
const initialDay = new Date(initialDate + 'T00:00:00Z').getUTCDay();
let week = initialDay === 0 || initialDay === 6 || (initialDay === 5 && initialTime >= '17:00') ? 1 : 0;
let renderId = 0;

async function drawWeek(showLoading = true) {
  const id = ++renderId;
  const [today, time] = sofiaClock.format(new Date()).split(' ');
  const nowKey = today + 'T' + time;
  const midnight = new Date(today + 'T00:00:00Z');
  const monday = midnight.getTime() + (week * 7 - (midnight.getUTCDay() + 6) % 7) * dayMs;
  weekName.textContent = localDay.formatRange(new Date(monday), new Date(monday + 6 * dayMs));
  previous.disabled = week === 0;
  if (showLoading) slots.textContent = isBG ? 'Проверяваме свободните часове…' : 'Checking available times…';
  let booked;
  try {
    booked = await bookingAvailability.loadWeek(new Date(monday));
  } catch {
    if (id === renderId) slots.textContent = isBG
      ? 'Свободните часове не могат да се проверят. Презаредете страницата или ми пишете.'
      : 'Availability could not be checked. Reload the page or contact me.';
    return;
  }
  if (id !== renderId) return;
  slots.replaceChildren();
  for (const day of [2, 3, 4]) {
    const date = new Date(monday + day * dayMs);
    const key = date.toISOString().slice(0, 10);
    const panel = document.createElement('section');
    const heading = document.createElement('h2');
    heading.textContent = localDay.format(date);
    panel.append(heading);
    const [page, anchor] = lessons[Number(lessonChoice.value)];
    const times = document.createElement('div');
    times.className = 'calendar-times';
    for (let hour = 8; hour <= 13; hour++) {
      const hourText = String(hour).padStart(2, '0') + ':00';
      const slot = key + 'T' + hourText;
      if (slot <= nowKey) continue;
      if (booked.has(slot)) {
        const unavailable = document.createElement('span');
        unavailable.className = 'calendar-occupied';
        unavailable.textContent = hourText + (isBG ? ' · Зает' : ' · Booked');
        times.append(unavailable);
        continue;
      }
      const link = document.createElement('a');
      link.className = 'back-link';
      link.href = page + suffix + '?slot=' + encodeURIComponent(slot) + '#book-' + anchor;
      link.textContent = hourText;
      link.setAttribute('aria-label', lessonChoice.selectedOptions[0].text + ', ' + heading.textContent + ', ' + hourText);
      times.append(link);
    }
    if (times.children.length) panel.append(times);
    if (day > 2 && key + 'T17:00' > nowKey) {
      const occupied = booked.has(key + 'T17:00');
      const seminar = document.createElement(occupied ? 'span' : 'a');
      seminar.className = occupied ? 'calendar-occupied calendar-seminar' : 'back-link calendar-seminar';
      if (!occupied) seminar.href = 'academic-writing-seminars' + suffix + '?seminar-date=' + key +
        '#book-' + (day === 3 ? 'bachelor-students' : 'master-students');
      const name = isBG ? (day === 3 ? 'Семинар за бакалаври' : 'Семинар за магистри') :
        (day === 3 ? 'Bachelor seminar' : 'Master seminar');
      seminar.textContent = '17:00–19:00 · ' + name + (occupied ? (isBG ? ' · Зает' : ' · Booked') : '');
      panel.append(seminar);
    }
    if (panel.children.length === 1) {
      const empty = document.createElement('p');
      empty.textContent = isBG ? 'Няма предстоящи часове.' : 'No upcoming times.';
      panel.append(empty);
    }
    slots.append(panel);
  }
}
lessonChoice.addEventListener('change', () => drawWeek());
for (const button of document.querySelectorAll('[data-calendar-step]')) {
  button.addEventListener('click', () => {
    week = Math.max(0, week + Number(button.dataset.calendarStep));
    drawWeek();
  });
}
drawWeek();
window.addEventListener('pageshow', event => { if (event.persisted) drawWeek(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) drawWeek(false); });
setInterval(() => {
  if (!document.hidden && !slots.contains(document.activeElement)) drawWeek(false);
}, 30_000);
