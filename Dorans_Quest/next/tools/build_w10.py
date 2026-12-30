"""World 10: Hallowed Necropolis, the final world. Dark crypts, crumbling tombs, tomb-lid crushers, and a last gauntlet
that brings back every hazard before the Hollow Night King."""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from painter import S, stage, write

# ── 10-1 Crypt Traps ──
a0 = S((0, 0)).wallL(0).floor(12).put(3, 11, 'P').put(13, 11, 'g').put(19, 11, 'g').beam(15, 9, 5).coins(15, 8, 3).put(26, 11, 'w').put(22, 4, 'b')
a1 = S((1, 0)).floor(12).fill(6, 12, 12, 12, 'x').pit(6, 12, 13).spikes(6, 12, 14).put(16, 11, 'q').crusher(20, 3).fill(24, 12, 28, 12, 'x').pit(24, 28, 13).spikes(24, 28, 14).put(9, 7, 'r')
a2 = S((2, 0)).floor(12).put(6, 11, 'a').block(5, 12, 3).put(14, 11, 'g').pit(26, 28).wallR(31).put(20, 11, 'h').put(18, 7, 'F')
b0 = (S((2, 1), dark=True).fill(0, 0, 25, 0).fill(29, 0, 31, 0).wallL(0).wallR(31).block(20, 4, 11).block(7, 8, 10).put(12, 7, 'g').put(14, 3, 'b')
      .floor(12).pit(2, 4).put(29, 10, 't').put(9, 5, 'r').spikes(10, 18, 12).floor(13, 10, 18))
c0 = S((2, 2), dark=True).ceil(2).clear(2, 0, 4, 2).wallL(0).floor(12).put(6, 11, 'C').put(14, 11, 'g').put(18, 3, 's').put(22, 11, 'o').crusher(25, 3)
c1 = (S((3, 2), dark=True).ceil(2).floor(12, 0, 3).spikes(4, 25).floor(13, 4, 25).floor(12, 26, 31).put(5, 10, '1').put(9, 9, '2').put(13, 9, '3')
      .put(17, 9, '1').put(21, 10, '2').put(15, 4, 'b').put(14, 6, 'r'))
c2 = S((4, 2)).ceil(2).floor(12).wallR(31).put(6, 11, 'q').put(12, 7, 'F').put(20, 11, 'g').put(27, 11, 'G').put(16, 3, 's')
s101 = stage('10-1', 'Crypt Traps', 'graveyard', 'necropolis', 'Crumbling tombs in the dark', [a0, a1, a2, b0, c0, c1, c2])

# ── 10-2 Tomb Bridges: up the mausoleum to the Bone Knight ──
d0 = S((0, 3)).wallL(0).floor(12).put(3, 11, 'P').put(12, 11, 'g').put(20, 11, 'w').beam(14, 9, 4).coins(14, 8, 2).crusher(24, 3)
d1 = S((1, 3)).floor(12).block(14, 0, 6, 9).ladder(16, 0, 11).wallR(31).put(25, 11, 'a').put(6, 11, 'q').put(24, 7, 'r').beam(22, 9, 4).put(10, 11, 'C')
v1 = (S((1, 2), dark=True).wallL(0).wallR(31).fill(0, 0, 31, 0).fill(0, 14, 31, 14).ladder(16, 11, 14).block(12, 11, 9).put(16, 11, 'H')
      .fill(5, 8, 10, 8, 'x').fill(13, 5, 18, 5, 'x').block(20, 3, 6).ladder(23, 0, 2).put(28, 7, 'b').put(7, 6, 'r').spikes(1, 11, 13).spikes(21, 30, 13).put(30, 10, 't'))
v2 = (S((1, 1)).wallL(0).wallR(31).fill(0, 0, 31, 0).fill(0, 14, 31, 14).ladder(23, 10, 14).block(20, 10, 8).put(23, 10, 'H')
      .put(17, 9, '1').put(13, 8, '2').put(9, 7, '3').block(2, 6, 5).ladder(4, 0, 5).put(14, 3, 'F').spikes(1, 19, 13).put(26, 4, 'h'))
e0 = S((1, 0)).wallL(0).floor(12).ladder(4, 12, 14).put(9, 11, 'C').put(18, 11, 'g').crusher(14, 2).put(26, 11, 'w').put(22, 4, 'b')
e1 = S((2, 0)).floor(12).door(31).fill(31, 0, 31, 8).put(6, 11, 'q').fill(12, 12, 15, 12, 'x').pit(12, 15, 13).spikes(12, 15, 14).put(22, 11, 'a').put(27, 10, 'h').put(13, 7, 'r').beam(12, 9, 4)
mb10 = S((3, 0), newSec=True, boss='boneknight').floor(12).fill(0, 0, 0, 8).wallR(31).door(31).beam(5, 9, 4).beam(23, 9, 4).put(16, 11, 'k')
x10 = S((4, 0), newSec=True).floor(12).fill(0, 0, 0, 8).wallR(31).coins(10, 11, 3).put(25, 11, 'G')
s102 = stage('10-2', 'Tomb Bridges', 'graveyard', 'necropolis', 'Mini-boss: Bone Knight', [d0, d1, v1, v2, e0, e1, mb10, x10])

# ── 10-3 Processional Way: every hazard, then the Hollow Night King ──
f0 = S((0, 0)).wallL(0).floor(12).put(3, 11, 'P').put(12, 11, 'g').crusher(16, 3).put(24, 11, 'q').put(20, 0, 'L').coins(8, 8, 3)
f1 = S((1, 0)).floor(12).spikes(4, 27).floor(13, 4, 27).put(5, 10, '1').put(9, 9, '2').put(13, 9, '3').put(17, 9, '1').put(21, 10, '2').put(25, 9, '3').put(15, 5, 'F').put(14, 6, 'r')
f2 = S((2, 0), dark=True).floor(12).put(4, 11, 'C').put(10, 11, 'g').put(16, 7, 'F').put(22, 11, 'o').put(26, 3, 's').crusher(28, 3)
f3 = S((3, 0), wind=1).floor(12).pit(4, 26).put(5, 10, '|').put(6, 10, 'm').put(16, 10, '|').put(16, 9, '|').put(17, 9, 'm').put(26, 9, '|').put(16, 3, 'b').put(16, 6, 'r')
f4 = S((4, 0)).floor(12).put(4, 11, 'C').put(10, 11, 'q').put(16, 0, 'L').put(22, 11, 'a').put(27, 10, 'h').door(31).fill(31, 0, 31, 8).put(13, 7, 'r').beam(12, 9, 4)
bs10 = S((5, 0), newSec=True, boss='nightking').floor(12).fill(0, 0, 0, 8).wallR(31).beam(5, 9, 4).beam(23, 9, 4).beam(13, 6, 6).put(22, 11, 'K')
s103 = stage('10-3', 'Processional Way', 'graveyard', 'necropolis', 'Final boss: Hollow Night King', [f0, f1, f2, f3, f4, bs10], bossSong='finale')

write(os.path.join(os.path.dirname(__file__), '..', 'src', 'stages_w10.js'), 9, [s101, s102, s103], 'World 10: Hallowed Necropolis')
