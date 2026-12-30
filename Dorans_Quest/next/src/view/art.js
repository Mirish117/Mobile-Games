'use strict';
/* Textures for the Phaser view: atlas frames from the hand-painted sprite sheets, procedural glow / particle /
   prop textures, and a per-stage tileset built from the DORAN kit terrain tiles (auto-tiled, edge-extruded). */
const DK = 28 / 89; // world units per sprite-sheet pixel (Doran's idle frame is 28 units tall)
const ART2 = {
  registerAtlas(scene) {
    const tex = scene.textures.get('spr');
    for (const k in ATLAS) ATLAS[k].forEach((f, i) => { if (f[5] !== 1) tex.add(k + '#' + i, 0, f[0], f[1], f[2], f[3]); }); // sheet-2 frames live on spr2
    if (scene.textures.exists('spr2')) { const t2 = scene.textures.get('spr2'); for (const k in ATLAS2) ATLAS2[k].forEach((f, i) => t2.add(k + '#' + i, 0, f[0], f[1], f[2], f[3])); }
    const bt = scene.textures.get('bosses');
    for (const b in BOSS_RIG) for (const n in BOSS_RIG[b].parts) { const s = BOSS_RIG[b].parts[n].src; bt.add(b + ':' + n, 0, s[0], s[1], s[2], s[3]); }
  },
  frame(key, i) { const a = ATLAS[key] || (typeof ATLAS2 !== 'undefined' && ATLAS2[key]); if (!a) return null; const n = Math.max(0, Math.min(a.length - 1, i | 0)), f = a[n]; return { name: key + '#' + n, f, tex: f[5] === 1 ? 'spr2' : 'spr' }; },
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
    C2('post', 32, 64, (g) => { const r = g.createLinearGradient(0, 0, 32, 0); r.addColorStop(0, '#3a2412'); r.addColorStop(0.45, '#8a5a30'); r.addColorStop(1, '#2e1c0e'); g.fillStyle = r; g.fillRect(4, 0, 24, 64);
      g.strokeStyle = 'rgba(30,16,6,0.6)'; g.lineWidth = 2; for (let y = 6; y < 64; y += 13) { g.beginPath(); g.moveTo(8, y); g.lineTo(24, y + 4); g.stroke(); } g.fillStyle = 'rgba(255,220,160,0.12)'; g.fillRect(10, 0, 3, 64); });
    C2('vine', 32, 64, (g) => { g.strokeStyle = '#5a3a1c'; g.lineWidth = 5; g.beginPath(); g.moveTo(16, 0); g.bezierCurveTo(9, 20, 23, 44, 16, 64); g.stroke(); g.strokeStyle = 'rgba(200,160,100,0.35)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(15, 0); g.bezierCurveTo(8, 20, 22, 44, 15, 64); g.stroke();
      g.fillStyle = '#5f9a3a'; for (const [x, y, a] of [[9, 10, 0.7], [23, 26, -0.7], [10, 44, 0.6], [22, 58, -0.5]]) { g.beginPath(); g.ellipse(x, y, 7, 3.5, a, 0, Math.PI * 2); g.fill(); } g.fillStyle = '#7fbf4a'; g.beginPath(); g.ellipse(22, 26, 3, 1.5, -0.7, 0, Math.PI * 2); g.fill(); });
    C2('chain', 32, 64, (g) => { g.strokeStyle = '#8a8f9e'; g.lineWidth = 4; for (let y = 0; y < 64; y += 16) { g.beginPath(); g.ellipse(16, y + 8, 5, 8, 0, 0, Math.PI * 2); g.stroke(); } g.strokeStyle = 'rgba(255,255,255,0.3)'; g.lineWidth = 1; for (let y = 0; y < 64; y += 16) { g.beginPath(); g.ellipse(15, y + 8, 4, 7, 0, Math.PI, Math.PI * 1.5); g.stroke(); } });
    C2('roots', 64, 64, (g) => { // dark earth underside with a few thin dangling roots (tiles sideways)
      const r = g.createLinearGradient(0, 0, 0, 18); r.addColorStop(0, 'rgba(40,28,18,0.95)'); r.addColorStop(1, 'rgba(40,28,18,0)'); g.fillStyle = r;
      g.beginPath(); g.moveTo(0, 0); g.lineTo(64, 0); for (let x = 64; x >= 0; x -= 4) g.lineTo(x, 6 + ((x * 37) % 9)); g.closePath(); g.fill();
      g.lineCap = 'round';
      for (const [x, l, w] of [[9, 30, 2.2], [23, 18, 1.4], [34, 40, 2.4], [47, 22, 1.5], [58, 34, 2]]) {
        g.strokeStyle = 'rgba(52,36,22,0.95)'; g.lineWidth = w; g.beginPath(); g.moveTo(x, 2); g.bezierCurveTo(x + 4, l * 0.35, x - 3, l * 0.7, x + 1, l); g.stroke();
        g.strokeStyle = 'rgba(120,90,60,0.35)'; g.lineWidth = w * 0.4; g.beginPath(); g.moveTo(x - 0.6, 2); g.bezierCurveTo(x + 3.4, l * 0.35, x - 3.6, l * 0.7, x + 0.4, l); g.stroke();
      }
      g.fillStyle = 'rgba(70,110,50,0.7)'; for (const [x, y] of [[16, 9], [41, 11]]) { g.beginPath(); g.ellipse(x, y, 3, 1.5, 0.4, 0, Math.PI * 2); g.fill(); } });
    C2('mist', 64, 64, (g) => { const r = g.createLinearGradient(0, 0, 0, 64); r.addColorStop(0, 'rgba(255,255,255,0)'); r.addColorStop(0.12, 'rgba(255,255,255,0.45)'); r.addColorStop(0.3, 'rgba(255,255,255,0.92)'); r.addColorStop(1, 'rgba(255,255,255,1)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
    C2('crusher', 128, 128, (g) => { const r = g.createLinearGradient(0, 0, 0, 128); r.addColorStop(0, '#8a8478'); r.addColorStop(1, '#4e4a44'); g.fillStyle = r; g.fillRect(4, 0, 120, 104);
      g.strokeStyle = '#2a2622'; g.lineWidth = 6; g.strokeRect(4, 0, 120, 104); g.strokeStyle = 'rgba(255,255,255,0.2)'; g.lineWidth = 3; g.beginPath(); g.moveTo(10, 98); g.lineTo(10, 6); g.lineTo(118, 6); g.stroke();
      g.fillStyle = '#3a3630'; for (const [x, y] of [[30, 30], [98, 30], [30, 74], [98, 74]]) { g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); }
      g.fillStyle = '#6a2a1a'; g.globalAlpha = 0.7; g.beginPath(); g.moveTo(52, 40); g.lineTo(76, 40); g.lineTo(64, 64); g.closePath(); g.fill(); g.globalAlpha = 1;
      g.fillStyle = '#c8ccd4'; for (let x = 4; x < 124; x += 15) { g.beginPath(); g.moveTo(x, 104); g.lineTo(x + 15, 104); g.lineTo(x + 7.5, 126); g.closePath(); g.fill(); } g.strokeStyle = '#555a66'; g.lineWidth = 2; for (let x = 4; x < 124; x += 15) { g.beginPath(); g.moveTo(x, 104); g.lineTo(x + 7.5, 126); g.lineTo(x + 15, 104); g.stroke(); } });
    C2('icicle', 32, 64, (g) => { const r = g.createLinearGradient(0, 0, 32, 0); r.addColorStop(0, '#9fd8f0'); r.addColorStop(0.5, '#f0fcff'); r.addColorStop(1, '#6fb8dc'); g.fillStyle = r; g.beginPath(); g.moveTo(2, 0); g.lineTo(30, 0); g.lineTo(16, 64); g.closePath(); g.fill(); g.strokeStyle = 'rgba(40,90,130,0.7)'; g.lineWidth = 2; g.stroke(); });
    C2('bubble', 32, 32, (g) => { g.strokeStyle = 'rgba(220,250,255,0.9)'; g.lineWidth = 2.5; g.beginPath(); g.arc(16, 16, 12, 0, 7); g.stroke(); g.fillStyle = 'rgba(160,230,255,0.25)'; g.fill(); g.fillStyle = 'rgba(255,255,255,0.9)'; g.beginPath(); g.ellipse(11, 10, 4, 2.5, -0.6, 0, 7); g.fill(); });
    C2('streak', 64, 8, (g) => { const r = g.createLinearGradient(0, 0, 64, 0); r.addColorStop(0, 'rgba(255,255,255,0)'); r.addColorStop(0.5, 'rgba(255,255,255,0.85)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 3, 64, 2); });
    C2('dark', 256, 256, (g) => { const r = g.createRadialGradient(128, 128, 17, 128, 128, 128); r.addColorStop(0, 'rgba(4,2,10,0)'); r.addColorStop(0.135, 'rgba(4,2,10,0.45)'); r.addColorStop(0.28, 'rgba(4,2,10,0.8)'); r.addColorStop(0.42, 'rgba(4,2,10,0.95)'); r.addColorStop(1, 'rgba(4,2,10,1)'); g.fillStyle = r; g.fillRect(0, 0, 256, 256); });
    C2('bar', 8, 8, (g) => { g.fillStyle = '#fff'; g.fillRect(0, 0, 8, 8); });
  },


  /* Doran climbing, seen from behind (the sheet has no back view): cape, hair, sword hilt over the shoulder,
     alternating reach. Painted at the sheet's pixel density with the same dark outline. */
  climbFrames(scene) {
    for (const k of [0, 1]) this.canvas(scene, 'climb' + k, 72, 100, (out) => {
      const A = document.createElement('canvas'); A.width = 72; A.height = 100; const g = A.getContext('2d');
      const body = (g) => {
        const lim = (x0, y0, x1, y1, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
        // legs: one straight, one stepping up
        lim(29, 64, 28, 84, 9, '#2c2833'); lim(28, 84, 28, 92, 10, '#5a3a22'); g.fillStyle = '#3a2414'; g.fillRect(22, 92, 12, 4);
        lim(43, 64, 46, 72, 9, '#2c2833'); lim(46, 72, 44, 82, 9, '#2c2833'); lim(44, 80, 44, 86, 10, '#5a3a22'); g.fillStyle = '#3a2414'; g.fillRect(38, 85, 12, 4);
        // arms: one reaching high, one gripping lower (sleeve, then gauntlet)
        lim(22, 34, 18, 18, 8, '#5b5c66'); lim(18, 18, 17, 8, 7, '#8a8c96'); g.fillStyle = '#c98f6a'; g.beginPath(); g.arc(17, 6, 3.5, 0, 7); g.fill();
        lim(50, 34, 54, 30, 8, '#5b5c66'); lim(54, 30, 54, 22, 7, '#8a8c96'); g.fillStyle = '#c98f6a'; g.beginPath(); g.arc(54, 20, 3.5, 0, 7); g.fill();
        // torso
        g.fillStyle = '#2a2430'; g.fillRect(22, 30, 28, 34);
        // cape: crimson, folds, tattered hem
        const cg = g.createLinearGradient(0, 30, 0, 76); cg.addColorStop(0, '#8e2228'); cg.addColorStop(1, '#4a1014'); g.fillStyle = cg;
        g.beginPath(); g.moveTo(19, 31); g.quadraticCurveTo(36, 26, 53, 31); g.lineTo(57, 70);
        for (let x = 57; x >= 15; x -= 6) g.lineTo(x, 70 + ((x * 7) % 5) + (x % 12 ? 4 : 0));
        g.lineTo(15, 70); g.closePath(); g.fill();
        g.strokeStyle = 'rgba(30,6,8,0.55)'; g.lineWidth = 2; for (const x of [28, 36, 45]) { g.beginPath(); g.moveTo(x, 36); g.quadraticCurveTo(x + 2, 54, x - 1, 70); g.stroke(); }
        g.strokeStyle = 'rgba(255,140,120,0.25)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(22, 34); g.quadraticCurveTo(24, 52, 20, 68); g.stroke();
        // pauldron
        const pg = g.createRadialGradient(50, 30, 1, 50, 31, 9); pg.addColorStop(0, '#c8cad2'); pg.addColorStop(1, '#5f616b'); g.fillStyle = pg; g.beginPath(); g.ellipse(50, 32, 9, 6, 0.2, 0, 7); g.fill();
      };
      g.save(); if (k) { g.translate(72, 0); g.scale(-1, 1); } body(g); g.restore();
      // sword hilt over the left shoulder (does not swap sides)
      g.strokeStyle = '#5a3a1e'; g.lineWidth = 4.5; g.lineCap = 'round'; g.beginPath(); g.moveTo(26, 28); g.lineTo(21, 12); g.stroke();
      g.strokeStyle = '#a7aab5'; g.lineWidth = 3.5; g.beginPath(); g.moveTo(19, 29); g.lineTo(33, 25); g.stroke();
      g.fillStyle = '#b9bcc6'; g.beginPath(); g.arc(20.5, 10, 3.2, 0, 7); g.fill();
      // head from behind: hair with highlights, ears
      g.fillStyle = '#c98f6a'; g.beginPath(); g.ellipse(27, 21, 2.5, 3.5, 0, 0, 7); g.ellipse(45, 21, 2.5, 3.5, 0, 0, 7); g.fill();
      g.fillStyle = '#3a2416'; g.beginPath(); g.ellipse(36, 18, 10, 12, 0, 0, 7); g.fill();
      g.beginPath(); g.moveTo(27, 22); g.lineTo(30, 31); g.lineTo(36, 28); g.lineTo(42, 31); g.lineTo(45, 22); g.closePath(); g.fill();
      g.strokeStyle = '#6a4426'; g.lineWidth = 1.6; for (const [x0, x1] of [[31, 29], [35, 34], [39, 41], [42, 44]]) { g.beginPath(); g.moveTo(x0, 9); g.quadraticCurveTo(x0 + 1, 18, x1, 27); g.stroke(); }
      // painterly finish: light from the upper left, shade at the bottom, fine grain like the hand-painted sheet
      g.save(); g.globalCompositeOperation = 'source-atop';
      const lg = g.createLinearGradient(10, 0, 62, 100); lg.addColorStop(0, 'rgba(255,236,200,0.22)'); lg.addColorStop(0.5, 'rgba(255,236,200,0)'); lg.addColorStop(1, 'rgba(10,4,20,0.35)'); g.fillStyle = lg; g.fillRect(0, 0, 72, 100);
      g.restore();
      const id = g.getImageData(0, 0, 72, 100), d = id.data; let sd = 7 + k;
      for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 20) { sd = (sd * 16807) % 2147483647; const n = ((sd % 1000) / 1000 - 0.5) * 22; d[i] = Math.max(0, Math.min(255, d[i] + n)); d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + n)); d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + n)); }
      g.putImageData(id, 0, 0);
      // outline: dark silhouette behind, 2 px
      out.save();
      for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [0, 2], [-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]]) out.drawImage(A, dx, dy);
      out.globalCompositeOperation = 'source-in'; out.fillStyle = '#140e16'; out.fillRect(0, 0, 72, 100); out.restore();
      out.drawImage(A, 0, 0);
    });
  },

  /* ── terrain ── */
  buildTiles(scene, lv, kit, id) {
    const kt = scene.textures.get('kt_' + kit).getSourceImage(), spr = scene.textures.get('spr').getSourceImage();
    const solid = c => c === C.SOLID || c === C.VOID || c === C.ICE || c === C.CONVL || c === C.CONVR;
    const keys = new Map(), list = [], data = [];
    const add = (k, draw) => { if (!keys.has(k)) { keys.set(k, list.length); list.push(draw); } return keys.get(k); };
    for (let ty = 0; ty < lv.GH; ty++) {
      const row = [];
      for (let tx = 0; tx < lv.GW; tx++) {
        const c = lv.cell(tx, ty); let idx = -1;
        if (c === C.ICE) { // ice and belts first: they are solid too, but have their own art
          const top = !solid(lv.cell(tx, ty - 1));
          idx = add(`I${+top}`, g => this.ice(g, kt, top));
        } else if (c === C.CONVL || c === C.CONVR) {
          idx = add(`c${c}`, g => this.belt(g, c === C.CONVR));
        } else if (solid(c)) {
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
        } else if (c === C.LIQUID) {
          const top = lv.cell(tx, ty - 1) !== C.LIQUID;
          idx = add(`~${+top}`, g => this.liquid(g, top, kit));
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
  liquid(g, top, kit) {
    const col = { forest: ['#3fa0e0', '#9fdcff'], venom: ['#5fd02a', '#c8ff70'], ember: ['#ff6a1f', '#ffd447'], iron: ['#ff7a20', '#ffe070'] }[kit] || ['#3f88c8', '#a8d8ff'];
    const r = g.createLinearGradient(0, 0, 0, 64); r.addColorStop(0, col[0]); r.addColorStop(1, 'rgba(20,10,10,0.9)'); g.fillStyle = r; g.fillRect(0, top ? 10 : 0, 64, 64);
    if (top) { g.fillStyle = col[1]; for (let x = 0; x < 64; x += 16) { g.beginPath(); g.ellipse(x + 8, 11, 9, 4, 0, 0, 7); g.fill(); } }
    g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(6, 24, 10, 3); g.fillRect(36, 44, 14, 3);
  },
  ice(g, kt, top) {
    g.drawImage(kt, 192, 0, 64, 64, 0, 0, 64, 64); g.fillStyle = 'rgba(190,235,255,0.55)'; g.fillRect(0, 0, 64, 64);
    if (top) { const r = g.createLinearGradient(0, 0, 0, 18); r.addColorStop(0, '#f4fdff'); r.addColorStop(1, '#a8dcf4'); g.fillStyle = r; g.fillRect(0, 0, 64, 16); g.fillStyle = 'rgba(255,255,255,0.8)'; g.fillRect(6, 3, 20, 3); g.fillRect(38, 5, 12, 2); }
    g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 2; g.beginPath(); g.moveTo(12, 30); g.lineTo(26, 50); g.moveTo(44, 24); g.lineTo(52, 40); g.stroke();
  },
  belt(g, right) {
    g.fillStyle = '#3a3640'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#5a5662'; g.fillRect(0, 0, 64, 14); g.fillStyle = '#26232a'; g.fillRect(0, 50, 64, 14);
    g.fillStyle = '#e0a640'; for (let x = 4; x < 64; x += 20) { g.beginPath(); if (right) { g.moveTo(x, 20); g.lineTo(x + 12, 32); g.lineTo(x, 44); } else { g.moveTo(x + 12, 20); g.lineTo(x, 32); g.lineTo(x + 12, 44); } g.closePath(); g.fill(); }
    g.fillStyle = '#8a8690'; for (let x = 8; x < 64; x += 16) { g.beginPath(); g.arc(x, 7, 3, 0, 7); g.fill(); }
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

  /* supports so nothing floats: posts down to the ground (or vines/chains from above) under beams, hanging roots
     under earth ledges with open air below */
  buildDeco(scene, lv, kit, indoorAt) {
    const out = [], solid = c => c === C.SOLID || c === C.VOID || c === C.ICE || c === C.CONVL || c === C.CONVR, add = o => { out.push(o); return o; };
    const isOne = (x, y) => lv.cell(x, y) === C.ONEWAY;
    const ground = (x, y, n) => { for (let k = 1; k <= n; k++) { const c = lv.cell(x, y + k); if (solid(c) || c === C.ONEWAY) return y + k; if (lv.cell(x, y + k) === C.SPIKE) return y + k; } return -1; };
    const ceil = (x, y, n) => { for (let k = 1; k <= n; k++) { if (y - k < 0) return -1; if (solid(lv.cell(x, y - k))) return y - k; } return -1; };
    for (let ty = 0; ty < lv.GH; ty++) for (let tx = 0; tx < lv.GW; tx++) {
      // beams: one decision per run of '='
      if (isOne(tx, ty) && !isOne(tx - 1, ty)) {
        let tx1 = tx; while (isOne(tx1 + 1, ty)) tx1++;
        const scrTop = Math.floor(ty / SH) * SH, inside = indoorAt(tx * T, ty * T);
        const anchors = tx1 - tx >= 5 ? [tx, tx1] : [Math.round((tx + tx1) / 2)];
        for (const ax of anchors) {
          const gy = ground(ax, ty, 9), x = ax * T + (ax === tx && anchors.length > 1 ? 4 : ax === tx1 && anchors.length > 1 ? 12 : 8);
          if (gy >= 0) add(scene.add.tileSprite(x, ty * T + 5, 4, (gy - ty) * T - 5, 'post').setOrigin(0.5, 0).setTileScale(0.125).setDepth(5));
          else { const cy = ceil(ax, ty, ty - scrTop + 1), y0 = cy >= 0 ? (cy + 1) * T : scrTop * T;
            for (const dx of anchors.length > 1 ? [0] : [-10, 10]) add(scene.add.tileSprite(x + dx, y0, 6, ty * T + 2 - y0, inside ? 'chain' : 'vine').setOrigin(0.5, 0).setTileScale(0.19).setDepth(5)); }
        }
        tx = tx1; continue;
      }
      // earth ledges with open air under them
      if (lv.cell(tx, ty) === C.SOLID && !solid(lv.cell(tx, ty + 1)) && lv.cell(tx, ty + 1) !== C.LADDER && ty + 1 < lv.GH && !(solid(lv.cell(tx - 1, ty)) && !solid(lv.cell(tx - 1, ty + 1)) && lv.cell(tx - 1, ty) === C.SOLID && false)) {
        const start = !(lv.cell(tx - 1, ty) === C.SOLID && !solid(lv.cell(tx - 1, ty + 1)));
        if (!start) continue;
        let tx1 = tx; while (lv.cell(tx1 + 1, ty) === C.SOLID && !solid(lv.cell(tx1 + 1, ty + 1))) tx1++;
        if (indoorAt(tx * T, ty * T) && solid(lv.cell(tx, ty - 1))) { tx = tx1; continue; } // cave ceilings: leave as rock
        add(scene.add.tileSprite(tx * T - 1, (ty + 1) * T - 1, (tx1 - tx + 1) * T + 2, 12, 'roots').setOrigin(0, 0).setTileScale(0.25, 0.22).setDepth(15));
        tx = tx1;
      }
    }
    return out;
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
