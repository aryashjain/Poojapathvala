import { test } from 'node:test';
import assert from 'node:assert/strict';
import { festivalsOfYear, moonDaysOfYear, panchangForDay, cityBySlug, tithiIndex, siderealSun, rahukaal } from '../src/panchang.js';

const dates = (year) => Object.fromEntries(festivalsOfYear(year).map((f) => [f.key, f.iso]));

// Dates confirmed against published 2026 calendars (HinduTone, BankBazaar, Bajaj Finserv listings).
test('2026 festival dates match published calendars', () => {
  const d = dates(2026);
  assert.equal(d['maha-shivaratri'], '2026-02-15');
  assert.equal(d['holika-dahan'], '2026-03-03');
  assert.equal(d['holi'], '2026-03-04');
  assert.equal(d['chaitra-navratri'], '2026-03-19');
  assert.equal(d['ram-navami'], '2026-03-26');
  assert.equal(d['akshaya-tritiya'], '2026-04-19');
  assert.equal(d['raksha-bandhan'], '2026-08-28');
  assert.equal(d['janmashtami'], '2026-09-04');
  assert.equal(d['ganesh-chaturthi'], '2026-09-14');
  assert.equal(d['sharad-navratri'], '2026-10-11');
  assert.equal(d['dussehra'], '2026-10-20');
  assert.equal(d['diwali'], '2026-11-08');
});

test('2027 Diwali and Makar Sankranti match published calendars', () => {
  const d = dates(2027);
  assert.equal(d['diwali'], '2027-10-29');
  assert.equal(d['makar-sankranti'], '2027-01-14');
});

test('a year has 12 to 13 full moons, new moons and each Ekadashi', () => {
  for (const year of [2026, 2027]) {
    const days = moonDaysOfYear(year);
    const count = (k) => days.filter((x) => x.kind === k).length;
    assert.ok(count('purnima') >= 12 && count('purnima') <= 13);
    assert.ok(count('amavasya') >= 12 && count('amavasya') <= 13);
    assert.ok(count('shukla-ekadashi') >= 12 && count('shukla-ekadashi') <= 13);
    assert.ok(count('krishna-ekadashi') >= 12 && count('krishna-ekadashi') <= 13);
  }
});

test('sidereal sun is in Tula on Diwali 2026 and tithi is in range', () => {
  const ms = Date.UTC(2026, 10, 8, 12, 0);
  assert.equal(Math.floor(siderealSun(ms) / 30), 6);
  const idx = tithiIndex(ms);
  assert.ok(idx >= 0 && idx < 30);
});

test('daily Panchang gives sensible sunrise, sunset and Rahukaal for Delhi', () => {
  const p = panchangForDay(2026, 12, 10, cityBySlug('delhi'));
  const hm = (ms) => { const d = new Date(ms + 5.5 * 3600000); return d.getUTCHours() * 60 + d.getUTCMinutes(); };
  assert.ok(hm(p.sunrise) > 6 * 60 + 45 && hm(p.sunrise) < 7 * 60 + 20);
  assert.ok(hm(p.sunset) > 17 * 60 && hm(p.sunset) < 17 * 60 + 45);
  const r = rahukaal(p.vara, p.sunrise, p.sunset);
  assert.ok(r.end > r.start);
});
