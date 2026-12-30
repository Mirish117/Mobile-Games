"""World 7: Drowned Cathedral (rebuilt). Underwater: Doran swims, so these stages are about threading spiked passages,
saw-guarded channels, currents that push you about, and crushers in flooded halls."""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from painter import A, stage, write

F = '#' * 32
def sp(n): return ' ' * n
def w(n): return '#' * n

# ── 7-1 Sunken Nave: down through the cistern and its current tunnel ──
s71 = stage('7-1', 'Sunken Nave', 'underwater', 'tide', 'Swim the flooded nave', [
    A((0, 0), ['#' + sp(19) + '##', '#' + sp(19) + '##', '#' + sp(13) + '$ $' + sp(3) + '##', '#' + sp(19) + '##',
               '#' + sp(9) + '^^' + sp(8) + '##',
               '#' + sp(9) + '##' + sp(8) + '##', '#' + sp(9) + '##' + sp(8) + '##',
               '#' + sp(9) + '##' + sp(8) + 'vv',
               '#' + sp(9) + '##', '#' + sp(9) + '##', '#' + sp(9) + '##',
               '#  P' + sp(6) + '##' + sp(3) + 'g' + sp(10) + 'g',
               F, F, F]),
    A((1, 0), ['', '', sp(12) + '|' + sp(6) + '|', '', '', sp(16) + 'r',
               sp(12) + 'Z' + sp(6) + 'Z', '', '', '',
               sp(12) + '|' + sp(6) + '|', sp(27) + 'b',
               w(8) + '^' * 16 + w(8), F, F]),
    A((2, 0), [sp(31) + '#'] * 8 + [sp(25) + 'a' + sp(5) + '#',
               sp(24) + w(4) + sp(3) + '#', sp(24) + w(4) + sp(3) + '#',
               sp(5) + 'h' + sp(18) + w(4) + sp(3) + '#',
               w(14) + sp(4) + w(14), w(14) + sp(4) + w(14), w(14) + sp(4) + w(14)]),
    A((2, 1), [w(14) + sp(4) + w(14), '#' + sp(19) + 'v' * 12, '#', '#', '#', '#', '#', '#', '#', '#',
               '#' + sp(7) + '^^' + sp(10) + '^^',
               '#' + sp(7) + '##' + sp(4) + 'g' + sp(5) + '##' + sp(4) + 'C',
               F, F, F], wind=1),
    A((3, 1), [F, F, F, F,
               sp(6) + 'v' * 20 + sp(6),
               sp(16) + '|', '', sp(10) + 'r' + sp(5) + 'Z', '', sp(16) + '|',
               sp(6) + '^' * 20,
               sp(6) + w(20),
               F, F, F], wind=1),
    A((4, 1), [F] + [sp(31) + '#'] * 10 + [sp(10) + 'q' + sp(20) + '#',
               w(24) + sp(4) + w(4), w(24) + sp(4) + w(4), w(24) + sp(4) + w(4)], wind=1),
    A((4, 2), [w(24) + sp(4) + w(4), '#', '#', '#', '#' + sp(11) + '|', '#', '#', '#' + sp(11) + 'Z', '#',
               '#' + sp(15) + 'r', '#', '#' + sp(11) + '|',
               w(6) + '^' * 15 + w(11), F, F]),
    A((5, 2), [sp(20) + w(4)] * 3 + [sp(12) + 's' + sp(7) + w(4)] + [sp(20) + w(4)] * 2 +
              [sp(8) + '^^^^' + sp(8) + w(4),
               sp(8) + w(4) + sp(8) + w(4),
               sp(8) + w(4) + sp(8) + 'vvvv',
               sp(8) + w(4), sp(8) + w(4),
               sp(8) + w(4) + sp(4) + 'g' + sp(9) + 'g',
               F, F, F]),
    A((6, 2), [sp(31) + '#'] * 4 + [sp(14) + 'b' + sp(16) + '#'] + [sp(31) + '#'] * 2 +
              [sp(10) + '$ $ $' + sp(16) + '#'] + [sp(31) + '#'] * 3 +
              [sp(27) + 'G' + sp(3) + '#', F, F, F]),
])

