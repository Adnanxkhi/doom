import { canvas2d, loop, reduce, INK, FACE, PASHTO, fontsReady } from './core.js';

/* Two chemicals on a petri dish: one feeds, one eats and spreads. */
const KIND = { coral: [.0545, .062], maze: [.029, .057], cells: [.0367, .0649], worms: [.046, .063] };
const VS = '#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
const SIM = `#version 300 es
precision highp float;uniform sampler2D S;uniform sampler2D W;uniform vec2 R,M,M0;uniform float F,K,B,SEED,ER;out vec4 o;
float seg(vec2 p,vec2 a,vec2 b){vec2 d=b-a;float t=clamp(dot(p-a,d)/max(dot(d,d),1e-4),0.,1.);return length(p-a-d*t);}
void main(){ivec2 p=ivec2(gl_FragCoord.xy),m=ivec2(R)-1;
#define T(x,y) texelFetch(S,clamp(p+ivec2(x,y),ivec2(0),m),0).xy
vec2 c=T(0,0),l=.2*(T(1,0)+T(-1,0)+T(0,1)+T(0,-1))+.05*(T(1,1)+T(-1,1)+T(1,-1)+T(-1,-1))-c;
float r=c.x*c.y*c.y;c+=vec2(1.*l.x-r+F*(1.-c.x),.5*l.y+r-(F+K)*c.y);
if(SEED>.5){float w=texture(W,gl_FragCoord.xy/R).r;c=vec2(1.-.5*w,.5*w);}
if(B>0.){float d=seg(gl_FragCoord.xy,M0,M);if(d<B){if(ER>.5)c=vec2(1.,0.);else c.y=max(c.y,.6);}}
o=vec4(clamp(c,0.,1.),0.,1.);}`;
const OUT = `#version 300 es
precision highp float;uniform sampler2D S;uniform vec2 R,Q;uniform float L,MODE,CELL;out vec4 o;
float b2(vec2 a){a=floor(a);return fract(a.x/2.+a.y*a.y*.75);}float b8(vec2 a){return b2(.25*a)*.0625+b2(.5*a)*.25+b2(a);}
float v(vec2 p){return texture(S,p/Q).y;}
void main(){vec2 c=floor(gl_FragCoord.xy)+.5;vec2 p=c;float f=v(p)*3.;
vec2 g=vec2(v(p+vec2(1.,0.))-v(p-vec2(1.,0.)),v(p+vec2(0.,1.))-v(p-vec2(0.,1.)))*1.5;
float k=f*L,fr=fract(k),d=min(fr,1.-fr)/max(length(g)*L,1e-4);
float line=(1.-smoothstep(.2,1.1,d))*smoothstep(.05,.2,f);
float I=MODE<.5?max(line,.12*smoothstep(.3,.9,f)):smoothstep(.25,.95,f);
o=vec4(vec3(step(b8(c)+.001,I)),1.);}`;

