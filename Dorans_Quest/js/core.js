'use strict';
/* Doran's Quest: core architecture.
   EVENTS  - event bus (observer pattern). Gameplay emits facts ('PlayerTookDamage', 'EnemyKilled'…); graphics, sound,
             UI and haptics subscribe and react, so systems never call each other directly.
   GSM     - global game state machine: Menu, Map, Playing, Paused, GameOver, Victory, with enter/exit hooks.
   CLOCK   - fixed-timestep loop (60 Hz physics, identical on every display) with an interpolation factor so 90/120 Hz
             screens render smooth in-between frames, and delta-time for time-based effects.
   JUICE   - trauma-based screen shake (shake = trauma², decays over time, smooth noise, slight rotation),
             hit-stop (freeze frames on heavy impacts), damage flash, chromatic-aberration pulses. */

const EVENTS = (() => {
  const L = new Map();
  return {
    on(name, fn) { if (!L.has(name)) L.set(name, []); L.get(name).push(fn); return () => this.off(name, fn); },
    off(name, fn) { const a = L.get(name); if (a) { const i = a.indexOf(fn); if (i >= 0) a.splice(i, 1); } },
    emit(name, data) { const a = L.get(name); if (!a) return; for (const fn of a.slice()) { try { fn(data || {}); } catch (e) { console.error('[event ' + name + ']', e); } } },
  };
})();

/* global game state: one state at a time, every change announced on the bus */
const GSM = (() => {
  const S = { BOOT: 'boot', MENU: 'menu', MAP: 'map', PLAYING: 'playing', PAUSED: 'paused', GAMEOVER: 'gameover', VICTORY: 'victory' };
  const hooks = {};
  let current = S.BOOT, prev = null;
  return {
    S,
    get current() { return current; }, get prev() { return prev; },
    is(...names) { return names.includes(current); },
    onEnter(state, fn) { (hooks['in:' + state] = hooks['in:' + state] || []).push(fn); },
    onExit(state, fn) { (hooks['out:' + state] = hooks['out:' + state] || []).push(fn); },
    go(next, data) {
      if (next === current) return;
      const from = current;
      for (const fn of hooks['out:' + from] || []) fn(next, data);
      prev = from; current = next;
      for (const fn of hooks['in:' + next] || []) fn(from, data);
      EVENTS.emit('StateChanged', { from, to: next, data });
    },
  };
})();

const CLOCK = {
  STEP: 1000 / 60,      // fixed physics step (ms)
  dt: 1 / 60,           // seconds per physics step, for time-based effects
  alpha: 0,             // 0..1: how far the display frame sits between the last two physics steps
  frameDt: 1 / 60,      // real seconds since the previous display frame
  acc: 0, last: 0, time: 0,
  // advances the simulation in fixed steps; returns the number of steps taken (capped, so a slow frame can't spiral)
  tick(now, step) {
    if (!this.last) this.last = now;
    const raw = Math.min(100, now - this.last); this.last = now; this.frameDt = raw / 1000; this.time += raw / 1000;
    this.acc += raw; let n = 0;
    while (this.acc >= this.STEP && n < 5) { step(); this.acc -= this.STEP; n++; }
    if (n === 5) this.acc = 0;
    this.alpha = Math.max(0, Math.min(1, this.acc / this.STEP));
    return n;
  },
};

const JUICE = (() => {
  const J = {
    trauma: 0, hitstop: 0, flash: 0, flashCol: [1, 1, 1], aberr: 0, dmg: 0, enabled: true,
    addTrauma(t) { if (this.enabled) this.trauma = Math.min(1, this.trauma + t); },
    freeze(frames) { this.hitstop = Math.max(this.hitstop, frames); },
    pulse(col, a) { this.flashCol = col; this.flash = Math.max(this.flash, a); },
    reset() { this.trauma = 0; this.hitstop = 0; this.flash = 0; this.aberr = 0; this.dmg = 0; },
    // called once per physics step
    step(dt) {
      this.trauma = Math.max(0, this.trauma - 1.5 * dt);
      this.flash = Math.max(0, this.flash - 3.5 * dt); this.aberr = Math.max(0, this.aberr - 2.5 * dt); this.dmg = Math.max(0, this.dmg - 1.8 * dt);
    },
    // smooth value noise for shake: never random jitter, always flowing
    _n(x) { const i = Math.floor(x), f = x - i, h = k => { const s = Math.sin(k * 127.1 + 311.7) * 43758.5453; return (s - Math.floor(s)) * 2 - 1; }; const u = f * f * (3 - 2 * f); return h(i) * (1 - u) + h(i + 1) * u; },
    // camera offset (world units) and rotation (radians) for the current trauma
    shake(t) {
      if (!this.enabled) return { x: 0, y: 0, r: 0 };
      const s = this.trauma * this.trauma, f = 22;
      return { x: 7 * s * this._n(t * f), y: 5 * s * this._n(t * f + 50), r: 0.035 * s * this._n(t * f + 100) };
    },
  };
  return J;
})();

/* reactions to gameplay events: feel (juice), sound and haptics live here, not in the gameplay code */
(() => {
  const buzz = (ms) => { try { if (navigator.vibrate && JUICE.enabled) navigator.vibrate(ms); } catch (e) { } };
  EVENTS.on('PlayerTookDamage', () => { JUICE.addTrauma(0.45); JUICE.freeze(5); JUICE.aberr = 1; JUICE.dmg = 1; buzz(40); AUDIO.sfx('hurt'); });
  EVENTS.on('EnemyHit', (d) => { JUICE.addTrauma(d.killed ? 0.28 : 0.16); JUICE.freeze(d.killed ? 5 : d.heavy ? 4 : 2); if (d.killed) buzz(12); });
  EVENTS.on('BossHit', (d) => { JUICE.addTrauma(0.32); JUICE.freeze(d.heavy ? 7 : 5); JUICE.aberr = Math.max(JUICE.aberr, 0.4); buzz(20); });
  EVENTS.on('BossDefeated', () => { JUICE.addTrauma(0.9); JUICE.freeze(20); JUICE.pulse([1, 1, 1], 0.85); buzz(120); });
  EVENTS.on('PlayerJumped', (d) => AUDIO.sfx(d.air ? 'jump2' : 'jump'));
  EVENTS.on('PlayerLanded', (d) => { if (d.impact > 4.2) { JUICE.addTrauma(Math.min(0.22, (d.impact - 4) * 0.08)); AUDIO.sfx('bump'); } });
  EVENTS.on('PlayerDashed', () => AUDIO.sfx('jump2'));
  EVENTS.on('PlayerAttacked', () => AUDIO.sfx('spin'));
  EVENTS.on('CoinCollected', () => AUDIO.sfx('coin'));
  EVENTS.on('PlayerDied', () => { JUICE.addTrauma(0.6); JUICE.pulse([0.6, 0, 0], 0.5); buzz(80); });
  EVENTS.on('StateChanged', (d) => { if (d.to !== GSM.S.PLAYING && d.to !== GSM.S.PAUSED) JUICE.reset(); });
})();
