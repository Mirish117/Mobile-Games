'use strict';
/* Doran: Mega Man-tight movement with a swordsman's kit.
   Constant-speed run, 3.5-tile jump with release cut, coyote time + jump buffer, ladders (up/down, jump to let go),
   a dash (ground or once in the air, dash-jumps carry the speed), a 3-hit sword combo with buffering and cancels,
   and a charged sword wave (hold Sword, release). All numbers are px / frame at 60 fps. */
const PL = {
  W: 12, H: 24, RUN: 1.45, ACC_G: 0.45, ACC_A: 0.32, GRAV: 0.25, JUMP: 5.3, CUT: -1.4, MAXF: 6.5,
  COYOTE: 6, JBUF: 8, ABUF: 14, DBUF: 8, DASH: 3.1, DASHT: 17, CLIMB: 1.35, HURT: 22, INV: 100, CHARGE: 45,
  HITS: [
    { len: 15, a0: 3, a1: 8, cancel: 9, reach: 23, dmg: 1, lunge: 0.7 },
    { len: 15, a0: 3, a1: 8, cancel: 9, reach: 23, dmg: 1, lunge: 0.7 },
    { len: 22, a0: 5, a1: 11, cancel: 15, reach: 29, dmg: 2, lunge: 1.8 },
  ],
};

function newPlayer(x, y) {
  return { x, y, w: PL.W, h: PL.H, vx: 0, vy: 0, face: 1, onGround: false, coyote: 0, jbuf: 0, abuf: 0, ride: null,
    climb: false, climbPh: 0, dash: 0, dashCd: 0, airDash: false, djump: false, dropT: 0,
    at: 0, combo: -1, hitSet: null, charge: 0, wave: 0,
    hp: 4, maxHp: 4, hurt: 0, inv: 0, dead: false, runPh: 0, landT: 0, anim: { key: 'doran_idle', i: 0 } };
}

