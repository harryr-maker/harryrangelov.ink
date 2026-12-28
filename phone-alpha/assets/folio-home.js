(() => {
  function showSection(hash) {
    const section = document.getElementById(hash.slice(1));
    if (section?.matches('.phone-directory > details')) section.open = true;
  }

  document.querySelector('.site-masthead').addEventListener('click', event => {
    const link = event.target.closest('a[href^="#phone-"]');
    if (link) showSection(link.hash);
  });
  window.addEventListener('hashchange', () => showSection(location.hash));
  showSection(location.hash);
})();
