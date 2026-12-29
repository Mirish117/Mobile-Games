'use strict';
/* Bosses with Mega Man-style patterns: every attack has a clear tell, a gap to punish, and gets faster in rage. */
const BOSS = {
  make(kind, x, y, G) {
    if (kind === 'mini') return { boss: 'boar', name: 'Thornback Boar', hp: 16, maxHp: 16, w: 40, h: 24, x: x - 12, y: y + 16 - 24, face: -1, st: 'wait', t: 0, flash: 0, cyc: 0, solid: false };
    return { boss: 'warlord', name: 'The Warlord', hp: 28, maxHp: 28, w: 30, h: 46, x: x - 7, y: y + 16 - 46, face: -1, st: 'wait', t: 0, flash: 0, cyc: 0, solid: false };
  },
  upd(e, G) {
    if (e.flash > 0) e.flash--;
    if (e.st === 'dead') { e.t++; if (e.t % 8 === 0 && e.t < 90) G.emit('fx', { k: 'boom', x: e.x + Math.random() * e.w, y: e.y + Math.random() * e.h }); if (e.t === 90) G.bossDefeated(e); return; }
    if (e.st === 'wait') return; // until the intro ends
    if (e.boss === 'boar') this.boar(e, G); else this.warlord(e, G);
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
