// New Year 2027 Prediction page: a date of birth and a sign in, a golden general reading out.
import { layout } from './templates.js';
import { escapeHtml } from './markdown.js';
import { SIGNS, READING_YEAR, buildReading } from './newyear.js';

const e = escapeHtml;

function signOptions(selected) {
  const auto = '<option value=""' + (selected === '' ? ' selected' : '') + '>Not sure: work it out from my date</option>';
  return auto + SIGNS.map((s) =>
    '<option value="' + s.key + '"' + (selected === s.key ? ' selected' : '') + '>' + e(s.glyph + ' ' + s.name) + '</option>').join('');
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

function sectionCard(title, text, icon) {
  return (
    '<article class="ny-card ny-topic"><h3><span class="ny-topic-icon" aria-hidden="true">' + icon + '</span> ' + e(title) + '</h3>' +
    '<p>' + e(text) + '</p></article>'
  );
}

function resultHtml(r) {
  return (
    '<section class="ny-result" aria-labelledby="ny-result-title">' +
    '<div class="ny-card ny-seal">' +
    '<p class="ny-glyph" aria-hidden="true">' + e(r.sign.glyph) + '</p>' +
    '<h2 id="ny-result-title">' + e(r.sign.name) + ' in ' + READING_YEAR + '</h2>' +
    '<p class="ny-opener">' + e(r.opener) + '</p>' +
    (r.signWasWorkedOut ? '<p class="ny-note">Your sign was worked out from your date of birth.</p>' : '') +
    '<ul class="ny-stats">' +
    '<li><span>Life path</span><strong>' + r.lifePath + '</strong></li>' +
    '<li><span>Age in ' + READING_YEAR + '</span><strong>' + r.age + '</strong></li>' +
    '<li><span>Lucky number</span><strong>' + r.luckyNumber + '</strong></li>' +
    '<li><span>Lucky colour</span><strong>' + e(r.luckyColour) + '</strong></li>' +
    '</ul>' +
    '<p class="ny-note">Life path ' + r.lifePath + ': ' + e(r.lifePathMeaning) + '</p>' +
    '</div>' +
    '<div class="ny-topics">' +
    sectionCard('Love', r.love, '♡') +
    sectionCard('Career', r.career, '✦') +
    sectionCard('Life', r.life, '☾') +
    '</div>' +
    '<p class="ny-disclaimer">' + e(r.disclaimer) + '</p>' +
    '</section>'
  );
}

function howItWorks() {
  return (
    '<section class="ny-card ny-how" aria-labelledby="ny-how-title"><h2 id="ny-how-title">How it works</h2>' +
    '<ol><li>Enter your date of birth.</li><li>Pick your sign, or leave it blank and we will work it out.</li>' +
    '<li>Read your love, career and life outlook for ' + READING_YEAR + ', with a lucky number and colour.</li></ol>' +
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
    '<p class="lede">Share your date of birth and sign, and read your love, career and life outlook for the year ahead.</p></header>' +
    '<section class="ny-card ny-form-card" aria-labelledby="ny-form-title"><h2 id="ny-form-title">Your details</h2>' +
    form(hasInput ? (reading ? reading.iso : String(dob)) : '', signKey) + '</section>' +
    output +
    '<p class="ny-links"><a href="/moon">Moon phase</a> · <a href="/panchang">Panchang</a> · <a href="/tarot">Tarot reader</a></p>';

  const description = 'Your New Year ' + READING_YEAR + ' prediction by date of birth and horoscope sign: a general, fun reading on love, career and life, with a lucky number and colour.';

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
