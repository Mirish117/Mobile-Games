'use strict';
/* Doran's Quest: level + world data.
   Levels are 15 tiles tall (row 0 = top, ground surface = row 13).
   Each level is drawn with a tiny builder API so it is easy to tweak:
     ground(x0,x1,top,ch)  fill ground from row `top` down      hole(x0,x1)  dig a pit
     s(x,y,"str")          place tiles/entities left-to-right    box(x0,y0,x1,y1,ch)
     stairs(x,h,dir)       staircase (dir 1 = up, -1 = down)     coins(x,y,n)
     e(x,ch,y=12)          place one entity                      lava(x0,x1)
     ceil(x0,x1,rows,ch)   ceiling                                tree(x,y,width)
   Tiles:  # ground   = stone/cloud   I ice   B brick   ? coin block   M power block (berry/flower)
           W power block (berry/feather)   S star brick   L 1-up brick   $ multi-coin brick
           H hidden 1-up block   N hidden step block   - semi-solid ledge   ^ spikes   w lava   C coin
   Entities: @ start  e mudlet  q red mudlet (stays on ledges)  k shellback  b bat  h hopper
           t thornspitter  c crusher (2x2, y = top row)  o firebar  m moving ledge  v lift
           n falling ledge  s spring  K checkpoint  G goal  Z boss  R rune coin (3 per level) */

let ROWS = 15; // level height in tiles: set per level (tall levels have vertical shafts)
const ENT_CHARS = '@eqkbhtcomvnsKGZREx123TVP+';

class LB {
  constructor(w) { this.w = w; this.t = []; for (let y = 0; y < ROWS; y++) this.t.push(new Array(w).fill('.')); }
  set(x, y, c) { if (x >= 0 && x < this.w && y >= 0 && y < ROWS) this.t[y][x] = c; return this; }
  get(x, y) { return (x >= 0 && x < this.w && y >= 0 && y < ROWS) ? this.t[y][x] : '.'; }
  ground(x0, x1, top = 13, ch = '#') { for (let x = x0; x <= x1; x++) for (let y = top; y < ROWS; y++) this.set(x, y, ch); return this; }
  hole(x0, x1) { for (let x = x0; x <= x1; x++) for (let y = 3; y < ROWS; y++) { const c = this.get(x, y); if (c === '#' || c === '=' || c === 'I' || c === 'w') this.set(x, y, '.'); } return this; }
  lava(x0, x1) { this.hole(x0, x1); for (let x = x0; x <= x1; x++) { this.set(x, 13, 'w'); this.set(x, 14, 'w'); } return this; }
  s(x, y, str) { for (let i = 0; i < str.length; i++) if (str[i] !== ' ') this.set(x + i, y, str[i]); return this; }
  box(x0, y0, x1, y1, ch) { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) this.set(x, y, ch); return this; }
  stairs(x, h, dir = 1, ch = '=') { for (let i = 0; i < h; i++) { const hh = dir > 0 ? i + 1 : h - i; for (let k = 0; k < hh; k++) this.set(x + i, 12 - k, ch); } return this; }
  coins(x, y, n) { for (let i = 0; i < n; i++) this.set(x + i, y, 'C'); return this; }
  e(x, ch, y = 12) { return this.set(x, y, ch); }
  /* stamp an ASCII room at tile (x, y): every character is placed as written; a space leaves the tile unchanged */
  map(x, y, rows) { rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] !== ' ') this.set(x + i, y + j, r[i]); }); return this; }
  ceil(x0, x1, rows = 2, ch = '#') { for (let x = x0; x <= x1; x++) for (let y = 0; y < rows; y++) this.set(x, y, ch); return this; }
  /* organic terrain: f=flat i=ice-flat u=slope up d=slope down g=gap w=hazard pool U/D=cliff up/down (n tiles each) */
  terrain(x0, top, spec) {
    let x = x0, t = top;
    for (const tok of spec.trim().split(/\s+/)) {
      const k = tok[0], n = +tok.slice(1);
      for (let i = 0; i < n && (k === 'f' || k === 'i' || k === 'u' || k === 'd' || k === 'g' || k === 'w'); i++) {
        if (k === 'f' || k === 'i') { this.ground(x, x, t); if (k === 'i') this.set(x, t, 'I'); }
        else if (k === 'u') { this.ground(x, x, t - i); this.set(x, t - 1 - i, '/'); }
        else if (k === 'd') { this.set(x, t + i, '\\'); this.ground(x, x, t + i + 1); }
        else if (k === 'w') { for (let y = t + 1; y < ROWS; y++) this.set(x, y, 'w'); }
        x++;
      }
      if (k === 'u') t -= n; else if (k === 'd') t += n; else if (k === 'U') t -= n; else if (k === 'D') t += n;
    }
    this.end = { x, t }; return this;
  }
  fillTo(x1) { this.ground(this.end.x, x1, this.end.t); return this; }
  ramp(x, h, dir) { for (let i = 0; i < h; i++) { const hh = dir > 0 ? i : h - 1 - i; this.ground(x + i, x + i, 13 - hh); this.set(x + i, 12 - hh, dir > 0 ? '/' : '\\'); } return this; }
  surf(x) { let y = ROWS - 1; if (!'#I/\\=w'.includes(this.get(x, y))) return 13; while (y > 0 && '#I/\\='.includes(this.get(x, y - 1))) y--; return y; }
  on(x, ch) { return this.set(x, this.surf(x) - 1, ch); }
  above(x, n, str) { return this.s(x, this.surf(x) - n, str); }
  island(x, y, w, h = 1) { return this.box(x, y, x + w - 1, y + h - 1, '#'); }
  deco(x, k, layer) { (this.decos = this.decos || []).push({ x, y: this.surf(x) - 1, k, layer }); return this; }
  tree(x, y, wid) { for (let i = 0; i < wid; i++) this.set(x + i, y, '-'); const cx = x + (wid >> 1); for (let yy = y + 1; yy < ROWS; yy++) if (this.get(cx, yy) === '.') this.set(cx, yy, 'T'); return this; }
}

