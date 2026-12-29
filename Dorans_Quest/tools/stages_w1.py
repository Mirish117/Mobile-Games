"""World 1 stages, hand-built (Mega Man style). Each stage is painted onto a grid here, then written into
js/stages.js as plain ASCII maps (one string per row), so the shipped level data stays readable and editable.

Legend: # ground  = stone block  - one-way ledge  | ladder  x crumbling block  1/2/3 timed blocks  > < conveyor
        Q shutter gate (pairs make a room)  ^ thorns  w water  ? M B blocks  C coin  R rune  K checkpoint  @ start  G goal
        E lift (rides up to the + above it)  n falling ledge  m moving ledge  s spring  o firebar
        T wall cannon  V enemy nest  P mini-boss   e q k b h t enemies (goblin, bandit, boar, wraith, wolf, archer in W1)
Run from Dorans_Quest/:  python3 tools/stages_w1.py
"""
import json

class G:
    def __init__(s, w, h): s.w, s.h = w, h; s.g = [['.'] * w for _ in range(h)]
    def put(s, x, y, c):
        if 0 <= x < s.w and 0 <= y < s.h: s.g[y][x] = c
    def fill(s, x0, y0, x1, y1, c='#'):
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1): s.put(x, y, c)
    def row(s, x, y, txt):
        for i, c in enumerate(txt):
            if c != ' ': s.put(x + i, y, c)
    def ground(s, x0, x1, top, c='#'): s.fill(x0, top, x1, s.h - 1, c)
    def pit(s, x0, x1, top=0): s.fill(x0, top, x1, s.h - 1, '.')
    def ladder(s, x, ytop, ybot): s.fill(x, ytop, x, ybot, '|')
    def gates(s, x0, x1, ytop, ybot):
        s.fill(x0, ytop, x0, ybot, 'Q'); s.fill(x1, ytop, x1, ybot, 'Q')
    def rows(s): return [''.join(r) for r in s.g]

S = {}

# ───────── 1-1 Wanderer's Path: learn the new moves ─────────
g = G(176, 15)
g.ground(0, 175, 13)
g.put(2, 12, '@'); g.row(9, 10, '?M?'); g.row(15, 10, '-----'); g.row(15, 8, 'CCCC'); g.put(12, 12, 'e')
# a vine ladder up a tree to a treetop ledge (rune above it)
g.pit(29, 31, 13); g.row(28, 10, 'C.C.C')
g.ladder(36, 5, 12); g.row(37, 5, '----'); g.row(41, 4, 'CC'); g.put(39, 2, 'R'); g.put(44, 12, 'h')
# crumbling bridge over a pit
g.pit(55, 64, 13); g.fill(55, 13, 64, 13, 'x'); g.row(55, 10, 'C.C.C.C.C'); g.put(60, 7, 'b')
# checkpoint, then a shutter room: clear it to open the gates
g.put(77, 12, 'K')
g.fill(80, 0, 98, 2, '#'); g.gates(80, 98, 3, 12); g.row(86, 10, '-----'); g.put(85, 12, 'e'); g.put(90, 12, 'h'); g.put(94, 12, 'q'); g.row(87, 9, 'CCC')
# spring up to a high ledge with a rune
g.put(110, 12, 's'); g.row(111, 6, '-----'); g.put(113, 4, 'R'); g.row(104, 10, 'B?B')
# stone steps guarded by a nest; rune on top
g.fill(131, 12, 133, 12, '='); g.fill(136, 10, 138, 10, '='); g.fill(141, 8, 143, 8, '='); g.put(142, 6, 'R'); g.put(135, 6, 'V'); g.put(146, 12, 't')
g.put(156, 12, 'e'); g.put(168, 12, 'G')
S['1-1'] = dict(name="Wanderer's Path", style='forest', g=g)

