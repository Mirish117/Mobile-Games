"""World 9: Tempest Spires (rebuilt). Wind gusts that come and go, lightning columns (L) on a strike cycle, sky bridges
over open air, a dark lightning gallery, and a climb up the outside of the Gale Tower to the Storm Herald."""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from painter import A, stage, write

F = '#' * 32
def sp(n): return ' ' * n
def w(n): return '#' * n

# ── 9-1 Wind Bridges: up the cliff, across the gale bridge, down the far side ──
s91 = stage('9-1', 'Wind Bridges', 'storm', 'tempest', 'Gusts and lightning over open sky', [
    A((0, 1), ['#', '#', '#', '#', '#', '#', '#' + sp(16) + '$ $', '#', '#',
               '#',
               '#' + sp(9) + w(6) + sp(9) + 'g',
               '#  P' + sp(6) + w(6) + sp(3) + w(13),
               w(16) + sp(3) + w(13), w(16) + sp(3) + w(13), w(16) + sp(3) + w(13)], wind=1),
    A((1, 1), [w(24) + 'H' + w(7),
               sp(10) + 'L' + sp(5) + 'L' + sp(7) + 'H' + sp(6) + '#'] +
              [sp(24) + 'H' + sp(6) + '#'] * 9 +
              [sp(5) + 'q' + sp(18) + 'H' + sp(6) + '#',
               w(13) + '^^^' + w(16), F, F], wind=1),
    A((1, 0), ['#', '#', '#', '#', '#     r', '#   ' + w(6) + '   |', '#', '#', '#', '#',
               '#' + sp(11) + 'n',
               '#' + sp(12) + '|' + sp(4) + 'g',
               w(24) + 'H' + w(7), w(24) + 'H' + w(7), w(24) + 'H' + w(7)], wind=-1),
    A((2, 0), [sp(9) + 'L' + sp(7) + 'L' + sp(7) + 'L', '', '', '', sp(24) + 'b', '', '',
               sp(17) + 'r', '', '',
               sp(14) + '======',
               sp(6) + '======' + sp(10) + '======',
               w(4) + sp(26) + w(2), w(4) + sp(26) + w(2), w(4) + sp(26) + w(2)], wind=-1),
    A((3, 0), [sp(31) + '#'] * 8 + [sp(10) + 'a' + sp(20) + '#',
               sp(9) + w(4) + sp(18) + '#', sp(9) + w(4) + sp(18) + '#',
               sp(4) + 'h' + sp(4) + w(4) + sp(18) + '#',
               w(20) + sp(4) + w(8), w(20) + sp(4) + w(8), w(20) + sp(4) + w(8)], wind=-1),
    A((3, 1), [w(20) + sp(4) + w(8), '#' + sp(11) + 'L', '#', '#', '#', '#', '#', '#', '#', '#', '#',
               '#' + sp(6) + 'g' + sp(18) + 'C',
               F, F, F]),
    A((4, 1), [sp(16) + 'L' + sp(5) + 'L', '', '', '', '', sp(20) + 'b', '', '', sp(13) + 'r', '', '',
               sp(12) + 'xxx' + sp(9) + 'xxx',
               w(4) + sp(2) + 'xxx' + sp(9) + 'xxx' + sp(8) + w(3),
               w(4) + sp(25) + w(3), w(4) + sp(25) + w(3)]),
    A((5, 1), [sp(31) + '#'] * 11 + [sp(16) + 'q' + sp(10) + 'G' + sp(3) + '#', F, F, F]),
])

# ── 9-2 Lightning Gallery: lightning rods in the halls, a dark storm cellar, the Storm Wraith ──
s92 = stage('9-2', 'Lightning Gallery', 'storm', 'tempest', 'Mini-boss: Storm Wraith', [
    A((0, 0), [F, F, '#' + sp(11) + 'L' + sp(9) + 'L', '#', '#', '#',
               '#' + sp(15) + 'r', '#', '#',
               '#' + sp(13) + '=====', '#',
               '#  P' + sp(14) + 'g',
               F, F, F]),
    A((1, 0), [F, F, sp(8) + 'L' + sp(5) + 'L' + sp(5) + 'L' + sp(10) + '#'] + [sp(31) + '#'] * 5 +
              [sp(16) + 'r' + sp(14) + '#', sp(31) + '#', sp(31) + '#',
               sp(11) + 'q' + sp(19) + '#',
               w(26) + sp(4) + w(2), w(26) + sp(4) + w(2), w(26) + sp(4) + w(2)]),
    A((1, 1), [w(26) + sp(4) + w(2), '#' + sp(9) + 'L', '#', '#', '#', '#', '#', '#', '#', '#', '#',
               '#' + sp(4) + 'h' + sp(14) + 'g',
               F, F, F], dark=True),
    A((2, 1), [F, sp(12) + 'L' + sp(7) + 'L', '', '', '', '', '', sp(16) + 'r', '', '',
               sp(4) + '|m' + sp(20) + '|',
               '',
               w(5) + '^' * 22 + w(5), F, F], dark=True),
    A((3, 1), [F, sp(10) + 'L' + sp(7) + 'L' + sp(12) + '#'] + [sp(31) + '#'] * 3 + [sp(22) + 'b' + sp(8) + '#'] +
              [sp(31) + '#'] * 3 +
              [sp(31) + 'D', sp(31) + 'D',
               sp(4) + 'C' + sp(10) + 'w' + sp(15) + 'D',
               F, F, F], dark=True),
    A((4, 1), [F] + ['#' + sp(30) + '#'] * 7 +
              ['#' + sp(5) + '====' + sp(11) + '====' + sp(6) + '#',
               sp(31) + 'D', sp(31) + 'D',
               sp(16) + 'k' + sp(14) + 'D',
               F, F, F], newSec=True, boss='stormwraith'),
    A((5, 1), [F] + ['#' + sp(30) + '#'] * 8 +
              [sp(26) + 'G' + sp(4) + '#',
               sp(24) + w(8),
               sp(4) + '$ $ $' + sp(15) + w(8),
               F, F, F], newSec=True),
])

