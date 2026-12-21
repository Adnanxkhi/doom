/* The garden. Every flower is a project: it is drawn only as contour lines,
   dithered to a bitmap and lit with a warm fringe above and a cool one below.
   When a flower opens, the project's artwork blooms inside its petals and the
   light on the whole page takes on that project's colours.

   <canvas class="bloom" data-garden="hero">   interactive, opens by itself
   <canvas class="bloom" data-garden="foot">   grows up from the footer
   <canvas class="specimen" data-petals data-seed>   one flower, for a page */
{
  const CELL = 3, N = 8;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const DATA = JSON.parse(document.getElementById('garden')?.textContent || '[]');
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
  const WARM = rgb('#ff8a55'), COOL = rgb('#5f78ff');

  const VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  const FS1 = `precision highp float;
uniform vec2 R;uniform vec2 M;uniform float MA;uniform float FD;uniform float T;uniform float LV;
uniform vec4 F[${N}];uniform vec4 G[${N}];
uniform sampler2D I0;uniform sampler2D I1;uniform vec2 OI;uniform vec2 OA;
float bayer2(vec2 a){a=floor(a);return fract(a.x/2.+a.y*a.y*.75);}
float bayer8(vec2 a){return bayer2(.25*a)*.0625+bayer2(.5*a)*.25+bayer2(a);}
float flower(vec2 p,vec4 f,vec4 g){
  vec2 d=p-f.xy;float r=length(d),a=atan(d.y,d.x);
  float w=mix(.6,.8,g.w),k=mix(.4,.2,g.w);
  float rr=f.z*(w+k*cos(f.w*a+g.x)+.07*sin(3.*a-T*.4+g.z));
  return exp(-r*r/(rr*rr))*g.y;
}
float field(vec2 p){
  vec2 dm=p-M;float m=exp(-dot(dm,dm)/(110.*110.))*MA;
  p+=normalize(dm+.001)*38.*m;
  float f=0.;
  for(int i=0;i<${N};i++)f+=flower(p,F[i],G[i]);
  return 1.-exp(-f*1.3);
}
vec3 art(sampler2D s,vec2 p,vec4 f,float b){
  vec2 u=(p-f.xy)/(f.z*vec2(1.,1.25))*.5+.5;
  vec3 c=texture2D(s,clamp(u,.004,.996)).rgb;
  return clamp(floor(c*5.+b)/5.,0.,1.);
}
void main(){
  vec2 p=floor(vec2(gl_FragCoord.x,R.y-gl_FragCoord.y))+.5;
  float f=field(p);
  vec2 g=vec2(field(p+vec2(1.,0.))-field(p-vec2(1.,0.)),field(p+vec2(0.,1.))-field(p-vec2(0.,1.)))*.5;
  float v=f*LV,fr=fract(v);
  float dd=min(fr,1.-fr)/max(length(g)*LV,1e-4);
  float line=(1.-smoothstep(.15,.85,dd))*smoothstep(.02,.08,f);
  float I=max(line*pow(clamp(.2+f,0.,1.),1.25),.05*smoothstep(.1,1.,f));
  float y=p.y/R.y,b=bayer8(p);
  float fade=1.;
  if(FD<.5)fade=1.-smoothstep(.12,.66,y);
  else if(FD<1.5)fade=smoothstep(.28,.88,y)*smoothstep(1.,.86,y);
  I*=fade;
  vec4 o=vec4(1.,1.,1.,step(b+.001,I));
  for(int k=0;k<2;k++){
    float oi=k==0?OI.x:OI.y,oa=k==0?OA.x:OA.y;
    if(oi<0.||oa<=0.)continue;
    for(int i=0;i<${N};i++){
      if(abs(float(i)-oi)>.5)continue;
      float q=flower(p,F[i],G[i]);
      float m=smoothstep(.16,.46,q)*1.02;
      m=smoothstep(1.-oa,1.-oa+.35,m*.65+.35*oa*step(.001,m))*step(.02,m)*min(1.,m*3.);
      if(m>b+.002){
        vec3 c=k==0?art(I0,p,F[i],b):art(I1,p,F[i],b);
        o=vec4(c,.5);
      }
    }
  }
  gl_FragColor=o;
}`;
  const FS2 = `precision highp float;
uniform vec2 R;uniform sampler2D S;uniform vec3 W;uniform vec3 K;
vec4 at(vec2 o){return texture2D(S,(gl_FragCoord.xy+o)/R);}
void main(){
  vec4 c=at(vec2(0.));
  if(c.a>.75){gl_FragColor=vec4(1.);return;}
  if(c.a>.25){gl_FragColor=vec4(c.rgb,1.);return;}
  float w=step(.75,at(vec2(0.,-1.)).a),k=step(.75,at(vec2(0.,1.)).a);
  vec3 col=W*w*.88+K*k*.95;
  gl_FragColor=vec4(min(col,1.),max(w*.88,k*.95));
}`;

  /* the page's light follows whatever is open */
  const root = document.documentElement;
  const home = [root.style.getPropertyValue('--warm') || '#ff8a55', root.style.getPropertyValue('--cool') || '#5f78ff'].map(s => s.trim());
  window.doomLight = l => { const [w, c] = l || home; root.style.setProperty('--warm', w); root.style.setProperty('--cool', c); };

  const pics = {};
  const pic = s => pics[s] || (pics[s] = new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = `img/${s}/bloom.webp`; }));

  document.querySelectorAll('canvas.bloom,canvas.specimen').forEach(cv => {
    const gl = cv.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false });
    if (!gl) return;
    const kind = cv.classList.contains('specimen') ? 'specimen' : (cv.dataset.garden || 'foot');
    const hero = kind === 'hero';
    const prog = fs => {
      const p = gl.createProgram();
      for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]]) {
        const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o);
        if (!gl.getShaderParameter(o, gl.COMPILE_STATUS) && !gl.isContextLost()) console.error(gl.getShaderInfoLog(o));
        gl.attachShader(p, o);
      }
      gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p);
      const c = {}; return { p, u: n => c[n] !== undefined ? c[n] : (c[n] = gl.getUniformLocation(p, n)) };
    };
    const A = prog(FS1), B = prog(FS2);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const tex = () => {
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([20, 20, 24, 255]));
      for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      return t;
    };
    const art = [tex(), tex()], buf = tex(), fb = gl.createFramebuffer();
    let W = 1, H = 1;                       // css px
    const size = () => {
      const r = cv.getBoundingClientRect(); if (!r.width) return;
      W = r.width; H = r.height;
      cv.width = Math.max(1, Math.ceil(W / CELL)); cv.height = Math.max(1, Math.ceil(H / CELL));
      gl.bindTexture(gl.TEXTURE_2D, buf);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, cv.width, cv.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, buf, 0);
    };

    /* flowers */
    let now = 0, deck = [];
    const next = () => { if (!deck.length) deck = DATA.map((_, i) => i).sort(() => Math.random() - .5); return deck.pop(); };
    const small = () => W < 760;
    const count = () => kind === 'specimen' ? 1 : small() ? 4 : 7;
    const spawn = (slot, age = 0, at) => {
      const d = DATA.length ? DATA[next()] : null, n = count();
      const h = Math.random, up = kind === 'foot';
      if (d && hero) pic(d.s).catch(() => {});
      return {
        d, slot, born: now - age, life: 26 + h() * 14,
        x: at ? at[0] : (slot + .15 + .7 * h()) / n, y: at ? at[1] : up ? .5 + .38 * h() : .1 + .4 * h(),
        s: Math.min(H * (.13 + .12 * h()), W * (small() ? .2 : .1) * (.9 + .7 * h())) * .92,
        pet: d ? clamp(d.p, 3, 11) : 4 + Math.floor(h() * 6), rot: h() * 6.283, spin: (h() - .5) * .07, seed: h() * 9,
        open: 0, cx: 0, cy: 0, rad: 0, amp: 0
      };
    };
    let fl = [];
    const plantAll = () => { fl = Array.from({ length: count() }, (_, i) => spawn(i, 5 + Math.random() * 16)); };
    size();
    if (kind === 'specimen') {
      fl = [{ d: null, born: -3, life: 1e9, x: .5, y: .5, s: 0, pet: clamp(+cv.dataset.petals || 6, 3, 19), rot: (+cv.dataset.seed || 1) * 1.7, spin: .05, seed: +cv.dataset.seed || 1, open: 0 }];
    } else plantAll();

    /* what is open: slot 0 / 1 alternate so one can close while the next opens */
    const slots = [{ f: null, a: 0, on: false }, { f: null, a: 0, on: false }];
    let cur = null, auto = true, autoAt = 1.2, link = null, held = 0;
    const show = async (f, byHand) => {
      if (cur && cur.f === f) { auto = !byHand; return; }
      if (cur) cur.on = false;
      cur = null; auto = !byHand;
      if (!f || !f.d) { window.doomLight(null); return; }
      const s = slots.find(q => !q.on && q.a < .02 && q !== cur) || slots.slice().sort((a, b) => a.a - b.a)[0];
      if (s.f) s.f.open = 0;
      s.f = f; s.on = false; s.a = 0; cur = s; held = now;
      try {
        const im = await pic(f.d.s);
        if (s.f !== f) return;
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, art[slots.indexOf(s)]);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
      } catch (e) { if (cur === s) cur = null; return; }
      if (cur === s) {
        s.on = true;                        // only open once the artwork is here
        window.doomLight(f.d.l);
        if (link) {
          link.href = `work/${f.d.s}.html`;
          link.querySelector('.n').textContent = f.d.n; link.querySelector('.t').textContent = f.d.t; link.querySelector('.r').textContent = f.d.r;
        }
      }
    };

    let mx = -9999, my = -9999, ma = 0, tma = 0, visible = true;
    if (hero) {
      link = document.getElementById('petal');
      const over = e => {
        const r = cv.getBoundingClientRect();
        mx = e.clientX - r.left; my = e.clientY - r.top;
        const inside = my > 0 && my < H * .8;
        tma = inside ? 1 : 0;
        if (!inside || e.pointerType === 'touch') { if (!auto && !inside) { show(null); auto = true; autoAt = now + 2.5; } return; }
        if (e.target.closest && e.target.closest('header,.row,button')) return;
        let best = null, bd = 1;
        for (const f of fl) { const q = Math.hypot(mx - f.cx, my - f.cy) / (f.rad * (cur && cur.f === f ? .95 : .8)); if (f.amp > .5 && q < bd) { bd = q; best = f; } }
        if (best) show(best, true);
        else if (!auto) { show(null); auto = true; autoAt = now + 2.2; }
      };
      addEventListener('pointermove', over, { passive: true });
      /* tap or click empty ground to plant the next project */
      document.querySelector('main').addEventListener('click', e => {
        if (e.target.closest('a,button,#work,#lab')) return;
        const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
        if (y > H * .75) return;
        const hit = fl.find(f => f.amp > .4 && Math.hypot(x - f.cx, y - f.cy) < f.rad * .8);
        if (hit) return show(hit, true);
        let old = fl.filter(f => !cur || cur.f !== f).sort((a, b) => a.born - b.born)[0];
        const i = fl.indexOf(old); fl[i] = spawn(old.slot, 0, [x / W, y / H]); fl[i].planted = true;
        setTimeout(() => { if (fl[i] && fl[i].planted) show(fl[i], true); }, 900);
      });
    } else {
      addEventListener('pointermove', e => {
        const r = cv.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top;
        tma = mx > 0 && my > 0 && mx < r.width && my < r.height ? 1 : 0;
      }, { passive: true });
    }
    const seen = new IntersectionObserver(es => { visible = es[es.length - 1].isIntersecting; if (hero && !visible) { if (cur) { show(null); auto = true; autoAt = now + 1; } } });
    seen.observe(cv);

    const F = new Float32Array(N * 4), G = new Float32Array(N * 4);
    const draw = dt => {
      now += dt;
      ma += (tma * (cur && !auto ? .15 : 1) - ma) * .08;
      const big = Math.min(W * (small() ? .42 : .18), H * (small() ? .25 : .27));
      slots.forEach(s => { s.a += ((s.on ? 1 : 0) - s.a) * (1 - Math.exp(-dt * (s.on ? 3.2 : 6))); if (s.f) s.f.open = s.on ? smooth(0, .8, s.a) : s.a; });
      F.fill(0); G.fill(0);
      fl.forEach((f, i) => {
        let age = now - f.born;
        if (cur && cur.f === f && age > f.life - 9) { f.born = now - (f.life - 9); age = now - f.born; }   // an open flower doesn't age
        if (age > f.life && kind !== 'specimen') { const o = f.open; if (o < .02) { f = fl[i] = spawn(f.slot); age = 0; } }
        const grow = smooth(0, f.planted ? 1.6 : 6, age), fade = kind === 'specimen' ? 1 : 1 - smooth(f.life - 8, f.life, age);
        const base = kind === 'specimen' ? Math.min(W, H) * .4 * grow : f.s * (.35 + .75 * grow + .25 * clamp(age / f.life, 0, 1));
        const rad = base + (Math.max(big, base) - base) * f.open;
        let x = f.x * W, y = f.y * H - (kind === 'hero' ? clamp(age / f.life, 0, 1) * H * .04 : 0);
        if (f.open > 0) {
          const tx = clamp(x, rad * .8, W - rad * .8), ty = clamp(y, 56 + rad * .92, Math.max(56 + rad * .92, H * .33));
          x += (tx - x) * f.open; y += (ty - y) * f.open;
        }
        f.cx = x; f.cy = y; f.rad = rad; f.amp = fade * grow;
        F.set([x / CELL, y / CELL, Math.max(1, rad / CELL), f.pet], i * 4);
        G.set([f.rot + now * f.spin, fade * (.62 + .38 * Math.max(f.open, (f.seed * 7) % 1)) * smooth(0, 1.2, age), f.seed, f.open], i * 4);
      });
      for (let i = fl.length; i < N; i++) F[i * 4 + 2] = 1;
      if (hero && auto && now > autoAt && visible) {
        const ripe = fl.filter(f => f.d && f.amp > .75 && now - f.born < f.life - 10 && (!cur || cur.f !== f));
        const pool = cur || small() ? ripe : ripe.filter(f => f.x > .42).concat(ripe).slice(0, 2);
        if (pool.length) { show(pool[Math.floor(Math.random() * pool.length)]); autoAt = now + 5.2; } else autoAt = now + 1;
      }
      if (link) {
        const f = cur && cur.f, a = cur ? cur.a : 0;
        link.classList.toggle('on', !!f && a > .35);
        if (f) { const r = f.rad * .74; link.style.width = link.style.height = r * 2 + 'px'; link.style.transform = `translate(${(f.cx - r).toFixed(1)}px,${(f.cy - r).toFixed(1)}px)`; }
      }

      gl.viewport(0, 0, cv.width, cv.height);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.useProgram(A.p);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, art[0]);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, art[1]);
      gl.uniform1i(A.u('I0'), 0); gl.uniform1i(A.u('I1'), 1);
      gl.uniform2f(A.u('R'), cv.width, cv.height);
      gl.uniform2f(A.u('M'), mx / CELL, my / CELL); gl.uniform1f(A.u('MA'), ma);
      gl.uniform1f(A.u('FD'), kind === 'specimen' ? 2 : kind === 'foot' ? 1 : 0);
      gl.uniform1f(A.u('T'), now); gl.uniform1f(A.u('LV'), kind === 'specimen' ? 7 : 5);
      gl.uniform4fv(A.u('F'), F); gl.uniform4fv(A.u('G'), G);
      gl.uniform2f(A.u('OI'), slots[0].f ? fl.indexOf(slots[0].f) : -1, slots[1].f ? fl.indexOf(slots[1].f) : -1);
      gl.uniform2f(A.u('OA'), slots[0].a, slots[1].a);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.useProgram(B.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, buf);
      const cs = getComputedStyle(root), pc = (n, d) => { const m = cs.getPropertyValue(n).match(/[\d.]+/g); return cs.getPropertyValue(n).includes('rgb') && m ? m.slice(0, 3).map(v => v / 255) : /^\s*#/.test(cs.getPropertyValue(n)) ? rgb(cs.getPropertyValue(n).trim()) : d; };
      gl.uniform1i(B.u('S'), 0); gl.uniform2f(B.u('R'), cv.width, cv.height);
      gl.uniform3fv(B.u('W'), pc('--warm', WARM)); gl.uniform3fv(B.u('K'), pc('--cool', COOL));
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    let last = 0, wasSmall = small();
    new ResizeObserver(() => { size(); if (kind !== 'specimen' && small() !== wasSmall) { wasSmall = small(); slots.forEach(s => { s.f = null; s.a = 0; s.on = false; }); cur = null; plantAll(); } if (reduce) draw(0); }).observe(cv);
    if (reduce) { auto = false; now = 12; draw(0); if (hero) { const f = fl.find(q => q.x > .5) || fl[0]; show(f).then(() => { for (let i = 0; i < 60; i++) draw(.05); addEventListener('pointermove', () => requestAnimationFrame(() => draw(.05))); }); } return; }
    const frame = t => {
      if (visible && !document.hidden && t - last > 32) { const dt = Math.min(.1, (t - last) / 1000); last = t; draw(dt); }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  });
}