# ── 7-2 Flooded Crypts: up a spiked shaft, through the ossuary, down the drain to the Drowned Knight ──
s72 = stage('7-2', 'Flooded Crypts', 'underwater', 'tide', 'Mini-boss: Drowned Knight', [
    A((0, 1), [F, '#', '#', '#', '#', '#' + sp(10) + '$ $ $', '#', '#', '#', '#', '#',
               '#  P' + sp(12) + 'g',
               w(20) + '^' * 5 + w(7), F, F], dark=True),
    A((1, 1), [w(20) + sp(6) + w(6)] * 4 +
              ['v' * 20 + sp(6) + 'v' * 5 + '#'] + [sp(31) + '#'] * 3 +
              [sp(3) + '|' + sp(3) + 'z' + sp(10) + '|' + sp(12) + '#'] + [sp(31) + '#'] * 2 +
              [sp(12) + 'g' + sp(18) + '#'] + [F, F, F], dark=True),
    A((1, 0), ['#', '#', '#', '# ' + 'v' * 8,
               '# ^' + sp(6) + '^' + sp(16) + 'b',
               '# ^' + sp(6) + '^',
               '# ^  r   ^',
               '# ^' + sp(6) + '^',
               '# ^', '# ^',
               '# ' + '^' * 8,
               '#' + sp(14) + 'g',
               w(20) + sp(6) + w(6), w(20) + sp(6) + w(6), w(20) + sp(6) + w(6)], dark=True),
    A((2, 0), ['', sp(14) + 'XX' + sp(6) + 'XX', sp(14) + 'XX' + sp(6) + 'XX', '', '', '', '', '', '', '', '',
               sp(6) + 'q' + sp(11) + 'g' + sp(9) + 'C',
               F, F, F], dark=True),
    A((3, 0), [sp(31) + '#'] * 6 + [sp(8) + '|' + sp(3) + 'z' + sp(10) + '|' + sp(7) + '#'] + [sp(31) + '#'] * 4 +
              [sp(5) + 'h' + sp(25) + '#',
               w(24) + sp(4) + w(4), w(24) + sp(4) + w(4), w(24) + sp(4) + w(4)], dark=True),
    A((3, 1), [w(24) + sp(4) + w(4),
               '#' + sp(30) + '#', '#' + sp(30) + '#',
               '#' + sp(6) + 'b' + sp(23) + '#',
               '#' + sp(30) + '#',
               '#' + sp(13) + w(17) + '#',
               '#' + sp(29) + '^#',
               '#' + sp(4) + 'r' + sp(24) + '^#',
               '#' + sp(29) + '^#',
               '#' + w(20) + sp(9) + '^#',
               '#' + sp(29) + '^#', '#' + sp(29) + '^#',
               w(22) + sp(4) + w(6), w(22) + sp(4) + w(6), w(22) + sp(4) + w(6)], wind=1, dark=True),
    A((3, 2), [w(22) + sp(4) + w(6)] + [w(22) + sp(10)] * 5 +
              ['v' * 22 + sp(10),
               '#', '#',
               '# r |  z' + sp(11) + '|',
               '#',
               '#' + sp(26) + 'g',
               '^' * 22 + w(10),
               F, F], dark=True),
    A((4, 2), [F, sp(12) + 'v' * 13 + sp(6) + '#'] + [sp(31) + '#'] * 7 +
              [sp(31) + 'D', sp(31) + 'D',
               sp(8) + 'C' + sp(10) + 'q' + sp(11) + 'D',
               F, F, F], dark=True),
    A((5, 2), ['#' + sp(30) + '#'] * 6 + ['#   =====' + sp(14) + '=====   #'] + ['#' + sp(30) + '#'] * 2 + [sp(31) + 'D',
               sp(31) + 'D',
               sp(16) + 'k' + sp(14) + 'D',
               F, F, F], newSec=True, boss='drowned'),
    A((6, 2), ['#' + sp(30) + '#'] * 9 + [sp(26) + 'G' + sp(4) + '#',
               sp(22) + w(10),
               sp(9) + '$ $ $' + sp(8) + w(10),
               F, F, F], newSec=True),
])

# ── 7-3 Floodgate: through the sluices against the current to the Leviathan ──
s73 = stage('7-3', 'Floodgate', 'underwater', 'tide', 'Boss: Leviathan', [
    A((0, 0), [F, F, '#', '#', '#', '#', '#' + sp(12) + '$ $ $', '#', '#', '#', '#',
               '#  P' + sp(14) + 'g',
               w(22) + '^' * 5 + w(5), F, F]),
    A((1, 0), [F, F] + [sp(6) + w(3) + sp(13) + w(3)] * 2 + [sp(6) + w(3) + sp(6) + 'r' + sp(6) + w(3)] +
              [sp(6) + w(3) + sp(13) + w(3),
               sp(6) + 'vvv' + sp(13) + 'vvv',
               '',
               sp(14) + '^^^',
               sp(14) + w(3), sp(14) + w(3),
               sp(14) + w(3) + sp(10) + 'g',
               F, F, F], wind=-1),
    A((2, 0), [F, F, sp(8) + '|' + sp(7) + '|' + sp(7) + '|', '', '',
               sp(8) + 'Z' + sp(15) + 'Z', '', '', sp(16) + 'Z', '', '',
               sp(3) + 'C' + sp(4) + '|' + sp(7) + '|' + sp(7) + '|',
               F, F, F]),
    A((3, 0), [F, F] + [sp(26) + w(2)] * 6 + [sp(26) + 'vv',
               sp(7) + 'r', '',
               sp(10) + 'g' + sp(8) + 'g',
               w(4) + '^' * 6 + w(10) + '^' * 6 + w(6), F, F], wind=1),
    A((4, 0), [F, F, sp(24) + 'XX', sp(24) + 'XX', sp(8) + 's' + sp(10) + 's', '', sp(14) + 'b', '', sp(19) + 'r', '', '',
               sp(4) + 'h' + sp(15) + 'q',
               F, F, F]),
    A((5, 0), [F, F, sp(8) + 'v' * 17 + sp(6) + '#'] + [sp(31) + '#'] * 6 +
              [sp(31) + 'D', sp(31) + 'D',
               sp(6) + 'w' + sp(14) + 'q' + sp(9) + 'D',
               F, F, F]),
    A((6, 0), [F] + ['#' + sp(30) + '#'] * 8 + [sp(31) + '#',
               sp(4) + w(3) + sp(17) + w(3) + sp(4) + '#',
               sp(4) + w(3) + sp(10) + 'K' + sp(6) + w(3) + sp(4) + '#',
               F, F, F], newSec=True, boss='leviathan'),
])

write(os.path.join(os.path.dirname(__file__), '..', 'src', 'stages_w7.js'), 6, [s71, s72, s73], 'World 7: Drowned Cathedral (rebuilt)')
