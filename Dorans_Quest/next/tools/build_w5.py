"""World 5: Venomous Wilds (rebuilt). Acid bogs crossed on sinking logs, a dark spore cave with mushroom springs over an
acid lake, and a treetop canopy above a bottomless forest, climbing through a hollow trunk to the Venom Queen."""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from painter import A, stage, write

F = '#' * 32
def sp(n): return ' ' * n
def w(n): return '#' * n
def acid(n): return '~' * n

# ── 5-1 Acid Marsh: bog, up the great tree, across the branches, down into the roots ──
s51 = stage('5-1', 'Acid Marsh', 'venom', 'blight', 'Sinking logs over acid', [
    A((0, 1), ['#', '#', '#', '#' + sp(25) + 's', '#', '#', '#', '#',
               '#' + sp(8) + '$ $' + sp(9) + '$ $',
               '#', '#' + sp(15) + 'g',
               '#  P' + sp(8) + w(9),
               w(9) + sp(3) + w(9) + sp(3) + w(8),
               w(9) + acid(3) + w(9) + acid(3) + w(8), w(9) + acid(3) + w(9) + acid(3) + w(8)]),
    A((1, 1), ['', '', '', '', sp(14) + 'b', '', '', sp(13) + 'r', '', '', '',
               sp(6) + 'f' + sp(4) + 'f' + sp(4) + 'f' + sp(4) + 'f' + sp(3) + 'f',
               w(4) + sp(24) + w(4), w(4) + acid(24) + w(4), w(4) + acid(24) + w(4)]),
    A((2, 1), [w(19) + 'H' + w(12)] + [sp(19) + 'H' + w(6) + sp(5) + '#'] * 4 +
              [sp(7) + 'h' + sp(11) + 'H' + w(6) + sp(5) + '#',
               sp(5) + w(6) + sp(8) + 'H' + w(6) + sp(5) + '#'] +
              [sp(19) + 'H' + w(6) + sp(5) + '#'] * 4 +
              [sp(8) + 'S' + sp(5) + 'q' + sp(4) + 'H' + w(6) + sp(5) + '#',
               F, F, F]),
    A((2, 0), ['#', '#', '#', '#', '#', '#', '#', '#', '#   r', '# ' + w(6), '#',
               '#' + sp(12) + 'g' + sp(10) + 'a',
               w(19) + 'H' + w(12), w(19) + 'H' + w(12), w(19) + 'H' + w(12)]),
    A((3, 0), ['', '', sp(16) + 's', sp(22) + 'b', sp(11) + 'b', '', '', '', '',
               sp(13) + '====',
               sp(7) + '====' + sp(8) + '====',
               sp(25) + '====',
               w(5) + sp(24) + w(3), w(5) + sp(24) + w(3), w(5) + sp(24) + w(3)]),
    A((4, 0), [sp(31) + '#'] * 11 + [sp(5) + 'h' + sp(6) + 'o' + sp(18) + '#',
               w(26) + sp(3) + w(3), w(26) + sp(3) + w(3), w(26) + sp(3) + w(3)]),
    A((4, 1), [w(26) + sp(3) + w(3)] * 3 + ['#' + sp(9) + 's', '#', '#', '#', '#', '#', '#', '#',
               '#' + sp(14) + 'g' + sp(6) + 'C',
               w(6) + sp(7) + w(19), w(6) + acid(7) + w(19), w(6) + acid(7) + w(19)]),
    A((5, 1), ['', '', '', sp(15) + 'r', sp(24) + 'b', '',
               sp(9) + '|' + sp(5) + '|' + sp(5) + '|', '', '', '',
               sp(8) + 'n' + sp(5) + 'n' + sp(5) + 'n' + sp(5) + w(6),
               sp(9) + '|' + sp(5) + '|' + sp(5) + '|' + sp(4) + w(6),
               w(6) + sp(20) + w(6), w(6) + acid(20) + w(6), w(6) + acid(20) + w(6)]),
    A((6, 1), [sp(31) + '#'] * 9 + [sp(14) + 'q' + sp(12) + 'G' + sp(3) + '#',
               w(8) + sp(3) + w(21), w(8) + sp(3) + w(21),
               w(8) + acid(3) + w(21), w(8) + acid(3) + w(21), w(8) + acid(3) + w(21)]),
])

