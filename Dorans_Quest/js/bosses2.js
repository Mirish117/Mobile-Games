'use strict';
/* Doran's Quest: the seven new bosses (worlds 4-10). Kinds 3..9, animated from the frames on your boss sheet.
   Shared pieces: 'fx' hazards (telegraphed eruptions, falling icicles, arcing boulders), white hit-flash per frame,
   entrances, lines, and death sequences. Each boss: SIZE, intro(), act(), draw(). */
const BOSS2 = (() => {
  const TSZ = 16;
  // [w, h] hitbox, sprite key, sprite scale (world units per sheet pixel), colour
  const DEF = {
    3: { key: 'frost', w: 34, h: 44, sc: 0.8, col: '#7fdcff' },
    4: { key: 'venom', w: 54, h: 26, sc: 0.62, col: '#9be23a' },
    5: { key: 'ember', w: 26, h: 42, sc: 0.72, col: '#ff7a1a' },
    6: { key: 'leviathan', w: 46, h: 52, sc: 0.78, col: '#4fd2ff' },
    7: { key: 'iron', w: 40, h: 46, sc: 0.7, col: '#ffb43a' },
    8: { key: 'storm', w: 44, h: 30, sc: 0.62, col: '#7ab8ff' },
    9: { key: 'nightking', w: 26, h: 44, sc: 0.64, col: '#b06bff' },
  };
  const LINES = {
    3: { intro: 'None pass the Glacier.', hit: ['Shatter!', 'Freeze!', 'Brittle little thing...'], half: 'The cold deepens...', rage: 'WINTER ETERNAL!', dazed: '', death: 'The ice... breaks...', epithet: 'Guardian of the Glacier' },
    4: { intro: 'Sssweet little fly...', hit: ['Caught you!', 'Melt!', 'Ssso tender...'], half: 'My children, feed!', rage: 'I will wrap you in silk!', dazed: '', death: 'My... brood...', epithet: 'Queen of the Deepwood' },
    5: { intro: 'Kneel before the flame!', hit: ['Burn!', 'Ash to ash!', 'Feel the heat!'], half: 'The peaks erupt!', rage: 'I AM THE INFERNO!', dazed: '', death: 'The fire... dies...', epithet: 'Lord of the Ashen Peaks' },
    6: { intro: 'The deep claims all.', hit: ['Drown!', 'Sink!', 'Into the dark!'], half: 'The tide rises!', rage: 'I AM THE ABYSS!', dazed: '', death: 'Back... to the depths...', epithet: 'Terror of the Sunken Depths' },
    7: { intro: 'INTRUDER. CRUSH.', hit: ['CRUSHED.', 'TERMINATED.', 'INSIGNIFICANT.'], half: 'FURNACE: OVERDRIVE.', rage: 'MAXIMUM PRESSURE!', dazed: '', death: 'SYSTEM... FAILURE...', epithet: 'Forge Lord of the Deep Mines' },
    8: { intro: 'The sky is my kingdom!', hit: ['Struck down!', 'Thunder!', 'Too slow, groundling!'], half: 'Feel the storm!', rage: 'THE TEMPEST ANSWERS ME!', dazed: '', death: 'The storm... passes...', epithet: 'Lord of Tempest Keep' },
    9: { intro: 'At last... the wanderer comes to die.', hit: ['Join my legion!', 'Your soul is mine!', 'Kneel!'], half: 'Rise, my dead!', rage: 'I AM ETERNAL!', dazed: '', death: 'Nooo... the night... ends...', epithet: 'Sovereign of the Undead' },
  };
  for (const k in LINES) BOSSANIM.LINES[k] = LINES[k];

  /* ── white flash copy of any atlas-2 frame ── */
  const flashCache = {};
  function flashFrame(key, i) {
    const id = key + i; if (flashCache[id]) return flashCache[id];
    const f = SPR.fr(key, i), img = SPR.imgs.sprites2; if (!f || !img || !img.width) return null;
    const c = document.createElement('canvas'); c.width = f[2]; c.height = f[3]; const g = c.getContext('2d');
    g.drawImage(img, f[0], f[1], f[2], f[3], 0, 0, f[2], f[3]); g.globalCompositeOperation = 'source-atop'; g.fillStyle = '#fff'; g.fillRect(0, 0, f[2], f[3]);
    return (flashCache[id] = { c, foot: f[4] });
  }
  function drawSprite(ctx, key, i, x, y, sc, face, opt = {}) {
    const f = SPR.fr(key, i); if (!f) return;
    ctx.save(); ctx.translate(x, y); if (opt.rot) ctx.rotate(opt.rot); ctx.scale(face * sc * (opt.sx || 1), sc * (opt.sy || 1));
    if (opt.alpha != null) ctx.globalAlpha *= opt.alpha;
    ctx.drawImage(SPR.imgs.sprites2, f[0], f[1], f[2], f[3], -f[4], -f[3], f[2], f[3]);
    if (opt.flash > 0) { const w = flashFrame(key, i); if (w) { ctx.globalAlpha *= opt.flash; ctx.drawImage(w.c, -f[4], -f[3]); } }
    ctx.restore();
  }

  /* ── shared hazards ── */
  // eruption: warns (glow on the ground) for `warn` frames, then is dangerous for `hot` frames
  function erupt(run, x, opt) {
    const fy = opt.y != null ? opt.y : 13 * TSZ;
    run.ents.push(Object.assign({ t: 'fx', k: 'erupt', x: x - (opt.w || 14) / 2, y: fy - (opt.h || 28), w: opt.w || 14, h: opt.h || 28, warn: 26, hot: 26, age: 0, act: true, spr: 'icespike', col: '#7fdcff', sfx: 'break' }, opt));
  }
  function updFx(run, e) {
    e.age++;
    if (e.k === 'erupt') {
      if (e.age === e.warn) { if (e.sfx) AUDIO.sfx(e.sfx); run.shake = Math.max(run.shake, 3); for (let i = 0; i < 5; i++) run.parts.push({ k: 'spk', x: e.x + Math.random() * e.w, y: e.y + e.h, vx: (Math.random() - 0.5) * 2, vy: -1 - Math.random() * 2.5, life: 20, col: e.col }); }
      e.hotNow = e.age >= e.warn && e.age < e.warn + e.hot;
      if (e.age >= e.warn + e.hot + 8) e.dead = true;
    } else if (e.k === 'boulder') { // arcing chunk that shatters into shards where it lands
      e.vy += 0.16; e.x += e.vx; e.y += e.vy; e.rot = (e.rot || 0) + e.vx * 0.08; e.hotNow = true;
      if (e.y + e.h >= 13 * TSZ || isSolid(run.tile(Math.floor((e.x + e.w / 2) / TSZ), Math.floor((e.y + e.h) / TSZ)))) {
        e.dead = true; AUDIO.sfx('break'); run.shake = Math.max(run.shake, 4);
        for (const s of [-1, 1]) run.ents.push({ t: 'efire', kind: 'orb', x: e.x + e.w / 2 - 3, y: e.y + e.h - 8, w: 6, h: 6, vx: 1.6 * s, vy: -1.6, g: 0.12, life: 60, act: true, tint: e.col });
        for (let i = 0; i < 10; i++) run.parts.push({ k: 'spk', x: e.x + e.w / 2, y: e.y + e.h, vx: (Math.random() - 0.5) * 3, vy: -Math.random() * 3, life: 22, col: e.col });
      }
    } else if (e.k === 'icicle') { // shadow on the floor, then a falling icicle
      if (e.age < e.warn) { e.hotNow = false; return; }
      e.vy = (e.vy || 0) + 0.3; e.y += e.vy; e.hotNow = true;
      if (e.y + e.h >= 13 * TSZ) { e.dead = true; AUDIO.sfx('break'); for (let i = 0; i < 7; i++) run.parts.push({ k: 'spk', x: e.x + e.w / 2, y: 13 * TSZ - 2, vx: (Math.random() - 0.5) * 3, vy: -Math.random() * 2.5, life: 18, col: '#bff0ff' }); }
    }
  }
  function drawFx(run, ctx, e) {
    const f = run.frame;
    if (e.k === 'erupt') {
      const gx = e.x + e.w / 2, gy = e.y + e.h;
      if (e.age < e.warn) { // pulsing crack on the ground
        const u = e.age / e.warn; ART.glow(ctx, gx, gy - 2, 8 + 10 * u, e.col, 0.35 + 0.4 * u * (0.6 + 0.4 * Math.sin(f * 0.6)));
        ctx.fillStyle = e.col; ctx.globalAlpha = 0.5 + 0.5 * u; ctx.fillRect(gx - e.w / 2 * u, gy - 1.2, e.w * u, 1.2); ctx.globalAlpha = 1;
      } else {
        const t = e.age - e.warn, grow = Math.min(1, t / 5), fade = t > e.hot ? Math.max(0, 1 - (t - e.hot) / 8) : 1;
        const fr = SPR.fr(e.spr, 0); if (fr) { const sc = (e.h + 6) / fr[3]; drawSprite(ctx, e.spr, 0, gx, gy + 1, sc, e.flip || 1, { sy: grow, alpha: fade }); }
        ART.glow(ctx, gx, gy - e.h * 0.4, e.w * 1.2, e.col, 0.3 * fade);
      }
    } else if (e.k === 'boulder') {
      if (e.tx != null) { ctx.fillStyle = `rgba(160,230,255,${0.35 + 0.25 * Math.sin(f * 0.5)})`; ART.blob(ctx, e.tx, 13 * TSZ - 1, 9, 2); ctx.fill(); }
      ART.glow(ctx, e.x + e.w / 2, e.y + e.h / 2, e.w, e.col, 0.35);
      const fr = SPR.fr(e.spr, 0); if (fr) { const sc = e.h / fr[3] * 1.3; ctx.save(); ctx.translate(e.x + e.w / 2, e.y + e.h / 2); ctx.rotate(e.rot || 0); ctx.translate(-(e.x + e.w / 2), -(e.y + e.h / 2)); drawSprite(ctx, e.spr, 0, e.x + e.w / 2, e.y + e.h + 2, sc, 1); ctx.restore(); }
    } else if (e.k === 'icicle') {
      if (e.age < e.warn) { const u = e.age / e.warn; ctx.fillStyle = `rgba(160,230,255,${0.2 + 0.4 * u})`; ART.blob(ctx, e.x + e.w / 2, 13 * TSZ - 1, e.w * 0.7 * u + 2, 1.6); ctx.fill(); }
      else { ctx.fillStyle = '#d8f6ff'; ctx.strokeStyle = '#7fc8ef'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(e.x + e.w, e.y); ctx.lineTo(e.x + e.w / 2, e.y + e.h); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    }
  }

  /* ── entrances ── */
  function intro(run, e, t) {
    const d = DEF[e.kind];
    if (e.kind === 3) { // crashes down from above in a burst of ice
      if (t === 1) { e.y = -60; e.vy = 0; }
      if (!e.onGround) { e.vy += 0.35; e.y += e.vy; if (e.y >= 13 * TSZ - e.h) { e.y = 13 * TSZ - e.h; e.onGround = true; run.shake = 14; AUDIO.sfx('thud'); run.dust(e.x + e.w / 2, e.y + e.h, 16); for (let i = -2; i <= 2; i++) if (i) erupt(run, e.x + e.w / 2 + i * 22, { warn: 2, hot: 18, spr: 'icespike', col: d.col, h: 22, sfx: null, harmless: true }); } }
      else if (t > 60 && t < 120) { e.pose = 3; e.squash = Math.sin((t - 60) / 60 * Math.PI) * 0.06; if (t === 75) AUDIO.sfx('roar'); }
    }
  }

  /* ── behaviours ── */
  function act(run, e, dir, rage) {
    const p = run.player, d = DEF[e.kind], cx = e.x + e.w / 2;
    if (e.kind === 3) { // FROST COLOSSUS: lumbers after you, stomps ice spikes along the ground, hurls ice boulders; icicles rain in rage
      run.gravity(e, 0.35, 7);
      if (e.st === 'idle' || e.st === 'walk') {
        e.st = 'walk'; e.face = dir; e.vx = dir * (0.55 + rage * 0.35);
        const ph = e.wph = (e.wph || 0) + Math.abs(e.vx) * 0.09; e.pose = Math.floor(ph) % 3;
        if (Math.floor(ph) !== Math.floor(ph - Math.abs(e.vx) * 0.09) && e.pose === 0) { run.shake = Math.max(run.shake, 2); AUDIO.sfx('bump'); run.dust(cx + e.face * 8, e.y + e.h, 3); }
        if (--e.tm <= 0) {
          const far = Math.abs(p.x - e.x) > 140, r = (e.ph * 7) % 10;
          if (far || r < 4) { e.st = 'throw'; e.tm = 30; }
          else { e.st = 'stomp'; e.tm = 34; }
          e.vx = 0;
        }
      } else if (e.st === 'stomp') { // raises a foot... and slams: a line of ice spikes runs toward you
        e.vx = 0; e.pose = 3; e.lift = e.tm > 10 ? (34 - e.tm) / 24 : 0;
        if (e.tm === 10) { run.shake = 10; AUDIO.sfx('thud'); run.dust(cx, e.y + e.h, 10); const n = rage > 0.5 ? 6 : 4; for (let i = 0; i < n; i++) erupt(run, cx + e.face * (28 + i * 24), { warn: 10 + i * 7, hot: 24, spr: 'icespike', col: d.col, w: 16, h: 26 }); }
        if (--e.tm <= 0) { e.st = 'rest'; e.tm = 50; }
      } else if (e.st === 'throw') { // rips up an ice boulder and hurls it in an arc
        e.vx = 0; e.pose = e.tm > 12 ? 2 : 3; e.lift = e.tm > 12 ? 0.4 : 0;
        if (e.tm === 12) { const tx = p.x + p.w / 2, dx = tx - cx, t = 46, vx = dx / t; run.ents.push({ t: 'fx', k: 'boulder', x: cx - 7, y: e.y - 6, w: 14, h: 14, vx, vy: -0.16 * t / 2, act: true, age: 0, spr: 'icecrystal', col: d.col, tx }); AUDIO.sfx('spit'); }
        if (--e.tm <= 0) { e.st = 'rest'; e.tm = rage > 0.5 ? 30 : 45; }
      } else if (e.st === 'rest') { e.vx *= 0.8; e.pose = 0; if (--e.tm <= 0) { e.st = 'walk'; e.tm = 70 - rage * 30; } }
      if (rage > 0.6 && e.ph % 70 === 0) { // icicles drop near Doran
        for (let i = 0; i < 2; i++) { const x = p.x + p.w / 2 + (Math.random() - 0.5) * 70; run.ents.push({ t: 'fx', k: 'icicle', x: x - 4, y: 2 * TSZ, w: 8, h: 18, warn: 40, age: 0, act: true }); }
      }
      run.moveY(e, false); if (run.moveX(e)) e.vx = 0;
      const ax = run.arena * TSZ; e.x = Math.max(ax, Math.min((run.w * TSZ) - e.w, e.x));
    }
  }

  /* ── reactions & death ── */
  function onHit(run, e) { e.squash = 0.08; }
  function dying(run, e) {
    const d = DEF[e.kind], cx = e.x + e.w / 2;
    if (e.dying % 4 === 0) run.parts.push({ k: 'spk', x: e.x + Math.random() * e.w, y: e.y + Math.random() * e.h, vx: (Math.random() - 0.5) * 2, vy: -Math.random() * 2, life: 26, col: d.col });
    if (e.kind === 3 && e.dying === 60) { run.shake = 14; AUDIO.sfx('break'); for (let i = 0; i < 24; i++) run.parts.push({ k: 'spk', x: e.x + Math.random() * e.w, y: e.y + Math.random() * e.h, vx: (Math.random() - 0.5) * 5, vy: -Math.random() * 4, life: 40, col: i % 2 ? '#d8f6ff' : d.col }); }
    if (e.dying % 16 === 0) run.parts.push({ k: 'boom', x: e.x + Math.random() * e.w, y: e.y + Math.random() * e.h, life: 20 });
  }

  /* ── drawing ── */
  function draw(run, ctx, e) {
    const d = DEF[e.kind], f = run.frame;
    if (!SPR.imgs.sprites2 || !SPR.imgs.sprites2.width) return false;
    if (e.squash > 0) e.squash *= 0.85;
    const breathe = Math.sin(f * 0.06) * 0.015, lift = (e.lift || 0) * 4;
    const sx = 1 + (e.squash || 0), sy = 1 - (e.squash || 0) + breathe;
    const flash = e.inv > 0 ? Math.max(0, (e.inv - 14) / 12) * 0.7 : 0;
    let alpha = 1, rot = 0, pose = e.pose || 0;
    if (e.dying) {
      if (e.kind === 3) { alpha = e.dying < 60 ? 1 : Math.max(0, 1 - (e.dying - 60) / 20); rot = Math.sin(e.dying * 0.8) * 0.03 * Math.min(1, e.dying / 30); pose = 3; }
      else alpha = Math.max(0, 1 - e.dying / 110);
    }
    if (e.introA != null) alpha *= e.introA;
    if (e.st === 'stomp' && e.tm > 10) ART.glow(ctx, e.x + e.w / 2, e.y + e.h * 0.4, 40, d.col, 0.25 + 0.2 * Math.sin(f * 0.4));
    drawSprite(ctx, d.key, pose, e.x + e.w / 2, e.y + e.h + 2 - lift, d.sc, e.face, { sx, sy, alpha, rot, flash });
    if (e.kind === 3 && !e.dying) ART.glow(ctx, e.x + e.w / 2 + e.face * 9, e.y + 12 - lift, 4, '#bff6ff', 0.7 + 0.3 * Math.sin(f * 0.2)); // glowing eyes
    BOSSANIM.drawSay(ctx, run, e);
    return true;
  }
  return { DEF, LINES, intro, act, onHit, dying, draw, updFx, drawFx, erupt };
})();
