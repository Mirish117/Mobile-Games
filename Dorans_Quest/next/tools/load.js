// loads the pure game core into a sandbox for tests
const fs = require('fs'), vm = require('vm'), path = require('path');
const ROOT = require('path').join(__dirname, '../src/');
const files = ['worlds.js', 'core/level.js', 'core/phys.js', 'core/player.js', 'core/ents.js', 'core/boss.js', 'core/game.js', 'stages_w1.js', 'stages_w2.js', 'stages_w3.js', 'stages_w4.js', 'stages_w5.js', 'stages_w6.js', 'stages_w7.js', 'stages_w8.js', 'stages_w9.js', 'stages_w10.js'];
const src = files.map(f => fs.readFileSync(ROOT + f, 'utf8')).join('\n;\n') + '\n;this.__ = { parseStage, Game, STAGES, PL, PHYS, C, T, SCR_W, SCR_H, newPlayer, updatePlayer, swordBox, WORLD1, WORLDS, BOSSDEF };';
const ctx = { console, Math, Set, Map, Object, Array, JSON }; vm.createContext(ctx); vm.runInContext(src, ctx, { filename: 'core.js' });
module.exports = ctx.__;
