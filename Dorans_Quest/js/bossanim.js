'use strict';
/* Doran's Quest: boss puppets. Each boss is cut into parts (tools/build_bossrig.py → BOSS_RIG + assets/bosses.png)
   and posed every frame from its state: breathing, walking, wind-ups, swings, wing-beats, spell-casting, flinches,
   rage and death. Also: boss intros, taunts (speech bubbles) and their lines. */
const BOSSANIM = (() => {
  const KEY = ['warlord', 'wyvern', 'necro'], SCALE = [0.3, 0.27, 0.28], YOFF = [0, 10, 0];
  let white = null;
  const ease = u => 1 - Math.pow(1 - Math.max(0, Math.min(1, u)), 3), clamp01 = u => Math.max(0, Math.min(1, u));

  function whiteSheet() { // hit-flash copy of the parts sheet
    const img = SPR.imgs.bosses; if (!img || !img.width) return null;
    if (!white) { white = document.createElement('canvas'); white.width = img.width; white.height = img.height; const g = white.getContext('2d'); g.drawImage(img, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = '#fff'; g.fillRect(0, 0, img.width, img.height); }
    return white;
  }

  /* ── lines ── */
  const LINES = [
    { intro: 'Turn back, wanderer!', hit: ['Kneel!', 'Too slow!', 'Ha! Again!', 'Is that all?'], half: 'You\'ll pay for that!', rage: 'ENOUGH! I\'ll crush you!', dazed: 'Rrgh... my head...', death: 'Impossible...', epithet: 'Butcher of the Ashen Pass' },
    { intro: 'Who dares climb my roost?', hit: ['Burn!', 'Ashes!', 'Pathetic!'], half: 'Insolent mite!', rage: 'I have burned kingdoms!', dazed: '', death: 'My... roost...', epithet: 'Terror of the Skyward Ruins' },
    { intro: 'Another soul for my collection...', hit: ['Your life is mine!', 'Hehehe...', 'Fall, little hero.'], half: 'Rise, my servants!', rage: 'Death is only the beginning!', dazed: '', death: 'This... is not... the end...', epithet: 'Lord of the Restless Dead' },
  ];

  /* ── poses: per part {r: rotation, x, y, sx, sy}; root is about the feet; wave: per-part ripple ── */
  function poseWarlord(e, f) {
    const P = { root: { r: 0, x: 0, y: 0, sx: 1, sy: 1 }, head: { r: 0 }, axe: { r: 0 }, fist: { r: 0 }, legL: { r: 0, y: 0 }, legR: { r: 0, y: 0 }, cape: { r: 0 }, wave: { cape: [2, 0.06] } };
    const breathe = Math.sin(f * 0.05);
    P.root.sy = 1 + breathe * 0.012; P.head.r = Math.sin(f * 0.03) * 0.04; P.axe.r = breathe * 0.03; P.fist.r = -breathe * 0.03;
    const moving = Math.abs(e.vx) > 0.15 && e.onGround && !['charge', 'stagger', 'dazed'].includes(e.st);
    if (moving || e.st === 'charge') {
      const w = e.wph = (e.wph || 0) + Math.abs(e.vx) * (e.st === 'charge' ? 0.14 : 0.2) * (e.st === 'retreat' ? -1 : 1), s = Math.sin(w);
      P.legL.r = s * 0.24; P.legR.r = -s * 0.24; P.legL.y = -Math.max(0, s) * 3; P.legR.y = -Math.max(0, -s) * 3;
      P.root.y = -Math.abs(s) * 2; P.root.r = s * 0.02; P.fist.r = -s * 0.22; P.axe.r = s * 0.1; P.wave.cape = [4, 0.12];
    }
    if (e.st === 'idle' && e.turnT > 0) P.head.r = -0.22; // looking back over his shoulder
    if (e.st === 'retreat') { P.head.r = -0.12; P.axe.r = 0.25; }
    if (e.st === 'windup') { // rears back, axe overhead, roars
      const u = ease((40 - e.tm) / 22); P.root.r = -0.1 * u; P.axe.r = -1.45 * u; P.fist.r = -0.5 * u; P.head.r = -0.2 * u;
      P.legL.r = 0.16 * u; P.legR.r = -0.14 * u; P.root.x = Math.sin(f * 1.7) * 0.8 * u; P.wave.cape = [3, 0.2];
    }
    if (e.st === 'charge') { P.root.r = 0.16; P.axe.r = -0.6; P.head.r = 0.12; P.fist.r = 0.5; P.wave.cape = [9, 0.3]; P.cape.r = -0.25; }
    if (e.st === 'swing') { // raise... and SLAM
      if (e.tm > 12) { const u = ease((40 - e.tm) / 26); P.axe.r = -1.65 * u; P.root.r = -0.08 * u; P.head.r = -0.1 * u; P.fist.r = -0.3 * u; }
      else { const v = ease((12 - e.tm) / 5); P.axe.r = -1.65 + 2.45 * v; P.root.r = -0.08 + 0.22 * v; P.root.y = 3 * v; P.head.r = 0.14 * v; P.fist.r = 0.3 * v; P.legL.r = 0.18 * v; P.legR.r = -0.2 * v; }
    }
    if (e.st === 'dazed') { P.head.r = Math.sin(f * 0.22) * 0.2; P.root.r = Math.sin(f * 0.11) * 0.06; P.axe.r = 0.55; P.fist.r = 0.45; P.root.y = 2; }
    if (e.st === 'stagger') { const u = e.tm / 22; P.root.r = -0.16 * u; P.head.r = -0.25 * u; P.axe.r = 0.3 * u; P.fist.r = -0.4 * u; }
    if (!e.onGround && !e.dying) { P.legL.r = -0.35; P.legR.r = 0.3; P.legL.y = -4; P.legR.y = -2; P.axe.r = -1.2; P.fist.r = -0.6; P.wave.cape = [6, 0.25]; P.cape.r = 0.2; }
    if (e.anim === 'taunt') { const u = Math.sin(clamp01(e.animT / 70) * Math.PI); P.axe.r = -1.3 * u; P.head.r = -0.25 * u + Math.sin(f * 0.6) * 0.05 * u; P.fist.r = -0.9 * u; P.root.r = -0.06 * u; }
    if (e.anim === 'laugh') { P.head.r = -0.18 + Math.sin(f * 0.9) * 0.06; P.root.y = Math.abs(Math.sin(f * 0.45)) * -1.2; P.fist.r = 0.2; }
    if (e.hurtT > 0) { const u = e.hurtT / 14; P.root.r -= 0.12 * u; P.head.r -= 0.25 * u; }
    if (e.dying) { // falls to a knee, drops the axe, topples
      const a = ease(e.dying / 40), b = ease((e.dying - 45) / 45);
      P.root.y = 7 * a; P.root.r = -0.06 * a + 1.25 * b; P.head.r = 0.35 * a; P.axe.r = 1.3 * a; P.fist.r = 0.8 * a; P.legL.r = -0.35 * a; P.legR.r = 0.4 * a; P.wave.cape = [1, 0.03];
    }
    return P;
  }
  function poseWyvern(e, f) {
    const P = { root: { r: 0, x: 0, y: 0, sx: 1, sy: 1 }, wing: { r: 0, sy: 1 }, head: { r: 0 }, jaw: { r: 0 }, tail: { r: 0 }, legF: { r: 0 }, legB: { r: 0 }, wave: { tail: [2.5, 0.07] } };
    const flying = e.st !== 'ground';
    const beat = flying ? (e.st === 'swoop' ? 0.16 : e.st === 'rise' ? 0.32 : 0.2) : 0.05, w = e.wing = (e.wing || 0) + beat;
    const s = Math.sin(w);
    if (flying) {
      P.wing.r = s * 0.42 - 0.05; P.wing.sy = 0.78 + 0.3 * (s * 0.5 + 0.5); P.root.y = -s * 2.5; // body rises on each downstroke
      P.legF.r = -0.4; P.legB.r = 0.45; P.tail.r = 0.06 + Math.sin(f * 0.05) * 0.06; P.head.r = Math.sin(f * 0.04) * 0.06;
      if (e.st === 'swoop') { P.wing.r = -0.55; P.wing.sy = 0.7; P.root.r = 0.28; P.head.r = 0.18; P.jaw.r = 0.22; P.legF.r = 0.15; P.legB.r = -0.1; P.wave.tail = [5, 0.25]; }
    } else { // landed: wings half-folded, breathing hard, tail lashing
      const br = Math.sin(f * 0.09); P.wing.r = 0.22 + br * 0.04; P.wing.sy = 0.72; P.root.sy = 1 + br * 0.015; P.head.r = 0.08 + br * 0.03; P.jaw.r = 0.1 + Math.max(0, br) * 0.08; P.wave.tail = [4, 0.12];
    }
    if (e.st === 'inhale') { const u = ease((26 - e.tm) / 20); P.head.r = -0.35 * u; P.jaw.r = 0.05; P.root.r = -0.05 * u; P.wing.r = -0.3 * u; }
    if (e.fired > 0) { const u = e.fired / 14; P.head.r = 0.25 * u; P.jaw.r = 0.42 * u; }
    if (e.anim === 'taunt') { const u = Math.sin(clamp01(e.animT / 70) * Math.PI); P.head.r = -0.3 * u; P.jaw.r = 0.45 * u; P.wing.r = -0.55 * u; P.wing.sy = 1.1; }
    if (e.hurtT > 0) { const u = e.hurtT / 14; P.head.r -= 0.3 * u; P.jaw.r += 0.3 * u; P.root.r -= 0.08 * u; }
    if (e.dying) { const a = ease(e.dying / 50); P.wing.r = 0.5 * a; P.wing.sy = 0.6; P.head.r = 0.6 * a; P.jaw.r = 0.35; P.root.r = 0.25 * a; P.root.y = 6 * a; P.tail.r = -0.15 * a; P.wave.tail = [1, 0.03]; }
    return P;
  }
  function poseNecro(e, f) {
    const P = { root: { r: 0, x: 0, y: 0, sx: 1, sy: 1 }, hood: { r: 0 }, armR: { r: 0 }, sleeveL: { r: 0 }, wave: { base: [1.6, 0.07] } };
    P.root.r = Math.sin(f * 0.035) * 0.03; P.hood.r = Math.sin(f * 0.025) * 0.05; P.armR.r = Math.sin(f * 0.04) * 0.08; P.sleeveL.r = -Math.sin(f * 0.04 + 1) * 0.06;
    if (e.st === 'cast') { const u = ease((26 - e.tm) / 18); P.armR.r = -0.75 * u; P.sleeveL.r = 0.5 * u; P.hood.r = -0.12 * u; P.wave.base = [3, 0.15]; }
    if (e.fired > 0) { const u = e.fired / 14; P.armR.r = 0.35 * u; P.hood.r = 0.06 * u; }
    if (e.st === 'blink') { const u = Math.sin(clamp01((30 - e.tm) / 30) * Math.PI); P.root.sx = 1 - 0.6 * u; P.root.sy = 1 + 0.25 * u; P.armR.r = -0.9 * u; P.sleeveL.r = 0.6 * u; }
    if (e.anim === 'laugh' || e.anim === 'taunt') { P.hood.r = -0.15 + Math.sin(f * 0.8) * 0.07; P.armR.r = -0.5; P.sleeveL.r = 0.3; P.root.y = Math.abs(Math.sin(f * 0.4)) * -1.5; }
    if (e.anim === 'summon') { const u = Math.sin(clamp01(e.animT / 60) * Math.PI); P.armR.r = -1 * u; P.sleeveL.r = 0.8 * u; P.hood.r = -0.2 * u; }
    if (e.hurtT > 0) { const u = e.hurtT / 14; P.root.r -= 0.12 * u; P.hood.r -= 0.25 * u; }
    if (e.dying) { const a = ease(e.dying / 70); P.root.sy = 1 - 0.25 * a; P.root.sx = 1 + 0.1 * a; P.hood.r = -0.35 * a + Math.sin(f * 0.9) * 0.1 * a; P.armR.r = -1.1 * a; P.sleeveL.r = 0.9 * a; P.wave.base = [4, 0.3]; }
    return P;
  }
  const POSE = [poseWarlord, poseWyvern, poseNecro];

  /* ── drawing ── */
  function drawPart(ctx, img, part, rig, P, name) {
    const [sx, sy, w, h] = part.src, [ox, oy] = part.off, q = P[name] || {}, [px, py] = part.pivot;
    ctx.save();
    const chain = part.parent ? [part.parent, name] : [name];
    for (const n of chain) { const pt = rig.parts[n], t = P[n] || {}; ctx.translate(pt.pivot[0] + (t.x || 0), pt.pivot[1] + (t.y || 0)); if (t.r) ctx.rotate(t.r); if (t.sx || t.sy) ctx.scale(t.sx || 1, t.sy || 1); ctx.translate(-pt.pivot[0], -pt.pivot[1]); }
    const wv = P.wave && P.wave[name];
    if (wv) { // ripple: strips shifted by a travelling sine, growing away from the pivot
      const [amp, spd] = wv, horiz = name === 'cape' || name === 'base', N = horiz ? h : w, step = 3, ph = (P._f || 0) * spd;
      for (let i = 0; i < N; i += step) {
        const k = horiz ? (name === 'base' ? clamp01((oy + i - rig.h * 0.62) / (rig.h * 0.38)) : clamp01((oy + i - py) / (h))) : clamp01((px - (ox + i)) / w);
        const d = Math.sin(ph - i * 0.09) * amp * k, hh = Math.min(step, N - i);
        if (horiz) ctx.drawImage(img, sx, sy + i, w, hh, ox + d, oy + i, w, hh + 0.4);
        else ctx.drawImage(img, sx + i, sy, hh, h, ox + i, oy + d, hh + 0.4, h);
      }
    } else ctx.drawImage(img, sx, sy, w, h, ox, oy, w, h);
    ctx.restore();
  }
  function draw(ctx, run, e) {
    const img = SPR.imgs.bosses; if (!img || !img.width || typeof BOSS_RIG === 'undefined') return false;
    const k = e.kind, rig = BOSS_RIG[KEY[k]], f = run.frame + (e.seed || 0), P = POSE[k](e, f); P._f = f;
    const sc = SCALE[k], fx = e.x + e.w / 2, fy = e.y + e.h + 2 + YOFF[k];
    const flash = e.inv > 0 ? Math.max(0, (e.inv - 14) / 12) : 0, wimg = flash > 0 ? whiteSheet() : null;
    ctx.save();
    ctx.translate(fx + P.root.x * sc, fy + P.root.y * sc); ctx.scale(sc * e.face, sc); ctx.rotate(P.root.r); ctx.scale(P.root.sx, P.root.sy);
    ctx.translate(-rig.footX, -rig.h);
    if (e.dying) ctx.globalAlpha *= k === 2 ? Math.max(0, 1 - e.dying / 100) : Math.max(0, 1 - Math.max(0, e.dying - 70) / 40);
    if (e.introA != null) ctx.globalAlpha *= e.introA;
    for (const name of rig.order) {
      const part = rig.parts[name]; if (!part) continue;
      drawPart(ctx, img, part, rig, P, name);
      if (wimg) { ctx.save(); ctx.globalAlpha *= flash * 0.55; drawPart(ctx, wimg, part, rig, P, name); ctx.restore(); }
    }
    ctx.restore();
    // eyes / mouth glows that follow the puppet
    const toWorld = (px, py, partName) => { // approximate: root transform only
      const lx = (px - rig.footX) * sc, ly = (py - rig.h) * sc, c = Math.cos(P.root.r), s = Math.sin(P.root.r);
      return [fx + P.root.x * sc + e.face * (lx * c - ly * s), fy + P.root.y * sc + (lx * s + ly * c)];
    };
    const rage = e.max ? 1 - e.hp / e.max : 0;
    if (!e.dying || e.dying < 60) {
      if (k === 0) { const [x, y] = toWorld(160, 28); ART.glow(ctx, x, y, rage > 0.6 ? 6 : 4, '#ff3a1a', rage > 0.6 ? 0.9 : 0.45); }
      if (k === 1) { const [x, y] = toWorld(372, 80); ART.glow(ctx, x, y, 8 + (e.st === 'inhale' ? 10 * (1 - e.tm / 26) : 0), '#ff8a1f', e.st === 'inhale' ? 0.9 : 0.35 + rage * 0.3); }
      if (k === 2) { const [x, y] = toWorld(48, 48); ART.glow(ctx, x - 2, y, 3.5, '#d8a0ff', 0.9); ART.glow(ctx, x + 2, y, 3.5, '#d8a0ff', 0.9); if (e.st === 'cast') { const [hx, hy] = toWorld(82, 40); ART.glow(ctx, hx, hy, 6 + 10 * (1 - e.tm / 26), '#c86bff', 0.8); } }
    }
    return true;
  }

  /* ── speech bubbles ── */
  function drawSay(ctx, run, e) {
    if (!e.say || e.sayT <= 0) return;
    const a = Math.min(1, e.sayT / 15, (120 - e.sayT + 1) / 8);
    ctx.save(); ctx.globalAlpha = Math.max(0, a);
    ctx.font = 'bold 7px Georgia, "Times New Roman", serif'; ctx.textAlign = 'center';
    const tw = ctx.measureText(e.say).width + 10, bx = Math.max(run.cam + tw / 2 + 4, Math.min(e.x + e.w / 2, run.cam + (run.vw || 400) - tw / 2 - 4)), by = e.y - (e.kind === 1 ? 4 : 10);
    ctx.fillStyle = 'rgba(18,10,26,0.88)'; ctx.strokeStyle = ['#d0623a', '#ff9a3a', '#b06bff'][e.kind]; ctx.lineWidth = 1;
    ART.rr(ctx, bx - tw / 2, by - 13, tw, 12, 4); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(bx - 3, by - 1.5); ctx.lineTo(bx + 3, by - 1.5); ctx.lineTo(bx, by + 3); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f4e6d0'; ctx.fillText(e.say, bx, by - 4.5);
    ctx.restore();
  }
  return { draw, drawSay, LINES };
})();
