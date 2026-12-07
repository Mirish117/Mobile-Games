'use strict';
/* Doran's Quest: the side-scrolling level engine (physics, blocks, power-ups, enemies, bosses, drawing). */
const TS = 16;
const SOLID = new Set(['#', '=', 'B', '?', 'M', 'W', 'S', 'L', '$', 'X', 'I', '^']);
const isSolid = (c) => SOLID.has(c);
const ENEMY = new Set(['mud', 'shell', 'bat', 'hop', 'spit', 'crush']);
const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
const P_FULL = 56;

class Run {
  constructor(id, save, hooks) {
    this.id = id; this.def = LEVELS[id]; this.save = save; this.hooks = hooks || {};
    this.themeName = this.def.theme; this.th = THEMES[this.themeName]; this.T = ART.tiles(this.themeName);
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
    this.runes = [false, false, false];
    this.prev = (save.runes[id] || [false, false, false]).slice();
    this.checkpoint = null; this.frame = 0; this.vw = 400; this.coinsGot = 0;
    this.arena = this.def.arena != null ? this.def.arena : null;
    this.startPower = save.power;
    this.reset(true);
  }

  reset(first) {
    this.t = this.base.map(r => r.slice());
    this.ents = []; this.parts = []; this.bumps = new Map(); this.multi = new Map();
    this.locked = false; this.boss = null; this.clear = null; this.dead = null; this.shake = 0; this.doneCalled = false;
    for (const s of this.spawns) { if (s.c === 'R' && this.runes[s.i]) continue; this.spawn(s); }
    const power = first ? this.startPower : (this.save.upg.acorn ? 1 : 0);
    const big = power > 0;
    const st = this.checkpoint || this.start;
    const p = this.player = {
      x: st.x * TS + 2, y: 0, w: 12, h: big ? 24 : 14, vx: 0, vy: 0, face: 1, onGround: false, power,
      inv: 0, star: 0, pm: 0, fly: 0, coyote: 0, jbuf: 0, usedDouble: false, spin: 0, spinHit: false, anim: 0, ride: null,
      shield: this.save.upg.scarf ? 1 : 0, chain: 0, flap: 0, grow: 0, prevB: 0, gt: '.',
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
    if (o.vx > 0) {
      const tx = Math.floor((o.x + o.w - 0.001) / TS);
      for (let ty = top; ty <= bot; ty++) { const c = this.tile(tx, ty); if (isSolid(c)) { o.x = tx * TS - o.w; return { tx, ty, c }; } }
    } else if (o.vx < 0) {
      const tx = Math.floor(o.x / TS);
      for (let ty = top; ty <= bot; ty++) { const c = this.tile(tx, ty); if (isSolid(c)) { o.x = (tx + 1) * TS; return { tx, ty, c }; } }
    }
    return null;
  }

  moveY(o, isPlayer) {
    const prevB = o.y + o.h, prevT = o.y;
    o.y += o.vy; o.onGround = false;
    const l = Math.floor(o.x / TS), r = Math.floor((o.x + o.w - 0.001) / TS);
    if (o.vy >= 0) {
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
    const run = inp.run, maxS = run ? 2.7 : 1.6;
    const dir = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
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
    }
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
    const hx = this.moveX(p);
    if (hx) { p.vx = 0; if (hx.c === '^') this.hurt(); }
    const hy = this.moveY(p, true);
    if (hy) this.bump(hy.tx, hy.ty, hy.c, 'p');
    if (!p.onGround) this.landPlats(p, p.prevB, true, inp);
    if (p.onGround && p.gt === '^') this.hurt();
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
        this.ents.push({ t: 'item', k, x: tx * TS, y: ty * TS, w: 16, h: 16, vx: 0, vy: 0, em: 32, ph: 0, act: true });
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
      if (!isSolid(c) && c !== '-' && !this.platUnder(e)) e.vx = -e.vx;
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
    this.clear = { t: 0, kind, card: kind === 'goal' ? ['berry', 'flower', 'star'][Math.floor(this.frame / 8) % 3] : null };
    p.inv = 0; p.star = 0; p.fly = 0;
    AUDIO.play(kind === 'boss' ? 'world' : 'clear');
  }
  updClear() {
    const c = this.clear, p = this.player; c.t++;
    if (c.kind === 'goal') {
      p.vx = c.t > 30 ? 1.2 : 0; p.face = 1; p.anim++;
      this.gravity(p, 0.42, 5);
      p.prevB = p.y + p.h;
      if (this.moveX(p)) p.vx = 0;
      this.moveY(p, false);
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

  /* ── drawing ── */
  draw(ctx, VW, VH) {
    this.vw = VW;
    const cam = Math.round(this.cam);
    const sh = this.shake > 0 ? Math.round((Math.random() - 0.5) * 4) : 0;
    this.drawBG(ctx, VW, VH, cam);
    ctx.save(); ctx.translate(-cam + sh, sh ? Math.round((Math.random() - 0.5) * 2) : 0);
    const T = this.T, f = this.frame;
    const x0 = Math.max(0, Math.floor(cam / TS) - 1), x1 = Math.min(this.w - 1, x0 + Math.ceil(VW / TS) + 2);
    const qf = T['?'][Math.floor(f / 10) % 4], cf = ART.coinFrames[[0, 0, 0, 1, 2, 1][Math.floor(f / 7) % 6]], lf = T['w'][Math.floor(f / 20) % 2];
    for (let ty = 0; ty < ROWS; ty++) for (let tx = x0; tx <= x1; tx++) {
      const c = this.t[ty][tx];
      if (c === '.' || c === 'H' || c === 'N') continue;
      let img, x = tx * TS, y = ty * TS;
      const bk = this.bumps.get(tx + ',' + ty); if (bk) y -= Math.round(Math.sin((10 - bk) / 10 * Math.PI) * 6);
      if (c === 'C') { ctx.drawImage(cf, x + 3, y + 1); continue; }
      if (c === '#') { const a = this.tile(tx, ty - 1); img = (a === '#' || a === 'I') ? T['#'] : T['#top']; }
      else if (c === 'w') img = this.tile(tx, ty - 1) === 'w' ? T['wb'] : lf;
      else if (c === '?' || c === 'M' || c === 'W') img = qf;
      else img = T[c];
      if (img) ctx.drawImage(img, x, y);
    }
    if (this.goalX != null) this.drawGoal(ctx);
    for (const e of this.ents) if (e.t === 'plat' || e.t === 'spring' || e.t === 'check' || e.t === 'bar') this.drawEnt(ctx, e);
    for (const e of this.ents) if (!(e.t === 'plat' || e.t === 'spring' || e.t === 'check' || e.t === 'bar' || e.t === 'pfire' || e.t === 'efire')) this.drawEnt(ctx, e);
    this.drawPlayer(ctx);
    for (const e of this.ents) if (e.t === 'pfire' || e.t === 'efire') this.drawEnt(ctx, e);
    this.drawParts(ctx);
    ctx.restore();
    if (this.th.snow || this.themeName === 'night') this.drawSnow(ctx, VW, VH, cam);
  }

  drawBG(ctx, VW, VH, cam) {
    const th = this.th, f = this.frame;
    if (!this._grad || this._gh !== VH) { this._grad = ctx.createLinearGradient(0, 0, 0, VH); this._grad.addColorStop(0, th.sky[0]); this._grad.addColorStop(1, th.sky[1]); this._gh = VH; }
    ctx.fillStyle = this._grad; ctx.fillRect(0, 0, VW, VH);
    const layer = (fac, col, base, fn) => {
      ctx.fillStyle = col; const off = cam * fac;
      for (let x = 0; x < VW; x += 2) { const h = fn(x + off); ctx.fillRect(x, base - h, 2, VH - base + h); }
    };
    const clouds = (fac, n, col, yb) => {
      ctx.fillStyle = col;
      for (let i = 0; i < n; i++) {
        const span = VW + 140, cx = Math.round(((i * 197 - cam * fac - f * 0.05 * (i % 3 + 1)) % span + span) % span - 70), cy = yb + (i * 37) % 50;
        ctx.beginPath();
        ctx.moveTo(cx + 10, cy); ctx.arc(cx, cy, 10, 0, 7);
        ctx.moveTo(cx + 24, cy - 5); ctx.arc(cx + 12, cy - 5, 12, 0, 7);
        ctx.moveTo(cx + 35, cy); ctx.arc(cx + 26, cy, 9, 0, 7);
        ctx.rect(cx, cy, 26, 9); ctx.fill('nonzero');
      }
    };
    switch (th.bg) {
      case 'hills':
        if (th.clouds) clouds(0.1, 6, 'rgba(255,255,255,0.9)', 26);
        layer(0.15, th.far, 170, x => 34 + Math.sin(x * 0.012) * 22 + Math.sin(x * 0.031) * 8);
        layer(0.35, th.near, 196, x => 20 + Math.abs(Math.sin(x * 0.02)) * 26);
        break;
      case 'cloudsea':
        clouds(0.08, 7, 'rgba(255,255,255,0.75)', 20);
        layer(0.2, th.near, 200, x => 18 + Math.abs(Math.sin(x * 0.03)) * 14 + Math.abs(Math.sin(x * 0.071)) * 8);
        layer(0.4, th.far, 222, x => 10 + Math.abs(Math.sin(x * 0.045)) * 12);
        break;
      case 'cave': case 'crystal':
        layer(0.2, th.far, 240, x => 120 + Math.sin(x * 0.02) * 30 + ((x * 7) % 23));
        ctx.fillStyle = th.near;
        for (let x = 0; x < VW; x += 2) { const xx = x + cam * 0.35; const h = 26 + Math.abs(Math.sin(xx * 0.05)) * 30 * (Math.sin(xx * 0.013) > 0 ? 1 : 0.3); ctx.fillRect(x, 0, 2, h); }
        if (th.bg === 'crystal') { for (let i = 0; i < 10; i++) { const x = ((i * 151 - cam * 0.3) % (VW + 60) + VW + 60) % (VW + 60) - 30, y = 150 + (i * 29) % 60; ctx.fillStyle = i % 2 ? '#5fb7ff' : '#9fe2ff'; ctx.globalAlpha = 0.35 + 0.15 * Math.sin(f * 0.05 + i); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 6, y - 24); ctx.lineTo(x + 12, y); ctx.fill(); } ctx.globalAlpha = 1; }
        break;
      case 'dunes':
        ctx.fillStyle = '#fff6d8'; ctx.beginPath(); ctx.arc(VW * 0.78, 52, 22, 0, 7); ctx.fill();
        layer(0.12, th.far, 180, x => 26 + Math.sin(x * 0.01) * 18 + Math.sin(x * 0.027) * 6);
        layer(0.3, th.near, 204, x => 16 + Math.sin(x * 0.018 + 1) * 14);
        break;
      case 'mesas':
        ctx.fillStyle = '#fff0c0'; ctx.beginPath(); ctx.arc(VW * 0.25, 120, 30, 0, 7); ctx.fill();
        if (th.clouds) clouds(0.06, 4, 'rgba(255,220,200,0.6)', 30);
        layer(0.15, th.far, 210, x => { const k = Math.floor(x / 90); return (k % 3 === 0) ? 70 : (k % 3 === 1 ? 40 : 20); });
        layer(0.35, th.near, 232, x => 18 + Math.abs(Math.sin(x * 0.02)) * 12);
        break;
      case 'peaks':
        if (th.clouds) clouds(0.08, 5, 'rgba(255,255,255,0.8)', 24);
        layer(0.12, th.far, 200, x => { const m = (x % 160) / 160; return 90 * (1 - Math.abs(m - 0.5) * 2) + 10; });
        layer(0.3, th.near, 220, x => { const m = (x % 110) / 110; return 50 * (1 - Math.abs(m - 0.5) * 2) + 10; });
        break;
      case 'aurora':
        for (let i = 0; i < 40; i++) { ctx.fillStyle = i % 5 ? '#ffffff' : '#ffe9a8'; ctx.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(f * 0.03 + i)); ctx.fillRect(((i * 97 - cam * 0.05) % VW + VW) % VW, (i * 53) % 150, 1, 1); }
        ctx.globalAlpha = 0.18;
        for (let k = 0; k < 3; k++) { ctx.fillStyle = ['#38ffb0', '#58b7ff', '#c77dff'][k]; for (let x = 0; x < VW; x += 3) { const y = 40 + k * 18 + Math.sin((x + cam * 0.1) * 0.02 + f * 0.01 + k) * 14; ctx.fillRect(x, y, 3, 26); } }
        ctx.globalAlpha = 1;
        layer(0.15, th.far, 230, x => 30 + Math.abs(Math.sin(x * 0.015)) * 40);
        break;
      case 'castle': {
        ctx.fillStyle = th.far; const off = Math.floor(cam * 0.3);
        for (let y = 0; y < VH; y += 12) for (let x = -((off + (y / 12 % 2) * 12) % 24); x < VW; x += 24) ctx.fillRect(x + 1, y + 1, 22, 10);
        ctx.fillStyle = th.near;
        for (let i = 0; i < 6; i++) { const x = ((i * 120 - cam * 0.5) % (VW + 120) + VW + 120) % (VW + 120) - 60; ctx.fillRect(x, 40, 24, 200); ctx.fillStyle = '#ffb347'; ctx.globalAlpha = 0.5 + 0.3 * Math.sin(f * 0.2 + i); ctx.fillRect(x + 9, 90, 6, 8); ctx.globalAlpha = 1; ctx.fillStyle = th.near; }
        const g = ctx.createLinearGradient(0, VH - 60, 0, VH); g.addColorStop(0, 'rgba(255,90,30,0)'); g.addColorStop(1, 'rgba(255,90,30,0.35)'); ctx.fillStyle = g; ctx.fillRect(0, VH - 60, VW, 60);
        break;
      }
    }
  }
  drawSnow(ctx, VW, VH, cam) {
    ctx.fillStyle = this.themeName === 'night' ? 'rgba(200,220,255,0.5)' : 'rgba(255,255,255,0.85)';
    const f = this.frame;
    for (let i = 0; i < 40; i++) {
      const x = ((i * 73 + f * 0.3 * (1 + i % 3) - cam * 0.6 + Math.sin(f * 0.02 + i) * 10) % VW + VW) % VW;
      const y = ((i * 41 + f * (0.4 + (i % 4) * 0.2)) % VH);
      ctx.fillRect(x, y, i % 3 ? 1 : 2, i % 3 ? 1 : 2);
    }
  }
  drawGoal(ctx) {
    const x = this.goalX * TS, f = this.frame;
    let gy = 13; while (gy > 0 && isSolid(this.tile(this.goalX, gy - 1))) gy--;
    const baseY = gy * TS;
    ctx.fillStyle = '#2b2b3a'; ctx.fillRect(x - 6, baseY - 150, 36, 150);
    ctx.fillStyle = '#ffffff'; for (let y = baseY - 150; y < baseY; y += 12) ctx.fillRect(x - 6, y, 36, 2);
    ctx.fillStyle = '#ffd23f'; ctx.fillRect(x + 5, baseY - 150, 4, 150);
    // roulette box
    const bx = x - 4, by = baseY - 186;
    ctx.fillStyle = '#1b1426'; ctx.fillRect(bx, by, 24, 24); ctx.fillStyle = '#ffffff'; ctx.fillRect(bx + 1, by + 1, 22, 22); ctx.fillStyle = '#1b1426'; ctx.fillRect(bx + 2, by + 2, 20, 20);
    const card = this.clear ? this.clear.card : ['berry', 'flower', 'star'][Math.floor(f / 8) % 3];
    if (card) ctx.drawImage(ART.item(card), bx + 4, by + 4);
    if (this.clear && this.clear.kind === 'goal' && this.clear.t < 60) { ctx.globalAlpha = 1 - this.clear.t / 60; ctx.fillStyle = '#fff'; ctx.fillRect(bx - 4, by - 4, 32, 32); ctx.globalAlpha = 1; }
  }

  drawEnt(ctx, e) {
    const f = this.frame, p = this.player;
    const X = Math.round(e.x), Y = Math.round(e.y);
    switch (e.t) {
      case 'mud': ctx.drawImage(ART.enemy(e.smart ? 'mudr' : 'mud', (f >> 3) % 2 ? 'a' : 'b')[e.vx > 0 ? 'r' : 'l'], X - 1, Y - 2); break;
      case 'shell': {
        if (e.st === 'walk') ctx.drawImage(ART.enemy('shell', (f >> 3) % 2 ? 'a' : 'b')[e.vx > 0 ? 'r' : 'l'], X - 1, Y - 2);
        else { const shk = e.st === 'shell' && e.tm < 90 ? ((f >> 1) % 2 ? 1 : -1) : 0; ctx.drawImage(ART.enemy('shell', 'shell')[e.st === 'slide' && (f >> 2) % 2 ? 'l' : 'r'], X - 1 + shk, Y - 2); }
        break;
      }
      case 'bat': ctx.drawImage(ART.enemy('bat', (f >> 3) % 2 ? 'a' : 'b')[e.vx > 0 ? 'r' : 'l'], X - 1, Y - 1); break;
      case 'hop': ctx.drawImage(ART.enemy('hop', e.onGround ? 'a' : 'b')[e.vx > 0 ? 'r' : 'l'], X - 1, Y - 2); break;
      case 'spit': ctx.drawImage(ART.enemy('spit', e.mouth > 0 ? 'b' : 'a')[e.face > 0 ? 'r' : 'l'], X - 1, Y); break;
      case 'crush': {
        const th = this.th;
        ctx.fillStyle = '#2a2530'; ctx.fillRect(X - 1, Y - 1, 32, 32);
        ctx.fillStyle = this.themeName === 'icecave' || th.snow ? '#a9d6f5' : th.stone; ctx.fillRect(X, Y, 30, 30);
        ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(X, Y, 30, 2); ctx.fillRect(X, Y, 2, 30);
        ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(X, Y + 28, 30, 2); ctx.fillRect(X + 28, Y, 2, 30);
        const look = p.x + p.w / 2 < e.x + 15 ? -2 : 2, angry = e.st !== 'wait';
        ctx.fillStyle = '#fff'; ctx.fillRect(X + 5, Y + 8, 8, 7); ctx.fillRect(X + 17, Y + 8, 8, 7);
        ctx.fillStyle = '#1b1426'; ctx.fillRect(X + 8 + look, Y + 10, 3, 4); ctx.fillRect(X + 20 + look, Y + 10, 3, 4);
        ctx.fillRect(X + 4, Y + (angry ? 6 : 5), 10, 2); ctx.fillRect(X + 16, Y + (angry ? 6 : 5), 10, 2);
        ctx.fillRect(X + 6, Y + 19, 18, 6); ctx.fillStyle = '#fff'; for (let i = 0; i < 4; i++) ctx.fillRect(X + 7 + i * 4, Y + 19, 3, 3);
        break;
      }
      case 'bar': {
        for (let i = 0; i <= e.len; i++) {
          const bx = e.cx + Math.cos(e.ang) * i * 8, by = e.cy + Math.sin(e.ang) * i * 8;
          ctx.fillStyle = '#ff5a1f'; ctx.beginPath(); ctx.arc(bx, by, 4, 0, 7); ctx.fill();
          ctx.fillStyle = (f >> 2) % 2 ? '#ffe066' : '#ffb347'; ctx.beginPath(); ctx.arc(bx, by, 2, 0, 7); ctx.fill();
        }
        break;
      }
      case 'plat': {
        const T = this.T;
        for (let i = 0; i < e.w; i += 16) ctx.drawImage(T['-'], X + i, Y);
        if (e.k === 'fall') { ctx.fillStyle = e.tm >= 0 ? '#ff5a1f' : '#ffb347'; ctx.fillRect(X + 22, Y + 2, 4, 3); }
        if (e.k === 'h' || e.k === 'v') { ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(X + 4, Y + 6, 40, 2); }
        break;
      }
      case 'spring': {
        const sq = e.sq > 0 ? 5 : 0;
        ctx.fillStyle = '#3a3a4a'; ctx.fillRect(X + 1, Y + 13, 14, 3);
        ctx.fillStyle = '#9aa3b8'; for (let i = 0; i < 3; i++) ctx.fillRect(X + 3, Y + 7 + sq * 0.6 + i * (2 - sq * 0.12) * 2, 10, 2);
        ctx.fillStyle = '#e63946'; ctx.fillRect(X, Y + 5 + sq, 16, 4); ctx.fillStyle = '#ff8fa0'; ctx.fillRect(X, Y + 5 + sq, 16, 1);
        break;
      }
      case 'check': {
        ctx.fillStyle = '#5a5f70'; ctx.fillRect(X + 4, Y, 2, 32); ctx.fillStyle = '#3a3a4a'; ctx.fillRect(X + 1, Y + 29, 8, 3);
        ctx.fillStyle = e.on ? '#3fdc6a' : '#9aa3b8'; const wv = Math.sin(f * 0.15) * 1.5;
        ctx.beginPath(); ctx.moveTo(X + 6, Y + 1); ctx.lineTo(X + 18, Y + 5 + wv); ctx.lineTo(X + 6, Y + 10); ctx.fill();
        if (e.on) { ctx.fillStyle = '#fff'; ctx.fillRect(X + 9, Y + 4, 2, 2); }
        break;
      }
      case 'rune': { const fr = ART.runeFrames[Math.floor(f / 7) % 4]; if (e.ghost) ctx.globalAlpha = 0.45; ctx.drawImage(fr, X - 2, Y - 2 + Math.round(Math.sin(f * 0.08) * 1.5)); ctx.globalAlpha = 1; break; }
      case 'item': {
        const img = ART.item(e.k);
        if (e.em > 0) { const vis = Math.min(16, 32 - e.em) / 2 + 8; const h = Math.min(16, Math.max(1, (32 - e.em) / 2)); ctx.drawImage(img, 0, 0, 16, h, X, Y, 16, h); void vis; }
        else { if (e.k === 'star' || e.k === 'shard') { ctx.globalAlpha = 0.75 + 0.25 * Math.sin(f * 0.3); } ctx.drawImage(img, X, Y); ctx.globalAlpha = 1; }
        if (e.k === 'shard') { ctx.strokeStyle = 'rgba(255,230,120,0.6)'; ctx.beginPath(); ctx.arc(X + 8, Y + 8, 12 + Math.sin(f * 0.1) * 3, 0, 7); ctx.stroke(); }
        break;
      }
      case 'pfire': case 'efire': {
        const hot = e.t === 'pfire';
        ctx.fillStyle = hot ? '#ff7b00' : '#d7263d'; ctx.beginPath(); ctx.arc(X + 4, Y + 4, 4, 0, 7); ctx.fill();
        ctx.fillStyle = hot ? '#ffe066' : '#ffb3c1'; const a = f * 0.5; ctx.fillRect(X + 3 + Math.cos(a) * 1.5, Y + 3 + Math.sin(a) * 1.5, 3, 3);
        break;
      }
      case 'wave': ctx.fillStyle = 'rgba(160,120,80,0.9)'; ctx.beginPath(); ctx.moveTo(X, Y + 10); ctx.lineTo(X + 5, Y + 2 + Math.sin(f) * 2); ctx.lineTo(X + 10, Y + 10); ctx.fill(); break;
      case 'corpse': {
        const img = ART.enemy(e.spr, e.fr)['r'];
        if (e.flat) ctx.drawImage(img, X - 1, Y - 2);
        else { ctx.save(); ctx.translate(X - 1, Y + 14); ctx.scale(1, -1); ctx.drawImage(img, 0, 0); ctx.restore(); }
        break;
      }
      case 'boss': this.drawBoss(ctx, e); break;
    }
  }
  drawBoss(ctx, e) {
    const B = BOSSES[e.kind], f = this.frame;
    if (e.inv > 0 && (f >> 2) % 2) return;
    const X = Math.round(e.x), Y = Math.round(e.y), fc = e.face;
    const dy = e.dying ? Math.sin(f) * 2 : 0;
    ctx.save(); ctx.translate(X + 16, Y + 15 + dy); if (fc < 0) ctx.scale(-1, 1);
    // body
    ctx.fillStyle = '#1b1426'; ctx.beginPath(); ctx.ellipse(0, 2, 17, 14, 0, 0, 7); ctx.fill();
    ctx.fillStyle = B.color; ctx.beginPath(); ctx.ellipse(0, 2, 16, 13, 0, 0, 7); ctx.fill();
    ctx.fillStyle = B.belly; ctx.beginPath(); ctx.ellipse(2, 6, 10, 8, 0, 0, 7); ctx.fill();
    ctx.fillStyle = B.dark; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(-10 + i * 4, -6 + (i % 2) * 3, 2, 0, 7); ctx.fill(); }
    // eyes
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(5, -8, 4, 0, 7); ctx.arc(12, -6, 3.5, 0, 7); ctx.fill();
    ctx.fillStyle = e.inv > 0 ? '#ff2a2a' : '#1b1426'; ctx.fillRect(6, -9, 2, 3); ctx.fillRect(12, -7, 2, 3);
    ctx.fillStyle = '#1b1426'; ctx.fillRect(1, -13, 8, 2); ctx.fillRect(10, -11, 5, 2);
    // mouth
    ctx.fillStyle = '#4a0f14'; ctx.fillRect(4, 1, 12, 4); ctx.fillStyle = '#fff'; ctx.fillRect(5, 1, 2, 2); ctx.fillRect(9, 1, 2, 2); ctx.fillRect(13, 1, 2, 2);
    if (e.kind === 1) { // tusks + flames
      ctx.fillStyle = '#fff6d6'; ctx.beginPath(); ctx.moveTo(14, 3); ctx.lineTo(20, -4); ctx.lineTo(16, 4); ctx.fill();
      for (let i = 0; i < 3; i++) { ctx.fillStyle = (f >> 2) % 2 ? '#ffb347' : '#ff5a1f'; ctx.beginPath(); ctx.moveTo(-12 + i * 6, -10); ctx.lineTo(-9 + i * 6, -19 - ((f + i * 3) % 6)); ctx.lineTo(-6 + i * 6, -10); ctx.fill(); }
    }
    if (e.kind === 2) { // crown + cape
      ctx.fillStyle = '#ffd23f'; ctx.fillRect(-2, -16, 14, 4); for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-2 + i * 5, -16); ctx.lineTo(0 + i * 5, -22); ctx.lineTo(2 + i * 5, -16); ctx.fill(); }
      ctx.fillStyle = '#e63946'; ctx.fillRect(3, -15, 2, 2);
      ctx.fillStyle = '#2e1b4f'; ctx.beginPath(); ctx.moveTo(-14, -6); ctx.lineTo(-22, 14 + Math.sin(f * 0.15) * 3); ctx.lineTo(-8, 12); ctx.fill();
    }
    if (e.kind === 0) { ctx.fillStyle = '#4f7a2a'; ctx.beginPath(); ctx.arc(-6, -11, 3, 0, 7); ctx.arc(0, -13, 3, 0, 7); ctx.fill(); }
    // feet
    if (e.kind !== 2 || e.st === 'ground') { ctx.fillStyle = B.dark; ctx.fillRect(-12, 12, 8, 4); ctx.fillRect(4, 12, 8, 4); }
    ctx.restore();
  }

  drawPlayer(ctx) {
    const p = this.player, f = this.frame;
    if (!this.dead && p.inv > 0 && (f >> 2) % 2) return;
    let big = p.h > 14;
    if (p.grow > 0 && (p.grow >> 2) % 2 && !this.dead) { /* growth flicker */ ctx.globalAlpha = 0.6; }
    let fr = 'stand';
    if (this.dead) fr = 'jump';
    else if (!p.onGround) fr = 'jump';
    else if (Math.abs(p.vx) > 0.15) fr = (Math.floor(p.anim / (Math.abs(p.vx) > 2 ? 4 : 7)) % 2) ? 'walk' : 'stand';
    const si = p.star > 0 ? (f >> 2) % 4 : -1;
    const face = p.spin > 0 ? (((p.spin >> 2) % 2) ? -p.face : p.face) : p.face;
    const spr = ART.doran(big, fr, p.power, si)[face > 0 ? 'r' : 'l'];
    const dx = Math.round(p.x - 2), dy = Math.round(p.y + p.h - spr.height);
    if (p.power === 3 && !this.dead) {
      const sx = dx + (face > 0 ? 4 : 11), sy = dy + (big ? 11 : 9), back = -face;
      const glide = !p.onGround && p.vy > 0 && p.vy <= 1.05;
      const len = big ? 13 : 9, spread = glide || p.fly > 0 ? 10 + Math.sin(f * 0.5) * 2 : 3 + Math.min(4, Math.abs(p.vx) * 1.5);
      ctx.fillStyle = '#3d2470'; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + back * spread, sy + len); ctx.lineTo(sx + back * (spread - 6), sy + len + 2); ctx.lineTo(sx + back * 1, sy + 3); ctx.fill();
      ctx.fillStyle = '#9b7ae0'; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + back * (spread - 2), sy + len - 2); ctx.lineTo(sx + back * 1, sy + 3); ctx.fill();
    }
    ctx.drawImage(spr, dx, dy);
    ctx.globalAlpha = 1;
    if (p.spin > 0) { ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p.x + p.w / 2, p.y + p.h - 7, 13, (18 - p.spin) * 0.7, (18 - p.spin) * 0.7 + 2.5); ctx.stroke(); ctx.lineWidth = 1; }
    if (p.shield > 0 && !this.dead) { ctx.fillStyle = 'rgba(155,231,255,' + (0.25 + 0.15 * Math.sin(f * 0.1)) + ')'; ctx.fillRect(dx + 3, dy + (big ? 10 : 8), 10, 2); }
    if (p.y < -4 && !this.dead) { ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.moveTo(p.x + 6, 2); ctx.lineTo(p.x + 2, 8); ctx.lineTo(p.x + 10, 8); ctx.fill(); }
  }

  drawParts(ctx) {
    const f = this.frame;
    for (const q of this.parts) {
      if (q.k === 'coin' || q.k === 'mag') ctx.drawImage(ART.coinFrames[Math.floor(f / 3) % 4], Math.round(q.x), Math.round(q.y));
      else if (q.k === 'deb') { ctx.fillStyle = q.col; ctx.fillRect(Math.round(q.x), Math.round(q.y), 5, 5); ctx.fillStyle = '#1b1426'; ctx.fillRect(Math.round(q.x) + 4, Math.round(q.y), 1, 5); }
      else if (q.k === 'spk') { ctx.fillStyle = (q.life >> 1) % 2 ? '#ffffff' : '#ffe066'; ctx.fillRect(Math.round(q.x), Math.round(q.y), 2, 2); }
      else if (q.k === 'puff') { ctx.fillStyle = 'rgba(255,255,255,' + (q.life / 18) + ')'; ctx.beginPath(); ctx.arc(q.x, q.y, 3 + (18 - q.life) * 0.2, 0, 7); ctx.fill(); }
      else if (q.k === 'txt') {
        ctx.font = 'bold 8px monospace'; ctx.textAlign = 'center';
        ctx.fillStyle = '#1b1426'; ctx.fillText(q.s, Math.round(q.x) + 7, Math.round(q.y) + 1);
        ctx.fillStyle = q.col; ctx.fillText(q.s, Math.round(q.x) + 6, Math.round(q.y));
      }
    }
  }
}
