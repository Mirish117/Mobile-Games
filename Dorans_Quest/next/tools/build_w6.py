"""World 6: Ashen Crucible. New: lava (~), rising lava chases (screen prop rise), plus firebars, cannons, crumbling islands."""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from painter import S, stage, write

def lava(s, x0, x1, y=12):
    return s.clear(x0, y, x1, 14).fill(x0, y + 1, x1, 14, '~')

# ── 6-1 Magma Islands ──
a0 = S((0, 1)).wallL(0).floor(12).put(3, 11, 'P').put(14, 11, 'g').beam(18, 9, 5).coins(18, 8, 3).put(26, 11, 'w')
lava(a0, 9, 11)
a1 = S((1, 1)).floor(12).fill(5, 12, 7, 12, 'x').fill(12, 12, 14, 12, 'x').fill(19, 12, 21, 12, 'x').put(13, 5, 'b').put(13, 8, 'r').put(26, 11, 'q')
lava(a1, 2, 24); a1.fill(5, 12, 7, 12, 'x').fill(11, 12, 13, 12, 'x').fill(17, 12, 19, 12, 'x').floor(12, 0, 1)
a2 = (S((2, 1)).floor(12).block(24, 0, 8, 8).ladder(28, 0, 11).put(14, 8, 'F').put(8, 11, 'g').put(20, 11, 'h').put(4, 9, 'e'))
lava(a2, 10, 12)
t0 = (S((2, 0)).wallL(0).floor(12, 0, 31).ladder(28, 12, 14).put(24, 11, 'C').put(14, 11, 'o').block(4, 9, 4).put(5, 8, 'a').put(16, 5, 'F'))
lava(t0, 8, 11)
t1 = S((3, 0)).floor(12).put(4, 10, '|').put(5, 10, 'm').put(24, 10, '|').put(15, 4, 'b').put(15, 6, 'r')
lava(t1, 4, 25)
t2 = S((4, 0)).floor(12).wallR(31).put(5, 11, 'q').put(12, 12, 'f').put(16, 12, 'f').block(22, 9, 3, 3).put(23, 8, 'a').put(28, 11, 'G').put(16, 7, 'r')
lava(t2, 10, 19); t2.put(12, 12, 'f').put(16, 12, 'f')
s61 = stage('6-1', 'Magma Islands', 'ember', 'crucible', 'Lava and crumbling islands', [a0, a1, a2, t0, t1, t2])

# ── 6-2 Rising Magma: climb before the lava does ──
b0 = S((0, 4)).wallL(0).floor(12).put(3, 11, 'P').put(14, 11, 'g').put(22, 11, 'w').beam(10, 9, 5).coins(10, 8, 3)
lava(b0, 17, 19)
b1 = (S((1, 4)).floor(12).block(14, 0, 6, 9).ladder(16, 0, 11).wallR(31).put(25, 11, 'a').put(6, 11, 'q').put(24, 7, 'r').beam(22, 9, 4).put(10, 11, 'C'))
r1 = (S((1, 3), rise=0.3).wallL(0).wallR(31).fill(0, 0, 31, 0).ladder(16, 9, 14).fill(0, 14, 15, 14).fill(17, 14, 31, 14).block(12, 9, 9).put(16, 9, 'H')
      .block(22, 6, 5).block(14, 3, 5).ladder(16, 0, 2).put(5, 5, 'r').block(3, 6, 5).put(28, 4, 't'))
r2 = (S((1, 2), rise=0.32).wallL(0).wallR(31).fill(0, 0, 31, 0).ladder(16, 10, 14).fill(0, 14, 15, 14).fill(17, 14, 31, 14).block(13, 10, 7).put(16, 10, 'H')
      .put(7, 9, '1').put(4, 7, '2').block(8, 5, 6).put(13, 2, 'F').block(19, 4, 6).ladder(22, 0, 3).put(26, 9, 'b'))
