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

  async function reserve(details) {
    if (preview) throw new Error('Booking requires the hosted site');
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(details),
    });
    if (response.status === 409) return null;
    if (!response.ok) throw new Error('Reservation could not be made');
    return (await response.json()).reservation;
  }

  return { preview, loadWeek, reserve };
})();