const LEVELS = {
  /* ───────────── WORLD 1: MEADOWMERE ───────────── */
  '1-1': { name: "Wanderer's Path", style: 'forest', w: 200, build(b) {
    b.terrain(0, 13, 'f18 u2 f7 d2 f6 g3 f7 u3 f6 d1 f5 d2 f8 g3 f7 u2 f4 u2 f9 d4 f10 f3 f5 u1 f6 d1 f8 u3 f8 d3').fillTo(199);
    b.s(111, 13, '---'); b.s(111, 14, 'www');
    b.deco(3, 'house'); b.deco(10, 'house'); b.deco(14, 'lamp'); b.deco(16, 'sign');
    b.e(6, '@');
    b.above(21, 4, '?'); b.above(23, 4, 'BMB');
    b.on(30, 'e'); b.on(33, 'e');
    b.coins(35, 9, 3);
    b.on(41, 'e');
    b.island(49, 6, 4, 1); b.s(50, 5, 'R'); b.coins(48, 9, 2);
    b.on(57, 'k');
    b.above(63, 4, '?B?B'); b.on(67, 'e');
    b.coins(70, 9, 3);
    b.on(77, 'h');
    b.above(90, 4, '?'); b.on(92, 'q'); b.on(94, 'q');
    b.island(100, 5, 3, 1); b.s(101, 4, 'R');
    b.on(105, 'K');
    b.on(108, 'e');
    b.on(116, 'k');
    b.above(121, 4, '?W?');
    b.on(130, 'e'); b.on(132, 'e');
    b.on(141, 's'); b.coins(141, 5, 1); b.coins(141, 3, 1); b.s(141, 1, 'R');
    b.on(156, 'h');
    b.above(159, 4, 'B$B'); b.on(162, 'e'); b.on(164, 'e');
    b.on(170, 'k');
    b.deco(182, 'bush', 0); b.on(186, 'G');
  } },

  '1-2': { name: 'Mossy Hollow', style: 'grove', w: 200, build(b) {
    b.terrain(0, 12, 'f12 d1 f6 u2 f5 w4 f6 u3 f8 d2 f4 g4 f6 d1 f10 u2 f6 w4 f8 u1 f6 d2 f10 u2 f10 d2 f8 w3 f6 u2 f8 d2 f10 g3 f8').fillTo(199);
    b.ceil(0, 180, 2, '#');
    for (const x of [30, 58, 88, 132, 160]) b.box(x, 2, x + 1, 3, '#');
    b.e(4, '@');
    b.above(7, 4, '?M?');
    b.on(15, 'e'); b.on(17, 'e');
    b.above(22, 4, 'B?B');
    b.coins(26, 9, 4);
    b.on(33, 'k');
    b.s(44, 4, 'R'); b.coins(40, 6, 3);
    b.on(60, 'h');
    b.above(66, 4, '?$?'); b.on(70, 'e'); b.on(72, 'e');
    b.e(78, 'b', 6);
    b.coins(82, 7, 4);
    b.on(90, 'K');
    b.on(97, 'e');
    b.box(106, 4, 108, 6, 'B'); b.s(107, 5, 'R');
    b.on(118, 'k'); b.on(121, 'e');
    b.on(140, 's'); b.coins(140, 6, 1); b.s(140, 3, 'R');
    b.on(149, 'q'); b.e(158, 'b', 7); b.e(164, 'b', 6);
    b.above(171, 4, '?W?');
    b.on(176, 'e');
    b.on(188, 'G');
  } },

  '1-3': { name: 'Canopy Climb', style: 'forest', w: 190, build(b) {
    b.ground(0, 12); b.ground(172, 189);
    b.e(3, '@');
    b.tree(15, 10, 4); b.coins(15, 9, 4);
    b.tree(21, 8, 4); b.s(22, 4, '?');
    b.tree(28, 10, 5); b.e(30, 'e', 9);
    b.tree(36, 9, 3); b.coins(36, 8, 3);
    b.s(41, 7, 'm'); b.coins(42, 5, 3);
    b.tree(50, 9, 5); b.s(51, 5, '?M?'); b.e(53, 'k', 8);
    b.tree(58, 11, 3);
    b.tree(63, 9, 3);
    b.tree(68, 7, 3); b.s(69, 3, 'R');
    b.tree(74, 10, 6); b.e(77, 'q', 9);
    b.s(83, 9, 'n'); b.s(88, 8, 'n'); b.s(93, 9, 'n');
    b.tree(99, 10, 5); b.e(101, 'K', 9);
    b.e(108, 'b', 5);
    b.s(107, 9, 'v');
    b.tree(113, 6, 4); b.s(114, 2, 'R');
    b.tree(120, 8, 4); b.e(121, 'h', 7);
    b.s(126, 8, 'm');
    b.tree(136, 9, 4); b.e(137, 'e', 8);
    b.tree(143, 11, 3);
    b.tree(148, 11, 3); b.e(149, 's', 10); b.coins(149, 6, 1); b.s(149, 2, 'R');
    b.tree(154, 9, 4); b.coins(154, 8, 4);
    b.tree(160, 10, 4); b.e(162, 'e', 9);
    b.tree(166, 11, 4);
    b.e(181, 'G');
  } },

  '1-4': { name: 'Bramble Hills', style: 'forest', w: 210, build(b) {
    b.terrain(0, 13, 'f12 u3 f5 d3 f3 u2 f4 d2 f6 u4 f4 d4 f6 g3 f6 u2 f8 d2 f4 u3 f6 d3 f6 g3 f6 u2 f10 d2 f8 u3 f6 d1 f4 d2 f6 g3 f5 u2 f6 d2 f6').fillTo(209);
    b.e(4, '@');
    b.above(7, 4, '?M?');
    b.on(17, 'k');
    b.s(23, 12, '^^^');
    b.on(30, 'e');
    b.on(36, 'h');
    b.above(45, 4, '?B?');
    b.s(59, 9, 'R'); b.coins(58, 10, 3);
    b.on(63, 'e'); b.on(65, 'e');
    b.on(72, 'k'); b.above(71, 4, 'B$B');
    b.s(80, 12, '^^');
    b.on(88, 's'); b.coins(88, 5, 1); b.coins(88, 3, 1); b.s(88, 1, 'R');
    b.on(97, 'q'); b.on(99, 'q');
    b.on(106, 'K');
    b.on(114, 'h'); b.on(119, 'k'); b.above(116, 4, '?W?');
    b.on(127, 'e'); b.on(129, 'e');
    b.island(136, 6, 3, 1); b.s(137, 5, 'R');
    b.s(149, 12, '^^');
    b.on(159, 'h'); b.on(166, 'e'); b.on(168, 'e');
    b.on(176, 'k'); b.above(180, 4, '?B?');
    b.on(196, 'G');
  } },

  '1-S': { name: 'Glimmer Grotto', style: 'grove', w: 180, secret: true, build(b) {
    b.terrain(0, 12, 'f10 g4 f3 g4 f3 g4 f3 g4 f8 u2 f6 w6 f6 d2 f10 g5 f8 u3 f6 d3 f12 g4 f4 g4 f10').fillTo(179);
    b.ceil(0, 165, 2, '#');
    b.e(3, '@');
    b.coins(4, 9, 6); b.coins(4, 8, 6);
    b.coins(10, 9, 4); b.coins(17, 9, 4); b.coins(24, 9, 4); b.coins(31, 9, 4);
    b.s(22, 7, 'R');
    b.above(37, 4, '$$$');
    b.on(40, 'e');
    b.s(54, 6, 'R'); b.coins(51, 8, 6);
    b.on(59, 'k');
    b.s(68, 11, '^^'); b.on(66, 'K');
    b.e(77, 'b', 8); b.coins(75, 9, 5);
    b.on(84, 'q');
    b.above(92, 4, '$B$');
    b.on(103, 's'); b.coins(103, 4, 1);
    b.e(113, 'b', 7); b.e(121, 'b', 8);
    b.coins(127, 10, 1); b.s(127, 8, 'N'); b.coins(130, 7, 1); b.s(130, 5, 'N'); b.s(132, 3, 'R');
    b.on(138, 'q'); b.on(142, 'q');
    b.above(148, 4, 'H');
    b.on(170, 'G');
  } },

  '1-C': { name: "Warlord's Camp", style: 'grove', w: 150, arena: 120, boss: 0, build(b) {
    b.ground(0, 149, 13, '#'); b.ceil(0, 149, 2, '#');
    b.lava(16, 19); b.lava(32, 36); b.lava(66, 71); b.lava(104, 108);
    b.e(3, '@');
    b.s(10, 9, 'M');
    b.box(22, 10, 24, 12, '#');
    b.s(28, 9, 'o');
    b.box(34, 10, 34, 10, '='); b.s(34, 6, 'R');
    b.e(42, 'c', 3); b.e(48, 'c', 3);
    b.s(54, 9, 'o');
    b.e(58, 'k');
    b.e(62, 'K');
    b.s(68, 10, 'm'); b.s(69, 6, 'R');
    b.box(76, 10, 80, 12, '#'); b.s(78, 6, 'o');
    b.box(84, 2, 100, 7, '#'); b.box(95, 6, 97, 7, '.'); b.s(96, 7, 'R');
    b.e(90, 'e'); b.e(93, 'e');
    b.box(105, 10, 106, 10, '=');
    b.s(112, 9, 'o');
    b.s(124, 9, 'M');
    b.e(138, 'Z', 12);
  } },

  /* ───────────── WORLD 2: SUNSCORCH DUNES ───────────── */
  '2-1': { name: 'Fallen Walls', style: 'ruins', w: 210, build(b) {
    b.terrain(0, 13, 'f12 u2 f4 d2 f4 u3 f6 d3 w3 f5 u4 f6 d2 f4 d2 f6 g4 f6 u2 f8 d2 f6 w4 f6 u3 f5 d1 f4 d2 f8 u2 f10 d2 f12').fillTo(209);
    b.e(4, '@'); b.deco(8, 'palm'); b.deco(10, 'sign');
    b.above(15, 4, '?M?');
    b.on(21, 'h');
    b.on(30, 't');
    b.box(49, 5, 52, 5, '='); b.s(51, 4, 'R');
    b.on(57, 'k');
    b.e(64, 'c', 8);
    b.coins(68, 9, 4);
    b.on(75, 'h');
    b.above(82, 4, 'B?B$'); b.on(85, 'e'); b.on(86, 'e');
    b.s(91, 12, '^^');
    b.coins(96, 9, 4);
    b.on(102, 'K');
    b.on(111, 't');
    b.on(116, 's'); b.coins(116, 5, 1); b.s(116, 1, 'R');
    b.e(123, 'c', 7); b.e(126, 'c', 7);
    b.above(134, 4, '?W?'); b.on(137, 'q'); b.on(139, 'q');
    b.box(146, 8, 150, 8, '='); b.box(146, 9, 146, 10, '='); b.box(150, 9, 150, 10, '='); b.s(148, 10, 'R');
    b.on(153, 'h'); b.on(160, 'e'); b.on(162, 'e'); b.on(166, 'k');
    b.deco(190, 'palm'); b.on(196, 'G');
  } },

  '2-2': { name: 'Sunken Halls', style: 'halls', w: 200, build(b) {
    b.ground(0, 199); b.ceil(0, 176, 2);
    b.hole(54, 57); b.lava(90, 95); b.lava(130, 132); b.lava(136, 138);
    b.e(3, '@');
    b.s(9, 9, '?M?');
    b.e(16, 'b', 8); b.e(20, 'b', 9);
    b.box(24, 2, 32, 6, '#'); b.e(28, 'e');
    b.e(36, 'c', 2); b.e(42, 'c', 2); b.e(48, 'c', 2);
    b.coins(54, 9, 4);
    b.s(60, 9, 'B$B'); b.s(61, 5, 'R');
    b.e(66, 'k'); b.e(70, 'e'); b.e(72, 'e');
    b.s(78, 9, 'o');
    b.e(84, 'K');
    b.s(91, 10, 'm'); b.coins(91, 7, 3);
    b.box(100, 9, 103, 12, '='); b.e(101, 'h', 8);
    b.box(106, 7, 109, 12, '='); b.s(107, 3, 'R');
    b.e(114, 't'); b.e(118, 'b', 8);
    b.s(122, 9, 'BBBBB'); b.s(124, 5, 'W');
    b.box(133, 11, 135, 12, '=');
    b.e(144, 'c', 2); b.e(150, 'q'); b.e(153, 'q');
    b.box(158, 2, 166, 4, '#'); b.s(160, 9, 'BBBBB'); b.s(162, 5, 'R');
    b.ramp(172, 4, 1);
    b.e(186, 'G');
  } },

  '2-3': { name: 'Waterfall Cliffs', style: 'ruins', w: 200, build(b) {
    b.ground(0, 199);
    b.ground(12, 18, 11); b.ground(19, 25, 9); b.ground(30, 36, 9); b.ground(37, 45, 11);
    b.ground(88, 92, 10); b.ground(96, 100, 8); b.ground(104, 108, 10);
    b.hole(26, 29); b.hole(68, 71); b.hole(93, 95); b.hole(101, 103); b.hole(142, 146); b.hole(152, 160);
    b.e(3, '@');
    b.e(22, 'h', 8); b.e(33, 'k', 8);
    b.s(26, 5, '?M?');
    b.e(41, 't', 10);
    b.s(48, 12, '^^^'); b.s(53, 12, '^^^');
    b.e(58, 's'); b.s(60, 4, '------'); b.coins(60, 3, 5); b.s(65, 3, 'R');
    b.coins(68, 9, 4);
    b.e(76, 'e'); b.e(78, 'e'); b.e(80, 'e');
    b.e(84, 'K');
    b.s(98, 4, 'R'); b.e(97, 't', 7);
    b.e(112, 'h'); b.e(116, 'h'); b.e(120, 'k');
    b.s(124, 9, 'BBWBB');
    b.e(130, 'c', 3); b.e(136, 'c', 3);
    b.s(143, 9, '---'); b.coins(143, 8, 3);
    b.s(153, 10, 'n'); b.s(157, 9, 'n'); b.s(156, 5, 'R');
    b.e(164, 'q'); b.e(167, 'q');
    b.ramp(172, 4, 1); b.ground(176, 177, 9);
    b.e(188, 'G');
  } },

  '2-4': { name: 'Skyward Ruins', style: 'ruins', w: 200, build(b) {
    b.ground(0, 10); b.ground(186, 199);
    b.e(3, '@');
    b.s(13, 10, '---');
    b.s(18, 9, 'm');
    b.s(27, 10, '----'); b.s(28, 6, '?M?'); b.e(28, 'e', 9);
    b.s(34, 8, 'v');
    b.s(40, 7, '----'); b.s(42, 3, 'R'); b.e(41, 'h', 6);
    b.s(46, 9, 'n'); b.s(50, 9, 'n'); b.s(54, 9, 'n');
    b.s(59, 10, '-----'); b.e(62, 'K', 9);
    b.s(66, 9, 'm'); b.s(76, 8, 'm'); b.coins(75, 6, 3);
    b.s(84, 10, '----'); b.e(86, 'k', 9);
    b.e(90, 'b', 7); b.e(96, 'b', 6);
    b.s(91, 9, 'v');
    b.s(97, 5, '----'); b.s(98, 2, 'R');
    b.s(102, 9, '---');
    b.s(107, 10, 'n'); b.s(111, 9, 'n'); b.s(115, 8, 'n');
    b.s(119, 9, '---');
    b.s(123, 11, '-----'); b.e(125, 's', 10); b.coins(125, 5, 1); b.s(125, 1, 'R');
    b.s(130, 9, 'm');
    b.s(140, 8, '----'); b.e(142, 't', 7);
    b.s(146, 9, 'v');
    b.s(152, 6, '-----'); b.s(153, 2, '?W?');
    b.s(160, 9, 'n'); b.s(164, 10, 'n'); b.s(168, 9, 'n');
    b.s(172, 10, '---'); b.s(177, 9, '---'); b.s(182, 10, '---');
    b.e(192, 'G');
  } },

  '2-S': { name: 'Forgotten Vault', style: 'halls', w: 170, secret: true, build(b) {
    b.ground(0, 169); b.ceil(0, 169, 2);
    b.lava(38, 46); b.lava(68, 79); b.lava(118, 121);
    b.e(3, '@');
    b.coins(8, 11, 8); b.s(10, 8, '$$');
    b.e(16, 'c', 2); b.e(21, 'c', 2); b.e(26, 'c', 2); b.coins(16, 11, 12);
    b.s(32, 9, 'BBBBB'); b.s(34, 5, 'R');
    b.s(39, 10, 'm'); b.coins(40, 7, 5);
    b.s(50, 8, 'o'); b.s(56, 10, 'o');
    b.e(53, 'k'); b.e(60, 'e'); b.e(62, 'e');
    b.e(64, 'K');
    b.box(70, 10, 71, 10, '='); b.box(74, 9, 75, 9, '='); b.s(74, 5, 'R');
    b.e(84, 'c', 2); b.e(90, 'c', 2);
    b.s(95, 9, '$$$');
    b.e(100, 't'); b.e(104, 'h'); b.e(108, 'h');
    b.coins(111, 10, 1); b.s(111, 9, 'N'); b.coins(112, 7, 1); b.coins(113, 5, 1);
    b.ground(114, 115, 6); b.s(114, 2, 'R');
    b.e(126, 'c', 2);
    b.s(132, 9, '?M?');
    b.e(138, 'q'); b.e(141, 'q');
    b.coins(145, 11, 8);
    b.e(160, 'G');
  } },

  '2-C': { name: "Wyvern's Roost", style: 'halls', w: 160, arena: 120, boss: 1, build(b) {
    b.ground(0, 159, 13, '#'); b.ceil(0, 159, 2, '#');
    b.lava(14, 17); b.lava(33, 40); b.lava(86, 97);
    b.e(3, '@');
    b.s(8, 9, 'M');
    b.box(15, 10, 15, 10, '=');
    b.s(22, 9, 'o'); b.s(28, 9, 'o'); b.e(25, 'e');
    b.s(34, 10, 'm'); b.s(36, 6, 'R');
    b.e(46, 'c', 2); b.e(51, 'c', 2); b.e(56, 'c', 2);
    b.e(60, 'K');
    b.box(64, 2, 82, 8, '#'); b.box(68, 7, 69, 8, '.'); b.s(68, 7, 'R');
    b.e(76, 'e'); b.e(79, 'e');
    b.s(87, 9, 'n'); b.s(91, 9, 'n'); b.s(95, 9, 'n'); b.s(92, 5, 'R');
    b.e(102, 't'); b.e(106, 'k');
    b.s(110, 9, 'o');
    b.s(114, 9, 'M');
    b.e(140, 'Z', 12);
  } },

  /* ───────────── WORLD 3: FROSTPEAK ───────────── */
  '3-1': { name: 'Castle Approach', style: 'castle', w: 210, build(b) {
    b.terrain(0, 12, 'f10 u2 f6 d3 f6 i8 u3 f4 d2 f4 d1 f6 g3 f5 u4 f6 d4 i6 f4 g4 f6 u2 f8 d2 i8 f6 u3 f6 d1 f4 d2 f10').fillTo(209);
    b.e(3, '@');
    b.above(14, 4, '?M?');
    b.on(23, 'e'); b.on(30, 'k'); b.on(33, 'k');
    b.above(39, 4, 'B$B');
    b.island(51, 9, 3, 1); b.s(52, 8, 'R');
    b.on(60, 'h');
    b.on(70, 'q');
    b.on(80, 'e');
    b.on(84, 'K');
    b.e(93, 'b', 8);
    b.above(102, 4, '?W?'); b.on(104, 'e');
    b.on(112, 'k'); b.on(115, 'e');
    b.on(128, 's'); b.coins(128, 5, 1); b.s(128, 1, 'R');
    b.on(135, 't');
    b.coins(143, 11, 1); b.s(143, 9, 'N'); b.s(143, 5, 'R');
    b.on(152, 'k'); b.on(156, 'q'); b.on(160, 'h'); b.on(170, 'e'); b.on(172, 'e');
    b.on(195, 'G');
  } },

  '3-2': { name: 'The Crypts', style: 'crypt', w: 200, build(b) {
    b.ground(0, 199); b.ceil(0, 175, 2);
    b.ground(14, 26, 13, 'I'); b.ground(126, 140, 13, 'I');
    b.hole(44, 47); b.lava(74, 83); b.hole(98, 99); b.hole(102, 103); b.hole(106, 109);
    b.e(3, '@');
    b.s(9, 9, '?M?');
    b.e(18, 'b', 8); b.e(23, 'b', 9);
    b.box(30, 2, 40, 6, '#'); b.e(34, 'e'); b.e(36, 'e');
    b.s(44, 9, '----'); b.coins(44, 8, 4);
    b.s(52, 9, 'BBB$BBB'); b.s(55, 5, 'R');
    b.e(58, 'c', 2); b.e(64, 'c', 2);
    b.e(70, 'K');
    b.s(75, 10, 'm'); b.s(79, 6, 'R');
    b.e(88, 'k'); b.e(91, 'k');
    b.box(96, 9, 97, 12, '='); b.box(100, 7, 101, 12, '='); b.box(104, 5, 105, 12, '='); b.s(105, 2, 'R');
    b.e(114, 'h'); b.e(118, 'h'); b.e(122, 'b', 8);
    b.e(130, 'k'); b.e(134, 'e'); b.e(137, 'e');
    b.s(144, 9, '?B?');
    b.e(150, 'c', 2); b.e(156, 'c', 2);
    b.ramp(164, 4, 1);
    b.e(185, 'G');
  } },

  '3-3': { name: 'Battlements', style: 'castle', w: 210, build(b) {
    b.ground(0, 10); b.ground(196, 209);
    b.e(3, '@');
    b.s(13, 10, '----');
    b.s(19, 8, '----'); b.e(21, 'e', 7);
    b.s(25, 9, 'm');
    b.s(34, 10, '-----'); b.s(35, 6, '?M?'); b.e(36, 'k', 9);
    b.s(42, 9, 'n'); b.s(46, 8, 'n'); b.s(50, 7, 'n');
    b.s(54, 6, '----'); b.s(55, 2, 'R');
    b.s(60, 9, 'v');
    b.s(65, 9, '----');
    b.s(71, 8, '----'); b.e(72, 'h', 7);
    b.e(80, 'b', 6); b.e(86, 'b', 5);
    b.s(77, 10, 'm');
    b.s(86, 9, '----'); b.e(88, 'K', 8);
    b.box(93, 8, 96, 8, '='); b.box(100, 6, 103, 6, '='); b.box(107, 8, 110, 8, '=');
    b.s(101, 2, 'R'); b.e(108, 'q', 7);
    b.s(115, 9, 'n'); b.s(119, 9, 'n'); b.s(123, 9, 'n'); b.s(127, 9, 'n');
    b.s(132, 10, '------'); b.e(135, 's', 9); b.coins(135, 5, 1); b.s(135, 1, 'R');
    b.s(140, 8, 'm');
    b.s(149, 9, 'v');
    b.s(154, 6, '-----'); b.s(155, 3, '?W?'); b.e(157, 'e', 5);
    b.s(161, 9, 'n'); b.s(165, 10, 'n'); b.s(169, 9, 'n');
    b.s(173, 8, '----');
    b.s(180, 9, 'm');
    b.s(189, 10, '----');
    b.e(202, 'G');
  } },

  '3-4': { name: 'Haunted Gallery', style: 'castle', w: 220, build(b) {
    b.ground(0, 219);
    b.ground(22, 36, 13, 'I'); b.ground(58, 62, 10); b.ground(66, 70, 10); b.ground(116, 130, 13, 'I');
    b.hole(55, 57); b.hole(63, 65); b.hole(139, 142);
    b.e(3, '@');
    b.s(10, 9, '?M?'); b.e(15, 'e'); b.e(17, 'e'); b.e(19, 'e');
    b.e(26, 'k'); b.e(30, 'k'); b.e(34, 'k');
    b.e(40, 'c', 3); b.e(45, 'c', 3); b.e(50, 'c', 3); b.s(47, 8, 'R');
    b.e(60, 'h', 9); b.e(68, 't', 9);
    b.s(76, 12, '^^^'); b.e(82, 'e'); b.s(85, 12, '^^^'); b.e(90, 'e');
    b.e(94, 'K');
    b.s(98, 9, 'BWB'); b.e(104, 'b', 8); b.e(108, 'b', 7); b.e(112, 'b', 8);
    b.e(120, 'q'); b.e(124, 'q'); b.e(127, 'k');
    b.ramp(134, 5, 1); b.ramp(143, 5, -1); b.s(140, 4, 'R');
    b.e(152, 'c', 3); b.e(157, 'c', 3); b.e(162, 'c', 3);
    b.s(168, 9, 'H');
    b.e(172, 'h'); b.e(175, 'h'); b.e(178, 'k');
    b.e(184, 's'); b.coins(184, 6, 1); b.s(184, 1, 'R');
    b.ramp(192, 6, 1); b.ground(198, 199, 7);
    b.e(210, 'G');
  } },

  '3-S': { name: 'Moonlit Spire', style: 'castle', w: 200, secret: true, build(b) {
    b.ground(0, 10); b.ground(186, 199);
    b.e(3, '@');
    b.s(12, 10, 'n'); b.s(16, 9, 'n'); b.s(20, 8, 'n'); b.coins(12, 8, 11);
    b.s(25, 8, '----'); b.s(26, 4, '$$');
    b.s(31, 9, 'm');
    b.s(41, 10, 'n'); b.s(45, 9, 'n'); b.s(49, 8, 'n'); b.s(53, 7, 'n');
    b.s(57, 6, '----'); b.s(58, 2, 'R');
    b.s(62, 9, 'v'); b.e(66, 'b', 6);
    b.s(68, 8, '----'); b.e(69, 'K', 7);
    b.s(74, 9, 'n'); b.s(78, 10, 'n'); b.s(82, 9, 'n'); b.s(86, 8, 'n');
    b.s(91, 8, 'm');
    b.s(101, 9, '----'); b.s(102, 5, '?S?');
    b.e(106, 'b', 7); b.e(110, 'b', 5); b.e(114, 'b', 8);
    b.s(107, 10, 'n'); b.s(111, 10, 'n'); b.s(115, 10, 'n');
    b.s(119, 9, '----'); b.s(121, 5, 'R');
    b.s(125, 8, 'v');
    b.s(130, 5, '-----'); b.coins(130, 4, 5);
    b.s(137, 9, 'n'); b.s(141, 9, 'n'); b.s(145, 9, 'n'); b.s(149, 9, 'n');
    b.s(154, 10, '-----'); b.e(156, 's', 9); b.coins(156, 5, 1); b.s(156, 1, 'R');
    b.s(162, 9, 'm');
    b.s(171, 8, 'n'); b.s(175, 9, 'n'); b.s(179, 10, 'n'); b.s(183, 11, '--');
    b.e(193, 'G');
  } },

  '3-C': { name: "Necromancer's Throne", style: 'crypt', w: 180, arena: 130, boss: 2, build(b) {
    b.ground(0, 179, 13, '#'); b.ceil(0, 179, 2, '#');
    b.lava(13, 18); b.lava(38, 45); b.lava(72, 85); b.lava(114, 117);
    b.e(3, '@');
    b.s(8, 9, 'M');
    b.box(15, 10, 16, 10, '=');
    b.s(22, 9, 'o'); b.e(26, 'c', 2); b.s(30, 9, 'o'); b.e(34, 'c', 2);
    b.s(39, 10, 'm'); b.s(42, 6, 'R');
    b.e(50, 'k'); b.e(53, 'k');
    b.s(58, 8, 'o'); b.s(64, 8, 'o');
    b.e(68, 'K');
    b.s(73, 9, 'n'); b.s(77, 9, 'n'); b.s(81, 9, 'n'); b.s(78, 5, 'R');
    b.box(90, 2, 110, 8, '#'); b.box(98, 7, 99, 8, '.'); b.s(98, 7, 'R');
    b.e(96, 'e'); b.e(102, 'e'); b.e(106, 'q');
    b.box(115, 10, 116, 10, '=');
    b.s(122, 9, 'W'); b.s(125, 9, 'M');
    b.e(154, 'Z', 12);
  } },
};

