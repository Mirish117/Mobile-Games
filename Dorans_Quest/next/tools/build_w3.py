"""World 3: Moonspire Keep. New: firebars (F), cannons (c fires left, e fires right), dark crypts."""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from painter import S, stage, write

# ── 3-1 Castle Bridge ──
a0 = S((0, 2)).floor(12).wallL(0).put(3, 11, 'P').put(16, 11, 'g').block(22, 10, 4, 2).put(24, 9, 'c').beam(10, 9, 6).coins(10, 8, 3)
a1 = (S((1, 2)).floor(12, 0, 5).floor(12, 24, 31).put(8, 12, 'f').put(12, 12, 'f').put(16, 12, 'f').put(20, 12, 'f')
      .block(28, 10, 2, 2).put(29, 9, 'c').put(14, 3, 'b').put(14, 7, 'r'))
a2 = (S((2, 2)).floor(12).block(24, 0, 8, 8).ladder(28, 0, 11).put(14, 8, 'F').put(8, 11, 'q').put(20, 11, 'h'))
t1 = (S((2, 1)).wallL(0).wallR(31).floor(14).ladder(28, 9, 14).block(20, 9, 8).block(29, 9, 2).block(11, 7, 6).block(1, 5, 8)
      .ladder(4, 0, 4).fill(0, 0, 31, 0).ladder(4, 0, 4).put(18, 4, 'F').put(15, 3, 'r').put(1, 12, 'e'))
r0 = (S((2, 0)).wallL(0).floor(12, 0, 15).ladder(4, 12, 14).spikes(16, 31, 14).put(7, 11, 'C').put(12, 8, 'F').put(16, 11, '|').put(17, 11, 'm').put(24, 7, 'F'))
r1 = (S((3, 0)).put(8, 11, '|').floor(12, 7, 31).put(14, 11, 'q').block(22, 10, 2, 2).block(24, 9, 4, 3).put(26, 8, 'c').put(26, 6, 'r'))
r2 = (S((4, 0)).floor(12, 0, 6).spikes(7, 24).floor(13, 7, 24).floor(12, 25, 31).beam(8, 9, 4).beam(15, 9, 4).beam(22, 9, 4).put(13, 6, 'F').put(20, 6, 'F'))
r3 = S((5, 0)).floor(12).wallR(31).put(10, 11, 'g').block(16, 10, 3, 2).put(17, 9, 'a').put(27, 11, 'G')
s31 = stage('3-1', 'Castle Bridge', 'castle', 'castle', 'Cannons and firebars', [a0, a1, a2, t1, r0, r1, r2, r3])

# ── 3-2 Crypt Descent (dark below) ──
e0 = S((0, 0)).ceil(1).wallL(0).floor(12).put(3, 11, 'P').beam(12, 8, 5).coins(12, 7, 3).put(22, 11, 'g').block(26, 10, 4, 2)
e1 = (S((1, 0)).ceil(2).floor(12).put(9, 8, 'F').put(21, 7, 'F').put(15, 11, 'q').coins(13, 11, 3))
e2 = (S((2, 0)).ceil(2).floor(12).pit(26, 28).wallR(31).put(10, 11, 'g').block(16, 9, 4, 1).put(17, 8, 'a').put(22, 11, 'h'))
d1 = (S((2, 1), dark=True).fill(0, 0, 31, 0).clear(26, 0, 28, 0).wallL(0).wallR(31).block(21, 4, 10).block(9, 8, 10).put(13, 6, 'b')
      .put(12, 7, 'g').floor(12).pit(2, 4).put(29, 10, 't'))
k2 = (S((2, 2), dark=True).ceil(2).clear(2, 0, 4, 2).wallR(31).floor(12).fill(6, 3, 6, 9).block(20, 10, 3).put(21, 9, 'r')
      .put(12, 11, 'F').put(16, 3, 's').put(26, 3, 's'))
k1 = (S((1, 2), dark=True).ceil(2).floor(12).pit(9, 13).fill(9, 12, 13, 12, 'x').put(20, 3, 's').put(24, 11, 'g').put(5, 11, 'g')
      .pit(18, 20).beam(17, 9, 5).spikes(9, 13, 14).spikes(18, 20, 14))