# ── 5-2 Spore Hollow: down through the mycelium into the brood's nest ──
s52 = stage('5-2', 'Spore Hollow', 'venom', 'blight', 'Mini-boss: Brood Mother', [
    A((0, 0), ['#', '#', '#', '#' + sp(21) + 'r', '#' + sp(19) + '======', '#', '#', '#',
               '#' + sp(10) + '$ $', '#' + sp(9) + '=====', '#',
               '#  P' + sp(12) + 'S' + sp(8) + 'g',
               F, F, F]),
    A((1, 0), [sp(31) + '#', sp(31) + '#', sp(12) + 's' + sp(18) + '#'] + [sp(31) + '#'] * 5 +
              [sp(9) + 'a' + sp(21) + '#',
               sp(8) + w(4) + sp(19) + '#', sp(8) + w(4) + sp(19) + '#',
               sp(8) + w(4) + sp(8) + 'q' + sp(10) + '#',
               w(27) + sp(3) + w(2), w(27) + sp(3) + w(2), w(27) + sp(3) + w(2)]),
    A((1, 1), [w(27) + sp(3) + w(2),
               '#' + sp(30) + '#', '#' + sp(30) + '#',
               '#' + sp(10) + 'b' + sp(19) + '#',
               '#' + sp(30) + '#',
               '#' + sp(21) + w(9) + '#',
               '#' + sp(30) + '#', '#' + sp(30) + '#', '#' + sp(30) + '#',
               '#' + sp(2) + w(18) + sp(10) + '#',
               '#' + sp(30) + '#', '#' + sp(30) + '#',
               w(4) + sp(3) + w(2) + sp(22) + '#',
               w(4) + sp(3) + w(2) + acid(22) + '#', w(4) + sp(3) + w(2) + acid(22) + '#']),
    A((1, 2), [w(4) + sp(3) + w(25), '#' + sp(19) + 's', '#', '#', '#',
               '#' + sp(13) + 'r',
               '#' + sp(11) + '=====' + sp(7) + '=====',
               '#' + sp(18) + 'f',
               '#', '#', '#',
               '#' + sp(7) + 'S',
               w(9), w(9) + acid(23), w(9) + acid(23)], dark=True),
    A((2, 2), [F, F, sp(20) + 's', sp(28) + 'r', '', '',
               w(5), w(5), w(5), w(10), w(10),
               w(10) + sp(2) + 'C' + sp(3) + 'g' + sp(7) + 'g' + sp(3) + 'S',
               F, F, F], dark=True),
    A((3, 2), [w(26) + 'H' + w(5)] + [sp(26) + 'H' + sp(4) + '#'] * 7 +
              [sp(19) + 'a' + sp(6) + 'H' + sp(4) + '#',
               sp(18) + w(4) + sp(4) + 'H' + sp(4) + '#',
               sp(26) + 'H' + sp(4) + '#',
               sp(26) + 'H' + sp(4) + '#',
               w(10) + sp(3) + w(19), w(10) + acid(3) + w(19), w(10) + acid(3) + w(19)], dark=True),
    A((3, 1), [F] + ['#' + sp(30) + '#'] * 6 + ['#' + sp(27) + 'F' + sp(2) + '#', '#' + sp(30) + '#',
               '#' + sp(30) + 'D', '#' + sp(30) + 'D',
               '#' + sp(3) + 'h' + sp(26) + 'D',
               w(26) + 'H' + w(5), w(26) + 'H' + w(5), w(26) + 'H' + w(5)]),
    A((4, 1), ['#' + sp(30) + '#'] * 8 +
              ['#  ====' + sp(18) + '====  #',
               sp(31) + 'D',
               sp(16) + 'k' + sp(14) + 'D',
               sp(10) + w(12) + sp(9) + 'D',
               F, F, F], newSec=True, boss='brood'),
    A((5, 1), ['#' + sp(30) + '#'] * 9 + [sp(26) + 'G' + sp(4) + '#',
               sp(24) + w(8),
               sp(8) + '$ $ $' + sp(11) + w(8),
               F, F, F], newSec=True),
])