/* Overworld maps. Node coordinates are in a 400x200 map space. */
const WORLDS = [
  { name: 'Enchanted Forest', scene: 'scene_forest',
    nodes: [
      { id: 'w1s', type: 'start', x: 30, y: 160 }, { id: '1-1', type: 'level', x: 85, y: 160 }, { id: '1-2', type: 'level', x: 140, y: 160 },
      { id: 'w1h', type: 'shop', x: 210, y: 160 }, { id: '1-3', type: 'level', x: 140, y: 100 }, { id: '1-4', type: 'level', x: 210, y: 100 },
      { id: '1-S', type: 'secret', x: 210, y: 45, need: 8 }, { id: '1-C', type: 'castle', x: 290, y: 100 }, { id: 'w1n', type: 'next', x: 360, y: 100 }],
    edges: [['w1s', '1-1'], ['1-1', '1-2'], ['1-2', 'w1h'], ['1-2', '1-3'], ['1-3', '1-4'], ['1-4', '1-S'], ['1-4', '1-C'], ['1-C', 'w1n']] },
  { name: 'Ruined Kingdom', scene: 'scene_ruins',
    nodes: [
      { id: 'w2s', type: 'start', x: 30, y: 60 }, { id: '2-1', type: 'level', x: 90, y: 60 }, { id: 'w2h', type: 'shop', x: 90, y: 125 },
      { id: '2-2', type: 'level', x: 160, y: 60 }, { id: '2-3', type: 'level', x: 160, y: 125 }, { id: '2-4', type: 'level', x: 235, y: 125 },
      { id: '2-S', type: 'secret', x: 235, y: 175, need: 24 }, { id: '2-C', type: 'castle', x: 310, y: 125 }, { id: 'w2n', type: 'next', x: 370, y: 125 }],
    edges: [['w2s', '2-1'], ['2-1', 'w2h'], ['2-1', '2-2'], ['2-2', '2-3'], ['2-3', '2-4'], ['2-4', '2-S'], ['2-4', '2-C'], ['2-C', 'w2n']] },
  { name: 'Dread Castle', scene: 'kit_castle_far',
    nodes: [
      { id: 'w3s', type: 'start', x: 30, y: 170 }, { id: '3-1', type: 'level', x: 85, y: 170 }, { id: '3-2', type: 'level', x: 85, y: 105 },
      { id: '3-3', type: 'level', x: 160, y: 105 }, { id: 'w3h', type: 'shop', x: 160, y: 170 }, { id: '3-4', type: 'level', x: 235, y: 105 },
      { id: '3-S', type: 'secret', x: 235, y: 45, need: 40 }, { id: '3-C', type: 'castle', x: 320, y: 105 }, { id: 'w3n', type: 'next', x: 375, y: 150 }],
    edges: [['w3s', '3-1'], ['3-1', '3-2'], ['3-2', '3-3'], ['3-3', 'w3h'], ['3-3', '3-4'], ['3-4', '3-S'], ['3-4', '3-C'], ['3-C', 'w3n']] },
];


