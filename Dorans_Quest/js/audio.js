'use strict';
/* Doran's Quest: original gothic action-rock soundtrack and sound effects, synthesized live with Web Audio (no audio files).
   Band: tonewheel organ, harpsichord, distorted lead guitar, palm-muted rhythm guitar, picked bass, rock drum kit, in a tight room.
   Every piece is built around "Doran's theme", a rising D-minor motif (D, A, G-F-G-A). */
const AUDIO = (() => {
  let ctx = null, ac = null, master, sfxBus, musBus, musOut, revIn, echoIn, echoFb, noiseBuf, muf = null;
  let level = 3, pendLevel = 3, muffled = false; // adaptive music: 0 calm … 3 full + faster (layers switch on the bar line)
  let sfxOn = true, musOn = true, song = null, songName = '', nextTime = 0, step = 0, timer = null;
  const MUS_VOL = 0.5;

  /* ── audio graph (works on a live AudioContext or an OfflineAudioContext for previews) ── */
  function build(c) {
    ac = c;
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 3; comp.connect(c.destination);
    master = c.createGain(); master.gain.value = 0.8; master.connect(comp);
    // hall reverb: generated impulse (stereo decaying noise)
    const len = Math.floor(c.sampleRate * 1.1), ir = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 4); }
    const rev = c.createConvolver(); rev.buffer = ir; const revOut = c.createGain(); revOut.gain.value = 0.3; rev.connect(revOut); revOut.connect(master);
    revIn = c.createGain(); revIn.connect(rev);
    // echo (used by the cave / sunken-hall pieces)
    const dl = c.createDelay(1.5); dl.delayTime.value = 0.42; echoFb = c.createGain(); echoFb.gain.value = 0.32;
    const dlf = c.createBiquadFilter(); dlf.type = 'lowpass'; dlf.frequency.value = 2200;
    echoIn = c.createGain(); echoIn.gain.value = 0; echoIn.connect(dl); dl.connect(dlf); dlf.connect(echoFb); echoFb.connect(dl); dlf.connect(revIn); dlf.connect(master);
    musOut = c.createGain(); musOut.gain.value = 1;
    muf = c.createBiquadFilter(); muf.type = 'lowpass'; muf.frequency.value = muffled ? 1300 : 20000; muf.Q.value = 0.6; // underground: muffled + echo
    musOut.connect(muf); muf.connect(master); muf.connect(revIn); muf.connect(echoIn);
    musBus = c.createGain(); musBus.gain.value = musOn ? MUS_VOL : 0; musBus.connect(musOut);
    sfxBus = c.createGain(); sfxBus.gain.value = 0.9; sfxBus.connect(master);
    const sfxRev = c.createGain(); sfxRev.gain.value = 0.18; sfxBus.connect(sfxRev); sfxRev.connect(revIn);
    noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try { ctx = new AC({ latencyHint: 'balanced' }); } catch (e) { ctx = new AC(); } build(ctx); // a little more buffer: no crackle when the phone is busy
    if (songName) { const n = songName; songName = ''; play(n); }
  }

  /* ── building blocks ── */
  const now = () => ac.currentTime;
  function osc(type, f, t, end, dest, detune) {
    const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (detune) o.detune.value = detune;
    o.connect(dest); o.start(t); o.stop(end + 0.05); return o;
  }
  function env(t, a, peak, d, sustain, rel, end, dest) { // ADSR gain node
    const g = ac.createGain(), gg = g.gain;
    gg.setValueAtTime(0.0001, t); gg.linearRampToValueAtTime(peak, t + a);
    if (d) gg.setTargetAtTime(Math.max(0.0001, peak * sustain), t + a, d);
    gg.setTargetAtTime(0.0001, Math.max(t + a + 0.01, end), rel);
    g.connect(dest); return g;
  }
  function perc(t, peak, decay, dest) { const g = ac.createGain(); g.gain.setValueAtTime(peak, t); g.gain.exponentialRampToValueAtTime(0.0001, t + decay); g.connect(dest); return g; }
  function filt(type, f, q, dest) { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; if (q) b.Q.value = q; b.connect(dest); return b; }
  function noise(t, dur, vol, type, f, q, dest) {
    const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    const g = perc(t, vol, dur, dest || sfxBus); const b = filt(type || 'lowpass', f || 1000, q || 0.7, g);
    s.connect(b); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05); return b;
  }

  /* ── instruments: (f, t, dur, vol, dest) ── */
  const INST = {
    pluck(f, t, dur, v, out) { // harp / lute
      const dec = Math.min(2.2, 0.5 + dur * 1.2), g = perc(t, v, dec, out), lp = filt('lowpass', 1, 0.8, g);
      lp.frequency.setValueAtTime(Math.min(9000, f * 9), t); lp.frequency.exponentialRampToValueAtTime(Math.max(300, f * 2), t + 0.35);
      osc('triangle', f, t, t + dec, lp); const h = ac.createGain(); h.gain.value = 0.35; h.connect(lp); osc('sine', f * 2, t, t + dec, h);
      const h3 = ac.createGain(); h3.gain.value = 0.12; h3.connect(lp); osc('sine', f * 3.01, t, t + dec * 0.5, h3);
    },
    flute(f, t, dur, v, out) { // breathy wooden flute with vibrato
      const end = t + dur, g = env(t, 0.07, v, 0.3, 0.8, 0.12, end, out), lp = filt('lowpass', f * 4, 0.5, g);
      const o = osc('sine', f, t, end + 0.4, lp), o2 = ac.createGain(); o2.gain.value = 0.22; o2.connect(lp); const tr = osc('triangle', f, t, end + 0.4, o2);
      const lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = 5.2; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * 0.007, t + Math.min(0.5, dur));
      lfo.connect(lg); lg.connect(o.frequency); lg.connect(tr.frequency); lfo.start(t); lfo.stop(end + 0.4);
      noise(t, 0.12, v * 0.25, 'bandpass', f * 2, 1.5, out); // breath
    },
    horn(f, t, dur, v, out) { // brassy horn
      const end = t + dur, g = env(t, 0.06, v, 0.25, 0.75, 0.15, end, out), lp = filt('lowpass', 400, 1.2, g);
      lp.frequency.setValueAtTime(350, t); lp.frequency.linearRampToValueAtTime(Math.min(4000, f * 6), t + 0.08); lp.frequency.setTargetAtTime(Math.min(2600, f * 3.5), t + 0.08, 0.2);
      osc('sawtooth', f, t, end + 0.5, lp, -5); osc('sawtooth', f, t, end + 0.5, lp, 6);
    },
    str(f, t, dur, v, out) { // staccato low strings
      const d = Math.min(0.3, dur * 0.9), g = perc(t, v, d + 0.08, out), lp = filt('lowpass', Math.min(2400, f * 7), 0.9, g);
      osc('sawtooth', f, t, t + d + 0.1, lp, -7); osc('sawtooth', f, t, t + d + 0.1, lp, 7);
    },
    pad(f, t, dur, v, out) { // warm string pad
      const end = t + dur, g = env(t, 0.45, v, 0, 1, 0.7, end, out), lp = filt('lowpass', Math.min(1600, f * 3), 0.6, g);
      osc('sawtooth', f, t, end + 2, lp, -8); osc('sawtooth', f, t, end + 2, lp, 9);
    },
    choir(f, t, dur, v, out) { // "aah" voices: saws through vowel formants
      const end = t + dur, g = env(t, 0.35, v, 0, 1, 0.6, end, out), sum = ac.createGain(); sum.gain.value = 1;
      const f1 = filt('bandpass', 720, 6, g), f2 = filt('bandpass', 1150, 7, g), f3 = filt('lowpass', 600, 0.5, g);
      sum.connect(f1); sum.connect(f2); sum.connect(f3);
      const o1 = osc('sawtooth', f, t, end + 2, sum, -10), o2 = osc('sawtooth', f, t, end + 2, sum, 10);
      const lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = 4.6; lg.gain.value = f * 0.004; lfo.connect(lg); lg.connect(o1.frequency); lg.connect(o2.frequency); lfo.start(t); lfo.stop(end + 2);
    },
    organ(f, t, dur, v, out) { // soft pipe organ
      const end = t + dur, g = env(t, 0.12, v, 0, 1, 0.5, end, out), lp = filt('lowpass', 2200, 0.5, g);
      for (const [m, a] of [[0.5, 0.5], [1, 0.8], [2, 0.35], [3, 0.12]]) { const gg = ac.createGain(); gg.gain.value = a; gg.connect(lp); osc('sine', f * m, t, end + 1.5, gg); }
    },
    bell(f, t, dur, v, out) { // inharmonic bell
      for (const [m, a, d] of [[1, 1, 2.6], [2, 0.45, 1.6], [2.76, 0.32, 1.1], [5.4, 0.16, 0.6], [8.93, 0.07, 0.35]]) osc('sine', f * m, t, t + d, perc(t, v * a, d, out));
    },
    bass(f, t, dur, v, out) {
      const end = t + dur * 0.95, g = env(t, 0.01, v, 0.25, 0.6, 0.08, end, out), lp = filt('lowpass', 420, 0.7, g);
      osc('sine', f, t, end + 0.3, lp); const h = ac.createGain(); h.gain.value = 0.45; h.connect(lp); osc('triangle', f, t, end + 0.3, h);
    },
  };
  /* rock instruments */
  const shapeCache = {};
  function shaper(k, dest, cheap) { // overdrive / distortion
    if (!shapeCache[k] || shapeCache[k].ac !== ac) { const n = 1025, cv = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i * 2 / (n - 1) - 1; cv[i] = (1 + k) * x / (1 + k * Math.abs(x)) ; } shapeCache[k] = { ac, cv }; }
    const w = ac.createWaveShaper(); w.curve = shapeCache[k].cv; w.oversample = cheap ? 'none' : '2x'; w.connect(filt('highpass', 40, 0.7, dest)); return w;
  }
  /* one amp (drive → cabinet) per guitar per music bus, shared by every note: far less work than one per note */
  function amp(out, kind) {
    const A = out.__amps || (out.__amps = {}); if (A[kind]) return A[kind];
    const level = ac.createGain(); level.gain.value = kind === 'lead' ? 0.07 : 0.12; level.connect(out);
    const cab = filt('lowpass', kind === 'lead' ? 3400 : 1800, 0.9, level);
    const pk = ac.createBiquadFilter(); pk.type = 'peaking'; pk.frequency.value = kind === 'lead' ? 1400 : 900; pk.gain.value = 5; pk.connect(cab);
    const ws = shaper(kind === 'lead' ? 30 : 45, pk, true), hp = filt('highpass', kind === 'lead' ? 160 : 90, 0.7, ws);
    const inp = ac.createGain(); inp.gain.value = 0.9; inp.connect(hp);
    return (A[kind] = inp);
  }
  Object.assign(INST, {
    lead(f, t, dur, v, out) { // distorted lead guitar with vibrato on held notes (notes feed one shared amp)
      const end = t + dur, g = env(t, 0.008, Math.min(1.3, v / 0.07), 0.4, 0.7, 0.09, end, amp(out, 'lead'));
      const o1 = osc('sawtooth', f, t, end + 0.3, g, -9), o2 = osc('sawtooth', f, t, end + 0.3, g, 9);
      if (dur > 0.28) { const lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = 6; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * 0.012, t + Math.min(0.45, dur)); lfo.connect(lg); lg.connect(o1.frequency); lg.connect(o2.frequency); lfo.start(t); lfo.stop(end + 0.3); }
    },
    gtr(f, t, dur, v, out, open) { // power chord: palm-muted chug, or ringing when open (one shared amp)
      const d = open ? dur : 0.11, pk = Math.min(1.3, v / 0.12), dest = amp(out, 'gtr'), g = open ? env(t, 0.005, pk, 0.5, 0.6, 0.12, t + dur, dest) : perc(t, pk, d + 0.06, dest);
      for (const [m, dt] of [[1, -6], [1.4983, 5], [2, 3]]) osc('sawtooth', f * m, t, t + d + 0.2, g, dt);
    },
    harpsi(f, t, dur, v, out) { // bright plucked harpsichord
      const dec = Math.min(1.1, 0.35 + dur), g = perc(t, v, dec, out), lp = filt('lowpass', 1, 0.6, g), hp = filt('highpass', 260, 0.7, lp);
      lp.frequency.setValueAtTime(Math.min(11000, f * 14), t); lp.frequency.exponentialRampToValueAtTime(Math.max(1200, f * 4), t + dec);
      osc('sawtooth', f, t, t + dec, hp, -3); osc('square', f * 2, t, t + dec * 0.6, perc(t, 0.25, dec * 0.6, hp), 4);
    },
    rorgan(f, t, dur, v, out) { // tonewheel rock organ with tremolo
      const end = t + dur, g = env(t, 0.012, v, 0, 1, 0.07, end, out), trem = ac.createGain(); trem.gain.value = 1; trem.connect(g);
      const lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = 6.4; lg.gain.value = 0.16; lfo.connect(lg); lg.connect(trem.gain); lfo.start(t); lfo.stop(end + 0.4);
      const sat = shaper(3, filt('lowpass', 5000, 0.5, trem));
      for (const [m, a] of [[0.5, 0.55], [1, 0.75], [1.5, 0.35], [2, 0.5], [4, 0.18]]) { const gg = ac.createGain(); gg.gain.value = a; gg.connect(sat); osc('sine', f * m, t, end + 0.4, gg); }
    },
    ebass(f, t, dur, v, out) { // picked electric bass
      const end = t + dur * 0.92, g = env(t, 0.004, v, 0.18, 0.55, 0.05, end, out), lp = filt('lowpass', 1, 1.1, g);
      lp.frequency.setValueAtTime(1500, t); lp.frequency.exponentialRampToValueAtTime(380, t + 0.25);
      osc('sawtooth', f, t, end + 0.2, lp); const sub = ac.createGain(); sub.gain.value = 0.7; sub.connect(g); osc('sine', f, t, end + 0.2, sub);
    },
  });
  const DRUM = { // rock kit
    k(t, v, out) { const o = osc('sine', 160, t, t + 0.3, perc(t, v * 1.25, 0.28, out)); o.frequency.exponentialRampToValueAtTime(48, t + 0.12); noise(t, 0.012, v * 0.5, 'highpass', 3000, 0.7, out); },
    s(t, v, out) { noise(t, 0.17, v * 0.7, 'highpass', 1500, 0.6, out); noise(t, 0.08, v * 0.4, 'bandpass', 4500, 1, out); const o = osc('triangle', 230, t, t + 0.1, perc(t, v * 0.55, 0.09, out)); o.frequency.exponentialRampToValueAtTime(170, t + 0.08); },
    h(t, v, out) { noise(t, 0.035, v * 0.22, 'highpass', 8500, 0.7, out); },
    o(t, v, out) { noise(t, 0.28, v * 0.2, 'highpass', 7500, 0.7, out); },
    c(t, v, out) { noise(t, 1.6, v * 0.32, 'highpass', 5200, 0.5, out); noise(t, 0.5, v * 0.2, 'bandpass', 3200, 0.8, out); },
    t(t, v, out) { const o = osc('sine', 210, t, t + 0.3, perc(t, v * 0.8, 0.26, out)); o.frequency.exponentialRampToValueAtTime(120, t + 0.2); noise(t, 0.03, v * 0.2, 'lowpass', 2000, 0.7, out); },
    T(t, v, out) { const o = osc('sine', 130, t, t + 0.4, perc(t, v * 0.9, 0.35, out)); o.frequency.exponentialRampToValueAtTime(75, t + 0.3); noise(t, 0.03, v * 0.2, 'lowpass', 1500, 0.7, out); },
  };

  /* ── notes & songs ── */
  const NOTE = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
  function freq(tok) { const m = /^([A-G][#b]?)(\d)$/.exec(tok); if (!m) return 0; return 440 * Math.pow(2, (NOTE[m[1]] + (+m[2] + 1) * 12 - 69) / 12); }
  const J = a => a.join(' ');
  // chord: 'bass|tone tone tone…' (tones low→high; harpsichord arps index into them, organ pads use tones 1-3)
  const CH = {
    Dm: 'D2|D3 A3 D4 F4 A4', Bb: 'Bb1|Bb2 F3 Bb3 D4 F4', C: 'C2|C3 G3 C4 E4 G4', Gm: 'G1|G2 D3 G3 Bb3 D4', A: 'A1|A2 E3 A3 C#4 E4',
    Am: 'A1|A2 E3 A3 C4 E4', F: 'F1|F2 C3 F3 A3 C4', G: 'G1|G2 D3 G3 B3 D4', E: 'E1|E2 B2 E3 G#3 B3', Em: 'E1|E2 B2 E3 G3 B3',
    Eb: 'Eb1|Eb2 Bb2 Eb3 G3 Bb3', Cm: 'C2|C3 G3 C4 Eb4 G4', Ab: 'Ab1|Ab2 Eb3 Ab3 C4 Eb4', Fm: 'F1|F2 C3 F3 Ab3 C4',
    D: 'D2|D3 A3 D4 F#4 A4', Bm: 'B1|B2 F#3 B3 D4 F#4', Fs: 'F#1|F#2 C#3 F#3 A#3 C#4', B: 'B1|B2 F#3 B3 D#4 F#4', Dmi: 'D2|D3 A3 D4 F4 A4',
  };
  // every bar is 16 sixteenth-notes. mel/mel2 are written in eighths (8 per bar) unless their 4th field is 16.
  // bass: R root, O octave, F fifth.  gtr: x palm-muted chug, X ringing power chord.  drums: k kick s snare h hat o open hat c crash t/T toms.
  const SONGS = {
    // Doran's theme: organ, harpsichord and a singing lead guitar
    title: { bpm: 92, chords: 'Dm Bb Gm A Dm Bb C A', pad: ['rorgan', 0.05], arp: ['harpsi', '0 2 3 4 3 2 0 2 0 2 3 4 3 2 1 2', 0.05], bass: ['R . . . . . . . R . . . R . O .', 0.2],
      mel: ['lead', 0.075, J(['D4 - - A4 - - G4 F4', 'E4 - F4 - G4 - A4 -', 'Bb4 - - A4 - - G4 -', 'A4 - - - - - - -', 'D5 - - C5 - A4 - G4', 'F4 - G4 - A4 - D5 -', 'C5 - Bb4 - A4 - G4 -', 'A4 - - - C#5 - E5 -'])],
      drums: ['c+k . h . h . h . s+h . h . h . h k', 'k . h . h . h . s+h . h . h . h .', 'k . h . h . h . s+h . h . h . h k', 'k . h . h . k . s+h . h . s . t T'], dv: 0.5 },
    // world map: organ shuffle
    map: { bpm: 120, chords: 'Dm C Bb A Dm C Gm A', arp: ['harpsi', '0 . 2 . 4 . 2 . 3 . 2 . 4 . 2 .', 0.035], bass: ['R . R . O . R . R . R . O . F .', 0.2],
      mel: ['rorgan', 0.07, J(['A4 - D5 - E5 - F5 E5', 'D5 - C5 - - - A4 -', 'Bb4 - A4 - G4 - F4 G4', 'A4 - - - E4 - - -', 'A4 - D5 - E5 - F5 G5', 'A5 - G5 - F5 - E5 -', 'D5 - Bb4 - G4 - Bb4 -', 'A4 - - - - - - -'])],
      drums: ['k . h . s . h . k . k . s . h .'], dv: 0.45 },
    // the forest: galloping A minor, lead guitar over chugs
    forest: { bpm: 150, chords: 'Am F G Em Am F G E', bass: ['R R O R R R O R R R O R O R F R', 0.17], gtr: ['x . x x . x x . x . x x . x . .', 0.14], arp: ['harpsi', '0 1 2 3 4 3 2 1 0 1 2 3 4 3 2 1', 0.03],
      mel: ['lead', 0.07, J(['E5 - - D5 E5 - A5 -', 'G5 - F5 - E5 - D5 -', 'D5 - - C5 D5 - G5 -', 'B4 - - - - - - -', 'C5 - B4 - C5 - E5 -', 'A5 - G5 - F5 - A5 -', 'G5 - F5 - E5 - D5 -', 'E5 - - - G#5 - B5 -'])],
      drums: ['k . h . s . h k . k h . s . h .', 'k . h . s . h k . k h . s . t T'], dv: 0.55 },
    // mossy hollows & grottos: E phrygian, organ melody over a harpsichord web
    grove: { bpm: 100, chords: 'Em F Em Dmi Em F G F', arp: ['harpsi', '0 1 2 4 2 1 0 1 0 1 2 4 3 2 1 2', 0.04], bass: ['R . . . . . R . . . R . . . . .', 0.2],
      mel: ['rorgan', 0.06, J(['E5 - - - F5 - E5 -', 'C5 - - - A4 - - -', 'B4 - C5 - B4 - G4 -', 'A4 - - - - - - -', 'E5 - - - G5 - F5 -', 'E5 - C5 - A4 - C5 -', 'D5 - - - B4 - G4 -', 'C5 - - - - - - -'])],
      drums: ['k . . . t . . . . . k . T . . .', 'k . . . t . . . . . k . T . t t'], dv: 0.45 },
    // ruins: neo-classical harpsichord runs in D harmonic minor
    ruins: { bpm: 138, chords: 'Dm Gm A Dm Bb Gm Eb A', bass: ['R . R R . R R . R . R R . R O .', 0.18], gtr: ['x . . x . . x . x . . x . . x .', 0.12],
      mel: ['harpsi', 0.09, J(['D5 E5 F5 G5 A5 - G5 F5', 'Bb5 - A5 G5 F5 - D5 -', 'C#5 D5 E5 F5 G5 - E5 C#5', 'D5 - - - A4 - - -', 'D5 C5 Bb4 A4 Bb4 - D5 -', 'G5 F5 E5 D5 C5 - Bb4 -', 'G4 A4 Bb4 C5 D5 - Eb5 -', 'C#5 - - - E5 - A5 -'])],
      mel2: ['lead', 0.045, J(['A4 - - - - - - -', 'Bb4 - - - - - - -', 'A4 - - - - - - -', 'F4 - - - - - - -', 'F4 - - - - - - -', 'G4 - - - - - - -', 'G4 - - - - - - -', 'A4 - - - - - - -'])],
      drums: ['k . h k s . h . k . h k s . h h'], dv: 0.5 },
    // sunken halls: slow organ ballad, crying lead guitar
    halls: { bpm: 84, chords: 'Cm Ab Eb Bb Cm Ab Fm G', pad: ['rorgan', 0.045], arp: ['harpsi', '0 . 2 . 4 . 2 . 0 . 2 . 4 . 3 .', 0.03], bass: ['R . . . . . . . R . . . . . F .', 0.2],
      mel: ['lead', 0.065, J(['G4 - - - C5 - D5 -', 'Eb5 - - - D5 - C5 -', 'Bb4 - - - G4 - Eb5 -', 'D5 - - - - - - -', 'G5 - - - F5 - Eb5 -', 'C5 - - - Eb5 - F5 -', 'Ab5 - G5 - F5 - Eb5 -', 'D5 - - - B4 - - -'])],
      drums: ['k . . . . . h . s . . . . . h .', 'k . . . . . h . s . . . k . h .'], dv: 0.45 },
    // castle: full gallop in G minor, organ lead
    castle: { bpm: 168, chords: 'Gm Gm Eb F Gm Eb Cm D', bass: ['R . R R R . R R R . R R R . O O', 0.17], gtr: ['x . x x x . x x x . x x x . x x', 0.12], pad: ['rorgan', 0.025],
      mel: ['rorgan', 0.07, J(['G4 - Bb4 - D5 - G5 -', 'F5 - - Eb5 D5 - - -', 'Eb5 - D5 - C5 - Bb4 -', 'A4 - - - F4 - - -', 'G4 - Bb4 - D5 - G5 -', 'Bb5 - A5 - G5 - Eb5 -', 'C5 - D5 - Eb5 - G5 -', 'F#5 - - - D5 - A4 -'])],
      mel2: ['lead', 0.04, J(['. . . . . . . .', 'D5 - - C5 Bb4 - - -', '. . . . . . . .', 'F4 - - - D4 - - -', '. . . . . . . .', 'G5 - F5 - Eb5 - C5 -', '. . . . . . . .', 'D5 - - - A4 - F#4 -'])],
      drums: ['k . h k s . h k k . h k s . h h', 'k . h k s . h k k . h k s . t T'], dv: 0.55 },
    // crypt: gothic B minor, organ chords, harpsichord, slow-burn lead
    crypt: { bpm: 108, chords: 'Bm G Bm Fs Em C Bm Fs', pad: ['rorgan', 0.05], arp: ['harpsi', '0 2 1 2 3 2 1 2 0 2 1 2 4 2 1 2', 0.035], bass: ['R . . . R . . . R . . . R . . .', 0.2],
      mel: ['lead', 0.06, J(['F#4 - - - B4 - - -', 'D5 - - - C#5 - B4 -', 'A#4 - - - F#4 - - -', 'C#5 - - - - - - -', 'E5 - - - D5 - B4 -', 'C5 - - - B4 - G4 -', 'F#4 - B4 - D5 - F#5 -', 'F5 - - - C#5 - - -'])],
      drums: ['k . . . s . . . k . k . s . . .'], dv: 0.5 },
    // World 4, the Frozen Glacier: icy harpsichord over chugging guitars, E minor
    glacier: { bpm: 132, chords: 'Em C Am B Em C D B', pad: ['rorgan', 0.03], arp: ['harpsi', '0 2 4 2 3 2 4 2 0 2 4 2 3 4 3 2', 0.045], bass: ['R . . R . . R . R . . R . R O .', 0.18], gtr: ['x . . x . . x . x . . x . . . .', 0.09],
      mel: ['lead', 0.065, J(['B4 - - E5 - - F#5 G5', 'E5 - - - C5 - - -', 'A4 - - C5 - - E5 D5', 'D#5 - - - B4 - - -', 'E5 - G5 - B5 - A5 G5', 'E5 - - - G5 - C6 -', 'B5 - A5 - G5 - F#5 -', 'F#5 - - - D#5 - - -'])],
      drums: ['k . h . s . h k . k h . s . h .', 'k . h . s . h k . k h . s . t T'], dv: 0.5 },
    // bosses: everything at once
    boss: { bpm: 176, chords: 'Em Em C D Em Em C B', bass: ['R R R R R R R R R R R R O O O O', 0.16], gtr: ['x x . x x . x x x x . x x . X -', 0.14], pad: ['rorgan', 0.03],
      mel: ['lead', 0.075, J(['E5 - - - B4 - - -', 'E5 - F#5 - G5 - F#5 -', 'E5 - - - G5 - - -', 'F#5 - D5 - A4 - - -', 'B4 - E5 - G5 - B5 -', 'A5 - G5 - F#5 - E5 -', 'C5 - E5 - G5 - C6 -', 'B5 - - - D#5 - F#5 -'])],
      drums: ['c+k h k h s h k h k h k h s h k h', 'k h k h s h k h k h k h s h s s'], dv: 0.6 },
    // World 1 (new engine): Thorn Canopy, the climb: rising harpsichord, flute descant, E minor to G
    canopy: { bpm: 138, chords: 'Em C G D Em C Am B', pad: ['rorgan', 0.03], arp: ['harpsi', '0 2 4 2 3 2 4 3 0 2 4 2 4 3 2 1', 0.04], bass: ['R . . R . . R . R . R . R . O .', 0.17], gtr: ['x . . x . . x . x . . x . . x .', 0.1],
      mel: ['lead', 0.065, J(['B4 - E5 - G5 - F#5 E5', 'G5 - - - E5 - C5 -', 'D5 - G5 - B5 - A5 G5', 'F#5 - - - A5 - - -', 'B5 - - A5 G5 - E5 -', 'E5 - G5 - C6 - B5 -', 'A5 - - G5 E5 - C5 -', 'D#5 - - - F#5 - B5 -'])],
      mel2: ['flute', 0.04, J(['. . . . E6 - - -', '. . . . G6 - - -', '. . . . D6 - - -', '. . . . F#6 - - -', '. . . . B6 - - -', '. . . . G6 - - -', '. . . . E6 - - -', '. . . . D#6 - - -'])],
      drums: ['k . h . s . h . k k h . s . h .', 'k . h . s . h . k k h . s . t T'], dv: 0.5 },
    // Warlord's Camp: war drums and chugging guitars, D minor, horn-like organ pedals
    camp: { bpm: 126, chords: 'Dm Dm Bb C Dm Bb Gm A', pad: ['rorgan', 0.03], bass: ['R . R . R R . R R . R . R R O .', 0.18], gtr: ['x x . x x . x . x x . x x . X -', 0.12],
      mel: ['lead', 0.07, J(['D5 - - - A4 - D5 -', 'F5 - E5 - D5 - C5 -', 'D5 - - - F5 - - -', 'E5 - - - C5 - - -', 'A5 - - G5 F5 - E5 -', 'F5 - D5 - Bb4 - D5 -', 'G5 - F5 - E5 - D5 -', 'C#5 - - - E5 - A5 -'])],
      mel2: ['rorgan', 0.04, J(['D4 - - - - - - -', 'D4 - - - - - - -', 'D4 - - - - - - -', 'E4 - - - - - - -', 'F4 - - - - - - -', 'F4 - - - - - - -', 'G4 - - - - - - -', 'A4 - - - - - - -'])],
      drums: ['k . t . k . T . k k t . s . T .', 'k . t . k . T . k k t . s t T T'], dv: 0.6 },
    // mini-boss: a beast fight, fast A minor riffing
    beast: { bpm: 164, chords: 'Am Am F G Am Am F E', bass: ['R R O R R R O R R R O R R O R R', 0.16], gtr: ['x x . x x . x x x . x x . X - -', 0.13], pad: ['rorgan', 0.025],
      mel: ['lead', 0.072, J(['A4 - C5 - E5 - A5 -', 'G5 - E5 - C5 - E5 -', 'F5 - - - A5 - C6 -', 'B5 - G5 - D5 - B4 -', 'A4 - C5 - E5 - A5 -', 'C6 - B5 - A5 - E5 -', 'F5 - A5 - C6 - A5 -', 'G#5 - - - B5 - E6 -'])],
      drums: ['c+k h k h s h k k k h k h s h k h', 'k h k h s h k k k h k h s s t T'], dv: 0.6 },
    // World 5 Blightfen: eerie swamp waltz-rock in C minor, harpsichord drips, flute
    blight: { bpm: 116, chords: 'Cm Ab Fm G Cm Ab Eb G', pad: ['rorgan', 0.035], arp: ['harpsi', '0 2 4 2 3 2 1 2 0 2 4 3 2 1 0 1', 0.04], bass: ['R . . R . . R . R . . R . . O .', 0.18], gtr: ['x . . x . . x . x . . . x . . .', 0.09],
      mel: ['flute', 0.06, J(['G5 - - Eb5 - - C5 -', 'Ab5 - - - G5 - Eb5 -', 'F5 - - Ab5 - - C6 -', 'B5 - - - D5 - - -', 'C6 - - Bb5 - - G5 -', 'Ab5 - Eb5 - C5 - Eb5 -', 'G5 - - F5 - Eb5 - -', 'D5 - - - B4 - - -'])],
      mel2: ['lead', 0.04, J(['C5 - - - - - - -', 'C5 - - - - - - -', 'C5 - - - - - - -', 'B4 - - - - - - -', 'Eb5 - - - - - - -', 'Eb5 - - - - - - -', 'Bb4 - - - - - - -', 'B4 - - - - - - -'])],
      drums: ['k . . h s . . h k . k h s . . h', 'k . . h s . . h k . k h s . t T'], dv: 0.5 },
    // World 6 Ashen Crucible: molten D minor riffs, organ blasts
    crucible: { bpm: 152, chords: 'Dm Bb C A Dm Bb Gm A', pad: ['rorgan', 0.03], bass: ['R R O R R O R R R R O R R O O R', 0.17], gtr: ['x x . x x . X - x x . x x . X -', 0.13],
      mel: ['lead', 0.072, J(['D5 - F5 - A5 - D6 -', 'D6 - C6 - Bb5 - A5 -', 'G5 - - - E5 - C5 -', 'C#5 - - - E5 - A5 -', 'A5 - - G5 F5 - E5 -', 'F5 - D5 - Bb4 - D5 -', 'G5 - Bb5 - D6 - Bb5 -', 'A5 - - - C#6 - E6 -'])],
      drums: ['k . h k s . h k k . h k s . h h', 'k . h k s . h k k . h k s s t T'], dv: 0.58 },
    // World 7 Drowned Cathedral: slow, echoing A minor, choir-like organ and bells
    tide: { bpm: 92, echo: 0.3, chords: 'Am F C G Am F Dm E', pad: ['rorgan', 0.045], arp: ['harpsi', '0 . 2 . 4 . 3 . 0 . 2 . 4 . 2 .', 0.035], bass: ['R . . . . . R . . . R . . . . .', 0.2],
      mel: ['lead', 0.06, J(['E5 - - - A5 - - -', 'C6 - - - A5 - - -', 'G5 - - - E5 - C5 -', 'D5 - - - - - - -', 'E5 - - - C6 - B5 -', 'A5 - - - F5 - - -', 'F5 - E5 - D5 - C5 -', 'B4 - - - G#4 - - -'])],
      mel2: ['flute', 0.035, J(['. . . . E6 - - -', '. . . . F6 - - -', '. . . . G6 - - -', '. . . . G6 - - -', '. . . . A6 - - -', '. . . . F6 - - -', '. . . . D6 - - -', '. . . . E6 - - -'])],
      drums: ['k . . . . . h . s . . . . . h .', 'k . . . . . h . s . . . k . t .'], dv: 0.42 },
    // World 8 Furnace Bastion: industrial E minor, hammering toms
    forge: { bpm: 140, chords: 'Em Em C D Em Em C B', bass: ['R . R R . R R . R . R R . R O .', 0.18], gtr: ['x . x x . x x . x . x x . X - -', 0.13], pad: ['rorgan', 0.025],
      mel: ['lead', 0.07, J(['E5 - - G5 - - B5 -', 'A5 - G5 - F#5 - E5 -', 'E5 - - G5 - - C6 -', 'B5 - A5 - F#5 - D5 -', 'E5 - G5 - B5 - E6 -', 'D6 - B5 - G5 - E5 -', 'C6 - B5 - A5 - G5 -', 'F#5 - - - D#5 - B4 -'])],
      drums: ['k t k . s t k . k t k . s t T T', 'k t k . s t k . k t k . s s T T'], dv: 0.58 },
    // World 9 Tempest Spires: fast B minor gallop, lightning-bright harpsichord
    tempest: { bpm: 164, chords: 'Bm G D A Bm G Em Fs', bass: ['R . R R R . R R R . R R R . O O', 0.17], gtr: ['x . x x x . x x x . x x x . x x', 0.12], arp: ['harpsi', '0 2 4 2 0 2 4 2 0 2 4 2 3 2 1 2', 0.035],
      mel: ['lead', 0.07, J(['F#5 - - B5 - - D6 -', 'D6 - C#6 - B5 - G5 -', 'A5 - F#5 - D5 - F#5 -', 'E5 - - - C#5 - - -', 'F#5 - B5 - D6 - F#6 -', 'E6 - D6 - B5 - G5 -', 'G5 - B5 - E6 - D6 -', 'C#6 - - - A#5 - F#5 -'])],
      drums: ['k . h k s . h k k . h k s . h h', 'k . h k s . h k k . h k s . t T'], dv: 0.55 },
    // World 10 Hallowed Necropolis: gothic C minor dirge, pipe organ and bells
    necropolis: { bpm: 100, chords: 'Cm Ab Cm G Fm Ab Cm G', pad: ['rorgan', 0.05], arp: ['harpsi', '0 2 1 2 3 2 1 2 0 2 1 2 4 2 1 2', 0.035], bass: ['R . . . R . . . R . . . R . . .', 0.2], gtr: ['x . . . x . . . x . . . x . . .', 0.08],
      mel: ['rorgan', 0.065, J(['G4 - - - C5 - Eb5 -', 'Eb5 - - - D5 - C5 -', 'C5 - - - G4 - - -', 'B4 - - - D5 - - -', 'Ab4 - - - C5 - F5 -', 'Eb5 - - - C5 - Ab4 -', 'G4 - C5 - Eb5 - G5 -', 'F5 - - - D5 - B4 -'])],
      mel2: ['lead', 0.04, J(['. . . . . . . .', 'G5 - - - F5 - Eb5 -', '. . . . . . . .', 'D5 - - - - - - -', '. . . . . . . .', 'Ab5 - - - G5 - F5 -', '. . . . . . . .', 'G5 - - - - - - -'])],
      drums: ['k . . . s . . . k . k . s . . .'], dv: 0.5 },
    // the Hollow Night King: everything, as fast as it gets
    finale: { bpm: 182, chords: 'Cm Cm Ab Bb Cm Cm Ab G', bass: ['R R R R R R R R R R R R O O O O', 0.16], gtr: ['x x . x x . x x x x . x x . X -', 0.14], pad: ['rorgan', 0.035], arp: ['harpsi', '0 2 4 2 0 2 4 2 0 2 4 2 4 3 2 1', 0.03],
      mel: ['lead', 0.078, J(['C5 - - - G5 - - -', 'C6 - D6 - Eb6 - D6 -', 'C6 - - - Eb6 - - -', 'D6 - Bb5 - F5 - - -', 'G5 - C6 - Eb6 - G6 -', 'F6 - Eb6 - D6 - C6 -', 'Ab5 - C6 - Eb6 - Ab6 -', 'G6 - - - B5 - D6 -'])],
      drums: ['c+k h k h s h k h k h k h s h k h', 'k h k h s h k h k h k h s h s s'], dv: 0.62 },
    // Emerald Ward (invincible)
    star: { bpm: 184, chords: 'D C G A', bass: ['R R O R R R O R R R O R O R F R', 0.17], gtr: ['x . x x . x x . x . x x . x . .', 0.12], arp: ['harpsi', '0 1 2 3 4 3 2 1 0 1 2 3 4 3 2 1', 0.035],
      mel: ['lead', 0.07, J(['A5 - F#5 - D5 - A5 -', 'G5 - E5 - C5 - G5 -', 'B5 - G5 - D6 - B5 -', 'A5 - C#6 - E6 - - -'])],
      drums: ['k . h k s . h k k . h k s . h s'], dv: 0.55 },
    // jingles
    clear: { bpm: 140, once: true, chords: 'Bb C D', pad: ['rorgan', 0.05], bass: ['R . . . R . . . R . . . R . . .', 0.2],
      mel: ['lead', 0.08, J(['D5 - F5 - Bb5 - A5 G5', 'E5 - G5 - C6 - Bb5 A5', 'A5 - - - - - - -'])], drums: ['k . h . s . h . k . h . s . h .', 'k . h . s . h . k . s s t t T T', 'c+k . . . . . . . . . . . . . . .'], dv: 0.5 },
    world: { bpm: 112, once: true, chords: 'Dm Bb C D', pad: ['rorgan', 0.05], gtr: ['X - - - - - - - X - - - - - - -', 0.11], bass: ['R . . . . . . . R . . . . . . .', 0.2],
      mel: ['lead', 0.08, J(['D5 - - A4 D5 - F5 -', 'F5 - - D5 F5 - Bb5 -', 'A5 - G5 - E5 - C5 -', 'D5 - - - - - - -'])], drums: ['c+k . . . s . . . k . k . s . . .', 'k . . . s . . . k . k . s . . .', 'k . . . s . . . k . s s t t T T', 'c+k . . . . . . . . . . . . . . .'], dv: 0.6 },
    die: { bpm: 90, once: true, chords: 'Dm A Dm', pad: ['rorgan', 0.045], bass: ['R . . . . . . . . . . . . . . .', 0.2],
      mel: ['harpsi', 0.1, J(['A4 F4 E4 D4 C#4 - - -', 'E4 - - - C#4 - - -', 'D4 - - - - - - -'])], drums: ['k . . . . . . . . . . . . . . .', '. . . . . . . . . . . . . . . .', 'T . . . . . . . . . . . . . . .'], dv: 0.5 },
    over: { bpm: 70, once: true, chords: 'Dm Bb A Dm', pad: ['rorgan', 0.05], bass: ['R . . . . . . . . . . . . . . .', 0.2],
      mel: ['lead', 0.06, J(['D4 - A4 - G4 F4 G4 -', 'F4 - E4 - D4 - - -', 'C#4 - E4 - A4 - G4 -', 'D4 - - - - - - -'])], drums: ['. . . . . . . . . . . . . . . .', '. . . . . . . . . . . . . . . .', '. . . . . . . . . . . . . . . .', 'k . . . . . . . . . . . . . . .'], dv: 0.5 },
  };
  // old names (kept so older calls still play something fitting)
  Object.assign(SONGS, { grass: SONGS.forest, cave: SONGS.grove, desert: SONGS.ruins, snow: SONGS.castle, sky: SONGS.forest });

  function parseLine(str, res) { // tokens: note(+note), '-' hold, '.' rest  → events on the 16th grid
    const toks = str.trim().split(/\s+/), ev = [], k = 16 / (res || 8);
    for (let i = 0; i < toks.length; i++) {
      const t = toks[i]; if (t === '.' || t === '-') continue;
      let len = 1; while (i + len < toks.length && toks[i + len] === '-') len++;
      ev.push({ i: i * k, len: len * k, f: t.split('+').map(freq).filter(Boolean) });
    }
    return { n: toks.length * k, ev };
  }
  const pat = s => s ? s.trim().split(/\s+/) : null;
  function compile(s) {
    const chords = s.chords.split(' ').map(c => { const [b, tones] = CH[c].split('|'); return { root: freq(b), tones: tones.split(' ').map(freq) }; });
    return { s, chords, steps: chords.length * 16, sp: 60 / s.bpm / 4, mel: s.mel && parseLine(s.mel[2], s.mel[3]), mel2: s.mel2 && parseLine(s.mel2[2], s.mel2[3]),
      bass: s.bass && pat(s.bass[0]), arp: s.arp && pat(s.arp[1]), gtr: s.gtr && pat(s.gtr[0]), drums: (s.drums || []).map(pat) };
  }
  const holdLen = (p, pos) => { let len = 1; while (pos + len < 16 && p[pos + len] === '-') len++; return len; };
  function scheduleStep(c, st, t, out) {
    const s = c.s, sp = c.sp, bar = Math.floor(st / 16) % c.chords.length, pos = st % 16, ch = c.chords[bar], L = c.lv == null ? 3 : c.lv;
    if (s.pad && pos === 0) for (const f of ch.tones.slice(1, 4)) INST[s.pad[0]](f, t, sp * 16 * 0.97, s.pad[1], out);
    if (c.bass) { const tk = c.bass[pos]; if (tk && tk !== '.' && tk !== '-') { const f = tk === 'F' ? ch.root * 1.4983 : tk === 'O' ? ch.root * 2 : ch.root; INST.ebass(f, t, sp * holdLen(c.bass, pos), s.bass[1], out); } }
    if (c.gtr && L >= 2) { const tk = c.gtr[pos]; if (tk === 'x' || tk === 'X') INST.gtr(ch.root * 2, t, sp * holdLen(c.gtr, pos), s.gtr[1], out, tk === 'X'); }
    if (c.arp) { const tk = c.arp[pos]; if (tk && tk !== '.' && tk !== '-') INST[s.arp[0]](ch.tones[+tk % ch.tones.length] * 2, t, sp * 2, s.arp[2], out); }
    for (const [m, def] of [[L >= 1 ? c.mel : null, s.mel], [L >= 3 || (L >= 1 && !s.gtr) ? c.mel2 : null, s.mel2]]) if (m) for (const e of m.ev) if (e.i === st % m.n) for (const f of e.f) INST[def[0]](f, t, sp * e.len * 0.95, def[1], out);
    if (c.drums.length && L >= 1) { const d = c.drums[bar % c.drums.length], tk = d[pos]; if (tk && tk !== '.') for (const k of tk.split('+')) if (DRUM[k] && (L >= 2 || 'ksk'.includes(k) || k === 'h')) DRUM[k](t, (s.dv || 0.5) * (L >= 2 ? 1 : 0.7), out); }
    if (L >= 3 && !s.once && pos === 0 && Math.floor(st / 16) % 4 === 0 && DRUM.c) DRUM.c(t, (s.dv || 0.5) * 0.8, out);
  }

  /* ── playback ── */
  function play(name, lvl) {
    if (lvl != null) pendLevel = lvl;
    if (songName === name && song) return;
    stop(); songName = name;
    if (!ctx || !SONGS[name]) return;
    song = compile(SONGS[name]); song.sp0 = song.sp; level = pendLevel; song.lv = song.s.once ? 3 : level; song.sp = song.sp0 / (song.lv >= 3 && !song.s.once ? 1.05 : 1);
    echoIn.gain.setTargetAtTime(muffled ? 0.35 : (song.s.echo || 0), ctx.currentTime, 0.3);
    musBus.gain.cancelScheduledValues(ctx.currentTime); musBus.gain.setValueAtTime(musOn ? MUS_VOL : 0, ctx.currentTime);
    step = 0; nextTime = ctx.currentTime + 0.08;
    timer = setInterval(tick, 25); tick();
  }
  function stop() {
    if (timer) clearInterval(timer); timer = null;
    if (ctx && song) { // fade the old piece out instead of cutting it (its notes keep ringing in the old bus)
      const old = musBus; old.gain.setTargetAtTime(0, ctx.currentTime, 0.08); setTimeout(() => { try { old.disconnect(); } catch (e) { } }, 1500);
      musBus = ctx.createGain(); musBus.gain.value = musOn ? MUS_VOL : 0; musBus.connect(musOut);
    }
    song = null; songName = '';
  }
  function tick() {
    if (!song || !ctx) return;
    while (nextTime < ctx.currentTime + 0.3) { // schedule 0.3 s ahead so a slow frame never starves the music
      if (song.s.once && step >= song.steps) { const n = songName; clearInterval(timer); timer = null; song = null; songName = n + ':done'; return; }
      if (step % 16 === 0 && !song.s.once && pendLevel !== song.lv) { song.lv = level = pendLevel; song.sp = song.sp0 / (song.lv >= 3 ? 1.05 : 1); }
      scheduleStep(song, step, nextTime, musBus);
      nextTime += song.sp; step++;
    }
  }

  /* ── sound effects ── */
  const S = (fn) => () => { if (!ctx) return; ac = ctx; fn(now()); };
  const notes = (inst, fs, gap, dur, vol, t) => fs.forEach((f, i) => INST[inst](f, t + i * gap, dur, vol, sfxBus));
  const whoosh = (t, f0, f1, dur, vol) => { const b = noise(t, dur, vol, 'bandpass', f0, 2.2); b.frequency.exponentialRampToValueAtTime(f1, t + dur); };
  const SFX = {
    jump: S(t => { whoosh(t, 500, 1500, 0.16, 0.22); }),
    jump2: S(t => { whoosh(t, 900, 2600, 0.2, 0.22); INST.pluck(880, t, 0.1, 0.05, sfxBus); }),
    coin: S(t => { INST.bell(1568, t, 0.3, 0.06, sfxBus); INST.bell(2093, t + 0.05, 0.3, 0.045, sfxBus); }),
    stomp: S(t => { DRUM.t(t, 0.9, sfxBus); noise(t, 0.08, 0.2, 'lowpass', 900); }),
    kick: S(t => { noise(t, 0.09, 0.32, 'bandpass', 1300, 1.2); DRUM.t(t, 0.7, sfxBus); }), // blade hits flesh / armour
    break: S(t => { noise(t, 0.25, 0.4, 'bandpass', 900, 0.8); for (let i = 0; i < 3; i++) noise(t + 0.03 * i, 0.05, 0.25, 'highpass', 2500); DRUM.t(t, 0.6, sfxBus); }),
    sprout: S(t => notes('pluck', [freq('D5'), freq('A5'), freq('D6')], 0.06, 0.3, 0.12, t)),
    power: S(t => { notes('pluck', ['D4', 'F4', 'A4', 'D5', 'F5', 'A5', 'D6'].map(freq), 0.045, 0.4, 0.11, t); INST.bell(freq('D6'), t + 0.3, 1, 0.05, sfxBus); }),
    feather: S(t => { whoosh(t, 400, 2400, 0.5, 0.25); notes('flute', ['A5', 'D6', 'E6'].map(freq), 0.08, 0.2, 0.08, t); }),
    hurt: S(t => { const g = perc(t, 0.16, 0.35, sfxBus), lp = filt('lowpass', 700, 1, g); const o = osc('sawtooth', 210, t, t + 0.35, lp); o.frequency.exponentialRampToValueAtTime(90, t + 0.3); noise(t, 0.12, 0.25, 'lowpass', 1200); }),
    fire: S(t => { whoosh(t, 2400, 600, 0.22, 0.25); INST.bell(freq('A6'), t, 0.2, 0.025, sfxBus); }), // arcane slash
    spin: S(t => { whoosh(t, 700, 3200, 0.14, 0.28); }), // sword swing
    spring: S(t => { const g = perc(t, 0.12, 0.35, sfxBus); const o = osc('triangle', 160, t, t + 0.35, g); o.frequency.exponentialRampToValueAtTime(620, t + 0.15); }),
    oneup: S(t => notes('pluck', ['A4', 'D5', 'F5', 'A5', 'D6', 'F6'].map(freq), 0.07, 0.4, 0.11, t)),
    rune: S(t => { notes('bell', ['A5', 'D6', 'E6', 'A6'].map(freq), 0.07, 0.6, 0.05, t); }),
    bump: S(t => { DRUM.t(t, 0.5, sfxBus); }),
    thud: S(t => { DRUM.T(t, 0.9, sfxBus); }),
    bosshit: S(t => { DRUM.T(t, 0.8, sfxBus); noise(t, 0.15, 0.35, 'bandpass', 1500, 1); INST.bell(freq('E4'), t, 0.4, 0.04, sfxBus); }),
    check: S(t => { notes('bell', ['D5', 'A5'].map(freq), 0.12, 0.8, 0.07, t); notes('pluck', ['D4', 'F4', 'A4', 'D5'].map(freq), 0.06, 0.5, 0.08, t); }),
    select: S(t => INST.pluck(freq('A5'), t, 0.15, 0.1, sfxBus)),
    back: S(t => INST.pluck(freq('D5'), t, 0.15, 0.09, sfxBus)),
    buy: S(t => { INST.bell(1568, t, 0.3, 0.05, sfxBus); INST.bell(2093, t + 0.06, 0.3, 0.045, sfxBus); INST.bell(2637, t + 0.12, 0.4, 0.04, sfxBus); }),
    error: S(t => INST.pluck(freq('D3'), t, 0.1, 0.14, sfxBus)),
    shell: S(t => { noise(t, 0.12, 0.3, 'bandpass', 2600, 3); INST.bell(freq('E6'), t, 0.2, 0.04, sfxBus); }), // shield clang
    pipe: S(t => { whoosh(t, 300, 900, 0.4, 0.2); DRUM.t(t + 0.1, 0.5, sfxBus); }),
    card: S(t => notes('bell', ['D6', 'F6', 'A6'].map(freq), 0.06, 0.5, 0.04, t)),
    spit: S(t => { whoosh(t, 1800, 400, 0.25, 0.18); const g = perc(t, 0.06, 0.25, sfxBus); osc('sawtooth', 160, t, t + 0.25, filt('lowpass', 600, 1, g)); }),
    roar: S(t => { const g = env(t, 0.06, 0.16, 0.3, 0.7, 0.25, t + 0.45, sfxBus), lp = filt('lowpass', 520, 2, g); const o = osc('sawtooth', 95, t, t + 0.9, lp, -12), o2 = osc('sawtooth', 97, t, t + 0.9, lp, 14); o.frequency.exponentialRampToValueAtTime(62, t + 0.8); o2.frequency.exponentialRampToValueAtTime(60, t + 0.8); noise(t, 0.6, 0.22, 'lowpass', 400); }),
  };
  function sfx(name) { if (!ctx || !sfxOn || !SFX[name]) return; try { SFX[name](); } catch (e) { } }

  /* offline render of a piece (used for previews / tests): resolves to an AudioBuffer */
  function render(name, seconds) {
    const OC = window.OfflineAudioContext || window.webkitOfflineAudioContext, sr = 44100, oc = new OC(2, Math.ceil(sr * seconds), sr);
    const keep = { ctx, ac, master, sfxBus, musBus, musOut, revIn, echoIn, echoFb, noiseBuf };
    build(oc); const c = compile(SONGS[name]); echoIn.gain.value = c.s.echo || 0;
    for (let st = 0, t = 0.05; t < seconds - 0.1 && !(c.s.once && st >= c.steps); st++, t += c.sp) scheduleStep(c, st, t, musBus);
    ({ ctx, ac, master, sfxBus, musBus, musOut, revIn, echoIn, echoFb, noiseBuf } = keep);
    return oc.startRendering();
  }

  function setSfx(on) { sfxOn = on; }
  function setLevel(n) { pendLevel = Math.max(0, Math.min(3, n)); }
  function setMuffle(on) { muffled = !!on; if (!ctx || !muf) return; muf.frequency.setTargetAtTime(on ? 1300 : 20000, ctx.currentTime, 0.35); echoIn.gain.setTargetAtTime(on ? 0.35 : (song && song.s.echo) || 0, ctx.currentTime, 0.35); }
  function setMusic(on) { musOn = on; if (musBus && ctx) musBus.gain.setValueAtTime(on ? MUS_VOL : 0, ctx.currentTime); }
  return { init, sfx, play, stop, setSfx, setMusic, setLevel, setMuffle, render, songs: SONGS, _sfx: SFX, get current() { return songName; }, get level() { return pendLevel; }, get muffled() { return muffled; } };
})();
