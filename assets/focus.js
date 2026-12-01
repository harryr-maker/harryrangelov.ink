document.addEventListener('pointerdown', () => {
  document.body.setAttribute('data-pointer-focus', '');
}, { capture: true, passive: true });

document.addEventListener('keydown', (event) => {
  if (['Tab', 'Enter', ' ', 'Escape', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) {
    document.body.removeAttribute('data-pointer-focus');
  }
}, { capture: true });
