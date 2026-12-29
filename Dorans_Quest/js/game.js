'use strict';
/* Doran's Quest: side-scrolling engine. Sword combat, dash, hearts, enemies and bosses drawn with the Doran art sheets. */
const TS = 16;
const SOLID = new Set(['#', '=', 'B', '?', 'M', 'W', 'S', 'L', '$', 'X', 'I', '^', 'O', '>', '<', '%']); // '>' '<' conveyors, '%' closed shutter
const isSolid = (c) => SOLID.has(c);
const isSlope = (c) => c === '/' || c === '\\';
const isTerr = (c) => c === '#' || c === 'I' || c === '/' || c === '\\';
const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
const WALK_SP = 1.3, RUN_SP = 2.1; // Doran's walk and sprint speeds

/* enemy roster: which foe each level letter becomes in worlds 1-3 */
// one entry per world (1-10); worlds 4+ reuse the bestiary, recoloured by the world's foeTint
const FOE_SET = { e: ['goblin', 'skeleton', 'skeleton', 'skeleton'], q: ['bandit', 'knight', 'knight', 'knight'], k: ['boar', 'orc', 'golem', 'golem'], b: ['wraith', 'wraith', 'wraith', 'wraith'], h: ['wolf', 'wolf', 'spider', 'wolf'], t: ['archer', 'cultist', 'cultist', 'archer'] };
const FOES = {
  goblin: { hp: 2, w: 12, h: 18, sp: 0.55, ai: 'melee', sc: 1.0, coins: 1 },
  skeleton: { hp: 2, w: 12, h: 22, sp: 0.5, ai: 'melee', sc: 1.15, coins: 1 },
  bandit: { hp: 2, w: 12, h: 22, sp: 0.95, ai: 'melee', sc: 1.12, coins: 2 },
  knight: { hp: 4, w: 14, h: 24, sp: 0.42, ai: 'melee', sc: 1.22, shield: true, coins: 3 },
  orc: { hp: 4, w: 18, h: 25, sp: 0.4, ai: 'melee', sc: 1.45, coins: 3 },
  golem: { hp: 6, w: 22, h: 28, sp: 0.32, ai: 'melee', sc: 1.7, coins: 5 },
  boar: { hp: 3, w: 22, h: 13, sp: 0.5, ai: 'charger', sc: 1.15, coins: 2 },
  wolf: { hp: 2, w: 22, h: 12, sp: 0.7, ai: 'leaper', sc: 1.25, coins: 2 },
  spider: { hp: 1, w: 18, h: 11, sp: 0.6, ai: 'leaper', sc: 1.15, coins: 1 },
  wraith: { hp: 2, w: 14, h: 18, sp: 0.6, ai: 'flyer', sc: 1.15, coins: 2 },
  archer: { hp: 1, w: 12, h: 17, sp: 0, ai: 'shooter', sc: 1.05, shot: 'arrow', coins: 1 },
  cultist: { hp: 2, w: 12, h: 22, sp: 0, ai: 'shooter', sc: 1.12, shot: 'orb', coins: 2 },
};
const FOE_FACE = { wolf: -1, boar: -1, spider: 1 }; // sprites drawn facing left get -1
/* blade styles (bought at the Merchant's Camp) and Arcane Blade level colours */
const BLADE_FX = {
  steel: { col: '#eef3ff', glow: '#b9c8ff' },
  fire:  { col: '#ffa040', glow: '#ff4a12' },
  ice:   { col: '#c8f6ff', glow: '#4fc8ff' },
  wind:  { col: '#d2ffe0', glow: '#3fe08a' },
  stone: { col: '#e0c08e', glow: '#a07a4a' },
};
const ARC_COL = ['#4fc3ff', '#c06bff', '#ffc93a']; // Arcane I blue, II violet, III gold
/* sword combo: len = total frames, act0..act1 = frames the blade hurts, cancel = from this frame on a jump, dash or the next
   hit can interrupt the swing; box = [reach, extra height] (generous on purpose); dmg = bonus damage; lunge = step forward */
/* one mini-boss per world: a giant version of a world enemy */
const MINI_BOSS = [{ kind: 'boar', name: 'Thornback Boar' }, { kind: 'golem', name: 'Ruin Golem' }, { kind: 'knight', name: 'Iron Captain' }, { kind: 'golem', name: 'Frost Golem' }];
const PLAYER_ATTACKS = [
  { len: 20, act0: 16, act1: 8, cancel: 7, box: [36, 14], dmg: 0, lunge: 0, arc: 1 },
  { len: 18, act0: 15, act1: 8, cancel: 6, box: [36, 14], dmg: 0, lunge: 0.9, arc: -1 },
  { len: 26, act0: 18, act1: 9, cancel: 6, box: [44, 18], dmg: 1, lunge: 2.2, arc: 1, heavy: true },
];
/* player state hooks (enter/exit), see Run.setPS */
const PSTATES = {
  idle: {}, run: {}, fall: {}, glide: {}, climb: { enter(p) { p.atk = 0; p.vx = 0; p.vy = 0; } },
  jump: { enter(p) { p.sqx = 0.82; p.sqy = 1.2; } },
  attack: { enter(p) { p.sqx = 1.08; p.sqy = 0.95; } },
  dash: {
    enter(p) { p.dash = 13; p.dashCd = this.save.upg.dash ? 26 : 46; p.atk = 0; p.combo = 0; p.sqx = 1.32; p.sqy = 0.8; this.dust(p.x + p.w / 2, p.y + p.h, 4); EVENTS.emit('PlayerDashed', { x: p.x, y: p.y }); },
    exit(p) { p.sqx = 0.9; p.sqy = 1.08; },
  },
  hurt: { enter(p) { p.atk = 0; p.combo = 0; p.sqx = 0.8; p.sqy = 1.18; } },
};
const RIM = { forest: '#bcd6ff', grove: '#b8ffd8', ruins: '#ffd2a0', halls: '#b0c8ff', castle: '#ffc0a8', crypt: '#d8b8ff', glacier: '#dff6ff', glacierdeep: '#bfe6ff' };
const hexRGB = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
const DECO = {
  forest: { small: ['bush', 'fern', 'blueflower', 'daisy', 'mushroom2', 'lavender', 'grass', 'redflowers', 'rocks'], big: ['mossrock', 'stump', 'pinkbush'] },
  grove: { small: ['fern', 'mushroom2', 'rocks', 'grass', 'mushroom2'], big: ['mossrock', 'stump'] },
  ruins: { small: ['grass', 'rocks', 'redflowers', 'fern', 'pots'], big: ['pillar', 'rubble', 'mossrock'] },
  halls: { small: ['rocks', 'pots', 'sack'], big: ['pillar', 'rubble', 'brazier'] },
  castle: { small: ['rocks', 'pots', 'grass'], big: ['brazier', 'banner2', 'rubble'] },
  crypt: { small: ['rocks', 'pots'], big: ['brazier', 'pillar'] },
  glacier: { small: ['rocks', 'rocks', 'icecrystal'], big: ['icecrystal', 'icelantern', 'snowbanner'] },
  glacierdeep: { small: ['rocks', 'icecrystal'], big: ['icecrystal', 'icelantern'] },
};
const PROP_H = { icecrystal: 18, icelantern: 22, snowbanner: 30, bush: 12, pinkbush: 15, fern: 13, blueflower: 10, daisy: 9, mushroom2: 10, mushroom: 14, lavender: 11, grass: 8, redflowers: 9, rocks: 7, mossrock: 20, stump: 13, pillar: 34, rubble: 18, pots: 9, sack: 10, brazier: 26, banner2: 32, lamp: 46, lamp2: 44, sign: 30, tent: 40, arch: 52, cart: 18, barrel2: 14, crate2: 14 };
const DECO_MAP = { house: 'tent', palm: 'pillar', tree: 'mossrock' };

