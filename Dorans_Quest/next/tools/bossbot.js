// god-mode bot: walk to each boss and keep slashing; checks every pattern runs and the boss can be beaten
const K = require('./load.js');
for (const [id, sx, sy] of (process.env.B ? JSON.parse(process.env.B) : [['1-2', 4, 0], ['1-3', 6, 0], ['2-2', 3, 3], ['2-3', 4, 0]])) {
  const g = new K.Game(K.STAGES[id]); const p = g.player;
  const sec = g.lv.sections.find(s => s.sx0 === sx && s.sy === sy);
  p.x = sec.x0 + 60; p.y = sec.y0 + 12 * 16 - p.h; g.enterSection(sec, false); g.snapCam();
  const sts = new Set(); let f = 0, hits = 0, shots = new Set();
  for (; f < 60 * 120; f++) {
    p.inv = 5; p.hp = 4;
    const b = g.boss; if (!b || b.alive === false || b.st === 'dead') break;
    sts.add(b.st); g.shots.forEach(s => shots.add(s.kind));
    const dx = b.x + b.w / 2 - (p.x + p.w / 2);
    const high = b.y + b.h < p.y - 4; const I = { l: dx < -18, r: dx > 18, atkP: f % 9 === 0, atk: false, jumpP: high ? f % 24 === 0 : (!g.water && f % 50 === 0), jump: high ? f % 24 < 18 : (!g.water && f % 50 < 12) };
    g.step(I); for (const e of g.events) if (e.t === 'sfx' && e.a === 'bosshit') hits++; g.events.length = 0;
  }
  console.log(id, g.boss ? g.boss.name : '', 'defeated:', !g.boss || g.boss.st === 'dead' || g.boss.alive === false, 'after', (f / 60).toFixed(1) + 's', 'hits', hits, 'states', [...sts].join(','), 'shots', [...shots].join(','), 'stage state', g.state);
}
