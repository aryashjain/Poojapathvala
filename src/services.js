// Booking requests and provider applications (Phase 1: no payments). Each list lives under its own KV key,
// newest first, capped. Personal details are stored only so the team can reply.
export const SERVICES = [
  { id: 'pandit-video', name: 'Pandit video session', desc: 'A live video call with a pandit for guidance, a sankalp, or a short puja.' },
  { id: 'astro-session', name: 'Astrology session', desc: 'A video or phone consultation with an astrologer. For reflection, not medical, legal or financial advice.' },
  { id: 'pooja-online', name: 'Pooja booking (online)', desc: 'A pandit leads a pooja for you over video, at a time that suits you.' },
];
const SERVICE_IDS = SERVICES.map((s) => s.id);
const LIMITS = { name: 80, contact: 120, notes: 1000, city: 80, languages: 80, experience: 500 };
const KEY_BOOKINGS = 'bookings';
const KEY_PROVIDERS = 'providers';
const MAX_STORED = 500;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^\+?[0-9 ()-]{8,20}$/;

function clean(v) { return String(v ?? '').replace(/\r\n?/g, '\n').trim(); }

export function validateBooking(fields) {
  const v = {
    name: clean(fields.name), contact: clean(fields.contact), service: clean(fields.service),
    date: clean(fields.date), time: clean(fields.time), language: clean(fields.language), notes: clean(fields.notes),
  };
  const errors = {};
  if (!v.name) errors.name = 'Please enter your name.';
  else if (v.name.length > LIMITS.name) errors.name = 'Name is too long.';
  if (!v.contact) errors.contact = 'Please enter a phone number or email so we can reply.';
  else if (v.contact.length > LIMITS.contact || !(EMAIL.test(v.contact) || PHONE.test(v.contact))) errors.contact = 'Enter a valid phone number or email.';
  if (!SERVICE_IDS.includes(v.service)) errors.service = 'Please choose a service.';
  if (v.notes.length > LIMITS.notes) errors.notes = 'Notes are too long.';
  if (fields.consent !== 'yes') errors.consent = 'Please confirm that you agree to be contacted about this request.';
  return { ok: Object.keys(errors).length === 0, errors, values: v, value: { ...v, createdAt: new Date().toISOString() } };
}

export function validateProvider(fields) {
  const v = {
    name: clean(fields.name), contact: clean(fields.contact), city: clean(fields.city),
    languages: clean(fields.languages), experience: clean(fields.experience),
    services: SERVICE_IDS.filter((id) => fields['service_' + id] === 'yes'),
  };
  const errors = {};
  if (!v.name) errors.name = 'Please enter your name.';
  else if (v.name.length > LIMITS.name) errors.name = 'Name is too long.';
  if (!v.contact || v.contact.length > LIMITS.contact || !(EMAIL.test(v.contact) || PHONE.test(v.contact))) errors.contact = 'Enter a valid phone number or email.';
  if (!v.city || v.city.length > LIMITS.city) errors.city = 'Please enter your city.';
  if (!v.languages || v.languages.length > LIMITS.languages) errors.languages = 'Please list the languages you speak.';
  if (!v.experience || v.experience.length > LIMITS.experience) errors.experience = 'Please describe your training and experience (up to 500 characters).';
  if (v.services.length === 0) errors.services = 'Choose at least one service you offer.';
  if (fields.consent !== 'yes') errors.consent = 'Please confirm that the details are correct and that you agree to be contacted.';
  return { ok: Object.keys(errors).length === 0, errors, values: v, value: { ...v, createdAt: new Date().toISOString() } };
}

async function readList(env, key) {
  if (!env || !env.LIBRARY) return [];
  const stored = await env.LIBRARY.get(key, 'json');
  return Array.isArray(stored) ? stored : [];
}
async function appendList(env, key, record) {
  const current = await readList(env, key);
  await env.LIBRARY.put(key, JSON.stringify([record, ...current].slice(0, MAX_STORED)));
}
export const listBookings = (env) => readList(env, KEY_BOOKINGS);
export const listProviders = (env) => readList(env, KEY_PROVIDERS);
export const saveBooking = (env, record) => appendList(env, KEY_BOOKINGS, record);
export const saveProvider = (env, record) => appendList(env, KEY_PROVIDERS, record);
