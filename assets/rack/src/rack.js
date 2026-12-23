/* The Rack. Source for ../rack.js, built with:
   npm i three@0.187.0 esbuild && npx esbuild assets/rack/src/rack.js --bundle --minify --format=esm --outfile=assets/rack/rack.js */
import * as THREE from 'three';
import { loadTee, cotton, hangerParts } from './cloth.js';
import { Haze } from './light.js';
import { makeObjects } from './objects.js';

const $ = i => document.getElementById(i), canvas = $('c'), calm = matchMedia('(prefers-reduced-motion:reduce)');
const RAIL = .128, RR = .0125, TOP = -.97, { clamp, lerp, smoothstep: smooth } = THREE.MathUtils;

/* along the rail, left to right. show 1 = the back is the side to see first */
const SHIRTS = [
  { t: 'Capital Flight', d: 'Production Crew tee', geo: 0, color: '#efeeec', f: 'cf1-front', b: 'cf1-back', rf: [.0117, -.1645, .3039, .0387], rb: [0, -.100, .355, .1928], show: 1 },
  { t: 'Dil Ke Parday', d: 'Merch for Hasan Raheem’s album', geo: 1, color: '#e6e6e4', f: 'dk1-front', b: 'dk1-back', rf: [0, -.194, .112, .0428], rb: [0, -.106, .582, .6407], show: 1 },
  { t: 'No Filter', d: 'Tee for a café in Lahore', geo: 0, color: '#f0ede4', f: 'nf-front', b: 'nf-back', rf: [.085, -.172, .021, .0485], rb: [0, -.125, .36, .4168], show: 1 },
  { t: 'Mission CTRL', d: 'Football jersey for a music event in Lahore', geo: 'K', color: '#160bf4', f: 'mc-front', b: 'mc-back', rf: [0, .0014, .6058, .7608], rb: [0, -.0367, .6021, .8243], show: 0 },
  { t: 'Capital Flight', d: 'Crew tee, second back', geo: 1, color: '#efeeec', f: 'cf1-front', b: 'cf2-back', rf: [.0117, -.1645, .3039, .0387], rb: [0, -.085, .33, .3578], show: 1 },
  { t: 'Naqees', d: 'Tee for naqees.com', geo: 0, color: '#0a0b0f', f: 'nq-front', b: null, patch: 1, rf: [0, -.1945, .0645, .1407], rb: [0, 9, 1, 1], show: 0 },
  { t: 'Dil Ke Parday', d: 'Second tee from the album merch', geo: 1, color: '#e6e6e4', f: 'dk2-front', b: 'dk2-back', rf: [0, -.173, .116, .0443], rb: [0, -.133, .503, .3436], show: 1 },
  { t: 'Capital Flight', d: 'Crew tee, third back', geo: 0, color: '#efeeec', f: 'cf1-front', b: 'cf4-back', rf: [.0117, -.1645, .3039, .0387], rb: [0, -.085, .506, .348], show: 1 }];
const N = SHIRTS.length, START = 3;
/* project pages that exist on the site; anything not listed simply has no link */
const SITE = '/work/', PAGES = { 'Dil Ke Parday': 'dil-ke-parday', 'No Filter': 'no-filter', 'Mission CTRL': 'mission-ctrl', Margherita: 'margherita', MRCH: 'mrch', Siren: 'siren', Spread: 'spread', Breakout: 'breakout-pakistan', Locate: 'locate', 'Concrete Chilli': 'concrete-chilli' };

/* where things stand: x, z, turn, height above the table (tall screens get a lower step in front) */
const WIDE = { breakout: [-1.15, .50, .40, -.34], mrch: [-.78, .40, .34, 0], margherita: [-.47, .40, .30, 0], dkp: [-.14, .53, .55, 0], divid: [.20, .36, -.62, 0], siren: [.57, .17, -.30, 0], spread: [.78, .47, -.36, 0] };
const TALL = { spread: [-.33, .30, .30, 0], divid: [.02, .34, -.62, 0], mrch: [.41, .16, -.30, 0], breakout: [-.33, .92, .26, -.60], margherita: [.12, .84, -.12, -.30], siren: [.38, .76, .30, -.30], dkp: [.37, .94, -.5, -.30] };
const NEED = { divid: .56, dkp: .19, margherita: .37, mrch: .19, siren: .15, spread: .30, breakout: .50, locate: .17, concrete: .21 };