k0 = (S((0, 2), dark=True).ceil(2).wallL(0).floor(12).ladder(3, 12, 14).put(9, 11, 'q').put(16, 9, 'F').put(22, 11, 'w'))
l0 = (S((0, 3), dark=True).ceil(2).ladder(3, 0, 11).wallL(0).floor(12).put(7, 11, 'C').put(18, 11, 'g').put(26, 3, 's'))
l1 = (S((1, 3), dark=True).ceil(2).floor(12, 0, 3).spikes(4, 25).floor(13, 4, 25).floor(12, 26, 31)
      .put(6, 10, '1').put(10, 9, '2').put(14, 9, '3').put(18, 9, '1').put(22, 10, '2').put(16, 5, 'F').put(19, 6, 'r'))
l2 = (S((2, 3), dark=True).ceil(2).floor(12).door(31).put(6, 11, 'q').put(16, 11, 'o').block(12, 8, 4).put(13, 7, 'a').put(24, 10, 'h'))
mb = S((3, 3), newSec=True, boss='captain').ceil(1).floor(12).fill(0, 0, 0, 8).wallR(31).door(31).beam(5, 9, 4).beam(23, 9, 4).put(16, 11, 'k')
x3 = S((4, 3), newSec=True).ceil(1).floor(12).fill(0, 0, 0, 8).wallR(31).beam(4, 9, 3).beam(10, 6, 3).put(11, 5, 'r').coins(14, 11, 3).put(24, 11, 'G')
s32 = stage('3-2', 'Crypt Descent', 'castle', 'crypt', 'Mini-boss: Iron Captain', [e0, e1, e2, d1, k2, k1, k0, l0, l1, l2, mb, x3])

# ── 3-3 Moonspire Tower ──
b0 = S((0, 4)).floor(12).wallL(0).put(3, 11, 'P').put(14, 11, 'g').beam(18, 9, 5).coins(18, 8, 3).put(24, 11, 'q')
b1 = (S((1, 4)).floor(12).block(12, 0, 8, 9).ladder(15, 0, 11).wallR(31).put(26, 11, 'c').put(6, 11, 'w').beam(22, 9, 4).put(24, 7, 'r'))
u1 = (S((1, 3)).wallL(0).wallR(31).fill(0, 0, 31, 0).fill(0, 14, 31, 14).ladder(15, 11, 14).block(10, 11, 10).put(15, 11, 'H')
      .block(21, 8, 6).block(13, 5, 7).ladder(16, 0, 4).put(20, 7, 'F').put(30, 3, 't').put(6, 3, 'b').put(4, 10, 'h'))
u2 = (S((1, 2)).wallL(0).wallR(31).fill(0, 0, 31, 0).fill(0, 14, 31, 14).ladder(16, 11, 14).block(12, 11, 9).put(16, 11, 'H')
      .put(22, 10, 'n').put(23, 3, '|').put(23, 11, '|').block(26, 3, 5).ladder(28, 0, 2).put(1, 6, 'e').put(18, 6, 'r').put(6, 8, 'b'))
u3 = (S((1, 1)).wallL(0).wallR(31).fill(0, 0, 31, 0).fill(0, 14, 31, 14).ladder(28, 9, 14).block(24, 9, 7).put(28, 9, 'H')
      .fill(11, 9, 23, 9, 'x').block(2, 9, 9).ladder(5, 0, 8).put(17, 5, 'F').put(14, 6, 'r').put(13, 3, 'b').spikes(1, 27, 13).fill(28, 13, 28, 13, 'H'))
r0b = (S((1, 0)).wallL(0).floor(12).ladder(5, 12, 14).put(8, 11, 'C').put(18, 11, 'q').block(22, 10, 3, 2).put(23, 9, 'a'))
r1b = (S((2, 0)).floor(12).door(31).fill(31, 0, 31, 8).put(8, 8, 'F').put(16, 7, 'F').put(24, 8, 'F').put(12, 11, 'g').put(20, 11, 'g').put(27, 11, 'h'))
boss = S((3, 0), newSec=True, boss='necro').ceil(1).floor(12).fill(0, 0, 0, 8).wallR(31).beam(5, 9, 4).beam(23, 9, 4).beam(13, 6, 6).put(22, 11, 'K')
s33 = stage('3-3', 'Moonspire Tower', 'castle', 'castle', 'Boss: The Necromancer', [b0, b1, u1, u2, u3, r0b, r1b, boss])

write(os.path.join(os.path.dirname(__file__), '..', 'src', 'stages_w3.js'), 2, [s31, s32, s33], 'World 3: Moonspire Keep')
