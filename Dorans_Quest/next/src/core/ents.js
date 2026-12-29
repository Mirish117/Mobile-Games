'use strict';
/* Enemies, hazards, platforms, pickups and shots. Each entity is plain data; ENT[k].upd(e, G) runs one frame.
   Behaviours follow Mega Man's playbook: every foe has one readable idea (walk, shoot, drop, swoop, leap, charge). */
const FOE = {
  goblin: { hp: 2, w: 12, h: 18, sc: 1.0, art: 'goblin' },
  archer: { hp: 2, w: 12, h: 18, sc: 1.05, art: 'archer' },
  spider: { hp: 1, w: 16, h: 11, sc: 1.1, art: 'spider', faceArt: 1 },
  wraith: { hp: 1, w: 14, h: 16, sc: 1.1, art: 'wraith' },
  wolf:   { hp: 2, w: 20, h: 12, sc: 1.2, art: 'wolf', faceArt: -1 },
  boar:   { hp: 3, w: 22, h: 13, sc: 1.15, art: 'boar', faceArt: -1 },
  trap:   { hp: 3, w: 12, h: 14, sc: 1.0, art: 'arrowtrap' },
  bandit: { hp: 3, w: 12, h: 22, sc: 1.12, art: 'bandit' },
};
const CH = {
  g: { k: 'foe', foe: 'goblin', ai: 'walker' }, a: { k: 'foe', foe: 'archer', ai: 'archer' }, s: { k: 'foe', foe: 'spider', ai: 'dropper' },
  b: { k: 'foe', foe: 'wraith', ai: 'swooper' }, w: { k: 'foe', foe: 'wolf', ai: 'hopper' }, o: { k: 'foe', foe: 'boar', ai: 'charger' },
  q: { k: 'foe', foe: 'bandit', ai: 'guard' },
  t: { k: 'foe', foe: 'trap', ai: 'trap', face: -1 }, y: { k: 'foe', foe: 'trap', ai: 'trap', face: 1 },
  m: { k: 'mplat', ax: 1 }, n: { k: 'mplat', ax: 0 }, f: { k: 'fplat' }, x: { k: 'crumble' },
  1: { k: 'yoku', g: 0 }, 2: { k: 'yoku', g: 1 }, 3: { k: 'yoku', g: 2 },
  z: { k: 'saw', ax: 1 }, Z: { k: 'saw', ax: 0 },
  h: { k: 'pick', p: 'heart' }, $: { k: 'pick', p: 'coin' }, r: { k: 'pick', p: 'rune' }, u: { k: 'pick', p: 'life' },
  C: { k: 'check' }, G: { k: 'goal' }, D: { k: 'door' }, k: { k: 'mini' }, K: { k: 'boss' }, '|': { k: 'mark' }, P: { k: 'start' },
  X: { k: 'crusher' }, F: { k: 'firebar' }, c: { k: 'foe', foe: 'cannon', ai: 'cannon', face: -1 }, e: { k: 'foe', foe: 'cannon', ai: 'cannon', face: 1 },
  j: { k: 'icicle' }, S: { k: 'spring' }, L: { k: 'bolt' },
};
FOE.cannon = { hp: 4, w: 16, h: 14, sc: 1.0, art: 'firecannon' };

