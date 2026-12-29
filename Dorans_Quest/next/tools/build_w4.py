"""World 4: Glacier Crown. New: slippery ice (I), icicles (j) that shake and drop, blizzard wind (screen prop wind)."""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from painter import S, stage, write

# ── 4-1 Frozen Descent: four shelves stepping down the glacier ──
a0 = (S((0, 0)).wallL(0).floor(12).put(3, 11, 'P').fill(10, 12, 18, 12, 'I').put(15, 11, 'w').block(22, 10, 4, 2).fill(22, 10, 25, 10, 'I')
      .beam(8, 9, 5).coins(8, 8, 3).block(26, 3, 5).put(27, 4, 'j').put(29, 4, 'j'))
a1 = (S((1, 0)).floor(12).fill(0, 12, 31, 12, 'I').pit(8, 11).spikes(8, 11, 14).pit(17, 20).spikes(17, 20, 14).pit(26, 28)
      .block(5, 3, 8).put(7, 4, 'j').put(10, 4, 'j').block(14, 3, 8).put(16, 4, 'j').put(19, 4, 'j').put(13, 11, 'g').put(23, 11, 'a').put(13, 7, 'r'))
b0 = (S((1, 1)).fill(0, 0, 25, 0).fill(29, 0, 31, 0).wallL(0).ceil(2).clear(26, 0, 28, 2).floor(12).fill(10, 12, 24, 12, 'I')
      .put(12, 3, 'j').put(16, 3, 'j').put(20, 3, 'j').put(8, 11, 'w').put(18, 11, 'g').put(5, 11, 'h'))
b1 = (S((2, 1)).ceil(2).floor(12).fill(0, 12, 15, 12, 'I').pit(20, 22).put(6, 3, 'j').put(10, 3, 'j').put(14, 3, 'j')
      .block(24, 9, 4).put(25, 8, 'a').wallR(31).put(26, 4, 'r').put(25, 3, 'j'))
c0 = (S((2, 2)).fill(0, 0, 19, 2).fill(23, 0, 31, 2).wallL(0).floor(12).put(21, 11, 'C').fill(2, 12, 16, 12, 'I').put(8, 11, 'q')
      .put(6, 3, 'j').put(12, 3, 'j').block(3, 9, 4).put(4, 8, 'r'))
c1 = (S((3, 2)).ceil(2).floor(12, 0, 3).spikes(4, 25).floor(13, 4, 25).floor(12, 26, 31).put(5, 10, '1').put(9, 9, '2').put(13, 9, '3')
      .put(17, 9, '1').put(21, 10, '2').wallR(31).pit(28, 30).put(15, 4, 'b'))
d0 = (S((3, 3)).fill(0, 0, 27, 0).fill(31, 0, 31, 0).wallL(0).floor(12).fill(0, 12, 31, 12, 'I').put(29, 11, 'h').put(16, 11, 'o')
      .block(8, 3, 6).put(9, 4, 'j').put(12, 4, 'j').put(22, 11, 'w'))
d1 = (S((4, 3)).floor(12).wallR(31).fill(4, 12, 14, 12, 'I').put(8, 11, 'g').block(16, 9, 4).put(17, 8, 'a').put(26, 11, 'G'))
s41 = stage('4-1', 'Frozen Descent', 'frost', 'glacier', 'Ice floors and icicles', [a0, a1, b0, b1, c0, c1, d0, d1])

# ── 4-2 Crystal Shaft: up the crevasse into the Frost Golem's cave ──
e0 = (S((0, 3)).wallL(0).floor(12).put(3, 11, 'P').fill(8, 12, 20, 12, 'I').put(14, 11, 'w').beam(20, 9, 5).coins(20, 8, 3))
e1 = (S((1, 3)).floor(12).block(14, 0, 6, 9).ladder(16, 0, 11).wallR(31).put(25, 11, 'g').put(7, 11, 'q').block(22, 2, 6).put(24, 3, 'j').put(26, 3, 'j'))
f1 = (S((1, 2)).wallL(0).wallR(31).fill(0, 0, 31, 0).fill(0, 14, 31, 14).ladder(16, 11, 14).block(12, 11, 9).put(16, 11, 'H')
      .block(22, 8, 6).fill(22, 8, 27, 8, 'I').block(13, 5, 7).ladder(16, 0, 4).put(25, 1, 'j').put(18, 1, 'j').put(4, 10, 'h').put(7, 7, 'b').put(23, 6, 'r'))
