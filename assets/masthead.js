(() => {
  const masthead = document.querySelector('.sticky-masthead');

  function setScrollOffset() {
    const scale = Number.parseFloat(getComputedStyle(masthead).zoom) || 1;
    const height = Math.ceil(masthead.offsetHeight * scale);
    document.documentElement.style.setProperty('--masthead-height', `${height}px`);
  }

  setScrollOffset();
  new ResizeObserver(setScrollOffset).observe(masthead);

  const menuToggle = masthead.querySelector('.mobile-menu-toggle');
  if (menuToggle) {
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