/* what the chrome sees: a black room with a few long softboxes */
function studio() {
  const s = new THREE.Scene(), box = (w, h, d, p, c, k) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) })); m.position.set(...p); s.add(m); };
  s.add(new THREE.Mesh(new THREE.BoxGeometry(10, 6, 10), new THREE.MeshBasicMaterial({ color: '#0b0b0e', side: THREE.BackSide })));
  box(7, .05, .9, [0, 2.8, 1.0], '#fff4e8', 26); box(8, .5, .05, [0, 1.9, -4.4], '#dfe7ff', 16); box(.7, 1.6, .05, [2.6, .4, 4.6], '#ffffff', 11); box(.5, 2.2, .05, [-3, .2, 4.6], '#cfd8ff', 6); box(8, .05, 1, [0, -2.8, 2], '#6c7cff', .8);
  box(.05, .45, 5, [-4.85, .75, 0], '#ffffff', 9); box(.05, .32, 9, [4.8, 1.15, 0], '#ffffff', 13);
  return s;
}

async function start() {
  const renderer = new THREE.WebGLRenderer({ canvas, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false; renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, .08, 14);
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(studio(), .012).texture; scene.environmentIntensity = .17;
  const lamp = (p, to, col, I, ang, pen, u) => { const l = new THREE.SpotLight(col, I, 0, ang, pen, 2); l.position.set(...p); l.target.position.set(...to); l.castShadow = true; l.shadow.mapSize.set(2048, 2048); l.shadow.camera.near = .5; l.shadow.camera.far = 7; l.shadow.bias = -.0004; l.shadow.normalBias = .0035; l.shadow.radius = 2.2; Object.assign(l.userData, u); scene.add(l, l.target); return l; };
  const C = (h, k) => new THREE.Color(h).multiplyScalar(k);
  /* a high front lamp rakes the folds; the one behind is the beam you see, cut into shafts by a slatted shade */
  const key = lamp([1.95, 1.75, 1.75], [0, -.50, .14], '#fff1e0', 54, .47, .85, {}); key.shadow.radius = 5;
  const back = lamp([-2.05, 1.85, -1.05], [.16, -.52, .22], '#eaf0ff', 95, .235, .16, { beam: C('#f3f5ff', 1.9), warm: C('#ff9560', 1.8), cool: C('#7088ff', 2.0), g: .12 });
  /* a cool wash from the left keeps the shaded side readable, a thin one from behind picks out dark cloth */
  const wash = new THREE.DirectionalLight('#aebcff', .26); wash.position.set(-2.4, .5, 2.2); const edge = new THREE.DirectionalLight('#dfe6ff', .85); edge.position.set(2.2, 1.0, -1.7); scene.add(wash, edge);

  const metal = new THREE.MeshStandardMaterial({ color: '#c9ccd2', metalness: 1, roughness: .17, envMapIntensity: 5.5 });
  const lacquer = new THREE.MeshPhysicalMaterial({ color: '#0c0c0e', roughness: .42, clearcoat: .7, clearcoatRoughness: .2, envMapIntensity: 1.6 });
  const white = new THREE.MeshPhysicalMaterial({ color: '#e9eaee', roughness: .38, clearcoat: .4, clearcoatRoughness: .3 });
  const mesh = (g, m, p, to = scene) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; if (p) o.position.set(...p); to.add(o); return o; };
  const cyl = (r, l, axis) => { const g = new THREE.CylinderGeometry(r, r, l, 40, 1); return axis === 'x' ? g.rotateZ(Math.PI / 2) : axis === 'z' ? g.rotateX(Math.PI / 2) : g; };

  /* the rack */
  const END = 1.40; mesh(cyl(RR, END * 2, 'x'), metal, [0, RAIL, 0]);
  const legs = [-1, 1].map(s => { const g = new THREE.Group(); scene.add(g); mesh(cyl(RR, 1, 'y'), metal, [s * END, -.5, 0], g); mesh(new THREE.SphereGeometry(RR * 1.35, 24, 16), metal, [s * END, 0, 0], g); return g; });
  const feet = [-1, 1].map(s => mesh(cyl(RR, .86, 'z'), metal, [s * END, 0, .1]));
  { const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide }); g.position.copy(back.position);
    const d = back.target.position.clone().sub(back.position).normalize(), see = new THREE.Vector3(0, -.10, -1), x = see.addScaledVector(d, -see.dot(d)).normalize(); g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, d.clone().cross(x), d));
    [[-.118, .030], [-.052, .013], [.006, .008], [.058, .020], [.112, .012]].forEach(([y, h]) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(.7, h), m); o.position.set(0, y, .62); o.rotation.z = y * .12; o.castShadow = true; g.add(o); }); scene.add(g); }
  scene.fog = new THREE.Fog('#000', 4, 7);
  const ground = new THREE.MeshStandardMaterial({ color: '#26262b', roughness: .55, envMapIntensity: .25 }), slab = new THREE.MeshPhysicalMaterial({ color: '#141417', roughness: .38, clearcoat: .6, clearcoatRoughness: .22, envMapIntensity: .8 });
  const floor = mesh(new THREE.PlaneGeometry(16, 16).rotateX(-Math.PI / 2), ground); floor.castShadow = false;
  const wall = mesh(new THREE.PlaneGeometry(16, 8), new THREE.MeshStandardMaterial({ color: '#2c2c32', roughness: .95, envMapIntensity: 0 }), [0, 0, -1.55]); wall.castShadow = false;
  const unit = new THREE.BoxGeometry(1, 1, 1), table = mesh(unit, slab), step2 = mesh(unit, slab);

  /* load everything, then hang it */
  const loader = new THREE.TextureLoader(), tex = async u => { const t = await loader.loadAsync(new URL(u, import.meta.url).href); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }, prints = {};
  tex.screen = [.245, .757, .133, .424];
  const names = [...new Set(SHIRTS.flatMap(s => [s.f, s.b]).filter(Boolean))];
  const things = { list: [], decals: [] }, more = {}; const [A, B, K] = await Promise.all([loadTee('tee-1.bin'), loadTee('tee-2.bin'), loadTee('jersey.bin'), ...names.map(async n => { const t = await tex('p/' + n + '.webp'); t.premultiplyAlpha = true; prints[n] = t; })]);
  const H = hangerParts(RAIL, RR, .246), HK = hangerParts(RAIL, RR, .200), flat = new THREE.MeshBasicMaterial({ visible: false }), targets = [];
  const shirts = SHIRTS.map((s, i) => { const jersey = s.geo === 'K', geo = jersey ? K : [A, B][s.geo], g = new THREE.Group(), c = cotton({ kit: jersey ? 1 : 0, color: s.color, front: prints[s.f], back: prints[s.b] || null, patch: s.patch || 0, rf: s.rf, rb: s.rb }), m = new THREE.Mesh(geo, c.material);
    m.customDepthMaterial = c.depth; m.castShadow = m.receiveShadow = true; g.add(m);
    /* shadows, and shirts further down the rail, use the light mesh */
    const lod = geo.userData; m.onBeforeShadow = () => geo.setDrawRange(...lod.light); m.onBeforeRender = () => geo.setDrawRange(...(Math.abs(i - pos) > 1.6 && !park ? lod.light : lod.full));
    const wood = mesh(jersey ? HK.body : H.body, jersey ? white : lacquer, null, g); mesh(H.hook, metal, null, g); mesh(H.tip, metal, null, g);
    const hit = new THREE.Mesh(new THREE.BoxGeometry(.62, .66, .10), flat); hit.position.y = -.30; hit.userData.shirt = i; g.add(hit); targets.push(hit); scene.add(g);
    return { ...s, i, g, wood, u: c.u, base: s.show * Math.PI, flip: 0, yaw: null, v: 0, tw: 0, tv: 0, sw: 0, sv: 0, x: 0, vx: 0 }; });
  const byId = {};

  const haze = new Haze(renderer, [back], innerWidth < 700 ? 26 : 34);
  let tall = 0, gap = .5, sp = .105, dist = 4, scale = 1, FLOOR = -1.31; const look0 = new THREE.Vector3(), aim = { x: 0, y: 0, sx: 0, sy: 0 };
  /* two resolutions: one to move at, and the screen's own for when things settle */
  let fine = false; const ratio = f => { const w = innerWidth, h = innerHeight, d = devicePixelRatio || 1, cap = Math.sqrt(1.1e7 / (w * h)); return f ? Math.min(d, 3, cap) : Math.min(d, 2, cap) * scale; }, canFine = () => ratio(true) > ratio(false) * 1.04;
  const res = () => { const w = innerWidth, h = innerHeight, pr = ratio(fine); renderer.setPixelRatio(pr); renderer.setSize(w, h, false); haze.size(Math.round(w * pr), Math.round(h * pr)); };
  const size = () => { const w = innerWidth, h = innerHeight, a = w / h; res(); cam.aspect = a; cam.updateProjectionMatrix(); tall = a < .95 ? 1 : 0; const half = tall ? .515 : lerp(1.36, 1.5, clamp((a - 1.3) / .5, 0, 1)), HF = Math.tan(cam.fov * Math.PI / 360); dist = Math.max(tall ? 4.2 : 4.05, half / (HF * a) + .2);
    gap = tall ? .455 : .52; sp = tall ? .085 : .105; FLOOR = tall ? -1.57 : -1.31; look0.set(0, -.45, .1);
    /* on a phone the rail always clears the menu and the table clears the controls, however short the screen */
    if (tall) { const view = Math.max(.3, 1 - 332 / h); dist = clamp(Math.max(dist, .564 / view / HF), 4.2, 6.4); look0.y = RAIL - dist * HF * (1 - 244 / h); }
    const L = tall ? TALL : WIDE; for (const id in L) { const [x, z, r, y] = L[id], it = byId[id]; if (!it) continue; it.y = TOP + y; it.group.position.set(x, it.y, z); it.group.rotation.y = r; }
    floor.position.y = FLOOR; const T = TOP - FLOOR, tw = tall ? 1.5 : 1.88, z1 = tall ? .60 : .68; table.scale.set(tw, T, z1 + .34); table.position.set(0, TOP - T / 2, (z1 - .34) / 2);
    step2.visible = !!tall; step2.scale.set(1, T - .30, .46); step2.position.set(.40, TOP - .30 - (T - .30) / 2, .83);
    things.decals.forEach(d => { const [x, y, r] = d.userData.spot; d.visible = !tall; d.position.set(x, TOP + y, z1 + .0012); d.rotation.z = r; });
    legs.forEach(g => { g.position.y = RAIL; g.scale.y = RAIL - FLOOR; g.children[1].scale.y = 1 / (RAIL - FLOOR); }); feet.forEach(f => { f.position.y = FLOOR + RR; }); wake = 1; };

  /* state: pos runs along the rail; open is the thing being looked at */
  let pos = START, vel = 0, goal = START, side = 1, wake = 1, open = null, last = null, f = 0, park = 0, lit = 0, hover = null, held = null;
  const cur = () => shirts[clamp(Math.round(goal), 0, N - 1)], shown = s => (Math.round(s.flip / Math.PI) + s.show) & 1;
  const say = () => { const s = open ? { t: open.title, d: open.line } : cur(); $('t').textContent = s.t; $('d').textContent = s.d; { const p = PAGES[s.t], a = $('proj'); a.hidden = !p; if (p) { a.href = SITE + p + '.html'; a.setAttribute('aria-label', `See the ${s.t} project`); } } document.body.classList.toggle('open', !!open); $('f').setAttribute('aria-pressed', !shown(cur())); $('b').setAttribute('aria-pressed', !!shown(cur())); $('prev').disabled = !open && goal <= 0; $('next').disabled = !open && goal >= N - 1; $('prev').setAttribute('aria-label', open ? 'Previous thing' : 'Previous shirt'); $('next').setAttribute('aria-label', open ? 'Next thing' : 'Next shirt'); };
  const go = i => { goal = clamp(i, 0, N - 1); $('tip').classList.add('gone'); say(); }, flip = () => { const s = cur(); s.flip += (s.flip > 0 ? -1 : 1) * Math.PI; wake = 1; say(); };
  const order = ['divid', 'siren', 'spread', 'locate', 'concrete', 'breakout', 'mrch', 'margherita', 'dkp'];
  const visit = id => { if (id && !byId[id]) return; if (open) open.want = 0; open = id ? byId[id] : null; if (open) { last = open; open.wait = .55; if (id === 'locate') goal = N - 1; if (id === 'concrete') goal = 0; } $('tip').classList.add('gone'); label(null); say(); };
  const stepBy = d => open ? visit(order[(order.indexOf(open.id) + d + order.length) % order.length]) : go(Math.round(goal) + d);
  $('prev').onclick = () => stepBy(-1); $('next').onclick = () => stepBy(1); $('f').onclick = () => shown(cur()) && flip(); $('b').onclick = () => shown(cur()) || flip(); $('close').onclick = () => { visit(null); canvas.focus({ preventScroll: true }); };

  /* hands */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), pick = e => { const r = canvas.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); ray.setFromCamera(ndc, cam); return ray.intersectObjects(targets, false)[0]?.object.userData || null; };
  const label = (it, e) => { const l = $('label'); l.classList.toggle('on', !!it); if (it) { l.textContent = it.title; l.style.transform = `translate(${Math.min(e.clientX + 14, innerWidth - 150)}px,${e.clientY - 34}px)`; } };
  const perShirt = () => tall ? innerWidth * .34 : Math.min(innerWidth * .11, 170);
  canvas.addEventListener('pointerdown', e => { held = { x: e.clientX, y: e.clientY, g: goal, t: performance.now(), px: e.clientX, v: 0, moved: 0 }; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => { aim.x = e.pointerType === 'mouse' && scale === 1 ? e.clientX / innerWidth * 2 - 1 : 0; aim.y = e.pointerType === 'mouse' && scale === 1 ? e.clientY / innerHeight * 2 - 1 : 0;
    if (!held) { if (e.pointerType === 'mouse') { const h = pick(e), it = h && h.id && !open ? byId[h.id] : null; hover = it; label(it, e); canvas.style.cursor = h ? 'pointer' : 'grab'; } return; }
    const dx = e.clientX - held.x, now = performance.now(); if (Math.abs(dx) > 6 && !held.moved) { held.moved = 1; held.x = e.clientX; label(null); $('tip').classList.add('gone'); } if (!held.moved || open) return; canvas.style.cursor = 'grabbing';
    held.v = lerp(held.v, (e.clientX - held.px) / Math.max(8, now - held.t), .5); held.px = e.clientX; held.t = now; let g = held.g - (e.clientX - held.x) / perShirt(); if (g < 0) g *= .3; if (g > N - 1) g = N - 1 + (g - N + 1) * .3; goal = g; say(); });
  const drop = e => { if (!held) return; const h = held; held = null; canvas.style.cursor = 'grab';
    if (h.moved) { const flick = performance.now() - h.t < 90 ? h.v : 0; if (open) { if (Math.abs(e.clientX - h.x) > 40) stepBy(e.clientX < h.x ? 1 : -1); } else { let g = Math.round(goal - flick * 190 / perShirt()); if (g === h.g && Math.abs(flick) > .35) g -= Math.sign(flick); go(g); } return; }
    if (e.type === 'pointercancel') return; const p = pick(e); if (open) { if (!p || p.id !== open.id) visit(p && p.id ? p.id : null); return; } if (p?.id) visit(p.id); else if (p && p.shirt != null) { if (p.shirt === cur().i) flip(); else go(p.shirt); } };
  canvas.addEventListener('pointerup', drop); canvas.addEventListener('pointercancel', drop); canvas.addEventListener('pointerleave', () => { hover = null; label(null); aim.x = aim.y = 0; });
  let wt; canvas.addEventListener('wheel', e => { const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY; if (open) return; e.preventDefault(); goal = clamp(goal + clamp(d, -70, 70) / 110, 0, N - 1); $('tip').classList.add('gone'); say(); clearTimeout(wt); wt = setTimeout(() => go(Math.round(goal)), 130); }, { passive: false });
  addEventListener('keydown', e => { if (e.key === 'Escape' && open) $('close').click(); }); canvas.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') stepBy(-1); else if (e.key === 'ArrowRight') stepBy(1); else if ((e.key === 'Enter' || e.key === ' ') && !open) flip(); else return; e.preventDefault(); });

  const place = d => { const m = Math.abs(d), s = Math.sign(d) || side; return [s * (m < 1 ? gap * Math.pow(m, .82) : gap + (m - 1) * sp), (1 - smooth(m, 0, 1)), s]; };
  const P = new THREE.Vector3(), Q = new THREE.Vector3(), P0 = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
  const step = (dt, t = 0) => {
    lit = Math.min(1, lit + dt * 1.1); const soft = k => calm.matches ? 1 : 1 - Math.exp(-dt * k);
    { const n = Math.ceil(dt / .008), h = dt / n; for (let i = 0; i < n; i++) { vel += ((goal - pos) * (held ? 210 : 74) - vel * (held ? 28 : 15)) * h; pos += vel * h; } if (calm.matches) { pos = goal; vel = 0; } }
    if (Math.abs(vel) > .02) side = -Math.sign(vel); const was = park; park += ((open ? 1 : 0) - park) * soft(4.2);
    if (calm.matches) f = open ? 1 : 0; else f = clamp(f + (open ? dt : -dt) / 1.05, 0, 1); let busy = Math.abs(vel) + Math.abs(park - was) * 60;
    for (const s of shirts) { const d = s.i - pos; let [x, e, sg] = place(d); e *= 1 - park; const near = Math.abs(d) < 1; if (!near && Math.abs(d) > 1.4 && s.flip) s.flip = 0;
      const z = e * .42, want = s.base + s.flip * smooth(e, 0, .9) - sg * 1.22 * (1 - e); if (s.yaw === null) { s.yaw = want; s.x = x; }
      const vx = (x - s.x) / Math.max(dt, .001), ax = clamp((vx - s.vx) / Math.max(dt, .001), -40, 40); s.x = x; s.vx = vx;
      if (calm.matches) { s.yaw = want; s.tw = s.sw = 0; } else { const n = Math.ceil(dt / .008), h = dt / n, across = -Math.sin(s.yaw); for (let i = 0; i < n; i++) { const a = (want - s.yaw) * 84 - s.v * 13; s.v += a * h; s.yaw += s.v * h; s.tv += (-s.tw * 58 - s.tv * 5.6 - a * .30) * h; s.tw = clamp(s.tw + s.tv * h, -.7, .7); s.sv += (-s.sw * 46 - s.sv * 4.2 + ax * across * .55) * h; s.sw = clamp(s.sw + s.sv * h, -.9, .9); } }
      s.g.position.set(x, Math.sin(Math.min(1, e) * Math.PI) * .045, z); s.g.rotation.y = s.yaw; { const far = Math.abs(d) > 1.5 && !park; s.wood.position.y = far ? -.004 : 0; s.wood.scale.set(far ? .95 : 1, 1, far ? .7 : 1); } s.u.uTwist.value = -s.tw; s.u.uSway.value = s.sw; busy += Math.abs(s.v) + Math.abs(s.tv) + Math.abs(s.sv); }
    for (const [id, i, r] of [['concrete', -1, .42], ['locate', N, -.42]]) { if (!byId[id]) continue; const g = byId[id].group; let [x] = place(i - pos); x += Math.sign(i - pos) * .015; g.position.set(x, RAIL - RR, .012); g.rotation.y = r; }
    for (const it of things.list) { if (it.enter < 1) { it.enter = calm.matches ? 1 : Math.min(1, it.enter + dt / .9); if (it.y != null) it.group.position.y = it.y + .09 * Math.pow(1 - it.enter, 3); busy += 1; } if (it === open && !it.want && (it.wait -= dt) <= 0) it.want = 1; const w = it.want, o = it.o; it.o = calm.matches ? w : clamp(o + clamp(w - o, -dt / .8, dt / 1.15), 0, 1); it.lift += ((it === hover ? 1 : 0) - it.lift) * soft(9); it.update(Math.max(it.o, it.lift * (it.id === 'mrch' || it.id === 'locate' || it.id === 'concrete' || it.id === 'siren' ? 0 : .13)), t, it); busy += Math.abs(it.o - o) * 60 + (it.lift > .01 && it.lift < .99 ? 1 : 0); if (it === open && (it.id === 'locate' || it.id === 'concrete' || it.id === 'siren')) busy += 1; }
    /* camera: home in front of the rack, or in close to one thing */
    aim.sx += (aim.x - aim.sx) * soft(3); aim.sy += (aim.y - aim.sy) * soft(3); const e = f * f * f * (f * (6 * f - 15) + 10);
    P0.set(aim.sx * .22, look0.y + (tall ? .62 : .42) - aim.sy * .07, dist); Q.copy(look0);
    if (last && e > 0) { const v = last.view, g = last.group; g.updateMatrixWorld(); const at = P.set(...v.at).applyMatrix4(g.matrixWorld), off = new THREE.Vector3(...v.from).applyAxisAngle(Y, g.rotation.y), need = NEED[last.id] / (2 * Math.tan(cam.fov * Math.PI / 360) * cam.aspect) * 1.12; if (off.length() < need) off.setLength(need);
      if (last !== cam.last) { cam.from = cam.last && f > .5 ? { p: cam.position.clone(), q: cam.look.clone() } : null; cam.mix = 0; cam.last = last; } const drop = off.length() * (tall ? .055 : .012); at.y -= drop;
      if (cam.from) { cam.mix = Math.min(1, cam.mix + dt / 1.0); const k = calm.matches ? 1 : smooth(cam.mix, 0, 1); const p = at.clone().add(off); P.copy(at); P0.lerp(cam.from.p.clone().lerp(p, k), e); Q.lerp(cam.from.q.clone().lerp(P, k), e); } else { P0.lerp(at.clone().add(off), e); Q.lerp(at, e); } } else { cam.last = null; cam.from = null; }
    cam.position.copy(P0); cam.look = Q.clone(); cam.lookAt(Q); cam.updateMatrixWorld();
    scene.fog.near = lerp(dist + .2, 2.4, e); scene.fog.far = lerp(dist + 2.7, 5.2, e); haze.mVol.uniforms.a0.value = lerp(dist - 2.1, .1, e); haze.mVol.uniforms.b0.value = lerp(dist + 1.7, 3.6, e); haze.mOut.uniforms.hz.value = lerp(1, .42, e) * (tall ? .8 : 1); haze.mOut.uniforms.ex.value = 1.06 * lit * lit; return busy; };
  let n = 0; const draw = t => { shirts.forEach(s => { s.u.uT.value = calm.matches ? 0 : t + s.i * 1.7; }); haze.render(scene, cam, calm.matches ? 0 : t); };
  addEventListener('resize', size); size(); say();
  /* the table is laid once the shirts are up */
  const lay = makeObjects(tex).then(async o => {
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.filter = 'blur(11px)'; x.fillStyle = '#fff'; x.fillRect(26, 26, 76, 76); if (!('filter' in x)) { const q = x.createRadialGradient(64, 64, 20, 64, 64, 62); q.addColorStop(0, '#fff'); q.addColorStop(1, '#000'); x.fillStyle = q; } x.globalCompositeOperation = 'destination-over'; x.filter = 'none'; x.fillStyle = '#000'; x.fillRect(0, 0, 128, 128);
    const soft = new THREE.MeshBasicMaterial({ color: '#000', alphaMap: new THREE.CanvasTexture(c), transparent: true, opacity: .72, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }), all = new THREE.Group();
    for (const it of o.list) { if (it.id !== 'locate' && it.id !== 'concrete') { const { width, depth } = it.hit.geometry.parameters, w = Math.max(.02, width - .02), d = Math.max(.03, depth - .02), p = new THREE.Mesh(new THREE.PlaneGeometry((w + .045) * 1.45, (d + .045) * 1.45).rotateX(-Math.PI / 2), soft); p.position.y = .0009; it.group.add(p); } it.enter = 0; all.add(it.group); }
    const spots = [[-.72, -.13, .08], [.30, -.16, -.12], [.55, -.13, .10]]; o.decals.forEach((d, i) => { all.add(d); d.userData.spot = spots[i]; });
    if (!window.__still) await renderer.compileAsync(all, cam, scene); scene.add(all); for (const it of o.list) { byId[it.id] = it; targets.push(it.hit); } things.list = o.list; things.decals = o.decals; size();
    for (const id of order) { const b = document.createElement('button'); b.textContent = 'Look at ' + byId[id].title; b.onclick = () => visit(id); $('list').append(b); } });
  lay.catch(e => console.error(e));
  if (window.__still) { lit = 1; await lay; for (const it of things.list) it.enter = .999; window.rack = { fine: v => { fine = v; res(); }, step: (dt, t) => { renderer.shadowMap.needsUpdate = true; return step(dt, t); }, run: (s, h = .016) => { for (let i = 0; i < s / h; i++) step(h, i * h); renderer.shadowMap.needsUpdate = true; }, draw, go, flip, visit, cam, scene, key, back, haze, shirts, byId, THREE, renderer, look0, get pos() { return pos; }, get open() { return open; } }; window.rack.run(.1); draw(0); }
  else { let was = performance.now(), slow = 0, seen = 0, stir = was, seenIt = true, drawn = 0;
    new IntersectionObserver(e => { seenIt = e[e.length - 1].isIntersecting; was = performance.now(); renderer.setAnimationLoop(seenIt ? frame : null); }).observe(canvas);
    const frame = now => { const raw = now - was, still = now - stir > 320 && !held && !wake && Math.abs(goal - pos) < .001 && (open ? 1 : 0) === f && Math.abs(aim.x - aim.sx) + Math.abs(aim.y - aim.sy) < .01;
      if (still && fine) return;
      if (still && canFine()) { fine = true; res(); renderer.shadowMap.needsUpdate = true; draw(now / 1000); was = now; return; }
      if (still && (calm.matches || now - drawn < 40)) return;
      if (fine) { fine = false; res(); }
      const dt = Math.min(.05, raw / 1000); was = drawn = now; const busy = step(dt, now / 1000); if (busy > .05 || wake) stir = now;
      renderer.shadowMap.needsUpdate = wake > 0 || busy > .02 || n % 12 === 0; wake = 0; n++; draw(now / 1000);
      /* a slower graphics chip first gets simpler haze, then fewer pixels while moving; it always settles sharp */
      if (!still && raw < 200 && n > 20) { slow += raw; if (++seen === 40) { if (slow / 40 > 24) { if (!haze.lite) { haze.lite = true; res(); } else if (scale > .72) { scale = Math.max(.7, scale * .85); aim.x = aim.y = 0; res(); } } slow = seen = 0; } } }; renderer.setAnimationLoop(frame); }
  $('msg').classList.add('gone');
}
start().catch(e => { console.error(e); document.body.classList.add('flat'); $('msg').classList.remove('gone'); $('msg').textContent = 'Your browser can’t show the 3D rack, so here is a still.'; });
