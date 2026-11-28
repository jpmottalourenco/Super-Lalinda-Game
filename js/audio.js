// Motor de som 8-bit: músicas originais e efeitos, tudo gerado em tempo real.
window.AUDIO = (() => {
  let ctx = null, master = null, musicBus = null, sfxBus = null, noiseBuf = null, pulse25 = null, pulse12 = null;
  let muted = false;
  let volume = 1; // 0 = mudo, 1 = volume máximo
  const MAX_GAIN = 0.55;
  let cur = null;
  let wanted = null; // música pedida antes do áudio ser liberado

  const NOTE = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
  function freq(n) {
    const m = /^([A-G][#b]?)(-?\d)$/.exec(n);
    if (!m) return 0;
    return mtof((+m[2] + 1) * 12 + NOTE[m[1]]);
  }

  // ---- construção de trilhas ---------------------------------------
  function melody(str) {
    const ev = [];
    let step = 0;
    for (const tok of str.replace(/\|/g, ' ').trim().split(/\s+/)) {
      if (!tok) continue;
      const [n, l] = tok.split('_');
      const len = l ? +l : 1;
      if (n !== 'r') ev.push({ step, len, f: freq(n) });
      step += len;
    }
    return { ev, steps: step };
  }
  function rootMidi(name, oct) {
    const m = /^([A-G][#b]?)/.exec(name);
    return (oct + 1) * 12 + NOTE[m[1]];
  }
  function bass(chords, pattern, oct) {
    const ev = [];
    chords.forEach((c, bi) => {
      const base = rootMidi(c, oct);
      for (let i = 0; i < pattern.length; i++) {
        const ch = pattern[i];
        let m = null;
        if (ch === 'R') m = base;
        else if (ch === 'O') m = base + 12;
        else if (ch === 'F') m = base + 7;
        if (m !== null) ev.push({ step: bi * pattern.length + i, len: 1, f: mtof(m) });
      }
    });
    return { ev, steps: chords.length * pattern.length };
  }
  function chords(list, pattern, oct) {
    const ev = [];
    list.forEach((c, bi) => {
      const base = rootMidi(c, oct);
      const minor = /m$/.test(c);
      const fs = [0, minor ? 3 : 4, 7].map((i) => mtof(base + i));
      for (let i = 0; i < pattern.length; i++) {
        if (pattern[i] === 'x') ev.push({ step: bi * pattern.length + i, len: 0.5, fs });
      }
    });
    return { ev, steps: list.length * pattern.length };
  }
  function drums(pattern) {
    const ev = [];
    for (let i = 0; i < pattern.length; i++) if (pattern[i] !== '.') ev.push({ step: i, d: pattern[i] });
    return { ev, steps: pattern.length };
  }
  const T = (kind, wave, vol, data) => Object.assign({ kind, wave, vol }, data);

  // ---- músicas (todas originais) -------------------------------------
  const SONGS = {
    titulo: {
      bpm: 120, loop: true,
      tracks: [
        T('tone', 'pulse25', 0.13, melody('C5 F5 A5 C6_3 A5 F5 | G5 A5 Bb5 A5 G5_4 | C5 E5 G5 Bb5_3 A5 G5 | A5 G5 F5 E5 F5_4')),
        T('tone', 'triangle', 0.32, bass(['F', 'Bb', 'C', 'F'], 'R.O.R.O.', 2)),
        T('drum', null, 0.22, drums('k.h.s.h.')),
      ],
    },
    fase1: {
      bpm: 140, loop: true,
      tracks: [
        T('tone', 'pulse25', 0.12, melody(
          'E5 G5 C6 G5 A5_2 G5_2 | E5 G5 A5 G5 E5_2 D5_2 | C5 E5 G5 E5 F5_2 E5_2 | D5 E5 F5 D5 G5_4 |' +
          'E5 G5 C6 G5 A5_2 C6_2 | B5 A5 G5 E5 F5_2 A5_2 | G5 F5 E5 D5 C5_2 E5_2 | D5_2 B4_2 C5_4')),
        T('tone', 'triangle', 0.32, bass(['C', 'A', 'F', 'G', 'C', 'F', 'C', 'G'], 'R.O.R.OR', 2)),
        T('chord', 'pulse12', 0.035, chords(['C', 'Am', 'F', 'G', 'C', 'F', 'C', 'G'], '..x...x.', 4)),
        T('drum', null, 0.22, drums('k.h.s.hkk.h.s.h.')),
      ],
    },
    fase2: {
      bpm: 112, loop: true,
      tracks: [
        T('tone', 'pulse25', 0.12, melody(
          'A4_2 C5 E5 A5_3 G5 | F5_2 E5 D5 E5_4 | D5_2 F5 A5 C6_3 B5 | A5_2 G5 F5 E5_4 |' +
          'A4_2 C5 E5 A5_3 B5 | C6_2 B5 A5 G5_2 E5_2 | F5_2 E5 D5 C5_2 D5_2 | E5_8')),
        T('tone', 'triangle', 0.32, bass(['A', 'D', 'F', 'C', 'A', 'F', 'D', 'E'], 'R..FO.F.', 2)),
        T('chord', 'pulse12', 0.035, chords(['Am', 'Dm', 'F', 'C', 'Am', 'F', 'Dm', 'E'], 'x..x..x.', 4)),
        T('drum', null, 0.2, drums('k..hs.h.k.khs.h.')),
      ],
    },
    fase3: {
      bpm: 128, loop: true,
      tracks: [
        T('tone', 'pulse25', 0.12, melody(
          'D5 G5 B5 G5 D6_2 B5_2 | C6 B5 A5 G5 A5_4 | B5 A5 G5 E5 D5_2 G5_2 | A5 B5 A5 F#5 D5_4 |' +
          'D5 G5 B5 G5 D6_2 E6_2 | D6 C6 B5 A5 B5_2 G5_2 | E5 G5 C6 B5 A5_2 F#5_2 | G5_2 D5_2 G5_4')),
        T('tone', 'triangle', 0.32, bass(['G', 'C', 'E', 'D', 'G', 'G', 'C', 'G'], 'R..R..O.', 2)),
        T('chord', 'pulse12', 0.035, chords(['G', 'C', 'Em', 'D', 'G', 'G', 'C', 'D'], '.x.x.x.x', 4)),
        T('drum', null, 0.2, drums('k.hk.hs.k.hk.hs.')),
      ],
    },
    fase4: {
      bpm: 84, loop: true,
      tracks: [
        T('tone', 'triangle', 0.22, melody(
          'r_2 E5 G5 A5_4 | r_2 G5 E5 D5_2 C5_2 | r_2 E5 G5 A5_2 C6_2 | B5_2 A5_2 G5_4 |' +
          'r_2 E5 G5 A5_4 | r_2 C6 B5 A5_2 G5_2 | E5_2 G5_2 A5_2 G5 E5 | D5_4 E5_4')),
        T('tone', 'triangle', 0.34, bass(['A', 'G', 'A', 'E', 'A', 'G', 'F', 'E'], 'R..R.F..', 2)),
        T('chord', 'pulse25', 0.05, chords(['Am', 'G', 'Am', 'Em', 'Am', 'G', 'F', 'Em'], '.x.x.x.x', 4)),
        T('drum', null, 0.2, drums('k...s...k.k.s...')),
      ],
    },
    brunch: {
      bpm: 118, loop: true,
      tracks: [
        T('tone', 'pulse25', 0.12, melody(
          'A5 C6 A5 F5 G5_2 A5_2 | Bb5 A5 G5 F5 E5_4 | G5 Bb5 G5 E5 F5_2 G5_2 | A5 G5 F5 D5 C5_4 |' +
          'A5 C6 A5 F5 G5_2 A5_2 | Bb5 D6 C6 Bb5 A5_2 G5_2 | F5 A5 G5 E5 F5_2 D5_2 | C5_2 E5_2 F5_4')),
        T('tone', 'triangle', 0.32, bass(['F', 'C', 'C', 'F', 'F', 'Bb', 'C', 'F'], 'R..FO.F.', 2)),
        T('chord', 'pulse12', 0.04, chords(['F', 'C', 'C', 'F', 'F', 'Bb', 'C', 'F'], 'x..x..x.', 4)),
        T('drum', null, 0.16, drums('k..hs.hkk.h.s.h.')),
      ],
    },
    chefao: {
      bpm: 160, loop: true,
      tracks: [
        T('tone', 'pulse25', 0.11, melody(
          'E5 E5 G5 E5 A5 E5 B5 A5 | E5 E5 G5 E5 C6 B5 A5 G5 | E5 E5 G5 E5 A5 E5 B5 A5 | C6 B5 A5 G5 F#5 G5 A5 B5')),
        T('tone', 'triangle', 0.34, bass(['E', 'C', 'E', 'B'], 'RRORRROR', 2)),
        T('drum', null, 0.22, drums('k.hsk.hskkhsk.hs')),
      ],
    },
    vitoria: {
      bpm: 150, loop: false,
      tracks: [
        T('tone', 'pulse25', 0.14, melody('C5 E5 G5 C6_2 G5 C6_2 E6_2 r G6_6')),
        T('tone', 'triangle', 0.3, melody('C3_2 G3_2 C4_2 E3_2 G3_2 C3_6')),
      ],
    },
    morte: {
      bpm: 160, loop: false,
      tracks: [
        T('tone', 'pulse25', 0.14, melody('B5 F5 r F5 F5_2 E5_2 D5_2 C5_4')),
        T('tone', 'triangle', 0.3, melody('G3_2 r_2 G3_2 E3_2 C3_6')),
      ],
    },
    gameover: {
      bpm: 90, loop: false,
      tracks: [
        T('tone', 'pulse25', 0.13, melody('E5_2 D5_2 C5_2 G4_2 A4_3 B4 C5_6')),
        T('tone', 'triangle', 0.3, melody('C3_4 G2_4 F2_4 C3_6')),
      ],
    },
    final: {
      bpm: 96, loop: true,
      tracks: [
        T('tone', 'pulse25', 0.12, melody(
          'E5_2 G5_2 C6_4 | B5_2 A5_2 G5_4 | A5_2 F5_2 E5_2 D5_2 | E5_8 |' +
          'E5_2 G5_2 C6_4 | D6_2 C6_2 B5_4 | A5_2 B5_2 C6_2 D6_2 | C6_8')),
        T('tone', 'triangle', 0.3, bass(['C', 'G', 'F', 'C', 'C', 'G', 'F', 'C'], 'R.F.O.F.', 2)),
        T('chord', 'pulse12', 0.04, chords(['C', 'G', 'F', 'C', 'C', 'G', 'F', 'C'], 'x.x.x.x.', 4)),
        T('drum', null, 0.14, drums('k...s...k.k.s...')),
      ],
    },
  };

  // pré-indexa os eventos por passo
  for (const s of Object.values(SONGS)) {
    s.total = Math.max(...s.tracks.map((t) => t.steps));
    for (const t of s.tracks) {
      t.at = {};
      for (const e of t.ev) (t.at[e.step] = t.at[e.step] || []).push(e);
    }
  }

  // ---- infraestrutura ----------------------------------------------
  function makePulse(d) {
    const N = 32, re = new Float32Array(N), im = new Float32Array(N);
    for (let n = 1; n < N; n++) {
      re[n] = Math.sin(2 * Math.PI * n * d) / (n * Math.PI);
      im[n] = (2 * Math.pow(Math.sin(Math.PI * n * d), 2)) / (n * Math.PI);
    }
    return ctx.createPeriodicWave(re, im);
  }
  function init() {
    if (ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = MAX_GAIN * volume;
    master.connect(ctx.destination);
    musicBus = ctx.createGain();
    musicBus.gain.value = 0.9;
    musicBus.connect(master);
    sfxBus = ctx.createGain();
    sfxBus.gain.value = 0.8;
    sfxBus.connect(master);
    const len = ctx.sampleRate;
    noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    pulse25 = makePulse(0.25);
    pulse12 = makePulse(0.125);
    setInterval(tick, 25);
  }
  function unlock() {
    init();
    if (!ctx) return;
    if (ctx.state === 'suspended') ctx.resume();
    if (wanted && !cur) {
      const w = wanted;
      wanted = null;
      play(w.name, w.onEnd);
    }
  }

  function osc(wave) {
    const o = ctx.createOscillator();
    if (wave === 'pulse25') o.setPeriodicWave(pulse25);
    else if (wave === 'pulse12') o.setPeriodicWave(pulse12);
    else o.type = wave;
    return o;
  }
  function tone(t, f, dur, wave, vol, bus) {
    const o = osc(wave);
    o.frequency.setValueAtTime(f, t);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.006);
    g.gain.linearRampToValueAtTime(vol * 0.65, t + Math.max(0.02, dur * 0.6));
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(bus);
    o.start(t);
    o.stop(t + dur + 0.02);
  }
  function noise(t, dur, type, fq, vol, bus) {
    const s = ctx.createBufferSource();
    s.buffer = noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = fq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f).connect(g).connect(bus);
    s.start(t, Math.random() * 0.5);
    s.stop(t + dur + 0.02);
    return f;
  }
  function drum(t, d, vol, bus) {
    if (d === 'k') {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.setValueAtTime(150, t);
      o.frequency.exponentialRampToValueAtTime(40, t + 0.12);
      const g = ctx.createGain();
      g.gain.setValueAtTime(vol * 1.8, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
      o.connect(g).connect(bus);
      o.start(t);
      o.stop(t + 0.17);
    } else if (d === 's') noise(t, 0.12, 'highpass', 1300, vol * 0.9, bus);
    else noise(t, 0.035, 'highpass', 6500, vol * 0.45, bus);
  }

  function scheduleStep(st, step, t) {
    for (const tr of st.song.tracks) {
      const evs = tr.at[step % tr.steps];
      if (!evs) continue;
      for (const e of evs) {
        if (tr.kind === 'drum') drum(t, e.d, tr.vol, st.bus);
        else if (tr.kind === 'chord') for (const f of e.fs) tone(t, f, e.len * st.stepDur * 0.9, tr.wave, tr.vol, st.bus);
        else tone(t, e.f, e.len * st.stepDur * 0.92, tr.wave, tr.vol, st.bus);
      }
    }
  }
  function tick() {
    if (!cur || !ctx) return;
    const ahead = ctx.currentTime + 0.15;
    while (cur && cur.next < ahead) {
      scheduleStep(cur, cur.step, cur.next);
      cur.step++;
      cur.next += cur.stepDur;
      if (cur.step >= cur.total) {
        if (cur.song.loop) cur.step = 0;
        else {
          const cb = cur.onEnd, endAt = cur.next;
          cur = null;
          if (cb) setTimeout(cb, Math.max(0, (endAt - ctx.currentTime) * 1000));
        }
      }
    }
  }
  function stop() {
    wanted = null;
    if (!cur) return;
    const b = cur.bus;
    cur = null;
    if (ctx) {
      b.gain.setTargetAtTime(0, ctx.currentTime, 0.02);
      setTimeout(() => b.disconnect(), 400);
    }
  }
  function play(name, onEnd) {
    const song = SONGS[name];
    if (!song) return;
    if (cur && cur.name === name && song.loop) return;
    stop();
    if (!ctx || ctx.state !== 'running') {
      wanted = { name, onEnd };
      if (ctx && ctx.state === 'suspended') ctx.resume().then(() => { if (wanted) { const w = wanted; wanted = null; play(w.name, w.onEnd); } }).catch(() => {});
      return;
    }
    const bus = ctx.createGain();
    bus.gain.value = 1;
    bus.connect(musicBus);
    const stepDur = 60 / song.bpm / 2;
    cur = { name, song, bus, step: 0, total: song.total, stepDur, next: ctx.currentTime + 0.05, onEnd };
  }
  function current() { return cur ? cur.name : wanted ? wanted.name : null; }

  // ---- efeitos ------------------------------------------------------
  function ok() { return ctx && ctx.state === 'running' && !muted; }
  function sweep(wave, f0, f1, dur, vol, delay = 0) {
    const t = ctx.currentTime + delay;
    const o = osc(wave);
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(sfxBus);
    o.start(t);
    o.stop(t + dur + 0.02);
  }
  function blips(fs, each, wave, vol) {
    fs.forEach((f, i) => tone(ctx.currentTime + i * each, f, each * 1.1, wave, vol, sfxBus));
  }
  const S = {
    jump() { sweep('pulse25', 260, 640, 0.13, 0.13); },
    stomp() { sweep('square', 520, 90, 0.13, 0.13); noise(ctx.currentTime, 0.06, 'lowpass', 2000, 0.2, sfxBus); },
    item() { blips([1046, 1568], 0.055, 'pulse25', 0.09); },
    life() { blips([523, 659, 784, 1046, 1318, 1568], 0.06, 'pulse25', 0.1); },
    checkpoint() { blips([392, 523, 659, 784, 1046], 0.07, 'triangle', 0.3); },
    select() { blips([880], 0.05, 'pulse25', 0.08); },
    land() { noise(ctx.currentTime, 0.08, 'lowpass', 300, 0.35, sfxBus); },
    shoot() { noise(ctx.currentTime, 0.1, 'bandpass', 2500, 0.25, sfxBus); sweep('triangle', 700, 1400, 0.1, 0.1); },
    pop() { sweep('square', 700, 1500, 0.07, 0.1); },
    splash() { noise(ctx.currentTime, 0.3, 'lowpass', 1200, 0.35, sfxBus); },
    lick() { sweep('sine', 260, 900, 0.22, 0.25); sweep('sine', 900, 400, 0.12, 0.15, 0.2); },
    smoke() { noise(ctx.currentTime, 0.5, 'lowpass', 600, 0.25, sfxBus); },
    bossHit() { sweep('sawtooth', 320, 50, 0.35, 0.16); noise(ctx.currentTime, 0.25, 'lowpass', 500, 0.35, sfxBus); },
    bossDie() {
      const t = ctx.currentTime;
      for (let i = 0; i < 6; i++) noise(t + i * 0.12, 0.25, 'lowpass', 900 - i * 100, 0.35, sfxBus);
    },
    sniff() {
      const t = ctx.currentTime;
      for (let i = 0; i < 3; i++) {
        const f = noise(t + i * 0.22, 0.18, 'bandpass', 1500, 0.35, sfxBus);
        f.frequency.setValueAtTime(900, t + i * 0.22);
        f.frequency.linearRampToValueAtTime(2600, t + i * 0.22 + 0.16);
      }
    },
    sneeze() {
      sweep('sawtooth', 500, 900, 0.18, 0.08);
      noise(ctx.currentTime + 0.18, 0.25, 'highpass', 1500, 0.4, sfxBus);
    },
    meow() {
      const t = ctx.currentTime;
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(520, t);
      o.frequency.linearRampToValueAtTime(840, t + 0.12);
      o.frequency.linearRampToValueAtTime(600, t + 0.4);
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.Q.value = 2.5;
      f.frequency.setValueAtTime(900, t);
      f.frequency.linearRampToValueAtTime(1900, t + 0.12);
      f.frequency.linearRampToValueAtTime(1000, t + 0.4);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.4, t + 0.04);
      g.gain.linearRampToValueAtTime(0.28, t + 0.26);
      g.gain.linearRampToValueAtTime(0.0001, t + 0.42);
      o.connect(f).connect(g).connect(sfxBus);
      o.start(t);
      o.stop(t + 0.45);
    },
    heart() { blips([784, 988, 1318], 0.08, 'triangle', 0.25); },
    ring() { blips(Array.from({ length: 14 }, (_, i) => (i % 2 ? 2093 : 1760)), 0.035, 'square', 0.07); },
  };
  function sfx(name) {
    if (!ok() || !S[name]) return;
    try { S[name](); } catch (e) { /* som nunca pode travar o jogo */ }
  }

  function setVolume(v) {
    volume = Math.max(0, Math.min(1, +v || 0));
    muted = volume === 0;
    if (master) master.gain.setTargetAtTime(MAX_GAIN * volume, ctx.currentTime, 0.03);
  }
  function setMuted(m) { setVolume(m ? 0 : 1); }
  function suspend() { if (ctx && ctx.state === 'running') ctx.suspend(); }
  function resume() { if (ctx && ctx.state === 'suspended') ctx.resume(); }

  return { unlock, play, stop, sfx, setMuted, setVolume, isMuted: () => muted, current, suspend, resume };
})();
