const isBG = document.documentElement.lang === 'bg';
const suffix = isBG ? '.bg.html' : '.html';
const lessonChoice = document.querySelector('#calendar-lesson');
const weekName = document.querySelector('#calendar-week');
const slots = document.querySelector('#calendar-slots');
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
let week = 0;

function drawWeek() {
  const [today, time] = sofiaClock.format(new Date()).split(' ');
  const nowKey = today + 'T' + time;
  const midnight = new Date(today + 'T00:00:00Z');
  const monday = midnight.getTime() + (week * 7 - (midnight.getUTCDay() + 6) % 7) * dayMs;
  weekName.textContent = localDay.formatRange(new Date(monday), new Date(monday + 6 * dayMs));
  previous.disabled = week === 0;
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
      const link = document.createElement('a');
      link.className = 'back-link';
      link.href = page + suffix + '?slot=' + encodeURIComponent(slot) + '#book-' + anchor;
      link.textContent = hourText;
      link.setAttribute('aria-label', lessonChoice.selectedOptions[0].text + ', ' + heading.textContent + ', ' + hourText);
      times.append(link);
    }
    if (times.children.length) panel.append(times);
    if (day > 2 && key + 'T17:00' > nowKey) {
      const seminar = document.createElement('a');
      seminar.className = 'back-link calendar-seminar';
      seminar.href = 'academic-writing-seminars' + suffix + '?seminar-date=' + key +
        '#book-' + (day === 3 ? 'bachelor-students' : 'master-students');
      const name = isBG ? (day === 3 ? 'Семинар за бакалаври' : 'Семинар за магистри') :
        (day === 3 ? 'Bachelor seminar' : 'Master seminar');
      seminar.textContent = '17:00–19:00 · ' + name;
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
lessonChoice.addEventListener('change', drawWeek);
for (const button of document.querySelectorAll('[data-calendar-step]')) {
  button.addEventListener('click', () => {
    week = Math.max(0, week + Number(button.dataset.calendarStep));
    drawWeek();
  });
}
drawWeek();
if (!slots.querySelector('a')) {
  week++;
  drawWeek();
}
