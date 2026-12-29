'use strict';
/* Bosses with Mega Man-style patterns: every attack has a clear tell, a gap to punish, and gets faster in rage. */
/* data for every mini-boss and boss: art, size, health and the moves they cycle through */
const BOSSDEF = {
  golemR: { name: 'Ruin Golem', art: 'golem', sc: 2.3, w: 36, h: 42, hp: 20, moves: ['leap', 'charge', 'wave', 'charge'] },
  wyvern: { name: 'Ancient Wyvern', rig: 'wyvern', w: 62, h: 38, hp: 30, fly: true, moves: ['swoop', 'breath', 'rain', 'swoop', 'volley'], shot: 'fireball', rain: 'fireball' },
  captain: { name: 'Iron Captain', art: 'knight', sc: 2.1, w: 26, h: 46, hp: 22, moves: ['charge', 'leap', 'charge', 'wave'] },
  necro: { name: 'The Necromancer', rig: 'necro', w: 22, h: 52, hp: 32, moves: ['volley', 'teleport', 'summon', 'rain', 'teleport', 'volley'], shot: 'orb', rain: 'orb', summon: 'g' },
  frostgolem: { name: 'Frost Golem', art: 'golem', tint: 0xa8d8ff, sc: 2.3, w: 36, h: 42, hp: 22, moves: ['leap', 'charge', 'rain'], rain: 'drop' },
  frost: { name: 'Frost Colossus', art: 'frost', a2: 1, w: 44, h: 42, hp: 36, moves: ['leap', 'rain', 'charge', 'volley', 'leap', 'wave'], shot: 'ice', rain: 'drop' },
  brood: { name: 'Brood Mother', art: 'spider', sc: 2.7, w: 42, h: 24, hp: 22, faceArt: 1, moves: ['charge', 'leap', 'summon', 'charge'], summon: 'w' },
  venom: { name: 'Venom Matriarch', art: 'venom', a2: 1, w: 58, h: 30, hp: 36, moves: ['volley', 'charge', 'summon', 'rain', 'volley', 'leap'], shot: 'acid', rain: 'acid', summon: 'w' },
  magma: { name: 'Magma Brute', art: 'orc', tint: 0xff8a60, sc: 2.1, w: 32, h: 46, hp: 24, moves: ['charge', 'leap', 'wave'] },
  ember: { name: 'Ember Tyrant', art: 'ember', a2: 1, w: 44, h: 44, hp: 38, moves: ['charge', 'wave', 'leap', 'volley', 'rain'], shot: 'fireball', rain: 'fireball' },
  drowned: { name: 'Drowned Knight', art: 'knight', tint: 0x9fd8e8, sc: 2.1, w: 26, h: 46, hp: 24, moves: ['charge', 'volley', 'leap'], shot: 'bubble' },
  leviathan: { name: 'Tide Leviathan', art: 'leviathan', a2: 1, w: 66, h: 48, hp: 40, fly: true, moves: ['swoop', 'volley', 'rain', 'swoop', 'breath'], shot: 'bubble', rain: 'bubble' },
  forge: { name: 'Forge Golem', art: 'golem', tint: 0xd0a878, sc: 2.3, w: 36, h: 42, hp: 26, moves: ['leap', 'charge', 'volley'], shot: 'ball' },
  iron: { name: 'Iron Behemoth', art: 'iron', a2: 1, w: 54, h: 48, hp: 44, moves: ['leap', 'charge', 'volley', 'wave', 'rain'], shot: 'bolt', rain: 'ball' },
  stormwraith: { name: 'Storm Wraith', art: 'wraith', tint: 0x9fb8ff, sc: 2.6, w: 28, h: 34, hp: 24, fly: true, moves: ['swoop', 'volley', 'swoop', 'rain'], shot: 'bolt', rain: 'bolt' },
  storm: { name: 'Storm Herald', art: 'storm', a2: 1, w: 52, h: 38, hp: 42, fly: true, moves: ['swoop', 'rain', 'volley', 'swoop', 'breath'], shot: 'bolt', rain: 'bolt' },
  boneknight: { name: 'Bone Knight', art: 'skeleton', sc: 2.3, w: 26, h: 48, hp: 26, moves: ['charge', 'leap', 'summon', 'charge'], summon: 'g' },
  nightking: { name: 'Hollow Night King', art: 'nightking', a2: 1, w: 28, h: 54, hp: 50, moves: ['volley', 'teleport', 'summon', 'rain', 'wave', 'teleport', 'volley', 'leap'], shot: 'orb', rain: 'orb', summon: 'g' },
};
const BOSS = {
  make(kind, x, y, G, key) {
    if (!key || key === 'mini' || key === 'boar') return { boss: 'boar', name: 'Thornback Boar', hp: 16, maxHp: 16, w: 40, h: 24, x: x - 12, y: y + 16 - 24, face: -1, st: 'wait', t: 0, flash: 0, cyc: 0, solid: false };
    if (key === 'warlord') return { boss: 'warlord', name: 'The Warlord', hp: 28, maxHp: 28, w: 30, h: 46, x: x - 7, y: y + 16 - 46, face: -1, st: 'wait', t: 0, flash: 0, cyc: 0, solid: false };
    const D = BOSSDEF[key];
    return { boss: key, def: D, name: D.name, hp: D.hp, maxHp: D.hp, w: D.w, h: D.h, x: x + 8 - D.w / 2, y: y + 16 - D.h - (D.fly ? 40 : 0), face: -1, st: 'wait', t: 0, ph: 0, flash: 0, cyc: 0, solid: false, alpha: 1, vx: 0, vy: 0 };
  },
  upd(e, G) {
    if (e.flash > 0) e.flash--;
    if (e.st === 'dead') { e.t++; if (e.t % 8 === 0 && e.t < 90) G.emit('fx', { k: 'boom', x: e.x + Math.random() * e.w, y: e.y + Math.random() * e.h }); if (e.t === 90) G.bossDefeated(e); return; }
    if (e.st === 'wait') return; // until the intro ends
    if (e.boss === 'boar') this.boar(e, G); else if (e.boss === 'warlord') this.warlord(e, G); else this.generic(e, G);
  },

  /* ── the move library every other boss draws from ── */
  generic(e, G) {
    const D = e.def, p = G.player, R = this.rage(e), sec = G.sec, pcx = p.x + p.w / 2, ecx = e.x + e.w / 2;
    if (!D.fly || e.st === 'leap' || e.st === 'crouch') this.grav(e, G);
    e.t++;
    const done = () => { e.st = 'idle'; e.t = 0; e.ph = 0; };
    const sp = R ? 1.35 : 1;
    switch (e.st) {
      case 'idle':
        if (D.fly) this.hover(e, G, pcx); else if (e.t > 6) { e.face = Math.sign(pcx - ecx) || e.face; PHYS.moveX(e, e.face * 0.75 * sp, G.lv, G.solids); }
        if (e.t > (R ? 34 : 56)) { e.cyc++; e.st = D.moves[e.cyc % D.moves.length]; e.t = 0; e.ph = 0; e.face = Math.sign(pcx - ecx) || e.face; if (e.st === 'charge') G.emit('sfx', 'roar'); }
        break;
      case 'leap':
        if (e.ph === 0) { if (e.t > 24 / sp) { e.ph = 1; e.t = 0; e.vy = -6.2; e.vx = Math.max(-2.6, Math.min(2.6, (pcx - ecx) / 50)); G.emit('sfx', 'jump2'); } }
        else { PHYS.moveX(e, e.vx, G.lv, G.solids); if (e.onGround && e.t > 4) { this.slam(e, G, R); done(); } }
        break;
      case 'charge':
        if (e.ph === 0) { if (e.t > 34 / sp) { e.ph = 1; e.t = 0; } }
        else if (e.ph === 1) { const hx = PHYS.moveX(e, e.face * 3.8 * sp, G.lv, G.solids); if (D.fly) e.y += Math.sign(p.y - e.y) * 0.5; if (e.t % 5 === 0) G.emit('fx', { k: 'dust', x: ecx, y: e.y + e.h, n: 2 }); if (hx || e.t > 120) { e.ph = 2; e.t = 0; G.emit('shake', 0.6); G.emit('sfx', 'thud'); } }
        else if (e.t > (R ? 40 : 60)) done();
        break;
      case 'volley':
        if (e.t === Math.round(26 / sp) || (R && e.t === 46)) { const n = R ? 5 : 3; for (let i = 0; i < n; i++) this.aim(e, G, D.shot || 'orb', (i - (n - 1) / 2) * 0.22, 2.6); G.emit('sfx', 'fire'); }
        if (e.t > 70) done();
        break;
      case 'rain':
        if (e.t === 30) { const n = R ? 7 : 5, w = Math.min(G.viewW, sec.x1 - sec.x0); for (let i = 0; i < n; i++) { const x = Math.max(sec.x0 + 20, Math.min(sec.x1 - 30, pcx + (i - (n - 1) / 2) * (w / n))); let ty = sec.sy * SH; while (ty < sec.sy * SH + 10 && PHYS.solidCell(G.lv.cell(Math.floor(x / T), ty))) ty++; G.later(i * 7, () => G.spawnShot(D.rain || 'drop', x, ty * T + 1, 0, 1)); } G.emit('sfx', 'roar'); G.emit('shake', 0.3); }
        if (e.t > 80) done();
        break;
      case 'wave':
        if (e.t === Math.round(22 / sp) || e.t === Math.round(48 / sp)) { const fy = e.y + e.h - 14; G.spawnShot('shock', e.x - 12, fy, -2.4, 0); G.spawnShot('shock', e.x + e.w, fy, 2.4, 0); G.emit('shake', 0.4); G.emit('sfx', 'thud'); }
        if (e.t > 70) done();
        break;
      case 'breath':
        if (D.fly) this.hover(e, G, pcx - e.face * 90);
        if (e.t > 24 && e.t < 70 && e.t % 6 === 0) this.aim(e, G, D.shot || 'fireball', Math.sin(e.t * 0.3) * 0.15, 3.0);
        if (e.t === 25) G.emit('sfx', 'spit');
        if (e.t > 90) done();
        break;
      case 'swoop':
        if (e.ph === 0) { const ty = sec.y0 + 26; e.y += (ty - e.y) * 0.08; e.x += Math.sign(pcx - ecx) * Math.min(1.6, Math.abs(pcx - ecx) * 0.05); if (e.t > 40) { e.ph = 1; e.t = 0; e.tx = pcx; e.ty = p.y + p.h - e.h; G.emit('sfx', 'roar'); } }
        else if (e.ph === 1) { const dx = e.tx - ecx, dy = e.ty - e.y, d = Math.hypot(dx, dy) || 1, v = 3.6 * sp; e.x += dx / d * v; e.y += dy / d * v; e.face = dx > 0 ? 1 : -1; if (d < 6 || e.t > 70) { e.ph = 2; e.t = 0; } }
        else { e.y -= 1.6; e.x = Math.max(sec.x0, Math.min(sec.x1 - e.w, e.x + e.face * 1)); if (e.t > 30) done(); }
        break;
      case 'teleport':
        if (e.ph === 0) { e.alpha = Math.max(0, 1 - e.t / 24); if (e.t >= 24) { e.ph = 1; e.t = 0; const left = pcx > (sec.x0 + sec.x1) / 2; e.x = left ? sec.x0 + 40 : sec.x1 - 40 - e.w; e.face = left ? 1 : -1; G.emit('fx', { k: 'pop', x: e.x + e.w / 2, y: e.y + e.h / 2 }); G.emit('sfx', 'spit'); } }
        else { e.alpha = Math.min(1, e.t / 18); if (e.t > 24) { e.alpha = 1; done(); } }
        break;
      case 'summon':
        if (e.t === 30) { const alive = G.ents.filter(o => o.summoned && o.alive !== false && o.st !== 'dead').length; for (let i = 0; i < Math.min(2, 3 - alive); i++) { const tx = Math.floor((ecx + (i ? 30 : -30)) / T), ty = Math.floor((e.y + e.h - 1) / T) - (D.fly ? 0 : 0); const f = makeEnt({ ch: D.summon || 'g', tx, ty, sx: 0, sy: 0, sec: sec.id }, G); if (f) { f.summoned = true; f.y = e.y + e.h - f.h; G.ents.push(f); G.emit('fx', { k: 'pop', x: f.x + f.w / 2, y: f.y + f.h / 2 }); } } G.emit('sfx', 'roar'); }
        if (e.t > 60) done();
        break;
    }
    e.x = Math.max(sec.x0 + 2, Math.min(sec.x1 - e.w - 2, e.x));
    if (D.fly) e.y = Math.max(sec.y0 + 4, Math.min(sec.y1 - 34 - e.h, e.y));
  },
  hover(e, G, tx) {
    const sec = G.sec, ty = sec.y0 + 70 + Math.sin(G.frame * 0.04) * 12, ecx = e.x + e.w / 2;
    e.x += Math.max(-1.3, Math.min(1.3, (tx + (G.frame % 400 < 200 ? 70 : -70) - ecx) * 0.03)); e.y += (ty - e.y) * 0.05;
    e.face = Math.sign(G.player.x - e.x) || e.face;
  },
  aim(e, G, kind, spread, v) {
    const p = G.player, sx = e.face > 0 ? e.x + e.w - 4 : e.x + 4, sy = e.y + e.h * 0.4;
    const a = Math.atan2(p.y + p.h / 2 - sy, p.x + p.w / 2 - sx) + spread;
    return G.spawnShot(kind, sx - 5, sy - 5, Math.cos(a) * v, Math.sin(a) * v);
  },
  slam(e, G, R) {
    G.emit('shake', 0.8); G.emit('sfx', 'thud'); G.emit('fx', { k: 'dust', x: e.x + e.w / 2, y: e.y + e.h, n: 12 });
    const fy = e.y + e.h - 14; G.spawnShot('shock', e.x - 12, fy, -2.4, 0); G.spawnShot('shock', e.x + e.w, fy, 2.4, 0);
    if (R) G.later(24, () => { G.spawnShot('shock', e.x - 12, fy, -1.7, 0); G.spawnShot('shock', e.x + e.w, fy, 1.7, 0); });
  },
  grav(e, G) { e.vy = Math.min(6, e.vy + 0.25); const h = PHYS.moveY(e, e.vy, G.lv, G.solids); e.onGround = !!(h && e.vy > 0); if (h) e.vy = 0; return h; },
  rage(e) { return e.hp <= e.maxHp / 2; },

  boar(e, G) {
    const p = G.player, R = this.rage(e);
    this.grav(e, G); e.t++;
    switch (e.st) {
      case 'idle': if (e.t > (R ? 20 : 40)) { e.face = Math.sign(p.x - e.x) || e.face; e.cyc++; if (e.cyc % 3 === 0) { e.st = 'crouch'; e.t = 0; } else { e.st = 'paw'; e.t = 0; G.emit('sfx', 'roar'); } } break;
      case 'paw': if (e.t > (R ? 26 : 40)) { e.st = 'charge'; e.t = 0; } break;
      case 'charge': {
        const hx = PHYS.moveX(e, e.face * (R ? 4 : 3.3), G.lv, G.solids);
        if (e.t % 6 === 0) G.emit('fx', { k: 'dust', x: e.x + e.w / 2, y: e.y + e.h, n: 2 });
        if (hx) { e.st = 'stun'; e.t = 0; G.emit('shake', 0.6); G.emit('sfx', 'thud');
          for (let i = 0; i < (R ? 4 : 3); i++) G.spawnShot('rock', G.sec.x0 + 40 + ((p.x - G.sec.x0 + (i - 1) * 70 + 1000) % Math.max(60, Math.min(G.viewW, G.sec.x1 - G.sec.x0) - 80)), G.sec.y0 + 8 - i * 30, 0, 0); }
        break;
      }
      case 'stun': if (e.t > (R ? 50 : 70)) { e.st = 'idle'; e.t = 0; e.face *= -1; } break;
      case 'crouch': if (e.t > 20) { e.st = 'leap'; e.t = 0; e.vy = -5.6; e.vx = Math.max(-2.2, Math.min(2.2, (p.x - e.x) / 46)); } break;
      case 'leap': PHYS.moveX(e, e.vx, G.lv, G.solids); if (e.onGround && e.t > 4) { G.emit('shake', 0.5); G.emit('sfx', 'thud'); G.spawnShot('shock', e.x - 12, e.y + e.h - 14, -2.2, 0); G.spawnShot('shock', e.x + e.w, e.y + e.h - 14, 2.2, 0); e.st = 'idle'; e.t = 0; } break;
    }
  },

  warlord(e, G) {
    const p = G.player, R = this.rage(e), dx = p.x + p.w / 2 - (e.x + e.w / 2);
    this.grav(e, G); e.t++;
    switch (e.st) {
      case 'idle': if (e.t > (R ? 18 : 34)) { e.st = 'walk'; e.t = 0; } break;
      case 'walk': {
        e.face = Math.sign(dx) || e.face; PHYS.moveX(e, e.face * (R ? 1.0 : 0.7), G.lv, G.solids);
        if (e.t > (R ? 36 : 60) || Math.abs(dx) < 30) {
          e.cyc++; const pick = ['leap', 'throw', 'charge', 'throw', 'leap', 'charge'][e.cyc % 6];
          e.st = pick === 'leap' ? 'crouch' : pick === 'throw' ? 'windup' : 'paw'; e.t = 0; e.face = Math.sign(dx) || e.face;
          e.high = e.cyc % 4 === 1; if (pick === 'charge') G.emit('sfx', 'roar');
        }
        break;
      }
      case 'crouch': if (e.t > (R ? 16 : 26)) { e.st = 'leap'; e.t = 0; e.vy = -6.2; e.vx = Math.max(-2.6, Math.min(2.6, dx / 50)); G.emit('sfx', 'jump2'); } break;
      case 'leap': PHYS.moveX(e, e.vx, G.lv, G.solids); if (e.onGround && e.t > 4) {
        G.emit('shake', 0.8); G.emit('sfx', 'thud'); G.emit('fx', { k: 'dust', x: e.x + e.w / 2, y: e.y + e.h, n: 12 });
        G.spawnShot('shock', e.x - 12, e.y + e.h - 14, -2.4, 0); G.spawnShot('shock', e.x + e.w, e.y + e.h - 14, 2.4, 0);
        if (R) { G.later(24, () => { G.spawnShot('shock', e.x - 12, e.y + e.h - 14, -1.7, 0); G.spawnShot('shock', e.x + e.w, e.y + e.h - 14, 1.7, 0); }); }
        e.st = 'recover'; e.t = 0; } break;
      case 'recover': if (e.t > (R ? 22 : 40)) { e.st = 'idle'; e.t = 0; } break;
      case 'windup': if (e.t > (R ? 20 : 32)) { e.st = 'throw'; e.t = 0; const s = G.spawnShot('axe', e.face > 0 ? e.x + e.w : e.x - 18, e.y + e.h - (e.high ? 44 : 22), e.face * 4.4, 0); s.owner = e; G.emit('sfx', 'spin'); } break;
      case 'throw': if (e.t > 90 || (e.t > 30 && !G.shots.some(s => s.kind === 'axe' && s.alive))) { e.st = 'idle'; e.t = 0; } break;
      case 'paw': if (e.t > (R ? 24 : 38)) { e.st = 'charge'; e.t = 0; } break;
      case 'charge': {
        const hx = PHYS.moveX(e, e.face * (R ? 4.6 : 3.8), G.lv, G.solids);
        if (e.t % 5 === 0) G.emit('fx', { k: 'dust', x: e.x + e.w / 2, y: e.y + e.h, n: 2 });
        if (hx) { e.st = 'stun'; e.t = 0; G.emit('shake', 0.7); G.emit('sfx', 'thud'); }
        break;
      }
      case 'stun': if (e.t > (R ? 46 : 66)) { e.st = 'idle'; e.t = 0; } break;
    }
  },
};
