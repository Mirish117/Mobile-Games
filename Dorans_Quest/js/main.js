'use strict';
/* Doran's Quest: app shell (saves, input, screens, shop, HUD, main loop). */
const SAVE_KEY = 'dorans-quest-v1';
const $ = (id) => document.getElementById(id);
const LEVEL_WORLD = (id) => +id[0] - 1;
const totalRunes = () => Object.keys(LEVELS).length * 3;

function defSave() {
  return { v: 1, started: false, lives: 5, coins: 0, power: 0, world: 0, node: 'w1s', unlocked: 0, cleared: {}, runes: {},
    upg: { boots: 0, magnet: 0, wind: 0, pouch: 0, acorn: 0, scarf: 0 }, bag: [], cards: [], star: false, won: false,
    stats: { enemies: 0, deaths: 0 }, sfx: true, music: true, controls: 'stick' };
}

/* ── input: keyboard, touch, gamepad ── */
const Input = {
  keys: {}, touch: { left: false, right: false, jump: false, run: false, act: false }, prev: {},
  read() {
    const k = this.keys, t = this.touch, g = this.pad();
    const c = {
      left: !!(k.ArrowLeft || k.KeyA || t.left || g.left), right: !!(k.ArrowRight || k.KeyD || t.right || g.right),
      up: !!(k.ArrowUp || k.KeyW || g.up), down: !!(k.ArrowDown || k.KeyS || g.down),
      jump: !!(k.Space || k.KeyZ || k.KeyK || k.ArrowUp || k.KeyW || t.jump || g.jump),
      run: !!(k.KeyX || k.ShiftLeft || k.ShiftRight || k.KeyJ || t.run || t.act || g.run),
      act: !!(k.KeyX || k.KeyJ || t.act || g.run),
      enter: !!(k.Space || k.KeyZ || k.KeyK || k.Enter || g.jump),
      start: !!(k.Escape || k.KeyP || g.start),
    };
    for (const n of ['left', 'right', 'up', 'down', 'jump', 'run', 'act', 'enter', 'start']) c[n + 'P'] = c[n] && !this.prev[n];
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
    o.jump = b(0); o.run = b(2) || b(1) || b(3); o.start = b(9);
    return o;
  },
};

