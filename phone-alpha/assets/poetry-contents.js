(() => {
  const layout = document.querySelector('.mirror-layout');
  const trigger = layout.querySelector('.reader-contents-trigger');
  const dialog = layout.querySelector('#reader-contents-dialog');
  if (typeof dialog.showModal !== 'function') return;

  dialog.querySelector('nav').append(layout.querySelector('#contents ol').cloneNode(true));
  layout.classList.add('mirror-contents-ready');
  trigger.hidden = false;

  trigger.addEventListener('click', () => dialog.showModal());
  dialog.addEventListener('click', (event) => {
    if (event.target.closest('a[href^="#poem-"]')) dialog.close();
  });
  window.addEventListener('resize', () => {
    if (dialog.open && getComputedStyle(trigger).display === 'none') dialog.close();
  });
})();
