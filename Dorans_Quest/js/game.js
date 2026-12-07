'use strict';
/* Doran's Quest: the side-scrolling level engine (physics, blocks, power-ups, enemies, bosses, drawing). */
const TS = 16;
const SOLID = new Set(['#', '=', 'B', '?', 'M', 'W', 'S', 'L', '$', 'X', 'I', '^']);
const isSolid = (c) => SOLID.has(c);
const isSlope = (c) => c === '/' || c === '\\';
const isTerr = (c) => c === '#' || c === 'I' || c === '/' || c === '\\';
const ENEMY = new Set(['mud', 'shell', 'bat', 'hop', 'spit', 'crush']);
const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
const P_FULL = 56;

class Run {
  constructor(id, save, hooks) {
    this.id = id; this.def = LEVELS[id]; this.save = save; this.hooks = hooks || {};
    this.themeName = this.def.theme; this.th = THEMES[this.themeName];
    const b = new LB(this.def.w); this.def.build(b);
    this.w = this.def.w; this.spawns = []; this.goalX = null; this.start = { x: 3, y: 12 };
    let ri = 0;
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < this.w; x++) {
      const c = b.t[y][x];
      if (ENT_CHARS.includes(c)) {
        if (c === '@') this.start = { x, y };
        else if (c === 'G') this.goalX = x;
        else this.spawns.push({ c, x, y, i: c === 'R' ? ri++ : 0 });
        b.t[y][x] = c === 'o' ? '=' : '.';
      }
    }
    this.base = b.t;
    this.buildDeco(b.decos || []);
    this.runes = [false, false, false];
    this.prev = (save.runes[id] || [false, false, false]).slice();
    this.checkpoint = null; this.frame = 0; this.vw = 400; this.coinsGot = 0;
    this.arena = this.def.arena != null ? this.def.arena : null;
    this.startPower = save.power;
    this.reset(true);
  }

  buildDeco(extra) {
    const th = this.th, list = th.deco || [], out = [];
    const t = this.base;
    for (let x = 0; x < this.w; x++) for (let y = 1; y < ROWS; y++) {
      if (t[y][x] !== '#' || t[y - 1][x] !== '.') continue;
      const r = hash2(x, y), r2 = hash2(y, x + 3);
      const flat3 = x > 0 && x < this.w - 1 && t[y][x - 1] === '#' && t[y][x + 1] === '#' && t[y - 1][x - 1] === '.' && t[y - 1][x + 1] === '.';
      if (th.big && r > 0.94 && flat3 && y >= 9) { out.push({ k: th.big, x: x * TS + 8, y: y * TS + 1, layer: 0 }); continue; }
      if (list.length && r < 0.42) out.push({ k: list[Math.floor(r2 * list.length)], x: x * TS + 3 + r2 * 10, y: y * TS + 0.5, layer: r < 0.12 && list[Math.floor(r2 * list.length)] === 'tuft' ? 2 : 1 });
    }
    for (const d of extra) out.push({ k: d.k, x: d.x * TS + 8, y: (d.y + 1) * TS + 0.5, layer: d.layer != null ? d.layer : 0 });
    this.deco = out.sort((a, b) => a.layer - b.layer);
  }

  reset(first) {
    this.t = this.base.map(r => r.slice());
    this.ents = []; this.parts = []; this.bumps = new Map(); this.multi = new Map();
    this.locked = false; this.boss = null; this.clear = null; this.dead = null; this.shake = 0; this.doneCalled = false; this.goalLit = 0;
    for (const s of this.spawns) { if (s.c === 'R' && this.runes[s.i]) continue; this.spawn(s); }
    const power = first ? this.startPower : (this.save.upg.acorn ? 1 : 0);
    const big = power > 0;
    const st = this.checkpoint || this.start;
    const p = this.player = {
      x: st.x * TS + 2, y: 0, w: 12, h: big ? 24 : 14, vx: 0, vy: 0, face: 1, onGround: false, power,
      inv: 0, star: 0, pm: 0, fly: 0, coyote: 0, jbuf: 0, usedDouble: false, spin: 0, spinHit: false, anim: 0, ride: null,
      shield: this.save.upg.scarf ? 1 : 0, chain: 0, flap: 0, grow: 0, prevB: 0, gt: '.', holdT: 0, sq: 0, phase: 0, scarf: null,
    };
    p.y = (st.y + 1) * TS - p.h;
    if (this.save.star) { p.star = 600; this.save.star = false; }
    this.cam = Math.max(0, p.x - this.vw * 0.4);
    AUDIO.play(p.star > 0 ? 'star' : this.th.music);
  }

  spawn(s) {
    const X = s.x * TS, Y = s.y * TS, E = this.ents;
    switch (s.c) {
      case 'e': case 'q': E.push({ t: 'mud', x: X + 1, y: Y + 2, w: 14, h: 14, vx: -0.5, vy: 0, smart: s.c === 'q' }); break;
      case 'k': E.push({ t: 'shell', x: X + 1, y: Y + 2, w: 14, h: 14, vx: -0.5, vy: 0, st: 'walk', tm: 0, smart: true }); break;
      case 'b': E.push({ t: 'bat', x: X + 1, y: Y + 3, w: 14, h: 10, by: Y + 3, vx: 0, ph: 0 }); break;
      case 'h': E.push({ t: 'hop', x: X + 1, y: Y + 2, w: 14, h: 14, vx: 0, vy: 0, tm: 50 }); break;
      case 't': E.push({ t: 'spit', x: X + 1, y: Y, w: 14, h: 16, tm: 90, face: -1, mouth: 0 }); break;
      case 'c': E.push({ t: 'crush', x: X + 1, y: Y, w: 30, h: 30, hy: Y, vy: 0, st: 'wait', tm: 0, plat: true, dx: 0, dy: 0 }); break;
      case 'o': E.push({ t: 'bar', x: X, y: Y, w: 16, h: 16, cx: X + 8, cy: Y + 8, ang: (s.x * 0.9) % 6.28, sp: (s.x % 2 ? 1 : -1) * 0.032, len: 5, act: true }); break;
      case 'm': case 'v': E.push({ t: 'plat', k: s.c === 'm' ? 'h' : 'v', x: X, y: Y, ox: X, oy: Y, w: 48, h: 8, dx: 0, dy: 0, plat: true, act: true }); break;
      case 'n': E.push({ t: 'plat', k: 'fall', x: X, y: Y, w: 48, h: 8, tm: -1, vy: 0, dx: 0, dy: 0, plat: true, act: true }); break;
      case 's': E.push({ t: 'spring', x: X, y: Y, w: 16, h: 16, sq: 0, act: true }); break;
      case 'K': E.push({ t: 'check', x: X + 2, y: Y - 16, w: 12, h: 32, on: !!(this.checkpoint && this.checkpoint.x === s.x), tx: s.x, ty: s.y, act: true }); break;
      case 'R': E.push({ t: 'rune', x: X + 1, y: Y + 1, w: 14, h: 14, i: s.i, ghost: this.prev[s.i], act: true }); break;
      case 'Z': {
        const B = BOSSES[this.def.boss];
        const bo = { t: 'boss', kind: this.def.boss, x: X, y: 13 * TS - 30, w: 32, h: 30, hp: B.hp, max: B.hp, vx: 0, vy: 0, st: 'idle', tm: 80, inv: 0, face: -1, onGround: true, act: true, ph: 0, summon: 400 };
        E.push(bo); this.boss = bo; break;
      }
    }
  }

  /* ── tiles ── */
  tile(tx, ty) { if (tx < 0 || tx >= this.w) return '='; if (ty < 0 || ty >= ROWS) return '.'; return this.t[ty][tx]; }
  setT(tx, ty, c) { if (tx >= 0 && tx < this.w && ty >= 0 && ty < ROWS) this.t[ty][tx] = c; }

  moveX(o) {
    o.x += o.vx;
    const top = Math.floor(o.y / TS), bot = Math.floor((o.y + o.h - 0.01) / TS);
    if (o.vx === 0) return null;
    const tx = o.vx > 0 ? Math.floor((o.x + o.w - 0.001) / TS) : Math.floor(o.x / TS);
    for (let ty = top; ty <= bot; ty++) {
      const c = this.tile(tx, ty);
      if (!isSolid(c)) continue;
      // step up small ledges (e.g. the top of a slope) while walking
      if (ty === bot && o.onGround && c !== '^' && o.y + o.h - ty * TS <= 8 && this.freeAbove(tx, ty, o.h)) { o.y = ty * TS - o.h; continue; }
      o.x = o.vx > 0 ? tx * TS - o.w : (tx + 1) * TS; return { tx, ty, c };
    }
    return null;
  }

  freeAbove(tx, ty, h) { for (let y = Math.floor((ty * TS - h) / TS); y < ty; y++) if (isSolid(this.tile(tx, y))) return false; return true; }
  moveY(o, isPlayer) {
    const prevB = o.y + o.h, prevT = o.y, wasG = o.onGround;
    o.y += o.vy; o.onGround = false;
    const l = Math.floor(o.x / TS), r = Math.floor((o.x + o.w - 0.001) / TS);
    if (o.vy >= 0) {
      const cx = o.x + o.w / 2, ctx_ = Math.floor(cx / TS), fy = Math.floor((o.y + o.h) / TS);
      let sY = null, sC = null;
      for (let ty2 = fy - 1; ty2 <= fy + 1; ty2++) {
        const c = this.tile(ctx_, ty2);
        if (!isSlope(c)) continue;
        const lx = cx - ctx_ * TS, sy = ty2 * TS + (c === '/' ? 16 - lx : lx);
        if (prevB <= sy + 7 && o.y + o.h >= sy - (wasG ? 7 : 0) && (sY === null || sy < sY)) { sY = sy; sC = c; }
      }
      if (sY !== null) { o.y = sY - o.h; o.vy = 0; o.onGround = true; o.gt = sC; return null; }
      const ty = Math.floor((o.y + o.h) / TS);
      let landed = null;
      for (let tx = l; tx <= r; tx++) {
        const c = this.tile(tx, ty);
        if (isSolid(c) || (c === '-' && prevB <= ty * TS + 0.5)) { if (!landed || c !== '^') landed = c; }
      }
      if (landed) { o.y = ty * TS - o.h; o.vy = 0; o.onGround = true; o.gt = landed; }
      return null;
    }
    const ty = Math.floor(o.y / TS);
    let best = null, bd = 1e9;
    for (let tx = l; tx <= r; tx++) {
      const c = this.tile(tx, ty);
      let s = isSolid(c);
      if (!s && isPlayer && (c === 'H' || c === 'N') && prevT >= (ty + 1) * TS - 1) s = true;
      if (s) { const d = Math.abs(tx * TS + 8 - (o.x + o.w / 2)); if (d < bd) { bd = d; best = { tx, ty, c }; } }
    }
    if (!best) return null;
    if (isPlayer && l !== r) {
      // corner nudge: slide around a block edge that is only barely clipped
      const solidAt = (tx) => { const c = this.tile(tx, ty); return isSolid(c); };
      if (solidAt(l) && !solidAt(r) && (l + 1) * TS - o.x <= 5) { o.x = (l + 1) * TS; return null; }
      if (solidAt(r) && !solidAt(l) && o.x + o.w - r * TS <= 5) { o.x = r * TS - o.w; return null; }
    }
    o.y = (best.ty + 1) * TS; o.vy = 0.5;
    return best;
  }

  landPlats(o, prevB, isPlayer, inp) {
    if (o.vy < 0) return null;
    for (const e of this.ents) {
      if (e.dead || !(e.plat || e.t === 'spring')) continue;
      const top = e.t === 'spring' ? e.y + 6 + (e.sq > 0 ? 4 : 0) : e.y;
      if (o.x + o.w > e.x + 1 && o.x < e.x + e.w - 1 && prevB <= top + 2 + Math.abs(e.dy || 0) && o.y + o.h >= top) {
        o.y = top - o.h; o.vy = 0; o.onGround = true; o.gt = '-';
        if (e.t === 'spring') {
          if (isPlayer) {
            const jm = 1 + 0.06 * this.save.upg.boots;
            o.vy = (inp && inp.jump) ? -8.8 * jm : -6.2; o.onGround = false; e.sq = 10; AUDIO.sfx('spring'); o.chain = 0;
          } else { o.vy = -5; o.onGround = false; e.sq = 6; }
          return e;
        }
        if (isPlayer) { o.ride = e; if (e.k === 'fall' && e.tm < 0) e.tm = 28; }
        return e;
      }
    }
    return null;
  }

  /* ── main update ── */
  update(inp) {
    this.frame++;
    if (this.shake > 0) this.shake--;
    if (this.dead) { this.updDead(); this.updParts(); return; }
    if (this.clear) { this.updClear(); this.updParts(); return; }
    for (const e of this.ents) if (e.t === 'plat' || e.t === 'crush') this.updPlatLike(e);
    this.updPlayer(inp);
    const camL = this.cam - 48, camR = this.cam + this.vw + 48;
    for (const e of this.ents) {
      if (e.dead) continue;
      if (!e.act) { if (e.x < camR && e.x + e.w > camL) e.act = true; else continue; }
      switch (e.t) {
        case 'mud': this.updWalker(e); break;
        case 'shell': this.updShell(e); break;
        case 'bat': this.updBat(e); break;
        case 'hop': this.updHop(e); break;
        case 'spit': this.updSpit(e); break;
        case 'bar': e.ang += e.sp; break;
        case 'spring': if (e.sq > 0) e.sq--; break;
        case 'item': this.updItem(e); break;
        case 'pfire': this.updPFire(e); break;
        case 'efire': e.x += e.vx; e.y += e.vy; if (e.g) e.vy += e.g; if (--e.life <= 0 || isSolid(this.tile(Math.floor((e.x + 4) / TS), Math.floor((e.y + 4) / TS)))) e.dead = true; break;
        case 'wave': e.x += e.vx; if (--e.life <= 0) e.dead = true; break;
        case 'corpse': e.vy += 0.3; e.y += e.vy; e.x += e.vx; if (--e.life <= 0 || e.y > ROWS * TS + 20) e.dead = true; break;
        case 'boss': this.updBoss(e); break;
      }
      if (ENEMY.has(e.t) && e.t !== 'crush' && (e.y > ROWS * TS + 32 || e.x < this.cam - 420)) e.dead = true;
    }
    this.enemyBump();
    this.interact(inp);
    this.ents = this.ents.filter(e => !e.dead);
    this.updParts();
    for (const [k, v] of this.bumps) { if (v <= 1) this.bumps.delete(k); else this.bumps.set(k, v - 1); }
    this.updCam();
  }

  updCam() {
    const p = this.player;
    let target = p.x + p.w / 2 - this.vw * 0.42;
    const minC = this.locked ? (this.arena - 1) * TS : 0;
    const maxC = Math.max(minC, this.w * TS - this.vw);
    target = Math.max(minC, Math.min(maxC, target));
    this.cam += (target - this.cam) * 0.18;
    if (Math.abs(target - this.cam) < 0.3) this.cam = target;
    this.cam = Math.max(minC, Math.min(maxC, this.cam));
  }

  /* ── player ── */
  updPlayer(inp) {
    const p = this.player, U = this.save.upg;
    if (p.ride && !p.ride.dead && p.onGround) { p.x += p.ride.dx; p.y += p.ride.dy; }
    p.ride = null;
    if (p.inv > 0) p.inv--;
    if (p.grow > 0) p.grow--;
    if (p.star > 0) { p.star--; if (p.star === 0) AUDIO.play(this.locked ? 'boss' : this.th.music); }
    if (p.spin > 0) p.spin--;
    if (p.flap > 0) p.flap--;
    const ice = p.onGround && p.gt === 'I';
    const dir = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
    if (dir !== 0 && dir === p.lastDir) { if (p.onGround) p.holdT++; } else p.holdT = 0;
    p.lastDir = dir;
    const run = inp.run || (p.onGround ? p.holdT > 28 : !!p.airRun);
    if (p.onGround) p.airRun = run;
    const maxS = run ? 2.7 : 1.6;
    if (dir !== 0) {
      p.face = dir;
      let v = p.vx * dir;
      if (v < 0) v += p.onGround ? (ice ? 0.06 : 0.24) : 0.12;
      else if (v < maxS) v = Math.min(maxS, v + (p.onGround ? (ice ? 0.035 : 0.09) : 0.07));
      else if (p.onGround) v = Math.max(maxS, v - 0.05);
      p.vx = v * dir;
    } else if (p.onGround) {
      const fr = ice ? 0.012 : 0.1;
      p.vx = Math.abs(p.vx) <= fr ? 0 : p.vx - Math.sign(p.vx) * fr;
    } else p.vx *= 0.97;
    // P-meter (run speed) powers the Feather Cloak flight
    if (p.onGround) {
      if (Math.abs(p.vx) >= 2.55 && run && dir) p.pm = Math.min(P_FULL, p.pm + 1);
      else p.pm = Math.max(0, p.pm - 1.5);
    } else if (p.fly <= 0 && p.pm < P_FULL) p.pm = Math.max(0, p.pm - 0.5);

    const jm = 1 + 0.06 * U.boots;
    if (inp.jumpP) p.jbuf = 7; else if (p.jbuf > 0) p.jbuf--;
    if (p.onGround) { p.coyote = 6; p.usedDouble = false; p.chain = 0; } else if (p.coyote > 0) p.coyote--;
    if (p.jbuf > 0 && p.coyote > 0) {
      const sp = Math.min(1, Math.abs(p.vx) / 2.7);
      p.vy = -(5.3 + 0.6 * sp) * jm; p.onGround = false; p.coyote = 0; p.jbuf = 0;
      if (p.power === 3 && p.pm >= P_FULL) { p.fly = 260; }
      p.sq = -0.14; this.dust(p.x + p.w / 2, p.y + p.h, 3);
      AUDIO.sfx('jump');
    } else if (inp.jumpP && !p.onGround) {
      if (p.power === 3 && p.fly > 0) { p.vy = -2.9; p.flap = 10; AUDIO.sfx('flap'); }
      else if (U.wind && !p.usedDouble) { p.usedDouble = true; p.vy = -4.9 * jm; AUDIO.sfx('jump2'); this.puff(p.x + p.w / 2, p.y + p.h, 5); }
      else if (p.power === 3) { p.vy = Math.min(p.vy, 0.4); p.flap = 10; AUDIO.sfx('flap'); }
    }
    if (inp.runP) {
      if (p.power === 2) this.throwFire();
      else if (p.power === 3 && p.spin <= 0) { p.spin = 18; p.spinHit = false; AUDIO.sfx('spin'); }
    }
    const hold = inp.jump && p.vy < 0;
    let g = hold ? 0.2 : 0.42;
    if (p.fly > 0) { p.fly--; g = hold ? 0.16 : 0.3; if (p.fly === 0) p.pm = 0; }
    p.vy += g;
    let maxFall = 5.5;
    if (p.power === 3 && inp.jump && p.vy > 0) maxFall = 1.0;
    if (p.vy > maxFall) p.vy = maxFall;

    p.prevB = p.y + p.h;
    const wasG = p.onGround, fallV = p.vy;
    const hx = this.moveX(p);
    if (hx) { p.vx = 0; if (hx.c === '^') this.hurt(); }
    const hy = this.moveY(p, true);
    if (hy) this.bump(hy.tx, hy.ty, hy.c, 'p');
    if (!p.onGround) this.landPlats(p, p.prevB, true, inp);
    if (p.onGround && p.gt === '^') this.hurt();
    if (!wasG && p.onGround && fallV > 2.2) { p.sq = Math.min(0.22, fallV * 0.035); this.dust(p.x + p.w / 2, p.y + p.h, 5); }
    if (p.onGround && Math.abs(p.vx) > 2 && dir && p.vx * dir < 0 && this.frame % 4 === 0) this.dust(p.x + p.w / 2, p.y + p.h, 1);
    p.sq *= 0.8; if (Math.abs(p.sq) < 0.005) p.sq = 0;
    p.phase += Math.abs(p.vx) * (p.h > 14 ? 0.2 : 0.3);
    this.scarfTick();
    if (p.x < 0) { p.x = 0; p.vx = Math.max(0, p.vx); }
    if (this.locked && p.x < this.arena * TS) { p.x = this.arena * TS; p.vx = Math.max(0, p.vx); }
    if (p.y < -96) { p.y = -96; p.vy = Math.max(0, p.vy); }
    p.anim += Math.abs(p.vx) > 0.1 ? 1 : 0;

    // coins, magnet, lava, pit
    const l = Math.floor(p.x / TS), r = Math.floor((p.x + p.w - 0.01) / TS), t = Math.floor(p.y / TS), bt = Math.floor((p.y + p.h - 0.01) / TS);
    for (let ty = t; ty <= bt; ty++) for (let tx = l; tx <= r; tx++) if (this.tile(tx, ty) === 'C') { this.setT(tx, ty, '.'); this.addCoin(1); this.sparkle(tx * TS + 8, ty * TS + 8); }
    const mr = [0, 28, 48, 72][U.magnet] || 0;
    if (mr) {
      const cx = p.x + p.w / 2, cy = p.y + p.h / 2, rt = Math.ceil(mr / TS);
      for (let ty = Math.floor(cy / TS) - rt; ty <= Math.floor(cy / TS) + rt; ty++) for (let tx = Math.floor(cx / TS) - rt; tx <= Math.floor(cx / TS) + rt; tx++) {
        if (this.tile(tx, ty) !== 'C') continue;
        const dx = tx * TS + 8 - cx, dy = ty * TS + 8 - cy;
        if (dx * dx + dy * dy <= mr * mr) { this.setT(tx, ty, '.'); this.addCoin(1); this.parts.push({ k: 'mag', x: tx * TS + 3, y: ty * TS + 1, life: 14 }); }
      }
    }
    const fy = Math.floor((p.y + p.h - 5) / TS);
    for (let tx = l; tx <= r; tx++) if (this.tile(tx, fy) === 'w') { this.die(); return; }
    if (p.y > ROWS * TS + 8) { this.die(); return; }

    // spin attack: break / bump blocks beside Doran
    if (p.spin > 6 && !p.spinHit) {
      const ty = Math.floor((p.y + p.h - 8) / TS);
      for (const tx of [Math.floor((p.x - 6) / TS), Math.floor((p.x + p.w + 6) / TS)]) {
        const c = this.tile(tx, ty);
        if ('B?MWSL$'.includes(c)) { this.bump(tx, ty, c, 'spin'); p.spinHit = true; }
      }
    }
    // checkpoint, goal, arena
    if (this.goalX != null && p.x + p.w >= this.goalX * TS + 6) this.startClear('goal');
    if (this.arena != null && !this.locked && p.x > (this.arena + 1) * TS) this.lockArena();
  }

  scarfTick() {
    const p = this.player, big = p.h > 14;
    p.t = this.frame;
    ACT.updScarf(p, p.x + p.w / 2 - p.face * (big ? 2.7 : 2.2), p.y + p.h - (big ? 14 : 8.3) + 0.4);
  }
  dust(x, y, n) { for (let i = 0; i < n; i++) this.parts.push({ k: 'dust', x: x + (Math.random() - 0.5) * 6, y: y - 1, vx: (Math.random() - 0.5) * 1.2, vy: -Math.random() * 0.6, life: 22 + Math.random() * 10, r: 1.5 + Math.random() * 1.5 }); }
  throwFire() {
    const p = this.player, max = this.save.upg.pouch ? 3 : 2;
    if (this.ents.filter(e => e.t === 'pfire').length >= max) return;
    this.ents.push({ t: 'pfire', x: p.face > 0 ? p.x + p.w : p.x - 8, y: p.y + (p.h > 14 ? 8 : 4), w: 8, h: 8, vx: 3.6 * p.face + p.vx * 0.3, vy: 1.6, life: 160, act: true });
    AUDIO.sfx('fire');
  }

  lockArena() {
    this.locked = true;
    for (let y = 2; y <= 12; y++) this.setT(this.arena - 1, y, '=');
    if (this.boss) this.boss.act = true;
    if (this.player.star <= 0) AUDIO.play('boss');
    AUDIO.sfx('roar');
    if (this.hooks.banner) this.hooks.banner(BOSSES[this.def.boss].name, 'BOSS');
  }

  bump(tx, ty, c, who) {
    const key = tx + ',' + ty, p = this.player;
    const big = who !== 'p' || p.power > 0;
    switch (c) {
      case '?': case 'N': this.setT(tx, ty, 'X'); this.coinPop(tx, ty); break;
      case 'M': case 'W': case 'S': case 'L': case 'H': {
        this.setT(tx, ty, 'X');
        const k = c === 'S' ? 'star' : (c === 'L' || c === 'H') ? 'life' : p.power === 0 ? 'berry' : c === 'M' ? 'flower' : 'feather';
        this.ents.push({ t: 'item', k, x: tx * TS, y: ty * TS, by: ty * TS, w: 16, h: 16, vx: 0, vy: 0, em: 32, ph: 0, act: true });
        AUDIO.sfx('sprout'); break;
      }
      case '$': {
        const n = (this.multi.get(key) || 0) + 1; this.multi.set(key, n); this.coinPop(tx, ty);
        if (n >= 8) this.setT(tx, ty, 'X'); break;
      }
      case 'B':
        if (big) {
          this.setT(tx, ty, '.'); AUDIO.sfx('break'); this.bumpKill(tx, ty);
          for (let i = 0; i < 4; i++) this.parts.push({ k: 'deb', x: tx * TS + 4 + (i % 2) * 8, y: ty * TS + 4 + (i >> 1) * 8, vx: (i % 2 ? 1.4 : -1.4), vy: -5 + (i >> 1) * 2, life: 60, col: this.th.brick });
          return;
        }
        AUDIO.sfx('bump'); break;
      default: AUDIO.sfx('bump'); return;
    }
    this.bumps.set(key, 10);
    this.bumpKill(tx, ty);
  }
  bumpKill(tx, ty) {
    const top = ty * TS;
    for (const e of this.ents) {
      if (e.dead || e.x + e.w <= tx * TS || e.x >= tx * TS + TS || Math.abs(e.y + e.h - top) > 3) continue;
      if (e.t === 'mud' || e.t === 'shell' || e.t === 'hop') this.kill(e, 'flip');
      if (e.t === 'item') { e.vy = -4; e.vx = -e.vx || 1; }
    }
    if (this.tile(tx, ty - 1) === 'C') { this.setT(tx, ty - 1, '.'); this.coinPop(tx, ty - 1); }
  }
  coinPop(tx, ty) { this.addCoin(1); this.parts.push({ k: 'coin', x: tx * TS + 3, y: ty * TS - 14, vy: -5, life: 26 }); }
  addCoin(n) { this.save.coins += n; this.coinsGot += n; AUDIO.sfx('coin'); }
  sparkle(x, y) { for (let i = 0; i < 3; i++) this.parts.push({ k: 'spk', x: x + (i - 1) * 4, y, vx: (i - 1) * 0.6, vy: -1 - i * 0.3, life: 14 }); }
  puff(x, y, n) { for (let i = 0; i < n; i++) this.parts.push({ k: 'puff', x, y, vx: (Math.random() - 0.5) * 2, vy: -Math.random(), life: 18 }); }
  text(x, y, s, col) { this.parts.push({ k: 'txt', x, y, s, col: col || '#fff', life: 50 }); }

  /* ── enemies ── */
  updPlatLike(e) {
    const ox = e.x, oy = e.y;
    if (e.t === 'plat') {
      if (!e.act) return;
      const tt = this.frame * 0.022;
      if (e.k === 'h') e.x = e.ox + Math.sin(tt + e.ox * 0.01) * 48;
      else if (e.k === 'v') e.y = e.oy + Math.sin(tt + e.oy * 0.01) * 48;
      else if (e.k === 'fall' && e.tm >= 0) { if (e.tm > 0) e.tm--; else { e.vy = Math.min(e.vy + 0.15, 4); e.y += e.vy; if (e.y > ROWS * TS + 40) e.dead = true; } }
    } else if (e.t === 'crush') {
      const p = this.player;
      if (!e.act) { e.dx = e.dy = 0; return; }
      if (e.st === 'wait') { if (p.x + p.w > e.x - 18 && p.x < e.x + e.w + 18 && p.y > e.y + 10) { e.st = 'fall'; e.vy = 0; } }
      else if (e.st === 'fall') {
        e.vy = Math.min(e.vy + 0.45, 7); e.y += e.vy;
        const ty = Math.floor((e.y + e.h) / TS), l = Math.floor(e.x / TS), r = Math.floor((e.x + e.w - 1) / TS);
        for (let tx = l; tx <= r; tx++) if (isSolid(this.tile(tx, ty))) { e.y = ty * TS - e.h; e.st = 'land'; e.tm = 50; if (Math.abs(e.x - this.player.x) < this.vw) { this.shake = 10; AUDIO.sfx('thud'); } break; }
        if (e.y > ROWS * TS) { e.y = e.hy; e.st = 'wait'; }
      } else if (e.st === 'land') { if (--e.tm <= 0) e.st = 'rise'; }
      else if (e.st === 'rise') { e.y = Math.max(e.hy, e.y - 1); if (e.y <= e.hy) e.st = 'wait'; }
    }
    e.dx = e.x - ox; e.dy = e.y - oy;
  }
  gravity(e, g = 0.35, max = 5) { e.vy = Math.min(e.vy + g, max); }
  updWalker(e) {
    this.gravity(e);
    const pb = e.y + e.h;
    if (this.moveX(e)) e.vx = -e.vx;
    this.moveY(e, false);
    if (!e.onGround) this.landPlats(e, pb, false);
    if (e.smart && e.onGround) {
      const tx = Math.floor((e.vx > 0 ? e.x + e.w + 1 : e.x - 1) / TS), ty = Math.floor((e.y + e.h + 2) / TS), c = this.tile(tx, ty);
      if (!isSolid(c) && c !== '-' && !isSlope(c) && !isSlope(this.tile(tx, ty - 1)) && !this.platUnder(e)) e.vx = -e.vx;
    }
  }
  platUnder(e) { for (const p of this.ents) if (p.plat && e.x + e.w > p.x && e.x < p.x + p.w && Math.abs(e.y + e.h - p.y) < 3) return true; return false; }
  updShell(e) {
    if (e.st === 'walk') return this.updWalker(e);
    this.gravity(e);
    const pb = e.y + e.h;
    if (e.grace > 0) e.grace--;
    if (e.st === 'shell') {
      e.vx = 0; this.moveY(e, false); if (!e.onGround) this.landPlats(e, pb, false);
      if (--e.tm <= 0) { e.st = 'walk'; e.vx = this.player.x < e.x ? -0.5 : 0.5; }
      return;
    }
    const h = this.moveX(e);
    if (h) {
      e.vx = -e.vx; AUDIO.sfx('shell');
      if ('B?MWSL$'.includes(h.c) && Math.abs(e.x - this.player.x) < this.vw) this.bump(h.tx, h.ty, h.c, 's');
    }
    this.moveY(e, false); if (!e.onGround) this.landPlats(e, pb, false);
    for (const o of this.ents) {
      if (o === e || o.dead || !overlap(o, e)) continue;
      if (o.t === 'mud' || o.t === 'hop' || o.t === 'bat' || o.t === 'spit' || o.t === 'shell') { this.kill(o, 'flip'); this.addCoin(1); }
      else if (o.t === 'boss') { if (this.hitBoss(o, 4)) this.kill(e, 'flip'); }
    }
  }
  updBat(e) {
    if (!e.started) { e.vx = this.player.x < e.x ? -0.9 : 0.9; e.started = true; }
    e.ph += 0.06; e.x += e.vx; e.y = e.by + Math.sin(e.ph) * 22;
  }
  updHop(e) {
    this.gravity(e, 0.3);
    const pb = e.y + e.h, p = this.player;
    if (e.onGround) {
      e.vx = 0;
      if (--e.tm <= 0 && Math.abs(p.x - e.x) < 220) { e.vy = -5.2; e.vx = (p.x < e.x ? -1 : 1) * 1.1; e.tm = 60 + ((e.x * 7) % 40); }
    }
    if (this.moveX(e)) e.vx = -e.vx;
    this.moveY(e, false); if (!e.onGround) this.landPlats(e, pb, false);
  }
  updSpit(e) {
    const p = this.player;
    e.face = p.x < e.x ? -1 : 1;
    if (e.mouth > 0) e.mouth--;
    if (--e.tm <= 0) {
      const dx = p.x + p.w / 2 - (e.x + 7), dy = p.y + p.h / 2 - (e.y + 5), d = Math.hypot(dx, dy);
      if (d < 230) { this.ents.push({ t: 'efire', x: e.x + 3, y: e.y + 2, w: 8, h: 8, vx: dx / d * 1.7, vy: dy / d * 1.7, life: 200, act: true }); e.mouth = 14; AUDIO.sfx('spit'); }
      e.tm = 150;
    }
  }
  updItem(e) {
    if (e.em > 0) { e.em--; e.y -= 0.5; if (e.em === 0 && (e.k === 'berry' || e.k === 'life')) e.vx = this.player.x + 6 < e.x + 8 ? 1 : -1; if (e.em === 0 && e.k === 'star') { e.vx = 1.4; e.vy = -4; } return; }
    const pb = e.y + e.h;
    if (e.k === 'berry' || e.k === 'life' || e.k === 'shard') {
      this.gravity(e); if (e.k !== 'shard' && this.moveX(e)) e.vx = -e.vx; this.moveY(e, false); if (!e.onGround) this.landPlats(e, pb, false);
    } else if (e.k === 'star') {
      this.gravity(e, 0.25); if (this.moveX(e)) e.vx = -e.vx; this.moveY(e, false); if (!e.onGround) this.landPlats(e, pb, false); if (e.onGround) e.vy = -4.6;
    } else if (e.k === 'feather') {
      e.ph++; if (e.ph < 22) e.y -= 1.4; else { e.y += 0.55; e.x += Math.sin(e.ph * 0.08) * 1.2; }
    }
    if (e.y > ROWS * TS + 32) e.dead = true;
  }
  updPFire(e) {
    e.vy = Math.min(e.vy + 0.32, 5);
    const h = this.moveX(e);
    if (h) { e.dead = true; this.puff(e.x + 4, e.y + 4, 3); return; }
    this.moveY(e, false);
    if (e.onGround) e.vy = -3.2;
    if (--e.life <= 0 || e.y > ROWS * TS || e.x < this.cam - 20 || e.x > this.cam + this.vw + 20) { e.dead = true; return; }
    for (const o of this.ents) {
      if (o.dead || !overlap(o, e)) continue;
      if (o.t === 'mud' || o.t === 'shell' || o.t === 'hop' || o.t === 'bat' || o.t === 'spit') { this.kill(o, 'flip'); this.addCoin(1); e.dead = true; return; }
      if (o.t === 'crush') { e.dead = true; this.puff(e.x, e.y, 3); return; }
      if (o.t === 'boss') { this.hitBoss(o, 1); e.dead = true; return; }
      if (o.t === 'efire') { o.dead = true; e.dead = true; this.puff(e.x, e.y, 3); return; }
    }
  }
  enemyBump() {
    const ws = this.ents.filter(e => !e.dead && e.act && (e.t === 'mud' || (e.t === 'shell' && e.st === 'walk')));
    for (let i = 0; i < ws.length; i++) for (let j = i + 1; j < ws.length; j++) {
      const a = ws[i], b = ws[j];
      if (overlap(a, b)) { if ((a.x < b.x && a.vx > 0) || (a.x > b.x && a.vx < 0)) a.vx = -a.vx; if ((b.x < a.x && b.vx > 0) || (b.x > a.x && b.vx < 0)) b.vx = -b.vx; }
    }
  }
  kill(e, how) {
    if (e.dead) return;
    e.dead = true; this.save.stats.enemies = (this.save.stats.enemies || 0) + 1;
    let spr = e.t === 'mud' ? (e.smart ? 'mudr' : 'mud') : e.t === 'shell' ? 'shell' : e.t === 'bat' ? 'bat' : e.t === 'hop' ? 'hop' : e.t === 'spit' ? 'spit' : null;
    if (!spr) return;
    if (how === 'squish' && e.t === 'mud') this.ents.push({ t: 'corpse', spr, fr: 'flat', x: e.x, y: e.y, w: e.w, h: e.h, vx: 0, vy: -0.0, flat: true, life: 30, act: true, g: false });
    else { this.ents.push({ t: 'corpse', spr, fr: e.t === 'shell' ? 'shell' : 'a', x: e.x, y: e.y, w: e.w, h: e.h, vx: (Math.random() < 0.5 ? -1 : 1) * 0.8, vy: -4.5, flip: true, life: 120, act: true }); AUDIO.sfx('kick'); }
  }

  /* ── bosses ── */
  updBoss(e) {
    const p = this.player;
    if (!this.locked) return;
    if (e.inv > 0) e.inv--;
    if (e.dying) {
      e.dying++;
      if (e.dying % 6 === 0) { this.puff(e.x + Math.random() * e.w, e.y + Math.random() * e.h, 3); AUDIO.sfx('break'); }
      if (e.dying > 100) {
        e.dead = true;
        const cx = (this.arena + Math.floor((this.w - this.arena) / 2)) * TS;
        this.ents.push({ t: 'item', k: 'shard', x: cx, y: 3 * TS, w: 16, h: 16, vx: 0, vy: 0, em: 0, ph: 0, act: true });
        AUDIO.sfx('oneup');
      }
      return;
    }
    const dir = p.x + p.w / 2 < e.x + e.w / 2 ? -1 : 1;
    const rage = 1 - e.hp / e.max;
    e.ph++;
    const pb = e.y + e.h;
    if (e.kind === 0 || e.kind === 1) {
      this.gravity(e, 0.35, 7);
      if (e.onGround) {
        e.face = dir;
        if (e.st === 'charge') { if (--e.tm <= 0) { e.st = 'idle'; e.tm = 60; } }
        else {
          e.vx = dir * (0.7 + rage * 0.9);
          if (--e.tm <= 0) {
            const r = (e.ph * 13) % 10;
            if (e.kind === 1 && r < 4) { this.bossFire(e, 3); e.tm = 70; e.vx = 0; }
            else if (e.kind === 1 && r < 6) { e.st = 'charge'; e.vx = dir * 3; e.tm = 50; AUDIO.sfx('roar'); }
            else { e.vy = -6.6; e.vx = dir * 1.6; e.tm = 90 + (e.ph % 50); e.jumped = true; }
          }
        }
      }
      if (this.moveX(e)) { e.vx = -e.vx; if (e.st === 'charge') { e.st = 'idle'; e.tm = 40; this.shake = 8; AUDIO.sfx('thud'); } }
      const was = e.onGround;
      this.moveY(e, false);
      if (!was && e.onGround && e.jumped) {
        e.jumped = false; this.shake = 12; AUDIO.sfx('thud');
        this.ents.push({ t: 'wave', x: e.x - 10, y: e.y + e.h - 10, w: 10, h: 10, vx: -2.3, life: 70, act: true });
        this.ents.push({ t: 'wave', x: e.x + e.w, y: e.y + e.h - 10, w: 10, h: 10, vx: 2.3, life: 70, act: true });
        if (e.kind === 1 && rage > 0.4) this.bossFire(e, 2);
      }
    } else {
      // Morvax: hovers, swoops down, spits fire, summons mudlets
      const floorY = 13 * TS - e.h, hoverY = 4 * TS;
      const ax = this.arena * TS, aw = (this.w - this.arena) * TS;
      if (e.st === 'idle' || e.st === 'hover') {
        e.st = 'hover';
        const tx = ax + aw / 2 + Math.sin(e.ph * 0.018) * (aw / 2 - 40) - e.w / 2;
        e.x += (tx - e.x) * 0.03; e.y += (hoverY + Math.sin(e.ph * 0.05) * 10 - e.y) * 0.05;
        e.face = dir;
        if (--e.tm <= 0) {
          if ((e.ph >> 5) % 3 === 0) { e.st = 'swoop'; e.tx = p.x - 10; e.tm = 0; AUDIO.sfx('roar'); }
          else { this.bossFire(e, rage > 0.5 ? 5 : 3); e.tm = 80; }
        }
        if (rage > 0.45 && --e.summon <= 0 && this.ents.filter(o => o.t === 'mud').length < 3) {
          e.summon = 520; this.ents.push({ t: 'mud', x: e.x + 8, y: e.y + e.h, w: 14, h: 14, vx: dir * 0.6, vy: 0, smart: false, act: true }); this.puff(e.x + 16, e.y + e.h, 6);
        }
      } else if (e.st === 'swoop') {
        e.x += (e.tx - e.x) * 0.06; e.y = Math.min(floorY, e.y + 4.2);
        if (e.y >= floorY) { e.st = 'ground'; e.tm = 70 - rage * 25; this.shake = 10; AUDIO.sfx('thud');
          this.ents.push({ t: 'wave', x: e.x - 10, y: floorY + e.h - 10, w: 10, h: 10, vx: -2.4, life: 70, act: true });
          this.ents.push({ t: 'wave', x: e.x + e.w, y: floorY + e.h - 10, w: 10, h: 10, vx: 2.4, life: 70, act: true }); }
      } else if (e.st === 'ground') {
        if (--e.tm <= 0) { e.st = 'rise'; }
      } else if (e.st === 'rise') {
        e.y -= 2.2; if (e.y <= hoverY) { e.st = 'hover'; e.tm = 90; }
      }
      e.x = Math.max(ax, Math.min(ax + aw - e.w, e.x));
    }
    if (e.y > ROWS * TS) { e.y = 4 * TS; e.vy = 0; }
  }
  bossFire(e, n) {
    const p = this.player, cx = e.x + e.w / 2, cy = e.y + 10;
    const base = Math.atan2(p.y + p.h / 2 - cy, p.x + p.w / 2 - cx);
    for (let i = 0; i < n; i++) {
      const a = base + (i - (n - 1) / 2) * 0.28;
      this.ents.push({ t: 'efire', x: cx - 4, y: cy - 4, w: 8, h: 8, vx: Math.cos(a) * 2.1, vy: Math.sin(a) * 2.1, life: 220, act: true });
    }
    AUDIO.sfx('spit');
  }
  hitBoss(e, dmg) {
    if (e.inv > 0 || e.dying) return false;
    e.hp -= dmg; e.inv = 50; AUDIO.sfx('bosshit'); this.shake = 6;
    if (e.hp <= 0) {
      e.hp = 0; e.dying = 1; AUDIO.stop(); AUDIO.sfx('roar');
      for (const o of this.ents) if (o !== e && (o.t === 'mud' || o.t === 'efire' || o.t === 'wave')) { if (o.t === 'mud') this.kill(o, 'flip'); else o.dead = true; }
    }
    return true;
  }

  /* ── player vs world ── */
  interact(inp) {
    const p = this.player;
    if (this.dead || this.clear) return;
    const fromTop = (e, slack) => p.vy > 0 && p.prevB <= e.y + (slack || 8);
    const spinBox = p.spin > 4 ? { x: p.x - 11, y: p.y + p.h - 14, w: p.w + 22, h: 14 } : null;
    for (const e of this.ents) {
      if (e.dead) continue;
      if (spinBox && overlap(spinBox, e)) {
        if (e.t === 'mud' || e.t === 'hop' || e.t === 'bat' || e.t === 'spit') { this.kill(e, 'flip'); this.addCoin(1); continue; }
        if (e.t === 'shell') { e.st = 'slide'; e.vx = (e.x > p.x ? 4 : -4); e.grace = 14; e.vy = -2; AUDIO.sfx('kick'); continue; }
        if (e.t === 'boss' && !p.spinHitBoss) { if (this.hitBoss(e, 2)) p.spinHitBoss = 20; }
        if (e.t === 'efire') { e.dead = true; continue; }
      }
      if (e.t === 'bar') { this.barHit(e); continue; }
      if (!overlap(p, e)) continue;
      switch (e.t) {
        case 'mud': case 'hop': case 'bat':
          if (p.star > 0) { this.kill(e, 'flip'); this.addCoin(1); break; }
          if (fromTop(e)) { this.kill(e, e.t === 'mud' ? 'squish' : 'flip'); this.stompBounce(inp); AUDIO.sfx('stomp'); }
          else this.hurt();
          break;
        case 'shell':
          if (p.star > 0) { this.kill(e, 'flip'); this.addCoin(1); break; }
          if (e.st === 'shell') {
            e.st = 'slide'; e.vx = (p.x + p.w / 2 < e.x + e.w / 2) ? 4 : -4; e.grace = 14; AUDIO.sfx('kick');
            if (fromTop(e)) this.stompBounce(inp);
          } else if (fromTop(e)) {
            e.st = 'shell'; e.vx = 0; e.tm = 480; this.stompBounce(inp); AUDIO.sfx('stomp');
          } else if (!(e.st === 'slide' && e.grace > 0)) this.hurt();
          break;
        case 'spit': case 'wave':
          if (p.star > 0 && e.t === 'spit') { this.kill(e, 'flip'); break; }
          this.hurt(); break;
        case 'efire': if (p.star > 0) e.dead = true; else this.hurt(); break;
        case 'crush':
          if (p.onGround && p.y + p.h <= e.y + 1) break;
          if (fromTop(e, 6)) break;
          p.x = (p.x + p.w / 2 < e.x + e.w / 2) ? e.x - p.w : e.x + e.w; p.vx = 0;
          if (e.st === 'fall' || e.st === 'land' || p.y + 4 > e.y) this.hurt();
          break;
        case 'item': this.pickItem(e); break;
        case 'rune':
          e.dead = true; this.runes[e.i] = true; AUDIO.sfx('rune'); this.text(e.x - 4, e.y - 6, e.ghost ? '◆' : 'RUNE!', '#ffd23f');
          for (let i = 0; i < 8; i++) this.parts.push({ k: 'spk', x: e.x + 7, y: e.y + 7, vx: Math.cos(i) * 2, vy: Math.sin(i) * 2, life: 20 });
          break;
        case 'check':
          if (!e.on) { e.on = true; this.checkpoint = { x: e.tx, y: e.ty }; AUDIO.sfx('check'); this.text(e.x - 14, e.y - 8, 'CHECKPOINT', '#7dff9a'); }
          break;
        case 'boss':
          if (e.dying) break;
          if (p.star > 0) { this.hitBoss(e, 2); break; }
          if (fromTop(e, 12)) { if (this.hitBoss(e, 4)) { p.vy = -6.5; p.inv = Math.max(p.inv, 12); } else p.vy = -4; }
          else if (e.inv < 30) this.hurt();
          break;
      }
    }
    if (p.spinHitBoss > 0) p.spinHitBoss--;
  }
  stompBounce(inp) {
    const p = this.player;
    p.vy = inp.jump ? -6.4 : -4; p.chain++;
    if (p.chain >= 8) { this.save.lives++; AUDIO.sfx('oneup'); this.text(p.x - 4, p.y - 10, '1UP', '#7dff9a'); }
    else if (p.chain > 1) { this.save.coins += p.chain - 1; this.coinsGot += p.chain - 1; this.text(p.x, p.y - 10, '+' + (p.chain - 1), '#ffd23f'); }
  }
  barHit(e) {
    const p = this.player;
    if (Math.abs(e.cx - p.x) > 120) return;
    for (let i = 0; i <= e.len; i++) {
      const bx = e.cx + Math.cos(e.ang) * i * 8, by = e.cy + Math.sin(e.ang) * i * 8;
      const nx = Math.max(p.x, Math.min(bx, p.x + p.w)), ny = Math.max(p.y, Math.min(by, p.y + p.h));
      if ((nx - bx) ** 2 + (ny - by) ** 2 < 16) { this.hurt(); return; }
    }
  }
  pickItem(e) {
    if (e.em > 8) return;
    e.dead = true;
    const p = this.player;
    switch (e.k) {
      case 'berry': if (p.power === 0) { this.setPower(1); AUDIO.sfx('power'); } else { this.addCoin(5); this.text(p.x, p.y - 8, '+5', '#ffd23f'); } break;
      case 'flower': this.setPower(2); AUDIO.sfx('power'); break;
      case 'feather': this.setPower(3); AUDIO.sfx('feather'); break;
      case 'star': p.star = 600; AUDIO.sfx('power'); AUDIO.play('star'); break;
      case 'life': this.save.lives++; AUDIO.sfx('oneup'); this.text(p.x - 4, p.y - 10, '1UP', '#7dff9a'); break;
      case 'shard': this.startClear('boss'); break;
    }
  }
  setPower(n) {
    const p = this.player, wasBig = p.h > 14, big = n > 0;
    p.power = n; p.grow = 30;
    if (big && !wasBig) { p.y -= 10; p.h = 24; } else if (!big && wasBig) { p.y += 10; p.h = 14; }
    this.puff(p.x + 6, p.y + p.h / 2, 6);
  }
  hurt() {
    const p = this.player;
    if (p.inv > 0 || p.star > 0 || this.clear || this.dead) return;
    if (p.shield > 0) { p.shield = 0; p.inv = 90; AUDIO.sfx('hurt'); this.text(p.x - 8, p.y - 10, 'SCARF!', '#9be7ff'); return; }
    if (p.power >= 2) { this.setPower(1); p.inv = 120; AUDIO.sfx('hurt'); }
    else if (p.power === 1) { this.setPower(0); p.inv = 120; AUDIO.sfx('hurt'); }
    else this.die();
  }
  die() {
    if (this.dead || this.clear) return;
    const p = this.player;
    this.dead = { t: 0 }; p.vx = 0; p.vy = -6; p.star = 0;
    if (p.h > 14) { p.y += 10; p.h = 14; }
    AUDIO.play('die');
    this.save.stats.deaths = (this.save.stats.deaths || 0) + 1;
  }
  updDead() {
    const p = this.player, d = this.dead; d.t++;
    if (d.t > 28) { p.vy += 0.3; p.y += p.vy; }
    if (d.t === 150 && this.hooks.onDeath) this.hooks.onDeath();
  }
  startClear(kind) {
    if (this.clear) return;
    const p = this.player;
    this.clear = { t: 0, kind, card: null }; if (kind === 'goal') { this.goalLit = 1; AUDIO.sfx('check'); }
    p.inv = 0; p.star = 0; p.fly = 0;
    AUDIO.play(kind === 'boss' ? 'world' : 'clear');
  }
  updClear() {
    const c = this.clear, p = this.player; c.t++;
    if (c.kind === 'goal') {
      p.vx = c.t > 40 && c.t < 120 ? 1.2 : 0; p.face = 1; p.anim++; p.phase += Math.abs(p.vx) * 0.25; if (c.t === 130) p.vy = -4.5;
      if (this.goalLit) this.goalLit++;
      this.gravity(p, 0.42, 5);
      p.prevB = p.y + p.h;
      if (this.moveX(p)) p.vx = 0;
      this.moveY(p, false);
      this.scarfTick();
    } else { p.vx = 0; this.gravity(p, 0.42, 5); p.prevB = p.y + p.h; this.moveY(p, false); if (!p.onGround) this.landPlats(p, p.prevB, false); }
    this.updCam();
    const end = c.kind === 'boss' ? 260 : 210;
    if (c.t >= end && !this.doneCalled) {
      this.doneCalled = true;
      if (this.hooks.onClear) this.hooks.onClear({ runes: this.runes.slice(), card: c.card, kind: c.kind, power: p.power, coins: this.coinsGot });
    }
  }
  updParts() {
    for (const q of this.parts) {
      q.life--;
      if (q.k === 'coin') { q.y += q.vy; q.vy += 0.4; }
      else if (q.k === 'deb') { q.x += q.vx; q.y += q.vy; q.vy += 0.3; }
      else if (q.k === 'spk' || q.k === 'puff') { q.x += q.vx; q.y += q.vy; }
      else if (q.k === 'dust') { q.x += q.vx; q.y += q.vy; q.vy *= 0.95; }
      else if (q.k === 'txt') q.y -= 0.5;
      else if (q.k === 'mag') { const p = this.player; q.x += (p.x + 2 - q.x) * 0.3; q.y += (p.y + 2 - q.y) * 0.3; }
    }
    this.parts = this.parts.filter(q => q.life > 0);
  }

  hud() {
    const p = this.player;
    return { lives: this.save.lives, coins: this.save.coins, runes: this.runes, prev: this.prev, pm: p.fly > 0 ? 1 : p.pm / P_FULL, power: p.power, star: p.star > 0, shield: p.shield > 0,
      boss: this.locked && this.boss && !this.boss.dead ? { name: BOSSES[this.def.boss].name, hp: this.boss.hp / this.boss.max } : null };
  }

  /* ── drawing (HD vector) ── */
  draw(ctx, VW, VH) {
    this.vw = VW;
    const S = ART.S, f = this.frame, tn = this.themeName, th = this.th;
    ctx.setTransform(S, 0, 0, S, 0, 0);
    const cam = this.cam;
    const p0 = this.player, maxY = Math.max(0, ROWS * TS - VH);
    const ty = Math.max(0, Math.min(maxY, p0.y + p0.h / 2 - VH * 0.52));
    if (this.camY == null) this.camY = ty; else this.camY += (ty - this.camY) * 0.12;
    if (!isFinite(this.camY)) this.camY = maxY;
    const camY = Math.max(0, Math.min(maxY, this.camY));
    const sh = this.shake > 0 ? (Math.random() - 0.5) * 3 : 0;
    ctx.save(); ctx.translate(0, -camY * 0.5); ART.drawBG(ctx, tn, cam, VW, ROWS * TS, f); ctx.restore();
    ctx.save(); ctx.translate(-cam + sh, -camY + sh * 0.5);
    const x0 = Math.max(0, Math.floor(cam / TS) - 2), x1 = Math.min(this.w - 1, Math.floor((cam + VW) / TS) + 2);
    const L = cam - 70, R = cam + VW + 70;
    for (const d of this.deco) if (d.layer === 0 && d.x > L && d.x < R) ART.stamp(ctx, ART.prop(d.k), d.x, d.y);
    // terrain + blocks
    const overs = [];
    const hz = ART.hazardCols(tn);
    for (let ty = 0; ty < ROWS; ty++) for (let tx = x0; tx <= x1; tx++) {
      const c = this.t[ty][tx];
      if (c === '.' || c === 'H' || c === 'N') continue;
      const X = tx * TS; let Y = ty * TS;
      if (isTerr(c)) {
        const up = this.tile(tx, ty - 1), dn = ty >= ROWS - 1 ? '#' : this.tile(tx, ty + 1);
        const lt = tx <= 0 ? '#' : this.tile(tx - 1, ty), rt = tx >= this.w - 1 ? '#' : this.tile(tx + 1, ty);
        const mask = (isTerr(up) && !isSlope(up) ? 0 : 1) | (isTerr(rt) ? 0 : 2) | (isTerr(dn) ? 0 : 4) | (isTerr(lt) ? 0 : 8);
        let depth = 0; if (!isSlope(c)) for (let k = 1; k <= 4; k++) { if (isTerr(this.tile(tx, ty - k))) depth++; else break; }
        const tt = ART.terrain(tn, c, isSlope(up) ? mask & ~1 : mask, depth, Math.floor(hash2(tx, ty) * 3));
        ART.stamp(ctx, tt.body, X, Y);
        if (tt.over) overs.push(tt.over, X, Y);
        continue;
      }
      const bk = this.bumps.get(tx + ',' + ty); if (bk) Y -= Math.sin((10 - bk) / 10 * Math.PI) * 5;
      if (c === 'C') { ACT.coin(ctx, X + 8, Y + 8, f); continue; }
      if (c === 'w') {
        const top = this.tile(tx, ty - 1) !== 'w';
        ctx.fillStyle = ART.rgba(hz[0], th.hazard === 'water' || th.hazard === 'icewater' ? 0.82 : 1); ctx.fillRect(X - 0.3, Y + (top ? 3 : 0), 16.6, top ? 13 : 16);
        if (top) {
          ctx.fillStyle = hz[1]; ctx.beginPath(); ctx.moveTo(X - 0.3, Y + 6);
          for (let u = 0; u <= 16; u += 2) ctx.lineTo(X + u, Y + 3 + Math.sin((X + u) * 0.25 + f * 0.08) * 1.2);
          ctx.lineTo(X + 16.3, Y + 6); ctx.closePath(); ctx.fill();
          if (th.hazard === 'lava') ART.glow(ctx, X + 8, Y + 4, 18, '#ff7a1f', 0.25);
          if ((tx * 7 + Math.floor(f / 40)) % 9 === 0) { ctx.fillStyle = ART.rgba(hz[1], 0.8); ART.blob(ctx, X + 8, Y + 9 - (f % 40) * 0.1, 1.4, 1.4); ctx.fill(); }
        }
        continue;
      }
      const key = (c === 'M' || c === 'W') ? '?' : (c === '$' || c === 'S' || c === 'L') ? 'B' : c;
      ART.stamp(ctx, ART.block(tn, key), X, Y);
      if (key === '?') ART.glow(ctx, X + 8, Y + 8, 14, '#ffd77a', 0.18 + 0.1 * Math.sin(f * 0.08 + tx));
    }
    for (let i = 0; i < overs.length; i += 3) ART.stamp(ctx, overs[i], overs[i + 1], overs[i + 2]);
    for (const d of this.deco) if (d.layer === 1 && d.x > L && d.x < R) { ART.stamp(ctx, ART.prop(d.k), d.x, d.y); if (d.k === 'glowshroom' || d.k === 'crystal' || d.k === 'candle') ART.glow(ctx, d.x, d.y - 6, 12, d.k === 'candle' ? '#ffb347' : d.k === 'crystal' ? '#7fe8ff' : '#7ff0e0', 0.4); }
    if (this.goalX != null) {
      let gy = 13; while (gy > 0 && isTerr(this.tile(this.goalX, gy - 1))) gy--;
      ACT.goal(ctx, this.goalX * TS, gy * TS, f, this.goalLit > 0, this.goalLit);
    }
    const P = this.player;
    for (const e of this.ents) {
      if (e.x + (e.w || 16) < L || e.x > R) { if (e.t !== 'bar') continue; }
      switch (e.t) {
        case 'plat': ACT.mover(ctx, e, tn, f); break;
        case 'spring': ACT.spring(ctx, e, tn, f); break;
        case 'check': ACT.checkpoint(ctx, e, f); break;
        case 'bar': ACT.firebar(ctx, e, f, tn); break;
      }
    }
    for (const e of this.ents) {
      if (e.x + (e.w || 16) < L || e.x > R) continue;
      switch (e.t) {
        case 'mud': case 'shell': case 'bat': case 'hop': case 'spit': ACT.enemy(ctx, e, f, th.enemy); break;
        case 'crush': ACT.crusher(ctx, e, f, tn, P.x); break;
        case 'item': if (e.em > 0) { ctx.save(); ctx.beginPath(); ctx.rect(e.x - 12, e.y - 40, 40, (e.by != null ? e.by : e.y + 16) - (e.y - 40)); ctx.clip(); ACT.item(ctx, e.k, e.x, e.y, f); ctx.restore(); } else ACT.item(ctx, e.k, e.x, e.y, f); break;
        case 'rune': ACT.rune(ctx, e.x + 7, e.y + 7, f, e.ghost); break;
        case 'boss': ACT.boss(ctx, e, f); break;
        case 'wave': ACT.wave(ctx, e, f); break;
        case 'corpse': {
          ctx.save();
          if (e.flat) { ctx.translate(e.x + e.w / 2, e.y + e.h); ctx.scale(1.3, 0.35); ctx.translate(-e.x - e.w / 2, -e.y - e.h); ctx.globalAlpha = Math.min(1, e.life / 15); }
          else { ctx.translate(e.x + e.w / 2, e.y + e.h / 2); ctx.rotate(Math.PI); ctx.translate(-e.x - e.w / 2, -e.y - e.h / 2); }
          ACT.enemy(ctx, { t: e.spr === 'mudr' ? 'mud' : e.spr === 'shell' ? 'shell' : e.spr, smart: e.spr === 'mudr', x: e.x, y: e.y, w: e.w, h: e.h, vx: 1, st: 'shell', tm: 999, onGround: true, mouth: 0, face: 1 }, f, th.enemy);
          ctx.restore(); break;
        }
      }
    }
    this.drawPlayer(ctx);
    for (const e of this.ents) if (e.t === 'pfire' || e.t === 'efire') ACT.fireball(ctx, e, f, e.t === 'efire', tn);
    for (const d of this.deco) if (d.layer === 2 && d.x > L && d.x < R) ART.stamp(ctx, ART.prop(d.k), d.x, d.y + 1);
    this.drawParts(ctx);
    ctx.restore();
    ART.drawAmbient(ctx, tn, cam, VW, VH, f);
    ART.vignette(ctx, VW, VH, th.dark);
  }

  drawPlayer(ctx) {
    const p = this.player, f = this.frame;
    if (!this.dead && p.inv > 0 && (f >> 2) % 2) return;
    if (this.th.dark) ART.glow(ctx, p.x + p.w / 2, p.y + p.h / 2, 60, '#ffe9b8', 0.16);
    if (p.onGround && !this.dead) { ctx.fillStyle = 'rgba(0,0,0,0.22)'; ART.blob(ctx, p.x + p.w / 2, p.y + p.h, 6.5, 1.5); ctx.fill(); }
    ACT.doran(ctx, {
      x: p.x + p.w / 2, y: p.y + p.h, big: p.h > 14, face: p.face, power: p.power, star: p.star > 0, t: f, onGround: p.onGround && !this.dead,
      vx: this.dead ? 0 : p.vx, vy: p.vy, phase: p.phase, sq: p.sq, spin: p.spin, fly: p.fly, dead: !!this.dead, blink: (f % 190) < 7,
      glide: p.power === 3 && !p.onGround && p.vy > 0 && p.vy <= 1.05, scarfObj: p,
    });
    if (p.shield > 0 && !this.dead) ART.glow(ctx, p.x + p.w / 2, p.y + p.h / 2, 18, '#9be7ff', 0.2 + 0.08 * Math.sin(f * 0.1));
    if (p.y < -4 && !this.dead && false) { ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.moveTo(p.x + 6, 2); ctx.lineTo(p.x + 2, 8); ctx.lineTo(p.x + 10, 8); ctx.fill(); }
  }

  drawParts(ctx) {
    const f = this.frame;
    for (const q of this.parts) {
      if (q.k === 'coin' || q.k === 'mag') ACT.coin(ctx, q.x + 5, q.y + 7, f * 3);
      else if (q.k === 'deb') { ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.life * 0.2); ctx.fillStyle = q.col; ctx.fillRect(-2.5, -2.5, 5, 5); ctx.restore(); }
      else if (q.k === 'spk') { ART.glow(ctx, q.x, q.y, 5, '#fff3b0', q.life / 20); }
      else if (q.k === 'puff' || q.k === 'dust') { const a = q.k === 'dust' ? q.life / 32 * 0.6 : q.life / 18; ctx.fillStyle = this.th.t.body === 'sandstone' ? `rgba(240,210,160,${a})` : `rgba(255,255,255,${a})`; ART.blob(ctx, q.x, q.y, (q.r || 3) + (32 - q.life) * 0.08, (q.r || 3) + (32 - q.life) * 0.08); ctx.fill(); }
      else if (q.k === 'txt') {
        ctx.font = 'bold 8px "Trebuchet MS", sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 2.2; ctx.strokeStyle = 'rgba(20,10,30,0.8)';
        ctx.strokeText(q.s, q.x + 6, q.y); ctx.fillStyle = q.col; ctx.fillText(q.s, q.x + 6, q.y);
      }
    }
  }
}
