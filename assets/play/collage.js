import { ticker } from './play.js';

/* Red Bull Off The Roof: the collage, cut back into its pieces */
const P = [{"n": "lights", "x": 0.0, "y": 0.0, "w": 17.412, "h": 62.315, "c": [[0.0, 0.0], [99.9, 0.0], [99.9, 9.4], [72.2, 9.0], [66.0, 86.4], [0.0, 99.9]]}, {"n": "stage", "x": 0.0, "y": 53.836, "w": 17.051, "h": 46.164, "c": [[0.0, 18.2], [67.4, 0.1], [67.1, 3.4], [99.7, 4.9], [100.0, 99.8], [0.0, 99.8]]}, {"n": "receipt", "x": 18.086, "y": 0.0, "w": 12.217, "h": 52.086, "c": [[0.1, 0.0], [91.8, 0.0], [100.0, 92.7], [95.5, 99.4], [59.7, 99.9], [58.2, 13.4], [0.9, 12.1]]}, {"n": "crowd", "x": 17.027, "y": 51.682, "w": 12.819, "h": 48.318, "c": [[0.2, 9.1], [65.1, 10.3], [65.1, 0.8], [99.3, 0.2], [99.8, 99.8], [0.2, 99.8]]}, {"n": "hoodie", "x": 29.341, "y": 0.0, "w": 9.812, "h": 91.655, "c": [[0.1, 0.0], [76.5, 0.0], [76.5, 10.1], [100.0, 14.0], [92.8, 78.3], [90.3, 100.0], [4.9, 95.4], [9.8, 52.7]]}, {"n": "van", "x": 36.845, "y": 0.0, "w": 21.429, "h": 77.793, "c": [[0.0, 0.0], [99.9, 0.0], [99.4, 20.1], [95.7, 100.0], [7.5, 92.3], [10.8, 16.5], [0.0, 11.9]]}, {"n": "cans", "x": 38.095, "y": 71.871, "w": 17.076, "h": 28.129, "c": [[1.8, 0.1], [98.1, 20.0], [99.9, 99.6], [0.0, 99.6]]}, {"n": "vader", "x": 54.834, "y": 69.583, "w": 4.329, "h": 30.417, "c": [[0.4, 27.0], [58.1, 27.0], [62.7, 0.3], [99.7, 99.6], [7.3, 99.6]]}, {"n": "singer", "x": 57.48, "y": 7.672, "w": 12.578, "h": 92.328, "c": [[5.5, 8.4], [80.9, 0.0], [90.0, 50.0], [99.9, 99.9], [13.3, 99.9], [0.2, 67.5]]}, {"n": "can2", "x": 67.484, "y": 0.0, "w": 5.147, "h": 52.355, "c": [[0.3, 0.0], [92.6, 0.0], [73.2, 62.8], [99.9, 65.5], [99.9, 99.4], [24.6, 99.9], [3.2, 14.7]]}, {"n": "wide", "x": 68.783, "y": 24.361, "w": 17.629, "h": 75.639, "c": [[21.8, 13.1], [73.8, 22.5], [75.7, 0.2], [99.9, 1.1], [99.9, 99.9], [7.2, 99.9], [0.1, 37.0], [21.8, 36.6]]}, {"n": "guitar", "x": 82.107, "y": 0.0, "w": 17.893, "h": 83.445, "c": [[2.2, 0.0], [100.0, 0.0], [100.0, 99.9], [24.0, 95.2], [24.0, 30.2], [0.1, 29.3]]}, {"n": "cans3", "x": 86.388, "y": 79.408, "w": 13.612, "h": 20.592, "c": [[0.1, 0.3], [100.0, 19.3], [100.0, 99.5], [0.1, 99.5]]}, {"n": "barcode", "x": 58.153, "y": 0.0, "w": 9.476, "h": 15.478, "c": [[1.0, 0.0], [98.6, 0.0], [100.0, 49.7], [0.2, 99.4]]}, {"n": "paisley", "x": 71.236, "y": 0.0, "w": 11.279, "h": 41.454, "c": [[8.5, 0.0], [99.9, 0.0], [93.7, 99.9], [0.1, 79.3]]}, {"n": "hug", "x": 11.448, "y": 5.518, "w": 13.949, "h": 51.144, "c": [[8.1, 0.2], [98.6, 2.9], [99.8, 100.0], [0.0, 97.3]]}, {"n": "torn", "x": 29.822, "y": 86.945, "w": 9.187, "h": 13.055, "c": [[0.0, 0.6], [26.4, 15.6], [67.2, 36.0], [99.9, 32.7], [95.8, 57.4], [75.4, 73.5], [73.2, 99.2], [0.0, 99.2]]}, {"n": "tape", "x": 37.422, "y": 8.345, "w": 4.137, "h": 17.9, "c": [[0.1, 37.0], [79.2, 0.3], [99.8, 65.1], [17.6, 99.5]]}, {"n": "sticker", "x": 28.547, "y": 46.703, "w": 3.511, "h": 14.401, "c": [[7.2, 0.2], [99.8, 39.0], [85.5, 99.3], [0.1, 60.4]]}];
const RATIO = 7560 / 1350;
export default async (stage, kit) => {
  const layer = document.createElement('div'); layer.className = 'cl'; stage.appendChild(layer);
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('class', 'cl-map'); svg.setAttribute('aria-hidden', 'true'); layer.appendChild(svg);
  const st = P.find(p => p.n === 'sticker'); Object.assign(st, { x: 28.357, y: 46.28, w: 3.571, h: 14.222, c: null });
  let W = 0, H = 0, SW = 0, SH = 0, ox = 0, oy = 0, K = 1.6, z = P.length, held = null, whole = true;
  const ps = await Promise.all(P.map(async (p, i) => {
    const im = await kit.img(`play/rb-${p.n}.webp`); im.alt = ''; im.draggable = false; const d = document.createElement('div'); d.className = 'cl-p'; d.style.zIndex = i + 1; if (p.c) im.style.clipPath = `polygon(${p.c.map(([a, b]) => a + '% ' + b + '%').join()})`;
    d.appendChild(im); layer.appendChild(d); return { p, d, im, x: 0, y: 0, r: 0, s: 1, vx: 0, vy: 0, vr: 0, home: true, tx: 0, ty: 0, tr: 0, ts: 1, free: false };
  }));
  const home = q => { q.home = true; q.free = false; q.tx = ox + (q.p.x + q.p.w / 2) / 100 * SW; q.ty = oy + (q.p.y + q.p.h / 2) / 100 * SH; q.tr = 0; q.ts = 1; };
  const size = first => {
    const w = stage.clientWidth, h = stage.clientHeight, kx = W ? w / W : 1, ky = H ? h / H : 1; W = w; H = h; SW = W * .95; SH = SW / RATIO; ox = (W - SW) / 2; oy = (H - SH) / 2; K = Math.min(3.4, Math.max(1.5, H * (W < 700 ? .4 : .56) / SH));
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.innerHTML = ps.map(({ p }) => p.c ? `<polygon points="${p.c.map(([a, b]) => `${ox + (p.x + p.w * a / 100) / 100 * SW},${oy + (p.y + p.h * b / 100) / 100 * SH}`).join(' ')}"/>` : '').join('');
    ps.forEach(q => { const B = q.B = big(q); q.d.style.width = q.p.w / 100 * SW * B + 'px'; q.d.style.height = q.p.h / 100 * SH * B + 'px'; q.d.style.margin = `${-q.p.h / 200 * SH * B}px 0 0 ${-q.p.w / 200 * SW * B}px`; if (q.home) { home(q); if (first !== false) { q.x = q.tx; q.y = q.ty; } } else { q.x *= kx; q.tx *= kx; q.y *= ky; q.ty *= ky; q.ts = q.s = big(q); } });
  };
  function big(q) { return K * (q.p.w < 5 ? 1.35 : 1) * Math.min(1, W * .8 / (q.p.w / 100 * SW * K)); }
  const lift = q => { q.d.style.zIndex = ++z; q.home = false; whole = false; q.ts = big(q); svg.classList.add('on'); };
  const scatter = () => {
    const c = W < 700 ? 3 : 6, n = ps.length, rows = Math.ceil(n / c), cells = [...ps.keys()].sort(() => Math.random() - .5);
    ps.forEach((q, i) => { const k = cells[i]; setTimeout(() => { lift(q); q.free = false; q.tx = W * ((k % c + .5) / c * .92 + .04) + (Math.random() - .5) * W * .06; q.ty = H * (((k / c | 0) + .5) / rows * .84 + .08) + (Math.random() - .5) * H * .08; q.tr = (Math.random() - .5) * 26; }, kit.reduce ? 0 : i * 28); });
    kit.hint('Move them around, or throw them');
  };
  const gather = () => { ps.forEach((q, i) => setTimeout(() => { home(q); q.d.style.zIndex = i + 1; }, kit.reduce ? 0 : i * 26)); z = n0; whole = true; svg.classList.remove('on'); kit.hint('Grab a piece'); };
  const n0 = ps.length;
  const loc = e => { const r = stage.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  ps.forEach(q => {
    q.im.addEventListener('touchstart', e => e.preventDefault(), { passive: false });
    q.im.addEventListener('pointerdown', e => {
      e.preventDefault(); q.im.setPointerCapture(e.pointerId); const [x, y] = loc(e), was = q.s; lift(q); const g = q.ts / was; held = { q, dx: (q.x - x) * Math.min(g, 1.7), dy: (q.y - y) * Math.min(g, 1.7), px: x, py: y, t: performance.now(), mv: 0 };
      q.free = false; q.tx = x + held.dx; q.ty = y + held.dy; q.tr = 0; q.d.classList.add('up'); kit.noise(.06, 1800, .6, .05); kit.hint('Drop it anywhere');
    });
    q.im.addEventListener('pointermove', e => { if (held?.q !== q) return; const [x, y] = loc(e), t = performance.now(), dt = Math.max(8, t - held.t) / 1000; held.vx = (held.vx || 0) * .6 + (x - held.px) / dt * .4; held.vy = (held.vy || 0) * .6 + (y - held.py) / dt * .4; held.mv += Math.abs(x - held.px) + Math.abs(y - held.py); held.px = x; held.py = y; held.t = t; q.tx = x + held.dx; q.ty = y + held.dy; });
    const up = () => {
      if (held?.q !== q) return; const h = held; held = null; q.d.classList.remove('up'); kit.noise(.05, 700, .7, .06);
      const hx = ox + (q.p.x + q.p.w / 2) / 100 * SW, hy = oy + (q.p.y + q.p.h / 2) / 100 * SH;
      if (h.mv > 12 && Math.hypot(q.tx - hx, q.ty - hy) < Math.max(26, SH * .16)) { home(q); if (ps.every(a => a.home)) { whole = true; svg.classList.remove('on'); kit.hint('All back together'); } else kit.hint('Back in its place'); return; }
      if (performance.now() - h.t < 90 && !kit.reduce) { q.vx = Math.max(-2600, Math.min(2600, h.vx || 0)); q.vy = Math.max(-2600, Math.min(2600, h.vy || 0)); q.vr = q.vx * .05; q.free = true; }
    };
    q.im.addEventListener('pointerup', up); q.im.addEventListener('pointercancel', up);
  });
  kit.button('Scatter', scatter); kit.button('Put it back', gather); kit.hint('Grab a piece');
  size(); new ResizeObserver(() => size(false)).observe(stage);
  if (W < 700) scatter();
  const run = ticker(dt => {
    for (const q of ps) {
      if (q.free) {
        q.x += q.vx * dt; q.y += q.vy * dt; q.r += q.vr * dt; const f = Math.exp(-3.2 * dt); q.vx *= f; q.vy *= f; q.vr *= f; if (q.x < 0 || q.x > W) { q.vx *= -.55; q.vr *= -1; q.x = Math.max(0, Math.min(W, q.x)); } if (q.y < 0 || q.y > H) { q.vy *= -.55; q.y = Math.max(0, Math.min(H, q.y)); }
        q.tx = q.x; q.ty = q.y; q.tr = q.r; if (Math.hypot(q.vx, q.vy) < 6) q.free = false;
      } else {
        const k = kit.reduce ? 1 : Math.min(1, dt * (held?.q === q ? 24 : 9)), nx = q.x + (q.tx - q.x) * k, ny = q.y + (q.ty - q.y) * k, sw = held?.q === q && !kit.reduce ? Math.max(-14, Math.min(14, (nx - q.x) / Math.max(dt, .004) * .012)) : 0; q.x = nx; q.y = ny; q.r += (q.tr + sw - q.r) * Math.min(1, dt * 9);
      }
      q.s += (q.ts - q.s) * (kit.reduce ? 1 : Math.min(1, dt * 11));
      const T = `translate3d(${q.x.toFixed(2)}px,${q.y.toFixed(2)}px,0) rotate(${q.r.toFixed(2)}deg) scale(${(q.s / q.B).toFixed(4)})`; if (T !== q.T) q.d.style.transform = q.T = T;
    }
  });
  return { run };
};
