// Guided calm practice in 2, 5 or 10 minutes: stages with a bowl cue at each change, and an optional spoken guide. Synthesised in the browser.
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var circle = $('pr-circle'), phase = $('pr-phase'), count = $('med-stage-time'), total = $('med-total-time');
  var bar = $('pr-bar'), prompt = $('med-prompt'), startBtn = $('med-start'), pauseBtn = $('med-pause'), stopBtn = $('med-stop');
  var stageList = $('med-stages');
  var voiceBox = $('med-voice'), repeatBox = $('med-repeat'), repeatNote = $('med-repeat-note');
  var lengthInputs = document.querySelectorAll('input[name="med-length"]');
  if (!circle || !startBtn) return;
  var REPEAT_MS = 5 * 60 * 1000, repeatTimer = null;
  var GAP_MS = 6000;  // silence between spoken lines, so the visitor can breathe and follow

  // The spoken lines, read one at a time.
  var SETTLE = [
    'Welcome to this practice. There is nothing to achieve here. Simply sit, and be with yourself.',
    'Find a comfortable seat. Let your back be upright, but not stiff. Let your hands rest wherever they fall.',
    'If it feels right, close your eyes. Or let your gaze soften toward the floor.',
    'Take one slow breath in. And let it go, gently.',
    'Now let the breath return to its own rhythm. You do not need to control it.',
    'Notice the sounds around you. Hear them without naming them, the way you would hear rain.',
    'Feel where your body touches the seat or the floor. Let the weight of you settle down.',
    'With each exhale, allow yourself to become a little heavier, and a little calmer.',
  ];
  var BODY = [
    'Now we will move your attention slowly through the body. Begin with the feet.',
    'Notice the toes, the soles, and the heels. Let them soften.',
    'Move your attention up to the ankles and the calves. Breathe into any tightness, and let it loosen.',
    'Notice the knees and the thighs. Feel their weight against the floor or the cushion.',
    'Bring attention to the hips and the lower back. Let the belly be soft, and let each breath move it gently.',
    'Notice the chest, rising and falling. Let the shoulders drop away from the ears.',
    'Move attention down the arms, to the elbows, the wrists, and the fingers. Let them rest.',
    'Feel the neck and the jaw. Unclench the teeth. Let the tongue rest softly.',
    'Notice the face. The forehead, the eyes, and the cheeks. Let them smooth out.',
    'Now take in the whole body, from the crown of the head to the feet, as one field of sensation. Breathe into all of it.',
  ];
  var OPEN = [
    'Now let your attention rest on whatever is here. Nothing needs to be chosen.',
    'Sounds may come and go. Let them arrive, and let them leave.',
    'Sensations too. A warmth, a pressure, a pulse. Simply notice them.',
    'Thoughts will arise. This is natural. When you notice one, let it pass like a cloud.',
    'Then gently come back to the breath.',
    'You may return again and again. Each return is the practice itself.',
    'Let the breath be your anchor. Breathe in. And breathe out.',
    'Rest in this openness for a few more breaths.',
    'Now begin to bring a little movement back. Wiggle the fingers and the toes.',
    'When you are ready, let your eyes open, if they were closed. Notice the room around you.',
    'Carry this stillness with you into the rest of your day.',
  ];
  var PROMPTS = {
    settle: 'Sit comfortably. Let the breath be natural. Notice the sounds around you without naming them.',
    body: 'Move attention slowly from the feet up to the head. Soften any tension you notice on the way.',
    open: 'Let attention rest on whatever is here. When thoughts arise, notice them and gently come back to the breath.',
  };
  var CLOSING = 'Practice complete. Notice how you feel now. Thank you for sitting with yourself.';

  // Each length has its own stages. Times are in seconds; guide lines are spoken during each stage.
  var SESSIONS = {
    2: [
      { name: 'Settle', secs: 120, prompt: PROMPTS.settle, guide: SETTLE.slice(0, 6) },
    ],
    5: [
      { name: 'Settle', secs: 90, prompt: PROMPTS.settle, guide: SETTLE.slice(0, 4) },
      { name: 'Body', secs: 90, prompt: PROMPTS.body, guide: [BODY[0], BODY[2], BODY[4], BODY[6], BODY[9]] },
      { name: 'Open awareness', secs: 120, prompt: PROMPTS.open, guide: OPEN.slice(0, 5).concat([OPEN[10]]) },
    ],
    10: [
      { name: 'Settle', secs: 120, prompt: PROMPTS.settle, guide: SETTLE },
      { name: 'Body', secs: 240, prompt: PROMPTS.body, guide: BODY },
      { name: 'Open awareness', secs: 240, prompt: PROMPTS.open, guide: OPEN },
    ],
  };
  var STAGES = SESSIONS[10];
  var TOTAL = 0;
  var ac = null, running = false, paused = false, stageIdx = 0, left = 0, elapsed = 0, last = 0, timer = null;
  var speechId = 0;

  function sumSecs(list) { return list.reduce(function (s, x) { return s + x.secs; }, 0); }
  function ensureAudio() {
    if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return false; } }
    if (ac.state === 'suspended') ac.resume();
    return true;
  }
  function bowl(freqs, dur) {
    if (!ensureAudio()) return;
    var now = ac.currentTime;
    freqs.forEach(function (f, i) {
      var o = ac.createOscillator(), g = ac.createGain();
      o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(0.16 / (i + 1), now + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      o.connect(g); g.connect(ac.destination);
      o.start(now); o.stop(now + dur + 0.1);
    });
  }
  // Spoken guide, using the browser's built-in speech. Off unless the visitor ticks the box.
  // Lines are read one at a time; each waits for the previous line to end, then GAP_MS of silence.
  function stopSpeech() {
    speechId++;
    try { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); } catch (e) {}
  }
  // Browsers do not report a voice's gender, so female voices are found by name. The list covers
  // macOS, iOS, Windows, Chrome and Android voice names. Where none matches, the closest English voice is used.
  var FEMALE_VOICES = ['veena', 'lekha', 'samantha', 'karen', 'tessa', 'moira', 'serena', 'victoria', 'fiona', 'allison', 'ava', 'susan', 'zira', 'hazel', 'aria', 'jenny', 'libby', 'sonia', 'linda', 'google uk english female', 'google us english', 'english india', 'english united kingdom', 'english united states'];
  // Some browsers return no voices until they have loaded them, so wait briefly for the list.
  function withVoices(cb) {
    var ss = window.speechSynthesis, list = ss.getVoices();
    if (list && list.length) return cb(list);
    var called = false;
    function go() { if (called) return; called = true; cb(ss.getVoices() || []); }
    ss.onvoiceschanged = go;
    setTimeout(go, 1500);
  }
  function pickVoice(list) {
    var english = list.filter(function (v) { return /^en/i.test(v.lang); });
    for (var k = 0; k < FEMALE_VOICES.length; k++) {
      for (var j = 0; j < english.length; j++) {
        if (english[j].name.toLowerCase().indexOf(FEMALE_VOICES[k]) !== -1) return { voice: english[j], female: true };
      }
    }
    return { voice: english[0] || null, female: false };
  }
  function speakGuide(lines) {
    stopSpeech();
    if (!voiceBox || !voiceBox.checked || !('speechSynthesis' in window) || !window.SpeechSynthesisUtterance) return;
    var id = speechId, i = 0, voice = null, pitch = 1.15;
    withVoices(function (list) {
      if (id !== speechId) return;
      var picked = pickVoice(list);
      voice = picked.voice;
      pitch = picked.female ? 1.15 : 1.3;  // a higher pitch keeps the guide gentle when no female voice is found
      if (!picked.female && repeatNote) repeatNote.textContent = 'A female voice is not installed on this device, so the closest available voice is used.';
      next();
    });
    function next() {
      if (id !== speechId || i >= lines.length) return;
      var line = lines[i++], finished = false;
      function after() {
        if (finished || id !== speechId) return;
        finished = true;
        setTimeout(next, GAP_MS);
      }
      try {
        var u = new SpeechSynthesisUtterance(line);
        if (voice) { u.voice = voice; u.lang = voice.lang; }
        u.rate = 0.8; u.pitch = pitch;  // slower, for a softer voice
        u.onend = after; u.onerror = after;
        setTimeout(after, 20000);  // fallback for browsers that never fire onend
        window.speechSynthesis.speak(u);
      } catch (e) { after(); }
    }
  }
  function cancelRepeat() {
    clearTimeout(repeatTimer); repeatTimer = null;
    if (repeatNote) repeatNote.textContent = '';
  }
  function scheduleRepeat() {
    cancelRepeat();
    if (!repeatBox || !repeatBox.checked) return;
    if (repeatNote) repeatNote.textContent = 'The practice will repeat in 5 minutes. Press Stop to cancel.';
    repeatTimer = setTimeout(function () { repeatTimer = null; start(); }, REPEAT_MS);
  }
  function fmt(s) { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + (s % 60 < 10 ? '0' : '') + (s % 60); }
  function renderStages() {
    stageList.textContent = '';
    STAGES.forEach(function (st, i) {
      var li = document.createElement('li');
      li.textContent = (i + 1) + '. ' + st.name + ' · ' + Math.round(st.secs / 60) + ' min';
      li.setAttribute('data-stage', i);
      li.className = i === stageIdx && running ? 'med-current' : '';
      stageList.appendChild(li);
    });
  }
  function setLength(mins) {
    if (running) return;
    STAGES = SESSIONS[mins];
    TOTAL = sumSecs(STAGES);
    total.textContent = fmt(TOTAL);
    count.textContent = fmt(STAGES[0].secs);
    renderStages();
  }
  function enterStage() {
    var st = STAGES[stageIdx];
    left = st.secs * 1000;
    phase.textContent = st.name;
    prompt.textContent = st.prompt;
    bowl(stageIdx === 0 ? [396, 792] : [528, 1056], 3.5);
    var idx = stageIdx;
    setTimeout(function () { if (running && stageIdx === idx) speakGuide(st.guide); }, 1500);
    renderStages();
  }
  function breatheCircle(on) {
    if (circle.classList.contains('med-figure')) return;  // the figure stays still
    circle.style.transition = on ? 'transform 6s ease-in-out' : 'transform 1.2s ease-in-out';
    circle.style.transform = on ? 'scale(1.35)' : 'scale(1)';
  }
  function tick(now) {
    if (!running) return;
    var dt = now - last; last = now;
    if (!paused) {
      left -= dt; elapsed += dt;
      count.textContent = fmt(left / 1000);
      total.textContent = fmt((TOTAL * 1000 - elapsed) / 1000);
      bar.style.width = Math.min(100, (elapsed / (TOTAL * 1000)) * 100).toFixed(1) + '%';
      if (left <= 0) {
        stageIdx++;
        if (stageIdx >= STAGES.length) { finish(true); return; }
        enterStage();
      }
    }
  }
  function setLengthInputs(disabled) {
    for (var i = 0; i < lengthInputs.length; i++) lengthInputs[i].disabled = disabled;
  }
  function start() {
    if (running) return;
    cancelRepeat();
    ensureAudio();
    running = true; paused = false; stageIdx = 0; elapsed = 0;
    setLengthInputs(true);
    startBtn.hidden = true; pauseBtn.hidden = false; stopBtn.hidden = false;
    pauseBtn.textContent = 'Pause';
    breatheCircle(true);
    enterStage();
    last = performance.now();
    timer = setInterval(function () { tick(performance.now()); }, 100);
  }
  function finish(done) {
    running = false; clearInterval(timer);
    setLengthInputs(false);
    if (done) bowl([396, 792, 1188], 5);
    stopSpeech();
    phase.textContent = done ? 'Practice complete' : 'Practice stopped';
    prompt.textContent = done ? 'Notice how you feel now. You can practise again whenever you like.' : 'You can start again whenever you are ready.';
    if (done) {
      if (voiceBox && voiceBox.checked) speakGuide([CLOSING]);
      scheduleRepeat();
    } else cancelRepeat();
    count.textContent = '—';
    total.textContent = done ? '0:00' : total.textContent;
    if (done) bar.style.width = '100%';
    breatheCircle(false);
    startBtn.hidden = false; startBtn.textContent = 'Start again';
    pauseBtn.hidden = true; stopBtn.hidden = true;
    renderStages();
  }
  function togglePause() {
    if (!running) return;
    paused = !paused;
    pauseBtn.textContent = paused ? 'Resume' : 'Pause';
    if (paused) { stopSpeech(); circle.style.transition = 'none'; }
    else { last = performance.now(); breatheCircle(true); }
  }
  setLength(10);
  for (var i = 0; i < lengthInputs.length; i++) {
    lengthInputs[i].addEventListener('change', function () { setLength(parseInt(this.value, 10)); });
  }
  startBtn.addEventListener('click', start);
  pauseBtn.addEventListener('click', togglePause);
  stopBtn.addEventListener('click', function () { finish(false); });
})();
