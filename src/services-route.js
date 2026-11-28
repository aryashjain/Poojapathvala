// Work with us: a service page with a booking request form, and a provider sign-up form. No payments in Phase 1.
import * as view from './templates.js';
import { html, redirect } from './http.js';
import { validateBooking, validateProvider, saveBooking, saveProvider, SERVICES } from './services.js';

const MAX_FORM_BYTES = 20000;

export async function handleServices(request, env, url, origin, parts) {
  const page = parts[1] || '';
  if (page === '' && request.method === 'GET') {
    return html(view.servicesPage({ origin, sent: url.searchParams.get('sent') === '1' }), 200, 'no-store');
  }
  if (page === 'join' && request.method === 'GET') {
    return html(view.joinPage({ origin, sent: url.searchParams.get('sent') === '1' }), 200, 'no-store');
  }
  if (request.method !== 'POST' || !['book', 'join'].includes(page)) {
    return new Response('Not found', { status: 404 });
  }
  if (!env.LIBRARY) return new Response('Service unavailable', { status: 503 });
  if (request.headers.get('origin') !== origin) return new Response('Forbidden', { status: 403 });
  if (Number(request.headers.get('content-length') || 0) > MAX_FORM_BYTES) return new Response('Form too large', { status: 413 });

  let form;
  try { form = await request.formData(); } catch { return new Response('Bad request', { status: 400 }); }
  const fields = Object.fromEntries([...form.entries()].filter(([, v]) => typeof v === 'string'));

  // Honeypot: bots fill the hidden "website" field. Pretend success.
  if (fields.website) return redirect('/services' + (page === 'join' ? '/join' : '') + '?sent=1');

  if (page === 'book') {
    const result = validateBooking(fields);
    if (!result.ok) return html(view.servicesPage({ origin, values: result.values, errors: result.errors }), 400, 'no-store');
    await saveBooking(env, result.value);
    return redirect('/services?sent=1');
  }
  const result = validateProvider(fields);
  if (!result.ok) return html(view.joinPage({ origin, values: result.values, errors: result.errors }), 400, 'no-store');
  await saveProvider(env, result.value);
  return redirect('/services/join?sent=1');
}

export { SERVICES };
