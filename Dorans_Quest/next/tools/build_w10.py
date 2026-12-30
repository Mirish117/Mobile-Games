"""World 10: Hallowed Necropolis (rebuilt), the final world. A moonlit graveyard down into dark catacombs that double back
under it, bone bridges and a belfry to the Bone Knight, then the Processional Way: tomb-lid crushers, a lightning
cloister, a wind-swept bridge and a timed-block crypt before the Hollow Night King."""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from painter import A, stage, write

F = '#' * 32
def sp(n): return ' ' * n
def w(n): return '#' * n
def ice(n): return 'I' * n

# ── 10-1 Crypt Traps: graveyard, down the bone shaft, back under the graves, out through the deep crypt ──
s101 = stage('10-1', 'Crypt Traps', 'graveyard', 'necropolis', 'Down into the catacombs', [
    A((0, 0), ['#', '#', '#' + sp(25) + 's', '#', '#' + sp(17) + 'b', '#', '#', '#',
               '#' + sp(12) + '$ $ $', '#', '#',
               '#  P' + sp(6) + '#' + sp(5) + '#' + sp(5) + 'g',
               F, F, F]),
    A((1, 0), ['', '', '', '', '', '', '', '', sp(12) + 'a',
               sp(11) + w(3) + sp(2) + 'r',
               sp(11) + w(3),
               sp(11) + w(3) + sp(6) + 'g',
               w(6) + sp(3) + w(6) + sp(3) + w(6) + sp(3) + w(5),
               w(6) + sp(3) + w(6) + sp(3) + w(6) + sp(3) + w(5),
               w(6) + sp(3) + w(6) + sp(3) + w(6) + sp(3) + w(5)]),
    A((2, 0), [sp(31) + '#'] * 3 + [sp(20) + w(12), sp(20) + w(12)] + [sp(20) + '#' + sp(10) + '#'] * 4 +
              [sp(31) + '#', sp(31) + '#',
               sp(8) + 'q' + sp(14) + 'h' + sp(7) + '#',
               w(26) + 'H' + w(5), w(26) + 'H' + w(5), w(26) + 'H' + w(5)]),
    A((2, 1), [w(26) + 'H' + w(5),
               '#' + sp(25) + 'H' + sp(4) + '#',
               '#' + sp(10) + 'b' + sp(14) + 'H' + sp(4) + '#',
               '#' + sp(25) + 'H' + sp(4) + '#',
               '#' + sp(25) + 'H' + sp(4) + '#',
               '#' + sp(17) + w(13) + '#',
               '#' + sp(7) + 'r' + sp(22) + '#',
               '#' + sp(30) + '#', '#' + sp(30) + '#',
               '# ' + w(2) + 'H' + w(11) + sp(15) + '#',
               '#' + sp(3) + 'H' + sp(26) + '#',
               '#' + sp(3) + 'H' + sp(5) + 'g' + sp(20) + '#',
               w(4) + 'H' + w(13) + '^' * 12 + w(2), w(4) + 'H' + w(27), w(4) + 'H' + w(27)], dark=True),
    A((2, 2), [w(4) + 'H' + w(27),
               sp(4) + 'H' + sp(9) + 'XX' + sp(15) + '#', sp(4) + 'H' + sp(9) + 'XX' + sp(15) + '#'] +
              [sp(4) + 'H' + sp(26) + '#'] * 6 +
              [sp(4) + 'H' + sp(17) + 'r' + sp(8) + '#',
               sp(4) + 'H' + sp(15) + w(5) + sp(6) + '#',
               sp(4) + 'H' + sp(15) + w(5) + sp(6) + '#',
               F, F, F], dark=True),
    A((1, 2), [F, '#' + sp(11) + 'XX' + sp(6) + 'XX', '#' + sp(11) + 'XX' + sp(6) + 'XX', '#', '#', '#', '#', '#', '#', '#', '#',
               '#' + sp(8) + 'g' + sp(8) + 'g',
               w(3) + sp(4) + w(25), w(3) + sp(4) + w(25), w(3) + sp(4) + w(25)], dark=True),
    A((1, 3), [w(3) + sp(4) + w(25), '#', '#' + sp(15) + 's', '#', '#', '#', '#', '#', '#', '#', '#',
               '#' + sp(10) + 'C' + sp(8) + 'q',
               F, F, F], dark=True),
    A((2, 3), [sp(7) + w(17), sp(7) + w(17), sp(7) + 'v' * 17, '', '',
               sp(8) + '|' + sp(4) + '|' + sp(5) + '|', '', '', '', '',
               sp(7) + 'n' + sp(4) + 'n' + sp(5) + 'n',
               sp(8) + '|' + sp(4) + '|' + sp(5) + '|',
               w(6) + sp(18) + w(8), w(6) + sp(18) + w(8), w(6) + sp(18) + w(8)], dark=True),
    A((3, 3), [F] + [sp(31) + '#'] * 10 + [sp(10) + 'g' + sp(8) + 'g' + sp(7) + 'G' + sp(3) + '#', F, F, F], dark=True),
])

