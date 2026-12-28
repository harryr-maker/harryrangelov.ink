(() => {
  const masthead = document.querySelector('.sticky-masthead');

  function setScrollOffset() {
    const scale = Number.parseFloat(getComputedStyle(masthead).zoom) || 1;
    const height = Math.ceil(masthead.offsetHeight * scale);
    document.documentElement.style.setProperty('--masthead-height', `${height}px`);
  }

  setScrollOffset();
  new ResizeObserver(setScrollOffset).observe(masthead);

  if (location.protocol === 'https:') {
    masthead.querySelector('.edition-languages')?.addEventListener('click', (event) => {
      const language = event.target.closest('a[hreflang]')?.hreflang;
      if (!['en', 'bg', 'fr'].includes(language)) return;
      document.cookie = `site_language=${language}; Path=/; Max-Age=31536000; SameSite=Lax; Secure`;
    });
  }

  const menuToggle = masthead.querySelector('.mobile-menu-toggle');
  if (menuToggle) {
    const primaryNavigation = masthead.querySelector('#primary-navigation');
    for (const link of primaryNavigation.querySelectorAll('a')) {
      const wrapper = document.createElement('span');
      const label = document.createElement('span');
      label.className = 'underline-label';
      label.append(...link.childNodes);
      wrapper.append(label);
      link.append(wrapper);
    }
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
  }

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
})();
