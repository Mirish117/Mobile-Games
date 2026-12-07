'use strict';
/* Doran's Quest: overworld map. Walk between level nodes; each world has its own island and landmarks. */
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
  draw(ctx, VW, VH) {
    const S = ART.S, W = this.W, s = this.app.save, f = this.frame;
    ctx.setTransform(S, 0, 0, S, 0, 0); ctx.imageSmoothingEnabled = true;
    const ox = this.offset(VW), oy = this.oy(VH);
    const im = SPR.imgs[W.scene];
    ctx.fillStyle = '#0d0a18'; ctx.fillRect(0, 0, VW, VH);
    if (im && im.width) { const sc = Math.max(VW / im.width, VH / im.height) * 1.04, w = im.width * sc, h = im.height * sc; ctx.drawImage(im, (VW - w) / 2 + Math.sin(f * 0.003) * 4, (VH - h) / 2, w, h); }
    const g = ctx.createRadialGradient(VW / 2, VH / 2, 40, VW / 2, VH / 2, VW * 0.7); g.addColorStop(0, 'rgba(10,8,20,0.25)'); g.addColorStop(1, 'rgba(10,8,20,0.72)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
    ART.drawAmbient(ctx, 'fireflies', 0, VW, VH, f);
    for (const [a, b] of W.edges) {
      const A = this.node(a), B = this.node(b), open = this.canMove(a, b);
      const ax = A.x + ox, ay = A.y + oy, bx = B.x + ox, by = B.y + oy, mx = (ax + bx) / 2 + (by - ay) * 0.12, my = (ay + by) / 2 - (bx - ax) * 0.12;
      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.quadraticCurveTo(mx, my, bx, by); ctx.stroke();
      ctx.strokeStyle = open ? 'rgba(240,215,150,0.95)' : 'rgba(150,140,130,0.6)'; ctx.lineWidth = 2.2; ctx.setLineDash(open ? [4, 4] : [2, 6]); ctx.lineDashOffset = open ? -f * 0.2 : 0;
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.quadraticCurveTo(mx, my, bx, by); ctx.stroke(); ctx.setLineDash([]);
    }
    for (const n of W.nodes) this.drawNode(ctx, n, n.x + ox, n.y + oy);
    if (!this.pos) this.reset();
    const px = this.pos.x + ox, py = this.pos.y + oy + 4;
    ctx.fillStyle = 'rgba(0,0,0,0.45)'; ART.blob(ctx, px, py, 8, 2.2); ctx.fill();
    const walking = this.walking();
    SPR.draw(ctx, walking ? 'doran_run' : 'doran_idle', walking ? (f >> 3) % 2 : (f >> 5) % 2, px, py + 1, DK * 0.95, this.face || 1);
    ART.vignette(ctx, VW, VH, true);
  }
  drawNode(ctx, n, x, y) {
    const s = this.app.save, f = this.frame, here = s.node === n.id;
    const txt = (t, col, size) => { ctx.font = `700 ${size || 9}px Georgia, serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 2.4; ctx.strokeStyle = 'rgba(30,15,40,0.85)'; ctx.strokeText(t, x, y + 0.5); ctx.fillStyle = col || '#fff'; ctx.fillText(t, x, y + 0.5); };
    if (here) { ART.glow(ctx, x, y, 22, '#fff3b0', 0.4 + 0.15 * Math.sin(f * 0.1)); }
    switch (n.type) {
      case 'start': ctx.fillStyle = '#5a3a1e'; ART.blob(ctx, x, y + 1, 6, 3); ctx.fill(); ctx.fillStyle = '#ffd23f'; ART.blob(ctx, x, y, 5, 2.6); ctx.fill(); break;
      case 'level': case 'secret': {
        const cl = !!s.cleared[n.id], locked = n.type === 'secret' && this.app.runeTotal() < n.need;
        const col = locked ? ['#5d5870', '#34304a'] : n.type === 'secret' ? ['#9a6bff', '#4a2a9a'] : cl ? ['#6fbf7a', '#2c6a3a'] : ['#c9473a', '#6a1a1a'];
        ctx.fillStyle = 'rgba(0,0,0,0.3)'; ART.blob(ctx, x, y + 2.5, 10, 4); ctx.fill();
        const g = ctx.createLinearGradient(0, y - 10, 0, y + 10); g.addColorStop(0, col[0]); g.addColorStop(1, col[1]);
        ctx.fillStyle = '#e9c977'; ART.blob(ctx, x, y, 10.8, 10.8); ctx.fill(); ctx.fillStyle = '#3a2a14'; ART.blob(ctx, x, y, 9.8, 9.8); ctx.fill(); ctx.fillStyle = g; ART.blob(ctx, x, y, 8.6, 8.6); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.35)'; ART.blob(ctx, x - 2, y - 4, 5, 2.4); ctx.fill();
        if (locked) { ctx.fillStyle = '#ffd23f'; ART.rr(ctx, x - 3.5, y - 1.5, 7, 5.5, 1); ctx.fill(); ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.arc(x, y - 2, 2.6, Math.PI, 0); ctx.stroke(); }
        else txt(n.type === 'secret' ? '★' : n.id.split('-')[1], '#fff', 10);
        const rr_ = s.runes[n.id] || [];
        for (let i = 0; i < 3; i++) { ctx.fillStyle = rr_[i] ? '#ffd23f' : 'rgba(0,0,0,0.35)'; ART.blob(ctx, x - 5 + i * 5, y + 13, 1.8, 1.8); ctx.fill(); }
        if (cl) { ctx.fillStyle = '#5a3a1e'; ctx.fillRect(x + 6.5, y - 17, 1, 10); ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.moveTo(x + 7.5, y - 17); ctx.lineTo(x + 13, y - 15); ctx.lineTo(x + 7.5, y - 13); ctx.fill(); }
        break;
      }
      case 'shop': { ctx.fillStyle = 'rgba(0,0,0,0.4)'; ART.blob(ctx, x, y + 9, 13, 3); ctx.fill(); SPR.draw(ctx, 'tent', 0, x, y + 10, 26 / SPR.size('tent', 0)[1], 1); ART.glow(ctx, x, y + 4, 12, '#ffb347', 0.3); break; }
      case 'castle': {
        const cl = !!s.cleared[n.id];
        ctx.fillStyle = 'rgba(0,0,0,0.4)'; ART.blob(ctx, x, y + 11, 16, 3.5); ctx.fill();
        SPR.draw(ctx, 'arch2', 0, x, y + 12, 30 / SPR.size('arch2', 0)[1], 1);
        ART.glow(ctx, x, y, 16, cl ? '#ffd77a' : '#c86bff', 0.45 + 0.15 * Math.sin(f * 0.08));
        SPR.draw(ctx, 'banner2', 0, x + 13, y + 6, 18 / SPR.size('banner2', 0)[1], 1);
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