const App = {
  VW: 400, VH: 240, state: 'title', run: null, map: null, save: null, paused: false, panelOpen: false, demo: null, hudKey: '',
  icons: {},

  init() {
    this.cv = $('cv'); this.ctx = this.cv.getContext('2d');
    this.save = this.load();
    AUDIO.setSfx(this.save.sfx); AUDIO.setMusic(this.save.music);
    this.map = new WorldMap(this);
    ['berry', 'flower', 'feather', 'star', 'life', 'shard'].forEach(k => this.icons[k] = ART.icon('i' + k, 64, (c) => ACT.item(c, k, -8, -8, 0)));
    this.icons.coin = ART.icon('coin', 64, (c) => ACT.coin(c, 0, 0, 0, 1.5));
    this.icons.rune = ART.icon('rune', 64, (c) => { c.scale(1.05, 1.05); ACT.rune(c, 0, 0, 0, false); });
    this.icons.doran = ART.icon('doran', 64, (c) => { c.scale(1.45, 1.45); c.translate(-0.5, 19.5); ACT.doran(c, { x: 0, y: 0, big: true, face: 1, power: 0, t: 0, onGround: true, vx: 0, vy: 0, phase: 0, sq: 0, spin: 0, fly: 0 }); });
    this.icons.hero = ART.icon('hero', 160, (c) => { c.translate(0, 9); c.scale(0.62, 0.62); ACT.doran(c, { x: 0, y: 0, big: true, face: 1, power: 0, t: 0, onGround: true, vx: 0, vy: 0, phase: 0, sq: 0, spin: 0, fly: 0 }); });
    this.resize(); addEventListener('resize', () => this.resize()); addEventListener('orientationchange', () => setTimeout(() => this.resize(), 200));
    this.bindInput();
    $('panel').addEventListener('click', (e) => { const b = e.target.closest('[data-act]'); if (b && !b.disabled) this.act(b.dataset.act, b.dataset.arg); });
    $('mapTop').addEventListener('click', (e) => { const b = e.target.closest('[data-act]'); if (b) this.act(b.dataset.act, b.dataset.arg); });
    $('mapBot').addEventListener('click', (e) => { const b = e.target.closest('[data-act]'); if (b && !b.disabled) this.act(b.dataset.act, b.dataset.arg); });
    $('title').addEventListener('click', (e) => { const b = e.target.closest('[data-act]'); if (b) this.act(b.dataset.act, b.dataset.arg); });
    $('pauseBtn').addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); AUDIO.init(); if (this.state === 'level' && !this.run.dead && !this.run.clear) this.togglePause(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden && this.state === 'level' && !this.paused && this.run && !this.run.clear && !this.run.dead) this.togglePause(); });
    this.showTitle();
    let last = performance.now(), acc = 0;
    const loop = (t) => {
      acc += Math.min(100, t - last); last = t;
      while (acc >= 1000 / 60) { this.step(); acc -= 1000 / 60; }
      this.render(); requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => { });
  },

  load() {
    try { const raw = localStorage.getItem(SAVE_KEY); if (raw) { const d = JSON.parse(raw), s = Object.assign(defSave(), d); s.upg = Object.assign(defSave().upg, d.upg || {}); s.stats = Object.assign(defSave().stats, d.stats || {}); return s; } } catch (e) { }
    return defSave();
  },
  persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.save)); } catch (e) { } },
  runeTotal() { let n = 0; for (const k in this.save.runes) n += this.save.runes[k].filter(Boolean).length; return n; },

  resize() {
    const W = innerWidth, H = innerHeight;
    let cw = W, ch = H;
    if (W / H < 1.25) ch = Math.round(W * 240 / 300); // portrait: letterbox a landscape view
    let d = Math.min(window.devicePixelRatio || 1, 2.5);
    while (cw * ch * d * d > 3200000 && d > 1) d -= 0.25;
    this.cv.width = Math.round(cw * d); this.cv.height = Math.round(ch * d);
    this.cv.style.width = cw + 'px'; this.cv.style.height = ch + 'px';
    this.VH = 240; const S = this.cv.height / 240; this.VW = this.cv.width / S;
    ART.setScale(S);
    $('rotate').classList.toggle('hidden', !(H > W * 1.1) || this.state === 'title');
  },

  bindInput() {
    addEventListener('keydown', (e) => { AUDIO.init(); this.keyFix(e, true); if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault(); });
    addEventListener('keyup', (e) => this.keyFix(e, false));
    addEventListener('blur', () => { Input.keys = {}; });
    document.addEventListener('pointerdown', () => AUDIO.init(), { capture: true });
    const pad = $('touch'), pts = new Map();
    const stick = $('stick'), knob = $('knob'), a = $('tbA'), b = $('tbB'), bl = $('tbL'), br = $('tbR');
    let stickId = null, sx = 0, sy = 0;
    const recompute = () => {
      const t = Input.touch; t.left = t.right = t.jump = t.run = t.act = false;
      const W = innerWidth, rb = b.getBoundingClientRect();
      const cB = [rb.left + rb.width / 2, rb.top + rb.height / 2], rB = rb.width / 2 + 14;
      const buttons = this.save.controls === 'buttons';
      for (const [id, p] of pts) {
        if (p.x < W * 0.45) {
          if (buttons) { const r1 = bl.getBoundingClientRect(), r2 = br.getBoundingClientRect(); const mid = (r1.right + r2.left) / 2; if (p.x < mid) t.left = true; else t.right = true; continue; }
          if (stickId === null) { stickId = id; sx = p.x; sy = p.y; }
          if (id === stickId) {
            let dx = p.x - sx; const max = 46;
            if (dx > max) { sx = p.x - max; dx = max; } if (dx < -max) { sx = p.x + max; dx = -max; }
            if (dx < -12) t.left = true; else if (dx > 12) t.right = true;
            if (Math.abs(dx) > 40) t.run = true;
            stick.style.left = sx + 'px'; stick.style.top = sy + 'px'; knob.style.transform = `translate(${dx}px,0)`;
          }
        } else {
          if (Math.hypot(p.x - cB[0], p.y - cB[1]) < rB) t.act = true; else t.jump = true;
        }
      }
      if (stickId !== null && !pts.has(stickId)) stickId = null;
      stick.classList.toggle('on', stickId !== null);
      if (stickId === null) knob.style.transform = '';
      a.classList.toggle('on', t.jump); b.classList.toggle('on', t.act);
      bl.classList.toggle('on', t.left); br.classList.toggle('on', t.right);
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
      if (!this.paused && !this.panelOpen) { this.run.vw = this.cv.width / (this.cv.height / 200); this.run.update(inp); this.updHud(); }
    } else if (this.state === 'map') {
      if (this.panelOpen) { if (inp.startP) { this.closePanel(); this.mapChanged(); } }
      else if (inp.startP) this.act('menu');
      else this.map.update(inp);
    } else if (this.state === 'title') {
      if (this.demo) { this.demo.frame++; this.demo.cam = (this.demo.cam + 0.5) % (this.demo.w * TS - this.demo.vw - 1); }
    }
  },
  render() {
    const ctx = this.ctx; ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.setTransform(1, 0, 0, 1, 0, 0);
    const LV = 200, SL = this.cv.height / LV, SM = this.cv.height / 240;
    if ((this.state === 'level' && this.run) || (this.state === 'title' && this.demo)) {
      ART.setScale(SL); const r = this.state === 'level' ? this.run : this.demo; r.vw = this.cv.width / SL; r.draw(ctx, this.cv.width / SL, LV);
    } else if (this.state === 'map') { ART.setScale(SM); this.map.draw(ctx, this.VW, this.VH); }
  },

  /* ── screens ── */
  show(id, on) { $(id).classList.toggle('hidden', !on); },
  setMode(mode) {
    this.state = mode;
    this.show('hud', mode === 'level'); this.show('touch', mode === 'level'); $('touch').classList.toggle('btnmode', this.save.controls === 'buttons'); this.show('pauseBtn', mode === 'level');
    this.show('mapTop', mode === 'map'); this.show('mapBot', mode === 'map'); this.show('title', mode === 'title');
    if (this.clearTouch) this.clearTouch();
    $('banner').classList.add('hidden'); $('toast').classList.add('hidden');
    this.resize();
  },
  showTitle() {
    this.closePanel();
    const tmp = defSave(); this.demo = new Run('1-1', tmp, {}); this.demo.player.x = -999; this.demo.ents = this.demo.ents.filter(e => e.t !== 'mud' && e.t !== 'shell' && e.t !== 'hop');
    AUDIO.play('title');
    const s = this.save;
    $('title').innerHTML = `
      <div class="logo"><div class="l1">DORAN'S</div><div class="l2">QUEST</div><div class="l3">The Sunlantern Saga</div></div>
      <img class="tdoran" src="${this.icons.hero}" alt="">
      <div class="tbtns">
        ${s.started ? `<button class="big" data-act="continue">▶ Continue</button>` : ''}
        <button class="${s.started ? '' : 'big'}" data-act="new">${s.started ? 'New Game' : '▶ New Game'}</button>
      </div>
      <div class="topts"><button data-act="sfx">${s.sfx ? '🔊' : '🔇'} Sound</button><button data-act="music">${s.music ? '🎵' : '🚫'} Music</button></div>
      ${s.won ? `<div class="won">★ Sunlantern restored · ${this.runeTotal()}/${totalRunes()} runes</div>` : ''}`;
    this.setMode('title');
  },
  showStory() {
    this.panel(`<h2>The Sunlantern Saga</h2>
      <p>For a hundred years the <b>Sunlantern</b> kept the kingdom of Aldermere warm and bright. Then one gloomy night, <b>Morvax the Bog King</b> snuffed it out, broke it into three <b>Sun Shards</b>, and gave them to his strongest brutes.</p>
      <p>Young <b>Doran</b>, the lamplighter's apprentice, ties on his lucky scarf and sets out to bring the light home.</p>
      <ul class="tips"><li>Grab <img src="${this.icons.coin}"> coins to buy upgrades at Tinker's Hut.</li>
      <li>Find the 3 hidden <img src="${this.icons.rune}"> Rune Coins in every level to open secret levels.</li>
      <li><b>Controls:</b> slide your left thumb to move (push further to sprint), tap the right side to jump, and ✦ for fire or tail-spin.</li>
      <li>Power-ups: <img src="${this.icons.berry}"> Grow Berry, <img src="${this.icons.flower}"> Ember Flower, <img src="${this.icons.feather}"> Feather Cloak, <img src="${this.icons.star}"> Star Seed.</li></ul>
      <button class="big" data-act="begin">Begin the quest ▶</button>`);
  },
  toMap() {
    this.closePanel(); this.run = null; this.paused = false;
    this.setMode('map'); this.map.reset(); AUDIO.play('map'); this.mapChanged();
  },
  mapChanged() {
    const s = this.save, W = WORLDS[s.world], n = this.map.cur();
    const pw = s.power === 2 ? 'flower' : s.power === 3 ? 'feather' : s.power === 1 ? 'berry' : null;
    $('mapTop').innerHTML = `
      <div class="wt"><b>World ${s.world + 1}</b><span>${W.name}</span></div>
      <div class="chips"><span class="chip"><img src="${this.icons.doran}">×${s.lives}</span><span class="chip"><img src="${this.icons.coin}">${s.coins}</span>
      <span class="chip"><img src="${this.icons.rune}">${this.runeTotal()}/${totalRunes()}</span>${pw ? `<span class="chip"><img src="${this.icons[pw]}"></span>` : ''}${s.star ? `<span class="chip"><img src="${this.icons.star}"></span>` : ''}</div>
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
    } else if (n.type === 'shop') { title = "Tinker's Hut"; sub = 'Spend coins on upgrades and items'; btn = `<button class="go" data-act="enter">Shop 🛒</button>`; }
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
    s.power = r.power;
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
      if (wi === 2) { s.won = true; this.persist(); return this.showEnding(); }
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
    s.lives--; s.power = s.upg.acorn ? 1 : 0; this.persist();
    if (s.lives <= 0) {
      AUDIO.play('over');
      this.panel(`<h2>Game over</h2><p>Doran dusts himself off. Your coins, upgrades and cleared levels are safe.</p><button class="big" data-act="gameover">Back to the map ▶</button>`);
      return;
    }
    this.run.reset(false); this.hudKey = '';
    this.banner(`Doran × ${s.lives}`, LEVELS[this.run.id].name);
  },
  showEnding() {
    const s = this.save, rt = this.runeTotal(), all = rt >= totalRunes();
    AUDIO.play('title');
    this.panel(`<h2>The Sunlantern shines again!</h2><div class="cards"><img src="${this.icons.shard}"><img src="${this.icons.shard}"><img src="${this.icons.shard}"></div>
      <p>Morvax the Bog King has fled into the marshes, and light returns to Aldermere. The village throws a festival in Doran's honor.</p>
      <p class="stats">Runes ${rt}/${totalRunes()} · Enemies bopped ${s.stats.enemies} · Tumbles ${s.stats.deaths}</p>
      ${all ? '<p class="ok">★ Every Rune Coin found! You are a true Lamplighter! ★</p>' : '<p class="dim">Hidden Rune Coins still remain. Secret levels need them!</p>'}
      <button class="big" data-act="toMap">Keep exploring ▶</button>`);
  },
  togglePause() {
    if (this.state !== 'level') return;
    this.paused = !this.paused;
    if (this.paused) {
      AUDIO.sfx('select');
      this.panel(`<h2>Paused</h2><p class="lvl">${this.run.id} · ${LEVELS[this.run.id].name}</p>
        <button class="big" data-act="resume">Resume ▶</button><button data-act="restart">Restart level</button><button data-act="exitLevel">Exit to map</button>
        <div class="row"><button data-act="sfx">${this.save.sfx ? '🔊' : '🔇'} Sound</button><button data-act="music">${this.save.music ? '🎵' : '🚫'} Music</button></div>
        <button data-act="controls">Controls: ${this.save.controls === 'buttons' ? '◀ ▶ Buttons' : 'Thumb-stick'}</button>
        <p class="help"><b>Left thumb</b> move (push far to sprint) · <b>right side</b> jump (hold = higher) · <b>✦</b> throw fire / tail-spin · <b>◀ ▶</b> move · <b>A</b> jump (hold = higher) · <b>B</b> hold to run, tap to throw fire / tail-spin.<br>Feather Cloak: run until the P-meter is full, then jump to fly; hold A to glide.<br>Hold A as you land on a spring to bounce extra high.</p>`, true);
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
    this.panel(`<h2>Tinker's Hut</h2><p class="purse"><img src="${this.icons.coin}"> ${s.coins} coins · bag ${s.bag.length}/6</p>
      <h3>Upgrades</h3><div class="shop">${ups}</div><h3>Items</h3><div class="shop">${its}</div>
      <button class="big" data-act="close">Leave shop</button>`);
  },
  openItems() {
    const s = this.save;
    const names = { berry: 'Grow Berry', flower: 'Ember Flower', feather: 'Feather Cloak', star: 'Star Seed' };
    const list = s.bag.length ? s.bag.map((k, i) => `<button class="bagi" data-act="useItem" data-arg="${i}"><img src="${this.icons[k]}"><small>${names[k]}</small></button>`).join('') : '<p class="dim">Your bag is empty. Buy items at Tinker\'s Hut.</p>';
    this.panel(`<h2>Item bag</h2><p class="dim">Tap an item to use it before your next level.</p><div class="bag">${list}</div><button class="big" data-act="close">Close</button>`);
  },
  act(a, arg) {
    const s = this.save;
    AUDIO.init();
    switch (a) {
      case 'continue': AUDIO.sfx('select'); this.toMap(); break;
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
      case 'controls': s.controls = s.controls === 'buttons' ? 'stick' : 'buttons'; $('touch').classList.toggle('btnmode', s.controls === 'buttons'); this.persist(); this.refreshPanel(); break;
      case 'items': if (!this.panelOpen) this.openItems(); break;
      case 'menu':
        if (this.panelOpen) return;
        this.panel(`<h2>Menu</h2><p class="stats">Runes ${this.runeTotal()}/${totalRunes()} · Lives ${s.lives} · Coins ${s.coins}</p>
          <button class="big" data-act="close">Back to the map</button>
          <div class="row"><button data-act="sfx">${s.sfx ? '🔊' : '🔇'} Sound</button><button data-act="music">${s.music ? '🎵' : '🚫'} Music</button></div>
          <button data-act="title">Title screen</button>
          <p class="help">Tip: levels you've cleared can be replayed to hunt for missed Rune Coins.</p>`); break;
      case 'title': this.closePanel(); this.showTitle(); break;
      case 'close': AUDIO.sfx('back'); this.closePanel(); if (this.state === 'map') this.mapChanged(); break;
      case 'buyUp': {
        const u = UPGRADES.find(x => x.id === arg), lv = s.upg[arg], cost = u.costs[lv];
        if (cost == null || s.coins < cost) { AUDIO.sfx('error'); return; }
        s.coins -= cost; s.upg[arg]++; AUDIO.sfx('buy'); this.persist(); this.openShop(); this.toast(`${u.name}${u.costs.length > 1 ? ' Lv ' + s.upg[arg] : ''} bought!`); break;
      }
      case 'buyItem': {
        const it = SHOP_ITEMS.find(x => x.id === arg);
        if (s.coins < it.cost) { AUDIO.sfx('error'); return; }
        if (it.id === 'life') { s.coins -= it.cost; s.lives++; AUDIO.sfx('oneup'); }
        else { if (s.bag.length >= 6) { AUDIO.sfx('error'); this.toast('Your bag is full!'); return; } s.coins -= it.cost; s.bag.push(it.id); AUDIO.sfx('buy'); }
        this.persist(); this.openShop(); break;
      }
      case 'useItem': {
        const k = s.bag[+arg]; if (!k) return;
        if (k === 'berry') { if (s.power >= 1) { this.toast('You are already Big!'); AUDIO.sfx('error'); return; } s.power = 1; }
        else if (k === 'flower') { if (s.power === 2) { this.toast('Already using the Ember Flower!'); AUDIO.sfx('error'); return; } s.power = 2; }
        else if (k === 'feather') { if (s.power === 3) { this.toast('Already wearing the Feather Cloak!'); AUDIO.sfx('error'); return; } s.power = 3; }
        else if (k === 'star') { if (s.star) { this.toast('A Star Seed is already ready!'); AUDIO.sfx('error'); return; } s.star = true; }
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
    const pmSeg = Math.round(h.pm * 6);
    const key = [h.lives, h.coins, h.runes.join(), pmSeg, h.pm >= 1, h.power, h.star, h.shield, h.boss ? Math.round(h.boss.hp * 40) : -1].join('|');
    if (key === this.hudKey) return; this.hudKey = key;
    const pw = h.power === 2 ? 'flower' : h.power === 3 ? 'feather' : h.power === 1 ? 'berry' : null;
    const runes = [0, 1, 2].map(i => `<img class="${h.runes[i] ? '' : h.prev[i] ? 'half' : 'ghost'}" src="${this.icons.rune}">`).join('');
    const pm = [0, 1, 2, 3, 4, 5].map(i => `<i class="${i < pmSeg ? 'on' : ''}">▶</i>`).join('') + `<b class="${h.pm >= 1 ? 'on' : ''}">P</b>`;
    $('hudL').innerHTML = `<span class="chip"><img src="${this.icons.doran}">×${h.lives}</span><span class="chip"><img src="${this.icons.coin}">${h.coins}</span><span class="chip">${runes}</span>${pw ? `<span class="chip"><img src="${this.icons[pw]}">${h.shield ? '🧣' : ''}</span>` : h.shield ? '<span class="chip">🧣</span>' : ''}${h.star ? `<span class="chip star"><img src="${this.icons.star}"></span>` : ''}`;
    $('hudP').innerHTML = pm; $('hudP').classList.toggle('hidden', h.power !== 3);
    const hb = $('hBoss');
    if (h.boss) { hb.classList.remove('hidden'); hb.innerHTML = `<b>${h.boss.name}</b><i><s style="width:${Math.max(0, h.boss.hp * 100)}%"></s></i>`; } else hb.classList.add('hidden');
  },
};

addEventListener('load', () => App.init());
