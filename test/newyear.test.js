import { test } from 'node:test';
import assert from 'node:assert/strict';
import { signFromDate, parseDob, lifePathNumber, buildReading, SIGNS, SIGN_BY_KEY } from '../src/newyear.js';
import { newYearPage } from '../src/newyear-page.js';

test('signFromDate uses the sign start dates, with Capricorn at the year end', () => {
  const key = (m, d) => signFromDate(m, d).key;
  assert.equal(key(1, 1), 'capricorn');
  assert.equal(key(1, 19), 'capricorn');
  assert.equal(key(1, 20), 'aquarius');
  assert.equal(key(2, 18), 'aquarius');
  assert.equal(key(2, 19), 'pisces');
  assert.equal(key(3, 20), 'pisces');
  assert.equal(key(3, 21), 'aries');
  assert.equal(key(7, 23), 'leo');
  assert.equal(key(7, 22), 'cancer');
  assert.equal(key(11, 21), 'scorpio');
  assert.equal(key(11, 22), 'sagittarius');
  assert.equal(key(12, 21), 'sagittarius');
  assert.equal(key(12, 22), 'capricorn');
  assert.equal(key(12, 31), 'capricorn');
});

test('every sign has a name, element and a start date', () => {
  assert.equal(SIGNS.length, 12);
  for (const s of SIGNS) {
    assert.ok(s.name && s.element && s.start.length === 2, s.key);
  }
});

test('parseDob accepts real dates and rejects bad or out-of-range ones', () => {
  assert.deepEqual(parseDob('2000-01-01'), { ok: true, iso: '2000-01-01', year: 2000, month: 1, day: 1 });
  assert.equal(parseDob('2000-02-30').ok, false);
  assert.equal(parseDob('2001-02-29').ok, false);
  assert.equal(parseDob('2000-13-01').ok, false);
  assert.equal(parseDob('1919-12-31').ok, false);
  assert.equal(parseDob('2027-01-01').ok, false);
  assert.equal(parseDob('01/01/2000').ok, false);
  assert.equal(parseDob(null).ok, false);
});

test('lifePathNumber reduces digits and keeps master numbers 11 and 22', () => {
  assert.equal(lifePathNumber('1990-05-15'), 3); // 1+9+9+0+0+5+1+5 = 30 -> 3
  assert.equal(lifePathNumber('2000-01-08'), 11); // 11 stays
  assert.equal(lifePathNumber('1999-12-31'), 8); // 1+9+9+9+1+2+3+1 = 35 -> 3+5 = 8
});

test('buildReading is deterministic for the same date and sign', () => {
  const a = buildReading({ dob: '1995-07-04', signKey: 'cancer' });
  const b = buildReading({ dob: '1995-07-04', signKey: 'cancer' });
  assert.deepEqual(a, b);
});

test('each life area has a theme, a detail and a positive step', () => {
  const r = buildReading({ dob: '1995-07-04', signKey: 'cancer' });
  for (const area of [r.love, r.career, r.life]) {
    assert.ok(area.theme.length > 40, 'theme');
    assert.ok(area.detail.length > 40, 'detail');
    assert.ok(area.advice.length > 20, 'advice');
  }
});

test('readings never use a negative word in the area text', () => {
  const negative = /\b(bad|worse|fail|loss|lose|lost|danger|crisis|betray|illness|disaster|problem|trouble|struggle|painful)\b/i;
  for (let i = 0; i < 200; i++) {
    const dob = `${1920 + (i % 100)}-${String((i % 12) + 1).padStart(2, '0')}-${String((i % 27) + 1).padStart(2, '0')}`;
    const r = buildReading({ dob });
    for (const area of [r.love, r.career, r.life]) {
      assert.doesNotMatch(area.theme + ' ' + area.detail + ' ' + area.advice, negative);
    }
    assert.doesNotMatch(r.opener, negative);
  }
});

test('buildReading works out the sign from the date when none is chosen', () => {
  const r = buildReading({ dob: '1995-07-04', signKey: '' });
  assert.equal(r.sign.key, 'cancer');
  assert.equal(r.signWasWorkedOut, true);
  const chosen = buildReading({ dob: '1995-07-04', signKey: 'leo' });
  assert.equal(chosen.sign.key, 'leo');
  assert.equal(chosen.signWasWorkedOut, false);
});

test('buildReading returns null for an invalid date and gives the age in 2027', () => {
  assert.equal(buildReading({ dob: 'nope' }), null);
  const r = buildReading({ dob: '1990-03-01' });
  assert.equal(r.age, 37);
  assert.ok(r.luckyNumber >= 1 && r.luckyNumber <= 9);
  assert.ok(SIGN_BY_KEY[r.sign.key]);
});

test('newYearPage shows the form and how-it-works with no input', () => {
  const html = newYearPage({ origin: 'https://example.test' });
  assert.match(html, /New Year 2027 Prediction Mania/);
  assert.match(html, /name="dob"/);
  assert.match(html, /How it works/);
  assert.doesNotMatch(html, /class="ny-result"/);
});

test('newYearPage renders a reading for valid input', () => {
  const html = newYearPage({ origin: 'https://example.test', dob: '1995-07-04', sign: '' });
  assert.match(html, /class="ny-result"/);
  assert.match(html, /Cancer in 2027/);
  assert.match(html, /Love/);
  assert.match(html, /Career/);
  assert.match(html, /Try this:/);
  assert.match(html, /<svg class="ny-icon"/);
  assert.doesNotMatch(html, /[♈-♓]/u);
  assert.match(html, /For fun and reflection only/);
});

test('newYearPage shows an error and escapes input for an invalid date', () => {
  const html = newYearPage({ origin: 'https://example.test', dob: '"><script>alert(1)</script>', sign: '' });
  assert.match(html, /class="ny-error"/);
  assert.doesNotMatch(html, /<script>alert/);
});
