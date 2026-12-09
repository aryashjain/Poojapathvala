// The Zen journey: three one-minute steps (Release, Breathe, Let go), then a free play space with every tool.
// Thoughts are written on a paper card and burn; the ash drifts away as stardust. A light breathes with you, sand takes your drawing and lets it fade.
// The candle and microphone are optional and only in free play. All drawn and synthesised on the client; nothing is stored.
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var canvas = $('zen-canvas'), ctx = canvas.getContext('2d');
  var input = $('zen-thought'), labelIn = $('zen-in'), labelOut = $('zen-out');
  var W = 0, H = 0, dpr = 1, t0 = performance.now();
  var stars = [], dust = [], marks = [], puffs = [];
  var brush = 'sand', drawing = false, last = null;
  var strokes = [], currentStroke = null;
  var sweepStart = null, SWEEP_MS = 2600;
  var candle = { state: 'hidden', x: 0, baseY: 0, flick: 0, smokeUntil: 0 };
  var mic = { stream: null, analyser: null, data: null, loud: 0, on: false };
  var MAX_DUST = 2400, MAX_MARKS = 2200, MAX_STROKES = 300;
  var scene = 'intro';
  var STEPS = [
    { id: 'release', secs: 60, name: 'Release' },
    { id: 'breathe', secs: 60, name: 'Breathe' },
    { id: 'letgo', secs: 60, name: 'Let go' },
  ];
  var stepIdx = -1, stepEnd = 0, clockTimer = null, veilTimer = null;
  var SECTIONS = { intro: 'zen-intro', release: 'zen-phase-release', breathe: 'zen-phase-breathe', letgo: 'zen-phase-letgo', done: 'zen-phase-done' };

  // ---- sizing ----
  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    stars = [];
    var n = Math.min(240, Math.round((W * H) / 7000));
    for (var i = 0; i < n; i++) stars.push({ x: Math.random() * W, y: Math.random() * H * 0.95, s: 0.5 + Math.random() * 1.5, ph: Math.random() * 6.28, gold: Math.random() < 0.3 });
    candle.x = W * 0.5;
    candle.baseY = H * 0.56;
  }
  window.addEventListener('resize', resize);

  // ---- scenes: one step at a time ----
  function showScene(name) {
    scene = name;
    document.body.setAttribute('data-scene', name);
    Object.keys(SECTIONS).forEach(function (key) { $(SECTIONS[key]).hidden = key !== name; });
    $('zen-breathrow').hidden = name !== 'breathe';
    $('zen-progress').hidden = !(name === 'release' || name === 'breathe' || name === 'letgo');
    $('zen-dock').hidden = name !== 'free';
    $('zen-free-close').hidden = name !== 'free';
    // The sand takes pointer input only during Let go and free play. The breathing light shows where it is needed.
    canvas.style.pointerEvents = (name === 'letgo' || name === 'free') ? 'auto' : 'none';
    if (name !== 'free' && candle.state !== 'hidden') { candle.state = 'hidden'; setCandleUI(); }
    if (name === 'letgo' || name === 'free') setBrushUI(); else { brush = 'sand'; setBrushUI(); }
    updateSteps();
    updateUndo();
  }
  function veil(text, ms, then) {
    var v = $('zen-veil');
    $('zen-veil-text').textContent = text;
    v.classList.add('on');
    clearTimeout(veilTimer);
    veilTimer = setTimeout(function () {
      v.classList.remove('on');
      then();
    }, ms);
  }
  function updateSteps() {
    var items = document.querySelectorAll('.zen-steps-bar li');
    items.forEach(function (li, i) {
      li.classList.toggle('done', i < stepIdx);
      li.classList.toggle('current', i === stepIdx);
    });
  }
  function fmtClock(ms) {
    var s = Math.max(0, Math.ceil(ms / 1000));
    return Math.floor(s / 60) + ':' + (s % 60 < 10 ? '0' : '') + (s % 60);
  }
  function tickClock() {
    var remaining = stepEnd - performance.now();
    $('zen-clock').textContent = fmtClock(remaining);
    var total = STEPS[stepIdx] ? STEPS[stepIdx].secs * 1000 : 1;
    $('zen-clock-bar').style.width = Math.max(0, Math.min(100, 100 - (remaining / total) * 100)).toFixed(1) + '%';
    if (remaining <= 0) advanceStep();
  }
  function startClock() {
    clearInterval(clockTimer);
    clockTimer = setInterval(tickClock, 250);
    tickClock();
  }
  function startStep(i) {
    stepIdx = i;
    var step = STEPS[i];
    stepEnd = performance.now() + step.secs * 1000;
    if (step.id === 'release') { burn = null; $('zen-phase-release').classList.remove('zen-burning'); resetPrompts(); input.value = ''; input.disabled = false; $('zen-release-msg').textContent = ''; }
    showScene(step.id);
    startClock();
  }
  function beginJourney() {
    ensureAudio();
    stepIdx = -1;
    showScene('intro');
    veil('Step one: release', 1100, function () { startStep(0); });
  }
  function advanceStep() {
    clearInterval(clockTimer);
    if (stepIdx < 0) return;
    if (stepIdx < STEPS.length - 1) {
      var next = STEPS[stepIdx + 1];
      veil(next.id === 'breathe' ? 'Step two: breathe' : 'Step three: let go', 1300, function () { startStep(stepIdx + 1); });
    } else {
      finishJourney();
    }
  }
  function finishJourney() {
    clearInterval(clockTimer);
    stepIdx = STEPS.length;
    stopMic();
    updateSteps();
    showScene('done');
  }
  function openFree() {
    clearInterval(clockTimer);
    clearTimeout(veilTimer);
    $('zen-veil').classList.remove('on');
    stepIdx = -1;
    showScene('free');
  }
  function closeFree() {
    stopMic();
    showScene('intro');
  }

  // ---- breathing: a 10 second cycle, five seconds in and five out ----
  function breathPhase(now) { return Math.sin(((now - t0) / 1000) * 2 * Math.PI / 10); }
  var lastDir = 0;
  function breathLabels(now) {
    var dir = breathPhase(now) >= 0 ? 1 : -1;
    if (dir !== lastDir) { lastDir = dir; labelIn.classList.toggle('on', dir > 0); labelOut.classList.toggle('on', dir < 0); }
  }
  function trackY(x) { return H * 0.6 + Math.sin((x / W) * Math.PI * 2 * 1.1) * H * 0.018; }
  function breathVisible() { return scene === 'breathe' || scene === 'free' || scene === 'intro' || scene === 'done'; }

  // ---- release: the thought is written on a paper card, and the card burns. Ash drifts away as stardust. ----
  var PROMPTS = {
    cannot: { label: 'Something I cannot control', ask: 'Write the part you cannot control. You can let it go here.' },
    regret: { label: 'Something I regret', ask: 'Write one regret. It does not need to be fixed here.' },
    accept: { label: 'Something I need to accept', ask: 'Write what you need to accept. Accepting is not the same as agreeing.' },
  };
  var chosenPrompt = null;
  function paintPrompts() {
    document.querySelectorAll('[data-prompt]').forEach(function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-prompt') === chosenPrompt ? 'true' : 'false');
    });
    $('zen-prompt-line').textContent = chosenPrompt ? PROMPTS[chosenPrompt].ask : '';
  }
  function resetPrompts() { chosenPrompt = null; paintPrompts(); }
  document.querySelectorAll('[data-prompt]').forEach(function (b) {
    b.addEventListener('click', function () {
      var key = b.getAttribute('data-prompt');
      chosenPrompt = chosenPrompt === key ? null : key;
      paintPrompts();
    });
  });

  // The burn is drawn on the main canvas each frame (drawFrame clears it), so the sky stays behind the paper.
  var bctx = ctx;
  var burn = null, sparks = [], BURN_MS = 7000;
  function wrapLines(p, text, maxW, maxLines) {
    var words = String(text).split(' '), lines = [], line = '';
    words.forEach(function (w) {
      var test = line ? line + ' ' + w : w;
      if (p.measureText(test).width > maxW && line) { lines.push(line); line = w; } else { line = test; }
    });
    if (line) lines.push(line);
    if (lines.length > maxLines) { lines = lines.slice(0, maxLines); lines[maxLines - 1] = lines[maxLines - 1].slice(0, -3) + '...'; }
    return lines;
  }
  // The paper: cream, ruled, with the optional prompt as a small heading and the thought in the middle.
  function paperFor(text, label, w, h) {
    var c = document.createElement('canvas');
    c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
    var p = c.getContext('2d');
    p.scale(dpr, dpr);
    var g = p.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#fbf3dc'); g.addColorStop(1, '#e9d8ae');
    p.fillStyle = g; p.fillRect(0, 0, w, h);
    p.strokeStyle = 'rgba(120,96,60,0.12)'; p.lineWidth = 1;
    for (var y = 34; y < h; y += 26) { p.beginPath(); p.moveTo(14, y); p.lineTo(w - 14, y); p.stroke(); }
    p.fillStyle = '#4a3a24'; p.textAlign = 'center'; p.textBaseline = 'middle';
    if (label) { p.font = '13px Georgia, serif'; p.fillText(label.toUpperCase(), w / 2, 18); }
    p.font = '22px Georgia, serif';
    var lines = wrapLines(p, text, w - 48, 3);
    var top = h / 2 + (label ? 8 : 0) - (lines.length - 1) * 16;
    lines.forEach(function (l, i) { p.fillText(l, w / 2, top + i * 32); });
    return c;
  }
  function startBurn(text) {
    var r = input.getBoundingClientRect();
    var w = Math.min(640, Math.max(300, r.width + 60)), h = 140;
    // The paper burns below the card, where the flame and the rising sparks can be seen.
    // If the card leaves no room below it (small phones), the card turns clear so the flame shows through.
    var card = $('zen-phase-release').getBoundingClientRect();
    var below = card.bottom + 70;
    var fits = below + h <= H - 12;
    $('zen-phase-release').classList.toggle('zen-burning', !fits);
    burn = {
      x: W / 2 - w / 2, y: fits ? below : r.top + r.height / 2 - h / 2, w: w, h: h,
      start: performance.now(), dur: BURN_MS,
      paper: paperFor(text, chosenPrompt ? PROMPTS[chosenPrompt].label : '', w, h),
    };
    input.value = '';
    input.disabled = true;
    $('zen-release-msg').textContent = 'Let it burn.';
  }
  function releaseThought() {
    if (burn) return;
    var text = input.value.trim().slice(0, 120);
    if (!text) { $('zen-release-msg').textContent = 'You can continue without writing anything, or write one thought first.'; return; }
    startBurn(text);
  }
  input.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { e.preventDefault(); releaseThought(); }
  });
  $('zen-release-btn').addEventListener('click', releaseThought);

  // Flame tongues rising from the burn edge. Two layers, flickering at different speeds.
  function drawTongues(edge, t, p) {
    var fade = Math.min(1, (1 - p) * 2.2 + 0.25);
    bctx.save();
    bctx.globalCompositeOperation = 'lighter';
    [
      { amp: 58 * fade, speed: 1.0, phase: 0, c0: 'rgba(255,190,70,0.85)', c1: 'rgba(255,90,20,0.45)' },
      { amp: 34 * fade, speed: 1.7, phase: 1.7, c0: 'rgba(255,245,160,0.8)', c1: 'rgba(255,130,40,0.35)' },
    ].forEach(function (ly) {
      bctx.beginPath();
      bctx.moveTo(edge[0].x, edge[0].y + 2);
      edge.forEach(function (pt) {
        var n = 0.5 + 0.3 * Math.sin(pt.x * 0.07 + t * 3.1 * ly.speed + ly.phase) + 0.2 * Math.sin(pt.x * 0.21 - t * 7.3 * ly.speed);
        bctx.lineTo(pt.x, pt.y - ly.amp * Math.max(0.12, Math.min(1, n)));
      });
      bctx.lineTo(edge[edge.length - 1].x, edge[edge.length - 1].y + 2);
      bctx.closePath();
      var grad = bctx.createLinearGradient(0, edge[0].y, 0, edge[0].y - ly.amp);
      grad.addColorStop(0, ly.c0); grad.addColorStop(0.6, ly.c1); grad.addColorStop(1, 'rgba(255,60,10,0)');
      bctx.fillStyle = grad;
      bctx.shadowColor = 'rgba(255,110,30,0.8)'; bctx.shadowBlur = 14;
      bctx.fill();
    });
    bctx.restore();
  }
  function drawBurn(now) {
    if (!burn) return;
    var p = Math.min(1, (now - burn.start) / burn.dur);
    if (p >= 1) { finishBurn(); return; }
    var t = (now - t0) / 1000;
    var front = burn.y + burn.h * (1 - p);   // the paper above the front is still there; below it is ash
    var x0 = burn.x, x1 = burn.x + burn.w, edge = [];
    for (var x = x0; x <= x1; x += 6) {
      var n = 6 * Math.sin((x - x0) * 0.06 + t * 2.7) + 3.5 * Math.sin((x - x0) * 0.19 - t * 4.3) + 2 * Math.sin((x - x0) * 0.47 + t * 9);
      edge.push({ x: x, y: front + n });
    }

    // remaining paper, clipped to the jagged edge
    bctx.save();
    bctx.beginPath();
    bctx.moveTo(x0, burn.y);
    bctx.lineTo(x1, burn.y);
    for (var i = edge.length - 1; i >= 0; i--) bctx.lineTo(edge[i].x, edge[i].y);
    bctx.closePath();
    bctx.clip();
    bctx.drawImage(burn.paper, burn.x, burn.y, burn.w, burn.h);
    var scorch = bctx.createLinearGradient(0, front - 46, 0, front + 8);
    scorch.addColorStop(0, 'rgba(60,30,8,0)');
    scorch.addColorStop(0.7, 'rgba(40,18,4,0.55)');
    scorch.addColorStop(1, 'rgba(20,8,0,0.92)');
    bctx.fillStyle = scorch;
    bctx.fillRect(x0, front - 46, burn.w, 56);
    bctx.restore();

    // hot line along the edge, then the flames
    bctx.save();
    bctx.globalCompositeOperation = 'lighter';
    bctx.beginPath();
    edge.forEach(function (pt, k) { if (k === 0) bctx.moveTo(pt.x, pt.y); else bctx.lineTo(pt.x, pt.y); });
    bctx.shadowColor = 'rgba(255,120,30,0.9)'; bctx.shadowBlur = 16;
    bctx.strokeStyle = 'rgba(255,200,100,0.9)'; bctx.lineWidth = 2.2;
    bctx.stroke();
    bctx.restore();
    drawTongues(edge, t, p);

    // sparks rise, ash drifts down as the paper burns away, and a little smoke lifts
    for (var k = 0; k < 4; k++) {
      var e = edge[Math.floor(Math.random() * edge.length)];
      sparks.push({ x: e.x + (Math.random() - 0.5) * 6, y: e.y - 2, vx: (Math.random() - 0.5) * 1.2, vy: -(0.8 + Math.random() * 2), a: 1, r: 0.8 + Math.random() * 1.4 });
    }
    for (var j = 0; j < 2 && dust.length < MAX_DUST; j++) {
      var a = edge[Math.floor(Math.random() * edge.length)];
      dust.push({ x: a.x, y: a.y, vx: (Math.random() - 0.5) * 0.8, vy: 0.2 + Math.random() * 0.6, a: 0.9, r: 0.8 + Math.random() * 1.4, ph: Math.random() * 6.28, ash: true });
    }
    if (Math.random() < 0.5) {
      var s = edge[Math.floor(Math.random() * edge.length)];
      puffs.push({ x: s.x, y: s.y - 6, vx: 0.1, vy: -0.5, r: 6, a: 0.12 });
    }
    bctx.save();
    bctx.globalCompositeOperation = 'lighter';
    sparks = sparks.filter(function (q) { return q.a > 0.02; });
    sparks.forEach(function (q) {
      q.x += q.vx; q.y += q.vy; q.vy *= 0.985; q.a -= 0.02;
      bctx.fillStyle = 'rgba(255,170,60,' + Math.max(0, q.a).toFixed(3) + ')';
      bctx.shadowColor = 'rgba(255,120,30,0.9)'; bctx.shadowBlur = 6;
      bctx.beginPath(); bctx.arc(q.x, q.y, q.r, 0, 6.283); bctx.fill();
    });
    bctx.restore();
  }
  function finishBurn() {
    burn = null;
    $('zen-phase-release').classList.remove('zen-burning');
    $('zen-release-msg').textContent = 'Gone. What remains drifts away as stardust.';
  }

  // ---- brush: sand takes your strokes and fades them; undo and clear work on whole strokes ----
  function addMark(x, y, vx, vy) {
    if (marks.length >= MAX_MARKS) marks.shift();
    var m = brush === 'sand'
      ? { x: x, y: y, vx: vx, vy: vy, a: 1, fade: 0.012 + Math.random() * 0.01, r: 0.8 + Math.random() * 1.4, kind: 'sand' }
      : { x: x, y: y, vx: vx * 0.3, vy: vy * 0.3, a: 0.9, fade: 0.0045, r: 4 + Math.random() * 3, kind: 'silk' };
    marks.push(m);
    if (currentStroke) currentStroke.marks.push(m);
  }
  function strokeTo(x, y) {
    if (!last) { last = { x: x, y: y }; return; }
    var dx = x - last.x, dy = y - last.y, d = Math.sqrt(dx * dx + dy * dy);
    var steps = Math.max(1, Math.ceil(d / 3));
    for (var i = 0; i < steps; i++) {
      var px = last.x + dx * (i / steps), py = last.y + dy * (i / steps);
      for (var k = 0; k < (brush === 'sand' ? 2 : 1); k++) addMark(px, py, (Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 0.6);
    }
    last = { x: x, y: y };
  }
  function beginStroke() {
    currentStroke = { marks: [] };
    strokes.push(currentStroke);
    if (strokes.length > MAX_STROKES) strokes.shift();
    updateUndo();
  }
  function endStroke() {
    drawing = false; last = null; currentStroke = null;
    updateUndo();
  }
  function undo() {
    var s = strokes.pop();
    if (!s) return;
    s.marks.forEach(function (m) { m.undone = true; });
    updateUndo();
  }
  function clearSand() {
    strokes = [];
    marks.forEach(function (m) { m.fade = Math.max(m.fade, 0.07); });
    updateUndo();
  }
  function updateUndo() {
    var has = strokes.length > 0;
    document.querySelectorAll('[data-action="undo"], [data-action="clear"]').forEach(function (b) { b.disabled = !has; });
  }
  canvas.style.touchAction = 'none';
  canvas.addEventListener('pointerdown', function (e) {
    if (scene !== 'letgo' && scene !== 'free') return;
    ensureAudio();
    if (scene === 'free' && candleHit(e.clientX, e.clientY)) { toggleCandle(); return; }
    drawing = true; last = null; beginStroke(); strokeTo(e.clientX, e.clientY);
  });
  canvas.addEventListener('pointermove', function (e) { if (drawing) strokeTo(e.clientX, e.clientY); });
  window.addEventListener('pointerup', endStroke);
  window.addEventListener('pointercancel', endStroke);

  // ---- candle (free play only): hidden until someone asks for it. States: hidden, lit, smoking (blown out, then hidden). ----
  function candleHit(x, y) {
    return candle.state !== 'hidden' && Math.abs(x - candle.x) < 34 && y > candle.baseY - 110 && y < candle.baseY + 20;
  }
  function lightCandle() {
    candle.state = 'lit';
    candle.smokeUntil = 0;
    setCandleUI();
  }
  function blowOut() {
    if (candle.state !== 'lit') return;
    candle.state = 'smoking';
    candle.smokeUntil = performance.now() + 3200;
    for (var i = 0; i < 26; i++) {
      puffs.push({ x: candle.x + (Math.random() - 0.5) * 4, y: candle.baseY - 74, vx: (Math.random() - 0.5) * 0.5, vy: -(0.5 + Math.random() * 0.8), r: 3 + Math.random() * 4, a: 0.35 });
    }
    puff();
    setCandleUI();
  }
  function toggleCandle() {
    if (candle.state === 'lit') blowOut();
    else lightCandle();
  }
  function setCandleUI() {
    var btn = $('zen-candle');
    var label = candle.state === 'lit' ? 'Blow it out' : candle.state === 'smoking' ? 'Blowing out…' : 'Light a candle';
    btn.textContent = label;
    btn.setAttribute('aria-pressed', candle.state === 'lit' ? 'true' : 'false');
    btn.disabled = candle.state === 'smoking';
    $('zen-mic').disabled = candle.state !== 'lit';
    if (!mic.on) setMicStatus(candle.state === 'lit' ? 'Tap the flame to blow it out.' : 'Tap Light a candle to begin.');
  }
  function drawCandle(t, now) {
    if (candle.state === 'hidden') return;
    if (candle.state === 'smoking' && now > candle.smokeUntil) {
      candle.state = 'hidden';
      setCandleUI();
      return;
    }
    var x = candle.x, by = candle.baseY;
    var bodyW = 26, bodyH = 80, top = by - bodyH;
    var lit = candle.state === 'lit';

    // warm light on the dark sky and a soft pool on the table
    if (lit) {
      var glow = ctx.createRadialGradient(x, top - 10, 6, x, top - 10, 210);
      glow.addColorStop(0, 'rgba(255,184,96,0.36)');
      glow.addColorStop(0.45, 'rgba(255,128,48,0.10)');
      glow.addColorStop(1, 'rgba(255,128,48,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(x - 220, top - 220, 440, 440);
      var pool = ctx.createRadialGradient(x, by + 6, 4, x, by + 6, 90);
      pool.addColorStop(0, 'rgba(255,170,80,0.22)');
      pool.addColorStop(1, 'rgba(255,170,80,0)');
      ctx.fillStyle = pool;
      ctx.beginPath(); ctx.ellipse(x, by + 6, 90, 22, 0, 0, 6.283); ctx.fill();
    }

    // bronze saucer
    var saucer = ctx.createLinearGradient(0, by - 2, 0, by + 8);
    saucer.addColorStop(0, '#9a7a3c'); saucer.addColorStop(0.5, '#6b5226'); saucer.addColorStop(1, '#3a2a12');
    ctx.fillStyle = saucer;
    ctx.beginPath(); ctx.ellipse(x, by + 2, 44, 8, 0, 0, 6.283); ctx.fill();
    ctx.fillStyle = 'rgba(255,230,170,0.25)';
    ctx.beginPath(); ctx.ellipse(x - 6, by, 26, 3, 0, 0, 6.283); ctx.fill();

    // wax body: ivory with a soft highlight and shadow edge
    var wax = ctx.createLinearGradient(x - bodyW / 2, 0, x + bodyW / 2, 0);
    wax.addColorStop(0, '#c9b58a'); wax.addColorStop(0.28, '#f5ead0'); wax.addColorStop(0.55, '#fff7e4'); wax.addColorStop(1, '#b9a275');
    ctx.fillStyle = wax;
    ctx.beginPath();
    ctx.moveTo(x - bodyW / 2, by);
    ctx.lineTo(x - bodyW / 2, top);
    ctx.quadraticCurveTo(x, top - 5, x + bodyW / 2, top);
    ctx.lineTo(x + bodyW / 2, by);
    ctx.closePath(); ctx.fill();

    // a few wax drips down the side
    ctx.fillStyle = 'rgba(240,226,190,0.95)';
    [[-8, 16, 5], [5, 26, 4], [10, 12, 3]].forEach(function (d) {
      var dx = x + d[0], dy = top + d[1];
      ctx.beginPath();
      ctx.moveTo(dx - 2, dy);
      ctx.quadraticCurveTo(dx - 2.2, dy + d[2] + 3, dx, dy + d[2] + 4);
      ctx.quadraticCurveTo(dx + 2.2, dy + d[2] + 3, dx + 2, dy);
      ctx.closePath(); ctx.fill();
    });

    // melted top: a pool that glows when lit
    ctx.fillStyle = lit ? 'rgba(255,200,120,0.55)' : 'rgba(230,215,180,0.9)';
    ctx.beginPath(); ctx.ellipse(x, top + 1, bodyW / 2 - 1, 4, 0, 0, 6.283); ctx.fill();
    if (lit) {
      ctx.strokeStyle = 'rgba(255,140,50,0.8)'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.ellipse(x, top + 1, bodyW / 2 - 2, 3, 0, 0, 6.283); ctx.stroke();
    }

    // wick
    ctx.strokeStyle = '#1e1208'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, top); ctx.quadraticCurveTo(x + 1.5, top - 4, x + 0.5, top - 8); ctx.stroke();
    ctx.lineCap = 'butt';

    if (lit) {
      var sway = Math.sin(t * 2.3) * 1.6 + Math.sin(t * 5.1) * 0.8;
      var flick = 0.5 + 0.25 * Math.sin(t * 9) + 0.25 * Math.sin(t * 17 + 1);
      var fh = 36 + 5 * flick, fw = 9 + 1.5 * flick;
      var fy = top - 8, tipX = x + sway;
      ctx.globalCompositeOperation = 'lighter';
      // outer: orange teardrop
      var outer = ctx.createLinearGradient(0, fy, 0, fy - fh);
      outer.addColorStop(0, 'rgba(255,110,30,0.95)'); outer.addColorStop(0.6, 'rgba(255,90,20,0.45)'); outer.addColorStop(1, 'rgba(255,60,0,0)');
      ctx.fillStyle = outer;
      ctx.beginPath();
      ctx.moveTo(x, fy + 2);
      ctx.bezierCurveTo(x - fw * 1.3, fy - fh * 0.25, x - fw * 0.6 + sway * 0.4, fy - fh * 0.7, tipX, fy - fh);
      ctx.bezierCurveTo(x + fw * 0.6 + sway * 0.4, fy - fh * 0.7, x + fw * 1.3, fy - fh * 0.25, x, fy + 2);
      ctx.closePath(); ctx.fill();
      // middle: yellow
      var mid = ctx.createLinearGradient(0, fy, 0, fy - fh * 0.8);
      mid.addColorStop(0, 'rgba(255,220,110,0.95)'); mid.addColorStop(1, 'rgba(255,170,50,0)');
      ctx.fillStyle = mid;
      ctx.beginPath();
      ctx.moveTo(x, fy + 1);
      ctx.bezierCurveTo(x - fw * 0.8, fy - fh * 0.2, x - fw * 0.35 + sway * 0.3, fy - fh * 0.55, tipX * 0.5 + x * 0.5, fy - fh * 0.8);
      ctx.bezierCurveTo(x + fw * 0.35 + sway * 0.3, fy - fh * 0.55, x + fw * 0.8, fy - fh * 0.2, x, fy + 1);
      ctx.closePath(); ctx.fill();
      // core: white-blue at the base
      var core = ctx.createRadialGradient(x, fy, 0, x, fy, 9);
      core.addColorStop(0, 'rgba(230,240,255,0.95)'); core.addColorStop(1, 'rgba(150,190,255,0)');
      ctx.fillStyle = core;
      ctx.beginPath(); ctx.ellipse(x, fy - 1, 5, 6, 0, 0, 6.283); ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
    } else {
      // smoking: a thin curling wisp from the wick
      if (Math.random() < 0.6) {
        puffs.push({ x: x + (Math.random() - 0.5) * 2, y: top - 9, vx: 0.04, vy: -0.28, r: 1.2, a: 0.14, wisp: true });
      }
    }
  }

  // ---- drawing the sky, the breathing light, the sand, the stardust and the sweep ----
  function drawFrame(now) {
    var t = (now - t0) / 1000;
    ctx.clearRect(0, 0, W, H);

    // night sky
    var sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#07081a'); sky.addColorStop(0.55, '#10132c'); sky.addColorStop(1, '#0a0912');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
    stars.forEach(function (s) {
      var a = 0.25 + 0.4 * (0.5 + 0.5 * Math.sin(t * 0.8 + s.ph));
      ctx.fillStyle = s.gold ? 'rgba(246,214,150,' + a.toFixed(3) + ')' : 'rgba(220,225,255,' + (a * 0.8).toFixed(3) + ')';
      ctx.fillRect(s.x, s.y, s.s, s.s);
    });

    // breathing track and orb: shown while breathing, and in free play
    var showBreath = breathVisible();
    var phase = (1 - Math.cos(((now - t0) / 1000) * 2 * Math.PI / 10)) / 2;
    if (showBreath) {
      ctx.strokeStyle = 'rgba(233,213,176,0.28)'; ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (var x = 0; x <= W; x += 6) { if (x === 0) ctx.moveTo(x, trackY(x)); else ctx.lineTo(x, trackY(x)); }
      ctx.stroke();
      var ox = W * (0.12 + 0.76 * phase), oy = trackY(ox);
      var halo = ctx.createRadialGradient(ox, oy, 2, ox, oy, 42);
      halo.addColorStop(0, 'rgba(255,236,180,0.95)'); halo.addColorStop(0.4, 'rgba(246,200,120,0.35)'); halo.addColorStop(1, 'rgba(246,200,120,0)');
      ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(ox, oy, 42, 0, 6.283); ctx.fill();
      ctx.fillStyle = '#fbe7b5'; ctx.beginPath(); ctx.arc(ox, oy, 9, 0, 6.283); ctx.fill();
    }
    breathLabels(now);

    drawCandle(t, now);

    // sweep: a golden band moves across and dissolves everything it passes
    var sweepX = null;
    if (sweepStart !== null) {
      var p = (now - sweepStart) / SWEEP_MS;
      if (p >= 1) sweepStart = null;
      else {
        sweepX = W * 1.1 * Math.min(1, p);
        var band = ctx.createLinearGradient(sweepX - 120, 0, sweepX + 20, 0);
        band.addColorStop(0, 'rgba(246,200,120,0)');
        band.addColorStop(0.9, 'rgba(246,200,120,0.16)');
        band.addColorStop(1, 'rgba(246,200,120,0)');
        ctx.fillStyle = band; ctx.fillRect(sweepX - 120, 0, 140, H);
      }
    }

    // sand and silk marks, fading (anitya). Undone strokes disappear at once.
    marks = marks.filter(function (m) { return !m.undone && m.a > 0.01; });
    marks.forEach(function (m) {
      m.x += m.vx; m.y += m.vy;
      m.a -= m.fade;
      if (sweepX !== null && m.x < sweepX) m.a -= 0.12;
      if (m.kind === 'silk') {
        ctx.fillStyle = 'rgba(255,236,190,' + Math.max(0, m.a * 0.12).toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(m.x, m.y, m.r * 1.8, 0, 6.283); ctx.fill();
      }
      ctx.fillStyle = m.kind === 'silk' ? 'rgba(255,240,210,' + Math.max(0, m.a * 0.5).toFixed(3) + ')' : 'rgba(246,206,130,' + Math.max(0, m.a * 0.95).toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, 6.283); ctx.fill();
    });

    // stardust from released worries: drifts down, fades
    dust = dust.filter(function (p) { return p.a > 0.02; });
    var floor = H * 0.86;
    dust.forEach(function (p) {
      p.x += p.vx + Math.sin(t * 2 + p.ph) * 0.2; p.y += p.vy;
      p.vy = Math.min(p.vy + 0.004, 1.4);
      p.a -= p.y > floor ? 0.02 : 0.0012;
      if (sweepX !== null && p.x < sweepX) p.a -= 0.1;
      ctx.fillStyle = 'rgba(255,230,165,' + Math.max(0, p.a).toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
    });

    // smoke from a blown candle
    puffs = puffs.filter(function (q) { return q.a > 0.01 && q.y > -20; });
    puffs.forEach(function (q) {
      q.x += q.vx + Math.sin(t * 1.5 + q.y * 0.05) * 0.15; q.y += q.vy; q.r += 0.18;
      q.a -= q.wisp ? 0.02 : 0.004;
      ctx.fillStyle = 'rgba(200,195,205,' + Math.max(0, q.a).toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(q.x, q.y, q.r, 0, 6.283); ctx.fill();
    });

    drawBurn(now);
    readMic();
    requestAnimationFrame(drawFrame);
  }

  // ---- optional microphone (free play, off by default): a loud breath or blow puts the candle out ----
  function readMic() {
    if (!mic.on || !mic.analyser) return;
    if (candle.state !== 'lit') return;
    mic.analyser.getByteTimeDomainData(mic.data);
    var sum = 0;
    for (var i = 0; i < mic.data.length; i++) { var v = (mic.data[i] - 128) / 128; sum += v * v; }
    var rms = Math.sqrt(sum / mic.data.length);
    mic.loud = rms > 0.12 ? mic.loud + 1 : 0;
    if (mic.loud >= 3 && candle.state === 'lit') { blowOut(); mic.loud = 0; setMicStatus('Candle out. Light it again when you like.'); }
  }
  function setMicStatus(s) { $('zen-mic-status').textContent = s; }
  function startMic() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { setMicStatus('This browser cannot use the microphone. Tap the flame instead.'); return; }
    navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
      mic.stream = stream;
      ensureAudio();
      var src = ac.createMediaStreamSource(stream);
      mic.analyser = ac.createAnalyser(); mic.analyser.fftSize = 512;
      mic.data = new Uint8Array(mic.analyser.fftSize);
      src.connect(mic.analyser);
      mic.on = true;
      $('zen-mic').setAttribute('aria-pressed', 'true');
      $('zen-mic').textContent = 'Stop microphone';
      setMicStatus('Listening. Blow gently toward the screen.');
    }).catch(function () {
      setMicStatus('Microphone permission was not given. Tap the flame instead.');
    });
  }
  function stopMic() {
    if (mic.stream) mic.stream.getTracks().forEach(function (tr) { tr.stop(); });
    mic.stream = null; mic.analyser = null; mic.on = false;
    $('zen-mic').setAttribute('aria-pressed', 'false');
    $('zen-mic').textContent = 'Blow with microphone';
    if (candle.state !== 'hidden') setMicStatus('');
  }
  function setMicOption(enabled) {
    $('zen-mic').hidden = !enabled;
    if (!enabled) stopMic();
    if (enabled && candle.state === 'lit') setMicStatus('Blow with the microphone, or tap the flame.');
  }

  // ---- sound: a mixer with a master level and mute ----
  var ac = null, master = null, rainGain = null, droneGain = null, riverGain = null, binGain = null, binPanL = null, binPanR = null, bilateralOn = false;
  var masterLevel = 1, muted = false;
  function noiseBuffer(seconds) {
    var b = ac.createBuffer(1, Math.round(ac.sampleRate * seconds), ac.sampleRate), d = b.getChannelData(0);
    for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }
  function ensureAudio() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return true; }
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return false; }
    master = ac.createGain(); master.gain.value = muted ? 0 : masterLevel; master.connect(ac.destination);
    // rain: looping noise through a band-pass
    var rs = ac.createBufferSource(); rs.buffer = noiseBuffer(3); rs.loop = true;
    var bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2400; bp.Q.value = 0.4;
    rainGain = ac.createGain(); rainGain.gain.value = 0;
    rs.connect(bp); bp.connect(rainGain); rainGain.connect(master); rs.start();
    // river: low rumble of noise with a slow swell (LFO on the filter) and a bright splash layer
    var rv = ac.createBufferSource(); rv.buffer = noiseBuffer(4); rv.loop = true;
    var lpR = ac.createBiquadFilter(); lpR.type = 'lowpass'; lpR.frequency.value = 700; lpR.Q.value = 0.6;
    var lfo = ac.createOscillator(); lfo.frequency.value = 0.18;
    var lfoGain = ac.createGain(); lfoGain.gain.value = 320;
    lfo.connect(lfoGain); lfoGain.connect(lpR.frequency); lfo.start();
    var splash = ac.createBiquadFilter(); splash.type = 'highpass'; splash.frequency.value = 2200;
    riverGain = ac.createGain(); riverGain.gain.value = 0;
    rv.connect(lpR); lpR.connect(riverGain); rv.connect(splash); splash.connect(riverGain); riverGain.connect(master); rv.start();
    // tanpura-style drone
    var dosc = ac.createOscillator(); dosc.type = 'sawtooth'; dosc.frequency.value = 98;
    var lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420;
    droneGain = ac.createGain(); droneGain.gain.value = 0;
    dosc.connect(lp); lp.connect(droneGain); droneGain.connect(master); dosc.start();
    // bilateral: 200 Hz left, 206 Hz right (a 6 Hz binaural beat), pan follows the breath
    binGain = ac.createGain(); binGain.gain.value = 0;
    var oL = ac.createOscillator(), oR = ac.createOscillator();
    oL.frequency.value = 200; oR.frequency.value = 206;
    binPanL = ac.createStereoPanner(); binPanR = ac.createStereoPanner();
    binPanL.pan.value = -1; binPanR.pan.value = 1;
    oL.connect(binPanL); oR.connect(binPanR); binPanL.connect(binGain); binPanR.connect(binGain); binGain.connect(master);
    oL.start(); oR.start();
    return true;
  }
  function setGain(node, v) { if (node && ac) node.gain.setTargetAtTime(v, ac.currentTime, 0.1); }
  function applyMaster() { if (master && ac) master.gain.setTargetAtTime(muted ? 0 : masterLevel, ac.currentTime, 0.1); }
  function bilateralLevel() { return ($('zen-bilateral-level').value / 100) * 0.08; }
  function strikeBowl() {
    if (!ensureAudio()) return;
    var now = ac.currentTime;
    [196, 392, 587].forEach(function (f, i) {
      var o = ac.createOscillator(), g = ac.createGain();
      o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(0.22 / (i + 1), now + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 7);
      o.connect(g); g.connect(master); o.start(now); o.stop(now + 7.1);
    });
  }
  function puff() {
    if (!ensureAudio()) return;
    var src = ac.createBufferSource(); src.buffer = noiseBuffer(0.4);
    var lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900;
    var g = ac.createGain(); g.gain.setValueAtTime(0.5, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.4);
    src.connect(lp); lp.connect(g); g.connect(master); src.start(); src.stop(ac.currentTime + 0.45);
  }
  // The binaural pair moves with the breath.
  function followBreath() {
    if (!bilateralOn || !ac) return;
    var p = breathPhase(performance.now());
    binPanL.pan.setTargetAtTime(-1 + (p + 1) * 0.25, ac.currentTime, 0.05);
    binPanR.pan.setTargetAtTime(1 - (p + 1) * 0.25, ac.currentTime, 0.05);
    requestAnimationFrame(followBreath);
  }
  function setBilateral(on) {
    if (!ensureAudio()) return;
    bilateralOn = on;
    setGain(binGain, bilateralOn ? bilateralLevel() : 0);
    var btn = $('zen-bilateral');
    btn.setAttribute('aria-pressed', bilateralOn ? 'true' : 'false');
    btn.textContent = bilateralOn ? 'On' : 'Off';
    if (bilateralOn) followBreath();
  }

  // ---- controls ----
  document.querySelectorAll('[data-brush]').forEach(function (b) {
    b.addEventListener('click', function () {
      brush = b.getAttribute('data-brush');
      setBrushUI();
    });
  });
  function setBrushUI() {
    document.querySelectorAll('[data-brush]').forEach(function (o) { o.setAttribute('aria-pressed', o.getAttribute('data-brush') === brush ? 'true' : 'false'); });
  }
  // Sand controls appear in the Let go step and in free play. One handler serves both.
  document.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-action]') : null;
    if (!b || b.disabled) return;
    var action = b.getAttribute('data-action');
    if (action === 'undo') undo();
    if (action === 'clear') clearSand();
    if (action === 'sweep') sweepStart = performance.now();
    if (action === 'save') saveImage();
  });
  $('zen-candle').addEventListener('click', function () { ensureAudio(); toggleCandle(); });
  $('zen-mic').addEventListener('click', function () { if (mic.on) stopMic(); else startMic(); });
  $('zen-mic-opt').addEventListener('change', function (e) { setMicOption(e.target.checked); });
  $('zen-bilateral').addEventListener('click', function () { setBilateral(!bilateralOn); });
  $('zen-bilateral-level').addEventListener('input', function () { if (bilateralOn) setGain(binGain, bilateralLevel()); });
  $('zen-bowl').addEventListener('click', strikeBowl);
  $('zen-rain').addEventListener('input', function (e) { if (ensureAudio()) setGain(rainGain, (e.target.value / 100) * 0.18); });
  $('zen-river').addEventListener('input', function (e) { if (ensureAudio()) setGain(riverGain, (e.target.value / 100) * 0.22); });
  $('zen-drone').addEventListener('input', function (e) { if (ensureAudio()) setGain(droneGain, (e.target.value / 100) * 0.12); });
  $('zen-master').addEventListener('input', function (e) { masterLevel = e.target.value / 100; if (ensureAudio()) applyMaster(); });
  $('zen-mute').addEventListener('click', function () {
    muted = !muted;
    this.setAttribute('aria-pressed', muted ? 'true' : 'false');
    this.textContent = muted ? 'Unmute' : 'Mute all';
    if (ensureAudio()) applyMaster();
  });

  // Journey controls
  $('zen-begin-journey').addEventListener('click', beginJourney);
  $('zen-free-open').addEventListener('click', openFree);
  $('zen-free-open2').addEventListener('click', openFree);
  $('zen-free-close').addEventListener('click', closeFree);
  $('zen-next-release').addEventListener('click', advanceStep);
  $('zen-next-breathe').addEventListener('click', advanceStep);
  $('zen-finish').addEventListener('click', advanceStep);
  $('zen-again').addEventListener('click', beginJourney);

  // ---- save this moment: a 1080 x 1920 image for stories ----
  function saveImage() {
    var out = document.createElement('canvas');
    out.width = 1080; out.height = 1920;
    var o = out.getContext('2d');
    var g = o.createLinearGradient(0, 0, 0, 1920);
    g.addColorStop(0, '#07081a'); g.addColorStop(0.6, '#10132c'); g.addColorStop(1, '#0a0912');
    o.fillStyle = g; o.fillRect(0, 0, 1080, 1920);
    var s = Math.max(1080 / canvas.width, 1920 / canvas.height);
    var dw = canvas.width * s, dh = canvas.height * s;
    o.drawImage(canvas, (1080 - dw) / 2, (1920 - dh) / 2, dw, dh);
    // quiet header
    o.fillStyle = 'rgba(7,8,26,0.55)'; o.fillRect(0, 0, 1080, 300);
    o.fillStyle = '#f1d9a6'; o.textAlign = 'center'; o.textBaseline = 'middle';
    o.font = '64px Georgia, serif'; o.fillText('3 Minutes of Stillness', 540, 150);
    o.fillStyle = 'rgba(241,217,166,0.6)'; o.font = '30px Georgia, serif';
    o.fillText('Release, breathe, let go', 540, 220);
    // watermark
    o.textAlign = 'right'; o.fillStyle = 'rgba(241,217,166,0.75)'; o.font = '34px Georgia, serif';
    o.fillText('poojapathvala.in/zen', 1040, 1862);
    out.toBlob(function (blob) {
      if (!blob) return;
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'stillness-poojapathvala.png';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    }, 'image/png');
  }

  // ---- deep-link presets: /zen?mode=overthinking, bilateral or sleep open free play with the right sound ----
  var PRESETS = {
    overthinking: { label: 'For overthinking: tanpura, soft rain and the breathing sound.', panel: 'zen-panel-breathe', bilateral: true, rain: 30, river: 0, drone: 40 },
    bilateral: { label: 'For the breathing sound: a binaural pair that moves with the light.', panel: 'zen-panel-breathe', bilateral: true, rain: 0, river: 0, drone: 0 },
    sleep: { label: 'For sleep: river, rain and tanpura, with slow breathing.', panel: 'zen-panel-sound', bilateral: false, rain: 40, river: 50, drone: 30 },
  };
  var presetMode = new URLSearchParams(window.location.search).get('mode');
  var preset = PRESETS[presetMode] ? PRESETS[presetMode] : null;
  function highlight(panelId) {
    document.querySelectorAll('.zen-panel').forEach(function (p) { p.classList.toggle('zen-hi', p.id === panelId); });
  }
  function applyPreset(p) {
    if (!ensureAudio()) return;
    var sliders = [['zen-rain', p.rain, rainGain, 0.18], ['zen-river', p.river, riverGain, 0.22], ['zen-drone', p.drone, droneGain, 0.12]];
    sliders.forEach(function (s) {
      $(s[0]).value = s[1];
      setGain(s[2], (s[1] / 100) * s[3]);
    });
    if (p.bilateral !== bilateralOn) setBilateral(p.bilateral);
    highlight(p.panel);
    $('zen-preset').hidden = true;
  }
  if (preset) {
    openFree();
    $('zen-preset-msg').textContent = preset.label + ' Tap begin to start the sound.';
    $('zen-preset').hidden = false;
    highlight(preset.panel);
    $('zen-begin').addEventListener('click', function () { applyPreset(preset); });
  }
  resize();
  setCandleUI();
  setBrushUI();
  updateUndo();
  requestAnimationFrame(drawFrame);
  if (!preset) showScene('intro');
})();
