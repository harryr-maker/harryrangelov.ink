const contentsLinks = [...document.querySelectorAll('.reader-contents a')];
const headings = contentsLinks.map((link) => document.getElementById(link.hash.slice(1)));
let updatePending = false;

function updateContents() {
  updatePending = false;
  const index = headings.findLastIndex((heading) => heading.getBoundingClientRect().top <= 96);
  contentsLinks.forEach((link, linkIndex) => {
    if (linkIndex === index) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}

window.addEventListener('scroll', () => {
  if (updatePending) return;
  updatePending = true;
  requestAnimationFrame(updateContents);
}, { passive: true });

const notes = document.querySelector('.reader-notes');
const contentsDialog = document.querySelector('#reader-contents-dialog');
const contentsTrigger = document.querySelector('.reader-contents-trigger');
const wideReader = matchMedia('(min-width: 65rem)');
const article = document.querySelector('.reader-article');
const noteList = notes.querySelector('ol');
const noteEntries = [...(noteList?.children ?? [])].map((note) => {
  const backlink = note.querySelector('.note-return');
  return { note, marker: backlink ? document.getElementById(backlink.hash.slice(1)) : null };
});

function alignNotes() {
  if (!noteList) return;
  notes.classList.toggle('reader-notes-aligned', wideReader.matches);
  if (!wideReader.matches) {
    noteList.style.removeProperty('min-height');
    return;
  }

  const listTop = noteList.getBoundingClientRect().top;
  let nextTop = 0;
  for (const { note, marker } of noteEntries) {
    const top = marker ? Math.max(nextTop, marker.getBoundingClientRect().top - listTop) : nextTop;
    note.style.top = `${top}px`;
    nextTop = top + note.offsetHeight + 8;
  }
  noteList.style.minHeight = `${nextTop}px`;
}

const readerResize = new ResizeObserver(alignNotes);
readerResize.observe(article);
readerResize.observe(notes.querySelector('.reader-record'));
readerResize.observe(notes.querySelector('.reader-tags'));
wideReader.addEventListener('change', alignNotes);
alignNotes();

if (typeof contentsDialog.showModal === 'function') {
  contentsTrigger.hidden = false;
  document.documentElement.classList.add('reader-dialog-ready');
  contentsTrigger.addEventListener('click', () => contentsDialog.showModal());
  contentsDialog.addEventListener('click', (event) => {
    const link = event.target.closest('a[href^="#"]');
    if (!link) return;
    event.preventDefault();
    contentsDialog.close();
    location.hash = link.hash;
    document.getElementById(link.hash.slice(1)).focus({ preventScroll: true });
  });
  wideReader.addEventListener('change', (event) => {
    if (event.matches && contentsDialog.open) contentsDialog.close();
  });
}

updateContents();
