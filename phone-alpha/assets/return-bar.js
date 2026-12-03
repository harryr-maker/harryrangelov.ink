const returnBar = document.querySelector('.return-masthead');
let lastScroll = Math.max(0, window.scrollY);
let movement = 0;
const embeddedLesson = window.parent !== window && document.body.classList.contains('lesson-page');
const phone = matchMedia('(max-width: 44rem)');

function setReturnBarHidden(hidden) {
  const changed = returnBar.classList.contains('return-masthead-hidden') !== hidden;
  returnBar.classList.toggle('return-masthead-hidden', hidden);
  if (changed && embeddedLesson && phone.matches) {
    const parentOrigin = location.protocol === 'file:' ? '*' : location.origin;
    window.parent.postMessage({ type: 'lesson-header-visibility', hidden }, parentOrigin);
  }
}

window.addEventListener('scroll', () => {
  const scroll = Math.max(0, window.scrollY);
  const delta = scroll - lastScroll;
  lastScroll = scroll;
  if (delta && Math.sign(delta) !== Math.sign(movement)) movement = 0;
  movement += delta;
  if (scroll < 16 || movement < -12) setReturnBarHidden(false);
  else if (movement > 12) setReturnBarHidden(true);
}, { passive: true });

if (embeddedLesson) {
  let touchStart;
  document.addEventListener('touchstart', (event) => {
    touchStart = phone.matches && event.touches.length === 1 && !event.target.closest('dialog')
      ? event.touches[0].clientY : undefined;
  }, { passive: true });
  document.addEventListener('touchmove', (event) => {
    if (touchStart === undefined || event.touches.length !== 1) return;
    const y = event.touches[0].clientY;
    if (Math.abs(y - touchStart) < 18) return;
    setReturnBarHidden(y < touchStart);
    touchStart = y;
  }, { passive: true });
}
