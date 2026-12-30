"""World 9: Tempest Spires. New: gusting wind (screen prop wind) and lightning strikes (L marks a column that flickers, then strikes)."""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from painter import S, stage, write

# ── 9-1 Wind Bridges ──
a0 = S((0, 0), wind=1).wallL(0).floor(12).put(3, 11, 'P').put(14, 11, 'g').beam(18, 9, 5).coins(18, 8, 3).pit(24, 26).put(28, 11, 'w')
a1 = S((1, 0), wind=1).floor(12).pit(4, 26).beam(6, 10, 4).beam(12, 9, 4).beam(18, 10, 4).beam(24, 10, 2).put(16, 4, 'b').put(16, 7, 'r')
a2 = S((2, 0), wind=-1).floor(12).put(6, 11, 'q').pit(11, 13).put(18, 0, 'L').put(24, 0, 'L').put(28, 11, 'h').put(16, 11, 'g')
a3 = S((3, 0), wind=-1).floor(12).pit(3, 27).put(4, 10, '|').put(5, 10, 'm').put(26, 10, '|').put(15, 3, 'b').put(14, 6, 'r')
a4 = S((4, 0), wind=1).floor(12).put(4, 11, 'C').put(12, 0, 'L').put(16, 11, 'q').block(20, 9, 3, 3).put(21, 8, 'a').pit(25, 27)
a5 = S((5, 0), wind=1).floor(12).wallR(31).fill(4, 12, 16, 12, 'x').pit(4, 16, 13).put(10, 0, 'L').put(20, 11, 'g').put(27, 11, 'G').put(22, 7, 'r').block(21, 9, 3)
s91 = stage('9-1', 'Wind Bridges', 'storm', 'tempest', 'Gusts and floating bridges', [a0, a1, a2, a3, a4, a5])

# ── 9-2 Lightning Gallery: up the spire to the Storm Wraith ──
b0 = S((0, 3)).wallL(0).floor(12).put(3, 11, 'P').put(12, 0, 'L').put(18, 0, 'L').put(24, 11, 'g').beam(14, 9, 4).coins(14, 8, 2)
b1 = S((1, 3)).floor(12).block(14, 0, 6, 9).ladder(16, 0, 11).wallR(31).put(25, 11, 'a').put(6, 11, 'q').put(24, 7, 'r').beam(22, 9, 4).put(10, 11, 'C')
v1 = (S((1, 2), wind=-1).wallL(0).wallR(31).fill(0, 0, 31, 0).fill(0, 14, 31, 14).ladder(16, 11, 14).block(12, 11, 9).put(16, 11, 'H')
      .block(5, 8, 6).block(13, 5, 6).block(20, 3, 6).ladder(23, 0, 2).put(28, 7, 'b').put(7, 6, 'r').spikes(1, 11, 13).spikes(21, 30, 13))
v2 = (S((1, 1), wind=1).wallL(0).wallR(31).fill(0, 0, 31, 0).fill(0, 14, 31, 14).ladder(23, 10, 14).block(20, 10, 8).put(23, 10, 'H')
      .put(17, 9, '1').put(13, 8, '2').put(9, 7, '3').block(2, 6, 5).ladder(4, 0, 5).put(14, 0, 'L').spikes(1, 21, 13).put(26, 4, 'h'))
c0 = S((1, 0)).wallL(0).floor(12).ladder(4, 12, 14).put(9, 11, 'C').put(14, 0, 'L').put(20, 0, 'L').put(18, 11, 'g').put(26, 11, 'w')
c1 = S((2, 0), wind=1).floor(12).door(31).fill(31, 0, 31, 8).put(6, 11, 'q').pit(12, 15).put(20, 0, 'L').put(24, 11, 'a').put(27, 10, 'h').put(13, 7, 'r').beam(12, 9, 4)
mb9 = S((3, 0), newSec=True, boss='stormwraith').floor(12).fill(0, 0, 0, 8).wallR(31).door(31).beam(5, 9, 4).beam(23, 9, 4).put(16, 11, 'k')
x9 = S((4, 0), newSec=True).floor(12).fill(0, 0, 0, 8).wallR(31).coins(10, 11, 3).put(25, 11, 'G')
s92 = stage('9-2', 'Lightning Gallery', 'storm', 'tempest', 'Mini-boss: Storm Wraith', [b0, b1, v1, v2, c0, c1, mb9, x9])

# ── 9-3 Gale Tower ──
d0 = S((0, 1), wind=1).wallL(0).floor(12).put(3, 11, 'P').put(12, 11, 'g').put(16, 0, 'L').pit(20, 23).put(27, 11, 'w')
d1 = S((1, 1), wind=-1).floor(12).block(20, 0, 8, 8).ladder(24, 0, 11).wallR(31).put(10, 11, 'q').put(6, 0, 'L').put(14, 11, 'h').put(12, 6, 'r').beam(10, 9, 4)
e0 = S((1, 0), wind=1).wallL(0).floor(12).ladder(24, 12, 14).put(20, 11, 'C').put(8, 11, 'g').put(14, 0, 'L')
e1 = S((2, 0), wind=1).floor(12).pit(3, 28).put(4, 10, '|').put(5, 10, 'm').put(16, 10, '|').put(16, 9, '|').put(17, 9, 'm').put(28, 9, '|').put(15, 3, 'b').put(16, 6, 'r')
e2 = S((3, 0), wind=-1).floor(12).put(6, 11, 'q').put(12, 0, 'L').put(18, 0, 'L').put(24, 11, 'a').put(27, 10, 'h').door(31).fill(31, 0, 31, 8).put(20, 7, 'r').beam(19, 9, 4)
bs9 = S((4, 0), newSec=True, boss='storm').floor(12).fill(0, 0, 0, 8).wallR(31).beam(5, 9, 4).beam(23, 9, 4).put(22, 11, 'K')
s93 = stage('9-3', 'Gale Tower', 'storm', 'tempest', 'Boss: Storm Herald', [d0, d1, e0, e1, e2, bs9])

write(os.path.join(os.path.dirname(__file__), '..', 'src', 'stages_w9.js'), 8, [s91, s92, s93], 'World 9: Tempest Spires')