/* ───────────── LEVEL GENERATOR (worlds 4-10) ─────────────
   Levels are assembled from hand-tuned sections with a fixed seed, so each level is always the same.
   Every generated level is checked with the reachability tester (tools) before shipping. */
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function genLevel(b, o) {
  const R = rng(o.seed), pick = a => a[Math.floor(R() * a.length)], ri = (a, z) => a + Math.floor(R() * (z - a + 1));
  const W = b.w, foes = o.foes || 'eeqkh', runes = [];
  let x = 0, t = 13;
  const flat = (n, ch) => { for (let i = 0; i < n; i++, x++) { b.ground(x, x, t); if (ch) b.set(x, t, ch); } };
  const foe = (xx) => { const c = pick(foes); if (c === 'b') b.e(xx, 'b', t - ri(3, 5)); else b.e(xx, c, t - 1); };
  flat(9); b.e(3, '@', t - 1); if (o.intro) o.intro(b, t);
  const secs = o.sections; let si = 0, checkpoint = false;
  while (x < W - 30) {
    const sec = secs[(si++ * 7 + ri(0, secs.length - 1)) % secs.length], x0 = x;
    if (!checkpoint && x > W * 0.45) { flat(3); b.e(x - 2, 'K', t - 1); checkpoint = true; }
    switch (sec) {
      case 'run': { const n = ri(8, 12); flat(n); foe(x0 + ri(3, n - 2)); if (R() < 0.6) b.coins(x0 + 2, t - 3, ri(3, 5)); if (R() < 0.5 && t - 4 >= 3) b.s(x0 + ri(2, n - 5), t - 4, pick(['?B?', 'B?B', '?M?', 'B$B', '??'])); break; }
      case 'hill': { const h = ri(1, 2); b.terrain(x, t, `u${h} f${ri(4, 6)} d${h}`); x = b.end.x; flat(2); foe(x0 + h + 2); b.coins(x0 + h + 1, t - h - 3, 3); break; }
      case 'gap': { flat(2); const g = ri(2, 3); x += g; flat(3); b.coins(x0 + 2, t - 3, g); if (R() < 0.4) b.e(x - 1, pick(foes.replace('b', '') || 'e'), t - 1); break; }
      case 'pool': { flat(2); const n = ri(2, 3); for (let i = 0; i < n; i++, x++) { b.ground(x, x, t + 1); b.set(x, t, '.'); for (let y = t; y < 15; y++) b.set(x, y, 'w'); } flat(1); for (let i = 0; i < n; i++, x++) { for (let y = t; y < 15; y++) b.set(x, y, 'w'); } flat(3); b.coins(x0 + 3, t - 3, n * 2); break; }
      case 'islands': { flat(2); const ix = x; x += 10; const h1 = t - ri(1, 2), h2 = t - ri(2, 3);
        b.island(ix + 2, h1, 2); b.island(ix + 6, h2, 2); b.coins(ix + 2, h1 - 1, 2);
        if (h2 - 3 >= 1) runes.push([ix + 6, h2 - 3]); flat(3); break; }
      case 'step': { flat(2); if (t > 9) { b.terrain(x, t, 'U2'); t -= 2; } flat(ri(4, 7)); foe(x - 3); break; }
      case 'drop': { flat(2); if (t < 13) { t += 2; } flat(ri(4, 6)); break; }
      case 'spikes': { flat(3); for (let i = 0; i < 2; i++) b.set(x - 2 + i, t - 1, '^'); flat(4); break; }
      case 'spring': { flat(3); b.e(x - 2, 's', t - 1); runes.push([x - 2, Math.max(1, t - 9)]); b.coins(x - 2, t - 6, 1); flat(3); break; }
      case 'blocks': { flat(10); if (t - 4 >= 3) { b.s(x0 + 3, t - 4, pick(['?M?', 'BWB', '?$?', 'B?B?'])); runes.push([x0 + 4, Math.max(1, t - 8)]); } foe(x0 + 8); break; }
      case 'ice': { for (let i = 0, n = ri(8, 12); i < n; i++, x++) { b.ground(x, x, t); b.set(x, t, 'I'); } foe(x - 3); break; }
      case 'falling': { flat(2); const ix = x; x += 9; for (const dx of [1, 4, 7]) b.s(ix + dx, t - 1, 'n'); b.coins(ix + 1, t - 3, 7); flat(3); break; }
      case 'crusher': { flat(9); b.e(x0 + 4, 'c', Math.max(1, t - 9)); break; }
      case 'firebar': { flat(8); b.set(x0 + 4, t - 3, 'o'); break; }
      case 'bats': { flat(10); b.e(x0 + 4, 'b', t - 4); b.e(x0 + 8, 'b', t - 5); break; }
    }
  }
  flat(W - x); b.e(W - 7, 'G', t - 1);
  // three runes, spread out (fall back to sky spots over flat ground)
  const sorted = runes.sort((a, c) => a[0] - c[0]), chosen = [];
  for (const r of sorted) if (!chosen.length || r[0] - chosen[chosen.length - 1][0] > W / 6) chosen.push(r);
  while (chosen.length < 3) { const rx = Math.floor(W * (0.2 + chosen.length * 0.27)); chosen.push([rx, Math.max(1, b.surf(rx) - 4)]); chosen.sort((a, c) => a[0] - c[0]); }
  for (const [rx, ry] of chosen.slice(0, 3)) b.set(rx, ry, 'R');
  if (o.ceiling) b.ceil(0, W - 1, 2, '#');
  if (o.decos) for (const [dx, k] of o.decos) b.deco(dx, k);
}


