(() => {
  const stylesheet = document.getElementById('lessons-compact-styles');
  const halfScreen = Math.ceil((screen.availWidth || screen.width || 0) * 0.53);
  const compact = matchMedia(`(max-width: 62rem), (max-width: ${halfScreen}px)`);
  const desktop = matchMedia('(width > 44rem) and (hover: hover) and (pointer: fine)');

  if (stylesheet) {
    window.lessonsCompactMedia = compact;
    stylesheet.media = compact.media;
  }

  function updateLayout() {
    const root = document.documentElement;
    if (stylesheet) root.toggleAttribute('data-lessons-compact', compact.matches);
    root.toggleAttribute('data-desktop-split', compact.matches && desktop.matches);
  }

  updateLayout();
  compact.addEventListener('change', updateLayout);
  desktop.addEventListener('change', updateLayout);
})();
