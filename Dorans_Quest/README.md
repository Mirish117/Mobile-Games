# Doran's Quest: The Sunlantern Saga

A modern side-scrolling platformer for your phone with smooth HD cartoon art, painted parallax backgrounds, lighting and particles. It runs in the browser (plain HTML/JS, no build step, no image files: all art is drawn as sharp vector graphics at your screen's full resolution, and the music is generated in code).

Morvax the Bog King has broken the Sunlantern into three Sun Shards. Guide **Doran**, the lamplighter's apprentice, across three worlds to bring the light home.

## Features
- **3 worlds, 18 levels** that follow Doran's journey: from Lamplight Village through meadows, glowing mushroom caves and treetops; across the Sunscorch Dunes, a sunken temple and red canyons; up the snowy slopes, crystal caverns and cloud tops of Frostpeak to Morvax's citadel. Each place has its own scenery, terrain, enemy look and hazards.
- **Organic terrain**: slopes, rolling hills, floating islands, rope bridges, flying carpets, ice floes, crumbling ledges.
- **Overworld map**: walk between level nodes; clearing a level opens the next path.
- **Power-ups**: Grow Berry (Big Doran), Ember Flower (bouncing fireballs), Feather Cloak (glide, tail-spin, and fly once the P-meter is full), Star Seed (invincible), Life Berry (1-up).
- **Rune Coins**: 3 hidden in every level (54 total). Collecting enough opens each world's secret level (8, 24 and 40 runes).
- **Tinker's Hut shop**: spend coins on upgrades (Spring Boots, Coin Magnet, Wind Boots double jump, Ember Pouch, Lucky Acorn, Guardian Scarf) and items you can use from the map.
- **Sun Beacons**: light the beacon at the end of each level.
- **Bosses**: Grubble the Bog Brute, Cindertusk and Morvax the Bog King.
- Enemies: Mudlets, Shellbacks (kick their shells!), bats, hoppers, Thornspitters, Crushers and firebars.
- Checkpoints, hidden blocks, springs, moving and falling ledges, ice, lava.
- Progress saves automatically on the device (localStorage). Works offline after the first visit.

## Controls
| Phone | Keyboard | Action |
|---|---|---|
| Slide your thumb anywhere on the left half (floating stick) | Arrows / A D | Move (push further, or keep moving, to sprint) |
| Tap anywhere on the right half (big ⤒ button) | Space / Z / ↑ | Jump (hold to jump higher) |
| **✦ Action** | X | Throw fire / tail-spin |
| ❚❚ | Esc / P | Pause |

Prefer buttons? Pause → **Controls** switches to two big, widely spaced ◀ ▶ buttons. Gamepads work too.

## Play on your phone
With GitHub Pages turned on for this repo (Settings → Pages → Deploy from branch `main`, folder `/ (root)`), open:

`https://<your-user>.github.io/Mobile-Games/Dorans_Quest/`

iPhone: Safari → Share → **Add to Home Screen** for fullscreen. Android: Chrome menu → **Install app**. Play in landscape.

## Editing levels
Levels live in `js/levels.js` and are built with a tiny builder API: `terrain(x, top, 'f10 u2 f6 d2 g3 …')` lays out flats, slopes, gaps and pools; `island`, `above`, `on`, `deco`, `coins`… place everything else. The legend for every tile and enemy letter is at the top of that file. Each level needs exactly one `@` start, a `G` goal (or a `Z` boss with `arena`), and 3 `R` rune coins.

## Files
- `index.html`, `css/style.css`: page and UI
- `js/levels.js`: levels, world maps, bosses, shop data
- `js/art.js`: biomes, terrain auto-tiles, scenery props and painted backgrounds (vector, cached at screen resolution)
- `js/actors.js`: animated Doran (run cycle, flowing scarf, squash & stretch), enemies, items, bosses
- `js/audio.js`: Web Audio sound effects and music
- `js/game.js`: platformer engine
- `js/map.js`: overworld map
- `js/main.js`: menus, shop, saving, input, main loop
