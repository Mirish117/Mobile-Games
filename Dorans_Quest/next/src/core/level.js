'use strict';
/* Doran's Quest (Phaser edition): stage model.
   A stage is a grid of screens (32 x 15 tiles, 16 px each), like a Mega Man map. Screens on the same row that touch
   form one horizontal "section" the camera scrolls through; a screen with no row-mates is its own section, so
   vertical shafts lock the camera screen by screen and slide on transitions. Pure logic: no Phaser here. */
const T = 16, SW = 32, SH = 15, SCR_W = SW * T, SCR_H = SH * T;
const C = { EMPTY: 0, SOLID: 1, ONEWAY: 2, LADDER: 3, SPIKE: 4, LIQUID: 5, ICE: 6, CONVL: 7, CONVR: 8, VOID: 9 };
const TILE_OF = { '#': C.SOLID, '=': C.ONEWAY, H: C.LADDER, '^': C.SPIKE, v: C.SPIKE, '~': C.LIQUID, I: C.ICE, '<': C.CONVL, '>': C.CONVR };

function parseStage(def) {
  const screens = new Map(); let maxSx = 0, maxSy = 0;
  for (const s of def.screens) {
    if (s.rows.length !== SH) throw new Error(`${def.id} screen ${s.at} has ${s.rows.length} rows`);
    s.rows.forEach((r, i) => { if (r.length !== SW) throw new Error(`${def.id} screen ${s.at} row ${i} is ${r.length} wide`); });
    screens.set(s.at.join(','), s); maxSx = Math.max(maxSx, s.at[0]); maxSy = Math.max(maxSy, s.at[1]);
  }
  const GW = (maxSx + 1) * SW, GH = (maxSy + 1) * SH;
  const grid = new Uint8Array(GW * GH).fill(C.VOID), ents = [];
  const scr = (sx, sy) => screens.get(sx + ',' + sy);
  for (const s of def.screens) {
    const [sx, sy] = s.at;
    for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) {
      const ch = s.rows[y][x], tx = sx * SW + x, ty = sy * SH + y;
      grid[ty * GW + tx] = TILE_OF[ch] != null ? TILE_OF[ch] : C.EMPTY;
      if (TILE_OF[ch] == null && ch !== ' ' && ch !== '.') ents.push({ ch, tx, ty, sx, sy });
    }
  }
  // void below an existing screen is a bottomless pit (open), everywhere else void is solid rock
  for (let sy = 0; sy <= maxSy; sy++) for (let sx = 0; sx <= maxSx; sx++) {
    if (scr(sx, sy) || !scr(sx, sy - 1)) continue;
    for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) grid[(sy * SH + y) * GW + sx * SW + x] = C.EMPTY;
  }
  // sections: runs of touching screens per row (a screen with newSec starts a new run)
  const sections = [], secOf = new Map();
  for (let sy = 0; sy <= maxSy; sy++) {
    let cur = null;
    for (let sx = 0; sx <= maxSx; sx++) {
      const s = scr(sx, sy);
      if (!s) { cur = null; continue; }
      if (!cur || s.newSec) { cur = { id: sections.length, sy, sx0: sx, sx1: sx, boss: false }; sections.push(cur); }
      cur.sx1 = sx; if (s.boss) cur.boss = s.boss; for (const k of ['wind', 'dark', 'rise']) if (s[k] != null) cur[k] = s[k]; secOf.set(sx + ',' + sy, cur.id);
    }
  }
  for (const sc of sections) { sc.x0 = sc.sx0 * SCR_W; sc.x1 = (sc.sx1 + 1) * SCR_W; sc.y0 = sc.sy * SCR_H; sc.y1 = sc.y0 + SCR_H; }
  for (const e of ents) e.sec = secOf.get(e.sx + ',' + e.sy);
  const lv = {
    def, GW, GH, W: GW * T, H: GH * T, grid, ents, sections, screens,
    cell(tx, ty) { if (tx < 0 || tx >= GW) return C.SOLID; if (ty < 0) return C.SOLID; if (ty >= GH) return C.EMPTY; return grid[ty * GW + tx]; },
    secAt(px, py) { const sx = Math.floor(px / SCR_W), sy = Math.floor(py / SCR_H), id = secOf.get(sx + ',' + sy); return id == null ? null : sections[id]; },
    screenAt(px, py) { return scr(Math.floor(px / SCR_W), Math.floor(py / SCR_H)) || null; },
    isLadder(tx, ty) { return lv.cell(tx, ty) === C.LADDER; },
    // the top of a ladder is a one-way floor
    ladderTop(tx, ty) { return lv.cell(tx, ty) === C.LADDER && lv.cell(tx, ty - 1) !== C.LADDER; },
  };
  return lv;
}

if (typeof module !== 'undefined') module.exports = { T, SW, SH, SCR_W, SCR_H, C, parseStage };
