'use strict';
/* Doran's Quest: all art is generated in code (pixel sprites + procedural tiles), so the game has no image files to load. */

const THEMES = {
  grass:   { sky: ['#7cc8ff', '#d9f2ff'], far: '#a5d9b0', near: '#6cbf72', top: '#4caf50', topHi: '#8fe07f', dirt: '#b9773f', dirtD: '#8a5427', brick: '#c8693a', brickD: '#7a3416', stone: '#b4ada0', stoneD: '#77705f', semi: 'wood', spike: '#d6dde6', bg: 'hills', clouds: true, music: 'grass' },
  sky:     { sky: ['#62b6ff', '#cdeeff'], far: '#ffffff', near: '#e4f4ff', top: '#4caf50', topHi: '#8fe07f', dirt: '#b9773f', dirtD: '#8a5427', brick: '#c8693a', brickD: '#7a3416', stone: '#f7fbff', stoneD: '#b7d3ee', semi: 'leaf', spike: '#d6dde6', bg: 'cloudsea', clouds: true, music: 'sky' },
  cave:    { sky: ['#17131f', '#2a2338'], far: '#241d31', near: '#31283f', top: '#5f8a4a', topHi: '#86b064', dirt: '#5a4a3c', dirtD: '#3b3028', brick: '#7f5c90', brickD: '#4a3255', stone: '#77738a', stoneD: '#4a4658', semi: 'wood', spike: '#c9cfe0', bg: 'cave', music: 'cave' },
  desert:  { sky: ['#ffc77a', '#fff0cf'], far: '#f3bd78', near: '#dc9a52', top: '#f3d27a', topHi: '#fff1b0', dirt: '#d9a55a', dirtD: '#b07a35', brick: '#d0814a', brickD: '#8b4a1f', stone: '#e0c08a', stoneD: '#a8854f', semi: 'wood', spike: '#5fa052', bg: 'dunes', clouds: false, music: 'desert' },
  ruins:   { sky: ['#2a1d14', '#3f2c1c'], far: '#3a2a1c', near: '#4b3622', top: '#d9b46a', topHi: '#f0d38f', dirt: '#8e6a3d', dirtD: '#634725', brick: '#b0703c', brickD: '#6d3f19', stone: '#b89a68', stoneD: '#7a6240', semi: 'stone', spike: '#e8dcc0', bg: 'cave', lava: 'sand', music: 'cave' },
  dusk:    { sky: ['#ff7f6b', '#ffd59e'], far: '#9a5a8a', near: '#6f3f6e', top: '#f3d27a', topHi: '#fff1b0', dirt: '#d9a55a', dirtD: '#b07a35', brick: '#d0814a', brickD: '#8b4a1f', stone: '#e8b07a', stoneD: '#a8724a', semi: 'stone', spike: '#e8dcc0', bg: 'mesas', clouds: true, music: 'desert' },
  snow:    { sky: ['#a9d8ff', '#eef8ff'], far: '#d9e8f6', near: '#b2cbe3', top: '#ffffff', topHi: '#e6f3ff', dirt: '#7d93b0', dirtD: '#566b88', brick: '#8aa0c8', brickD: '#4f6390', stone: '#c3d2e6', stoneD: '#8297b5', semi: 'wood', spike: '#bfe9ff', bg: 'peaks', snow: true, clouds: true, music: 'snow' },
  icecave: { sky: ['#0d1b33', '#1b3357'], far: '#16294a', near: '#1f3a63', top: '#d6f1ff', topHi: '#ffffff', dirt: '#3b5a86', dirtD: '#263f63', brick: '#4f78b0', brickD: '#2c4c7d', stone: '#7fa3cf', stoneD: '#4a6d99', semi: 'stone', spike: '#bfe9ff', bg: 'crystal', lava: 'water', music: 'cave' },
  cloud:   { sky: ['#4ea6ff', '#bfe6ff'], far: '#ffffff', near: '#e8f5ff', top: '#ffffff', topHi: '#ffffff', dirt: '#dfeefc', dirtD: '#b7d3ee', brick: '#c8693a', brickD: '#7a3416', stone: '#ffffff', stoneD: '#b7d3ee', semi: 'cloud', spike: '#d6dde6', bg: 'cloudsea', clouds: true, music: 'sky' },
  night:   { sky: ['#070b26', '#232866'], far: '#1c2357', near: '#141a45', top: '#b9c6ff', topHi: '#ffffff', dirt: '#3d467d', dirtD: '#272e5c', brick: '#5a5fa8', brickD: '#33377a', stone: '#9aa3e0', stoneD: '#5a63a8', semi: 'cloud', spike: '#d6dde6', bg: 'aurora', music: 'snow' },
  castle:  { sky: ['#150d10', '#2b171b'], far: '#2a1a1e', near: '#38222a', top: '#8a8290', topHi: '#a8a0ae', dirt: '#5e5764', dirtD: '#3d3842', brick: '#6e4a4a', brickD: '#402626', stone: '#7b7482', stoneD: '#4a4450', semi: 'stone', spike: '#e0e0e8', bg: 'castle', music: 'castle' },
};

