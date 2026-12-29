'use strict';
/* Doran's Quest: art cut from the Doran concept sheets (assets/sprites.png + background images).
   Positions in world units (1 tile = 16). Sprite frames: ATLAS[key][i] = [x, y, w, h, footX]. */
const DK = 28 / 89; // world units per sheet pixel (Doran's idle frame = 28 units tall)

const WORLD_STYLE = {
  glacier: { bg: 'bg_glacier', tint: null, top: ['f_top', 'f_top2'], fill: 'f_fill', fillY: 0, plat: 'f_plat', semi: 'f_plat', spike: 'metalspikes', block: 'crate', blockAlt: 'barrel', mover: 'f_plat', faller: 'f_plat', hazard: ['#3fb6e8', '#d6f6ff', '#1f6fa8'], amb: 'snow', music: 'glacier', dark: 0, foeTint: 'rgba(150,215,255,0.35)' },
  glacierdeep: { bg: 'bg_glacier', tint: 'rgba(6,14,34,0.55)', top: ['f_top2'], fill: 'f_fill', fillY: 0, plat: 'f_plat', semi: 'f_plat', spike: 'metalspikes', block: 'crate', blockAlt: 'barrel', mover: 'f_plat', faller: 'f_plat', hazard: ['#3fb6e8', '#d6f6ff', '#1f6fa8'], amb: 'snow', music: 'glacier', dark: 1, ceil: true, foeTint: 'rgba(150,215,255,0.35)' },
  forest:  { bg: 'bg_forest', tint: null, top: ['t_grass', 't_grass2'], fill: 'r_dirt', fillY: 0.5, plat: 't_stone', semi: 'beam', spike: 'woodspikes', block: 'crate', blockAlt: 'barrel', mover: 'p_islandsm', faller: 'p_hang', hazard: ['#3f9fe0', '#9fdcff', '#2a6fb4'], amb: 'pollen', rays: true, music: 'forest', dark: 0 },
  grove:   { bg: 'bg_forest', tint: 'rgba(8,14,30,0.55)', top: ['r_mossstone'], fill: 'r_brick', fillY: 0, plat: 't_mossstone', semi: 'beam', spike: 'metalspikes', block: 'crate', blockAlt: 'barrel', mover: 'p_stonefloat', faller: 'p_hang', hazard: ['#4c8a3a', '#9be06a', '#2f5a24'], amb: 'fireflies', music: 'grove', dark: 1, ceil: true },
  ruins:   { bg: 'bg_ruins', tint: null, top: ['r_mossstone', 'r_vinestone'], fill: 'r_brick', fillY: 0, plat: 't_carved', semi: 'beam', spike: 'spikes2', block: 'crate2', blockAlt: 'barrel2', mover: 'plat2', faller: 'p_hang', hazard: ['#3f88c8', '#a8d8ff', '#24578f'], amb: 'dust', music: 'ruins', dark: 0 },
  halls:   { bg: 'bg_ruins', tint: 'rgba(10,6,20,0.6)', top: ['r_stonevine'], fill: 'r_brick', fillY: 0, plat: 't_carved', semi: 'beam', spike: 'spikes2', block: 'crate2', blockAlt: 'barrel2', mover: 'plat1', faller: 'p_hang', hazard: ['#4c8a3a', '#9be06a', '#2f5a24'], amb: 'embers', music: 'halls', dark: 1, ceil: true },
  castle:  { bg: 'bg_castle', tint: null, top: ['t_stone'], fill: 'r_brick', fillY: 0, plat: 't_carved', semi: 'beam', spike: 'metalspikes', block: 'crate2', blockAlt: 'barrel2', mover: 'plat1', faller: 'p_hang', hazard: ['#ff6a1f', '#ffd447', '#c2300f'], amb: 'embers', music: 'castle', dark: 0 },
  crypt:   { bg: 'bg_castle', tint: 'rgba(6,4,16,0.62)', top: ['t_stone'], fill: 'r_brick', fillY: 0, plat: 't_carved', semi: 'beam', spike: 'metalspikes', block: 'crate2', blockAlt: 'barrel2', mover: 'plat1', faller: 'p_hang', hazard: ['#ff6a1f', '#ffd447', '#c2300f'], amb: 'embers', music: 'crypt', dark: 1, ceil: true },
};