# ── 5-3 Tangled Canopy: treetops over a bottomless forest, up the hollow trunk to the Venom Queen ──
s53 = stage('5-3', 'Tangled Canopy', 'venom', 'blight', 'Boss: Venom Queen', [
    A((0, 0), [w(2), w(2), w(2) + sp(26) + 'r', w(2) + sp(24) + '======', w(2), w(2), w(2), w(2), w(2),
               w(2) + sp(2) + 'P' + sp(6) + '====' + sp(4) + 'g' + sp(2) + 'S',
               w(9) + sp(8) + w(8) + sp(2) + w(5),
               w(9) + sp(8) + w(8) + sp(2) + w(5),
               w(2), w(2), w(2)]),
    A((1, 0), ['', sp(20) + 's', sp(13) + 'H',
               '=' * 12 + ' ' + 'H' + w(4),
               sp(13) + 'H' + w(4) + sp(9) + 'b',
               sp(13) + 'H' + w(4),
               sp(13) + 'H' + w(4) + '=====',
               sp(13) + 'H' + w(4),
               sp(13) + 'H' + w(4),
               sp(8) + 'g' + sp(4) + 'H' + w(4) + sp(7) + '=======',
               w(18), w(18),
               sp(14) + w(4), sp(14) + w(4), sp(14) + w(4)]),
    A((2, 0), ['', '', sp(16) + 'b', '', '', sp(13) + 'r', '', '',
               sp(13) + 'f' + sp(14) + 'a',
               w(5) + sp(3) + 'f' + sp(9) + 'f' + sp(3) + w(10),
               w(5) + sp(17) + w(10),
               '', '', '', '']),
    A((3, 0), [sp(6) + w(2), sp(6) + w(2) + sp(4) + 'r', sp(6) + w(2),
               sp(6) + w(2) + sp(8) + w(6) + 'H' + w(3) + '======',
               sp(6) + w(2) + sp(14) + 'H' + ' ' + w(2),
               sp(6) + w(2) + sp(14) + 'H' + ' ' + w(2),
               sp(22) + 'H' + ' ' + w(2),
               sp(22) + 'H' + ' ' + w(2),
               sp(12) + 'S' + sp(5) + 'g' + sp(3) + 'H' + ' ' + w(2),
               w(26), w(26),
               sp(6) + w(20), sp(6) + w(20), sp(6) + w(20), sp(6) + w(20)]),
    A((4, 0), [sp(31) + '#', sp(10) + 's' + sp(20) + '#', sp(31) + '#',
               '======' + sp(25) + '#',
               sp(31) + '#',
               sp(20) + 'b' + sp(10) + '#',
               sp(8) + '=====' + sp(18) + '#',
               sp(31) + '#', sp(31) + '#',
               sp(14) + '=====' + sp(12) + 'D',
               sp(31) + 'D',
               sp(24) + 'C' + sp(6) + 'D',
               sp(21) + w(11), sp(21) + w(11), sp(21) + w(11)]),
    A((5, 0), ['#' + sp(30) + '#'] * 8 +
              ['#' + sp(5) + '====' + sp(11) + '====' + sp(6) + '#',
               sp(31) + '#', sp(31) + '#',
               sp(22) + 'K' + sp(8) + '#',
               F, F, F], newSec=True, boss='venom'),
])

write(os.path.join(os.path.dirname(__file__), '..', 'src', 'stages_w5.js'), 4, [s51, s52, s53], 'World 5: Venomous Wilds (rebuilt)')