function makeEnt(src, G) {
  const d = CH[src.ch]; if (!d) return null;
  const x = src.tx * T, y = src.ty * T;
  const e = { k: d.k, src, x, y, w: 16, h: 16, vx: 0, vy: 0, t: 0, st: 'idle', face: d.face || -1, alive: true, sx: x, sy: y };
  switch (d.k) {
    case 'foe': {
      const ov = (G.worldDef && G.worldDef.foes[src.ch]) || {}, F = Object.assign({}, FOE[d.foe], ov);
      Object.assign(e, { foe: d.foe, ai: d.ai, hp: F.hp, w: F.w, h: F.h, flash: 0, art: F.art, sc: F.sc, tint: ov.tint || (G.worldDef && G.worldDef.tint) || null, faceArt: F.faceArt || 1, shot: F.shot || 'arrow' });
      if (d.ai === 'cannon') { e.cd = 60 + ((src.tx * 29) % 80); e.y = y + 2; }
      e.x = x + 8 - F.w / 2; e.y = y + 16 - F.h;
      if (d.ai === 'dropper') { e.y = y; e.st = 'hang'; e.homeY = y; }
      if (d.ai === 'swooper') { e.y = y; e.homeY = y; e.homeX = e.x; }
      if (d.ai === 'trap') { e.y = y + 1; e.x = d.face > 0 ? x : x + 16 - F.w; e.cd = 40 + ((src.tx * 37) % 60); }
      if (d.ai === 'archer') e.cd = 60;
      e.x0 = e.x; e.y0 = e.y; break;
    }
    case 'mplat': Object.assign(e, { w: 48, h: 8, ax: d.ax, sp: 0.7, dir: 1, solid: true, oneway: true }); break;
    case 'fplat': Object.assign(e, { w: 32, h: 8, solid: true, oneway: true }); break;
    case 'crumble': Object.assign(e, { solid: true }); break;
    case 'yoku': Object.assign(e, { g: d.g, solid: false, w: G.lv.cell(src.tx + 1, src.ty) === C.EMPTY && !G.lv.ents.some(o => o.tx === src.tx + 1 && o.ty === src.ty) ? 32 : 16 }); break; // two tiles wide where there is room: grace for thumbs
    case 'saw': Object.assign(e, { ax: d.ax, sp: 1.1, dir: 1, w: 14, h: 14, x: x + 1, y: y + 1 }); break;
    case 'pick': Object.assign(e, { p: d.p === 'coin' ? 'shard' : d.p, w: 12, h: 12, x: x + 2, y: y + 2 }); break;
    case 'crusher': Object.assign(e, { w: 32, h: 32, solid: true, st: 'up', t: 40 + ((src.tx * 17) % 60), y0: y }); break;
    case 'firebar': Object.assign(e, { cx: x + 8, cy: y + 8, a: (src.tx * 0.7) % 6.28, sp: (src.tx % 2 ? 0.032 : -0.032), n: 5 }); break;
    case 'icicle': Object.assign(e, { w: 10, h: 16, x: x + 3, st: 'hang', y0: y }); break;
    case 'spring': Object.assign(e, { w: 16, h: 10, y: y + 6, sq: 0 }); break;
    case 'bolt': Object.assign(e, { w: 14, ph: (src.tx * 23) % 200 }); break;
    case 'check': Object.assign(e, { w: 16, h: 32, y: y - 16, lit: false }); break;
    case 'goal': Object.assign(e, { w: 24, h: 40, x: x - 4, y: y - 24 }); break;
    case 'door': Object.assign(e, { w: 16, h: src.n * 16, solid: true, open: 0 }); break;
    case 'mini': case 'boss': Object.assign(e, BOSS.make(d.k, x, y, G, G.lv.sections[src.sec] && G.lv.sections[src.sec].boss)); break;
    default: return null;
  }
  return e;
}

