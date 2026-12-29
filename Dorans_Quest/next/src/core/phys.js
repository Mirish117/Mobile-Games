'use strict';
/* Tile + dynamic-solid collision for boxes {x, y, w, h}. Axis-separated, pixel exact.
   solids: [{x, y, w, h, oneway, ent}] (moving platforms, timed blocks, doors...). */
const PHYS = (() => {
  const solidCell = c => c === C.SOLID || c === C.VOID || c === C.SPIKE || c === C.ICE || c === C.CONVL || c === C.CONVR;
  function hitTiles(lv, x0, y0, x1, y1, fn) { // every tile overlapping the rect
    const tx0 = Math.floor(x0 / T), tx1 = Math.floor((x1 - 0.001) / T), ty0 = Math.floor(y0 / T), ty1 = Math.floor((y1 - 0.001) / T);
    for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) if (fn(tx, ty, lv.cell(tx, ty))) return true;
    return false;
  }
  const over = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

  /* move horizontally; returns the tile code / solid hit (or 0) */
  function moveX(o, dx, lv, solids) {
    if (!dx) return 0;
    const steps = Math.ceil(Math.abs(dx) / 4), s = dx / steps; let hit = 0;
    for (let i = 0; i < steps; i++) {
      const nx = o.x + s;
      let h = 0;
      hitTiles(lv, nx, o.y + 0.01, nx + o.w, o.y + o.h - 0.01, (tx, ty, c) => { if (solidCell(c)) { h = { c, tx, ty }; return true; } return false; });
      if (!h && solids) for (const b of solids) if (!b.oneway && b.solid !== false && over({ x: nx, y: o.y + 0.01, w: o.w, h: o.h - 0.02 }, b)) { h = { c: C.SOLID, b }; break; }
      if (h) {
        if (h.b) o.x = s > 0 ? h.b.x - o.w : h.b.x + h.b.w;
        else o.x = s > 0 ? h.tx * T - o.w : (h.tx + 1) * T;
        hit = h; break;
      }
      o.x = nx;
    }
    return hit;
  }

  /* move vertically. opts.drop: fall through one-way floors; opts.noLadderTop: ignore ladder tops (while climbing) */
  function moveY(o, dy, lv, solids, opts) {
    if (!dy) return 0;
    const steps = Math.ceil(Math.abs(dy) / 4), s = dy / steps; let hit = 0;
    for (let i = 0; i < steps; i++) {
      const ny = o.y + s, bottom = o.y + o.h;
      let h = 0;
      hitTiles(lv, o.x + 0.01, ny, o.x + o.w - 0.01, ny + o.h, (tx, ty, c) => {
        if (solidCell(c)) { h = { c, tx, ty }; return true; }
        if (s > 0 && !(opts && opts.drop) && bottom <= ty * T + 0.01 && (c === C.ONEWAY || (!(opts && opts.noLadderTop) && lv.ladderTop(tx, ty)))) { h = { c: C.ONEWAY, tx, ty }; return true; }
        return false;
      });
      if (!h && solids) for (const b of solids) {
        if (b.solid === false) continue;
        const r = { x: o.x + 0.01, y: ny, w: o.w - 0.02, h: o.h };
        if (!over(r, b)) continue;
        if (b.oneway && !(s > 0 && bottom <= b.y + 0.01 && !(opts && opts.drop))) continue;
        h = { c: C.SOLID, b }; break;
      }
      if (h) {
        if (h.b) o.y = s > 0 ? h.b.y - o.h : h.b.y + h.b.h;
        else o.y = s > 0 ? h.ty * T - o.h : (h.ty + 1) * T;
        hit = h; break;
      }
      o.y = ny;
    }
    return hit;
  }
  /* is there floor right under the box? returns the hit like moveY */
  function ground(o, lv, solids, opts) {
    return moveY({ x: o.x, y: o.y, w: o.w, h: o.h }, 1, lv, solids, opts);
  }
  function touchesSpike(o, lv) {
    return hitTiles(lv, o.x - 0.5, o.y - 0.5, o.x + o.w + 0.5, o.y + o.h + 0.5, (tx, ty, c) => c === C.SPIKE);
  }
  return { moveX, moveY, ground, over, touchesSpike, solidCell };
})();