/* ───────────── WORLD 4: FROZEN GLACIER ───────────── */
const GLACIER_DECO = [[14, 'icelantern'], [60, 'icecrystal'], [110, 'snowbanner'], [150, 'icecrystal']];
Object.assign(LEVELS, {
  '4-1': { name: 'Frostbitten Trail', style: 'glacier', w: 200, build(b) { genLevel(b, { seed: 4101, foes: 'eehhk', decos: GLACIER_DECO, sections: ['run', 'hill', 'gap', 'ice', 'islands', 'spikes', 'blocks', 'spring', 'run', 'falling', 'hill', 'gap'] }); } },
  '4-2': { name: 'Icicle Caverns', style: 'glacierdeep', w: 200, build(b) { genLevel(b, { seed: 4207, foes: 'eebkq', ceiling: true, sections: ['run', 'bats', 'crusher', 'ice', 'pool', 'islands', 'step', 'drop', 'blocks', 'spring', 'run'] }); } },
  '4-3': { name: 'Shattered Bridges', style: 'glacier', w: 200, build(b) { genLevel(b, { seed: 4311, foes: 'ehhqt', decos: GLACIER_DECO, sections: ['islands', 'falling', 'gap', 'islands', 'firebar', 'spring', 'ice', 'run', 'gap', 'blocks'] }); } },
  '4-4': { name: 'Avalanche Pass', style: 'glacier', w: 210, build(b) { genLevel(b, { seed: 4419, foes: 'ekkqh', decos: GLACIER_DECO, sections: ['hill', 'step', 'run', 'spikes', 'drop', 'crusher', 'islands', 'ice', 'blocks', 'spring', 'falling'] }); } },
  '4-S': { name: 'Crystal Hollow', style: 'glacierdeep', w: 180, secret: true, build(b) { genLevel(b, { seed: 4503, foes: 'bbh', ceiling: true, sections: ['blocks', 'islands', 'spring', 'falling', 'bats', 'ice', 'blocks', 'islands'] }); for (let x = 12; x < 160; x += 9) for (let i = 0; i < 3; i++) if (b.get(x + i, 8) === '.' && b.get(x + i, 9) === '.') b.set(x + i, 8, 'C'); } },
  '4-C': { name: 'Colossus Gate', style: 'glacierdeep', w: 150, arena: 116, boss: 3, build(b) {
    b.ground(0, 149, 13, '#'); b.ceil(0, 149, 2, '#');
    b.e(3, '@');
    for (let x = 8; x < 30; x++) b.set(x, 13, 'I');
    b.s(12, 9, 'M');
    b.lava(32, 35); b.island(33, 10, 2); b.s(34, 6, 'R');
    b.s(42, 9, 'o'); b.e(46, 'h');
    b.lava(52, 56); b.s(53, 11, 'n'); b.s(56, 11, 'n');
    b.e(62, 'K');
    b.box(68, 10, 72, 12, '#'); b.s(70, 6, 'o'); b.e(76, 'k');
    b.lava(82, 86); b.island(84, 10, 1); b.s(84, 7, 'R');
    b.e(92, 'h'); b.e(96, 'e');
    b.box(100, 2, 110, 7, '#'); b.box(104, 6, 106, 7, '.'); b.s(105, 7, 'R');
    b.s(108, 9, 'W');
    // the arena: icy ledges on each side and a high crystal shelf in the middle
    b.s(120, 9, '-----'); b.s(141, 9, '-----'); b.s(129, 6, '------');
    b.e(140, 'Z', 12);
  } },
});
WORLDS.push({ name: 'Frozen Glacier', scene: 'scene_glacier',
  nodes: [
    { id: 'w4s', type: 'start', x: 30, y: 165 }, { id: '4-1', type: 'level', x: 85, y: 165 }, { id: '4-2', type: 'level', x: 140, y: 120 },
    { id: 'w4h', type: 'shop', x: 140, y: 175 }, { id: '4-3', type: 'level', x: 205, y: 120 }, { id: '4-4', type: 'level', x: 265, y: 85 },
    { id: '4-S', type: 'secret', x: 205, y: 50, need: 56 }, { id: '4-C', type: 'castle', x: 330, y: 85 }],
  edges: [['w4s', '4-1'], ['4-1', '4-2'], ['4-2', 'w4h'], ['4-2', '4-3'], ['4-3', '4-4'], ['4-3', '4-S'], ['4-4', '4-C']] });

