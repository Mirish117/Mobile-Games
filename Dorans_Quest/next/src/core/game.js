'use strict';
/* One stage being played. Pure model: the Phaser scene reads its state and drains `events` for sounds and effects.
   Mega Man flow: the camera is locked to the current section; crossing into another section freezes play and slides
   the camera; pits and spikes kill; checkpoints set where you come back; boss doors lead to locked arenas. */
class Game {
  constructor(def, opt = {}) {
    this.def = def; this.lv = parseStage(def); this.events = []; this.frame = 0; this.viewW = opt.viewW || 512; this.viewH = SCR_H;
    this.worldDef = worldOf(def.id); this.water = !!(this.worldDef.water || def.water); this.wind = 0; this.riseY = null;
    this.arcane = opt.arcane || 0; this.shards = 0; this.bonusHp = opt.bonusHp || 0;
    this.lives = opt.lives != null ? opt.lives : 3; this.coins = 0; this.taken = new Set(opt.taken || []); this.runes = [false, false, false];
    this.marks = new Set(this.lv.ents.filter(e => e.ch === '|').map(e => e.tx + ',' + e.ty));
    this.runeIdx = new Map(); this.lv.ents.filter(e => e.ch === 'r').forEach((e, i) => this.runeIdx.set(e.tx + ',' + e.ty, i));
    (opt.runes || []).forEach((v, i) => { if (v) this.runes[i] = true; });
    this.doorSrc = this.mergeDoors();
    // multi-cell things (2x2 crushers) are written as blocks of letters: keep only the top-left one
    const has = (ch, x, y) => this.lv.ents.some(o => o.ch === ch && o.tx === x && o.ty === y);
    this.lv.ents = this.lv.ents.filter(e => e.ch !== 'X' || (!has('X', e.tx - 1, e.ty) && !has('X', e.tx, e.ty - 1)));
    const st = this.lv.ents.find(e => e.ch === 'P');
    this.check = { x: st.tx * T + 2, y: (st.ty + 1) * T - PL.H, sec: st.sec };
    this.player = newPlayer(this.check.x, this.check.y); this.updateStats(); this.player.hp = this.player.maxHp;
    this.hitstop = 0; this.timers = []; this.shots = []; this.ents = []; this.solids = []; this.boss = null;
    this.cam = { x: 0, y: 0, look: 0 }; this.state = 'play'; this.autoWalk = 0; this.time = 0;
    this.enterSection(this.lv.sections[this.check.sec], true);
    this.snapCam();
  }
  emit(t, a) { this.events.push({ t, a }); }
  /* everything that shapes Doran's numbers lives here, so an RPG layer can add to it later */
  updateStats() {
    const a = this.arcane, p = this.player;
    this.stats = { maxHp: 4 + this.bonusHp, reachMul: [1, 1.25, 1.3, 1.35][a], dmgBonus: a >= 2 ? 1 : 0, chargeT: a >= 2 ? 30 : 45, autoWave: a >= 3, speedMul: 1 };
    if (p) { p.stats = this.stats; p.maxHp = this.stats.maxHp; p.hp = Math.min(p.hp, p.maxHp); }
  }
  shardCost() { return [5, 8, 12][this.arcane] || 99; }
  later(n, fn) { this.timers.push({ n, fn }); }
  setView(w) { this.viewW = w; }

  mergeDoors() { // vertical runs of D become one door each
    const ds = this.lv.ents.filter(e => e.ch === 'D'), out = [], seen = new Set();
    for (const d of ds) {
      const k = d.tx + ',' + d.ty; if (seen.has(k)) continue;
      let n = 0; while (ds.some(o => o.tx === d.tx && o.ty === d.ty + n)) { seen.add(d.tx + ',' + (d.ty + n)); n++; }
      out.push(Object.assign({}, d, { n }));
    }
    this.lv.ents = this.lv.ents.filter(e => e.ch !== 'D').concat(out);
    return out;
  }

