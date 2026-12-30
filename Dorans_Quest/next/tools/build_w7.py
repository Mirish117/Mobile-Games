"""World 7: Drowned Cathedral. The whole world is underwater: Doran sinks slowly and swims up with repeated jump
strokes. Hazards: spike-lined passages, currents (screen prop wind = current), saws (z/Z), crushers, spear traps."""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from painter import S, stage, write

# ── 7-1 Sunken Nave ──
a0 = (S((0, 0)).wallL(0).ceil(1).floor(12).put(3, 11, 'P').put(14, 11, 'g').fill(10, 2, 20, 2, 'v').block(22, 7, 6).put(24, 6, 'a')
      .coins(11, 6, 4, 3).put(28, 11, 'w'))
a1 = (S((1, 0), wind=-1).ceil(1).floor(12).spikes(6, 25, 12).floor(13, 6, 25).fill(6, 2, 25, 2, 'v').block(10, 7, 3).block(19, 7, 3)
      .put(11, 6, 'r').put(15, 5, 'b').put(28, 11, 'q'))
a2 = (S((2, 0)).ceil(1).floor(12).pit(25, 28).wallR(31).put(6, 11, 'g').put(14, 6, 'Z').put(14, 3, '|').put(14, 10, '|').put(20, 11, 'h').put(30, 9, 't'))
b1 = (S((2, 1)).fill(0, 0, 24, 0).fill(29, 0, 31, 0).wallL(0).wallR(31).fill(1, 13, 30, 13, '^').floor(14).block(18, 5, 6).put(12, 9, 'z').put(5, 9, '|').put(16, 9, '|')
      .block(3, 9, 2).pit(3, 5, 12).clear(2, 13, 6, 14).put(27, 7, 'r').block(25, 9, 5).put(8, 3, 'b'))
c0 = (S((2, 2)).ceil(2).clear(2, 0, 6, 2).wallL(0).floor(12).put(4, 11, 'C').put(14, 11, 'g').fill(9, 3, 20, 3, 'v').put(22, 11, 'w').coins(10, 8, 4, 3))
c1 = (S((3, 2), wind=1).ceil(2).floor(12).spikes(4, 27, 12).floor(13, 4, 27).fill(4, 3, 27, 3, 'v').put(9, 7, 'Z').put(9, 4, '|').put(9, 11, '|')
      .put(19, 7, 'Z').put(19, 4, '|').put(19, 11, '|').put(14, 6, 'r'))
c2 = (S((4, 2)).ceil(2).floor(12).wallR(31).put(6, 11, 'q').crusher(12, 3).crusher(18, 3).put(26, 11, 'G').put(22, 11, 'h'))
s71 = stage('7-1', 'Sunken Nave', 'underwater', 'tide', 'Currents and spiked halls', [a0, a1, a2, b1, c0, c1, c2])

# ── 7-2 Flooded Crypts: swim up the spiked shafts ──
d0 = S((0, 3)).wallL(0).ceil(1).floor(12).put(3, 11, 'P').put(12, 11, 'g').fill(16, 2, 26, 2, 'v').put(22, 11, 'w').coins(17, 7, 4, 2)
d1 = (S((1, 3)).ceil(1).clear(14, 0, 18, 1).floor(12).wallR(31).put(6, 11, 'q').put(24, 11, 'a').put(10, 11, 'C').put(26, 6, 'r').block(24, 8, 4))
v1 = (S((1, 2)).wallL(0).wallR(31).floor(14).clear(14, 13, 18, 14).fill(1, 1, 12, 13).fill(20, 1, 30, 13).clear(13, 0, 19, 14)
      .fill(13, 6, 13, 9, '^').fill(19, 2, 19, 5, '^').fill(19, 10, 19, 12, '^').put(16, 7, 'b').fill(0, 0, 31, 0).clear(13, 0, 19, 0).put(16, 3, 'r'))
v2 = (S((1, 1), wind=1).wallL(0).wallR(31).fill(0, 14, 31, 14).clear(13, 14, 19, 14).fill(1, 9, 12, 13).fill(20, 9, 30, 13)
      .fill(0, 0, 31, 0).clear(24, 0, 28, 0).fill(1, 1, 22, 3).put(8, 6, 'Z').put(8, 4, '|').put(8, 8, '|').put(16, 6, 'z').put(13, 6, '|').put(21, 6, '|').put(26, 7, 'h')
      .fill(13, 13, 19, 13, ' ').put(28, 4, 'b'))
e0 = (S((1, 0)).wallL(0).ceil(1).floor(12).clear(24, 12, 28, 14).put(4, 11, 'C').put(12, 11, 'g').fill(8, 2, 20, 2, 'v').put(18, 11, 'w'))
e1 = (S((2, 0)).ceil(1).floor(12).door(31).fill(31, 0, 31, 8).put(6, 11, 'q').put(14, 7, 'Z').put(14, 3, '|').put(14, 11, '|').put(22, 11, 'a').put(27, 10, 'h').put(14, 5, 'r'))
mb7 = S((3, 0), newSec=True, boss='drowned').ceil(1).floor(12).fill(0, 0, 0, 8).wallR(31).door(31).beam(5, 8, 4).beam(23, 8, 4).put(16, 11, 'k')
x7 = S((4, 0), newSec=True).ceil(1).floor(12).fill(0, 0, 0, 8).wallR(31).coins(8, 7, 5, 3).put(25, 11, 'G').block(14, 4, 4).put(15, 3, '$')
s72 = stage('7-2', 'Flooded Crypts', 'underwater', 'tide', 'Mini-boss: Drowned Knight', [d0, d1, v1, v2, e0, e1, mb7, x7])

# ── 7-3 Floodgate ──
f0 = (S((0, 0)).wallL(0).ceil(1).floor(12).put(3, 11, 'P').put(26, 3, 'r').put(12, 11, 'g').put(20, 6, 'Z').put(20, 3, '|').put(20, 10, '|').put(26, 11, 'w').coins(8, 6, 3, 2))
f1 = (S((1, 0), wind=-1).ceil(1).floor(12).spikes(3, 28, 12).floor(13, 3, 28).fill(3, 2, 28, 2, 'v').block(8, 8, 3).block(15, 6, 3).block(22, 8, 3)
      .put(16, 5, 'r').put(12, 4, 'b').put(20, 10, 'b'))
f2 = (S((2, 0)).ceil(1).floor(12).put(4, 11, 'C').put(12, 11, 'q').crusher(18, 2).crusher(22, 2).put(27, 11, 'a').put(14, 6, 'h'))
f3 = (S((3, 0), wind=1).ceil(1).floor(12).spikes(4, 26, 12).floor(13, 4, 26).put(8, 7, 'z').put(5, 7, '|').put(15, 7, '|').put(20, 5, 'z').put(17, 5, '|').put(27, 5, '|')
      .put(12, 3, 'r').door(31).fill(31, 0, 31, 8))
bs7 = S((4, 0), newSec=True, boss='leviathan').floor(12).fill(0, 0, 0, 8).wallR(31).beam(5, 8, 4).beam(23, 8, 4).put(22, 11, 'K')
s73 = stage('7-3', 'Floodgate', 'underwater', 'tide', 'Boss: Tide Leviathan', [f0, f1, f2, f3, bs7])

write(os.path.join(os.path.dirname(__file__), '..', 'src', 'stages_w7.js'), 6, [s71, s72, s73], 'World 7: Drowned Cathedral')