const BOSSES = [
  { name: 'The Warlord', hp: 10 },
  { name: 'Ancient Wyvern', hp: 14 },
  { name: 'The Necromancer', hp: 16 },
  { name: 'The Frost Colossus', hp: 18 },
];

const UPGRADES = [
  { id: 'hearts', name: 'Heart Vessel', icon: '❤️', desc: '+1 maximum heart.', costs: [80, 200] },
  { id: 'blade', name: 'Sharpened Blade', icon: '🗡️', desc: 'Your sword deals double damage.', costs: [250] },
  { id: 'dash', name: 'Swift Dash', icon: '💨', desc: 'Dash again much sooner.', costs: [150] },
  { id: 'boots', name: 'Spring Boots', icon: '👢', desc: 'Jump higher.', costs: [60, 160] },
  { id: 'magnet', name: 'Coin Magnet', icon: '🧲', desc: 'Pull in nearby coins.', costs: [50, 120, 240] },
  { id: 'wind', name: 'Wind Boots', icon: '🌀', desc: 'Jump again in mid-air.', costs: [300] },
  { id: 'scarf', name: 'Iron Pauldron', icon: '🛡️', desc: 'Blocks the first hit in every level.', costs: [350] },
  { id: 'acorn', name: 'Phoenix Feather', icon: '🔥', desc: 'Rise again once per level when you fall to 0 hearts.', costs: [400] },
];

