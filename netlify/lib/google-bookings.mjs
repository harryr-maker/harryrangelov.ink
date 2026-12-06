import { sign } from 'node:crypto';

const tokenUrl = 'https://oauth2.googleapis.com/token';

export async function calendarToken() {
  let assertion;
  try {
    const key = JSON.parse(process.env.BOOKING_GOOGLE_SERVICE_ACCOUNT_JSON || '');
    if (key.type !== 'service_account' || !key.client_email || !key.private_key) {
      throw new Error('Invalid service account key');
    }

    const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url');
    const issued = Math.floor(Date.now() / 1000);
    const claims = {
      iss: key.client_email,
      scope: 'https://www.googleapis.com/auth/calendar.events',
      aud: tokenUrl,
      iat: issued,
      exp: issued + 300,
    };
    const header = { alg: 'RS256', typ: 'JWT', kid: key.private_key_id };
    const unsigned = encode(header) + '.' + encode(claims);
    assertion = unsigned + '.' + sign('RSA-SHA256', Buffer.from(unsigned), key.private_key).toString('base64url');
  } catch {
    throw new Error('Booking service account credentials are missing or invalid');
  }

  const response = await fetch(tokenUrl, {
    method: 'POST',
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }),
    signal: AbortSignal.timeout(3500),
  });
  if (!response.ok) throw new Error(`Booking Google authentication failed (HTTP ${response.status})`);
  const { access_token: token } = await response.json();
  if (!token) throw new Error('Google did not return a booking access token');
  return token;
}