  /* spawn the section's entities (enemies come back every time you re-enter, like Mega Man) */
  enterSection(sec, fresh) {
    this.sec = sec; this.ents = []; this.shots = []; this.boss = null; this.riseY = sec.rise ? sec.y1 + 24 : null;
    for (const src of this.lv.ents) {
      if (src.sec !== sec.id && !(src.ch === 'D' && this.nearSec(src, sec))) continue;
      if ('h$ru'.includes(src.ch) && this.taken.has(src.tx + ',' + src.ty)) continue;
      if (src.ch === 'r' && this.runes[this.runeIdx.get(src.tx + ',' + src.ty)]) continue;
      const e = makeEnt(src, this); if (!e) continue;
      if (e.k === 'check' && this.check.src === src) e.lit = true;
      if (e.k === 'door' && (e.k2 = this.doorPassed && this.doorPassed.has(src))) { /* doors you came through stay shut */ }
      this.ents.push(e);
      if (e.k === 'mini' || e.k === 'boss') this.boss = e;
    }
    if (this.boss && !fresh) { this.state = 'intro'; this.introT = 0; this.emit('boss', this.boss); }
  }
  nearSec(src, sec) { const x = src.tx * T; return src.sy === sec.sy && x >= sec.x0 - T && x < sec.x1 + T; }

  get solidList() { return this.solids; }
  buildSolids() {
    const S = this.solids; S.length = 0;
    for (const e of this.ents) if (e.solid && e.alive !== false) S.push({ x: e.x, y: e.y, w: e.w, h: e.h, oneway: !!e.oneway, ent: e });
  }

  step(I) {
    this.frame++;
    if (this.hitstop > 0) { this.hitstop--; return; }
    for (let i = this.timers.length - 1; i >= 0; i--) if (--this.timers[i].n <= 0) { const t = this.timers[i]; this.timers.splice(i, 1); t.fn(); }
    if (this.state === 'trans') return this.stepTrans();
    if (this.state === 'over' || this.state === 'clear' && this.clearT > 150) return;
    if (this.state === 'clear') { this.clearT++; }
    if (this.state === 'intro') { this.introT++; if (this.introT === 1) this.emit('sfx', 'roar'); if (this.introT > 100) { this.state = 'play'; this.boss.st = 'idle'; this.boss.t = 0; } }
    if (this.state === 'play') {
      this.time++;
      const sec = this.sec;
      // wind and darkness belong to the screen Doran is in, not the whole section
      const pl = this.player, scr = this.lv.screenAt(pl.x + pl.w / 2, pl.y + pl.h / 2), sw = scr && scr.wind;
      this.dark = !!(scr && scr.dark);
      if (sw) { const c = this.frame % 300, g = c < 150 ? Math.min(1, c / 30, (150 - c) / 30) : 0; this.wind = this.water ? sw * 0.45 : sw * 0.6 * g; } else this.wind = 0;
      if (this.riseY != null) this.riseY = Math.max(sec.y0 + 36, this.riseY - sec.rise);
    }
    const p = this.player;
    if (this.autoWalk) I = { r: true, l: false, u: false, d: false, jump: false, jumpP: false, atk: false, atkP: false, dashP: false };
    if (this.state !== 'play' && this.state !== 'clear') I = { r: false, l: false, u: false, d: false, jump: false, jumpP: false, atk: false, atkP: false, dashP: false };

    // platforms first, carrying whoever stands on them
    for (const e of this.ents) {
      if (e.k === 'mplat' || e.k === 'fplat') {
        ENTU[e.k](e, this);
        if (p.ride === e && (e.dx || e.dy)) {
          PHYS.moveX(p, e.dx, this.lv, null);
          if (e.dy < 0) PHYS.moveY(p, e.dy, this.lv, null, { noLadderTop: true }); else if (e.dy > 0) p.y = Math.min(p.y + e.dy, e.y - p.h);
        }
      }
    }
    this.buildSolids();
    if (p.dead) { this.stepDeath(); }
    else { p.stats = this.stats; updatePlayer(p, I, this); }
    for (const e of this.ents) {
      if (e.k === 'mplat' || e.k === 'fplat' || !e.alive) continue;
      if (e.k === 'foe' && !this.awake(e)) continue;
      ENTU[e.k](e, this);
    }
    this.stepShots();
    if (!p.dead) this.collide();
    this.ents = this.ents.filter(e => e.alive !== false);
    this.stepCam();
    if (!p.dead && this.state === 'play') { this.checkEdges(); if (this.state === 'play') this.checkHiddenFloor(); }
  }
  awake(e) { const m = 40; return e.x + e.w > this.cam.x - m && e.x < this.cam.x + this.viewW + m || e.st !== 'idle' && e.st !== 'hang'; }

