'use strict';
/* Doran's Quest: chiptune sound effects + music, synthesized live with Web Audio (no audio files). */
const AUDIO = (() => {
  let ctx = null, master, sfxBus, musBus, noiseBuf;
  let sfxOn = true, musOn = true;
  let song = null, songName = '', nextTime = 0, step = 0, timer = null, oneShotEnd = 0;

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0.55; master.connect(ctx.destination);
    sfxBus = ctx.createGain(); sfxBus.gain.value = 0.9; sfxBus.connect(master);
    musBus = ctx.createGain(); musBus.gain.value = musOn ? 0.45 : 0; musBus.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    if (songName) { const n = songName; songName = ''; play(n); }
  }

  function tone(type, f0, f1, dur, vol, when, bus) {
    if (!ctx) return;
    const t = when || ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t);
    if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(g); g.connect(bus || sfxBus); o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(dur, vol, when, hp, bus) {
    if (!ctx) return;
    const t = when || ctx.currentTime, s = ctx.createBufferSource(), g = ctx.createGain(), f = ctx.createBiquadFilter();
    s.buffer = noiseBuf; f.type = hp ? 'highpass' : 'lowpass'; f.frequency.value = hp || 900;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    s.connect(f); f.connect(g); g.connect(bus || sfxBus); s.start(t); s.stop(t + dur + 0.02);
  }
  const seq = (type, notes, gap, dur, vol) => { if (!ctx) return; const t = ctx.currentTime; notes.forEach((f, i) => tone(type, f, f, dur, vol, t + i * gap)); };

  const SFX = {
    jump: () => tone('square', 280, 620, 0.14, 0.09),
    jump2: () => { tone('square', 420, 900, 0.12, 0.08); noise(0.08, 0.06, 0, 3000); },
    coin: () => { const t = ctx.currentTime; tone('square', 988, 988, 0.06, 0.07, t); tone('square', 1319, 1319, 0.18, 0.07, t + 0.06); },
    rune: () => seq('triangle', [784, 988, 1175, 1568, 1976], 0.06, 0.16, 0.2),
    stomp: () => { tone('square', 220, 70, 0.12, 0.12); noise(0.06, 0.08); },
    kick: () => { tone('square', 700, 180, 0.08, 0.1); noise(0.05, 0.08, 0, 2000); },
    bump: () => tone('triangle', 140, 70, 0.1, 0.25),
    break: () => { noise(0.22, 0.22); tone('square', 160, 50, 0.15, 0.08); },
    sprout: () => seq('square', [392, 523, 659, 784], 0.05, 0.08, 0.06),
    power: () => seq('square', [523, 659, 784, 1047, 784, 1047, 1319], 0.045, 0.08, 0.07),
    feather: () => seq('triangle', [659, 880, 1175, 1568, 1175, 1568], 0.05, 0.1, 0.16),
    hurt: () => { tone('square', 500, 90, 0.35, 0.1); },
    fire: () => { tone('square', 1100, 300, 0.07, 0.06); noise(0.05, 0.04, 0, 2500); },
    spin: () => { noise(0.18, 0.12, 0, 1500); tone('triangle', 300, 700, 0.15, 0.12); },
    flap: () => tone('triangle', 330, 660, 0.07, 0.14),
    spring: () => tone('square', 140, 960, 0.22, 0.09),
    oneup: () => seq('square', [659, 784, 1319, 1047, 1175, 1568], 0.08, 0.1, 0.07),
    thud: () => { noise(0.3, 0.35); tone('sine', 90, 35, 0.3, 0.4); },
    bosshit: () => { tone('square', 320, 60, 0.3, 0.12); noise(0.2, 0.12); },
    check: () => seq('triangle', [523, 659, 784, 1047], 0.07, 0.12, 0.18),
    select: () => tone('square', 660, 880, 0.05, 0.06),
    back: () => tone('square', 520, 330, 0.06, 0.06),
    buy: () => { seq('square', [1047, 1319, 1568], 0.05, 0.08, 0.06); },
    error: () => tone('square', 160, 120, 0.15, 0.08),
    shell: () => tone('square', 400, 260, 0.06, 0.07),
    pipe: () => seq('square', [196, 147, 110], 0.06, 0.08, 0.08),
    card: () => seq('square', [784, 1047, 1319, 1568], 0.04, 0.06, 0.06),
    spit: () => { noise(0.12, 0.08, 0, 800); tone('sawtooth', 220, 110, 0.12, 0.05); },
    roar: () => { tone('sawtooth', 120, 60, 0.6, 0.1); noise(0.5, 0.12); },
    walk: () => tone('triangle', 200, 160, 0.03, 0.05),
  };
  function sfx(name) { if (!ctx || !sfxOn || !SFX[name]) return; try { SFX[name](); } catch (e) { } }

  /* ── music ── */
  const NOTE = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
  function freq(tok, tr) { const m = /^([A-G][#b]?)(\d)$/.exec(tok); if (!m) return 0; const n = NOTE[m[1]] + (+m[2] + 1) * 12 + (tr || 0); return 440 * Math.pow(2, (n - 69) / 12); }
  const J = (bars) => bars.join(' ');
  const SONGS = {
    map: { bpm: 116, mel: J(['G5 . B5 . D6 . B5 .', 'C6 . A5 . F#5 . D5 .', 'G5 . B5 . D6 . G6 .', 'F#6 . E6 . D6 . . .', 'E6 . C6 . A5 . C6 .', 'D6 . B5 . G5 . B5 .', 'A5 . F#5 . D5 . F#5 .', 'G5 . . . . . . .']),
      bass: J(['G2 . D3 . G2 . D3 .', 'D3 . A3 . D3 . A3 .', 'G2 . D3 . G2 . D3 .', 'D3 . A3 . D3 . F#3 .', 'C3 . G3 . C3 . G3 .', 'G2 . D3 . G2 . D3 .', 'D3 . A3 . D3 . A3 .', 'G2 . D3 . G2 . . .']), drum: 'k . h . k . h .' },
    grass: { bpm: 140, mel: J(['E5 G5 C6 . G5 E5 C5 .', 'F5 A5 C6 . A5 . F5 .', 'G5 . B5 . D6 C6 B5 G5', 'C6 . G5 . E5 . C5 .', 'A5 . C6 . E6 . C6 A5', 'F5 . A5 C6 . A5 F5 .', 'G5 A5 B5 . D6 . B5 G5', 'C6 . . . G5 . . .']),
      bass: J(['C3 . G3 . C3 . G3 .', 'F3 . C4 . F3 . C4 .', 'G3 . D4 . G3 . D4 .', 'C3 . G3 . E3 . G3 .', 'A2 . E3 . A2 . E3 .', 'F2 . C3 . F2 . C3 .', 'G2 . D3 . G2 . B2 .', 'C3 . G2 . C3 . . .']), drum: 'k . h . s . h .' },
    sky: { bpm: 150, tr: 2, mel: J(['E5 G5 C6 . G5 E5 C5 .', 'F5 A5 C6 . A5 . F5 .', 'G5 . B5 . D6 C6 B5 G5', 'C6 . G5 . E5 . C5 .', 'A5 . C6 . E6 . C6 A5', 'F5 . A5 C6 . A5 F5 .', 'G5 A5 B5 . D6 . B5 G5', 'C6 . . . G5 . . .']),
      bass: J(['C3 . . . C3 . G2 .', 'F2 . . . F2 . C3 .', 'G2 . . . G2 . D3 .', 'C3 . . . E3 . G3 .', 'A2 . . . A2 . E3 .', 'F2 . . . F2 . C3 .', 'G2 . . . G2 . B2 .', 'C3 . . . G2 . . .']), drum: 'k . . h s . h .' },
    cave: { bpm: 100, mel: J(['A4 . . C5 . . E5 .', 'D5 . . C5 . B4 . .', 'A4 . . C5 . . E5 .', 'G5 . . F5 . E5 . .', 'F4 . . A4 . . C5 .', 'B4 . . A4 . G#4 . .', 'A4 . C5 . E5 . A5 .', 'G#5 . . . E5 . . .']),
      bass: J(['A2 . . . A2 . . .', 'D2 . . . D2 . . .', 'A2 . . . A2 . . .', 'C3 . . . C3 . . .', 'F2 . . . F2 . . .', 'E2 . . . E2 . . .', 'A2 . . . A2 . . .', 'E2 . . . E2 . . .']), drum: 'k . . h . . h .' },
    desert: { bpm: 128, mel: J(['D5 . E5 F5 . E5 D5 .', 'C#5 . D5 E5 . . A4 .', 'D5 . F5 A5 . G5 F5 .', 'E5 . . . C#5 . . .', 'A5 . G5 F5 . E5 F5 .', 'G5 . F5 E5 . D5 E5 .', 'F5 . E5 D5 . C#5 . E5', 'D5 . . . . . . .']),
      bass: J(['D3 . A2 . D3 . A2 .', 'A2 . E3 . A2 . E3 .', 'D3 . A2 . D3 . A2 .', 'A2 . E3 . A2 . C#3 .', 'D3 . A2 . D3 . A2 .', 'G2 . D3 . G2 . D3 .', 'A2 . E3 . A2 . E3 .', 'D3 . A2 . D3 . . .']), drum: 'k . h k s . h .' },
    snow: { bpm: 112, mel: J(['A5 . C6 . F5 . . .', 'G5 . A5 . E5 . . .', 'F5 . A5 . D6 . C6 .', 'A5 . . . G5 . . .', 'Bb5 . A5 . G5 . F5 .', 'E5 . F5 . G5 . C5 .', 'D5 . E5 . F5 . A5 .', 'G5 . . . F5 . . .']),
      bass: J(['F2 . C3 . F3 . C3 .', 'C3 . G3 . C3 . G3 .', 'D3 . A3 . D3 . A3 .', 'Bb2 . F3 . C3 . G3 .', 'Bb2 . F3 . Bb2 . F3 .', 'C3 . G3 . C3 . G3 .', 'Bb2 . F3 . C3 . G3 .', 'F2 . C3 . F2 . . .']), drum: 'k . . . s . . .' },
    castle: { bpm: 120, mel: J(['E5 . E5 F5 E5 . B4 .', 'E5 . G5 . F#5 . D#5 .', 'E5 . E5 F5 E5 . B4 .', 'C5 . B4 . A4 . B4 .', 'G5 . F#5 . E5 . D#5 .', 'E5 . B4 . G4 . B4 .', 'C5 . D5 . D#5 . F#5 .', 'E5 . . . B4 . . .']),
      bass: J(['E2 E2 . E2 E2 . B2 .', 'E2 E2 . E2 E2 . B2 .', 'E2 E2 . E2 E2 . B2 .', 'A2 A2 . A2 B2 . B2 .', 'C3 C3 . C3 B2 . B2 .', 'E2 E2 . E2 E2 . B2 .', 'A2 A2 . A2 B2 . B2 .', 'E2 . . . B1 . . .']), drum: 'k . k . s . h h' },
    boss: { bpm: 160, mel: J(['B4 D5 F#5 D5 B4 D5 F#5 D5', 'C5 E5 G5 E5 C5 E5 G5 E5', 'B4 D5 F#5 D5 B4 D5 F#5 B5', 'A#5 . F#5 . C#5 . A#4 .', 'B5 . A5 . G5 . F#5 .', 'G5 . F#5 . E5 . D5 .', 'E5 . F#5 . G5 . A#5 .', 'B5 . . . F#5 . . .']),
      bass: J(['B1 . B2 . B1 . B2 .', 'C2 . C3 . C2 . C3 .', 'B1 . B2 . B1 . B2 .', 'F#2 . F#3 . F#2 . F#3 .', 'G2 . G3 . G2 . G3 .', 'E2 . E3 . E2 . E3 .', 'F#2 . F#3 . F#2 . F#3 .', 'B1 . B2 . F#2 . F#3 .']), drum: 'k h s h k h s h' },
    star: { bpm: 176, mel: J(['C6 . C6 . C6 . D6 C6', 'B5 . B5 . B5 . C6 B5', 'A5 . A5 . A5 . B5 A5', 'G5 . E6 . D6 . B5 .']),
      bass: J(['C3 C4 C3 C4 C3 C4 C3 C4', 'G2 G3 G2 G3 G2 G3 G2 G3', 'F2 F3 F2 F3 F2 F3 F2 F3', 'G2 G3 G2 G3 B2 B3 G2 G3']), drum: 'k h s h k h s h' },
    title: { bpm: 104, mel: J(['C5 . E5 . G5 . C6 .', 'B5 . . G5 . . E5 .', 'F5 . A5 . C6 . F6 .', 'E6 . . . D6 . . .', 'C6 . A5 . F5 . A5 .', 'G5 . E5 . C5 . E5 .', 'D5 . F5 . A5 . B5 .', 'C6 . . . . . . .']),
      bass: J(['C3 . G3 . C4 . G3 .', 'E3 . B3 . E4 . B3 .', 'F3 . C4 . F4 . C4 .', 'G3 . D4 . G4 . D4 .', 'F3 . C4 . F4 . C4 .', 'C3 . G3 . C4 . G3 .', 'G2 . D3 . G3 . D3 .', 'C3 . G3 . C3 . . .']), drum: 'k . . . s . . .' },
    clear: { bpm: 200, once: true, mel: 'C5 E5 G5 C6 . E6 . G6 . . E6 . G6 . . . . .', bass: 'C3 . . . . G3 . . . . C4 . . . . . . .', drum: 'k . . . s . . . k . s . . . . . . .' },
    world: { bpm: 170, once: true, mel: 'G5 . G5 G5 C6 . . . E6 . D6 C6 D6 . . . C6 . E6 . G6 . . . C7 . . . . . . .', bass: 'C3 . . . C3 . . . G2 . . . G2 . . . A2 . . . F2 . . . C3 . . . . . . .', drum: 'k . s . k . s . k . s . k . s . k . s . k . s . k . . . . . . .' },
    die: { bpm: 180, once: true, mel: 'B4 F5 . F5 F5 . E5 . D5 . C5 . . . . .', bass: 'G3 . . G3 G3 . G3 . F3 . E3 . . . . .', drum: '' },
    over: { bpm: 120, once: true, mel: 'C5 . G4 . E4 . A4 . B4 . A4 . G#4 . A#4 . G#4 . G4 . . . . .', bass: 'C3 . . . C3 . . . F2 . . . F2 . . . E2 . . . C2 . . . . .', drum: '' },
  };
  function parse(str, tr) {
    const toks = str ? str.trim().split(/\s+/) : []; const ev = [];
    for (let i = 0; i < toks.length; i++) {
      const t = toks[i]; if (t === '.' || t === '-') continue;
      let len = 1; while (i + len < toks.length && toks[i + len] === '-') len++;
      ev.push({ i, t, len, f: (t === 'k' || t === 's' || t === 'h') ? 0 : freq(t, tr) });
    }
    return { len: toks.length, ev };
  }
  function play(name) {
    if (songName === name && song) return;
    stop(); songName = name;
    if (!ctx || !SONGS[name]) return;
    const s = SONGS[name], tr = s.tr || 0;
    song = { s, mel: parse(s.mel, tr), bass: parse(s.bass, tr), drum: parse(s.drum, 0), sp: 60 / s.bpm / 2 };
    song.total = Math.max(song.mel.len, song.bass.len, 1);
    step = 0; nextTime = ctx.currentTime + 0.06;
    timer = setInterval(tick, 25); tick();
  }
  function stop() { if (timer) clearInterval(timer); timer = null; song = null; songName = ''; }
  function tick() {
    if (!song || !ctx) return;
    while (nextTime < ctx.currentTime + 0.12) {
      const sp = song.sp;
      const at = (trk, st) => trk.len ? trk.ev.filter(e => e.i === st % trk.len) : [];
      if (song.s.once && step >= song.total) { const n = songName; stop(); songName = n + ':done'; return; }
      at(song.mel, step).forEach(e => { tone('square', e.f, e.f, sp * e.len * 0.92, 0.11, nextTime, musBus); tone('square', e.f * 1.005, e.f * 1.005, sp * e.len * 0.6, 0.03, nextTime, musBus); });
      at(song.bass, step).forEach(e => tone('triangle', e.f, e.f, sp * e.len * 0.95, 0.32, nextTime, musBus));
      at(song.drum, step).forEach(e => {
        if (e.t === 'k') tone('sine', 150, 45, 0.12, 0.45, nextTime, musBus);
        else if (e.t === 's') noise(0.1, 0.18, nextTime, 1200, musBus);
        else noise(0.03, 0.08, nextTime, 6000, musBus);
      });
      nextTime += sp; step++;
    }
  }
  function setSfx(on) { sfxOn = on; }
  function setMusic(on) { musOn = on; if (musBus) musBus.gain.value = on ? 0.45 : 0; }
  return { init, sfx, play, stop, setSfx, setMusic, get current() { return songName; } };
})();
