/* One flower: a handful of numbers in, a small bitmap out. The bitmap uses
   the same language as the rest of the site: contour lines, ordered dither,
   a warm fringe above and a cool one below. */
export const A = 24;                                   // rays in a petal outline
const TAU = Math.PI * 2, cl = (v, a, b) => Math.min(b, Math.max(a, +v || 0));
const B8 = (() => { const b = [[0, 2], [3, 1]], f = (x, y, n) => n === 1 ? 0 : 4 * f(x % (n / 2), y % (n / 2), n / 2) + b[+(y >= n / 2)][+(x >= n / 2)]; return Array.from({ length: 64 }, (_, i) => (f(i % 8, i >> 3, 8) + .5) / 64); })();
const by = (x, y) => B8[((y & 7) << 3) | (x & 7)];

/* a drawn outline (x across, y from base 0 to tip 1) becomes 24 distances from the petal's middle */
export function outline(pts, mirror = true) {
  const r = new Array(A).fill(0), n = pts.length;
  for (let k = 0; k < A; k++) {
    const t = k / A * TAU, dx = Math.sin(t), dy = Math.cos(t); let best = 0;
    for (let i = 0; i < n; i++) { const [ax, ay] = pts[i], [bx, b_] = pts[(i + 1) % n], ex = bx - ax, ey = b_ - ay, px = ax, py = ay - .5, d = dx * ey - dy * ex; if (Math.abs(d) < 1e-9) continue; const s = (px * ey - py * ex) / d, u = (px * dy - py * dx) / d; if (s > best && u >= -1e-6 && u <= 1.000001) best = s; }
    r[k] = best;
  }
  return r.map((v, k) => { const m = mirror ? Math.max(v, r[(A - k) % A]) : v; return Math.round(cl(m / .8 * 100, 7, 100)); });
}
const W = f => { const l = [], r = []; for (let i = 0; i <= 40; i++) { const y = i / 40, w = f(y); l.push([-w, y]); r.unshift([w, y]); } return outline(l.concat(r)); };
export const SHAPES = {
  round: W(y => .3 * Math.sqrt(Math.max(0, 1 - ((y - .55) / .46) ** 2)) * (y < .12 ? y / .12 : 1)),
  point: W(y => .27 * Math.sin(Math.PI * y ** .8) ** .9 * (1 - y * .18)),
  heart: outline([[0, 0], [-.2, .3], [-.36, .62], [-.36, .84], [-.24, .99], [-.1, .97], [0, .8], [.1, .97], [.24, .99], [.36, .84], [.36, .62], [.2, .3]]),
  tulip: outline([[0, 0], [-.22, .14], [-.3, .42], [-.24, .78], [-.3, 1], [-.12, .84], [0, 1], [.12, .84], [.3, 1], [.24, .78], [.3, .42], [.22, .14]]),
  needle: W(y => .11 * Math.sin(Math.PI * y ** .7)),
  frill: W(y => (.26 + .055 * Math.cos(y * 26)) * Math.sin(Math.PI * Math.min(1, y * .97 + .03) ** .85) ** .6),
  spoon: W(y => y < .5 ? .055 + y * .05 : .3 * Math.sqrt(Math.max(0, 1 - ((y - .75) / .25) ** 2)) + .02),
};
export const COLOURS = ['#ffffff', '#ff8a55', '#ffd147', '#ff4757', '#ff7ac2', '#a56bff', '#5f78ff', '#4fd6e8', '#5ec27a', '#c8b48a'];

const hex = h => /^#[0-9a-f]{6}$/i.test(h) ? h.toLowerCase() : '#ffffff';
/* anything read from outside is forced back into range before it is drawn */
export function clean(f) {
  f = f && typeof f === 'object' ? f : {}; const p = Array.isArray(f.p) && f.p.length === A ? f.p.map(v => Math.round(cl(v, 7, 100))) : SHAPES.round, i = (v, a, b, d) => Math.round(cl(v ?? d, a, b)), c = Array.isArray(f.c) ? f.c : [];
  return { p, n: i(f.n, 3, 24, 8), l: i(f.l, 1, 4, 2), s: i(f.s, 0, 100, 50), w: i(f.w, 20, 180, 100), t: i(f.t, -100, 100, 0), k: i(f.k, 1, 9, 4), f: i(f.f, 0, 2, 0), c: [0, 1, 2, 3].map(j => hex(c[j])), m: i(f.m, 0, 4, 0), z: i(f.z, 0, 100, 40), h: i(f.h, 0, 100, 50), b: i(f.b, -100, 100, 0), v: i(f.v, 0, 6, 2), e: i(f.e, 0, 100, 50) };
}
export function random(tame) {
  const R = Math.random, pick = a => a[Math.floor(R() * a.length)], ks = Object.keys(SHAPES), c1 = R() < (tame ? .55 : .3) ? '#ffffff' : pick(COLOURS), c2 = R() < .5 ? c1 : pick(COLOURS);
  return clean({ p: SHAPES[pick(ks)], n: 4 + R() * R() * 16, l: 1 + R() * 3, s: 20 + R() * 75, w: 55 + R() * 90, t: R() < .6 ? 0 : (R() - .5) * 150, k: 2 + R() * 5, f: pick([0, 0, 1, 2]), c: [c1, c2, pick(COLOURS), R() < .6 ? '#ffffff' : '#5ec27a'], m: R() * 4, z: 15 + R() * 60, h: 15 + R() * 80, b: (R() - .5) * 130, v: R() * 5, e: 25 + R() * 60 });
}
/* very dark colours are lifted, or they would vanish into the page */
const rgb = h => { let c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); const l = c[0] * .3 + c[1] * .59 + c[2] * .11; if (l < 78) { const k = (78 - l) / (255 - l); c = c.map(v => v + (255 - v) * k); } return c; };