const SHOP_ITEMS = [
  { id: 'heart', name: 'Health Potion', icon: 'potred', desc: 'Start your next level with +1 bonus heart.', cost: 30 },
  { id: 'flower', name: 'Arcane Elixir', icon: 'potblue', desc: 'Your sword fires magic slashes. Drink more to power it up (up to III); a hit takes it away.', cost: 45 },
  { id: 'feather', name: 'Wind Elixir', icon: 'potgreen', desc: 'An extra mid-air jump, and hold jump to glide on your cape.', cost: 70 },
  { id: 'star', name: 'Emerald Ward', icon: 'gemgreen', desc: 'Start a level invincible.', cost: 90 },
  { id: 'life', name: 'Heartstone', icon: 'gemred', desc: '+1 life right now.', cost: 100 },
];

/* Blade Arts: permanent sword styles. Buy once, then equip one at a time. */
const BLADE_ARTS = [
  { id: 'steel', name: 'Steel', col: '#eef3ff', desc: 'Doran\'s trusty blade.', cost: 0 },
  { id: 'fire', name: 'Ember Edge', col: '#ff8a2a', desc: 'Fire blade: hits set foes ablaze for 1 extra damage.', cost: 120 },
  { id: 'ice', name: 'Frost Fang', col: '#7fdcff', desc: 'Ice blade: hits freeze foes solid; frozen foes can\'t hurt you.', cost: 120 },
  { id: 'wind', name: 'Gale Cutter', col: '#4fe08a', desc: 'Wind blade: hits blast foes far back, and magic slashes fly faster and farther.', cost: 140 },
  { id: 'stone', name: 'Stonebreaker', col: '#c9a46c', desc: 'Stone blade: smashes straight through knights\' shields.', cost: 160 },
];

if (typeof module !== 'undefined') module.exports = { LB, LEVELS, WORLDS, BOSSES, UPGRADES, SHOP_ITEMS, BLADE_ARTS, ROWS, ENT_CHARS };
