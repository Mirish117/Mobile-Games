'use strict';
/* Textures for the Phaser view: atlas frames from the hand-painted sprite sheets, procedural glow / particle /
   prop textures, and a per-stage tileset built from the DORAN kit terrain tiles (auto-tiled, edge-extruded). */
const DK = 28 / 89; // world units per sprite-sheet pixel (Doran's idle frame is 28 units tall)
const ART2 = {
  registerAtlas(scene) {
    const tex = scene.textures.get('spr');
    for (const k in ATLAS) ATLAS[k].forEach((f, i) => tex.add(k + '#' + i, 0, f[0], f[1], f[2], f[3]));
    const bt = scene.textures.get('bosses');
    for (const b in BOSS_RIG) for (const n in BOSS_RIG[b].parts) { const s = BOSS_RIG[b].parts[n].src; bt.add(b + ':' + n, 0, s[0], s[1], s[2], s[3]); }
  },
  frame(key, i) { const a = ATLAS[key]; if (!a) return null; const n = Math.max(0, Math.min(a.length - 1, i | 0)); return { name: key + '#' + n, f: a[n] }; },
  canvas(scene, key, w, h, draw) { if (scene.textures.exists(key)) return; const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); scene.textures.addCanvas(key, c); },

  makeFx(scene) {
    const C2 = (k, w, h, f) => this.canvas(scene, k, w, h, f);
    C2('glow', 128, 128, (g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.25, 'rgba(255,255,255,0.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
    C2('dot', 32, 32, (g) => { const r = g.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, '#fff'); r.addColorStop(0.5, 'rgba(255,255,255,0.8)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); });
    C2('smoke', 64, 64, (g) => { for (let i = 0; i < 7; i++) { const x = 20 + Math.random() * 24, y = 20 + Math.random() * 24, r = g.createRadialGradient(x, y, 0, x, y, 22); r.addColorStop(0, 'rgba(255,255,255,0.5)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); } });
    C2('spark', 64, 16, (g) => { const r = g.createLinearGradient(0, 0, 64, 0); r.addColorStop(0, 'rgba(255,255,255,0)'); r.addColorStop(0.7, 'rgba(255,255,255,0.9)'); r.addColorStop(1, '#fff'); g.fillStyle = r; g.beginPath(); g.moveTo(0, 8); g.lineTo(56, 3); g.lineTo(64, 8); g.lineTo(56, 13); g.closePath(); g.fill(); });
    C2('ring', 128, 128, (g) => { g.strokeStyle = '#fff'; g.lineWidth = 6; g.shadowColor = '#fff'; g.shadowBlur = 10; g.beginPath(); g.arc(64, 64, 52, 0, Math.PI * 2); g.stroke(); });
    C2('heart', 64, 64, (g) => { g.translate(32, 34); g.fillStyle = '#ff4a5a'; g.strokeStyle = '#4a0a14'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 20); g.bezierCurveTo(-30, 0, -22, -24, 0, -10); g.bezierCurveTo(22, -24, 30, 0, 0, 20); g.closePath(); g.fill(); g.stroke(); g.fillStyle = 'rgba(255,255,255,0.6)'; g.beginPath(); g.ellipse(-9, -8, 5, 3, -0.6, 0, Math.PI * 2); g.fill(); });
    C2('yoku', 64, 64, (g) => { // timed block: carved rune stone with a glowing sigil
      const r = g.createLinearGradient(0, 0, 0, 64); r.addColorStop(0, '#6f7f98'); r.addColorStop(1, '#3a4258'); g.fillStyle = r; g.fillRect(2, 2, 60, 60);
      g.strokeStyle = '#1c2030'; g.lineWidth = 4; g.strokeRect(2, 2, 60, 60); g.strokeStyle = 'rgba(255,255,255,0.25)'; g.lineWidth = 2; g.beginPath(); g.moveTo(6, 58); g.lineTo(6, 6); g.lineTo(58, 6); g.stroke();
      g.shadowColor = '#5fe0ff'; g.shadowBlur = 12; g.strokeStyle = '#9ff0ff'; g.lineWidth = 4; g.beginPath(); g.moveTo(32, 14); g.lineTo(46, 32); g.lineTo(32, 50); g.lineTo(18, 32); g.closePath(); g.moveTo(32, 22); g.lineTo(32, 42); g.stroke(); });
    C2('door', 64, 192, (g) => { // iron portcullis
      g.fillStyle = '#20182a'; g.fillRect(0, 0, 64, 192);
      for (let x = 6; x < 64; x += 14) { const r = g.createLinearGradient(x, 0, x + 8, 0); r.addColorStop(0, '#5a5f6e'); r.addColorStop(0.5, '#b8bccb'); r.addColorStop(1, '#4a4e5c'); g.fillStyle = r; g.fillRect(x, 0, 8, 192); }
      for (let y = 10; y < 192; y += 30) { g.fillStyle = '#6a6f80'; g.fillRect(0, y, 64, 6); g.fillStyle = '#2a2e3a'; g.fillRect(0, y + 6, 64, 2); }
      g.fillStyle = '#c9a45a'; g.fillRect(0, 0, 64, 6); g.fillRect(0, 186, 64, 6); });
    C2('crumble', 64, 64, (g) => { const r = g.createLinearGradient(0, 0, 0, 64); r.addColorStop(0, '#9a7a52'); r.addColorStop(1, '#5a4228'); g.fillStyle = r; g.fillRect(1, 1, 62, 62); g.fillStyle = '#7fae4a'; g.fillRect(1, 1, 62, 10);
      g.strokeStyle = '#2e1e10'; g.lineWidth = 3; g.strokeRect(1, 1, 62, 62); g.beginPath(); g.moveTo(12, 14); g.lineTo(24, 30); g.lineTo(18, 46); g.moveTo(24, 30); g.lineTo(42, 34); g.lineTo(50, 54); g.moveTo(42, 34); g.lineTo(52, 18); g.stroke(); });
    C2('wave', 96, 128, (g) => { // charged sword crescent
      g.shadowColor = '#ffd36a'; g.shadowBlur = 18; const r = g.createLinearGradient(0, 0, 96, 0); r.addColorStop(0, 'rgba(255,240,190,0)'); r.addColorStop(0.6, 'rgba(255,230,150,0.85)'); r.addColorStop(1, '#fff8e0'); g.fillStyle = r;
      g.beginPath(); g.moveTo(20, 8); g.quadraticCurveTo(110, 64, 20, 120); g.quadraticCurveTo(70, 64, 20, 8); g.fill(); });
    C2('shock', 64, 64, (g) => { g.shadowColor = '#ffb46a'; g.shadowBlur = 10; const r = g.createLinearGradient(0, 64, 0, 0); r.addColorStop(0, 'rgba(255,220,160,0.95)'); r.addColorStop(1, 'rgba(255,140,60,0)'); g.fillStyle = r; g.beginPath(); g.moveTo(4, 64); g.quadraticCurveTo(14, 10, 32, 2); g.quadraticCurveTo(50, 10, 60, 64); g.fill(); });
    C2('bar', 8, 8, (g) => { g.fillStyle = '#fff'; g.fillRect(0, 0, 8, 8); });
  },

  /* ── terrain ── */
  buildTiles(scene, lv, kit, id) {
    const kt = scene.textures.get('kt_' + kit).getSourceImage(), spr = scene.textures.get('spr').getSourceImage();
    const solid = c => c === C.SOLID || c === C.VOID;
    const keys = new Map(), list = [], data = [];
    const add = (k, draw) => { if (!keys.has(k)) { keys.set(k, list.length); list.push(draw); } return keys.get(k); };
    for (let ty = 0; ty < lv.GH; ty++) {
      const row = [];
      for (let tx = 0; tx < lv.GW; tx++) {
        const c = lv.cell(tx, ty); let idx = -1;
        if (solid(c)) {
          const top = !solid(lv.cell(tx, ty - 1)) && ty > 0, L = !solid(lv.cell(tx - 1, ty)), R = !solid(lv.cell(tx + 1, ty)), B = ty < lv.GH - 1 && !solid(lv.cell(tx, ty + 1));
          let d = 0; if (!top) while (d < 3 && solid(lv.cell(tx, ty - d - 1)) && ty - d - 1 >= 0) d++;
          const v = c === C.VOID, fl = (tx * 7 + ty * 3) % 2, tv = (tx * 5 + ty) % 3;
          idx = add(`s${+top}${+L}${+R}${+B}${d}${+v}${fl}${top ? tv : 0}`, g => this.wall(g, kt, { top, L, R, B, d, v, fl, tv }));
        } else if (c === C.ONEWAY) {
          const le = lv.cell(tx - 1, ty) !== C.ONEWAY, re = lv.cell(tx + 1, ty) !== C.ONEWAY;
          idx = add(`o${+le}${+re}`, g => this.beam(g, spr, le, re));
        } else if (c === C.LADDER) {
          const bg = solid(lv.cell(tx - 1, ty)) && solid(lv.cell(tx + 1, ty));
          idx = add(`L${+bg}`, g => this.ladder(g, kt, bg, kit));
        } else if (c === C.SPIKE) {
          const ceil = solid(lv.cell(tx, ty - 1)) && !solid(lv.cell(tx, ty + 1));
          idx = add(`^${+ceil}`, g => this.spikes(g, spr, ceil, kit));
        }
        row.push(idx);
      }
      data.push(row);
    }
    // tileset canvas: 64px tiles, 2px extruded borders (no seams when the camera zooms)
    const P = 2, S = 64 + P * 2, cols = 16, rows = Math.ceil(list.length / cols);
    const cv = document.createElement('canvas'); cv.width = cols * S; cv.height = Math.max(1, rows) * S; const g = cv.getContext('2d');
    const tmp = document.createElement('canvas'); tmp.width = tmp.height = 64; const tg = tmp.getContext('2d');
    list.forEach((draw, i) => {
      tg.clearRect(0, 0, 64, 64); tg.save(); draw(tg); tg.restore();
      const x = (i % cols) * S, y = Math.floor(i / cols) * S;
      g.drawImage(tmp, 0, 0, 64, 64, x, y, S, S); // stretched copy = extruded edges
      g.clearRect(x + P, y + P, 64, 64); g.drawImage(tmp, x + P, y + P);
    });
    const key = 'ts_' + id; if (scene.textures.exists(key)) scene.textures.remove(key);
    scene.textures.addCanvas(key, cv);
    const map = scene.make.tilemap({ data, tileWidth: 64, tileHeight: 64 });
    const ts = map.addTilesetImage(key, key, 64, 64, P, P * 2);
    const layer = map.createLayer(0, ts, 0, 0); layer.setScale(T / 64);
    return layer;
  },
  wall(g, kt, o) {
    if (o.fl) { g.translate(64, 0); g.scale(-1, 1); }
    g.drawImage(kt, 192, 0, 64, 64, 0, 0, 64, 64);
    if (o.fl) { g.setTransform(1, 0, 0, 1, 0, 0); }
    if (o.v) { g.fillStyle = 'rgba(6,4,12,0.55)'; g.fillRect(0, 0, 64, 64); return; }
    if (o.d) { g.fillStyle = `rgba(8,6,14,${Math.min(0.5, o.d * 0.13)})`; g.fillRect(0, 0, 64, 64); }
    if (o.top) { const id = o.L && o.R ? 4 : o.L ? 1 : o.R ? 2 : [0, 0, 1][o.tv]; g.drawImage(kt, id * 64, 0, 64, 64, 0, 0, 64, 46); }
    const edge = (x0, y0, x1, y1, a) => { const r = g.createLinearGradient(x0, y0, x1, y1); r.addColorStop(0, `rgba(0,0,0,${a})`); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, o.top ? 24 : 0, 64, o.top ? 40 : 64); };
    if (o.L) edge(0, 0, 14, 0, 0.45); if (o.R) edge(64, 0, 50, 0, 0.45);
    if (o.B) { const r = g.createLinearGradient(0, 64, 0, 40); r.addColorStop(0, 'rgba(0,0,0,0.5)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 34, 64, 30); }
  },
  beam(g, spr, le, re) {
    const f = ATLAS.beam[0], [sx, sy, w, h] = f, H = 26;
    if (le && re) g.drawImage(spr, sx, sy, w, h, 0, 0, 64, H);
    else if (le) g.drawImage(spr, sx, sy, w * 0.45, h, 0, 0, 64, H);
    else if (re) g.drawImage(spr, sx + w * 0.55, sy, w * 0.45, h, 0, 0, 64, H);
    else g.drawImage(spr, sx + w * 0.3, sy, w * 0.4, h, 0, 0, 64, H);
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, H, 64, 4);
  },
  ladder(g, kt, bg, kit) {
    if (bg) { g.drawImage(kt, 192, 0, 64, 64, 0, 0, 64, 64); g.fillStyle = 'rgba(6,4,12,0.62)'; g.fillRect(0, 0, 64, 64); }
    const rail = (x) => { const r = g.createLinearGradient(x, 0, x + 9, 0); r.addColorStop(0, '#4a2e16'); r.addColorStop(0.5, '#9a6a3a'); r.addColorStop(1, '#3a2410'); g.fillStyle = r; g.fillRect(x, 0, 9, 64); };
    rail(10); rail(45);
    for (let y = 8; y < 64; y += 21) { g.fillStyle = '#7a4e26'; g.fillRect(14, y, 36, 7); g.fillStyle = '#b07a44'; g.fillRect(14, y, 36, 2); g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(14, y + 7, 36, 2); }
    if (kit === 'forest') { g.fillStyle = '#5f9a3a'; for (let i = 0; i < 6; i++) { const y = (i * 23 + 7) % 64, x = i % 2 ? 8 : 50; g.beginPath(); g.ellipse(x, y, 7, 3.5, i % 2 ? -0.6 : 0.6, 0, Math.PI * 2); g.fill(); } }
  },
  spikes(g, spr, ceil, kit) {
    const f = ATLAS[kit === 'forest' ? 'woodspikes' : 'metalspikes'][0];
    if (ceil) { g.translate(0, 64); g.scale(1, -1); }
    g.drawImage(spr, f[0], f[1], f[2], f[3], -2, 8, 68, 56);
  },
  /* the far panorama mirrored side by side so it tiles without a seam */
  mirrored(scene, key, out) {
    if (scene.textures.exists(out)) return;
    const im = scene.textures.get(key).getSourceImage(), c = document.createElement('canvas'); c.width = im.width * 2; c.height = im.height;
    const g = c.getContext('2d'); g.drawImage(im, 0, 0); g.translate(im.width * 2, 0); g.scale(-1, 1); g.drawImage(im, 0, 0);
    scene.textures.addCanvas(out, c);
  },
  /* dark rock backdrop for caves and tree interiors */
  cave(scene, kit) {
    const key = 'cave_' + kit; if (scene.textures.exists(key)) return key;
    const kt = scene.textures.get('kt_' + kit).getSourceImage(), c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.save(); if ((x + y) % 2) { g.translate(x * 64 + 64, y * 64); g.scale(-1, 1); g.drawImage(kt, 192, 0, 64, 64, 0, 0, 64, 64); } else g.drawImage(kt, 192, 0, 64, 64, x * 64, y * 64, 64, 64); g.restore(); }
    g.fillStyle = 'rgba(10,8,22,0.6)'; g.fillRect(0, 0, 256, 256);
    scene.textures.addCanvas(key, c); return key;
  },
};
