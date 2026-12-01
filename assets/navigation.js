const masthead = document.querySelector('.sticky-masthead');

function setScrollOffset() {
  document.documentElement.style.setProperty('--masthead-height', `${masthead.offsetHeight}px`);
}

setScrollOffset();
new ResizeObserver(setScrollOffset).observe(masthead);

const menuToggle = masthead.querySelector('.mobile-menu-toggle');
const primaryNavigation = masthead.querySelector('#primary-navigation');
const phoneMenu = matchMedia('(max-width: 44rem)');
menuToggle.hidden = false;
masthead.dataset.mobileMenu = 'closed';

function setMenu(open) {
  const state = open ? 'open' : 'closed';
  if (masthead.dataset.mobileMenu === state) return;
  masthead.dataset.mobileMenu = state;
  menuToggle.setAttribute('aria-expanded', String(open));
  setScrollOffset();
}

menuToggle.addEventListener('click', () => setMenu(masthead.dataset.mobileMenu !== 'open'));
primaryNavigation.addEventListener('click', (event) => {
  if (phoneMenu.matches && event.target.closest('a')) setMenu(false);
});
phoneMenu.addEventListener('change', () => setMenu(false));
document.addEventListener('pointerdown', (event) => {
  if (!masthead.contains(event.target)) setMenu(false);
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && masthead.dataset.mobileMenu === 'open') {
    setMenu(false);
    menuToggle.focus();
  }
});

const motto = document.querySelector('.motto-typing');
const phrase = motto.textContent;
const ending = phrase === 'Thinking Music' ? 'ally' : '';
const fullPhrase = phrase + ending;
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const typed = document.createElement('span');
typed.className = 'motto-animated';
typed.setAttribute('aria-hidden', 'true');
const mottoSpacer = document.createElement('span');
mottoSpacer.className = 'motto-spacer';
mottoSpacer.setAttribute('aria-hidden', 'true');
mottoSpacer.textContent = fullPhrase;
const pulseDuration = 900;
typed.style.setProperty('--motto-pulse-duration', `${pulseDuration}ms`);
const frames = [
  ['', 3 * pulseDuration, true],
  ...Array.from(phrase, (_, index) => [phrase.slice(0, index + 1), 280]),
  [phrase, 4 * pulseDuration, true],
  ...Array.from(ending, (_, index) => [phrase + ending.slice(0, index + 1), 280]),
  ...(ending ? [[fullPhrase, 2 * pulseDuration, true]] : []),
  ...Array.from(fullPhrase.slice(1), (_, index) => [fullPhrase.slice(0, -index - 1), 235]),
];
let typingTimer;

function setMottoMotion() {
  clearTimeout(typingTimer);
  typed.remove();
  mottoSpacer.remove();
  if (motion.matches) return;
  motto.append(typed, mottoSpacer);
  let index = 0;
  function showFrame() {
    const [value, delay, pulse] = frames[index];
    typed.textContent = value;
    typed.classList.toggle('motto-pulsing', Boolean(pulse));
    index = (index + 1) % frames.length;
    typingTimer = setTimeout(showFrame, delay);
  }
  showFrame();
}

setMottoMotion();
motion.addEventListener('change', setMottoMotion);

document.addEventListener('click', async (event) => {
  const link = event.target.closest('[data-show-panel]');
  if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

  const section = link.closest('.sliding-section');
  const panels = [...section.querySelectorAll('.row-panel')];
  const current = panels.find((panel) => !panel.hidden);
  const next = panels.find((panel) => panel.dataset.panel === link.dataset.showPanel);
  if (!next || current === next) return;

  event.preventDefault();
  if (section.hasAttribute('data-animating')) return;
  const returning = next.dataset.panel === 'overview';
  const direction = (section.dataset.slide === 'right' ? 1 : -1) * (returning ? -1 : 1);
  const animate = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const duration = 240;

  section.setAttribute('data-animating', '');
  try {
    if (animate) {
      await current.animate(
        [{ transform: 'translateX(0)' }, { transform: `translateX(${direction * 105}%)` }],
        { duration, easing: 'ease-in' }
      ).finished;
    }
    current.hidden = true;
    next.hidden = false;

    const inColumn = section.classList.contains('ongoing-work');
    if (inColumn) next.scrollTop = 0;
    const heading = returning
      ? [...next.querySelectorAll('[data-show-panel]')].find((trigger) => trigger.dataset.showPanel === current.dataset.panel)
      : inColumn ? next : next.querySelector('h2');
    heading?.focus({ preventScroll: true });
    if (!inColumn && section.getBoundingClientRect().top < masthead.getBoundingClientRect().bottom) {
      section.scrollIntoView({ block: 'start', behavior: 'instant' });
    }
    if (animate) {
      await next.animate(
        [{ transform: `translateX(${-direction * 105}%)` }, { transform: 'translateX(0)' }],
        { duration, easing: 'ease-out' }
      ).finished;
    }
  } finally {
    section.removeAttribute('data-animating');
  }
});
