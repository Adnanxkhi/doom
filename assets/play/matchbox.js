import * as T from './vendor/three-0.187.0.js';
import { ticker } from './play.js';

/* Dil Ke Parday: a matchbox in a dark room. Pull the drawer, take a match,
   strike it down the side, and carry the flame to the posters on the wall. */
const W = 1, H = 1.9, D = .38, LEN = 1.5;
export default async (stage, kit) => {
  const r = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); r.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  r.outputColorSpace = T.SRGBColorSpace; r.toneMapping = T.NoToneMapping; r.setClearColor(0x08080a); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap;
  stage.appendChild(r.domElement); const el = r.domElement;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(28, 1, .1, 40); cam.position.set(0, 0, 9);
  const load = new T.TextureLoader(), tex = s => load.loadAsync(kit.IMG + s).then(t => { t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; });
  const [top0, side0, top1, side1, cover, a7, a8, a9] = await Promise.all(['play/dkp-top0.webp', 'play/dkp-side0.webp', 'play/dkp-top1.webp', 'play/dkp-side1.webp', 'dil-ke-parday/02-t.webp', 'dil-ke-parday/07-t.webp', 'dil-ke-parday/08-t.webp', 'dil-ke-parday/09-t.webp'].map(tex));

  /* the wall */
  const wall = new T.Mesh(new T.PlaneGeometry(30, 16), new T.MeshStandardMaterial({ color: 0x3a3634, roughness: 1 })); wall.position.z = -1.5; wall.receiveShadow = true; scene.add(wall);
  const arts = [[cover, 2.9, 2.9], [a7, 1.75, 2.47], [a8, 1.75, 2.47], [a9, 1.75, 2.47]].map(([t, w, h]) => {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: t, roughness: .95, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .006 })); m.position.z = -1.46; m.receiveShadow = true; scene.add(m); return m;
  });

  /* the box */
  const box = new T.Group(); scene.add(box);
  const GL = .2, print = m => new T.MeshStandardMaterial({ map: m, roughness: .8, emissive: 0xffffff, emissiveMap: m, emissiveIntensity: GL, side: T.FrontSide });
  const face = print(top0), sideM = print(side0), card = new T.MeshStandardMaterial({ color: 0xe9e5dd, roughness: .95, emissive: 0xe9e5dd, emissiveIntensity: GL * .7, side: T.DoubleSide }), inner = new T.MeshStandardMaterial({ color: 0xcfc9bd, roughness: 1, emissive: 0xcfc9bd, emissiveIntensity: GL * .4, side: T.BackSide });
  const none = new T.MeshBasicMaterial({ visible: false });
  const sleeve = new T.Mesh(new T.BoxGeometry(W, H, D), [sideM, sideM, none, none, face, card]); sleeve.castShadow = true; box.add(sleeve);
  const lining = new T.Mesh(new T.BoxGeometry(W - .008, H - .002, D - .008), [inner, inner, none, none, inner, inner]); box.add(lining);
  const drawer = new T.Group(); box.add(drawer);
  const wallB = (w, h, d, x, y, z) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), card); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; drawer.add(m); return m; };
  const dw = W - .05, dd = D - .05, th = .018;
  wallB(dw, H - .02, th, 0, 0, -dd / 2); wallB(th, H - .02, dd, -dw / 2, 0, 0); wallB(th, H - .02, dd, dw / 2, 0, 0); wallB(dw, th, dd, 0, H / 2 - .02, 0); wallB(dw, th, dd, 0, -H / 2 + .02, 0);

  /* matches */
  const wood = new T.MeshStandardMaterial({ color: 0xd9b77c, roughness: .9, emissive: 0xd9b77c, emissiveIntensity: GL * .6 }), red = new T.MeshStandardMaterial({ color: 0xc92a1c, roughness: .85, emissive: 0xc92a1c, emissiveIntensity: GL }), black = new T.MeshStandardMaterial({ color: 0x0b0908, roughness: 1 });
  const gS = new T.BoxGeometry(.052, LEN, .052).translate(0, LEN / 2, 0), gH = new T.SphereGeometry(.052, 16, 14).scale(1, 1.75, 1).translate(0, LEN + .01, 0);
  const newMatch = () => { const g = new T.Group(), s = new T.Mesh(gS, wood), h = new T.Mesh(gH, red); s.castShadow = h.castShadow = true; g.add(s, h); g.userData = { s, h }; return g; };
  let pack = [];
  const fill = () => { pack.forEach(m => drawer.remove(m)); pack = []; for (let i = 0; i < 16; i++) { const m = newMatch(), row = i % 2; m.position.set(-.38 + (i >> 1) * .1 + row * .035, -.93 + Math.random() * .09, -.09 + row * .1); m.rotation.z = (Math.random() - .5) * .035; m.scale.y = 1.13; m.userData.h.scale.y = .88; drawer.add(m); pack.push(m); } };
  fill();

  /* light */
  scene.add(new T.AmbientLight(0x8fa0ff, .012)); const moon = new T.PointLight(0x9db2ff, 5, 3.4, 1.2); scene.add(moon);
  const glow = new T.PointLight(0xffa652, 0, 11, 1.9); glow.castShadow = true; glow.shadow.mapSize.set(512, 512); glow.shadow.bias = -.004; glow.shadow.radius = 6; scene.add(glow);
  const bb = 'varying vec2 u;uniform float lean;void main(){u=uv;vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);vec2 q=position.xy;q.x+=lean*uv.y*uv.y;p.xy+=q;gl_Position=projectionMatrix*p;}';
  const flameM = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { t: { value: 0 }, k: { value: 0 }, lean: { value: 0 } }, vertexShader: bb, fragmentShader: `varying vec2 u;uniform float t,k;
    float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    void main(){vec2 p=vec2((u.x-.5)*2.,u.y);p.x+=(n(vec2(p.y*3.-t*3.4,t))-.5)*.55*p.y;p.y-=.1;float y=p.y/max(k,.01);
    float w=.40*pow(max(1.-y,0.),.62)*smoothstep(0.,.2,y)*step(0.,y);float d=abs(p.x)/max(w,.001);float b=smoothstep(1.,.25,d)*step(y,1.);float c=smoothstep(.72,.0,d)*smoothstep(1.,.35,y);
    vec3 o=mix(vec3(1.,.28,.05),vec3(1.,.66,.2),b)*b*.85+vec3(1.,.93,.7)*c*1.1;o+=vec3(.1,.22,1.)*smoothstep(.2,.0,y)*step(0.,y)*smoothstep(1.2,.2,d)*.65;
    float halo=exp(-dot(vec2(p.x*1.1,(p.y-.35)*1.3),vec2(p.x*1.1,(p.y-.35)*1.3))*5.)*.16*k;o+=vec3(1.,.5,.2)*halo*smoothstep(1.,.7,abs(p.x))*smoothstep(0.,.12,u.y)*smoothstep(1.,.85,u.y);gl_FragColor=vec4(o,1.);}` });
  const flame = new T.Mesh(new T.PlaneGeometry(.8, 1.05).translate(0, .43, 0), flameM); flame.renderOrder = 5; flame.visible = false; scene.add(flame);
  const smokes = Array.from({ length: 18 }, () => { const m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { a: { value: 0 }, lean: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=uv;vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);p.xy+=position.xy*length(modelMatrix[0].xyz);gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec2 u;uniform float a;void main(){float d=length(u-.5)*2.;gl_FragColor=vec4(vec3(.62,.63,.68),smoothstep(1.,0.,d)*a);}' })); m.visible = false; m.userData.l = 0; scene.add(m); return m; }); let si = 0;
  const sparks = Array.from({ length: 40 }, () => { const m = new T.Mesh(new T.SphereGeometry(.011, 5, 4), new T.MeshBasicMaterial({ color: 0xffc070 })); m.visible = false; m.userData = { l: 0, v: new T.Vector3() }; scene.add(m); return m; }); let ki = 0;

  /* state */
  let open = 0, want = .16, held = null, lit = 0, burn = 0, fall = [], drag = null, which = 0, spin = 0, spinTo = 0, auto = null, wide = true, rub = 0, puff = 0;
  const target = new T.Vector3(0, 0, .8), tip = new T.Vector3(), prev = new T.Vector3(), v = new T.Vector3(), ptr = new T.Vector2(9, 9), ray = new T.Raycaster(), hold = new T.Plane(new T.Vector3(0, 0, 1), -.85), ANG = 1.02;
  const size = () => {
    const w = stage.clientWidth, h = stage.clientHeight; r.setSize(w, h, false); cam.aspect = w / h; wide = w / h > 1; const vh = 2 * 9 * Math.tan(14 * Math.PI / 180), vw = vh * cam.aspect; cam.updateProjectionMatrix();
    if (wide) { box.scale.setScalar(1.12); box.position.set(-vw * .24, -.5, 0); arts[0].position.set(vw * .16, .1, -1.46); arts[1].position.set(vw * .16 + 2.75, .1, -1.46); arts[2].position.set(vw * .16 - 2.75, .1, -1.46); arts[3].position.set(vw * .16 - 4.85, .1, -1.46); }
    else { const k = Math.min(1, vw / 2.6); box.scale.setScalar(.92 * k); box.position.set(-vw * .1, -1.02, 0); arts[0].position.set(0, .95, -1.46); arts.slice(1).forEach((a, i) => a.position.set((i - 1) * 2.1 + (i ? 1.6 : -1.6), .95, -1.46)); arts[0].scale.setScalar(Math.min(1, vw * 1.02 / 2.9)); }
    arts.forEach((a, i) => a.visible = wide || !i);
    moon.position.set(box.position.x + 1.5, box.position.y + 1.1, 1.9);
  };
  new ResizeObserver(() => { size(); draw(); }).observe(stage); size();
  const at = (x, y) => { const q = el.getBoundingClientRect(); ptr.set(x / q.width * 2 - 1, 1 - y / q.height * 2); ray.setFromCamera(ptr, cam); };
  const what = (x, y) => {
    at(x, y); if (held) return 'held';
    if (open > .3) { const h = ray.intersectObjects(pack.flatMap(m => [m.userData.h, m.userData.s]), false)[0], s = ray.intersectObject(sleeve, false)[0]; if (h && (!s || h.distance < s.distance)) return h.object.parent;
      /* near enough: a tap anywhere in the open drawer takes the closest match */
      const d = !s && ray.intersectObjects(drawer.children.filter(c => c.isMesh), false)[0]; if (d && pack.length) return pack.slice().sort((a, b) => Math.abs(a.getWorldPosition(new T.Vector3()).x - d.point.x) - Math.abs(b.getWorldPosition(new T.Vector3()).x - d.point.x))[0]; }
    return ray.intersectObjects([sleeve, ...drawer.children.filter(c => c.isMesh)], false).length ? 'box' : null;
  };
  const take = m => {
    if (held || !m) return; m.getWorldPosition(v); drawer.remove(m); pack = pack.filter(q => q !== m); held = newMatch(); held.position.copy(v); held.scale.setScalar(box.scale.x * .86); held.userData.home = 0; scene.add(held); lit = burn = rub = 0; kit.noise(.05, 900, 1, .08);
    kit.hint('Strike it down the side of the box'); if (!pack.length) setTimeout(fill, 1500);
  };
  const aim = () => { if (ray.ray.intersectPlane(hold, v)) target.copy(v); };
  /* a finger only takes over near the match or the box, so the page still scrolls */
  const close = (x, y) => { const p = target.clone().project(cam), w = stage.clientWidth, h = stage.clientHeight; at(x, y); return Math.hypot((p.x + 1) / 2 * w - x, (1 - p.y) / 2 * h - y) < 120 || ray.intersectObject(sleeve, false).length > 0; };
  kit.grab(el, (x, y) => held ? close(x, y) : !!what(x, y));
  const xy = e => { const q = el.getBoundingClientRect(); return [e.clientX - q.left, e.clientY - q.top]; };
  el.addEventListener('pointerdown', e => {
    if (held && e.pointerType === 'touch' && !close(...xy(e))) return; kit.audio(); auto = null; const w = what(...xy(e)); if (!w) return; el.setPointerCapture(e.pointerId);
    if (w === 'box') drag = { y: e.clientY, from: want, moved: 0 }; else if (w !== 'held') { take(w); aim(); } else aim();
  });
  el.addEventListener('pointermove', e => {
    if (drag) { const px = stage.clientHeight / (2 * 9 * Math.tan(14 * Math.PI / 180)) * box.scale.x, d = (drag.y - e.clientY) / px; drag.moved = Math.max(drag.moved, Math.abs(d)); want = Math.min(1.05, Math.max(0, drag.from + d)); return; }
    if (e.pointerType === 'touch' && !el.hasPointerCapture(e.pointerId)) return; const w = what(...xy(e)); if (held && !auto) aim(); el.style.cursor = held ? 'none' : w === 'box' ? 'ns-resize' : w ? 'grab' : '';
  });
  const up = () => { if (!drag) return; if (drag.moved < .04) want = want > .4 ? 0 : .95; kit.noise(.09, 500, .8, .09); drag = null; };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  const strike = kit.button('Strike one for me', () => { kit.audio(); if (lit > 0) return; want = Math.max(want, .95); auto = { t: 0 }; });
  kit.button('Other box', () => { spinTo += Math.PI * 2; which ^= 1; kit.noise(.12, 420, .7, .07); });
  kit.hint('Pull the drawer up');

  const light = () => { lit = 1; burn = 0; kit.noise(.7, 2600, .5, .3, 'highpass'); kit.noise(.9, 420, .6, .28); kit.hint('Carry the flame to the wall'); for (let i = 0; i < 26; i++) spark(1.7); };
  const spark = k => { const s = sparks[ki++ % sparks.length]; s.position.copy(tip); s.visible = true; s.userData.l = 1; s.userData.v.set(Math.random() * 1.6 - .3, Math.random() * 1.6 - .5, Math.random()).multiplyScalar(k); };
  const smoke = a => { const s = smokes[si++ % smokes.length]; s.position.copy(tip); s.visible = true; s.userData.l = 1; s.userData.a = a; };
  const sq = new T.Vector3();
  /* is the head on the striking side, as seen from here? */
  const onSide = () => { sq.copy(tip); box.worldToLocal(sq); const s = new T.Vector3(W / 2, Math.max(-H / 2, Math.min(H / 2, sq.y)), 0); box.localToWorld(s); s.project(cam); const q = tip.clone().project(cam), asp = cam.aspect; return Math.abs(sq.y) < H / 2 + .1 && Math.abs(s.x - q.x) * asp < .3; };
  let clock = 0;
  const step = dt => {
    clock += dt; const t = clock;
    open += (want - open) * Math.min(1, dt * 13); drawer.position.y = open;
    if (!held && !drag) { if (open > .3) kit.hint('Take a match'); else if (!auto) kit.hint('Pull the drawer up'); }
    spin += (spinTo - spin) * Math.min(1, dt * 4.5); const near = spinTo - spin; if (near < Math.PI && face.map !== [top0, top1][which]) { for (const [m, x] of [[face, [top0, top1][which]], [sideM, [side0, side1][which]]]) { m.map = m.emissiveMap = x; m.needsUpdate = true; } }
    const mx = Math.abs(ptr.x) < 2 && !kit.reduce ? ptr.x : 0, my = Math.abs(ptr.y) < 2 && !kit.reduce ? ptr.y : 0;
    box.rotation.y += (-.56 + mx * .1 - box.rotation.y + 0) * Math.min(1, dt * 4); sleeve.parent.rotation.x += (.1 - my * .06 - box.rotation.x) * Math.min(1, dt * 4); const ry = box.rotation.y; box.rotation.y = ry; box.userData.s = spin;
    if (auto) {
      auto.t += dt; const a = auto.t; if (!held && open > .8) take(pack[Math.floor(pack.length * .7)]);
      if (held && lit === 0) { auto.h ??= a; const b = a - auto.h, s = new T.Vector3(W / 2 + .02, .62 - Math.max(0, Math.min(1, (b - .75) / .28)) * 1.2, .1); box.localToWorld(s); s.z = .85; target.set(s.x + Math.sin(ANG) * .32, s.y - Math.cos(ANG) * .32, .85); if (b > 1.6) auto.h = a - .3; }
      if (lit) { const b = (auto.l = (auto.l || 0) + dt), p = arts[0].position; target.set(p.x * .62 + Math.sin(b * .7) * (wide ? 1.7 : .55), p.y - (wide ? .75 : .8) + Math.cos(b * .9) * .4, .85); }
    }
    if (held) {
      const u = held.userData, L = LEN * held.scale.y, gx = target.x + Math.sin(ANG) * (L - .32), gy = target.y - Math.cos(ANG) * (L - .32), k = Math.min(1, dt * (u.home < 1 ? 9 : 26)); u.home = Math.min(1, u.home + dt * 2.5);
      held.position.x += (gx - held.position.x) * k; held.position.y += (gy - held.position.y) * k; held.position.z += (.85 - held.position.z) * k; held.rotation.z += (ANG - held.rotation.z) * Math.min(1, dt * 12);
      prev.copy(tip); const f = 1 - burn * .62; tip.set(held.position.x - Math.sin(held.rotation.z) * L * f, held.position.y + Math.cos(held.rotation.z) * L * f, held.position.z + .02);
      const vel = tip.distanceTo(prev) / Math.max(dt, .004);
      if (!lit && u.home >= .9 && onSide() && vel > .9) { rub += Math.min(.2, tip.distanceTo(prev)); if (Math.random() < .5) spark(.9); puff -= dt; if (puff < 0) { puff = .09; kit.noise(.12, 3200, .7, .13); } if (rub > .42) light(); } else rub = Math.max(0, rub - dt * .25);
      if (lit) {
        burn += dt / 17; const ln = (prev.x - tip.x) / Math.max(dt, .004) * .1; flameM.uniforms.lean.value += (Math.max(-.7, Math.min(.7, ln)) - flameM.uniforms.lean.value) * Math.min(1, dt * 7);
        if (!u.char) { u.char = new T.Mesh(new T.BoxGeometry(.046, 1, .046).translate(0, -.5, 0), black); u.char.position.y = LEN; held.add(u.char); u.h.material = black; }
        u.char.scale.set(1.18, Math.max(.05, LEN * burn * .66 + .06), 1.18); u.char.rotation.z = burn * .1;
        if (burn >= 1) { for (let i = 0; i < 7; i++) setTimeout(() => smoke(.3), i * 90); lit = 0; auto = null; u.v = new T.Vector3(.3, .6, 0); fall.push(held); held = null; el.style.cursor = ''; kit.hint('Take another'); }
      }
    }
    fall = fall.filter(m => { const u = m.userData; u.v.y -= 9 * dt; m.position.addScaledVector(u.v, dt); m.rotation.z += dt * 3; if (m.position.y < -5) { scene.remove(m); return false; } return true; });
    const pw = lit ? Math.min(1, burn * 17 / .35) * Math.min(1, (1 - burn) * 8) : 0, flare = lit && burn * 17 < .5 ? 1 + (1 - burn * 17 / .5) * 1.6 : 1, fk = kit.reduce ? 1 : .9 + .1 * Math.sin(t * 13) * Math.sin(t * 7.3) + (Math.random() - .5) * .05;
    glow.intensity += (pw * flare * fk * 21 - glow.intensity) * Math.min(1, dt * 18); glow.position.set(tip.x, tip.y + .3, tip.z + .25);
    flame.visible = pw > .01; flame.position.copy(tip); flameM.uniforms.t.value = t; flameM.uniforms.k.value = pw * (.8 + .12 * fk) * Math.min(1.25, flare);
    for (const s of sparks) if (s.visible) { const u = s.userData; u.l -= dt * 2.2; u.v.y -= 4 * dt; s.position.addScaledVector(u.v, dt); s.scale.setScalar(Math.max(.01, u.l)); if (u.l <= 0) s.visible = false; }
    for (const s of smokes) if (s.visible) { const u = s.userData; u.l -= dt * .42; s.position.y += dt * .75; s.position.x += Math.sin(t * 2 + s.id) * dt * .16; s.scale.setScalar(.12 + (1 - u.l) * .75); s.material.uniforms.a.value = u.a * u.l; if (u.l <= 0) s.visible = false; }
    strike.disabled = !!(lit || auto && held);
  };
  const draw = () => { const y = box.rotation.y; box.rotation.y = y + spin; r.render(scene, cam); box.rotation.y = y; box.updateMatrixWorld(); };
  const run = ticker(dt => { step(dt); draw(); }); draw();
  return { run, _t: { step, draw, light } };
};