  /* ── combat & contact ── */
  collide() {
    const p = this.player, sb = swordBox(p);
    for (const e of this.ents) {
      if (e.k === 'foe' || e.k === 'mini' || e.k === 'boss') {
        if (e.st === 'dead' || e.st === 'wait') continue;
        if (sb && PHYS.over(sb, e) && !p.hitSet.has(e)) { p.hitSet.add(e); this.damage(e, sb.dmg, p.face); }
        if (e.st === 'dead') continue;
        if (!p.inv && PHYS.over(this.shrink(p, 2), this.shrink(e, 2))) this.hurtPlayer(1, e.x + e.w / 2);
        if (e.hitBox && !p.inv && PHYS.over(p, e.hitBox)) this.hurtPlayer(1, e.x + e.w / 2);
      } else if (e.k === 'saw') { if (!p.inv && PHYS.over(this.shrink(p, 2), this.shrink(e, 2))) this.hurtPlayer(1, e.x + 7); }
      else if (e.k === 'pick' && PHYS.over(p, e)) this.pickup(e);
      else if (e.k === 'firebar' && e.balls && !p.inv) { for (const b of e.balls) if (PHYS.over(this.shrink(p, 2), { x: b.x - 3, y: b.y - 3, w: 6, h: 6 })) { this.hurtPlayer(1, b.x); break; } }
      else if (e.k === 'icicle' && (e.st === 'fall' || e.st === 'shake' || e.st === 'hang') && !p.inv && PHYS.over(this.shrink(p, 2), e)) { this.hurtPlayer(1, e.x + 5); if (e.st === 'fall') { e.st = 'gone'; e.t = 240; this.emit('fx', { k: 'shatter', x: e.x + 5, y: e.y + e.h }); } }
      else if (e.k === 'spring' && p.vy > 0 && p.y + p.h <= e.y + 7 && p.y + p.h >= e.y - 2 && p.x + p.w > e.x + 1 && p.x < e.x + e.w - 1) { p.vy = this.water ? -4.5 : -8.4; p.bounce = 40; p.onGround = false; p.y = e.y - p.h - 1; e.sq = 10; p.djump = false; p.airDash = false; this.emit('sfx', 'spring'); }
      else if (e.k === 'bolt' && e.st === 'strike' && !p.inv && PHYS.over(this.shrink(p, 2), { x: e.x + 1, y: e.y, w: e.w - 2, h: e.h })) this.hurtPlayer(1, e.x + 7);
      else if (e.k === 'check' && !e.lit && PHYS.over(p, e)) {
        for (const o of this.ents) if (o.k === 'check') o.lit = false;
        e.lit = true; this.check = { x: e.x + 2, y: e.y + e.h - PL.H, sec: this.sec.id, src: e.src }; this.emit('sfx', 'check'); this.emit('fx', { k: 'check', x: e.x + 8, y: e.y + 6 }); this.emit('toast', 'Checkpoint');
        p.hp = p.maxHp;
      } else if (e.k === 'goal' && this.state === 'play' && PHYS.over(p, e)) this.win();
      else if (e.k === 'door' && (e.st === 'idle' || e.st === 'shut' && false) && this.state === 'play') {
        const near = p.x + p.w >= e.x - 1 && p.x < e.x && p.y + p.h > e.y && p.y < e.y + e.h;
        const bossAlive = this.boss && this.boss.st !== 'dead' && this.boss.alive !== false;
        if (near && p.vx > 0 && !bossAlive) { e.st = 'opening'; this.autoWalk = 1; this.emit('sfx', 'pipe'); this.emit('door', e); }
      }
    }
    if (this.autoWalk) { const d = this.ents.find(e => e.k === 'door' && (e.st === 'opening' || e.st === 'open')); if (d && d.st === 'opening') { p.vx = 0; p.x = Math.min(p.x, d.x - p.w); } if (!d || p.x > d.x + d.w + 6) this.autoWalk = 0; }
  }
  shrink(o, n) { return { x: o.x + n, y: o.y + n, w: o.w - n * 2, h: o.h - n * 2 }; }
  damage(e, dmg, dir) {
    if (e.alpha != null && e.alpha < 0.5) return; // a teleporting boss can't be hit
    if (e.k === 'foe') {
      e.hp -= dmg; e.flash = 8; this.hitstop = 3; this.emit('fx', { k: 'spark', x: e.x + e.w / 2, y: e.y + e.h / 2, dir }); this.emit('sfx', 'stomp');
      if (e.hp <= 0) { e.st = 'dead'; e.t = 26; this.emit('fx', { k: 'pop', x: e.x + e.w / 2, y: e.y + e.h / 2 }); this.emit('sfx', 'kick'); this.drop(e); this.emit('shake', 0.2); }
      else if (e.ai !== 'trap' && e.ai !== 'charger') { PHYS.moveX(e, dir * 4, this.lv, this.solids); }
    } else {
      if (e.flash > 0) return; // brief invulnerability between hits
      e.hp -= dmg; e.flash = 10; this.hitstop = 4; this.emit('fx', { k: 'spark', x: e.x + e.w / 2, y: e.y + e.h / 2, dir }); this.emit('sfx', 'bosshit'); this.emit('shake', 0.25);
      if (e.hp <= 0) { e.hp = 0; e.st = 'dead'; e.t = 0; this.hitstop = 12; this.shots = []; this.emit('sfx', 'break'); this.emit('shake', 1); }
    }
  }
  drop(e) {
    const r = (e.src.tx * 7 + e.src.ty * 13 + this.frame) % 12;
    const p = r < 2 ? 'heart' : r < 6 ? 'shard' : null; if (!p) return;
    this.ents.push({ k: 'pick', p, drop: true, x: e.x + e.w / 2 - 6, y: e.y, w: 12, h: 12, vx: 0, vy: -2.5, t: 0, alive: true, src: { tx: -1, ty: -1 } });
  }
  pickup(e) {
    e.alive = false; const p = this.player;
    if (e.src.tx >= 0) this.taken.add(e.src.tx + ',' + e.src.ty);
    if (e.p === 'heart') { p.hp = Math.min(p.maxHp, p.hp + 1); this.emit('sfx', 'power'); }
    if (e.p === 'coin' || e.p === 'shard') {
      this.coins++; this.shards++; this.emit('sfx', 'coin');
      if (this.arcane < 3 && this.shards >= this.shardCost()) { this.arcane++; this.shards = 0; this.updateStats(); this.emit('sfx', 'power'); this.emit('toast', ['', 'Arcane Blade I', 'Arcane Blade II', 'Arcane Blade III'][this.arcane]); this.emit('arcane', this.arcane); }
      else if (this.arcane >= 3) this.shards = Math.min(this.shards, 11);
    }
    if (e.p === 'life') { this.lives++; this.emit('sfx', 'oneup'); this.emit('toast', '1-Up!'); }
    if (e.p === 'rune') { this.runes[this.runeIdx.get(e.src.tx + ',' + e.src.ty)] = true; this.emit('sfx', 'rune'); this.emit('toast', `Rune ${this.runes.filter(Boolean).length}/3`); }
    this.emit('fx', { k: 'pick', x: e.x + 6, y: e.y + 6, p: e.p });
  }
  hurtPlayer(dmg, fromX) {
    const p = this.player; if (p.inv || p.dead || this.state !== 'play') return;
    p.hp -= dmg; this.emit('sfx', 'hurt'); this.emit('shake', 0.45); this.emit('hurt'); this.hitstop = 5;
    if (this.arcane > 0) { this.arcane--; this.updateStats(); this.emit('arcane', this.arcane); }
    this.shards = 0;
    if (p.hp <= 0) { this.killPlayer('hp'); return; }
    p.hurt = PL.HURT; p.inv = PL.INV; p.climb = false; p.at = 0; p.dash = 0;
    const dir = p.x + p.w / 2 < fromX ? -1 : 1; p.vx = dir * 1.3; p.vy = p.onGround ? -1.8 : Math.min(p.vy, 0);
  }
  killPlayer(why) {
    const p = this.player; if (p.dead) return;
    p.dead = true; p.deadT = 0; p.hp = 0; this.arcane = 0; this.shards = 0; p.vx = p.vy = 0; this.emit('sfx', 'hurt'); this.emit('death', why); this.emit('shake', 0.7);
    this.emit('fx', { k: 'burst', x: p.x + p.w / 2, y: p.y + p.h / 2 });
  }
  stepDeath() {
    const p = this.player; p.deadT++; setAnim(p);
    if (p.deadT === 90) {
      this.lives--;
      if (this.lives < 0) { this.state = 'over'; this.emit('over'); return; }
      const np = newPlayer(this.check.x, this.check.y); np.face = 1; this.player = np; this.updateStats(); np.hp = np.maxHp;
      this.state = 'play'; this.autoWalk = 0; this.timers = [];
      this.enterSection(this.lv.sections[this.check.sec], true); this.snapCam(); this.emit('respawn');
      if (this.boss) { this.state = 'intro'; this.introT = 0; this.emit('boss', this.boss); }
    }
  }
  bossDefeated(e) {
    e.alive = false;
    if (e.k === 'boss') { this.win(); return; }
    this.emit('bossdown', e); this.emit('sfx', 'clear'); this.emit('toast', `${e.name} defeated!`); this.player.hp = this.player.maxHp;
    this.ents.push({ k: 'pick', p: 'heart', drop: true, x: e.x + e.w / 2, y: e.y, w: 12, h: 12, vx: 0, vy: -3, t: 0, alive: true, src: { tx: -1, ty: -1 } });
  }
  win() { if (this.state === 'clear') return; this.state = 'clear'; this.clearT = 0; this.emit('clear'); this.player.inv = 9999; }

