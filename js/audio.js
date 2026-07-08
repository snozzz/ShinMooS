/* ==========================================================
   星语谷物语 · 音频引擎（WebAudio 全程序化，无外部素材）
   —— 音乐盒风四季 BGM / 鸟鸣虫鸣雨声 / 全套音效
   ========================================================== */
const AUDIO = (() => {
  let ctx = null, master, musicBus, sfxBus, ambBus, delaySend;
  let unlocked = false;
  let musicOn = true, sfxOn = true;
  let season = 'spring', hour = 8, weather = 'sunny', beach = false;
  let rainNode = null, rainGain = null;
  let schedTimer = null, nextNoteTime = 0, step = 0;

  /* 四季音乐配置：音阶(半音, 相对根音)、根音、速度、音色亮度 */
  const SEASON_MUSIC = {
    spring: { root: 261.63, scale: [0, 2, 4, 7, 9],  bpm: 84, bright: 1.0 },  // C 大调五声
    summer: { root: 293.66, scale: [0, 2, 4, 7, 9],  bpm: 92, bright: 1.15 }, // D
    fall:   { root: 220.00, scale: [0, 3, 5, 7, 10], bpm: 74, bright: 0.85 }, // A 小调五声
    winter: { root: 246.94, scale: [0, 2, 3, 7, 10], bpm: 62, bright: 0.7 },  // B 冷调
  };
  /* 和弦进行（音阶音级） I - vi - IV - V 变体 */
  const PROG = [[0, 2, 4], [5, 0, 2], [3, 5, 0], [4, 6, 1]];

  function ensureCtx() {
    if (ctx) return;
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.55; master.connect(ctx.destination);
    musicBus = ctx.createGain(); musicBus.gain.value = musicOn ? 0.42 : 0;
    sfxBus = ctx.createGain(); sfxBus.gain.value = sfxOn ? 0.9 : 0;
    ambBus = ctx.createGain(); ambBus.gain.value = 0.5;
    musicBus.connect(master); sfxBus.connect(master); ambBus.connect(master);
    /* 梦幻回声 */
    const delay = ctx.createDelay(1.2); delay.delayTime.value = 0.42;
    const fb = ctx.createGain(); fb.gain.value = 0.34;
    const damp = ctx.createBiquadFilter(); damp.type = 'lowpass'; damp.frequency.value = 2200;
    delay.connect(damp); damp.connect(fb); fb.connect(delay);
    delaySend = ctx.createGain(); delaySend.gain.value = 0.5;
    delaySend.connect(delay); delay.connect(musicBus);
  }

  function unlock() {
    ensureCtx();
    if (ctx.state === 'suspended') ctx.resume();
    if (!unlocked) {
      unlocked = true;
      nextNoteTime = ctx.currentTime + 0.1;
      schedTimer = setInterval(scheduler, 60);
    }
  }

  /* ---------------- 基础合成 ---------------- */
  function tone(bus, { f = 440, t = 0, dur = 0.3, type = 'sine', vol = 0.5, slide = 0, attack = 0.005, filter = 0, pan = 0, send = 0 }) {
    if (!ctx) return;
    const t0 = ctx.currentTime + t;
    const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t0);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f + slide), t0 + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    let node = o;
    if (filter) { const bi = ctx.createBiquadFilter(); bi.type = 'lowpass'; bi.frequency.value = filter; o.connect(bi); node = bi; }
    let out = g;
    if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); out = p; }
    node.connect(g); out.connect(bus);
    if (send > 0 && delaySend) { const sg = ctx.createGain(); sg.gain.value = send; g.connect(sg); sg.connect(delaySend); }
    o.start(t0); o.stop(t0 + dur + 0.05);
  }
  let noiseBuf = null;
  function getNoise() {
    if (noiseBuf) return noiseBuf;
    const len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    noiseBuf = buf; return buf;
  }
  function noise(bus, { t = 0, dur = 0.2, vol = 0.4, fq = 1000, q = 1, type = 'bandpass', slide = 0 }) {
    if (!ctx) return;
    const t0 = ctx.currentTime + t;
    const src = ctx.createBufferSource(); src.buffer = getNoise(); src.loop = true;
    const bi = ctx.createBiquadFilter(); bi.type = type; bi.frequency.setValueAtTime(fq, t0); bi.Q.value = q;
    if (slide) bi.frequency.exponentialRampToValueAtTime(Math.max(40, fq + slide), t0 + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(bi); bi.connect(g); g.connect(bus);
    src.start(t0); src.stop(t0 + dur + 0.05);
  }

  /* ---------------- BGM 调度器 ---------------- */
  function scheduler() {
    if (!ctx || !unlocked) return;
    while (nextNoteTime < ctx.currentTime + 0.25) {
      scheduleStep(step, nextNoteTime);
      const m = SEASON_MUSIC[season] || SEASON_MUSIC.spring;
      nextNoteTime += (60 / m.bpm) / 2;   // 八分音符
      step = (step + 1) % 64;
    }
  }
  function degToFreq(m, deg, oct = 0) {
    const n = m.scale.length;
    const o = Math.floor(deg / n) + oct, d = ((deg % n) + n) % n;
    return m.root * Math.pow(2, (m.scale[d] + o * 12) / 12);
  }
  let melodyPos = 4;
  function scheduleStep(s, t) {
    if (!musicOn) return;
    const m = SEASON_MUSIC[season] || SEASON_MUSIC.spring;
    const night = (hour >= 20 || hour < 5.5);
    const bar = Math.floor(s / 16), beat = s % 16;
    const chord = PROG[bar % PROG.length];
    const dt = Math.max(0, t - ctx.currentTime);
    const vol = night ? 0.55 : 1;
    /* 低音（每小节 1、9 拍） */
    if (beat === 0 || beat === 8) {
      tone(musicBus, { f: degToFreq(m, chord[0], -2), t: dt, dur: 1.6, type: 'sine', vol: 0.32 * vol, attack: 0.02, send: 0.15 });
    }
    /* 琶音（音乐盒） */
    if (beat % 2 === 0 && !(night && beat % 4 === 2)) {
      const deg = chord[(beat / 2) % 3] + (beat % 8 >= 4 ? 7 : 0);
      tone(musicBus, { f: degToFreq(m, deg, 0), t: dt, dur: 0.5, type: 'triangle', vol: 0.16 * vol * m.bright, attack: 0.004, send: 0.5, pan: (beat % 4 - 1.5) * 0.2 });
    }
    /* 旋律（随机漫步五声音阶，第二小节起） */
    if (beat % 4 === 2 && Math.random() < (night ? 0.45 : 0.8)) {
      melodyPos += [(-2), -1, -1, 0, 1, 1, 2][(Math.random() * 7) | 0];
      melodyPos = Math.max(2, Math.min(9, melodyPos));
      const f = degToFreq(m, chord[0] + melodyPos, 1);
      tone(musicBus, { f, t: dt, dur: 0.9, type: 'sine', vol: 0.20 * vol, attack: 0.01, send: 0.7 });
      tone(musicBus, { f: f * 2.001, t: dt, dur: 0.5, type: 'sine', vol: 0.05 * vol, send: 0.7 }); // 泛音闪光
    }
    /* 冬季钟铃点缀 */
    if (season === 'winter' && beat === 12 && Math.random() < 0.3) {
      tone(musicBus, { f: degToFreq(m, chord[2], 2), t: dt, dur: 1.8, type: 'sine', vol: 0.10, send: 0.9 });
    }
    /* ------- 环境音 ------- */
    const raining = (weather === 'rain' || weather === 'storm');
    if (!raining && !night && season !== 'winter' && Math.random() < 0.05) birdChirp(dt + Math.random() * 0.3);
    if (!raining && night && season !== 'winter' && Math.random() < 0.12) cricket(dt + Math.random() * 0.2);
    if (weather === 'storm' && Math.random() < 0.006) thunder(dt + Math.random());
    if (night && Math.random() < 0.008) owl(dt + Math.random());
    if (beach && !night && !raining && Math.random() < 0.02) gull(dt + Math.random() * 0.4);
  }
  function owl(t) {
    tone(ambBus, { f: 390, t, dur: 0.28, type: 'sine', vol: 0.10, slide: -60, filter: 900 });
    tone(ambBus, { f: 340, t: t + 0.42, dur: 0.5, type: 'sine', vol: 0.10, slide: -70, filter: 900 });
  }
  function gull(t) {
    const n = 2 + (Math.random() * 2 | 0);
    for (let i = 0; i < n; i++)
      tone(ambBus, { f: 1150 + Math.random() * 250, t: t + i * 0.28, dur: 0.24, type: 'sawtooth', vol: 0.035, slide: -450, filter: 2400, pan: Math.random() * 1.2 - 0.6 });
  }
  function birdChirp(t) {
    const base = 2400 + Math.random() * 1400, n = 2 + (Math.random() * 3 | 0);
    for (let i = 0; i < n; i++)
      tone(ambBus, { f: base + Math.random() * 400, t: t + i * 0.09, dur: 0.07, type: 'sine', vol: 0.06, slide: 300, pan: Math.random() * 1.4 - 0.7 });
  }
  function cricket(t) {
    for (let i = 0; i < 3; i++)
      tone(ambBus, { f: 4200, t: t + i * 0.05, dur: 0.03, type: 'square', vol: 0.014, filter: 5000, pan: Math.random() * 1.2 - 0.6 });
  }
  function thunder(t) {
    noise(ambBus, { t, dur: 1.8, vol: 0.25, fq: 120, q: 0.5, type: 'lowpass', slide: -60 });
  }

  /* ---------------- 雨声（持续循环） ---------------- */
  function setRain(on, storm) {
    if (!ctx) return;
    if (on && !rainNode) {
      rainNode = ctx.createBufferSource(); rainNode.buffer = getNoise(); rainNode.loop = true;
      const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 1400;
      const f2 = ctx.createBiquadFilter(); f2.type = 'lowpass'; f2.frequency.value = 6000;
      rainGain = ctx.createGain(); rainGain.gain.value = 0;
      rainNode.connect(f); f.connect(f2); f2.connect(rainGain); rainGain.connect(ambBus);
      rainNode.start();
    }
    if (rainGain) rainGain.gain.linearRampToValueAtTime(on ? (storm ? 0.30 : 0.20) : 0, ctx.currentTime + 1.5);
    if (!on && rainNode) { const n = rainNode; setTimeout(() => { try { n.stop(); } catch (e) {} }, 2000); rainNode = null; }
  }

  /* ---------------- 音效 ---------------- */
  const SFX = {
    ui:      () => tone(sfxBus, { f: 660, dur: 0.08, type: 'triangle', vol: 0.25 }),
    error:   () => { tone(sfxBus, { f: 220, dur: 0.15, type: 'triangle', vol: 0.3 }); tone(sfxBus, { f: 185, t: 0.1, dur: 0.2, type: 'triangle', vol: 0.3 }); },
    dig:     () => { noise(sfxBus, { dur: 0.18, vol: 0.5, fq: 300, q: 0.8, slide: -150 }); tone(sfxBus, { f: 90, dur: 0.12, type: 'sine', vol: 0.4, slide: -40 }); },
    water:   () => noise(sfxBus, { dur: 0.4, vol: 0.35, fq: 2000, q: 0.6, slide: 1800 }),
    refill:  () => { noise(sfxBus, { dur: 0.5, vol: 0.4, fq: 900, q: 1, slide: 2200 }); tone(sfxBus, { f: 520, t: 0.15, dur: 0.3, type: 'sine', vol: 0.15, slide: 260 }); },
    chop:    () => { noise(sfxBus, { dur: 0.1, vol: 0.55, fq: 800, q: 1.5, slide: -400 }); tone(sfxBus, { f: 140, dur: 0.09, type: 'square', vol: 0.22, slide: -60, filter: 600 }); },
    rock:    () => { noise(sfxBus, { dur: 0.12, vol: 0.5, fq: 2400, q: 2, slide: -1200 }); tone(sfxBus, { f: 300, dur: 0.08, type: 'square', vol: 0.15, filter: 1200 }); },
    crack:   () => { noise(sfxBus, { dur: 0.3, vol: 0.6, fq: 1500, q: 1, slide: -900 }); tone(sfxBus, { f: 200, dur: 0.2, type: 'sine', vol: 0.3, slide: -120 }); },
    cut:     () => noise(sfxBus, { dur: 0.15, vol: 0.4, fq: 3500, q: 1.2, slide: -1500 }),
    plant:   () => { noise(sfxBus, { dur: 0.1, vol: 0.3, fq: 500, q: 1 }); tone(sfxBus, { f: 760, t: 0.06, dur: 0.12, type: 'sine', vol: 0.2, slide: 120 }); },
    harvest: () => { tone(sfxBus, { f: 620, dur: 0.1, type: 'triangle', vol: 0.3 }); tone(sfxBus, { f: 830, t: 0.07, dur: 0.15, type: 'triangle', vol: 0.3 }); },
    pop:     () => tone(sfxBus, { f: 480, dur: 0.1, type: 'sine', vol: 0.35, slide: 240 }),
    coin:    () => { tone(sfxBus, { f: 1180, dur: 0.09, type: 'triangle', vol: 0.3 }); tone(sfxBus, { f: 1570, t: 0.08, dur: 0.22, type: 'triangle', vol: 0.28 }); },
    buy:     () => { tone(sfxBus, { f: 880, dur: 0.08, type: 'triangle', vol: 0.3 }); tone(sfxBus, { f: 1174, t: 0.07, dur: 0.1, type: 'triangle', vol: 0.28 }); tone(sfxBus, { f: 1568, t: 0.14, dur: 0.18, type: 'triangle', vol: 0.25 }); },
    splash:  () => { noise(sfxBus, { dur: 0.35, vol: 0.45, fq: 1200, q: 0.8, slide: 900 }); tone(sfxBus, { f: 300, dur: 0.2, type: 'sine', vol: 0.2, slide: -120 }); },
    bite:    () => { tone(sfxBus, { f: 950, dur: 0.07, type: 'square', vol: 0.3, filter: 2000 }); tone(sfxBus, { f: 950, t: 0.12, dur: 0.07, type: 'square', vol: 0.3, filter: 2000 }); },
    catch:   () => { [523, 659, 784, 1046].forEach((f, i) => tone(sfxBus, { f, t: i * 0.09, dur: 0.25, type: 'triangle', vol: 0.3, send: 0.4 })); },
    fail:    () => { tone(sfxBus, { f: 392, dur: 0.2, type: 'triangle', vol: 0.3 }); tone(sfxBus, { f: 311, t: 0.15, dur: 0.35, type: 'triangle', vol: 0.3 }); },
    talk:    () => tone(sfxBus, { f: 540 + Math.random() * 160, dur: 0.05, type: 'triangle', vol: 0.13 }),
    gift:    () => { tone(sfxBus, { f: 784, dur: 0.12, type: 'triangle', vol: 0.3 }); tone(sfxBus, { f: 988, t: 0.1, dur: 0.2, type: 'triangle', vol: 0.3 }); },
    heart:   () => { tone(sfxBus, { f: 880, dur: 0.15, type: 'sine', vol: 0.3, send: 0.6 }); tone(sfxBus, { f: 1318, t: 0.12, dur: 0.3, type: 'sine', vol: 0.25, send: 0.6 }); },
    door:    () => { noise(sfxBus, { dur: 0.15, vol: 0.3, fq: 400, q: 1, slide: 200 }); tone(sfxBus, { f: 180, dur: 0.15, type: 'triangle', vol: 0.2 }); },
    sleep:   () => { [660, 587, 523, 440].forEach((f, i) => tone(sfxBus, { f, t: i * 0.22, dur: 0.5, type: 'sine', vol: 0.22, send: 0.7 })); },
    meow:    () => { tone(sfxBus, { f: 620, dur: 0.28, type: 'sawtooth', vol: 0.12, slide: 260, filter: 1800 }); tone(sfxBus, { f: 900, t: 0.05, dur: 0.2, type: 'sine', vol: 0.15, slide: -200 }); },
    eat:     () => { noise(sfxBus, { dur: 0.09, vol: 0.35, fq: 700, q: 1 }); noise(sfxBus, { t: 0.13, dur: 0.09, vol: 0.3, fq: 600, q: 1 }); tone(sfxBus, { f: 720, t: 0.28, dur: 0.2, type: 'sine', vol: 0.22, slide: 150 }); },
    ding:    () => tone(sfxBus, { f: 1568, dur: 0.4, type: 'triangle', vol: 0.25, send: 0.6 }),
    achieve: () => { [659, 784, 988, 1318, 1568].forEach((f, i) => tone(sfxBus, { f, t: i * 0.11, dur: 0.35, type: 'triangle', vol: 0.28, send: 0.5 })); },
    swing:   () => noise(sfxBus, { dur: 0.12, vol: 0.15, fq: 1200, q: 0.5, slide: -600 }),
    step:    () => noise(sfxBus, { dur: 0.05, vol: 0.05, fq: 500, q: 1 }),
    hit:     () => { noise(sfxBus, { dur: 0.09, vol: 0.5, fq: 900, q: 1.6, slide: -500 }); tone(sfxBus, { f: 180, dur: 0.1, type: 'square', vol: 0.2, slide: -80, filter: 800 }); },
    crit:    () => { noise(sfxBus, { dur: 0.11, vol: 0.55, fq: 1400, q: 1.4, slide: -900 }); tone(sfxBus, { f: 300, dur: 0.14, type: 'square', vol: 0.24, slide: -140, filter: 1200 }); tone(sfxBus, { f: 1180, t: 0.03, dur: 0.16, type: 'triangle', vol: 0.2, slide: 300, send: 0.4 }); },
    spin:    () => { noise(sfxBus, { dur: 0.28, vol: 0.4, fq: 1100, q: 0.8, slide: 700 }); tone(sfxBus, { f: 420, dur: 0.26, type: 'sawtooth', vol: 0.16, slide: 260, filter: 1600 }); },
    dash:    () => { noise(sfxBus, { dur: 0.2, vol: 0.3, fq: 1800, q: 0.6, slide: -1200 }); tone(sfxBus, { f: 620, dur: 0.14, type: 'sine', vol: 0.12, slide: 200 }); },
    hurt:    () => { tone(sfxBus, { f: 240, dur: 0.16, type: 'sawtooth', vol: 0.22, slide: -90, filter: 1000 }); noise(sfxBus, { dur: 0.12, vol: 0.3, fq: 500, q: 1 }); },
    mondie:  () => { tone(sfxBus, { f: 420, dur: 0.22, type: 'triangle', vol: 0.3, slide: -260 }); noise(sfxBus, { t: 0.04, dur: 0.2, vol: 0.25, fq: 800, q: 0.8, slide: -400 }); },
    bossdie: () => { [523, 415, 330, 262, 196].forEach((f, i) => tone(sfxBus, { f, t: i * 0.09, dur: 0.4, type: 'sawtooth', vol: 0.26, slide: -60, filter: 1400, send: 0.4 })); noise(sfxBus, { t: 0.1, dur: 0.6, vol: 0.3, fq: 300, q: 0.5, slide: -160 }); },
    charge:  () => { tone(sfxBus, { f: 200, dur: 0.68, type: 'sawtooth', vol: 0.16, slide: 500, filter: 1400 }); tone(sfxBus, { f: 300, t: 0.1, dur: 0.55, type: 'sine', vol: 0.1, slide: 400 }); },
    slam:    () => { tone(sfxBus, { f: 90, dur: 0.32, type: 'sine', vol: 0.4, slide: -40 }); noise(sfxBus, { dur: 0.3, vol: 0.5, fq: 260, q: 0.5, slide: -120 }); tone(sfxBus, { f: 150, t: 0.02, dur: 0.2, type: 'square', vol: 0.24, slide: -70, filter: 500 }); },
    firebolt:() => { noise(sfxBus, { dur: 0.22, vol: 0.3, fq: 2400, q: 1.2, slide: -1400 }); tone(sfxBus, { f: 880, dur: 0.18, type: 'sawtooth', vol: 0.12, slide: 300, filter: 2400 }); },
    firebolt_big: () => { noise(sfxBus, { dur: 0.4, vol: 0.4, fq: 1800, q: 0.9, slide: -1000 }); tone(sfxBus, { f: 440, dur: 0.34, type: 'sawtooth', vol: 0.2, slide: 240, filter: 2000, send: 0.5 }); tone(sfxBus, { f: 660, t: 0.05, dur: 0.3, type: 'triangle', vol: 0.14, slide: 180 }); },
    chest:   () => { [523, 659, 784].forEach((f, i) => tone(sfxBus, { f, t: i * 0.08, dur: 0.22, type: 'triangle', vol: 0.28, send: 0.4 })); },
    potion:  () => { noise(sfxBus, { dur: 0.1, vol: 0.25, fq: 600, q: 2 }); tone(sfxBus, { f: 420, t: 0.1, dur: 0.12, type: 'sine', vol: 0.2, slide: 160 }); tone(sfxBus, { f: 640, t: 0.24, dur: 0.25, type: 'sine', vol: 0.2, slide: 200, send: 0.4 }); },
  };

  return {
    unlock,
    get unlocked() { return unlocked; },
    sfx(name) { if (unlocked && sfxOn && SFX[name]) SFX[name](); },
    setSeason(s) { season = s; },
    setHour(h) { hour = h; },
    setWeather(w) { weather = w; if (unlocked) setRain(w === 'rain' || w === 'storm', w === 'storm'); },
    setBeach(v) { beach = v; },
    setMusicOn(v) { musicOn = v; if (musicBus) musicBus.gain.linearRampToValueAtTime(v ? 0.42 : 0, ctx.currentTime + 0.4); },
    setSfxOn(v) { sfxOn = v; if (sfxBus) sfxBus.gain.value = v ? 0.9 : 0; },
    get musicOn() { return musicOn; },
    get sfxOn() { return sfxOn; },
  };
})();