function updatePlayer(p, I, G) {
  const lv = G.lv, S = G.solids;
  const cx = () => p.x + p.w / 2;
  if (p.inv > 0) p.inv--;
  if (p.jbuf > 0) p.jbuf--; if (I.jumpP) p.jbuf = PL.JBUF;
  if (p.abuf > 0) p.abuf--; if (I.atkP) p.abuf = PL.ABUF;
  if (p.dbuf > 0) p.dbuf--; if (I.dashP) p.dbuf = PL.DBUF;
  if (p.dashCd > 0) p.dashCd--; if (p.dropT > 0) p.dropT--; if (p.landT > 0) p.landT--;
  const dir = (I.r ? 1 : 0) - (I.l ? 1 : 0);
  const wasGround = p.onGround;

  /* ── hurt: knocked back, no control ── */
  if (p.hurt > 0) {
    p.hurt--; p.at = 0; p.combo = -1; p.dash = 0; p.climb = false; p.charge = 0;
    p.vx *= 0.9; p.vy = Math.min(PL.MAXF, p.vy + PL.GRAV);
    physics(p, G, false);
    setAnim(p); return;
  }

  /* ── charge + sword ── */
  const ST = G.stats || {}, CHG = ST.chargeT || PL.CHARGE;
  if (I.atk) p.charge++; else {
    if (p.charge >= CHG) { G.spawnWave(p); p.at = 1; p.combo = 2; p.hitSet = new Set(); p.wave = 12; G.emit('sfx', 'fire'); G.emit('shake', 0.25); }
    p.charge = 0;
  }
  if (p.wave > 0) p.wave--;
  if (p.at > 0) {
    const H = PL.HITS[p.combo];
    p.at++;
    if (ST.autoWave && p.combo === 2 && p.at === H.a0) G.spawnWave(p, true);
    if (p.abuf && p.at >= H.cancel && !p.climb) startHit(p, p.combo < 2 ? p.combo + 1 : 0);
    else if (p.at > H.len) { p.at = 0; p.combo = -1; }
  } else if (p.abuf) startHit(p, 0);

  /* ── ladders ── */
  const tx = Math.floor(cx() / T);
  if (!p.climb && p.dash === 0) {
    const bodyRow = Math.floor((p.y + p.h * 0.5) / T), feetRow = Math.floor((p.y + p.h - 1) / T);
    if (I.u && !I.jumpP && (lv.isLadder(tx, bodyRow) || lv.isLadder(tx, feetRow))) grab(p, tx);
    else if (I.d && p.onGround && lv.ladderTop(tx, Math.floor((p.y + p.h + 1) / T))) { grab(p, tx); p.y += 3; }
  }
  if (p.climb) {
    p.vx = 0; p.vy = 0; p.onGround = false; p.coyote = 0; p.airDash = false;
    if (dir) p.face = dir;
    let dy = 0;
    if (p.at === 0) dy = I.u ? -PL.CLIMB : I.d ? PL.CLIMB : 0;
    if (dy) p.climbPh += Math.abs(dy);
    const hit = PHYS.moveY(p, dy, lv, S, { noLadderTop: true });
    if (dy < 0) { // reached the top: step onto the ladder's top
      const r = Math.floor((p.y + p.h - 4) / T);
      if (!lv.isLadder(tx, r) && lv.isLadder(tx, r + 1)) { p.y = (r + 1) * T - p.h; p.climb = false; p.onGround = true; }
    }
    if (dy > 0 && hit) { p.climb = false; p.onGround = true; }
    const any = lv.isLadder(tx, Math.floor((p.y + 2) / T)) || lv.isLadder(tx, Math.floor((p.y + p.h * 0.5) / T)) || lv.isLadder(tx, Math.floor((p.y + p.h - 1) / T));
    if (!any) p.climb = false;
    if (p.climb && p.jbuf && !I.u) { p.climb = false; p.jbuf = 0; p.vy = 0; } // jump = let go (Mega Man)
    hazards(p, G); setAnim(p); return;
  }

  /* ── dash ── */
  if (p.dbuf && p.dashCd === 0 && p.dash === 0 && (p.onGround || !p.airDash)) {
    p.dbuf = 0; p.dash = PL.DASHT; p.dashCd = PL.DASHT + 8; if (!p.onGround) p.airDash = true;
    if (dir) p.face = dir; p.at = 0; p.combo = -1;
    G.emit('sfx', 'spin'); G.emit('fx', { k: 'dust', x: cx(), y: p.y + p.h, n: 5 });
  }
  if (p.dash > 0) p.dash--;

  /* ── run ── */
  const H = p.at > 0 ? PL.HITS[p.combo] : null;
  if (p.at === 0 && dir) p.face = dir;
  const W = G.water, floor = p.onGround ? G.lv.cell(Math.floor((p.x + p.w / 2) / T), Math.floor((p.y + p.h + 1) / T)) : 0;
  let target = dir * PL.RUN * (W ? 0.8 : 1) * (ST.speedMul || 1);
  if (H && p.onGround && p.dash === 0) target *= 0.25;
  if (p.djump && !p.onGround) target = dir === -p.face ? dir * PL.RUN : p.face * PL.DASH * 0.82;
  if (p.dash > 0) { p.vx = p.face * PL.DASH; if (!p.onGround) p.vy = 0; }
  else {
    const acc = floor === C.ICE ? 0.045 : p.onGround ? PL.ACC_G : PL.ACC_A * (W ? 0.6 : 1);
    p.vx += Math.max(-acc, Math.min(acc, target - p.vx));
  }
  if (H && p.at >= H.a0 && p.at <= H.a0 + 2 && p.onGround) p.vx += p.face * H.lunge * 0.5;

  /* ── jump ── */
  if (p.onGround) { p.coyote = PL.COYOTE; p.airDash = false; } else if (p.coyote > 0) p.coyote--;
  if (W && p.jbuf && !p.onGround && p.coyote === 0 && (p.stroke || 0) <= 0) { p.vy = -3.0; p.jbuf = 0; p.stroke = 9; G.emit('sfx', 'jump'); G.emit('fx', { k: 'bubbles', x: cx(), y: p.y + 4 }); }
  if (p.stroke > 0) p.stroke--;
  if (p.jbuf && (p.onGround || p.coyote > 0)) {
    if (I.d && p.onGround && p.groundOneway) { p.dropT = 10; p.jbuf = 0; } // down + jump: drop through
    else {
      p.vy = W ? -3.9 : -PL.JUMP; p.jbuf = 0; p.coyote = 0; p.onGround = false; p.stroke = 9;
      p.djump = p.dash > 0; if (p.dash > 0) p.dash = 0;
      if (H && p.at >= H.cancel) { p.at = 0; p.combo = -1; }
      G.emit('sfx', 'jump'); G.emit('fx', { k: 'dust', x: cx(), y: p.y + p.h, n: 4 });
    }
  }
  if (p.bounce > 0) p.bounce--;
  if (!I.jump && p.vy < PL.CUT && !W && !(p.bounce > 0)) p.vy = PL.CUT; // mushroom bounces always launch fully
  if (p.dash === 0 || p.onGround) {
    const hang = Math.abs(p.vy) < 0.7 && I.jump && !p.onGround ? 0.55 : 1;
    p.vy = W ? Math.min(1.7, p.vy + 0.11) : Math.min(PL.MAXF, p.vy + PL.GRAV * hang);
  }
  // conveyors carry, wind (or water currents) pushes
  if (p.onGround && (floor === C.CONVL || floor === C.CONVR)) PHYS.moveX(p, floor === C.CONVL ? -0.8 : 0.8, G.lv, G.solids);
  if (G.wind) PHYS.moveX(p, G.wind * (p.onGround ? 0.75 : 1), G.lv, G.solids);
  physics(p, G, true);
  if (p.onGround && !wasGround) { p.djump = false; if (p.fallV > 3) { p.landT = 6; G.emit('fx', { k: 'dust', x: cx(), y: p.y + p.h, n: 6 }); G.emit('sfx', 'thud'); } }
  if (p.onGround && Math.abs(p.vx) > 0.2) p.runPh += Math.abs(p.vx) * 0.09; else p.runPh = 0;
  hazards(p, G);
  setAnim(p);
}