const ENTU = {
  foe(e, G) {
    if (e.st === 'dead') { if (--e.t <= 0) e.alive = false; return; }
    if (e.flash > 0) e.flash--;
    if (e.hurtT > 0) { e.hurtT--; }
    AI[e.ai](e, G);
  },
  mplat(e, G) {
    const lv = G.lv, ox = e.x, oy = e.y;
    if (e.ax) { e.x += e.sp * e.dir; if (blocked(e, lv, G) ) { e.x = ox; e.dir *= -1; } }
    else { e.y += e.sp * e.dir; if (blocked(e, lv, G)) { e.y = oy; e.dir *= -1; } }
    e.dx = e.x - ox; e.dy = e.y - oy;
  },
  fplat(e, G) {
    const ox = e.x, oy = e.y;
    if (e.st === 'idle' && G.player.ride === e) { e.st = 'shake'; e.t = 22; }
    else if (e.st === 'shake') { if (--e.t <= 0) e.st = 'fall'; }
    else if (e.st === 'fall') { e.vy = Math.min(5, e.vy + 0.18); e.y += e.vy; if (e.y > G.sec.y1 + 40) { e.solid = false; e.st = 'gone'; } }
    e.dx = e.x - ox; e.dy = e.y - oy;
  },
  crumble(e, G) {
    if (e.st === 'idle' && G.player.ride === e) { e.st = 'shake'; e.t = 26; G.emit('sfx', 'bump'); }
    else if (e.st === 'shake') { if (--e.t <= 0) { e.st = 'gone'; e.solid = false; e.t = 200; G.emit('fx', { k: 'rubble', x: e.x + 8, y: e.y + 8 }); G.emit('sfx', 'break'); } }
    else if (e.st === 'gone') { if (--e.t <= 0 && !PHYS.over(e, G.player)) { e.st = 'idle'; e.solid = true; } }
  },
  yoku(e, G) {
    const c = (G.frame + 0) % 180, on = c >= e.g * 60 && c < e.g * 60 + 120 || (e.g === 2 && c < 60);
    e.warn = on && ((c - e.g * 60 + 180) % 180) > 96;
    if (on && !e.solid) G.emit('yoku', e);
    e.solid = on;
  },
  saw(e, G) {
    const ox = e.x, oy = e.y;
    if (e.ax) { e.x += e.sp * e.dir; if (blocked(e, G.lv, G)) { e.x = ox; e.dir *= -1; } }
    else { e.y += e.sp * e.dir; if (blocked(e, G.lv, G)) { e.y = oy; e.dir *= -1; } }
    e.rot = (e.rot || 0) + 0.3;
  },
  pick(e, G) { e.t++; if (e.drop) { e.vy = Math.min(4, e.vy + 0.2); PHYS.moveY(e, e.vy, G.lv, G.solids) && (e.vy = 0); if (e.t > 420) e.alive = false; } },
  check() { }, goal(e) { e.t++; }, mark() { },
  door(e, G) {
    if (e.st === 'opening') { e.open = Math.min(1, e.open + 1 / 18); if (e.open >= 1) { e.st = 'open'; e.solid = false; } }
    else if (e.st === 'open' && G.player.x > e.x + e.w + 4 && G.state === 'play' && !G.autoWalk) { e.st = 'closing'; e.solid = true; G.emit('sfx', 'thud'); }
    else if (e.st === 'closing') { e.open = Math.max(0, e.open - 1 / 14); if (e.open <= 0) e.st = 'shut'; }
  },
  mini(e, G) { BOSS.upd(e, G); }, boss(e, G) { BOSS.upd(e, G); },
  crusher(e, G) { // waits, shakes, slams down to the floor, grinds back up
    const p = G.player;
    if (e.st === 'up') { if (--e.t <= 0) { e.st = 'shake'; e.t = 26; } }
    else if (e.st === 'shake') { if (--e.t <= 0) { e.st = 'fall'; e.vy = 1; } }
    else if (e.st === 'fall') {
      e.vy = Math.min(7, e.vy + 0.5); const ny = e.y + e.vy, ty = Math.floor((ny + e.h) / T);
      let hit = false; for (let tx = Math.floor(e.x / T); tx <= Math.floor((e.x + e.w - 1) / T); tx++) if (PHYS.solidCell(G.lv.cell(tx, ty))) hit = true;
      if (hit) { e.y = ty * T - e.h; e.st = 'down'; e.t = 46; G.emit('shake', 0.45); G.emit('sfx', 'thud'); G.emit('fx', { k: 'dust', x: e.x + 16, y: e.y + e.h, n: 8 }); }
      else e.y = ny;
      if (!p.dead && PHYS.over({ x: p.x + 1, y: p.y + 2, w: p.w - 2, h: p.h - 2 }, e)) G.killPlayer('crush');
    } else if (e.st === 'down') { if (--e.t <= 0) e.st = 'rise'; }
    else if (e.st === 'rise') { e.y = Math.max(e.y0, e.y - 1); if (e.y <= e.y0) { e.st = 'up'; e.t = 70; } }
  },
  firebar(e, G) { e.a += e.sp; e.balls = []; for (let i = 1; i <= e.n; i++) e.balls.push({ x: e.cx + Math.cos(e.a) * i * 8, y: e.cy + Math.sin(e.a) * i * 8 }); },
  icicle(e, G) {
    const p = G.player;
    if (e.st === 'hang') { if (Math.abs(p.x + p.w / 2 - (e.x + 5)) < 26 && p.y > e.y) { e.st = 'shake'; e.t = 18; G.emit('sfx', 'bump'); } }
    else if (e.st === 'shake') { if (--e.t <= 0) { e.st = 'fall'; e.vy = 0; } }
    else if (e.st === 'fall') { e.vy = Math.min(6, e.vy + 0.35); e.y += e.vy; const c = G.lv.cell(Math.floor((e.x + 5) / T), Math.floor((e.y + e.h) / T)); if (PHYS.solidCell(c) || e.y > G.sec.y1) { e.st = 'gone'; e.t = 240; G.emit('fx', { k: 'shatter', x: e.x + 5, y: e.y + e.h }); G.emit('sfx', 'break'); } }
    else if (e.st === 'gone') { if (--e.t <= 0) { e.st = 'hang'; e.y = e.y0; } }
  },
  spring(e) { if (e.sq > 0) e.sq--; },
  bolt(e, G) { // lightning: warning flicker, then a strike down the column
    const c = (G.frame + e.ph) % 200; e.st = c < 140 ? 'off' : c < 186 ? 'warn' : 'strike';
    if (c === 140) G.emit('sfx', 'select'); if (c === 186) { G.emit('sfx', 'break'); G.emit('shake', 0.3); G.emit('flashw'); }
    if (e.y1 == null) { let ty = e.src.ty; while (ty < G.lv.GH && !PHYS.solidCell(G.lv.cell(e.src.tx, ty))) ty++; e.y1 = ty * T; e.h = e.y1 - e.y; }
  },
};

