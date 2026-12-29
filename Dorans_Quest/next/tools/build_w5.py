"""World 5: Blightfen. New: acid pools (~, deadly) and bounce mushrooms (S)."""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from painter import S, stage, write

def acid(s, x0, x1, y=12):  # an acid pool in the floor
    return s.clear(x0, y, x1, 14).fill(x0, y + 1, x1, 14, '~')

# ── 5-1 Acid Marsh: one long run over the swamp ──
m0 = S((0, 0)).wallL(0).floor(12).put(3, 11, 'P').put(14, 11, 'g').beam(18, 9, 5).coins(18, 8, 3).put(26, 11, 'w')
acid(m0, 9, 11)
m1 = S((1, 0)).floor(12).put(5, 11, 'S').block(8, 4, 6).put(10, 3, 'r').put(20, 11, 'g').put(16, 5, 'b')
acid(m1, 2, 3); acid(m1, 12, 17); m1.put(24, 11, 'S').block(26, 5, 5).put(27, 4, 'a')
m2 = S((2, 0)).floor(12).put(22, 11, 'q').put(28, 10, 'h').put(11, 7, 'r')
acid(m2, 0, 19); m2.fill(0, 12, 1, 12).put(4, 12, 'f').put(9, 12, 'f').put(14, 12, 'f').put(18, 12, 'f')
m3 = S((3, 0)).floor(12).put(6, 11, 'C').put(14, 11, 'o').block(19, 9, 3, 3).put(20, 8, 'a').coins(24, 11, 3)
m4 = S((4, 0)).floor(12).put(4, 11, 'S').put(14, 11, 'S').put(24, 11, 'S').block(7, 3, 5).block(17, 3, 5).put(9, 2, '$').put(19, 2, 'r').put(12, 7, 'b')
acid(m4, 6, 12); acid(m4, 16, 22)
m5 = S((5, 0)).floor(12).put(5, 10, '|').put(6, 10, 'm').put(23, 10, '|').put(14, 4, 'b').put(28, 11, 'g')
acid(m5, 3, 24)
m6 = S((6, 0)).floor(12).wallR(31).put(4, 11, 'g').block(12, 9, 4).put(13, 8, 'a').put(26, 11, 'G').put(9, 10, '1').put(18, 9, '2')
acid(m6, 7, 10); acid(m6, 17, 21); m6.fill(9, 10, 10, 10, ' ').put(9, 10, '1')
s51 = stage('5-1', 'Acid Marsh', 'venom', 'blight', 'Acid pools and bounce mushrooms', [m0, m1, m2, m3, m4, m5, m6])

# ── 5-2 Spore Hollow: bounce up the fungal shaft to the Brood Mother ──
n0 = S((0, 3)).wallL(0).floor(12).put(3, 11, 'P').put(12, 11, 'w').beam(16, 9, 5).coins(16, 8, 3).put(24, 11, 'g')
acid(n0, 7, 9)
n1 = S((1, 3)).floor(12).block(12, 0, 8, 9).ladder(16, 0, 11).wallR(31).put(25, 11, 'a').put(6, 11, 'q').put(22, 7, 'r').beam(20, 9, 4)
v1 = (S((1, 2)).wallL(0).wallR(31).fill(0, 0, 31, 0).fill(0, 14, 31, 14).ladder(16, 11, 14).block(12, 11, 9).put(16, 11, 'H')
      .put(18, 10, 'S').block(22, 4, 8).ladder(27, 0, 3).block(3, 4, 6).put(5, 3, 'r').put(13, 6, 'b').put(10, 10, 'S').block(9, 11, 3))
acid(v1, 1, 8, 13); acid(v1, 21, 30, 13)
v2 = (S((1, 1)).wallL(0).wallR(31).fill(0, 0, 31, 0).fill(0, 14, 31, 14).ladder(27, 10, 14).block(23, 10, 8).put(27, 10, 'H')
      .put(20, 10, '1').put(16, 8, '2').put(13, 6, '3').block(2, 6, 9).ladder(5, 0, 5).put(14, 3, 's').put(8, 5, 'h'))
