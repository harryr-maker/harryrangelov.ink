const masthead = document.querySelector('.sticky-masthead');
const primaryNavigation = masthead.querySelector('#primary-navigation');
const phoneBranches = matchMedia('(max-width: 62rem)');
const bulgarian = document.documentElement.lang === 'bg';

const motion = matchMedia('(prefers-reduced-motion: reduce)');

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
  if (phoneBranches.matches && section.classList.contains('ongoing-work') && event.isTrusted && !returning) {
    history.pushState({ editorialDissertation: true }, '');
  }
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

window.addEventListener('popstate', (event) => {
  if (!phoneBranches.matches) return;
  const ongoing = document.querySelector('.ongoing-work');
  const panel = ongoing?.querySelector('[data-panel="dissertation"]');
  if (!panel) return;
  if (event.state?.editorialDissertation && panel.hidden) ongoing.querySelector('[data-show-panel="dissertation"]')?.click();
  else if (!event.state?.editorialDissertation && !panel.hidden) panel.querySelector('.row-return')?.click();
});

const sections = document.querySelector('.sections');
const branchHeadings = document.createElement('div');
branchHeadings.className = 'branch-headings';
branchHeadings.setAttribute('role', 'group');
branchHeadings.setAttribute('aria-label', bulgarian ? 'Разгледайте сайта' : 'Explore the website');
const canopy = document.createElement('div');
canopy.className = 'branch-canopy';
const teachingVisit = document.createElement('a');
teachingVisit.className = 'back-link teaching-visit';
teachingVisit.href = bulgarian ? 'teaching.bg.html' : 'teaching.html';
teachingVisit.textContent = bulgarian ? 'Към страницата с уроците' : 'Visit Lessons Page';
teachingVisit.hidden = true;
let activeBranch;

const branches = [...sections.querySelectorAll(':scope > .section')].map((section, index) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'branch-heading';
  const label = document.createElement('span');
  label.className = 'heading-with-tree';
  const heading = section.querySelector('h2').textContent.trim();
  if (section.id === 'teaching') {
    button.setAttribute('aria-label', heading);
    for (const [index, word] of heading.split(/\s+/).entries()) {
      if (index > 0) label.append(document.createElement('br'));
      label.append(word);
    }
  } else {
    label.textContent = heading;
  }
  button.append(label);
  button.setAttribute('aria-controls', section.id);
  button.setAttribute('aria-expanded', 'false');
  section.hidden = true;
  branchHeadings.append(button);
  const slot = createDecorativeBranch(button, index);
  slot.dataset.section = section.id;
  canopy.append(slot);

  const list = section.querySelector('.subsection-list');
  const preview = document.createElement('ul');
  preview.hidden = true;
  const labels = list?.querySelectorAll('h3') ??
    section.querySelectorAll('.music-construction p, #about > h2 a, .about-links a, .about-contact a');
  if (labels.length) {
    if (list) section.setAttribute('data-branch-preview', '');
    [...labels].forEach((heading, labelIndex) => {
      const item = document.createElement('li');
      item.style.setProperty('--twig-order', labelIndex);
      // These heights match alternating twig tips in the branch path.
      item.style.setProperty('--twig-height',
        `${shiftedBendHeight([7.5, 20, 33, 48.5, 62.8][labelIndex], bendOffsets[index])}%`);
      item.dataset.side = (labelIndex + index) % 2 === 0 ? 'right' : 'left';
      const source = heading.querySelector('a');
      const label = heading.textContent.trim();
      if (source) {
        source.tabIndex = -1;
        const link = document.createElement('a');
        link.href = source.href;
        link.textContent = label;
        item.append(link);
      } else if (heading.matches('a:not(.about-contact a)')) {
        const link = document.createElement('a');
        link.href = heading.href;
        link.textContent = label;
        item.append(link);
      } else if (heading.matches('.about-contact a[href^="mailto:"]')) {
        const [account, domain] = label.split('@');
        item.classList.add('branch-email');
        item.append(account + '@', document.createElement('br'), domain);
      } else {
        item.textContent = label;
      }
      preview.append(item);
    });
    slot.append(preview);
  }
  const row = document.createElement('div');
  row.className = 'mobile-branch-row';
  const reveal = document.createElement('div');
  reveal.className = 'mobile-branch-reveal';
  reveal.hidden = true;
  reveal.append(document.createElement('div'));
  const branch = { section, button, slot, preview, row, reveal };
  button.addEventListener('click', () => {
    if (activeBranch === branch) {
      closeBranch();
      return;
    }
    openBranch(branch);
    if (!phoneBranches.matches && section.id !== 'teaching') scrollToBranches();
  });
  return branch;
});

