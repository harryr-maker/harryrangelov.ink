const bookingAvailability = (() => {
  const preview = location.protocol === 'file:';
  const endpoint = '/.netlify/functions/booking-availability';

  async function loadWeek(monday) {
    if (preview) return new Set();
    const week = monday.toISOString().slice(0, 10);
    const response = await fetch(endpoint + '?week=' + week, { cache: 'no-store' });
    if (!response.ok) throw new Error('Availability could not be loaded');
    return new Set((await response.json()).booked);
  }

  let verificationWidget;
  let verificationSetup;

  function prepareVerification(container, language) {
    if (preview) return;
    if (verificationSetup) return verificationSetup;
    verificationSetup = (async () => {
      const response = await fetch(endpoint + '?challenge=booking', { cache: 'no-store' });
      if (!response.ok) throw new Error('Verification configuration unavailable');
      const { siteKey } = await response.json();
      if (!window.turnstile) {
        await new Promise((resolve, reject) => {
          const script = document.createElement('script');
          script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
          script.async = true;
          script.addEventListener('load', resolve, { once: true });
          script.addEventListener('error', () => {
            script.remove();
            reject(new Error('Verification script unavailable'));
          }, { once: true });
          document.head.append(script);
        });
      }
      verificationWidget = await new Promise((resolve, reject) => {
        window.turnstile.ready(() => {
          try {
            resolve(window.turnstile.render(container, {
              sitekey: siteKey, action: 'book_lesson', language, size: 'flexible',
            }));
          } catch (error) {
            reject(error);
          }
        });
      });
      return verificationWidget;
    })().catch(error => {
      verificationSetup = undefined;
      throw error;
    });
    return verificationSetup;
  }

  function verificationToken() {
    return verificationWidget == null ? '' : window.turnstile.getResponse(verificationWidget);
  }

  function resetVerification() {
    if (verificationWidget != null) window.turnstile.reset(verificationWidget);
  }

  async function reserve(details) {
    if (preview) throw new Error('Booking requires the hosted site');
    const response = await fetch('/.netlify/functions/booking-reserve', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(details),
    });
    if (response.status === 409) return null;
    if (response.status === 429) throw new Error('rate-limited');
    if (response.status === 403) throw new Error('verification');
    if (!response.ok) throw new Error('Reservation could not be made');
    return (await response.json()).reservation;
  }

  return { preview, loadWeek, prepareVerification, verificationToken, resetVerification, reserve };
})();