r3 = (S((1, 1), rise=0.34).wallL(0).wallR(31).fill(0, 0, 31, 0).ladder(22, 11, 14).fill(0, 14, 21, 14).fill(23, 14, 31, 14).block(19, 11, 7).put(22, 11, 'H')
      .ladder(28, 6, 11).block(26, 6, 5).put(28, 6, 'H').fill(12, 6, 25, 6, 'x').block(4, 6, 8).ladder(6, 0, 5).put(18, 3, 'b').put(9, 4, 'r'))
c0 = S((1, 0)).wallL(0).floor(12).ladder(6, 12, 14).put(9, 11, 'C').put(18, 11, 'g').block(22, 9, 3, 3).put(23, 8, 'a').put(14, 5, 'F')
c1 = S((2, 0)).floor(12).door(31).fill(31, 0, 31, 8).put(6, 11, 'q').put(18, 11, 'w').put(26, 10, 'h').put(14, 7, 'F')
lava(c1, 10, 12)
mb6 = S((3, 0), newSec=True, boss='magma').floor(12).fill(0, 0, 0, 8).wallR(31).door(31).beam(5, 9, 4).beam(23, 9, 4).put(16, 11, 'k')
x6 = S((4, 0), newSec=True).floor(12).fill(0, 0, 0, 8).wallR(31).coins(10, 11, 3).put(25, 11, 'G').beam(13, 9, 3).beam(17, 6, 3).put(18, 5, '$')
s62 = stage('6-2', 'Rising Magma', 'ember', 'crucible', 'Mini-boss: Magma Brute', [b0, b1, r1, r2, r3, c0, c1, mb6, x6])

# ── 6-3 The Crucible ──
d0 = S((0, 0)).ceil(1).wallL(0).floor(12).put(3, 11, 'P').put(12, 11, 'g').put(20, 7, 'F').put(25, 11, 'q').beam(14, 9, 4).coins(14, 8, 2)
lava(d0, 17, 19)
d1 = S((1, 0)).ceil(1).floor(12).pit(26, 28).wallR(31).put(6, 11, 'g').block(12, 9, 4).put(13, 8, 'a').put(19, 11, 'h').put(14, 5, 'r')
e1 = (S((1, 1)).fill(0, 0, 25, 0).fill(29, 0, 31, 0).wallL(0).wallR(31).block(20, 4, 11).block(7, 8, 10).put(12, 7, 'g').put(14, 5, 'b')
      .floor(12).pit(2, 4).put(29, 10, 't').put(8, 5, 'r'))
lava(e1, 10, 26); e1.floor(12, 27, 30).floor(12, 5, 9)
e2 = (S((1, 2)).fill(0, 0, 1, 0).fill(5, 0, 31, 0).wallL(0).wallR(31).block(1, 4, 7).put(9, 6, '|').put(10, 6, 'm').put(27, 6, '|').block(25, 9, 6).ladder(28, 9, 14)
      .put(28, 9, 'H').put(18, 3, 'b').put(30, 7, 't'))
lava(e2, 1, 24, 13); e2.fill(1, 13, 24, 14, '~')
f0 = S((1, 3)).ceil(2).ladder(28, 0, 11).wallL(0).floor(12).put(24, 11, 'C').put(14, 11, 'o').block(4, 9, 4).put(5, 8, 'a').put(10, 6, 'F')
f1 = S((2, 3)).ceil(2).floor(12).door(31).fill(31, 0, 31, 8).put(6, 11, 'q').put(16, 7, 'F').put(22, 11, 'w').put(27, 10, 'h').put(16, 5, 'r').beam(14, 9, 5)
lava(f1, 11, 13)
bs6 = S((3, 3), newSec=True, boss='ember').ceil(1).floor(12).fill(0, 0, 0, 8).wallR(31).beam(5, 9, 4).beam(23, 9, 4).put(22, 11, 'K')
s63 = stage('6-3', 'The Crucible', 'ember', 'crucible', 'Boss: Ember Tyrant', [d0, d1, e1, e2, f0, f1, bs6])

write(os.path.join(os.path.dirname(__file__), '..', 'src', 'stages_w6.js'), 5, [s61, s62, s63], 'World 6: Ashen Crucible')