function scrollToBranches() {
  const target = phoneBranches.matches ? activeBranch.row : branchHeadings;
  target.scrollIntoView({
    block: 'start',
    behavior: motion.matches ? 'instant' : 'smooth',
  });
}

function closeBranch() {
  if (!activeBranch) return;
  activeBranch.section.hidden = true;
  activeBranch.preview.hidden = true;
  activeBranch.reveal.hidden = true;
  activeBranch.button.setAttribute('aria-expanded', 'false');
  teachingVisit.hidden = true;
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
  branch.reveal.hidden = false;
  teachingVisit.hidden = branch.section.id !== 'teaching';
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

sections.prepend(branchHeadings, teachingVisit, canopy);
const teachingBranch = branches.find(({ section }) => section.id === 'teaching');

function arrangeBranches() {
  for (const { button, slot, preview, row, reveal } of branches) {
    if (phoneBranches.matches) {
      reveal.firstElementChild.append(preview);
      row.append(button, slot, reveal);
      canopy.before(row);
    } else {
      branchHeadings.append(button);
      canopy.append(slot);
      slot.append(preview);
      row.remove();
    }
  }
  if (phoneBranches.matches) teachingBranch.reveal.firstElementChild.prepend(teachingVisit);
  else teachingBranch.slot.prepend(teachingVisit);
}

arrangeBranches();
phoneBranches.addEventListener('change', arrangeBranches);
for (const link of [
  document.querySelector('#thinking-music > a'),
  primaryNavigation.querySelector('a[href="#teaching"]'),
]) {
  link?.addEventListener('click', (event) => {
    if (phoneBranches.matches || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    openBranch(teachingBranch);
    teachingBranch.button.focus({ preventScroll: true });
    scrollToBranches();
  });
}
const compactSectionLinks = new Map([
  ['#research', '#phone-research'],
  ['#music', '#phone-music'],
  ['#teaching', teachingVisit.getAttribute('href')],
  ['#literature', '#phone-poetry'],
  ['#about', '#phone-about'],
]);
const sectionLinks = [...primaryNavigation.querySelectorAll('a[href^="#"]')].map(link => [link, link.getAttribute('href')]);

function updateSectionDestinations() {
  for (const [link, original] of sectionLinks) {
    link.setAttribute('href', phoneBranches.matches ? compactSectionLinks.get(original) ?? original : original);
  }
}

updateSectionDestinations();
phoneBranches.addEventListener('change', updateSectionDestinations);

primaryNavigation.addEventListener('click', (event) => {
  if (event.defaultPrevented) return;
  const link = event.target.closest('a[href^="#"]');
  if (link) revealBranchForHash(link.hash);
});
function scrollToSectionHash() {
  const hash = window.location.hash;
  if (phoneBranches.matches && compactSectionLinks.has(hash)) {
    const target = hash === '#teaching' ? '#phone-teaching' : compactSectionLinks.get(hash);
    document.getElementById(target.slice(1))?.scrollIntoView();
    return;
  }
  revealBranchForHash(hash)?.scrollIntoView();
}

window.addEventListener('hashchange', scrollToSectionHash);
if (performance.getEntriesByType('navigation')[0]?.type !== 'reload') scrollToSectionHash();
