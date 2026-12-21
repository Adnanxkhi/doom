import { ticker } from './play.js';

/* Concrete Chilli: swing tags hung on a line. Each is a rope with a stiff
   card on the end that can turn on its string. */
export default async (stage, kit) => {
  const [A, B] = await Promise.all([kit.img('play/tag-a.webp'), kit.img('play/tag-b.webp')]), AR = A.naturalHeight / A.naturalWidth, HOLE = [.505, .078];
  const cv = document.createElement('canvas'), c = cv.getContext('2d'); stage.appendChild(cv); let W = 0, H = 0, dpr = 1, LY = 0, tags = [], held = null, tw = 0, th = 0, t = 0;
  const NR = 9;
  const make = (i, n, fromTop) => {
    const x = W * (n === 1 ? .5 : (i + .5) / n * .9 + .05), len = H * [.13, .22, .1, .25, .16][i % 5], g = { i, x, len, flip: i % 2, phi: 0, om: 0, cut: false, life: 1, p: [] };
    for (let k = 0; k <= NR; k++) g.p.push({ x: x + (fromTop ? 0 : k * 2), y: LY + (fromTop ? -H * .7 * (1 - k / NR) - 40 : len * k / NR) }); const h = g.p[NR]; g.p.push({ x: h.x + (Math.random() - .5) * 60, y: h.y + th * .84 }); g.p.forEach(q => { q.px = q.x; q.py = q.y; }); return g;
  };
  const hang = () => { const n = W < 520 ? 2 : W < 900 ? 3 : 5; tags = Array.from({ length: n }, (_, i) => make(i, n, false)); };
  const size = () => { const n = stage.clientWidth !== W; W = stage.clientWidth; H = stage.clientHeight; dpr = Math.min(devicePixelRatio || 1, 2); cv.width = W * dpr; cv.height = H * dpr; LY = H * .06; tw = Math.min(H * .27, W * (W < 520 ? .36 : W < 900 ? .25 : .155)); th = tw * AR; if (n) hang(); draw(); };
  const frame = g => { const h = g.p[NR], b = g.p[NR + 1]; return { x: h.x, y: h.y, a: Math.atan2(b.y - h.y, b.x - h.x) - Math.PI / 2 }; };
  const local = (g, x, y) => { const f = frame(g), dx = x - f.x, dy = y - f.y, ca = Math.cos(-f.a), sa = Math.sin(-f.a); return [dx * ca - dy * sa, dx * sa + dy * ca + th * HOLE[1]]; };
  const pick = (x, y) => { for (let i = tags.length - 1; i >= 0; i--) { const g = tags[i]; if (g.cut) continue; const [u, v] = local(g, x, y); if (v > -6 && v < th + 6 && Math.abs(u) < Math.max(24, tw / 2 * Math.abs(Math.cos(g.phi)) + 4)) return { g, v: Math.max(0, Math.min(1, (v / th - HOLE[1]) / .84)), u }; } return null; };
  const xy = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  kit.grab(cv, (x, y) => !!pick(x, y));
  cv.addEventListener('pointerdown', e => { const [x, y] = xy(e), h = pick(x, y); if (!h) return; cv.setPointerCapture(e.pointerId); held = { ...h, x, y, sx: x, mv: 0, vx: 0 }; cv.style.cursor = 'grabbing'; kit.audio(); });
  cv.addEventListener('pointermove', e => {
    const [x, y] = xy(e); if (!held) { cv.style.cursor = pick(x, y) ? 'grab' : ''; const h = !kit.reduce && pick(x, y); if (h && e.pointerType === 'mouse') { h.g.om += e.movementX * .012; h.g.p[NR + 1].px -= e.movementX * .06; } return; }
    held.mv += Math.abs(x - held.x) + Math.abs(y - held.y); held.vx = held.vx * .7 + (x - held.x) * .3; held.x = x; held.y = y;
  });
  const up = () => { if (!held) return; if (held.mv < 6) { held.g.om += (held.u < 0 ? -1 : 1) * 13; kit.hint('Now pull one hard'); } else held.g.om += held.vx * .55; held = null; cv.style.cursor = ''; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  kit.button('Spin them', () => tags.forEach((g, i) => setTimeout(() => { g.om += 15 + Math.random() * 8; g.p[NR + 1].px -= 5; }, i * 90)));
  kit.hint('Tap a tag to spin it, or pull it');
  const snap = g => { g.cut = true; g.life = 1.5; g.om += (Math.random() - .5) * 16; kit.noise(.08, 2400, .8, .28); kit.noise(.2, 300, .7, .12); held = null; cv.style.cursor = ''; kit.hint('There are more'); };
  const step = dt => {
    t += dt; const sub = 3, h = dt / sub, TL = th * .84;
    for (let s = 0; s < sub; s++) for (const g of tags) {
      const N = g.p.length, seg = g.len / NR;
      g.p.forEach((q, k) => { const vx = (q.x - q.px) * (k > NR ? .9985 : .994), vy = (q.y - q.py) * (k > NR ? .9985 : .994); q.px = q.x; q.py = q.y; q.x += vx + (kit.reduce ? 0 : Math.sin(t * .8 + g.i * 1.7) * 9 * h * h); q.y += vy + 2300 * h * h; });
      if (held?.g === g) { const a = g.p[NR], b = g.p[NR + 1], v = held.v, cx = a.x + (b.x - a.x) * v, cy = a.y + (b.y - a.y) * v, dx = (held.x - cx) * .5, dy = (held.y - cy) * .5, wt = (1 - v) ** 2 + v * v; a.x += dx * (1 - v) / wt; a.y += dy * (1 - v) / wt; b.x += dx * v / wt; b.y += dy * v / wt; }
      for (let it = 0; it < 14; it++) {
        g.p[0].x = g.x; g.p[0].y = LY;
        for (let k = 0; k < N - 1; k++) { if (g.cut && k === g.at) continue; const a = g.p[k], b = g.p[k + 1], L = k < NR ? seg : TL, dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, wa = k === 0 ? 0 : 1, wb = k + 1 === NR ? .12 : k + 1 > NR ? .55 : 1; if (k < NR && d < L) continue; const f = (d - L) / d / (wa + wb); a.x += dx * f * wa; a.y += dy * f * wa; b.x -= dx * f * wb; b.y -= dy * f * wb; }
      }
      if (!g.cut) { const e = g.p[NR], far = Math.hypot(e.x - g.x, e.y - LY); if (far > g.len * 1.28 + 46 && held?.g === g) { g.at = 2; snap(g); } }
    }
    for (let i = 0; i < tags.length; i++) for (let j = i + 1; j < tags.length; j++) { const a = tags[i], b = tags[j]; if (a.cut || b.cut) continue; for (const k of [NR, NR + 1]) { const p = a.p[k], q = b.p[k], dx = q.x - p.x, m = tw * .8; if (Math.abs(dx) < m && Math.abs(p.y - q.y) < th * .6) { const f = (m - Math.abs(dx)) * .06 * Math.sign(dx || 1); p.x -= f; q.x += f; } } }
    tags = tags.map(g => { g.om += -Math.sin(g.phi) * 5.5 * dt; if (Math.abs(g.om) < 2.6) g.om += -Math.sin(g.phi) * 9 * dt; g.om *= Math.exp(-.75 * dt); g.phi += g.om * dt; if (g.cut) { g.life -= dt; if (g.life < 0) { const n = make(g.i, tags.length, true); return n; } } return g; });
  };
  const twine = (pts, a = 1) => {
    const path = o => { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x + o, y) : c.moveTo(x + o, y)); }; c.globalAlpha = a; c.lineCap = c.lineJoin = 'round'; const w = Math.max(2.4, tw * .024);
    path(1); c.strokeStyle = '#3f2f17'; c.lineWidth = w * 1.35; c.stroke(); path(0); c.strokeStyle = '#a9834a'; c.lineWidth = w; c.stroke(); c.setLineDash([w * .9, w * 1.1]); path(-w * .14); c.strokeStyle = '#ecd6a0'; c.lineWidth = w * .55; c.stroke(); c.setLineDash([]); c.globalAlpha = 1;
  };
  const card = g => {
    const f = frame(g), co = Math.cos(g.phi), front = co >= 0, im = front !== !!g.flip ? A : B, sx = Math.max(.012, Math.abs(co)), hx = tw * HOLE[0], hy = th * HOLE[1];
    c.save(); c.translate(f.x, f.y); c.rotate(f.a); c.save(); c.scale(sx, 1); c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = 26 * dpr; c.shadowOffsetY = 14 * dpr; c.drawImage(im, -hx, -hy, tw, th); c.restore();
    /* light from the line above, and the turn of the card */
    c.save(); c.scale(sx, 1); c.beginPath(); c.roundRect(-hx, -hy, tw, th, tw * .022); c.moveTo(tw * .071, 0); c.arc(0, 0, tw * .071, 0, Math.PI * 2, true); const k = Math.sin(g.phi) * (front ? 1 : -1), G = c.createLinearGradient(-hx, 0, tw - hx, 0); G.addColorStop(0, `rgba(0,0,0,${Math.max(0, .1 + k * .5)})`); G.addColorStop(1, `rgba(0,0,0,${Math.max(0, .1 - k * .5)})`); c.fillStyle = G; c.fill('evenodd'); const V = c.createLinearGradient(0, -hy, 0, th); V.addColorStop(0, 'rgba(8,8,10,0)'); V.addColorStop(1, 'rgba(8,8,10,.42)'); c.fillStyle = V; c.fill('evenodd'); c.restore();
    if (sx < .2) { c.fillStyle = `rgba(214,208,196,${1 - sx / .2})`; c.fillRect(-1.6, -hy + 2, 3.2, th - 4); }
    c.restore();
  };
  const draw = () => {
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
    c.globalCompositeOperation = 'lighter'; for (const [w, col] of [[26, 'rgba(255,255,255,.022)'], [9, 'rgba(255,255,255,.05)']]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(0, LY); c.lineTo(W, LY); c.stroke(); } c.lineWidth = 1.6; for (const [o, col] of [[-1.3, 'rgba(255,120,70,.85)'], [1.3, 'rgba(95,120,255,.85)'], [0, '#fff']]) { c.strokeStyle = col; c.beginPath(); c.moveTo(0, LY + o); c.lineTo(W, LY + o); c.stroke(); } c.globalCompositeOperation = 'source-over';
    for (const g of tags) {
      const a = g.cut ? Math.min(1, g.life * 2.4) : 1; c.globalAlpha = a; const pts = g.p.slice(0, NR + 1).map(q => [q.x, q.y]), w = tw * .05, loop = s => pts.map(([x, y], i) => { const k = i / NR, o = Math.sin(k * Math.PI) * w * s * (g.cut ? .4 : 1); return [x + o, y]; });
      if (g.cut) { twine(pts.slice(0, g.at + 1), a); } const cutp = L => g.cut ? L.slice(g.at + 1) : L; twine(cutp(loop(-1)), a); c.globalAlpha = a; card(g); const f = frame(g); twine([...cutp(loop(1)), [f.x + tw * .012, f.y + tw * .03]], a); c.globalAlpha = 1;
    }
  };
  new ResizeObserver(size).observe(stage); size(); for (let i = 0; i < 60; i++) step(.016);
  return { run: ticker(dt => { step(dt); draw(); }) };
};
