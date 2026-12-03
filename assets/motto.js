(() => {
  const motto = document.querySelector('.motto-typing');
  const phrase = motto.textContent;
  const ending = phrase.endsWith(' Music') ? 'ally' : '';
  const fullPhrase = phrase + ending;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const homepageLink = motto.closest('#thinking-music > a');
  const phone = matchMedia('(max-width: 44rem)');
  const staticText = motto.firstElementChild;
  const displayText = (text) => homepageLink && phone.matches ? text.replace(' ', '\n') : text;
  const typed = document.createElement('span');
  typed.className = 'motto-animated';
  typed.setAttribute('aria-hidden', 'true');
  const mottoSpacer = document.createElement('span');
  mottoSpacer.className = 'motto-spacer';
  mottoSpacer.setAttribute('aria-hidden', 'true');
  const pulseDuration = 900;
  typed.style.setProperty('--motto-pulse-duration', `${pulseDuration}ms`);
  const frames = [
    ['', 3 * pulseDuration, true],
    ...Array.from(phrase, (_, index) => [phrase.slice(0, index + 1), 280]),
    [phrase, 4 * pulseDuration, true],
    ...Array.from(ending, (_, index) => [phrase + ending.slice(0, index + 1), 280]),
    ...(ending ? [[fullPhrase, 2 * pulseDuration, true]] : []),
    ...Array.from(fullPhrase.slice(1), (_, index) => [fullPhrase.slice(0, -index - 1), 235]),
  ];
  let typingTimer;

  function setMottoMotion() {
    clearTimeout(typingTimer);
    typed.remove();
    mottoSpacer.remove();
    if (homepageLink) {
      homepageLink.hidden = phone.matches;
      if (phone.matches) homepageLink.after(motto);
      else homepageLink.append(motto);
    }
    staticText.textContent = displayText(phone.matches && homepageLink ? fullPhrase : phrase);
    mottoSpacer.textContent = displayText(fullPhrase);
    if (motion.matches) return;
    motto.append(typed, mottoSpacer);
    let index = 0;
    function showFrame() {
      const [value, delay, pulse] = frames[index];
      typed.textContent = displayText(value);
      typed.classList.toggle('motto-pulsing', Boolean(pulse));
      index = (index + 1) % frames.length;
      typingTimer = setTimeout(showFrame, delay);
    }
    showFrame();
  }

  setMottoMotion();
  motion.addEventListener('change', setMottoMotion);
  if (homepageLink) phone.addEventListener('change', setMottoMotion);
})();