/* sizes are in cells. The sprite's foot is at (bx, H - 1) */
export function measure(f) { const R = 15 + f.s * .27, stem = R + 9 + f.h * .92; return { R, stem }; }
export function raster(f, grow = 1) {
  const m = measure(f), open = Math.max(0, Math.min(1, (grow - .35) / .65)), R = Math.max(1.5, m.R * (.12 + .88 * (1 - (1 - open) ** 3))), up = Math.min(1, grow / .6), stem = Math.max(2, m.stem * (1 - (1 - up) ** 2));
  const lean = f.b / 100 * stem * .42, pad = 3, leafL = (7 + f.e * .19) * Math.min(1, grow * 1.4), half = Math.ceil(Math.max(R + Math.abs(lean), leafL + Math.abs(lean) + 4)) + pad, w = half * 2 + 1, h = Math.ceil(stem + R) + pad + 1, bx = half, hx = bx + lean, hy = R + pad;
  const on = new Uint8Array(w * h), col = new Uint8Array(w * h * 3), cs = f.c.map(rgb), put = (x, y, c, a = 1) => { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= w || y >= h) return; const i = y * w + x; on[i] = a || 2; if (a) { col[i * 3] = c[0]; col[i * 3 + 1] = c[1]; col[i * 3 + 2] = c[2]; } };
  /* one petal-shaped field: how far out a point is, 1 at the edge */
  const gauge = (x, y, p, wide) => { const X = x / wide, Y = y - .5, d = Math.hypot(X, Y); if (d < 1e-4) return 0; let t = Math.atan2(X, Y) / TAU * A; if (t < 0) t += A; const i = t | 0, k = t - i; return d / ((p[i % A] * (1 - k) + p[(i + 1) % A] * k) / 100 * .8); };
  /* stem */
  const at = u => [bx + lean * u * u, h - 1 - (h - 1 - hy) * u], n = Math.ceil(stem * 1.5); for (let i = 0; i <= n; i++) { const [x, y] = at(i / n); put(Math.round(x), Math.round(y), cs[3]); if (by(Math.round(x), Math.round(y)) < .45) put(Math.round(x) + 1, Math.round(y), cs[3]); }
  /* leaves: the pointed shape, tipped away from the stem */
  for (let q = 0; q < f.v; q++) {
    const u = .12 + .6 * (q + .5) / f.v; if (u > grow * 1.3) continue; const [sx, sy] = at(u), sd = q % 2 ? 1 : -1, an = sd * (.95 + (q * .37 % .3)), L = leafL * (1 - u * .35), ca = Math.cos(an), sa = Math.sin(an), P = SHAPES.point, box = Math.ceil(L) + 1; let g0 = null;
    for (let y = -box; y <= 2; y++) for (let x = -box; x <= box; x++) { const gx = (X, Y) => { const lx = X * ca + Y * sa, ly = X * sa - Y * ca; return gauge(lx / L, ly / L, P, 1.15); }, g = gx(x, y); if (g > 1) continue; const e = gx(x + 1, y) > 1 || gx(x, y + 1) > 1 || gx(x - 1, y) > 1, mid = Math.abs(x * ca + y * sa) < .55; if (e || mid && by(x + 8, y + 64) < .7 || by(x + 64, y + 64) < .12) put(sx + x, sy + y, cs[3]); else if (on[(sy + y | 0) * w + (sx + x | 0)] !== 1) put(sx + x, sy + y, cs[3], 0); }
  }
  /* head */
  const S = Math.ceil(R) + 1, X0 = Math.round(hx), Y0 = Math.round(hy), D = 2 * S + 2, id = new Int16Array(D * D).fill(-1), lv = new Uint8Array(D * D), gg = new Float32Array(D * D), rr = new Float32Array(D * D), step = TAU / f.n;
  for (let y = 0; y < D; y++) for (let x = 0; x < D; x++) {
    const dx = x - S, dy = S - y, r = Math.hypot(dx, dy), i = y * D + x; if (r > R + 1) continue; let a = Math.atan2(dx, dy);
    for (let j = f.l - 1; j >= 0; j--) {
      const L = R * (1 - .21 * j), rot = j * step * .5, tw = f.t / 100 * 1.1 * (r / L); if (r > L * 1.02) continue; const b = a - rot - tw, k0 = Math.round(b / step); let best = 1, bk = -1;
      for (let o = -2; o <= 2; o++) { const da = b - (k0 + o) * step, lx = Math.sin(da) * r / L, ly = Math.cos(da) * r / L; if (ly < -.12) continue; const g = gauge(lx, ly, f.p, f.w / 100); if (g < best) { best = g; bk = ((k0 + o) % f.n + f.n) % f.n; } }
      if (bk >= 0) { id[i] = j * 32 + bk; lv[i] = Math.min(15, best * f.k | 0); gg[i] = best; rr[i] = r / L; break; }
    }
  }
  const cz = R * (.07 + .33 * f.z / 100), cc = cs[2];
  for (let y = 0; y < D - 1; y++) for (let x = 0; x < D - 1; x++) {
    const i = y * D + x, X = X0 + x - S, Y = Y0 + y - S, b = by(X, Y), dx = x - S, dy = y - S, r = Math.hypot(dx, dy), t = Math.atan2(dy, dx);
    if (f.m !== 4) {
      let q = -1; if (f.m === 0) q = r < cz ? 1 : r < cz + 1.4 ? 0 : -1; else if (f.m === 1) q = r < cz ? (r / Math.max(1.6, cz / 3) % 1 < .55 ? 1 : 0) : r < cz + 1.2 ? 0 : -1;
      else if (f.m === 2) { if (r < cz + 1.5) { q = 0; const N = Math.min(60, 5 + cz * cz * .16 | 0); for (let s = 0; s < N; s++) { const sr = cz * Math.sqrt((s + .5) / N), st = s * 2.39996; if (Math.hypot(dx - sr * Math.cos(st), dy - sr * Math.sin(st)) < .8) { q = 1; break; } } } }
      else { const sr = cz * (1.15 + .55 * Math.cos(t * 8)); q = r < sr ? 1 : r < sr + 1.3 ? 0 : -1; }
      if (q >= 0) { put(X, Y, cc, q); continue; }
    }
    if (id[i] < 0) { if (id[i + 1] >= 0 || id[i + D] >= 0) { const j = id[i + 1] >= 0 ? i + 1 : i + D; if (f.f !== 2) put(X, Y, rr[j] > b * .9 + .1 ? cs[1] : cs[0]); } continue; }
    const edge = id[i] !== id[i + 1] || id[i] !== id[i + D], line = !edge && (lv[i] !== lv[i + 1] || lv[i] !== lv[i + D]), c = rr[i] ** 1.4 > b ? cs[1] : cs[0], outer = id[i + 1] < 0 || id[i + D] < 0; let v;
    if (f.f === 0) v = edge ? 1 : line ? b < .66 : b < .1 * (1 - gg[i]); else if (f.f === 1) v = edge ? 1 : b < .12 + .72 * (f.k > 1 ? (gg[i] * f.k % 1) * .55 + gg[i] * .45 : gg[i]); else v = edge ? outer : line ? b < .25 : b < .97;
    put(X, Y, c, v ? 1 : 0);
  }
  /* light: a warm edge above, a cool one below */
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'), im = g.createImageData(w, h), d = im.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, o = i * 4; if (on[i] === 1) { d[o] = col[i * 3]; d[o + 1] = col[i * 3 + 1]; d[o + 2] = col[i * 3 + 2]; d[o + 3] = 255; continue; } const lo = y < h - 1 && on[i + w] === 1, hi = y > 0 && on[i - w] === 1, solid = on[i] === 2; if (solid) { d[o] = d[o + 1] = 13; d[o + 2] = 15; d[o + 3] = 245; } if (lo || hi) { const R1 = (lo ? 255 * .8 : 0) + (hi ? 95 * .85 : 0), G1 = (lo ? 138 * .8 : 0) + (hi ? 120 * .85 : 0), B1 = (lo ? 85 * .8 : 0) + (hi ? 255 * .85 : 0); const k = solid ? .6 : 1; d[o] = R1 * k; d[o + 1] = G1 * k; d[o + 2] = B1 * k; d[o + 3] = solid ? 255 : 150; } }
  g.putImageData(im, 0, 0);
  return { cv, w, h, bx, hx, hy, R };
}
