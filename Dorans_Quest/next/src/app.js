'use strict';
/* App shell: boots Phaser at the device's pixel density, loads art, runs the HTML menus (title, stage select,
   pause, results), the HUD and the save file. */
const BUILD_NEXT = 3;
const SAVE_KEY_NEXT = 'dq_next_v1';
const $ = id => document.getElementById(id);
const HEART_SVG = '<svg viewBox="0 0 20 18"><path d="M10 17 C2 11 0 7 3 3.5 C5.5 1 8.5 2 10 4.5 C11.5 2 14.5 1 17 3.5 C20 7 18 11 10 17Z" fill="#ff4a5a" stroke="#4a0a14" stroke-width="1.4"/><ellipse cx="6.5" cy="6" rx="2" ry="1.2" fill="rgba(255,255,255,0.6)" transform="rotate(-35 6.5 6)"/></svg>';

class BootScene extends Phaser.Scene {
  constructor() { super('boot'); }
  preload() {
    const A = '../assets/';
    this.load.image('spr', A + 'sprites.png');
    this.load.image('bosses', A + 'bosses.png');
    this.load.image('spr2', A + 'sprites2.png');
    this.load.spritesheet('climb', A + 'doran_climb.png', { frameWidth: 120, frameHeight: 205 });
    for (const k of ['forest']) { this.load.image('far_' + k, A + `kit/${k}/far.jpg`); this.load.image('mid_' + k, A + `kit/${k}/mid.webp`); this.load.image('kt_' + k, A + `kit/${k}/tiles.png`); }
    this.load.on('progress', v => { $('loadTxt').textContent = `Loading… ${Math.round(v * 100)}%`; });
  }
  create() { ART2.registerAtlas(this); ART2.makeFx(this); APP.ready(); }
}

