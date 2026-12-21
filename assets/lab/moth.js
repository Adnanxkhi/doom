import { canvas2d, loop, pointer, reduce, openCamera } from './core.js';

/* Moth. Whatever is in front of the camera is cut out of its background and
   redrawn as light: edges burn white, skin turns to coloured glass, and
   sparks shear off anything that moves. Until the camera is on, a moth flies
   round your cursor. The cut-out runs in the visitor's own browser. */

const V = `#version 300 es
in vec2 p;out vec2 U;void main(){U=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;
const HEAD = `#version 300 es
precision highp float;in vec2 U;out vec4 o;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
uniform vec3 A,B;uniform float t;
vec3 tint(vec2 u){float k=n(u*2.9+vec2(t*.13,-t*.09))+.16*sin(t*.42);return mix(A,B,smoothstep(.3,.68,k));}
`;
/* edges, movement, soft brightness, cut-out */
const EDGE = HEAD + `uniform sampler2D S,P;uniform vec2 px,dir;uniform float gain,brk;
vec4 s(vec2 u){vec4 c=texture(S,u);return vec4(c.rgb*gain,c.a);}
float l(vec2 u){return dot(s(u).rgb,vec3(.3,.59,.11));}
void main(){
 /* strips of the picture slip sideways, more often where it is moving */
 float row=floor(U.y*64.),q=h(vec2(row,floor(t*7.)));vec4 was=texture(P,U);
 vec2 u=U-dir*brk*(step(.93,q)*.05*h(vec2(row,floor(t*7.)+3.))+was.g*.03*n(U*vec2(20.,90.)+t));
 vec2 a=px*1.3,b=px*4.;
 float tl=l(u+vec2(-a.x,a.y)),tr=l(u+a),bl=l(u-a),br=l(u+vec2(a.x,-a.y));
 float fine=length(vec2(tr+br-tl-bl,tl+tr-bl-br));
 float L=l(u+vec2(-b.x,0)),R=l(u+vec2(b.x,0)),T=l(u+vec2(0,b.y)),D=l(u-vec2(0,b.y));
 float wide=length(vec2(R-L,T-D));
 float aL=s(u-vec2(b.x,0)).a,aR=s(u+vec2(b.x,0)).a,aT=s(u+vec2(0,b.y)).a,aD=s(u-vec2(0,b.y)).a,m=s(u).a;
 float rim=length(vec2(aR-aL,aT-aD));
 float lum=(l(u)*2.+tl+tr+bl+br)/6.;
 float mv=smoothstep(.05,.3,abs(lum-was.b));
 float e=smoothstep(.2,.95,fine*1.05+wide*.38)*m+smoothstep(.35,1.25,rim)*.6;
 o=vec4(e,max(mv*max(m,was.a),was.g*.82),lum,m);}`;
/* light left hanging in the air, carried off by a breeze */
const TRAIL = HEAD + `uniform sampler2D T,E;uniform vec2 dir;uniform float keep,asp,k;
void main(){vec2 c=vec2(n(U*5.+t*.2)-.5,n(U*5.+9.-t*.2)-.5);
 vec2 u=U-(dir*.0032+c*.0042)*k*vec2(1.,asp);vec3 was=texture(T,u).rgb*keep;vec4 e=texture(E,U);
 vec3 add=tint(U)*(e.r*e.r*.012+e.r*e.g*.2)*k;o=vec4(min(was+add,vec3(6.)),1.);}`;
const COMP = HEAD + `uniform sampler2D E,T;uniform vec2 res;uniform float glass,edge;
void main(){vec4 e=texture(E,U);vec3 c=tint(U),deep=c*c*.35;
 float m=e.a,l=e.b;
 vec3 body=mix(deep*.1,c*c*.62,smoothstep(.12,.95,l))+mix(c,vec3(1.),.6)*pow(min(l,1.1),3.)*.8;
 float w=.86+.14*sin(U.y*res.y*.9),g=.86+.14*sin(U.x*res.x*.9);body*=mix(1.,w*g,smoothstep(.45,.7,n(U*4.+t*.1)));
 body*=m*glass*(.75+.5*n(U*7.-t*.15));
 float tw=.55+.9*n(U*res/9.+vec2(t*1.7,-t*1.3));
 float fl=smoothstep(.5,.82,n(U*vec2(3.2,2.6)+vec2(-t*.16,t*.21)));float k=e.r*tw*edge*(.85+fl*1.5);body*=1.+fl*.9;vec3 hot=mix(c*1.1,vec3(1.),smoothstep(.3,.95,k))*k*k*1.15;
 hot+=vec3(1.)*pow(max(k-.7,0.),1.5)*2.6;
 o=vec4(body+hot+texture(T,U).rgb*.55,1.);}`;
const DOWN = HEAD + `uniform sampler2D S;uniform vec2 px;void main(){o=(texture(S,U+px*vec2(-1,-1))+texture(S,U+px*vec2(1,-1))+texture(S,U+px*vec2(-1,1))+texture(S,U+px))*.25;}`;
const UP = HEAD + `uniform sampler2D S,Q;uniform vec2 px;void main(){vec4 a=texture(Q,U);
 vec4 b=texture(S,U)*4.+2.*(texture(S,U+px*vec2(1,0))+texture(S,U-px*vec2(1,0))+texture(S,U+px*vec2(0,1))+texture(S,U-px*vec2(0,1)))+texture(S,U+px)+texture(S,U-px)+texture(S,U+px*vec2(1,-1))+texture(S,U+px*vec2(-1,1));o=a+b/16.;}`;
const OUT = HEAD + `uniform sampler2D C,G;uniform vec2 dir;uniform float glow,split;
void main(){vec2 d=(dir*.0022+(U-.5)*.004)*split;
 vec3 c=vec3(texture(C,U+d).r,texture(C,U).g,texture(C,U-d).b);
 vec3 g=vec3(texture(G,U+d*2.5).r,texture(G,U).g,texture(G,U-d*2.5).b)*glow;
 vec3 x=c+g*.125;x=1.-exp(-x*1.15);x=pow(x,vec3(.92));
 x+=(h(U*917.+fract(t))-.5)*.022;o=vec4(x,1.);}`;
const SV = `#version 300 es
in vec4 a;uniform vec2 R;uniform float dpr;out float k;out float m;void main(){k=a.z;m=a.w;gl_Position=vec4(a.x/R.x*2.-1.,1.-a.y/R.y*2.,0.,1.);float r=fract(a.w*7.3);gl_PointSize=(1.+4.4*r*r*r*r*r)*dpr;}`;
const SF = `#version 300 es
precision highp float;in float k;in float m;uniform vec3 A,B;uniform float pt;out vec4 o;void main(){float d=pt>.5?smoothstep(.5,.05,length(gl_PointCoord-.5)):1.;vec3 c=mix(mix(A,B,m),vec3(1.),pt>.5?.72:.35);o=vec4(c*k*d*(pt>.5?2.6:1.1),1.);}`;

const TINTS = { dusk: [[1, .3, .82], [.2, .36, 1]], ice: [[.42, .82, 1], [.16, .3, 1]], ember: [[1, .47, .2], [1, .2, .34]], white: [[.92, .92, 1], [.74, .8, 1]] };

/* the cut-out model: loaded only when there is a person to cut out */
let modelJob = null;
const loadModel = () => modelJob ||= new Promise((ok, no) => {
  const base = new URL('./cutout/', import.meta.url).href;
  const go = async () => {
    try {
      const m = new window.SelfieSegmentation({ locateFile: f => base + f });
      m.setOptions({ modelSelection: 1, selfieMode: false }); await m.initialize(); ok(m);
    } catch (e) { modelJob = null; no(e); }
  };
  if (window.SelfieSegmentation) return go();
  const s = document.createElement('script'); s.src = base + 'selfie_segmentation.js'; s.crossOrigin = 'anonymous';
  s.onload = go; s.onerror = () => { modelJob = null; no(new Error('model')); }; document.head.appendChild(s);
});

/* wing outlines: x runs out along the span, y towards the head */
const FORE = [[0, .06], [.3, .44], [.72, .83], [1.02, .94], [1.06, .78], [.93, .5], [.86, .22], [.72, .02], [.4, -.05], [0, -.04]];
const HIND = [[0, .02], [.35, .03], [.7, -.03], [.82, -.24], [.74, -.5], [.6, -.66], [.52, -.95], [.42, -.98], [.38, -.72], [.2, -.5], [0, -.16]];
const smooth = (P, k = 9) => { const o = []; for (let i = 0; i < P.length - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)]; for (let j = 0; j < k; j++) { const t = j / k, u = t * t, w = u * t; o.push([0, 1].map(q => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * u + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * w))); } } o.push(P[P.length - 1]); return o; };
const F = smooth(FORE), H = smooth(HIND);

export default {
  controls: [
    { type: 'buttons', items: [['camera', 'Use camera']] },
    { type: 'file', id: 'src', label: 'Or load an image or video', accept: 'image/*,video/*' },
    { type: 'chips', id: 'tint', label: 'Colour', options: [['dusk', 'Dusk'], ['ice', 'Ice'], ['ember', 'Ember'], ['white', 'White']] },
    { type: 'range', id: 'glow', label: 'Glow', min: 0.2, max: 2, step: 0.05, value: 1 },
    { type: 'range', id: 'glass', label: 'Skin', min: 0, max: 2, step: 0.05, value: 0.9 },
    { type: 'range', id: 'sparks', label: 'Sparks', min: 0, max: 2, step: 0.05, value: 1 },
    { type: 'range', id: 'brk', label: 'Break up', min: 0, max: 2, step: 0.05, value: 0.7 },
    { type: 'range', id: 'keep', label: 'Trail', min: 0.6, max: 0.98, step: 0.01, value: 0.95 },
    { type: 'range', id: 'marks', label: 'Tracking marks', min: 0, max: 16, step: 1, value: 7 },
    { type: 'chips', id: 'cut', label: 'Background', options: [['off', 'Cut out'], ['on', 'Keep']] },
  ],
  mount(stage, p, opt = {}) {
    const s = canvas2d(stage), ptr = pointer(stage);
    const gc = document.createElement('canvas'), gl = gc.getContext('webgl2', { alpha: false, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    if (!gl) { s.present('white'); return { destroy() { s.ro.disconnect(); } }; }
    const half = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'); gl.getExtension('OES_texture_float_linear');
    const prog = (v, f, at) => {
      const q = gl.createProgram();
      for (const [ty, c] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const x = gl.createShader(ty); gl.shaderSource(x, c); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(x)); gl.attachShader(q, x); }
      gl.bindAttribLocation(q, 0, at); gl.linkProgram(q);
      const u = {}; for (let i = 0, c = gl.getProgramParameter(q, gl.ACTIVE_UNIFORMS); i < c; i++) { const a = gl.getActiveUniform(q, i); u[a.name] = [gl.getUniformLocation(q, a.name), a.type]; }
      return { q, u };
    };
    const G = { edge: prog(V, EDGE, 'p'), trail: prog(V, TRAIL, 'p'), comp: prog(V, COMP, 'p'), down: prog(V, DOWN, 'p'), up: prog(V, UP, 'p'), out: prog(V, OUT, 'p'), spark: prog(SV, SF, 'a') };
    const tri = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, tri); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const sbuf = gl.createBuffer();
    const tex = () => { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return x; };
    const target = (w, h) => {
      w = Math.max(2, Math.round(w)); h = Math.max(2, Math.round(h)); const x = tex();
      if (half) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, x, 0); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
      return { x, f, w, h };
    };
    const srcT = tex(); let RT = null, W = 0, Ht = 0, q = opt.quiet ? .8 : 1;
    const build = () => {
      if (RT) for (const r of [...RT.e, ...RT.t, RT.c, ...RT.d, ...RT.u]) { gl.deleteTexture(r.x); gl.deleteFramebuffer(r.f); }
      const k = Math.min(s.dpr, Math.sqrt(1.5e6 / (s.w * s.h))) * q; W = Math.max(2, Math.round(s.w * k)); Ht = Math.max(2, Math.round(s.h * k)); gc.width = W; gc.height = Ht;
      const d = []; for (let i = 1; i < 7; i++) d.push(target(W >> i, Ht >> i));
      RT = { e: [target(W * .75, Ht * .75), target(W * .75, Ht * .75)], t: [target(W / 2, Ht / 2), target(W / 2, Ht / 2)], c: target(W, Ht), d, u: d.slice(0, -1).map(r => target(r.w, r.h)) };
    };
    s.onresize = build; build();
    const pass = (g, out, v) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, out ? out.f : null); gl.viewport(0, 0, out ? out.w : W, out ? out.h : Ht); gl.useProgram(g.q);
      let n = 0;
      for (const k in v) { const u = g.u[k]; if (!u) continue; const x = v[k]; if (u[1] === gl.SAMPLER_2D) { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, x); gl.uniform1i(u[0], n++); } else if (x.length === 3) gl.uniform3fv(u[0], x); else if (x.length === 2) gl.uniform2fv(u[0], x); else gl.uniform1f(u[0], x); }
      gl.bindBuffer(gl.ARRAY_BUFFER, tri); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    /* the picture everything is made from, background already gone */
    const comp = document.createElement('canvas'), c = comp.getContext('2d');
    const small = document.createElement('canvas'), sm = small.getContext('2d', { willReadFrequently: true });
    const mask = document.createElement('canvas'), mc = mask.getContext('2d'); let hasMask = false, maskFill = 1;
    let src = null, cam = null, url = null, model = null, busy = false, seg = 0, alive = true, still = false;
    const hint = document.createElement('p'); hint.className = 'hint m'; hint.hidden = true; stage.appendChild(hint); let ht = 0;
    const say = (t, ms) => { hint.textContent = t; hint.hidden = !t; clearTimeout(ht); if (ms) ht = setTimeout(() => say(''), ms); };
    const cta = document.createElement('button'); cta.type = 'button'; cta.className = 'pill glass m camgo'; cta.textContent = 'Turn your camera on';
    if (!opt.quiet) { stage.appendChild(cta); cta.addEventListener('click', e => { e.stopPropagation(); useCamera(); }); cta.addEventListener('pointerdown', e => e.stopPropagation()); }

    const wantModel = () => loadModel().then(m => {
      if (!alive) return; model = m; m.reset();
      m.onResults(r => {
        if (!alive || !src) return; const i = r.segmentationMask; if (mask.width !== i.width) { mask.width = i.width; mask.height = i.height; }
        mc.globalCompositeOperation = 'copy'; mc.drawImage(i, 0, 0); hasMask = true;
      });
      say('');
    }).catch(() => { say(''); });
    const segment = async t => {
      if (!model || busy || !src || t - seg < 42 || still && hasMask) return; busy = true; seg = t; const of = src;
      try { await model.send({ image: of }); } catch (e) { model = null; } busy = false;
    };
    const btnText = on => { const b = document.querySelector('#panel [data-a=camera]'); if (b && !opt.quiet) b.textContent = on ? 'Turn camera off' : 'Use camera'; };
    const drop = () => { cam?.stop(); cam = null; src = null; still = false; hasMask = false; if (url) URL.revokeObjectURL(url); url = null; cta.hidden = false; btnText(false); };
    const useCamera = async () => {
      if (cam) return drop();
      say('Waiting for the camera');
      try {
        const got = await openCamera({ width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' }); if (!alive) return got.stop();
        drop(); cam = got; src = got.video; cta.hidden = true; btnText(true); say('Finding you'); wantModel();
      } catch (e) { say(e.message, 6500); }
    };

    /* the moth, a small 3D model drawn in grey: the shaders make it light */
    const M = { x: .5, y: .5, vx: 0, vy: 0, yaw: 0, roll: 0, ph: 0, amp: 1 };
    const moth = (t, dt, w, h) => {
      const a = w / h, near = ptr.inside;
      const tx = near ? ptr.x / s.w : .5 + .2 * Math.sin(t * .37) + .07 * Math.sin(t * .83 + 1), ty = near ? ptr.y / s.h : .5 + .13 * Math.sin(t * .52 + 2) + .04 * Math.sin(t * 1.4);
      const kf = near ? 5 : 2.2; M.vx += ((tx - M.x) * kf - M.vx * 2.6) * dt; M.vy += ((ty - M.y) * kf - M.vy * 2.6) * dt; M.x += M.vx * dt; M.y += M.vy * dt;
      const sp = Math.hypot(M.vx * a, M.vy); M.ph += dt * (4.6 + Math.min(10, sp * 22)); M.yaw += (M.vx * 2.4 + .5 * Math.sin(t * .31) - M.yaw) * Math.min(1, dt * 2.5); M.roll += (M.vx * 1.6 + .22 * Math.sin(t * .47) - M.roll) * Math.min(1, dt * 3);
      const S = Math.min(h * .33, w * .33), cx = M.x * w, cy = M.y * h + Math.sin(M.ph) * -S * .035;
      const glide = .5 + .5 * Math.sin(t * .23), fl = .42 + Math.sin(M.ph) * (.95 - .35 * glide), pitch = -.62 + .16 * Math.sin(t * .4);
      const cp = Math.cos(pitch), sp1 = Math.sin(pitch), cyw = Math.cos(M.yaw), syw = Math.sin(M.yaw), cr = Math.cos(M.roll), sr = Math.sin(M.roll);
      const pr = (x, y, z) => { let X = x * cyw + z * syw, Z = z * cyw - x * syw, Y = y * cp - Z * sp1; Z = y * sp1 + Z * cp; const k = 3.2 / (3.2 - Z), Q = X * cr - Y * sr; Y = X * sr + Y * cr; return [cx + Q * S * k, cy - Y * S * k]; };
      const wing = (P, side, ang, lag) => {
        const bend = Math.cos(M.ph - .7 - lag) * .34, at = (u, v) => { const f = ang + bend * u * u; return pr(side * u * Math.cos(f), v, u * Math.sin(f)); };
        const pts = P.map(q => at(q[0], q[1])), root = at(0, P === F ? .02 : -.05), tip = at(P[Math.floor(P.length * (P === F ? .4 : .55))][0], P[Math.floor(P.length * (P === F ? .4 : .55))][1]);
        const path = () => { c.beginPath(); pts.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.closePath(); };
        const g = c.createLinearGradient(root[0], root[1], tip[0], tip[1]); g.addColorStop(0, 'rgba(210,210,210,.95)'); g.addColorStop(.28, 'rgba(112,112,112,.85)'); g.addColorStop(.72, 'rgba(66,66,66,.8)'); g.addColorStop(1, 'rgba(150,150,150,.9)');
        path(); c.fillStyle = g; c.fill();
        c.save(); path(); c.clip(); c.lineCap = 'round';
        const N = P === F ? 11 : 9;
        for (let i = 1; i < N; i++) { const e = P[Math.round((.16 + .72 * i / N) * (P.length - 1))]; c.beginPath(); for (let j = 0; j <= 10; j++) { const k = j / 10, q = at(e[0] * k, (P === F ? .02 : -.05) * (1 - k) + e[1] * k + Math.sin(k * Math.PI) * .035 * (P === F ? 1 : -1)); j ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); } c.lineWidth = S * .0085; c.strokeStyle = 'rgba(225,225,225,.8)'; c.stroke(); }
        for (const r of [.86, .74]) { c.beginPath(); P.forEach((e, i) => { const q = at(e[0] * r, e[1] * r); i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); }); c.lineWidth = S * (r > .8 ? .02 : .007); c.strokeStyle = r > .8 ? 'rgba(20,20,20,.75)' : 'rgba(230,230,230,.6)'; c.stroke(); }
        /* the eye on each wing */
        const E0 = P === F ? [.62, .46] : [.5, -.34]; for (const [r, col] of [[.12, 'rgba(240,240,240,.95)'], [.085, 'rgba(24,24,24,.9)'], [.035, 'rgba(255,255,255,1)']]) { c.beginPath(); for (let i = 0; i <= 20; i++) { const an = i / 20 * 6.283, q = at(E0[0] + Math.cos(an) * r, E0[1] + Math.sin(an) * r); i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); } c.fillStyle = col; c.fill(); }
        c.restore(); path(); c.lineWidth = S * .012; c.strokeStyle = 'rgba(255,255,255,.95)'; c.stroke();
      };
      const sides = M.yaw > 0 ? [1, -1] : [-1, 1];
      for (const sd of sides) { wing(H, sd, fl * .82 - .06, .5); wing(F, sd, fl, 0); }
      c.lineCap = 'round'; c.strokeStyle = '#fff';
      for (let i = 0; i < 12; i++) { const k = i / 11, q = pr(0, .3 - k * .78, .03), r = S * (.055 * Math.sin(Math.PI * Math.min(1, .18 + k * .9)) + .008); c.beginPath(); c.arc(q[0], q[1], r, 0, 7); c.fillStyle = i % 2 ? '#8d8d8d' : '#fff'; c.fill(); }
      for (const sd of [-1, 1]) { c.beginPath(); for (let j = 0; j <= 10; j++) { const k = j / 10, q = pr(sd * (.02 + k * .24 + k * k * .08), .32 + k * .42 - k * k * .1, .04 + k * .12); j ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); } c.lineWidth = S * .009; c.stroke(); }
      return [M.vx * a, M.vy];
    };

    /* sparks */
    const MAX = opt.quiet ? 1300 : 3200, sp = new Float32Array(MAX * 6), lv = new Float32Array(MAX * 8), pv = new Float32Array(MAX * 4); let head = 0;
    let marks = [], gain = 1, wind = [.8, -.25], cen = null, last = 0, slow = 0, T0 = performance.now() - Math.random() * 6e4;
    const CW = 104;
    const frame = now => {
      const dt = Math.min(.05, (now - (last || now - 16)) / 1000); last = now; const t = (now - T0) / 1000 * (reduce ? .35 : 1), { ctx, w, h } = s;
      /* step the quality down if the machine is struggling */
      if (!document.hidden && !opt.quiet) { slow = slow * .97 + (dt > .03 ? .03 : 0); if (slow > .72 && q > .55) { q *= .8; slow = 0; build(); } }
      const kw = Math.min(1, 960 / Math.max(w, h)), cw = Math.round(w * kw), ch = Math.round(h * kw); if (comp.width !== cw || comp.height !== ch) { comp.width = cw; comp.height = ch; }
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.clearRect(0, 0, cw, ch);
      let vel = null;
      if (src) {
        const sw = src.videoWidth || src.naturalWidth, sh = src.videoHeight || src.naturalHeight, k = (cam ? Math.max : Math.min)(cw / sw, ch / sh), dw = sw * k, dh = sh * k, X = (cw - dw) / 2, Y = (ch - dh) / 2;
        segment(now);
        c.save(); if (cam) { c.translate(cw, 0); c.scale(-1, 1); }
        c.drawImage(src, X, Y, dw, dh);
        if (p.cut !== 'on' && hasMask && (cam || maskFill > .03)) { c.globalCompositeOperation = 'destination-in'; c.imageSmoothingQuality = 'high'; c.drawImage(mask, X, Y, dw, dh); }
        c.restore();
      } else vel = moth(t, dt * (reduce ? .35 : 1), cw, ch);
      /* a small copy to find where the edges and the movement are */
      const sw = CW, sh = Math.max(8, Math.round(CW * h / w)); if (small.width !== sw || small.height !== sh) { small.width = sw; small.height = sh; small._p = null; }
      sm.globalCompositeOperation = 'copy'; sm.drawImage(comp, 0, 0, sw, sh);
      const d = sm.getImageData(0, 0, sw, sh).data, L = new Float32Array(sw * sh), P = small._p || L; let sum = 0, area = 0, mx = 0, my = 0;
      for (let i = 0, j = 0; i < L.length; i++, j += 4) { const al = d[j + 3] / 255, l = (d[j] * .3 + d[j + 1] * .59 + d[j + 2] * .11) / 255 * al; L[i] = l; sum += l; area += al; mx += (i % sw) * al; my += (i / sw | 0) * al; }
      if (hasMask && !cam) maskFill = area / L.length || maskFill;
      gain += ((src ? Math.min(3.2, Math.max(.7, 0.36 / Math.max(.05, sum / Math.max(1, area)))) : 1) - gain) * .06;
      if (area > 4) { mx /= area; my /= area; if (cen && !vel) { const k = Math.max(dt, .008) * sw; cen[2] += ((mx - cen[0]) / k - cen[2]) * .15; cen[3] += ((my - cen[1]) / k - cen[3]) * .15; vel = [cen[2], cen[3]]; } cen = [mx, my, cen?.[2] || 0, cen?.[3] || 0]; }
      if (vel) { let a = .75 - vel[0] * 5, b = -.28 - vel[1] * 5; const m = Math.hypot(a, b) || 1; wind[0] += (a / m - wind[0]) * .06; wind[1] += (b / m - wind[1]) * .06; }
      const hot = [], px = w / sw, py = h / sh;
      for (let y = 1; y < sh - 1; y++) for (let x = 1; x < sw - 1; x++) { const i = y * sw + x, e = Math.abs(L[i + 1] - L[i - 1]) + Math.abs(L[i + sw] - L[i - sw]), mv = Math.abs(L[i] - P[i]), v = (e * .55 + mv * 2.4) * gain; if (v > .16) hot.push(i, v); }
      small._p = L;
      const n = hot.length / 2;
      if (n) for (let i = 0, want = Math.min(150, n * .1 + 6) * p.sparks * dt * 60 * (opt.quiet ? .45 : 1); i < want; i++) {
        if (want - i < 1 && Math.random() > want - i) break;
        const k = Math.floor(Math.random() * n), v = hot[k * 2 + 1]; if (Math.random() > v * v * 1.7) continue;
        const id = hot[k * 2], o = head * 6; head = (head + 1) % MAX; const f = Math.random() ** 3, go = Math.min(w, h) * (.03 + .55 * f) * (.4 + v), an = Math.random() * 6.283;
        sp[o] = (id % sw + Math.random()) * px; sp[o + 1] = ((id / sw | 0) + Math.random()) * py; sp[o + 2] = wind[0] * go + Math.cos(an) * go * .28; sp[o + 3] = wind[1] * go + Math.sin(an) * go * .28; sp[o + 4] = 1; sp[o + 5] = .5 + Math.random();
      }
      let nl = 0;
      for (let i = 0; i < MAX; i++) {
        const o = i * 6; if (sp[o + 4] <= 0) continue; sp[o + 4] -= dt / (.55 + sp[o + 5] * 1.1); if (sp[o + 4] <= 0) continue;
        const dr = 1 - 1.1 * dt; sp[o + 2] *= dr; sp[o + 3] *= dr; const cu = Math.sin(sp[o + 1] * .011 + t * 1.3) * 26 * dt, cv = Math.cos(sp[o] * .012 - t) * 26 * dt; sp[o + 2] += cu; sp[o + 3] += cv; sp[o] += sp[o + 2] * dt; sp[o + 1] += sp[o + 3] * dt;
        const li = sp[o + 4], k = li * li * (.55 + .45 * Math.sin(t * 22 * sp[o + 5] + i)), m = sp[o + 5] - .5, st = .085;
        lv.set([sp[o], sp[o + 1], k, m, sp[o] - sp[o + 2] * st, sp[o + 1] - sp[o + 3] * st, 0, m], nl * 8); pv.set([sp[o], sp[o + 1], k, m], nl * 4); nl++;
      }
      /* the light */
      const [A, B] = TINTS[p.tint] || TINTS.dusk, dir = [wind[0], -wind[1]], base = { A, B, t: t % 1000, dir };
      gl.disable(gl.BLEND); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, srcT); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, comp);
      const [e0, e1] = RT.e, [t0, t1] = RT.t;
      pass(G.edge, e1, { ...base, S: srcT, P: e0.x, px: [1 / cw, 1 / ch], gain, brk: reduce ? 0 : p.brk }); RT.e = [e1, e0];
      pass(G.trail, t1, { ...base, T: t0.x, E: e1.x, keep: Math.pow(p.keep, dt * 60), k: Math.min(3, dt * 60), asp: w / h }); RT.t = [t1, t0];
      pass(G.comp, RT.c, { ...base, E: e1.x, T: t1.x, res: [w, h], glass: p.glass, edge: src ? 1.75 : 1 });
      if (nl) {
        const g = G.spark; gl.useProgram(g.q); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.uniform2f(g.u.R[0], w, h); gl.uniform1f(g.u.dpr[0], W / w * 1.3); gl.uniform3fv(g.u.A[0], A); gl.uniform3fv(g.u.B[0], B);
        gl.bindBuffer(gl.ARRAY_BUFFER, sbuf);
        gl.bufferData(gl.ARRAY_BUFFER, lv.subarray(0, nl * 8), gl.DYNAMIC_DRAW); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.uniform1f(g.u.pt[0], 0); gl.drawArrays(gl.LINES, 0, nl * 2);
        gl.bufferData(gl.ARRAY_BUFFER, pv.subarray(0, nl * 4), gl.DYNAMIC_DRAW); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.uniform1f(g.u.pt[0], 1); gl.drawArrays(gl.POINTS, 0, nl);
        gl.disable(gl.BLEND);
      }
      let from = RT.c; for (const r of RT.d) { pass(G.down, r, { S: from.x, px: [.5 / from.w, .5 / from.h] }); from = r; }
      for (let i = RT.u.length - 1; i >= 0; i--) { pass(G.up, RT.u[i], { S: from.x, Q: RT.d[i].x, px: [1 / from.w, 1 / from.h] }); from = RT.u[i]; }
      pass(G.out, null, { ...base, C: RT.c.x, G: from.x, glow: p.glow, split: 1 });
      ctx.globalCompositeOperation = 'source-over'; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(gc, 0, 0, w, h);

      /* what the tracker is holding on to, with its real position */
      const want = Math.min(p.marks, opt.quiet ? 4 : 16);
      marks = marks.filter(m => (m.life -= dt) > 0).slice(0, want);
      if (n && marks.length < want && Math.random() < dt * 9) {
        let b = -1, bv = 0; for (let i = 0; i < 26; i++) { const k = Math.floor(Math.random() * n), v = hot[k * 2 + 1], id = hot[k * 2], x = (id % sw + .5) * px, y = ((id / sw | 0) + .5) * py; if (v > bv && x > 24 && x < w - 110 && y > 70 && y < h - 70 && marks.every(m => Math.hypot(m.x - x, m.y - y) > 54)) { bv = v; b = k; } }
        if (b >= 0) { const id = hot[b * 2]; marks.push({ x: (id % sw + .5) * px, y: ((id / sw | 0) + .5) * py, life: 1 + Math.random() * 2.6, box: Math.random() < .4 ? 34 + Math.random() * 76 : 0 }); }
      }
      if (marks.length) {
        ctx.font = '10px "Terminal Mono",monospace'; ctx.textBaseline = 'middle'; ctx.lineWidth = 1; const warm = `rgba(${A.map(v => Math.round(120 + v * 135)).join()},`;
        marks.forEach((m, i) => {
          let bx = 0, by = 0, bw = 0; for (let k = 0; k < n; k++) { const x = (hot[k * 2] % sw + .5) * px, y = ((hot[k * 2] / sw | 0) + .5) * py, D = Math.hypot(x - m.x, y - m.y); if (D < 42) { const v = hot[k * 2 + 1] * (1 - D / 42); bx += x * v; by += y * v; bw += v; } }
          if (bw) { m.x += (bx / bw - m.x) * .35; m.y += (by / bw - m.y) * .35; } else m.life -= dt * 4;
          const al = Math.min(1, m.life * 4), x = Math.round(m.x) + .5, y = Math.round(m.y) + .5;
          if (m.box) { ctx.strokeStyle = warm + .85 * al + ')'; ctx.strokeRect(x - m.box / 2 | 0, y - m.box / 2 | 0, m.box | 0, m.box | 0); }
          const nx = marks[i + 1]; if (nx && i % 3 === 0 && Math.hypot(nx.x - m.x, nx.y - m.y) < 240) { ctx.strokeStyle = warm + .3 * al + ')'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(nx.x, nx.y); ctx.stroke(); }
          const lab = `x:${Math.round(m.x)} y:${Math.round(m.y)}`, lw = ctx.measureText(lab).width; ctx.fillStyle = `rgba(13,13,15,${.62 * al})`; ctx.fillRect(x + 4, y - 15, lw + 6, 13);
          ctx.fillStyle = `rgba(255,255,255,${al})`; ctx.fillRect(x - 1.5, y - 1.5, 3, 3); ctx.fillText(lab, x + 7, y - 8);
        });
      }
      s.present('white');
    };
    const stop = loop(frame);
    return {
      action(a) { if (a === 'camera') useCamera(); },
      set() {},
      file(id, f) {
        drop(); url = URL.createObjectURL(f); cta.hidden = true; const fail = () => { drop(); say('That file wouldn’t open. Try a JPG, PNG or MP4.', 5000); };
        if (f.type.startsWith('video/')) { const v = document.createElement('video'); v.src = url; v.loop = v.muted = v.playsInline = true; v.onerror = fail; v.play().then(() => { src = v; wantModel(); }).catch(fail); }
        else { const im = new Image(); im.onload = () => { src = im; still = true; wantModel(); }; im.onerror = fail; im.src = url; }
      },
      destroy() { alive = false; stop(); drop(); clearTimeout(ht); s.ro.disconnect(); gl.getExtension('WEBGL_lose_context')?.loseContext(); }
    };
  }
};
