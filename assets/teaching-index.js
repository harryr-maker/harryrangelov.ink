(() => {
  const index = document.querySelector('.teaching-index');
  const headings = index.querySelector('.branch-headings');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const phone = matchMedia('(max-width: 44rem)');
  let opening = false;
  let activeLink;
  let navigation = 0;

  function closeLesson() {
    index.querySelector('.teaching-panel')?.remove();
    headings.hidden = false;
    activeLink?.focus();
    activeLink = undefined;
  }

  window.addEventListener('message', (event) => {
    const frame = index.querySelector('.teaching-panel iframe');
    const origin = location.protocol === 'file:' ? 'null' : location.origin;
    if (!frame || event.source !== frame.contentWindow || event.origin !== origin) return;
    if (event.data?.type === 'lesson-booking-visibility' && typeof event.data.open === 'boolean') {
      frame.toggleAttribute('data-booking-open', event.data.open);
    } else if (event.data?.type === 'lesson-header-visibility' && typeof event.data.hidden === 'boolean') {
      frame.closest('.teaching-panel').querySelector('.teaching-panel-bar')
        .toggleAttribute('data-scroll-hidden', event.data.hidden);
    }
  });

  headings.addEventListener('click', (event) => {
    const link = event.target.closest('.branch-heading:not([data-open-separately])');
    if (!link || event.button !== 0 || event.metaKey || event.ctrlKey ||
        event.shiftKey || event.altKey) return;

    event.preventDefault();
    if (opening) return;
    if (phone.matches) history.pushState({ editorialLesson: link.getAttribute('href') }, '');
    void openLesson(link, event.detail === 0);
  });

  window.addEventListener('popstate', (event) => {
    navigation++;
    opening = false;
    closeLesson();
    const restored = Array.from(headings.querySelectorAll('.branch-heading')).find(
      (link) => link.getAttribute('href') === event.state?.editorialLesson
    );
    if (restored) void openLesson(restored, false, false);
  });

  async function openLesson(link, focusTitle, animate = true) {
    const currentNavigation = ++navigation;
    opening = true;
    activeLink = link;

    const title = document.createElement('h2');
    title.textContent = link.innerText.replace(/\s+/g, ' ').trim();
    title.className = 'branch-heading teaching-panel-title';
    title.tabIndex = -1;
    const panel = document.createElement('section');
    panel.className = 'teaching-panel';
    const back = document.createElement('button');
    back.type = 'button';
    back.className = 'back-link';
    back.textContent = document.documentElement.lang === 'bg' ? 'Към уроците' : 'Back to Lessons';
    const bar = document.createElement('header');
    bar.className = 'teaching-panel-bar';
    bar.append(title, back);
    const frame = document.createElement('iframe');
    frame.title = title.textContent;
    const frameContainer = document.createElement('div');
    frameContainer.className = 'teaching-frame';
    frameContainer.append(frame);
    panel.append(bar, frameContainer);

    back.addEventListener('click', () => {
      if (history.state?.editorialLesson) history.back();
      else closeLesson();
    });

    try {
      if (animate && !motion.matches && typeof link.animate === 'function') {
        const leaving = [...headings.children].filter((item) => !item.contains(link));
        const animations = leaving.map((item) => item.animate(
          [{ opacity: 1 }, { opacity: 0, transform: 'translateY(2rem)' }],
          { duration: 280, easing: 'ease-in', fill: 'forwards' }
        ));
        await Promise.allSettled(animations.map((animation) => animation.finished));
        for (const animation of animations) animation.cancel();
      }

      if (currentNavigation !== navigation) return;
      headings.hidden = true;
      frame.src = link.href;
      index.append(panel);
      if (!phone.matches) back.focus({ preventScroll: true });
      else if (focusTitle) title.focus({ preventScroll: true });
      panel.scrollIntoView({ block: 'start', behavior: motion.matches ? 'instant' : 'smooth' });
    } finally {
      if (currentNavigation === navigation) opening = false;
    }
  }
})();
