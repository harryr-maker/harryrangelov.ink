// The parent page already filters the pixels of an inline reading panel.
if (window.self !== window.top && window.name !== 'editorial-phone-preview') {
  document.documentElement.classList.add('embedded-edition');
}

document.addEventListener('pointerdown', () => {
  document.body.setAttribute('data-pointer-focus', '');
}, { capture: true, passive: true });

document.addEventListener('keydown', (event) => {
  if (['Tab', 'Enter', ' ', 'Escape', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) {
    document.body.removeAttribute('data-pointer-focus');
  }
}, { capture: true });
