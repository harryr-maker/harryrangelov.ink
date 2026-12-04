(() => {
  const trigger = document.querySelector('.reader-contents-trigger');
  const dialog = document.querySelector('#reader-contents-dialog');
  const phone = matchMedia('(max-width: 44rem)');
  dialog.querySelector('nav').append(document.querySelector('#contents ol').cloneNode(true));

  function syncContents() {
    trigger.hidden = !phone.matches;
    if (!phone.matches && dialog.open) dialog.close();
  }

  trigger.addEventListener('click', () => dialog.showModal());
  dialog.addEventListener('click', (event) => {
    if (event.target.closest('a[href^="#poem-"]')) dialog.close();
  });
  phone.addEventListener('change', syncContents);
  syncContents();
})();
