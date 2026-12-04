const datedForms = new Set([
  'piano-lessons-booking',
  'music-theory-booking',
  'academic-reading-writing-booking',
]);

export default async function handleBooking(request) {
  const { payload } = await request.json();
  const data = payload?.data;
  const form = payload?.form_name || data?.['form-name'];
  const requestedTime = data?.['requested-time'];
  if (!datedForms.has(form) || !payload?.id || typeof requestedTime !== 'string' ||
      !/^\d{4}-\d{2}-\d{2} at \d{2}:\d{2} \(Sofia time\)$/.test(requestedTime)) {
    return new Response(null, { status: 204 });
  }

  const endpoint = process.env.BOOKING_CALENDAR_WEBHOOK_URL;
  if (!endpoint || !/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec\/[a-f0-9-]{72}$/i.test(endpoint)) {
    throw new Error('Booking calendar endpoint is missing or invalid');
  }

  let response;
  try {
    response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: payload.id,
        form_name: form,
        data: { 'requested-time': requestedTime },
      }),
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    throw new Error('Could not reach the booking calendar endpoint');
  }

  if (!response.ok) {
    throw new Error(`Booking calendar request failed (HTTP ${response.status})`);
  }

  const result = (await response.text()).trim();
  if (result !== 'Recorded') {
    const reason = result === 'Ignored' ? 'authorization check' :
      result === 'No dated lesson' ? 'booking validation' : 'unexpected response';
    throw new Error(`Booking calendar did not record the event (${reason})`);
  }

  return new Response(null, { status: 204 });
}
