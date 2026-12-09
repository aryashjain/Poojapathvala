// Tarot reader stylesheet and game script, served from /assets/tarot.css and /assets/tarot.js.
// Cards are drawn with original styling; no third-party card artwork is used.

export const TAROT_CSS = `
.btn { display: inline-block; font: inherit; font-family: var(--sans); font-size: .95rem; font-weight: 600; padding: .7rem 1.3rem; border: 0; border-radius: 999px; background: var(--accent); color: #fff; cursor: pointer; text-decoration: none; }
.btn:hover { filter: brightness(1.06); text-decoration: none; }
.btn-ghost { background: transparent; color: var(--accent); border: 1px solid var(--line); }
.muted { color: var(--muted); font-family: var(--sans); font-size: .9rem; }
.disclaimer { font-family: var(--sans); font-size: .85rem; color: var(--muted); border-left: 3px solid var(--accent); padding-left: .8rem; margin: 1.2rem 0; }

.spreads { display: flex; flex-wrap: wrap; gap: .5rem; margin: 1.2rem 0 0; }
.spread { font-family: var(--sans); font-size: .9rem; padding: .5rem .95rem; border: 1px solid var(--line); border-radius: 999px; background: var(--surface); color: var(--ink); cursor: pointer; }
.spread[aria-pressed="true"] { background: var(--accent); border-color: var(--accent); color: #fff; }
.reader-actions { display: flex; flex-wrap: wrap; align-items: center; gap: .6rem; margin: .5rem 0 1rem; }
.streak { margin-left: auto; font-family: var(--sans); font-size: .9rem; font-weight: 700; color: var(--accent); }
.status { font-family: var(--sans); font-size: .95rem; color: var(--muted); }
.reading-actions { display: flex; flex-wrap: wrap; gap: .6rem; margin: 1rem 0 0; }
.reading-actions[hidden] { display: none; }
.btn:disabled { opacity: .6; cursor: default; filter: none; }
.btn-small { padding: .4rem .9rem; font-size: .85rem; }
.summary { margin: 0 0 1rem; padding: 1.1rem 1.3rem; border-radius: 16px; background: var(--surface); border: 1px solid var(--line); font-family: var(--sans); }
.summary h3 { margin: 0 0 .4rem; font-size: 1.05rem; }
.summary-headline { font-family: var(--serif); font-size: 1.15rem; margin: 0 0 .5rem; }
.summary-lines { margin: 0 0 .6rem; padding-left: 1.1rem; line-height: 1.55; }
.summary p { margin: .35rem 0; font-size: .95rem; line-height: 1.5; }
.summary-prompt { color: var(--accent); }
.reading-cards { list-style: none; padding: 0; margin: 1rem 0 0; font-family: var(--sans); font-size: .95rem; line-height: 1.8; }
.saved { margin-top: 2rem; }
.saved[hidden] { display: none; }
.saved h2 { font-size: 1.2rem; margin: 0 0 .6rem; }
.saved-list { list-style: none; padding: 0; margin: 0; display: grid; gap: .7rem; }
.saved-item { padding: .9rem 1.1rem; border-radius: 14px; background: var(--surface); border: 1px solid var(--line); font-family: var(--sans); }
.saved-head, .saved-detail { margin: 0 0 .3rem; font-size: .92rem; line-height: 1.5; }
.saved-detail { color: var(--muted); }
.saved-actions { display: flex; flex-wrap: wrap; gap: .45rem; margin-top: .5rem; }

/* The face-down row: tap a card to choose it. Overlaps slightly and scrolls sideways on small screens. */
.fan { display: flex; align-items: center; justify-content: center; overflow-x: auto; padding: 1.6rem 1rem 1.4rem; margin: .5rem 0 0; border-radius: 16px; background: linear-gradient(180deg, #1b1726, #110e19); border: 1px solid #2d2640; box-shadow: inset 0 0 40px rgba(0, 0, 0, .35); -webkit-overflow-scrolling: touch; }
.fan:empty { display: none; }
.fan .tcard { width: 92px; height: 138px; flex: none; margin-left: -64px; }
.fan .tcard:first-child { margin-left: 0; }
.fan .tcard.pick { transition: transform .35s cubic-bezier(.2, .8, .2, 1); }
.fan .tcard.pick:active { transform: translateY(-4px) scale(.96); transition-duration: .08s; }
.fan .tcard.pick:hover, .fan .tcard.pick:focus-visible { transform: translateY(-14px); z-index: 2; }
.fan .tcard-back { font-size: .8rem; }

.stage { display: flex; flex-wrap: wrap; gap: 1rem; justify-content: center; min-height: 240px; margin: 1.5rem 0; }
.slot { display: flex; flex-direction: column; align-items: center; gap: .5rem; }
.position { font-family: var(--sans); font-size: .75rem; letter-spacing: .1em; text-transform: uppercase; color: var(--muted); }

.tcard { width: 150px; height: 230px; perspective: 900px; cursor: pointer; outline: none; }
.tcard:focus-visible { box-shadow: 0 0 0 3px var(--accent-soft); border-radius: 12px; }
.tcard-inner { position: relative; width: 100%; height: 100%; transform-style: preserve-3d; transition: transform .9s cubic-bezier(.3, 1.25, .45, 1); }
.tcard.flipped .tcard-inner { transform: rotateY(180deg); }
.tcard-back, .tcard-face { position: absolute; inset: 0; border-radius: 12px; backface-visibility: hidden; -webkit-backface-visibility: hidden; box-shadow: 0 10px 22px rgba(0, 0, 0, .18); }
.tcard-back { display: grid; place-items: center; background: radial-gradient(circle at 50% 40%, #3b2f5c, #1d1733 70%); color: #f4e6c4; border: 3px double #c9a45c; font-size: 1rem; letter-spacing: .3em; }
.tcard-face { transform: rotateY(180deg); display: flex; align-items: center; justify-content: center; padding: .6rem; border: 3px double #c9a45c; background: linear-gradient(160deg, #fff8e8, #f1e1bd); color: #2a2118; }
.tcard.suit-major .tcard-face { background: linear-gradient(160deg, #f7f0ff, #dccbff); }
.tcard.suit-wands .tcard-face { background: linear-gradient(160deg, #fff1e6, #f7c79b); }
.tcard.suit-cups .tcard-face { background: linear-gradient(160deg, #eaf6ff, #b9dcf5); }
.tcard.suit-swords .tcard-face { background: linear-gradient(160deg, #f2f4f7, #c8cfd9); }
.tcard.suit-pentacles .tcard-face { background: linear-gradient(160deg, #f3f8e8, #c9dfa3); }
.tcard-content { display: flex; flex-direction: column; align-items: center; gap: .35rem; text-align: center; transition: transform .3s; }
.tcard-face.rev .tcard-content { transform: rotate(180deg); }
.tcard-num { font-family: var(--serif); font-size: .95rem; letter-spacing: .08em; }
.tcard-glyph { font-size: 2rem; line-height: 1; }
.tcard-name { font-family: var(--serif); font-weight: 700; font-size: .95rem; line-height: 1.2; }

.results { margin-top: .5rem; }
.result { padding: 1rem 1.2rem; margin-bottom: .8rem; background: var(--surface); border: 1px solid var(--line); border-radius: 14px; }
.result h3 { margin: 0 0 .35rem; font-size: 1.05rem; }
.result p { margin: .3rem 0; }
.rev-tag { margin-left: .4rem; font-family: var(--sans); font-size: .72rem; letter-spacing: .08em; text-transform: uppercase; color: var(--accent); }
.verdict { font-family: var(--sans); }
.done { font-family: var(--sans); font-weight: 700; color: var(--accent); }
.fate { margin: 0 0 1rem; padding: 1.1rem 1.3rem; border-radius: 16px; background: linear-gradient(170deg, #1b1726, #0e0c15); color: #f1e4c3; font-family: var(--sans); box-shadow: 0 12px 28px rgba(0, 0, 0, .25); }
.fate p { margin: .25rem 0; }
.fate-score { font-size: .95rem; color: #cfc6b0; }
.fate-score strong { font-family: var(--serif); font-size: 1.6rem; color: #f1e4c3; }
.fate-pct { font-size: .95rem; color: #cfc6b0; }
.fate-pct strong { font-size: 1.2rem; color: #d9a85b; }
.fate-pct span { margin-left: .4rem; font-size: .78rem; letter-spacing: .12em; text-transform: uppercase; color: #8a7f66; }
.fate-detail { font-size: .85rem; color: #b8ad93; }
.fate-note { font-size: .75rem; color: #7d7360; line-height: 1.5; }

.card-pair { display: flex; flex-wrap: wrap; gap: 1.5rem; justify-content: center; margin: 1.5rem 0; }
.card-pair figure { margin: 0; display: flex; flex-direction: column; align-items: center; gap: .5rem; }
.card-pair figcaption { font-family: var(--sans); font-size: .8rem; color: var(--muted); }
.card-links { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: .4rem .8rem; }
.card-links a { font-family: var(--sans); font-size: .92rem; color: var(--ink); }
.library { margin-top: 2rem; }
.reader-more { margin: 2rem 0 0; }

/* Reader steps */
.step-block { margin: 0 0 1.8rem; }
.step-title { display: flex; align-items: center; gap: .6rem; margin: 0 0 .7rem; font-family: var(--sans); font-size: 1.02rem; font-weight: 700; color: var(--ink); }
.step-no { display: inline-grid; place-items: center; width: 26px; height: 26px; border-radius: 50%; background: var(--accent); color: #fff; font-size: .85rem; font-weight: 700; flex: none; }
.field-help { display: block; font-family: var(--sans); font-size: .88rem; color: var(--muted); margin: 0 0 .5rem; }
textarea.question-input { height: auto; min-height: 84px; padding: .8rem 1rem; line-height: 1.5; resize: vertical; max-width: 100%; }
.spread-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: .6rem; }
.spread-option { display: flex; flex-direction: column; align-items: flex-start; gap: .25rem; text-align: left; padding: .85rem 1rem; font: inherit; font-family: var(--sans); background: var(--surface); color: var(--ink); border: 1px solid var(--line); border-radius: 14px; cursor: pointer; transition: border-color .15s ease, box-shadow .15s ease; }
.spread-option strong { font-size: .95rem; }
.spread-option span { font-size: .84rem; line-height: 1.4; color: var(--muted); }
.spread-option:hover { border-color: var(--muted); }
.spread-option:focus-visible { outline: 3px solid var(--accent-soft); outline-offset: 2px; }
.spread-option[aria-pressed="true"] { border-color: var(--accent); box-shadow: 0 0 0 3px var(--accent-soft); }
.spread-option[aria-pressed="true"] strong { color: var(--accent); }
.back-chooser { margin: 0; }
.tarot-note { margin: 3rem 0 0; padding-top: 1rem; border-top: 1px solid var(--line); font-family: var(--sans); font-size: .82rem; color: var(--muted); }
.stage:empty { display: none; }

/* Deck row: the 78 cards as dark, heavy tiles */
.deck-row { display: flex; overflow-x: auto; padding: 1.8rem 1.4rem 1.6rem; margin: 1rem 0 0; border-radius: 18px; border: 1px solid #241f33; background: radial-gradient(ellipse at 50% 0%, #1e1a2b, #09080d 72%); box-shadow: inset 0 0 50px rgba(0, 0, 0, .75), 0 18px 40px rgba(0, 0, 0, .25); -webkit-overflow-scrolling: touch; }
.lib-card { position: relative; flex: none; width: 118px; height: 184px; margin-left: 10px; display: flex; flex-direction: column; align-items: center; justify-content: space-between; padding: 14px 8px 12px; text-decoration: none; color: #cfc6b0; background: linear-gradient(175deg, #1c1c26 0%, #0b0b11 55%, #050508 100%); border: 2px solid #3b3a4c; border-radius: 12px; box-shadow: 0 16px 26px rgba(0, 0, 0, .7), inset 0 0 0 4px #0b0b11, inset 0 0 0 5px #2a2a3a; transition: transform .2s ease, border-color .2s ease; }
.lib-card:first-child { margin-left: 0; }
.lib-card:hover, .lib-card:focus-visible { transform: translateY(-12px); z-index: 2; border-color: #a8864a; color: #f1e4c3; text-decoration: none; }
.lib-card.suit-major { border-color: #4a3c66; }
.lib-card.suit-wands { border-color: #5a2c1c; }
.lib-card.suit-cups { border-color: #1f3c5a; }
.lib-card.suit-swords { border-color: #4a4f5c; }
.lib-card.suit-pentacles { border-color: #3a4a24; }
.lib-glyph { font-size: 1.5rem; line-height: 1; }
.lib-name { font-family: var(--serif); font-size: .92rem; font-weight: 700; line-height: 1.2; text-align: center; }
.lib-suit { font-family: var(--sans); font-size: .6rem; letter-spacing: .14em; text-transform: uppercase; color: #8a7f66; }

/* Before you begin */
.tips { margin: 1.5rem 0; padding: 1.1rem 1.3rem; background: var(--surface); border: 1px solid var(--line); border-radius: 16px; font-family: var(--sans); }
.tips h2 { font-size: 1.05rem; margin: 0 0 .5rem; }
.tips ol { margin: 0; padding-left: 1.3em; font-size: .92rem; line-height: 1.6; }

/* Question and card-back colours */
/* Question and card-back colours */
.question-label { display: block; font-family: var(--sans); font-size: .9rem; font-weight: 700; color: var(--ink); margin: 0 0 .5rem; }
.question-input { display: block; width: min(100%, 560px); height: 48px; padding: 0 1rem; font: inherit; font-family: var(--sans); font-size: 1rem; color: var(--ink); background: var(--surface); border: 1px solid var(--line); border-radius: 12px; box-shadow: 0 1px 2px rgba(0, 0, 0, .04); }
.question-input::placeholder { color: var(--muted); opacity: .8; }
.question-input:hover { border-color: var(--muted); }
.question-input:focus { outline: none; border-color: var(--accent); box-shadow: 0 0 0 3px var(--accent-soft); }
.back-chooser { display: flex; align-items: center; gap: .6rem; margin: 1.1rem 0 1.4rem; }
.back-chooser::before { content: "Card back"; font-family: var(--sans); font-size: .85rem; font-weight: 600; color: var(--muted); margin-right: .2rem; }
.swatch { width: 34px; height: 46px; padding: 0; border-radius: 8px; border: 2px solid transparent; box-shadow: 0 1px 3px rgba(0, 0, 0, .2); cursor: pointer; transition: transform .15s ease; }
.swatch:hover { transform: translateY(-2px); }
.swatch:focus-visible { outline: 3px solid var(--accent-soft); outline-offset: 2px; }
.swatch[aria-pressed="true"] { border-color: var(--ink); box-shadow: 0 0 0 3px var(--accent-soft); }
.swatch-1 { background: linear-gradient(160deg, #3b2f5c, #1d1733); }
.swatch-2 { background: linear-gradient(160deg, #8a6a2b, #4a3614); }
.swatch-3 { background: linear-gradient(160deg, #2f6b6b, #173636); }
.swatch-4 { background: linear-gradient(160deg, #7a3550, #3d1a2a); }
.fan.back-2 .tcard-back { background: radial-gradient(circle at 50% 40%, #8a6a2b, #4a3614 70%); }
.fan.back-3 .tcard-back { background: radial-gradient(circle at 50% 40%, #2f6b6b, #173636 70%); }
.fan.back-4 .tcard-back { background: radial-gradient(circle at 50% 40%, #7a3550, #3d1a2a 70%); }

/* Shuffle animation */
.fan.shuffling .tcard { animation: tarot-shuffle .65s ease; }
@keyframes tarot-shuffle { 0% { transform: translateX(0); } 40% { transform: translateX(-26px) rotate(-3deg); } 70% { transform: translateX(18px) rotate(3deg); } 100% { transform: translateX(0); } }
.question { font-family: var(--sans); margin: 0 0 .8rem; }
`;