function startHit(p, n) {
  p.combo = n; p.at = 1; p.abuf = 0; p.hitSet = new Set();
  if (n === 2) p.vy = Math.min(p.vy, p.onGround ? 0 : 0.5);
}
function grab(p, tx) { p.climb = true; p.x = tx * T + T / 2 - p.w / 2; p.at = 0; p.combo = -1; p.dash = 0; p.djump = false; p.vx = p.vy = 0; }

function physics(p, G, control) {
  const lv = G.lv, S = G.solids;
  const hx = PHYS.moveX(p, p.vx, lv, S);
  if (hx) { p.vx = 0; if (p.dash) p.dash = 0; }
  p.fallV = p.vy;
  const hy = PHYS.moveY(p, p.vy, lv, S, { drop: p.dropT > 0 });
  p.ride = null; p.groundOneway = false;
  if (hy && p.vy > 0) {
    p.onGround = true; p.vy = 0;
    if (hy.b && hy.b.ent) p.ride = hy.b.ent;
    p.groundOneway = hy.c === C.ONEWAY && lv.cell(hy.tx, hy.ty) === C.ONEWAY;
  } else if (hy && p.vy < 0) { p.vy = 0; p.onGround = false; }
  else if (!hy) {
    // still standing? (walking off a ledge clears it)
    const g = p.vy === 0 ? PHYS.ground(p, lv, S, { drop: p.dropT > 0 }) : 0;
    p.onGround = !!g; if (g && g.b && g.b.ent) p.ride = g.b.ent;
  }
}
function hazards(p, G) {
  if (!p.inv && PHYS.touchesSpike(p, G.lv)) G.killPlayer('spike');
  if (!G.water) { const lv = G.lv, y = Math.floor((p.y + p.h - 4) / T); for (const x of [Math.floor((p.x + 2) / T), Math.floor((p.x + p.w - 2) / T)]) if (lv.cell(x, y) === C.LIQUID) { G.killPlayer('liquid'); break; } }
  if (G.riseY != null && p.y + p.h - 4 > G.riseY) G.killPlayer('liquid');
}
function setAnim(p) {
  const a = p.anim;
  if (p.dead) { a.key = 'doran_death'; a.i = p.deadT > 20 ? 1 : 0; return; }
  if (p.hurt > 0) { a.key = 'doran_hurt'; a.i = p.hurt > 12 ? 0 : 1; return; }
  a.flip = false;
  if (p.climb && p.at === 0) { a.key = 'climb'; a.i = Math.floor(p.climbPh / 5) % 8; return; } // 8-frame climbing cycle
  if (p.at > 0) { const H = PL.HITS[p.combo], t = Math.min(0.999, p.at / H.len); a.key = 'doran_attack'; a.i = Math.floor(t * 4); if (p.combo === 1) a.i = [1, 2, 3, 3][a.i]; if (p.combo === 2) a.i = [2, 2, 3, 3][a.i]; return; }
  if (p.dash > 0) { a.key = 'doran_dash'; a.i = p.dash > 6 ? 0 : 1; return; }
  if (!p.onGround) { a.key = 'doran_jump'; a.i = p.vy < -1.5 ? 0 : p.vy < 1.5 ? 1 : 2; return; }
  if (Math.abs(p.vx) > 0.25) { a.key = 'doran_run'; a.i = Math.floor(p.runPh) % 2; return; }
  a.key = 'doran_idle'; a.i = 0;
}
/* the sword's damage box this frame, or null */
function swordBox(p) {
  if (p.at <= 0) return null;
  const H = PL.HITS[p.combo]; if (p.at < H.a0 || p.at > H.a1) return null;
  const ST = p.stats || {}, reach = H.reach * (ST.reachMul || 1);
  const x = p.face > 0 ? p.x + p.w - 3 : p.x + 3 - reach;
  return { x, y: p.y - 6, w: reach, h: p.h + 8, dmg: H.dmg + (p.combo === 2 ? ST.dmgBonus || 0 : 0) };
}
