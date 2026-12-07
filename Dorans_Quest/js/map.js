'use strict';
/* Doran's Quest: overworld map (walk between levels like a classic world map). */
class WorldMap {
  constructor(app) { this.app = app; this.path = []; this.pos = null; this.frame = 0; this.camX = 0; this.decoCache = {}; }
  get wi() { return this.app.save.world; }
  get W() { return WORLDS[this.wi]; }
  node(id) { return this.W.nodes.find(n => n.id === id); }
  cur() { return this.node(this.app.save.node) || this.W.nodes[0]; }
  done(n) { const s = this.app.save; if (n.type === 'start' || n.type === 'shop') return true; if (n.type === 'next') return false; return !!s.cleared[n.id]; }
  canMove(a, b) { return this.done(this.node(a)) || this.done(this.node(b)); }
  neighbors(id) { return this.W.edges.filter(e => e.includes(id)).map(e => e[0] === id ? e[1] : e[0]); }
  route(from, to) {
    const prev = { [from]: null }, q = [from];
    while (q.length) {
      const c = q.shift(); if (c === to) break;
      for (const n of this.neighbors(c)) if (!(n in prev) && this.canMove(c, n)) { prev[n] = c; q.push(n); }
    }
    if (!(to in prev)) return null;
    const out = []; let c = to; while (c !== from) { out.unshift(c); c = prev[c]; } return out;
  }
  reset() { const n = this.cur(); this.pos = { x: n.x, y: n.y }; this.path = []; }
  walking() { return this.path.length > 0; }
  goTo(id) {
    if (this.walking()) return false;
    const r = this.route(this.app.save.node, id);
    if (!r || !r.length) return false;
    this.path = r; AUDIO.sfx('select'); return true;
  }
  update(inp) {
    this.frame++;
    if (!this.pos) this.reset();
    if (this.path.length) {
      const n = this.node(this.path[0]);
      const dx = n.x - this.pos.x, dy = n.y - this.pos.y, d = Math.hypot(dx, dy), sp = 2.4;
      if (d <= sp) { this.pos = { x: n.x, y: n.y }; this.app.save.node = n.id; this.path.shift(); if (!this.path.length) { this.app.mapChanged(); this.app.persist(); } }
      else { this.pos.x += dx / d * sp; this.pos.y += dy / d * sp; this.face = dx < -0.1 ? -1 : dx > 0.1 ? 1 : this.face; }
      return;
    }
    const dirs = [['leftP', -1, 0], ['rightP', 1, 0], ['upP', 0, -1], ['downP', 0, 1]];
    for (const [k, dx, dy] of dirs) {
      if (!inp[k]) continue;
      const c = this.cur(); let best = null, bs = 0.5;
      for (const nid of this.neighbors(c.id)) {
        const n = this.node(nid); const vx = n.x - c.x, vy = n.y - c.y, l = Math.hypot(vx, vy); const s = (vx * dx + vy * dy) / l;
        if (s > bs) { bs = s; best = n; }
      }
      if (best) { if (this.canMove(c.id, best.id)) this.goTo(best.id); else { AUDIO.sfx('error'); this.app.toast('Clear this level first!'); } }
    }
    if (inp.enterP) this.app.enterNode();
  }
  offset(VW) {
    if (VW >= 400) return Math.round((VW - 400) / 2);
    const want = VW / 2 - (this.pos ? this.pos.x : 0);
    return Math.round(Math.max(VW - 400, Math.min(0, want)));
  }
  tap(lx, ly, VW) {
    const ox = this.offset(VW), oy = 22;
    let best = null, bd = 22;
    for (const n of this.W.nodes) { const d = Math.hypot(n.x + ox - lx, n.y + oy - ly); if (d < bd) { bd = d; best = n; } }
    if (!best) return;
    if (best.id === this.app.save.node && !this.walking()) { this.app.enterNode(); return; }
    if (!this.goTo(best.id)) { AUDIO.sfx('error'); this.app.toast(best.type === 'next' ? 'Defeat the castle boss first!' : 'You can\'t reach that yet.'); }
  }
  deco() {
    if (this.decoCache[this.wi]) return this.decoCache[this.wi];
    const r = ART.rnd(77 + this.wi * 31), out = [], W = this.W;
    const nearPath = (x, y) => {
      for (const n of W.nodes) if (Math.hypot(n.x - x, n.y - y) < 22) return true;
      for (const [a, b] of W.edges) {
        const A = W.nodes.find(n => n.id === a), B = W.nodes.find(n => n.id === b);
        const vx = B.x - A.x, vy = B.y - A.y, L = vx * vx + vy * vy; let t = ((x - A.x) * vx + (y - A.y) * vy) / L; t = Math.max(0, Math.min(1, t));
        if (Math.hypot(A.x + vx * t - x, A.y + vy * t - y) < 15) return true;
      }
      return false;
    };
    for (let i = 0; i < 70; i++) { const x = 14 + r() * 372, y = 16 + r() * 172; if (!nearPath(x, y)) out.push({ x, y, s: 0.8 + r() * 0.5 }); }
    out.sort((a, b) => a.y - b.y);
    return (this.decoCache[this.wi] = out);
  }
  draw(ctx, VW, VH) {
    const W = this.W, s = this.app.save, f = this.frame, ox = this.offset(VW), oy = 22;
    ctx.fillStyle = W.sea; ctx.fillRect(0, 0, VW, VH);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    for (let i = 0; i < 30; i++) { const x = ((i * 67 + f * 0.2) % (VW + 40)) - 20, y = (i * 43) % VH; ctx.fillRect(x, y, 6, 1); }
    // island
    ctx.fillStyle = ART.shade(W.land2, -0.25); this.rr(ctx, ox + 2, oy + 4, 396, 194, 22); ctx.fill();
    ctx.fillStyle = W.land2; this.rr(ctx, ox + 2, oy + 0, 396, 192, 22); ctx.fill();
    ctx.fillStyle = W.land; this.rr(ctx, ox + 6, oy + 3, 388, 184, 18); ctx.fill();
    ctx.fillStyle = W.land2;
    for (let i = 0; i < 40; i++) { const x = ox + 20 + ((i * 89) % 360), y = oy + 12 + ((i * 53) % 170); ctx.fillRect(x, y, 3, 1); }
    // paths
    for (const [a, b] of W.edges) {
      const A = this.node(a), B = this.node(b), open = this.canMove(a, b);
      ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(A.x + ox, A.y + oy + 2); ctx.lineTo(B.x + ox, B.y + oy + 2); ctx.stroke();
      ctx.strokeStyle = open ? '#f6e7bf' : '#b9b09a'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(A.x + ox, A.y + oy); ctx.lineTo(B.x + ox, B.y + oy); ctx.stroke();
      if (open) {
        ctx.fillStyle = '#d8c38c'; const L = Math.hypot(B.x - A.x, B.y - A.y);
        for (let t = 8; t < L - 8; t += 9) ctx.fillRect(Math.round(A.x + ox + (B.x - A.x) * t / L) - 1, Math.round(A.y + oy + (B.y - A.y) * t / L) - 1, 2, 2);
      }
    }
    ctx.lineWidth = 1;
    // decorations
    for (const d of this.deco()) this.drawDeco(ctx, ox + d.x, oy + d.y, d.s, W.deco);
    // nodes
    for (const n of W.nodes) this.drawNode(ctx, n, ox + n.x, oy + n.y);
    // doran
    if (!this.pos) this.reset();
    const walking = this.walking();
    const fr = walking ? ((f >> 3) % 2 ? 'walk' : 'stand') : 'stand';
    const spr = ART.doran(s.power > 0, fr, s.power, -1)[(this.face || 1) > 0 ? 'r' : 'l'];
    const bob = walking ? 0 : Math.round(Math.sin(f * 0.08));
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(this.pos.x + ox, this.pos.y + oy + 6, 7, 2.5, 0, 0, 7); ctx.fill();
    ctx.drawImage(spr, Math.round(this.pos.x + ox - 8), Math.round(this.pos.y + oy + 6 - spr.height) + bob);
  }
  rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  drawDeco(ctx, x, y, s, kind) {
    x = Math.round(x); y = Math.round(y);
    if (kind === 'tree') {
      ctx.fillStyle = '#6b4526'; ctx.fillRect(x - 1, y - 2, 3, 5);
      ctx.fillStyle = '#2f8a3a'; ctx.beginPath(); ctx.arc(x, y - 6 * s, 6 * s, 0, 7); ctx.fill();
      ctx.fillStyle = '#5fc45e'; ctx.beginPath(); ctx.arc(x - 2, y - 8 * s, 3 * s, 0, 7); ctx.fill();
    } else if (kind === 'cactus') {
      ctx.fillStyle = '#3f8f3a'; ctx.fillRect(x - 2, y - 12 * s, 4, 12 * s); ctx.fillRect(x - 6, y - 8 * s, 3, 5); ctx.fillRect(x + 3, y - 10 * s, 3, 6);
      ctx.fillStyle = '#7fc86a'; ctx.fillRect(x - 1, y - 12 * s, 1, 10 * s);
    } else {
      ctx.fillStyle = '#5a3a1e'; ctx.fillRect(x - 1, y - 2, 2, 4);
      ctx.fillStyle = '#2d6a4f'; ctx.beginPath(); ctx.moveTo(x, y - 16 * s); ctx.lineTo(x + 7 * s, y - 1); ctx.lineTo(x - 7 * s, y - 1); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(x, y - 16 * s); ctx.lineTo(x + 3 * s, y - 10 * s); ctx.lineTo(x - 3 * s, y - 10 * s); ctx.fill();
    }
  }
  drawNode(ctx, n, x, y) {
    const s = this.app.save, f = this.frame, here = s.node === n.id;
    x = Math.round(x); y = Math.round(y);
    if (here) { ctx.strokeStyle = 'rgba(255,255,255,' + (0.5 + 0.4 * Math.sin(f * 0.1)) + ')'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, 15, 0, 7); ctx.stroke(); ctx.lineWidth = 1; }
    const label = (txt, col) => { ctx.font = 'bold 8px monospace'; ctx.textAlign = 'center'; ctx.fillStyle = '#1b1426'; ctx.fillText(txt, x + 1, y + 4); ctx.fillStyle = col || '#fff'; ctx.fillText(txt, x, y + 3); };
    switch (n.type) {
      case 'start': ctx.fillStyle = '#1b1426'; ctx.beginPath(); ctx.arc(x, y, 6, 0, 7); ctx.fill(); ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(x, y, 4.5, 0, 7); ctx.fill(); break;
      case 'level': case 'secret': {
        const cl = !!s.cleared[n.id], locked = n.type === 'secret' && this.app.runeTotal() < n.need;
        ctx.fillStyle = '#1b1426'; ctx.fillRect(x - 10, y - 10, 20, 20);
        ctx.fillStyle = locked ? '#55506a' : n.type === 'secret' ? '#b14fd8' : cl ? '#3fb36a' : '#f28c28'; ctx.fillRect(x - 9, y - 9, 18, 18);
        ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(x - 9, y - 9, 18, 2);
        if (locked) { ctx.fillStyle = '#ffd23f'; ctx.fillRect(x - 4, y - 2, 8, 6); ctx.strokeStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(x, y - 3, 3, Math.PI, 0); ctx.stroke(); }
        else label(n.type === 'secret' ? '★' : n.id.split('-')[1]);
        if (n.type === 'secret' && !locked && (f >> 4) % 2) { ctx.fillStyle = '#fff'; ctx.fillRect(x + 8, y - 12, 2, 2); ctx.fillRect(x - 11, y + 7, 2, 2); }
        const rr = s.runes[n.id] || [];
        for (let i = 0; i < 3; i++) { ctx.fillStyle = rr[i] ? '#ffd23f' : 'rgba(0,0,0,0.35)'; ctx.fillRect(x - 7 + i * 5, y + 12, 4, 3); }
        if (cl) { ctx.fillStyle = '#fff'; ctx.fillRect(x + 6, y - 16, 1, 9); ctx.fillStyle = '#e63946'; ctx.fillRect(x + 7, y - 16, 5, 4); }
        break;
      }
      case 'shop': {
        ctx.fillStyle = '#1b1426'; ctx.fillRect(x - 11, y - 3, 22, 13);
        ctx.fillStyle = '#e8c07a'; ctx.fillRect(x - 10, y - 2, 20, 11);
        ctx.fillStyle = '#c0392b'; ctx.beginPath(); ctx.moveTo(x - 14, y - 2); ctx.lineTo(x, y - 14); ctx.lineTo(x + 14, y - 2); ctx.fill();
        ctx.fillStyle = '#6b3e1f'; ctx.fillRect(x - 3, y + 2, 6, 7); ctx.fillStyle = '#ffd23f'; ctx.fillRect(x + 5, y + 1, 3, 3);
        break;
      }
      case 'castle': {
        const cl = !!s.cleared[n.id];
        ctx.fillStyle = '#1b1426'; ctx.fillRect(x - 13, y - 15, 26, 26);
        ctx.fillStyle = cl ? '#9aa3b8' : '#6e6878'; ctx.fillRect(x - 12, y - 10, 24, 20);
        for (let i = 0; i < 4; i++) ctx.fillRect(x - 12 + i * 7, y - 14, 4, 4);
        ctx.fillStyle = '#1b1426'; ctx.fillRect(x - 4, y + 1, 8, 9); ctx.fillRect(x - 8, y - 6, 3, 4); ctx.fillRect(x + 5, y - 6, 3, 4);
        ctx.fillStyle = cl ? '#3fdc6a' : '#e63946'; ctx.fillRect(x, y - 24, 1, 10); ctx.fillRect(x + 1, y - 24, 7, 4);
        break;
      }
      case 'next': {
        const edge = this.W.edges.find(e => e.includes(n.id)), other = edge[0] === n.id ? edge[1] : edge[0];
        const open = !!s.cleared[other];
        ctx.fillStyle = '#6b4526'; ctx.fillRect(x - 1, y - 4, 3, 12);
        ctx.fillStyle = open ? '#ffd23f' : '#9a9a9a'; ctx.beginPath(); ctx.moveTo(x - 9, y - 12); ctx.lineTo(x + 6, y - 12); ctx.lineTo(x + 11, y - 7); ctx.lineTo(x + 6, y - 2); ctx.lineTo(x - 9, y - 2); ctx.fill();
        ctx.fillStyle = '#1b1426'; ctx.font = 'bold 7px monospace'; ctx.textAlign = 'center'; ctx.fillText('W' + (this.wi + 2), x, y - 4);
        break;
      }
    }
  }
}