# ── 10-2 Tomb Bridges: the mausoleum row, the bridge of bones, up the belfry to the Bone Knight ──
s102 = stage('10-2', 'Tomb Bridges', 'graveyard', 'necropolis', 'Mini-boss: Bone Knight', [
    A((0, 1), ['#', '#', '#', '#' + sp(25) + 's', '#', '#', '#' + sp(14) + 'r', '#', '#' + sp(14) + 'a',
               '#' + sp(13) + w(3), '#' + sp(13) + w(3),
               '#  P' + sp(10) + w(3) + sp(6) + 'g',
               F, F, F]),
    A((1, 1), ['', '', '', '', '', '', '', sp(9) + 'F' + sp(10) + 'F', sp(15) + 'r', '', '',
               sp(5) + '=' * 9 + sp(2) + '=' * 9,
               w(4) + sp(23) + w(5), w(4) + sp(23) + w(5), w(4) + sp(23) + w(5)]),
    A((2, 1), [w(24) + 'H' + w(7),
               sp(18) + 'XX' + sp(4) + 'H' + sp(6) + '#', sp(18) + 'XX' + sp(4) + 'H' + sp(6) + '#'] +
              [sp(24) + 'H' + sp(6) + '#'] * 8 +
              [sp(8) + 'q' + sp(15) + 'H' + sp(6) + '#',
               F, F, F]),
    A((2, 0), ['#', '#', '#', '#    r', '#', '#', '#  ======', '#', '#', '#' + sp(8) + '======', '#',
               '#' + sp(17) + 'g',
               w(24) + 'H' + w(7), w(24) + 'H' + w(7), w(24) + 'H' + w(7)]),
    A((3, 0), [sp(31) + '#'] * 8 + [sp(16) + 'F' + sp(14) + '#',
               sp(31) + 'D', sp(31) + 'D',
               sp(5) + 'C' + sp(17) + 'w' + sp(7) + 'D',
               F, F, F]),
    A((4, 0), ['#' + sp(30) + '#'] * 9 + [sp(31) + 'D',
               sp(7) + w(4) + sp(10) + w(4) + sp(6) + 'D',
               sp(7) + w(4) + sp(4) + 'k' + sp(5) + w(4) + sp(6) + 'D',
               F, F, F], newSec=True, boss='boneknight'),
    A((5, 0), ['#' + sp(30) + '#'] * 9 + [sp(27) + 'G' + sp(3) + '#',
               sp(24) + w(8),
               sp(10) + '$ $' + sp(5) + w(14),
               F, F, F], newSec=True),
])

# ── 10-3 Processional Way: every trick at once, then the Hollow Night King ──
s103 = stage('10-3', 'Processional Way', 'graveyard', 'necropolis', 'Final boss: Hollow Night King', [
    A((0, 0), ['#' + sp(13) + w(9)] * 5 + ['#' + sp(15) + 'j' + sp(2) + 'j', '#', '#', '#',
               '#' + sp(17) + 'r', '#',
               '#  P' + sp(20) + 'g',
               w(10) + ice(14) + w(8), F, F]),
    A((1, 0), ['', sp(8) + 'XX' + sp(3) + 'XX' + sp(3) + 'XX' + sp(3) + 'XX', sp(8) + 'XX' + sp(3) + 'XX' + sp(3) + 'XX' + sp(3) + 'XX',
               '', '', '', '', '', '', sp(16) + 'r', '',
               sp(28) + 'g',
               w(11) + '^^' + w(3) + '^^' + w(3) + '^^' + w(9), F, F]),
    A((2, 0), [F, F, sp(7) + 'L' + sp(5) + 'L' + sp(5) + 'L' + sp(5) + 'L', '', '', '', '', '', '', '', '',
               sp(10) + 'g' + sp(11) + 'g',
               F, F, F], dark=True),
    A((3, 0), [sp(15) + 'L', '', '', '', '', '', '', sp(9) + 'r', '', '',
               sp(3) + '|m' + sp(9) + '|m' + sp(10) + '|',
               '',
               w(4) + sp(24) + w(4), w(4) + sp(24) + w(4), w(4) + sp(24) + w(4)], wind=-1),
    A((4, 0), ['', '', '', '', '', '', '', '', sp(11) + '2', sp(19) + '1',
               sp(7) + '1' + sp(7) + '3' + sp(7) + '2',
               '',
               w(5) + '^' * 22 + w(5), F, F], dark=True),
    A((5, 0), [sp(31) + '#'] * 8 + [sp(19) + 'a' + sp(11) + '#',
               sp(18) + w(3) + sp(10) + 'D', sp(18) + w(3) + sp(10) + 'D',
               sp(4) + 'C' + sp(3) + 'h' + sp(9) + w(3) + sp(10) + 'D',
               F, F, F]),
    A((6, 0), ['#' + sp(30) + '#'] * 9 +
              [sp(4) + '====' + sp(15) + '====' + sp(4) + '#',
               sp(13) + w(6) + sp(12) + '#',
               sp(13) + w(6) + sp(3) + 'K' + sp(8) + '#',
               F, F, F], newSec=True, boss='nightking'),
], bossSong='finale')

write(os.path.join(os.path.dirname(__file__), '..', 'src', 'stages_w10.js'), 9, [s101, s102, s103], 'World 10: Hallowed Necropolis (rebuilt)')