const ART = (() => {
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  function fromPix(rows, pal) {
    const h = rows.length, w = Math.max(...rows.map(r => r.length));
    const c = mk(w, h), x = c.getContext('2d');
    rows.forEach((r, y) => { for (let i = 0; i < r.length; i++) { const col = pal[r[i]]; if (col) { x.fillStyle = col; x.fillRect(i, y, 1, 1); } } });
    return c;
  }
  function flip(c) { const f = mk(c.width, c.height), x = f.getContext('2d'); x.translate(c.width, 0); x.scale(-1, 1); x.drawImage(c, 0, 0); return f; }
  const pair = (c) => ({ r: c, l: flip(c) });

  /* ── Doran ── */
  const DS_HEAD = [
    '................',
    '....kkkkkk......',
    '...khhhhhhk.....',
    '..khhhhhhhhk....',
    '..khhsssshhk....',
    '..khsssskssk....',
    '..kssssssssk....',
    '...kssssssk.....',
    '...kkccccckk....',
  ];
  const DS = {
    stand: DS_HEAD.concat([
      '..kstttttttsk...',
      '..kstttttttsk...',
      '...kttttttk.....',
      '...kppppppk.....',
      '...kppkkppk.....',
      '..kbbbk.kbbbk...',
      '..kkkkk.kkkkk...']),
    walk: DS_HEAD.concat([
      '..kstttttttsk...',
      '...ktttttttk....',
      '...kttttttk.....',
      '...kppppppk.....',
      '..kppk..kppk....',
      '.kbbbk...kbbbk..',
      '.kkkk.....kkkk..']),
    jump: DS_HEAD.slice(0, 8).concat([
      '...kkccccckk.ks.',
      '..kstttttttkks..',
      '...kttttttk.....',
      '...kttttttk.....',
      '...kpppppk......',
      '..kppkkppppk....',
      '..kbbk..kbbbk...',
      '..kkk....kkkk...']),
  };
  const DB_HEAD = [
    '....kkkkkk......',
    '...khhhhhhk.....',
    '..khhhhhhhhk....',
    '..khhhhhhhhhk...',
    '..khhsssshhk....',
    '..khsssskssk....',
    '..khsssskssk....',
    '..kssssssssk....',
    '...kssskkssk....',
    '....kssssk......',
    '...kkcccccck....',
    '..kccttttttck...',
  ];
  const DB_TORSO = [
    '.kstttttttttsk..',
    '.kstttttttttsk..',
    '.ksktttttttksk..',
    '..kkttttttttk...',
    '...kbbbbbbbbk...',
    '...ktttttttk....',
  ];
  const DB = {
    stand: DB_HEAD.concat(DB_TORSO, [
      '...kpppppppk....',
      '...kpppkpppk....',
      '...kpppkpppk....',
      '..kbbbbkbbbbk...',
      '..kbbbbkbbbbk...',
      '..kkkkk.kkkkk...']),
    walk: DB_HEAD.concat(DB_TORSO, [
      '...kpppppppk....',
      '..kpppk.kpppk...',
      '.kpppk...kpppk..',
      '.kbbbk...kbbbbk.',
      'kbbbbk...kbbbbk.',
      'kkkkk.....kkkkk.']),
    jump: DB_HEAD.concat([
      '.kstttttttttk.k.',
      '.ksttttttttkkks.',
      '.ksktttttttk....',
      '..kkttttttttk...',
      '...kbbbbbbbbk...',
      '...ktttttttk....',
      '...kpppppppk....',
      '...kpppkppppk...',
      '..kpppk.kppppk..',
      '..kbbbk..kbbbk..',
      '..kbbbk..kbbbbk.',
      '..kkkk....kkkkk.']),
  };
  const DPAL = {
    0: { k: '#1b1426', s: '#f6c28b', h: '#7a4320', t: '#2a9d8f', c: '#f4a261', p: '#264653', b: '#6b3e1f' },
    2: { k: '#1b1426', s: '#f6c28b', h: '#7a4320', t: '#e63946', c: '#ffd166', p: '#7d1d2a', b: '#6b3e1f' },
    3: { k: '#1b1426', s: '#f6c28b', h: '#7a4320', t: '#6c4ab6', c: '#9be7ff', p: '#2d1f5e', b: '#4b2b14' },
  };
  DPAL[1] = DPAL[0];
  const STARPAL = ['#ff5d8f', '#ffd166', '#06d6a0', '#4cc9f0'].map((t, i) => ({ k: '#1b1426', s: '#ffe0b8', h: ['#ff9f1c', '#ef476f', '#118ab2', '#8338ec'][i], t, c: '#ffffff', p: ['#8338ec', '#ff5d8f', '#ffd166', '#06d6a0'][i], b: '#3a2410' }));
  const dCache = {};
  function doran(big, frame, power, starIdx) {
    const key = `${big}|${frame}|${power}|${starIdx}`;
    if (!dCache[key]) {
      const pal = starIdx >= 0 ? STARPAL[starIdx] : DPAL[power];
      dCache[key] = pair(fromPix((big ? DB : DS)[frame], pal));
    }
    return dCache[key];
  }

  /* ── enemies ── */
  const MUD_TOP = [
    '................',
    '................',
    '......kkkk......',
    '....kkmmmmkk....',
    '...kmmmmmmmmk...',
    '..kmmmmmmmmmmk..',
    '..kmwwkmmkwwmk..',
    '.kmmwkkmmkkwmmk.',
    '.kmmmmmmmmmmmmk.',
    '.kmmmmkkkkmmmmk.',
    '.kmmmkddddkmmmk.',
    '..kmmmmmmmmmmk..',
    '...kkkkkkkkkk...',
  ];
  const MUD = {
    a: MUD_TOP.concat(['..kfffk..kfffk..', '..kffffk.kffffk.', '...kkkk...kkkk..']),
    b: MUD_TOP.concat(['...kfffkkfffk...', '..kffffkkffffk..', '...kkkk..kkkk...']),
    flat: ['................', '................', '................', '................', '................', '................', '................', '................', '................', '................',
      '....kkkkkkkk....', '..kkmmmmmmmmkk..', '.kmmwkkmmkkwmmk.', '.kmmmmmmmmmmmmk.', '..kkkkkkkkkkkk..', '................'],
  };
  const MUDPAL = { k: '#24140c', m: '#9c6644', d: '#5a2d14', w: '#ffffff', f: '#3d2614' };
  const MUDPAL2 = { k: '#2a0d10', m: '#d1495b', d: '#6b1020', w: '#ffffff', f: '#4a1018' };
  const SHELL = {
    a: ['................', '................', '................', '......kkkkk.....', '....kkglglgkk...', '...kgglgggglgk..', '..kglggglgggglk.', '..kgggglgggggkk.', '.kkkkkkkkkkkkkyk',
      '.kyyyyyyyyyyykyk', '..kkkkkkkkkkkkyk', '...kyyk..kyyk.kk', '...kyyk..kyyk...', '...kkkk..kkkk...', '................', '................'],
    b: ['................', '................', '................', '......kkkkk.....', '....kkglglgkk...', '...kgglgggglgk..', '..kglggglgggglk.', '..kgggglgggggkk.', '.kkkkkkkkkkkkkyk',
      '.kyyyyyyyyyyykyk', '..kkkkkkkkkkkkyk', '..kyyk...kyyk.kk', '..kyyk...kyyk...', '..kkkk...kkkk...', '................', '................'],
    shell: ['................', '................', '................', '................', '................', '......kkkkk.....', '....kkglglgkk...', '...kgglgggglgk..', '..kglggglgggglk.',
      '..kgggglggggggk.', '.kkkkkkkkkkkkkk.', '.kyyyyyyyyyyyyk.', '..kkkkkkkkkkkk..', '................', '................', '................'],
  };
  // facing right: head at right; the shell sprite has the head on the right side
  const SHELLPAL = { k: '#10241a', g: '#2f9e5a', l: '#a6efb2', y: '#f2d16b' };
  const BAT = {
    a: ['kk..........kk..', 'kvk........kvk..', 'kvvk.kkkk.kvvk..', '.kvvkvvvvkvvk...', '..kvvvwvvwvvk...', '...kvvkvvkvk....', '....kvvvvvk.....', '.....kkkkk......'],
    b: ['................', '.....kkkkk......', '....kvvvvvk.....', '..kkvwvvwvvkk...', '.kvvvkvvkvvvvk..', 'kvvk.kvvvk.kvvk.', 'kvk...kkk...kvk.', 'kk...........kk.'],
  };
  const BATPAL = { k: '#140a1f', v: '#7b4fb0', w: '#ffe066' };
  const HOP = {
    a: ['................', '................', '................', '................', '...kk.....kk....', '..kwwk...kwwk...', '..kwkk...kkwk...', '.kgggkkkkkgggk..', '.kgggggggggggk..',
      'kgggkkkkkkkgggk.', 'kggglllllllgggk.', '.kgglllllllggk..', '..kkgggggggkk...', '.kgggk...kgggk..', 'kgggk.....kgggk.', 'kkkk.......kkkk.'],
    b: ['...kk.....kk....', '..kwwk...kwwk...', '..kwkk...kkwk...', '.kgggkkkkkgggk..', '.kgggggggggggk..', 'kgggkkkkkkkgggk.', 'kggglllllllgggk.', '.kgglllllllggk..', '..kkgggggggkk...',
      '...kgk...kgk....', '...kgk...kgk....', '..kggk...kggk...', '..kgk.....kgk...', '..kk.......kk...', '................', '................'],
  };
  const HOPPAL = { k: '#0f2410', g: '#3fae4a', l: '#c4f08a', w: '#ffffff' };
  const SPIT = {
    a: ['................', '.....kkkkkk.....', '...kkrrrrrrkk...', '..krrwrrrrwrrk..', '.krrrrrrrrrrrrk.', '.krrkkkkkkkkrrk.', '.krk.y.y.y.y.kk.', '.krkkkkkkkkkkrk.', '..krrrrrrrrrrk..', '...kkkrrrrkkk...',
      '.....kggggk.....', '..kkkggggggkkk..', '.kgggkggggkgggk.', '..kkggkggkggkk..', '....kggggggk....', '...kkkkkkkkkk...'],
    b: ['................', '.....kkkkkk.....', '...kkrrrrrrkk...', '..krrwrrrrwrrk..', '.krrrrrrrrrrrrk.', '.krrkkkkkkkkrrk.', '.krkkkkkkkkkkrk.', '..krrrrrrrrrrk..', '...kkkrrrrkkk...', '.....kggggk.....',
      '.....kggggk.....', '..kkkggggggkkk..', '.kgggkggggkgggk.', '..kkggkggkggkk..', '....kggggggk....', '...kkkkkkkkkk...'],
  };
  const SPITPAL = { k: '#2a0a0a', r: '#d7263d', w: '#ffffff', y: '#ffffff', g: '#3f8f3a' };

  /* ── items ── */
  const ITEMS = {
    berry: { rows: ['.......kk.......', '......kgk.......', '....kkkgkkk.....', '...kgggkgggk....', '...kkkkkkkkk....', '..krrrrrrrrrk...', '.krrwwrrrrrrrk..', '.krwwrrrrrrrrk..', '.krrrrrrrrrrrk..', '.krrrrrkrrkrrk..',
      '.krrrrrrrrrrrk..', '.krrrrrrrrrrrk..', '..krrrrrrrrrk...', '...krrrrrrrk....', '....kkkkkkk.....', '................'], pal: { k: '#2b0a12', g: '#3fa34d', r: '#e8334a', w: '#ffd6dc' } },
    life: null,
    flower: { rows: ['................', '.....kkkkkk.....', '...kkooooookk...', '..kooyyyyyyook..', '.kooyykyykyyook.', '.koyyykyykyyyok.', '.kooyyyyyyyyook.', '..kooyyyyyyook..', '...kkooooookk...', '.....kkggkk.....',
      '..kkk.kggk.kkk..', '.kgggkkggkkgggk.', '..kgggkggkgggk..', '...kkkkggkkkk...', '......kggk......', '......kkkk......'], pal: { k: '#2b1205', o: '#ff7b00', y: '#ffd23f', g: '#3fa34d' } },
    feather: { rows: ['..........kkk...', '.........kwwwk..', '........kwwbwk..', '.......kwwbwwk..', '......kwwbwwk...', '.....kwwbwwk....', '....kwwbwwk.....', '...kwwbwwk......', '..kwwbwwk.......', '..kwbwwk........',
      '.kwbwwk.........', '.kbwwk..........', 'kbkkk...........', 'kk..............', '................', '................'], pal: { k: '#2a1f4a', w: '#f4f0ff', b: '#9b7ae0' } },
    star: { rows: ['.......kk.......', '......kyyk......', '......kyyk......', '.....kyyyyk.....', 'kkkkkyyyyyykkkkk', 'kyyyyyyyyyyyyyyk', '.kyyyykyykyyyyk.', '..kyyykyykyyyk..', '...kyyyyyyyyk...', '...kyyyyyyyyk...',
      '..kyyyyyyyyyyk..', '..kyyyykkyyyyk..', '.kyyyk....kyyyk.', '.kyyk......kyyk.', 'kkk..........kkk', '................'], pal: { k: '#5a3a00', y: '#ffd23f' } },
    shard: { rows: ['.......kk.......', '......kyyk......', '.....kywyyk.....', '....kywyyyyk....', '...kywyyyyyyk...', '..kywyyyyyyyyk..', '.kyyyyyyyyyyyyk.', 'kyyyyyyoyyyyyyyk', 'kyyyyyoooyyyyyyk', '.kyyyyyoyyyyyyk.',
      '..kyyyyyyyyyyk..', '...kyyyyyyyyk...', '....kyyyyyyk....', '.....kyyyyk.....', '......kyyk......', '.......kk.......'], pal: { k: '#5a2a00', y: '#ffd23f', w: '#ffffff', o: '#ff7b00' } },
  };
  ITEMS.life = { rows: ITEMS.berry.rows, pal: { k: '#0a2b12', g: '#7a4320', r: '#3fc35a', w: '#d6ffdc' } };
  const iCache = {};
  function item(name) { if (!iCache[name]) iCache[name] = fromPix(ITEMS[name].rows, ITEMS[name].pal); return iCache[name]; }

  const eCache = {};
  function enemy(kind, frame) {
    const key = kind + frame;
    if (!eCache[key]) {
      let c;
      if (kind === 'mud') c = fromPix(MUD[frame], MUDPAL);
      else if (kind === 'mudr') c = fromPix(MUD[frame], MUDPAL2);
      else if (kind === 'shell') c = fromPix(SHELL[frame], SHELLPAL);
      else if (kind === 'bat') c = fromPix(BAT[frame], BATPAL);
      else if (kind === 'hop') c = fromPix(HOP[frame], HOPPAL);
      else if (kind === 'spit') c = fromPix(SPIT[frame], SPITPAL);
      eCache[key] = pair(c);
    }
    return eCache[key];
  }

  /* ── tiles (procedural, per theme) ── */
  function rnd(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function shade(hex, f) {
    const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    const k = f >= 0 ? (v) => Math.round(v + (255 - v) * f) : (v) => Math.round(v * (1 + f));
    r = k(r); g = k(g); b = k(b); return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
  }
  const tCache = {};
  function tiles(themeName) {
    if (tCache[themeName]) return tCache[themeName];
    const th = THEMES[themeName], T = {};
    const tile = (fn) => { const c = mk(16, 16); fn(c.getContext('2d')); return c; };
    const speck = (x, col, n, seed) => { const r = rnd(seed); x.fillStyle = col; for (let i = 0; i < n; i++) x.fillRect((r() * 15) | 0, (r() * 15) | 0, 2, 1); };
    const dirt = (x) => { x.fillStyle = th.dirt; x.fillRect(0, 0, 16, 16); speck(x, th.dirtD, 7, 11); speck(x, shade(th.dirt, 0.15), 4, 29); };
    T['#'] = tile(dirt);
    T['#top'] = tile((x) => {
      dirt(x);
      x.fillStyle = th.top; x.fillRect(0, 0, 16, 5);
      x.fillRect(1, 5, 2, 1); x.fillRect(6, 5, 3, 1); x.fillRect(12, 5, 2, 1);
      x.fillStyle = th.topHi; x.fillRect(0, 0, 16, 1); x.fillRect(3, 1, 2, 1); x.fillRect(10, 1, 3, 1);
    });
    T['I'] = tile((x) => {
      x.fillStyle = '#bfe9ff'; x.fillRect(0, 0, 16, 16); x.fillStyle = '#e8f9ff'; x.fillRect(0, 0, 16, 2); x.fillRect(0, 0, 2, 16);
      x.fillStyle = '#7cc4ee'; x.fillRect(0, 14, 16, 2); x.fillRect(14, 0, 2, 16); x.fillStyle = '#ffffff'; x.fillRect(4, 4, 5, 1); x.fillRect(4, 5, 1, 3);
    });
    T['B'] = tile((x) => {
      x.fillStyle = th.brick; x.fillRect(0, 0, 16, 16); x.fillStyle = th.brickD;
      for (let y = 0; y < 16; y += 4) x.fillRect(0, y + 3, 16, 1);
      for (let y = 0; y < 16; y += 4) { const o = (y / 4) % 2 ? 4 : 12; x.fillRect(o, y, 1, 3); x.fillRect((o + 8) % 16, y, 1, 3); }
      x.fillStyle = shade(th.brick, 0.25); x.fillRect(0, 0, 16, 1);
    });
    const qb = (glow) => tile((x) => {
      x.fillStyle = '#7a4a00'; x.fillRect(0, 0, 16, 16);
      x.fillStyle = glow; x.fillRect(1, 1, 14, 14);
      x.fillStyle = shade(glow, 0.45); x.fillRect(1, 1, 14, 1); x.fillRect(1, 1, 1, 14);
      x.fillStyle = shade(glow, -0.35); x.fillRect(1, 14, 14, 1); x.fillRect(14, 1, 1, 14);
      x.fillStyle = '#7a4a00'; [[2, 2], [13, 2], [2, 13], [13, 13]].forEach(([a, b]) => x.fillRect(a, b, 1, 1));
      const q = ['.kkkk.', 'kwwwwk', 'kwkkwk', '...kwk', '..kwk.', '..kk..', '..kwk.', '..kk..'];
      q.forEach((r, yy) => { for (let i = 0; i < r.length; i++) { if (r[i] === 'w') { x.fillStyle = '#fff6d6'; x.fillRect(5 + i, 4 + yy, 1, 1); } if (r[i] === 'k') { x.fillStyle = '#9a5c00'; x.fillRect(5 + i, 4 + yy, 1, 1); } } });
    });
    T['?'] = [qb('#f2b632'), qb('#f7c64c'), qb('#ffd970'), qb('#f7c64c')];
    T['X'] = tile((x) => {
      x.fillStyle = '#4a2f1a'; x.fillRect(0, 0, 16, 16); x.fillStyle = '#9a6a3f'; x.fillRect(1, 1, 14, 14);
      x.fillStyle = '#b98656'; x.fillRect(1, 1, 14, 1); x.fillRect(1, 1, 1, 14); x.fillStyle = '#6b4526'; x.fillRect(1, 14, 14, 1); x.fillRect(14, 1, 1, 14);
      x.fillStyle = '#4a2f1a'; [[3, 3], [12, 3], [3, 12], [12, 12]].forEach(([a, b]) => x.fillRect(a, b, 1, 1));
    });
    T['='] = tile((x) => {
      if (th.semi === 'cloud' || themeName === 'sky' || themeName === 'cloud') {
        x.fillStyle = '#b7d3ee'; x.fillRect(0, 2, 16, 14); x.fillStyle = '#ffffff';
        x.beginPath(); x.arc(4, 6, 5, 0, 7); x.arc(11, 5, 5, 0, 7); x.arc(8, 10, 6, 0, 7); x.fill(); x.fillRect(0, 6, 16, 8);
        x.fillStyle = '#dcebfa'; x.fillRect(0, 13, 16, 3); return;
      }
      x.fillStyle = th.stoneD; x.fillRect(0, 0, 16, 16); x.fillStyle = th.stone; x.fillRect(1, 1, 14, 14);
      x.fillStyle = shade(th.stone, 0.3); x.fillRect(1, 1, 14, 1); x.fillRect(1, 1, 1, 14);
      x.fillStyle = shade(th.stone, -0.25); x.fillRect(2, 14, 13, 1); x.fillRect(14, 2, 1, 13);
      if (themeName === 'castle') { x.fillStyle = th.stoneD; x.fillRect(0, 7, 16, 1); x.fillRect(7, 0, 1, 7); x.fillRect(3, 8, 1, 8); x.fillRect(11, 8, 1, 8); }
    });
    T['-'] = tile((x) => {
      if (th.semi === 'leaf') {
        x.fillStyle = '#2f8a3a'; x.fillRect(0, 0, 16, 7); x.fillStyle = '#5fc45e'; x.fillRect(0, 0, 16, 3);
        x.fillStyle = '#8fe07f'; x.fillRect(2, 0, 3, 1); x.fillRect(9, 1, 4, 1); x.fillStyle = '#2f8a3a'; x.fillRect(2, 7, 3, 2); x.fillRect(10, 7, 4, 2);
      } else if (th.semi === 'cloud') {
        x.fillStyle = '#ffffff'; x.beginPath(); x.arc(4, 4, 4, 0, 7); x.arc(12, 4, 4, 0, 7); x.fill(); x.fillRect(0, 3, 16, 4);
        x.fillStyle = '#cfe3f7'; x.fillRect(0, 7, 16, 2);
      } else if (th.semi === 'stone') {
        x.fillStyle = th.stoneD; x.fillRect(0, 0, 16, 7); x.fillStyle = th.stone; x.fillRect(0, 0, 16, 5); x.fillStyle = shade(th.stone, 0.3); x.fillRect(0, 0, 16, 1);
        x.fillStyle = th.stoneD; x.fillRect(7, 0, 1, 5);
      } else {
        x.fillStyle = '#6b3e1f'; x.fillRect(0, 0, 16, 6); x.fillStyle = '#c98b4a'; x.fillRect(0, 0, 16, 4); x.fillStyle = '#e8b878'; x.fillRect(0, 0, 16, 1);
        x.fillStyle = '#6b3e1f'; x.fillRect(5, 0, 1, 4); x.fillRect(12, 0, 1, 4); x.fillRect(2, 6, 2, 3); x.fillRect(12, 6, 2, 3);
      }
    });
    T['T'] = tile((x) => { x.fillStyle = '#5a3a1e'; x.fillRect(5, 0, 6, 16); x.fillStyle = '#7d5530'; x.fillRect(6, 0, 2, 16); x.fillStyle = '#3e2712'; x.fillRect(9, 3, 1, 3); x.fillRect(7, 10, 1, 3); });
    T['^'] = tile((x) => {
      x.fillStyle = shade(th.spike, -0.5); x.fillRect(0, 13, 16, 3);
      for (let i = 0; i < 2; i++) {
        const ox = i * 8; x.fillStyle = th.spike;
        x.beginPath(); x.moveTo(ox, 13); x.lineTo(ox + 4, 1); x.lineTo(ox + 8, 13); x.fill();
        x.fillStyle = shade(th.spike, -0.35); x.beginPath(); x.moveTo(ox + 4, 1); x.lineTo(ox + 8, 13); x.lineTo(ox + 4, 13); x.fill();
      }
    });
    const lavaCols = th.lava === 'water' ? ['#2d7fd6', '#8fd0ff', '#1b4f8f'] : th.lava === 'sand' ? ['#c98b3a', '#f2c46b', '#8a5a22'] : ['#ff5a1f', '#ffcf3f', '#b3200b'];
    T['w'] = [0, 1].map(f => tile((x) => {
      x.fillStyle = lavaCols[0]; x.fillRect(0, 0, 16, 16); x.fillStyle = lavaCols[1];
      for (let i = 0; i < 16; i++) { const h = 2 + Math.round(1.5 + 1.5 * Math.sin((i + f * 4) * 0.8)); x.fillRect(i, 0, 1, h); }
      x.fillStyle = lavaCols[2]; x.fillRect(3 + f * 4, 9, 3, 2); x.fillRect(11 - f * 3, 12, 2, 2);
    }));
    T['wb'] = tile((x) => { x.fillStyle = lavaCols[0]; x.fillRect(0, 0, 16, 16); x.fillStyle = lavaCols[2]; x.fillRect(2, 4, 3, 2); x.fillRect(10, 10, 3, 2); });
    T.lavaCols = lavaCols;
    T['$'] = T['B']; T['S'] = T['B']; T['L'] = T['B']; T['M'] = T['?']; T['W'] = T['?'];
    tCache[themeName] = T;
    return T;
  }

  /* coin frames (8x14) */
  const COIN = ['...kkkk...', '..kyyyyk..', '.kyywwyyk.', '.kywyyyok.', 'kyywyyyyok', 'kywyyyyyok', 'kywyyyyyok', 'kywyyyyyok', 'kywyyyyyok', 'kyywyyyyok', '.kyyyyyok.', '.kyyyyook.', '..kooook..', '...kkkk...'];
  const coinBase = fromPix(COIN, { k: '#7a4a00', y: '#ffd23f', w: '#fff3b0', o: '#d99a00' });
  const coinFrames = [10, 7, 2, 7].map((w) => {
    const c = mk(10, 14), x = c.getContext('2d');
    if (w <= 2) { x.fillStyle = '#7a4a00'; x.fillRect(4, 0, 2, 14); x.fillStyle = '#ffd23f'; x.fillRect(4, 1, 1, 12); }
    else { x.imageSmoothingEnabled = false; x.drawImage(coinBase, 0, 0, 10, 14, Math.round(5 - w / 2), 0, w, 14); }
    return c;
  });
  const runeFrames = [16, 12, 4, 12].map((w) => {
    const c = mk(18, 18), x = c.getContext('2d');
    x.save(); x.translate(9, 9); x.scale(w / 16, 1);
    x.fillStyle = '#6a2c00'; x.beginPath(); x.arc(0, 0, 8.5, 0, 7); x.fill();
    x.fillStyle = '#ffb627'; x.beginPath(); x.arc(0, 0, 7.5, 0, 7); x.fill();
    x.fillStyle = '#ffe28a'; x.beginPath(); x.arc(0, 0, 5.5, 0, 7); x.fill();
    x.fillStyle = '#d9480f'; x.beginPath(); x.moveTo(0, -4.5); x.lineTo(3.5, 0); x.lineTo(0, 4.5); x.lineTo(-3.5, 0); x.closePath(); x.fill();
    x.fillStyle = '#fff'; x.fillRect(-1, -2, 2, 2);
    x.restore(); return c;
  });

  return { THEMES, tiles, doran, enemy, item, coinFrames, runeFrames, shade, mk, fromPix, rnd };
})();
