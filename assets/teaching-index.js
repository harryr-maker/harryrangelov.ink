(() => {
  const index = document.querySelector('.teaching-index');
  const headings = index.querySelector('.branch-headings');
  const masthead = document.querySelector('.sticky-masthead');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const phone = matchMedia('(max-width: 44rem)');
  let opening = false;
  let activeLink;
  let navigation = 0;

  function closeLesson() {
    index.querySelector('.teaching-panel')?.remove();
    masthead.querySelector('.teaching-panel-back')?.remove();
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
    }
  });

  headings.addEventListener('click', (event) => {
    const link = event.target.closest('.branch-heading');
    if (!link || event.button !== 0 || event.metaKey || event.ctrlKey ||
        event.shiftKey || event.altKey) return;

    if (phone.matches || link.hasAttribute('data-open-separately')) return;
    event.preventDefault();
    if (opening) return;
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

    const panel = document.createElement('section');
    panel.className = 'teaching-panel';
    const back = document.createElement('button');
    back.type = 'button';
    back.className = 'back-link teaching-panel-back';
    back.textContent = document.documentElement.lang === 'bg' ? 'Към уроците' : 'Back to Lessons';
    const frame = document.createElement('iframe');
    frame.title = link.innerText.replace(/\s+/g, ' ').trim();
    const frameContainer = document.createElement('div');
    frameContainer.className = 'teaching-frame';
    frameContainer.append(frame);
    panel.append(frameContainer);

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
      masthead.append(back);
      if (!phone.matches) back.focus({ preventScroll: true });
      else if (focusTitle) frame.focus({ preventScroll: true });
      panel.scrollIntoView({ block: 'start', behavior: motion.matches ? 'instant' : 'smooth' });
    } finally {
      if (currentNavigation === navigation) opening = false;
    }
  }
})();