  /* ── shots ── */
  spawnShot(kind, x, y, vx, vy) {
    const S = SHOT[kind], s = { kind, x, y, w: S.w, h: S.h, vx, vy, t: 0, alive: true, hit: new Set(), dmg: S.dmg, enemy: S.enemy, face: Math.sign(vx) || 1 };
    this.shots.push(s); return s;
  }
  spawnWave(p, small) { const s = small ? this.spawnShot('wave2', p.face > 0 ? p.x + p.w + 4 : p.x - 18, p.y + 3, p.face * 4.2, 0) : this.spawnShot('wave', p.face > 0 ? p.x + p.w : p.x - 18, p.y, p.face * 5.2, 0); s.arc = this.arcane; if (!small) this.emit('fx', { k: 'wave', x: s.x, y: s.y }); }
  stepShots() {
    const p = this.player;
    for (const s of this.shots) {
      const S = SHOT[s.kind]; s.t++;
      if (S.grav) s.vy = Math.min(5, s.vy + S.grav);
      if (S.wobble) s.vy = Math.sin(s.t * 0.12) * 0.6;
      if (S.boomer) { s.vx -= s.face * 0.09; if (s.owner && s.t > 30 && PHYS.over(s, s.owner)) s.alive = false; }
      s.x += s.vx; s.y += s.vy;
      if (S.life && s.t > S.life) s.alive = false;
      if (!S.boomer && s.kind !== 'wave' && s.kind !== 'wave2') {
        const c = this.lv.cell(Math.floor((s.x + s.w / 2) / T), Math.floor((s.y + s.h / 2) / T));
        if (PHYS.solidCell(c) && !S.ground) { s.alive = false; if (s.kind === 'rock') { this.emit('fx', { k: 'rubble', x: s.x + 6, y: s.y + 6 }); this.emit('sfx', 'break'); } }
        if (S.ground) { const fwd = this.lv.cell(Math.floor((s.vx > 0 ? s.x + s.w : s.x) / T), Math.floor((s.y + s.h / 2) / T)); if (PHYS.solidCell(fwd)) s.alive = false; }
      }
      if (s.x < this.cam.x - 80 || s.x > this.cam.x + this.viewW + 80 || s.y > this.sec.y1 + 40) s.alive = false;
      if (!s.alive) continue;
      if (s.enemy) { if (!p.dead && !p.inv && PHYS.over(this.shrink(p, 2), s)) { this.hurtPlayer(s.dmg, s.x + s.w / 2); if (!S.boomer && !S.ground) s.alive = false; } }
      else for (const e of this.ents) {
        if ((e.k === 'foe' || e.k === 'mini' || e.k === 'boss') && e.st !== 'dead' && e.st !== 'wait' && !s.hit.has(e) && PHYS.over(s, e)) { s.hit.add(e); this.damage(e, s.dmg, s.face); if (e.k !== 'foe') s.alive = false; }
      }
      // the sword can knock arrows away
      if (s.enemy && ['arrow', 'rock', 'orb', 'fireball', 'ice', 'bolt', 'acid', 'bubble', 'ball', 'drop'].includes(s.kind)) { const sb = swordBox(p); if (sb && PHYS.over(sb, s)) { s.alive = false; this.emit('fx', { k: 'spark', x: s.x, y: s.y, dir: p.face }); this.emit('sfx', 'bump'); } }
    }
    this.shots = this.shots.filter(s => s.alive);
  }

