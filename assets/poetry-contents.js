(() => {
  const layout = document.querySelector('.mirror-layout');
  const contents = layout.querySelector('#contents');
  const trigger = layout.querySelector('.reader-contents-trigger');
  const dialog = layout.querySelector('#reader-contents-dialog');
  const poems = [...layout.querySelectorAll('.mirror-poems > .poem')];
  const poemColumn = layout.querySelector('.mirror-poems');
  const footer = document.querySelector('body > footer');
  const pager = layout.querySelector('.poem-pagination');
  const previous = pager.querySelector('.poem-previous');
  const next = pager.querySelector('.poem-next');
  const poemIndex = new Map(poems.map((poem, index) => ['#' + poem.id, index]));
  const languageLinks = [...document.querySelectorAll('.edition-languages a[hreflang]')]
    .map(link => [link, link.getAttribute('href')]);
  const progressDescription = ({
    bg: (current, total) => `Стихотворение ${current} от ${total}`,
    fr: (current, total) => `Poème ${current} sur ${total}`,
  })[document.documentElement.lang] ?? ((current, total) => `Poem ${current} of ${total}`);
  const triggerLabel = document.createElement('span');
  triggerLabel.className = 'poem-contents-label';
  triggerLabel.append(...trigger.childNodes);
  trigger.append(triggerLabel);
  const triggerProgress = createProgressIndicator();
  const railProgress = createProgressIndicator();
  triggerLabel.append(triggerProgress.element);
  contents.querySelector('#contents-title').after(railProgress.element);
  let activeIndex = -1;

  function createProgressIndicator() {
    const element = document.createElement('span');
    element.className = 'poem-progress';
    const count = document.createElement('span');
    count.setAttribute('aria-hidden', 'true');
    const description = document.createElement('span');
    description.className = 'visually-hidden';
    element.append(count, description);
    return { element, count, description };
  }

  if (typeof dialog.showModal === 'function') {
    dialog.querySelector('nav').append(contents.querySelector('ol').cloneNode(true));
    layout.classList.add('mirror-contents-ready');
    trigger.hidden = false;
    const phoneLayout = matchMedia('(width <= 44rem)');
    function placeContentsButton() {
      if (phoneLayout.matches) pager.insertBefore(trigger, next);
      else layout.insertBefore(trigger, dialog);
    }
    placeContentsButton();
    phoneLayout.addEventListener('change', () => {
      placeContentsButton();
      positionPager();
    });
    trigger.addEventListener('click', () => dialog.showModal());
    window.addEventListener('resize', () => {
      if (dialog.open && getComputedStyle(trigger).display === 'none') dialog.close();
    });
  }

  const contentsLinks = [...layout.querySelectorAll('#contents a, #reader-contents-dialog nav a')];

  function setPagerLink(link, index) {
    const poem = poems[index];
    link.hidden = !poem;
    if (poem) link.setAttribute('href', '#' + poem.id);
    else link.removeAttribute('href');
  }

  function positionPager() {
    const viewport = window.visualViewport;
    const screenHeight = viewport && viewport.scale === 1 ? viewport.height : window.innerHeight;
    const pagerBounds = pager.getBoundingClientRect();
    const zoom = pager.offsetHeight ? pagerBounds.height / pager.offsetHeight : 1;
    const footerHeight = footer?.getBoundingClientRect().height ?? 0;
    const columnTop = poemColumn.getBoundingClientRect().top + window.scrollY;
    const availableHeight = Math.max(0, (screenHeight - footerHeight - columnTop - 2) / zoom);
    layout.style.setProperty('--poem-rail-height', `${availableHeight}px`);
  }

  function showPoem(index, moveFocus = false) {
    activeIndex = index;
    const poem = poems[index];
    for (const entry of poems) entry.hidden = entry !== poem;
    for (const { count, description } of [triggerProgress, railProgress]) {
      count.textContent = `${index + 1} / ${poems.length}`;
      description.textContent = progressDescription(index + 1, poems.length);
    }
    for (const [link, href] of languageLinks) {
      link.setAttribute('href', href + '#' + poem.id);
    }
    for (const link of contentsLinks) {
      if (link.hash === '#' + poem.id) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
    setPagerLink(previous, index - 1);
    setPagerLink(next, index + 1);
    positionPager();
    if (moveFocus) {
      poem.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    }
  }

  layout.addEventListener('click', (event) => {
    const link = event.target.closest('#contents a, #reader-contents-dialog nav a, .poem-pagination a');
    if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const index = poemIndex.get(link.hash);
    if (index === undefined) return;
    event.preventDefault();
    if (link.hash !== location.hash) history.pushState(null, '', link.hash);
    if (dialog.open) dialog.close();
    showPoem(index, true);
  });

  window.addEventListener('hashchange', () => {
    const index = poemIndex.get(location.hash) ?? 0;
    if (index !== activeIndex) showPoem(index, true);
  });
  const initial = poemIndex.get(location.hash);
  pager.hidden = false;
  showPoem(initial ?? 0);
  if (initial !== undefined) requestAnimationFrame(() => window.scrollTo(0, 0));
  document.fonts?.ready.then(positionPager);
  window.addEventListener('resize', positionPager);
  window.visualViewport?.addEventListener('resize', positionPager);
})();
