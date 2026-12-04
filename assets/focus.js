// The parent page already filters the pixels of an inline reading panel.
if (window.self !== window.top && window.name !== 'editorial-phone-preview') {
  document.documentElement.classList.add('embedded-edition');
  document.querySelector('.teaching-panel-back')?.addEventListener('click', (event) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    window.parent.postMessage({ type: 'lesson-close' }, location.protocol === 'file:' ? '*' : location.origin);
  });
}

document.addEventListener('pointerdown', () => {
  document.body.setAttribute('data-pointer-focus', '');
}, { capture: true, passive: true });

document.addEventListener('keydown', (event) => {
  if (['Tab', 'Enter', ' ', 'Escape', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) {
    document.body.removeAttribute('data-pointer-focus');
  }
}, { capture: true });