export const TAROT_JS = `
(function () {
  'use strict';
  var dataEl = document.getElementById('tarot-data');
  if (!dataEl) return;
  var data = JSON.parse(dataEl.textContent);
  var cards = data.cards;
  var spreads = data.spreads;
  var fanEl = document.getElementById('tarot-fan');
  var stage = document.getElementById('tarot-stage');
  var results = document.getElementById('tarot-results');
  var status = document.getElementById('tarot-status');
  var streakEl = document.getElementById('tarot-streak');
  var actionsEl = document.getElementById('tarot-actions');
  var saveBtn = document.getElementById('tarot-save');
  var shareBtn = document.getElementById('tarot-share');
  var savedEl = document.getElementById('tarot-saved');
  var savedList = document.getElementById('tarot-saved-list');
  var FAN_SIZE = 22;
  var SAVED_KEY = 'tarot-saved';
  var MAX_SAVED = 20;
  var current = 'three';
  var deck = [];
  var fan = [];
  var table = [];
  var lastReading = null;
  var viewingSaved = false;

  var ROMAN = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI'];
  var RANK = { 1: 'Ace', 11: 'Page', 12: 'Knight', 13: 'Queen', 14: 'King' };
  var GLYPH = { major: '✦', wands: '🔥', cups: '🌊', swords: '⚔', pentacles: '✺' };
  var REFLECT = {
    daily: 'What would change if you carried this card with you today?',
    three: 'What from the past are you ready to release, and what does the present need from you?',
    yesno: 'If the answer were certain, what would your next small step be?',
    love: 'What does the outcome card ask of you in this relationship?',
    career: 'Which part of the advice can you act on this week?',
  };

  function esc(text) {
    return String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function numberLabel(card) {
    return card.arcana === 'major' ? ROMAN[card.number] : (RANK[card.number] || String(card.number));
  }
  function randomInt(max) {
    var values = new Uint32Array(1);
    crypto.getRandomValues(values);
    return values[0] % max;
  }
  function shuffle(list) {
    var copy = list.slice();
    for (var i = copy.length - 1; i > 0; i--) {
      var j = randomInt(i + 1);
      var tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }
  function keyActivates(handler) {
    return function (event) {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        handler();
      }
    };
  }
  function buzz(ms) {
    try { if (navigator.vibrate) navigator.vibrate(ms); } catch (error) {}
  }
  function needed() {
    return spreads[current].positions.length;
  }
  function reshuffle() {
    deck = shuffle(cards);
  }

  // The row of face-down cards. Tap one to choose it.
  function fill() {
    if (deck.length < FAN_SIZE) reshuffle();
    fan = deck.splice(0, FAN_SIZE).map(function (card) {
      return { card: card, reversed: randomInt(100) < 30, el: null };
    });
    renderFan();
  }
  function renderFan() {
    fanEl.innerHTML = '';
    fan.forEach(function (item, index) {
      var el = document.createElement('div');
      el.className = 'tcard pick';
      el.setAttribute('role', 'button');
      el.setAttribute('tabindex', '0');
      el.setAttribute('aria-label', 'Choose face-down card ' + (index + 1));
      el.innerHTML = '<div class="tcard-inner"><div class="tcard-back" aria-hidden="true"><span>☽ ✦ ☾</span></div></div>';
      var pick = function () { choose(item); };
      el.addEventListener('click', pick);
      el.addEventListener('keydown', keyActivates(pick));
      fanEl.appendChild(el);
    });
  }

  function buildFace(item, position) {
    var card = item.card;
    var el = document.createElement('div');
    el.className = 'tcard suit-' + card.suit;
    el.setAttribute('aria-label', spreads[current].positions[position] + ': ' + card.name);
    el.innerHTML =
      '<div class="tcard-inner">' +
      '<div class="tcard-back" aria-hidden="true"><span>☽ ✦ ☾</span></div>' +
      '<div class="tcard-face' + (item.reversed ? ' rev' : '') + '"><div class="tcard-content">' +
      '<span class="tcard-num">' + esc(numberLabel(card)) + '</span>' +
      '<span class="tcard-glyph" aria-hidden="true">' + GLYPH[card.suit] + '</span>' +
      '<span class="tcard-name">' + esc(card.name) + '</span>' +
      '</div></div></div>';
    return el;
  }

  // The chosen card travels from its place in the row to its slot, then turns over.
  function flyIn(el, from) {
    if (!from) {
      requestAnimationFrame(function () { el.classList.add('flipped'); });
      return;
    }
    var to = el.getBoundingClientRect();
    var dx = from.left - to.left, dy = from.top - to.top;
    el.style.transition = 'none';
    el.style.transform = 'translate(' + dx + 'px,' + dy + 'px) scale(1.08)';
    void el.offsetWidth;
    el.style.transition = 'transform .7s cubic-bezier(.2,.8,.2,1)';
    el.style.transform = '';
    setTimeout(function () { el.classList.add('flipped'); }, 460);
  }

  // Choosing a card: it leaves the row, flies to its position and turns over.
  function choose(item) {
    if (table.length >= needed()) return;
    var index = fan.indexOf(item);
    if (index === -1) return;
    var source = fanEl.children[index];
    var from = source ? source.getBoundingClientRect() : null;
    fan.splice(index, 1);
    table.push(item);
    var position = table.length - 1;

    var slot = document.createElement('div');
    slot.className = 'slot';
    var label = document.createElement('span');
    label.className = 'position';
    label.textContent = spreads[current].positions[position];
    slot.appendChild(label);
    var el = buildFace(item, position);
    slot.appendChild(el);
    stage.appendChild(slot);
    flyIn(el, from);
    buzz(12);
    addResult(position);

    renderFan();
    if (table.length < needed()) {
      status.textContent = 'Picked ' + table.length + ' of ' + needed() + '. Choose the next card from the row.';
    } else {
      finish();
    }
  }

  function meaningOf(item) {
    var topic = (current === 'love' || current === 'career') ? item.card[current] : null;
    if (topic) return topic[item.reversed ? 1 : 0];
    return item.reversed ? item.card.reversed : item.card.upright;
  }
  function verdict(item) {
    var base = item.card.tone === 'p' ? 'Yes' : item.card.tone === 'n' ? 'No' : 'Maybe';
    if (base === 'Maybe' || !item.reversed) return base;
    return base === 'Yes' ? 'No' : 'Yes';
  }
  function addResult(position) {
    var item = table[position];
    var box = document.createElement('article');
    box.className = 'result';
    var html =
      '<h3>' + esc(spreads[current].positions[position]) + ': ' + esc(item.card.name) +
      (item.reversed ? '<span class="rev-tag">Reversed</span>' : '') + '</h3>' +
      '<p>' + esc(meaningOf(item)) + '</p>';
    if (current === 'yesno') html += '<p class="verdict">Answer: <strong>' + verdict(item) + '</strong></p>';
    html += '<p><a href="/tarot/card/' + esc(item.card.id) + '">Full card page</a></p>';
    box.innerHTML = html;
    results.appendChild(box);
  }

  function readStorage(key) {
    try { return localStorage.getItem(key); } catch (error) { return null; }
  }
  function writeStorage(key, value) {
    try { localStorage.setItem(key, value); } catch (error) {}
  }
  function isoDay(offsetDays) {
    return new Date(Date.now() + offsetDays * 86400000).toISOString().slice(0, 10);
  }
  function showStreak() {
    var count = parseInt(readStorage('tarot-streak') || '0', 10);
    streakEl.textContent = count ? 'Daily streak: ' + count + (count === 1 ? ' day' : ' days') : '';
  }
  function updateStreak() {
    var today = isoDay(0);
    var last = readStorage('tarot-last');
    if (last === today) return;
    var count = parseInt(readStorage('tarot-streak') || '0', 10);
    count = last === isoDay(-1) ? count + 1 : 1;
    writeStorage('tarot-last', today);
    writeStorage('tarot-streak', String(count));
  }

  // +1 for an upright positive card, -1 for an upright challenging card, 0 for neutral.
  // A reversed card flips its sign.
  function contribution(item) {
    var sign = item.card.tone === 'p' ? 1 : item.card.tone === 'n' ? -1 : 0;
    return item.reversed ? -sign : sign;
  }
  function score(items) {
    var total = items.reduce(function (sum, item) { return sum + contribution(item); }, 0);
    var max = items.length;
    var pct = max ? Math.round((total + max) / (2 * max) * 100) : 0;
    var band = pct >= 70 ? 'Favourable' : pct >= 40 ? 'Mixed' : 'Challenging';
    return { total: total, pct: pct, band: band };
  }
  function scoreHtml(s, items) {
    var parts = items.map(function (item, index) {
      var c = contribution(item);
      return spreads[current].positions[index] + ' ' + (c > 0 ? '+1' : c < 0 ? '−1' : '0');
    }).join(' · ');
    return (
      '<div class="fate">' +
      '<p class="fate-score">Tarot score <strong>' + (s.total > 0 ? '+' : '') + s.total + '</strong></p>' +
      '<p class="fate-pct">Fate <strong>' + s.pct + '%</strong> <span>' + s.band + '</span></p>' +
      '<p class="fate-detail">' + esc(parts) + '</p>' +
      '<p class="fate-note">Worked out from the cards drawn: upright positive cards add 1, upright challenging cards take away 1, and reversed cards flip the sign.</p>' +
      '</div>'
    );
  }

  // ---- summary: the overall picture, each position in turn, and what to reflect on ----
  function firstSentence(text) {
    var part = String(text).split('. ')[0];
    return /[.!?]$/.test(part) ? part : part + '.';
  }
  function nameOf(item) {
    return item.card.name + (item.reversed ? ' (reversed)' : '');
  }
  function summarize(items, s) {
    var headline = s.pct >= 70 ? 'The cards lean favourable.' : s.pct >= 40 ? 'The cards are mixed.' : 'The cards point to a challenging stretch.';
    var lines = [];
    if (current === 'yesno' && items[0]) lines.push('The answer is ' + verdict(items[0]) + '.');
    items.forEach(function (item, index) {
      lines.push(spreads[current].positions[index] + ': ' + nameOf(item) + '. ' + firstSentence(meaningOf(item)));
    });
    var ranked = items.map(function (item, index) { return { item: item, c: contribution(item), index: index }; });
    var best = ranked.slice().sort(function (a, b) { return b.c - a.c; })[0];
    var worst = ranked.slice().sort(function (a, b) { return a.c - b.c; })[0];
    var encouraging = best && best.c > 0 ? spreads[current].positions[best.index] + ': ' + nameOf(best.item) : '';
    var demanding = worst && worst.c < 0 ? spreads[current].positions[worst.index] + ': ' + nameOf(worst.item) : '';
    return { headline: headline, lines: lines, encouraging: encouraging, demanding: demanding, prompt: REFLECT[current] };
  }
  function summaryHtml(sum) {
    return (
      '<section class="summary" aria-labelledby="summary-title">' +
      '<h3 id="summary-title">Summary</h3>' +
      '<p class="summary-headline">' + esc(sum.headline) + '</p>' +
      '<ul class="summary-lines">' + sum.lines.map(function (line) { return '<li>' + esc(line) + '</li>'; }).join('') + '</ul>' +
      (sum.encouraging ? '<p><strong>Most encouraging:</strong> ' + esc(sum.encouraging) + '</p>' : '') +
      (sum.demanding ? '<p><strong>Most demanding:</strong> ' + esc(sum.demanding) + '</p>' : '') +
      '<p class="summary-prompt"><strong>Reflect:</strong> ' + esc(sum.prompt) + '</p>' +
      '</section>'
    );
  }

  // ---- a complete reading, kept for saving and sharing ----
  function makeReading(question, items) {
    var s = score(items);
    return {
      id: String(Date.now()) + '-' + String(randomInt(100000)),
      date: isoDay(0),
      spread: current,
      label: spreads[current].label,
      question: question,
      cards: items.map(function (item, index) {
        return { position: spreads[current].positions[index], name: item.card.name, reversed: item.reversed, meaning: firstSentence(meaningOf(item)) };
      }),
      total: s.total, pct: s.pct, band: s.band,
      summary: summarize(items, s),
    };
  }
  function readingHtml(r) {
    var items = r.cards.map(function (c) {
      return '<li><strong>' + esc(c.position) + ':</strong> ' + esc(c.name) + (c.reversed ? ' <span class="rev-tag">Reversed</span>' : '') + '</li>';
    }).join('');
    return (
      (r.question ? '<p class="question"><strong>Your question:</strong> ' + esc(r.question) + '</p>' : '') +
      summaryHtml(r.summary) +
      '<div class="fate"><p class="fate-score">Tarot score <strong>' + (r.total > 0 ? '+' : '') + r.total + '</strong></p>' +
      '<p class="fate-pct">Fate <strong>' + r.pct + '%</strong> <span>' + esc(r.band) + '</span></p></div>' +
      '<ul class="reading-cards">' + items + '</ul>'
    );
  }

  function finish() {
    if (current === 'daily') {
      updateStreak();
      showStreak();
    }
    var question = document.getElementById('tarot-question').value.trim();
    lastReading = makeReading(question, table);
    viewingSaved = false;
    results.insertAdjacentHTML('afterbegin', summaryHtml(lastReading.summary));
    results.insertAdjacentHTML('afterbegin', scoreHtml(score(table), table));
    if (question) results.insertAdjacentHTML('afterbegin', '<p class="question"><strong>Your question:</strong> ' + esc(question) + '</p>');
    status.innerHTML = '<span class="done">Reading complete.</span>' + (current === 'daily' ? ' Come back tomorrow for your next daily card.' : '');
    showActions(true);
    if (window.posthog) window.posthog.capture('tarot_reading_completed', { spread: current, cards_drawn: table.length });
  }

  function showActions(canSave) {
    actionsEl.hidden = false;
    saveBtn.hidden = !canSave;
    saveBtn.disabled = false;
    saveBtn.textContent = 'Save reading';
  }
  function hideActions() {
    actionsEl.hidden = true;
    lastReading = null;
  }

  // ---- saved readings: kept in this browser only ----
  function loadSaved() {
    try {
      var list = JSON.parse(readStorage(SAVED_KEY) || '[]');
      return Array.isArray(list) ? list : [];
    } catch (error) { return []; }
  }
  function storeSaved(list) {
    writeStorage(SAVED_KEY, JSON.stringify(list.slice(0, MAX_SAVED)));
  }
  function saveReading() {
    if (!lastReading) return;
    var list = loadSaved();
    list.unshift(lastReading);
    storeSaved(list);
    saveBtn.textContent = 'Saved';
    saveBtn.disabled = true;
    renderSaved();
  }
  function findSaved(id) {
    return loadSaved().filter(function (r) { return r.id === id; })[0] || null;
  }
  function deleteSaved(id) {
    storeSaved(loadSaved().filter(function (r) { return r.id !== id; }));
    if (lastReading && lastReading.id === id) hideActions();
    renderSaved();
  }
  function viewSaved(id) {
    var r = findSaved(id);
    if (!r) return;
    stage.innerHTML = '';
    fanEl.innerHTML = '';
    fan = [];
    table = [];
    results.innerHTML = readingHtml(r);
    lastReading = r;
    viewingSaved = true;
    status.textContent = 'Saved reading from ' + r.date + '.';
    showActions(false);
    results.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function renderSaved() {
    var list = loadSaved();
    savedEl.hidden = list.length === 0;
    savedList.innerHTML = '';
    list.forEach(function (r) {
      var li = document.createElement('li');
      li.className = 'saved-item';
      var head = document.createElement('p');
      head.className = 'saved-head';
      var strong = document.createElement('strong');
      strong.textContent = r.label + ' · ' + r.date;
      head.appendChild(strong);
      var detail = document.createElement('p');
      detail.className = 'saved-detail';
      detail.textContent = (r.question ? '“' + r.question + '” · ' : '') + r.cards.map(function (c) { return c.name + (c.reversed ? ' (reversed)' : ''); }).join(', ');
      var row = document.createElement('div');
      row.className = 'saved-actions';
      [['view', 'View'], ['share', 'Share as card'], ['delete', 'Delete']].forEach(function (pair) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'btn btn-ghost btn-small';
        b.setAttribute('data-action', pair[0]);
        b.setAttribute('data-id', r.id);
        b.textContent = pair[1];
        row.appendChild(b);
      });
      li.appendChild(head);
      li.appendChild(detail);
      li.appendChild(row);
      savedList.appendChild(li);
    });
  }
  savedList.addEventListener('click', function (event) {
    var button = event.target.closest('button[data-action]');
    if (!button) return;
    var id = button.getAttribute('data-id');
    var action = button.getAttribute('data-action');
    if (action === 'view') viewSaved(id);
    if (action === 'share') { var r = findSaved(id); if (r) shareReading(r); }
    if (action === 'delete') deleteSaved(id);
  });

  // ---- share as a card: a 1080 x 1350 picture, shared where the device can, downloaded elsewhere ----
  function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
    var words = String(text).split(" ");
    var line = "";
    var lines = [];
    words.forEach(function (w) {
      var test = line ? line + " " + w : w;
      if (ctx.measureText(test).width > maxWidth && line) { lines.push(line); line = w; } else { line = test; }
    });
    if (line) lines.push(line);
    if (lines.length > maxLines) {
      lines = lines.slice(0, maxLines);
      lines[maxLines - 1] = lines[maxLines - 1].slice(0, -3) + "...";
    }
    lines.forEach(function (l, i) { ctx.fillText(l, x, y + i * lineHeight); });
    return y + lines.length * lineHeight;
  }
  function drawReadingCard(r) {
    var W = 1080, H = 1350;
    var canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = H;
    var ctx = canvas.getContext('2d');
    var bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#1b1726');
    bg.addColorStop(0.55, '#3a2a4d');
    bg.addColorStop(1, '#6b4a2b');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    // a few stars, placed the same way every time
    ctx.fillStyle = 'rgba(241,228,195,0.55)';
    for (var s = 0; s < 60; s++) {
      var sx = (s * 137) % W, sy = (s * 251) % (H * 0.5);
      ctx.beginPath(); ctx.arc(sx, sy, 1.5 + (s % 3), 0, Math.PI * 2); ctx.fill();
    }
    ctx.textAlign = 'center';
    ctx.fillStyle = '#d9a85b';
    ctx.font = '600 30px Helvetica, Arial, sans-serif';
    ctx.fillText('TAROT READING', W / 2, 110);
    ctx.fillStyle = '#e9c77b';
    ctx.font = '64px Georgia, serif';
    ctx.fillText(r.label, W / 2, 200);
    ctx.fillStyle = '#f1e4c3';
    ctx.font = 'italic 40px Georgia, serif';
    wrapText(ctx, r.question ? '“' + r.question + '”' : 'A general reading', W / 2, 270, 880, 52, 3);
    ctx.textAlign = 'left';
    var y = 430;
    var rowH = r.cards.length > 3 ? 120 : 150;
    r.cards.forEach(function (c) {
      ctx.fillStyle = '#f8efd6';
      ctx.strokeStyle = '#c9a45c';
      ctx.lineWidth = 3;
      var rx = 110, rw = W - 220, ry = y, rh = rowH - 22;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(rx, ry, rw, rh, 22); else ctx.rect(rx, ry, rw, rh);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#7a5a2b';
      ctx.font = '600 24px Helvetica, Arial, sans-serif';
      ctx.fillText(c.position.toUpperCase(), rx + 36, ry + 42);
      ctx.fillStyle = '#2a2118';
      ctx.font = '600 46px Georgia, serif';
      ctx.fillText(c.name + (c.reversed ? '  (reversed)' : ''), rx + 36, ry + 102);
      y += rowH;
    });
    ctx.textAlign = 'center';
    ctx.fillStyle = '#d9a85b';
    ctx.font = '600 28px Helvetica, Arial, sans-serif';
    ctx.fillText('FATE ' + r.pct + '% · ' + r.band.toUpperCase(), W / 2, y + 70);
    ctx.fillStyle = '#f1e4c3';
    ctx.font = '36px Georgia, serif';
    wrapText(ctx, r.summary.headline, W / 2, y + 130, 860, 46, 2);
    ctx.fillStyle = '#cfc6b0';
    ctx.font = '26px Helvetica, Arial, sans-serif';
    ctx.fillText('poojapathvala.in · for reflection and entertainment only', W / 2, H - 70);
    return canvas;
  }
  function shareReading(r) {
    var canvas = drawReadingCard(r);
    canvas.toBlob(function (blob) {
      if (!blob) { status.textContent = 'Could not make the picture on this device.'; return; }
      var file = null;
      try { file = new File([blob], 'tarot-reading.png', { type: 'image/png' }); } catch (error) {}
      if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
        navigator.share({ files: [file], title: 'My tarot reading' }).catch(function () {});
        return;
      }
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'tarot-reading.png';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
      status.textContent = 'Your reading card was saved as an image.';
    }, 'image/png');
  }
  shareBtn.addEventListener('click', function () { if (lastReading) shareReading(lastReading); });
  saveBtn.addEventListener('click', saveReading);

  function startReading() {
    table = [];
    stage.innerHTML = '';
    results.innerHTML = '';
    hideActions();
    fill();
    status.textContent = 'Choose ' + needed() + (needed() === 1 ? ' card' : ' cards') + ' from the row.';
  }

  document.getElementById('tarot-shuffle').addEventListener('click', function () {
    fanEl.classList.add('shuffling');
    setTimeout(function () {
      fanEl.classList.remove('shuffling');
      reshuffle();
      if (table.length === 0) fill();
      status.textContent = 'Deck shuffled. Choose from the row.';
    }, 650);
  });
  document.querySelectorAll('[data-back]').forEach(function (swatch) {
    swatch.addEventListener('click', function () {
      fanEl.className = 'fan back-' + swatch.getAttribute('data-back');
      document.querySelectorAll('[data-back]').forEach(function (other) {
        other.setAttribute('aria-pressed', other === swatch ? 'true' : 'false');
      });
    });
  });
  document.getElementById('tarot-draw').addEventListener('click', startReading);
  document.querySelectorAll('[data-spread]').forEach(function (button) {
    button.addEventListener('click', function () {
      current = button.getAttribute('data-spread');
      document.querySelectorAll('[data-spread]').forEach(function (other) {
        other.setAttribute('aria-pressed', other === button ? 'true' : 'false');
      });
      table = [];
      fan = [];
      fanEl.innerHTML = '';
      stage.innerHTML = '';
      results.innerHTML = '';
      hideActions();
      status.textContent = 'Spread changed. Tap Draw cards.';
    });
  });

  startReading();
  showStreak();
  renderSaved();
})();
`;
