'use strict';
/* Doran's Quest: app shell (saves, input, screens, shop, HUD, main loop). */
const SAVE_KEY = 'dorans-quest-v2';
const $ = (id) => document.getElementById(id);
const LEVEL_WORLD = (id) => parseInt(id, 10) - 1;
const totalRunes = () => Object.keys(LEVELS).length * 3;

const BUILD = 19; // must match version.json; shown on the title screen. Bump both on every release.
function defSave() {
  return { v: 1, started: false, lives: 5, coins: 0, power: 0, world: 0, node: 'w1s', unlocked: 0, cleared: {}, runes: {},
    upg: { hearts: 0, blade: 0, dash: 0, boots: 0, magnet: 0, wind: 0, acorn: 0, scarf: 0 }, bag: [], cards: [], star: false, bonusHeart: false, won: false,
    stats: { enemies: 0, deaths: 0 }, sfx: true, music: true, controls: 'stick', blades: { steel: true }, blade: 'steel' };
}

/* ── input: keyboard, touch, gamepad ── */
const Input = {
  keys: {}, touch: { left: false, right: false, up: false, down: false, jump: false, run: false, act: false, dash: false }, prev: {},
  read() {
    const k = this.keys, t = this.touch, g = this.pad();
    const c = {
      left: !!(k.ArrowLeft || k.KeyA || t.left || g.left), right: !!(k.ArrowRight || k.KeyD || t.right || g.right),
      up: !!(k.ArrowUp || k.KeyW || t.up || g.up), down: !!(k.ArrowDown || k.KeyS || t.down || g.down),
      jump: !!(k.Space || k.KeyZ || k.KeyK || t.jump || g.jump),
      run: !!(t.run),
      act: !!(k.KeyX || k.KeyJ || t.act || g.act),
      dash: !!(k.KeyC || k.KeyL || k.ShiftLeft || k.ShiftRight || t.dash || g.dash),
      enter: !!(k.Space || k.KeyZ || k.KeyK || k.Enter || g.jump),
      start: !!(k.Escape || k.KeyP || g.start),
    };
    for (const n of ['left', 'right', 'up', 'down', 'jump', 'run', 'act', 'dash', 'enter', 'start']) c[n + 'P'] = c[n] && !this.prev[n];
    c.runP = c.actP;
    c.startP = c.startP || (k.Enter && !this.prev.enterKey && App.state === 'level');
    c.enterKey = !!k.Enter;
    this.prev = c; return c;
  },
  pad() {
    const o = {}; const gp = navigator.getGamepads ? [...navigator.getGamepads()].find(Boolean) : null;
    if (!gp) return o;
    const b = (i) => gp.buttons[i] && gp.buttons[i].pressed;
    o.left = gp.axes[0] < -0.4 || b(14); o.right = gp.axes[0] > 0.4 || b(15); o.up = gp.axes[1] < -0.5 || b(12); o.down = gp.axes[1] > 0.5 || b(13);
    o.jump = b(0); o.act = b(2) || b(3); o.dash = b(1) || b(5) || b(7); o.start = b(9);
    return o;
  },
};

