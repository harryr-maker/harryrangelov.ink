const masthead = document.querySelector('.sticky-masthead');
const primaryNavigation = masthead.querySelector('#primary-navigation');
const phoneBranches = matchMedia('(max-width: 62rem)');
const locale = document.documentElement.lang;

const motion = matchMedia('(prefers-reduced-motion: reduce)');

const sections = document.querySelector('.sections');
const branchHeadings = document.createElement('div');
branchHeadings.className = 'branch-headings';
branchHeadings.setAttribute('role', 'group');
branchHeadings.setAttribute('aria-label', ({ bg: 'Разгледайте сайта', fr: 'Explorer le site' })[locale] ?? 'Explore the website');
const canopy = document.createElement('div');
canopy.className = 'branch-canopy';
const visibleBranchHeight = 60;
canopy.style.setProperty('--branch-visible-fraction', visibleBranchHeight / 100);
let activeBranch;

const branches = [...sections.querySelectorAll(':scope > .section:not([hidden])')].map((section, index) => {
  const destination = section.querySelector('[data-branch-link]');
  const button = document.createElement(destination ? 'a' : 'button');
  if (destination) {
    button.href = destination.href;
  } else {
    button.type = 'button';
    button.setAttribute('aria-controls', section.id);
    button.setAttribute('aria-expanded', 'false');
  }
  button.className = 'branch-heading';
  const label = document.createElement('span');
  label.className = 'heading-with-tree';
  const text = document.createElement('span');
  text.className = 'underline-label';
  const heading = section.querySelector('h2').textContent.trim();
  text.textContent = heading;
  label.append(text);
  button.append(label);
  section.hidden = true;
  branchHeadings.append(button);
  const slot = createDecorativeBranch(button, index, visibleBranchHeight);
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
    if (destination) return;
    if (activeBranch === branch) {
      closeBranch();
      return;
    }
    openBranch(branch);
    if (!phoneBranches.matches) scrollToBranches();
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
  activeBranch = undefined;
  sections.removeAttribute('data-branch-open');
  markCurrentSection('');
}

function openBranch(branch) {
  if (activeBranch === branch) return;
  if (activeBranch?.section.contains(document.activeElement)) branch.button.focus({ preventScroll: true });
  closeBranch();
  activeBranch = branch;
  branch.section.hidden = false;
  branch.preview.hidden = false;
  branch.reveal.hidden = false;
  branch.button.setAttribute('aria-expanded', 'true');
  sections.setAttribute('data-branch-open', '');
  markCurrentSection('#' + branch.section.id);
}

function revealBranchForHash(hash) {
  const id = hash.slice(1);
  const target = document.getElementById(id);
  const branch = branches.find(({ section }) => section.contains(target));
  if (branch?.button.matches('button')) openBranch(branch);
  return branch ? target : null;
}

sections.style.setProperty('--heading-columns', branches.length);
sections.prepend(branchHeadings, canopy);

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
}

arrangeBranches();
phoneBranches.addEventListener('change', arrangeBranches);
const compactSectionLinks = new Map([
  ['#research', '#phone-research'],
  ['#music', '#phone-music'],
  ['#literature', '#phone-poetry'],
  ['#about', '#phone-about'],
]);
const sectionLinks = [...primaryNavigation.querySelectorAll('a[href^="#"]')].map(link => [link, link.getAttribute('href')]);
const branchNavigationLinks = new Map(sectionLinks);
const aboutLink = primaryNavigation.querySelector('a[href^="about."]');
if (aboutLink) branchNavigationLinks.set(aboutLink, '#about');

function markCurrentSection(hash) {
  for (const [link, desktop] of branchNavigationLinks) {
    if (hash === desktop || hash === compactSectionLinks.get(desktop)) {
      link.setAttribute('aria-current', 'location');
    } else {
      link.removeAttribute('aria-current');
    }
  }
}

const directory = document.querySelector('.phone-directory');
directory?.addEventListener('toggle', (event) => {
  const details = event.target;
  if (!phoneBranches.matches || !details.matches('.phone-directory > details')) return;
  const current = details.open ? details : directory.querySelector('details[open]');
  markCurrentSection(current ? '#' + current.id : '');
}, true);

function updateSectionDestinations() {
  for (const [link, original] of sectionLinks) {
    link.setAttribute('href', phoneBranches.matches ? compactSectionLinks.get(original) ?? original : original);
  }
}

updateSectionDestinations();
phoneBranches.addEventListener('change', updateSectionDestinations);

let keyboardSectionHash;
primaryNavigation.addEventListener('click', (event) => {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey ||
      event.ctrlKey || event.shiftKey || event.altKey) return;
  const link = event.target.closest('a[href^="#"]');
  if (!link) return;
  const keyboardActivation = event.detail === 0;
  if (link.hash === location.hash) {
    event.preventDefault();
    scrollToSectionHash(keyboardActivation);
  } else {
    keyboardSectionHash = keyboardActivation ? link.hash : undefined;
  }
});

function scrollToSectionHash(focusHeading = false) {
  let hash = location.hash;
  markCurrentSection(hash);
  const sectionEntry = [...compactSectionLinks].find(([desktop, compact]) =>
    hash === desktop || hash === compact
  );
  if (sectionEntry) {
    const [desktop, compact] = sectionEntry;
    if (phoneBranches.matches) {
      const details = document.getElementById(compact.slice(1));
      if (details) {
        details.open = true;
        const summary = details.querySelector('summary');
        if (focusHeading) summary.focus({ preventScroll: true });
        summary.scrollIntoView({ block: 'start' });
        return;
      }
    }
    hash = desktop;
  }
  const target = revealBranchForHash(hash);
  if (!target) return;
  if (activeBranch?.section === target) {
    if (focusHeading) activeBranch.button.focus({ preventScroll: true });
    activeBranch.button.scrollIntoView({ block: 'start' });
  } else {
    target.scrollIntoView({ block: 'start' });
  }
}

window.addEventListener('hashchange', () => {
  const focusHeading = keyboardSectionHash === location.hash;
  keyboardSectionHash = undefined;
  scrollToSectionHash(focusHeading);
});
// Let the browser finish its initial fragment scroll before revealing the section.
window.addEventListener('load', () => requestAnimationFrame(() => scrollToSectionHash()), { once: true });
