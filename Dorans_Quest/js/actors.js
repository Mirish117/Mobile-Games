'use strict';
/* Doran's Quest: animated vector characters, enemies, items and set pieces. All drawn in world units. */
const ACT = (() => {
  const { blob, rr, rgba, shade, glow } = ART;
  const TAU = Math.PI * 2;
  function limb(c, x1, y1, x2, y2, w, col) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); }
  function limb2(c, x1, y1, kx, ky, x2, y2, w, col) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x1, y1); c.quadraticCurveTo(kx, ky, x2, y2); c.stroke(); }

  /* ── Doran ── */
  function pal(power, star, t) {
    const base = { skin: '#f4c39b', skinS: '#dc9a74', hair: '#6a3a1e', hairH: '#9a5a2e', tunic: '#2aa38c', tunicD: '#1b7766', scarf: '#ff7a3d', scarfD: '#cf4f22', pants: '#2c3f5e', boot: '#70421f', bootH: '#9a6234', belt: '#55331a', buckle: '#ffd23f' };
    if (power === 2) Object.assign(base, { tunic: '#e2463e', tunicD: '#a32a28', scarf: '#ffd23f', scarfD: '#d99a10', pants: '#5c1e2a' });
    if (power === 3) Object.assign(base, { tunic: '#7a5ad6', tunicD: '#523aa3', scarf: '#8fe3ff', scarfD: '#3fa9d6', pants: '#2b2060' });
    if (star) { const h = (t * 9) % 360; Object.assign(base, { tunic: `hsl(${h},85%,55%)`, tunicD: `hsl(${h},80%,38%)`, scarf: `hsl(${(h + 120) % 360},95%,60%)`, scarfD: `hsl(${(h + 120) % 360},85%,42%)`, pants: `hsl(${(h + 240) % 360},60%,35%)` }); }
    return base;
  }
  function rig(big) { return big ? { L: 7, T: 7.4, R: 5.5, W: 7.8, arm: 5.6, lw: 2.8, aw: 2.2 } : { L: 4.6, T: 5.2, R: 5.1, W: 7, arm: 4.1, lw: 2.4, aw: 1.9 }; }
  /* scarf ribbon physics, stored on the player object */
  function updScarf(p, nx, ny) {
    const n = 7, seg = p.h > 14 ? 2.6 : 1.9;
    if (!p.scarf) { p.scarf = []; for (let i = 0; i < n; i++) p.scarf.push({ x: nx - i * seg * p.face, y: ny, px: nx - i * seg * p.face, py: ny }); }
    const s = p.scarf; s[0].x = nx; s[0].y = ny; s[0].px = nx; s[0].py = ny;
    for (let i = 1; i < n; i++) {
      const q = s[i], vx = (q.x - q.px) * 0.86, vy = (q.y - q.py) * 0.86;
      q.px = q.x; q.py = q.y;
      q.x += vx - p.face * 0.08 + Math.sin(p.t * 0.25 + i) * 0.05; q.y += vy + 0.14 + Math.sin(p.t * 0.3 + i * 0.7) * 0.04;
    }
    for (let k = 0; k < 2; k++) for (let i = 1; i < n; i++) {
      const a = s[i - 1], b = s[i], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
      b.x = a.x + dx / d * seg; b.y = a.y + dy / d * seg;
    }
  }
  function drawScarf(c, p, col, colD) {
    const s = p.scarf; if (!s) return;
    const big = p.h > 14;
    c.lineCap = 'round'; c.lineJoin = 'round';
    for (const [w, cl] of [[big ? 3 : 2.3, colD], [big ? 2 : 1.5, col]]) {
      c.strokeStyle = cl; c.lineWidth = w; c.beginPath(); c.moveTo(s[0].x, s[0].y);
      for (let i = 1; i < s.length - 1; i++) { const mx = (s[i].x + s[i + 1].x) / 2, my = (s[i].y + s[i + 1].y) / 2; c.quadraticCurveTo(s[i].x, s[i].y, mx, my); }
      c.stroke();
    }
    const e = s[s.length - 1], f = s[s.length - 2];
    c.fillStyle = colD; c.beginPath(); c.moveTo(f.x, f.y - 1.2); c.lineTo(e.x + (e.x - f.x) * 0.6, e.y + 0.8); c.lineTo(f.x, f.y + 1.4); c.fill();
  }
  /* o: {x,y (feet), big, face, power, star, t, onGround, vx, vy, phase, sq, spin, fly, dead, blink, inv, scarfObj, glide} */
  function doran(c, o) {
    const k = rig(o.big), P = pal(o.power, o.star, o.t), run = Math.min(1, Math.abs(o.vx) / 2.7), ph = o.phase;
    const air = !o.onGround, rising = air && o.vy < -0.5;
    const bob = o.onGround && run > 0.05 ? Math.abs(Math.sin(ph)) * 0.9 * (o.big ? 1 : 0.6) : (o.onGround ? Math.sin(o.t * 0.06) * 0.25 : 0);
    const hipY = -k.L - bob, neckY = hipY - k.T, headY = neckY - k.R * 0.82;
    const lean = o.dead ? 0 : (o.onGround ? o.vx * 0.05 : o.vx * 0.03);
    if (o.star) glow(c, o.x, o.y - k.L - k.T * 0.6, 22, '#ffe066', 0.45 + 0.2 * Math.sin(o.t * 0.4));
    if (o.power === 2 && !o.dead) glow(c, o.x + o.face * 4, o.y + hipY + 1, 9, '#ff8a2a', 0.35 + 0.15 * Math.sin(o.t * 0.3));
    // scarf in world space
    if (o.scarfObj && !o.dead) drawScarf(c, o.scarfObj, P.scarf, P.scarfD);
    c.save();
    c.translate(o.x, o.y);
    if (o.sq) c.scale(1 + o.sq * 0.6, 1 - o.sq);
    c.rotate(lean * o.face * 0 + lean);
    let fx = o.face;
    if (o.spin > 0) fx *= Math.cos((18 - o.spin) * 0.7);
    c.scale(fx, 1);
    c.lineCap = 'round'; c.lineJoin = 'round';
    // leg & arm targets
    let fF, bF, fH, bH;
    const sw = (o.big ? 3.4 : 2.2) * run, lift = (o.big ? 2.6 : 1.6) * run;
    const shY = neckY + 1.4;
    if (o.dead) { fF = [1.6, 0]; bF = [-1.6, 0]; fH = [4, shY - 4]; bH = [-4, shY - 4]; }
    else if (air) {
      if (o.fly > 0 || o.glide) { fF = [2, -1.2]; bF = [-2.5, -0.2]; fH = [5, shY + 0.5]; bH = [-5, shY + 0.5]; }
      else if (rising) { fF = [2.6, -2.4]; bF = [-2.2, -0.6]; fH = [2.5, shY - k.arm * 0.9]; bH = [-3.4, shY + k.arm * 0.4]; }
      else { fF = [2.2, -0.6]; bF = [-2.6, -1.4]; fH = [4.2, shY - 1]; bH = [-4.2, shY - 0.6]; }
    } else if (run > 0.05) {
      fF = [Math.sin(ph) * sw, -Math.max(0, Math.cos(ph)) * lift]; bF = [-Math.sin(ph) * sw, -Math.max(0, -Math.cos(ph)) * lift];
      fH = [-Math.sin(ph) * k.arm * 0.7 + 0.6, shY + k.arm * 0.85]; bH = [Math.sin(ph) * k.arm * 0.7 - 0.6, shY + k.arm * 0.85];
    } else { fF = [1.4, 0]; bF = [-1.5, 0]; fH = [1.2, shY + k.arm]; bH = [-1.6, shY + k.arm]; }
    const legX = (sx) => sx * k.W * 0.18;
    const drawLeg = (F, front) => {
      const hx = legX(front ? 1 : -1), col = front ? P.pants : shade(P.pants, -0.25);
      const kx = (hx + F[0]) / 2 + 1.2, ky = (hipY + F[1]) / 2 + (air ? -0.8 : 0);
      limb2(c, hx, hipY, kx, ky, F[0], F[1] - (o.big ? 1.6 : 1.1), k.lw, col);
      c.fillStyle = front ? P.boot : shade(P.boot, -0.25); rr(c, F[0] - (o.big ? 1.6 : 1.3), F[1] - (o.big ? 2.4 : 1.8), o.big ? 4 : 3.2, o.big ? 2.6 : 2, 1); c.fill();
      if (front) { c.fillStyle = P.bootH; c.fillRect(F[0] - 1, F[1] - (o.big ? 2.3 : 1.7), o.big ? 2.4 : 1.8, 0.6); }
    };
    const drawArm = (H, front) => {
      const sx = front ? 1.2 : -1.4, col = front ? P.tunic : P.tunicD;
      limb2(c, sx, shY, (sx + H[0]) / 2 - 0.8, (shY + H[1]) / 2 + 0.6, H[0], H[1], k.aw, col);
      c.fillStyle = front ? P.skin : P.skinS; blob(c, H[0], H[1], k.aw * 0.62, k.aw * 0.62); c.fill();
    };
    drawArm(bH, false);
    drawLeg(bF, false);
    // feather cape
    if (o.power === 3 && !o.dead) {
      const spread = (o.fly > 0 || o.glide) ? 1 : 0.35 + run * 0.4, len = o.big ? 13 : 9, fl = Math.sin(o.t * 0.4) * 1.5;
      const tipX = -3 - spread * 9, tipY = neckY + len - spread * 6 + fl;
      const g = c.createLinearGradient(0, neckY, tipX, tipY); g.addColorStop(0, '#f4efff'); g.addColorStop(1, '#a98cf0');
      c.fillStyle = g; c.beginPath(); c.moveTo(-1, neckY + 0.5); c.quadraticCurveTo(-4 - spread * 3, neckY + 2, tipX, tipY);
      for (let i = 0; i < 4; i++) { const tx = tipX + (2 - tipX) * (i + 1) / 4 * 0.6, ty = tipY + (neckY + len * 0.8 - tipY) * (i + 1) / 4; c.quadraticCurveTo(tx + 1.5, ty + 2.2, tx + 2.5, ty); }
      c.lineTo(0.5, neckY + 4); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(120,90,200,0.6)'; c.lineWidth = 0.4; c.beginPath(); c.moveTo(-1, neckY + 1.5); c.lineTo(tipX * 0.8, tipY - 1); c.stroke();
    }
    // torso
    const tw = k.W, tg = c.createLinearGradient(-tw / 2, 0, tw / 2, 0); tg.addColorStop(0, P.tunicD); tg.addColorStop(0.6, P.tunic); tg.addColorStop(1, P.tunic);
    c.fillStyle = tg; c.beginPath(); c.moveTo(-tw * 0.42, neckY + 0.6); c.quadraticCurveTo(-tw * 0.6, hipY + 0.5, -tw * 0.55, hipY + 1.3); c.lineTo(tw * 0.55, hipY + 1.3); c.quadraticCurveTo(tw * 0.62, hipY - 1, tw * 0.42, neckY + 0.6); c.closePath(); c.fill();
    c.fillStyle = P.belt; c.fillRect(-tw * 0.56, hipY - 0.9, tw * 1.12, o.big ? 1.5 : 1.1); c.fillStyle = P.buckle; c.fillRect(tw * 0.1, hipY - 1, o.big ? 1.6 : 1.2, o.big ? 1.7 : 1.3);
    if (o.big) { c.strokeStyle = P.belt; c.lineWidth = 0.8; c.beginPath(); c.moveTo(tw * 0.35, neckY + 1); c.lineTo(-tw * 0.4, hipY - 1); c.stroke(); }
    drawLeg(fF, true);
    // head
    c.save(); c.translate(0.4, headY); c.rotate(o.dead ? 0 : (rising ? -0.08 : 0.03 * run));
    const R = k.R;
    c.fillStyle = P.hair; blob(c, -0.9, -0.4, R * 1.02, R * 0.98); c.fill(); // back hair volume
    const sg = c.createRadialGradient(R * 0.3, -R * 0.2, 0.5, 0, 0, R * 1.1); sg.addColorStop(0, '#ffdcbd'); sg.addColorStop(1, P.skin);
    c.fillStyle = sg; blob(c, 0.4, 0.5, R * 0.92, R * 0.9); c.fill();
    c.fillStyle = P.skinS; blob(c, -R * 0.45, R * 0.15, R * 0.2, R * 0.26); c.fill(); // ear
    // hair top & fringe
    c.fillStyle = P.hair; c.beginPath(); c.moveTo(-R * 1.0, R * 0.2); c.quadraticCurveTo(-R * 1.15, -R * 1.05, R * 0.1, -R * 1.05); c.quadraticCurveTo(R * 1.05, -R * 1.0, R * 1.2, -R * 0.15);
    c.quadraticCurveTo(R * 0.75, -R * 0.5, R * 0.45, -R * 0.25); c.quadraticCurveTo(R * 0.25, -R * 0.62, -R * 0.1, -R * 0.3); c.quadraticCurveTo(-R * 0.35, -R * 0.1, -R * 0.3, R * 0.25); c.closePath(); c.fill();
    c.fillStyle = P.hair; c.beginPath(); c.moveTo(-R * 0.2, -R * 0.95); c.quadraticCurveTo(R * 0.2, -R * 1.65, R * 0.9, -R * 1.35); c.quadraticCurveTo(R * 0.35, -R * 1.2, R * 0.3, -R * 0.9); c.fill(); // tuft
    c.fillStyle = P.hairH; c.beginPath(); c.ellipse(-R * 0.1, -R * 0.78, R * 0.42, R * 0.12, -0.2, 0, TAU); c.fill();
    // face
    const ex = R * 0.46, ey = -R * 0.02;
    if (o.dead) { c.strokeStyle = '#1b1426'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(ex - 1, ey - 1); c.lineTo(ex + 1, ey + 1); c.moveTo(ex + 1, ey - 1); c.lineTo(ex - 1, ey + 1); c.stroke(); }
    else if (o.blink) { c.strokeStyle = '#1b1426'; c.lineWidth = 0.55; c.beginPath(); c.moveTo(ex - R * 0.22, ey + 0.2); c.quadraticCurveTo(ex, ey + 0.7, ex + R * 0.22, ey + 0.2); c.stroke(); }
    else {
      c.fillStyle = '#ffffff'; blob(c, ex, ey, R * 0.26, R * 0.34); c.fill();
      c.fillStyle = '#2a1a12'; blob(c, ex + R * 0.07, ey + R * 0.03, R * 0.17, R * 0.24); c.fill();
      c.fillStyle = '#ffffff'; blob(c, ex + R * 0.12, ey - R * 0.1, R * 0.07, R * 0.08); c.fill();
    }
    c.strokeStyle = shade(P.hair, -0.2); c.lineWidth = 0.55; c.beginPath(); c.moveTo(ex - R * 0.25, ey - R * 0.46 - (rising ? 0.4 : 0)); c.lineTo(ex + R * 0.28, ey - R * 0.5 - (rising ? 0.4 : 0)); c.stroke();
    c.fillStyle = 'rgba(255,120,110,0.35)'; blob(c, ex - R * 0.05, ey + R * 0.42, R * 0.2, R * 0.1); c.fill();
    c.fillStyle = P.skinS; blob(c, R * 0.95, ey + R * 0.2, R * 0.12, R * 0.1); c.fill(); // nose
    c.strokeStyle = '#7a3a2a'; c.lineWidth = 0.5;
    if (air || o.dead) { c.fillStyle = '#7a2a22'; blob(c, R * 0.62, R * 0.5, R * 0.12, R * 0.16); c.fill(); }
    else { c.beginPath(); c.moveTo(R * 0.42, R * 0.45); c.quadraticCurveTo(R * 0.62, R * 0.62, R * 0.82, R * 0.42); c.stroke(); }
    c.restore();
    // scarf knot at neck
    c.fillStyle = P.scarf; rr(c, -tw * 0.45, neckY - 0.6, tw * 0.95, o.big ? 2.4 : 1.8, 1.2); c.fill();
    c.fillStyle = P.scarfD; blob(c, -tw * 0.35, neckY + 0.8, o.big ? 1.3 : 0.9, o.big ? 1.1 : 0.8); c.fill();
    drawArm(fH, true);
    if (o.spin > 4) { c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineWidth = 1.5; c.beginPath(); c.ellipse(0, hipY + 2, 12, 4, 0, 0, TAU * (o.spin / 18)); c.stroke(); }
    c.restore();
    return { neckX: o.x - o.face * k.W * 0.35, neckY: o.y + neckY + 0.4 };
  }

  /* ── enemies ── */
  const EV = [ // per-world variants
    { mud: ['#8a6a3e', '#5f4527', '#a7c45a'], mudR: ['#c94a3a', '#8a2a22', '#ffd23f'], shell: ['#3fa36a', '#1f6b44', '#b8f0c4'], bat: ['#6b4a9e', '#3f2a6b'], hop: ['#4cb85a', '#2f7a3a', '#d8f4a0'], spit: ['#e0476a', '#9c2244', '#ffd6e0'] },
    { mud: ['#d9a45e', '#a8733a', '#fff0b0'], mudR: ['#d9622e', '#9a3a14', '#ffe08a'], shell: ['#e0b23a', '#9c7314', '#fff3b8'], bat: ['#a8743e', '#6b4520'], hop: ['#e07a3a', '#a0481c', '#ffd9a0'], spit: ['#ff7aa8', '#3f8f46', '#ffe0ec'] },
    { mud: ['#e8f2ff', '#a9c4e6', '#9fdcff'], mudR: ['#6fa8ff', '#3a6bc8', '#ffffff'], shell: ['#5fb4ef', '#2a6fa8', '#e0f6ff'], bat: ['#6d84c8', '#3c4f8a'], hop: ['#7fd6e0', '#3a8a96', '#eaffff'], spit: ['#8fb8ff', '#4a6bc8', '#e6f0ff'] },
  ];
  function eyes(c, x, y, r, look, angry) {
    for (const s of [-1, 1]) {
      c.fillStyle = '#fff'; blob(c, x + s * r * 1.1, y, r, r * 1.15); c.fill();
      c.fillStyle = '#1b1426'; blob(c, x + s * r * 1.1 + look * r * 0.35, y + r * 0.15, r * 0.55, r * 0.65); c.fill();
      c.fillStyle = '#fff'; blob(c, x + s * r * 1.1 + look * r * 0.35 + r * 0.15, y - r * 0.15, r * 0.18, r * 0.18); c.fill();
      if (angry) { c.strokeStyle = '#1b1426'; c.lineWidth = r * 0.35; c.beginPath(); c.moveTo(x + s * r * 0.3, y - r * 0.9); c.lineTo(x + s * r * 2, y - r * 1.5); c.stroke(); }
    }
  }
  function enemy(c, e, t, w) {
    const V = EV[w] || EV[0], X = e.x + e.w / 2, Y = e.y + e.h; // bottom center
    const dir = e.vx > 0 ? 1 : e.vx < 0 ? -1 : (e.face || -1);
    c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
    switch (e.t) {
      case 'mud': {
        const col = e.smart ? V.mudR : V.mud, wob = Math.sin(t * 0.25 + e.x * 0.1);
        c.translate(X, Y); c.scale(1 + wob * 0.05, 1 - wob * 0.05);
        c.fillStyle = 'rgba(0,0,0,0.2)'; blob(c, 0, 0, 7, 1.4); c.fill();
        for (const s of [-1, 1]) { const fo = Math.sin(t * 0.3 + (s > 0 ? 0 : 3)) * 1.6; c.fillStyle = col[1]; blob(c, s * 3.5 + fo, -1, 2.4, 1.6); c.fill(); }
        const g = c.createRadialGradient(-2, -11, 1, 0, -7, 10); g.addColorStop(0, shade(col[0], 0.25)); g.addColorStop(1, col[0]);
        c.fillStyle = g; c.beginPath(); c.moveTo(-7.5, -2); c.quadraticCurveTo(-8.5, -14, 0, -14.5); c.quadraticCurveTo(8.5, -14, 7.5, -2); c.quadraticCurveTo(0, 0, -7.5, -2); c.fill();
        c.fillStyle = col[2]; // accessory
        if (w === 0) { blob(c, -2, -14, 2.4, 1.2); c.fill(); c.strokeStyle = '#3f8f3a'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(0, -14); c.quadraticCurveTo(1, -17, 3, -17.5); c.stroke(); }
        else if (w === 1) { c.beginPath(); c.moveTo(-4, -13); c.lineTo(-6, -17); c.lineTo(-2.5, -14); c.moveTo(4, -13); c.lineTo(6, -17); c.lineTo(2.5, -14); c.fill(); }
        else { c.beginPath(); c.moveTo(-4, -13.5); c.lineTo(-3, -17); c.lineTo(-1, -14.2); c.lineTo(0, -18); c.lineTo(1, -14.2); c.lineTo(3, -17); c.lineTo(4, -13.5); c.fill(); }
        eyes(c, dir * 1.2, -8.5, 1.8, dir, true);
        c.fillStyle = '#3a1a10'; c.beginPath(); c.moveTo(-2.5 + dir, -4.2); c.quadraticCurveTo(dir, -2.6, 2.5 + dir, -4.2); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-1.5 + dir, -4.1); c.lineTo(-1 + dir, -3.2); c.lineTo(-0.5 + dir, -4.1); c.fill();
        break;
      }
      case 'shell': {
        const col = V.shell; c.translate(X, Y);
        c.fillStyle = 'rgba(0,0,0,0.2)'; blob(c, 0, 0, 7.5, 1.4); c.fill();
        const shellOnly = e.st !== 'walk';
        if (!shellOnly) {
          c.scale(dir, 1);
          c.strokeStyle = '#2a1a10'; c.lineWidth = 1; for (let i = 0; i < 3; i++) { const a = Math.sin(t * 0.4 + i * 2) * 1.5; c.beginPath(); c.moveTo(-4 + i * 4, -3); c.lineTo(-5 + i * 4 + a, 0); c.stroke(); }
          c.fillStyle = shade(col[1], -0.2); blob(c, 6, -5.5, 3.4, 3); c.fill();
          eyes(c, 6.8, -6.5, 1.1, 1, false);
        } else if (e.st === 'slide') c.rotate(Math.sin(t * 0.8) * 0.15);
        const shk = e.st === 'shell' && e.tm < 90 ? Math.sin(t * 1.5) * 0.6 : 0;
        c.translate(shk, 0);
        const g = c.createRadialGradient(-2, -10, 0.5, 0, -6, 10); g.addColorStop(0, col[2]); g.addColorStop(0.35, col[0]); g.addColorStop(1, col[1]);
        c.fillStyle = g; c.beginPath(); c.moveTo(-7.5, -2.5); c.quadraticCurveTo(-8, -13, 0, -13); c.quadraticCurveTo(8, -13, 7.5, -2.5); c.closePath(); c.fill();
        c.fillStyle = col[1]; rr(c, -8, -3.5, 16, 2.4, 1.2); c.fill();
        c.strokeStyle = rgba(col[1], 0.7); c.lineWidth = 0.6; c.beginPath(); c.moveTo(0, -13); c.lineTo(0, -3.5); c.moveTo(-6, -8); c.quadraticCurveTo(0, -6.5, 6, -8); c.stroke();
        c.fillStyle = 'rgba(255,255,255,0.55)'; blob(c, -3, -10, 2, 1); c.fill();
        if (e.st === 'slide') { c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 0.8; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-10 * Math.sign(e.vx) - i * 3 * Math.sign(e.vx), -4 - i * 3); c.lineTo(-16 * Math.sign(e.vx) - i * 3 * Math.sign(e.vx), -4 - i * 3); c.stroke(); } }
        break;
      }
      case 'bat': {
        const col = V.bat, flap = Math.sin(t * 0.45);
        c.translate(X, e.y + e.h / 2); c.scale(dir, 1);
        for (const s of [-1, 1]) {
          c.fillStyle = col[1]; c.beginPath(); c.moveTo(s * 2, -1); c.quadraticCurveTo(s * 7, -6 - flap * 5, s * 11, -2 - flap * 6); c.quadraticCurveTo(s * 8, 0, s * 9, 2 - flap * 2); c.quadraticCurveTo(s * 5, 1, s * 2, 2); c.fill();
        }
        const g = c.createRadialGradient(-1, -2, 0.5, 0, 0, 5); g.addColorStop(0, shade(col[0], 0.3)); g.addColorStop(1, col[0]);
        c.fillStyle = g; blob(c, 0, 0, 4.4, 4); c.fill();
        c.fillStyle = col[0]; c.beginPath(); c.moveTo(-3, -2.5); c.lineTo(-2.8, -6.5); c.lineTo(-0.8, -3.5); c.moveTo(3, -2.5); c.lineTo(2.8, -6.5); c.lineTo(0.8, -3.5); c.fill();
        c.fillStyle = '#ffe066'; blob(c, -1.4, -0.6, 1.1, 1.2); c.fill(); blob(c, 1.6, -0.6, 1.1, 1.2); c.fill();
        c.fillStyle = '#1b1426'; blob(c, -1.1, -0.4, 0.5, 0.7); c.fill(); blob(c, 1.9, -0.4, 0.5, 0.7); c.fill();
        c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-0.6, 1.6); c.lineTo(-0.2, 2.8); c.lineTo(0.2, 1.6); c.fill();
        break;
      }
      case 'hop': {
        const col = V.hop, air = !e.onGround; c.translate(X, Y); c.scale(-dir, 1);
        c.fillStyle = 'rgba(0,0,0,0.2)'; blob(c, 0, 0, 7, 1.3); c.fill();
        const sq = air ? -0.12 : 0.08 * Math.sin(t * 0.2);
        c.scale(1 + sq * 0.6, 1 - sq);
        c.fillStyle = col[1];
        if (air) { limb(c, -4, -4, -7, 2, 2, col[1]); limb(c, 4, -4, 7, 2, 2, col[1]); } else { blob(c, -5, -1.5, 3, 1.8); c.fill(); blob(c, 5, -1.5, 3, 1.8); c.fill(); }
        const g = c.createRadialGradient(-1, -8, 0.5, 0, -5, 8); g.addColorStop(0, shade(col[0], 0.3)); g.addColorStop(1, col[0]);
        c.fillStyle = g; blob(c, 0, -5.5, 7, 5.5); c.fill();
        c.fillStyle = col[2]; blob(c, 0, -3.5, 4.6, 2.8); c.fill();
        c.fillStyle = col[0]; blob(c, -3.4, -10.2, 2.6, 2.4); c.fill(); blob(c, 3.4, -10.2, 2.6, 2.4); c.fill();
        c.fillStyle = '#fff'; blob(c, -3.4, -10.4, 1.7, 1.7); c.fill(); blob(c, 3.4, -10.4, 1.7, 1.7); c.fill();
        c.fillStyle = '#1b1426'; blob(c, -3.8, -10.2, 0.9, 1.1); c.fill(); blob(c, 3.0, -10.2, 0.9, 1.1); c.fill();
        c.strokeStyle = '#1b1426'; c.lineWidth = 0.5; c.beginPath(); c.moveTo(-3.5, -6); c.quadraticCurveTo(0, -4.4, 3.5, -6); c.stroke();
        break;
      }
      case 'spit': {
        const col = V.spit, open = e.mouth > 0 ? 1 : 0.2 + 0.1 * Math.sin(t * 0.1); c.translate(X, Y);
        c.strokeStyle = '#3f8f3a'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-2, -5, 0, -9); c.stroke();
        c.fillStyle = '#4caf47'; c.beginPath(); c.ellipse(-3.5, -3, 3.5, 1.4, 0.4, 0, TAU); c.fill(); c.beginPath(); c.ellipse(3.5, -4, 3.5, 1.4, -0.4, 0, TAU); c.fill();
        c.translate(0, -11); c.scale(e.face || -1, 1);
        c.fillStyle = col[2]; for (let i = 0; i < 6; i++) { c.save(); c.rotate(i * TAU / 6 + t * 0.01); blob(c, 0, -6.5, 2.2, 3); c.fill(); c.restore(); }
        const g = c.createRadialGradient(-1, -2, 0.5, 0, 0, 6); g.addColorStop(0, shade(col[0], 0.3)); g.addColorStop(1, col[1]);
        c.fillStyle = g; blob(c, 0, 0, 5.2, 5); c.fill();
        c.fillStyle = '#3a0a14'; c.beginPath(); c.ellipse(2.2, 1, 2.6, 0.6 + open * 2.2, 0, 0, TAU); c.fill();
        c.fillStyle = '#fff'; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(0.6 + i * 1.3, 1 - open * 2); c.lineTo(1.2 + i * 1.3, 0.3 - open * 0.8); c.lineTo(1.8 + i * 1.3, 1 - open * 2); c.fill(); }
        c.fillStyle = '#fff'; blob(c, -1.5, -2.2, 1.3, 1.5); c.fill(); c.fillStyle = '#1b1426'; blob(c, -1.1, -2, 0.7, 0.9); c.fill();
        break;
      }
    }
    c.restore();
  }
  function crusher(c, e, t, themeName, px) {
    const th = THEMES[themeName], X = e.x, Y = e.y;
    const base = th.t.body === 'sandstone' ? ['#d9a065', '#a8703c'] : (themeName === 'snow' || themeName === 'icecave') ? ['#a9d6f5', '#5f97c8'] : th.dark ? ['#7a7488', '#4a4556'] : ['#9da095', '#6c6f66'];
    const g = c.createLinearGradient(X, Y, X, Y + 30); g.addColorStop(0, base[0]); g.addColorStop(1, base[1]);
    c.fillStyle = 'rgba(0,0,0,0.3)'; rr(c, X + 1, Y + 2, 30, 30, 5); c.fill();
    c.fillStyle = g; rr(c, X, Y, 30, 30, 5); c.fill();
    c.strokeStyle = 'rgba(0,0,0,0.3)'; c.lineWidth = 0.8; rr(c, X + 2.5, Y + 2.5, 25, 25, 3); c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.25)'; rr(c, X + 2, Y + 1.5, 26, 2.5, 1.2); c.fill();
    const angry = e.st !== 'wait', look = px < X + 15 ? -1.5 : 1.5;
    if (angry) { glow(c, X + 9, Y + 12, 6, '#ff4a2a', 0.6); glow(c, X + 21, Y + 12, 6, '#ff4a2a', 0.6); }
    c.fillStyle = '#1b1426'; rr(c, X + 5, Y + 8, 8, 7, 2); c.fill(); rr(c, X + 17, Y + 8, 8, 7, 2); c.fill();
    c.fillStyle = angry ? '#ff6a3a' : '#ffe9a8'; blob(c, X + 9 + look, Y + 11.5, 1.8, 2); c.fill(); blob(c, X + 21 + look, Y + 11.5, 1.8, 2); c.fill();
    c.strokeStyle = '#1b1426'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(X + 4, Y + (angry ? 5 : 6.5)); c.lineTo(X + 13, Y + 7); c.moveTo(X + 26, Y + (angry ? 5 : 6.5)); c.lineTo(X + 17, Y + 7); c.stroke();
    c.fillStyle = '#1b1426'; rr(c, X + 7, Y + 19, 16, 6, 2); c.fill(); c.fillStyle = '#f4f0e6'; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(X + 8 + i * 3.8, Y + 19); c.lineTo(X + 9.8 + i * 3.8, Y + 22); c.lineTo(X + 11.6 + i * 3.8, Y + 19); c.fill(); }
    if (th.t.cap === 'moss' || themeName === 'meadow' || themeName === 'forest') { c.fillStyle = '#4c9a48'; rr(c, X - 0.5, Y - 1, 31, 3, 1.5); c.fill(); rr(c, X + 4, Y + 1, 2, 4, 1); c.fill(); }
    if (th.t.cap === 'snow' || themeName === 'icecave') { c.fillStyle = '#fff'; rr(c, X - 0.8, Y - 1.6, 31.6, 3.4, 1.7); c.fill(); }
  }

  /* ── items, coins, effects ── */
  function item(c, k, x, y, t) {
    c.save(); c.translate(x + 8, y + 8);
    switch (k) {
      case 'berry': case 'life': {
        const col = k === 'berry' ? ['#ff5a6e', '#c41f3a'] : ['#6fe07a', '#239a3a'];
        glow(c, 0, 1, 12, col[0], 0.25);
        const g = c.createRadialGradient(-2, -1, 0.5, 0, 1, 7); g.addColorStop(0, '#ffffff'); g.addColorStop(0.18, col[0]); g.addColorStop(1, col[1]);
        c.fillStyle = g; blob(c, 0, 1.5, 6.4, 6); c.fill();
        c.fillStyle = 'rgba(0,0,0,0.15)'; for (let i = 0; i < 5; i++) { blob(c, -3 + (i % 3) * 3, 0 + Math.floor(i / 3) * 3.5, 0.5, 0.5); c.fill(); }
        c.fillStyle = '#3f9a3a'; c.beginPath(); c.ellipse(-2.5, -5, 3, 1.4, -0.5, 0, TAU); c.fill(); c.beginPath(); c.ellipse(2.5, -5, 3, 1.4, 0.5, 0, TAU); c.fill();
        c.strokeStyle = '#6b3e1f'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(0, -4); c.lineTo(0.6, -7); c.stroke();
        if (k === 'life') { c.fillStyle = '#fff'; c.font = 'bold 5px sans-serif'; c.textAlign = 'center'; c.fillText('1UP', 0, 3.3); }
        break;
      }
      case 'flower': {
        glow(c, 0, -2, 14, '#ff8a2a', 0.4 + 0.15 * Math.sin(t * 0.2));
        c.strokeStyle = '#3f9a3a'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, 8); c.quadraticCurveTo(1, 3, 0, -1); c.stroke();
        c.fillStyle = '#4caf47'; c.beginPath(); c.ellipse(-3, 5, 3, 1.2, 0.5, 0, TAU); c.fill(); c.beginPath(); c.ellipse(3, 4, 3, 1.2, -0.5, 0, TAU); c.fill();
        for (let i = 0; i < 6; i++) { c.save(); c.translate(0, -2); c.rotate(i * TAU / 6 + Math.sin(t * 0.1) * 0.1); const g = c.createLinearGradient(0, 0, 0, -6); g.addColorStop(0, '#ffd23f'); g.addColorStop(1, '#ff5a1f'); c.fillStyle = g; blob(c, 0, -3.6, 2, 3.4); c.fill(); c.restore(); }
        c.fillStyle = '#fff3b0'; blob(c, 0, -2, 2.4, 2.4); c.fill(); c.fillStyle = '#1b1426'; blob(c, -0.8, -2.3, 0.4, 0.6); c.fill(); blob(c, 0.8, -2.3, 0.4, 0.6); c.fill();
        break;
      }
      case 'feather': {
        c.rotate(-0.5 + Math.sin(t * 0.08) * 0.15); glow(c, 0, 0, 12, '#c9b6ff', 0.35);
        const g = c.createLinearGradient(-3, 0, 3, 0); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#b49cf0');
        c.fillStyle = g; c.beginPath(); c.moveTo(0, 8); c.quadraticCurveTo(-5, 0, 0, -8); c.quadraticCurveTo(5, 0, 0, 8); c.fill();
        c.strokeStyle = '#7a5ad6'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(0, 9); c.lineTo(0, -7); c.stroke();
        for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(0, i * 2.5); c.lineTo(-2.8, i * 2.5 - 1.5); c.moveTo(0, i * 2.5 + 0.8); c.lineTo(2.8, i * 2.5 - 0.7); c.stroke(); }
        break;
      }
      case 'star': {
        c.rotate(Math.sin(t * 0.15) * 0.2); glow(c, 0, 0, 16, '#ffe066', 0.55);
        const g = c.createRadialGradient(-1, -2, 0.5, 0, 0, 8); g.addColorStop(0, '#fffbe0'); g.addColorStop(1, '#ffb627');
        c.fillStyle = g; c.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 3.2 : 7.5, a = -Math.PI / 2 + i * Math.PI / 5; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fill();
        c.fillStyle = '#1b1426'; blob(c, -1.4, -0.6, 0.5, 0.9); c.fill(); blob(c, 1.4, -0.6, 0.5, 0.9); c.fill();
        break;
      }
      case 'shard': {
        c.rotate(t * 0.02); glow(c, 0, 0, 26, '#ffd23f', 0.6 + 0.2 * Math.sin(t * 0.1));
        c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = 'rgba(255,230,140,0.25)'; for (let i = 0; i < 8; i++) { c.rotate(TAU / 8); c.beginPath(); c.moveTo(-1.5, 0); c.lineTo(0, -22); c.lineTo(1.5, 0); c.fill(); } c.restore();
        const g = c.createLinearGradient(-6, -8, 6, 8); g.addColorStop(0, '#fffbe0'); g.addColorStop(0.5, '#ffd23f'); g.addColorStop(1, '#ff8a1f');
        c.fillStyle = g; c.beginPath(); c.moveTo(0, -9); c.lineTo(6, -1); c.lineTo(2, 9); c.lineTo(-4, 6); c.lineTo(-6, -2); c.closePath(); c.fill();
        c.fillStyle = 'rgba(255,255,255,0.7)'; c.beginPath(); c.moveTo(0, -9); c.lineTo(-6, -2); c.lineTo(-1, -1); c.fill();
        break;
      }
    }
    c.restore();
  }
  function coin(c, x, y, t, scale) {
    const s = scale || 1, w = Math.max(0.15, Math.abs(Math.cos(t * 0.07 + x * 0.05)));
    c.save(); c.translate(x, y); c.scale(s, s);
    c.fillStyle = '#b87400'; blob(c, 0, 0, 5 * w + 0.6, 6); c.fill();
    const g = c.createLinearGradient(-5, -6, 5, 6); g.addColorStop(0, '#fff3a6'); g.addColorStop(0.45, '#ffd23f'); g.addColorStop(1, '#e8a412');
    c.fillStyle = g; blob(c, 0, 0, 5 * w, 5.6); c.fill();
    if (w > 0.45) { c.strokeStyle = 'rgba(184,116,0,0.8)'; c.lineWidth = 0.6; c.beginPath(); c.ellipse(0, 0, 3.4 * w, 3.9, 0, 0, TAU); c.stroke(); c.fillStyle = 'rgba(184,116,0,0.8)'; blob(c, 0, 0, 1.3 * w, 1.3); c.fill(); }
    c.fillStyle = 'rgba(255,255,255,0.75)'; blob(c, -1.8 * w, -2.6, 0.9 * w, 1.6); c.fill();
    c.restore();
  }
  function rune(c, x, y, t, ghost) {
    c.save(); c.translate(x, y + Math.sin(t * 0.06) * 1.2); if (ghost) c.globalAlpha = 0.4;
    glow(c, 0, 0, 20, '#ffb627', 0.5 + 0.2 * Math.sin(t * 0.08));
    const w = 0.35 + 0.65 * Math.abs(Math.cos(t * 0.035));
    c.scale(w, 1);
    c.fillStyle = '#8a4a00'; blob(c, 0, 0, 8.6, 8.6); c.fill();
    const g = c.createRadialGradient(-2, -3, 1, 0, 0, 8); g.addColorStop(0, '#fff2b0'); g.addColorStop(0.5, '#ffb627'); g.addColorStop(1, '#d97a0a');
    c.fillStyle = g; blob(c, 0, 0, 7.8, 7.8); c.fill();
    c.strokeStyle = '#a85a00'; c.lineWidth = 0.7; c.beginPath(); c.arc(0, 0, 6, 0, TAU); c.stroke();
    const gg = c.createLinearGradient(0, -4, 0, 4); gg.addColorStop(0, '#9ff6ff'); gg.addColorStop(1, '#2a9de0');
    c.fillStyle = gg; c.beginPath(); c.moveTo(0, -4.4); c.lineTo(3.4, 0); c.lineTo(0, 4.4); c.lineTo(-3.4, 0); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.8)'; c.beginPath(); c.moveTo(0, -4.4); c.lineTo(-3.4, 0); c.lineTo(-0.6, -0.4); c.fill();
    c.restore();
  }
  function fireball(c, e, t, evil, themeName) {
    const col = evil ? (themeName === 'citadel' ? ['#c58bff', '#ffffff'] : ['#ff4a5a', '#ffd0d6']) : ['#ff8a1f', '#fff3b0'];
    const X = e.x + 4, Y = e.y + 4;
    for (let i = 3; i >= 1; i--) { c.fillStyle = rgba(col[0], 0.15 * (4 - i)); blob(c, X - e.vx * i * 1.2, Y - e.vy * i * 1.2, 3.5 - i * 0.5, 3.5 - i * 0.5); c.fill(); }
    glow(c, X, Y, 10, col[0], 0.6);
    c.fillStyle = col[0]; blob(c, X, Y, 3.6, 3.6); c.fill(); c.fillStyle = col[1]; blob(c, X + Math.cos(t * 0.5), Y + Math.sin(t * 0.5), 1.8, 1.8); c.fill();
  }
  function firebar(c, e, t, themeName) {
    const col = themeName === 'citadel' ? '#b06bff' : themeName === 'bogcastle' ? '#7fe36a' : '#ff7a1f';
    for (let i = 0; i <= e.len; i++) {
      const bx = e.cx + Math.cos(e.ang) * i * 8, by = e.cy + Math.sin(e.ang) * i * 8;
      glow(c, bx, by, 9, col, 0.55);
      c.fillStyle = col; blob(c, bx, by, 3.6, 3.6); c.fill(); c.fillStyle = '#fff6d0'; blob(c, bx, by, 1.6, 1.6); c.fill();
    }
  }
  function spring(c, e, themeName, t) {
    const k = THEMES[themeName].spring, sq = e.sq > 0 ? Math.sin(e.sq / 10 * Math.PI) * 4 : 0, X = e.x + 8, Y = e.y + 16;
    c.save(); c.translate(X, Y);
    if (k === 'mushroom' || k === 'glowshroom') {
      const cap = k === 'mushroom' ? ['#ff5a5a', '#c41f3a'] : ['#7ff0e0', '#2fb3a8'];
      if (k === 'glowshroom') glow(c, 0, -9, 16, '#7ff0e0', 0.45);
      c.fillStyle = '#f2e8d6'; rr(c, -2.6, -6 + sq * 0.5, 5.2, 6 - sq * 0.5, 2); c.fill();
      c.save(); c.translate(0, -6 + sq * 0.6); c.scale(1 + sq * 0.06, 1 - sq * 0.08);
      const g = c.createRadialGradient(-2, -5, 0.5, 0, -2, 9); g.addColorStop(0, shade(cap[0], 0.3)); g.addColorStop(1, cap[1]);
      c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, 8.4, 6.4, 0, Math.PI, 0); c.fill(); c.fillStyle = shade(cap[1], -0.2); rr(c, -8.4, -0.6, 16.8, 1.6, 0.8); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.9)'; [[-4, -3, 1.5], [1, -4.6, 1.8], [5, -2.4, 1.2]].forEach(([a, b, r]) => { blob(c, a, b, r, r); c.fill(); });
      c.restore();
    } else if (k === 'drum') {
      c.fillStyle = '#a8532a'; rr(c, -7, -9 + sq, 14, 9 - sq, 2); c.fill(); c.strokeStyle = '#ffd23f'; c.lineWidth = 0.7; c.beginPath(); for (let i = 0; i < 5; i++) { c.moveTo(-6 + i * 3, -8.5 + sq); c.lineTo(-4.5 + i * 3, -0.5); } c.stroke();
      c.fillStyle = '#f4e0b8'; c.beginPath(); c.ellipse(0, -9 + sq, 7.2, 2, 0, 0, TAU); c.fill();
    } else {
      c.strokeStyle = '#9aa6b8'; c.lineWidth = 1.2; c.beginPath(); for (let i = 0; i < 4; i++) { const yy = -1.5 - i * (2.2 - sq * 0.4); c.moveTo(-5, yy); c.lineTo(5, yy - 1); } c.stroke();
      c.fillStyle = '#3a3440'; rr(c, -7, -1.5, 14, 1.5, 0.7); c.fill();
      const top = k === 'coil' ? '#8fd3ff' : '#c58bff';
      c.fillStyle = top; rr(c, -7.5, -11 + sq, 15, 2.6, 1.3); c.fill(); c.fillStyle = 'rgba(255,255,255,0.6)'; rr(c, -7, -11 + sq, 14, 0.9, 0.4); c.fill();
    }
    c.restore();
  }
  function mover(c, e, themeName, t) {
    const k = e.k === 'fall' ? 'crumble' : THEMES[themeName].mover, X = e.x, Y = e.y;
    c.save();
    if (k === 'crumble') {
      const shake = e.tm > 0 ? Math.sin(t * 1.7) * 0.6 : 0; c.translate(shake, 0);
      const T = THEMES[themeName].t; const g = c.createLinearGradient(0, Y, 0, Y + 9); g.addColorStop(0, T.soil[0]); g.addColorStop(1, T.soil[2]);
      c.fillStyle = g; c.beginPath(); c.moveTo(X, Y); c.lineTo(X + 48, Y); c.lineTo(X + 44, Y + 7); c.lineTo(X + 30, Y + 10); c.lineTo(X + 18, Y + 8); c.lineTo(X + 4, Y + 7); c.closePath(); c.fill();
      c.fillStyle = T.cap3[1]; rr(c, X - 0.5, Y - 1, 49, 2.8, 1.4); c.fill();
      c.strokeStyle = 'rgba(0,0,0,0.45)'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(X + 16, Y + 1); c.lineTo(X + 19, Y + 5); c.lineTo(X + 17, Y + 8); c.moveTo(X + 32, Y + 2); c.lineTo(X + 29, Y + 6); c.stroke();
    } else if (k === 'carpet') {
      c.translate(X, Y);
      const wave = (u) => Math.sin(u * 0.25 + t * 0.15) * 1.3;
      c.fillStyle = '#8a1f3a'; c.beginPath(); c.moveTo(0, wave(0)); for (let u = 4; u <= 48; u += 4) c.lineTo(u, wave(u)); for (let u = 48; u >= 0; u -= 4) c.lineTo(u, wave(u) + 4.5); c.closePath(); c.fill();
      c.strokeStyle = '#ffd23f'; c.lineWidth = 0.8; c.beginPath(); for (let u = 0; u <= 48; u += 4) c.lineTo(u, wave(u) + 1); c.stroke(); c.beginPath(); for (let u = 0; u <= 48; u += 4) c.lineTo(u, wave(u) + 3.5); c.stroke();
      c.fillStyle = '#2fa3a3'; for (let u = 8; u < 44; u += 10) { c.beginPath(); c.moveTo(u, wave(u) + 2.2); c.lineTo(u + 2.5, wave(u + 2.5) + 1.2); c.lineTo(u + 5, wave(u + 5) + 2.2); c.lineTo(u + 2.5, wave(u + 2.5) + 3.2); c.fill(); }
      c.strokeStyle = '#ffd23f'; c.lineWidth = 0.6; for (const u of [0, 48]) for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(u, wave(u) + 1 + i * 1.3); c.lineTo(u + (u ? 2.5 : -2.5), wave(u) + 2 + i * 1.6); c.stroke(); }
      glow(c, 24, 10, 14, '#ffe9a8', 0.15);
    } else if (k === 'floe') {
      c.translate(X, Y); const g = c.createLinearGradient(0, 0, 0, 8); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#8fc8ee');
      c.fillStyle = g; c.beginPath(); c.moveTo(-1, 0); c.lineTo(49, 0); c.lineTo(45, 6); c.lineTo(32, 9); c.lineTo(14, 8); c.lineTo(3, 5); c.closePath(); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.7)'; c.fillRect(4, 1, 18, 1);
    } else if (k === 'cloud') {
      c.translate(X, Y); c.fillStyle = '#e1eefb'; blob(c, 24, 5, 26, 5); c.fill(); c.fillStyle = '#fff'; [[8, 1, 9, 5], [22, -1, 12, 6], [38, 1, 10, 5]].forEach(([a, b, rx, ry]) => { blob(c, a, b, rx, ry); c.fill(); });
    } else if (k === 'chain') {
      c.strokeStyle = '#4a4652'; c.lineWidth = 1.2; for (const u of [6, 42]) { c.beginPath(); for (let yy = Y; yy > Y - 240; yy -= 4) { c.moveTo(X + u - 1, yy); c.lineTo(X + u + 1, yy - 3); } c.stroke(); }
      const g = c.createLinearGradient(0, Y, 0, Y + 8); g.addColorStop(0, '#8a8394'); g.addColorStop(1, '#4a4552'); c.fillStyle = g; rr(c, X, Y, 48, 8, 2); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.2)'; c.fillRect(X + 1, Y + 0.6, 46, 1);
    } else { // raft (log raft with a leaf sail)
      c.translate(X, Y);
      for (let i = 0; i < 3; i++) { const g = c.createLinearGradient(0, 1, 0, 7); g.addColorStop(0, '#b37a45'); g.addColorStop(1, '#6b4122'); c.fillStyle = g; rr(c, i * 16, 0.5, 16, 6.5, 3.2); c.fill(); c.fillStyle = '#d9a874'; blob(c, i * 16 + 14.5, 3.7, 1.4, 2.6); c.fill(); }
      c.strokeStyle = '#d9c08a'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(10, 0); c.lineTo(10, 7); c.moveTo(38, 0); c.lineTo(38, 7); c.stroke();
      c.fillStyle = '#4caf47'; c.beginPath(); c.ellipse(24, -2, 6, 2.2, Math.sin(t * 0.1) * 0.2, 0, TAU); c.fill();
    }
    c.restore();
  }
  function checkpoint(c, e, t) {
    const X = e.x + 6, Y = e.y + 32;
    c.fillStyle = '#3a3440'; rr(c, X - 3, Y - 2.5, 6, 2.5, 1); c.fill(); c.fillRect(X - 0.8, Y - 26, 1.6, 24);
    c.strokeStyle = '#3a3440'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(X, Y - 25); c.quadraticCurveTo(X + 6, Y - 27, X + 7, Y - 22); c.stroke();
    const lx = X + 7, ly = Y - 18;
    if (e.on) glow(c, lx, ly, 22, '#ffc65a', 0.55 + 0.1 * Math.sin(t * 0.2));
    c.fillStyle = '#3a3440'; rr(c, lx - 3, ly - 4, 6, 1.4, 0.6); c.fill(); rr(c, lx - 2.6, ly + 3, 5.2, 1.4, 0.6); c.fill();
    c.fillStyle = e.on ? '#ffe7a0' : 'rgba(200,210,230,0.45)'; rr(c, lx - 2.3, ly - 2.8, 4.6, 6, 1); c.fill();
    if (e.on) { c.fillStyle = '#ffb627'; blob(c, lx, ly + 0.8, 1, 1.6 + Math.sin(t * 0.4) * 0.3); c.fill(); }
  }
  function goal(c, gx, baseY, t, lit, litT) {
    // Sun Beacon: stone pedestal, tall iron post, lantern cage with a sun crystal
    const X = gx + 8;
    c.fillStyle = 'rgba(0,0,0,0.2)'; blob(c, X, baseY, 16, 2.5); c.fill();
    const sg = c.createLinearGradient(0, baseY - 12, 0, baseY); sg.addColorStop(0, '#d8d2c4'); sg.addColorStop(1, '#8f877a');
    c.fillStyle = sg; rr(c, X - 12, baseY - 8, 24, 8, 2); c.fill(); rr(c, X - 8, baseY - 13, 16, 6, 2); c.fill();
    c.fillStyle = '#c9a646'; c.fillRect(X - 8, baseY - 11, 16, 1);
    const pg = c.createLinearGradient(X - 2, 0, X + 2, 0); pg.addColorStop(0, '#2c2833'); pg.addColorStop(0.5, '#5a5468'); pg.addColorStop(1, '#2c2833');
    c.fillStyle = pg; c.fillRect(X - 1.6, baseY - 88, 3.2, 76);
    for (let i = 0; i < 3; i++) { c.fillStyle = '#c9a646'; rr(c, X - 2.6, baseY - 30 - i * 22, 5.2, 2, 1); c.fill(); }
    const ly = baseY - 98;
    if (lit) {
      const a = Math.min(1, litT / 30);
      c.save(); c.globalCompositeOperation = 'lighter'; c.translate(X, ly);
      for (let i = 0; i < 12; i++) { c.rotate(TAU / 12); const L = (40 + 16 * Math.sin(t * 0.05 + i)) * a; const g = c.createLinearGradient(0, 0, 0, -L); g.addColorStop(0, 'rgba(255,230,140,0.5)'); g.addColorStop(1, 'rgba(255,230,140,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(-2.5, 0); c.lineTo(0, -L); c.lineTo(2.5, 0); c.fill(); }
      c.restore();
      glow(c, X, ly, 60 * a, '#ffd77a', 0.75);
    } else glow(c, X, ly, 14, '#ffd77a', 0.15 + 0.08 * Math.sin(t * 0.08));
    c.fillStyle = '#2c2833'; c.beginPath(); c.moveTo(X - 8, ly - 8); c.lineTo(X, ly - 15); c.lineTo(X + 8, ly - 8); c.fill(); rr(c, X - 7, ly + 7, 14, 2.6, 1); c.fill();
    c.fillStyle = lit ? '#fff3c4' : 'rgba(190,210,235,0.35)'; rr(c, X - 6, ly - 8, 12, 15, 2); c.fill();
    c.strokeStyle = '#2c2833'; c.lineWidth = 1; c.beginPath(); c.moveTo(X - 2, ly - 8); c.lineTo(X - 2, ly + 7); c.moveTo(X + 2, ly - 8); c.lineTo(X + 2, ly + 7); c.stroke();
    const cg = c.createLinearGradient(X - 3, ly - 4, X + 3, ly + 4); cg.addColorStop(0, lit ? '#ffffff' : '#c9d6e8'); cg.addColorStop(1, lit ? '#ffb627' : '#8a9ab0');
    c.fillStyle = cg; c.beginPath(); c.moveTo(X, ly - 5); c.lineTo(X + 3, ly); c.lineTo(X, ly + 5); c.lineTo(X - 3, ly); c.closePath(); c.fill();
  }
  function boss(c, e, t) {
    const B = BOSSES[e.kind];
    if (e.inv > 0 && (Math.floor(t / 3) % 2)) c.globalAlpha = 0.45;
    const X = e.x + 16, Y = e.y + 30, f = e.face || -1, dy = e.dying ? Math.sin(t) * 1.5 : 0;
    c.save(); c.translate(X, Y + dy);
    if (e.kind === 2) glow(c, 0, -18, 46, '#b06bff', 0.35);
    else if (e.kind === 1) glow(c, 0, -20, 40, '#ff7a1f', 0.35);
    c.fillStyle = 'rgba(0,0,0,0.25)'; blob(c, 0, 0, 18, 3); c.fill();
    c.scale(f, 1);
    const breathe = Math.sin(t * 0.08) * 0.8;
    if (e.kind === 2) { // cape
      c.fillStyle = '#2a173f'; c.beginPath(); c.moveTo(-12, -28); c.quadraticCurveTo(-30, -14 + Math.sin(t * 0.12) * 3, -24, 2); c.lineTo(10, 2); c.lineTo(6, -26); c.fill();
      c.fillStyle = '#7a1f3a'; c.beginPath(); c.moveTo(-10, -26); c.quadraticCurveTo(-26, -14, -21, 0); c.lineTo(-14, 0); c.quadraticCurveTo(-18, -14, -6, -24); c.fill();
    }
    // feet
    c.fillStyle = B.dark; blob(c, -9, -2, 6, 3); c.fill(); blob(c, 9, -2, 6, 3); c.fill();
    // body
    const g = c.createRadialGradient(-6, -26, 3, 0, -16, 24); g.addColorStop(0, shade(B.color, 0.25)); g.addColorStop(1, B.dark);
    c.fillStyle = g; c.beginPath(); c.ellipse(0, -16 - breathe * 0.3, 17 + breathe * 0.3, 15 + breathe * 0.5, 0, 0, TAU); c.fill();
    c.fillStyle = B.belly; c.beginPath(); c.ellipse(3, -11, 10, 8.5, 0, 0, TAU); c.fill();
    c.strokeStyle = rgba(B.dark, 0.4); c.lineWidth = 0.7; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-5, -15 + i * 3.5); c.quadraticCurveTo(3, -13 + i * 3.5, 11, -15 + i * 3.5); c.stroke(); }
    // arms
    const swing = Math.sin(t * 0.15) * 2;
    c.fillStyle = B.color; blob(c, 13, -12 + swing, 4.5, 4); c.fill(); blob(c, -14, -12 - swing, 4.5, 4); c.fill();
    // head features
    c.fillStyle = '#fff'; blob(c, 6, -24, 4, 4.4); c.fill(); blob(c, 13.5, -22, 3.2, 3.6); c.fill();
    c.fillStyle = e.inv > 0 ? '#ff2a2a' : (e.kind === 2 ? '#c58bff' : '#1b1426'); blob(c, 7, -23.6, 2, 2.4); c.fill(); blob(c, 14.2, -21.6, 1.6, 2); c.fill();
    c.strokeStyle = '#1b1426'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(1, -29); c.lineTo(10, -27); c.moveTo(11, -26.5); c.lineTo(16.5, -25.5); c.stroke();
    c.fillStyle = '#3a0a14'; c.beginPath(); c.moveTo(4, -14); c.quadraticCurveTo(11, -8, 17, -15); c.quadraticCurveTo(11, -12, 4, -14); c.fill();
    c.fillStyle = '#fff'; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(5.5 + i * 2.8, -13.8); c.lineTo(6.6 + i * 2.8, -11.6); c.lineTo(7.7 + i * 2.8, -13.8); c.fill(); }
    if (e.kind === 0) { // bog brute: mossy back, reed crown
      c.fillStyle = '#4f7a2a'; [[-10, -27, 4], [-4, -30, 3.5], [-14, -20, 3]].forEach(([a, b, r]) => { blob(c, a, b, r, r * 0.8); c.fill(); });
      c.strokeStyle = '#a8c46a'; c.lineWidth = 1.2; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-2 + i * 3, -30); c.lineTo(-3 + i * 3.4, -37 - (i % 2) * 2); c.stroke(); }
    } else if (e.kind === 1) { // tusks + flame mane
      c.fillStyle = '#fff6d6'; c.beginPath(); c.moveTo(15, -13); c.quadraticCurveTo(22, -16, 21, -24); c.quadraticCurveTo(19, -17, 14, -16); c.fill();
      for (let i = 0; i < 5; i++) { const fl = Math.sin(t * 0.3 + i) * 2; c.fillStyle = i % 2 ? '#ffb347' : '#ff5a1f'; c.beginPath(); c.moveTo(-14 + i * 5, -26 + Math.abs(i - 2)); c.quadraticCurveTo(-16 + i * 5, -36 - fl, -11 + i * 5, -40 - fl - (i % 2) * 3); c.quadraticCurveTo(-9 + i * 5, -32, -9 + i * 5, -26 + Math.abs(i - 2)); c.fill(); }
    } else { // crown + staff
      const cg = c.createLinearGradient(0, -40, 0, -30); cg.addColorStop(0, '#fff3a6'); cg.addColorStop(1, '#d9a412');
      c.fillStyle = cg; c.beginPath(); c.moveTo(-4, -30); c.lineTo(-4, -37); c.lineTo(0, -33); c.lineTo(4, -40); c.lineTo(8, -33); c.lineTo(12, -37); c.lineTo(12, -30); c.closePath(); c.fill();
      c.fillStyle = '#e63946'; blob(c, 4, -33, 1.4, 1.4); c.fill();
      c.strokeStyle = '#4a2c16'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(17, 0); c.lineTo(19, -30); c.stroke();
      glow(c, 19, -32, 10, '#b06bff', 0.7); c.fillStyle = '#d6b0ff'; blob(c, 19, -32, 2.6, 2.6); c.fill();
    }
    c.restore(); c.globalAlpha = 1;
  }
  function wave(c, e, t) { c.fillStyle = 'rgba(190,150,100,0.85)'; for (let i = 0; i < 3; i++) { blob(c, e.x + 5 + (i - 1) * 3, e.y + 8 - i * 1.5 - Math.abs(Math.sin(t * 0.5 + i)) * 2, 3, 3); c.fill(); } }

  return { doran, updScarf, enemy, crusher, item, coin, rune, fireball, firebar, spring, mover, checkpoint, goal, boss, wave };
})();
