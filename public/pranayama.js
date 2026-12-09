// Pranayama pacer: a guided breathing circle with three modes (Beginner, Equal and 1:4:2).
// The circle always guides the breath. Bowl sounds, vibration and voice are optional extras.
// Once a session starts, the page shows only the circle, the phase and the countdown. Progress is kept on this device only.
// All on-screen wording comes from the page's #pr-copy block, so the page works in English and Hindi.
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var circle = $('pr-circle'), label = $('pr-phase'), count = $('pr-count'), round = $('pr-round');
  var bar = $('pr-bar'), startBtn = $('pr-start'), pauseBtn = $('pr-pause'), stopBtn = $('pr-stop');
  var modeInputs = document.querySelectorAll('input[name="pr-mode"]');
  var baseButtons = document.querySelectorAll('[data-base]');
  var paceButtons = document.querySelectorAll('[data-pace]');
  var roundsInput = $('pr-rounds'), preview = $('pr-preview'), estimate = $('pr-estimate');
  var bowlsBox = $('pr-bowls'), vibeBox = $('pr-vibe'), voiceBox = $('pr-voice');
  var practiceOnly = document.querySelectorAll('[data-practice-only]');
  var paceOnly = document.querySelectorAll('[data-pace-only]');
  var copyEl = $('pr-copy');
  if (!circle || !startBtn || !copyEl) return;
  var CFG = JSON.parse(copyEl.textContent);

  var KEY = 'pp-pranayama';
  var MODES = ['beginner', 'equal', 'practice'];
  var state = { mode: 'beginner', base: 4, pace: 5, rounds: 5, bowls: true, vibe: true, voice: false, log: [] };
  try { var saved = JSON.parse(localStorage.getItem(KEY) || 'null'); if (saved) state = Object.assign(state, saved); } catch (e) {}
  if (MODES.indexOf(state.mode) === -1) state.mode = 'beginner';
  // An older version raised the base count automatically. That is gone, so its saved field is dropped.
  delete state.lastBumpDate;

  var running = false, paused = false, phaseIdx = 0, roundNo = 1, left = 0, last = 0, timer = null;
  var completedRounds = 0, startedAt = null, totalMs = 0, elapsedMs = 0, wake = null, ac = null;
  var plan = [];
  var TARGET = { in: 'scale(1.5)', out: 'scale(1)' };

  function fill(s, o) { return String(s).replace(/\{(\w+)\}/g, function (_, k) { return o[k]; }); }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }
  function ymd(d) { return d.toISOString().slice(0, 10); }

  // The breath plan for the chosen mode. Beginner and Equal have no holds.
  function buildPlan() {
    if (state.mode === 'beginner') return [
      { name: CFG.phase.in, secs: 4, cue: 'in', buzz: [60] },
      { name: CFG.phase.out, secs: 6, cue: 'out', buzz: [30, 30, 30] },
    ];
    if (state.mode === 'equal') return [
      { name: CFG.phase.in, secs: state.pace, cue: 'in', buzz: [60] },
      { name: CFG.phase.out, secs: state.pace, cue: 'out', buzz: [30, 30, 30] },
    ];
    var b = state.base;
    return [
      { name: CFG.phase.in, secs: b, cue: 'in', buzz: [60] },
      { name: CFG.phase.hold, secs: 4 * b, cue: 'hold', buzz: [120, 60, 120] },
      { name: CFG.phase.out, secs: 2 * b, cue: 'out', buzz: [30, 30, 30] },
    ];
  }
  function cycleSecs(p) { return p.reduce(function (s, x) { return s + x.secs; }, 0); }
  function totalSecs() { return cycleSecs(buildPlan()) * state.rounds; }

  // ---- sound and vibration (optional) ----
  function ensureAudio() {
    if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return false; } }
    if (ac.state === 'suspended') ac.resume();
    return true;
  }
  // Each cue is a different bowl: a bright one to breathe in, a deep one to hold, a warm one to breathe out.
  var BOWLS = {
    in: { freqs: [528, 1056], dur: 2.6, gain: 0.16 },
    hold: { freqs: [196, 294], dur: 4.2, gain: 0.16 },
    out: { freqs: [324, 648, 972], dur: 3.2, gain: 0.13 },
    end: { freqs: [396, 792], dur: 4.5, gain: 0.16 },
  };
  function bowl(kind) {
    if (!state.bowls || !ensureAudio()) return;
    var cfg = BOWLS[kind], now = ac.currentTime;
    cfg.freqs.forEach(function (f, i) {
      var o = ac.createOscillator(), g = ac.createGain();
      o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(cfg.gain / (i + 1), now + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, now + cfg.dur);
      o.connect(g); g.connect(ac.destination);
      o.start(now); o.stop(now + cfg.dur + 0.1);
    });
  }
  function buzz(p) { if (state.vibe && navigator.vibrate) navigator.vibrate(p); }

  // ---- optional voice guidance, in the page language. A female voice is preferred where the device has one. ----
  var FEMALE_VOICES = ['veena', 'lekha', 'samantha', 'karen', 'tessa', 'moira', 'serena', 'victoria', 'fiona', 'allison', 'ava', 'susan', 'zira', 'hazel', 'aria', 'jenny', 'libby', 'sonia', 'linda', 'google uk english female', 'google us english'];
  function pickVoice(list) {
    var langPrefix = new RegExp('^' + CFG.lang, 'i');
    var matching = list.filter(function (v) { return langPrefix.test(v.lang); });
    if (CFG.lang === 'en') {
      for (var k = 0; k < FEMALE_VOICES.length; k++) {
        for (var j = 0; j < matching.length; j++) {
          if (matching[j].name.toLowerCase().indexOf(FEMALE_VOICES[k]) !== -1) return matching[j];
        }
      }
    }
    return matching[0] || null;
  }
  function speakPhase(text) {
    if (!state.voice || !('speechSynthesis' in window) || !window.SpeechSynthesisUtterance) return;
    try {
      window.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(text);
      var v = pickVoice(window.speechSynthesis.getVoices() || []);
      if (v) { u.voice = v; u.lang = v.lang; } else { u.lang = CFG.speechLang; }
      u.rate = 0.85; u.pitch = 1.1;
      window.speechSynthesis.speak(u);
    } catch (e) {}
  }
  function stopSpeech() { try { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); } catch (e) {} }

  // ---- the circle: it expands on the breath in, holds, and contracts on the breath out ----
  function setCircle(cue, secs) {
    circle.setAttribute('data-phase', cue);
    circle.style.transition = 'none';
    if (cue === 'hold') return;  // stays where the breath in left it
    void circle.offsetWidth;     // start the next move from the current size
    circle.style.transition = 'transform ' + secs + 's ease-in-out';
    circle.style.transform = TARGET[cue];
  }
  function freezeCircle() {
    var cur = getComputedStyle(circle).transform;
    circle.style.transition = 'none';
    if (cur && cur !== 'none') circle.style.transform = cur;
  }
  function resumeCircle(p) {
    if (p.cue === 'hold') return;
    circle.style.transition = 'transform ' + Math.max(0.1, left / 1000) + 's ease-in-out';
    circle.style.transform = TARGET[p.cue];
  }

  function fmt(ms) { return Math.max(0, Math.ceil(ms / 1000)); }
  function setBar() { bar.style.width = (totalMs ? Math.min(100, (elapsedMs / totalMs) * 100) : 0).toFixed(1) + '%'; }
  function enterPhase() {
    var p = plan[phaseIdx];
    left = p.secs * 1000;
    label.textContent = p.name;
    count.textContent = String(p.secs);
    round.textContent = fill(CFG.round, { n: roundNo, t: state.rounds });
    setCircle(p.cue, p.secs);
    bowl(p.cue);
    buzz(p.buzz);
    speakPhase(p.name);
  }
  function tick(now) {
    if (!running) return;
    var dt = now - last; last = now;
    if (!paused) {
      left -= dt; elapsedMs += dt;
      count.textContent = String(fmt(left));
      setBar();
      if (left <= 0) advance();
    }
  }
  function advance() {
    phaseIdx++;
    if (phaseIdx >= plan.length) {
      phaseIdx = 0;
      completedRounds++;
      if (roundNo >= state.rounds) { finish(true); return; }
      roundNo++;
    }
    enterPhase();
  }
  function wakeLock(on) {
    try {
      if (on && navigator.wakeLock && !wake) navigator.wakeLock.request('screen').then(function (w) { wake = w; }, function () {});
      if (!on && wake) { wake.release(); wake = null; }
    } catch (e) {}
  }
  function lockControls(lock) {
    modeInputs.forEach(function (r) { r.disabled = lock; });
    baseButtons.forEach(function (b) { b.disabled = lock; });
    paceButtons.forEach(function (b) { b.disabled = lock; });
    roundsInput.disabled = lock;
  }

  function start() {
    if (running) return;
    ensureAudio();
    plan = buildPlan();
    running = true; paused = false;
    phaseIdx = 0; roundNo = 1; completedRounds = 0; elapsedMs = 0;
    totalMs = totalSecs() * 1000;
    startedAt = ymd(new Date());
    document.body.classList.add('pr-running');
    window.scrollTo(0, 0);
    startBtn.hidden = true; pauseBtn.hidden = false; stopBtn.hidden = false;
    pauseBtn.textContent = CFG.pause;
    lockControls(true);
    wakeLock(true);
    enterPhase();
    last = performance.now();
    timer = setInterval(function () { tick(performance.now()); }, 100);
  }
  function finish(done) {
    if (!running) return;
    running = false;
    clearInterval(timer);
    wakeLock(false);
    stopSpeech();
    document.body.classList.remove('pr-running');
    if (done) bowl('end');
    buzz(done ? [200, 100, 200] : [40]);
    state.log.push({
      date: startedAt, mode: state.mode, base: state.base, pace: state.pace,
      rounds: state.rounds, done: completedRounds, completed: !!done, minutes: Math.round(elapsedMs / 60000 * 10) / 10,
    });
    if (state.log.length > 200) state.log = state.log.slice(-200);
    save();
    circle.style.transition = 'transform 1.2s ease-in-out';
    circle.style.transform = 'scale(1)';
    circle.setAttribute('data-phase', 'rest');
    label.textContent = done ? CFG.complete : CFG.stopped;
    count.textContent = '—';
    round.textContent = fill(CFG.roundsDone, { d: completedRounds, t: state.rounds });
    if (done) bar.style.width = '100%';
    startBtn.hidden = false; startBtn.textContent = CFG.startAgain;
    pauseBtn.hidden = true; stopBtn.hidden = true;
    lockControls(false);
    renderProgress();
  }
  function togglePause() {
    if (!running) return;
    paused = !paused;
    pauseBtn.textContent = paused ? CFG.resume : CFG.pause;
    if (paused) { freezeCircle(); stopSpeech(); label.textContent = CFG.paused; }
    else { last = performance.now(); resumeCircle(plan[phaseIdx]); label.textContent = plan[phaseIdx].name; }
  }

  // ---- setup ----
  function renderSetup() {
    modeInputs.forEach(function (r) { r.checked = r.value === state.mode; });
    baseButtons.forEach(function (b) { b.setAttribute('aria-pressed', parseInt(b.getAttribute('data-base'), 10) === state.base ? 'true' : 'false'); });
    paceButtons.forEach(function (b) { b.setAttribute('aria-pressed', parseInt(b.getAttribute('data-pace'), 10) === state.pace ? 'true' : 'false'); });
    practiceOnly.forEach(function (el) { el.hidden = state.mode !== 'practice'; });
    paceOnly.forEach(function (el) { el.hidden = state.mode !== 'equal'; });
    roundsInput.value = state.rounds;
    bowlsBox.checked = state.bowls; vibeBox.checked = state.vibe; voiceBox.checked = state.voice;
    preview.textContent = buildPlan().map(function (p) { return p.name + ' ' + p.secs + ' ' + CFG.sec; }).join(' · ');
    var mins = totalSecs() / 60;
    estimate.textContent = fill(CFG.estimate, { m: Math.round(mins * 10) / 10, r: state.rounds });
  }
  modeInputs.forEach(function (r) {
    r.addEventListener('change', function () { state.mode = r.value; save(); renderSetup(); });
  });
  baseButtons.forEach(function (btn) {
    btn.addEventListener('click', function () { state.base = parseInt(btn.getAttribute('data-base'), 10); save(); renderSetup(); });
  });
  paceButtons.forEach(function (btn) {
    btn.addEventListener('click', function () { state.pace = parseInt(btn.getAttribute('data-pace'), 10); save(); renderSetup(); });
  });
  roundsInput.addEventListener('input', function () {
    var n = parseInt(roundsInput.value, 10);
    if (n >= 1 && n <= 12) { state.rounds = n; save(); renderSetup(); }
  });
  bowlsBox.addEventListener('change', function () { state.bowls = bowlsBox.checked; save(); });
  vibeBox.addEventListener('change', function () { state.vibe = vibeBox.checked; save(); });
  voiceBox.addEventListener('change', function () { state.voice = voiceBox.checked; save(); if (!state.voice) stopSpeech(); });

  // ---- progress: counts only, no automatic changes to the practice ----
  function weekEntries() {
    var weekAgo = new Date(); weekAgo.setDate(weekAgo.getDate() - 6);
    var from = ymd(weekAgo);
    return state.log.filter(function (e) { return e.date >= from; });
  }
  function streakDays() {
    var days = {};
    state.log.forEach(function (e) { if (e.completed) days[e.date] = true; });
    var d = new Date();
    if (!days[ymd(d)]) d.setDate(d.getDate() - 1);  // today counts once it is practised; yesterday keeps the streak alive until then
    var n = 0;
    while (days[ymd(d)]) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }
  function describe(e) {
    var pattern = e.mode === 'practice' ? fill(CFG.patterns.practice, { b: e.base })
      : e.mode === 'equal' ? fill(CFG.patterns.equal, { p: e.pace }) : CFG.patterns.beginner;
    return e.date + ' · ' + pattern + ' · ' + fill(CFG.roundsShort, { d: e.done, r: e.rounds }) + (e.completed ? '' : ' ' + CFG.stoppedTag);
  }
  function renderProgress() {
    var done = weekEntries().filter(function (e) { return e.completed; });
    var mins = done.reduce(function (s, e) { return s + e.minutes; }, 0);
    $('pr-week-sessions').textContent = String(done.length);
    $('pr-week-minutes').textContent = String(Math.round(mins));
    $('pr-streak').textContent = String(streakDays());
    var list = $('pr-log');
    list.textContent = '';
    state.log.slice(-7).reverse().forEach(function (e) {
      var li = document.createElement('li');
      li.textContent = describe(e);
      list.appendChild(li);
    });
    if (!state.log.length) {
      var empty = document.createElement('li');
      empty.textContent = CFG.empty;
      list.appendChild(empty);
    }
  }

  startBtn.addEventListener('click', start);
  pauseBtn.addEventListener('click', togglePause);
  stopBtn.addEventListener('click', function () { finish(false); });

  renderSetup();
  renderProgress();
})();