const App = {
  VW: 400, VH: 240, state: 'title', run: null, map: null, save: null, paused: false, panelOpen: false, demo: null, hudKey: '',
  icons: {},

  init() {
    this.cv = $('cv'); this.ctx = this.cv.getContext('2d');
    this.save = this.load();
    FX.init(this.cv); FX.onChange = () => this.resize(); JUICE.enabled = this.save.shake !== false; // HD-2D post-processing + feel settings
    AUDIO.setSfx(this.save.sfx); AUDIO.setMusic(this.save.music);
    this.map = new WorldMap(this);
    this.resize(); addEventListener('resize', () => this.resize()); addEventListener('orientationchange', () => setTimeout(() => this.resize(), 200));
    this.bindInput();
    $('panel').addEventListener('click', (e) => { const b = e.target.closest('[data-act]'); if (b && !b.disabled) this.act(b.dataset.act, b.dataset.arg); });
    $('mapTop').addEventListener('click', (e) => { const b = e.target.closest('[data-act]'); if (b) this.act(b.dataset.act, b.dataset.arg); });
    $('mapBot').addEventListener('click', (e) => { const b = e.target.closest('[data-act]'); if (b && !b.disabled) this.act(b.dataset.act, b.dataset.arg); });
    $('title').addEventListener('click', (e) => { const b = e.target.closest('[data-act]'); if (b) this.act(b.dataset.act, b.dataset.arg); });
    $('pauseBtn').addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); AUDIO.init(); if (this.state === 'level' && !this.run.dead && !this.run.clear) this.togglePause(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden && this.state === 'level' && !this.paused && this.run && !this.run.clear && !this.run.dead) this.togglePause(); });
    SPR.load(() => { this.makeIcons(); this.showTitle(); $('loading').classList.add('hidden'); });
    // fixed 60 Hz simulation, rendered every display frame with interpolation (smooth on 60/90/120 Hz screens)
    const loop = (t) => {
      CLOCK.tick(t, () => this.step());
      this.render(); FX.frameTime(CLOCK.frameDt * 1000);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      // pick up new versions automatically: check on launch and whenever the app comes back to the foreground
      const hadController = !!navigator.serviceWorker.controller;
      navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((reg) => {
        reg.update().catch(() => { });
        document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => { }); });
      }).catch(() => { });
      navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadController) this.updateReady(); });
    }
    // live updates: on launch, whenever the app returns to the screen, and every few minutes, ask GitHub for the
    // newest build number (cache-busted, so neither the phone nor GitHub's servers hand back an old answer)
    if (location.protocol.startsWith('http')) {
      this.checkUpdate();
      document.addEventListener('visibilitychange', () => { if (!document.hidden) this.checkUpdate(); });
      setInterval(() => this.checkUpdate(), 4 * 60 * 1000);
    }
  },
  checkUpdate() {
    fetch('version.json?t=' + Date.now(), { cache: 'no-store' }).then(r => r.ok ? r.json() : null)
      .then(v => { if (v && v.build > BUILD) this.updateReady(v.build); }).catch(() => { });
  },
  updateReady(build) {
    if (this.updating) return;
    // reload at most once per new build, so a slow server can never cause a reload loop
    const tag = 'dq-update-' + (build || 'sw');
    try { if (sessionStorage.getItem(tag)) return; } catch (e) { }
    if (this.state === 'level') { // never yank you out of a level: install as soon as you leave it
      if (!this.pendingUpdate) this.toast('Update downloaded: it installs when you finish this level');
      this.pendingUpdate = build || this.pendingUpdate || true; return;
    }
    this.updating = true; try { sessionStorage.setItem(tag, '1'); } catch (e) { }
    const l = $('loading'); if (l) { l.querySelector('span').textContent = 'Updating…'; l.classList.remove('hidden'); }
    setTimeout(() => location.reload(), 300);
  },

  makeIcons() {
    const I = this.icons;
    for (const [k, key] of Object.entries({ heart: 'potred', flower: 'potblue', feather: 'potgreen', star: 'gemgreen', life: 'gemred', shard: 'runestone', coin: 'coin', rune: 'gemblue', potred: 'potred', potblue: 'potblue', potgreen: 'potgreen', gemgreen: 'gemgreen', gemred: 'gemred' })) I[k] = SPR.icon(key, 0, 64);
    I.doran = 'assets/portrait.jpg';
    const hc = (fill) => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.translate(32, 34); x.scale(2.6, 2.6);
      x.beginPath(); x.moveTo(0, 9); x.bezierCurveTo(-14, 0, -10, -12, 0, -5); x.bezierCurveTo(10, -12, 14, 0, 0, 9); x.closePath();
      if (fill) { const g = x.createLinearGradient(0, -10, 0, 9); g.addColorStop(0, '#ff7a8a'); g.addColorStop(1, '#c41f3a'); x.fillStyle = g; x.fill(); x.fillStyle = 'rgba(255,255,255,0.55)'; x.beginPath(); x.ellipse(-4, -4, 2.4, 1.6, -0.5, 0, 7); x.fill(); }
      x.lineWidth = 1.4; x.strokeStyle = fill ? '#5a0a18' : 'rgba(255,255,255,0.45)'; x.stroke(); return c.toDataURL(); };
    I.heartFull = hc(true); I.heartEmpty = hc(false);
  },
  load() {
    try { const raw = localStorage.getItem(SAVE_KEY); if (raw) { const d = JSON.parse(raw), s = Object.assign(defSave(), d); s.upg = Object.assign(defSave().upg, d.upg || {}); if (s.power === 2) { s.power = 0; s.arcane = Math.max(1, s.arcane || 1); } s.stats = Object.assign(defSave().stats, d.stats || {}); s.blades = Object.assign({ steel: true }, d.blades || {}); return s; } } catch (e) { }
    return defSave();
  },
  persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.save)); } catch (e) { } },
  runeTotal() { let n = 0; for (const k in this.save.runes) n += this.save.runes[k].filter(Boolean).length; return n; },

  resize() {
    const W = innerWidth, H = innerHeight;
    let cw = W, ch = H;
    if (W / H < 1.25) ch = Math.round(W * 240 / 300); // portrait: letterbox a landscape view
    let d = Math.min(window.devicePixelRatio || 1, FX.active() ? 2.25 : 2.5); const budget = FX.pixelBudget();
    while (cw * ch * d * d > budget && d > 0.75) d -= 0.125;
    this.cv.width = Math.round(cw * d); this.cv.height = Math.round(ch * d);
    this.cv.style.width = cw + 'px'; this.cv.style.height = ch + 'px';
    this.VH = 240; const S = this.cv.height / 240; this.VW = this.cv.width / S;
    FX.resize();
    ART.setScale(S);
    $('rotate').classList.toggle('hidden', !(H > W * 1.1) || this.state === 'title');
  },

  bindInput() {
    addEventListener('keydown', (e) => { AUDIO.init(); this.keyFix(e, true); if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault(); });
    addEventListener('keyup', (e) => this.keyFix(e, false));
    addEventListener('blur', () => { Input.keys = {}; });
    document.addEventListener('pointerdown', () => AUDIO.init(), { capture: true });
    const pad = $('touch'), pts = new Map();
    const stick = $('stick'), knob = $('knob'), a = $('tbA'), b = $('tbB'), dB = $('tbD'), bl = $('tbL'), br = $('tbR'), bu = $('tbUp'), bd = $('tbDn');
    let stickId = null, sx = 0, sy = 0;
    const recompute = () => {
      const t = Input.touch; t.left = t.right = t.up = t.down = t.jump = t.run = t.act = t.dash = false;
      const W = innerWidth, rb = b.getBoundingClientRect(), rd = dB.getBoundingClientRect();
      const cB = [rb.left + rb.width / 2, rb.top + rb.height / 2], rB = rb.width / 2 + 12, cD = [rd.left + rd.width / 2, rd.top + rd.height / 2], rD = rd.width / 2 + 12;
      const buttons = this.save.controls === 'buttons';
      for (const [id, p] of pts) {
        if (p.x < W * 0.45) {
          if (buttons) { const hit = (el) => { const r = el.getBoundingClientRect(); return p.x >= r.left - 6 && p.x <= r.right + 6 && p.y >= r.top - 6 && p.y <= r.bottom + 6; };
            if (hit(bu)) { t.up = true; continue; } if (hit(bd)) { t.down = true; continue; }
            const r1 = bl.getBoundingClientRect(), r2 = br.getBoundingClientRect(); const mid = (r1.right + r2.left) / 2; if (p.x < mid) t.left = true; else t.right = true; continue; }
          if (stickId === null) { stickId = id; sx = p.x; sy = p.y; }
          if (id === stickId) {
            let dx = p.x - sx, dy = p.y - sy; const max = 46;
            if (dx > max) { sx = p.x - max; dx = max; } if (dx < -max) { sx = p.x + max; dx = -max; }
            if (dy > max) { sy = p.y - max; dy = max; } if (dy < -max) { sy = p.y + max; dy = -max; }
            if (dx < -12) t.left = true; else if (dx > 12) t.right = true;
            if (dy < -20) t.up = true; else if (dy > 20) t.down = true; // push up/down: ladders
            if (Math.abs(dx) > 40) t.run = true;
            stick.style.left = sx + 'px'; stick.style.top = sy + 'px'; knob.style.transform = `translate(${dx}px,${dy * 0.6}px)`;
          }
        } else {
          if (Math.hypot(p.x - cB[0], p.y - cB[1]) < rB) t.act = true; else if (Math.hypot(p.x - cD[0], p.y - cD[1]) < rD) t.dash = true; else t.jump = true;
        }
      }
      if (stickId !== null && !pts.has(stickId)) stickId = null;
      stick.classList.toggle('on', stickId !== null);
      if (stickId === null) knob.style.transform = '';
      a.classList.toggle('on', t.jump); b.classList.toggle('on', t.act); dB.classList.toggle('on', t.dash);
      bl.classList.toggle('on', t.left); br.classList.toggle('on', t.right); bu.classList.toggle('on', t.up); bd.classList.toggle('on', t.down);
    };
    pad.addEventListener('pointerdown', (e) => { e.preventDefault(); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); try { pad.setPointerCapture(e.pointerId); } catch (_) { } recompute(); });
    pad.addEventListener('pointermove', (e) => { if (pts.has(e.pointerId)) { pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); recompute(); } });
    const up = (e) => { pts.delete(e.pointerId); recompute(); };
    pad.addEventListener('pointerup', up); pad.addEventListener('pointercancel', up); pad.addEventListener('lostpointercapture', up);
    this.clearTouch = () => { pts.clear(); stickId = null; recompute(); };
    this.cv.addEventListener('pointerdown', (e) => {
      if (this.state !== 'map' || this.panelOpen) return;
      const r = this.cv.getBoundingClientRect();
      this.map.tap((e.clientX - r.left) / r.width * this.VW, (e.clientY - r.top) / r.height * this.VH, this.VW, this.VH);
    });
    document.addEventListener('touchmove', (e) => { if (this.state === 'level') e.preventDefault(); }, { passive: false });
    document.addEventListener('contextmenu', (e) => e.preventDefault());
  },
  keyFix(e, down) { Input.keys[e.code] = down; },

  step() {
    const inp = Input.read();
    if (this.state === 'level' && this.run) {
      if (inp.startP && !this.run.dead && !this.run.clear) { this.togglePause(); return; }
      if (!this.paused && !this.panelOpen) { JUICE.step(CLOCK.dt); this.run.vw = this.cv.width / (this.cv.height / 200); this.run.update(inp); this.updHud(); }
    } else if (this.state === 'map') {
      if (this.panelOpen) { if (inp.startP) { this.closePanel(); this.mapChanged(); } }
      else if (inp.startP) this.act('menu');
      else this.map.update(inp);
    }
  },
  render() {
    const ctx = this.ctx; ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.setTransform(1, 0, 0, 1, 0, 0);
    const LV = 200, SL = this.cv.height / LV, SM = this.cv.height / 240;
    if (!SPR.ready) { ctx.fillStyle = '#0d0a18'; ctx.fillRect(0, 0, this.cv.width, this.cv.height); return; }
    let look = 'map', lights = [];
    if (this.state === 'level' && this.run) { ART.setScale(SL); this.run.vw = this.cv.width / SL; this.run.draw(ctx, this.cv.width / SL, LV, this.paused || this.panelOpen ? 1 : CLOCK.alpha); look = this.run.style; lights = this.run.lights || []; }
    else if (this.state === 'map') { ART.setScale(SM); this.map.draw(ctx, this.VW, this.VH); }
    else { ctx.fillStyle = '#0d0a18'; ctx.fillRect(0, 0, this.cv.width, this.cv.height); }
    FX.present(look, lights, CLOCK.time);
  },

  /* ── screens ── */
  show(id, on) { $(id).classList.toggle('hidden', !on); },
  setMode(mode) {
    this.state = mode;
    GSM.go({ title: GSM.S.MENU, map: GSM.S.MAP, level: GSM.S.PLAYING }[mode] || GSM.S.MENU);
    this.show('hud', mode === 'level'); this.show('touch', mode === 'level'); $('touch').classList.toggle('btnmode', this.save.controls === 'buttons'); this.show('pauseBtn', mode === 'level');
    this.show('mapTop', mode === 'map'); this.show('mapBot', mode === 'map'); this.show('title', mode === 'title');
    if (this.clearTouch) this.clearTouch();
    $('banner').classList.add('hidden'); $('toast').classList.add('hidden');
    this.resize();
  },
  showTitle() {
    this.closePanel();
    AUDIO.play('title');
    const s = this.save;
    const wn = WORLDS[Math.min(WORLDS.length - 1, s.world || 0)], motes = Array.from({ length: 18 }, (_, i) => `<i style="left:${(i * 53) % 100}%;bottom:${(i * 37) % 60}%;animation-delay:-${(i * 1.7) % 11}s;animation-duration:${9 + (i * 3) % 7}s;--d:${i % 2 ? 1 : -1}"></i>`).join('');
    $('title').innerHTML = `
      <div class="tsky"></div><div class="tmid"></div><div class="trays"><b></b><b></b><b></b></div><div class="tfog"></div><div class="tmotes">${motes}</div>
      <img class="thero" src="assets/hero_hd.webp" alt="">
      <div class="tshade"></div>
      <div class="tcol">
        <div class="logo"><div class="l0">— Doran's Quest —</div><div class="l2">DORAN</div><div class="lrule"><span></span>✦<span></span></div><div class="l3">The Sunlantern Saga</div></div>
        <div class="tbtns">
          ${s.started ? `<button class="big" data-act="continue"><span>▶ Continue</span><small>${wn ? wn.name + ' · ' : ''}${this.runeTotal()}/${totalRunes()} runes</small></button>` : ''}
          <button class="${s.started ? 'sec' : 'big'}" data-act="new">${s.started ? 'New Game' : '<span>▶ Begin the Quest</span>'}</button>
        </div>
        <div class="topts"><button data-act="sfx">${s.sfx ? '🔊' : '🔇'} Sound</button><button data-act="music">${s.music ? '🎵' : '🚫'} Music</button></div>
        <button class="tprev" data-act="preview">✦ Try the new engine · Mega Man-style World 1</button>
        ${s.won ? `<div class="won">★ Sunlantern restored · ${this.runeTotal()}/${totalRunes()} runes</div>` : ''}
      </div>
      <div class="ver">build ${BUILD}</div>`;
    this.setMode('title');
  },
  showStory() {
    this.panel(`<h2>The Sunlantern Saga</h2>
      <p>For a hundred years the <b>Sunlantern</b> kept the kingdom of Aldermere bright. Then <b>the Necromancer</b> stole it, shattered it into three <b>Sun Shards</b>, and gave them to <b>the Warlord</b> and an <b>Ancient Wyvern</b> to guard. Endless night is falling.</p>
      <p><b>Doran the Wanderer</b> draws his sword and sets out through the Enchanted Forest, the Ruined Kingdom and the Dread Castle to bring the light home.</p>
      <ul class="tips"><li><b>Controls:</b> slide your left thumb to move (push further to sprint). Right side: <b>⤒</b> jump, <b>⚔</b> sword, <b>»</b> dash (you can't be hurt while dashing).</li>
      <li>Find the 3 hidden <img src="${this.icons.rune}"> Rune Crystals in every level to open secret levels.</li>
      <li>Grab <img src="${this.icons.coin}"> coins and spend them at the merchant's camp.</li>
      <li>Chests hold potions: <img src="${this.icons.heart}"> health, <img src="${this.icons.flower}"> Arcane Blade, <img src="${this.icons.feather}"> Wind Elixir.</li></ul>
      <button class="big" data-act="begin">Begin the quest ▶</button>`);
  },
  toMap() {
    if (this.pendingUpdate) { this.state = 'map'; this.updateReady(this.pendingUpdate === true ? null : this.pendingUpdate); return; }
    this.closePanel(); this.run = null; this.paused = false;
    this.setMode('map'); this.map.reset(); AUDIO.play('map'); this.mapChanged();
  },
  mapChanged() {
    const s = this.save, W = WORLDS[s.world], n = this.map.cur();
    const arcN = s.arcane || 0;
    $('mapTop').innerHTML = `
      <div class="wt"><b>World ${s.world + 1}</b><span>${W.name}</span></div>
      <div class="chips"><span class="chip"><img class="pt" src="${this.icons.doran}">×${s.lives}</span><span class="chip"><img src="${this.icons.coin}">${s.coins}</span>
      <span class="chip"><img src="${this.icons.rune}">${this.runeTotal()}/${totalRunes()}</span>${arcN ? `<span class="chip"><img src="${this.icons.flower}">${['I', 'II', 'III'][arcN - 1]}</span>` : ''}${s.power === 3 ? `<span class="chip"><img src="${this.icons.feather}"></span>` : ''}${s.star ? `<span class="chip"><img src="${this.icons.star}"></span>` : ''}</div>
      <div class="mbtns"><button data-act="items" aria-label="Item bag">🎒<small>${s.bag.length}</small></button><button data-act="menu" aria-label="Menu">☰</button></div>`;
    let title = '', sub = '', btn = '';
    const runeDots = (id) => { const r = s.runes[id] || []; return [0, 1, 2].map(i => `<i class="rd ${r[i] ? 'on' : ''}"></i>`).join(''); };
    if (n.type === 'level' || n.type === 'castle') {
      title = `${n.id} · ${LEVELS[n.id].name}`; sub = `${runeDots(n.id)} ${s.cleared[n.id] ? '<span class="ok">Cleared ✓</span>' : n.type === 'castle' ? '<span class="warn">Boss castle</span>' : ''}`;
      btn = `<button class="go" data-act="enter">Play ▶</button>`;
    } else if (n.type === 'secret') {
      const have = this.runeTotal(), lk = have < n.need;
      title = `Secret · ${LEVELS[n.id].name}`; sub = lk ? `<span class="warn">Needs ${n.need} <img src="${this.icons.rune}"> — you have ${have}</span>` : `${runeDots(n.id)} ${s.cleared[n.id] ? '<span class="ok">Cleared ✓</span>' : '<span class="ok">Unlocked!</span>'}`;
      btn = `<button class="go" data-act="enter" ${lk ? 'disabled' : ''}>${lk ? '🔒 Locked' : 'Play ★'}</button>`;
    } else if (n.type === 'shop') { title = "Merchant's Camp"; sub = 'Spend coins on upgrades and items'; btn = `<button class="go" data-act="enter">Shop 🛒</button>`; }
    else if (n.type === 'start') { title = s.world === 0 ? 'Lamplight Village' : `${W.name} Gate`; sub = s.world === 0 ? 'Tap a level, or use the arrow keys' : `Back to ${WORLDS[s.world - 1].name}`; btn = s.world > 0 ? `<button class="go" data-act="enter">◀ World ${s.world}</button>` : ''; }
    else if (n.type === 'next') { title = `Road to ${WORLDS[s.world + 1].name}`; sub = 'A new land awaits'; btn = `<button class="go" data-act="enter">World ${s.world + 2} ▶</button>`; }
    $('mapBot').innerHTML = `<div class="ni"><b>${title}</b><span>${sub}</span></div>${btn}`;
  },
  enterNode() {
    if (this.panelOpen || this.map.walking()) return;
    const s = this.save, n = this.map.cur();
    if (n.type === 'level' || n.type === 'castle') this.startLevel(n.id);
    else if (n.type === 'secret') { if (this.runeTotal() >= n.need) this.startLevel(n.id); else { AUDIO.sfx('error'); this.toast(`Find ${n.need - this.runeTotal()} more Rune Coins to open this!`); } }
    else if (n.type === 'shop') this.openShop();
    else if (n.type === 'next') { AUDIO.sfx('pipe'); s.world++; s.node = WORLDS[s.world].nodes[0].id; this.persist(); this.map.reset(); this.mapChanged(); this.banner(`World ${s.world + 1}`, WORLDS[s.world].name); }
    else if (n.type === 'start' && s.world > 0) { AUDIO.sfx('pipe'); s.world--; const W = WORLDS[s.world]; s.node = (W.nodes.find(x => x.type === 'next') || W.nodes[0]).id; this.persist(); this.map.reset(); this.mapChanged(); }
  },
  startLevel(id) {
    this.closePanel();
    this.save.started = true;
    this.setMode('level'); this.paused = false; this.hudKey = '';
    this.run = new Run(id, this.save, { onClear: (r) => this.onClear(r), onDeath: () => this.onDeath(), banner: (t, s2) => this.banner(t, s2) });
    this.run.vw = this.cv.width / (this.cv.height / 200); this.run.updCam(); this.run.cam = Math.max(0, this.run.player.x - this.run.vw * 0.42);
    this.banner(`${id.includes('S') ? 'Secret' : id.includes('C') ? 'Castle' : 'World ' + id}`, LEVELS[id].name);
    this.persist();
  },
  onClear(r) {
    const s = this.save, id = this.run.id;
    s.power = r.power === 3 ? 3 : 0; s.arcane = r.arc || 0;
    const firstClear = !s.cleared[id];
    s.cleared[id] = true;
    const prev = s.runes[id] || [false, false, false];
    const newR = r.runes.filter((v, i) => v && !prev[i]).length;
    s.runes[id] = prev.map((v, i) => v || r.runes[i]);
    let cardHtml = '';
    if (r.card) {
      s.cards.push(r.card); AUDIO.sfx('card');
      if (s.cards.length >= 3) {
        const same = s.cards.every(c => c === s.cards[0]), bonus = same ? { star: 5, flower: 3, berry: 2 }[s.cards[0]] : 1;
        s.lives += bonus;
        cardHtml = `<div class="cards">${s.cards.map(c => `<img src="${this.icons[c]}">`).join('')}</div><p class="ok">${same ? 'Perfect match!' : 'Card set!'} +${bonus} ${bonus > 1 ? 'lives' : 'life'}</p>`;
        s.cards = [];
      } else cardHtml = `<div class="cards">${s.cards.map(c => `<img src="${this.icons[c]}">`).join('')}${'<i class="slot"></i>'.repeat(3 - s.cards.length)}</div><p class="dim">Collect 3 goal cards for bonus lives</p>`;
    }
    this.persist();
    const runeRow = [0, 1, 2].map(i => `<img class="${s.runes[id][i] ? '' : 'ghost'}" src="${this.icons.rune}">`).join('');
    if (r.kind === 'boss') {
      const wi = LEVEL_WORLD(id);
      s.unlocked = Math.max(s.unlocked, wi + 1);
      if (wi === WORLDS.length - 1) { s.won = true; this.persist(); return this.showEnding(); }
      this.panel(`<h2>Sun Shard recovered!</h2><img class="shard" src="${this.icons.shard}"><p><b>${BOSSES[wi].name}</b> is beaten. ${wi + 1} of 3 shards found.</p>
        <div class="runes">${runeRow}</div><p>The road to <b>${WORLDS[wi + 1].name}</b> is open!</p><button class="big" data-act="toMap">To the map ▶</button>`);
      return;
    }
    this.panel(`<h2>Course clear!</h2><p class="lvl">${id} · ${LEVELS[id].name}</p>
      <div class="runes">${runeRow}</div>${newR ? `<p class="ok">+${newR} new Rune Coin${newR > 1 ? 's' : ''}!</p>` : ''}
      <p><img class="ic" src="${this.icons.coin}"> ${r.coins} coins collected</p>${cardHtml}
      ${firstClear && LEVELS[id].secret ? '<p class="ok">Secret level conquered!</p>' : ''}
      <button class="big" data-act="toMap">Continue ▶</button>`);
  },
  onDeath() {
    const s = this.save;
    s.lives--; s.power = 0; s.arcane = 0; this.persist();
    if (s.lives <= 0) {
      AUDIO.play('over'); GSM.go(GSM.S.GAMEOVER);
      this.panel(`<h2>Game over</h2><p>Doran dusts himself off. Your coins, upgrades and cleared levels are safe.</p><button class="big" data-act="gameover">Back to the map ▶</button>`);
      return;
    }
    this.run.reset(false); this.hudKey = '';
    this.banner(`Doran × ${s.lives}`, LEVELS[this.run.id].name);
  },
  showEnding() {
    const s = this.save, rt = this.runeTotal(), all = rt >= totalRunes();
    AUDIO.play('title'); GSM.go(GSM.S.VICTORY);
    this.panel(`<h2>The Sunlantern shines again!</h2><div class="cards"><img src="${this.icons.shard}"><img src="${this.icons.shard}"><img src="${this.icons.shard}"></div>
      <p>Morvax the Bog King has fled into the marshes, and light returns to Aldermere. The village throws a festival in Doran's honor.</p>
      <p class="stats">Runes ${rt}/${totalRunes()} · Enemies bopped ${s.stats.enemies} · Tumbles ${s.stats.deaths}</p>
      ${all ? '<p class="ok">★ Every Rune Coin found! You are a true Lamplighter! ★</p>' : '<p class="dim">Hidden Rune Coins still remain. Secret levels need them!</p>'}
      <button class="big" data-act="toMap">Keep exploring ▶</button>`);
  },
  togglePause() {
    if (this.state !== 'level') return;
    this.paused = !this.paused;
    GSM.go(this.paused ? GSM.S.PAUSED : GSM.S.PLAYING);
    if (this.paused) {
      const s = this.save;
      AUDIO.sfx('select');
      this.panel(`<h2>Paused</h2><p class="lvl">${this.run.id} · ${LEVELS[this.run.id].name}</p>
        <button class="big" data-act="resume">Resume ▶</button><button data-act="restart">Restart level</button><button data-act="exitLevel">Exit to map</button>
        <div class="row"><button data-act="sfx">${this.save.sfx ? '🔊' : '🔇'} Sound</button><button data-act="music">${this.save.music ? '🎵' : '🚫'} Music</button></div>
        <button data-act="controls">Controls: ${this.save.controls === 'buttons' ? '◀ ▶ Buttons' : 'Thumb-stick'}</button>
        <div class="row"><button data-act="gfx">✨ Graphics: ${({ auto: 'Auto', high: 'High', medium: 'Medium', low: 'Low', off: 'Off' })[FX.setting]}${FX.ok ? '' : ' (n/a)'}</button><button data-act="shake">${s.shake !== false ? '📳' : '🚫'} Shake</button></div>
        <p class="help"><b>Left thumb</b> move (push far to sprint) · <b>⤒</b> jump (hold = higher) · <b>⚔</b> sword · <b>»</b> dash (invincible while dashing).<br>Knights block hits from the front: dash past and strike from behind.<br>Blade Arts from the Merchant's Camp change your sword: fire burns, ice freezes, wind blasts, stone breaks shields.<br>Wind Elixir: an extra mid-air jump, and hold jump while falling to glide on your cape. Hold jump when landing on a mushroom to bounce higher.</p>`, true);
    } else this.closePanel();
  },
  openShop() {
    const s = this.save;
    AUDIO.sfx('select');
    const ups = UPGRADES.map(u => {
      const lv = s.upg[u.id], max = u.costs.length, cost = u.costs[lv];
      return `<div class="si"><span class="sic">${u.icon}</span><div class="sd"><b>${u.name}</b> <i class="lv">${'●'.repeat(lv)}${'○'.repeat(max - lv)}</i><small>${u.desc}</small></div>
        ${lv >= max ? '<span class="owned">Owned</span>' : `<button data-act="buyUp" data-arg="${u.id}" ${s.coins < cost ? 'disabled' : ''}><img src="${this.icons.coin}">${cost}</button>`}</div>`;
    }).join('');
    const its = SHOP_ITEMS.map(it => `<div class="si"><img class="sic" src="${this.icons[it.icon]}"><div class="sd"><b>${it.name}</b><small>${it.desc}</small></div>
      <button data-act="buyItem" data-arg="${it.id}" ${s.coins < it.cost ? 'disabled' : ''}><img src="${this.icons.coin}">${it.cost}</button></div>`).join('');
    const arts = BLADE_ARTS.map(b => `<div class="si"><span class="sic blade" style="--bc:${b.col}">⚔</span><div class="sd"><b>${b.name}</b><small>${b.desc}</small></div>
      ${s.blade === b.id ? '<span class="owned">Equipped</span>' : s.blades[b.id] ? `<button class="equip" data-act="equipBlade" data-arg="${b.id}">Equip</button>` : `<button data-act="buyBlade" data-arg="${b.id}" ${s.coins < b.cost ? 'disabled' : ''}><img src="${this.icons.coin}">${b.cost}</button>`}</div>`).join('');
    this.panel(`<h2>Merchant's Camp</h2><p class="purse"><img src="${this.icons.coin}"> ${s.coins} coins · bag ${s.bag.length}/6</p>
      <h3>Blade Arts</h3><div class="shop">${arts}</div><h3>Upgrades</h3><div class="shop">${ups}</div><h3>Items</h3><div class="shop">${its}</div>
      <button class="big" data-act="close">Leave shop</button>`);
  },
  openItems() {
    const s = this.save;
    const names = { heart: 'Health Potion', flower: 'Arcane Elixir', feather: 'Wind Elixir', star: 'Emerald Ward' };
    const list = s.bag.length ? s.bag.map((k, i) => `<button class="bagi" data-act="useItem" data-arg="${i}"><img src="${this.icons[k]}"><small>${names[k]}</small></button>`).join('') : '<p class="dim">Your bag is empty. Buy items at the Merchant\'s Camp.</p>';
    this.panel(`<h2>Item bag</h2><p class="dim">Tap an item to use it before your next level.</p><div class="bag">${list}</div><button class="big" data-act="close">Close</button>`);
  },
  act(a, arg) {
    const s = this.save;
    AUDIO.init();
    switch (a) {
      case 'continue': AUDIO.sfx('select'); this.toMap(); break;
      case 'preview': location.href = 'next/'; break;
      case 'new':
        if (s.started && !this.confirmNew) { this.confirmNew = true; this.toast('Tap New Game again to erase your progress'); setTimeout(() => this.confirmNew = false, 3000); return; }
        this.confirmNew = false; const keep = { sfx: s.sfx, music: s.music }; this.save = Object.assign(defSave(), keep); this.persist(); AUDIO.sfx('select'); this.showStory(); break;
      case 'begin': this.save.started = true; this.persist(); this.toMap(); this.banner('World 1', WORLDS[0].name); break;
      case 'toMap': AUDIO.sfx('select'); this.toMap(); break;
      case 'gameover': s.lives = 5; this.persist(); this.toMap(); break;
      case 'resume': this.togglePause(); break;
      case 'restart': this.paused = false; this.closePanel(); this.startLevel(this.run.id); break;
      case 'exitLevel': this.paused = false; this.toMap(); break;
      case 'sfx': s.sfx = !s.sfx; AUDIO.setSfx(s.sfx); this.persist(); this.refreshPanel(); break;
      case 'music': s.music = !s.music; AUDIO.setMusic(s.music); this.persist(); this.refreshPanel(); break;
      case 'enter': this.enterNode(); break;
      case 'gfx': { const order = ['auto', 'high', 'medium', 'low', 'off']; FX.setQuality(order[(order.indexOf(FX.setting) + 1) % order.length]); AUDIO.sfx('select'); this.refreshPanel(); break; }
      case 'shake': s.shake = s.shake === false; JUICE.enabled = s.shake; this.persist(); AUDIO.sfx('select'); this.refreshPanel(); break;
      case 'controls': s.controls = s.controls === 'buttons' ? 'stick' : 'buttons'; $('touch').classList.toggle('btnmode', s.controls === 'buttons'); this.persist(); this.refreshPanel(); break;
      case 'items': if (!this.panelOpen) this.openItems(); break;
      case 'menu':
        if (this.panelOpen) return;
        this.panel(`<h2>Menu</h2><p class="stats">Runes ${this.runeTotal()}/${totalRunes()} · Lives ${s.lives} · Coins ${s.coins}</p>
          <button class="big" data-act="close">Back to the map</button>
          <div class="row"><button data-act="sfx">${s.sfx ? '🔊' : '🔇'} Sound</button><button data-act="music">${s.music ? '🎵' : '🚫'} Music</button></div>
          <div class="row"><button data-act="gfx">✨ Graphics: ${({ auto: 'Auto', high: 'High', medium: 'Medium', low: 'Low', off: 'Off' })[FX.setting]}${FX.ok ? '' : ' (n/a)'}</button><button data-act="shake">${s.shake !== false ? '📳' : '🚫'} Shake</button></div>
          <button data-act="title">Title screen</button>
          <p class="help">Tip: levels you've cleared can be replayed to hunt for missed Rune Coins.</p>`); break;
      case 'title': this.closePanel(); this.showTitle(); break;
      case 'close': AUDIO.sfx('back'); this.closePanel(); if (this.state === 'map') this.mapChanged(); break;
      case 'buyUp': {
        const u = UPGRADES.find(x => x.id === arg), lv = s.upg[arg], cost = u.costs[lv];
        if (cost == null || s.coins < cost) { AUDIO.sfx('error'); return; }
        s.coins -= cost; s.upg[arg]++; AUDIO.sfx('buy'); this.persist(); this.openShop(); this.toast(`${u.name}${u.costs.length > 1 ? ' Lv ' + s.upg[arg] : ''} bought!`); break;
      }
      case 'buyBlade': {
        const b = BLADE_ARTS.find(x => x.id === arg);
        if (!b || s.blades[arg] || s.coins < b.cost) { AUDIO.sfx('error'); return; }
        s.coins -= b.cost; s.blades[arg] = true; s.blade = arg; AUDIO.sfx('buy'); this.persist(); this.openShop(); this.toast(`${b.name} bought and equipped!`); break;
      }
      case 'equipBlade': if (s.blades[arg]) { s.blade = arg; AUDIO.sfx('select'); this.persist(); this.openShop(); } break;
      case 'buyItem': {
        const it = SHOP_ITEMS.find(x => x.id === arg);
        if (s.coins < it.cost) { AUDIO.sfx('error'); return; }
        if (it.id === 'life') { s.coins -= it.cost; s.lives++; AUDIO.sfx('oneup'); }
        else { if (s.bag.length >= 6) { AUDIO.sfx('error'); this.toast('Your bag is full!'); return; } s.coins -= it.cost; s.bag.push(it.id); AUDIO.sfx('buy'); }
        this.persist(); this.openShop(); break;
      }
      case 'useItem': {
        const k = s.bag[+arg]; if (!k) return;
        if (k === 'heart') { if (s.bonusHeart) { this.toast('A Health Potion is already ready!'); AUDIO.sfx('error'); return; } s.bonusHeart = true; }
        else if (k === 'flower') { if ((s.arcane || 0) >= 3) { this.toast('The Arcane Blade is already at full power!'); AUDIO.sfx('error'); return; } s.arcane = (s.arcane || 0) + 1; this.toast('Arcane Blade ' + ['I', 'II', 'III'][s.arcane - 1] + ' ready'); }
        else if (k === 'feather') { if (s.power === 3) { this.toast('The Wind Elixir is already active!'); AUDIO.sfx('error'); return; } s.power = 3; }
        else if (k === 'star') { if (s.star) { this.toast('An Emerald Ward is already ready!'); AUDIO.sfx('error'); return; } s.star = true; }
        s.bag.splice(+arg, 1); AUDIO.sfx(k === 'feather' ? 'feather' : 'power'); this.persist(); this.closePanel(); this.mapChanged(); break;
      }
    }
  },

  /* ── overlays ── */
  panel(html, keepPause) { $('panelCard').innerHTML = html; this.show('panel', true); this.panelOpen = true; this.lastPanel = html; if (this.clearTouch) this.clearTouch(); },
  refreshPanel() {
    if (this.state === 'title') return this.showTitle();
    if (this.state === 'level' && this.paused) { this.paused = false; this.togglePause(); AUDIO.init(); return; }
    if (this.panelOpen) { this.panelOpen = false; this.act('menu'); }
  },
  closePanel() { this.show('panel', false); this.panelOpen = false; },
  banner(title, sub) {
    const b = $('banner'); b.innerHTML = `<b>${title}</b>${sub ? `<span>${sub}</span>` : ''}`; b.classList.remove('hidden'); b.classList.remove('fade'); void b.offsetWidth; b.classList.add('fade');
    clearTimeout(this._bt); this._bt = setTimeout(() => b.classList.add('hidden'), 2300);
  },
  toast(msg) { const t = $('toast'); t.textContent = msg; t.classList.remove('hidden'); clearTimeout(this._tt); this._tt = setTimeout(() => t.classList.add('hidden'), 2000); },
  updHud() {
    const h = this.run.hud();
        const key = [h.arc, h.lives, h.coins, h.runes.join(), h.power, h.star, h.shield, h.hp, h.maxHp, h.boss ? Math.round(h.boss.hp * 40) : -1].join('|');
    if (key === this.hudKey) return; this.hudKey = key;

    const runes = [0, 1, 2].map(i => `<img class="${h.runes[i] ? '' : h.prev[i] ? 'half' : 'ghost'}" src="${this.icons.rune}">`).join('');
    const hearts = Array.from({ length: Math.max(h.maxHp, h.hp) }, (_, i) => `<img class="hrt" src="${i < h.hp ? this.icons.heartFull : this.icons.heartEmpty}">`).join('');
    $('hudL').innerHTML = `<span class="chip port"><img class="pt" src="${this.icons.doran}"><span class="hearts">${hearts}</span><small>×${h.lives}</small></span><span class="chip"><img src="${this.icons.coin}">${h.coins}</span><span class="chip">${runes}</span>${h.arc > 0 ? `<span class="chip arc a${h.arc}"><img src="${this.icons.flower}">${['I', 'II', 'III'][h.arc - 1]}</span>` : ''}${h.power === 3 ? `<span class="chip"><img src="${this.icons.feather}"></span>` : ''}${h.shield ? '<span class="chip">🛡️</span>' : ''}${h.star ? `<span class="chip star"><img src="${this.icons.star}"></span>` : ''}`;

    const hb = $('hBoss');
    if (h.boss) { hb.classList.remove('hidden'); hb.innerHTML = `<b>${h.boss.name}</b><i><s style="width:${Math.max(0, h.boss.hp * 100)}%"></s></i>`; } else hb.classList.add('hidden');
  },
};

addEventListener('load', () => App.init());
