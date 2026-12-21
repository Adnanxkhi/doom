import { canvas2d, loop, reduce, IMG } from './core.js';

/* the real posters, printed on cloth */
const POOL = ['khussa-mahal/01', 'mandarin-kitchen/05', 'posters/04', 'archives/01', 'dosti-machine/01', 'siren/04', 'posters/02', 'burger-cult/02', 'house-brew/05', 'posters/08', 'mission-ctrl/03', 'archives/03'];
const VS = 'attribute vec3 p;attribute vec2 u;attribute vec3 n;uniform vec2 R;varying vec2 U;varying vec3 N;void main(){U=u;N=n;float k=1./(1.-p.z/1400.);vec2 c=R*vec2(.5,.42);vec2 q=c+(p.xy-c)*k;gl_Position=vec4(q.x/R.x*2.-1.,1.-q.y/R.y*2.,-p.z/2000.,1.);}';
const FS = `precision mediump float;uniform sampler2D S;uniform float W;varying vec2 U;varying vec3 N;
void main(){vec3 n=normalize(N);bool back=!gl_FrontFacing&&W<.5;if(n.z<0.)n=-n;
vec3 c=back?vec3(.78,.77,.75):texture2D(S,U).rgb;if(W>.5)c=vec3(.96,.94,.9);
float d=dot(n,normalize(vec3(-.35,-.45,.82)));float sh=.16+.95*pow(max(d,0.),1.35);
float sp=pow(max(dot(n,normalize(vec3(-.18,-.3,.93))),0.),42.)*.13;
float edge=1.-n.z;c=c*sh+sp;c+=vec3(1.,.54,.33)*edge*max(-n.y,0.)*.5+vec3(.37,.47,1.)*edge*max(n.y,0.)*.6;
gl_FragColor=vec4(c,1.);}`;