function blocked(e, lv, G) { // platforms and saws turn at walls and at '|' markers
  const tx0 = Math.floor(e.x / T), tx1 = Math.floor((e.x + e.w - 0.01) / T), ty0 = Math.floor(e.y / T), ty1 = Math.floor((e.y + e.h - 0.01) / T);
  for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
    const c = lv.cell(tx, ty); if (c === C.SOLID || c === C.VOID) return true;
    if (G.marks.has(tx + ',' + ty)) return true;
  }
  return false;
}

/* ── enemy brains ── */
const AI = {
  walker(e, G) {
    e.vy = Math.min(5, e.vy + 0.25);
    const hx = PHYS.moveX(e, e.face * 0.55, G.lv, G.solids); if (hx) e.face *= -1;
    const hy = PHYS.moveY(e, e.vy, G.lv, G.solids); if (hy) e.vy = 0;
    // turn at ledges
    const fx = e.face > 0 ? e.x + e.w + 1 : e.x - 1;
    if (hy && !PHYS.solidCell(G.lv.cell(Math.floor(fx / T), Math.floor((e.y + e.h + 2) / T))) && G.lv.cell(Math.floor(fx / T), Math.floor((e.y + e.h + 2) / T)) !== C.ONEWAY) e.face *= -1;
    e.t++;
  },
  guard(e, G) { // bandit: walks a beat, stops and slashes when Doran is close
    const p = G.player, dx = p.x - e.x;
    if (e.st === 'atk') { e.t++; if (e.t === 14) { e.hitBox = { x: e.face > 0 ? e.x + e.w : e.x - 18, y: e.y, w: 18, h: e.h }; G.emit('sfx', 'kick'); } if (e.t > 20) e.hitBox = null; if (e.t > 34) { e.st = 'idle'; e.t = 0; } }
    else if (Math.abs(dx) < 34 && Math.abs(p.y - e.y) < 20 && e.cd <= 0) { e.st = 'atk'; e.t = 0; e.face = Math.sign(dx) || 1; e.cd = 70; }
    else AI.walker(e, G);
    if (e.cd > 0) e.cd--;
    e.vy = Math.min(5, e.vy); if (e.st === 'atk') { e.vy += 0.25; if (PHYS.moveY(e, e.vy, G.lv, G.solids)) e.vy = 0; }
  },
  archer(e, G) {
    const p = G.player, dx = p.x - e.x;
    if (e.st !== 'shoot') e.face = Math.sign(dx) || e.face;
    e.vy = Math.min(5, e.vy + 0.25); if (PHYS.moveY(e, e.vy, G.lv, G.solids)) e.vy = 0;
    if (e.cd > 0) e.cd--;
    if (e.st === 'shoot') { e.t++; if (e.t === 18) { const ax = e.face > 0 ? e.x + e.w : e.x - 10, ay = e.y + 6, tx = p.x + p.w / 2 - ax, ty = p.y + p.h / 2 - ay; let an = Math.atan2(ty, Math.abs(tx)); an = Math.max(-0.6, Math.min(0.6, an)); G.spawnShot(e.shot || 'arrow', ax, ay, e.face * 2.7 * Math.cos(an), 2.7 * Math.sin(an)); } if (e.t > 28) { e.st = 'idle'; e.cd = 100; } }
    else if (e.cd <= 0 && Math.abs(dx) < 230 && Math.abs(p.y - e.y) < 70) { e.st = 'shoot'; e.t = 0; G.emit('sfx', 'select'); }
  },
  dropper(e, G) {
    const p = G.player;
    if (e.st === 'hang') { if (Math.abs(p.x + p.w / 2 - (e.x + e.w / 2)) < 36 && p.y > e.y) { e.st = 'drop'; e.vy = 0; } }
    else if (e.st === 'drop') { e.vy = Math.min(3.4, e.vy + 0.3); const h = PHYS.moveY(e, e.vy, G.lv, G.solids); if (h || e.y - e.homeY > 120) { e.st = 'wait'; e.t = 40; } }
    else if (e.st === 'wait') { if (--e.t <= 0) e.st = 'up'; }
    else if (e.st === 'up') { e.y -= 1.1; if (e.y <= e.homeY) { e.y = e.homeY; e.st = 'hang'; } }
  },
  swooper(e, G) {
    const p = G.player, px = p.x + p.w / 2, py = p.y + p.h / 2, ex = e.x + e.w / 2, ey = e.y + e.h / 2;
    e.t++;
    if (e.st === 'idle') { if (Math.abs(px - ex) < 110 && py > ey - 20) { e.st = 'swoop'; e.t = 0; G.emit('sfx', 'spit'); } }
    else if (e.st === 'swoop') {
      const a = Math.atan2(py - ey, px - ex); e.vx += Math.cos(a) * 0.12; e.vy += Math.sin(a) * 0.12;
      const sp = Math.hypot(e.vx, e.vy); if (sp > 1.7) { e.vx *= 1.7 / sp; e.vy *= 1.7 / sp; }
      e.x += e.vx; e.y += e.vy; e.face = e.vx > 0 ? 1 : -1;
      if (e.t > 110) { e.st = 'rise'; }
    } else if (e.st === 'rise') {
      e.vx *= 0.95; e.vy = -1.1; e.x += e.vx; e.y += e.vy;
      if (e.y <= e.homeY) { e.y = e.homeY; e.st = 'idle'; e.vx = e.vy = 0; }
    }
  },
  hopper(e, G) {
    const p = G.player;
    e.vy = Math.min(5, e.vy + 0.25);
    if (e.onGround) e.vx *= 0.7;
    PHYS.moveX(e, e.vx, G.lv, G.solids) && (e.vx = 0);
    const h = PHYS.moveY(e, e.vy, G.lv, G.solids); e.onGround = !!(h && e.vy > 0); if (h) e.vy = 0;
    if (e.onGround) { e.st = 'idle'; if (++e.t > 46 && Math.abs(p.x - e.x) < 170) { e.face = Math.sign(p.x - e.x) || 1; e.vx = e.face * 1.7; e.vy = -4.1; e.t = 0; e.st = 'leap'; e.onGround = false; } }
  },
  charger(e, G) {
    const p = G.player, dx = p.x - e.x;
    e.vy = Math.min(5, e.vy + 0.25); const hy = PHYS.moveY(e, e.vy, G.lv, G.solids); if (hy) e.vy = 0;
    if (e.st === 'idle') {
      if (PHYS.moveX(e, e.face * 0.35, G.lv, G.solids)) e.face *= -1;
      if (Math.abs(dx) < 170 && Math.abs(p.y + p.h - e.y - e.h) < 20) { e.face = Math.sign(dx) || 1; e.st = 'paw'; e.t = 30; G.emit('sfx', 'roar'); }
    } else if (e.st === 'paw') { if (--e.t <= 0) { e.st = 'charge'; e.t = 0; } }
    else if (e.st === 'charge') {
      const hx = PHYS.moveX(e, e.face * 2.9, G.lv, G.solids); e.t++;
      const fx = e.face > 0 ? e.x + e.w + 1 : e.x - 1, under = G.lv.cell(Math.floor(fx / T), Math.floor((e.y + e.h + 2) / T));
      if (hx) { e.st = 'stun'; e.t = 50; G.emit('shake', 0.3); G.emit('sfx', 'thud'); }
      else if (!PHYS.solidCell(under) && under !== C.ONEWAY) { e.st = 'stun'; e.t = 30; }
      else if (e.t > 140) { e.st = 'idle'; }
    } else if (e.st === 'stun') { if (--e.t <= 0) { e.st = 'idle'; e.face *= -1; } }
  },
  cannon(e, G) {
    if (--e.cd <= 0) { e.cd = 140; const s = G.spawnShot('ball', e.face > 0 ? e.x + e.w : e.x - 10, e.y - 2, e.face * 1.9, -2.6); e.st = 'fire'; e.t = 12; G.emit('sfx', 'thud'); }
    if (e.t > 0) e.t--; else e.st = 'idle';
  },
  trap(e, G) {
    if (--e.cd <= 0) { e.cd = 120; G.spawnShot('arrow', e.face > 0 ? e.x + e.w : e.x - 10, e.y + 4, e.face * 2.5, 0); e.st = 'fire'; e.t = 10; }
    if (e.t > 0) e.t--; else e.st = 'idle';
  },
};

/* ── shots ── */
const SHOT = {
  arrow: { w: 12, h: 4, dmg: 1, enemy: true },
  orb: { w: 8, h: 8, dmg: 1, enemy: true },
  rock: { w: 12, h: 12, dmg: 1, enemy: true, grav: 0.2 },
  shock: { w: 12, h: 14, dmg: 1, enemy: true, ground: true, life: 200 },
  axe: { w: 18, h: 18, dmg: 1, enemy: true, boomer: true, life: 240 },
  wave: { w: 18, h: 24, dmg: 3, enemy: false, life: 70 },
  wave2: { w: 14, h: 18, dmg: 1, enemy: false, life: 24 },
  fireball: { w: 10, h: 10, dmg: 1, enemy: true }, ice: { w: 10, h: 10, dmg: 1, enemy: true }, bolt: { w: 12, h: 6, dmg: 1, enemy: true },
  acid: { w: 9, h: 9, dmg: 1, enemy: true, grav: 0.08 }, bubble: { w: 10, h: 10, dmg: 1, enemy: true, wobble: true, life: 240 },
  ball: { w: 10, h: 10, dmg: 1, enemy: true, grav: 0.12 }, drop: { w: 10, h: 14, dmg: 1, enemy: true, grav: 0.18 },
};
