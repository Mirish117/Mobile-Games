'use strict';
/* Doran's Quest: HD-2D post-processing (WebGL). The game draws its frame on the 2D canvas as before; this module
   takes that frame and runs a shader pipeline on the GPU:
     1. bright pass → quarter-res separable blur chain   (bloom)
     2. scene downsample → blur                          (depth-of-field / tilt-shift, HD-2D style)
     3. radial blur of bright areas toward the sun       (volumetric god rays)
     4. composite: dynamic point lights with per-pixel normals derived from the image's own relief
        (normal-mapped 2D lighting) + rim light, ambient term, height fog, bloom, rays, tilt-shift, colour grading
        (lift/gamma/gain + saturation), vignette, damage flash, chromatic aberration, film grain.
   Quality: 'high' | 'medium' | 'low' | 'off'. 'auto' starts high and steps down if frames get slow.
   If WebGL is missing or fails, everything falls back to the plain 2D canvas. */
const FX = (() => {
  let gl = null, cv = null, src = null, ok = false, quality = 'high', userQ = 'auto';
  let progs = {}, tex = {}, fbos = {}, W = 0, H = 0, qw = 0, qh = 0, quad = null;
  const perf = { t: 0, n: 0, slow: 0 };
  const MAXL = 16;

  const VS = 'attribute vec2 p; varying vec2 uv; void main(){ uv = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }';
  const HDR = 'precision mediump float; varying vec2 uv;';
  const FS = {
    bright: HDR + `uniform sampler2D t; uniform float th;
      void main(){ vec3 c = texture2D(t, uv).rgb; float l = max(c.r, max(c.g, c.b)); float k = smoothstep(th, th + 0.25, l); gl_FragColor = vec4(c * k, 1.0); }`,
    copy: HDR + 'uniform sampler2D t; void main(){ gl_FragColor = texture2D(t, uv); }',
    blur: HDR + `uniform sampler2D t; uniform vec2 d;
      void main(){ vec3 c = texture2D(t, uv).rgb * 0.227;
        c += (texture2D(t, uv + d * 1.385).rgb + texture2D(t, uv - d * 1.385).rgb) * 0.316;
        c += (texture2D(t, uv + d * 3.231).rgb + texture2D(t, uv - d * 3.231).rgb) * 0.070;
        gl_FragColor = vec4(c, 1.0); }`,
    rays: HDR + `uniform sampler2D t; uniform vec2 sun; uniform float dens;
      void main(){ vec2 dir = (uv - sun) * dens / 24.0; vec2 q = uv; vec3 acc = vec3(0.0); float w = 1.0;
        for (int i = 0; i < 24; i++) { q -= dir; acc += texture2D(t, q).rgb * w; w *= 0.93; }
        gl_FragColor = vec4(acc / 10.0, 1.0); }`,
    comp: HDR + `uniform sampler2D scene, bloom, dof, rays; uniform vec2 res; uniform float time;
      uniform vec3 lpos[${MAXL}]; uniform vec4 lcol[${MAXL}]; uniform int ln; uniform float bump; uniform vec3 amb;
      uniform float bloomK, raysK, tilt, vig, aberr, grain, fogK, flashA, dmg; uniform vec3 fogC, flashC, lift, gam, gain; uniform float sat, rimK;
      uniform int hq;
      float L(vec3 c){ return dot(c, vec3(0.299, 0.587, 0.114)); }
      float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
      void main(){
        vec2 px = 1.0 / res; vec2 ca = (uv - 0.5) * aberr * 0.006;
        vec3 c = vec3(texture2D(scene, uv + ca).r, texture2D(scene, uv).g, texture2D(scene, uv - ca).b);
        // HD-2D depth of field: soft top and bottom bands (tilt-shift)
        float band = smoothstep(0.16, 0.0, uv.y) * 0.8 + smoothstep(0.88, 1.0, uv.y) * 0.9;
        c = mix(c, texture2D(dof, uv).rgb, clamp(band * tilt, 0.0, 1.0));
        // normal-mapped dynamic lighting: per-pixel normal from the image's luminance relief
        vec3 N = vec3(0.0, 0.0, 1.0);
        if (hq == 1) {
          float hl = L(texture2D(scene, uv - vec2(px.x, 0.0)).rgb), hr = L(texture2D(scene, uv + vec2(px.x, 0.0)).rgb);
          float hd = L(texture2D(scene, uv - vec2(0.0, px.y)).rgb), hu = L(texture2D(scene, uv + vec2(0.0, px.y)).rgb);
          N = normalize(vec3((hl - hr) * bump, (hd - hu) * bump, 1.0));
        }
        vec2 fp = uv * res; vec3 light = amb; vec3 glow = vec3(0.0);
        for (int i = 0; i < ${MAXL}; i++) {
          if (i >= ln) break;
          vec2 d = lpos[i].xy - fp; float r = lcol[i].a; float dist = length(d);
          float att = clamp(1.0 - dist / r, 0.0, 1.0); att *= att;
          if (att <= 0.0) continue;
          vec3 Ld = normalize(vec3(d, lpos[i].z));
          float diff = max(dot(N, Ld), 0.0);
          float rim = pow(1.0 - clamp(N.z, 0.0, 1.0), 1.5) * max(dot(normalize(N.xy + 1e-4), normalize(d + 1e-4)), 0.0);
          light += lcol[i].rgb * att * (diff + rim * rimK);
          glow += lcol[i].rgb * att * att * 0.12;
        }
        c = c * light + glow;
        // height fog: drifting mist, thicker low on screen
        float fn = vnoise(vec2(uv.x * 3.0 + time * 0.05, uv.y * 6.0 - time * 0.02)) * 0.6 + vnoise(vec2(uv.x * 7.0 - time * 0.08, uv.y * 11.0)) * 0.4;
        float fog = fogK * (0.35 + 0.65 * smoothstep(0.55, 0.0, uv.y)) * (0.55 + 0.45 * fn);
        c = mix(c, fogC, clamp(fog, 0.0, 0.6));
        // bloom + god rays
        c += texture2D(bloom, uv).rgb * bloomK + texture2D(rays, uv).rgb * raysK;
        // colour grading: lift / gamma / gain, saturation
        c = max(vec3(0.0), c * gain + lift * (1.0 - c));
        c = pow(c, 1.0 / gam);
        float l = L(c); c = mix(vec3(l), c, sat);
        // vignette (redder and stronger when hurt), flash, grain
        vec2 v = uv - 0.5; float vg = smoothstep(0.85, 0.2, length(v * vec2(1.0, 0.85)));
        c *= mix(1.0 - vig, 1.0, vg);
        c = mix(c, c * vec3(1.0, 0.35, 0.35), dmg * (1.0 - vg) * 0.9);
        c = mix(c, flashC, flashA);
        c += (hash(uv * res + time) - 0.5) * grain;
        gl_FragColor = vec4(c, 1.0);
      }`,
  };

  function compile(type, s) { const sh = gl.createShader(type); gl.shaderSource(sh, s); gl.compileShader(sh); if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh)); return sh; }
  function program(fs) {
    const p = gl.createProgram(); gl.attachShader(p, compile(gl.VERTEX_SHADER, VS)); gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs));
    gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i), name = a.name.replace(/\[0\]$/, ''); u[name] = gl.getUniformLocation(p, name); }
    return { p, u };
  }
  function mkTex(w, h) {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (w) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    return t;
  }
  function mkFbo(w, h) { const t = mkTex(w, h), f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { f, t, w, h }; }

  function init(source) {
    src = source;
    try {
      cv = document.createElement('canvas'); cv.id = 'fx';
      cv.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;';
      src.parentNode.insertBefore(cv, src.nextSibling);
      gl = cv.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, premultipliedAlpha: false, powerPreference: 'high-performance' });
      if (!gl) throw new Error('no webgl');
      for (const k in FS) progs[k] = program(FS[k]);
      quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      tex.scene = mkTex(0, 0);
      cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); ok = false; apply(); });
      ok = true;
    } catch (e) { console.warn('FX disabled:', e.message); ok = false; if (cv) cv.remove(); cv = null; }
    try { userQ = localStorage.getItem('dq-gfx') || 'auto'; } catch (e) { }
    quality = userQ === 'auto' ? 'high' : userQ;
    apply();
  }
  function active() { return ok && quality !== 'off'; }
  function apply() {
    if (cv) cv.style.display = active() ? 'block' : 'none';
    if (src) src.style.opacity = active() ? '0' : '1';
  }
  function resize() {
    if (!ok) return;
    W = src.width; H = src.height; cv.width = W; cv.height = H; cv.style.width = src.style.width; cv.style.height = src.style.height;
    cv.style.left = src.offsetLeft + 'px'; cv.style.top = src.offsetTop + 'px';
    qw = Math.max(1, Math.round(W / 4)); qh = Math.max(1, Math.round(H / 4));
    for (const k in fbos) { gl.deleteFramebuffer(fbos[k].f); gl.deleteTexture(fbos[k].t); }
    fbos = { a: mkFbo(qw, qh), b: mkFbo(qw, qh), dofA: mkFbo(qw, qh), dofB: mkFbo(qw, qh), rays: mkFbo(qw, qh) };
  }
  function pass(name, target, set) {
    const P = progs[name]; gl.useProgram(P.p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.f : null); gl.viewport(0, 0, target ? target.w : W, target ? target.h : H);
    set(P.u); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function bindT(unit, t, loc) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(loc, unit); }

  /* look of each world: ambient light, grading, fog, sun for god rays, bloom */
  const LOOK = {
    _: { amb: [1, 1, 1], lift: [0, 0, 0], gam: [1, 1, 1], gain: [1, 1, 1], sat: 1.05, fog: [0.5, 0.55, 0.7], fogK: 0.05, sun: null, bloom: 0.55, th: 0.72, tilt: 0.75, rim: 0.6 },
    forest: { amb: [0.9, 0.93, 1], lift: [0.01, 0.015, 0.04], gain: [1.02, 1.03, 1.06], sat: 1.12, fog: [0.35, 0.45, 0.6], fogK: 0.09, sun: [0.82, 0.08], bloom: 0.6 },
    grove: { amb: [0.78, 0.84, 0.9], lift: [0.0, 0.02, 0.03], sat: 1.1, fog: [0.2, 0.35, 0.35], fogK: 0.14, sun: null, bloom: 0.7 },
    ruins: { amb: [0.98, 0.94, 0.9], lift: [0.03, 0.01, 0.0], gain: [1.06, 1.0, 0.95], sat: 1.12, fog: [0.7, 0.5, 0.45], fogK: 0.07, sun: [0.18, 0.1], bloom: 0.65 },
    halls: { amb: [0.75, 0.8, 0.92], lift: [0.0, 0.01, 0.04], sat: 1.05, fog: [0.25, 0.32, 0.5], fogK: 0.13, sun: null, bloom: 0.7 },
    castle: { amb: [0.85, 0.85, 0.95], lift: [0.02, 0.0, 0.03], gain: [1.04, 0.98, 1.0], sat: 1.05, fog: [0.35, 0.3, 0.45], fogK: 0.08, sun: [0.5, 0.05], bloom: 0.6 },
    crypt: { amb: [0.72, 0.7, 0.85], lift: [0.02, 0.0, 0.04], sat: 0.95, fog: [0.3, 0.22, 0.42], fogK: 0.14, sun: null, bloom: 0.75 },
    glacier: { amb: [0.92, 0.97, 1.05], lift: [0.0, 0.02, 0.05], gain: [1.0, 1.03, 1.08], sat: 1.06, fog: [0.65, 0.8, 0.95], fogK: 0.1, sun: [0.5, 0.0], bloom: 0.7, th: 0.68 },
    glacierdeep: { amb: [0.72, 0.8, 0.95], lift: [0.0, 0.02, 0.06], sat: 1.0, fog: [0.4, 0.55, 0.75], fogK: 0.13, sun: null, bloom: 0.75 },
    map: { amb: [1, 1, 1], sat: 1.08, fogK: 0.0, tilt: 0.0, bloom: 0.4 },
  };

  /* draw: lights = [{x, y, r, col:[r,g,b], k}] in canvas pixels */
  function present(style, lights, t) {
    if (!active()) return;
    const L0 = LOOK._, Ls = Object.assign({}, L0, LOOK[style] || {});
    const hq = quality === 'high';
    if (W !== src.width || H !== src.height) resize();
    gl.bindTexture(gl.TEXTURE_2D, tex.scene);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    const useBloom = quality !== 'low';
    if (useBloom) { // bloom chain (quarter res)
      pass('bright', fbos.a, u => { bindT(0, tex.scene, u.t); gl.uniform1f(u.th, Ls.th); });
      for (let i = 0; i < 2; i++) {
        pass('blur', fbos.b, u => { bindT(0, fbos.a.t, u.t); gl.uniform2f(u.d, 1 / qw, 0); });
        pass('blur', fbos.a, u => { bindT(0, fbos.b.t, u.t); gl.uniform2f(u.d, 0, 1 / qh); });
      }
      // depth of field source
      pass('copy', fbos.dofA, u => bindT(0, tex.scene, u.t));
      pass('blur', fbos.dofB, u => { bindT(0, fbos.dofA.t, u.t); gl.uniform2f(u.d, 1 / qw, 0); });
      pass('blur', fbos.dofA, u => { bindT(0, fbos.dofB.t, u.t); gl.uniform2f(u.d, 0, 1 / qh); });
      if (hq && Ls.sun) pass('rays', fbos.rays, u => { bindT(0, fbos.a.t, u.t); gl.uniform2f(u.sun, Ls.sun[0], 1 - Ls.sun[1]); gl.uniform1f(u.dens, 0.9); });
    }
    pass('comp', null, u => {
      bindT(0, tex.scene, u.scene); bindT(1, useBloom ? fbos.a.t : tex.scene, u.bloom); bindT(2, useBloom ? fbos.dofA.t : tex.scene, u.dof); bindT(3, fbos.rays.t, u.rays);
      gl.uniform2f(u.res, W, H); gl.uniform1f(u.time, t);
      const n = Math.min(MAXL, lights.length), lp = new Float32Array(MAXL * 3), lc = new Float32Array(MAXL * 4);
      for (let i = 0; i < n; i++) { const l = lights[i]; lp[i * 3] = l.x; lp[i * 3 + 1] = H - l.y; lp[i * 3 + 2] = l.z || l.r * 0.35; lc[i * 4] = l.col[0] * l.k; lc[i * 4 + 1] = l.col[1] * l.k; lc[i * 4 + 2] = l.col[2] * l.k; lc[i * 4 + 3] = l.r; }
      gl.uniform3fv(u.lpos, lp); gl.uniform4fv(u.lcol, lc); gl.uniform1i(u.ln, quality === 'low' ? Math.min(n, 4) : n);
      gl.uniform1i(u.hq, hq ? 1 : 0); gl.uniform1f(u.bump, 2.2); gl.uniform3fv(u.amb, Ls.amb); gl.uniform1f(u.rimK, Ls.rim);
      gl.uniform1f(u.bloomK, useBloom ? Ls.bloom : 0); gl.uniform1f(u.raysK, hq && Ls.sun ? 0.35 : 0); gl.uniform1f(u.tilt, useBloom ? Ls.tilt : 0);
      gl.uniform1f(u.vig, 0.38); gl.uniform1f(u.aberr, JUICE.aberr); gl.uniform1f(u.grain, hq ? 0.025 : 0);
      gl.uniform1f(u.fogK, Ls.fogK); gl.uniform3fv(u.fogC, Ls.fog);
      gl.uniform1f(u.flashA, JUICE.flash); gl.uniform3fv(u.flashC, JUICE.flashCol); gl.uniform1f(u.dmg, JUICE.dmg);
      gl.uniform3fv(u.lift, Ls.lift); gl.uniform3fv(u.gam, Ls.gam); gl.uniform3fv(u.gain, Ls.gain); gl.uniform1f(u.sat, Ls.sat);
    });
  }
  /* auto quality: if frames run long for a couple of seconds, step down one level */
  function frameTime(ms) {
    if (userQ !== 'auto' || !active()) return;
    perf.t += ms; perf.n++;
    if (perf.n >= 90) { const avg = perf.t / perf.n; perf.t = perf.n = 0;
      if (avg > 21) { if (++perf.slow >= 2) { quality = quality === 'high' ? 'medium' : quality === 'medium' ? 'low' : 'off'; perf.slow = 0; apply(); } } else perf.slow = 0; }
  }
  function setQuality(q) { userQ = q; try { localStorage.setItem('dq-gfx', q); } catch (e) { } quality = q === 'auto' ? 'high' : q; perf.slow = 0; apply(); }
  return { init, resize, present, active, setQuality, frameTime, get quality() { return quality; }, get setting() { return userQ; }, get ok() { return ok; }, LOOK };
})();
