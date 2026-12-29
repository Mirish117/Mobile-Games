// loads the pure game core into a sandbox for tests
const fs = require('fs'), vm = require('vm'), path = require('path');
const ROOT = require('path').join(__dirname, '../src/');
const files = ['core/level.js', 'core/phys.js', 'core/player.js', 'core/ents.js', 'core/boss.js', 'core/game.js', 'stages_w1.js'];
const src = files.map(f => fs.readFileSync(ROOT + f, 'utf8')).join('\n;\n') + '\n;this.__ = { parseStage, Game, STAGES, PL, PHYS, C, T, SCR_W, SCR_H, newPlayer, updatePlayer, swordBox, WORLD1 };';
const ctx = { console, Math, Set, Map, Object, Array, JSON }; vm.createContext(ctx); vm.runInContext(src, ctx, { filename: 'core.js' });
module.exports = ctx.__;