# ───────── 1-2 Mossy Hollow: climb the inside of a giant hollow tree ─────────
g = G(92, 40)
g.ground(0, 91, 38)
g.put(3, 37, '@'); g.put(12, 37, 'e'); g.row(8, 34, 'CCC'); g.row(13, 35, '---'); g.put(14, 33, 'R')
g.fill(20, 1, 20, 33, '#'); g.fill(55, 4, 55, 37, '#')          # the trunk's walls (entrance at the bottom left)
g.fill(21, 1, 54, 1, '#')                                        # canopy roof
# lowest floor: ladder up to the first branch
g.ladder(26, 30, 37); g.row(21, 30, '----- ------'); g.put(40, 37, 'h')
# crumbling branch steps across to the second ladder
g.row(35, 28, 'xxx'); g.row(40, 28, 'xx'); g.row(36, 26, 'CC'); g.put(37, 24, 'R'); g.row(44, 30, '--------'); g.ladder(50, 22, 29)
g.row(40, 22, '----------'); g.put(42, 21, 'K'); g.put(30, 19, 'V')
# a lift rides up the middle of the trunk
g.put(37, 22, 'E'); g.put(37, 12, '+')
g.row(22, 12, '-------------'); g.put(24, 11, 't')
# last ladder to the treetop and out through a knothole
g.row(40, 12, '-----------'); g.ladder(45, 4, 11); g.row(46, 4, '---------'); g.put(50, 2, 'R'); g.row(47, 3, 'CCC')
g.pit(55, 55, 0); g.fill(55, 0, 55, 3, '.'); g.fill(55, 4, 55, 37, '#')
g.ground(56, 91, 5); g.fill(56, 6, 91, 37, '.'); g.fill(56, 5, 91, 6, '#')   # canopy walkway
g.put(66, 4, 'e'); g.put(74, 4, 'h'); g.row(64, 1, 'CCCC'); g.put(85, 4, 'G')
S['1-2'] = dict(name='Mossy Hollow', style='grove', g=g)

