'use strict';
/* Doran's Quest: original dark-fantasy soundtrack and sound effects, synthesized live with Web Audio (no audio files).
   Instruments: harp/lute pluck, wooden flute, string pad, choir, organ, staccato strings, horn, bells, bass,
   taiko / frame drum / toms / snare / shaker / gong, all through a shared hall reverb and echo.
   Every piece is built around "Doran's theme", a rising D-minor motif (D, A, G-F-G-A). */
const AUDIO = (() => {
  let ctx = null, ac = null, master, sfxBus, musBus, musOut, revIn, echoIn, echoFb, noiseBuf;
  let sfxOn = true, musOn = true, song = null, songName = '', nextTime = 0, step = 0, timer = null;
  const MUS_VOL = 0.5;

  /* ── audio graph (works on a live AudioContext or an OfflineAudioContext for previews) ── */
  function build(c) {
    ac = c;
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 3; comp.connect(c.destination);
    master = c.createGain(); master.gain.value = 0.8; master.connect(comp);
    // hall reverb: generated impulse (stereo decaying noise)
    const len = Math.floor(c.sampleRate * 2.8), ir = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
    const rev = c.createConvolver(); rev.buffer = ir; const revOut = c.createGain(); revOut.gain.value = 0.55; rev.connect(revOut); revOut.connect(master);
    revIn = c.createGain(); revIn.connect(rev);
    // echo (used by the cave / sunken-hall pieces)
    const dl = c.createDelay(1.5); dl.delayTime.value = 0.42; echoFb = c.createGain(); echoFb.gain.value = 0.32;
    const dlf = c.createBiquadFilter(); dlf.type = 'lowpass'; dlf.frequency.value = 2200;
    echoIn = c.createGain(); echoIn.gain.value = 0; echoIn.connect(dl); dl.connect(dlf); dlf.connect(echoFb); echoFb.connect(dl); dlf.connect(revIn); dlf.connect(master);
    musOut = c.createGain(); musOut.gain.value = 1; musOut.connect(master); musOut.connect(revIn); musOut.connect(echoIn);
    musBus = c.createGain(); musBus.gain.value = musOn ? MUS_VOL : 0; musBus.connect(musOut);
    sfxBus = c.createGain(); sfxBus.gain.value = 0.9; sfxBus.connect(master);
    const sfxRev = c.createGain(); sfxRev.gain.value = 0.18; sfxBus.connect(sfxRev); sfxRev.connect(revIn);
    noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC(); build(ctx);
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
  const DRUM = {
    K(t, v, out) { const o = osc('sine', 110, t, t + 0.6, perc(t, v * 1.1, 0.55, out)); o.frequency.exponentialRampToValueAtTime(42, t + 0.4); noise(t, 0.09, v * 0.5, 'lowpass', 320, 0.7, out); }, // taiko
    f(t, v, out) { const o = osc('sine', 190, t, t + 0.25, perc(t, v * 0.7, 0.2, out)); o.frequency.exponentialRampToValueAtTime(95, t + 0.16); noise(t, 0.06, v * 0.35, 'bandpass', 700, 1.2, out); }, // frame drum
    t(t, v, out) { const o = osc('sine', 150, t, t + 0.35, perc(t, v * 0.75, 0.3, out)); o.frequency.exponentialRampToValueAtTime(85, t + 0.25); }, // tom
    s(t, v, out) { noise(t, 0.16, v * 0.55, 'bandpass', 1900, 0.9, out); osc('triangle', 210, t, t + 0.1, perc(t, v * 0.3, 0.08, out)); }, // snare
    r(t, v, out) { for (let i = 0; i < 4; i++) noise(t + i * 0.045, 0.06, v * (0.18 + i * 0.08), 'bandpass', 1900, 0.9, out); }, // snare roll
    h(t, v, out) { noise(t, 0.05, v * 0.22, 'highpass', 6500, 0.7, out); }, // shaker
    G(t, v, out) { for (const [m, a, d] of [[1, 1, 3.2], [1.48, 0.5, 2.4], [2.33, 0.3, 1.6], [3.1, 0.18, 1]]) { const o = osc('sine', 62 * m, t, t + d, perc(t, v * 0.55 * a, d, out)); o.frequency.exponentialRampToValueAtTime(58 * m, t + d); } noise(t, 0.4, v * 0.2, 'lowpass', 500, 0.7, out); }, // gong / bell toll
    B(t, v, out) { INST.bell(98, t, 2, v * 0.5, out); INST.bell(196.5, t, 2, v * 0.2, out); }, // low funeral bell
  };

  /* ── notes & songs ── */
  const NOTE = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
  function freq(tok) { const m = /^([A-G][#b]?)(\d)$/.exec(tok); if (!m) return 0; return 440 * Math.pow(2, (NOTE[m[1]] + (+m[2] + 1) * 12 - 69) / 12); }
  const J = a => a.join(' ');
  // chord: 'bass|tone tone tone…'  (tones low→high; arps index into them, pads use tones 1-3)
  const CH = {
    Dm: 'D2|D3 A3 D4 F4 A4', Bb: 'Bb1|Bb2 F3 Bb3 D4 F4', F: 'F2|F3 C4 F4 A4 C5', C: 'C2|C3 G3 C4 E4 G4', Gm: 'G1|G2 D3 G3 Bb3 D4', A: 'A1|A2 E3 A3 C#4 E4',
    Am: 'A1|A2 E3 A3 C4 E4', G: 'G1|G2 D3 G3 B3 D4', E: 'E2|E3 B3 E4 G#4 B4', Em: 'E2|E3 B3 E4 G4 B4', Fe: 'F2|F3 C4 F4 A4 C5', Dmi: 'D2|D3 A3 D4 F4 A4',
    Eb: 'Eb2|Eb3 Bb3 Eb4 G4 Bb4', Cm: 'C2|C3 G3 C4 Eb4 G4', Ab: 'Ab1|Ab2 Eb3 Ab3 C4 Eb4', Fm: 'F2|F3 C4 F4 Ab4 C5', GM: 'G1|G2 D3 G3 B3 D4',
    D: 'D2|D3 A3 D4 F#4 A4', Bm: 'B1|B2 F#3 B3 D4 F#4', Fs: 'F#2|F#3 C#4 F#4 A#4 C#5', B: 'B1|B2 F#3 B3 D#4 F#4', EM: 'E2|E3 B3 E4 G#4 B4',
  };
  const SONGS = {
    // Doran's theme: solo flute over harp, the identity of the game
    title: { bpm: 76, chords: 'Dm Bb F C Dm Bb Gm A', pad: ['pad', 0.05], bass: ['R - - - - - - -', 0.2], arp: ['pluck', '0 1 2 3 4 3 2 1', 0.09],
      mel: ['flute', 0.17, J(['D4 - - A4 - - G4 F4', 'D4 - - - - - F4 G4', 'A4 - - C5 - - Bb4 A4', 'G4 - - - - - - .', 'D5 - - C5 - A4 - G4', 'F4 - G4 - A4 - D5 -', 'Bb4 - - A4 - G4 - -', 'A4 - - - - - - .'])],
      drums: ['K . . . . . . .', '. . . . . . . .', 'K . . . . . . .', '. . . . K . . .'], dv: 0.5 },
    // world map: the theme as a travelling song on lute
    map: { bpm: 96, chords: 'Dm C Dm C Bb C Dm A', pad: ['pad', 0.035], bass: ['R . . R . . F .', 0.2], arp: ['pluck', '0 2 4 2 3 2 4 2', 0.06],
      mel: ['pluck', 0.2, J(['D5 - A4 - - - F4 G4', 'E4 - C4 - - - . .', 'D4 - F4 G4 A4 - C5 -', 'G4 - - - - - . .', 'F4 - G4 - A4 - Bb4 -', 'C5 - - Bb4 A4 - G4 -', 'A4 - - D4 - F4 E4 D4', 'E4 - - - - - . .'])],
      mel2: ['flute', 0.08, J(['. . . . . . . .', '. . . . . . . .', '. . . . . . . .', 'D5 - - - C5 - - -', 'D5 - - - - - - -', 'E5 - - - - - - -', 'F5 - - - - - - -', 'E5 - - - C#5 - - -'])],
      drums: ['f . h . f f h .'], dv: 0.45 },
    // Wanderer's Path & the forest: moonlit, adventurous A dorian
    forest: { bpm: 112, chords: 'Am G Fe G Am G Fe E', pad: ['pad', 0.035], bass: ['R . . R . . R F', 0.22], arp: ['pluck', '0 1 2 3 4 3 2 1', 0.07],
      mel: ['flute', 0.15, J(['E5 - - D5 C5 - D5 E5', 'D5 - - B4 G4 - - .', 'A4 - C5 - F5 - E5 D5', 'D5 - - - - - B4 -', 'E5 - - G5 A5 - G5 E5', 'D5 - B4 - D5 - G5 -', 'F5 - E5 - D5 - C5 -', 'B4 - - - G#4 - - .'])],
      drums: ['f . h f . h f h', 'f . h f . h t t'], dv: 0.5 },
    // Mossy hollows & grottos: E phrygian, dripping bells over a low choir
    grove: { bpm: 72, chords: 'Em Fe Em Dmi Em Fe GM Fe', pad: ['choir', 0.045], bass: ['R - - - - - - -', 0.18], arp: ['pluck', '0 . . 4 . . 2 .', 0.05], echo: 0.35,
      mel: ['bell', 0.11, J(['E5 . . . B4 . . .', 'C5 . . . . . A4 .', 'B4 . . G4 . . E4 .', 'F4 . . . . . . .', 'E5 . . . G5 . . .', 'F5 . . . E5 . C5 .', 'D5 . . . B4 . . .', 'C5 . . . . . . .'])],
      drums: ['K . . . . . . .', '. . . . . . . .'], dv: 0.4 },
    // Fallen walls & skyward ruins: ancient, D phrygian with a 3+3+2 harp ostinato
    ruins: { bpm: 100, chords: 'Dm Dm Eb Dm Gm A Dm A', pad: ['pad', 0.035], bass: ['R . . R . . R .', 0.22], arp: ['pluck', '0 2 4 0 2 4 0 2', 0.07],
      mel: ['flute', 0.15, J(['A4 - - Bb4 A4 - G4 F4', 'E4 - - F4 - - D4 -', 'G4 - - Bb4 - - A4 G4', 'A4 - - - - - - .', 'Bb4 - - D5 C#5 - Bb4 A4', 'C#5 - - E5 - - A4 -', 'D5 - - F5 E5 - D5 C#5', 'D5 - - - A4 - - .'])],
      drums: ['f . . t . . f h', 'f . . t . . t t'], dv: 0.5 },
    // Sunken halls & vaults: slow C minor, bells and voices in a flooded echo
    halls: { bpm: 66, chords: 'Cm Ab Eb Bb Cm Ab Fm GM', pad: ['choir', 0.05], bass: ['R - - - R - - -', 0.18], arp: ['pluck', '0 . 2 . 4 . 2 .', 0.05], echo: 0.4,
      mel: ['bell', 0.1, J(['G5 . . . Eb5 . . .', 'C5 . . . Eb5 . F5 .', 'G5 . . . Bb5 . G5 .', 'F5 . . . D5 . . .', 'Eb5 . . . G5 . . .', 'C6 . . . Bb5 . Ab5 .', 'G5 . F5 . Eb5 . C5 .', 'D5 . . . B4 . . .'])],
      drums: ['. . . . . . . .', 'K . . . . . . .'], dv: 0.35 },
    // Castle approach & battlements: martial G minor, strings, horns and war drums
    castle: { bpm: 120, chords: 'Gm Gm Eb F Gm Eb Cm D', pad: ['pad', 0.03], bass: ['R . R . R . R R', 0.22], arp: ['str', '0 0 1 0 2 0 1 0', 0.09],
      mel: ['horn', 0.1, J(['G4 - - - D5 - - -', 'C5 - Bb4 - A4 - Bb4 -', 'G4 - - - Bb4 - Eb5 -', 'D5 - - - - - C5 -', 'Bb4 - - A4 G4 - D5 -', 'Eb5 - - D5 C5 - Bb4 -', 'C5 - - Bb4 A4 - G4 -', 'F#4 - - - - - - .'])],
      drums: ['K . s . K K s .', 'K . s . K K r .'], dv: 0.55 },
    // The crypts & haunted gallery: B minor, organ, funeral bell, heartbeat
    crypt: { bpm: 64, chords: 'Bm GM Bm Fs EM C Bm Fs', pad: ['organ', 0.05], bass: ['R - - - - - - -', 0.16], echo: 0.25,
      mel: ['choir', 0.07, J(['F#4 - - - - - G4 -', 'B4 - - - A4 - G4 -', 'F#4 - - - D4 - - -', 'C#4 - - - - - . .', 'E4 - - - G4 - B4 -', 'C5 - - - B4 - G4 -', 'F#4 - - - B4 - D5 -', 'C#5 - - - - - . .'])],
      mel2: ['bell', 0.06, J(['. . . . . . . .', '. . . . . . . F#5', '. . . . . . . .', '. . . . . . E5 .', '. . . . . . . .', '. . . . . . . G5', '. . . . . . . .', '. . . . . . F#5 .'])],
      drums: ['B . . . K . K .', 'K . K . . . . .', 'K . K . . . . .', 'K . K . . . . .'], dv: 0.45 },
    // Boss battles: driving E minor, strings, choir, horns, taiko
    boss: { bpm: 152, chords: 'Em Em C D Em Em C B', pad: ['choir', 0.045], bass: ['R R R R R R O O', 0.22], arp: ['str', '0 0 1 0 0 1 2 1', 0.1],
      mel: ['horn', 0.11, J(['E4 - - - B4 - - -', 'C5 - B4 - A4 - G4 -', 'E5 - - - D5 - C5 -', 'D5 - - - A4 - - -', 'E4 - G4 - B4 - E5 -', 'F#5 - E5 - D5 - B4 -', 'C5 - - - E5 - G5 -', 'F#5 - - - D#5 - - -'])],
      drums: ['K . s K K . s .', 'K . s K K s r .'], dv: 0.6 },
    // Emerald Ward (invincible): bright D lydian harp runs
    star: { bpm: 168, chords: 'D EM D EM', pad: ['pad', 0.03], bass: ['R . R . R . O .', 0.2], arp: ['pluck', '0 1 2 3 4 3 2 1', 0.07],
      mel: ['flute', 0.14, J(['A5 - F#5 - D6 - A5 -', 'B5 - G#5 - E6 - B5 -', 'A5 F#5 D6 - E6 - F#6 -', 'G#6 - E6 - B5 - - .'])],
      drums: ['f h f h s h f h'], dv: 0.45 },
    // jingles
    clear: { bpm: 104, once: true, chords: 'Bb C D', pad: ['pad', 0.05], bass: ['R - - - - - - -', 0.2], arp: ['pluck', '0 1 2 3 4 . . .', 0.08],
      mel: ['flute', 0.17, J(['D5 - F5 - Bb5 - A5 G5', 'E5 - G5 - C6 - Bb5 A5', 'A5 - - - - - - -'])], drums: ['. . . . . . . .', '. . . . . . . .', 'K . . . . . . .'], dv: 0.5 },
    world: { bpm: 96, once: true, chords: 'Dm Bb C D', pad: ['choir', 0.05], bass: ['R - - - - - - -', 0.22], arp: ['str', '0 . 0 . 0 0 0 .', 0.08],
      mel: ['horn', 0.13, J(['D5 - - A4 D5 - F5 -', 'F5 - - D5 F5 - Bb5 -', 'A5 - G5 - E5 - C5 -', 'D5 - - - - - - -'])], drums: ['K . . K K . s .', 'K . . K K . s .', 'K . s . K . r .', 'G . . . . . . .'], dv: 0.6 },
    die: { bpm: 72, once: true, chords: 'Dm A Dm', pad: ['pad', 0.04], bass: ['R - - - - - - -', 0.2],
      mel: ['pluck', 0.18, J(['A4 F4 E4 D4 C#4 - - -', 'E4 - - - C#4 - - -', 'D4 - - - - - - -'])], drums: ['G . . . . . . .'], dv: 0.5 },
    over: { bpm: 56, once: true, chords: 'Dm Bb A Dm', pad: ['choir', 0.05], bass: ['R - - - - - - -', 0.18],
      mel: ['flute', 0.15, J(['D4 - A4 - G4 F4 G4 -', 'F4 - E4 - D4 - - -', 'C#4 - E4 - A4 - G4 -', 'D4 - - - - - - -'])], drums: ['. . . . . . . .', '. . . . . . . .', '. . . . . . . .', 'B . . . . . . .'], dv: 0.5 },
  };
  // old names (kept so older saves / calls still play something fitting)
  Object.assign(SONGS, { grass: SONGS.forest, cave: SONGS.grove, desert: SONGS.ruins, snow: SONGS.castle, sky: SONGS.forest });

  function parseLine(str) { // tokens: note, '-' hold, '.' rest  → [{i, f, len}]
    const toks = str.trim().split(/\s+/), ev = [];
    for (let i = 0; i < toks.length; i++) {
      const t = toks[i]; if (t === '.' || t === '-') continue;
      let len = 1; while (i + len < toks.length && toks[i + len] === '-') len++;
      ev.push({ i, len, f: t.split('+').map(freq).filter(Boolean) });
    }
    return { n: toks.length, ev };
  }
  function compile(s) {
    const chords = s.chords.split(' ').map(c => { const [b, tones] = CH[c].split('|'); return { root: freq(b), tones: tones.split(' ').map(freq) }; });
    const bars = chords.length, steps = bars * 8;
    return { s, chords, steps, sp: 60 / s.bpm / 2, mel: s.mel && parseLine(s.mel[2]), mel2: s.mel2 && parseLine(s.mel2[2]),
      bass: s.bass && s.bass[0].split(' '), arp: s.arp && s.arp[1].split(' '), drums: (s.drums || []).map(d => d.split(' ')) };
  }
  function scheduleStep(c, st, t, out) {
    const s = c.s, sp = c.sp, bar = Math.floor(st / 8) % c.chords.length, pos = st % 8, ch = c.chords[bar];
    if (s.pad && pos === 0) for (const f of ch.tones.slice(1, 4)) INST[s.pad[0]](f, t, sp * 8 * 0.98, s.pad[1], out);
    if (c.bass) { const tk = c.bass[pos]; if (tk && tk !== '.' && tk !== '-') { let len = 1; while (pos + len < 8 && c.bass[pos + len] === '-') len++; const f = tk === 'F' ? ch.root * 1.4983 : tk === 'O' ? ch.root * 2 : ch.root; INST.bass(f, t, sp * len, s.bass[1], out); } }
    if (c.arp) { const tk = c.arp[pos]; if (tk && tk !== '.' && tk !== '-') { const f = ch.tones[+tk % ch.tones.length]; INST[s.arp[0]](f, t, sp, s.arp[2], out); } }
    for (const [m, def] of [[c.mel, s.mel], [c.mel2, s.mel2]]) if (m) for (const e of m.ev) if (e.i === st % m.n) for (const f of e.f) INST[def[0]](f, t, sp * e.len * 0.95, def[1], out);
    if (c.drums.length) { const d = c.drums[bar % c.drums.length], tk = d[pos]; if (tk && tk !== '.') for (const k of tk.split('+')) if (DRUM[k]) DRUM[k](t, s.dv || 0.5, out); }
  }

  /* ── playback ── */
  function play(name) {
    if (songName === name && song) return;
    stop(); songName = name;
    if (!ctx || !SONGS[name]) return;
    song = compile(SONGS[name]); echoIn.gain.setTargetAtTime(song.s.echo || 0, ctx.currentTime, 0.3);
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
    while (nextTime < ctx.currentTime + 0.15) {
      if (song.s.once && step >= song.steps) { const n = songName; clearInterval(timer); timer = null; song = null; songName = n + ':done'; return; }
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
    stomp: S(t => { DRUM.f(t, 0.9, sfxBus); noise(t, 0.08, 0.2, 'lowpass', 900); }),
    kick: S(t => { noise(t, 0.09, 0.32, 'bandpass', 1300, 1.2); DRUM.t(t, 0.7, sfxBus); }), // blade hits flesh / armour
    break: S(t => { noise(t, 0.25, 0.4, 'bandpass', 900, 0.8); for (let i = 0; i < 3; i++) noise(t + 0.03 * i, 0.05, 0.25, 'highpass', 2500); DRUM.f(t, 0.6, sfxBus); }),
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
    thud: S(t => { DRUM.K(t, 0.9, sfxBus); }),
    bosshit: S(t => { DRUM.K(t, 0.8, sfxBus); noise(t, 0.15, 0.35, 'bandpass', 1500, 1); INST.bell(freq('E4'), t, 0.4, 0.04, sfxBus); }),
    check: S(t => { notes('bell', ['D5', 'A5'].map(freq), 0.12, 0.8, 0.07, t); notes('pluck', ['D4', 'F4', 'A4', 'D5'].map(freq), 0.06, 0.5, 0.08, t); }),
    select: S(t => INST.pluck(freq('A5'), t, 0.15, 0.1, sfxBus)),
    back: S(t => INST.pluck(freq('D5'), t, 0.15, 0.09, sfxBus)),
    buy: S(t => { INST.bell(1568, t, 0.3, 0.05, sfxBus); INST.bell(2093, t + 0.06, 0.3, 0.045, sfxBus); INST.bell(2637, t + 0.12, 0.4, 0.04, sfxBus); }),
    error: S(t => INST.pluck(freq('D3'), t, 0.1, 0.14, sfxBus)),
    shell: S(t => { noise(t, 0.12, 0.3, 'bandpass', 2600, 3); INST.bell(freq('E6'), t, 0.2, 0.04, sfxBus); }), // shield clang
    pipe: S(t => { whoosh(t, 300, 900, 0.4, 0.2); DRUM.f(t + 0.1, 0.5, sfxBus); }),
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
  function setMusic(on) { musOn = on; if (musBus && ctx) musBus.gain.setValueAtTime(on ? MUS_VOL : 0, ctx.currentTime); }
  return { init, sfx, play, stop, setSfx, setMusic, render, songs: SONGS, _sfx: SFX, get current() { return songName; } };
})();
