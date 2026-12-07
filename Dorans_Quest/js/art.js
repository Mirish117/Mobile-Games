'use strict';
/* Doran's Quest: HD vector art. Everything is drawn with canvas paths in world units (1 tile = 16 units)
   and cached at the screen's real resolution, so it stays sharp on any phone. */

const hash1 = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const hash2 = (x, y) => hash1(x * 57.31 + y * 131.97 + 7.7);
const vnoise = (x) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return hash1(i) * (1 - u) + hash1(i + 1) * u; };
const clamp01 = (v) => v < 0 ? 0 : v > 1 ? 1 : v;
function rgb(h) { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
function mix(a, b, t) { const A = rgb(a), B = rgb(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); }
function rgba(h, a) { const [r, g, b] = rgb(h); return `rgba(${r},${g},${b},${a})`; }
const shade = (h, f) => f >= 0 ? mix(h, '#ffffff', f) : mix(h, '#000000', -f);

/* ── biomes ── */
const SOIL = { terrain: 'soil', cap: 'grass' };
const THEMES = {
  meadow: { sky: ['#5aa9ee', '#a7d9ff', '#fff0cc'], sun: [0.78, 0.2, '#fff6d4'], rays: true,
    layers: [{ k: 'clouds', f: 0.04, y: 46 }, { k: 'mountains', f: 0.07, y: 150, h: 80, c: '#9dc0e3', snow: '#eef6ff', seed: 1 },
      { k: 'hills', f: 0.16, y: 172, h: 40, c: '#97cf8c', tree: '#7dbb7c', seed: 2, prop: 'windmill' }, { k: 'hills', f: 0.32, y: 198, h: 38, c: '#5fb15c', tree: '#4a9a4e', seed: 3 }],
    t: { body: 'soil', cap: 'grass', soil: ['#b8794a', '#955a32', '#734125', '#56301b', '#43251a'], cap3: ['#3c9637', '#5cc24a', '#9be66d'], peb: '#dcaa77' },
    block: 'crate', plat: 'mossstone', semi: 'bridge', spike: 'thorn', hazard: 'water', spring: 'mushroom', mover: 'raft', deco: ['tuft', 'tuft', 'flower', 'flower', 'bush', 'rock'], big: 'tree', amb: 'pollen', music: 'grass', enemy: 0 },
  forest: { sky: ['#6fbfe0', '#bfe8d2', '#f4f1c4'], sun: [0.3, 0.12, '#fffbe0'], rays: true,
    layers: [{ k: 'trunks', f: 0.12, c: '#7fae8a', leaf: '#9cc79c', seed: 4 }, { k: 'trunks', f: 0.28, c: '#557f5a', leaf: '#6c9e64', seed: 5 }, { k: 'canopy', f: 0.4, c: '#3f7a44' }],
    t: { body: 'soil', cap: 'grass', soil: ['#a56d42', '#85532f', '#673d24', '#4f2d1b', '#3e2318'], cap3: ['#2f8a3a', '#52b84a', '#93e06a'], peb: '#cf9c6c' },
    block: 'crate', plat: 'mossstone', semi: 'branch', spike: 'thorn', hazard: 'water', spring: 'mushroom', mover: 'raft', deco: ['tuft', 'flower', 'bush'], big: 'tree', amb: 'leaves', music: 'sky', enemy: 0 },
  grotto: { sky: ['#0f0c1d', '#1d1736', '#2b2150'], dark: true,
    layers: [{ k: 'cave', f: 0.12, c: '#2a2245', seed: 6 }, { k: 'crystals', f: 0.2, c: '#6be3ff', c2: '#c38bff', seed: 7 }, { k: 'cave', f: 0.3, c: '#211b38', seed: 8 }],
    t: { body: 'rock', cap: 'moss', soil: ['#5e5577', '#4b4463', '#3b354f', '#2e2940', '#241f33'], cap3: ['#2e6d52', '#46a06a', '#86e0a0'], peb: '#7d74a0' },
    block: 'crate', plat: 'rockstone', semi: 'shelf', spike: 'crystal', hazard: 'bog', spring: 'glowshroom', mover: 'raft', deco: ['glowshroom', 'crystal', 'tuft', 'rock'], big: 'bigshroom', amb: 'spores', music: 'cave', enemy: 0 },
  bogcastle: { sky: ['#0b130f', '#14231a', '#1f3426'], dark: true,
    layers: [{ k: 'castle', f: 0.1, c: '#1c2c22', win: '#9ef0a0', seed: 9 }, { k: 'fog', f: 0.2, c: '#5f9a6a' }, { k: 'castle', f: 0.25, c: '#15221a', win: '#c6ff8a', seed: 10 }],
    t: { body: 'brick', cap: 'moss', soil: ['#5c6462', '#4b5250', '#3d4341', '#323735', '#292d2b'], cap3: ['#2f5e3a', '#4c8f4f', '#8cd07a'], peb: '#6f7875' },
    block: 'stonecrate', plat: 'castle', semi: 'grate', spike: 'iron', hazard: 'bog', spring: 'pad', mover: 'chain', deco: ['moss', 'candle'], big: null, amb: 'fireflies', music: 'castle', enemy: 0 },
  dunes: { sky: ['#ff9a52', '#ffc685', '#ffeec6'], sun: [0.72, 0.3, '#fff4cf', 1.5], haze: true,
    layers: [{ k: 'pyramids', f: 0.06, y: 168, c: '#e9a46c', c2: '#d98f5a', seed: 11 }, { k: 'dunes', f: 0.15, y: 185, h: 30, c: '#f0b976', hi: '#ffd59a', seed: 12, prop: 'palm' }, { k: 'dunes', f: 0.3, y: 206, h: 26, c: '#e2a35f', hi: '#f6c483', seed: 13 }],
    t: { body: 'sandstone', cap: 'sand', soil: ['#e2a868', '#cd8f50', '#b5763e', '#985f30', '#7d4b26'], cap3: ['#e5b46a', '#f6d491', '#fff1c4'], peb: '#f1c78e' },
    block: 'sandblock', plat: 'carved', semi: 'scaffold', spike: 'cactus', hazard: 'quicksand', spring: 'drum', mover: 'carpet', deco: ['drygrass', 'rock', 'cactus', 'drygrass'], big: 'palm', amb: 'dust', music: 'desert', enemy: 1 },
  temple: { sky: ['#1c120b', '#2d1d12', '#3e2918'], dark: true,
    layers: [{ k: 'glyphwall', f: 0.1, c: '#3b2717', c2: '#4c3320', seed: 14 }, { k: 'pillars', f: 0.22, c: '#4a311c', c2: '#5e4026', torch: true, seed: 15 }],
    t: { body: 'sandstone', cap: 'sand', soil: ['#c48d55', '#a87443', '#8c5d35', '#734b2a', '#5d3c22'], cap3: ['#c99a5a', '#e0b877', '#f4d69c'], peb: '#d9a873' },
    block: 'sandblock', plat: 'carved', semi: 'scaffold', spike: 'iron', hazard: 'quicksand', spring: 'drum', mover: 'carpet', deco: ['urn', 'rock'], big: null, amb: 'dust', music: 'cave', enemy: 1 },
  canyon: { sky: ['#f08a4b', '#ffb77a', '#ffe3b5'], sun: [0.25, 0.24, '#fff0c8', 1.2], haze: true,
    layers: [{ k: 'mesas', f: 0.07, y: 160, h: 70, c: '#d9895c', seed: 16 }, { k: 'mesas', f: 0.18, y: 190, h: 55, c: '#c0663f', seed: 17 }, { k: 'dunes', f: 0.32, y: 212, h: 16, c: '#a9532f', hi: '#c66d44', seed: 18 }],
    t: { body: 'sandstone', cap: 'sand', soil: ['#d1774a', '#b8613a', '#9d4f2f', '#824026', '#6a331f'], cap3: ['#d69a5c', '#eab77a', '#ffd9a4'], peb: '#e8a272' },
    block: 'sandblock', plat: 'carved', semi: 'scaffold', spike: 'cactus', hazard: 'quicksand', spring: 'drum', mover: 'carpet', deco: ['cactus', 'drygrass', 'rock'], big: 'cactusbig', amb: 'dust', music: 'desert', enemy: 1 },
  dusk: { sky: ['#4b2f7d', '#c75b7a', '#ffbf86'], sun: [0.5, 0.62, '#ffe2a8', 2], stars: 0.4,
    layers: [{ k: 'mesas', f: 0.06, y: 170, h: 75, c: '#7a3f6e', seed: 19 }, { k: 'mesas', f: 0.15, y: 205, h: 50, c: '#57305a', seed: 20 }, { k: 'clouds', f: 0.1, y: 70, tint: '#ffb3a0' }],
    t: { body: 'sandstone', cap: 'sand', soil: ['#d38f63', '#b8734c', '#9a5c3c', '#7d4a31', '#653b28'], cap3: ['#d79b68', '#f0bd84', '#ffdcae'], peb: '#efb487' },
    block: 'sandblock', plat: 'carved', semi: 'scaffold', spike: 'cactus', hazard: 'quicksand', spring: 'drum', mover: 'carpet', deco: ['drygrass', 'rock'], big: null, amb: 'dust', music: 'desert', enemy: 1 },
  forge: { sky: ['#140807', '#2a100c', '#461c12'], dark: true,
    layers: [{ k: 'castle', f: 0.1, c: '#2a1410', win: '#ff9a4a', seed: 21 }, { k: 'lavaglow', f: 0 }, { k: 'castle', f: 0.25, c: '#1f0f0c', win: '#ffb35a', seed: 22 }],
    t: { body: 'brick', cap: 'none', soil: ['#5b4038', '#4a332d', '#3c2924', '#30211d', '#271a17'], cap3: ['#6b4a40', '#8a6252', '#b58a70'], peb: '#6e5046' },
    block: 'stonecrate', plat: 'castle', semi: 'grate', spike: 'iron', hazard: 'lava', spring: 'pad', mover: 'chain', deco: ['candle'], big: null, amb: 'embers', music: 'castle', enemy: 1 },
  snow: { sky: ['#6eaee6', '#b7dcfa', '#f0f8ff'], sun: [0.2, 0.18, '#ffffff'],
    layers: [{ k: 'mountains', f: 0.06, y: 160, h: 115, c: '#a9c3e2', snow: '#ffffff', seed: 23 }, { k: 'mountains', f: 0.14, y: 180, h: 70, c: '#7f9fc6', snow: '#f4f9ff', seed: 24 },
      { k: 'hills', f: 0.28, y: 208, h: 30, c: '#e3eef9', tree: '#5d7f9e', treeKind: 'pine', seed: 25 }],
    t: { body: 'rock', cap: 'snow', soil: ['#7a8cab', '#62739a', '#4f5e82', '#3f4b6b', '#323c57'], cap3: ['#c7def4', '#eef6ff', '#ffffff'], peb: '#9fb0cc' },
    block: 'iceblock', plat: 'frozen', semi: 'icy', spike: 'icespike', hazard: 'icewater', spring: 'coil', mover: 'floe', deco: ['snowlump', 'pinesmall', 'rock'], big: 'pine', amb: 'snow', music: 'snow', enemy: 2 },
  icecave: { sky: ['#07112a', '#0f2346', '#173561'], dark: true,
    layers: [{ k: 'cave', f: 0.12, c: '#102544', seed: 26 }, { k: 'crystals', f: 0.2, c: '#7fe8ff', c2: '#a7b8ff', seed: 27 }, { k: 'cave', f: 0.3, c: '#0b1a33', seed: 28 }],
    t: { body: 'rock', cap: 'frost', soil: ['#3f5f8c', '#334f78', '#294163', '#203451', '#192a42'], cap3: ['#7fc8f0', '#bfe8ff', '#ffffff'], peb: '#5c7fb0' },
    block: 'iceblock', plat: 'frozen', semi: 'icy', spike: 'icespike', hazard: 'icewater', spring: 'coil', mover: 'floe', deco: ['crystal', 'crystal', 'rock'], big: null, amb: 'sparkle', music: 'cave', enemy: 2 },
  cloud: { sky: ['#3f97f0', '#9fd2ff', '#eaf6ff'], sun: [0.82, 0.16, '#ffffff'], rays: true,
    layers: [{ k: 'mountains', f: 0.05, y: 230, h: 90, c: '#c4daf2', snow: '#ffffff', seed: 29 }, { k: 'cloudsea', f: 0.12, y: 200, c: '#ffffff' }, { k: 'clouds', f: 0.2, y: 60 }],
    t: { body: 'cloud', cap: 'none', soil: ['#ffffff', '#f2f8ff', '#e3effc', '#d6e7f9', '#cadff5'], cap3: ['#ffffff', '#ffffff', '#ffffff'], peb: '#ffffff' },
    block: 'iceblock', plat: 'cloudblock', semi: 'cloudlet', spike: 'icespike', hazard: 'icewater', spring: 'coil', mover: 'cloud', deco: [], big: null, amb: 'sparkle', music: 'sky', enemy: 2 },
  night: { sky: ['#03061a', '#0d1640', '#26306e'], stars: 1,
    layers: [{ k: 'aurora', f: 0.02 }, { k: 'mountains', f: 0.06, y: 225, h: 80, c: '#151d47', snow: '#3b4a8a', seed: 30 }, { k: 'cloudsea', f: 0.14, y: 230, c: '#2c3772' }],
    t: { body: 'ice', cap: 'frost', soil: ['#5a76c8', '#4862b0', '#3a5096', '#2e417c', '#243466'], cap3: ['#a8c4ff', '#d6e2ff', '#ffffff'], peb: '#7f9be0' },
    block: 'iceblock', plat: 'frozen', semi: 'cloudlet', spike: 'icespike', hazard: 'icewater', spring: 'coil', mover: 'floe', deco: ['crystal'], big: null, amb: 'fireflies', music: 'snow', enemy: 2 },
  citadel: { sky: ['#08050f', '#160d26', '#281742'], dark: true,
    layers: [{ k: 'castle', f: 0.1, c: '#1b1030', win: '#c58bff', seed: 31 }, { k: 'lavaglow', f: 0, c: '#ff6a2a' }, { k: 'castle', f: 0.25, c: '#130b22', win: '#ffb35a', seed: 32 }],
    t: { body: 'brick', cap: 'none', soil: ['#4d4566', '#3f3854', '#332d45', '#292439', '#211d2f'], cap3: ['#5d5478', '#7a7096', '#a89ec4'], peb: '#5f577a' },
    block: 'stonecrate', plat: 'castle', semi: 'grate', spike: 'iron', hazard: 'lava', spring: 'pad', mover: 'chain', deco: ['candle'], big: null, amb: 'embers', music: 'castle', enemy: 2 },
};

const ART = (() => {
  let S = 3; // pixels per world unit
  let cache = new Map();
  const mkc = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
  function setScale(s) { if (Math.abs(s - S) > 0.01) { S = s; cache = new Map(); } }
  /* sprite: drawn once in world units, origin (ox,oy) inside a w×h box */
  function sprite(key, w, h, ox, oy, fn) {
    let sp = cache.get(key);
    if (!sp) {
      const c = mkc(w * S, h * S), x = c.getContext('2d');
      x.scale(c.width / w, c.height / h); x.translate(ox, oy); x.lineJoin = 'round'; x.lineCap = 'round'; fn(x);
      sp = { c, w, h, ox, oy }; cache.set(key, sp);
    }
    return sp;
  }
  const stamp = (ctx, sp, x, y) => ctx.drawImage(sp.c, x - sp.ox, y - sp.oy, sp.w, sp.h);

  /* ── shape helpers ── */
  function rrect(x, ctx0, y, w, h, r) { ctx0.beginPath(); ctx0.roundRect ? ctx0.roundRect(x, y, w, h, r) : ctx0.rect(x, y, w, h); }
  function rr(c, x, y, w, h, r) { rrect(x, c, y, w, h, r); }
  function blob(c, cx, cy, rx, ry) { c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); }
  function glowSprite(col) {
    return sprite('glow' + col, 64, 64, 32, 32, (x) => {
      const g = x.createRadialGradient(0, 0, 0, 0, 0, 32); g.addColorStop(0, rgba(col, 0.9)); g.addColorStop(0.35, rgba(col, 0.35)); g.addColorStop(1, rgba(col, 0));
      x.fillStyle = g; x.fillRect(-32, -32, 64, 64);
    });
  }
  function glow(ctx, x, y, r, col, a) { const sp = glowSprite(col); ctx.save(); ctx.globalAlpha = a; ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(sp.c, x - r, y - r, r * 2, r * 2); ctx.restore(); }

  /* ── terrain autotiles ── */
  const P = 6;
  function terrain(themeName, ch, mask, depth, v) {
    const key = `t|${themeName}|${ch}|${mask}|${depth}|${v}`;
    const th = THEMES[themeName], T = th.t;
    const ice = ch === 'I';
    const kind = ice ? 'ice' : T.body, cap = ice ? 'frost' : T.cap;
    const soil = ice ? ['#9fdcff', '#7cc6f2', '#5fb0e4', '#4c98d0', '#3d82b8'] : T.soil;
    const cap3 = ice ? ['#bfe9ff', '#e6f7ff', '#ffffff'] : T.cap3;
    const top = !!(mask & 1), R = !!(mask & 2), B = !!(mask & 4), L = !!(mask & 8);
    const slope = ch === '/' || ch === '\\';
    const body = sprite(key + 'b', 16 + P * 2, 16 + P * 2, P, P, (x) => {
      if (ch === '\\') { x.translate(16, 0); x.scale(-1, 1); }
      const sl = slope;
      const rTL = sl ? 0 : (top && L ? 6 : 0), rTR = sl ? 0 : (top && R ? 6 : 0), rBR = B && R ? 5 : 0, rBL = B && L ? 5 : 0;
      const x0 = L && !sl ? 0 : -0.6, x1 = R ? 16 : 16.6, y0 = top ? 0 : -0.6, y1 = B ? 16 : 16.6;
      x.beginPath();
      if (sl) { x.moveTo(-0.6, 16.6); x.lineTo(16, 0); x.lineTo(16.6, 0); x.lineTo(16.6, 16.6); x.closePath(); }
      else {
        x.moveTo(x0 + rTL, y0); x.lineTo(x1 - rTR, y0); x.quadraticCurveTo(x1, y0, x1, y0 + rTR);
        x.lineTo(x1, y1 - rBR); x.quadraticCurveTo(x1, y1, x1 - rBR, y1); x.lineTo(x0 + rBL, y1); x.quadraticCurveTo(x0, y1, x0, y1 - rBL);
        x.lineTo(x0, y0 + rTL); x.quadraticCurveTo(x0, y0, x0 + rTL, y0); x.closePath();
      }
      const d = Math.min(depth, 3);
      const g = x.createLinearGradient(0, 0, 0, 16); g.addColorStop(0, soil[d]); g.addColorStop(1, soil[d + 1]);
      x.fillStyle = g; x.fill();
      x.save(); x.clip();
      // texture
      const r = (i) => hash2(v * 13 + i, depth * 7 + mask);
      if (kind === 'soil' || kind === 'rock') {
        for (let i = 0; i < 4; i++) {
          const px = 2 + r(i) * 12, py = 3 + r(i + 9) * 12, s = 0.8 + r(i + 4) * 1.6;
          x.fillStyle = rgba(i % 2 ? T.peb : '#000000', i % 2 ? 0.45 : 0.12); blob(x, px, py, s * (kind === 'rock' ? 1.4 : 1.1), s * 0.75); x.fill();
        }
        if (kind === 'rock') { x.strokeStyle = 'rgba(0,0,0,0.18)'; x.lineWidth = 0.6; x.beginPath(); x.moveTo(r(20) * 16, 4 + r(21) * 4); x.lineTo(4 + r(22) * 8, 8 + r(23) * 4); x.lineTo(r(24) * 16, 14); x.stroke(); }
      } else if (kind === 'sandstone') {
        x.strokeStyle = 'rgba(90,40,10,0.18)'; x.lineWidth = 0.8;
        for (const yy of [5.5, 11.5]) { x.beginPath(); x.moveTo(-1, yy); x.bezierCurveTo(5, yy - 1 + r(yy) * 2, 11, yy + 1 - r(yy + 1) * 2, 17, yy); x.stroke(); }
        x.fillStyle = 'rgba(255,235,200,0.18)'; blob(x, 3 + r(3) * 10, 8 + r(4) * 4, 2, 0.7); x.fill();
      } else if (kind === 'brick') {
        x.strokeStyle = 'rgba(0,0,0,0.35)'; x.lineWidth = 0.8;
        x.beginPath(); x.moveTo(-1, 8); x.lineTo(17, 8); x.moveTo(-1, 16); x.lineTo(17, 16);
        const o = (v % 2) * 4; x.moveTo(4 + o, 0); x.lineTo(4 + o, 8); x.moveTo(12 + o, 0); x.lineTo(12 + o, 8); x.moveTo(o, 8); x.lineTo(o, 16); x.moveTo(8 + o, 8); x.lineTo(8 + o, 16); x.stroke();
        x.fillStyle = 'rgba(255,255,255,0.07)'; x.fillRect(0, 0.5, 16, 1.2); x.fillRect(0, 8.5, 16, 1.2);
        if (v === 2) { x.fillStyle = 'rgba(80,140,80,0.35)'; blob(x, 5, 9, 3, 1.4); x.fill(); }
      } else if (kind === 'cloud') {
        x.fillStyle = 'rgba(160,200,240,0.25)'; blob(x, 8, 15, 9, 3); x.fill();
      } else if (kind === 'ice') {
        x.fillStyle = 'rgba(255,255,255,0.35)'; x.beginPath(); x.moveTo(2 + v * 3, 16); x.lineTo(8 + v * 3, 0); x.lineTo(10 + v * 3, 0); x.lineTo(4 + v * 3, 16); x.fill();
        x.fillStyle = 'rgba(255,255,255,0.18)'; x.beginPath(); x.moveTo(9 + v, 16); x.lineTo(13 + v, 6); x.lineTo(14 + v, 6); x.lineTo(10 + v, 16); x.fill();
      }
      // edge shading
      const edge = (x0_, y0_, x1_, y1_, a) => { const eg = x.createLinearGradient(x0_, y0_, x1_, y1_); eg.addColorStop(0, `rgba(0,0,0,${a})`); eg.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = eg; x.fillRect(-2, -2, 20, 20); };
      if (kind !== 'cloud') { if (L && !sl) edge(0, 0, 4, 0, 0.28); if (R) edge(16, 0, 12, 0, 0.28); if (B) edge(0, 16, 0, 11, 0.35); }
      else { if (B) { x.fillStyle = 'rgba(170,205,240,0.55)'; x.fillRect(-1, 12, 18, 5); } }
      // cap band
      if (top && cap !== 'none') {
        x.save();
        if (sl) { x.transform(1, -1, 0, 1, 0, 16); x.translate(0, 0); }
        const W = 16;
        if (cap === 'grass' || cap === 'moss') {
          const th2 = cap === 'grass' ? 5 : 3;
          x.fillStyle = cap3[0]; x.beginPath(); x.moveTo(-2, -1);
          x.lineTo(W + 2, -1); x.lineTo(W + 2, th2);
          for (let i = 4; i >= 0; i--) { const xx = i * W / 4; x.quadraticCurveTo(xx + W / 8, th2 + 2.2 + r(i) * 1.5, xx, th2); }
          x.closePath(); x.fill();
          x.fillStyle = cap3[1]; x.fillRect(-2, -1, W + 4, th2 * 0.55);
          x.fillStyle = rgba(cap3[2], 0.8); x.fillRect(-2, -1, W + 4, 1.1);
          if (cap === 'moss') { x.fillStyle = cap3[0]; for (let i = 0; i < 2; i++) { const dx = 3 + r(i + 30) * 10; rr(x, dx, th2, 1.4, 2 + r(i + 31) * 3, 0.7); x.fill(); } }
        } else if (cap === 'sand') {
          x.fillStyle = cap3[0]; x.beginPath(); x.moveTo(-2, -1); x.lineTo(W + 2, -1); x.lineTo(W + 2, 4); x.bezierCurveTo(W * 0.66, 5.5, W * 0.33, 3, -2, 4.5); x.closePath(); x.fill();
          x.fillStyle = cap3[1]; x.fillRect(-2, -1, W + 4, 2.6); x.fillStyle = rgba(cap3[2], 0.9); x.fillRect(-2, -1, W + 4, 0.9);
        } else if (cap === 'snow') {
          x.fillStyle = cap3[0]; x.beginPath(); x.moveTo(-2, -1); x.lineTo(W + 2, -1); x.lineTo(W + 2, 6);
          for (let i = 3; i >= 0; i--) { const xx = i * W / 3; x.quadraticCurveTo(xx + W / 6, 8.5 + r(i) * 1.5, xx, 6); }
          x.closePath(); x.fill(); x.fillStyle = cap3[2]; x.fillRect(-2, -1, W + 4, 4.8); x.fillStyle = 'rgba(160,200,240,0.5)'; x.fillRect(-2, 3.8, W + 4, 1);
        } else if (cap === 'frost') {
          x.fillStyle = cap3[0]; x.fillRect(-2, -1, W + 4, 3.2); x.fillStyle = cap3[2]; x.fillRect(-2, -1, W + 4, 1.2);
        }
        x.restore();
        if (!sl && (cap === 'grass' || cap === 'snow')) {
          x.fillStyle = cap3[0];
          if (L) { x.beginPath(); x.moveTo(0, 2); x.quadraticCurveTo(2.5, 6, 1, 9 + v); x.lineTo(-1, 9); x.closePath(); x.fill(); }
          if (R) { x.beginPath(); x.moveTo(16, 2); x.quadraticCurveTo(13.5, 6, 15, 9 + v); x.lineTo(17, 9); x.closePath(); x.fill(); }
        }
      } else if (top && kind === 'brick') { x.fillStyle = 'rgba(255,255,255,0.12)'; x.fillRect(-1, 0, 18, 1.4); }
      x.restore();
      if (kind === 'cloud') {
        x.fillStyle = '#ffffff';
        if (top) for (let i = 0; i < 3; i++) { blob(x, 2.7 + i * 5.3, 1 + (i === 1 ? -1 : 0) + r(i) * 0.8, 3.6, 3); x.fill(); }
        if (L) { blob(x, 0.5, 8, 2.6, 6); x.fill(); } if (R) { blob(x, 15.5, 8, 2.6, 6); x.fill(); }
        if (B) { x.fillStyle = '#dbe9f8'; for (let i = 0; i < 3; i++) { blob(x, 2.7 + i * 5.3, 15, 3.3, 2.2); x.fill(); } }
      }
    });
    let over = null;
    const wantIcicle = B && !slope && (cap === 'snow' || cap === 'frost');
    if ((top && (cap === 'grass' || cap === 'snow')) || wantIcicle) {
      over = sprite(key + 'o', 16 + P * 2, 16 + P * 2 + 6, P, P, (x) => {
        const r = (i) => hash2(v * 17 + i, mask * 3 + depth);
        if (top) {
          x.save();
          if (ch === '\\') { x.translate(16, 0); x.scale(-1, 1); }
          if (slope) x.transform(1, -1, 0, 1, 0, 16);
          const W = 16;
          if (cap === 'grass') {
            for (let i = 0; i < 6; i++) {
              const bx = 1 + r(i) * (W - 2), h = 1.8 + r(i + 7) * 2.4, lean = (r(i + 3) - 0.5) * 2;
              x.fillStyle = i % 2 ? cap3[1] : cap3[2]; x.beginPath(); x.moveTo(bx - 0.9, 0.4); x.quadraticCurveTo(bx + lean * 0.4, -h * 0.5, bx + lean, -h); x.quadraticCurveTo(bx + 0.2, -h * 0.4, bx + 0.9, 0.4); x.fill();
            }
            if (!slope) { x.fillStyle = cap3[0]; if (L) { blob(x, -0.4, 2.6, 2.1, 2.6); x.fill(); } if (R) { blob(x, 16.4, 2.6, 2.1, 2.6); x.fill(); } }
          } else if (cap === 'snow') {
            x.fillStyle = cap3[2];
            for (let i = 0; i < 3; i++) { blob(x, 2.5 + i * (W / 3) + r(i) * 2, 0.2, 3 + r(i + 3) * 1.4, 1.5 + r(i + 5)); x.fill(); }
            if (!slope) { if (L) { blob(x, -0.3, 3, 2.2, 3.4); x.fill(); } if (R) { blob(x, 16.3, 3, 2.2, 3.4); x.fill(); } }
          }
          x.restore();
        }
        if (wantIcicle) {
          for (let i = 0; i < 3; i++) {
            if (r(i + 40) < 0.35) continue;
            const ix = 2 + i * 5 + r(i + 41) * 2, il = 2.5 + r(i + 42) * 4.5;
            const ig = x.createLinearGradient(0, 16, 0, 16 + il); ig.addColorStop(0, '#e9f7ff'); ig.addColorStop(1, 'rgba(150,210,255,0.6)');
            x.fillStyle = ig; x.beginPath(); x.moveTo(ix - 1.3, 15.6); x.lineTo(ix + 1.3, 15.6); x.lineTo(ix, 16 + il); x.fill();
          }
        }
      });
    }
    return { body, over };
  }

  /* ── blocks & static pieces ── */
  function box(c, x, y, w, h, r, fill, stroke, sw) { rr(c, x, y, w, h, r); c.fillStyle = fill; c.fill(); if (stroke) { c.strokeStyle = stroke; c.lineWidth = sw || 1; c.stroke(); } }
  function block(themeName, ch) {
    const th = THEMES[themeName];
    return sprite(`blk|${themeName}|${ch}`, 22, 22, 3, 3, (x) => {
      if (ch === '?') {
        // Sun Lantern box: carved wood frame with a glowing sun emblem
        box(x, 0, 0, 16, 16, 3, '#6b3d1e'); box(x, 0.8, 0.8, 14.4, 14.4, 2.4, '#9a5a2c');
        const g = x.createLinearGradient(0, 2, 0, 14); g.addColorStop(0, '#ffd75a'); g.addColorStop(1, '#f39a1c'); box(x, 2.4, 2.4, 11.2, 11.2, 1.8, g);
        x.fillStyle = 'rgba(255,255,255,0.35)'; rr(x, 2.4, 2.4, 11.2, 3, 1.8); x.fill();
        x.fillStyle = '#fff3c2'; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; x.save(); x.translate(8, 8); x.rotate(a); x.beginPath(); x.moveTo(-0.8, -3.3); x.lineTo(0, -5); x.lineTo(0.8, -3.3); x.fill(); x.restore(); }
        x.fillStyle = '#fffbe8'; blob(x, 8, 8, 2.8, 2.8); x.fill(); x.fillStyle = '#ffb627'; blob(x, 8, 8, 1.6, 1.6); x.fill();
        x.fillStyle = '#3d2210'; [[1.8, 1.8], [14.2, 1.8], [1.8, 14.2], [14.2, 14.2]].forEach(([a, b]) => { blob(x, a, b, 0.6, 0.6); x.fill(); });
      } else if (ch === 'X') {
        box(x, 0, 0, 16, 16, 3, '#4a2c16'); box(x, 0.8, 0.8, 14.4, 14.4, 2.4, '#7a4a28'); box(x, 2.4, 2.4, 11.2, 11.2, 1.8, '#5a3519');
        x.fillStyle = 'rgba(0,0,0,0.25)'; blob(x, 8, 8, 2.5, 2.5); x.fill();
      } else if (ch === 'B') {
        const k = th.block;
        if (k === 'crate') {
          box(x, 0, 0, 16, 16, 1.5, '#7b4a24'); box(x, 1, 1, 14, 14, 1, '#c98a4c');
          x.strokeStyle = '#8a5428'; x.lineWidth = 0.8; for (const yy of [5.6, 10.4]) { x.beginPath(); x.moveTo(1, yy); x.lineTo(15, yy); x.stroke(); }
          x.strokeStyle = '#7b4a24'; x.lineWidth = 2.2; x.beginPath(); x.moveTo(2, 14); x.lineTo(14, 2); x.stroke();
          x.fillStyle = 'rgba(255,240,210,0.3)'; x.fillRect(1, 1, 14, 1);
          x.fillStyle = '#4a2c16'; [[2.2, 2.2], [13.8, 2.2], [2.2, 13.8], [13.8, 13.8]].forEach(([a, b]) => { blob(x, a, b, 0.6, 0.6); x.fill(); });
        } else if (k === 'sandblock') {
          box(x, 0, 0, 16, 16, 2, '#9a6332'); const g = x.createLinearGradient(0, 0, 0, 16); g.addColorStop(0, '#f2c584'); g.addColorStop(1, '#d69a57'); box(x, 0.8, 0.8, 14.4, 14.4, 1.6, g);
          x.strokeStyle = 'rgba(110,60,20,0.6)'; x.lineWidth = 0.7; x.beginPath(); x.moveTo(5, 1); x.lineTo(7, 6); x.lineTo(5.5, 9); x.lineTo(8, 15); x.moveTo(7, 6); x.lineTo(12, 7); x.stroke();
          x.fillStyle = 'rgba(255,255,255,0.3)'; x.fillRect(1, 1, 14, 1);
        } else if (k === 'iceblock') {
          const g = x.createLinearGradient(0, 0, 16, 16); g.addColorStop(0, '#e2f6ff'); g.addColorStop(1, '#78c2ee'); box(x, 0, 0, 16, 16, 2.5, g, '#4f96c8', 1);
          x.fillStyle = 'rgba(255,255,255,0.55)'; x.beginPath(); x.moveTo(3, 13); x.lineTo(10, 2); x.lineTo(12.5, 2); x.lineTo(5.5, 13); x.fill();
          x.strokeStyle = 'rgba(60,120,170,0.6)'; x.lineWidth = 0.6; x.beginPath(); x.moveTo(11, 9); x.lineTo(14, 12); x.moveTo(11, 9); x.lineTo(9, 14); x.stroke();
        } else {
          box(x, 0, 0, 16, 16, 2, '#3a3440'); box(x, 0.8, 0.8, 14.4, 14.4, 1.6, '#6d6578');
          x.strokeStyle = 'rgba(0,0,0,0.45)'; x.lineWidth = 0.7; x.beginPath(); x.moveTo(4, 1); x.lineTo(7, 7); x.lineTo(4, 15); x.moveTo(7, 7); x.lineTo(14, 9); x.stroke();
          x.fillStyle = 'rgba(255,255,255,0.18)'; x.fillRect(1, 1, 14, 1);
        }
      } else if (ch === '=') {
        const k = th.plat;
        if (k === 'cloudblock') {
          x.fillStyle = '#d8e8f8'; blob(x, 8, 10, 9, 6); x.fill(); x.fillStyle = '#ffffff'; blob(x, 4, 6, 5, 5); x.fill(); blob(x, 11, 5, 6, 5.5); x.fill(); blob(x, 8, 9, 8, 5); x.fill();
        } else {
          const base = { mossstone: ['#8d8f86', '#b3b4aa', '#5d6058'], rockstone: ['#5f5878', '#7d7598', '#3a3550'], carved: ['#d49a5c', '#efc187', '#9c6638'], frozen: ['#8aa4c8', '#bcd2ee', '#566e94'], castle: ['#5f5a68', '#807a8b', '#36323c'] }[k] || ['#888', '#aaa', '#555'];
          const g = x.createLinearGradient(0, 0, 0, 16); g.addColorStop(0, base[1]); g.addColorStop(1, base[0]);
          box(x, 0, 0, 16, 16, 2.5, g, base[2], 1);
          x.fillStyle = 'rgba(255,255,255,0.25)'; rr(x, 1, 1, 14, 2, 1); x.fill();
          if (k === 'carved') { x.strokeStyle = base[2]; x.lineWidth = 0.9; x.beginPath(); x.arc(8, 8.5, 3.2, 0, Math.PI * 2); x.moveTo(8, 4); x.lineTo(8, 13); x.stroke(); }
          else if (k === 'castle') { x.strokeStyle = base[2]; x.lineWidth = 0.8; x.beginPath(); x.moveTo(0, 8); x.lineTo(16, 8); x.moveTo(8, 0); x.lineTo(8, 8); x.moveTo(4, 8); x.lineTo(4, 16); x.moveTo(12, 8); x.lineTo(12, 16); x.stroke(); }
          else { x.strokeStyle = rgba(base[2], 0.6); x.lineWidth = 0.6; x.beginPath(); x.moveTo(3, 9); x.lineTo(7, 11); x.lineTo(6, 15); x.stroke(); }
          if (k === 'mossstone') { x.fillStyle = '#5cad4c'; rr(x, -0.5, -1, 17, 3.2, 1.6); x.fill(); x.fillStyle = '#86d065'; rr(x, -0.5, -1, 17, 1.4, 0.7); x.fill(); x.fillStyle = '#5cad4c'; rr(x, 3, 1.5, 1.6, 3, 0.8); x.fill(); rr(x, 11, 1.5, 1.4, 2.2, 0.7); x.fill(); }
          if (k === 'frozen') { x.fillStyle = '#ffffff'; rr(x, -0.6, -1.4, 17.2, 3.2, 1.6); x.fill(); }
        }
      } else if (ch === '-') {
        const k = th.semi;
        if (k === 'bridge' || k === 'shelf' || k === 'scaffold') {
          const wood = k === 'scaffold' ? ['#b07a42', '#d9a464', '#7a4f26'] : ['#8e5a2e', '#c4884c', '#5e3718'];
          box(x, -0.5, 0, 17, 5, 1.2, wood[1], wood[2], 0.7);
          x.strokeStyle = wood[2]; x.lineWidth = 0.6; x.beginPath(); x.moveTo(5.5, 0.5); x.lineTo(5.5, 4.5); x.moveTo(11, 0.5); x.lineTo(11, 4.5); x.stroke();
          x.fillStyle = 'rgba(255,255,255,0.25)'; x.fillRect(0, 0.6, 16, 0.8);
          if (k === 'bridge') { x.strokeStyle = '#d9c08a'; x.lineWidth = 0.7; x.beginPath(); x.moveTo(-0.5, -3); x.quadraticCurveTo(8, -1.5, 16.5, -3); x.stroke(); x.fillStyle = '#5e3718'; x.fillRect(7.3, -4, 1.4, 4); }
          else { x.fillStyle = wood[2]; x.beginPath(); x.moveTo(3, 5); x.lineTo(5, 5); x.lineTo(1, 10); x.fill(); x.beginPath(); x.moveTo(13, 5); x.lineTo(11, 5); x.lineTo(15, 10); x.fill(); }
        } else if (k === 'branch') {
          box(x, -1, 0.5, 18, 4.5, 2.2, '#7a4f2a', '#4c2f16', 0.6);
          x.fillStyle = '#3f8f3a'; for (let i = 0; i < 4; i++) { blob(x, 1 + i * 4.6, -0.2, 3.2, 2); x.fill(); }
          x.fillStyle = '#6cc755'; for (let i = 0; i < 4; i++) { blob(x, 0.5 + i * 4.6, -1, 2, 1.1); x.fill(); }
        } else if (k === 'grate') {
          box(x, -0.5, 0, 17, 4, 0.8, '#4a4652', '#24212a', 0.7);
          x.fillStyle = '#24212a'; for (let i = 0; i < 4; i++) x.fillRect(1.5 + i * 4, 1.2, 2, 1.6);
          x.fillStyle = 'rgba(255,255,255,0.2)'; x.fillRect(0, 0.4, 16, 0.6);
        } else if (k === 'icy') {
          const g = x.createLinearGradient(0, 0, 0, 5); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#9fd0f0');
          box(x, -0.5, 0, 17, 5, 2, g, '#6aa8d6', 0.6);
          x.fillStyle = 'rgba(190,230,255,0.85)'; for (let i = 0; i < 3; i++) { x.beginPath(); x.moveTo(2 + i * 5.5, 4.5); x.lineTo(4 + i * 5.5, 4.5); x.lineTo(3 + i * 5.5, 8); x.fill(); }
        } else {
          x.fillStyle = '#e4eff9'; blob(x, 8, 4, 9, 3); x.fill(); x.fillStyle = '#ffffff'; blob(x, 3, 2, 4, 3); x.fill(); blob(x, 9, 1.5, 5, 3.2); x.fill(); blob(x, 14, 2.5, 3.6, 2.6); x.fill();
        }
      } else if (ch === '^') {
        const k = th.spike;
        if (k === 'thorn') {
          x.fillStyle = '#4b2e1c'; rr(x, -0.5, 9, 17, 7, 3); x.fill();
          x.strokeStyle = '#3a6b2a'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(-1, 12); x.bezierCurveTo(4, 4, 9, 16, 17, 8); x.stroke();
          x.fillStyle = '#d9d2c2'; for (let i = 0; i < 6; i++) { const px = i * 3 + 0.5, py = 8 + (i % 2) * 3; x.beginPath(); x.moveTo(px - 1, py + 1); x.lineTo(px + 0.3, py - 4); x.lineTo(px + 1.2, py + 1); x.fill(); }
          x.fillStyle = '#c2304a'; blob(x, 11, 10, 1.3, 1.3); x.fill();
        } else if (k === 'cactus') {
          const g = x.createLinearGradient(0, 2, 0, 16); g.addColorStop(0, '#6cc26a'); g.addColorStop(1, '#3d8a46');
          x.fillStyle = g; blob(x, 8, 11, 7.5, 6); x.fill(); x.strokeStyle = '#2f6b37'; x.lineWidth = 0.6; for (const xx of [4, 8, 12]) { x.beginPath(); x.moveTo(xx, 6); x.lineTo(xx, 16); x.stroke(); }
          x.strokeStyle = '#fff3d0'; x.lineWidth = 0.6; for (let i = 0; i < 8; i++) { const a = -Math.PI * (i + 0.5) / 8; x.beginPath(); x.moveTo(8 + Math.cos(a) * 7, 11 + Math.sin(a) * 5.6); x.lineTo(8 + Math.cos(a) * 9.5, 11 + Math.sin(a) * 7.8); x.stroke(); }
          x.fillStyle = '#ff6fa0'; blob(x, 8, 5, 1.6, 1.2); x.fill();
        } else {
          const ice = k === 'icespike' || k === 'crystal';
          const cols = k === 'crystal' ? ['#b48cff', '#e8d6ff'] : ice ? ['#8fd3ff', '#eefaff'] : ['#7b7685', '#d8d4e0'];
          x.fillStyle = shade(cols[0], -0.4); rr(x, -0.5, 13, 17, 3, 1); x.fill();
          for (let i = 0; i < 3; i++) { const px = 2.7 + i * 5.3; const g = x.createLinearGradient(px - 3, 0, px + 3, 0); g.addColorStop(0, cols[1]); g.addColorStop(1, cols[0]); x.fillStyle = g; x.beginPath(); x.moveTo(px - 2.7, 13.5); x.lineTo(px, 1 + (i % 2) * 2); x.lineTo(px + 2.7, 13.5); x.fill(); }
        }
      } else if (ch === 'T') {
        const g = x.createLinearGradient(4, 0, 12, 0); g.addColorStop(0, '#4d311a'); g.addColorStop(0.5, '#7a5230'); g.addColorStop(1, '#4d311a');
        x.fillStyle = g; x.fillRect(4, -0.5, 8, 17); x.strokeStyle = 'rgba(30,15,5,0.45)'; x.lineWidth = 0.6; x.beginPath(); x.moveTo(6, 2); x.lineTo(6.5, 8); x.moveTo(9.5, 6); x.lineTo(9, 14); x.stroke();
      }
    });
  }
  function hazardCols(themeName) {
    return { water: ['#3f9fe0', '#8fd6ff', '#2a6fb4'], bog: ['#4c8a3a', '#9be06a', '#2f5a24'], lava: ['#ff6a1f', '#ffd447', '#c2300f'], quicksand: ['#d9a35e', '#f5d08f', '#a8753e'], icewater: ['#4aa8e0', '#c7f0ff', '#2c6fa8'] }[THEMES[themeName].hazard];
  }

  /* ── props (scenery) ── */
  function prop(kind, tint) {
    const key = 'prop|' + kind + '|' + (tint || '');
    const S2 = { tree: [52, 64, 26, 63], pine: [30, 54, 15, 53], pinesmall: [14, 22, 7, 21], palm: [44, 58, 22, 57], cactusbig: [24, 40, 12, 39], bush: [22, 12, 11, 11], tuft: [10, 6, 5, 5.5], flower: [8, 9, 4, 8.5],
      rock: [12, 7, 6, 6.5], glowshroom: [10, 12, 5, 11.5], bigshroom: [34, 46, 17, 45], crystal: [12, 16, 6, 15.5], snowlump: [14, 6, 7, 5.5], drygrass: [12, 8, 6, 7.5], cactus: [10, 16, 5, 15.5],
      house: [56, 50, 28, 49], windmill: [60, 90, 30, 69], urn: [8, 10, 4, 9.5], candle: [6, 12, 3, 11.5], moss: [12, 5, 6, 4.5], sign: [16, 18, 8, 17.5], lamp: [10, 40, 5, 39.5], cloudp: [60, 26, 30, 20] }[kind];
    return sprite(key, S2[0], S2[1], S2[2], S2[3], (x) => {
      const T = tint;
      const C = (c) => T || c;
      switch (kind) {
        case 'tree': {
          x.fillStyle = C('#6b4426'); x.beginPath(); x.moveTo(-3, 0); x.quadraticCurveTo(-2, -16, -1.5, -26); x.lineTo(1.5, -26); x.quadraticCurveTo(2, -16, 3.5, 0); x.fill();
          x.strokeStyle = C('#6b4426'); x.lineWidth = 2; x.beginPath(); x.moveTo(0, -18); x.lineTo(-8, -28); x.moveTo(0, -22); x.lineTo(7, -30); x.stroke();
          const cs = T ? [T, T, T] : ['#2f7d35', '#46a243', '#7fd263'];
          [[-12, -34, 11], [10, -36, 12], [0, -46, 14], [-6, -50, 9], [8, -50, 9]].forEach(([a, b, r]) => { x.fillStyle = cs[0]; blob(x, a, b, r, r * 0.9); x.fill(); });
          if (!T) { [[-13, -37, 7], [8, -40, 8], [-1, -51, 9]].forEach(([a, b, r]) => { x.fillStyle = cs[1]; blob(x, a, b, r, r * 0.85); x.fill(); }); [[-14, -40, 3], [6, -44, 3.5], [-3, -55, 4]].forEach(([a, b, r]) => { x.fillStyle = cs[2]; blob(x, a, b, r, r * 0.7); x.fill(); }); }
          break;
        }
        case 'pine': case 'pinesmall': {
          const s = kind === 'pine' ? 1 : 0.4;
          x.fillStyle = C('#5a3a20'); x.fillRect(-1.5 * s, -8 * s, 3 * s, 8 * s);
          const cs = T ? [T, T] : ['#2a6a52', '#3f8f6a'];
          for (let i = 0; i < 4; i++) { const y0 = -8 * s - i * 10 * s, w = (14 - i * 3) * s; x.fillStyle = cs[i % 2]; x.beginPath(); x.moveTo(-w, y0); x.lineTo(0, y0 - 16 * s); x.lineTo(w, y0); x.closePath(); x.fill();
            if (!T) { x.fillStyle = '#ffffff'; x.beginPath(); x.moveTo(-w * 0.8, y0 - 3 * s); x.quadraticCurveTo(0, y0 - 1 * s, w * 0.8, y0 - 3 * s); x.lineTo(w * 0.5, y0 - 6 * s); x.lineTo(-w * 0.5, y0 - 6 * s); x.fill(); } }
          if (!T) { x.fillStyle = '#ffffff'; x.beginPath(); x.moveTo(-4 * s, -42 * s); x.lineTo(0, -50 * s); x.lineTo(4 * s, -42 * s); x.fill(); }
          break;
        }
        case 'palm': {
          x.strokeStyle = C('#8a5a30'); x.lineWidth = 3.2; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(6, -22, 2, -44); x.stroke();
          if (!T) { x.strokeStyle = '#6b4220'; x.lineWidth = 0.6; for (let i = 0; i < 8; i++) { const yy = -4 - i * 5; x.beginPath(); x.moveTo(-1 + i * 0.2, yy); x.lineTo(3 + i * 0.4, yy - 1); x.stroke(); } }
          const lc = T || '#3f9a46';
          for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (i - 2.5) * 0.55; x.fillStyle = lc; x.save(); x.translate(2, -44); x.rotate(a + Math.PI / 2); x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(8, -6, 20, 3); x.quadraticCurveTo(9, -1, 0, 2); x.fill(); x.restore(); }
          if (!T) { x.fillStyle = '#7a4a24'; blob(x, 1, -42, 2, 2); x.fill(); blob(x, 4, -41, 2, 2); x.fill(); }
          break;
        }
        case 'cactusbig': case 'cactus': {
          const s = kind === 'cactus' ? 0.42 : 1, g = T || '#4aa356';
          x.fillStyle = g; rr(x, -4 * s, -38 * s, 8 * s, 38 * s, 4 * s); x.fill();
          rr(x, -12 * s, -26 * s, 5 * s, 14 * s, 2.5 * s); x.fill(); rr(x, -12 * s, -16 * s, 10 * s, 5 * s, 2.5 * s); x.fill();
          rr(x, 7 * s, -32 * s, 5 * s, 14 * s, 2.5 * s); x.fill(); rr(x, 2 * s, -22 * s, 10 * s, 5 * s, 2.5 * s); x.fill();
          if (!T) { x.strokeStyle = 'rgba(30,80,40,0.5)'; x.lineWidth = 0.6; x.beginPath(); x.moveTo(-1 * s, -36 * s); x.lineTo(-1 * s, -1); x.moveTo(1.5 * s, -36 * s); x.lineTo(1.5 * s, -1); x.stroke(); x.fillStyle = '#ff7aa8'; blob(x, 0, -38 * s, 2 * s, 1.5 * s); x.fill(); }
          break;
        }
        case 'bush': { const cs = ['#2f7d35', '#4aa646', '#86d86a']; x.fillStyle = cs[0]; blob(x, -5, -4, 6, 5); x.fill(); blob(x, 5, -4, 6, 5); x.fill(); blob(x, 0, -6, 7, 6); x.fill(); x.fillStyle = cs[1]; blob(x, -1, -7, 5, 4); x.fill(); x.fillStyle = cs[2]; blob(x, -2, -9, 2.4, 1.5); x.fill(); x.fillStyle = '#ff6f8f'; blob(x, 4, -6, 1, 1); x.fill(); blob(x, -4, -3, 1, 1); x.fill(); break; }
        case 'tuft': { x.fillStyle = '#4caf47'; for (let i = -2; i <= 2; i++) { x.beginPath(); x.moveTo(i * 1.6 - 1, 0.5); x.quadraticCurveTo(i * 1.4, -3, i * 2.2, -5 + Math.abs(i) * 0.8); x.quadraticCurveTo(i * 1.6 + 0.3, -2, i * 1.6 + 1, 0.5); x.fill(); } break; }
        case 'flower': { x.strokeStyle = '#3f8f3a'; x.lineWidth = 0.7; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(1, -3, 0, -6); x.stroke(); const pc = ['#ff6f8f', '#ffd23f', '#b48cff', '#ffffff'][Math.floor(hash1(T ? 1 : 2) * 4)]; x.fillStyle = pc; for (let i = 0; i < 5; i++) { const a = i * Math.PI * 2 / 5; blob(x, Math.cos(a) * 1.6, -6 + Math.sin(a) * 1.6, 1.3, 1.3); x.fill(); } x.fillStyle = '#ffb627'; blob(x, 0, -6, 0.9, 0.9); x.fill(); break; }
        case 'rock': { const g = x.createLinearGradient(0, -6, 0, 0); g.addColorStop(0, T || '#a8a29a'); g.addColorStop(1, T || '#6f6a63'); x.fillStyle = g; x.beginPath(); x.moveTo(-5.5, 0.5); x.quadraticCurveTo(-5, -5, -1, -5.8); x.quadraticCurveTo(4, -6, 5.5, 0.5); x.fill(); x.fillStyle = 'rgba(255,255,255,0.3)'; blob(x, -1.5, -4.2, 2, 0.8); x.fill(); break; }
        case 'glowshroom': { x.fillStyle = '#d6e8f0'; rr(x, -1, -6, 2, 6.5, 1); x.fill(); const g = x.createRadialGradient(0, -7, 0, 0, -7, 5); g.addColorStop(0, '#c9fff6'); g.addColorStop(1, '#3fd6c6'); x.fillStyle = g; x.beginPath(); x.ellipse(0, -6.5, 4.5, 3.6, 0, Math.PI, 0); x.fill(); x.fillStyle = 'rgba(255,255,255,0.8)'; blob(x, -1.5, -8, 0.8, 0.8); x.fill(); blob(x, 1.6, -7.5, 0.6, 0.6); x.fill(); break; }
        case 'bigshroom': { const st = x.createLinearGradient(-4, 0, 4, 0); st.addColorStop(0, '#9fb8c6'); st.addColorStop(1, '#e6f2f6'); x.fillStyle = T || st; x.beginPath(); x.moveTo(-4, 0); x.quadraticCurveTo(-2, -18, -3, -30); x.lineTo(3, -30); x.quadraticCurveTo(2, -18, 4, 0); x.fill();
          const g = x.createRadialGradient(0, -34, 2, 0, -32, 18); g.addColorStop(0, '#ffb3ec'); g.addColorStop(1, '#a84bd6'); x.fillStyle = T || g; x.beginPath(); x.ellipse(0, -30, 17, 12, 0, Math.PI, 0); x.fill(); if (!T) { x.fillStyle = 'rgba(255,255,255,0.7)'; [[-8, -36, 2], [3, -39, 2.6], [10, -33, 1.6]].forEach(([a, b, r]) => { blob(x, a, b, r, r); x.fill(); }); } break; }
        case 'crystal': { const cs = T ? [T, T] : ['#7fe8ff', '#e8fbff']; [[-3, -10, 2.4], [1, -15, 3], [4, -8, 2]].forEach(([a, b, w]) => { const g = x.createLinearGradient(a - w, 0, a + w, 0); g.addColorStop(0, cs[1]); g.addColorStop(1, cs[0]); x.fillStyle = g; x.beginPath(); x.moveTo(a - w, 0); x.lineTo(a - w, b + w); x.lineTo(a, b); x.lineTo(a + w, b + w); x.lineTo(a + w, 0); x.fill(); }); break; }
        case 'snowlump': { x.fillStyle = '#ffffff'; blob(x, -2, -2, 5, 3); x.fill(); blob(x, 3, -2.5, 4, 3.2); x.fill(); x.fillStyle = 'rgba(160,200,240,0.6)'; blob(x, 0, -0.6, 6, 1); x.fill(); break; }
        case 'drygrass': { x.strokeStyle = '#c99a52'; x.lineWidth = 0.7; for (let i = -3; i <= 3; i++) { x.beginPath(); x.moveTo(i * 0.8, 0); x.quadraticCurveTo(i * 1.2, -3, i * 1.8, -6 + Math.abs(i) * 0.6); x.stroke(); } break; }
        case 'house': {
          x.fillStyle = '#e8d6b4'; x.fillRect(-20, -26, 40, 26); x.fillStyle = '#c9a77a'; for (let i = 0; i < 4; i++) x.fillRect(-20, -26 + i * 7, 40, 0.6);
          x.fillStyle = '#7a4a2a'; x.fillRect(-20, -26, 2, 26); x.fillRect(18, -26, 2, 26);
          x.fillStyle = '#c4483a'; x.beginPath(); x.moveTo(-26, -24); x.lineTo(0, -46); x.lineTo(26, -24); x.closePath(); x.fill(); x.fillStyle = '#9e3328'; x.beginPath(); x.moveTo(-26, -24); x.lineTo(26, -24); x.lineTo(24, -21); x.lineTo(-24, -21); x.fill();
          x.fillStyle = '#8a5a3a'; x.fillRect(10, -42, 6, 10);
          x.fillStyle = '#6b3e1f'; rr(x, -4, -16, 8, 16, 3); x.fill(); x.fillStyle = '#ffd77a'; rr(x, -15, -18, 8, 7, 1); x.fill(); rr(x, 8, -18, 8, 7, 1); x.fill();
          x.strokeStyle = '#6b3e1f'; x.lineWidth = 0.8; x.beginPath(); x.moveTo(-11, -18); x.lineTo(-11, -11); x.moveTo(12, -18); x.lineTo(12, -11); x.stroke();
          break;
        }
        case 'windmill': {
          x.fillStyle = T || '#e3d4bd'; x.beginPath(); x.moveTo(-9, 0); x.lineTo(-6, -44); x.lineTo(6, -44); x.lineTo(9, 0); x.fill();
          x.fillStyle = T || '#b5523f'; x.beginPath(); x.moveTo(-8, -44); x.lineTo(0, -54); x.lineTo(8, -44); x.fill();
          x.save(); x.translate(0, -42); x.rotate(0.35);
          for (let i = 0; i < 4; i++) { x.rotate(Math.PI / 2); x.fillStyle = T || '#7a5232'; x.fillRect(-0.8, 0, 1.6, 22); x.fillStyle = T || '#f4ead6'; x.fillRect(0.8, 5, 5, 16); x.strokeStyle = T ? T : '#b9a88a'; x.lineWidth = 0.4; x.strokeRect(0.8, 5, 5, 16); }
          x.fillStyle = T || '#5a3a1e'; x.beginPath(); x.arc(0, 0, 2, 0, Math.PI * 2); x.fill(); x.restore();
          break;
        }
        case 'urn': { const g = x.createLinearGradient(-4, 0, 4, 0); g.addColorStop(0, '#9a5a2a'); g.addColorStop(0.5, '#d58c4a'); g.addColorStop(1, '#8a4a20'); x.fillStyle = g; x.beginPath(); x.moveTo(-2, 0); x.quadraticCurveTo(-5, -5, -2, -8); x.lineTo(2, -8); x.quadraticCurveTo(5, -5, 2, 0); x.fill(); x.fillStyle = '#5a3015'; x.fillRect(-2.3, -9, 4.6, 1.5); break; }
        case 'candle': { x.fillStyle = '#e9e1c9'; rr(x, -1.4, -6, 2.8, 6, 0.6); x.fill(); x.fillStyle = '#ffb627'; blob(x, 0, -8, 1, 1.8); x.fill(); x.fillStyle = '#fff3c4'; blob(x, 0, -7.6, 0.5, 0.9); x.fill(); break; }
        case 'moss': { x.fillStyle = '#4c8f4f'; blob(x, -2, -1.5, 4, 2); x.fill(); blob(x, 3, -1.2, 3, 1.6); x.fill(); break; }
        case 'sign': { x.fillStyle = '#6b3e1f'; x.fillRect(-0.8, -10, 1.6, 10); box(x, -7, -17, 14, 8, 1.5, '#c98a4c', '#6b3e1f', 0.8); x.fillStyle = '#6b3e1f'; x.beginPath(); x.moveTo(-3, -13); x.lineTo(2, -13); x.lineTo(2, -15); x.lineTo(5, -13); x.lineTo(2, -11); x.lineTo(2, -13); x.fill(); break; }
        case 'lamp': { x.fillStyle = '#3a3440'; x.fillRect(-0.9, -32, 1.8, 32); rr(x, -3, -2, 6, 2, 1); x.fill(); x.fillStyle = '#3a3440'; rr(x, -3.5, -38, 7, 7, 1.5); x.fill(); x.fillStyle = '#ffd77a'; rr(x, -2.5, -37, 5, 5, 1); x.fill(); break; }
        case 'cloudp': { x.fillStyle = T || '#ffffff'; [[-18, -4, 12, 8], [0, -10, 16, 12], [16, -5, 12, 8], [-6, 0, 22, 7]].forEach(([a, b, rx, ry]) => { blob(x, a, b, rx, ry); x.fill(); }); break; }
      }
    });
  }

  /* ── backgrounds ── */
  function skyGrad(ctx, th, VH) {
    const g = ctx.createLinearGradient(0, 0, 0, VH); g.addColorStop(0, th.sky[0]); g.addColorStop(0.55, th.sky[1]); g.addColorStop(1, th.sky[2]); return g;
  }
  function peakFn(u, seed) {
    const p = u / 110, i = Math.floor(p); let m = 0;
    for (let k = i - 1; k <= i + 2; k++) { const c = (k + 0.2 + 0.6 * hash1(k * 3.1 + seed)) * 110, h = 0.45 + 0.55 * hash1(k * 7.7 + seed), w = 60 + 50 * hash1(k * 1.3 + seed); m = Math.max(m, h * Math.max(0, 1 - Math.abs(u - c) / w)); }
    return m + 0.04 * vnoise(u * 0.08 + seed);
  }
  const hillFn = (u, seed) => 0.55 * vnoise(u * 0.012 + seed) + 0.3 * vnoise(u * 0.031 + seed * 2) + 0.15 * vnoise(u * 0.07 + seed * 3);
  function mesaFn(u, seed) { const p = u / 140, i = Math.floor(p), f = p - i; const h = hash1(i * 5.3 + seed); if (h < 0.3) return 0.15; const e = 0.12; const s = f < e ? f / e : f > 1 - e ? (1 - f) / e : 1; return 0.15 + Math.min(1, s) * (0.5 + 0.5 * hash1(i * 2.7 + seed)) * 0.85; }
  function ridge(ctx, VW, VH, off, base, amp, fn, fill, seed) {
    ctx.beginPath(); ctx.moveTo(-4, VH + 4);
    for (let x = -4; x <= VW + 8; x += 4) ctx.lineTo(x, base - amp * fn(x + off, seed));
    ctx.lineTo(VW + 8, VH + 4); ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
  }
  function drawBG(ctx, themeName, cam, VW, VH, t) {
    const th = THEMES[themeName];
    ctx.fillStyle = skyGrad(ctx, th, VH); ctx.fillRect(0, 0, VW, VH);
    if (th.stars) { for (let i = 0; i < 70; i++) { const x = ((hash1(i) * 1200 - cam * 0.01) % VW + VW) % VW, y = hash1(i + 99) * VH * 0.6; ctx.globalAlpha = th.stars * (0.35 + 0.65 * Math.abs(Math.sin(t * 0.02 + i))); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, 0.4 + hash1(i + 7) * 0.7, 0, 7); ctx.fill(); } ctx.globalAlpha = 1; }
    if (th.sun) { const [sx, sy, sc, big] = th.sun; const X = VW * sx, Y = VH * sy, R = 16 * (big || 1); glow(ctx, X, Y, R * 5, sc, 0.55); ctx.fillStyle = sc; ctx.beginPath(); ctx.arc(X, Y, R, 0, 7); ctx.fill(); }
    for (const L of th.layers) {
      const off = cam * L.f, seed = L.seed || 0;
      switch (L.k) {
        case 'clouds': for (let i = 0; i < 7; i++) { const span = VW + 160, x = ((i * 233 - off - t * 0.04 * (1 + i % 3)) % span + span) % span - 80, y = (L.y || 50) + (i * 29) % 46; const sp = prop('cloudp', L.tint); ctx.globalAlpha = 0.85; const sc = 0.6 + (i % 3) * 0.25; ctx.drawImage(sp.c, x - sp.ox * sc, y - sp.oy * sc, sp.w * sc, sp.h * sc); } ctx.globalAlpha = 1; break;
        case 'mountains': {
          ridge(ctx, VW, VH, off, L.y, L.h, peakFn, L.c, seed);
          if (L.snow) {
            ctx.save(); ctx.beginPath(); ctx.moveTo(-4, VH + 4); for (let x = -4; x <= VW + 8; x += 4) ctx.lineTo(x, L.y - L.h * peakFn(x + off, seed)); ctx.lineTo(VW + 8, VH + 4); ctx.closePath(); ctx.clip();
            ctx.beginPath(); ctx.moveTo(-4, -4); for (let x = -4; x <= VW + 8; x += 6) ctx.lineTo(x, L.y - L.h * (0.6 + 0.07 * Math.sin((x + off) * 0.3) + 0.04 * vnoise((x + off) * 0.2))); ctx.lineTo(VW + 8, -4); ctx.closePath(); ctx.fillStyle = L.snow; ctx.fill();
            ctx.fillStyle = 'rgba(255,255,255,0.10)'; ctx.fillRect(0, L.y - L.h * 0.3, VW, L.h); ctx.restore();
          }
          break;
        }
        case 'hills': case 'dunes': {
          const fill = ctx.createLinearGradient(0, L.y - L.h, 0, VH); fill.addColorStop(0, L.c); fill.addColorStop(1, shade(L.c, -0.18));
          ridge(ctx, VW, VH, off, L.y, L.h, hillFn, fill, seed);
          if (L.hi) { ctx.strokeStyle = L.hi; ctx.lineWidth = 1.4; ctx.beginPath(); for (let x = -4; x <= VW + 8; x += 4) { const y = L.y - L.h * hillFn(x + off, seed); x === -4 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); } ctx.stroke(); }
          if (L.tree || L.prop) {
            const step = 46;
            for (let k = Math.floor((off - 60) / step); k <= Math.floor((off + VW + 60) / step); k++) {
              const r = hash1(k * 9.1 + seed); const u = k * step + r * 30, x = u - off, y = L.y - L.h * hillFn(u, seed) + 2;
              if (L.prop && r > 0.93) { stamp(ctx, prop(L.prop, L.prop === 'palm' ? shade(L.c, -0.25) : L.tree ? shade(L.tree, 0.15) : null), x, y); continue; }
              if (L.tree && r < 0.55) { const sp = prop(L.treeKind || 'tree', L.tree); const sc = 0.45 + r * 0.5; ctx.drawImage(sp.c, x - sp.ox * sc, y - sp.oy * sc, sp.w * sc, sp.h * sc); if (r < 0.25) ctx.drawImage(sp.c, x + 10 - sp.ox * sc * 0.8, y - sp.oy * sc * 0.8, sp.w * sc * 0.8, sp.h * sc * 0.8); }
            }
          }
          break;
        }
        case 'mesas': { const fill = ctx.createLinearGradient(0, L.y - L.h, 0, VH); fill.addColorStop(0, L.c); fill.addColorStop(1, shade(L.c, -0.25)); ridge(ctx, VW, VH, off, L.y, L.h, mesaFn, fill, seed); break; }
        case 'pyramids': {
          for (let k = Math.floor((off - 200) / 260); k <= Math.floor((off + VW + 200) / 260); k++) {
            const r = hash1(k * 4.4 + seed); if (r < 0.25) continue; const cx = k * 260 + r * 80 - off, h = 40 + r * 45;
            ctx.fillStyle = L.c; ctx.beginPath(); ctx.moveTo(cx - h * 1.1, L.y); ctx.lineTo(cx, L.y - h); ctx.lineTo(cx + h * 1.1, L.y); ctx.fill();
            ctx.fillStyle = L.c2; ctx.beginPath(); ctx.moveTo(cx, L.y - h); ctx.lineTo(cx + h * 1.1, L.y); ctx.lineTo(cx + h * 0.25, L.y); ctx.fill();
          }
          ctx.fillStyle = L.c; ctx.fillRect(0, L.y - 1, VW, VH);
          break;
        }
        case 'trunks': {
          for (let k = Math.floor((off - 80) / 70); k <= Math.floor((off + VW + 80) / 70); k++) {
            const r = hash1(k * 6.6 + seed); const cx = k * 70 + r * 30 - off, w = 10 + r * 14;
            const g = ctx.createLinearGradient(cx - w / 2, 0, cx + w / 2, 0); g.addColorStop(0, shade(L.c, -0.25)); g.addColorStop(0.5, L.c); g.addColorStop(1, shade(L.c, -0.3));
            ctx.fillStyle = g; ctx.fillRect(cx - w / 2, 0, w, VH);
            ctx.fillStyle = L.leaf; for (let j = 0; j < 3; j++) { ctx.beginPath(); ctx.ellipse(cx + (hash1(k + j) - 0.5) * 40, 10 + j * 14 + r * 20, 22 + j * 4, 12, 0, 0, 7); ctx.fill(); }
          }
          break;
        }
        case 'canopy': { ctx.fillStyle = L.c; ctx.beginPath(); ctx.moveTo(0, 0); for (let x = 0; x <= VW + 8; x += 6) ctx.lineTo(x, 16 + 12 * vnoise((x + off) * 0.05) + 6 * Math.sin((x + off) * 0.11)); ctx.lineTo(VW + 8, 0); ctx.fill(); break; }
        case 'cave': {
          const top = (u) => 18 + 30 * vnoise(u * 0.03 + seed) + 18 * Math.max(0, Math.sin(u * 0.09 + seed)) ** 6;
          ctx.fillStyle = L.c; ctx.beginPath(); ctx.moveTo(-4, -4); for (let x = -4; x <= VW + 8; x += 4) ctx.lineTo(x, top(x + off)); ctx.lineTo(VW + 8, -4); ctx.fill();
          ctx.beginPath(); ctx.moveTo(-4, VH + 4); for (let x = -4; x <= VW + 8; x += 4) ctx.lineTo(x, VH - 40 - 40 * vnoise((x + off) * 0.02 + seed * 2) - 25 * Math.max(0, Math.sin((x + off) * 0.07)) ** 8); ctx.lineTo(VW + 8, VH + 4); ctx.fill();
          break;
        }
        case 'crystals': {
          for (let k = Math.floor((off - 60) / 90); k <= Math.floor((off + VW + 60) / 90); k++) {
            const r = hash1(k * 8.8 + seed), x = k * 90 + r * 50 - off, y = VH - 50 - r * 50, col = r > 0.5 ? L.c : L.c2;
            glow(ctx, x, y - 8, 28, col, 0.35 + 0.15 * Math.sin(t * 0.03 + k));
            const sp = prop('crystal', null); ctx.globalAlpha = 0.75; ctx.drawImage(sp.c, x - sp.ox * 1.6, y - sp.oy * 1.6, sp.w * 1.6, sp.h * 1.6); ctx.globalAlpha = 1;
          }
          break;
        }
        case 'castle': {
          for (let k = Math.floor((off - 120) / 110); k <= Math.floor((off + VW + 120) / 110); k++) {
            const r = hash1(k * 3.3 + seed), x = k * 110 + r * 40 - off, w = 26 + r * 20, h = 90 + r * 80, base = VH;
            ctx.fillStyle = L.c; ctx.fillRect(x - w / 2, base - h, w, h);
            for (let j = 0; j < 4; j++) ctx.fillRect(x - w / 2 + j * (w / 3.5), base - h - 6, w / 7, 6);
            ctx.beginPath(); ctx.moveTo(x - w / 2 - 3, base - h - 6); ctx.lineTo(x, base - h - 30 - r * 20); ctx.lineTo(x + w / 2 + 3, base - h - 6); ctx.fill();
            ctx.fillStyle = L.win; ctx.globalAlpha = 0.55 + 0.3 * Math.sin(t * 0.05 + k * 2); rr(ctx, x - 3, base - h + 20, 6, 10, 3); ctx.fill(); if (r > 0.5) { rr(ctx, x - 3, base - h + 50, 6, 10, 3); ctx.fill(); } ctx.globalAlpha = 1;
            ctx.fillStyle = L.c; ctx.fillRect(x + w / 2, base - h * 0.45, 110 - w, h * 0.45);
          }
          break;
        }
        case 'fog': { for (let i = 0; i < 4; i++) { const y = VH - 60 + i * 14, x = ((t * 0.1 * (i + 1) - off) % 200); ctx.fillStyle = rgba(L.c, 0.12); for (let k = -1; k < VW / 200 + 2; k++) { ctx.beginPath(); ctx.ellipse(x + k * 200 + i * 40, y, 120, 14, 0, 0, 7); ctx.fill(); } } break; }
        case 'lavaglow': { const g = ctx.createLinearGradient(0, VH * 0.55, 0, VH); g.addColorStop(0, 'rgba(255,90,30,0)'); g.addColorStop(1, rgba(L.c || '#ff5a1f', 0.35 + 0.06 * Math.sin(t * 0.05))); ctx.fillStyle = g; ctx.fillRect(0, VH * 0.55, VW, VH * 0.45); break; }
        case 'glyphwall': {
          ctx.fillStyle = L.c; ctx.fillRect(0, 0, VW, VH);
          ctx.strokeStyle = L.c2; ctx.lineWidth = 1.2;
          for (let k = Math.floor((off - 40) / 40); k <= Math.floor((off + VW + 40) / 40); k++) for (let j = 0; j < 6; j++) {
            const x = k * 40 - off, y = 18 + j * 36, r = hash1(k * 11 + j);
            ctx.strokeRect(x + 2, y, 36, 34);
            ctx.beginPath(); if (r < 0.33) { ctx.arc(x + 20, y + 14, 6, 0, 7); ctx.moveTo(x + 20, y + 20); ctx.lineTo(x + 20, y + 30); } else if (r < 0.66) { ctx.moveTo(x + 10, y + 28); ctx.lineTo(x + 20, y + 6); ctx.lineTo(x + 30, y + 28); } else { ctx.ellipse(x + 20, y + 16, 10, 5, 0, 0, 7); ctx.moveTo(x + 22, y + 16); ctx.arc(x + 20, y + 16, 2, 0, 7); } ctx.stroke();
          }
          break;
        }
        case 'pillars': {
          for (let k = Math.floor((off - 80) / 96); k <= Math.floor((off + VW + 80) / 96); k++) {
            const x = k * 96 - off, w = 22;
            const g = ctx.createLinearGradient(x - w / 2, 0, x + w / 2, 0); g.addColorStop(0, shade(L.c, -0.3)); g.addColorStop(0.45, L.c2); g.addColorStop(1, shade(L.c, -0.35));
            ctx.fillStyle = g; ctx.fillRect(x - w / 2, 0, w, VH);
            ctx.fillStyle = shade(L.c, -0.4); ctx.fillRect(x - w / 2 - 4, 30, w + 8, 6);
            if (L.torch && hash1(k) > 0.4) { const fy = 92 + Math.sin(t * 0.3 + k) * 1; glow(ctx, x + 16, fy, 30, '#ffb347', 0.55); ctx.fillStyle = '#4a2c16'; ctx.fillRect(x + 14.5, fy, 3, 10); ctx.fillStyle = '#ffb347'; ctx.beginPath(); ctx.ellipse(x + 16, fy - 2, 3, 5 + Math.sin(t * 0.4 + k), 0, 0, 7); ctx.fill(); ctx.fillStyle = '#fff2b0'; ctx.beginPath(); ctx.ellipse(x + 16, fy - 1, 1.4, 2.5, 0, 0, 7); ctx.fill(); }
          }
          break;
        }
        case 'cloudsea': {
          const fill = ctx.createLinearGradient(0, L.y - 30, 0, VH); fill.addColorStop(0, L.c); fill.addColorStop(1, shade(L.c, -0.12));
          ctx.fillStyle = fill; ctx.beginPath(); ctx.moveTo(-4, VH + 4);
          for (let x = -4; x <= VW + 8; x += 4) { const u = x + off + t * 0.05; ctx.lineTo(x, L.y - 14 * Math.abs(Math.sin(u * 0.03)) - 8 * vnoise(u * 0.05)); }
          ctx.lineTo(VW + 8, VH + 4); ctx.closePath(); ctx.fill();
          break;
        }
        case 'aurora': {
          ctx.save(); ctx.globalCompositeOperation = 'lighter';
          ['#30ffb0', '#4fa8ff', '#c27bff'].forEach((c, k) => {
            const g = ctx.createLinearGradient(0, 20, 0, 140); g.addColorStop(0, rgba(c, 0)); g.addColorStop(0.5, rgba(c, 0.22)); g.addColorStop(1, rgba(c, 0));
            ctx.fillStyle = g; ctx.beginPath();
            for (let x = -4; x <= VW + 8; x += 6) { const y = 50 + k * 16 + Math.sin((x + cam * 0.05) * 0.015 + t * 0.008 + k * 2) * 22; x === -4 ? ctx.moveTo(x, y - 40) : ctx.lineTo(x, y - 40); }
            for (let x = VW + 8; x >= -4; x -= 6) { const y = 50 + k * 16 + Math.sin((x + cam * 0.05) * 0.015 + t * 0.008 + k * 2) * 22; ctx.lineTo(x, y + 30); }
            ctx.fill();
          });
          ctx.restore(); break;
        }
      }
    }
    if (th.rays) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 4; i++) {
        const x0 = VW * (0.45 + i * 0.16) + Math.sin(t * 0.005 + i) * 12, a = 0.05 + 0.03 * Math.sin(t * 0.01 + i * 2);
        const g = ctx.createLinearGradient(0, 0, 0, VH); g.addColorStop(0, `rgba(255,250,220,${a})`); g.addColorStop(1, 'rgba(255,250,220,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x0, -5); ctx.lineTo(x0 + 22, -5); ctx.lineTo(x0 - 50, VH); ctx.lineTo(x0 - 100, VH); ctx.fill();
      }
      ctx.restore();
    }
    if (th.haze) { const g = ctx.createLinearGradient(0, VH * 0.5, 0, VH); g.addColorStop(0, 'rgba(255,230,190,0)'); g.addColorStop(1, 'rgba(255,230,190,0.18)'); ctx.fillStyle = g; ctx.fillRect(0, VH * 0.5, VW, VH * 0.5); }
  }

  /* ambient particles (screen space, stateless) */
  function drawAmbient(ctx, themeName, cam, VW, VH, t) {
    const k = (THEMES[themeName] || {}).amb || themeName; if (!k) return;
    const N = { snow: 55, pollen: 26, leaves: 16, spores: 30, dust: 30, embers: 34, fireflies: 22, sparkle: 26 }[k] || 0;
    for (let i = 0; i < N; i++) {
      const h1 = hash1(i * 3.7), h2 = hash1(i * 9.1), h3 = hash1(i * 1.9), par = 0.6 + h3 * 0.8;
      let x, y;
      if (k === 'snow') { x = h1 * VW + Math.sin(t * 0.02 + i) * 12 - cam * par * 0.5 + t * 0.15; y = (h2 * VH + t * (0.35 + h3 * 0.5)) % (VH + 10) - 5; }
      else if (k === 'embers') { x = h1 * VW - cam * par * 0.4 + Math.sin(t * 0.03 + i) * 8; y = VH - ((h2 * VH + t * (0.3 + h3 * 0.5)) % (VH + 10)); }
      else if (k === 'dust') { x = h1 * VW - cam * par * 0.6 - t * (0.6 + h3); y = h2 * VH * 0.9 + Math.sin(t * 0.02 + i) * 6; }
      else if (k === 'leaves') { x = h1 * VW - cam * par * 0.5 - t * 0.2 + Math.sin(t * 0.02 + i) * 20; y = (h2 * VH + t * (0.25 + h3 * 0.3)) % (VH + 10) - 5; }
      else { x = h1 * VW - cam * par * 0.3 + Math.sin(t * 0.01 + i * 2) * 14; y = h2 * VH + Math.cos(t * 0.013 + i) * 10; }
      x = ((x % (VW + 20)) + VW + 20) % (VW + 20) - 10;
      switch (k) {
        case 'snow': ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.beginPath(); ctx.arc(x, y, 0.6 + h3 * 1.1, 0, 7); ctx.fill(); break;
        case 'pollen': glow(ctx, x, y, 3, '#fff3b0', 0.5); break;
        case 'leaves': ctx.save(); ctx.translate(x, y); ctx.rotate(t * 0.03 + i); ctx.fillStyle = i % 2 ? '#7fc65a' : '#c9a646'; ctx.beginPath(); ctx.ellipse(0, 0, 2.2, 1, 0, 0, 7); ctx.fill(); ctx.restore(); break;
        case 'spores': glow(ctx, x, y, 3.5, i % 2 ? '#7ff0e0' : '#e08bff', 0.5 + 0.3 * Math.sin(t * 0.05 + i)); break;
        case 'dust': ctx.fillStyle = 'rgba(255,230,180,0.45)'; ctx.fillRect(x, y, 2 + h3 * 3, 0.6); break;
        case 'embers': glow(ctx, x, y, 2.6, '#ff9a3a', 0.6 + 0.3 * Math.sin(t * 0.1 + i)); break;
        case 'fireflies': glow(ctx, x, y, 4, '#d8ff8a', 0.25 + 0.5 * Math.max(0, Math.sin(t * 0.04 + i * 1.3))); break;
        case 'sparkle': { const a = Math.max(0, Math.sin(t * 0.05 + i * 1.7)); ctx.fillStyle = `rgba(220,245,255,${a})`; ctx.fillRect(x - 1.5, y - 0.25, 3, 0.5); ctx.fillRect(x - 0.25, y - 1.5, 0.5, 3); break; }
      }
    }
  }
  function vignette(ctx, VW, VH, dark) {
    const sp = sprite('vig|' + Math.round(VW) + '|' + (dark ? 1 : 0), VW, VH, 0, 0, (x) => {
      const g = x.createRadialGradient(VW / 2, VH / 2, VH * 0.35, VW / 2, VH / 2, VW * 0.7); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,10,${dark ? 0.55 : 0.28})`);
      x.fillStyle = g; x.fillRect(0, 0, VW, VH);
    });
    ctx.drawImage(sp.c, 0, 0, VW, VH);
  }

  /* icons for the HTML UI */
  const iconCache = {};
  function icon(name, px, fn) {
    if (iconCache[name]) return iconCache[name];
    const c = mkc(px, px), x = c.getContext('2d'); x.scale(px / 20, px / 20); x.translate(10, 10); x.lineJoin = 'round'; x.lineCap = 'round'; fn(x);
    return (iconCache[name] = c.toDataURL());
  }

  return { setScale, get S() { return S; }, sprite, stamp, terrain, block, hazardCols, prop, drawBG, drawAmbient, vignette, glow, glowSprite, icon, rr, blob, mix, shade, rgba };
})();