# ───────── 1-3 Canopy Climb: treetops over a long drop ─────────
g = G(190, 15)
def treetop(x0, x1, top): g.fill(x0, top, x1, top, '#'); g.fill(x0 + (x1 - x0) // 2, top + 1, x0 + (x1 - x0) // 2, 14, '#')
g.ground(0, 14, 11); g.put(3, 10, '@'); g.row(8, 8, 'CCC')
treetop(18, 24, 11); treetop(28, 33, 9); g.put(30, 8, 'e')
g.put(38, 9, 'm')                                                 # moving ledge across
treetop(46, 54, 10); g.ladder(50, 10, 13); g.fill(44, 13, 60, 13, '#'); g.fill(44, 14, 60, 14, '#')  # climb down a trunk to a hidden floor
g.put(56, 12, 'R'); g.put(53, 12, 'h')
g.ladder(59, 7, 12); g.row(56, 7, '---'); g.row(60, 7, '------')
g.row(68, 8, 'n..n..n'); g.row(68, 6, 'C..C..C'); g.put(72, 4, 'b')
treetop(78, 86, 9); g.put(82, 8, 'K'); g.put(84, 5, 'V')
g.row(90, 9, 'xxxxxx'); treetop(98, 104, 9); g.put(101, 8, 't')
g.put(108, 8, 'm'); treetop(118, 124, 8); g.put(121, 6, 'R')
g.put(126, 7, 'm'); treetop(134, 142, 9); g.put(138, 8, 'e'); g.put(136, 4, 'V')
g.row(146, 9, 'x.x.x.x'); treetop(155, 160, 8); g.put(157, 7, 's'); g.row(155, 1, '------'); g.put(158, 0, 'R')
g.row(164, 9, 'n..n'); g.ground(172, 189, 10); g.put(176, 9, 'q'); g.put(183, 9, 'G')
S['1-3'] = dict(name='Canopy Climb', style='forest', g=g)

# ───────── 1-4 Bramble Hills: thorns, a gauntlet, and the Thornback Boar ─────────
g = G(196, 15)
g.ground(0, 195, 13); g.put(3, 12, '@')
# thorn trenches with ledges above
g.fill(14, 12, 17, 12, '^'); g.row(13, 10, '------'); g.fill(24, 12, 28, 12, '^'); g.row(23, 10, '-------'); g.put(26, 6, 'b')
g.fill(33, 10, 35, 12, '='); g.fill(40, 10, 42, 12, '='); g.fill(36, 12, 39, 12, '^'); g.row(36, 8, 'CCC'); g.put(37, 5, 'R')
# a climb over a thorn wall: ladder up, cross, drop
g.fill(52, 6, 60, 12, '#'); g.ladder(51, 6, 12); g.put(55, 5, 'e'); g.row(53, 3, 'CCC'); g.put(58, 3, 'R'); g.fill(61, 12, 64, 12, '^'); g.row(62, 9, '--')
g.put(70, 12, 'K')
# gauntlet room
g.fill(74, 0, 96, 2, '#'); g.gates(74, 96, 3, 12); g.put(80, 12, 'k'); g.put(86, 12, 'e'); g.put(90, 12, 'q'); g.put(84, 7, 'b'); g.row(78, 9, '----'); g.row(88, 9, '----'); g.put(85, 5, 'R')
# brambles with crumbling footholds
g.fill(100, 12, 112, 12, '^'); g.row(101, 10, 'x.x.x.x.x.x'); g.put(106, 6, 'V')
g.row(118, 10, 'B?B'); g.put(124, 12, 'h'); g.put(132, 12, 't'); g.fill(136, 11, 138, 12, '=')
g.put(142, 12, 'K')
# mini-boss room
g.fill(146, 0, 176, 2, '#'); g.gates(146, 176, 3, 12); g.put(166, 12, 'P'); g.row(150, 9, '-----'); g.row(166, 9, '-----')
g.row(180, 10, 'CCCCC'); g.put(189, 12, 'G')
S['1-4'] = dict(name='Bramble Hills', style='forest', g=g)

# ───────── 1-S Glimmer Grotto (secret): a vertical treasure climb ─────────
g = G(60, 30)
g.ground(0, 59, 28); g.fill(0, 0, 59, 1, '#'); g.fill(0, 2, 1, 27, '#'); g.fill(58, 2, 59, 27, '#')
g.put(4, 27, '@'); g.row(8, 25, 'CCCCCCCCCC')
g.ladder(20, 21, 27); g.row(10, 21, '---------- ---------'); g.row(12, 20, 'C.C.C.C.C')
g.row(32, 19, 'xxxx'); g.row(38, 17, 'xxxx'); g.ladder(46, 12, 20); g.row(42, 21, '--------'); g.row(36, 12, '---------- ---'); g.put(44, 10, 'R')
g.put(34, 12, 'E'); g.put(34, 4, '+'); g.row(14, 4, '----------------'); g.row(15, 3, 'CCCCCCCCCCCCCC'); g.put(16, 2, 'R')
g.row(8, 8, '---'); g.put(9, 6, 'R'); g.put(40, 27, 'h'); g.put(24, 18, 'b')
g.ladder(52, 4, 27); g.row(46, 4, '------'); g.put(55, 27, 'G')
S['1-S'] = dict(name='Glimmer Grotto', style='grove', g=g)

out = ['/* generated by tools/stages_w1.py: hand-built Mega Man-style stages for World 1, as ASCII maps (see the legend there) */']
for k, v in S.items():
    rows = v['g'].rows(); n = sum(r.count('R') for r in rows)
    assert n == 3, (k, n)
    assert sum(r.count('@') for r in rows) == 1 and sum(r.count('G') for r in rows) == 1, k
    out.append(f"LEVELS[{json.dumps(k)}] = Object.assign(LEVELS[{json.dumps(k)}] || {{}}, {{ name: {json.dumps(v['name'])}, style: '{v['style']}', w: {v['g'].w}, h: {v['g'].h}, build(b) {{ b.map(0, 0, [")
    for r in rows: out.append('  ' + json.dumps(r) + ',')
    out.append(']); } });')
open('js/stages.js', 'w').write('\n'.join(out) + '\n')
print('ok', {k: (v['g'].w, v['g'].h) for k, v in S.items()})