class Run {
  constructor(id, save, hooks) {
    this.id = id; this.def = LEVELS[id]; this.save = save; this.hooks = hooks || {};
    this.blade = save.blade && save.blades && save.blades[save.blade] && BLADE_FX[save.blade] ? save.blade : 'steel';
    this.style = this.def.style; this.st = WORLD_STYLE[this.style]; this.wi = parseInt(id, 10) - 1;
    ROWS = this.def.h || 15;
    const b = new LB(this.def.w); this.def.build(b);
    this.w = this.def.w; this.spawns = []; this.goalX = null; this.start = { x: 3, y: 12 };
    let ri = 0;
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < this.w; x++) {
      const c = b.t[y][x];
      if (ENT_CHARS.includes(c)) {
        if (c === '@') this.start = { x, y }; else if (c === 'G') this.goalX = x; else this.spawns.push({ c, x, y, i: c === 'R' ? ri++ : 0 });
        b.t[y][x] = c === 'o' ? '=' : '.';
      }
    }
    // ladders: the top rung of each ladder ('!') can be stood on like a ledge
    for (let x = 0; x < this.w; x++) for (let y = 0; y < ROWS; y++) if (b.t[y][x] === '|' && (y === 0 || b.t[y - 1][x] !== '|')) b.t[y][x] = '!';
    // shutter rooms: pairs of 'Q' gate columns; enemies spawned between them must be beaten to open the gates
    const gx = [...new Set([].concat(...b.t.map(r => r.map((c, x) => c === 'Q' ? x : -1).filter(x => x >= 0))))].sort((a, c) => a - c);
    const cols = gx.filter((x, i) => i === 0 || x !== gx[i - 1] + 1);
    this.rooms = []; for (let i = 0; i + 1 < cols.length; i += 2) this.rooms.push({ x0: cols[i], x1: cols[i + 1], closed: false, done: false });
    this.base = b.t;
    this.buildDeco(b.decos || []);
    this.runes = [false, false, false];
    this.prev = (save.runes[id] || [false, false, false]).slice();
    this.checkpoint = null; this.frame = 0; this.vw = 400; this.coinsGot = 0;
    this.arena = this.def.arena != null ? this.def.arena : null;
    this.phoenix = !!save.upg.acorn;
    this.reset(true);
  }
  get maxHp() { return 3 + (this.save.upg.hearts || 0); }

  buildDeco(extra) {
    const D = DECO[this.style], out = [], t = this.base;
    for (let x = 0; x < this.w; x++) for (let y = 1; y < ROWS; y++) {
      if (t[y][x] !== '#' || t[y - 1][x] !== '.') continue;
      const r = hash2(x, y), r2 = hash2(y, x + 3);
      const flat3 = x > 0 && x < this.w - 1 && t[y][x - 1] === '#' && t[y][x + 1] === '#' && t[y - 1][x - 1] === '.' && t[y - 1][x + 1] === '.';
      if (r > 0.9 && flat3 && y >= 8) { out.push({ k: D.big[Math.floor(r2 * D.big.length)], x: x * TS + 8, y: y * TS + 1, layer: 0 }); continue; }
      if (r < 0.4) out.push({ k: D.small[Math.floor(r2 * D.small.length)], x: x * TS + 3 + r2 * 10, y: y * TS + 1.5, layer: r < 0.1 ? 2 : 1 });
    }
    for (const d of extra) out.push({ k: DECO_MAP[d.k] || d.k, x: d.x * TS + 8, y: (d.y + 1) * TS + 1, layer: d.layer != null ? d.layer : 0 });
    this.deco = out.sort((a, b) => a.layer - b.layer);
  }

  reset(first) {
    this.t = this.base.map(r => r.slice());
    this.ents = []; this.parts = []; this.bumps = new Map(); this.multi = new Map();
    this.ao = null; this.locked = false; this.boss = null; this.clear = null; this.dead = null; this.shake = 0; this.doneCalled = false; this.goalLit = 0; this.camY = null;
    for (const s of this.spawns) { if (s.c === 'R' && this.runes[s.i]) continue; this.spawn(s); }
    const st = this.checkpoint || this.start;
    const p = this.player = {
      x: st.x * TS + 2, y: 0, w: 12, h: 24, vx: 0, vy: 0, face: 1, onGround: false, power: first && this.save.power === 3 ? 3 : 0,
      inv: 0, star: 0, coyote: 0, jbuf: 0, airJumps: 0, flap: 0, prevB: 0, gt: '.', holdT: 0, phase: 0,
      arc: first ? Math.min(3, this.save.arcane || (this.save.power === 2 ? 1 : 0)) : 0, hp: this.maxHp + (first && this.save.bonusHeart ? 1 : 0), shield: this.save.upg.scarf ? 1 : 0, atk: 0, atkHits: null, dash: 0, dashCd: 0, hurtT: 0, ride: null,
      state: 'fall', stateT: 0, combo: 0, comboT: 0, atkMax: 20, abuf: 0, sqx: 1, sqy: 1, jumping: false, // FSM, combo, squash
    };
    if (first) this.save.bonusHeart = false;
    p.y = (st.y + 1) * TS - p.h;
    if (this.save.star && first) { p.star = 600; this.save.star = false; }
    this.cam = Math.max(0, p.x - this.vw * 0.4);
    AUDIO.play(p.star > 0 ? 'star' : this.st.music);
  }

  spawn(s) {
    const X = s.x * TS, Y = s.y * TS, E = this.ents;
    const room = this.rooms ? this.rooms.findIndex(r => s.x > r.x0 && s.x < r.x1) : -1;
    const kind = s.c === 'P' ? MINI_BOSS[this.wi % MINI_BOSS.length].kind : FOE_SET[s.c] ? FOE_SET[s.c][Math.min(this.wi, FOE_SET[s.c].length - 1)] : null;
    if (kind) {
      const D = FOES[kind], big = s.c === 'P' ? 1.7 : 1, w = Math.round(D.w * big), h = Math.round(D.h * big);
      const f = { t: 'foe', kind, x: X + 8 - w / 2, y: Y + 16 - h, w, h, vx: -D.sp, vy: 0, face: -1, hp: s.c === 'P' ? D.hp * 6 + 4 : D.hp, st: 'walk', tm: 0, cd: 40 + (s.x * 7) % 50, flash: 0, ph: s.x, by: Y + 16 - h, onGround: false, room: room >= 0 ? room : null };
      if (s.c === 'P') { f.big = big; f.mini = true; f.max = f.hp; f.name = MINI_BOSS[this.wi % MINI_BOSS.length].name; }
      E.push(f);
      return;
    }
    switch (s.c) {
      case 'c': E.push({ t: 'crush', x: X + 1, y: Y, w: 30, h: 30, hy: Y, vy: 0, st: 'wait', tm: 0, plat: true, dx: 0, dy: 0 }); break;
      case 'o': E.push({ t: 'pend', x: X - 40, y: Y, w: 96, h: 70, cx: X + 8, cy: Y + 8, ph: (s.x * 0.9) % 6.28, act: true }); break;
      case 'm': case 'v': E.push({ t: 'plat', k: s.c === 'm' ? 'h' : 'v', x: X, y: Y, ox: X, oy: Y, w: 48, h: 8, dx: 0, dy: 0, plat: true, act: true }); break;
      case 'n': E.push({ t: 'plat', k: 'fall', x: X, y: Y, w: 48, h: 8, tm: -1, vy: 0, dx: 0, dy: 0, plat: true, act: true }); break;
      case 'E': { // lift: rides between here and the '+' marker above it
        const top = this.spawns.filter(o => o.c === '+' && Math.abs(o.x - s.x) <= 2 && o.y < s.y).sort((a, c) => c.y - a.y)[0];
        E.push({ t: 'plat', k: 'lift', x: X - 16, y: Y, ox: X - 16, oy: Y, range: top ? (s.y - top.y) * TS : 96, w: 48, h: 8, dx: 0, dy: 0, plat: true, act: true, ph: s.x * 0.7 }); break;
      }
      case '1': case '2': case '3': E.push({ t: 'plat', k: 'blink', g: +s.c - 1, x: X, y: Y, w: 16, h: 16, dx: 0, dy: 0, plat: true, act: true }); break;
      case 'x': E.push({ t: 'plat', k: 'crumble', x: X, y: Y, w: 16, h: 16, tm: -1, gone: 0, dx: 0, dy: 0, plat: true, act: true }); break;
      case 'T': { const wallL = isSolid(this.base[s.y][s.x - 1] || '.'); E.push({ t: 'turret', x: X, y: Y + 2, w: 16, h: 12, hp: 3, cd: 60 + (s.x * 13) % 60, face: wallL ? 1 : -1, flash: 0, act: false }); break; }
      case 'V': E.push({ t: 'nest', x: X - 2, y: Y - 2, w: 20, h: 20, hp: 5, cd: 90, kids: [], flash: 0, act: false }); break;
      case 's': E.push({ t: 'spring', x: X, y: Y, w: 16, h: 16, sq: 0, act: true }); break;
      case 'K': E.push({ t: 'check', x: X + 2, y: Y - 16, w: 12, h: 32, on: !!(this.checkpoint && this.checkpoint.x === s.x), tx: s.x, ty: s.y, act: true }); break;
      case 'R': E.push({ t: 'rune', x: X + 1, y: Y + 1, w: 14, h: 14, i: s.i, ghost: this.prev[s.i], act: true }); break;
      case 'Z': {
        const B = BOSSES[this.def.boss], D2 = BOSS2.DEF[this.def.boss], sz = D2 ? [D2.w, D2.h] : [[30, 44], [56, 30], [22, 40]][this.def.boss];
        const bo = { t: 'boss', kind: this.def.boss, x: X, y: 13 * TS - sz[1], w: sz[0], h: sz[1], hp: B.hp, max: B.hp, vx: 0, vy: 0, st: 'idle', tm: 80, inv: 0, face: -1, onGround: true, act: true, ph: 0, summon: 300 };
        E.push(bo); this.boss = bo; break;
      }
    }
  }

  /* ── tiles & physics ── */
  tile(tx, ty) { if (tx < 0 || tx >= this.w) return '='; if (ty < 0 || ty >= ROWS) return '.'; return this.t[ty][tx]; }
  setT(tx, ty, c) { if (tx >= 0 && tx < this.w && ty >= 0 && ty < ROWS) this.t[ty][tx] = c; }
  freeAbove(tx, ty, h) { for (let y = Math.floor((ty * TS - h) / TS); y < ty; y++) if (isSolid(this.tile(tx, y))) return false; return true; }
  moveX(o) {
    o.x += o.vx;
    const top = Math.floor(o.y / TS), bot = Math.floor((o.y + o.h - 0.01) / TS);
    if (o.vx === 0) return null;
    const tx = o.vx > 0 ? Math.floor((o.x + o.w - 0.001) / TS) : Math.floor(o.x / TS);
    for (let ty = top; ty <= bot; ty++) {
      const c = this.tile(tx, ty);
      if (!isSolid(c)) continue;
      if (ty === bot && o.onGround && c !== '^' && o.y + o.h - ty * TS <= 8 && this.freeAbove(tx, ty, o.h)) { o.y = ty * TS - o.h; continue; }
      o.x = o.vx > 0 ? tx * TS - o.w : (tx + 1) * TS; return { tx, ty, c };
    }
    return null;
  }
  moveY(o, isPlayer) {
    const prevB = o.y + o.h, prevT = o.y, wasG = o.onGround;
    o.y += o.vy; o.onGround = false;
    const l = Math.floor(o.x / TS), r = Math.floor((o.x + o.w - 0.001) / TS);
    if (o.vy >= 0) {
      const cx = o.x + o.w / 2, ctx_ = Math.floor(cx / TS), fy = Math.floor((o.y + o.h) / TS);
      let sY = null, sC = null;
      for (let ty2 = fy - 1; ty2 <= fy + 1; ty2++) {
        const c = this.tile(ctx_, ty2); if (!isSlope(c)) continue;
        const lx = cx - ctx_ * TS, sy = ty2 * TS + (c === '/' ? 16 - lx : lx);
        if (prevB <= sy + 7 && o.y + o.h >= sy - (wasG ? 7 : 0) && (sY === null || sy < sY)) { sY = sy; sC = c; }
      }
      if (sY !== null) { o.y = sY - o.h; o.vy = 0; o.onGround = true; o.gt = sC; return null; }
      const ty = Math.floor((o.y + o.h) / TS);
      let landed = null;
      for (let tx = l; tx <= r; tx++) { const c = this.tile(tx, ty); if (isSolid(c) || ((c === '-' || c === '!') && prevB <= ty * TS + 0.5)) { if (!landed || c !== '^') landed = c; } }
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
      const solidAt = (tx) => isSolid(this.tile(tx, ty));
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
          if (isPlayer) { const jm = 1 + 0.06 * this.save.upg.boots; o.vy = (inp && inp.jump) ? -8.8 * jm : -6.2; o.onGround = false; e.sq = 10; AUDIO.sfx('spring'); }
          else { o.vy = -5; o.onGround = false; e.sq = 6; }
          return e;
        }
        if (isPlayer) { o.ride = e; if (e.k === 'fall' && e.tm < 0) e.tm = 28; if (e.k === 'crumble' && e.tm < 0 && !e.gone) e.tm = 26; }
        return e;
      }
    }
    return null;
  }
  gravity(e, g = 0.35, max = 5) { e.vy = Math.min(e.vy + g, max); }

  /* ── main update ── */
  update(inp) {
    // interpolation: remember where everything was before this step (drawing blends between steps)
    const p0 = this.player; p0._px = p0.x; p0._py = p0.y; this._pcam = this.cam; this._pcamY = this.camY;
    for (const e of this.ents) { e._px = e.x; e._py = e.y; }
    if (this.shake > 0) { JUICE.addTrauma(Math.min(0.6, this.shake / 18)); this.shake = 0; } // legacy shake requests become trauma
    if (JUICE.hitstop > 0 && !this.dead && !this.clear) { // hit-stop: the world freezes for a few frames, but button presses are kept
      JUICE.hitstop--; if (inp.jumpP) p0.jbuf = 8; if (inp.actP) p0.abuf = 12; if (inp.dashP) p0.dashQ = 8; return;
    }
    this.frame++;
    if (this.dead) { this.updDead(); this.updParts(); return; }
    if (this.clear) { this.updClear(); this.updParts(); return; }
    for (const e of this.ents) if (e.t === 'plat' || e.t === 'crush') this.updPlatLike(e);
    this.updPlayer(inp);
    const camL = this.cam - 48, camR = this.cam + this.vw + 48;
    for (const e of this.ents) {
      if (e.dead) continue;
      if (!e.act) { if (e.x < camR && e.x + e.w > camL) e.act = true; else continue; }
      switch (e.t) {
        case 'foe': this.updFoe(e); break;
        case 'pend': e.ph += 0.033; e.ang = Math.sin(e.ph) * 1.05; break;
        case 'spring': if (e.sq > 0) e.sq--; break;
        case 'item': this.updItem(e); break;
        case 'pfire': this.updSlash(e); break;
        case 'efire': e.x += e.vx; e.y += e.vy; if (e.g) e.vy += e.g; if (--e.life <= 0 || isSolid(this.tile(Math.floor((e.x + 4) / TS), Math.floor((e.y + 4) / TS)))) { e.dead = true; this.puff(e.x + 4, e.y + 4, 2); } break;
        case 'wave': e.x += e.vx; if (--e.life <= 0) e.dead = true; break;
        case 'fx': BOSS2.updFx(this, e); break;
        case 'boss': this.updBoss(e); break;
        case 'turret': this.updTurret(e); break;
        case 'nest': this.updNest(e); break;
      }
      if (e.t === 'foe' && (e.y > ROWS * TS + 32 || e.x < this.cam - 420)) e.dead = true;
    }
    this.updRooms();
    this.interact(inp);
    this.ents = this.ents.filter(e => !e.dead);
    this.updParts();
    for (const [k, v] of this.bumps) { if (v <= 1) this.bumps.delete(k); else this.bumps.set(k, v - 1); }
    this.updCam();
  }
  updCam() {
    const p = this.player;
    let target = p.x + p.w / 2 - this.vw * 0.4 + p.face * 18;
    const minC = this.locked ? (this.arena - 1) * TS : 0, maxC = Math.max(minC, this.w * TS - this.vw);
    target = Math.max(minC, Math.min(maxC, target));
    this.cam += (target - this.cam) * 0.12;
    this.cam = Math.max(minC, Math.min(maxC, this.cam));
    const VH = 200, maxY = Math.max(0, ROWS * TS - VH), ty0 = Math.max(0, Math.min(maxY, p.y + p.h / 2 - VH * 0.55));
    if (this.camY == null || !isFinite(this.camY)) this.camY = ty0; else this.camY += (ty0 - this.camY) * 0.12;
  }

  /* ── player ── */
  /* ── Mega Man-style rooms: shutters close behind you until every enemy inside is beaten ── */
  setGates(room, ch) { for (const gx of [room.x0, room.x1]) for (let y = 0; y < ROWS; y++) { const c = this.t[y][gx]; if (c === 'Q' || c === '%') this.t[y][gx] = ch; } }
  updRooms() {
    const p = this.player;
    this.rooms.forEach((r, i) => {
      if (r.done) return;
      const px = p.x + p.w / 2;
      if (!r.closed && px > (r.x0 + 1.4) * TS && px < r.x1 * TS) {
        const foes = this.ents.filter(e => e.t === 'foe' && e.room === i && e.st !== 'dead');
        if (!foes.length) { r.done = true; return; }
        r.closed = true; this.setGates(r, '%'); for (const e of foes) e.act = true; AUDIO.sfx('thud'); this.shake = 8;
        const mini = foes.find(e => e.mini); if (mini) { this.mini = mini; if (this.hooks.banner) this.hooks.banner(mini.name, 'MINI-BOSS'); AUDIO.sfx('roar'); }
        else if (this.hooks.banner) this.hooks.banner('Clear the room!', '');
      } else if (r.closed && !this.ents.some(e => e.t === 'foe' && e.room === i && e.st !== 'dead')) {
        r.closed = false; r.done = true; this.setGates(r, 'Q'); this.mini = null; AUDIO.sfx('check'); JUICE.pulse([1, 0.9, 0.6], 0.25);
        this.text(p.x - 8, p.y - 14, 'CLEAR!', '#ffd77a');
        this.ents.push({ t: 'item', k: 'heart', x: p.x, y: p.y - 40, w: 16, h: 16, vx: 0, vy: 0, em: 0, ph: 0, act: true });
      }
    });
  }
  updTurret(e) { // wall cannon: fires along its facing when Doran is on screen
    if (e.flash > 0) e.flash--;
    const p = this.player; if (Math.abs(p.x - e.x) > this.vw * 0.8 || Math.abs(p.y - e.y) > 120) return;
    if (--e.cd <= 0) { e.cd = 110; const ox = e.x + 8 + e.face * 10, oy = e.y + 5; this.ents.push({ t: 'efire', kind: 'fireball', x: ox - 4, y: oy - 4, w: 8, h: 8, vx: e.face * 2.2, vy: 0, life: 200, act: true }); this.muzzle(ox, oy, '#ff8a2a'); AUDIO.sfx('fire'); }
  }
  updNest(e) { // spawns flyers (at most two of its own at a time) until destroyed
    if (e.flash > 0) e.flash--;
    const p = this.player; if (Math.abs(p.x - e.x) > this.vw * 0.7) return;
    e.kids = e.kids.filter(k => !k.dead && k.st !== 'dead');
    if (--e.cd <= 0 && e.kids.length < 2) { e.cd = 200; const kind = FOE_SET.b[Math.min(this.wi, FOE_SET.b.length - 1)], D = FOES[kind]; const k = { t: 'foe', kind, x: e.x + 10 - D.w / 2, y: e.y + 4, w: D.w, h: D.h, vx: 0, vy: 0, face: -1, hp: D.hp, st: 'walk', tm: 0, cd: 60, flash: 0, ph: this.frame, by: e.y + 4, onGround: false, act: true, room: e.room }; this.ents.push(k); e.kids.push(k); this.puff(e.x + 10, e.y + 10, 4); }
  }
  /* ── player: finite state machine ──
     States: idle, run, jump, fall, glide, attack, dash, hurt. Each transition runs the state's exit/enter hooks (PSTATES),
     which set squash-and-stretch and emit events; sound, particles and camera react to those events elsewhere. */
  setPS(next) {
    const p = this.player, cur = p.state;
    if (cur === next) return;
    if (PSTATES[cur] && PSTATES[cur].exit) PSTATES[cur].exit.call(this, p, next);
    p.state = next; p.stateT = 0;
    if (PSTATES[next] && PSTATES[next].enter) PSTATES[next].enter.call(this, p, cur);
  }
  startAttack(n) {
    const p = this.player, A = PLAYER_ATTACKS[n - 1];
    p.combo = n; p.atkMax = A.len; p.atk = A.len; p.atkHits = new Set(); p.comboT = 0;
    if (p.onGround && A.lunge) p.vx = p.face * Math.max(Math.abs(p.vx), A.lunge);
    this.setPS('attack');
    EVENTS.emit('PlayerAttacked', { combo: n, x: p.x, y: p.y });
    if (p.arc > 0 && n !== 2) {
      // Arcane Blade — I: one blade · II: two blades · III: three bigger blades
      const lv = Math.max(1, p.arc), sz = [16, 18, 22][lv - 1], angs = [[0], [-0.12, 0.12], [-0.24, 0, 0.24]][lv - 1];
      const wind = this.blade === 'wind', sp = wind ? 5.8 : 4.6, life = (55 + lv * 8) * (wind ? 1.3 : 1);
      for (const a of angs) this.ents.push({ t: 'pfire', x: p.x + p.w / 2 + p.face * 8 - sz / 2, y: p.y + 10 - sz / 2 + a * 34, w: sz, h: sz, vx: sp * p.face * Math.cos(a), vy: sp * Math.sin(a), life, act: true, face: p.face, dmg: lv >= 3 ? 2 : 1, pierce: lv >= 2, hits: new Set(), lv });
      this.muzzle(p.x + p.w / 2 + p.face * 12, p.y + 10, this.blade === 'steel' ? ARC_COL[lv - 1] : BLADE_FX[this.blade].glow);
    }
  }
  updPlayer(inp) {
    const p = this.player, U = this.save.upg;
    if (p.ride && !p.ride.dead && p.onGround) { p.x += p.ride.dx; p.y += p.ride.dy; }
    p.ride = null;
    if (p.inv > 0) p.inv--;
    if (p.hurtT > 0) p.hurtT--;
    if (p.dashCd > 0) p.dashCd--;
    if (p.star > 0) { p.star--; if (p.star === 0) AUDIO.play(this.locked ? 'boss' : this.st.music); }
    if (p.flap > 0) p.flap--;
    p.stateT = (p.stateT || 0) + 1;
    const stunned = p.hurtT > 10, ATK = PLAYER_ATTACKS;
    let dir = stunned ? 0 : (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
    if (dir !== 0 && dir === p.lastDir) { if (p.onGround) p.holdT++; } else p.holdT = 0;
    p.lastDir = dir;
    const run = inp.run || (p.onGround ? p.holdT > 50 : !!p.airRun);
    if (p.onGround) p.airRun = run;
    const ice = p.onGround && p.gt === 'I';
    // input buffers: a press is remembered for a few frames so it still counts if made slightly early
    if (inp.jumpP && !stunned) p.jbuf = 8; else if (p.jbuf > 0) p.jbuf--;
    if (inp.actP && !stunned) p.abuf = 12; else if (p.abuf > 0) p.abuf--;
    if (p.atk <= 0) { if (p.comboT > 0) p.comboT--; else p.combo = 0; }
    const dashReq = inp.dashP || p.dashQ > 0; if (p.dashQ > 0) p.dashQ--;
    const recovering = p.atk > 0 && p.combo && p.atk <= ATK[p.combo - 1].cancel; // late in a swing: may cancel
    // ── transitions, in priority order ──
    if (stunned) this.setPS('hurt');
    else if (dashReq && p.dashCd <= 0 && p.dash <= 0) { if (dir) p.face = dir; p.dashQ = 0; p.climbing = false; this.setPS('dash'); } // dash cancels any attack
    else if (p.state === 'hurt') this.setPS(p.onGround ? 'idle' : 'fall');
    // buffered attack → next hit of the combo as soon as the current swing reaches its cancel window
    if (p.abuf > 0 && p.dash <= 0 && !stunned && !p.climbing && (p.atk <= 0 || recovering)) {
      this.startAttack(p.atk > 0 || p.comboT > 0 ? (p.combo % 3) + 1 : 1); p.abuf = 0;
    }
    // ── ladders: up to grab, climb up/down, jump to let go; climbing past the top rung stands you on it ──
    const lcx = p.x + p.w / 2, ltx = Math.floor(lcx / TS), isLad = (ty) => { const c = this.tile(ltx, ty); return c === '|' || c === '!'; };
    if (!p.climbing && !stunned && p.dash <= 0) {
      const feetTy = Math.floor((p.y + p.h + 1) / TS), grab = () => { p.climbing = true; p.x = ltx * TS + 8 - p.w / 2; p.vx = 0; p.vy = 0; p.onGround = false; p.jumping = false; this.setPS('climb'); };
      if (inp.up && isLad(Math.floor((p.y + p.h * 0.5) / TS))) grab();
      else if (inp.down && p.onGround && this.tile(ltx, feetTy) === '!') { grab(); p.y += 4; }
    }
    if (p.climbing) {
      if (stunned || p.dash > 0) { p.climbing = false; }
      else if (inp.jumpP) { p.climbing = false; p.jbuf = 0; if (!inp.down) { p.vy = -3.6; p.jumping = true; EVENTS.emit('PlayerJumped', { air: true, x: p.x, y: p.y }); } this.setPS('fall'); }
      else {
        if (dir) p.face = dir;
        const v = (inp.down ? 1.5 : 0) - (inp.up ? 1.5 : 0); p.vx = 0; p.vy = 0; p.y += v; p.climbPh = (p.climbPh || 0) + Math.abs(v);
        const feetTy = Math.floor((p.y + p.h) / TS);
        if (v < 0 && !isLad(Math.floor((p.y + p.h - 3) / TS))) { p.y = (Math.floor((p.y + p.h - 3) / TS) + 1) * TS - p.h; p.onGround = true; p.climbing = false; this.setPS('idle'); }
        else if (v > 0 && isSolid(this.tile(ltx, feetTy)) && !isLad(feetTy)) { p.y = feetTy * TS - p.h; p.onGround = true; p.climbing = false; this.setPS('idle'); }
        else if (!isLad(Math.floor((p.y + p.h * 0.5) / TS)) && !isLad(feetTy)) { p.climbing = false; this.setPS('fall'); }
      }
    }
    if (!p.climbing) {
      // ── horizontal movement: snappy, curve-based acceleration and deceleration ──
    if (p.dash > 0) {
      p.dash--; p.vx = p.face * 5.1; p.vy = 0;
      if (p.dash % 3 === 0) this.parts.push({ k: 'ghost', x: p.x, y: p.y, face: p.face, life: 12 });
      if (p.dash === 0) { p.vx = p.face * RUN_SP; this.setPS(p.onGround ? 'run' : 'fall'); }
    } else {
      const maxS = (run ? RUN_SP : WALK_SP) * (p.atk > 0 && p.onGround ? 0.55 : 1);
      if (dir !== 0) {
        if (p.atk <= 0) p.face = dir;
        const target = dir * maxS, turning = p.vx * dir < 0;
        const k = p.onGround ? (ice ? 0.035 : turning ? 0.45 : 0.24) : (turning ? 0.2 : 0.13);
        const dv = target - p.vx, stepMin = p.onGround ? (ice ? 0.01 : 0.05) : 0.03;
        if (Math.abs(p.vx) > maxS && p.vx * dir > 0) p.vx += Math.sign(dv) * Math.min(Math.abs(dv), 0.08); // ease down from dash speed
        else p.vx += Math.sign(dv) * Math.min(Math.abs(dv), Math.max(stepMin, Math.abs(dv) * k));
      } else if (p.onGround) { const k = ice ? 0.02 : 0.3, m = Math.abs(p.vx); p.vx = m <= 0.04 ? 0 : p.vx - Math.sign(p.vx) * Math.max(ice ? 0.008 : 0.05, m * k); }
      else p.vx *= 0.97;
    }
    // ── jump: coyote time + buffer; a jump cancels the recovery of a swing ──
    const jm = 1 + 0.06 * U.boots, canJump = p.atk <= 0 || recovering;
    if (p.onGround) { p.coyote = 6; p.airJumps = (U.wind ? 1 : 0) + (p.power === 3 ? 1 : 0); } else if (p.coyote > 0) p.coyote--;
    if (p.jbuf > 0 && p.coyote > 0 && p.dash <= 0 && canJump) {
      const sp = Math.min(1, Math.abs(p.vx) / RUN_SP);
      if (p.atk > 0) p.atk = 0;
      p.vy = -(5.3 + 0.6 * sp) * jm; p.onGround = false; p.coyote = 0; p.jbuf = 0; p.jumping = true;
      this.dust(p.x + p.w / 2, p.y + p.h, 3); this.setPS('jump'); EVENTS.emit('PlayerJumped', { air: false, x: p.x, y: p.y });
    } else if (inp.jumpP && !p.onGround && !stunned && canJump && p.airJumps > 0) {
      if (p.atk > 0) p.atk = 0;
      p.airJumps--; p.vy = -4.9 * jm; p.dash = 0; p.jumping = true; this.puff(p.x + p.w / 2, p.y + p.h, 5); this.setPS('jump');
      if (p.power === 3) for (let i = 0; i < 6; i++) this.parts.push({ k: 'spk', x: p.x + p.w / 2, y: p.y + p.h, vx: (i - 2.5) * 0.6, vy: 0.5, life: 16 });
      EVENTS.emit('PlayerJumped', { air: true, x: p.x, y: p.y });
    }
    // ── sword: active frames depend on which hit of the combo this is ──
    if (p.atk > 0) {
      p.atk--; const A = ATK[p.combo - 1];
      if (p.atk <= A.act0 && p.atk >= A.act1) this.swordHit();
      if (p.atk === 0) { p.comboT = 16; if (p.state === 'attack') this.setPS(p.onGround ? 'idle' : 'fall'); }
    }
    // ── gravity: variable jump height (release early = short hop), apex hang-time, glide ──
    if (p.dash <= 0) {
      const hold = inp.jump;
      if (p.jumping && p.vy < 0 && !hold) { p.vy *= 0.5; p.jumping = false; } // jump cut
      if (p.vy >= 0) p.jumping = false;
      let g = p.vy < 0 && hold ? 0.2 : 0.42;
      if (hold && !p.onGround && Math.abs(p.vy) < 0.9) g *= 0.5; // hang at the top of the arc
      p.vy += g;
      let maxFall = 5.5;
      if (p.power === 3 && hold && p.vy > 0) { maxFall = 1.1; p.gliding = true; } else p.gliding = false;
      if (p.vy > maxFall) p.vy = maxFall;
    }
    p.prevB = p.y + p.h;
    const wasG = p.onGround, fallV = p.vy;
    const hx = this.moveX(p);
    if (hx) { p.vx = 0; if (hx.c === '^') this.hurt(p.x + p.w / 2 + p.face * 10); if (p.dash > 0) { p.dash = 0; this.setPS('idle'); } }
    const hy = this.moveY(p, true);
    if (hy) this.bump(hy.tx, hy.ty, hy.c, 'p');
    if (!p.onGround) this.landPlats(p, p.prevB, true, inp);
    if (p.onGround && p.gt === '^') { this.hurt(p.x + p.w / 2 - p.face * 10); if (!this.dead && p.hp > 0) p.vy = -4; }
    if (!wasG && p.onGround) { // landing: squash proportional to the impact
      const k = Math.min(0.32, Math.max(0, fallV - 1) * 0.07); p.sqx = 1 + k; p.sqy = 1 - k * 0.8;
      if (fallV > 2.2) this.dust(p.x + p.w / 2, p.y + p.h, 3 + Math.floor(fallV));
      EVENTS.emit('PlayerLanded', { impact: fallV, x: p.x, y: p.y });
    }
    // conveyor belts carry whoever stands on them
    if (p.onGround && (p.gt === '>' || p.gt === '<')) { const sv = p.vx; p.vx = p.gt === '>' ? 0.85 : -0.85; this.moveX(p); p.vx = sv; }
    }
    // physics decides the resting state when no action owns the player
    if (p.state !== 'dash' && p.state !== 'hurt' && p.atk <= 0 && !p.climbing) {
      if (!p.onGround) this.setPS(p.gliding ? 'glide' : p.vy < 0 ? 'jump' : 'fall');
      else this.setPS(Math.abs(p.vx) > 0.3 ? 'run' : 'idle');
    }
    // squash & stretch springs back to 1
    p.sqx = 1 + ((p.sqx || 1) - 1) * 0.78; p.sqy = 1 + ((p.sqy || 1) - 1) * 0.78;
    if (p.x < 0) { p.x = 0; p.vx = Math.max(0, p.vx); }
    if (this.locked && p.x < this.arena * TS) { p.x = this.arena * TS; p.vx = Math.max(0, p.vx); }
    if (p.y < -96) { p.y = -96; p.vy = Math.max(0, p.vy); }
    const ph0 = p.phase; p.phase += Math.abs(p.vx) * 0.085;
    if (p.state === 'run' && Math.floor(p.phase) !== Math.floor(ph0)) this.dust(p.x + p.w / 2 - p.face * 4, p.y + p.h, 1); // footstep dust
    // coins, magnet, hazards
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
    if (this.goalX != null && p.x + p.w >= this.goalX * TS + 6) this.startClear('goal');
    if (this.arena != null && !this.locked && p.x > (this.arena + 1) * TS) this.lockArena();
  }
  swordBox() { const p = this.player, A = PLAYER_ATTACKS[(p.combo || 1) - 1], w = A.box[0], h = p.h + A.box[1]; return { x: p.face > 0 ? p.x + p.w - 6 : p.x - w + 6, y: p.y - A.box[1] / 2 - 2, w, h }; }
  swordHit() {
    const p = this.player, hb = this.swordBox(), A = PLAYER_ATTACKS[(p.combo || 1) - 1], dmg = (this.save.upg.blade ? 2 : 1) + A.dmg;
    const col = this.blade === 'steel' ? '#fff3c8' : BLADE_FX[this.blade].glow;
    for (const e of this.ents) {
      if (e.dead || p.atkHits.has(e) || !overlap(hb, e)) continue;
      const hx = Math.max(hb.x, Math.min(hb.x + hb.w, e.x + e.w / 2)), hy = Math.max(e.y + 4, Math.min(e.y + e.h - 4, p.y + 10));
      if (e.t === 'foe' && e.st !== 'dead') {
        p.atkHits.add(e); this.hitFoe(e, dmg, p.face, this.blade);
        if (A.heavy && e.st !== 'dead') { e.vx = p.face * 3.4; e.vy = Math.min(e.vy || 0, -2.2); }
        e.sq = 1; this.hitSpark(hx, hy, col, A.heavy ? 10 : 6);
        EVENTS.emit('EnemyHit', { killed: e.st === 'dead', heavy: !!A.heavy, x: hx, y: hy });
      }
      else if (e.t === 'boss') { p.atkHits.add(e); if (this.hitBoss(e, dmg)) { this.hitSpark(hx, hy, col, 12); EVENTS.emit('BossHit', { heavy: !!A.heavy }); } }
      else if (e.t === 'efire') { e.dead = true; this.puff(e.x + 4, e.y + 4, 3); this.hitSpark(e.x + 4, e.y + 4, '#ffffff', 5); AUDIO.sfx('kick'); }
      else if (e.t === 'turret' || e.t === 'nest') { p.atkHits.add(e); e.hp -= dmg; e.flash = 8; this.hitSpark(hx, hy, col, 6); AUDIO.sfx('kick'); EVENTS.emit('EnemyHit', { killed: e.hp <= 0, heavy: !!A.heavy, x: hx, y: hy });
        if (e.hp <= 0) { e.dead = true; this.parts.push({ k: 'boom', x: e.x + 8, y: e.y + 6, life: 20 }); this.addCoin(3); this.save.stats.enemies++; } }
    }
    for (let ty = Math.floor(hb.y / TS); ty <= Math.floor((hb.y + hb.h) / TS); ty++) for (let tx = Math.floor(hb.x / TS); tx <= Math.floor((hb.x + hb.w) / TS); tx++) {
      const c = this.tile(tx, ty), key = 't' + tx + ',' + ty;
      if ('?MWSL$B'.includes(c) && !p.atkHits.has(key)) { p.atkHits.add(key); this.bump(tx, ty, c, 'sword'); }
    }
  }
  lockArena() {
    this.locked = true;
    for (let y = 2; y <= 12; y++) this.setT(this.arena - 1, y, '=');
    if (this.boss) this.boss.act = true;
    if (this.player.star <= 0) AUDIO.play('boss');
    AUDIO.sfx('roar');
    const b = this.boss, L = BOSSANIM.LINES[this.def.boss];
    if (b) { // entrance: each boss makes its own
      b.intro = 140; b.anim = 'taunt'; b.animT = 70;
      if (b.kind === 1) { b.introY0 = b.y; b.y = -70; b.st = 'swoop'; }
      if (b.kind === 2) { b.introA = 0; }
      if (b.kind >= 3) { b.anim = null; b.animT = 0; b.onGround = false; }
    }
    if (this.hooks.banner) this.hooks.banner(BOSSES[this.def.boss].name, L.epithet);
  }
  bump(tx, ty, c, who) {
    const key = tx + ',' + ty, p = this.player;
    switch (c) {
      case '?': case 'N': this.setT(tx, ty, 'X'); this.coinPop(tx, ty); AUDIO.sfx('break'); break;
      case 'M': case 'W': case 'S': case 'L': case 'H': {
        this.setT(tx, ty, c === 'M' || c === 'W' ? 'O' : 'X');
        const k = c === 'S' ? 'star' : (c === 'L' || c === 'H') ? 'life' : p.hp < this.maxHp ? 'heart' : c === 'M' ? 'flower' : 'feather';
        this.ents.push({ t: 'item', k, x: tx * TS, y: ty * TS - 16, w: 16, h: 16, vx: 0, vy: -3.2, em: 0, ph: 0, act: true, pop: 1 });
        AUDIO.sfx('sprout'); break;
      }
      case '$': { const n = (this.multi.get(key) || 0) + 1; this.multi.set(key, n); this.coinPop(tx, ty); if (n >= 6) this.setT(tx, ty, 'X'); break; }
      case 'B':
        this.setT(tx, ty, '.'); AUDIO.sfx('break'); this.bumpKill(tx, ty);
        for (let i = 0; i < 6; i++) this.parts.push({ k: 'deb', x: tx * TS + 3 + (i % 3) * 5, y: ty * TS + 4 + (i >> 1) * 3, vx: (i % 3 - 1) * 1.4, vy: -4 - Math.random() * 2, life: 50, col: i % 2 ? '#8a5a2e' : '#c48a4c' });
        if (hash2(tx, ty) < 0.35) this.coinPop(tx, ty);
        return;
      default: if (who === 'p') AUDIO.sfx('bump'); return;
    }
    this.bumps.set(key, 10);
    this.bumpKill(tx, ty);
  }
  bumpKill(tx, ty) {
    const top = ty * TS;
    for (const e of this.ents) {
      if (e.dead || e.x + e.w <= tx * TS || e.x >= tx * TS + TS || Math.abs(e.y + e.h - top) > 3) continue;
      if (e.t === 'foe') this.hitFoe(e, 9, 0);
      if (e.t === 'item') { e.vy = -4; }
    }
    if (this.tile(tx, ty - 1) === 'C') { this.setT(tx, ty - 1, '.'); this.coinPop(tx, ty - 1); }
  }
  coinPop(tx, ty) { this.addCoin(1); this.parts.push({ k: 'coin', x: tx * TS + 3, y: ty * TS - 14, vy: -5, life: 26 }); }
  addCoin(n) { this.save.coins += n; this.coinsGot += n; EVENTS.emit('CoinCollected', { n }); }
  sparkle(x, y) { for (let i = 0; i < 3; i++) this.parts.push({ k: 'spk', x: x + (i - 1) * 4, y, vx: (i - 1) * 0.6, vy: -1 - i * 0.3, life: 14 }); }
  puff(x, y, n) { for (let i = 0; i < n; i++) this.parts.push({ k: 'puff', x, y, vx: (Math.random() - 0.5) * 2, vy: -Math.random(), life: 18 }); }
  /* particle emitters */
  emit(n, base, jitter) { for (let i = 0; i < n; i++) { const q = Object.assign({ k: 'pt', life: 20, s0: 1.5, s1: 0, col: '#fff', a: 1 }, base); jitter(q, i); q.max = q.life; this.parts.push(q); } }
  hitSpark(x, y, col, n) { // impact: white-hot streak sparks, a flash and an expanding ring
    this.emit(n, { x, y, life: 14, s0: 1.2, s1: 0.2, col, add: true, streak: 2.2, dr: 0.86, g: 0.12 }, (q) => { const a = Math.random() * 6.283, v = 1.5 + Math.random() * 3; q.vx = Math.cos(a) * v; q.vy = Math.sin(a) * v - 0.6; q.life = 10 + Math.random() * 8; });
    this.emit(1, { x, y, life: 6, s0: 3, s1: 9, col: '#ffffff', add: true, vx: 0, vy: 0, a: 0.9 }, () => { });
    this.emit(1, { x, y, life: 12, s0: 2, s1: 14, col, ring: true, vx: 0, vy: 0, a: 0.8 }, () => { });
  }
  muzzle(x, y, col) { // projectile launch flash
    this.emit(1, { x, y, life: 7, s0: 5, s1: 11, col, add: true, vx: 0, vy: 0, a: 0.9 }, () => { });
    this.emit(5, { x, y, life: 10, s0: 1, s1: 0, col, add: true, streak: 2, dr: 0.85 }, (q) => { const a = Math.random() * 6.283, v = 1 + Math.random() * 2; q.vx = Math.cos(a) * v; q.vy = Math.sin(a) * v; });
  }
  dust(x, y, n) { for (let i = 0; i < n; i++) this.parts.push({ k: 'dust', x: x + (Math.random() - 0.5) * 6, y: y - 1, vx: (Math.random() - 0.5) * 1.2, vy: -Math.random() * 0.6, life: 22 + Math.random() * 10, r: 1.5 + Math.random() * 1.5 }); }
  text(x, y, s, col) { this.parts.push({ k: 'txt', x, y, s, col: col || '#fff', life: 50 }); }

  /* ── enemies ── */
  updPlatLike(e) {
    const ox = e.x, oy = e.y;
    if (e.t === 'plat') {
      const tt = this.frame * 0.022;
      if (e.k === 'h') e.x = e.ox + Math.sin(tt + e.ox * 0.01) * 48;
      else if (e.k === 'v') e.y = e.oy + Math.sin(tt + e.oy * 0.01) * 48;
      else if (e.k === 'lift') { const s = Math.max(-1, Math.min(1, Math.sin(this.frame * 0.011 + e.ph) * 1.25)); e.y = e.oy - e.range * (s * 0.5 + 0.5); }
      else if (e.k === 'blink') { const c = (this.frame + 210 - e.g * 70) % 210; e.on = c < 125; e.warn = e.on && c > 100; e.plat = e.on; }
      else if (e.k === 'crumble') { if (e.gone > 0) { if (--e.gone === 0) { e.plat = true; e.tm = -1; } } else if (e.tm > 0 && --e.tm === 0) { e.plat = false; e.gone = 200; this.puff(e.x + 8, e.y + 8, 4); AUDIO.sfx('break'); } }
      else if (e.k === 'fall' && e.tm >= 0) { if (e.tm > 0) e.tm--; else { e.vy = Math.min(e.vy + 0.15, 4); e.y += e.vy; if (e.y > ROWS * TS + 40) e.dead = true; } }
    } else if (e.t === 'crush') {
      const p = this.player;
      if (!e.act) { e.dx = e.dy = 0; return; }
      if (e.st === 'wait') { if (p.x + p.w > e.x - 18 && p.x < e.x + e.w + 18 && p.y > e.y + 10) { e.st = 'fall'; e.vy = 0; } }
      else if (e.st === 'fall') {
        e.vy = Math.min(e.vy + 0.45, 7); e.y += e.vy;
        const ty = Math.floor((e.y + e.h) / TS), l = Math.floor(e.x / TS), r = Math.floor((e.x + e.w - 1) / TS);
        for (let tx = l; tx <= r; tx++) if (isSolid(this.tile(tx, ty))) { e.y = ty * TS - e.h; e.st = 'land'; e.tm = 50; if (Math.abs(e.x - this.player.x) < this.vw) { this.shake = 10; AUDIO.sfx('thud'); this.dust(e.x + 15, e.y + 30, 6); } break; }
        if (e.y > ROWS * TS) { e.y = e.hy; e.st = 'wait'; }
      } else if (e.st === 'land') { if (--e.tm <= 0) e.st = 'rise'; }
      else if (e.st === 'rise') { e.y = Math.max(e.hy, e.y - 1); if (e.y <= e.hy) e.st = 'wait'; }
    }
    e.dx = e.x - ox; e.dy = e.y - oy;
  }
  platUnder(e) { for (const p of this.ents) if (p.plat && e.x + e.w > p.x && e.x < p.x + p.w && Math.abs(e.y + e.h - p.y) < 3) return true; return false; }
  walkPhys(e, ledge, hop) {
    this.gravity(e);
    const pb = e.y + e.h;
    if (e.turnT > 0) e.turnT--;
    if (e.hopT > 0) e.hopT--;
    const pv = e.vx, paused = e.pauseT > 0; if (paused) { e.pauseT--; e.vx = 0; }
    const wasG = e.onGround, h = this.moveX(e);
    if (h) {
      // a 1-tile step with room above: hop onto it instead of turning around
      const bot = Math.floor((e.y + e.h - 0.01) / TS);
      if (hop && wasG && h.ty === bot && h.c !== '^' && !isSolid(this.tile(h.tx, bot - 1)) && this.freeAbove(h.tx, bot, e.h)) { e.vy = -4.4; e.onGround = false; e.blocked = false; e.hopT = 24; }
      else if (e.hopT > 0) e.blocked = false; // still rising past the step: keep pushing forward
      else { e.vx = -e.vx; e.face = -e.face; e.blocked = true; e.turnT = 70; if (e.st === 'walk') e.pauseT = 26; }
    } else e.blocked = false;
    this.moveY(e, false);
    if (!e.onGround) this.landPlats(e, pb, false);
    e.ledge = false;
    if (ledge && e.onGround && e.vx !== 0) {
      const tx = Math.floor((e.vx > 0 ? e.x + e.w + 1 : e.x - 1) / TS), ty = Math.floor((e.y + e.h + 2) / TS), c = this.tile(tx, ty);
      const walkable = k => isSolid(k) || k === '-' || isSlope(k);
      if (!walkable(c) && !isSlope(this.tile(tx, ty - 1)) && !walkable(this.tile(tx, ty + 1)) && !this.platUnder(e)) { e.vx = -e.vx; e.face = -e.face; e.ledge = true; e.turnT = 70; if (e.st === 'walk') e.pauseT = 26; }
    }
    e.idle = paused;
    if (paused && e.vx === 0) e.vx = pv;
  }
  updFoe(e) {
    const D = FOES[e.kind], p = this.player;
    if (e.flash > 0) e.flash--;
    if (e.st === 'dead') { e.tm--; if (D.ai !== 'flyer') { this.gravity(e); this.moveY(e, false); e.x += e.vx; e.vx *= 0.9; } else e.y += 0.2; if (e.tm <= 0) e.dead = true; return; }
    if (e.st === 'hurt') {
      e.tm--;
      if (D.ai === 'flyer') { e.x += e.vx; e.vx *= 0.9; } else { this.gravity(e); if (this.moveX(e)) e.vx = 0; this.moveY(e, false); e.vx *= 0.88; }
      if (e.tm <= 0) { e.st = 'walk'; e.vx = e.face * D.sp; }
      return;
    }
    if (e.burn > 0) {
      e.burn--; if (this.frame % 4 === 0) this.parts.push({ k: 'spk', x: e.x + Math.random() * e.w, y: e.y + e.h * (0.3 + Math.random() * 0.6), vx: 0, vy: -0.9, life: 14, col: '#ff7a1a' });
      if (e.burn === 0) { this.hitFoe(e, 1, 0); if (e.st === 'dead' || e.st === 'hurt') return; }
    }
    if (e.frozen > 0) { e.frozen--; e.vx = 0; if (D.ai !== 'flyer') { this.gravity(e); this.moveY(e, false); } return; }
    const dx = (p.x + p.w / 2) - (e.x + e.w / 2), dy = (p.y + p.h) - (e.y + e.h), adx = Math.abs(dx), sdx = Math.sign(dx) || e.face;
    if (e.cd > 0) e.cd--;
    switch (D.ai) {
      case 'melee':
        if (e.st === 'attack') {
          e.tm--; e.vx = 0;
          if (e.tm === 14) AUDIO.sfx('kick');
          if (e.tm <= 14 && e.tm >= 8 && !this.dead) { const hb = { x: e.face > 0 ? e.x + e.w - 2 : e.x - 18, y: e.y - 2, w: 20, h: e.h + 2 }; if (overlap(hb, p)) this.hurt(e.x + e.w / 2); }
          if (e.tm <= 0) { e.st = 'walk'; e.cd = 55; e.vx = e.face * D.sp; }
          this.walkPhys(e, false);
        } else {
          if (adx < e.w / 2 + 24 && Math.abs(dy) < 22 && e.cd <= 0 && !this.dead) { e.face = sdx; e.st = 'attack'; e.tm = 30; e.vx = 0; }
          else {
            const chase = adx < 130 && Math.abs(dy) < 26 && !this.dead && !(e.turnT > 0);
            if (chase) e.face = sdx;
            e.vx = e.face * D.sp * (chase ? 1.35 : 1);
          }
          this.walkPhys(e, true, true);
        }
        break;
      case 'charger':
        if (e.st === 'charge') { e.vx = e.face * 3.1; this.walkPhys(e, true); if (e.blocked || e.ledge) { e.st = 'stun'; e.tm = 45; e.vx = 0; if (e.blocked) { this.shake = 6; AUDIO.sfx('thud'); } } else if (this.frame % 4 === 0) this.dust(e.x + e.w / 2, e.y + e.h, 1); }
        else if (e.st === 'stun') { e.vx = 0; this.walkPhys(e, false); if (--e.tm <= 0) { e.st = 'walk'; e.vx = e.face * D.sp; } }
        else { e.vx = e.face * D.sp; this.walkPhys(e, true, true); if (!(e.turnT > 0) && adx < 150 && Math.abs(dy) < 22 && sdx === e.face && e.cd <= 0 && !this.dead) { e.st = 'charge'; e.cd = 100; AUDIO.sfx('roar'); } }
        break;
      case 'leaper':
        if (e.onGround) {
          if (e.st === 'leap') { e.st = 'walk'; e.cd = 55; }
          if (adx < 115 && Math.abs(dy) < 50 && e.cd <= 0 && !this.dead && !(e.turnT > 0 && sdx !== e.face)) { e.face = sdx; e.st = 'leap'; e.vy = -4.6; e.vx = e.face * 2.3; e.onGround = false; }
          else e.vx = e.face * D.sp;
        }
        this.walkPhys(e, e.st !== 'leap', e.st !== 'leap');
        break;
      case 'flyer':
        e.ph += 0.05;
        if (adx < 190 && !this.dead) { e.vx = Math.max(-0.95, Math.min(0.95, e.vx + sdx * 0.03)); e.face = sdx; e.by += Math.sign(p.y + 4 - e.by) * 0.25; }
        else { e.vx = e.face * 0.4; }
        e.x += e.vx; e.y = e.by + Math.sin(e.ph) * 10;
        break;
      case 'shooter':
        e.face = sdx; e.vx = 0; this.walkPhys(e, false);
        if (e.st === 'attack') {
          e.tm--;
          if (e.tm === 8) {
            const ox = e.x + e.w / 2 + e.face * 6, oy = e.y + 5;
            if (D.shot === 'arrow') { this.ents.push({ t: 'efire', kind: 'arrow', x: ox - 4, y: oy, w: 10, h: 4, vx: e.face * 3.2, vy: 0, g: 0.015, life: 180, act: true }); AUDIO.sfx('fire'); this.muzzle(ox, oy + 2, '#ffe0a0'); }
            else { const tx = p.x + p.w / 2 - ox, ty2 = p.y + p.h / 2 - oy, d = Math.hypot(tx, ty2) || 1; this.ents.push({ t: 'efire', kind: 'orb', x: ox - 4, y: oy - 4, w: 8, h: 8, vx: tx / d * 1.7, vy: ty2 / d * 1.7, life: 210, act: true }); AUDIO.sfx('spit'); this.muzzle(ox, oy, '#c86bff'); }
          }
          if (e.tm <= 0) { e.st = 'walk'; e.cd = 120; }
        } else if (e.cd <= 0 && adx < 230 && Math.abs(dy) < 120 && !this.dead) { e.st = 'attack'; e.tm = 32; }
        break;
    }
  }
  hitFoe(e, dmg, dir, elem) {
    if (e.st === 'dead') return false;
    const D = FOES[e.kind];
    if (elem === 'stone' && D.shield && dir === -e.face && dmg < 5) { this.text(e.x - 4, e.y - 6, 'SHATTER', '#e0c08e'); this.shake = Math.max(this.shake, 5); for (let i = 0; i < 6; i++) this.parts.push({ k: 'deb', x: e.x + e.w / 2, y: e.y + 8, vx: dir * (0.5 + Math.random() * 2), vy: -1 - Math.random() * 2, life: 30, col: '#8c7a62' }); }
    else if (D.shield && dir && e.st !== 'attack' && e.st !== 'hurt' && dir === -e.face && dmg < 5) {
      e.vx = dir * 1.4; AUDIO.sfx('shell'); for (let i = 0; i < 4; i++) this.parts.push({ k: 'spk', x: e.x + e.w / 2 - dir * 6, y: e.y + 8, vx: -dir * (1 + Math.random()), vy: -Math.random() * 2, life: 14 });
      this.text(e.x - 2, e.y - 6, 'BLOCK', '#cfd8e8'); return false;
    }
    e.hp -= dmg; e.flash = 10;
    for (let i = 0; i < 5; i++) this.parts.push({ k: 'spk', x: e.x + e.w / 2, y: e.y + e.h / 2, vx: (Math.random() - 0.5) * 3 + dir, vy: -Math.random() * 2.5, life: 16 });
    if (e.hp <= 0) {
      e.st = 'dead'; e.tm = 50; e.vy = -2; e.vx = dir * 1.2; AUDIO.sfx('stomp');
      this.save.stats.enemies = (this.save.stats.enemies || 0) + 1;
      for (let i = 0; i < D.coins; i++) { this.parts.push({ k: 'coin', x: e.x + e.w / 2 - 5 + (i - D.coins / 2) * 5, y: e.y - 6, vy: -4 - i * 0.4, life: 26 }); }
      this.save.coins += D.coins; this.coinsGot += D.coins; AUDIO.sfx('coin');
    } else {
      e.st = 'hurt'; e.tm = 14; e.vx = dir * 2.2; if (D.ai !== 'flyer') e.vy = -1.4; AUDIO.sfx('kick');
      if (elem === 'fire' && !(e.burn > 0)) { e.burn = 55; this.text(e.x - 2, e.y - 6, 'BURN', '#ffa040'); }
      else if (elem === 'ice') { e.frozen = 80; this.text(e.x - 2, e.y - 6, 'FROZEN', '#c8f6ff'); }
      else if (elem === 'wind') { e.vx = dir * 4.6; if (D.ai !== 'flyer') e.vy = -2.6; e.tm = 20; }
    }
    return true;
  }
  updItem(e) {
    const pb = e.y + e.h;
    if (e.k === 'feather' || e.k === 'flower' || e.k === 'heart' || e.k === 'star' || e.k === 'life' || e.k === 'shard') {
      this.gravity(e, 0.25, 3); this.moveY(e, false); if (!e.onGround) this.landPlats(e, pb, false);
    }
    e.ph++;
    if (e.y > ROWS * TS + 32) e.dead = true;
  }
  updSlash(e) {
    e.x += e.vx; e.y += e.vy || 0;
    if (this.frame % 3 === 0) this.parts.push({ k: 'spk', x: e.x + e.w / 2 - e.face * 4, y: e.y + e.h / 2 + (Math.random() - 0.5) * e.h * 0.6, vx: -e.face * 0.4, vy: this.blade === 'fire' ? -0.5 : this.blade === 'stone' ? 0.8 : 0, life: 12, col: this.blade === 'steel' ? ARC_COL[e.lv - 1] : BLADE_FX[this.blade].glow });
    if (--e.life <= 0 || isSolid(this.tile(Math.floor((e.x + e.w / 2) / TS), Math.floor((e.y + e.h / 2) / TS)))) { e.dead = true; this.puff(e.x + e.w / 2, e.y + e.h / 2, 3); return; }
    const dmg = e.dmg || 1;
    for (const o of this.ents) {
      if (o.dead || !overlap(o, e) || (e.hits && e.hits.has(o))) continue;
      if (o.t === 'foe' && o.st !== 'dead') { this.hitFoe(o, dmg, Math.sign(e.vx), this.blade); if (!e.pierce) { e.dead = true; return; } e.hits.add(o); }
      else if (o.t === 'boss') { this.hitBoss(o, dmg); e.dead = true; return; }
      else if (o.t === 'efire') { o.dead = true; this.puff(o.x, o.y, 3); if (!e.pierce) { e.dead = true; return; } }
    }
  }

  /* ── bosses ── */
  say(e, line) { if (!line) return; if (Array.isArray(line)) line = line[(Math.random() * line.length) | 0]; e.say = line; e.sayT = 120; }
  updBoss(e) {
    const p = this.player;
    if (!this.locked) return;
    if (e.inv > 0) e.inv--;
    if (e.hurtT > 0) e.hurtT--; if (e.fired > 0) e.fired--; if (e.sayT > 0) e.sayT--;
    if (e.animT > 0 && --e.animT <= 0) e.anim = null;
    if (e.intro > 0) {
      e.intro--; const k = e.kind, t = 140 - e.intro, L = BOSSANIM.LINES[k];
      e.face = p.x + p.w / 2 < e.x + e.w / 2 ? -1 : 1;
      if (k === 0) { this.gravity(e, 0.35, 7); this.moveY(e, true); if (t === 34) { this.shake = 10; AUDIO.sfx('thud'); this.dust(e.x + e.w / 2, e.y + e.h, 10); } }
      if (k === 1) { e.y += (4.5 * TS - e.y) * 0.06; if (t === 50) { e.st = 'hover'; e.anim = 'taunt'; e.animT = 70; AUDIO.sfx('roar'); this.shake = 8; } }
      if (k === 2) { e.introA = Math.min(1, t / 60); e.y = 13 * TS - e.h - 18 + (1 - e.introA) * 26; if (t % 3 === 0) this.parts.push({ k: 'spk', x: e.x + Math.random() * e.w, y: e.y + e.h, vx: 0, vy: -1.2, life: 26, col: '#a35bff' }); if (t === 60) { e.anim = 'laugh'; e.animT = 60; } }
      if (k >= 3) BOSS2.intro(this, e, t);
      if (t === 40) this.say(e, L.intro);
      if (e.intro === 0) { e.introA = null; e.st = 'idle'; e.tm = 40; }
      return;
    }
    if (e.dying) {
      e.dying++;
      if (e.kind >= 3) BOSS2.dying(this, e);
      if (e.kind === 1) { e.y = Math.min(13 * TS - e.h, e.y + 2.2); if (e.dying === 40) { this.shake = 12; AUDIO.sfx('thud'); this.dust(e.x + e.w / 2, e.y + e.h, 14); } }
      if (e.kind === 0 && e.dying === 92) { this.shake = 10; AUDIO.sfx('thud'); this.dust(e.x + e.w / 2 + e.face * 20, e.y + e.h, 14); }
      if (e.kind === 2) { for (let i = 0; i < 2; i++) this.parts.push({ k: 'spk', x: e.x + Math.random() * e.w, y: e.y + Math.random() * e.h, vx: (Math.random() - 0.5) * 0.6, vy: -0.6 - Math.random() * 1.4, life: 30, col: Math.random() < 0.5 ? '#c86bff' : '#6a2fb0' }); }
      if (e.dying % (e.kind === 2 ? 99 : 10) === 0) { this.parts.push({ k: 'boom', x: e.x + Math.random() * e.w, y: e.y + Math.random() * e.h, life: 20 }); AUDIO.sfx('break'); }
      if (e.dying > 110) {
        e.dead = true;
        const cx = (this.arena + Math.floor((this.w - this.arena) / 2)) * TS;
        this.ents.push({ t: 'item', k: 'shard', x: cx, y: 3 * TS, w: 16, h: 16, vx: 0, vy: 0, em: 0, ph: 0, act: true });
        AUDIO.sfx('oneup');
      }
      return;
    }
    const dir = p.x + p.w / 2 < e.x + e.w / 2 ? -1 : 1, rage = 1 - e.hp / e.max;
    e.ph++;
    const ax = this.arena * TS, aw = (this.w - this.arena) * TS, floorY = 13 * TS - e.h;
    if (e.kind >= 3) { BOSS2.act(this, e, dir, rage); if (e.y > ROWS * TS) { e.y = 4 * TS; e.vy = 0; } return; }
    if (e.kind === 0) { // Warlord: stalks, charges, leaps and slams
      this.gravity(e, 0.35, 7);
      if (e.onGround) {
        if (e.st === 'charge') { e.vx = e.face * (2.6 + rage * 0.5); if (--e.tm <= 0) { e.st = 'idle'; e.tm = 80; } }
        else if (e.st === 'windup') { e.vx = 0; if (--e.tm <= 0) { e.st = 'charge'; e.tm = 55; AUDIO.sfx('roar'); } }
        else if (e.st === 'dazed' || e.st === 'stagger') { e.vx *= 0.85; if (--e.tm <= 0) { e.st = 'idle'; e.tm = 50; } }
        else if (e.st === 'retreat') { e.vx = e.face * 1.1; if (--e.tm <= 0) { e.st = 'idle'; e.tm = 60; } }
        else if (e.st === 'swing') { e.vx = 0; if (--e.tm === 12) { this.shockwave(e, 2.4); } if (e.tm <= 0) { e.st = 'idle'; e.tm = 70; } }
        else {
          // he can't spin on a dime: jumping over him buys you a moment to strike his back
          if (dir !== e.face) { e.vx = 0; e.turnT = (e.turnT || 0) + 1; if (e.turnT > 45 - rage * 15) { e.face = dir; e.turnT = 0; } }
          else { e.turnT = 0; e.vx = dir * (0.45 + rage * 0.5); }
          if (--e.tm <= 0 && dir === e.face) {
            const r = (e.ph * 13) % 10;
            if (r < 4) { e.st = 'windup'; e.tm = 40; e.vx = 0; AUDIO.sfx('roar'); }
            else if (r < 7) { e.st = 'swing'; e.tm = 40; }
            else { e.vy = -6.2; e.vx = dir * 1.5; e.tm = 100; e.jumped = true; }
          }
        }
      }
      if (this.moveX(e)) { e.vx = -e.vx; if (e.st === 'charge') { e.st = 'dazed'; e.tm = 90; e.vx = 0; this.shake = 8; AUDIO.sfx('thud'); this.text(e.x + e.w / 2 - 12, e.y - 8, 'DAZED', '#ffd77a'); this.say(e, BOSSANIM.LINES[0].dazed); } else if (e.st === 'retreat') { e.st = 'idle'; e.tm = 40; } }
      const was = e.onGround; this.moveY(e, false);
      if (!was && e.onGround && e.jumped) { e.jumped = false; this.shockwave(e, 2.3); }
    } else if (e.kind === 1) { // Ancient Wyvern: flies, swoops, breathes fire
      const hoverY = 4.5 * TS;
      if (e.st === 'inhale') { e.y += (hoverY - e.y) * 0.05; e.face = dir; if (--e.tm <= 0) { this.bossFire(e, rage > 0.5 ? 5 : 3, 'fireball', 2.2); e.fired = 14; e.st = 'hover'; e.tm = 85; } }
      else if (e.st === 'idle' || e.st === 'hover') {
        e.st = 'hover';
        const tx = ax + aw / 2 + Math.sin(e.ph * 0.016) * (aw / 2 - 60) - e.w / 2;
        e.x += (tx - e.x) * 0.03; e.y += (hoverY + Math.sin(e.ph * 0.05) * 10 - e.y) * 0.05; e.face = dir;
        if (--e.tm <= 0) {
          if ((e.ph >> 5) % 3 === 0) { e.st = 'swoop'; e.tx = p.x - e.w / 2; AUDIO.sfx('roar'); }
          else { e.st = 'inhale'; e.tm = 26; AUDIO.sfx('spit'); }
        }
      } else if (e.st === 'swoop') {
        e.x += (e.tx - e.x) * 0.06; e.y = Math.min(floorY, e.y + 4);
        if (e.y >= floorY) { e.st = 'ground'; e.tm = 70 - rage * 25; this.shockwave(e, 2.4); }
      } else if (e.st === 'ground') { if (--e.tm <= 0) e.st = 'rise'; }
      else if (e.st === 'rise') { e.y -= 2.2; if (e.y <= hoverY) { e.st = 'hover'; e.tm = 80; } }
      e.x = Math.max(ax, Math.min(ax + aw - e.w, e.x));
    } else { // The Necromancer: drifts, blinks around the arena, casts orbs, raises skeletons
      e.face = dir;
      if (e.st === 'cast') { e.y += (floorY - 18 - e.y) * 0.08; if (--e.tm <= 0) { this.bossFire(e, rage > 0.5 ? 5 : 3, 'orb', 1.9); e.fired = 14; e.st = 'idle'; e.tm = 90 - rage * 30; } }
      else if (e.st === 'blink') { if (--e.tm === 15) { e.x = ax + 40 + ((e.ph * 37) % Math.max(40, aw - 120)); } if (e.tm <= 0) { e.st = 'idle'; e.tm = 70; } }
      else {
        e.y += (floorY - 18 + Math.sin(e.ph * 0.05) * 8 - e.y) * 0.08;
        e.x += dir * 0.25;
        if (--e.tm <= 0) {
          const r = (e.ph * 7) % 10;
          if (r < 4) { e.st = 'blink'; e.tm = 30; AUDIO.sfx('spit'); this.puff(e.x + e.w / 2, e.y + e.h / 2, 8); }
          else { e.st = 'cast'; e.tm = 26; }
        }
        if (rage > 0.35 && --e.summon <= 0 && this.ents.filter(o => o.t === 'foe').length < 3) {
          e.summon = 420; const D = FOES.skeleton; e.anim = 'summon'; e.animT = 60; if (!(e.sayT > 0)) this.say(e, 'Rise!');
          this.ents.push({ t: 'foe', kind: 'skeleton', x: e.x + dir * 30, y: 13 * TS - D.h, w: D.w, h: D.h, vx: dir * D.sp, vy: 0, face: dir, hp: D.hp, st: 'walk', tm: 0, cd: 60, flash: 0, ph: 0, by: 0, act: true });
          this.puff(e.x + dir * 30, 13 * TS - 10, 8);
        }
      }
      e.x = Math.max(ax, Math.min(ax + aw - e.w, e.x));
    }
    if (e.y > ROWS * TS) { e.y = 4 * TS; e.vy = 0; }
  }
  shockwave(e, sp) {
    this.shake = 12; AUDIO.sfx('thud');
    this.ents.push({ t: 'wave', x: e.x - 10, y: e.y + e.h - 10, w: 10, h: 10, vx: -sp, life: 70, act: true });
    this.ents.push({ t: 'wave', x: e.x + e.w, y: e.y + e.h - 10, w: 10, h: 10, vx: sp, life: 70, act: true });
    this.dust(e.x + e.w / 2, e.y + e.h, 8);
  }
  bossFire(e, n, kind, sp) {
    const p = this.player, cx = e.x + e.w / 2 + (e.kind === 1 ? e.face * 26 : 0), cy = e.y + (e.kind === 1 ? 8 : 12);
    const base = Math.atan2(p.y + p.h / 2 - cy, p.x + p.w / 2 - cx);
    for (let i = 0; i < n; i++) { const a = base + (i - (n - 1) / 2) * 0.28; this.ents.push({ t: 'efire', kind, x: cx - 4, y: cy - 4, w: 8, h: 8, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 220, act: true }); }
    this.muzzle(cx, cy, kind === 'fireball' ? '#ff8a2a' : '#c86bff');
    AUDIO.sfx('spit');
  }
  hitBoss(e, dmg) {
    if (e.inv > 0 || e.dying || e.intro > 0) return false;
    const before = e.hp / e.max;
    e.hp -= dmg; e.inv = 26; e.hurtT = 14; AUDIO.sfx('bosshit'); this.shake = 6; if (e.kind >= 3) BOSS2.onHit(this, e);
    const L = BOSSANIM.LINES[e.kind], now = e.hp / e.max;
    if (e.hp > 0 && before > 0.35 && now <= 0.35) { this.say(e, L.rage); e.anim = 'taunt'; e.animT = 60; this.shake = 12; AUDIO.sfx('roar'); }
    else if (e.hp > 0 && before > 0.6 && now <= 0.6) this.say(e, L.half);
    if (e.kind === 0 && e.st !== 'charge' && e.st !== 'dazed' && e.onGround) { e.st = 'stagger'; e.tm = 22; e.vx = (Math.sign(e.x + e.w / 2 - this.player.x - this.player.w / 2) || 1) * 2.2; }
    // a healing potion drops at two-thirds and one-third health
    for (const th of [2 / 3, 1 / 3]) if (before > th && e.hp / e.max <= th && e.hp > 0) {
      const ax = this.arena * TS, aw = (this.w - this.arena) * TS, px = this.player.x < ax + aw / 2 ? ax + 24 : ax + aw - 40;
      this.ents.push({ t: 'item', k: 'heart', x: px, y: 6 * TS, w: 16, h: 16, vx: 0, vy: 0, em: 0, ph: 0, act: true }); this.text(px - 4, 6 * TS - 6, '+♥', '#ff7a8a');
    }
    for (let i = 0; i < 6; i++) this.parts.push({ k: 'spk', x: e.x + e.w / 2, y: e.y + e.h / 2, vx: (Math.random() - 0.5) * 4, vy: -Math.random() * 3, life: 18 });
    if (e.hp <= 0) {
      e.hp = 0; e.dying = 1; e.anim = null; AUDIO.stop(); AUDIO.sfx('roar'); EVENTS.emit('BossDefeated', { kind: e.kind }); this.say(e, BOSSANIM.LINES[e.kind].death);
      for (const o of this.ents) if (o !== e && (o.t === 'foe' || o.t === 'efire' || o.t === 'wave')) { if (o.t === 'foe') this.hitFoe(o, 99, 0); else o.dead = true; }
    }
    return true;
  }

  /* ── player vs world ── */
  interact(inp) {
    const p = this.player;
    if (this.dead || this.clear) return;
    const ph = { x: p.x + 2, y: p.y + 4, w: p.w - 4, h: p.h - 5 }; // forgiving hurtbox
    for (const e of this.ents) {
      if (e.dead) continue;
      if (e.t === 'pend') { this.pendHit(e); continue; }
      const hostile = e.t === 'foe' || e.t === 'boss' || e.t === 'efire' || e.t === 'wave' || e.t === 'fx';
      if (!overlap(hostile ? ph : p, e)) continue;
      // touching an enemy only hurts if you touch its body, not the edges of its art (much fairer to jump over)
      if ((e.t === 'foe' || e.t === 'boss') && p.star <= 0) {
        const ix = e.t === 'boss' ? (e.kind === 0 ? 7 : 6) : 2, it = e.t === 'boss' ? (e.kind === 0 ? 14 : 6) : 3;
        if (!overlap(p, { x: e.x + ix, y: e.y + it, w: e.w - ix * 2, h: e.h - it })) continue;
      }
      switch (e.t) {
        case 'foe':
          if (e.st === 'dead') break;
          if (p.star > 0) { this.hitFoe(e, 99, Math.sign(e.x - p.x) || 1); break; }
          if (p.dash > 0 || e.frozen > 0) break;
          { const hp0 = p.hp; this.hurt(e.x + e.w / 2); if (p.hp < hp0) { const away = Math.sign(e.x - p.x) || e.face; e.face = away; e.vx = away * Math.abs(e.vx || 0.5); e.turnT = 90; e.cd = 90; if (e.st === 'attack' || e.st === 'charge') e.st = 'walk'; } }
          break;
        case 'wave': this.hurt(e.x + 5); break;
        case 'fx': if (e.hotNow && !e.harmless && p.dash <= 0) this.hurt(e.x + e.w / 2); break;
        case 'efire': if (p.star > 0 || p.dash > 0) { e.dead = true; break; } this.hurt(e.x + 4); e.dead = true; break;
        case 'crush':
          if (p.onGround && p.y + p.h <= e.y + 1) break;
          if (p.vy > 0 && p.prevB <= e.y + 6) break;
          p.x = (p.x + p.w / 2 < e.x + e.w / 2) ? e.x - p.w : e.x + e.w; p.vx = 0;
          if (e.st === 'fall' || e.st === 'land' || p.y + 4 > e.y) this.hurt(e.x + e.w / 2);
          break;
        case 'item': this.pickItem(e); break;
        case 'rune':
          e.dead = true; this.runes[e.i] = true; AUDIO.sfx('rune'); EVENTS.emit('RuneCollected', { i: e.i }); JUICE.pulse([0.5, 0.8, 1], 0.25); this.text(e.x - 4, e.y - 6, e.ghost ? '◆' : 'RUNE!', '#8fd8ff');
          for (let i = 0; i < 8; i++) this.parts.push({ k: 'spk', x: e.x + 7, y: e.y + 7, vx: Math.cos(i) * 2, vy: Math.sin(i) * 2, life: 20 });
          break;
        case 'check': if (!e.on) { e.on = true; this.checkpoint = { x: e.tx, y: e.ty }; AUDIO.sfx('check'); this.text(e.x - 14, e.y - 8, 'CHECKPOINT', '#ffd77a'); p.hp = Math.max(p.hp, this.maxHp); } break;
        case 'boss':
          if (e.dying) break;
          if (p.star > 0) { this.hitBoss(e, 1); break; }
          if (p.dash > 0) break;
          { const hp0 = p.hp; this.hurt(e.x + e.w / 2); if (p.hp < hp0 && e.kind === 0) { e.st = 'retreat'; e.tm = 70; e.face = Math.sign(e.x - p.x) || 1; e.anim = 'laugh'; e.animT = 50; } if (p.hp < hp0 && e.kind >= 3 && e.onGround) { e.st = 'rest'; e.tm = 45; e.vx = 0; } }
          break;
      }
    }
  }
  pendHit(e) {
    const p = this.player, L = 46, bx = e.cx + Math.sin(e.ang) * L, by = e.cy + Math.cos(e.ang) * L;
    const nx = Math.max(p.x, Math.min(bx, p.x + p.w)), ny = Math.max(p.y, Math.min(by, p.y + p.h));
    if ((nx - bx) ** 2 + (ny - by) ** 2 < 100) this.hurt(bx);
  }
  pickItem(e) {
    if (e.pop && e.vy < 0) return;
    e.dead = true;
    const p = this.player;
    switch (e.k) {
      case 'heart': if (p.hp < this.maxHp) { p.hp++; AUDIO.sfx('power'); this.text(p.x - 2, p.y - 8, '+♥', '#ff7a8a'); } else { this.addCoin(5); this.text(p.x, p.y - 8, '+5', '#ffd23f'); } break;
      case 'flower':
        p.arc = Math.min(3, p.arc + 1);
        AUDIO.sfx('power'); this.text(p.x - 18, p.y - 8, 'ARCANE BLADE ' + ['I', 'II', 'III'][p.arc - 1], '#8fd8ff'); this.puff(p.x + 6, p.y + 12, 8); break;
      case 'feather': this.setPower(3); // Wind stacks with the Arcane Blade
        AUDIO.sfx('feather'); this.text(p.x - 12, p.y - 8, 'WIND ELIXIR', '#9bffb0'); break;
      case 'star': p.star = 600; AUDIO.sfx('power'); AUDIO.play('star'); break;
      case 'life': this.save.lives++; AUDIO.sfx('oneup'); this.text(p.x - 4, p.y - 10, '1UP', '#7dff9a'); break;
      case 'shard': this.startClear('boss'); break;
    }
  }
  setPower(n) { const p = this.player; p.power = n; this.puff(p.x + 6, p.y + p.h / 2, 6); }
  hurt(fromX) {
    const p = this.player;
    if (p.inv > 0 || p.star > 0 || p.dash > 0 || this.clear || this.dead) return;
    const kb = fromX == null ? -p.face : (p.x + p.w / 2 < fromX ? -1 : 1);
    if (p.shield > 0) { p.shield = 0; p.inv = 90; AUDIO.sfx('shell'); this.text(p.x - 10, p.y - 10, 'PAULDRON!', '#cfd8e8'); p.vx = kb * 2; return; }
    p.hp--; EVENTS.emit('PlayerTookDamage', { x: p.x + p.w / 2, y: p.y + p.h / 2, hp: p.hp });
    this.hitSpark(p.x + p.w / 2, p.y + p.h / 2, '#ff5a5a', 8);
    { const b = this.boss; if (b && this.locked && !b.dying && !(b.sayT > 0) && Math.random() < 0.6) { this.say(b, BOSSANIM.LINES[b.kind].hit); if (b.kind === 2) { b.anim = 'laugh'; b.animT = 45; } } }
    if (p.arc > 0) { p.arc--; this.text(p.x - 14, p.y - 14, p.arc ? 'ARCANE ' + ['I', 'II'][p.arc - 1] : 'ARCANE LOST', '#9aa8c0'); }
    if (p.hp <= 0) {
      if (this.phoenix) { this.phoenix = false; p.hp = 1; p.inv = 150; AUDIO.sfx('feather'); this.text(p.x - 10, p.y - 10, 'PHOENIX!', '#ffb347'); return; }
      this.die(); return;
    }
    p.inv = 120; p.hurtT = 22; p.vx = kb * 2.6; p.vy = -3.2; p.onGround = false; p.atk = 0;
  }
  die() {
    if (this.dead || this.clear) return;
    const p = this.player;
    this.dead = { t: 0 }; p.vx = 0; p.vy = -4; p.star = 0; p.hp = 0; EVENTS.emit('PlayerDied', { x: p.x, y: p.y });
    AUDIO.play('die');
    this.save.stats.deaths = (this.save.stats.deaths || 0) + 1;
  }
  updDead() {
    const p = this.player, d = this.dead; d.t++;
    if (d.t < 40) { p.vy += 0.3; p.y += Math.min(p.vy, 4); if (p.y + p.h > ROWS * TS + 40) p.vy = 0; }
    if (d.t === 150 && this.hooks.onDeath) this.hooks.onDeath();
  }
  startClear(kind) {
    if (this.clear) return;
    const p = this.player;
    this.clear = { t: 0, kind, card: null }; if (kind === 'goal') { this.goalLit = 1; AUDIO.sfx('check'); }
    p.inv = 0; p.star = 0; p.atk = 0; p.dash = 0;
    AUDIO.play(kind === 'boss' ? 'world' : 'clear');
  }
  updClear() {
    const c = this.clear, p = this.player; c.t++;
    if (this.goalLit) this.goalLit++;
    p.vx = c.kind === 'goal' && c.t > 40 && c.t < 110 ? 1.2 : 0; if (c.kind === 'goal') p.face = 1;
    p.phase += Math.abs(p.vx) * 0.085;
    this.gravity(p, 0.42, 5); p.prevB = p.y + p.h;
    if (this.moveX(p)) p.vx = 0;
    this.moveY(p, false); if (!p.onGround) this.landPlats(p, p.prevB, false);
    this.updCam();
    const end = c.kind === 'boss' ? 260 : 200;
    if (c.t >= end && !this.doneCalled) {
      this.doneCalled = true;
      if (this.hooks.onClear) this.hooks.onClear({ runes: this.runes.slice(), card: null, kind: c.kind, power: p.power, arc: p.arc, coins: this.coinsGot });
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
      else if (q.k === 'pt') { q.x += q.vx; q.y += q.vy; q.vy += q.g || 0; if (q.dr) { q.vx *= q.dr; q.vy *= q.dr; } }
    }
    this.parts = this.parts.filter(q => q.life > 0);
  }
  hud() {
    const p = this.player;
    return { arc: p.arc, lives: this.save.lives, coins: this.save.coins, runes: this.runes, prev: this.prev, power: p.power, star: p.star > 0, shield: p.shield > 0,
      hp: Math.max(0, p.hp), maxHp: this.maxHp, dash: p.dashCd > 0 ? 1 - p.dashCd / (this.save.upg.dash ? 26 : 46) : 1,
      boss: this.locked && this.boss && !this.boss.dead ? { name: BOSSES[this.def.boss].name, hp: this.boss.hp / this.boss.max } : this.mini && this.mini.st !== 'dead' ? { name: this.mini.name, hp: Math.max(0, this.mini.hp) / this.mini.max } : null };
  }

  /* ── drawing ── */
  /* interpolated drawing: show everything where it is between the last two physics steps (smooth at any refresh rate) */
  lerpAll(alpha) {
    const moved = [], L = (o) => { if (o._px === undefined) return; const dx = o.x - o._px, dy = o.y - o._py; if (Math.abs(dx) > 40 || Math.abs(dy) > 40) return; moved.push([o, o.x, o.y]); o.x = o._px + dx * alpha; o.y = o._py + dy * alpha; };
    L(this.player); for (const e of this.ents) L(e);
    return () => { for (const [o, x, y] of moved) { o.x = x; o.y = y; } };
  }
  draw(ctx, VW, VH, alpha = 1) {
    const restore = alpha < 1 ? this.lerpAll(alpha) : null;
    try { this.drawFrame(ctx, VW, VH, alpha); } finally { if (restore) restore(); }
  }
  drawFrame(ctx, VW, VH, alpha) {
    this.vw = VW;
    const S = ART.S, f = this.frame, st = this.st, sty = this.style;
    ctx.setTransform(S, 0, 0, S, 0, 0);
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    const maxY = Math.max(0, ROWS * TS - VH), lerp = (a, b) => (a == null || !isFinite(a) || Math.abs(b - a) > 60 ? b : a + (b - a) * alpha);
    if (this.camY == null) this.updCam();
    const cam = lerp(this._pcam, this.cam), camY = Math.max(0, Math.min(maxY, lerp(this._pcamY, isFinite(this.camY) ? this.camY : maxY)));
    const J = JUICE.shake(CLOCK.time); // trauma shake: offset + a touch of camera roll
    this.lights = []; this.viewCam = cam; this.viewCamY = camY; this.viewShake = J;
    SPR.background(ctx, sty, cam, camY, VW, VH, f);
    ctx.save(); ctx.translate(VW / 2, VH / 2); ctx.rotate(J.r); ctx.translate(-VW / 2 - cam + J.x, -VH / 2 - camY + J.y);
    const x0 = Math.max(0, Math.floor(cam / TS) - 2), x1 = Math.min(this.w - 1, Math.floor((cam + VW) / TS) + 2);
    const L = cam - 80, R = cam + VW + 80;
    const prop = (d) => { const s = (PROP_H[d.k] || 14) / SPR.size(d.k, 0)[1]; SPR.draw(ctx, d.k, 0, d.x, d.y, s, 1); };
    for (const d of this.deco) if (d.layer === 0 && d.x > L && d.x < R) prop(d);
    const hz = st.hazard;
    for (let ty = 0; ty < ROWS; ty++) for (let tx = x0; tx <= x1; tx++) { const c = this.t[ty][tx]; if (isTerr(c) && !isSlope(c) && (!isTerr(this.tile(tx + 1, ty)) || !isTerr(this.tile(tx, ty + 1)))) ctx.rect(tx * TS + 3, ty * TS + 4, TS, TS); }
    ctx.fill();
    for (let ty = 0; ty < ROWS; ty++) for (let tx = x0; tx <= x1; tx++) {
      const c = this.t[ty][tx];
      if (c === '.' || c === 'H' || c === 'N') continue;
      const X = tx * TS; let Y = ty * TS;
      if (isTerr(c)) {
        const up = this.tile(tx, ty - 1), dn = ty >= ROWS - 1 ? '#' : this.tile(tx, ty + 1);
        const lt = tx <= 0 ? '#' : this.tile(tx - 1, ty), rt = tx >= this.w - 1 ? '#' : this.tile(tx + 1, ty);
        const mask = (isTerr(up) ? 0 : 1) | (isTerr(rt) ? 0 : 2) | (isTerr(dn) ? 0 : 4) | (isTerr(lt) ? 0 : 8);
        let depth = 0; if (!isSlope(c)) for (let k = 1; k <= 4; k++) { if (isTerr(this.tile(tx, ty - k))) depth++; else break; }
        ART.stamp(ctx, SPR.terrain(sty, c, mask, depth, Math.floor(hash2(tx, ty) * 4)), X, Y);
        continue;
      }
      if (c === '|' || c === '!') { this.drawLadder(ctx, X, Y, c === '!'); continue; }
      if (c === '>' || c === '<') { this.drawConveyor(ctx, X, Y, c === '>' ? 1 : -1, f); continue; }
      if (c === 'Q' || c === '%') { this.drawGate(ctx, X, Y, c === '%', this.tile(tx, ty - 1) !== c); continue; }
      if (c === '+') continue;
      const bk = this.bumps.get(tx + ',' + ty); if (bk) Y -= Math.sin((10 - bk) / 10 * Math.PI) * 4;
      if (c === 'C') { this.drawCoin(ctx, X + 8, Y + 8, f + tx * 5); continue; }
      if (c === 'w') {
        const top = this.tile(tx, ty - 1) !== 'w';
        ctx.fillStyle = ART.rgba(hz[0], 0.88); ctx.fillRect(X - 0.3, Y + (top ? 3 : 0), 16.6, top ? 13 : 16);
        if (top) {
          ctx.fillStyle = hz[1]; ctx.beginPath(); ctx.moveTo(X - 0.3, Y + 6);
          for (let u = 0; u <= 16; u += 2) ctx.lineTo(X + u, Y + 3 + Math.sin((X + u) * 0.25 + f * 0.08) * 1.2);
          ctx.lineTo(X + 16.3, Y + 6); ctx.closePath(); ctx.fill();
          if (hz[0] === '#ff6a1f') ART.glow(ctx, X + 8, Y + 4, 18, '#ff7a1f', 0.25);
        }
        continue;
      }
      SPR.block(ctx, sty, c, X, Y, f);
    }
    this.drawAO(ctx, x0, x1);
    for (const d of this.deco) if (d.layer === 1 && d.x > L && d.x < R) { prop(d); if (d.k === 'brazier') ART.glow(ctx, d.x, d.y - 22, 26, '#ffb347', 0.45 + 0.1 * Math.sin(f * 0.2 + d.x)); }
    if (this.goalX != null) this.drawGoal(ctx);
    for (const e of this.ents) {
      if ((e.x + (e.w || 16) < L || e.x > R) && e.t !== 'pend') continue;
      switch (e.t) {
        case 'plat': {
          if (e.k === 'blink' || e.k === 'crumble') { this.drawBlock2(ctx, e, f); break; }
          const k = e.k === 'fall' ? st.faller : st.mover, [w, h] = SPR.size(k, 0), s = 50 / w, shk = e.k === 'fall' && e.tm > 0 ? Math.sin(f * 1.7) * 0.6 : 0;
          SPR.box(ctx, k, 0, e.x - 1 + shk, e.y - 3, 50, h * s); break;
        }
        case 'spring': { const sq = e.sq > 0 ? Math.sin(e.sq / 10 * Math.PI) * 4 : 0; const [w, h] = SPR.size('mushroom', 0); ctx.save(); ctx.translate(e.x + 8, e.y + 16); ctx.scale(1 + sq * 0.05, 1 - sq * 0.06); SPR.box(ctx, 'mushroom', 0, -11, -h * 22 / w, 22, h * 22 / w); ctx.restore(); break; }
        case 'check': { if (e.on) ART.glow(ctx, e.x + 16, e.y + 4, 30, '#ffc65a', 0.55 + 0.1 * Math.sin(f * 0.2)); SPR.draw(ctx, 'lamp2', 0, e.x + 6, e.y + 33, 44 / SPR.size('lamp2', 0)[1], 1, e.on ? 1 : 0.75); if (!e.on) { ctx.fillStyle = 'rgba(10,10,30,0.25)'; } break; }
        case 'pend': this.drawPend(ctx, e); break;
      }
    }
    for (const e of this.ents) {
      if (e.x + (e.w || 16) < L || e.x > R) continue;
      switch (e.t) {
        case 'foe': this.drawFoe(ctx, e); break;
        case 'crush': { const [w, h] = SPR.size('spikeblock', 0), s = 32 / w; SPR.box(ctx, 'spikeblock', 0, e.x - 1, e.y + 30 - h * s, 32, h * s); if (e.st !== 'wait') ART.glow(ctx, e.x + 15, e.y + 10, 16, '#ff4a2a', 0.25); break; }
        case 'item': this.drawItem(ctx, e); break;
        case 'rune': { const bob = Math.sin(f * 0.06 + e.i) * 1.5; ART.glow(ctx, e.x + 7, e.y + 7 + bob, 20, e.ghost ? '#6a7aa0' : '#5fc8ff', 0.55 + 0.15 * Math.sin(f * 0.08)); SPR.draw(ctx, 'gemblue', 0, e.x + 7, e.y + 16 + bob, 17 / SPR.size('gemblue', 0)[1], 1, e.ghost ? 0.45 : 1); break; }
        case 'boss': this.drawBoss(ctx, e); break;
        case 'turret': this.drawTurret(ctx, e, f); break;
        case 'nest': this.drawNest(ctx, e, f); break;
        case 'wave': { ART.glow(ctx, e.x + 5, e.y + 7, 14, '#ff7a1a', 0.55); ctx.fillStyle = 'rgba(255,190,110,0.95)'; for (let i = 0; i < 4; i++) { ART.blob(ctx, e.x + 5 + (i - 1.5) * 3, e.y + 9 - i * 2 - Math.abs(Math.sin(f * 0.5 + i)) * 2.5, 3.2, 3.2); ctx.fill(); } break; }
      }
    }
    this.drawPlayer(ctx);
    for (const e of this.ents) if (e.t === 'pfire' || e.t === 'efire') this.drawShot(ctx, e);
    for (const e of this.ents) if (e.t === 'fx') BOSS2.drawFx(this, ctx, e);
    for (const d of this.deco) if (d.layer === 2 && d.x > L && d.x < R) prop(d);
    this.drawParts(ctx);
    ctx.restore();
    ART.drawAmbient(ctx, st.amb, cam, VW, VH, f);
    if (!FX.active()) ART.vignette(ctx, VW, VH, !!st.dark);
    this.gatherLights(VW, VH);
  }
  /* ── Mega Man-style level pieces ── */
  drawLadder(ctx, X, Y, top) {
    const vine = this.style === 'forest' || this.style === 'grove', rail = vine ? '#3f7a2a' : '#6b4a2a', rung = vine ? '#5aa03a' : '#9a7044';
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(X + 3, Y + 1, 11, 16);
    ctx.fillStyle = rail; ctx.fillRect(X + 2, Y, 2, 16); ctx.fillRect(X + 12, Y, 2, 16);
    ctx.fillStyle = rung; for (let k = 2; k < 16; k += 5) ctx.fillRect(X + 2, Y + k, 12, 1.6);
    if (vine) { ctx.fillStyle = '#6cc04a'; ART.blob(ctx, X + 3, Y + 6, 2.2, 1.4); ctx.fill(); ART.blob(ctx, X + 13, Y + 12, 2.2, 1.4); ctx.fill(); }
    if (top) { ctx.fillStyle = rung; ctx.fillRect(X + 1, Y, 14, 2); }
  }
  drawConveyor(ctx, X, Y, dir, f) {
    ctx.fillStyle = '#2c2630'; ctx.fillRect(X, Y, 16, 16); ctx.fillStyle = '#4a4252'; ctx.fillRect(X, Y, 16, 5);
    ctx.fillStyle = '#ffb43a'; const off = ((f * 0.85 * dir) % 8 + 8) % 8;
    for (let k = -8; k < 16; k += 8) { const x = X + k + off; ctx.beginPath(); ctx.moveTo(x + (dir > 0 ? 0 : 5), Y + 0.8); ctx.lineTo(x + (dir > 0 ? 5 : 0), Y + 2.5); ctx.lineTo(x + (dir > 0 ? 0 : 5), Y + 4.2); ctx.fill(); }
    ctx.fillStyle = '#16121a'; ART.blob(ctx, X + 4, Y + 11, 2.5, 2.5); ctx.fill(); ART.blob(ctx, X + 12, Y + 11, 2.5, 2.5); ctx.fill();
  }
  drawGate(ctx, X, Y, closed, top) { // portcullis: raised (open) or slammed down (closed)
    ctx.fillStyle = '#2a2430'; if (top) ctx.fillRect(X - 1, Y, 18, 3);
    if (!closed) { if (top) { ctx.fillStyle = '#5a5060'; for (let k = 2; k < 16; k += 4) ctx.fillRect(X + k, Y + 3, 1.6, 4); } return; }
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(X, Y, 16, 16);
    ctx.fillStyle = '#7a7080'; for (let k = 2; k < 16; k += 4) ctx.fillRect(X + k, Y, 1.8, 16);
    ctx.fillStyle = '#5a5060'; ctx.fillRect(X, Y + 7, 16, 1.6);
  }
  drawBlock2(ctx, e, f) {
    if (e.k === 'blink') {
      const col = ['#5fd8ff', '#ffd25a', '#ff6ad0'][e.g];
      if (!e.on) { ctx.strokeStyle = ART.rgba(col, 0.3); ctx.lineWidth = 0.6; ctx.setLineDash([2, 2]); ctx.strokeRect(e.x + 1, e.y + 1, 14, 14); ctx.setLineDash([]); return; }
      if (e.warn && (f >> 2) % 2) return;
      SPR.block(ctx, this.style, 'B', e.x, e.y, f); ctx.strokeStyle = col; ctx.lineWidth = 1; ctx.strokeRect(e.x + 0.5, e.y + 0.5, 15, 15); ART.glow(ctx, e.x + 8, e.y + 8, 12, col, 0.25);
    } else {
      if (!e.plat) return;
      const sh = e.tm > 0 ? Math.sin(f * 2.1) * 0.8 : 0;
      SPR.block(ctx, this.style, 'B', e.x + sh, e.y, f); ctx.strokeStyle = 'rgba(20,10,10,0.75)'; ctx.lineWidth = 0.7;
      ctx.beginPath(); ctx.moveTo(e.x + 3 + sh, e.y + 2); ctx.lineTo(e.x + 8 + sh, e.y + 8); ctx.lineTo(e.x + 6 + sh, e.y + 14); ctx.moveTo(e.x + 8 + sh, e.y + 8); ctx.lineTo(e.x + 13 + sh, e.y + 6); ctx.stroke();
    }
  }
  drawTurret(ctx, e, f) {
    const hot = e.cd < 20, fl = e.flash > 0;
    ctx.fillStyle = fl ? '#ffffff' : '#3a3440'; ART.rr(ctx, e.x + 1, e.y, 14, 12, 2); ctx.fill();
    ctx.fillStyle = fl ? '#ffffff' : '#24202a'; ctx.fillRect(e.face > 0 ? e.x + 11 : e.x - 3, e.y + 3, 8, 6);
    ctx.fillStyle = '#ff6a1a'; ART.blob(ctx, e.x + 8, e.y + 6, 2, 2); ctx.fill();
    if (hot) ART.glow(ctx, e.x + 8 + e.face * 11, e.y + 6, 10, '#ff8a2a', 0.6 * (1 - e.cd / 20));
  }
  drawNest(ctx, e, f) {
    const cx = e.x + e.w / 2, cy = e.y + e.h / 2;
    ART.glow(ctx, cx, cy, 22, e.flash > 0 ? '#ffffff' : '#8a3aff', 0.45 + 0.1 * Math.sin(f * 0.1));
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(f * 0.05); ctx.strokeStyle = '#c88bff'; ctx.lineWidth = 1.2;
    for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(0, 0, 4 + k * 2.6, k * 2, k * 2 + 3.6); ctx.stroke(); }
    ctx.restore(); ctx.fillStyle = '#12081e'; ART.blob(ctx, cx, cy, 3.4, 3.4); ctx.fill();
  }
  /* ambient occlusion: soft shadow under overhangs and in inner corners. Found once per level, drawn with cached gradients */
  aoGrad(kind) {
    const k = 'ao' + kind; if (Run[k]) return Run[k];
    const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d');
    const gr = kind === 'top' ? g.createLinearGradient(0, 0, 0, 32) : kind === 'left' ? g.createLinearGradient(0, 0, 32, 0) : g.createLinearGradient(32, 0, 0, 0);
    gr.addColorStop(0, 'rgba(0,0,0,0.3)'); gr.addColorStop(0.55, 'rgba(0,0,0,0.08)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 32, 32); return (Run[k] = c);
  }
  buildAO() {
    this.ao = [];
    for (let ty = 1; ty < ROWS; ty++) for (let tx = 0; tx < this.w; tx++) {
      const c = this.t[ty][tx]; if (isTerr(c) || c === 'w') continue;
      const up = this.tile(tx, ty - 1); if (isTerr(up) && !isSlope(up)) this.ao.push([tx, ty, 'top']);
      if (isTerr(this.tile(tx, ty + 1))) { const l = this.tile(tx - 1, ty), r = this.tile(tx + 1, ty); if (isTerr(l) && !isSlope(l)) this.ao.push([tx, ty, 'left']); if (isTerr(r) && !isSlope(r)) this.ao.push([tx, ty, 'right']); }
    }
  }
  drawAO(ctx, x0, x1) {
    if (!this.ao) this.buildAO();
    for (const [tx, ty, k] of this.ao) { if (tx < x0 || tx > x1) continue; const X = tx * TS, Y = ty * TS; if (k === 'top') ctx.drawImage(this.aoGrad('top'), X, Y, TS, 11); else if (k === 'left') ctx.drawImage(this.aoGrad('left'), X, Y, 8, TS); else ctx.drawImage(this.aoGrad('right'), X + TS - 8, Y, 8, TS); }
  }
  /* HD-2D depth: layer 0 = misty silhouettes behind the action (parallax 0.45), layer 1 = dark blurred occluders in front (parallax 1.5) */
  drawDepthLayer(ctx, VW, VH, cam, camY, layer) {
    if (layer === 0) { // cached strip: drawn once per world style, then just copied with parallax
      const key = 'mid_' + this.style + '_' + Math.round(ART.S * 4);
      if (!Run.strips) Run.strips = {};
      let strip = Run.strips[key];
      if (!strip) {
        const SW = 600, S = ART.S; strip = document.createElement('canvas'); strip.width = Math.ceil(SW * S); strip.height = Math.ceil(VH * S);
        const g = strip.getContext('2d'); g.scale(S, S); this.drawDepthLayer(g, SW, VH, 0, 0, 2); Run.strips[key] = strip; strip.sw = SW;
      }
      const par = 0.45, off = -((cam * par) % strip.sw), yo = -camY * 0.3;
      for (let x = off; x < VW; x += strip.sw) ctx.drawImage(strip, x, yo, strip.sw, VH);
      return;
    }
    if (layer === 2) layer = 0; // render the strip contents
    const look = (FX.LOOK[this.style] || {}), fog = look.fog || [0.4, 0.45, 0.6], kind = { forest: 'tree', grove: 'stal', ruins: 'col', halls: 'stal', castle: 'spire', crypt: 'col', glacier: 'ice', glacierdeep: 'stal' }[this.style] || 'col';
    const par = layer ? 1.5 : 0.45, sp = layer ? 520 : 150, ox = cam * par, i0 = 0, i1 = Math.floor(VW / sp) - 1;
    const yo = -camY * (layer ? 1.2 : 0.3);
    ctx.save();
    for (let i = i0; i <= i1; i++) {
      const h = hash2(i, layer + 7), h2 = hash2(i + 31, layer + 3); if (layer && h < 0.55) continue;
      const x = i * sp - ox + h2 * sp * 0.5;
      if (layer) { // near: dark, soft-edged shapes at the screen bottom or top
        const top = false, w = 40 + h * 44, hh = 24 + h2 * 22, y = VH - hh + 12;
        const g = ctx.createLinearGradient(0, top ? y + hh : y, 0, top ? y : y + hh); g.addColorStop(0, 'rgba(4,6,10,0)'); g.addColorStop(0.5, 'rgba(4,6,10,0.6)'); g.addColorStop(1, 'rgba(4,6,10,0.85)');
        ctx.fillStyle = g; ctx.beginPath();
        if (kind === 'tree' || kind === 'stal') { for (let k = 0; k < 4; k++) { const cx = x + k * w * 0.28, r = w * (0.22 + 0.1 * hash2(i, k)); ctx.moveTo(cx + r, top ? y + 6 : y + hh); ctx.ellipse(cx, top ? y + 6 : y + hh * 0.6, r, hh * 0.7, 0, 0, 6.283); } }
        else { ctx.rect(x, y, w * 0.35, hh); ctx.rect(x + w * 0.5, y + hh * 0.3, w * 0.25, hh); }
        ctx.fill();
      } else { // far: silhouettes tinted by the fog colour (atmospheric perspective)
        const col = `rgba(${Math.round(fog[0] * 60)},${Math.round(fog[1] * 60)},${Math.round(fog[2] * 70)},${0.26 + h * 0.12})`, base = VH * 0.82 + yo;
        ctx.fillStyle = col; ctx.beginPath();
        if (kind === 'tree') { const th = 70 + h * 60, w = 16 + h * 10; ctx.rect(x - 2, base - 10, 4, 50); for (let k = 0; k < 3; k++) { const ty = base - th + k * th * 0.28, ww = w * (0.55 + k * 0.3); ctx.moveTo(x, ty - 8); ctx.lineTo(x + ww, ty + th * 0.34); ctx.lineTo(x - ww, ty + th * 0.34); ctx.closePath(); } }
        else if (kind === 'stal') { const w = 8 + h * 10, l = 30 + h * 50; ctx.moveTo(x - w, -2); ctx.lineTo(x + w, -2); ctx.lineTo(x, l + yo * 0.5); ctx.closePath(); if (h2 > 0.5) { ctx.moveTo(x + 40 - w, base + 40); ctx.lineTo(x + 40 + w, base + 40); ctx.lineTo(x + 40, base - l * 0.8); ctx.closePath(); } }
        else if (kind === 'ice') { const w = 10 + h * 12, l = 50 + h * 60; ctx.moveTo(x - w, base + 40); ctx.lineTo(x + w * 0.3, base - l); ctx.lineTo(x + w, base + 40); ctx.closePath(); ctx.moveTo(x + w, base + 40); ctx.lineTo(x + w * 1.6, base - l * 0.55); ctx.lineTo(x + w * 2.4, base + 40); ctx.closePath(); }
        else if (kind === 'spire') { const w = 12 + h * 8, l = 70 + h * 60; ctx.rect(x - w / 2, base - l, w, l + 40); ctx.moveTo(x - w / 2 - 2, base - l); ctx.lineTo(x, base - l - 18 - h2 * 14); ctx.lineTo(x + w / 2 + 2, base - l); ctx.closePath(); }
        else { const w = 10 + h * 6, l = 40 + h * 50; ctx.rect(x - w / 2, base - l, w, l + 40); if (h2 > 0.4) { ctx.rect(x - w / 2 - 3, base - l - 4, w + 6, 4); ctx.rect(x + 22, base - l * 0.6, w, l); } }
        ctx.fill();
      }
    }
    ctx.restore();
  }
  /* dynamic lights for the GPU lighting pass (world → canvas pixels) */
  addLight(x, y, r, col, k) {
    const S = ART.S, J = this.viewShake || { x: 0, y: 0 }, px = (x - this.viewCam + J.x) * S, py = (y - this.viewCamY + J.y) * S;
    if (px < -r * S || py < -r * S || px > (this.vw + r) * S || py > (200 + r) * S) return;
    this.lights.push({ x: px, y: py, r: r * S, z: r * S * 0.4, col: typeof col === 'string' ? hexRGB(col) : col, k });
  }
  gatherLights(VW, VH) {
    if (!FX.active()) return;
    const p = this.player, st = this.st, f = this.frame, warm = [1, 0.84, 0.62];
    this.addLight(p.x + p.w / 2, p.y + 8, st.dark ? 100 : 62, warm, st.dark ? 0.5 : 0.24);
    if (p.atk > 0) this.addLight(p.x + p.w / 2 + p.face * 16, p.y + 12, 44, this.blade === 'steel' ? '#fff0c8' : BLADE_FX[this.blade].glow, 0.55);
    if (p.arc > 0) this.addLight(p.x + p.w / 2 + p.face * 10, p.y + 10, 36, ARC_COL[p.arc - 1], 0.3);
    const L = this.viewCam - 60, R = this.viewCam + VW + 60;
    for (const d of this.deco) if (d.x > L && d.x < R && /lamp|brazier|torch|lantern/.test(d.k)) this.addLight(d.x, d.y - 18, 78, d.k === 'icelantern' ? [0.7, 0.9, 1] : [1, 0.72, 0.4], 0.5 + 0.06 * Math.sin(f * 0.2 + d.x));
    for (const e of this.ents) {
      if (e.x < L || e.x > R) continue;
      if (e.t === 'efire') this.addLight(e.x + 4, e.y + 4, 40, e.tint || (e.kind === 'fireball' ? '#ff8a2a' : e.kind === 'orb' ? '#b46bff' : '#fff0c0'), e.kind === 'arrow' ? 0.15 : 0.6);
      else if (e.t === 'pfire') this.addLight(e.x + e.w / 2, e.y + e.h / 2, 40, this.blade === 'steel' ? ARC_COL[e.lv - 1] : BLADE_FX[this.blade].glow, 0.55);
      else if (e.t === 'fx') this.addLight(e.x + e.w / 2, e.y + e.h * 0.7, 48, e.col || '#ffffff', e.hotNow ? 0.7 : 0.25);
      else if (e.t === 'boss' && !e.dying) this.addLight(e.x + e.w / 2, e.y + 10, 70, (BOSS2.DEF[e.kind] || {}).col || ['#ff5a2a', '#ff9a3a', '#b06bff'][e.kind] || '#ffffff', 0.3);
      else if (e.t === 'check' && e.on) this.addLight(e.x + 16, e.y + 4, 70, warm, 0.55);
      else if (e.t === 'rune') this.addLight(e.x + 7, e.y + 7, 34, '#5fc8ff', 0.3);
      else if (e.t === 'item') this.addLight(e.x + 8, e.y + 8, 30, '#ffffff', 0.18);
    }
    if (this.goalX != null) this.addLight(this.goalX * TS + 8, 9 * TS, 80, '#ffd27a', 0.45 + (this.goalLit ? 0.3 : 0));
    if (st.hazard[0] === '#ff6a1f') { const x0 = Math.max(0, Math.floor(L / TS)), x1 = Math.min(this.w - 1, Math.floor(R / TS)); for (let tx = x0; tx <= x1; tx += 3) for (let ty = 0; ty < ROWS; ty++) if (this.t[ty][tx] === 'w' && this.tile(tx, ty - 1) !== 'w') { this.addLight(tx * TS + 8, ty * TS + 2, 52, '#ff7a1f', 0.5); break; } }
    for (const q of this.parts) if (q.k === 'boom') this.addLight(q.x, q.y, 64, '#ffa040', q.life / 20);
    // keep the most important 16 (strongest and nearest the middle of the screen)
    if (this.lights.length > 16) { const cx = VW * ART.S / 2, cy = 100 * ART.S; this.lights.sort((a, b) => b.k * b.r / (1 + Math.hypot(b.x - cx, b.y - cy) / 300) - a.k * a.r / (1 + Math.hypot(a.x - cx, a.y - cy) / 300)); this.lights.length = 16; }
  }
  /* soft contact shadow + a shadow cast away from the nearest strong light */
  castShadow(ctx, x, footY, w) {
    let gy = null; for (let ty = Math.floor(footY / TS); ty < Math.min(ROWS, Math.floor(footY / TS) + 7); ty++) if (isSolid(this.tile(Math.floor(x / TS), ty)) || this.tile(Math.floor(x / TS), ty) === '-') { gy = ty * TS; break; }
    if (gy == null) return;
    const hgt = Math.max(0, gy - footY), a = Math.max(0, 0.32 - hgt * 0.006), s = Math.max(0.35, 1 - hgt / 90);
    ctx.fillStyle = `rgba(0,0,0,${a})`; ART.blob(ctx, x, gy, w * 0.55 * s, 1.7 * s); ctx.fill();
  }
  /* rim light: a light-coloured copy of the sprite peeks out on the side facing the key light */
  rim(ctx, key, i, x, y, scale, face, alpha) {
    if (!SPR.drawTint) return;
    if (FX.quality === 'low' || !FX.active()) return;
    SPR.drawTint(ctx, key, i, x + 0.55, y - 0.55, scale, face, RIM[this.style] || '#ffe6c0', (alpha == null ? 1 : alpha) * 0.35);
  }
  drawCoin(ctx, x, y, t) {
    const w = Math.max(0.18, Math.abs(Math.cos(t * 0.06)));
    const [fw, fh] = SPR.size('coin', 0), s = 11 / fh;
    ctx.save(); ctx.translate(x, y); ctx.scale(w, 1); SPR.box(ctx, 'coin', 0, -fw * s / 2, -fh * s / 2, fw * s, fh * s); ctx.restore();
  }
  drawItem(ctx, e) {
    const key = { heart: 'potred', flower: 'potblue', feather: 'potgreen', star: 'gemgreen', life: 'gemred', shard: 'runestone' }[e.k];
    const col = { heart: '#ff5a6e', flower: '#5fb8ff', feather: '#7dff9a', star: '#9bff6a', life: '#ff5a6e', shard: '#8fd8ff' }[e.k];
    const bob = Math.sin(e.ph * 0.08) * 1.5, h = e.k === 'shard' ? 30 : 16;
    ART.glow(ctx, e.x + 8, e.y + 8 + bob, e.k === 'shard' ? 40 : 16, col, 0.45 + 0.15 * Math.sin(e.ph * 0.1));
    SPR.draw(ctx, key, 0, e.x + 8, e.y + 16 + bob, h / SPR.size(key, 0)[1], 1);
  }
  drawPend(ctx, e) {
    const key = this.wi === 2 ? 'mace' : 'axe', [w, h] = SPR.size(key, 0), s = 54 / h;
    ctx.save(); ctx.translate(e.cx, e.cy - 4); ctx.rotate(-e.ang);
    SPR.box(ctx, key, 0, -w * s / 2, -4, w * s, h * s);
    ctx.restore();
  }
  drawFoe(ctx, e) {
    const D = FOES[e.kind], f = this.frame;
    let i = 0;
    if (e.kind === 'archer') i = e.st === 'attack' ? (e.tm > 8 ? 1 : 2) : (e.cd > 90 ? 3 : 0);
    else if (e.st === 'dead') i = 4;
    else if (e.st === 'hurt') i = 3;
    else if (e.st === 'attack' || e.st === 'charge' || e.st === 'leap') i = 2;
    else if (D.ai === 'flyer') i = (f >> 4) % 2;
    else if (Math.abs(e.vx) > 0.05 && !e.idle) i = ((f + e.ph * 3) >> 3) % 2;
    const alpha = e.st === 'dead' ? Math.min(1, e.tm / 25) : 1;
    const face = e.face * (FOE_FACE[e.kind] || 1);
    if (e.st !== 'dead' && D.ai !== 'flyer') this.castShadow(ctx, e.x + e.w / 2, e.y + e.h, e.w);
    if (e.sq > 0.02) e.sq *= 0.8; else e.sq = 0;
    ctx.save(); const fx0 = e.x + e.w / 2, fy0 = e.y + e.h + 1; ctx.translate(fx0, fy0); ctx.scale(1 + (e.sq || 0) * 0.28, 1 - (e.sq || 0) * 0.22); ctx.translate(-fx0, -fy0);
    const bob = (D.ai === 'melee' && i < 2 && Math.abs(e.vx) > 0.05) ? -Math.abs(Math.sin(f * 0.25)) * 0.8 : 0;
    if (D.ai === 'flyer') ART.glow(ctx, e.x + e.w / 2, e.y + e.h / 2, 18, '#5fd8ff', 0.25);
    if (e.kind === 'cultist' && e.st === 'attack') ART.glow(ctx, e.x + e.w / 2 + e.face * 6, e.y + 4, 14, '#c86bff', 0.6);
    if (e.st !== 'dead') this.rim(ctx, e.kind, i, e.x + e.w / 2, e.y + e.h + 1 + bob, DK * D.sc * (e.big || 1), face, alpha);
    SPR.draw(ctx, e.kind, i, e.x + e.w / 2, e.y + e.h + 1 + bob, DK * D.sc * (e.big || 1), face, alpha);
    if (e.mini && e.st !== 'dead') ART.glow(ctx, e.x + e.w / 2, e.y + e.h * 0.5, e.w, '#ff4a2a', 0.18 + 0.08 * Math.sin(f * 0.15));
    if (this.st.foeTint) SPR.drawTint(ctx, e.kind, i, e.x + e.w / 2, e.y + e.h + 1 + bob, DK * D.sc * (e.big || 1), face, this.st.foeTint, alpha);
    if (e.flash > 0 || e.sq > 0.3) SPR.drawTint(ctx, e.kind, i, e.x + e.w / 2, e.y + e.h + 1 + bob, DK * D.sc * (e.big || 1), face, '#ffffff', alpha * Math.min(0.85, Math.max(e.sq || 0, e.flash > 0 ? 0.6 : 0)));
    ctx.restore();
    if (e.frozen > 0) { ctx.save(); ctx.globalAlpha = Math.min(1, e.frozen / 20) * 0.5; ctx.fillStyle = '#bff0ff'; ART.rr(ctx, e.x - 2, e.y - 2, e.w + 4, e.h + 3, 3); ctx.fill(); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 0.8; ctx.stroke(); ctx.restore(); }
    if (e.burn > 0) ART.glow(ctx, e.x + e.w / 2, e.y + e.h / 2, e.w, '#ff6a1a', 0.35 + 0.15 * Math.sin(f * 0.5));
  }
  drawBoss(ctx, e) {
    if (!e.dying && e.kind !== 1 && e.kind !== 8 && e.kind !== 6) this.castShadow(ctx, e.x + e.w / 2, e.y + e.h, e.w);
    if (e.kind >= 3 && BOSS2.draw(this, ctx, e)) return;
    const f = this.frame, key = ['warlord', 'wyvern', 'necro'][e.kind], scale = [0.3, 0.27, 0.28][e.kind], rage = 1 - e.hp / e.max;
    if (rage >= 0.65 && !e.dying) { // rage aura
      ART.glow(ctx, e.x + e.w / 2, e.y + e.h * 0.55, e.w * 1.4, ['#ff2a10', '#ff6a10', '#9a3aff'][e.kind], 0.18 + 0.08 * Math.sin(f * 0.2));
      if (f % 5 === 0) this.parts.push({ k: 'spk', x: e.x + Math.random() * e.w, y: e.y + e.h * (0.2 + Math.random() * 0.7), vx: 0, vy: -0.7, life: 18, col: ['#ff4a1a', '#ff9a2a', '#b06bff'][e.kind] });
    }
    if (BOSSANIM.draw(ctx, this, e)) {
      if (e.kind === 0 && e.st === 'windup') ART.glow(ctx, e.x + e.w / 2, e.y + e.h / 2, 46, '#ff3a1a', 0.3 + 0.25 * Math.abs(Math.sin(f * 0.35)));
      if (e.kind === 0 && e.st === 'dazed') for (let i = 0; i < 3; i++) ART.glow(ctx, e.x + e.w / 2 + Math.cos(f * 0.12 + i * 2.1) * 12, e.y - 6 + Math.sin(f * 0.12 + i * 2.1) * 3, 4, '#ffe27a', 0.9);
      BOSSANIM.drawSay(ctx, this, e);
      return;
    }
    if (e.inv > 0 && (f >> 1) % 2) return;
    const dy = e.dying ? Math.sin(f) * 1.5 : 0;
    if (e.kind === 2) ART.glow(ctx, e.x + e.w / 2, e.y + 10, 40, '#b06bff', 0.35 + 0.1 * Math.sin(f * 0.1));
    if (e.kind === 0 && e.st === 'windup') ART.glow(ctx, e.x + e.w / 2, e.y + e.h / 2, 46, '#ff3a1a', 0.35 + 0.3 * Math.abs(Math.sin(f * 0.35)));
    if (e.kind === 0 && e.st === 'dazed') for (let i = 0; i < 3; i++) ART.glow(ctx, e.x + e.w / 2 + Math.cos(f * 0.12 + i * 2.1) * 12, e.y - 4 + Math.sin(f * 0.12 + i * 2.1) * 3, 4, '#ffe27a', 0.9);
    if (e.kind === 1 && e.st !== 'ground') ART.glow(ctx, e.x + e.w / 2, e.y + e.h, 30, '#ff7a1f', 0.12);
    ctx.save();
    if (e.dying) ctx.globalAlpha = Math.max(0, 1 - e.dying / 110);
    const tilt = e.kind === 0 && e.st === 'swing' ? Math.sin((34 - e.tm) / 34 * Math.PI) * 0.15 : 0;
    ctx.translate(e.x + e.w / 2, e.y + e.h + 2 + dy); ctx.rotate(tilt * e.face);
    // sprites face right in the sheet except the wyvern and warlord art which faces right as well
    SPR.draw(ctx, key, 0, 0, e.kind === 1 ? 10 : 0, scale, e.face);
    ctx.restore();
  }
  drawShot(ctx, e) {
    const f = this.frame;
    if (e.t === 'pfire') {
      const r = e.w / 2 + 2, cx = e.x + e.w / 2, cy = e.y + e.h / 2, fx = BLADE_FX[this.blade], col = this.blade === 'steel' ? ARC_COL[e.lv - 1] : fx.col;
      ART.glow(ctx, cx, cy, r * 2.1, this.blade === 'steel' ? col : fx.glow, 0.6);
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(Math.atan2(e.vy || 0, Math.abs(e.vx)) * e.face); ctx.scale(e.face, 1); SPR.tinted(ctx, 'slash', col, -r, -r, r * 2, r * 2); ctx.restore(); return;
    }
    if (e.tint) { // shard of a boss attack, in that boss's colour
      ART.glow(ctx, e.x + e.w / 2, e.y + e.h / 2, 9, e.tint, 0.6); ctx.save(); ctx.translate(e.x + e.w / 2, e.y + e.h / 2); ctx.rotate(f * 0.25);
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(0, -3.5); ctx.lineTo(2.2, 0); ctx.lineTo(0, 3.5); ctx.lineTo(-2.2, 0); ctx.closePath(); ctx.fill(); ctx.restore(); return;
    }
    const k = e.kind || 'orb', col = { arrow: null, orb: '#c86bff', fireball: '#ff8a1f' }[k];
    if (col) ART.glow(ctx, e.x + 4, e.y + 4, 14, col, 0.55);
    const key = k === 'arrow' ? 'arrow' : k === 'fireball' ? 'fireball' : 'orb';
    const [w, h] = SPR.size(key, 0), size = k === 'arrow' ? 16 : 13, s = size / Math.max(w, h);
    ctx.save(); ctx.translate(e.x + e.w / 2, e.y + e.h / 2); ctx.rotate(Math.atan2(e.vy, e.vx) + (k === 'orb' ? f * 0.1 : 0));
    if (k === 'fireball') ctx.scale(-1, 1);
    SPR.box(ctx, key, 0, -w * s / 2, -h * s / 2, w * s, h * s); ctx.restore();
  }
  drawGoal(ctx) {
    let gy = 13; while (gy > 0 && isTerr(this.tile(this.goalX, gy - 1))) gy--;
    const X = this.goalX * TS + 8, Y = gy * TS + 1, lit = this.goalLit > 0, f = this.frame;
    const [w, h] = SPR.size('arch', 0), s = 56 / h;
    if (lit) { const a = Math.min(1, this.goalLit / 30); ART.glow(ctx, X, Y - 24, 70 * a, '#ffd77a', 0.75); }
    ctx.save(); ctx.beginPath(); ctx.ellipse(X, Y - 22, 13, 20, 0, 0, Math.PI * 2);
    const g = ctx.createRadialGradient(X, Y - 22, 1, X, Y - 22, 22); g.addColorStop(0, lit ? 'rgba(255,240,200,0.95)' : 'rgba(140,200,255,0.55)'); g.addColorStop(1, lit ? 'rgba(255,190,80,0.2)' : 'rgba(80,120,255,0.1)');
    ctx.fillStyle = g; ctx.fill(); ctx.restore();
    SPR.draw(ctx, 'arch', 0, X, Y, s, 1);
    SPR.draw(ctx, 'banner', 0, X + 26, Y, 40 / SPR.size('banner', 0)[1], 1);
    if (!lit) ART.glow(ctx, X, Y - 22, 22, '#7fb8ff', 0.25 + 0.1 * Math.sin(f * 0.08));
  }
  drawPlayer(ctx) {
    const p = this.player, f = this.frame;
    // the state machine picks the animation
    let key = 'doran_idle', i = Math.floor(f / 40) % 2;
    const ps = this.dead ? 'dead' : p.state || 'idle';
    if (ps === 'dead') { key = 'doran_death'; i = this.dead.t > 25 ? 1 : 0; }
    else if (ps === 'hurt' || p.hurtT > 0) { key = 'doran_hurt'; i = p.hurtT > 14 ? 0 : 1; }
    else if (ps === 'dash') { key = 'doran_dash'; i = p.dash > 6 ? 0 : 1; }
    else if (p.atk > 0) { key = 'doran_attack'; const t = 1 - p.atk / (p.atkMax || 20); i = Math.min(3, Math.floor(t * 4)); if (p.combo === 2) i = [2, 3, 3, 1][i]; }
    else if (ps === 'jump' || ps === 'fall' || ps === 'glide') { key = 'doran_jump'; i = p.vy < -1.5 ? 0 : p.vy < 1.5 ? 1 : 2; }
    else if (ps === 'run') { key = 'doran_run'; i = Math.floor(p.phase) % 2; }
    else if (ps === 'climb') { key = 'doran_jump'; i = 1; }
    const cx = p.x + p.w / 2, fy = p.y + p.h + 1;
    if (this.st.dark && !FX.active()) ART.glow(ctx, cx, p.y + p.h / 2, 64, '#ffe9b8', 0.14);
    if (!this.dead) this.castShadow(ctx, cx, p.y + p.h, 16);
    if (p.star > 0) ART.glow(ctx, cx, p.y + p.h / 2, 26, '#9bff6a', 0.5 + 0.2 * Math.sin(f * 0.4));
    if (p.power === 3) ART.glow(ctx, cx, p.y + p.h / 2, 20, '#7dff9a', 0.22 + 0.08 * Math.sin(f * 0.2));
    if (p.arc > 0) ART.glow(ctx, cx + p.face * 10, p.y + 10, 10 + p.arc * 5, ARC_COL[p.arc - 1], (p.atk > 0 ? 0.5 : 0.12 + 0.06 * Math.sin(this.frame * 0.15)) + p.arc * 0.05);
    else if (this.blade !== 'steel' && !this.dead) ART.glow(ctx, cx + p.face * 9, p.y + 12, 9, BLADE_FX[this.blade].glow, 0.12 + 0.05 * Math.sin(f * 0.15));
    const bob = key === 'doran_run' ? -Math.abs(Math.sin(p.phase * Math.PI)) * 0.8 : 0;
    const blink = !this.dead && p.inv > 0 && (f >> 2) % 2 ? 0.35 : 1; // flicker while invincible, never invisible
    // squash & stretch around the feet
    ctx.save(); ctx.translate(cx, fy); ctx.scale(p.sqx || 1, p.sqy || 1); ctx.translate(-cx, -fy);
    const drawFace = ps === 'climb' ? (Math.floor((p.climbPh || 0) / 7) % 2 ? 1 : -1) : p.face;
    if (!this.dead) this.rim(ctx, key, i, cx, fy + bob, DK, drawFace, blink);
    SPR.draw(ctx, key, i, cx, fy + bob, DK, drawFace, blink);
    if (p.hurtT > 16 && SPR.drawTint) SPR.drawTint(ctx, key, i, cx, fy + bob, DK, p.face, '#ff4040', 0.55);
    ctx.restore();
    if (p.atk > 0 && !this.dead) { const A = PLAYER_ATTACKS[(p.combo || 1) - 1], t = (p.atkMax - p.atk) / (p.atkMax - A.act1 + 2); if (t > 0.1) this.drawSwing(ctx, cx, p.y + 13, p.face, Math.min(1.2, t), p.combo || 1); }
    if (p.shield > 0 && !this.dead) ART.glow(ctx, cx, p.y + 6, 12, '#cfd8e8', 0.18);
  }
  /* crescent sword trail, coloured by the equipped blade style; combo hit 2 sweeps back, hit 3 is bigger */
  drawSwing(ctx, x, y, face, t, combo = 1) {
    const fx = BLADE_FX[this.blade], R = combo === 3 ? 23 : 17, dirA = combo === 2 ? -1 : 1;
    const a1 = dirA > 0 ? -1.5 + 2.5 * Math.min(1, t) : 1.0 - 2.5 * Math.min(1, t), fade = t < 0.75 ? 1 : Math.max(0, (1.2 - t) * 2.2);
    ctx.save(); ctx.translate(x + face * 2, y); ctx.scale(face, 1); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
    const wk = combo === 3 ? 1.5 : 1;
    for (const [w, al, c] of [[7 * wk, 0.28, fx.glow], [3.6 * wk, 0.6, fx.col], [1.3 * wk, 0.9, '#ffffff']]) {
      ctx.globalAlpha = al * fade; ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath();
      if (dirA > 0) ctx.arc(0, 0, R, Math.max(-1.5, a1 - 1.6), a1); else ctx.arc(0, 0, R, a1, Math.min(1.0, a1 + 1.6));
      ctx.stroke();
    }
    ctx.restore();
    if (this.blade !== 'steel' && this.frame % 2 === 0 && t < 0.8) this.parts.push({ k: 'spk', x: x + face * (2 + Math.cos(a1) * R), y: y + Math.sin(a1) * R, vx: face * 0.3, vy: this.blade === 'fire' ? -0.7 : 0.3, life: 12, col: fx.glow });
  }
  drawParts(ctx) {
    const f = this.frame;
    for (const q of this.parts) {
      if (q.k === 'coin' || q.k === 'mag') this.drawCoin(ctx, q.x + 5, q.y + 7, f * 3);
      else if (q.k === 'deb') { ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.life * 0.2); ctx.fillStyle = q.col; ctx.fillRect(-2.5, -1.2, 5, 2.4); ctx.restore(); }
      else if (q.k === 'spk') ART.glow(ctx, q.x, q.y, 5, q.col || '#fff3b0', q.life / 20);
      else if (q.k === 'pt') { // emitter particle: size/alpha over life, sparks drawn as streaks, additive light
        const t = 1 - q.life / q.max, s = q.s0 + (q.s1 - q.s0) * t, a = (1 - t) * (q.a || 1);
        ctx.save(); if (q.add) ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a;
        if (q.streak) { ctx.strokeStyle = q.col; ctx.lineWidth = s; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(q.x - q.vx * q.streak, q.y - q.vy * q.streak); ctx.stroke(); }
        else if (q.ring) { ctx.strokeStyle = q.col; ctx.lineWidth = Math.max(0.4, 2 * (1 - t)); ctx.beginPath(); ctx.arc(q.x, q.y, s, 0, 6.283); ctx.stroke(); }
        else { ctx.fillStyle = q.col; ART.blob(ctx, q.x, q.y, s, s); ctx.fill(); }
        ctx.restore();
      }
      else if (q.k === 'ghost') { ctx.save(); ctx.globalAlpha = q.life / 12 * 0.35; SPR.draw(ctx, 'doran_dash', 0, q.x + 6, q.y + 25, DK, q.face); ctx.restore(); }
      else if (q.k === 'boom') { const s = (20 - q.life) / 20; ctx.save(); ctx.globalAlpha = 1 - s; SPR.box(ctx, 'boom', 0, q.x - 8 - s * 6, q.y - 8 - s * 6, 16 + s * 12, 16 + s * 12); ctx.restore(); }
      else if (q.k === 'puff' || q.k === 'dust') { const a = q.k === 'dust' ? q.life / 32 * 0.55 : q.life / 18 * 0.8; ctx.fillStyle = `rgba(220,210,190,${a})`; ART.blob(ctx, q.x, q.y, (q.r || 3) + (32 - q.life) * 0.08, (q.r || 3) + (32 - q.life) * 0.08); ctx.fill(); }
      else if (q.k === 'txt') {
        ctx.font = 'bold 8px Georgia, "Times New Roman", serif'; ctx.textAlign = 'center'; ctx.lineWidth = 2.2; ctx.strokeStyle = 'rgba(20,10,30,0.85)';
        ctx.strokeText(q.s, q.x + 6, q.y); ctx.fillStyle = q.col; ctx.fillText(q.s, q.x + 6, q.y);
      }
    }
  }
}
