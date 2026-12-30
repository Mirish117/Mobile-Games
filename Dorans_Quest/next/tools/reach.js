// Reachability: breadth-first search over landing states using the real game model (enemies removed, bosses
// skipped). Reports whether the goal / boss room is reachable and which runes can be collected.
const K = require('./load.js');
const id = process.argv[2], maxStates = +process.argv[3] || 6000;
const def = K.STAGES[id];

function mk() {
  const g = new K.Game(def, { lives: 99 });
  return g;
}
function strip(g) { g.ents = g.ents.filter(e => !(e.k === 'foe' || e.k === 'mini' || e.k === 'boss' || e.k === 'crusher' || e.k === 'firebar' || e.k === 'icicle' || e.k === 'bolt')); g.boss = null; if (g.state === 'intro') g.state = 'play'; }
function clone(g) {
  const c = Object.create(Object.getPrototypeOf(g));
  Object.assign(c, g);
  c.player = Object.assign({}, g.player, { anim: Object.assign({}, g.player.anim), hitSet: null });
  c.ents = g.ents.map(e => Object.assign({}, e)); c.shots = []; c.events = []; c.timers = [];
  c.cam = Object.assign({}, g.cam); c.taken = new Set(g.taken); c.runes = g.runes.slice(); c.check = Object.assign({}, g.check);
  c.solids = [];
  return c;
}
const NOI = { l: 0, r: 0, u: 0, d: 0, jump: 0, jumpP: 0, atk: 0, atkP: 0, dashP: 0 };
const ACTIONS = [];
for (const dir of [1, -1, 0]) for (const runup of [0, 10]) for (const jump of [0, 6, 13, 40]) for (const dash of process.env.NODASH ? [0] : [0, 1]) {
  if (dir === 0 && (runup || dash)) continue; if (!jump && runup) continue;
  ACTIONS.push({ dir, runup, jump, dash });
}
for (const dir of [1, -1]) for (const w of [4, 12]) ACTIONS.push({ dir, walk: w });
for (const c of ['u', 'd']) ACTIONS.push({ climb: c }), ACTIONS.push({ climb: c, dirc: 1 }), ACTIONS.push({ climb: c, dirc: -1 });
ACTIONS.push({ drop: 1 });
if (K.WORLDS[(+id.split('-')[0]) - 1].water) for (const dir of [1, -1, 0]) for (const n of [1, 2, 4, 7]) ACTIONS.push({ swim: n, dir });
for (const dir of [1, -1]) ACTIONS.push({ wait: 30, dir: 0 }); // wait for timed blocks / platforms

function run(g, a) {
  const p0 = g.player;
  for (let f = 0; f < 320; f++) {
    const I = Object.assign({}, NOI);
    if (a.swim) { I.l = a.dir < 0; I.r = a.dir > 0; const k = f % 11; if (Math.floor(f / 11) < a.swim) { I.jump = k < 6; I.jumpP = k === 0; } else if (f > a.swim * 11 + 2) { if (g.player.onGround || f > a.swim * 11 + 40) return !g.player.dead; } }
    else if (a.wait) { if (f >= a.wait) return true; }
    else if (a.walk) { I.l = a.dir < 0; I.r = a.dir > 0; if (f >= a.walk) return settle(g); }
    else if (a.climb) {
      if (f < 4 && a.dirc) { I.l = a.dirc < 0; I.r = a.dirc > 0; }
      I[a.climb] = 1;
      if (f > 8 && !g.player.climb && g.player.onGround) return true;
      if (f > 200) return g.player.climb || g.player.onGround;
    } else if (a.drop) { I.d = 1; if (f === 1) { I.jump = 1; I.jumpP = 1; } if (f > 2) return settle(g); }
    else {
      const t = f - a.runup; I.l = a.dir < 0; I.r = a.dir > 0;
      if (t === 0 && a.dash) I.dashP = 1;
      if (a.jump && t >= (a.dash ? 2 : 0) && t < (a.dash ? 2 : 0) + a.jump) { I.jump = 1; if (t === (a.dash ? 2 : 0)) I.jumpP = 1; }
      if (!a.jump && t > 18) return settle(g);
      if (t > 6 && g.player.onGround && g.state === 'play') return true;
    }
    stepG(g, I);
    if (g.player.dead || g.state === 'over') return false;
    if (g.state === 'clear') return true;
  }
  return g.player.onGround || g.player.climb;
}
function settle(g) { for (let f = 0; f < 200; f++) { if (g.player.onGround && g.state === 'play') return true; stepG(g, NOI); if (g.player.dead) return false; if (g.state === 'clear') return true; } return false; }
function stepG(g, I) { g.step(I); g.events.length = 0; if (g.state === 'intro' || g.boss) strip(g); }

const yoku = def.screens.some(s => s.rows.some(r => /[123]/.test(r)));
const plats = def.screens.some(s => s.rows.some(r => /[mn]/.test(r)));
const secTimed = {}; for (const e of K.parseStage(def).ents) { if ('123'.includes(e.ch)) secTimed[e.sec] = 1; if ('mn'.includes(e.ch)) secTimed[e.sec] = secTimed[e.sec] || 2; }
const key = g => { const p = g.player, tm = secTimed[g.sec.id]; return [g.sec.id, Math.round(p.x / 5), Math.round(p.y / 5), p.climb ? 1 : 0, tm === 1 ? Math.floor((g.frame % 180) / 20) : tm === 2 ? Math.floor(g.frame % 400 / 40) : tm === 3 ? Math.floor(g.frame % 600 / 40) : 0, g.riseY != null ? Math.floor(g.riseY / 24) : ''].join(','); };
const g0 = mk(); strip(g0);
if (process.env.START) { const [sx, sy, col, row] = process.env.START.split(',').map(Number); const p = g0.player; p.x = sx * 512 + col * 16 + 2; p.y = sy * 240 + row * 16 - p.h; g0.enterSection(g0.lv.secAt(p.x + 6, p.y + 12), true); strip(g0); g0.snapCam(); }
const seen = new Set([key(g0)]), Q = [g0];
let clear = false, runes = [0, 0, 0], bossRoom = false, sims = 0, bestX = 0;
while (Q.length && seen.size < maxStates) {
  const g = Q.shift();
  for (const a of ACTIONS) {
    const c = clone(g); sims++;
    if (!run(c, a)) continue;
    c.runes.forEach((v, i) => v && (runes[i] = 1));
    if (c.state === 'clear') { clear = true; continue; }
    if (c.sec.boss || c.lv.sections[c.sec.id].boss) bossRoom = true;
    bestX = Math.max(bestX, c.player.x); (globalThis.SECS = globalThis.SECS || {})[c.sec.id] = ((globalThis.SECS||{})[c.sec.id]||0)+1;
    const k = key(c); if (seen.has(k)) continue; seen.add(k); Q.push(c);
  }
}
const bossStage = def.screens.some(s => s.rows.some(r => r.includes('K')));
console.log(JSON.stringify({ id, ok: bossStage ? bossRoom : clear, clear, bossRoom, runes: runes.join(''), states: seen.size, sims, exhausted: Q.length === 0, secs: globalThis.SECS, bestX: Math.round(bestX) }));