acid(v2, 1, 22, 13)
o0 = S((1, 0)).wallL(0).floor(12).ladder(5, 12, 14).put(8, 11, 'C').put(12, 11, 'g').put(16, 8, 'b').put(10, 11, 'S').block(3, 3, 6).put(5, 2, 'r')
acid(o0, 15, 19)
o1 = S((2, 0)).floor(12).door(31).fill(31, 0, 31, 8).put(5, 11, 'q').put(18, 11, 'w').put(26, 10, 'h').put(12, 11, 'S')
acid(o1, 9, 11); acid(o1, 14, 16); o1.put(12, 11, 'S')
mb5 = S((3, 0), newSec=True, boss='brood').ceil(1).floor(12).fill(0, 0, 0, 8).wallR(31).door(31).beam(5, 9, 4).beam(23, 9, 4).put(16, 11, 'k')
x5 = S((4, 0), newSec=True).ceil(1).floor(12).fill(0, 0, 0, 8).wallR(31).coins(10, 11, 3).put(25, 11, 'G').put(16, 11, 'S').block(13, 3, 7).put(16, 2, '$')
s52 = stage('5-2', 'Spore Hollow', 'venom', 'blight', 'Mini-boss: Brood Mother', [n0, n1, v1, v2, o0, o1, mb5, x5])

# ── 5-3 Tangled Canopy: up into the giant fungus, the Venom Matriarch's nest ──
p0 = S((0, 2)).wallL(0).floor(12).put(3, 11, 'P').put(12, 11, 'g').put(20, 11, 'w').beam(14, 8, 4).put(15, 7, 'r')
acid(p0, 23, 26)
p1 = S((1, 2)).floor(12).block(10, 0, 12, 9).ladder(16, 0, 11).wallR(31).put(4, 11, 'q').put(26, 11, 'a').put(24, 8, 'b')
q1 = (S((1, 1)).wallL(0).wallR(31).fill(0, 0, 31, 0).fill(0, 14, 31, 14).ladder(16, 11, 14).block(13, 11, 7).put(16, 11, 'H')
      .put(10, 10, 'S').put(23, 10, 'S').block(8, 11, 4).block(21, 11, 4).block(3, 4, 6).block(24, 4, 5).ladder(26, 0, 3).put(14, 5, 'F').put(5, 3, 'r').put(30, 8, 't'))
acid(q1, 1, 7, 13); acid(q1, 25, 30, 13)
c0 = S((1, 0)).wallL(0).floor(12).ladder(26, 12, 14).put(22, 11, 'C').put(10, 11, 'o').block(3, 9, 4).put(4, 8, 'a').put(15, 4, 'b')
acid(c0, 14, 18)
c1 = S((2, 0)).floor(12).put(6, 11, 'S').block(9, 4, 5).put(11, 3, 'r').put(18, 11, 'q').put(25, 7, 'b')
acid(c1, 3, 5); acid(c1, 14, 16)
c2 = S((3, 0)).floor(12).door(31).fill(31, 0, 31, 8).put(6, 11, 'g').put(14, 11, 'w').block(20, 9, 3, 3).put(21, 8, 'a').put(26, 10, 'h')
acid(c2, 10, 12)
bs5 = S((4, 0), newSec=True, boss='venom').floor(12).fill(0, 0, 0, 8).wallR(31).beam(5, 9, 4).beam(23, 9, 4).put(22, 11, 'K')
s53 = stage('5-3', 'Tangled Canopy', 'venom', 'blight', 'Boss: Venom Matriarch', [p0, p1, q1, c0, c1, c2, bs5])

write(os.path.join(os.path.dirname(__file__), '..', 'src', 'stages_w5.js'), 4, [s51, s52, s53], 'World 5: Blightfen')