export default {
  controls: [
    { type: 'range', id: 'wind', label: 'Wind', min: 0, max: 3, step: 0.05, value: 0.8 },
    { type: 'range', id: 'weight', label: 'Weight', min: 0.2, max: 2.5, step: 0.05, value: 1 },
    { type: 'range', id: 'tough', label: 'Strength', min: 0.3, max: 3, step: 0.05, value: 1 },
    { type: 'range', id: 'stiff', label: 'Stiffness', min: 2, max: 16, step: 1, value: 9 },
    { type: 'chips', id: 'rip', label: 'Pull hard and it', options: [['tear', 'Rips'], ['pop', 'Comes off']] },
    { type: 'file', id: 'art', label: 'Hang your own image', accept: 'image/*' },
    { type: 'buttons', items: [['swap', 'Hang others'], ['drop', 'Drop them'], ['again', 'Hang back up']] },
  ],
  mount(stage, p, opt = {}) {
    const s = canvas2d(stage);
    const gc = document.createElement('canvas'), gl = gc.getContext('webgl', { antialias: true, alpha: true, preserveDrawingBuffer: true, premultipliedAlpha: true });
    if (!gl) { s.present('white'); return { destroy() { s.ro.disconnect(); } }; }
    const pr = gl.createProgram();
    for (const [t, c] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const o = gl.createShader(t); gl.shaderSource(o, c); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); gl.attachShader(pr, o); }
    ['p', 'u', 'n'].forEach((n, i) => gl.bindAttribLocation(pr, i, n)); gl.linkProgram(pr); gl.useProgram(pr);
    gl.enable(gl.DEPTH_TEST); const uR = gl.getUniformLocation(pr, 'R'), uW = gl.getUniformLocation(pr, 'W'), fr = [gl.createBuffer(), gl.createBuffer()];
    let cloths = [], t = 0, deck = [], alive = true, lineY = 0;
    const draw1 = () => { if (!deck.length) deck = POOL.slice().sort(() => Math.random() - .5); return deck.pop(); };

    const make = (im, cx, maxW, maxH) => {
      const ar = im.naturalWidth / im.naturalHeight; let h = maxH, w = h * ar; if (w > maxW) { w = maxW; h = w / ar; }
      const nx = 21, ny = Math.max(12, Math.round(20 * h / w) + 1), P = [], L = [], T = [], x0 = cx - w / 2;
      for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
        const X = x0 + w * x / (nx - 1), Y = lineY + h * y / (ny - 1), z = Math.sin(x * .9) * 5;
        P.push({ x: X, y: Y, z, px: X, py: Y, pz: z, ox: X, oy: Y, pin: y === 0 && x % 5 === 0 });
      }
      const id = (x, y) => y * nx + x, dx = w / (nx - 1), dy = h / (ny - 1), diag = Math.hypot(dx, dy);
      /* a link: from, to, rest length, strength, and the point a bend folds over (-1 for a real edge) */
      const link = (i, j, r, k, mid = -1) => L.push({ a: i, b: j, r, k, mid });
      for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
        if (x < nx - 1) link(id(x, y), id(x + 1, y), dx * 1.012, 1); if (y < ny - 1) link(id(x, y), id(x, y + 1), dy, 1);
        if (x < nx - 2) link(id(x, y), id(x + 2, y), dx * 2.02, .25, id(x + 1, y)); if (y < ny - 2) link(id(x, y), id(x, y + 2), dy * 2, .25, id(x, y + 1));
        if (x < nx - 1 && y < ny - 1) { T.push([id(x, y), id(x, y + 1), id(x + 1, y)], [id(x + 1, y), id(x, y + 1), id(x + 1, y + 1)]); link(id(x + 1, y), id(x, y + 1), diag, .35); }
      }
      const CAP = P.length * 3, uv = new Float32Array(CAP * 2); P.forEach((q, i) => { uv[i * 2] = (i % nx) / (nx - 1); uv[i * 2 + 1] = Math.floor(i / nx) / (ny - 1); });
      const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
      const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, 1024, 1024);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      const b = [gl.createBuffer(), gl.createBuffer(), gl.createBuffer(), gl.createBuffer()];
      gl.bindBuffer(gl.ARRAY_BUFFER, b[1]); gl.bufferData(gl.ARRAY_BUFFER, uv, gl.DYNAMIC_DRAW);
      return { P, L, T, CAP, uv, rips: [], nx, ny, dx, dy, w, h, cx, tex, b, pos: new Float32Array(CAP * 3), nor: new Float32Array(CAP * 3), dirty: true, im, ph: Math.random() * 9 };
    };
    const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
    let job = 0;
    const hang = async (own, keep) => {
      const my = ++job, n = s.w > 1000 ? 3 : s.w > 620 ? 2 : 1;
      const old = cloths.map(c => c.im);
      let ims = keep && old.length === n ? old : await Promise.all(Array.from({ length: n }, () => load(IMG + draw1() + '-t.webp').catch(() => null)));
      if (own) ims[n >> 1] = own;
      if (my !== job || !alive) return;
      cloths.forEach(c => { gl.deleteTexture(c.tex); c.b.forEach(x => gl.deleteBuffer(x)); });
      lineY = Math.max(opt.quiet ? 26 : 74, s.h * .11);
      cloths = ims.filter(Boolean).map((im, i, a) => make(im, s.w * (i + .5) / a.length * (a.length > 1 ? .9 : 1) + (a.length > 1 ? s.w * .05 : 0), s.w / a.length * .8, s.h * (opt.quiet ? .8 : .7)));
    };
    s.onresize = () => { gc.width = s.cv.width; gc.height = s.cv.height; hang(null, true); };
    gc.width = s.cv.width; gc.height = s.cv.height; hang();

    let m = null, grab = null;
    const at = e => { const r = stage.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    stage.addEventListener('pointerdown', e => {
      m = at(e); let bd = 60;
      for (const c of cloths) c.P.forEach((q, i) => { const d = Math.hypot(q.x - m[0], q.y - m[1]); if (d < bd) { bd = d; grab = { c, i }; } });
      if (grab) { grab.set = grab.c.P.map((q, i) => [i, Math.hypot(q.x - m[0], q.y - m[1])]).filter(v => v[1] < 34).map(v => [v[0], grab.c.P[v[0]].x - m[0], grab.c.P[v[0]].y - m[1]]); stage.style.cursor = 'grabbing'; try { stage.setPointerCapture(e.pointerId); } catch (_) {} }
    });
    let lm = null, brush = [0, 0];
    stage.addEventListener('pointermove', e => { const q = at(e); if (lm) brush = [q[0] - lm[0], q[1] - lm[1]]; lm = m = q; });
    stage.addEventListener('pointerleave', () => { if (!grab) m = lm = null; });
    const up = () => { grab = null; stage.style.cursor = 'grab'; }; addEventListener('pointerup', up); addEventListener('pointercancel', up); stage.style.cursor = 'grab';

    const step = c => {
      const g = .34 * p.weight;
      for (const q of c.P) {
        if (q.pin) { q.x = q.ox; q.y = lineY; q.z = 0; q.px = q.x; q.py = q.y; q.pz = 0; continue; }
        const gust = reduce ? 0 : p.wind * (.07 + .11 * Math.sin(t * 1.1 + c.ph + q.x * .006) + .07 * Math.sin(t * 2.7 + q.y * .012 + q.x * .011));
        let vx = (q.x - q.px) * .985, vy = (q.y - q.py) * .985, vz = (q.z - q.pz) * .97;
        q.px = q.x; q.py = q.y; q.pz = q.z;
        if (m && !grab) { const dx = q.x - m[0], dy = q.y - m[1], d = dx * dx + dy * dy; if (d < 8100) { const k = 1 - d / 8100; vx += brush[0] * k * .045; vy += brush[1] * k * .03; vz -= Math.min(3, Math.hypot(...brush) * .06) * k; } }
        q.x += vx + gust * .35; q.y += vy + g; q.z += vz + gust * 1.5 - q.z * .004;
      }
      if (grab && grab.c === c && m) for (const [i, ox, oy] of grab.set) { const q = c.P[i]; q.x += (m[0] + ox - q.x) * .6; q.y += (m[1] + oy - q.y) * .6; q.z += (30 - q.z) * .1; }
      const P = c.P;
      for (let k = 0; k < p.stiff; k++) for (const l of c.L) {
        const A = P[l.a], B = P[l.b], dx = B.x - A.x, dy = B.y - A.y, dz = B.z - A.z, d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-3;
        const f = (d - l.r) / d * .5 * l.k, ia = A.pin ? 0 : B.pin ? 2 : 1, ib = B.pin ? 0 : A.pin ? 2 : 1;
        A.x += dx * f * ia; A.y += dy * f * ia; A.z += dz * f * ia; B.x -= dx * f * ib; B.y -= dy * f * ib; B.z -= dz * f * ib;
      }
      strain(c);
      if (grab && grab.c === c && m) for (const [i, ox, oy] of grab.set) { const q = P[i]; q.x += (m[0] + ox - q.x) * .35; q.y += (m[1] + oy - q.y) * .35; }
    };

    /* Ripping. When a thread is pulled past its strength the cloth is cut at
       that point: the point becomes two, and each half keeps the triangles on
       its own side. Nothing disappears, so the two edges match, and because a
       cut is weaker than whole cloth the rip runs on from where it started. */
    const strain = c => {
      const P = c.P, held = grab && grab.c === c ? new Set(grab.set.map(v => v[0])) : null;
      if (!held && !c.loose) return;
      const hot = [];
      for (const l of c.L) {
        if (l.mid >= 0) continue;
        const A = P[l.a], B = P[l.b], e = Math.hypot(B.x - A.x, B.y - A.y, B.z - A.z) / l.r;
        /* the top hem is folded over and sewn, so it gives last */
        const hem = Math.min(A.oy, B.oy) < lineY + c.dy * 2.5 ? 2.2 : 1;
        const far = m ? Math.hypot((A.x + B.x) / 2 - m[0], (A.y + B.y) / 2 - m[1]) / c.w : 1;   // it starts at the hand
        const lim = 1 + (A.cut || B.cut ? .1 : .24) * p.tough * hem * (A.free ? 3 : 1) * (1 + Math.min(.9, far));
        if (e > lim) hot.push([e / lim, l]);
      }
      if (!hot.length) return;
      hot.sort((q, r) => r[0] - q[0]);
      if (p.rip === 'pop') { for (const [, l] of hot.slice(0, 3)) if (P[l.a].pin || P[l.b].pin) P[l.a].pin = P[l.b].pin = false; return; }
      let n = 0;
      for (const [, l] of hot) {
        if (n >= 3 || P.length >= c.CAP - 1) break;
        const A = P[l.a], B = P[l.b], order = [l.a, l.b].filter(i => !(held && held.has(i))).sort((i, j) => (P[j].cut ? 1 : 0) - (P[i].cut ? 1 : 0) || (P[i].pin ? 1 : 0) - (P[j].pin ? 1 : 0));
        const dir = [B.x - A.x, B.y - A.y, B.z - A.z];
        for (const v of order) if (!P[v].pin && split(c, v, dir)) { n++; break; }
      }
      if (n) { c.dirty = true; edges(c); }
    };
    const split = (c, v, d) => {
      const P = c.P, V = P[v], mine = c.T.filter(t => t.includes(v)); if (mine.length < 2) return false;
      const side = t => { const m = [0, 0, 0]; for (const i of t) { m[0] += P[i].x; m[1] += P[i].y; m[2] += P[i].z; } return (m[0] / 3 - V.x) * d[0] + (m[1] / 3 - V.y) * d[1] + (m[2] / 3 - V.z) * d[2] > 0; };
      const far = mine.filter(side); if (!far.length || far.length === mine.length) return false;
      const near = mine.filter(t => !far.includes(t)), w = P.length, shove = .6 / (Math.hypot(...d) || 1);
      P.push({ ...V, x: V.x + d[0] * shove, y: V.y + d[1] * shove, z: V.z + d[2] * shove, pin: false, cut: true }); V.cut = true;
      if (V.pin && !near.some(t => t.some(i => i !== v && P[i].oy < V.oy + 1))) V.pin = true;
      c.uv[w * 2] = c.uv[v * 2]; c.uv[w * 2 + 1] = c.uv[v * 2 + 1];
      const hasF = i => far.some(t => t.includes(i)), hasN = i => near.some(t => t.includes(i)), add = [];
      c.L = c.L.filter(l => {
        if (l.mid === v) return false;                                 // nothing folds across a cut
        if (l.a !== v && l.b !== v) return true;
        const o = l.a === v ? l.b : l.a;
        if (l.mid >= 0) { if (hasF(l.mid) && hasN(l.mid)) return false; if (hasF(l.mid)) l.a === v ? l.a = w : l.b = w; return true; }
        const f = hasF(o), n = hasN(o);
        if (f && n) add.push({ ...l, a: w, b: o }); else if (f) l.a === v ? l.a = w : l.b = w;
        return f || n;
      });
      c.L.push(...add); far.forEach(t => { t[t.indexOf(v)] = w; });
      return true;
    };
    /* the torn edges, drawn as bare paper */
    const edges = c => {
      const m = new Map();
      for (const t of c.T) for (let i = 0; i < 3; i++) { const a = t[i], b = t[(i + 1) % 3], k = a < b ? a * 65536 + b : b * 65536 + a; m.has(k) ? m.set(k, null) : m.set(k, [a, b, t[(i + 2) % 3]]); }
      c.rips = [...m.values()].filter(v => v && c.P[v[0]].cut && c.P[v[1]].cut);
      /* a piece that has come away hangs from the hand and stops tearing */
      const nb = new Map(); for (const t of c.T) for (const i of t) { if (!nb.has(i)) nb.set(i, []); nb.get(i).push(...t); }
      c.P.forEach(q => q.free = true); const q = []; c.P.forEach((v, i) => { if (v.pin) { v.free = false; q.push(i); } });
      while (q.length) for (const i of nb.get(q.pop()) || []) if (c.P[i].free) { c.P[i].free = false; q.push(i); }
      c.loose = true;
    };
    const stop = loop(() => {
      t += .016; cloths.forEach(step); brush[0] *= .8; brush[1] *= .8;
      gl.viewport(0, 0, gc.width, gc.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.uniform2f(uR, s.w, s.h);
      for (const c of cloths) {
        c.nor.fill(0);
        c.P.forEach((q, i) => { c.pos[i * 3] = q.x; c.pos[i * 3 + 1] = q.y; c.pos[i * 3 + 2] = q.z; });
        for (const [a, b, d] of c.T) {
          const A = c.P[a], B = c.P[b], D = c.P[d], ux = B.x - A.x, uy = B.y - A.y, uz = B.z - A.z, vx = D.x - A.x, vy = D.y - A.y, vz = D.z - A.z;
          const nx = -(uy * vz - uz * vy), ny = -(uz * vx - ux * vz), nz = -(ux * vy - uy * vx);
          for (const i of [a, b, d]) { c.nor[i * 3] += nx; c.nor[i * 3 + 1] += ny; c.nor[i * 3 + 2] += nz; }
        }
        gl.bindBuffer(gl.ARRAY_BUFFER, c.b[0]); gl.bufferData(gl.ARRAY_BUFFER, c.pos, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, c.b[1]); if (c.dirty) gl.bufferData(gl.ARRAY_BUFFER, c.uv, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, c.b[2]); gl.bufferData(gl.ARRAY_BUFFER, c.nor, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, c.b[3]); if (c.dirty) { c.ix = new Uint16Array(c.T.flat()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, c.ix, gl.DYNAMIC_DRAW); c.dirty = false; }
        gl.bindTexture(gl.TEXTURE_2D, c.tex); gl.drawElements(gl.TRIANGLES, c.ix.length, gl.UNSIGNED_SHORT, 0);
        if (c.rips.length) {                                            // bare paper along every tear
          const v = [], n = [];
          for (const [a, b, o] of c.rips) {
            const A = c.P[a], B = c.P[b], O = c.P[o], mx = (A.x + B.x) / 2 - O.x, my = (A.y + B.y) / 2 - O.y, mz = (A.z + B.z) / 2 - O.z, l = Math.hypot(mx, my, mz) || 1;
            const e = (q, i) => { const f = (1.6 + (i * 13 % 7) * .5) / l; return [q.x + mx * f, q.y + my * f, q.z + mz * f]; }, A2 = e(A, a), B2 = e(B, b), C = [(A.x + B.x) / 2 + mx / l * (1 + (a * 7 + b) % 5), (A.y + B.y) / 2 + my / l * (1 + (a * 7 + b) % 5), (A.z + B.z) / 2 + mz / l];
            v.push(A.x, A.y, A.z, ...A2, ...C, A.x, A.y, A.z, ...C, B.x, B.y, B.z, B.x, B.y, B.z, ...C, ...B2);
            for (let k = 0; k < 9; k++) n.push(c.nor[a * 3], c.nor[a * 3 + 1], c.nor[a * 3 + 2]);
          }
          gl.uniform1f(uW, 1); gl.disableVertexAttribArray(1); gl.vertexAttrib2f(1, 0, 0);
          gl.bindBuffer(gl.ARRAY_BUFFER, fr[0]); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.DYNAMIC_DRAW); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
          gl.bindBuffer(gl.ARRAY_BUFFER, fr[1]); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(n), gl.DYNAMIC_DRAW); gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 0, 0);
          gl.drawArrays(gl.TRIANGLES, 0, v.length / 3); gl.uniform1f(uW, 0);
        }
      }
      const { ctx, w, h } = s; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h);
      ctx.drawImage(gc, 0, 0, w, h);
      /* the line they hang from */
      for (const [o, col, wd] of [[-1.3, 'rgba(255,138,85,.9)', 1], [1.3, 'rgba(95,120,255,.95)', 1], [0, '#fff', 1.3]]) { ctx.strokeStyle = col; ctx.lineWidth = wd; ctx.beginPath(); ctx.moveTo(0, lineY + o - 3); ctx.lineTo(w, lineY + o - 3); ctx.stroke(); }
      ctx.fillStyle = '#fff'; for (const c of cloths) for (const q of c.P) if (q.pin) ctx.fillRect(q.x - 1.5, lineY - 9, 3, 14);
      s.present('white');
    });
    return {
      action(a) { if (a === 'swap') hang(); if (a === 'again') hang(null, true); if (a === 'drop') cloths.forEach(c => c.P.forEach(q => q.pin = false)); },
      file(id, f) { load(URL.createObjectURL(f)).then(i => hang(i, true)); },
      destroy() { alive = false; stop(); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); s.ro.disconnect(); gl.getExtension('WEBGL_lose_context')?.loseContext(); }
    };
  }
};
