/* The things on the plinth. Every one is a small mechanism: `o` runs 0 (shut) to 1 (open). Sizes in metres. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export async function makeObjects(tex) {
  const names = ['dv-top.png', 'dv-side.webp', 'dv-front.webp', 'dv-in.webp', 'dv-tissue.webp', 'note.webp', 'mb-top.webp', 'mb-side.webp', 'pz-top.webp', 'pz-front.webp', 'pz-side.webp', 'pz-mark.webp', 'gb.webp', 'cart.webp', 'loc-a.webp', 'loc-b.webp', 'loc-clip.webp', 'tag-a.webp', 'tag-b.webp', 'receipt.webp', 'bag.webp', 'case.webp', 'st-cult.webp', 'st-vamp.webp', 'st-star.webp'];
  const T = {}; await Promise.all(names.map(async n => { T[n.split('.')[0]] = await tex('o/' + n); }));
  const std = (o = {}) => new THREE.MeshStandardMaterial({ roughness: .62, envMapIntensity: .8, side: THREE.DoubleSide, ...o });
  const pic = (t, o) => std({ map: T[t], ...o }), cut = (t, o) => std({ map: T[t], alphaTest: .5, ...o });
  const add = (p, g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), plane = (w, h, a = 1, b = 1) => new THREE.PlaneGeometry(w, h, a, b), G = () => new THREE.Group(), H = Math.PI / 2;
  const ease = t => t * t * (3 - 2 * t), clamp = THREE.MathUtils.clamp, part = (t, a, b) => ease(clamp((t - a) / (b - a), 0, 1));
  const list = [];
  const reg = (id, title, line, group, hit, view, update = () => {}) => { const m = new THREE.Mesh(box(...hit.slice(0, 3)), new THREE.MeshBasicMaterial({ visible: false })); m.position.set(hit[3] || 0, hit[4] || 0, hit[5] || 0); m.userData.id = id; group.add(m); const it = { id, title, line, group, hit: m, view, update, o: 0, v: 0, want: 0, lift: 0 }; list.push(it); update(0, 0, it); return it; };

  { /* Divid shoebox: a sleeve with a die-cut window, a drawer, tissue and the note */
    const g = G(), L = .33, W = .21, h = .125, t = .0022, or = std({ color: '#eb4626' }), inn = std({ color: '#5c1a0c' }), gr = std({ color: '#003a1e' });
    add(g, plane(L, W), cut('dv-top'), 0, h, 0, -H); add(g, plane(L, W), cut('dv-top', { color: '#a8a8a8' }), 0, h - t, 0, -H);
    add(g, plane(L, h), pic('dv-side'), 0, h / 2, W / 2); add(g, plane(L, h), pic('dv-side'), 0, h / 2, -W / 2, 0, Math.PI); add(g, plane(L, h), inn, 0, h / 2, W / 2 - t); add(g, plane(L, h), inn, 0, h / 2, -W / 2 + t);
    add(g, plane(L, W), or, 0, .0006, 0, H); add(g, plane(W, h), or, -L / 2, h / 2, 0, 0, -H);
    for (const [w, x, y, z, d] of [[t, L / 2, h / 2, W / 2 - t / 2, h], [t, L / 2, h / 2, -W / 2 + t / 2, h]]) add(g, box(.0008, d, w), or, x, y, z); add(g, box(.0008, t, W), or, L / 2, h - t / 2, 0);
    const film = add(g, plane(L * .74, W * .52), new THREE.MeshPhysicalMaterial({ color: '#fff', transparent: true, opacity: .10, roughness: .06, envMapIntensity: 3, depthWrite: false }), .02, h - .0035, 0, -H); film.castShadow = false;
    const d = G(), l = .322, w = .202, q = .114; g.add(d);
    add(d, plane(l, w), gr, 0, .0035, 0, -H); add(d, plane(l, q), pic('dv-in'), 0, .003 + q / 2, -w / 2 + t); add(d, plane(l, q), gr, 0, .003 + q / 2, w / 2 - t); add(d, plane(w, q), gr, -l / 2 + t, .003 + q / 2, 0, 0, H); add(d, plane(w, q), gr, l / 2 - t, .003 + q / 2, 0, 0, H);
    add(d, plane(l, q), or, 0, .003 + q / 2, -w / 2, 0, Math.PI); add(d, plane(l, q), or, 0, .003 + q / 2, w / 2); add(d, plane(w, q), pic('dv-front'), l / 2, .003 + q / 2, 0, 0, H);
    for (const z of [-1, 1]) add(d, box(l, .0008, t), or, 0, .003 + q, z * (w / 2 - t / 2)); for (const x of [-1, 1]) add(d, box(t, .0008, w), or, x * (l / 2 - t / 2), .003 + q, 0);
    add(d, new THREE.TorusGeometry(.0125, .0011, 6, 28, Math.PI).scale(1, 1, 7), std({ color: '#0b0b0c', roughness: .9 }), l / 2, .052, 0, 0, 0, -H);
    const p = plane(l - .012, w - .012, 60, 40), a = p.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), e = Math.max(Math.abs(x) / (l / 2), Math.abs(y) / (w / 2)); const f = (u, v) => Math.abs(Math.sin(u)) * Math.cos(v); a.setZ(i, .030 + .006 * f(x * 46 + y * 21, y * 31) + .005 * f(y * 73 - x * 38, x * 57) + .004 * f(x * 131 + y * 97, y * 88 - x * 60) + .003 * f(y * 211 - x * 160, x * 40) + .040 * Math.max(0, e - .84) / .16 * (.55 + .22 * Math.sin(x * 61 + y * 48) + .23 * Math.sin(x * 143 - y * 119))); } p.computeVertexNormals();
    add(d, p, pic('dv-tissue', { roughness: .8, flatShading: false }), 0, .003, 0, -H);
    const n = plane(.098, .098, 1, 18), b = n.attributes.position; for (let i = 0; i < b.count; i++) { const v = (.049 - b.getY(i)) / .098; b.setZ(i, .022 * v * v * v); } n.computeVertexNormals(); const note = add(d, n, pic('note', { roughness: .85 }),   .020, .046, -.006, -H + .06, 0, .10);
    reg('divid', 'Divid', 'Drawer shoebox. The rest is under wraps.', g, [.36, .15, .24, 0, .07, 0], { at: [.17, .060, 0], from: [.20, .82, .62] }, o => { d.position.x = .270 * part(o, 0, .82); note.rotation.x = -H + .06 + .34 * part(o, .72, 1); note.position.y = .046 + .016 * part(o, .72, 1); }); }

  { /* Dil Ke Parday matchbox */
    const g = G(), w = .079, l = .15, h = .027, card = std({ color: '#efe9dc' }), red = std({ color: '#c81f1f' });
    add(g, plane(w, l), pic('mb-top'), 0, h, 0, -H); add(g, plane(w, l), red, 0, .0004, 0, H); add(g, plane(l, h), pic('mb-side'), w / 2, h / 2, 0, 0, H).geometry.attributes.uv.array.set([0, 1, 0, 0, 1, 1, 1, 0]); add(g, plane(l, h), pic('mb-side'), -w / 2, h / 2, 0, 0, -H).geometry.attributes.uv.array.set([0, 1, 0, 0, 1, 1, 1, 0]);
    add(g, plane(w - .002, l), card, 0, h - .0012, 0, H); const d = G(); g.add(d); const W = w - .005, q = h - .005, Lt = l - .001;
    add(d, box(W, .001, Lt), card, 0, .0022, 0); for (const s of [-1, 1]) { add(d, box(.001, q, Lt), card, s * W / 2, .002 + q / 2, 0); add(d, box(W, q, .001), card, 0, .002 + q / 2, s * Lt / 2); }
    const st = new THREE.InstancedMesh(box(.0026, .0026, l * .86), std({ color: '#e3c79a', roughness: .8 }), 40), hd = new THREE.InstancedMesh(new THREE.SphereGeometry(.0027, 10, 8).scale(1, 1, 1.5), std({ color: '#b3161b', roughness: .7 }), 40), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Eu = new THREE.Euler();
    for (let i = 0; i < 40; i++) { const r = Math.sin(i * 12.9) * .5, x = (i % 10 - 4.5) * .0068 + r * .0016, y = .0055 + (i / 10 | 0) * .0036, z = Math.sin(i * 4.1) * .003; Q.setFromEuler(Eu.set(0, r * .05, r)); st.setMatrixAt(i, M.compose(new THREE.Vector3(x, y, z), Q, new THREE.Vector3(1, 1, 1))); hd.setMatrixAt(i, M.compose(new THREE.Vector3(x + r * .05 * l * .43, y, z + l * .43), Q, new THREE.Vector3(1, 1, 1))); }
    for (const m of [st, hd]) { m.castShadow = m.receiveShadow = true; d.add(m); }
    reg('dkp', 'Dil Ke Parday', 'Matchbox merch for Hasan Raheem’s album.', g, [.10, .05, .17, 0, .02, 0], { at: [0, .01, .045], from: [.10, .36, .30] }, o => { d.position.z = .092 * ease(o); }); }

  { /* Margherita box */
    const g = G(), S = .30, h = .034, gr = std({ color: '#065236' }), kr = std({ color: '#c9a77c', roughness: .85 });
    add(g, plane(S, S), kr, 0, .0015, 0, -H); add(g, plane(S, S), gr, 0, .0004, 0, H); for (const [x, z, r] of [[S / 2 - .001, 0, H], [-S / 2 + .001, 0, -H], [0, -S / 2 + .001, Math.PI], [0, S / 2 - .001, 0]]) add(g, plane(S - .002, h - .003), kr, x, h / 2 - .001, z, 0, r);
    add(g, new THREE.CircleGeometry(S * .455, 64), pic('pz-mark', { roughness: .8 }), 0, .0045, 0, -H);
    const lid = G(); lid.position.set(0, h, -S / 2); g.add(lid); add(lid, plane(S, S), pic('pz-top', { roughness: .5 }), 0, .0008, S / 2, -H); add(lid, plane(S, S), kr, 0, -.0008, S / 2, H); add(lid, plane(S, h), pic('pz-front', { roughness: .5 }), 0, -h / 2, S + .0006); add(lid, plane(S, h), pic('pz-side', { roughness: .5 }), S / 2 + .0006, -h / 2, S / 2, 0, H); add(lid, plane(S, h), pic('pz-side', { roughness: .5 }), -S / 2 - .0006, -h / 2, S / 2, 0, -H); add(g, plane(S, h), gr, 0, h / 2, -S / 2 - .0008, 0, Math.PI);
    reg('margherita', 'Margherita', 'Pizza box for a parlour in Lahore.', g, [.32, .06, .32, 0, .03, 0], { at: [0, .115, -.04], from: [-.10, .56, .92] }, o => { lid.rotation.x = -1.92 * ease(o); }); }

  const slab = (w, h, r, d, bev) => { const s = new THREE.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: bev, bevelThickness: bev, bevelSegments: 4, curveSegments: 10 }).translate(0, 0, -d); };

  { /* MRCH handheld */
    const g = G(), b = G(), h = .185, w = h * 686 / 1100; g.add(b); b.position.y = h / 2; b.rotation.x = -.20;
    add(b, slab(w - .006, h - .006, .008, .024, .003), std({ color: '#b9b2a8', roughness: .55 }), 0, 0, -.0035); add(b, plane(w, h), cut('gb', { roughness: .55 }), 0, 0, .0004); add(b, box(.05, .004, .05), std({ color: '#101012' }), 0, -h / 2 + .012, -.045, .5);
    const c = document.createElement('canvas'); c.width = 160; c.height = 144; const x = c.getContext('2d'), sc = new THREE.CanvasTexture(c); sc.colorSpace = THREE.SRGBColorSpace; sc.magFilter = THREE.NearestFilter;
    const S = tex.screen, scr = add(b, plane((S[1] - S[0]) * w, (S[3] - S[2]) * h), new THREE.MeshStandardMaterial({ color: '#000', emissive: '#fff', emissiveMap: sc, emissiveIntensity: 1, roughness: .25 }), ((S[0] + S[1]) / 2 - .5) * w, (.5 - (S[2] + S[3]) / 2) * h, .0009); scr.castShadow = false; let last = -1;
    const word = { M: '10001110111010110001', R: '11101001111010101001', C: '01111000100010000111', H: '10011001111110011001' };
    reg('mrch', 'MRCH', 'Handheld mailer for Pakistan’s first retro and pop culture store.', g, [w + .02, h + .02, .07, 0, h / 2, 0], { at: [0, .095, 0], from: [.10, .10, .46] }, (o, t, it) => {
      const on = it.want && it.on != null ? t - it.on : -1, k = on < 0 ? -1 : Math.min(200, on * 30 | 0); if (it.want && it.on == null) it.on = t; if (!it.want) it.on = null; if (k === last) return; last = k;
      x.fillStyle = k < 0 ? '#3d5a1c' : '#9bbc0f'; x.fillRect(0, 0, 160, 144); if (k >= 0) { const y = Math.min(52, -30 + k * 2.2); x.fillStyle = '#0f380f'; 'MRCH'.split('').forEach((ch, i) => { const bits = word[ch], n = ch === 'M' ? 5 : 4; for (let q = 0; q < 20; q++) if (bits[q] === '1') x.fillRect(20 + i * 31 + (ch === 'M' ? 0 : 5) + (q % n) * 6, y + (q / n | 0) * 6 * 1.2, 6, 7.2); }); if (k > 60) { x.font = '700 11px monospace'; x.textAlign = 'center'; if ((k / 14 | 0) % 2) x.fillText('PRESS START', 80, 112); } }
      sc.needsUpdate = true; scr.material.emissiveIntensity = k < 0 ? .16 : .95; }); }

  { /* Siren cartridge */
    const g = G(), b = G(), h = .098, w = h * 797 / 900; g.add(b); add(b, slab(w - .005, h - .005, .004, .010, .002), std({ color: '#8f9094', roughness: .5 }), 0, 0, -.0025); add(b, plane(w, h), cut('cart', { roughness: .45 }), 0, 0, .0004);
    reg('siren', 'Siren', 'Cartridge for a Pakistani artist management studio.', g, [w + .02, h + .02, .06, 0, h / 2, 0], { at: [0, .062, 0], from: [.06, .13, .33] }, (o, t) => { b.position.y = h / 2 - .002 + .022 * ease(o) + .003 * o * Math.sin(t * 1.6); b.rotation.set(-.30 * (1 - o), Math.PI * 2 * part(o, 0, 1) + .16 * o * Math.sin(t * .9), 0); }); }

  { /* Spread bag and its receipt */
    const g = G(), w = .20, h = .272, d = .11, m = pic('bag', { roughness: .8 }), pl = std({ color: '#e9e8e4', roughness: .8 }); add(g, plane(w, h), m, 0, h / 2, d / 2); add(g, plane(w, h), pl, 0, h / 2, -d / 2, 0, Math.PI); add(g, plane(w, d), pl, 0, .001, 0, -H);
    for (const s of [-1, 1]) { const q = new THREE.BufferGeometry(), x = s * w / 2, i = s * (w / 2 - .026); q.setAttribute('position', new THREE.Float32BufferAttribute([x, 0, d / 2, x, 0, -d / 2, x, .06, 0, x, h, d / 2, x, h, -d / 2, i, h, 0], 3)); q.setIndex([0, 1, 2, 0, 2, 3, 2, 5, 3, 1, 4, 2, 4, 5, 2]); const n = q.toNonIndexed(); n.computeVertexNormals(); add(g, n, pl); }
    const rg = plane(.092, .092 * 1400 / 530, 1, 30), ra = rg.attributes.position; for (let i = 0; i < ra.count; i++) { const v = ra.getY(i) / .243 + .5; ra.setZ(i, .020 * v * v * Math.sin(v * 2.4)); } rg.computeVertexNormals(); const r = add(g, rg, pic('receipt', { roughness: .75 }), .012, 0, .008, 0, 0, -.05);
    reg('spread', 'Spread', 'Bag and receipt for a Lahore burger joint.', g, [w + .01, h + .02, d + .01, 0, h / 2, 0], { at: [0, .265, 0], from: [.18, .26, 1.28] }, o => { r.position.y = .135 + .178 * ease(o); }); }

  { /* Breakout suitcase */
    const g = G(), w = .37, h = .47, d = .19, c = document.createElement('canvas'); c.width = 512; c.height = 8; const x = c.getContext('2d'); for (let i = 0; i < 512; i++) { const v = Math.pow(Math.abs(Math.sin(i / 512 * Math.PI * 13)), .5) * 255 | 0; x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(i, 0, 1, 8); } const bm = new THREE.CanvasTexture(c);
    const al = new THREE.MeshStandardMaterial({ color: '#b9bcc2', metalness: .92, roughness: .36, bumpMap: bm, bumpScale: 2.4, envMapIntensity: 3.2 }), dk = std({ color: '#121214', roughness: .5 }), y0 = .035; add(g, new RoundedBoxGeometry(w, h, d, 6, .032), al, 0, y0 + h / 2, 0); add(g, new RoundedBoxGeometry(w + .004, h + .004, .012, 4, .006), dk, 0, y0 + h / 2, 0);
    const s = add(g, plane(.33, .384), cut('case', { roughness: .5, alphaTest: .4, polygonOffset: true, polygonOffsetFactor: -2 }), 0, y0 + h / 2 + .02, d / 2 + .0012); s.castShadow = false; for (const [a, b] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) add(g, new THREE.CylinderGeometry(.021, .021, .018, 24).rotateZ(H), dk, a * .145, .021, b * .065);
    const hn = G(); g.add(hn); for (const a of [-1, 1]) add(hn, new THREE.CylinderGeometry(.005, .005, .30, 12), al, a * .062, -.13, -.04); add(hn, new RoundedBoxGeometry(.150, .022, .024, 4, .009), dk, 0, .024, -.04);
    reg('breakout', 'Breakout', 'Luggage stickers for Breakout Airlines.', g, [w, h + .06, d, 0, h / 2 + .03, 0], { at: [0, .33, 0], from: [.10, .30, 1.75] }, (o, t) => { hn.position.y = y0 + h + .165 * part(o, 0, .7); g.children[0].parent.rotation.z = .035 * Math.sin(o * Math.PI * 3) * (1 - o); }); }

  { /* Locate badge on its lanyard, hung from the rail */
    const g = G(), s = G(); g.add(s); const st = std({ color: '#e4e2da', roughness: .9 }); for (const a of [-1, 1]) add(s, box(.014, .21, .0012), st, a * .006, -.095, a * .004, 0, 0, a * .045); add(s, plane(.030, .072), cut('loc-clip', { metalness: .3 }), .001, -.228, .003);
    const c = G(); c.position.y = -.252; s.add(c); const h = .150, w = h * 468 / 760; add(c, plane(w, h), cut('loc-a', { roughness: .35 }), 0, -h / 2, .0008); add(c, plane(w, h), cut('loc-b', { roughness: .35 }), 0, -h / 2, -.0008, 0, Math.PI);
    reg('locate', 'Locate', 'Team badge for a pop-up bazaar.', g, [.11, .42, .06, 0, -.2, 0], { at: [0, -.30, 0], from: [-.10, .02, .56] }, (o, t) => { c.rotation.y = Math.PI * 2 * part(o, 0, 1) + .22 * Math.sin(t * .8); s.rotation.z = .03 * Math.sin(t * 1.1) + .20 * Math.sin(o * Math.PI * 4) * (1 - o); }); }

  { /* Concrete Chilli swing tags */
    const g = G(), ln = std({ color: '#c9b48c', roughness: .9 }), tg = []; [['tag-a', 0, .012], ['tag-b', .012, -.012]].forEach(([n, x, z], i) => { const s = G(), h = .128, w = h * (i ? 349 : 343) / 760; s.position.set(x, 0, z); g.add(s); const l = .10 + i * .035; for (const a of [-1, 1]) add(s, new THREE.CylinderGeometry(.0007, .0007, l, 6), ln, a * .0022, -l / 2, 0, 0, 0, a * .02); add(s, plane(w, h), cut(n, { roughness: .8 }), 0, -l - h / 2 + .010, .0005); add(s, plane(w, h), cut(n, { roughness: .8 }), 0, -l - h / 2 + .010, -.0005, 0, Math.PI); tg.push(s); });
    reg('concrete', 'Concrete Chilli', 'Swing tags for a Pakistani clothing brand.', g, [.12, .30, .07, 0, -.15, 0], { at: [0, -.18, 0], from: [.08, .02, .48] }, (o, t) => tg.forEach((s, i) => { s.rotation.y = (i ? -.45 : .25) + .25 * Math.sin(t * .7 + i * 2) + (i ? -1 : 1) * Math.PI * 2 * part(o, i * .12, .88 + i * .12); s.rotation.z = (i ? .10 : -.05) + .10 * Math.sin(o * Math.PI * 4 + i) * (1 - o); })); }

  const decal = (t, w, h) => { const m = new THREE.Mesh(plane(w, h), cut(t, { roughness: .5, alphaTest: .4 })); m.receiveShadow = true; return m; };
  return { list, decals: [decal('st-cult', .20, .152), decal('st-vamp', .12, .12), decal('st-star', .085, .109)] };
}
