"""World 8: Furnace Bastion. New: conveyor belts (< carries left, > carries right). Plus crushers, molten pits, saws, cannons."""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from painter import S, stage, write

def molten(s, x0, x1, y=12):
    return s.clear(x0, y, x1, 14).fill(x0, y + 1, x1, 14, '~')

# ── 8-1 Conveyor Halls ──
a0 = S((0, 0)).wallL(0).ceil(1).floor(12).put(3, 11, 'P').fill(8, 12, 20, 12, '>').put(15, 11, 'g').beam(22, 9, 4).coins(22, 8, 2).put(28, 11, 'w')
a1 = S((1, 0)).ceil(1).floor(12).fill(0, 12, 12, 12, '<').fill(16, 12, 30, 12, '>').crusher(6, 2).crusher(22, 2).put(26, 11, 'q').put(14, 7, 'r').block(13, 9, 3)
molten(a1, 13, 15); a1.block(13, 9, 3)
a2 = S((2, 0)).ceil(1).floor(12).fill(0, 12, 9, 12, '>').put(12, 7, 'z').put(10, 7, '|').put(21, 7, '|').put(24, 11, 'a').pit(26, 28).wallR(31).put(18, 11, 'h')
b0 = (S((2, 1)).fill(0, 0, 25, 0).fill(29, 0, 31, 0).wallL(0).wallR(31).block(20, 4, 11).fill(20, 4, 30, 4, '<').block(4, 8, 13).fill(4, 8, 16, 8, '<')
      .floor(12).fill(5, 12, 30, 12, '>').pit(1, 3).put(10, 7, 'g').put(14, 3, 'b').put(29, 10, 't').put(8, 5, 'r'))
c0 = S((2, 2)).ceil(2).clear(1, 0, 3, 2).wallL(0).floor(12).put(6, 11, 'C').fill(10, 12, 26, 12, '<').put(16, 11, 'o').put(24, 7, 'F')
c1 = S((3, 2)).ceil(2).floor(12).put(4, 10, '1').put(8, 9, '2').put(12, 9, '3').put(16, 9, '1').put(20, 10, '2').put(26, 11, 'q')
molten(c1, 3, 23)
c2 = S((4, 2)).ceil(2).floor(12).wallR(31).fill(2, 12, 18, 12, '>').crusher(8, 3).crusher(14, 3).put(22, 11, 'g').put(27, 11, 'G').put(20, 7, 'r').block(19, 9, 3)
s81 = stage('8-1', 'Conveyor Halls', 'iron', 'forge', 'Conveyor belts and crushers', [a0, a1, a2, b0, c0, c1, c2])

# ── 8-2 Smelting Works: up past the furnaces to the Forge Golem ──
d0 = S((0, 3)).wallL(0).floor(12).put(3, 11, 'P').fill(8, 12, 24, 12, '>').put(14, 11, 'g').put(20, 11, 'w').beam(10, 9, 5).coins(10, 8, 3)
d1 = S((1, 3)).floor(12).block(14, 0, 6, 9).ladder(16, 0, 11).wallR(31).put(25, 11, 'a').put(6, 11, 'q').put(24, 7, 'r').beam(22, 9, 4).put(10, 11, 'C')
v1 = (S((1, 2)).wallL(0).wallR(31).fill(0, 0, 31, 0).fill(0, 14, 31, 14).ladder(16, 11, 14).block(12, 11, 9).put(16, 11, 'H')
      .block(22, 8, 7).fill(22, 8, 28, 8, '<').block(13, 5, 7).fill(13, 5, 19, 5, '>').ladder(16, 0, 4).put(4, 7, 'e').put(30, 3, 't').put(7, 11, 'h'))
molten(v1, 1, 11, 13); molten(v1, 21, 30, 13)
v2 = (S((1, 1)).wallL(0).wallR(31).fill(0, 0, 31, 0).fill(0, 14, 31, 14).ladder(16, 11, 14).block(13, 11, 7).put(16, 11, 'H')
      .put(22, 10, 'n').put(23, 3, '|').put(23, 11, '|').block(26, 3, 5).ladder(28, 0, 2).put(8, 6, 'Z').put(8, 3, '|').put(8, 10, '|').put(19, 5, 'r'))
molten(v2, 1, 12, 13); molten(v2, 20, 30, 13)
e0 = S((1, 0)).wallL(0).floor(12).ladder(28, 12, 14).put(24, 11, 'C').fill(2, 12, 20, 12, '<').put(12, 11, 'g').crusher(8, 2).put(16, 6, 'b')
e1 = S((2, 0)).floor(12).door(31).fill(31, 0, 31, 8).put(6, 11, 'q').crusher(12, 2).crusher(18, 2).put(24, 11, 'a').put(27, 10, 'h').put(15, 7, 'r').block(14, 9, 3)
mb8 = S((3, 0), newSec=True, boss='forge').floor(12).fill(0, 0, 0, 8).wallR(31).door(31).beam(5, 9, 4).beam(23, 9, 4).put(16, 11, 'k')
x8 = S((4, 0), newSec=True).floor(12).fill(0, 0, 0, 8).wallR(31).coins(10, 11, 3).put(25, 11, 'G').fill(4, 12, 20, 12, '>')
s82 = stage('8-2', 'Smelting Works', 'iron', 'forge', 'Mini-boss: Forge Golem', [d0, d1, v1, v2, e0, e1, mb8, x8])

# ── 8-3 Boiler Lift ──
f0 = S((0, 0)).wallL(0).ceil(1).floor(12).put(3, 11, 'P').put(12, 11, 'g').crusher(16, 2).put(24, 11, 'w').coins(8, 8, 3).put(26, 7, 'r').block(25, 9, 3)
f1 = S((1, 0)).ceil(1).floor(12).fill(2, 12, 29, 12, '<').put(8, 7, 'Z').put(8, 3, '|').put(8, 11, '|').put(20, 7, 'Z').put(20, 3, '|').put(20, 11, '|').put(14, 11, 'q')
f2 = S((2, 0)).ceil(1).floor(12).put(4, 11, 'C').put(10, 10, '|').put(11, 10, 'm').put(26, 10, '|').put(18, 4, 'b').put(18, 6, 'r')
molten(f2, 9, 27)
f3 = S((3, 0)).ceil(1).floor(12).fill(0, 12, 14, 12, '>').crusher(6, 2).crusher(11, 2).block(16, 9, 3).put(17, 7, 'r').put(20, 11, 'a').put(24, 11, 'q').put(27, 10, 'h').door(31).fill(31, 0, 31, 8)
bs8 = S((4, 0), newSec=True, boss='iron').ceil(1).floor(12).fill(0, 0, 0, 8).wallR(31).beam(5, 9, 4).beam(23, 9, 4).put(22, 11, 'K')
s83 = stage('8-3', 'Boiler Lift', 'iron', 'forge', 'Boss: Iron Behemoth', [f0, f1, f2, f3, bs8])

write(os.path.join(os.path.dirname(__file__), '..', 'src', 'stages_w8.js'), 7, [s81, s82, s83], 'World 8: Furnace Bastion')