# ── 9-3 Gale Tower: up the outside of the tower against the gusts to the Storm Herald ──
s93 = stage('9-3', 'Gale Tower', 'storm', 'tempest', 'Boss: Storm Herald', [
    A((0, 3), [w(26) + 'H' + w(5),
               '#' + sp(15) + 'L' + sp(9) + 'H' + sp(4) + '#'] +
              ['#' + sp(25) + 'H' + sp(4) + '#'] * 7 +
              ['#' + sp(7) + '======' + sp(12) + 'H' + sp(4) + '#',
               '#' + sp(25) + 'H' + sp(4) + '#',
               '#  P' + sp(14) + 'g' + sp(7) + 'H' + sp(4) + '#',
               F, F, F], wind=1),
    A((0, 2), [w(4) + 'H' + w(27),
               '#' + sp(3) + 'H' + sp(14) + 'L' + sp(11) + '#',
               '#' + sp(3) + 'H' + sp(26) + '#',
               '# ' + w(6) + sp(3) + 'r' + sp(19) + '#',
               '#' + sp(30) + '#', '#' + sp(30) + '#',
               '#' + sp(8) + 'xxxxx' + sp(17) + '#',
               '#' + sp(30) + '#', '#' + sp(30) + '#',
               '#' + sp(15) + w(7) + sp(8) + '#',
               '#' + sp(30) + '#', '#' + sp(30) + '#',
               w(26) + 'H' + w(5), w(26) + 'H' + w(5), w(26) + 'H' + w(5)], wind=-1),
    A((0, 1), [F, '#' + sp(9) + 'L' + sp(5) + 'L', '#', '#', '#', '#', '#', '#', '#', '#', '#',
               '#' + sp(19) + 'g',
               w(4) + 'H' + w(7) + '^^^' + w(17), w(4) + 'H' + w(27), w(4) + 'H' + w(27)], wind=1),
    A((1, 1), [w(26) + 'H' + w(5)] + [sp(26) + 'H' + sp(4) + '#'] * 3 +
              [sp(14) + 'b' + sp(11) + 'H' + sp(4) + '#'] + [sp(26) + 'H' + sp(4) + '#'] * 5 +
              [sp(15) + '====' + sp(7) + 'H' + sp(4) + '#',
               sp(9) + '====' + sp(13) + 'H' + sp(4) + '#',
               w(7) + sp(14) + w(11), w(7) + sp(14) + w(11), w(7) + sp(14) + w(11)], wind=1),
    A((1, 0), ['#' + sp(17) + 'L', '#', '#', '#', '#', '#', '#', '#', '#',
               '#' + sp(7) + 'r', '#',
               '#' + sp(15) + 'q',
               w(6) + '^' * 5 + w(15) + 'H' + w(5), w(26) + 'H' + w(5), w(26) + 'H' + w(5)], wind=-1),
    A((2, 0), [sp(8) + 'L' + sp(7) + 'L' + sp(7) + 'L' + sp(6) + '#'] + [sp(31) + '#'] * 8 +
              [sp(20) + 'r' + sp(10) + 'D', sp(31) + 'D',
               sp(4) + 'h' + sp(8) + 'g' + sp(17) + 'D',
               F, F, F], wind=-1),
    A((3, 0), ['#' + sp(30) + '#'] * 9 +
              [sp(7) + '======' + sp(4) + '======' + sp(8) + '#',
               sp(31) + '#',
               sp(22) + 'K' + sp(8) + '#',
               F, F, F], newSec=True, boss='storm'),
])

write(os.path.join(os.path.dirname(__file__), '..', 'src', 'stages_w9.js'), 8, [s91, s92, s93], 'World 9: Tempest Spires (rebuilt)')
