'use strict';
/* Unified input: keyboard + touch (relative stick with up/down for ladders, Jump / Sword / Dash buttons).
   Presses are latched until a game step consumes them, so a tap is never lost between frames. */
const INPUT = (() => {
  const held = { l: 0, r: 0, u: 0, d: 0, jump: 0, atk: 0, dash: 0 }, latch = { jumpP: 0, atkP: 0, dashP: 0 };
  const keys = new Set();
  const KEYMAP = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd',
    KeyZ: 'jump', Space: 'jump', KeyK: 'jump', KeyX: 'atk', KeyJ: 'atk', KeyC: 'dash', KeyL: 'dash', ShiftLeft: 'dash', ShiftRight: 'dash' };
  let kb = { l: 0, r: 0, u: 0, d: 0, jump: 0, atk: 0, dash: 0 }, tc = { l: 0, r: 0, u: 0, d: 0, jump: 0, atk: 0, dash: 0 };
  let onPause = null, clearFingers = null;
  function press(name) { if (name === 'jump') latch.jumpP = 1; if (name === 'atk') latch.atkP = 1; if (name === 'dash') latch.dashP = 1; }
  window.addEventListener('keydown', e => {
    if (e.code === 'Escape' || e.code === 'KeyP') { onPause && onPause(); return; }
    const n = KEYMAP[e.code]; if (!n) return; e.preventDefault();
    if (!kb[n]) press(n); kb[n] = 1;
  });
  window.addEventListener('keyup', e => { const n = KEYMAP[e.code]; if (n) kb[n] = 0; });
  window.addEventListener('blur', () => { kb = { l: 0, r: 0, u: 0, d: 0, jump: 0, atk: 0, dash: 0 }; });

  /* touch */
  function bindTouch() {
    const zone = document.getElementById('stickZone'), base = document.getElementById('stickBase'), knob = document.getElementById('stickKnob');
    let sid = null, ox = 0, oy = 0;
    const setStick = (dx, dy) => {
      const m = Math.hypot(dx, dy), lim = 40, k = m > lim ? lim / m : 1;
      knob.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
      tc.l = dx < -14 ? 1 : 0; tc.r = dx > 14 ? 1 : 0;
      tc.u = dy < -22 && Math.abs(dy) > Math.abs(dx) * 0.6 ? 1 : 0; tc.d = dy > 22 && Math.abs(dy) > Math.abs(dx) * 0.6 ? 1 : 0;
    };
    zone.addEventListener('pointerdown', e => {
      if (sid !== null) return; sid = e.pointerId; zone.setPointerCapture(sid);
      const r = base.getBoundingClientRect(); ox = r.left + r.width / 2; oy = r.top + r.height / 2;
      // relative stick: if the thumb lands away from the ring, the ring comes to the thumb
      const zr = zone.getBoundingClientRect();
      if (Math.hypot(e.clientX - ox, e.clientY - oy) > 70) { base.style.left = (e.clientX - zr.left - 59) + 'px'; base.style.bottom = (zr.bottom - e.clientY - 59) + 'px'; ox = e.clientX; oy = e.clientY; }
      setStick(e.clientX - ox, e.clientY - oy); e.preventDefault();
    });
    zone.addEventListener('pointermove', e => { if (e.pointerId !== sid) return; setStick(e.clientX - ox, e.clientY - oy); e.preventDefault(); });
    const end = e => { if (e.pointerId !== sid) return; sid = null; setStick(0, 0); base.style.left = ''; base.style.bottom = ''; };
    zone.addEventListener('pointerup', end); zone.addEventListener('pointercancel', end);
    /* action buttons: one touch zone. Each finger presses the button it is over, and sliding a thumb onto another
       button presses that one (jump → sword, dash → jump), the way console-style mobile platformers work. */
    const pad = document.getElementById('btns'), names = { bJump: 'jump', bAtk: 'atk', bDash: 'dash' };
    const els = Object.keys(names).map(id => ({ el: document.getElementById(id), name: names[id] }));
    const fingers = new Map(); // pointerId → button name or null
    const pick = (x, y) => { // the button under the finger, with a generous margin; nearest wins
      let best = null, bd = 1e9;
      for (const o of els) { const r = o.el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, d = Math.hypot(x - cx, y - cy);
        if (d < r.width / 2 + 16 && d < bd) { bd = d; best = o.name; } }
      return best;
    };
    const sync = () => { for (const o of els) { let on = 0; for (const n of fingers.values()) if (n === o.name) on = 1; tc[o.name] = on; o.el.classList.toggle('on', !!on); } };
    const setFinger = (id, n) => {
      const old = fingers.get(id); if (old === n) return;
      fingers.set(id, n);
      if (n) { let already = false; for (const [k, v] of fingers) if (k !== id && v === n) already = true; if (!already) press(n); if (navigator.vibrate) try { navigator.vibrate(6); } catch (x) { } }
      sync();
    };
    pad.addEventListener('pointerdown', e => { pad.setPointerCapture(e.pointerId); setFinger(e.pointerId, pick(e.clientX, e.clientY)); e.preventDefault(); });
    pad.addEventListener('pointermove', e => { if (fingers.has(e.pointerId)) { setFinger(e.pointerId, pick(e.clientX, e.clientY)); e.preventDefault(); } });
    const lift = e => { if (fingers.delete(e.pointerId)) sync(); };
    pad.addEventListener('pointerup', lift); pad.addEventListener('pointercancel', lift); pad.addEventListener('lostpointercapture', lift);
    clearFingers = () => { fingers.clear(); sync(); };
  }
  function frame() {
    const I = { l: kb.l || tc.l, r: kb.r || tc.r, u: kb.u || tc.u, d: kb.d || tc.d, jump: kb.jump || tc.jump, atk: kb.atk || tc.atk,
      jumpP: latch.jumpP, atkP: latch.atkP, dashP: latch.dashP };
    if (I.l && I.r) { I.l = I.r = 0; }
    latch.jumpP = latch.atkP = latch.dashP = 0;
    return I;
  }
  function clear() { latch.jumpP = latch.atkP = latch.dashP = 0; clearFingers && clearFingers(); tc = { l: 0, r: 0, u: 0, d: 0, jump: 0, atk: 0, dash: 0 }; document.querySelectorAll('.tb.on').forEach(b => b.classList.remove('on')); }
  return { bindTouch, frame, clear, set onPause(f) { onPause = f; } };
})();