  /* ── camera & screen transitions ── */
  camTarget(sec, p) {
    const W = this.viewW, sw = sec.x1 - sec.x0;
    let x;
    if (sw <= W) x = sec.x0 - (W - sw) / 2;
    else x = Math.max(sec.x0, Math.min(sec.x1 - W, p.x + p.w / 2 - W / 2 + this.cam.look));
    return { x, y: sec.y0 };
  }
  snapCam() { const t = this.camTarget(this.sec, this.player); this.cam.x = t.x; this.cam.y = t.y; }
  stepCam() {
    if (this.state === 'trans') return;
    const p = this.player; if (!p.dead) this.cam.look += ((p.face * 26) - this.cam.look) * 0.04;
    const t = this.camTarget(this.sec, p); this.cam.x += (t.x - this.cam.x) * 0.35; this.cam.y = t.y;
  }
  checkEdges() {
    const p = this.player, sec = this.sec, cx = p.x + p.w / 2, cy = p.y + p.h / 2;
    if (cx >= sec.x0 && cx < sec.x1 && cy >= sec.y0 && cy < sec.y1) return;
    const ns = this.lv.secAt(cx, cy);
    if (ns && ns !== sec) return this.startTrans(ns);
    if (cy >= sec.y1) this.killPlayer('pit');
  }
  /* the bottom edge of the view is never a floor: ground there belongs to a screen below that you can't see,
     so landing on it counts as falling into the pit */
  checkHiddenFloor() {
    const p = this.player;
    if (!p.dead && p.onGround && !p.climb && p.y + p.h >= this.sec.y1 - 1) this.killPlayer('pit');
  }
  startTrans(ns) {
    const p = this.player, from = { x: this.cam.x, y: this.cam.y };
    const vert = ns.sy !== this.sec.sy, dir = vert ? Math.sign(ns.sy - this.sec.sy) : Math.sign(ns.x0 - this.sec.x0);
    this.prevSec = this.sec;
    this.state = 'trans'; this.tr = { from, ns, t: 0, n: 42, vert, dir, py: p.y, px: p.x };
    const tmpSec = this.sec; this.sec = ns; const to = this.camTarget(ns, p); this.sec = tmpSec; this.tr.to = to;
    this.shots = []; this.emit('trans', { vert, dir });
  }
  stepTrans() {
    const tr = this.tr, p = this.player; tr.t++;
    const u = tr.t / tr.n, e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
    this.cam.x = tr.from.x + (tr.to.x - tr.from.x) * e; this.cam.y = tr.from.y + (tr.to.y - tr.from.y) * e;
    if (tr.vert) { p.y = tr.py + tr.dir * 26 * u; if (p.climb) { p.climbPh += 0.6; setAnim(p); } }
    else { p.x = tr.px + tr.dir * 22 * u; p.runPh += 0.1; }
    if (tr.t >= tr.n) {
      this.state = 'play';
      if (tr.vert && tr.dir < 0 && !p.climb) p.vy = Math.min(p.vy, -2.5); // jumped up into a screen: keep a little lift
      this.enterSection(tr.ns, false);
      if (this.state !== 'intro') this.state = 'play';
      this.cam.x = tr.to.x; this.cam.y = tr.to.y;
    }
  }
}
