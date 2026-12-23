// New Year 2027 Prediction page: a date of birth and a sign in, a golden, positive general reading out.
import { layout } from './templates.js';
import { escapeHtml } from './markdown.js';
import { SIGNS, READING_YEAR, buildReading } from './newyear.js';

const e = escapeHtml;

// Line icons drawn in SVG, so they look the same on every phone and browser (no emoji).
const SVG_OPEN = '<svg class="ny-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">';
const ICON_PATHS = {
  love: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
  career: '<path d="M12 3l2.6 5.6 6 .8-4.4 4.1 1.1 6L12 16.8 6.7 19.5l1.1-6L3.4 9.4l6-.8z"/>',
  life: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  fire: '<path d="M12 3c1 3.5 4.5 5 4.5 9.5A4.5 4.5 0 0 1 12 17a4.5 4.5 0 0 1-4.5-4.5C7.5 9.5 9.5 8 10 6c.5 1.5 1 2 2 2.5C12 6.5 11.5 4.5 12 3z"/>',
  earth: '<path d="M3 19l6-10 3 5 2-3 7 8z"/>',
  air: '<path d="M4 9h10a3 3 0 1 0-3-3M4 15h14a3 3 0 1 1-3 3M4 12h6"/>',
  water: '<path d="M3 9c2 0 2-2 4-2s2 2 4 2 2-2 4-2 2 2 4 2M3 15c2 0 2-2 4-2s2 2 4 2 2-2 4-2 2 2 4 2"/>',
};

function icon(name) {
  return SVG_OPEN + (ICON_PATHS[name] || '') + '</svg>';
}

function signOptions(selected) {
  const auto = '<option value=""' + (selected === '' ? ' selected' : '') + '>Not sure: work it out from my date</option>';
  return auto + SIGNS.map((s) =>
    '<option value="' + s.key + '"' + (selected === s.key ? ' selected' : '') + '>' + e(s.name) + '</option>').join('');
}

function form(dob, sign) {
  return (
    '<form class="ny-form" method="get" action="/new-year-2027">' +
    '<label class="ny-field"><span>Date of birth</span>' +
    '<input type="date" name="dob" required min="1920-01-01" max="' + (READING_YEAR - 1) + '-12-31" value="' + e(dob) + '"></label>' +
    '<label class="ny-field"><span>Your horoscope sign</span>' +
    '<select name="sign">' + signOptions(sign) + '</select></label>' +
    '<button type="submit" class="ny-btn">Reveal my ' + READING_YEAR + '</button>' +
    '</form>'
  );
}

function areaCard(title, area, iconName) {
  return (
    '<article class="ny-card ny-topic"><h3>' + icon(iconName) + '<span>' + e(title) + '</span></h3>' +
    '<p class="ny-theme">' + e(area.theme) + '</p>' +
    '<p>' + e(area.detail) + '</p>' +
    '<p class="ny-advice"><strong>Try this:</strong> ' + e(area.advice) + '</p></article>'
  );
}

function resultHtml(r) {
  return (
    '<section class="ny-result" aria-labelledby="ny-result-title">' +
    '<div class="ny-card ny-seal">' +
    '<div class="ny-seal-icon">' + icon(r.element) + '</div>' +
    '<p class="ny-eyebrow-small">Your sign</p>' +
    '<h2 id="ny-result-title">' + e(r.sign.name) + ' in ' + READING_YEAR + '</h2>' +
    '<p class="ny-opener">' + e(r.opener) + '</p>' +
    (r.signWasWorkedOut ? '<p class="ny-note">Your sign was worked out from your date of birth.</p>' : '') +
    '<ul class="ny-stats">' +
    '<li><span>Life path</span><strong>' + r.lifePath + '</strong></li>' +
    '<li><span>Age in ' + READING_YEAR + '</span><strong>' + r.age + '</strong></li>' +
    '<li><span>Lucky number</span><strong>' + r.luckyNumber + '</strong></li>' +
    '<li><span>Lucky colour</span><strong>' + e(r.luckyColour) + '</strong></li>' +
    '</ul>' +
    '<p class="ny-life-path"><strong>Life path ' + r.lifePath + '.</strong> ' + e(r.lifePathMeaning) + '</p>' +
    '</div>' +
    '<h2 class="ny-section-title">Your ' + READING_YEAR + ' in three areas</h2>' +
    '<div class="ny-topics">' +
    areaCard('Love', r.love, 'love') +
    areaCard('Career', r.career, 'career') +
    areaCard('Life', r.life, 'life') +
    '</div>' +
    '<p class="ny-disclaimer">' + e(r.disclaimer) + '</p>' +
    '</section>'
  );
}

function howItWorks() {
  return (
    '<section class="ny-card ny-how" aria-labelledby="ny-how-title"><h2 id="ny-how-title">How it works</h2>' +
    '<ol><li>Enter your date of birth.</li><li>Pick your sign, or leave it blank and we will work it out.</li>' +
    '<li>Read a positive outlook for love, career and life in ' + READING_YEAR + ', with a lucky number and colour, and one small step for each area.</li></ol>' +
    '<p class="ny-note">Nothing you enter is stored. The same details always give the same reading, so you can share the link.</p></section>'
  );
}

export function newYearPage({ origin, dob = null, sign = null }) {
  const hasInput = dob !== null && dob !== '';
  const signKey = sign ?? '';
  const reading = hasInput ? buildReading({ dob, signKey }) : null;

  let output = '';
  if (hasInput && !reading) {
    output = '<p class="ny-error" role="alert">Please enter a real date of birth between 1920 and ' + (READING_YEAR - 1) + '.</p>';
  } else if (reading) {
    output = resultHtml(reading);
  } else {
    output = howItWorks();
  }

  const body =
    '<div class="ny-stars" aria-hidden="true"></div>' +
    '<header class="page-head ny-head"><p class="eyebrow">New Year ' + READING_YEAR + '</p>' +
    '<h1>New Year ' + READING_YEAR + ' Prediction Mania</h1>' +
    '<p class="lede">Share your date of birth and sign, and read a positive outlook for love, career and life in the year ahead.</p></header>' +
    '<section class="ny-card ny-form-card" aria-labelledby="ny-form-title"><h2 id="ny-form-title">Your details</h2>' +
    form(hasInput ? (reading ? reading.iso : String(dob)) : '', signKey) + '</section>' +
    output +
    '<p class="ny-links"><a href="/moon">Moon phase</a> · <a href="/panchang">Panchang</a> · <a href="/tarot">Tarot reader</a></p>';

  const description = 'Your positive New Year ' + READING_YEAR + ' prediction by date of birth and horoscope sign: love, career and life, with a lucky number, colour and one small step for each area.';

  return layout({
    lang: 'en',
    origin,
    path: '/new-year-2027',
    title: 'New Year ' + READING_YEAR + ' Prediction: Love, Career and Life · Poojapathvala',
    description,
    body,
    bodyClass: 'ny-page',
    showLangToggle: false,
    extraCss: ['/newyear.css'],
    copy: [],
  });
}