const APP = {
  save: null, scene: null, game: null,
  start() {
    this.save = this.load();
    AUDIO.setSfx && AUDIO.setSfx(this.save.sfx); AUDIO.setMusic && AUDIO.setMusic(this.save.music);
    const unlock = () => { AUDIO.init(); };
    window.addEventListener('pointerdown', unlock, { passive: true }); window.addEventListener('keydown', unlock);
    INPUT.bindTouch(); INPUT.onPause = () => this.togglePause();
    $('pauseBtn').addEventListener('pointerdown', e => { e.stopPropagation(); this.togglePause(); });
    $('menu').addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b) this.act(b.dataset.act, b.dataset.arg); });
    $('panel').addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b) this.act(b.dataset.act, b.dataset.arg); });
    const { W, H, dpr } = this.size();
    this.game = new Phaser.Game({
      type: Phaser.WEBGL, parent: 'game', width: W, height: H, backgroundColor: '#0b0a16',
      scale: { mode: Phaser.Scale.NONE, zoom: 1 / dpr }, render: { antialias: true, pixelArt: false, roundPixels: false, powerPreference: 'high-performance' },
      fps: { target: 60 }, audio: { noAudio: true }, input: { keyboard: false, mouse: false, touch: false, gamepad: false },
      scene: [BootScene, PlayScene],
    });
    window.addEventListener('resize', () => this.resize()); window.addEventListener('orientationchange', () => setTimeout(() => this.resize(), 200));
    document.addEventListener('visibilitychange', () => { if (document.hidden && this.scene && !this.scene.paused) this.togglePause(true); });
  },
  size() { // render at real pixels, capped at ~2.3 MP for steady 60 fps on phones
    const cw = window.innerWidth, ch = window.innerHeight; let dpr = Math.min(window.devicePixelRatio || 1, 3);
    const budget = 2.3e6; if (cw * ch * dpr * dpr > budget) dpr = Math.sqrt(budget / (cw * ch));
    return { W: Math.round(cw * dpr), H: Math.round(ch * dpr), dpr, cw, ch };
  },
  resize() {
    const { W, H, dpr } = this.size(); if (!this.game) return;
    this.game.scale.resize(W, H); this.game.scale.setZoom(1 / dpr);
    this.checkRotate();
  },
  checkRotate() { $('rotate').classList.toggle('hidden', !(this.scene && window.innerHeight > window.innerWidth)); },
  ready() { $('loading').classList.add('hidden'); this.showTitle(); },

  load() { try { const d = JSON.parse(localStorage.getItem(SAVE_KEY_NEXT)); if (d) return Object.assign(this.defSave(), d); } catch (e) { } return this.defSave(); },
  defSave() { return { cleared: {}, runes: {}, best: {}, coins: 0, arcane: 0, world: 1, sfx: true, music: true }; },
  persist() { try { localStorage.setItem(SAVE_KEY_NEXT, JSON.stringify(this.save)); } catch (e) { } },
  runeCount(w) { let n = 0; for (const k in this.save.runes) if (!w || k.startsWith(w + '-')) n += this.save.runes[k].filter(Boolean).length; return n; },
  worldOpen(n) { if (n <= 1) return true; const prev = WORLDS[n - 2]; return prev.stages.length > 0 && !!this.save.cleared[prev.stages[prev.stages.length - 1]]; },

  /* ── screens ── */
  showTitle() {
    this.stopStage(); AUDIO.play('title');
    const s = this.save, started = Object.keys(s.cleared).length > 0;
    const motes = Array.from({ length: 16 }, (_, i) => `<i style="left:${(i * 53) % 100}%;bottom:${(i * 37) % 60}%;animation-delay:-${(i * 1.7) % 11}s;animation-duration:${9 + (i * 3) % 7}s;--d:${i % 2 ? 1 : -1}"></i>`).join('');
    $('menu').innerHTML = `<div class="title">
      <div class="tsky"></div><div class="tmid"></div><div class="trays"><b></b><b></b><b></b></div><div class="tfog"></div><div class="tmotes">${motes}</div>
      <img class="thero" src="../assets/hero_hd.webp" alt=""><div class="tshade"></div>
      <div class="tcol">
        <div class="logo"><div class="l0">— Doran's Quest —</div><div class="l2">DORAN</div><div class="lrule"><span></span>✦<span></span></div><div class="l3">The Sunlantern Saga</div></div>
        <span class="badge">NEW ENGINE PREVIEW</span>
        <div class="tbtns"><button class="btn gold" data-act="select">▶ ${started ? 'Continue' : 'Begin the Quest'}</button></div>
        <div class="topts"><button class="btn" data-act="sfx">${s.sfx ? '🔊' : '🔇'} Sound</button><button class="btn" data-act="music">${s.music ? '🎵' : '🚫'} Music</button><button class="btn" data-act="old">◀ Current game</button></div>
      </div><div class="ver">engine preview ${BUILD_NEXT}</div></div>`;
    this.hideHud();
  },
  showSelect(wn) {
    this.stopStage(); AUDIO.play('map');
    const s = this.save; wn = wn || s.world || 1; if (!this.worldOpen(wn)) wn = 1; s.world = wn;
    const W = WORLDS[wn - 1], kit = W.kit;
    const tabs = WORLDS.map(w => { const open = this.worldOpen(w.n) && w.stages.length; return `<button class="wt ${w.n === wn ? 'on' : ''} ${open ? '' : 'locked'}" ${open ? `data-act="world" data-arg="${w.n}"` : ''}>${open ? w.n : '🔒'}</button>`; }).join('');
    const cards = W.stages.length ? W.stages.map((id, i) => {
      const d = STAGES[id], r = s.runes[id] || [];
      return `<button class="st" data-act="play" data-arg="${id}">
        <div class="pic" style="background-image:url(../assets/kit/${kit}/far.jpg);background-position:${[20, 50, 80][i]}% ${i === 1 ? 20 : 60}%"><i>${id}</i>${s.cleared[id] ? '<em>✓ Cleared</em>' : ''}</div>
        <div class="tx"><b>${d.name}</b><small>${d.blurb || ''}</small>
        <div class="rr">${[0, 1, 2].map(k => `<span class="${r[k] ? 'on' : ''}"></span>`).join('')}</div></div></button>`;
    }).join('') : `<div class="card"><p>This world is still being built.</p></div>`;
    const arc = s.arcane || 0;
    $('menu').innerHTML = `<div class="sel" style="background-image:linear-gradient(rgba(8,6,16,0.55), rgba(8,6,16,0.85)), url(../assets/kit/${kit}/far.jpg)">
      <div class="wtabs">${tabs}</div>
      <h1>World ${wn} · ${W.name}</h1><div class="sub">${this.runeCount(wn)}/9 runes · boss: ${W.boss}${arc ? ` · <span style="color:${['', '#7fd4ff', '#d8a8ff', '#ffd36a'][arc]}">Arcane Blade ${['', 'I', 'II', 'III'][arc]}</span>` : ''}</div>
      <div class="stages">${cards}</div><div class="selrow"><button class="btn" data-act="title">◀ Title</button></div></div>`;
    this.hideHud(); this.persist();
  },
  act(a, arg) {
    AUDIO.init();
    if (a === 'select') { AUDIO.sfx('select'); this.showSelect(); }
    else if (a === 'title') { AUDIO.sfx('back'); this.closePanel(); this.showTitle(); }
    else if (a === 'play') { AUDIO.sfx('select'); this.closePanel(); this.play(arg); }
    else if (a === 'world') { AUDIO.sfx('select'); this.showSelect(+arg); }
    else if (a === 'sfx') { this.save.sfx = !this.save.sfx; AUDIO.setSfx(this.save.sfx); this.persist(); this.showTitle(); }
    else if (a === 'music') { this.save.music = !this.save.music; AUDIO.setMusic(this.save.music); this.persist(); this.showTitle(); }
    else if (a === 'old') location.href = '../';
    else if (a === 'resume') this.togglePause(false);
    else if (a === 'retry') { this.closePanel(); this.play(this.scene.stageId); }
    else if (a === 'quit') { if (this.scene && this.scene.G.state !== 'over') { this.save.arcane = this.scene.G.arcane; this.persist(); } this.closePanel(); this.showSelect(); }
    else if (a === 'next') { this.closePanel(); const W = worldOf(arg), i = W.stages.indexOf(arg); if (i < W.stages.length - 1) this.play(W.stages[i + 1]); else { const nw = WORLDS[W.n]; if (nw && nw.stages.length) this.showSelect(nw.n); else this.showSelect(); } }
  },
  play(id) {
    $('menu').innerHTML = '';
    const sm = this.game.scene;
    if (sm.isActive('play')) sm.stop('play');
    sm.start('play', { id, app: this, opt: { lives: 3, runes: this.save.runes[id], arcane: this.save.arcane || 0 } });
  },
  stopStage() { if (this.game && this.game.scene.isActive('play')) this.game.scene.stop('play'); this.scene = null; $('touch').classList.add('hidden'); this.checkRotate(); },
  onStageStart(sc) {
    this.scene = sc; this.hudKey = ''; INPUT.clear();
    $('hud').classList.remove('hidden'); $('touch').classList.toggle('hidden', !('ontouchstart' in window || navigator.maxTouchPoints > 0));
    this.hideBoss();
    const n = $('stageName'); n.innerHTML = `<b>${sc.def.id}</b><span>${sc.def.name}</span>`; n.classList.remove('hidden'); n.style.animation = 'none'; void n.offsetWidth; n.style.animation = '';
    clearTimeout(this.snT); this.snT = setTimeout(() => n.classList.add('hidden'), 2700);
    this.checkRotate();
  },
  hideHud() { $('hud').classList.add('hidden'); $('touch').classList.add('hidden'); },

  /* ── HUD ── */
  hud(G) {
    const p = G.player, key = [p.hp, p.maxHp, G.lives, G.arcane, G.shards, G.runes.join(''), G.boss ? G.boss.hp : -1].join('|');
    if (key === this.hudKey) return;
    const prevHp = this.lastHp; this.lastHp = p.hp; this.hudKey = key;
    $('hearts').innerHTML = Array.from({ length: p.maxHp }, (_, i) => HEART_SVG.replace('<svg', `<svg class="${i < p.hp ? '' : 'lost'}"`)).join('');
    if (prevHp != null && p.hp > prevHp) { const h = $('hearts'); h.classList.remove('pulse'); void h.offsetWidth; h.classList.add('pulse'); }
    $('lives').innerHTML = `<img class="ic" src="../assets/portrait.jpg" style="border-radius:50%;height:18px">×${Math.max(0, G.lives)}`;
    { const a = G.arcane, col = ['#9aa6b8', '#5fc8ff', '#c06bff', '#ffc93a'][a], cost = G.shardCost(), pips = a >= 3 ? '' : Array.from({ length: Math.min(cost, 12) }, (_, i) => `<i style="background:${i < G.shards ? col : 'rgba(255,255,255,0.18)'}"></i>`).join('');
      $('coins').className = 'chip arc'; $('coins').innerHTML = `<span class="gem" style="background:${col};box-shadow:0 0 ${4 + a * 4}px ${col}"></span><b style="color:${col}">${['—', 'I', 'II', 'III'][a]}</b><span class="pips">${pips}</span>`; }
    $('runes').innerHTML = G.runes.map(r => `<span class="${r ? 'on' : ''}"></span>`).join('');
    if (G.boss && G.boss.alive !== false && (G.state === 'play' || G.state === 'intro')) {
      $('bossbar').classList.remove('hidden'); $('bossName').textContent = G.boss.name;
      const fill = G.state === 'intro' ? Math.min(1, G.introT / 80) : G.boss.hp / G.boss.maxHp; $('bossFill').style.width = (fill * 100) + '%';
    } else if (!G.boss || G.boss.st === 'dead') this.hideBoss();
  },
  hideBoss() { $('bossbar').classList.add('hidden'); },
  bossIntro(b) { this.toast(b.name); },
  toast(t) { const el = $('toast'); el.textContent = t; el.classList.remove('hidden'); el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; clearTimeout(this.tT); this.tT = setTimeout(() => el.classList.add('hidden'), 1700); },
  flash(kind) { const f = $('flash'); f.classList.toggle('red', kind === 'red'); f.style.transition = 'none'; f.style.opacity = kind === 'red' ? 0.28 : 0.55; void f.offsetWidth; f.style.transition = 'opacity 0.3s'; f.style.opacity = 0; },

  /* ── pause / results ── */
  togglePause(force) {
    const sc = this.scene; if (!sc || sc.G.state === 'clear' || sc.G.state === 'over') return;
    const on = force != null ? force : !sc.paused; sc.paused = on; INPUT.clear();
    if (on) this.panel(`<h2>Paused</h2><p>${sc.def.id} · ${sc.def.name}</p><div class="row"><button class="btn gold" data-act="resume">▶ Resume</button><button class="btn" data-act="retry">↻ Restart</button><button class="btn" data-act="quit">Stage select</button></div>
      <p style="font-size:13px;opacity:0.65;margin-top:14px">Tip: hold Sword to charge a wave · Dash then Jump to leap far · up/down on ladders</p>`);
    else this.closePanel();
  },
  stageClear(sc) {
    const G = sc.G, id = sc.def.id, s = this.save;
    s.cleared[id] = true; const old = s.runes[id] || [false, false, false]; s.runes[id] = old.map((v, i) => v || G.runes[i]);
    s.coins += G.coins; s.arcane = G.arcane; const t = Math.round(G.time / 60); if (!s.best[id] || t < s.best[id]) s.best[id] = t; this.persist();
    const W = worldOf(id), last = W.stages.indexOf(id) === W.stages.length - 1, final = W.n === 10 && last;
    sc.paused = true;
    this.panel(`<h2>${final ? 'The Sunlantern shines again!' : last ? W.boss + ' is defeated!' : 'Stage clear!'}</h2><p>${sc.def.name}</p>
      <div class="stats"><span>Runes <b>${s.runes[id].filter(Boolean).length}/3</b></span><span>Arcane <b>${['—', 'I', 'II', 'III'][G.arcane]}</b></span><span>Time <b>${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}</b></span></div>
      ${last && !final ? `<p>${W.name} is restored.${WORLDS[W.n] && WORLDS[W.n].stages.length ? ' ' + WORLDS[W.n].name + ' awaits.' : ''}</p>` : ''}${final ? '<p>The Hollow Night King is gone. Doran has restored all ten lands.</p>' : ''}
      <div class="row">${final ? '' : `<button class="btn gold" data-act="next" data-arg="${id}">${last ? 'Next world ▶' : 'Next stage ▶'}</button>`}<button class="btn" data-act="quit">Stage select</button></div>`);
  },
  gameOver(sc) { sc.paused = true; this.save.arcane = 0; this.persist(); this.panel(`<h2>Game over</h2><p>The forest claims another wanderer…</p><div class="row"><button class="btn gold" data-act="retry">↻ Try again</button><button class="btn" data-act="quit">Stage select</button></div>`); },
  panel(html) { $('panel').innerHTML = `<div class="card">${html}</div>`; $('panel').classList.remove('hidden'); },
  closePanel() { $('panel').classList.add('hidden'); },
};
APP.start();
