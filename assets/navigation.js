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
const wordmark = masthead.querySelector('.wordmark');
const wordmarkLetters = [...wordmark.querySelectorAll('.wordmark-thoughts > span')];
let wordmarkAnimations = [];
wordmark.addEventListener('pointerenter', (event) => {
  if (event.pointerType !== 'mouse' || motion.matches) return;
  for (const animation of wordmarkAnimations) animation.cancel();
  wordmarkAnimations = wordmarkLetters.map((letter, index) => letter.animate(
    [{ opacity: 0 }, { opacity: 1 }],
    { duration: 90, delay: index * 90, easing: 'steps(1, end)', fill: 'backwards' }
  ));
});
motion.addEventListener('change', () => {
  for (const animation of wordmarkAnimations) animation.cancel();
});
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

const slideDuration = 240;
const slideOut = (panel, direction) => panel.animate(
  [{ transform: 'translateX(0)' }, { transform: `translateX(${direction * 105}%)` }],
  { duration: slideDuration, easing: 'ease-in' }
).finished;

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

  section.setAttribute('data-animating', '');
  try {
    if (animate) {
      await slideOut(current, direction);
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
        { duration: slideDuration, easing: 'ease-out' }
      ).finished;
    }
  } finally {
    section.removeAttribute('data-animating');
  }
});

const sections = document.querySelector('.sections');
const branchHeadings = document.createElement('div');
branchHeadings.className = 'branch-headings';
branchHeadings.setAttribute('role', 'group');
branchHeadings.setAttribute('aria-label', 'Explore the website');
const canopy = document.createElement('div');
canopy.className = 'branch-canopy';
let activeBranch;

const branchPath = `M45 0 L61 12 L40 24 L63 38 L39 53 L60 68 L42 84 L51 100
  M53 6 L8 2.8 M61 12 L106 7.5 M40 24 L-7 20 M63 38 L105 33
  M39 53 L-8 48.5 M60 68 L108 62.8 M42 84 L-5 79.5 M47.0625 93 L97 89
  M83.5 9.75 L90 7.5 M16.5 22 L12 19.8 M84 35.5 L94 35.8
  M15.5 50.75 L7 51.1 M84 65.4 L91 63 M18.5 81.75 L9 82.1`;
const bendHeights = [0, 12, 24, 38, 53, 68, 84, 100];
const bendOffsets = [
  [0, -1, 1, 0, -1, 1, 0, 0],
  [0, 1, 0, -1, 1, -1, 0, 0],
  [0, 0, -1, 1, 0, 1, -1, 0],
  [0, -1, 0, 1, -1, 0, 1, 0],
  [0, 1, -1, 0, 1, 0, -1, 0],
];

function shiftedBendHeight(height, offsets) {
  const end = bendHeights.findIndex((bend, index) => index > 0 && bend >= height);
  const start = end - 1;
  const fraction = (height - bendHeights[start]) / (bendHeights[end] - bendHeights[start]);
  return height + offsets[start] + fraction * (offsets[end] - offsets[start]);
}

const branches = [...sections.querySelectorAll(':scope > .section')].map((section, index) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'branch-heading';
  const label = document.createElement('span');
  label.className = 'heading-with-tree';
  label.textContent = section.querySelector('h2').textContent.trim();
  button.append(label);
  button.setAttribute('aria-controls', section.id);
  button.setAttribute('aria-expanded', 'false');
  section.hidden = true;
  branchHeadings.append(button);
  const slot = document.createElement('div');
  slot.className = 'branch-slot';
  slot.dataset.section = section.id;
  slot.innerHTML = `<svg class="branch-line" viewBox="-12 0 124 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
    <path d="${branchPath.replace(/([ML]-?[\d.]+ )([\d.]+)/g, (_, x, y) =>
      x + shiftedBendHeight(Number(y), bendOffsets[index]).toFixed(3))}"
      fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"
      stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
  </svg>
  <span class="branch-leaf" aria-hidden="true"></span>
  <span class="branch-leaf" aria-hidden="true"></span>`;
  canopy.append(slot);
  button.addEventListener('pointerenter', (event) => {
    if (event.pointerType === 'mouse') slot.setAttribute('data-shaking', '');
  });
  button.addEventListener('pointerleave', () => slot.removeAttribute('data-shaking'));

  const list = section.querySelector('.subsection-list');
  const preview = document.createElement('ul');
  preview.hidden = true;
  const labels = list?.querySelectorAll('h3') ??
    section.querySelectorAll('.music-construction p, #about > h2 a, .about-links a, .about-contact h3');
  if (labels.length) {
    if (list) section.setAttribute('data-branch-preview', '');
    [...labels].forEach((heading, labelIndex) => {
      const item = document.createElement('li');
      item.style.setProperty('--twig-order', labelIndex);
      // These heights match alternating twig tips in the branch path.
      item.style.setProperty('--twig-height',
        `${shiftedBendHeight([7.5, 20, 33, 48.5][labelIndex], bendOffsets[index])}%`);
      item.dataset.side = (labelIndex + index) % 2 === 0 ? 'right' : 'left';
      const source = heading.querySelector('a');
      const label = heading.textContent.trim();
      if (source) {
        source.tabIndex = -1;
        const link = document.createElement('a');
        link.href = source.href;
        link.textContent = label;
        item.append(link);
      } else if (heading.matches('a, .about-contact h3')) {
        const link = document.createElement('a');
        link.href = heading.href ?? heading.parentElement.querySelector('a').href;
        link.textContent = label;
        item.append(link);
      } else {
        item.textContent = label;
      }
      preview.append(item);
    });
    slot.append(preview);
  }
  const branch = { section, button, preview };
  button.addEventListener('click', () => {
    if (activeBranch === branch) {
      closeBranch();
      return;
    }
    openBranch(branch);
    branchHeadings.scrollIntoView({
      block: 'start',
      behavior: motion.matches ? 'instant' : 'smooth',
    });
  });
  return branch;
});

function closeBranch() {
  if (!activeBranch) return;
  activeBranch.section.hidden = true;
  activeBranch.preview.hidden = true;
  activeBranch.button.setAttribute('aria-expanded', 'false');
  activeBranch = undefined;
  sections.removeAttribute('data-branch-open');
}

function openBranch(branch) {
  if (activeBranch === branch) return;
  if (activeBranch?.section.contains(document.activeElement)) branch.button.focus({ preventScroll: true });
  closeBranch();
  activeBranch = branch;
  branch.section.hidden = false;
  branch.preview.hidden = false;
  branch.button.setAttribute('aria-expanded', 'true');
  sections.setAttribute('data-branch-open', '');
}

function revealBranchForHash(hash) {
  const id = hash.slice(1);
  const target = document.getElementById(id);
  const branch = branches.find(({ section }) => section.contains(target));
  if (branch) openBranch(branch);
  return branch ? target : null;
}

sections.prepend(branchHeadings, canopy);
primaryNavigation.addEventListener('click', (event) => {
  const link = event.target.closest('a[href^="#"]');
  if (link) revealBranchForHash(link.hash);
});
window.addEventListener('hashchange', () => revealBranchForHash(window.location.hash)?.scrollIntoView());
const navigationType = performance.getEntriesByType('navigation')[0]?.type;
if (navigationType !== 'reload') {
  revealBranchForHash(window.location.hash)?.scrollIntoView();
}
