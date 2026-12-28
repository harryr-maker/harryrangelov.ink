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
const article = document.querySelector('.reader-article');
let referenceHighlight;
let returnedReference;
let highlightTimer;

function drawReferenceHighlight() {
  if (!returnedReference || !referenceHighlight) return;
  const block = returnedReference.closest('p, li, blockquote, h2, h3, h4') || returnedReference.parentElement;
  const marker = returnedReference.getBoundingClientRect();
  const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  const rectangles = [];

  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (!node.textContent.trim() || node.parentElement.closest('sup, sub')) continue;
    range.selectNodeContents(node);
    rectangles.push(...[...range.getClientRects()].filter(rect => rect.width && rect.height));
  }

  const distanceToMarker = rect => Math.max(rect.top - marker.bottom, marker.bottom - rect.bottom, 0);
  const nearest = rectangles.reduce((best, rect) =>
    !best || distanceToMarker(rect) < distanceToMarker(best) ? rect : best, null);
  const line = [marker];
  if (nearest) {
    const center = (nearest.top + nearest.bottom) / 2;
    line.push(...rectangles.filter(rect => rect.top <= center && rect.bottom >= center));
  }
  const left = Math.min(...line.map(rect => rect.left));
  const right = Math.max(...line.map(rect => rect.right));
  const top = Math.min(...line.map(rect => rect.top));
  const bottom = Math.max(...line.map(rect => rect.bottom));
  const articleRect = article.getBoundingClientRect();
  const scale = article.currentCSSZoom || (articleRect.width / article.offsetWidth) || 1;

  referenceHighlight.style.insetInlineStart = `${(left - articleRect.left) / scale}px`;
  referenceHighlight.style.insetBlockStart = `${(top - articleRect.top) / scale}px`;
  referenceHighlight.style.inlineSize = `calc(${(right - left) / scale}px + .4rem)`;
  referenceHighlight.style.blockSize = `${(bottom - top) / scale}px`;
}

notes.addEventListener('click', event => {
  const link = event.target.closest('a.note-return');
  if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const marker = document.getElementById(link.hash.slice(1));
  if (!marker) return;

  clearTimeout(highlightTimer);
  returnedReference = marker;
  if (!referenceHighlight) {
    referenceHighlight = document.createElement('span');
    referenceHighlight.className = 'reader-reference-highlight';
    referenceHighlight.setAttribute('aria-hidden', 'true');
    article.append(referenceHighlight);
  }
  drawReferenceHighlight();
  highlightTimer = setTimeout(() => {
    referenceHighlight.remove();
    referenceHighlight = undefined;
    returnedReference = undefined;
  }, 5000);
});

new ResizeObserver(drawReferenceHighlight).observe(article);
window.addEventListener('resize', drawReferenceHighlight);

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
}

updateContents();