export default {
  controls: [
    { type: 'text', id: 'word', label: 'Start from a word', value: 'doom', max: 12 },
    PASHTO,
    { type: 'chips', id: 'kind', label: 'Species', options: [['coral', 'Coral'], ['maze', 'Maze'], ['worms', 'Worms'], ['cells', 'Cells']] },
    { type: 'range', id: 'speed', label: 'Speed', min: 1, max: 30, step: 1, value: 12 },
    { type: 'range', id: 'lines', label: 'Contour lines', min: 1, max: 6, step: 1, value: 2 },
    { type: 'range', id: 'brush', label: 'Brush', min: 2, max: 30, step: 1, value: 8 },
    { type: 'chips', id: 'tool', label: 'Cursor', options: [['feed', 'Feed'], ['erase', 'Erase']] },
    { type: 'chips', id: 'look', label: 'Look', options: [['line', 'Lines'], ['fill', 'Solid']] },
    INK,
    { type: 'buttons', items: [['again', 'Grow again'], ['clear', 'Empty dish']] },
  ],
  mount(stage, p) {
    const s = canvas2d(stage), CELL = 2;
    const gc = document.createElement('canvas'), gl = gc.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false });
    const ok = gl && (gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
    if (!ok) {
      const n = document.createElement('p'); n.className = 'hint m'; n.textContent = 'This one needs WebGL 2, which this browser doesn’t offer.'; stage.appendChild(n);
      s.present('white'); return { destroy() { s.ro.disconnect(); } };
    }
    const prog = f => { const q = gl.createProgram(); for (const [t, c] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(t); gl.shaderSource(o, c); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); gl.attachShader(q, o); } gl.bindAttribLocation(q, 0, 'a'); gl.linkProgram(q); return q; };
    const A = prog(SIM), B = prog(OUT), u = (q, n) => gl.getUniformLocation(q, n);
    const UA = Object.fromEntries('S W R M M0 F K B SEED ER'.split(' ').map(n => [n, u(A, n)])), UB = Object.fromEntries('S R Q L MODE'.split(' ').map(n => [n, u(B, n)]));
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    let W = 0, H = 0, tx = [], fb = [], i = 0, wt = gl.createTexture(), steps = 0;
    const par = (t, f) => { gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, f], [gl.TEXTURE_MAG_FILTER, f], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); };
    let m = null, m0 = null, down = false;
    const step = seed => {
      const [F, K] = KIND[p.kind];
      gl.useProgram(A); gl.viewport(0, 0, W, H);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb[1 - i]);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tx[i]); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, wt);
      gl.uniform1i(UA.S, 0); gl.uniform1i(UA.W, 1); gl.uniform2f(UA.R, W, H); gl.uniform1f(UA.F, F); gl.uniform1f(UA.K, K);
      gl.uniform1f(UA.SEED, seed ? 1 : 0); gl.uniform1f(UA.ER, p.tool === 'erase' ? 1 : 0);
      gl.uniform1f(UA.B, m ? p.brush * (down ? 1 : .45) : 0);
      if (m) { gl.uniform2f(UA.M, m[0] / CELL, H - m[1] / CELL); const o = m0 || m; gl.uniform2f(UA.M0, o[0] / CELL, H - o[1] / CELL); }
      gl.drawArrays(gl.TRIANGLES, 0, 3); i = 1 - i;
    };
    const seed = empty => {
      const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
      g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.fillStyle = '#fff';
      const word = empty ? '' : (p.word || '').trim();
      if (word) {
        let fs = H * .6; g.font = `500 ${fs}px ${FACE}`; const w = g.measureText(word).width; if (w > W * .72) fs *= W * .72 / w;
        g.font = `500 ${fs}px ${FACE}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(word, W / 2, H / 2);
      } else if (!empty) for (let k = 0; k < 14; k++) { g.beginPath(); g.arc(W * Math.random(), H * Math.random(), 4 + Math.random() * 8, 0, 7); g.fill(); }
      par(wt, gl.LINEAR); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      const k = m; m = null; step(true); m = k; steps = 0;
    };
    const fit = () => {
      W = Math.max(8, Math.ceil(s.w / CELL)); H = Math.max(8, Math.ceil(s.h / CELL)); gc.width = W; gc.height = H;
      tx.forEach(t => gl.deleteTexture(t)); tx = []; fb = [];
      for (let k = 0; k < 2; k++) {
        const t = gl.createTexture(); par(t, gl.NEAREST); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, W, H, 0, gl.RGBA, gl.HALF_FLOAT, null);
        const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); tx.push(t); fb.push(f);
      }
      i = 0; seed();
    };
    s.onresize = fit; fit();
    fontsReady().then(() => { if (steps < 200) seed(); });
    const at = e => { const r = stage.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    stage.addEventListener('pointerdown', e => { down = true; m = at(e); m0 = m; });
    stage.addEventListener('pointermove', e => { m0 = m || at(e); m = at(e); });
    stage.addEventListener('pointerleave', () => { m = m0 = null; down = false; });
    const up = e => { down = false; if (e.pointerType === 'touch') m = m0 = null; }; addEventListener('pointerup', up);
    const stop = loop(() => {
      const n = reduce && steps > 2400 ? 0 : p.speed; for (let k = 0; k < n; k++) step(false); steps += n; m0 = m;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.useProgram(B); gl.viewport(0, 0, W, H);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tx[i]); gl.uniform1i(UB.S, 0); gl.uniform2f(UB.Q, W, H); gl.uniform1f(UB.L, p.lines); gl.uniform1f(UB.MODE, p.look === 'fill' ? 1 : 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      s.ctx.imageSmoothingEnabled = false; s.ctx.drawImage(gc, 0, 0, W * CELL, H * CELL); s.present(p.ink);
    });
    let deb;
    return {
      set(id) { if (id === 'word') { clearTimeout(deb); deb = setTimeout(() => seed(), 250); } },
      action(a) { seed(a === 'clear'); },
      destroy() { stop(); clearTimeout(deb); removeEventListener('pointerup', up); s.ro.disconnect(); gl.getExtension('WEBGL_lose_context')?.loseContext(); }
    };
  }
};
