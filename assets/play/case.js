import * as T from './vendor/three-0.187.0.js';
import { ticker } from './play.js';

/* Breakout Airlines: a silver cabin case and a sheet of luggage stickers.
   Stickers are painted into the metal, so they follow its ridges. Anything
   with a hole in it can hang off the handle instead. */
const W = 2, H = 2.75, D = .92, K = .00112;
const TAGS = [[375, 724, .073], [275, 886, .065], [377, 1686, 0], [296, 794, .05], [372, 1680, 0], [316, 792, .056], [621, 776, .28], [247, 958, .04], [418, 944, .058], [340, 966, .047]];
export default async (stage, kit) => {
  const ims = await Promise.all(TAGS.map((_, i) => kit.img(`play/bkt-${i}.webp`)));
  kit.samples({ peel: ['peel-1', 'peel-2'], stick: ['stick'] });
  const r = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); r.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); r.outputColorSpace = T.SRGBColorSpace; r.toneMapping = T.NoToneMapping; r.setClearColor(0x08080a); stage.appendChild(r.domElement); const el = r.domElement;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(28, 1, .1, 40); cam.position.set(0, 0, 9);

  /* what the metal reflects: a dark studio, one big window, a warm and a cool strip */
  const env = new T.Scene(), lamp = (w, h, x, y, z, c, k) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m); };
  env.add(new T.Mesh(new T.SphereGeometry(20, 16, 12), new T.MeshBasicMaterial({ color: 0x43454c, side: T.BackSide })));
  lamp(7, 5, -4, 7, 8, 0xffffff, 3.2); lamp(1.1, 12, 9, 0, 4, 0x9db0ff, 3.4); lamp(1.2, 12, -10, 0, 2, 0xffb58c, 2.3); lamp(14, 6, 0, 2, 11, 0xffffff, 1.25); lamp(3, 9, 5, 2, 9, 0xffffff, 1.5); lamp(10, 4, 0, -3, -10, 0xffffff, 1.2); lamp(10, 10, 0, -10, 0, 0x30323a, 1);
  const pm = new T.PMREMGenerator(r); scene.environment = pm.fromScene(env, .035).texture;
  const key = new T.DirectionalLight(0xffffff, 1.1); key.position.set(-3, 5, 7); scene.add(key);

  /* the shell: a rounded box with ridges pressed into it */
  const TW = 1024, TH = Math.round(TW * H / W), side = () => {
    const c = document.createElement('canvas'), m = document.createElement('canvas'); c.width = m.width = TW; c.height = m.height = TH; const t = new T.CanvasTexture(c), u = new T.CanvasTexture(m); t.colorSpace = T.SRGBColorSpace; t.anisotropy = u.anisotropy = 8; return { c: c.getContext('2d'), m: m.getContext('2d'), t, u, list: [] };
  };
  const faces = [side(), side()], shape = ims.map(im => { const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const g = c.getContext('2d'); g.drawImage(im, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = 'rgb(0,150,0)'; g.fillRect(0, 0, c.width, c.height); return c; });
  const grain = document.createElement('canvas'); grain.width = grain.height = 256; { const g = grain.getContext('2d'), d = g.createImageData(256, 256); for (let i = 0; i < d.data.length; i += 4) { d.data[i + 1] = 72 + Math.random() * 26; d.data[i + 2] = 255; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); }
  const paint = f => {
    const { c, m } = f; c.fillStyle = '#d3d6db'; c.fillRect(0, 0, TW, TH); m.fillStyle = m.createPattern(grain, 'repeat'); m.fillRect(0, 0, TW, TH); const px = TW / W * K;
    for (const s of f.list) for (const [g, im] of [[c, ims[s.i]], [m, shape[s.i]]]) { g.save(); g.translate(s.u * TW, (1 - s.v) * TH); g.rotate(-s.r); g.scale(px, px); if (g === c) { g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 5; g.shadowOffsetY = 2; } g.drawImage(im, -im.naturalWidth / 2 || -im.width / 2, -im.naturalHeight / 2 || -im.height / 2); g.restore(); }
    f.t.needsUpdate = f.u.needsUpdate = true;
  };
  faces.forEach(paint);
  const metal = o => new T.MeshStandardMaterial({ color: 0xd3d6db, metalness: 1, roughness: .32, envMapIntensity: 1, ...o }), dark = new T.MeshStandardMaterial({ color: 0x1a1a1d, roughness: .5, metalness: .2 });
  const shell = (w, h, d, rad, amp, gap, seg, mats) => {
    const g = new T.BoxGeometry(w, h, d, ...seg), P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, ix = w / 2 - rad, iy = h / 2 - rad, iz = d / 2 - rad, cl = (v, m) => Math.max(-m, Math.min(m, v)), ss = (a, b, v) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i), ax = N.getX(i), ay = N.getY(i), az = N.getZ(i), qx = cl(x, ix), qy = cl(y, iy), qz = cl(z, iz); let nx = x - qx, ny = y - qy, nz = z - qz; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      let X = qx + nx * rad, Y = qy + ny * rad, Z = qz + nz * rad;
      if (amp && !ay) { const s = az ? X : Z, lim = az ? ix : iz, w2 = 2 * Math.PI / gap, f = Math.tanh(2.4 * Math.cos(s * w2)), m = (1 - ss(lim - .03, lim + .05, Math.abs(s))) * (1 - ss(iy - .02, iy + .1, Math.abs(Y))), df = (1 - f * f) * 2.4 * -Math.sin(s * w2) * w2 * amp * m; X += ax * f * amp * m; Z += az * f * amp * m; if (az) nx -= df * 1; else nz -= df; const q = Math.hypot(nx, ny, nz); nx /= q; ny /= q; nz /= q; }
      P.setXYZ(i, X, Y, Z); N.setXYZ(i, nx, ny, nz); if (az) U.setXY(i, X / w * az + .5, Y / h + .5);
    }
    return new T.Mesh(g, mats);
  };
  const skin = metal(), fm = faces.map(f => metal({ color: 0xffffff, map: f.t, metalnessMap: f.u, roughnessMap: f.u, roughness: 1 }));
  const rig = new T.Group(), bag = new T.Group(); rig.add(bag); scene.add(rig);
  const body = shell(W, H, D, .19, .012, .182, [150, 40, 70], [skin, skin, skin, skin, fm[0], fm[1]]); bag.add(body);
  bag.add(shell(W + .035, H + .035, .1, .049, 0, 1, [40, 50, 8], metal({ roughness: .18, color: 0xeef0f3 })), shell(W + .038, H + .038, .014, .006, 0, 1, [20, 20, 2], dark));
  const add = (g, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const q = new T.Mesh(g, m); q.position.set(x, y, z); q.rotation.set(rx, ry, rz); bag.add(q); return q; };
  for (const y of [.62, -.62]) { const l = shell(.05, .34, .3, .024, 0, 1, [6, 12, 12], metal({ roughness: .2 })); l.position.set(W / 2 + .03, y, 0); bag.add(l); add(new T.CylinderGeometry(.028, .028, .012, 20), dark, W / 2 + .058, y + .09, 0, 0, 0, Math.PI / 2); }
  for (const x of [-1, 1]) for (const z of [-1, 1]) { add(new T.CylinderGeometry(.055, .07, .1, 20), dark, x * (W / 2 - .24), -H / 2 - .03, z * .25); for (const o of [-.035, .035]) add(new T.CylinderGeometry(.09, .09, .045, 28), dark, x * (W / 2 - .24) + o, -H / 2 - .14, z * .25, 0, 0, Math.PI / 2); }
  const BY = H / 2 + .98, BZ = -.12, rod = metal({ roughness: .16 }); for (const x of [-.52, .52]) { add(new T.CylinderGeometry(.03, .03, .9, 16), rod, x, H / 2 + .43, BZ); add(new T.CylinderGeometry(.06, .07, .05, 20), dark, x, H / 2 + .02, BZ); }
  const grip = shell(1.2, .13, .15, .06, 0, 1, [30, 10, 10], dark); grip.position.set(0, BY - .06, BZ); bag.add(grip);

  /* the sheet, and whatever is in your hand */
  const tex = ims.map(im => { const t = new T.CanvasTexture((() => { const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; c.getContext('2d').drawImage(im, 0, 0); return c; })()); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; });
  const flat = i => new T.Mesh(new T.PlaneGeometry(TAGS[i][0] * K, TAGS[i][1] * K), new T.MeshBasicMaterial({ map: tex[i], transparent: true, side: T.DoubleSide }));
  const sheet = TAGS.map((_, i) => { const m = flat(i); m.userData = { i, r: ((i * 37) % 11 - 5) * .022, pop: 1 }; scene.add(m); return m; });
  let vw = 0, vh = 0, ts = 1, wide = true;
  const size = () => {
    const w = stage.clientWidth, h = stage.clientHeight; r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); vh = 2 * 9 * Math.tan(14 * Math.PI / 180); vw = vh * cam.aspect; wide = w / h > 1.15;
    if (wide) { rig.scale.setScalar(1.0); rig.position.set(0, -.33, 0); ts = Math.min(1, vw / 8.6); const cell = [0, 1, 3, 5, 7, 2, 6, 4, 8, 9]; cell.forEach((i, n) => { const left = n < 5, k = n % 5, col = k < 3 ? k : k - 3 + .5, row = k < 3 ? 0 : 1; sheet[i].position.set((left ? -1 : 1) * vw * .5 + (left ? 1 : -1) * (vw * .5 - 1.2) * (.17 + col * .31), row ? -1.06 : .88, 0); }); }
    else { rig.scale.setScalar(.66); rig.position.set(0, .56, 0); ts = .43; [0, 1, 3, 5, 7, 8, 9, 6, 2, 4].forEach((i, n) => sheet[i].position.set((n % 5 - 2) * vw * .19, n < 5 ? -1.12 : -1.76, 0)); }
    sheet.forEach(m => m.userData.s = ts * (TAGS[m.userData.i][1] > 1200 ? (wide ? .78 : .66) : 1)); base = null;
  };
  let base = null, yaw = -.44, yawTo = -.44, vy = 0, held = null, spin = null, hang = [], last = -1, t = 0, taps = 0;
  const ray = new T.Raycaster(), ptr = new T.Vector2(9, 9), front = new T.Plane(new T.Vector3(0, 0, 1), -.9), flatP = new T.Plane(new T.Vector3(0, 0, 1), 0), v = new T.Vector3(), q = new T.Quaternion(), nrm = new T.Vector3();
  new ResizeObserver(() => { size(); draw(); }).observe(stage); size();
  const at = (x, y) => { ptr.set(x / stage.clientWidth * 2 - 1, 1 - y / stage.clientHeight * 2); ray.setFromCamera(ptr, cam); };
  const onBody = () => { const h = ray.intersectObject(body, false)[0]; return h && h.face.materialIndex > 3 ? { h, f: h.face.materialIndex - 4 } : h ? { h, f: -1 } : null; };
  const stuckAt = o => { if (!o || o.f < 0) return null; const L = faces[o.f].list; for (let n = L.length - 1; n >= 0; n--) { const s = L[n], dx = (o.h.uv.x - s.u) * W, dy = (o.h.uv.y - s.v) * H, c = Math.cos(-s.r), z = Math.sin(-s.r), a = dx * c - dy * z, b = dx * z + dy * c; if (Math.abs(a) < TAGS[s.i][0] * K / 2 && Math.abs(b) < TAGS[s.i][1] * K / 2) return { s, a, b }; } return null; };
  const find = (x, y) => {
    at(x, y); const hh = hang.length && ray.intersectObjects(hang.map(g => g.userData.m), false)[0], o = onBody(); if (hh && (!o || hh.distance < o.h.distance)) return { hang: hh.object.parent };
    const s = stuckAt(o); if (s) return { stuck: s, f: o.f }; if (o) return { body: true };
    const m = ray.intersectObjects(sheet, false)[0]; if (m) return { sheet: m.object };
    ray.ray.intersectPlane(flatP, v); const c = sheet.map(q => [Math.hypot(q.position.x - v.x, (q.position.y - v.y) * .55), q]).sort((a, b) => a[0] - b[0])[0]; return c[0] < .34 * (wide ? 1 : .8) ? { sheet: c[1] } : null;
  };
  kit.grab(el, (x, y) => { const f = find(x, y); return !!f && !f.body; });
  const xy = e => { const b = el.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  const hold = (i, rot, from, s) => { const m = flat(i); m.renderOrder = 9; m.position.copy(from); m.scale.setScalar(s); scene.add(m); held = { i, r: rot, m, over: null, mv: 0, ox: 0, oy: 0 }; el.style.cursor = 'grabbing'; kit.play('peel', .7); };
  const nearBar = () => { bag.localToWorld(v.set(0, BY - .1, BZ)); v.project(cam); return Math.abs((v.x - ptr.x) * vw / 2) < .75 * rig.scale.x && Math.abs((v.y - ptr.y) * vh / 2) < .3 * rig.scale.x + .1; };
  el.addEventListener('pointerdown', e => {
    kit.audio(); const f = find(...xy(e)); el.setPointerCapture(e.pointerId);
    if (f?.sheet) { hold(f.sheet.userData.i, f.sheet.userData.r, f.sheet.position, f.sheet.userData.s); f.sheet.userData.pop = 0; faceUp(); }
    else if (f?.stuck) { const { s } = f.stuck, L = faces[f.f].list; L.splice(L.indexOf(s), 1); paint(faces[f.f]); ray.ray.at(8, v); hold(s.i, s.r, v, rig.scale.x); held.was = s; held.ox = s.u; held.f0 = f.f; }
    else if (f?.hang) { const g = f.hang; bag.remove(g); hang = hang.filter(h => h !== g); ray.ray.at(8, v); hold(g.userData.i, 0, v, rig.scale.x * .85); }
    else spin = { x: e.clientX, y: yawTo }; if (!held) return; held.sx = e.clientX; held.sy = e.clientY; move(e);
  });
  /* turn whichever broad side is nearer towards you */
  const faceUp = () => { const k = Math.round(yawTo / Math.PI); if (Math.abs(yawTo - k * Math.PI) > .5) yawTo = k * Math.PI - .3; };
  const move = e => {
    const p = xy(e); at(...p);
    if (spin) { yawTo = spin.y + (e.clientX - spin.x) / stage.clientWidth * (wide ? 7 : 5); return; }
    if (!held) { if (e.pointerType === 'mouse') { const f = find(...p); el.style.cursor = f ? 'grab' : ''; } return; }
    held.mv = Math.max(held.mv, Math.hypot(e.clientX - held.sx, e.clientY - held.sy)); held.bar = TAGS[held.i][2] && nearBar(); const o = held.bar ? null : onBody(); held.over = o && o.f >= 0 ? { f: o.f, u: o.h.uv.x, v: o.h.uv.y, p: o.h.point.clone() } : null; ray.ray.intersectPlane(front, held.free ||= new T.Vector3());
    kit.hint(held.bar ? 'Let go to hang it' : held.over ? 'Let go to stick it' + (e.pointerType === 'mouse' ? ', scroll to turn it' : '') : 'Put it on the case');
  };
  el.addEventListener('pointermove', move);
  el.addEventListener('wheel', e => { if (!held) return; e.preventDefault(); held.r -= Math.sign(e.deltaY) * .13; }, { passive: false });
  const stick = (i, f, u, vv, rot) => { faces[f].list.push({ i, u, v: vv, r: rot }); if (faces[f].list.length > 60) faces[f].list.shift(); paint(faces[f]); };
  const hangUp = i => { const g = new T.Group(), k = .82, [w, h, hole] = TAGS[i], m = new T.Mesh(new T.PlaneGeometry(w * K * k, h * K * k), new T.MeshStandardMaterial({ map: tex[i], transparent: true, side: T.DoubleSide, roughness: .7, metalness: 0 })); m.position.y = -h * K * k * (.5 - hole) - .15; const loop = new T.Mesh(new T.TorusGeometry(.09, .011, 8, 30), dark); loop.scale.set(.55, 1.25, 1); loop.position.y = -.06; g.add(m, loop); const n = hang.length; g.position.set([0, -.34, .34, -.17, .17][n % 5], BY - .05, BZ + .09 + (n % 2) * .02); g.userData = { i, m, a: .7, w: 0, ph: n }; if (hang.length > 4) bag.remove(hang.shift()); hang.push(g); bag.add(g); };
  const up = e => {
    if (spin) { if (Math.abs(e.clientX - spin.x) < 4) kit.hint('Drag a sticker onto the case'); spin = null; return; } if (!held) return; const h = held; held = null; el.style.cursor = ''; scene.remove(h.m);
    if (h.was && h.mv < 5) { stick(h.i, h.f0, h.was.u, h.was.v, h.was.r - Math.PI / 12); kit.play('stick', .6); kit.hint('Tap to turn, drag to move'); return; }
    if (h.bar) { hangUp(h.i); kit.noise(.06, 2600, 2, .14); kit.hint('That one swings'); } else if (h.over) { stick(h.i, h.over.f, h.over.u, h.over.v, h.r); vy += (Math.random() < .5 ? -1 : 1) * .25; kit.play('stick', .75); kit.hint(++taps === 1 ? 'Now try the handle' : 'Tap one to turn it, drag to move it'); } else { kit.noise(.12, 900, .5, .08); kit.hint('Drag a sticker onto the case'); }
  };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', e => { if (held?.was) held.mv = 0; else if (held) held.over = held.bar = null; up(e); });
  kit.button('Turn it round', () => { yawTo += Math.PI; });
  kit.button('Pack it for me', () => {
    faceUp(); const f = Math.cos(yawTo) >= 0 ? 0 : 1, order = [2, 4, 6, 8, 1, 9, 0, 3, 5, 7], spot = [[.2, .5], [.83, .42], [.55, .75], [.5, .3], [.36, .27], [.68, .7], [.28, .82], [.66, .2], [.84, .82], [.43, .56]]; faces[f].list = [];
    order.forEach((i, n) => setTimeout(() => { stick(i, f, spot[n][0] + (Math.random() - .5) * .06, spot[n][1] + (Math.random() - .5) * .05, (Math.random() - .5) * .75); kit.play('stick', .45); vy += (n % 2 ? 1 : -1) * .12; }, kit.reduce ? 0 : n * 110)); setTimeout(() => { if (!hang.length) { hangUp(9); hangUp(5); } }, 1300); kit.hint('Off you go');
  });
  kit.button('Clean it', () => { faces.forEach(f => { f.list = []; paint(f); }); hang.forEach(g => bag.remove(g)); hang = []; kit.play('peel', .7); kit.play('peel', .5, .14); kit.hint('Drag a sticker onto the case'); });
  if (window.doomExport) kit.button('Save it', () => { sheet.forEach(m => m.visible = false); draw(); window.doomExport(el, 'doom-breakout-case'); sheet.forEach(m => m.visible = true); });
  kit.hint('Drag a sticker onto the case');
  const step = dt => {
    t += dt; const was = yaw; vy *= Math.exp(-3 * dt); yawTo += vy * dt; const idle = kit.reduce || spin || held ? 0 : Math.sin(t * .5) * .05; yaw += (yawTo + idle - yaw) * Math.min(1, dt * 7); bag.rotation.y = yaw; bag.rotation.x = .1; const acc = (yaw - was) / Math.max(dt, .004);
    for (const g of hang) { const u = g.userData; u.w += (-Math.sin(u.a) * 26 - u.w * 1.1 - (acc - (u.la || 0)) * .5) * dt; u.la = acc; u.a += u.w * dt; g.rotation.z = u.a * .7; g.rotation.y = Math.sin(t * .9 + u.ph * 2) * .22 + u.a * .5; }
    for (const m of sheet) { const u = m.userData; u.pop += (1 - u.pop) * Math.min(1, dt * 6); m.rotation.z = u.r; m.scale.setScalar(Math.max(.001, u.s * u.pop)); }
    if (held) {
      const k = Math.min(1, dt * 22), m = held.m; let s = rig.scale.x * 1.05;
      if (held.over) { nrm.set(0, 0, held.over.f ? -1 : 1).applyQuaternion(bag.getWorldQuaternion(q)); v.copy(held.over.p).addScaledVector(nrm, .05); m.position.lerp(v, k); const e = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), held.r), b = q.clone(); if (held.over.f) b.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), Math.PI)); m.quaternion.slerp(b.multiply(e), k); }
      else if (held.free) { m.position.lerp(held.free, k); m.quaternion.slerp(q.setFromAxisAngle(nrm.set(0, 0, 1), held.bar ? 0 : held.r), k); s *= .95; }
      m.scale.setScalar(m.scale.x + (s - m.scale.x) * k);
    }
  };
  const draw = () => r.render(scene, cam);
  const run = ticker(dt => { step(dt); draw(); }); step(.016); draw(); return { run };
};
