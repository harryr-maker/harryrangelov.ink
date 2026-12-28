(() => {
  const hover = matchMedia('(hover: hover)');

  for (const title of document.querySelectorAll('.recent-writings .recent-publication-title-text')) {
    const link = title.closest('a');
    const underlines = document.createElement('span');
    underlines.className = 'recent-publication-underlines';
    underlines.setAttribute('aria-hidden', 'true');
    link.append(underlines);

    function drawUnderlines() {
      const bounds = link.getBoundingClientRect();
      const lines = [...title.getClientRects()].filter(line => line.width > 0);
      if (!lines.length) return;

      const fragments = lines.map((line, index) => {
        const underline = document.createElement('span');
        underline.className = 'recent-publication-underline';
        underline.style.left = `${line.left - bounds.left}px`;
        underline.style.top = `${line.bottom - bounds.top - 3}px`;
        underline.style.width = `${line.width}px`;
        underline.style.setProperty('--underline-row', index);
        return underline;
      });
      underlines.replaceChildren(...fragments);
      link.setAttribute('data-sequential-underline', '');
    }

    link.addEventListener('pointerenter', event => {
      if (hover.matches && event.pointerType !== 'touch') drawUnderlines();
    });
    link.addEventListener('focus', () => {
      if (link.matches(':focus-visible')) drawUnderlines();
    });
  }
})();