const SPR = (() => {
  const imgs = {}; let ready = false;
  function load(done) {
    const list = ['sprites.png', 'sprites2.png', 'bosses.png', 'bg_forest.jpg', 'bg_ruins.jpg', 'bg_castle.jpg', 'bg_glacier.jpg', 'scene_glacier.jpg', 'scene_forest.jpg', 'scene_ruins.jpg', 'hero.jpg', 'portrait.jpg'];
    let n = list.length;
    list.forEach((f) => { const im = new Image(); im.onload = im.onerror = () => { if (--n === 0) { ready = true; done && done(); } }; im.src = 'assets/' + f; imgs[f.split('.')[0]] = im; });
  }
  const sheetOf = f => f[5] === 1 ? imgs.sprites2 : imgs.sprites; // atlas 2 (new bosses / worlds) lives in sprites2.png
  const fr = (key, i) => { const a = ATLAS[key]; if (!a) return null; return a[Math.min(a.length - 1, Math.max(0, i | 0))]; };
  /* draw a frame with its feet at (x, y); scale = world units per sheet pixel; face = 1 (as drawn) or -1 (mirrored) */
  function draw(ctx, key, i, x, y, scale, face, alpha) {
    const f = fr(key, i); if (!f) return;
    const [sx, sy, w, h, foot] = f, s = scale || DK;
    ctx.save();
    if (alpha != null) ctx.globalAlpha *= alpha;
    ctx.translate(x, y); if (face < 0) ctx.scale(-1, 1);
    ctx.drawImage(sheetOf(f), sx, sy, w, h, -foot * s, -h * s, w * s, h * s);
    ctx.restore();
  }
  /* draw frame into a box (world units) */
  function box(ctx, key, i, x, y, w, h, sub) {
    const f = fr(key, i); if (!f) return;
    let [sx, sy, fw, fh] = f;
    if (sub) { sx += fw * sub[0]; sy += fh * sub[1]; fw *= sub[2]; fh *= sub[3]; }
    ctx.drawImage(sheetOf(f), sx, sy, fw, fh, x, y, w, h);
  }
  /* draw a frame recoloured to `col` (cached per colour) into a box */
  const tintCache = {};
  function tinted(ctx, key, col, x, y, w, h) {
    const k = key + col; let c = tintCache[k];
    if (!c) {
      const f = fr(key, 0); if (!f) return;
      c = document.createElement('canvas'); c.width = f[2]; c.height = f[3]; const g = c.getContext('2d');
      g.drawImage(sheetOf(f), f[0], f[1], f[2], f[3], 0, 0, f[2], f[3]);
      g.globalCompositeOperation = 'source-atop'; g.globalAlpha = 0.72; g.fillStyle = col; g.fillRect(0, 0, f[2], f[3]);
      tintCache[k] = c;
    }
    ctx.drawImage(c, x, y, w, h);
  }
  /* draw a frame washed with a colour (e.g. icy enemies in the glacier); cached per frame+colour */
  const washCache = {};
  function drawTint(ctx, key, i, x, y, scale, face, col, alpha) {
    const f = fr(key, i); if (!f) return; const id = key + '|' + (i | 0) + '|' + col; let c = washCache[id];
    if (!c) { c = document.createElement('canvas'); c.width = f[2]; c.height = f[3]; const g = c.getContext('2d'); g.drawImage(sheetOf(f), f[0], f[1], f[2], f[3], 0, 0, f[2], f[3]); g.globalCompositeOperation = 'source-atop'; g.fillStyle = col; g.fillRect(0, 0, f[2], f[3]); washCache[id] = c; }
    const s = scale || DK; ctx.save(); if (alpha != null) ctx.globalAlpha *= alpha; ctx.translate(x, y); if (face < 0) ctx.scale(-1, 1); ctx.drawImage(c, -f[4] * s, -f[3] * s, f[2] * s, f[3] * s); ctx.restore();
  }
  const size = (key, i) => { const f = fr(key, i); return f ? [f[2], f[3]] : [0, 0]; };
  function icon(key, i, px, sub) {
    const c = document.createElement('canvas'); c.width = c.height = px; const x = c.getContext('2d');
    const [w, h] = size(key, i); const s = Math.min(px / w, px / h) * 0.92;
    x.imageSmoothingQuality = 'high';
    const f = fr(key, i); x.drawImage(sheetOf(f), f[0], f[1], w, h, (px - w * s) / 2, (px - h * s) / 2, w * s, h * s);
    return c.toDataURL();
  }

  /* terrain tile sprite cached at screen scale */
  function terrain(style, ch, mask, depth, v) {
    const st = WORLD_STYLE[style];
    const top = !!(mask & 1), R = !!(mask & 2), B = !!(mask & 4), L = !!(mask & 8);
    const slope = ch === '/' || ch === '\\';
    const key = `st|${style}|${ch}|${mask}|${depth}|${v}`;
    const P = 6;
    return ART.sprite(key, 16 + P * 2, 16 + P * 2, P, P, (x) => {
      if (ch === '\\') { x.translate(16, 0); x.scale(-1, 1); }
      const rTL = slope ? 0 : (top && L ? 5 : 0), rTR = slope ? 0 : (top && R ? 5 : 0), rBR = B && R ? 4 : 0, rBL = B && L ? 4 : 0;
      const x0 = L && !slope ? 0 : -0.6, x1 = R ? 16 : 16.6, y0 = top ? -4 : -0.6, y1 = B ? 16 : 16.6;
      x.beginPath();
      if (slope) { x.moveTo(-0.6, 16.6); x.lineTo(-0.6, 13); x.lineTo(16, -4); x.lineTo(16.6, -4); x.lineTo(16.6, 16.6); x.closePath(); }
      else {
        x.moveTo(x0 + rTL, y0); x.lineTo(x1 - rTR, y0); x.quadraticCurveTo(x1, y0, x1, y0 + rTR); x.lineTo(x1, y1 - rBR); x.quadraticCurveTo(x1, y1, x1 - rBR, y1);
        x.lineTo(x0 + rBL, y1); x.quadraticCurveTo(x0, y1, x0, y1 - rBL); x.lineTo(x0, y0 + rTL); x.quadraticCurveTo(x0, y0, x0 + rTL, y0); x.closePath();
      }
      x.save(); x.clip();
      const flip = v % 2 === 1;
      x.save(); if (flip) { x.translate(16, 0); x.scale(-1, 1); }
      box(x, st.fill, 0, -0.6, -0.6, 17.2, 17.2, [0, st.fillY, 1, 1 - st.fillY]);
      x.restore();
      const shadeA = Math.min(0.55, depth * 0.14);
      if (shadeA > 0) { x.fillStyle = `rgba(10,6,16,${shadeA})`; x.fillRect(-1, -1, 18, 18); }
      if (top) {
        x.save();
        if (slope) x.transform(1, -1, 0, 1, 0, 16);
        const tk = st.top[v % st.top.length];
        box(x, tk, 0, -0.6, -4, 17.2, 17.2 * 0.62, [0, 0, 1, 0.62]);
        x.restore();
      }
      const edge = (a, b, c2, d2, al) => { const g = x.createLinearGradient(a, b, c2, d2); g.addColorStop(0, `rgba(0,0,0,${al})`); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(-2, -5, 20, 23); };
      if (L && !slope) edge(0, 0, 4, 0, 0.45); if (R) edge(16, 0, 12, 0, 0.45); if (B) edge(0, 16, 0, 10, 0.5);
      x.restore();
    });
  }
  const BLOCK_KEY = (st, c) => ({ '?': st.block, X: st.block, B: 'crate', $: st.blockAlt, S: st.blockAlt, L: 'crate', M: 'chest', W: 'chest', O: 'chestopen', '=': st.plat, '^': st.spike, T: 'vines' })[c];
  function block(ctx, style, c, X, Y, f) {
    const st = WORLD_STYLE[style];
    if (c === '-') { box(ctx, st.semi, 0, X - 0.5, Y - 1, 17, 8, [0.12, 0, 0.76, 0.3]); return; }
    if (c === 'T') { ctx.fillStyle = '#4a3220'; ctx.fillRect(X + 5, Y - 0.5, 6, 17); ctx.fillStyle = 'rgba(255,220,160,0.12)'; ctx.fillRect(X + 6, Y, 1.5, 16); return; }
    const k = BLOCK_KEY(st, c); if (!k) return;
    if (c === '^') { box(ctx, k, 0, X - 0.5, Y + 2, 17, 14); return; }
    if (c === 'M' || c === 'W' || c === 'O') { box(ctx, k, 0, X - 1.5, Y - (c === 'O' ? 3 : 0), 19, c === 'O' ? 19 : 16); if (c !== 'O') ART.glow(ctx, X + 8, Y + 8, 13, '#ffd77a', 0.2 + 0.08 * Math.sin(f * 0.08 + X)); return; }
    box(ctx, k, 0, X - 0.3, Y - 0.3, 16.6, 16.6);
    if (c === 'X') { ctx.fillStyle = 'rgba(15,8,20,0.5)'; ctx.fillRect(X, Y, 16, 16); }
    if (c === '?') ART.glow(ctx, X + 8, Y + 8, 11, '#ffd77a', 0.12 + 0.07 * Math.sin(f * 0.08 + X));
  }
  function background(ctx, style, cam, camY, VW, VH, t) {
    const st = WORLD_STYLE[style], im = imgs[st.bg];
    ctx.fillStyle = '#0d0a18'; ctx.fillRect(0, 0, VW, VH);
    if (im && im.width) {
      const h = VH * 1.18, w = im.width * h / im.height, off = ((cam * 0.18) % (w * 2) + w * 2) % (w * 2);
      const maxC = Math.max(1, ROWS * 16 - VH), y = -VH * 0.06 - Math.min(1, camY / maxC) * (h - VH * 1.02); // tall levels: parallax across the full height
      ctx.imageSmoothingEnabled = true;
      for (let k = -1; k < VW / w + 2; k++) {
        const x = k * w - off, mirror = ((k % 2) + 2) % 2 === 1;
        ctx.save(); ctx.translate(x + (mirror ? w : 0), y); if (mirror) ctx.scale(-1, 1); ctx.drawImage(im, 0, 0, w, h); ctx.restore();
      }
    }
    if (st.tint) { ctx.fillStyle = st.tint; ctx.fillRect(0, 0, VW, VH); }
    const g = ctx.createLinearGradient(0, VH * 0.45, 0, VH); g.addColorStop(0, 'rgba(10,8,24,0)'); g.addColorStop(1, 'rgba(10,8,24,0.35)'); ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
    if (st.rays) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 4; i++) {
        const x0 = VW * (0.2 + i * 0.2) + Math.sin(t * 0.004 + i) * 14, a = 0.05 + 0.03 * Math.sin(t * 0.01 + i * 2);
        const gg = ctx.createLinearGradient(0, 0, 0, VH); gg.addColorStop(0, `rgba(255,245,200,${a})`); gg.addColorStop(1, 'rgba(255,245,200,0)');
        ctx.fillStyle = gg; ctx.beginPath(); ctx.moveTo(x0, -5); ctx.lineTo(x0 + 24, -5); ctx.lineTo(x0 + 70, VH); ctx.lineTo(x0 + 20, VH); ctx.fill();
      }
      ctx.restore();
    }
  }
  return { load, get ready() { return ready; }, imgs, fr, draw, drawTint, box, tinted, size, icon, terrain, block, background, BLOCK_KEY };
})();
