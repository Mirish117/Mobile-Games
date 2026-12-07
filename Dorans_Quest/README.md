# Doran's Quest: The Sunlantern Saga

A dark-fantasy side-scrolling action platformer for your phone, built from the Doran concept art sheets. It runs in the browser (plain HTML/JS, no build step) and works offline after the first visit.

The Necromancer has stolen the Sunlantern and split it into three Sun Shards. **Doran the Wanderer** fights his way through the Enchanted Forest, the Ruined Kingdom and the Dread Castle to bring the light home.

## Play
`https://mirish117.github.io/Mobile-Games/Dorans_Quest/` (GitHub Pages). On a phone: Add to Home Screen for fullscreen, play in landscape.

## Features
- **Sword combat**: slash, dash (invincible while dashing), hearts instead of one-hit deaths, knock-back and enemy health.
- **Enemies from the art sheets**: goblin raiders and archers, skeleton warriors, bandits, cultists (magic orbs), orc brutes, shield knights (block hits from the front), dire wolves, charging boars, cave spiders, wraiths, stone golems.
- **Bosses**: The Warlord, the Ancient Wyvern and The Necromancer.
- **3 worlds, 18 levels**: forest paths, mossy hollows, canopies, ruins, waterfall cliffs, sunken halls, castle battlements, crypts. Each world has a secret level and a boss.
- **Hazards**: spike traps, swinging axes and maces, spiked crushers, water, poison and lava.
- **Loot**: crates, barrels and treasure chests (break them with your sword); potions: Health, Arcane Blade (magic slashes), Wind Elixir (double jump, glide, flight); Emerald Ward (invincible), Heartstone (+1 life).
- **3 hidden Rune Crystals** per level (54 total) open the secret levels.
- **Merchant's Camp shop**: Heart Vessels, Sharpened Blade, Swift Dash, Spring Boots, Coin Magnet, Wind Boots, Iron Pauldron, Phoenix Feather, plus potions.
- Overworld map, checkpoints, autosave.

## Controls
| Phone | Keyboard | Action |
|---|---|---|
| Slide your thumb on the left half | Arrows / A D | Move (push further to sprint) |
| ⤒ (or tap anywhere else on the right) | Space / Z / ↑ | Jump (hold for higher) |
| ⚔ | X / J | Sword |
| » | C / L / Shift | Dash |
| ❚❚ | Esc / P | Pause |

Pause → Controls switches the thumb-stick to two large ◀ ▶ buttons. Gamepads work too.

## Art pipeline
All sprites, tiles, props and backgrounds are cut from the four concept sheets in `tools/concept_sheets/`.
`python3 tools/build_atlas.py` (needs Pillow, NumPy, SciPy, OpenCV) removes the sheet backgrounds, splits animation frames and writes `assets/sprites.png` + `js/atlas.js`. To use cleaner art later, replace frames in the atlas (or the crop boxes in `build_atlas.py`) and re-run it.

## Files
- `js/levels.js`: levels (builder API: `terrain(x, top, 'f10 u2 f6 g3 …')`, `island`, `above`, `on`, …), world maps, bosses, shop data
- `js/game.js`: engine (physics, combat, enemies, bosses, drawing)
- `js/sheetart.js`: sprite drawing, terrain tiles and backgrounds from the art sheets
- `js/art.js`: shared drawing helpers (glow, particles, vignette)
- `js/map.js`, `js/main.js`: world map, menus, shop, HUD, input, saving
- `js/audio.js`: synthesized music and sound effects