f2 = (S((1, 1), wind=-1).wallL(0).wallR(31).fill(0, 0, 31, 0).fill(0, 14, 31, 14).ladder(16, 11, 14).block(13, 11, 8).put(16, 11, 'H')
      .block(6, 8, 6).block(13, 5, 5).block(19, 3, 6).ladder(22, 0, 2).put(14, 2, 'j').put(26, 9, 'b').put(8, 6, 'r').spikes(1, 12, 13).spikes(21, 30, 13))
g0 = (S((1, 0)).wallL(0).floor(12).ladder(22, 12, 14).fill(0, 12, 21, 12, 'I').put(25, 11, 'C').put(10, 11, 'g').block(4, 3, 7).put(6, 4, 'j').put(9, 4, 'j'))
g1 = (S((2, 0)).floor(12).door(31).fill(31, 0, 31, 8).put(6, 11, 'q').pit(12, 15).spikes(12, 15, 14).put(20, 11, 'w').block(17, 3, 8).put(19, 4, 'j').put(22, 4, 'j').put(26, 10, 'h'))
mb4 = S((3, 0), newSec=True, boss='frostgolem').floor(12).fill(0, 12, 31, 12, 'I').fill(0, 0, 0, 8).wallR(31).door(31).beam(5, 9, 4).beam(23, 9, 4).put(16, 11, 'k')
x4 = S((4, 0), newSec=True).floor(12).fill(0, 0, 0, 8).wallR(31).beam(4, 9, 3).beam(10, 6, 3).put(11, 5, 'r').coins(14, 11, 3).put(25, 11, 'G')
s42 = stage('4-2', 'Crystal Shaft', 'frost', 'glacier', 'Mini-boss: Frost Golem', [e0, e1, f1, f2, g0, g1, mb4, x4])

# ── 4-3 Glacier Crown: the blizzard plateau, then down into the ice palace ──
h0 = (S((0, 0), wind=1).wallL(0).floor(12).put(3, 11, 'P').fill(6, 12, 30, 12, 'I').pit(14, 16).put(20, 11, 'w').beam(9, 9, 4).coins(9, 8, 2).put(26, 11, 'g'))
h1 = (S((1, 0), wind=1).floor(12).pit(4, 24).spikes(4, 24, 14).put(5, 10, '|').put(6, 10, 'm').put(23, 10, '|').put(14, 4, 'b').put(14, 7, 'r'))
h2 = (S((2, 0), wind=1).floor(12).wallR(31).fill(0, 12, 31, 12, 'I').put(10, 11, 'q').pit(24, 26).put(18, 11, 'h').block(14, 3, 6).put(15, 4, 'j').put(18, 4, 'j'))
i1 = (S((2, 1)).fill(0, 0, 23, 0).fill(27, 0, 31, 0).wallL(0).wallR(31).block(20, 4, 11).put(14, 7, 'b').block(8, 8, 10).fill(8, 8, 17, 8, 'I')
      .put(12, 7, 'g').floor(12).pit(2, 4).put(29, 10, 't').put(18, 1, 'j').put(10, 4, 'r'))
j0 = (S((2, 2)).ceil(2).clear(2, 0, 4, 2).wallL(0).floor(12).put(8, 11, 'C').fill(10, 12, 28, 12, 'I').put(16, 3, 'j').put(20, 3, 'j').put(24, 3, 'j').put(18, 11, 'o'))
j1 = (S((3, 2)).ceil(2).floor(12).door(31).fill(31, 0, 31, 8).put(8, 11, 'q').block(14, 9, 4).put(15, 8, 'a').put(10, 3, 'j').put(22, 3, 'j').put(26, 10, 'h').put(16, 6, 'r'))
bs4 = S((4, 2), newSec=True, boss='frost').ceil(1).floor(12).fill(0, 0, 0, 8).wallR(31).beam(5, 9, 4).beam(23, 9, 4).put(22, 11, 'K')
s43 = stage('4-3', 'Glacier Crown', 'frost', 'glacier', 'Boss: Frost Colossus', [h0, h1, h2, i1, j0, j1, bs4])

write(os.path.join(os.path.dirname(__file__), '..', 'src', 'stages_w4.js'), 3, [s41, s42, s43], 'World 4: Glacier Crown')
