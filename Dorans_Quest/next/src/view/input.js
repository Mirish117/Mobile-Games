'use strict';
/* Unified input: keyboard + touch (relative stick with up/down for ladders, Jump / Sword / Dash buttons).
   Presses are latched until a game step consumes them, so a tap is never lost between frames. */
const INPUT = (() => {
  const held = { l: 0, r: 0, u: 0, d: 0, jump: 0, atk: 0, dash: 0 }, latch = { jumpP: 0, atkP: 0, dashP: 0 };
  const keys = new Set();
  const KEYMAP = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd',
    KeyZ: 'jump', Space: 'jump', KeyK: 'jump', KeyX: 'atk', KeyJ: 'atk', KeyC: 'dash', KeyL: 'dash', ShiftLeft: 'dash', ShiftRight: 'dash' };
  let kb = { l: 0, r: 0, u: 0, d: 0, jump: 0, atk: 0, dash: 0 }, tc = { l: 0, r: 0, u: 0, d: 0, jump: 0, atk: 0, dash: 0 };
  let onPause = null;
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
    const btn = (id, name) => {
      const el = document.getElementById(id), ids = new Set();
      el.addEventListener('pointerdown', e => { ids.add(e.pointerId); el.setPointerCapture(e.pointerId); if (!tc[name]) press(name); tc[name] = 1; el.classList.add('on'); e.preventDefault(); if (navigator.vibrate) try { navigator.vibrate(6); } catch (x) { } });
      const up = e => { ids.delete(e.pointerId); if (!ids.size) { tc[name] = 0; el.classList.remove('on'); } };
      el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('lostpointercapture', up);
    };
    btn('bJump', 'jump'); btn('bAtk', 'atk'); btn('bDash', 'dash');
  }
  function frame() {
    const I = { l: kb.l || tc.l, r: kb.r || tc.r, u: kb.u || tc.u, d: kb.d || tc.d, jump: kb.jump || tc.jump, atk: kb.atk || tc.atk,
      jumpP: latch.jumpP, atkP: latch.atkP, dashP: latch.dashP };
    if (I.l && I.r) { I.l = I.r = 0; }
    latch.jumpP = latch.atkP = latch.dashP = 0;
    return I;
  }
  function clear() { latch.jumpP = latch.atkP = latch.dashP = 0; tc = { l: 0, r: 0, u: 0, d: 0, jump: 0, atk: 0, dash: 0 }; document.querySelectorAll('.tb.on').forEach(b => b.classList.remove('on')); }
  return { bindTouch, frame, clear, set onPause(f) { onPause = f; } };
})();
