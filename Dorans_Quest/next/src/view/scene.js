'use strict';
/* The play scene: renders a Game (pure model) with Phaser and feeds it input at a fixed 60 Hz.
   Two cameras: a screen-space camera for the parallax backdrop and a zoomed world camera, so the HD art is drawn
   at the phone's real pixel density. */
const VIEW_H = SCR_H; // 240 world px = 15 tiles always fill the screen height

class PlayScene extends Phaser.Scene {
  constructor() { super('play'); }
  init(data) { this.stageId = data.id; this.app = data.app; this.opt = data.opt || {}; }
  preload() { // each world's art loads the first time you play there
    const k = STAGES[this.stageId].kit || 'forest', A = '../assets/';
    if (!this.textures.exists('far_' + k)) { this.load.image('far_' + k, A + `kit/${k}/far.jpg`); this.load.image('mid_' + k, A + `kit/${k}/mid.webp`); this.load.image('kt_' + k, A + `kit/${k}/tiles.png`); }
  }

  create() {
    const def = STAGES[this.stageId];
    this.def = def; this.kit = def.kit || 'forest';
    this.G = new Game(def, this.opt);
    const lv = this.G.lv;
    this.bgLayer = this.add.layer(); this.worldLayer = this.add.layer(); this.fxLayer = this.add.layer();
    this.bgCam = this.cameras.main; this.bgCam.setBackgroundColor('#0b0a16');
    this.worldCam = this.cameras.add(0, 0, this.scale.width, this.scale.height);
    this.bgCam.ignore([this.worldLayer, this.fxLayer]); this.worldCam.ignore(this.bgLayer);

    // backdrop: mirrored far panorama, cave rock for interiors, the kit midground strip
    ART2.mirrored(this, 'far_' + this.kit, 'farM_' + this.kit);
    this.far = this.add.tileSprite(0, 0, 16, 16, 'farM_' + this.kit).setOrigin(0, 0); this.bgLayer.add(this.far);
    this.caveBg = this.add.tileSprite(0, 0, 16, 16, ART2.cave(this, this.kit)).setOrigin(0, 0).setAlpha(0); this.bgLayer.add(this.caveBg);
    this.mid = this.add.tileSprite(0, 0, 16, 16, 'mid_' + this.kit).setOrigin(0, 1); this.bgLayer.add(this.mid);
    this.mist = this.add.tileSprite(0, 0, 16, 16, 'mist').setOrigin(0, 0).setTint(0x8fb4c0).setAlpha(0.7); this.bgLayer.add(this.mist);
    this.haze = this.add.rectangle(0, 0, 16, 16, 0x0b0a16, 0.18).setOrigin(0, 0); this.bgLayer.add(this.haze);
    this.indoor = lv.sections.map(sc => { let n = 0, s = 0; for (let x = sc.sx0; x <= sc.sx1; x++) { const scr = lv.screens.get(x + ',' + sc.sy); s += 32; n += (scr.rows[0].match(/#/g) || []).length; } return n / s > 0.6; });

    this.indoor = this.indoor;
    // terrain
    this.tiles = ART2.buildTiles(this, lv, this.kit, this.stageId); this.tiles.setDepth(10); this.worldLayer.add(this.tiles);
    const indoorAt = (x, y) => { const sc = lv.secAt(x, y); return sc ? this.indoor[sc.id] : false; };
    for (const d of ART2.buildDeco(this, lv, this.kit, indoorAt)) this.worldLayer.add(d);
    // ground line per section (most common walkable surface) so the midground scenery stands on it
    this.groundY = lv.sections.map(sc => { const cnt = {}; for (let tx = sc.sx0 * SW; tx < (sc.sx1 + 1) * SW; tx++) for (let ty = sc.sy * SH + 4; ty < (sc.sy + 1) * SH; ty++) { if (lv.cell(tx, ty) === C.SOLID && lv.cell(tx, ty - 1) !== C.SOLID) { cnt[ty] = (cnt[ty] || 0) + 1; break; } } let best = sc.sy * SH + 12, bn = 0; for (const k in cnt) if (cnt[k] > bn) { bn = cnt[k]; best = +k; } return best * T; });

    // sprites
    this.views = new Map(); this.shotViews = new Map();
    this.player = this.add.image(0, 0, 'spr', 'doran_idle#0'); this.worldLayer.add(this.player); this.player.setDepth(50);
    this.slash = this.add.image(0, 0, 'spr', 'slash#0').setBlendMode(Phaser.BlendModes.ADD).setVisible(false).setDepth(52); this.worldLayer.add(this.slash);
    this.charge = this.add.image(0, 0, 'glow').setBlendMode(Phaser.BlendModes.ADD).setVisible(false).setDepth(53); this.worldLayer.add(this.charge);
    this.shadow = this.add.ellipse(0, 0, 14, 4, 0x000000, 0.35).setDepth(49); this.worldLayer.add(this.shadow);
    this.lamp = this.add.image(0, 0, 'glow').setBlendMode(Phaser.BlendModes.ADD).setTint(0xffd9a0).setAlpha(0).setDepth(48); this.worldLayer.add(this.lamp);

    // particles
    const P = (tex, cfg) => { const e = this.add.particles(0, 0, tex, Object.assign({ emitting: false }, cfg)); this.fxLayer.add(e); return e; };
    this.pDust = P('smoke', { lifespan: 450, speed: { min: 8, max: 34 }, angle: { min: 200, max: 340 }, scale: { start: 0.08, end: 0.22 }, alpha: { start: 0.55, end: 0 }, tint: 0xd9cbb0, gravityY: -10 });
    this.pSpark = P('spark', { lifespan: 260, speed: { min: 70, max: 170 }, scale: { start: 0.16, end: 0 }, alpha: { start: 1, end: 0 }, tint: [0xfff2c0, 0xffd36a, 0xffffff], blendMode: 'ADD', rotate: 0 });
    this.pPop = P('smoke', { lifespan: 520, speed: { min: 20, max: 60 }, scale: { start: 0.14, end: 0.34 }, alpha: { start: 0.7, end: 0 }, tint: 0xcfc6e8 });
    this.pRubble = P('dot', { lifespan: 700, speed: { min: 40, max: 110 }, angle: { min: 200, max: 340 }, gravityY: 420, scale: { start: 0.22, end: 0.1 }, tint: [0x7a5a36, 0x9a7a52, 0x5a4228] });
    this.pGlint = P('dot', { lifespan: 600, speed: { min: 20, max: 60 }, scale: { start: 0.25, end: 0 }, alpha: { start: 1, end: 0 }, tint: [0xfff2c0, 0x9ff0ff], blendMode: 'ADD' });
    this.pFly = P('dot', { lifespan: 4200, frequency: 260, speedX: { min: -8, max: 8 }, speedY: { min: -10, max: 2 }, scale: { start: 0.0, end: 0.0, ease: 'Sine.easeInOut' }, alpha: { start: 0, end: 0 }, tint: 0xffe58a, blendMode: 'ADD' });
    this.pFly.setConfig && 0;
    this.flies = this.add.particles(0, 0, 'dot', { lifespan: 4000, frequency: 420, speedX: { min: -7, max: 7 }, speedY: { min: -9, max: 3 }, scale: { start: 0.075, end: 0.02 }, alpha: { start: 0.85, end: 0 }, tint: 0xffd76a, blendMode: 'ADD', emitZone: { type: 'random', source: new Phaser.Geom.Rectangle(0, 0, 512, 220) } });
    this.fxLayer.add(this.flies);

    // rising lava, darkness, underwater tint, wind streaks
    const lavaCol = { ember: 0xff5a14, venom: 0x5fd02a, iron: 0xff6a1a }[this.kit] || 0x3f88c8;
    this.rise = this.add.rectangle(0, 0, 10, 10, lavaCol, 0.92).setOrigin(0, 0).setDepth(62).setVisible(false); this.worldLayer.add(this.rise);
    this.riseTop = this.add.tileSprite(0, 0, 10, 6, 'mist').setOrigin(0, 1).setTint(0xffd36a).setDepth(63).setVisible(false).setFlipY(true); this.worldLayer.add(this.riseTop);
    this.dark = this.add.image(0, 0, 'dark').setDepth(70).setVisible(false); this.worldLayer.add(this.dark);
    this.waterTint = this.add.rectangle(0, 0, 10, 10, 0x1a7fb8, 0.16).setOrigin(0, 0).setDepth(69).setVisible(!!this.G.water); this.worldLayer.add(this.waterTint);
    this.pBub = this.add.particles(0, 0, 'bubble', { emitting: false, lifespan: 1600, speedY: { min: -30, max: -14 }, speedX: { min: -6, max: 6 }, scale: { start: 0.12, end: 0.2 }, alpha: { start: 0.8, end: 0 } }); this.fxLayer.add(this.pBub);
    this.pWindR = this.add.particles(0, 0, 'streak', { emitting: false, lifespan: 900, speedX: { min: 300, max: 440 }, scale: 0.35, alpha: { start: 0.55, end: 0 } }); this.fxLayer.add(this.pWindR);
    this.pWindL = this.add.particles(0, 0, 'streak', { emitting: false, lifespan: 900, speedX: { min: -440, max: -300 }, scale: 0.35, alpha: { start: 0.55, end: 0 } }); this.fxLayer.add(this.pWindL);
    this.aura = this.add.image(0, 0, 'glow').setBlendMode(Phaser.BlendModes.ADD).setDepth(51).setVisible(false); this.worldLayer.add(this.aura);
    this.trauma = 0; this.acc = 0; this.darkA = 0; this.paused = false; this.lastSec = -1; this.bgMode = -1;
    this.scale.on('resize', this.onResize, this); this.onResize();
    this.events.once('shutdown', () => { this.scale.off('resize', this.onResize, this); AUDIO.setMuffle(false); });
    this.app.onStageStart(this);
    this.visited = new Set(); this.music(true);
    this.syncAll(1);
  }

  onResize() {
    const W = this.scale.width, H = this.scale.height;
    this.zoom = H / VIEW_H; this.viewW = W / this.zoom;
    this.worldCam.setSize(W, H); this.worldCam.setZoom(this.zoom); this.bgCam.setSize(W, H);
    this.G.setView(this.viewW);
    const fs = H * 1.12 / 724; this.far.setSize(W, H * 1.12); this.far.setTileScale(fs); this.farScale = fs;
    this.caveBg.setSize(W, H); this.caveBg.setTileScale(H / 240 * 0.25 * 4 / 4);
    const ms = H * 0.95 / 544; this.mid.setSize(W, H * 0.95); this.mid.setTileScale(ms); this.midScale = ms; this.midH = H * 0.95; this.mist.setSize(W, H * 0.9); this.mist.setTileScale(1, H * 0.9 / 64);
    this.haze.setSize(W, H);
  }

  update(time, delta) {
    if (this.paused) return;
    this.acc += Math.min(delta, 100);
    let n = 0;
    while (this.acc >= 1000 / 60 && n < 4) { this.snap(); this.G.step(INPUT.frame()); this.acc -= 1000 / 60; n++; this.drain(); }
    if (n === 4) this.acc = 0;
    this.alpha = Math.min(1, this.acc / (1000 / 60));
    this.syncAll(0);
  }

  /* adaptive music: each stage has its own theme that builds in layers as you push toward the boss (calm start →
     drums → guitars → full band and a faster tempo before the boss door); underground it turns muffled and echoey */
  music(force) {
    const G = this.G, sec = G.sec;
    if (G.state === 'clear' || G.player.dead) return;
    if (G.boss && G.boss.alive !== false && G.boss.st !== 'dead') { if (force) AUDIO.play(G.boss.k === 'mini' ? 'beast' : (this.def.bossSong || 'boss'), 3); return; }
    this.visited.add(sec.id);
    const route = G.lv.sections.filter(sc => !sc.boss), prog = this.visited.size / Math.max(1, route.length);
    const preBoss = G.lv.sections.some(sc => sc.boss && sc.sy === sec.sy && Math.abs(sc.x0 - sec.x1) < 1);
    const lvl = preBoss || prog > 0.8 ? 3 : prog > 0.4 ? 2 : 1;
    AUDIO.setMuffle(!!this.indoor[sec.id]);
    AUDIO.play(this.def.song || 'forest', lvl); AUDIO.setLevel(lvl);
  }

  /* remember where everything was before a step, so frames between steps can be blended (no judder) */
  snap() {
    const G = this.G, p = G.player; p._px = p.x; p._py = p.y; G.cam._px = G.cam.x; G.cam._py = G.cam.y;
    for (const e of G.ents) { e._px = e.x; e._py = e.y; } for (const s of G.shots) { s._px = s.x; s._py = s.y; }
  }
  /* interpolated position of a model object */
  ix(o) { if (o._px == null || Math.abs(o.x - o._px) > 40) return o.x; return o._px + (o.x - o._px) * this.alpha; }
  iy(o) { if (o._py == null || Math.abs(o.y - o._py) > 40) return o.y; return o._py + (o.y - o._py) * this.alpha; }

  /* ── model events → sound, particles, HUD ── */
  drain() {
    const G = this.G;
    for (const ev of G.events) {
      const a = ev.a;
      switch (ev.t) {
        case 'sfx': AUDIO.sfx(a); break;
        case 'shake': this.trauma = Math.min(1, this.trauma + a); break;
        case 'fx': this.fx(a); break;
        case 'toast': this.app.toast(a); break;
        case 'hurt': this.app.flash('red'); break;
        case 'boss': this.app.bossIntro(a); AUDIO.play(a.k === 'mini' ? 'beast' : (this.def.bossSong || 'boss'), 3); AUDIO.setMuffle(false); break;
        case 'bossdown': this.time.delayedCall(1500, () => this.music(true)); break;
        case 'door': AUDIO.stop(); break;
        case 'clear': AUDIO.play('clear'); this.time.delayedCall(2600, () => this.app.stageClear(this)); break;
        case 'death': AUDIO.stop && AUDIO.stop(); break;
        case 'respawn': this.app.hideBoss(); this.music(true); break;
        case 'over': this.time.delayedCall(400, () => this.app.gameOver(this)); break;
        case 'yoku': AUDIO.sfx('select'); break;
        case 'arcane': this.pGlint.explode(18, G.player.x + 6, G.player.y + 10); this.ring(G.player.x + 6, G.player.y + 12, [0xffffff, 0x5fc8ff, 0xc06bff, 0xffc93a][a] || 0xffffff, 0.1, 0.5); break;
        case 'flashw': this.app.flash(); break;
        case 'trans': break;
      }
    }
    G.events.length = 0;
  }
  fx(a) {
    switch (a.k) {
      case 'dust': this.pDust.explode(a.n || 4, a.x, a.y); break;
      case 'spark': this.pSpark.setConfig ? 0 : 0; this.pSpark.explode(8, a.x, a.y); this.ring(a.x, a.y, 0xfff0c0, 0.12, 0.3); break;
      case 'pop': this.pPop.explode(10, a.x, a.y); this.pSpark.explode(6, a.x, a.y); break;
      case 'rubble': this.pRubble.explode(10, a.x, a.y); break;
      case 'check': this.pGlint.explode(16, a.x, a.y); this.ring(a.x, a.y, 0xffe08a, 0.1, 0.5); break;
      case 'pick': this.pGlint.explode(10, a.x, a.y); break;
      case 'wave': this.ring(a.x + 9, a.y + 12, 0xffe08a, 0.1, 0.35); break;
      case 'boom': this.pPop.explode(8, a.x, a.y); this.pSpark.explode(10, a.x, a.y); this.ring(a.x, a.y, 0xffb070, 0.1, 0.4); this.trauma = Math.min(1, this.trauma + 0.15); AUDIO.sfx('break'); break;
      case 'burst': this.burst(a.x, a.y); break;
      case 'bubbles': this.pBub.explode(3, a.x, a.y); break;
      case 'shatter': this.pGlint.explode(8, a.x, a.y); break;
    }
  }
  ring(x, y, tint, s0, s1) { const r = this.add.image(x, y, 'ring').setTint(tint).setBlendMode('ADD').setScale(s0).setDepth(60); this.fxLayer.add(r); this.tweens.add({ targets: r, scale: s1, alpha: 0, duration: 320, ease: 'Cubic.easeOut', onComplete: () => r.destroy() }); }
  burst(x, y) { // Mega Man's death: two rings of light orbs flying outward
    for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 8; i++) {
      const a = i / 8 * Math.PI * 2 + ring * 0.39, o = this.add.image(x, y, 'glow').setTint(0xffd36a).setBlendMode('ADD').setScale(0.14).setDepth(61); this.fxLayer.add(o);
      this.tweens.add({ targets: o, x: x + Math.cos(a) * (ring ? 70 : 130), y: y + Math.sin(a) * (ring ? 70 : 130), alpha: { from: 1, to: 0 }, duration: 1100, ease: 'Sine.easeOut', onComplete: () => o.destroy() });
    }
    this.app.flash();
  }

  /* ── draw the model ── */
  syncAll(first) {
    const G = this.G, p = G.player, f = G.frame;
    // camera (+ trauma shake)
    this.trauma = Math.max(0, this.trauma - 0.025);
    const s = this.trauma * this.trauma, sx = s * 6 * (Math.sin(f * 1.7) + Math.sin(f * 3.1) * 0.5), sy = s * 5 * Math.cos(f * 2.3);
    if (this.alpha == null) this.alpha = 1;
    const camX = this.ix(G.cam), camY = this.iy(G.cam), z0 = this.zoom;
    const ccx = Math.round((camX + this.viewW / 2 + sx) * z0) / z0, ccy = Math.round((camY + VIEW_H / 2 + sy) * z0) / z0;
    this.worldCam.centerOn(ccx, ccy);
    // backdrop parallax
    const z = this.zoom;
    this.far.tilePositionX = camX * z * 0.12 / this.farScale;
    this.far.y = -(camY / Math.max(1, G.lv.H - VIEW_H)) * this.scale.height * 0.12;
    this.mid.tilePositionX = camX * z * 0.4 / this.midScale;
    // midground props stand on the section's ground line (their feet tuck behind the terrain), with mist at their base
    const gy = this.groundY[G.sec.id], base = (gy + 6 - camY) * z;
    this.mid.y = base + this.midH * 0.15; this.mist.y = base - this.scale.height * 0.07; this.mist.tilePositionX = camX * z * 0.4;
    this.caveBg.tilePositionX = camX * z * 0.5 / this.caveBg.tileScaleX; this.caveBg.tilePositionY = camY * z * 0.5 / this.caveBg.tileScaleY;
    const secId = G.sec.id, ind = this.indoor[secId] ? 1 : 0;
    if (secId !== this.lastSec && G.state !== 'trans') { this.lastSec = secId; if (!first) this.music(false); }
    if (ind !== this.bgMode) { this.bgMode = ind; this.tweens.add({ targets: this.caveBg, alpha: ind, duration: first ? 0 : 500 }); this.tweens.add({ targets: this.mid, alpha: ind ? 0 : 1, duration: first ? 0 : 500 }); this.tweens.add({ targets: this.mist, alpha: ind ? 0 : 0.7, duration: first ? 0 : 500 }); this.flies.setAlpha(ind ? 0.4 : 1); this.tweens.add({ targets: this.lamp, alpha: ind ? 0.3 : 0, duration: first ? 0 : 500 }); }
    this.flies.setPosition(camX, camY + 10); this.flies.emitZones && 0;

    // player
    const a = p.anim, climbing = a.key === 'climb', fr = climbing ? { f: [0, 0, 120, 205, 60] } : ART2.frame(a.key, a.i);
    if (fr) {
      const pl = this.player;
      if (climbing) { if (pl.texture.key !== 'climb') pl.setTexture('climb', a.i); else pl.setFrame(a.i); pl.setOrigin(0.5, 0.99); }
      else { if (pl.texture.key !== 'spr') pl.setTexture('spr', fr.name); else pl.setFrame(fr.name); pl.setOrigin(fr.f[4] / fr.f[2], 1); }
      let sxq = 1, syq = 1; if (p.landT > 0) { const u = p.landT / 6; sxq = 1 + 0.14 * u; syq = 1 - 0.14 * u; } else if (!p.onGround && p.vy < -3) { sxq = 0.92; syq = 1.08; }
      const ds = climbing ? 27 / 182 : DK; pl.setScale(ds * sxq, ds * syq);
      pl.setFlipX(climbing ? false : (p.face < 0) !== !!a.flip);
      const pxI = this.ix(p), pyI = this.iy(p); pl.setPosition(pxI + p.w / 2, pyI + p.h + 2);
      pl.setAlpha(p.inv > 0 && !p.dead && (f >> 2) % 2 ? 0.35 : p.dead && p.deadT > 2 ? 0 : 1);
      pl.setVisible(!(p.dead && p.deadT > 2));
      this.shadow.setPosition(pxI + p.w / 2, pyI + p.h + 1).setVisible(p.onGround && !p.dead);
      this.lamp.setPosition(pxI + p.w / 2, pyI + p.h / 2).setScale(0.9 + 0.03 * Math.sin(f * 0.07)).setVisible(!p.dead);
    }
    // sword slash
    const sb = swordBox(p);
    if (p.at > 0 && !p.dead) {
      const H = PL.HITS[p.combo], u = p.at / H.len, key = p.combo === 2 ? 'slash2' : 'slash', sf = ART2.frame(key, 0);
      this.slash.setFrame(sf.name).setVisible(p.at >= H.a0 - 1 && p.at <= H.a1 + 3).setFlipX(p.face < 0).setFlipY(p.combo === 1);
      this.slash.setPosition(this.ix(p) + p.w / 2 + p.face * (H.reach * 0.55), this.iy(p) + p.h * 0.45).setScale(DK * (p.combo === 2 ? 1.25 : 1.05)).setAlpha(1 - Math.max(0, (p.at - H.a1) / 4));
    } else this.slash.setVisible(false);
    // charge glow
    if (p.charge > 8 && !p.dead) {
      const full = p.charge >= PL.CHARGE, u = Math.min(1, p.charge / PL.CHARGE);
      this.charge.setVisible(true).setPosition(this.ix(p) + p.w / 2 + p.face * 8, this.iy(p) + 8).setScale((0.08 + 0.12 * u) * (full ? 1 + 0.15 * Math.sin(f * 0.5) : 1)).setTint(full ? 0xffd36a : 0x9fd8ff).setAlpha(full ? 0.95 : 0.6);
      if (full && !this.wasFull) AUDIO.sfx('power');
      this.wasFull = full; document.getElementById('bAtk').classList.toggle('charged', full);
    } else { this.charge.setVisible(false); if (this.wasFull) document.getElementById('bAtk').classList.remove('charged'); this.wasFull = false; }

    // overlays
    const sec = G.sec;
    if (G.riseY != null) { this.rise.setVisible(true).setPosition(sec.x0, G.riseY).setSize(sec.x1 - sec.x0, sec.y1 + 40 - G.riseY); this.riseTop.setVisible(true).setPosition(sec.x0, G.riseY + 2).setSize(sec.x1 - sec.x0, 10); this.riseTop.tilePositionX = f * 0.6; }
    else { this.rise.setVisible(false); this.riseTop.setVisible(false); }
    // darkness fades in and out as Doran crosses into or out of a dark screen
    this.darkA = (this.darkA || 0) + ((G.dark && !p.dead ? 1 : 0) - (this.darkA || 0)) * 0.12;
    this.dark.setVisible(this.darkA > 0.02); if (this.darkA > 0.02) this.dark.setAlpha(this.darkA).setPosition(this.ix(p) + p.w / 2, this.iy(p) + p.h / 2).setDisplaySize(820, 820);
    if (G.water) { this.waterTint.setPosition(camX - 20, camY - 20).setSize(this.viewW + 40, VIEW_H + 40); if (f % 14 === 0) this.pBub.explode(1, camX + Math.random() * this.viewW, camY + VIEW_H + 4); }
    if (G.wind && f % 3 === 0 && Math.abs(G.wind) > 0.2) { const wr = G.wind > 0; (wr ? this.pWindR : this.pWindL).explode(1, wr ? camX - 30 : camX + this.viewW + 30, camY + 20 + Math.random() * 190); }
    // the Arcane Blade's glow on Doran's sword hand
    const arc = G.arcane || 0; this.aura.setVisible(arc > 0 && !p.dead && !p.climb);
    if (arc > 0) this.aura.setPosition(this.ix(p) + p.w / 2 + p.face * 9, this.iy(p) + 11).setTint([0, 0x5fc8ff, 0xc06bff, 0xffc93a][arc]).setScale(0.07 + arc * 0.025 + 0.01 * Math.sin(f * 0.15)).setAlpha(0.75);
    if (p.at > 0) this.slash.setTint([0xffffff, 0xbfe8ff, 0xe2c4ff, 0xffe7a6][arc]);
    // entities
    const seen = new Set();
    for (const e of G.ents) { seen.add(e); if (e.src) seen.add(e.src); this.drawEnt(e, f); }
    for (const [e, v] of this.views) if (!seen.has(e)) { v.destroy(); this.views.delete(e); }
    const seenS = new Set();
    for (const s of G.shots) { seenS.add(s); this.drawShot(s, f); }
    for (const [s, v] of this.shotViews) if (!seenS.has(s)) { v.destroy(); this.shotViews.delete(s); }
    this.app.hud(G);
  }

  view(e, make) { let v = this.views.get(e); if (!v) { v = make(); this.worldLayer.add(v); this.views.set(e, v); } return v; }
  drawEnt(e, f) {
    const rx = e.x, ry = e.y; e.x = this.ix(e); e.y = this.iy(e);
    try { this.drawEnt2(e, f); } finally { e.x = rx; e.y = ry; }
  }
  drawEnt2(e, f) {
    switch (e.k) {
      case 'foe': {
        const F = { art: e.art, sc: e.sc, faceArt: e.faceArt }, fr0 = ART2.frame(F.art, 0), v = this.view(e, () => this.add.image(0, 0, fr0.tex, fr0.name).setDepth(40));
        let i = 0;
        if (e.art === 'archer') i = e.st === 'shoot' ? (e.t < 18 ? 3 : 1) : 0;
        else if (e.ai === 'archer') i = e.st === 'shoot' ? 2 : ((f >> 4) % 2);
        else if (e.ai === 'cannon') i = 0;
        else if (e.st === 'dead') i = 4;
        else if (e.flash > 4) i = 3;
        else if (['atk', 'charge', 'leap', 'drop', 'swoop', 'paw'].includes(e.st)) i = 2;
        else if (e.art === 'wraith') i = (f >> 4) % 2;
        else if (e.foe === 'trap') i = 0;
        else i = ((f + (e.src.tx * 5)) >> 3) % 2;
        const fr = ART2.frame(F.art, i); v.setFrame(fr.name); v.setOrigin(fr.f[4] / fr.f[2], e.ai === 'dropper' && e.st === 'hang' ? 0 : 1);
        v.setScale(DK * F.sc); v.setFlipX(e.face * (F.faceArt || 1) < 0);
        const bob = e.art === 'wraith' ? Math.sin(f * 0.08 + e.src.tx) * 2 : 0;
        v.setPosition(e.x + e.w / 2, (e.ai === 'dropper' && e.st === 'hang' ? e.y : e.y + e.h + 1) + bob);
        if (e.flash > 4) v.setTintFill(0xffffff); else if (e.tint) v.setTint(e.tint); else v.clearTint();
        v.setAlpha(e.st === 'dead' ? Math.max(0, e.t / 26) : 1);
        if (e.ai === 'dropper') { // spider thread
          let th = this.views.get(e.src); if (!th) { th = this.add.rectangle(0, 0, 0.6, 1, 0xdddddd, 0.6).setOrigin(0.5, 0).setDepth(39); this.worldLayer.add(th); this.views.set(e.src, th); }
          th.setPosition(e.x + e.w / 2, e.homeY - 2); th.height = Math.max(0, e.y - e.homeY + 4); th.setSize(0.6, th.height); th.setVisible(e.st !== 'dead');
        }
        if (e.st === 'paw' || (e.ai === 'archer' && e.st === 'shoot' && e.t < 18)) v.x += Math.sin(f * 1.5) * 0.8;
        break;
      }
      case 'mplat': case 'fplat': {
        const key = e.k === 'mplat' ? 'p_islandsm' : 'p_hang', v = this.view(e, () => this.add.image(0, 0, 'spr', key + '#0').setOrigin(0, 0).setDepth(30));
        const fr = ATLAS[key][0]; v.setDisplaySize(e.w + 4, (e.w + 4) * fr[3] / fr[2]); v.setPosition(e.x - 2 + (e.st === 'shake' ? Math.sin(f * 2) * 0.8 : 0), e.y - 2);
        break;
      }
      case 'crumble': {
        const v = this.view(e, () => this.add.image(0, 0, 'crumble').setOrigin(0, 0).setDepth(30).setScale(0.25));
        v.setVisible(e.st !== 'gone'); v.setPosition(e.x + (e.st === 'shake' ? Math.sin(f * 2.2) * 0.9 : 0), e.y); break;
      }
      case 'yoku': {
        const v = this.view(e, () => this.add.tileSprite(0, 0, e.w * 4, 64, 'yoku').setOrigin(0, 0).setDepth(30).setScale(0.25));
        v.setVisible(e.solid && !(e.warn && (f >> 2) % 2)); v.setPosition(e.x, e.y);
        if (e.solid && !e._was) { v.setAlpha(0.3); this.tweens.add({ targets: v, alpha: 1, duration: 120 }); this.pGlint.explode(4, e.x + e.w / 2, e.y + 8); }
        e._was = e.solid; break;
      }
      case 'saw': {
        const v = this.view(e, () => this.add.image(0, 0, 'spr', 'saw#0').setDepth(35));
        const fr = ATLAS.saw[0]; v.setDisplaySize(18, 18 * fr[3] / fr[2]); v.setPosition(e.x + e.w / 2, e.y + e.h / 2); v.setRotation(e.rot || 0); break;
      }
      case 'pick': {
        const v = this.view(e, () => {
          if (e.p === 'heart') return this.add.image(0, 0, 'heart').setScale(0.2).setDepth(36);
          const key = e.p === 'coin' ? 'coin' : e.p === 'shard' ? 'gemblue' : e.p === 'rune' ? 'runestone' : 'potred', fr = ATLAS[key][0];
          const im = this.add.image(0, 0, 'spr', key + '#0').setDepth(36); im.setScale((e.p === 'rune' ? 18 : e.p === 'shard' ? 11 : 12) / fr[3]); return im;
        });
        v.setPosition(e.x + 6, e.y + 6 + (e.drop ? 0 : Math.sin(f * 0.08 + e.x) * 1.5));
        if (e.p === 'coin' || e.p === 'shard') v.scaleX = Math.abs(v.scaleY) * Math.cos(f * 0.08 + e.x);
        if (e.p === 'shard') { let g = this.views.get(e); g = this.views.get(e.src) || (this.views.set(e.src, this.add.image(0, 0, 'glow').setTint(0x6fc8ff).setBlendMode('ADD').setDepth(35)), this.worldLayer.add(this.views.get(e.src)), this.views.get(e.src)); g.setPosition(v.x, v.y).setScale(0.16 + 0.02 * Math.sin(f * 0.12 + e.x)).setAlpha(0.6); }
        if (e.p === 'rune') { let g = this.views.get(e.src); if (!g) { g = this.add.image(0, 0, 'glow').setTint(0x5fd0ff).setBlendMode('ADD').setDepth(35); this.worldLayer.add(g); this.views.set(e.src, g); } g.setPosition(v.x, v.y).setScale(0.3 + 0.05 * Math.sin(f * 0.1)).setAlpha(0.7); }
        if (e.drop && e.t > 300) v.setVisible((f >> 2) % 2 === 0);
        break;
      }
      case 'check': {
        const v = this.view(e, () => this.add.image(0, 0, 'spr', 'lamp2#0').setDepth(25));
        const fr = ATLAS.lamp2[0]; v.setOrigin(fr[4] / fr[2], 1).setScale(34 / fr[3]); v.setPosition(e.x + 8, e.y + e.h + 1);
        let g = this.views.get(e.src); if (!g) { g = this.add.image(0, 0, 'glow').setBlendMode('ADD').setDepth(26); this.worldLayer.add(g); this.views.set(e.src, g); }
        g.setPosition(e.x + 8, e.y + 6).setTint(e.lit ? 0xffc65a : 0x7a8aa8).setScale(e.lit ? 0.42 + 0.03 * Math.sin(f * 0.15) : 0.2).setAlpha(e.lit ? 0.85 : 0.35);
        v.setTint(e.lit ? 0xffffff : 0x9a9aaa); break;
      }
      case 'goal': {
        const v = this.view(e, () => this.add.image(0, 0, 'spr', 'lamp#0').setDepth(25));
        const fr = ATLAS.lamp[0]; v.setOrigin(fr[4] / fr[2], 1).setScale(46 / fr[3]); v.setPosition(e.x + e.w / 2, e.y + e.h + 1);
        let g = this.views.get(e.src); if (!g) { g = this.add.image(0, 0, 'glow').setBlendMode('ADD').setTint(0xffd36a).setDepth(26); this.worldLayer.add(g); this.views.set(e.src, g); }
        g.setPosition(e.x + e.w / 2, e.y + 10).setScale(0.75 + 0.08 * Math.sin(f * 0.07)).setAlpha(0.9);
        if (f % 20 === 0) this.pGlint.explode(1, e.x + e.w / 2 + (Math.random() - 0.5) * 20, e.y + 10);
        break;
      }
      case 'door': {
        const v = this.view(e, () => this.add.image(0, 0, 'door').setOrigin(0, 0).setDepth(28));
        v.setDisplaySize(16, e.h * (1 - e.open)); v.setPosition(e.x, e.y); v.setVisible(e.open < 0.99); break;
      }
      case 'mini': case 'boss': this.drawBoss(e, f); break;
      case 'crusher': {
        const v = this.view(e, () => this.add.image(0, 0, 'crusher').setOrigin(0, 0).setDepth(32).setScale(0.25));
        v.setPosition(e.x + (e.st === 'shake' ? Math.sin(f * 2.4) * 1 : 0), e.y);
        let ch = this.views.get(e.src); if (!ch) { ch = this.add.tileSprite(0, 0, 4, 4, 'chain').setOrigin(0.5, 0).setTileScale(0.19).setDepth(31); this.worldLayer.add(ch); this.views.set(e.src, ch); }
        const top = Math.floor(e.y0 / SCR_H) * SCR_H; ch.setPosition(e.x + 16, top); ch.setSize(6, Math.max(1, e.y - top + 2)); break;
      }
      case 'firebar': {
        const v = this.view(e, () => { const c = this.add.container(0, 0).setDepth(34); for (let i = 0; i <= e.n; i++) { const fr = ART2.frame('fireball', 0), im = i ? this.add.image(0, 0, 'spr', fr.name).setScale(9 / fr.f[2]) : this.add.circle(0, 0, 3.2, 0x3a3240).setStrokeStyle(1, 0x8a8a9a); c.add(im); } const g = this.add.image(0, 0, 'glow').setBlendMode('ADD').setTint(0xff8a3a).setScale(0.25); c.add(g); c.addAt(g, 0); return c; });
        v.setPosition(e.cx, e.cy); if (e.balls) e.balls.forEach((b, i) => { const im = v.list[i + 2]; if (im) { im.setPosition(b.x - e.cx, b.y - e.cy); im.setRotation(f * 0.3); } }); v.list[0].setPosition(e.balls ? e.balls[e.n - 1].x - e.cx : 0, e.balls ? e.balls[e.n - 1].y - e.cy : 0); break;
      }
      case 'icicle': {
        const v = this.view(e, () => this.add.image(0, 0, 'icicle').setOrigin(0.5, 0).setDepth(33).setScale(0.32, 0.26));
        v.setPosition(e.x + 5 + (e.st === 'shake' ? Math.sin(f * 2.5) * 0.8 : 0), e.y); v.setVisible(e.st !== 'gone'); break;
      }
      case 'spring': {
        const fr = ART2.frame('mushroom', 0), v = this.view(e, () => this.add.image(0, 0, 'spr', fr.name).setOrigin(0.5, 1).setDepth(30));
        const sq = e.sq > 0 ? Math.sin(e.sq / 10 * Math.PI) * 0.3 : 0; v.setScale(20 / fr.f[2] * (1 + sq), 20 / fr.f[2] * (1 - sq)); v.setPosition(e.x + 8, e.y + e.h + 1); break;
      }
      case 'bolt': {
        const v = this.view(e, () => { const c = this.add.container(0, 0).setDepth(55); const warn = this.add.rectangle(0, 0, 2, 10, 0xbfe0ff, 0.5).setOrigin(0.5, 0); const fr = ART2.frame('lightning', 0), strike = this.add.image(0, 0, 'spr', fr.name).setOrigin(0.5, 0).setBlendMode('ADD'); const glow = this.add.image(0, 0, 'glow').setBlendMode('ADD').setTint(0x9fc8ff); c.add([warn, strike, glow]); return c; });
        const [warn, strike, glow] = v.list, H2 = e.h || 100; v.setPosition(e.x + 7, e.y);
        warn.setVisible(e.st === 'warn' && (f >> 2) % 2 === 0); warn.setSize(2, H2);
        strike.setVisible(e.st === 'strike'); if (e.st === 'strike') { const fr = ATLAS.lightning[0]; strike.setScale(18 / fr[2], H2 / fr[3]); strike.setFlipX((f >> 1) % 2 === 0); }
        glow.setVisible(e.st === 'strike'); glow.setPosition(0, H2).setScale(0.5); break;
      }
    }
  }

  drawBoss(e, f) {
    if (e.def) return e.def.rig ? this.drawRig(e, f, e.def.rig) : this.drawSpriteBoss(e, f);
    if (e.boss === 'boar') {
      const v = this.view(e, () => this.add.image(0, 0, 'spr', 'boar#0').setDepth(42));
      let i = ['charge', 'leap'].includes(e.st) ? 2 : e.st === 'stun' ? 3 : e.st === 'dead' ? 4 : ((f >> 3) % 2);
      const fr = ART2.frame('boar', i); v.setFrame(fr.name).setOrigin(fr.f[4] / fr.f[2], 1).setScale(DK * 2.3).setFlipX(e.face * -1 < 0);
      v.setPosition(e.x + e.w / 2 + (e.st === 'paw' ? Math.sin(f * 1.4) * 1.2 : 0), e.y + e.h + 1);
      e.flash > 0 && (f >> 1) % 2 ? v.setTintFill(0xffffff) : v.clearTint();
      v.setAlpha(e.st === 'dead' ? Math.max(0, 1 - e.t / 90) : e.st === 'wait' && this.G.state === 'intro' ? Math.min(1, (this.G.introT || 0) / 30) : 1);
      if (e.st === 'stun') { let st = this.views.get(e.src); if (!st) { st = this.add.image(0, 0, 'glow').setTint(0xfff2a0).setBlendMode('ADD').setDepth(43); this.worldLayer.add(st); this.views.set(e.src, st); } st.setPosition(e.x + e.w / 2 + Math.cos(f * 0.2) * 10, e.y - 4 + Math.sin(f * 0.2) * 3).setScale(0.08).setVisible(true); }
      else { const st = this.views.get(e.src); if (st) st.setVisible(false); }
      return;
    }
    // the Warlord: a rigged puppet built from his cut-out parts
    const rig = BOSS_RIG.warlord, sc = 0.3;
    const c = this.view(e, () => {
      const cont = this.add.container(0, 0).setDepth(42); cont.parts = {};
      for (const n of rig.order) { const pt = rig.parts[n], [sx, sy, w, h] = pt.src, im = this.add.image(pt.pivot[0] - rig.footX, pt.pivot[1] - rig.h, 'bosses', 'warlord:' + n); im.setOrigin((pt.pivot[0] - pt.off[0]) / w, (pt.pivot[1] - pt.off[1]) / h); cont.add(im); cont.parts[n] = im; }
      return cont;
    });
    const P = this.warPose(e, f);
    c.setPosition(e.x + e.w / 2 + (P.x || 0), e.y + e.h + 2 + (P.y || 0)); c.setScale(sc * e.face * (P.sx || 1), sc * (P.sy || 1)); c.setRotation(P.r || 0);
    for (const n of rig.order) { const im = c.parts[n], q = P[n] || {}; im.setRotation(q.r || 0); im.setVisible(!(n === 'axe' && e.st === 'throw')); const pt = rig.parts[n]; im.setPosition(pt.pivot[0] - rig.footX + (q.x || 0), pt.pivot[1] - rig.h + (q.y || 0)); e.flash > 0 && (f >> 1) % 2 ? im.setTintFill(0xffffff) : (this.G.boss && e.hp <= e.maxHp / 2 ? im.setTint(0xffd0c8) : im.clearTint()); }
    c.setAlpha(e.st === 'dead' ? Math.max(0, 1 - e.t / 90) : e.st === 'wait' && this.G.state === 'intro' ? Math.min(1, (this.G.introT || 0) / 30) : 1);
    // glowing eye
    let eye = this.views.get(e.src); if (!eye) { eye = this.add.image(0, 0, 'glow').setTint(0xff3a1a).setBlendMode('ADD').setDepth(43); this.worldLayer.add(eye); this.views.set(e.src, eye); }
    eye.setPosition(c.x + e.face * (160 - rig.footX) * sc, c.y + (28 - rig.h) * sc + (P.head && P.head.y || 0) * sc).setScale(e.hp <= e.maxHp / 2 ? 0.08 : 0.05).setAlpha(e.st === 'dead' ? 0 : 0.9);
  }
  drawSpriteBoss(e, f) {
    const D = e.def, a2 = !!D.a2, n = a2 ? ATLAS2[D.art].length : 5;
    let i;
    if (e.st === 'dead') i = a2 ? 0 : 4;
    else if (['crouch', 'volley', 'breath', 'wave'].includes(e.st) || (e.st === 'leap' && e.ph === 0) || (e.st === 'charge' && e.ph === 0)) i = 2;
    else if (['rain', 'summon', 'teleport'].includes(e.st)) i = a2 ? Math.min(3, n - 1) : 2;
    else if (e.st === 'charge' && e.ph === 2) i = a2 ? 0 : 3;
    else if (e.flash > 6 && !a2) i = 3;
    else i = ((f >> 4) % 2);
    const fr = ART2.frame(D.art, i), v = this.view(e, () => this.add.image(0, 0, fr.tex, fr.name).setDepth(42));
    v.setTexture(fr.tex, fr.name).setOrigin(fr.f[4] / fr.f[2], 1);
    const sc = a2 ? e.h * 1.2 / ATLAS2[D.art][0][3] : DK * D.sc; v.setScale(sc);
    v.setFlipX(e.face * (D.faceArt || (D.art === 'wolf' || D.art === 'boar' ? -1 : 1)) < 0);
    const shake = (e.st === 'charge' && e.ph === 0) || e.st === 'crouch' ? Math.sin(f * 1.4) * 1.2 : 0, bob = D.fly ? Math.sin(f * 0.08) * 2 : 0;
    v.setPosition(e.x + e.w / 2 + shake, e.y + e.h + 2 + bob);
    if (e.flash > 0 && (f >> 1) % 2) v.setTintFill(0xffffff); else if (D.tint) v.setTint(D.tint); else if (e.hp <= e.maxHp / 2) v.setTint(0xffd0c8); else v.clearTint();
    v.setAlpha(e.st === 'dead' ? Math.max(0, 1 - e.t / 90) : e.st === 'wait' && this.G.state === 'intro' ? Math.min(1, (this.G.introT || 0) / 30) : (e.alpha != null ? e.alpha : 1));
    let gl = this.views.get(e.src); if (!gl) { gl = this.add.image(0, 0, 'glow').setBlendMode('ADD').setDepth(41); this.worldLayer.add(gl); this.views.set(e.src, gl); }
    const tell = ['crouch', 'volley', 'breath', 'rain', 'summon', 'wave'].includes(e.st) || (e.st === 'charge' && e.ph === 0);
    gl.setPosition(e.x + e.w / 2, e.y + e.h / 2).setScale(e.w / 50).setTint(0xff6a3a).setAlpha(tell && e.st !== 'dead' ? 0.35 + 0.2 * Math.sin(f * 0.5) : 0);
  }
  /* rigged bosses (cut-out parts posed every frame) */
  drawRig(e, f, name) {
    const rig = BOSS_RIG[name], sc = name === 'wyvern' ? 0.18 : 0.29;
    const c = this.view(e, () => {
      const cont = this.add.container(0, 0).setDepth(42); cont.parts = {};
      for (const n of rig.order) { const pt = rig.parts[n], [sx, sy, w, h] = pt.src, im = this.add.image(0, 0, 'bosses', name + ':' + n); im.setOrigin((pt.pivot[0] - pt.off[0]) / w, (pt.pivot[1] - pt.off[1]) / h); cont.add(im); cont.parts[n] = im; }
      return cont;
    });
    const P = name === 'wyvern' ? this.wyvPose(e, f) : this.necPose(e, f);
    c.setPosition(e.x + e.w / 2 + (P.x || 0), e.y + e.h + 2 + (P.y || 0)); c.setScale(sc * e.face * (P.sx || 1), sc * (P.sy || 1)); c.setRotation(P.r || 0);
    for (const n of rig.order) {
      const im = c.parts[n], q = P[n] || {}, pt = rig.parts[n];
      let px = pt.pivot[0] - rig.footX + (q.x || 0), py = pt.pivot[1] - rig.h + (q.y || 0), rot = q.r || 0;
      if (pt.parent) { const pp = rig.parts[pt.parent], pq = P[pt.parent] || {}, ax = pp.pivot[0] - rig.footX, ay = pp.pivot[1] - rig.h, pr = pq.r || 0, dx = px - ax, dy = py - ay; px = ax + dx * Math.cos(pr) - dy * Math.sin(pr); py = ay + dx * Math.sin(pr) + dy * Math.cos(pr); rot += pr; }
      im.setPosition(px, py).setRotation(rot);
      if (e.flash > 0 && (f >> 1) % 2) im.setTintFill(0xffffff); else if (e.hp <= e.maxHp / 2) im.setTint(0xffd0c8); else im.clearTint();
    }
    c.setAlpha(e.st === 'dead' ? Math.max(0, 1 - e.t / 90) : e.st === 'wait' && this.G.state === 'intro' ? Math.min(1, (this.G.introT || 0) / 30) : (e.alpha != null ? e.alpha : 1));
    let gl = this.views.get(e.src); if (!gl) { gl = this.add.image(0, 0, 'glow').setBlendMode('ADD').setDepth(43); this.worldLayer.add(gl); this.views.set(e.src, gl); }
    const eye = name === 'wyvern' ? [372, 80, 0xff8a1f] : [48, 48, 0xd8a0ff], ex = c.x + e.face * (eye[0] - rig.footX) * sc, ey = c.y + (eye[1] - rig.h) * sc * (P.sy || 1);
    const charging = ['breath', 'volley', 'rain', 'summon'].includes(e.st);
    gl.setPosition(ex, ey).setTint(eye[2]).setScale(charging ? 0.14 + 0.04 * Math.sin(f * 0.6) : 0.07).setAlpha(e.st === 'dead' ? 0 : 0.9);
  }
  wyvPose(e, f) {
    const P = { wing: {}, tail: {}, legB: {}, legF: {}, head: {}, jaw: {}, base: {} }, flap = e.st === 'swoop' && e.ph === 1 ? 0.15 : 0.25;
    P.wing.r = Math.sin(f * flap) * 0.55 - 0.1; P.y = -Math.sin(f * flap) * 2; P.tail.r = Math.sin(f * 0.07) * 0.15; P.head.r = Math.sin(f * 0.05) * 0.08;
    P.legF.r = -0.5; P.legB.r = -0.4;
    if (['breath', 'volley'].includes(e.st)) { P.jaw.r = 0.55; P.head.r = -0.1; }
    if (e.st === 'rain') { P.head.r = -0.5; P.jaw.r = 0.4; }
    if (e.st === 'swoop' && e.ph === 1) { P.r = 0.25; P.wing.r = -0.7; }
    if (e.st === 'dead') { P.r = 0.5 * Math.min(1, e.t / 60); P.wing.r = 0.8; }
    if (e.flash > 6) P.head.r -= 0.25;
    return P;
  }
  necPose(e, f) {
    const P = { sleeveL: {}, base: {}, hood: {}, armR: {} };
    P.y = Math.sin(f * 0.06) * 2 - 2; P.hood.r = Math.sin(f * 0.04) * 0.05; P.armR.r = Math.sin(f * 0.05) * 0.06; P.sleeveL.r = -Math.sin(f * 0.05) * 0.05;
    if (['volley', 'rain'].includes(e.st)) { P.armR.r = -1.0; P.hood.r = -0.1; }
    if (e.st === 'summon') { P.armR.r = -1.2; P.sleeveL.r = 0.9; P.hood.r = -0.2; }
    if (e.st === 'teleport') { P.sx = 1 - 0.4 * (1 - (e.alpha != null ? e.alpha : 1)); P.sy = 1 + 0.2 * (1 - (e.alpha != null ? e.alpha : 1)); }
    if (e.st === 'dead') { P.sy = 1 - 0.3 * Math.min(1, e.t / 60); P.hood.r = -0.4; }
    if (e.flash > 6) P.hood.r -= 0.25;
    return P;
  }
  warPose(e, f) { // per-part rotations/offsets from the boss state
    const P = { head: {}, axe: {}, fist: {}, legL: {}, legR: {}, cape: {}, base: {} }, br = Math.sin(f * 0.05);
    P.sy = 1 + br * 0.012; P.head.r = Math.sin(f * 0.03) * 0.04; P.axe.r = br * 0.04; P.cape.r = Math.sin(f * 0.06) * 0.05;
    const walk = e.st === 'walk' || e.st === 'charge';
    if (walk) { const w = f * (e.st === 'charge' ? 0.5 : 0.22), s = Math.sin(w); P.legL.r = s * 0.35; P.legR.r = -s * 0.35; P.y = -Math.abs(Math.cos(w)) * 3; P.r = e.st === 'charge' ? 0.12 : 0.03; P.cape.r = -0.25 - Math.abs(s) * 0.1; }
    const u = Math.min(1, e.t / 30);
    if (e.st === 'windup') { P.axe.r = -1.6 * u; P.r = -0.08 * u; P.head.r = -0.1 * u; }
    if (e.st === 'throw') { P.fist.r = 0.8; P.r = 0.12; }
    if (e.st === 'crouch') { P.sy = 1 - 0.14 * u; P.sx = 1 + 0.06 * u; P.axe.r = -0.7 * u; }
    if (e.st === 'leap') { P.legL.r = -0.4; P.legR.r = 0.3; P.axe.r = -1.2; P.cape.r = -0.4; }
    if (e.st === 'recover') { P.axe.r = 1.0 * (1 - u); P.sy = 0.9 + 0.1 * u; }
    if (e.st === 'paw') { P.legR.r = Math.sin(f * 0.6) * 0.3; P.head.r = 0.15; P.r = 0.08; }
    if (e.st === 'stun') { P.head.r = 0.3 + Math.sin(f * 0.3) * 0.1; P.r = -0.1; P.axe.r = 0.6; }
    if (e.st === 'dead') { P.r = -0.3 * Math.min(1, e.t / 60); P.sy = 1 - 0.2 * Math.min(1, e.t / 60); P.head.r = -0.4; P.axe.r = 1.4; }
    if (e.flash > 6) { P.r = (P.r || 0) - 0.08; P.head.r -= 0.2; }
    return P;
  }

  drawShot(s, f) {
    const rx = s.x, ry = s.y; s.x = this.ix(s); s.y = this.iy(s);
    try { this.drawShot2(s, f); } finally { s.x = rx; s.y = ry; }
  }
  drawShot2(s, f) {
    let v = this.shotViews.get(s);
    if (!v) {
      if (s.kind === 'arrow') { v = this.add.image(0, 0, 'spr', 'arrow#0'); const fr = ATLAS.arrow[0]; v.setScale(14 / fr[2]); }
      else if (s.kind === 'axe') { v = this.add.image(0, 0, 'spr', 'axe#0'); const fr = ATLAS.axe[0]; v.setScale(22 / fr[3]); }
      else if (s.kind === 'rock') { v = this.add.image(0, 0, 'spr', 'rocks#0'); const fr = ATLAS.rocks[0]; v.setScale(14 / fr[2]); }
      else if (s.kind === 'shock') { v = this.add.image(0, 0, 'shock').setBlendMode('ADD').setScale(0.25).setOrigin(0.5, 1); }
      else if (s.kind === 'wave' || s.kind === 'wave2') { v = this.add.image(0, 0, 'wave').setBlendMode('ADD').setScale(s.kind === 'wave2' ? 0.17 : 0.26).setTint([0xffffff, 0x9fe0ff, 0xd8a8ff, 0xffe08a][s.arc || 0]); }
      else if (s.kind === 'fireball' || s.kind === 'ball') { const fr = ART2.frame(s.kind === 'ball' ? 'orb' : 'fireball', 0); v = this.add.image(0, 0, fr.tex, fr.name).setScale(12 / fr.f[2]); if (s.kind === 'ball') v.setTint(0x6a6a7a); }
      else if (s.kind === 'ice' || s.kind === 'drop') { v = this.add.image(0, 0, 'icicle').setScale(0.3, 0.24); if (s.kind === 'ice') v.setRotation(Math.atan2(s.vy, s.vx) - Math.PI / 2); }
      else if (s.kind === 'acid') { const fr = ART2.frame('acid', 0); v = this.add.image(0, 0, fr.tex, fr.name).setScale(11 / fr.f[2]); }
      else if (s.kind === 'bubble') { v = this.add.image(0, 0, 'bubble').setScale(0.36); }
      else if (s.kind === 'bolt') { const fr = ART2.frame('bolt', 0); v = this.add.image(0, 0, fr.tex, fr.name).setScale(16 / fr.f[2]).setBlendMode('ADD'); }
      else if (s.kind === 'orb') { const fr = ART2.frame('orb', 0); v = this.add.image(0, 0, fr.tex, fr.name).setScale(11 / fr.f[2]); }
      else v = this.add.image(0, 0, 'glow').setScale(0.1).setBlendMode('ADD');
      v.setDepth(45); this.worldLayer.add(v); this.shotViews.set(s, v);
    }
    v.setPosition(s.x + s.w / 2, s.kind === 'shock' ? s.y + s.h : s.y + s.h / 2);
    if (s.kind === 'arrow') { v.setRotation(Math.atan2(s.vy, s.vx)); v.setFlipX(false); }
    if (s.kind === 'axe') v.setRotation(f * 0.4 * s.face);
    if (s.kind === 'rock') v.setRotation(f * 0.1);
    if (s.kind === 'bolt' || s.kind === 'ice') v.setRotation(Math.atan2(s.vy, s.vx) + (s.kind === 'ice' ? -Math.PI / 2 : 0));
    if (s.kind === 'fireball' || s.kind === 'orb') v.setRotation(f * 0.2);
    if (s.kind === 'wave2') { v.setFlipX(s.face < 0); v.setAlpha(Math.min(1, (24 - s.t) / 8)); }
    if (s.kind === 'wave') { v.setFlipX(s.face < 0); v.setAlpha(Math.min(1, (70 - s.t) / 15)); if (f % 3 === 0) this.pGlint.explode(1, s.x + s.w / 2, s.y + Math.random() * s.h); }
    if (s.kind === 'shock') { v.setScale(0.25, 0.25 + 0.04 * Math.sin(f * 0.8)); }
  }
}
