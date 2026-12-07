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

const ROWS = 15;
const ENT_CHARS = '@eqkbhtcomvnsKGZR';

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
  ceil(x0, x1, rows = 2, ch = '#') { for (let x = x0; x <= x1; x++) for (let y = 0; y < rows; y++) this.set(x, y, ch); return this; }
  tree(x, y, wid) { for (let i = 0; i < wid; i++) this.set(x + i, y, '-'); const cx = x + (wid >> 1); for (let yy = y + 1; yy < ROWS; yy++) if (this.get(cx, yy) === '.') this.set(cx, yy, 'T'); return this; }
}

const LEVELS = {
  /* ───────────── WORLD 1: MEADOWMERE ───────────── */
  '1-1': { name: 'Greenhollow Path', theme: 'grass', w: 190, build(b) {
    b.ground(0, 189);
    b.hole(44, 46); b.hole(68, 70); b.hole(111, 114);
    b.e(3, '@');
    b.s(12, 9, '?');
    b.s(16, 9, 'B?BMB'); b.s(18, 5, '?');
    b.e(22, 'e');
    b.box(27, 11, 28, 12, '=');
    b.e(31, 'e');
    b.box(35, 10, 36, 12, '=');
    b.e(39, 'e'); b.e(41, 'e');
    b.coins(43, 9, 5);
    b.s(50, 9, 'BBB?BBB'); b.s(53, 5, 'R');
    b.e(57, 'k');
    b.s(61, 9, 'W');
    b.stairs(64, 4, 1); b.stairs(71, 4, -1);
    b.coins(68, 7, 3);
    b.e(80, 'e'); b.e(82, 'e');
    b.s(86, 9, 'B$B');
    b.s(92, 8, '-----'); b.coins(92, 7, 5);
    b.s(98, 5, '-----'); b.s(100, 4, 'R');
    b.e(103, 'q');
    b.e(106, 'K');
    b.s(108, 9, '?'); b.coins(111, 8, 4);
    b.e(118, 'h');
    b.s(121, 9, 'BBSBBB');
    b.e(125, 'e'); b.e(127, 'e');
    b.s(131, 9, 'H');
    b.e(134, 's'); b.coins(134, 5, 1); b.coins(134, 7, 1); b.s(134, 2, 'R');
    b.e(140, 'k');
    b.s(146, 9, '?B?B?');
    b.e(150, 'e'); b.e(152, 'e');
    b.stairs(158, 6, 1); b.box(164, 7, 165, 12, '=');
    b.coins(167, 9, 3);
    b.e(176, 'G');
  } },

  '1-2': { name: 'Mosscave Tunnels', theme: 'cave', w: 200, build(b) {
    b.ground(0, 199); b.ceil(8, 182, 2);
    b.hole(34, 36); b.hole(70, 80); b.hole(110, 111); b.hole(114, 115);
    b.e(3, '@');
    b.s(10, 9, '?M?');
    b.e(16, 'e'); b.e(18, 'e');
    b.box(22, 10, 23, 12, '=');
    b.s(24, 8, 'BBBBBBBB'); b.coins(25, 6, 6); b.e(28, 'k', 7);
    b.coins(34, 10, 3);
    b.e(40, 'e'); b.e(42, 'e');
    b.s(46, 9, 'B?B'); b.s(47, 5, 'R');
    b.box(52, 2, 60, 6, '#'); b.e(56, 'b', 9);
    b.s(64, 10, '----'); b.e(66, 'h');
    b.s(72, 10, '---'); b.coins(72, 9, 3);
    b.s(77, 8, '---'); b.coins(77, 7, 3);
    b.e(84, 'K');
    b.s(88, 9, 'BBBB$BBBBB'); b.s(90, 5, 'BBBB'); b.s(91, 4, 'R');
    b.e(95, 'e'); b.e(100, 'k'); b.e(104, 'e');
    b.box(108, 9, 109, 12, '='); b.box(112, 7, 113, 12, '='); b.box(116, 9, 117, 12, '=');
    b.coins(112, 5, 2);
    b.s(124, 9, '?W?');
    b.e(130, 'b', 8); b.e(136, 'b', 7);
    b.e(142, 'q'); b.e(145, 'q');
    b.box(150, 5, 154, 7, 'B'); b.s(152, 6, 'R');
    b.e(158, 'e'); b.e(160, 'e'); b.e(162, 'e');
    b.stairs(170, 4, 1); b.box(174, 9, 175, 12, '=');
    b.e(186, 'G');
  } },

  '1-3': { name: 'Treetop Hop', theme: 'sky', w: 190, build(b) {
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

  '1-4': { name: 'Bramble Run', theme: 'grass', w: 210, build(b) {
    b.ground(0, 209);
    b.hole(42, 45); b.hole(92, 93); b.hole(96, 97); b.hole(100, 103);
    b.e(3, '@');
    b.s(10, 9, '?B?');
    b.e(14, 'e'); b.e(16, 'e'); b.e(18, 'e');
    b.s(24, 12, '^^^');
    b.s(30, 9, 'BMB'); b.e(32, 'k');
    b.box(36, 9, 40, 12, '='); b.e(38, 'k', 8);
    b.coins(42, 8, 4);
    b.e(52, 'h'); b.e(56, 'h');
    b.e(60, 's'); b.s(62, 4, '------'); b.coins(62, 3, 5); b.s(67, 3, 'R');
    b.e(72, 'e'); b.e(74, 'e');
    b.s(78, 12, '^^'); b.s(82, 12, '^^');
    b.e(87, 'K');
    b.box(90, 11, 91, 12, '='); b.box(94, 9, 95, 12, '='); b.box(98, 7, 99, 12, '=');
    b.s(101, 9, 'R');
    b.e(108, 'q'); b.e(111, 'q');
    b.s(116, 9, 'B$BB?B'); b.e(118, 'k');
    b.s(124, 10, '--'); b.s(128, 8, '--'); b.s(132, 6, '--'); b.s(136, 4, '---'); b.coins(136, 3, 3);
    b.e(140, 'h'); b.e(144, 'e'); b.e(146, 'e'); b.e(149, 'k');
    b.s(153, 12, '^^^');
    b.s(160, 9, '?W?');
    b.e(166, 'b', 9); b.e(172, 'b', 8);
    b.e(178, 'e'); b.e(180, 'e');
    b.e(184, 's'); b.coins(184, 6, 1); b.s(184, 1, 'R');
    b.stairs(189, 5, 1); b.box(194, 8, 195, 12, '=');
    b.e(202, 'G');
  } },

  '1-S': { name: 'Glimmer Grotto', theme: 'cave', w: 170, secret: true, build(b) {
    b.ground(0, 169); b.ceil(0, 169, 2);
    b.hole(22, 40); b.hole(104, 112);
    b.e(3, '@');
    b.coins(8, 10, 6); b.coins(8, 9, 6);
    b.s(16, 9, '$$$');
    b.box(25, 10, 26, 12, '='); b.box(29, 10, 30, 12, '='); b.box(33, 10, 34, 12, '='); b.box(37, 10, 38, 12, '=');
    b.coins(25, 8, 2); b.coins(33, 8, 2); b.coins(37, 8, 2); b.s(29, 6, 'R');
    b.e(45, 'e'); b.e(47, 'e');
    b.s(50, 9, '$B$B$');
    b.e(58, 'K');
    b.s(62, 12, '^^^^^^^^^');
    b.s(63, 9, '--'); b.s(67, 8, '--'); b.coins(66, 5, 4); b.s(68, 4, 'R');
    b.e(76, 'b', 8); b.e(82, 'b', 7); b.e(88, 'b', 9);
    b.s(92, 9, 'BBBBBBBB'); b.s(93, 5, '$$$$');
    b.s(105, 10, 'm'); b.coins(105, 7, 6);
    b.e(116, 'k'); b.e(118, 'k');
    b.coins(124, 11, 1); b.s(124, 9, 'N'); b.s(127, 6, 'N'); b.s(130, 3, 'R');
    b.coins(132, 10, 10);
    b.e(138, 'q'); b.e(142, 'q');
    b.s(146, 9, 'H');
    b.stairs(150, 4, 1);
    b.e(162, 'G');
  } },

  '1-C': { name: "Grubble's Keep", theme: 'castle', w: 150, arena: 120, boss: 0, build(b) {
    b.ground(0, 149, 13, '='); b.ceil(0, 149, 2, '=');
    b.lava(16, 19); b.lava(32, 36); b.lava(66, 71); b.lava(104, 108);
    b.e(3, '@');
    b.s(10, 9, 'M');
    b.box(22, 10, 24, 12, '=');
    b.s(28, 9, 'o');
    b.box(34, 10, 34, 10, '='); b.s(34, 6, 'R');
    b.e(42, 'c', 3); b.e(48, 'c', 3);
    b.s(54, 9, 'o');
    b.e(58, 'k');
    b.e(62, 'K');
    b.s(68, 10, 'm'); b.s(69, 6, 'R');
    b.box(76, 10, 80, 12, '='); b.s(78, 6, 'o');
    b.box(84, 2, 100, 7, '='); b.box(95, 6, 97, 7, '.'); b.s(96, 7, 'R');
    b.e(90, 'e'); b.e(93, 'e');
    b.box(105, 10, 106, 10, '=');
    b.s(112, 9, 'o');
    b.s(124, 9, 'M');
    b.e(138, 'Z', 12);
  } },

  /* ───────────── WORLD 2: SUNSCORCH DUNES ───────────── */
  '2-1': { name: 'Dune Dash', theme: 'desert', w: 210, build(b) {
    b.ground(0, 209);
    b.ground(14, 20, 11); b.ground(38, 46, 10); b.ground(56, 58, 9); b.ground(59, 61, 7);
    b.ground(100, 104, 11); b.ground(109, 113, 11); b.ground(118, 122, 11); b.ground(156, 170, 10);
    b.hole(32, 35); b.hole(62, 66); b.hole(105, 108); b.hole(114, 117);
    b.e(3, '@');
    b.e(18, 't', 10);
    b.s(24, 9, '?M?');
    b.e(28, 'h');
    b.e(42, 'k', 9); b.s(40, 6, '?B?'); b.s(41, 2, 'R');
    b.e(50, 'e'); b.e(52, 'e');
    b.coins(62, 6, 5);
    b.e(70, 't'); b.e(76, 'h'); b.e(79, 'h');
    b.s(84, 9, 'BW B');
    b.e(90, 'c', 3);
    b.e(96, 'K');
    b.coins(105, 8, 4); b.s(115, 7, 'R');
    b.e(126, 't'); b.e(130, 'k'); b.e(134, 'e'); b.e(136, 'e');
    b.s(140, 9, '?$?');
    b.e(146, 'c', 3); b.e(150, 'c', 3);
    b.e(160, 't', 9); b.e(166, 't', 9);
    b.coins(175, 11, 1); b.s(175, 8, 'N'); b.s(176, 4, 'R');
    b.stairs(182, 5, 1); b.box(187, 8, 188, 12, '=');
    b.e(198, 'G');
  } },

  '2-2': { name: 'Sunken Ruins', theme: 'ruins', w: 200, build(b) {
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
    b.stairs(172, 4, 1);
    b.e(186, 'G');
  } },

  '2-3': { name: 'Cactus Cliffs', theme: 'desert', w: 200, build(b) {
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
    b.stairs(172, 4, 1); b.box(176, 9, 177, 12, '=');
    b.e(188, 'G');
  } },

  '2-4': { name: 'Mirage Mesa', theme: 'dusk', w: 200, build(b) {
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

  '2-S': { name: "Pharaoh's Vault", theme: 'ruins', w: 170, secret: true, build(b) {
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
    b.box(114, 6, 115, 12, '='); b.s(114, 2, 'R');
    b.e(126, 'c', 2);
    b.s(132, 9, '?M?');
    b.e(138, 'q'); b.e(141, 'q');
    b.coins(145, 11, 8);
    b.e(160, 'G');
  } },

  '2-C': { name: 'Cindertusk Fort', theme: 'castle', w: 160, arena: 120, boss: 1, build(b) {
    b.ground(0, 159, 13, '='); b.ceil(0, 159, 2, '=');
    b.lava(14, 17); b.lava(33, 40); b.lava(86, 97);
    b.e(3, '@');
    b.s(8, 9, 'M');
    b.box(15, 10, 15, 10, '=');
    b.s(22, 9, 'o'); b.s(28, 9, 'o'); b.e(25, 'e');
    b.s(34, 10, 'm'); b.s(36, 6, 'R');
    b.e(46, 'c', 2); b.e(51, 'c', 2); b.e(56, 'c', 2);
    b.e(60, 'K');
    b.box(64, 2, 82, 8, '='); b.box(68, 7, 69, 8, '.'); b.s(68, 7, 'R');
    b.e(76, 'e'); b.e(79, 'e');
    b.s(87, 9, 'n'); b.s(91, 9, 'n'); b.s(95, 9, 'n'); b.s(92, 5, 'R');
    b.e(102, 't'); b.e(106, 'k');
    b.s(110, 9, 'o');
    b.s(114, 9, 'M');
    b.e(140, 'Z', 12);
  } },

  /* ───────────── WORLD 3: FROSTPEAK ───────────── */
  '3-1': { name: 'Snowdrift Slope', theme: 'snow', w: 210, build(b) {
    b.ground(0, 209);
    b.ground(16, 30, 13, 'I'); b.ground(38, 44, 11); b.ground(50, 60, 13, 'I'); b.ground(94, 110, 13, 'I');
    b.hole(34, 37); b.hole(72, 75); b.hole(114, 117);
    b.e(3, '@');
    b.s(10, 9, '?M?');
    b.e(20, 'e'); b.e(24, 'e'); b.e(28, 'k');
    b.s(22, 9, 'BBB');
    b.e(41, 'h', 10);
    b.s(46, 9, 'B$B'); b.s(47, 5, 'R');
    b.e(54, 'k'); b.e(57, 'k');
    b.e(64, 'K');
    b.stairs(68, 4, 1); b.stairs(76, 4, -1); b.s(73, 6, 'R');
    b.e(84, 'b', 8); b.e(90, 'b', 7);
    b.s(98, 9, '?W?'); b.e(102, 'e'); b.e(104, 'e'); b.e(106, 'e');
    b.s(115, 9, '--');
    b.e(122, 'h'); b.e(126, 'h');
    b.s(130, 12, '^^^'); b.s(136, 12, '^^^');
    b.e(142, 'q');
    b.coins(150, 11, 1); b.s(150, 9, 'N'); b.s(150, 5, 'R');
    b.e(156, 'k'); b.e(160, 'q');
    b.stairs(168, 5, 1); b.box(173, 8, 174, 12, '=');
    b.e(190, 'G');
  } },

  '3-2': { name: 'Crystal Caverns', theme: 'icecave', w: 200, build(b) {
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
    b.stairs(164, 4, 1);
    b.e(185, 'G');
  } },

  '3-3': { name: 'Cloudreach', theme: 'cloud', w: 210, build(b) {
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

  '3-4': { name: 'Avalanche Alley', theme: 'snow', w: 220, build(b) {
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
    b.stairs(134, 5, 1); b.stairs(143, 5, -1); b.s(140, 4, 'R');
    b.e(152, 'c', 3); b.e(157, 'c', 3); b.e(162, 'c', 3);
    b.s(168, 9, 'H');
    b.e(172, 'h'); b.e(175, 'h'); b.e(178, 'k');
    b.e(184, 's'); b.coins(184, 6, 1); b.s(184, 1, 'R');
    b.stairs(192, 6, 1); b.box(198, 7, 199, 12, '=');
    b.e(210, 'G');
  } },

  '3-S': { name: 'Aurora Sanctum', theme: 'night', w: 200, secret: true, build(b) {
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

  '3-C': { name: "Morvax's Citadel", theme: 'castle', w: 180, arena: 130, boss: 2, build(b) {
    b.ground(0, 179, 13, '='); b.ceil(0, 179, 2, '=');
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
    b.box(90, 2, 110, 8, '='); b.box(98, 7, 99, 8, '.'); b.s(98, 7, 'R');
    b.e(96, 'e'); b.e(102, 'e'); b.e(106, 'q');
    b.box(115, 10, 116, 10, '=');
    b.s(122, 9, 'W'); b.s(125, 9, 'M');
    b.e(154, 'Z', 12);
  } },
};

/* Overworld maps. Node coordinates are in a 400x200 map space. */
const WORLDS = [
  { name: 'Meadowmere', theme: 'grass', land: '#7ccf6a', land2: '#5fb35a', sea: '#4aa3df', deco: 'tree',
    nodes: [
      { id: 'w1s', type: 'start', x: 30, y: 160 },
      { id: '1-1', type: 'level', x: 85, y: 160 },
      { id: '1-2', type: 'level', x: 140, y: 160 },
      { id: 'w1h', type: 'shop', x: 210, y: 160 },
      { id: '1-3', type: 'level', x: 140, y: 100 },
      { id: '1-4', type: 'level', x: 210, y: 100 },
      { id: '1-S', type: 'secret', x: 210, y: 40, need: 8 },
      { id: '1-C', type: 'castle', x: 290, y: 100 },
      { id: 'w1n', type: 'next', x: 360, y: 100 },
    ],
    edges: [['w1s', '1-1'], ['1-1', '1-2'], ['1-2', 'w1h'], ['1-2', '1-3'], ['1-3', '1-4'], ['1-4', '1-S'], ['1-4', '1-C'], ['1-C', 'w1n']] },
  { name: 'Sunscorch Dunes', theme: 'desert', land: '#f0cf86', land2: '#ddb062', sea: '#3d8fc8', deco: 'cactus',
    nodes: [
      { id: 'w2s', type: 'start', x: 30, y: 60 },
      { id: '2-1', type: 'level', x: 90, y: 60 },
      { id: 'w2h', type: 'shop', x: 90, y: 125 },
      { id: '2-2', type: 'level', x: 160, y: 60 },
      { id: '2-3', type: 'level', x: 160, y: 125 },
      { id: '2-4', type: 'level', x: 235, y: 125 },
      { id: '2-S', type: 'secret', x: 235, y: 175, need: 24 },
      { id: '2-C', type: 'castle', x: 310, y: 125 },
      { id: 'w2n', type: 'next', x: 370, y: 125 },
    ],
    edges: [['w2s', '2-1'], ['2-1', 'w2h'], ['2-1', '2-2'], ['2-2', '2-3'], ['2-3', '2-4'], ['2-4', '2-S'], ['2-4', '2-C'], ['2-C', 'w2n']] },
  { name: 'Frostpeak', theme: 'snow', land: '#e6f1fb', land2: '#c6dcef', sea: '#2f6fa8', deco: 'pine',
    nodes: [
      { id: 'w3s', type: 'start', x: 30, y: 170 },
      { id: '3-1', type: 'level', x: 85, y: 170 },
      { id: '3-2', type: 'level', x: 85, y: 105 },
      { id: '3-3', type: 'level', x: 160, y: 105 },
      { id: 'w3h', type: 'shop', x: 160, y: 170 },
      { id: '3-4', type: 'level', x: 235, y: 105 },
      { id: '3-S', type: 'secret', x: 235, y: 40, need: 40 },
      { id: '3-C', type: 'castle', x: 320, y: 105 },
    ],
    edges: [['w3s', '3-1'], ['3-1', '3-2'], ['3-2', '3-3'], ['3-3', 'w3h'], ['3-3', '3-4'], ['3-4', '3-S'], ['3-4', '3-C']] },
];

const BOSSES = [
  { name: 'Grubble the Bog Brute', hp: 12, color: '#6b8f3a', dark: '#3f5a1f', belly: '#c9d98a' },
  { name: 'Cindertusk', hp: 14, color: '#c2502c', dark: '#7a2614', belly: '#ffcf7a' },
  { name: 'Morvax the Bog King', hp: 20, color: '#5b3d8a', dark: '#2e1b4f', belly: '#b9a0e6' },
];

const UPGRADES = [
  { id: 'boots', name: 'Spring Boots', icon: '👢', desc: 'Jump higher.', costs: [60, 160] },
  { id: 'magnet', name: 'Coin Magnet', icon: '🧲', desc: 'Pull in nearby coins.', costs: [50, 120, 240] },
  { id: 'wind', name: 'Wind Boots', icon: '🌀', desc: 'Jump again in mid-air.', costs: [300] },
  { id: 'pouch', name: 'Ember Pouch', icon: '🔥', desc: 'Throw 3 fireballs at once instead of 2.', costs: [120] },
  { id: 'acorn', name: 'Lucky Acorn', icon: '🌰', desc: 'Come back Big after losing a life.', costs: [200] },
  { id: 'scarf', name: 'Guardian Scarf', icon: '🧣', desc: 'Blocks the first hit in every level.', costs: [350] },
];

const SHOP_ITEMS = [
  { id: 'berry', name: 'Grow Berry', icon: 'berry', desc: 'Become Big Doran.', cost: 20 },
  { id: 'flower', name: 'Ember Flower', icon: 'flower', desc: 'Throw fireballs.', cost: 45 },
  { id: 'feather', name: 'Feather Cloak', icon: 'feather', desc: 'Glide, tail-spin and fly.', cost: 70 },
  { id: 'star', name: 'Star Seed', icon: 'star', desc: 'Start a level invincible.', cost: 90 },
  { id: 'life', name: 'Life Berry', icon: 'life', desc: '+1 life right now.', cost: 100 },
];

if (typeof module !== 'undefined') module.exports = { LB, LEVELS, WORLDS, BOSSES, UPGRADES, SHOP_ITEMS, ROWS, ENT_CHARS };
