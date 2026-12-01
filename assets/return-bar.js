const returnBar = document.querySelector('.return-masthead');
let lastScroll = Math.max(0, window.scrollY);
let movement = 0;

window.addEventListener('scroll', () => {
  const scroll = Math.max(0, window.scrollY);
  const delta = scroll - lastScroll;
  lastScroll = scroll;
  if (delta && Math.sign(delta) !== Math.sign(movement)) movement = 0;
  movement += delta;
  if (scroll < 16 || movement < -12) returnBar.classList.remove('return-masthead-hidden');
  else if (movement > 12) returnBar.classList.add('return-masthead-hidden');
}, { passive: true });
