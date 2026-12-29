'use strict';
/* The ten worlds: art kit, music, the look of each enemy type there (the letter in a stage map picks the behaviour,
   the world picks who performs it), and the mini-boss / boss. Stages register themselves in STAGES. */
const WORLDS = [
  { n: 1, name: 'Enchanted Forest', kit: 'forest', stages: ['1-1', '1-2', '1-3'], boss: 'The Warlord', foes: {} },
  { n: 2, name: 'Sunken Citadel', kit: 'ruins', stages: ['2-1', '2-2', '2-3'], boss: 'Ancient Wyvern',
    foes: { g: { art: 'skeleton', sc: 1.15, w: 12, h: 22 }, q: { art: 'knight', sc: 1.2, w: 14, h: 24, hp: 4 }, a: { art: 'cultist', sc: 1.1, h: 22, shot: 'orb' }, b: { art: 'wraith', tint: 0xb8c8ff }, w: { art: 'spider', sc: 1.1, w: 16, h: 11, faceArt: 1 }, o: { art: 'golem', sc: 1.1, w: 20, h: 22, hp: 4 }, s: { art: 'spider', tint: 0xd0b090 } } },
  { n: 3, name: 'Moonspire Keep', kit: 'castle', stages: [], boss: 'The Necromancer',
    foes: { g: { art: 'skeleton', sc: 1.15, w: 12, h: 22 }, q: { art: 'knight', sc: 1.22, w: 14, h: 24, hp: 4 }, a: { art: 'archer', tint: 0xc8c0ff }, b: { art: 'wraith' }, w: { art: 'wolf', tint: 0x9a90b0 }, o: { art: 'orc', sc: 1.3, w: 18, h: 24, hp: 4 } } },
  { n: 4, name: 'Glacier Crown', kit: 'frost', stages: [], boss: 'Frost Colossus', tint: 0xcfeeff,
    foes: { g: { art: 'skeleton', tint: 0xbfe6ff, sc: 1.15, w: 12, h: 22 }, q: { art: 'knight', tint: 0xbfe6ff, sc: 1.2, w: 14, h: 24, hp: 4 }, a: { art: 'archer', tint: 0xbfe6ff }, b: { art: 'wraith', tint: 0xa8e8ff }, w: { art: 'wolf', tint: 0xdff4ff }, o: { art: 'golem', tint: 0xa8d8ff, sc: 1.1, w: 20, h: 22, hp: 4 } } },
  { n: 5, name: 'Blightfen', kit: 'venom', stages: [], boss: 'Venom Matriarch',
    foes: { g: { art: 'goblin', tint: 0xb8ff90 }, q: { art: 'orc', tint: 0xb0ff90, sc: 1.3, w: 18, h: 24, hp: 4 }, a: { art: 'cultist', tint: 0xa0ff80, h: 22, shot: 'acid' }, b: { art: 'wraith', tint: 0x9cff7a }, w: { art: 'spider', tint: 0xc8ff90, w: 16, h: 11, faceArt: 1 }, o: { art: 'boar', tint: 0xb0e080 } } },
  { n: 6, name: 'Ashen Crucible', kit: 'ember', stages: [], boss: 'Ember Tyrant',
    foes: { g: { art: 'skeleton', tint: 0xffb08a, sc: 1.15, w: 12, h: 22 }, q: { art: 'orc', tint: 0xff9a7a, sc: 1.3, w: 18, h: 24, hp: 4 }, a: { art: 'cultist', tint: 0xffa070, h: 22, shot: 'fireball' }, b: { art: 'wraith', tint: 0xff9a60 }, w: { art: 'wolf', tint: 0xff9070 }, o: { art: 'golem', tint: 0xff8a60, sc: 1.1, w: 20, h: 22, hp: 4 } } },
  { n: 7, name: 'Drowned Cathedral', kit: 'underwater', stages: [], boss: 'Tide Leviathan', water: true,
    foes: { g: { art: 'skeleton', tint: 0x9fe0ff, sc: 1.15, w: 12, h: 22 }, q: { art: 'knight', tint: 0x9fd8e8, sc: 1.2, w: 14, h: 24, hp: 4 }, a: { art: 'cultist', tint: 0x90e0ff, h: 22, shot: 'bubble' }, b: { art: 'wraith', tint: 0x7fe8ff }, w: { art: 'spider', tint: 0x9fffe8, w: 16, h: 11, faceArt: 1 }, o: { art: 'boar', tint: 0x90c8e0 } } },
  { n: 8, name: 'Furnace Bastion', kit: 'iron', stages: [], boss: 'Iron Behemoth',
    foes: { g: { art: 'skeleton', tint: 0xd8c8b0, sc: 1.15, w: 12, h: 22 }, q: { art: 'knight', tint: 0xe0c8a0, sc: 1.22, w: 14, h: 24, hp: 5 }, a: { art: 'archer', tint: 0xe0c0a0 }, b: { art: 'wraith', tint: 0xffc890 }, w: { art: 'wolf', tint: 0xc8b8a8 }, o: { art: 'golem', tint: 0xd0a878, sc: 1.1, w: 20, h: 22, hp: 5 } } },
  { n: 9, name: 'Tempest Spires', kit: 'storm', stages: [], boss: 'Storm Herald',
    foes: { g: { art: 'bandit', tint: 0xc8d8ff, sc: 1.12, w: 12, h: 22 }, q: { art: 'knight', tint: 0xb8c8ff, sc: 1.22, w: 14, h: 24, hp: 5 }, a: { art: 'archer', tint: 0xc0d0ff }, b: { art: 'wraith', tint: 0x9fb8ff }, w: { art: 'wolf', tint: 0xb0c0e0 }, o: { art: 'orc', tint: 0xa8b8e8, sc: 1.3, w: 18, h: 24, hp: 5 } } },
  { n: 10, name: 'Hallowed Necropolis', kit: 'graveyard', stages: [], boss: 'Hollow Night King',
    foes: { g: { art: 'skeleton', sc: 1.15, w: 12, h: 22 }, q: { art: 'knight', tint: 0xb0a0c8, sc: 1.22, w: 14, h: 24, hp: 5 }, a: { art: 'cultist', tint: 0xd0a0ff, h: 22, shot: 'orb' }, b: { art: 'wraith', tint: 0xc8a8ff }, w: { art: 'wolf', tint: 0x8a8098 }, o: { art: 'orc', tint: 0x9aa890, sc: 1.3, w: 18, h: 24, hp: 5 } } },
];
const worldOf = id => WORLDS[(+String(id).split('-')[0] || 1) - 1];
