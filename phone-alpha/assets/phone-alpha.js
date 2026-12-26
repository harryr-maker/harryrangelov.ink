(() => {
  const phone = matchMedia('(max-width: 44rem)');
  const lessons = document.documentElement.lang === 'bg' ? 'teaching.bg.html' : 'teaching.html';
  const sectionLinks = [...document.querySelectorAll('.section-nav > a[href*="#"]')];
  const desktopLinks = sectionLinks.map(link => link.getAttribute('href'));

  function configureNavigation() {
    sectionLinks.forEach((link, index) => {
      const original = desktopLinks[index];
      const [page, section] = original.split('#');
      const target = { research: 'phone-research', literature: 'phone-poetry', about: 'phone-about' }[section];
      link.toggleAttribute('data-alpha-mobile-hidden', phone.matches && section === 'music');
      if (phone.matches && target) link.setAttribute('href', `${page}#${target}`);
      else if (phone.matches && section === 'teaching') link.href = lessons;
      else link.setAttribute('href', original);
    });
  }

  configureNavigation();
  phone.addEventListener('change', configureNavigation);
})();
