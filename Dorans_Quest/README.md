# Doran's Quest: The Sunlantern Saga

A retro side-scrolling platformer for your phone, in the spirit of the classic 8-bit "world map" platformers. It runs in the browser (plain HTML/JS, no build step, no image or sound files: all art and chiptune music are generated in code).

Morvax the Bog King has broken the Sunlantern into three Sun Shards. Guide **Doran**, the lamplighter's apprentice, across three worlds to bring the light home.

## Features
- **3 worlds, 18 levels**: Meadowmere, Sunscorch Dunes and Frostpeak, each with 4 levels, a secret level and a boss castle.
- **Overworld map**: walk between level nodes; clearing a level opens the next path.
- **Power-ups**: Grow Berry (Big Doran), Ember Flower (bouncing fireballs), Feather Cloak (glide, tail-spin, and fly once the P-meter is full), Star Seed (invincible), Life Berry (1-up).
- **Rune Coins**: 3 hidden in every level (54 total). Collecting enough opens each world's secret level (8, 24 and 40 runes).
- **Tinker's Hut shop**: spend coins on upgrades (Spring Boots, Coin Magnet, Wind Boots double jump, Ember Pouch, Lucky Acorn, Guardian Scarf) and items you can use from the map.
- **Goal cards**: grab a card at the end of each level; 3 cards give bonus lives (3 of a kind gives more).
- **Bosses**: Grubble the Bog Brute, Cindertusk and Morvax the Bog King.
- Enemies: Mudlets, Shellbacks (kick their shells!), bats, hoppers, Thornspitters, Crushers and firebars.
- Checkpoints, hidden blocks, springs, moving and falling ledges, ice, lava.
- Progress saves automatically on the device (localStorage). Works offline after the first visit.

## Controls
| Phone | Keyboard | Action |
|---|---|---|
| ◀ ▶ (left side of the screen) | Arrows / A D | Move |
| **A** | Space / Z / ↑ | Jump (hold to jump higher) |
| **B** | X / Shift | Hold to run; tap to throw fire or tail-spin |
| ❚❚ | Esc / P | Pause |

Press between A and B with one thumb to run and jump at once. Gamepads work too.

## Play on your phone
With GitHub Pages turned on for this repo (Settings → Pages → Deploy from branch `main`, folder `/ (root)`), open:

`https://<your-user>.github.io/Mobile-Games/Dorans_Quest/`

iPhone: Safari → Share → **Add to Home Screen** for fullscreen. Android: Chrome menu → **Install app**. Play in landscape.

## Editing levels
Levels live in `js/levels.js` and are built with a tiny builder API (`ground`, `hole`, `s`, `box`, `stairs`, `coins`, `e`…). The legend for every tile and enemy letter is at the top of that file. Each level needs exactly one `@` start, a `G` goal (or a `Z` boss with `arena`), and 3 `R` rune coins.

## Files
- `index.html`, `css/style.css`: page and UI
- `js/levels.js`: levels, world maps, bosses, shop data
- `js/art.js`: pixel sprites and tiles drawn in code
- `js/audio.js`: Web Audio sound effects and music
- `js/game.js`: platformer engine
- `js/map.js`: overworld map
- `js/main.js`: menus, shop, saving, input, main loop
