'use strict';
/* Doran's Quest: overworld map. Walk between level nodes; each world has its own island and landmarks. */
const MAPDECO = [
  { land: ['#8fd97a', '#5fb45a'], beach: '#f3e2b0', sea: ['#3f9fe0', '#2a78c0'], items: [
    ['house', 22, 128, 0.55], ['house', 46, 122, 0.5], ['lamp', 60, 150, 0.6], ['windmill', 70, 92, 0.6], ['bigshroom', 168, 140, 0.45], ['bigshroom', 180, 148, 0.35],
    ['tree', 110, 70, 0.4], ['tree', 125, 62, 0.45], ['tree', 140, 72, 0.38], ['tree', 250, 60, 0.4], ['tree', 262, 70, 0.34], ['tree', 330, 168, 0.42], ['tree', 350, 160, 0.36],
    ['tree', 20, 60, 0.4], ['tree', 36, 52, 0.36], ['bush', 260, 140, 0.8], ['bush', 300, 150, 0.7], ['tree', 380, 70, 0.35], ['bush', 108, 128, 0.8]] },
  { land: ['#f2d08c', '#dcae62'], beach: '#fff0c8', sea: ['#2f9ad0', '#1f6fa8'], items: [
    ['palm', 40, 100, 0.45], ['palm', 54, 108, 0.38], ['pyr', 135, 100, 1], ['pyr', 160, 108, 0.7], ['palm', 205, 92, 0.4], ['cactusbig', 120, 175, 0.4], ['cactusbig', 270, 80, 0.42],
    ['cactusbig', 300, 170, 0.38], ['palm', 345, 170, 0.4], ['pyr', 360, 70, 0.8], ['cactusbig', 30, 170, 0.36], ['rock', 190, 160, 1.4], ['rock', 280, 55, 1.2], ['oasis', 47, 116, 1]] },
  { land: ['#eef6ff', '#c8dcf0'], beach: '#dfeaf6', sea: ['#2a6fb0', '#1a4c86'], items: [
    ['peak', 150, 60, 1], ['peak', 190, 50, 1.3], ['peak', 380, 80, 1], ['pine', 40, 120, 0.4], ['pine', 52, 128, 0.34], ['pine', 120, 150, 0.42], ['pine', 135, 160, 0.34],
    ['pine', 205, 150, 0.4], ['pine', 270, 160, 0.4], ['pine', 285, 150, 0.34], ['pine', 350, 160, 0.38], ['pine', 30, 70, 0.38], ['pine', 270, 60, 0.36], ['snowlump', 110, 80, 1.4]] },
];
class WorldMap {
  constructor(app) { this.app = app; this.path = []; this.pos = null; this.frame = 0; this.face = 1; }
  get wi() { return this.app.save.world; }
  get W() { return WORLDS[this.wi]; }
  node(id) { return this.W.nodes.find(n => n.id === id); }
  cur() { return this.node(this.app.save.node) || this.W.nodes[0]; }
  done(n) { const s = this.app.save; if (n.type === 'start' || n.type === 'shop') return true; if (n.type === 'next') return false; return !!s.cleared[n.id]; }
  canMove(a, b) { return this.done(this.node(a)) || this.done(this.node(b)); }
  neighbors(id) { return this.W.edges.filter(e => e.includes(id)).map(e => e[0] === id ? e[1] : e[0]); }
  route(from, to) {
    const prev = { [from]: null }, q = [from];
    while (q.length) { const c = q.shift(); if (c === to) break; for (const n of this.neighbors(c)) if (!(n in prev) && this.canMove(c, n)) { prev[n] = c; q.push(n); } }
    if (!(to in prev)) return null;
    const out = []; let c = to; while (c !== from) { out.unshift(c); c = prev[c]; } return out;
  }
  reset() { const n = this.cur(); this.pos = { x: n.x, y: n.y }; this.path = []; this.scarf = null; }
  walking() { return this.path.length > 0; }
  goTo(id) { if (this.walking()) return false; const r = this.route(this.app.save.node, id); if (!r || !r.length) return false; this.path = r; AUDIO.sfx('select'); return true; }
  update(inp) {
    this.frame++;
    if (!this.pos) this.reset();
    this.vx = 0;
    if (this.path.length) {
      const n = this.node(this.path[0]);
      const dx = n.x - this.pos.x, dy = n.y - this.pos.y, d = Math.hypot(dx, dy), sp = 2.2;
      if (d <= sp) { this.pos = { x: n.x, y: n.y }; this.app.save.node = n.id; this.path.shift(); if (!this.path.length) { this.app.mapChanged(); this.app.persist(); } }
      else { this.pos.x += dx / d * sp; this.pos.y += dy / d * sp; this.vx = sp; if (Math.abs(dx) > 0.3) this.face = dx < 0 ? -1 : 1; }
      return;
    }
    for (const [k, dx, dy] of [['leftP', -1, 0], ['rightP', 1, 0], ['upP', 0, -1], ['downP', 0, 1]]) {
      if (!inp[k]) continue;
      const c = this.cur(); let best = null, bs = 0.5;
      for (const nid of this.neighbors(c.id)) { const n = this.node(nid), vx = n.x - c.x, vy = n.y - c.y, l = Math.hypot(vx, vy), s = (vx * dx + vy * dy) / l; if (s > bs) { bs = s; best = n; } }
      if (best) { if (this.canMove(c.id, best.id)) this.goTo(best.id); else { AUDIO.sfx('error'); this.app.toast('Clear this level first!'); } }
    }
    if (inp.enterP) this.app.enterNode();
  }
  offset(VW) {
    if (VW >= 410) return (VW - 400) / 2;
    const want = VW / 2 - (this.pos ? this.pos.x : 0);
    return Math.max(VW - 405, Math.min(5, want));
  }
  oy(VH) { return Math.max(18, (VH - 205) / 2 + 6); }
  tap(lx, ly, VW, VH) {
    const ox = this.offset(VW), oy = this.oy(VH);
    let best = null, bd = 24;
    for (const n of this.W.nodes) { const d = Math.hypot(n.x + ox - lx, n.y + oy - ly); if (d < bd) { bd = d; best = n; } }
    if (!best) return;
    if (best.id === this.app.save.node && !this.walking()) { this.app.enterNode(); return; }
    if (!this.goTo(best.id)) { AUDIO.sfx('error'); this.app.toast(best.type === 'next' ? 'Defeat the castle boss first!' : 'You can\'t reach that yet.'); }
  }
  islandPath(ctx, ox, oy, grow) {
    const cx = ox + 200, cy = oy + 100, N = 90; ctx.beginPath();
    for (let i = 0; i <= N; i++) {
      const a = i / N * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
      const sx = Math.sign(ca) * Math.pow(Math.abs(ca), 0.45), sy = Math.sign(sa) * Math.pow(Math.abs(sa), 0.45);
      const wob = 1 + 0.035 * Math.sin(a * 5 + this.wi) + 0.025 * Math.sin(a * 11 + 2 * this.wi);
      const x = cx + sx * (198 + grow) * wob, y = cy + sy * (100 + grow) * wob;
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.closePath();
  }
  draw(ctx, VW, VH) {
    const S = ART.S, W = this.W, s = this.app.save, f = this.frame, D = MAPDECO[this.wi];
    ctx.setTransform(S, 0, 0, S, 0, 0);
    const ox = this.offset(VW), oy = this.oy(VH);
    const sg = ctx.createLinearGradient(0, 0, 0, VH); sg.addColorStop(0, D.sea[0]); sg.addColorStop(1, D.sea[1]);
    ctx.fillStyle = sg; ctx.fillRect(0, 0, VW, VH);
    ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 0.8;
    for (let i = 0; i < 26; i++) { const x = (hash1(i) * VW + f * 0.08 * (1 + i % 3)) % (VW + 20) - 10, y = hash1(i + 50) * VH; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 4, y - 2, x + 8, y); ctx.stroke(); }
    ctx.fillStyle = 'rgba(255,255,255,0.22)'; this.islandPath(ctx, ox, oy, 9 + Math.sin(f * 0.04) * 1.5); ctx.fill();
    ctx.fillStyle = D.beach; this.islandPath(ctx, ox, oy, 4); ctx.fill();
    const lg = ctx.createLinearGradient(0, oy, 0, oy + 200); lg.addColorStop(0, D.land[0]); lg.addColorStop(1, D.land[1]);
    ctx.fillStyle = lg; this.islandPath(ctx, ox, oy, -2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.12)'; for (let i = 0; i < 40; i++) { ART.blob(ctx, ox + 20 + hash1(i * 3) * 360, oy + 15 + hash1(i * 7) * 170, 5 + hash1(i) * 8, 2); ctx.fill(); }
    // landmarks behind the paths
    const decoBack = D.items.filter(d => d[2] < 115);
    const decoFront = D.items.filter(d => d[2] >= 115);
    for (const d of decoBack) this.drawDeco(ctx, d, ox, oy);
    // roads
    for (const [a, b] of W.edges) {
      const A = this.node(a), B = this.node(b), open = this.canMove(a, b);
      const ax = A.x + ox, ay = A.y + oy, bx = B.x + ox, by = B.y + oy, mx = (ax + bx) / 2 + (by - ay) * 0.12, my = (ay + by) / 2 - (bx - ax) * 0.12;
      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(60,40,20,0.25)'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(ax, ay + 1.5); ctx.quadraticCurveTo(mx, my + 1.5, bx, by + 1.5); ctx.stroke();
      ctx.strokeStyle = open ? '#f7e8c4' : '#bfb49c'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.quadraticCurveTo(mx, my, bx, by); ctx.stroke();
      if (open) { ctx.setLineDash([2, 5]); ctx.strokeStyle = '#c9a76a'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.quadraticCurveTo(mx, my, bx, by); ctx.stroke(); ctx.setLineDash([]); }
    }
    for (const d of decoFront) this.drawDeco(ctx, d, ox, oy);
    for (const n of W.nodes) this.drawNode(ctx, n, n.x + ox, n.y + oy);
    if (!this.pos) this.reset();
    const px = this.pos.x + ox, py = this.pos.y + oy + 3;
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ART.blob(ctx, px, py, 7, 2.2); ctx.fill();
    const fake = { h: s.power > 0 ? 24 : 14, face: this.face, t: f, scarf: this.scarf };
    ACT.updScarf(fake, px - this.face * (s.power > 0 ? 2.7 : 2.2), py - (s.power > 0 ? 14 : 8.3) + 0.4 - (this.walking() ? Math.abs(Math.sin(f * 0.3)) : 0)); this.scarf = fake.scarf;
    ACT.doran(ctx, { x: px, y: py, big: s.power > 0, face: this.face, power: s.power, star: s.star, t: f, onGround: true, vx: this.walking() ? 2.2 : 0, vy: 0, phase: f * 0.55, sq: 0, spin: 0, fly: 0, dead: false, blink: (f % 200) < 7, scarfObj: fake });
    ART.vignette(ctx, VW, VH, false);
  }
  drawDeco(ctx, d, ox, oy) {
    const [k, x, y, sc] = d, X = ox + x, Y = oy + y;
    if (k === 'pyr') {
      const h = 34 * sc; ctx.fillStyle = '#e8b06a'; ctx.beginPath(); ctx.moveTo(X - h, Y); ctx.lineTo(X, Y - h); ctx.lineTo(X + h, Y); ctx.fill();
      ctx.fillStyle = '#c98a4a'; ctx.beginPath(); ctx.moveTo(X, Y - h); ctx.lineTo(X + h, Y); ctx.lineTo(X + h * 0.2, Y); ctx.fill(); return;
    }
    if (k === 'peak') {
      const h = 40 * sc; ctx.fillStyle = '#8aa6c8'; ctx.beginPath(); ctx.moveTo(X - h * 1.1, Y); ctx.lineTo(X, Y - h); ctx.lineTo(X + h * 1.1, Y); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(X - h * 0.42, Y - h * 0.62); ctx.lineTo(X, Y - h); ctx.lineTo(X + h * 0.42, Y - h * 0.62); ctx.lineTo(X + h * 0.15, Y - h * 0.55); ctx.lineTo(X, Y - h * 0.65); ctx.lineTo(X - h * 0.2, Y - h * 0.52); ctx.fill(); return;
    }
    if (k === 'oasis') { ctx.fillStyle = '#4fb2e6'; ART.blob(ctx, X + 8, Y + 6, 14, 5); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.5)'; ART.blob(ctx, X + 4, Y + 5, 5, 1); ctx.fill(); return; }
    const sp = ART.prop(k);
    ctx.drawImage(sp.c, X - sp.ox * sc, Y - sp.oy * sc, sp.w * sc, sp.h * sc);
  }
  drawNode(ctx, n, x, y) {
    const s = this.app.save, f = this.frame, here = s.node === n.id;
    const txt = (t, col, size) => { ctx.font = `900 ${size || 9}px "Trebuchet MS", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 2.4; ctx.strokeStyle = 'rgba(30,15,40,0.85)'; ctx.strokeText(t, x, y + 0.5); ctx.fillStyle = col || '#fff'; ctx.fillText(t, x, y + 0.5); };
    if (here) { ART.glow(ctx, x, y, 22, '#fff3b0', 0.4 + 0.15 * Math.sin(f * 0.1)); }
    switch (n.type) {
      case 'start': ctx.fillStyle = '#5a3a1e'; ART.blob(ctx, x, y + 1, 6, 3); ctx.fill(); ctx.fillStyle = '#ffd23f'; ART.blob(ctx, x, y, 5, 2.6); ctx.fill(); break;
      case 'level': case 'secret': {
        const cl = !!s.cleared[n.id], locked = n.type === 'secret' && this.app.runeTotal() < n.need;
        const col = locked ? ['#6d6880', '#4a4560'] : n.type === 'secret' ? ['#d07bff', '#8a3fc8'] : cl ? ['#5fd47a', '#2f9a4f'] : ['#ffb347', '#e0701a'];
        ctx.fillStyle = 'rgba(0,0,0,0.3)'; ART.blob(ctx, x, y + 2.5, 10, 4); ctx.fill();
        const g = ctx.createLinearGradient(0, y - 10, 0, y + 10); g.addColorStop(0, col[0]); g.addColorStop(1, col[1]);
        ctx.fillStyle = '#fff'; ART.blob(ctx, x, y, 10.5, 10.5); ctx.fill(); ctx.fillStyle = g; ART.blob(ctx, x, y, 9, 9); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.35)'; ART.blob(ctx, x - 2, y - 4, 5, 2.4); ctx.fill();
        if (locked) { ctx.fillStyle = '#ffd23f'; ART.rr(ctx, x - 3.5, y - 1.5, 7, 5.5, 1); ctx.fill(); ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.arc(x, y - 2, 2.6, Math.PI, 0); ctx.stroke(); }
        else txt(n.type === 'secret' ? '★' : n.id.split('-')[1], '#fff', 10);
        const rr_ = s.runes[n.id] || [];
        for (let i = 0; i < 3; i++) { ctx.fillStyle = rr_[i] ? '#ffd23f' : 'rgba(0,0,0,0.35)'; ART.blob(ctx, x - 5 + i * 5, y + 13, 1.8, 1.8); ctx.fill(); }
        if (cl) { ctx.fillStyle = '#5a3a1e'; ctx.fillRect(x + 6.5, y - 17, 1, 10); ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.moveTo(x + 7.5, y - 17); ctx.lineTo(x + 13, y - 15); ctx.lineTo(x + 7.5, y - 13); ctx.fill(); }
        break;
      }
      case 'shop': {
        ctx.fillStyle = 'rgba(0,0,0,0.25)'; ART.blob(ctx, x, y + 9, 13, 3); ctx.fill();
        ART.stamp(ctx, ART.prop('house'), x, y + 9); break;
      }
      case 'castle': {
        const cl = !!s.cleared[n.id], c = ['#6e6680', '#4a4458'];
        ctx.fillStyle = 'rgba(0,0,0,0.3)'; ART.blob(ctx, x, y + 11, 17, 4); ctx.fill();
        ctx.fillStyle = c[0]; ctx.fillRect(x - 13, y - 8, 26, 19); ctx.fillStyle = c[1]; ctx.fillRect(x - 13, y + 4, 26, 7);
        for (const tx of [-13, 7]) { ctx.fillStyle = c[0]; ctx.fillRect(x + tx, y - 18, 6, 12); ctx.fillStyle = cl ? '#3a6fd6' : '#6a2a4a'; ctx.beginPath(); ctx.moveTo(x + tx - 1.5, y - 18); ctx.lineTo(x + tx + 3, y - 26); ctx.lineTo(x + tx + 7.5, y - 18); ctx.fill(); }
        ctx.fillStyle = '#1b1426'; ART.rr(ctx, x - 4, y + 1, 8, 10, 3.5); ctx.fill();
        ctx.fillStyle = cl ? '#ffd77a' : '#9ef09e'; ART.rr(ctx, x - 1.5, y - 5, 3, 4, 1.4); ctx.fill();
        if (!cl) ART.glow(ctx, x, y - 4, 14, '#9ef09e', 0.3);
        break;
      }
      case 'next': {
        const edge = this.W.edges.find(e => e.includes(n.id)), other = edge[0] === n.id ? edge[1] : edge[0], open = !!s.cleared[other];
        ctx.fillStyle = '#6b3e1f'; ctx.fillRect(x - 0.8, y - 6, 1.6, 12);
        ctx.fillStyle = open ? '#ffd23f' : '#a8a2b0'; ctx.beginPath(); ctx.moveTo(x - 10, y - 14); ctx.lineTo(x + 6, y - 14); ctx.lineTo(x + 11, y - 9.5); ctx.lineTo(x + 6, y - 5); ctx.lineTo(x - 10, y - 5); ctx.fill();
        ctx.font = '900 6px "Trebuchet MS", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#3a2410'; ctx.fillText('WORLD ' + (this.wi + 2), x, y - 9.3);
        break;
      }
    }
  }
}
