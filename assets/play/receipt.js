import { ticker } from './play.js';

/* Spread: the receipt, printing out of a slot. Pull it, tear it off, keep it. */
export default async (stage, kit) => {
  const im = await kit.img('play/receipt.webp'), IW = im.naturalWidth, IH = im.naturalHeight, cv = document.createElement('canvas'), c = cv.getContext('2d'); stage.appendChild(cv);
  let W = 0, H = 0, dpr = 1, pw = 0, L = 0, SX = 0, SY = 0, t = 0; const N = 46;
  let cur = null, torn = [], held = null, tick = 0;
  /* paper: a strip that bends along its length. l is how much of it is out */
  const fresh = () => ({ l: 0, goal: .2, bend: .5, bv: 0, lean: 0, lv: 0, from: Math.random() * 99, teeth: Array.from({ length: 27 }, () => Math.random()) });
  const size = () => { const w = W, h = H; W = stage.clientWidth; H = stage.clientHeight; dpr = Math.min(devicePixelRatio || 1, 2); cv.width = W * dpr; cv.height = H * dpr; SY = H * .93; L = H * .84; pw = L * IW / IH; if (pw > W * .7) { pw = W * .7; L = pw * IH / IW; } SX = W / 2; if (w) torn.forEach(p => { p.x *= W / w; p.y *= H / h; }); };
  /* points up the strip from its base, with the angle at each */
  const spine = (len, x, y, a0, bend) => { const o = [], ds = len / N; let a = a0; for (let i = 0; i <= N; i++) { o.push([x, y, a]); const u = i / N; a += bend * u * u * 3 / N; x += Math.sin(a) * ds; y -= Math.cos(a) * ds; } return o; };
  const PAINT = { g: c }, c2 = (g, fn) => { const keep = PAINT.g; PAINT.g = g; fn(); PAINT.g = keep; };
  const strip = (S, len, top0, p, shade) => {
    /* picture runs from top0 (its head) down; the head is the far end */
    const g_ = PAINT.g, ds = len / N, sc = IW / pw;
    for (let i = 0; i < N; i++) {
      const [x, y, a] = S[i], b = S[i + 1], d = b[2] - a, sy = top0 + (len - (i + 1) * ds) * sc, up = i < N - 1 ? Math.min(sy / sc, 1.2 + Math.abs(d) * pw * .6) : 0; g_.save(); g_.translate(x, y); g_.rotate((a + b[2]) / 2); g_.drawImage(im, 0, Math.max(0, sy - up * sc), IW, (ds + up) * sc + 1, -pw / 2, -ds - up, pw, ds + up + .6);
      const g = Math.max(-1, Math.min(1, (b[2] * .55 + d * 5) * shade)); g_.fillStyle = g > 0 ? `rgba(0,0,0,${g * .5})` : `rgba(255,255,255,${-g * .22})`; g_.fillRect(-pw / 2, -ds - up, pw, ds + up + .6); g_.restore();
    }
  };
  const teeth = (x, y, a, p, dir) => { const g_ = PAINT.g; g_.save(); g_.translate(x, y); g_.rotate(a); g_.globalCompositeOperation = 'destination-out'; g_.beginPath(); const n = 27, w = pw / n; g_.moveTo(-pw / 2 - 2, 9 * dir); for (let i = 0; i <= n; i++) { g_.lineTo(-pw / 2 + i * w, 0 + (i % 2 ? -5.5 : 1) * dir); } g_.lineTo(pw / 2 + 2, 9 * dir); g_.fill(); g_.restore(); };
  const layer = document.createElement('canvas'), lc = layer.getContext('2d');
  const xy = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const hit = (x, y) => {
    if (cur && Math.abs(x - SX) < pw / 2 + 14 && y < SY + 26 && y > SY - Math.max(cur.l * L, 60) - 24) return { a: cur };
    for (let i = torn.length - 1; i >= 0; i--) { const p = torn[i], dx = x - p.x, dy = y - p.y, u = dx * Math.cos(-p.r) - dy * Math.sin(-p.r), v = dx * Math.sin(-p.r) + dy * Math.cos(-p.r); if (Math.abs(u) < pw / 2 && Math.abs(v) < p.len / 2) return { p, dx, dy }; } return null;
  };
  kit.grab(cv, (x, y) => !!hit(x, y));
  const tear = (x, y) => {
    const len = cur.l * L; if (len < 40) return; const p = { len, x: SX + Math.sin(cur.lean) * len / 2, y: SY - len / 2, r: cur.lean, vx: 0, vy: 0, b: cur.bend * .4, bv: 0, top: 0, rest: (Math.random() - .5) * .5, down: false }; torn.push(p); if (torn.length > 5) torn.shift();
    kit.noise(.2, 3400, .5, .34, 'highpass'); kit.noise(.12, 900, .8, .16); held = held ? { p, dx: x - p.x, dy: y - p.y, x, y } : null; if (!held) { p.goto = [W * (.5 + (Math.random() < .5 ? -1 : 1) * (W < 700 ? .12 : .2 + Math.random() * .16)), H * (.46 + Math.random() * .1)]; } cur = null; setTimeout(() => { cur = fresh(); }, 650); kit.hint('Keep it. There’s another coming');
  };
  cv.addEventListener('pointerdown', e => { const [x, y] = xy(e), h = hit(x, y); if (!h) return; kit.audio(); cv.setPointerCapture(e.pointerId); held = { ...h, x, y, y0: y, x0: x, g0: h.a?.l }; if (h.p) { torn = torn.filter(q => q !== h.p).concat(h.p); h.p.goto = null; } cv.style.cursor = 'grabbing'; });
  cv.addEventListener('pointermove', e => {
    const [x, y] = xy(e); if (!held) { cv.style.cursor = hit(x, y) ? 'grab' : ''; return; } held.x = x; held.y = y;
    if (held.a) { const want = held.g0 + (held.y0 - y) / L; if (want > cur.goal) { if ((tick += want - cur.goal) > .012) { tick = 0; kit.noise(.022, 2100, 3, .05); } cur.goal = Math.min(1, want); } const over = Math.max(0, want - 1), sideP = Math.abs(x - held.x0) / pw; cur.pull = (x - held.x0) / L; if (cur.l > .3) kit.hint(cur.l < .98 ? 'Keep pulling' : 'Now tear it off'); if (over > .09 || sideP > .42 && cur.l > .12) tear(x, y); }
  });
  const up = () => { if (!held) return; if (held.a && cur) { if (Math.abs(held.y - held.y0) + Math.abs(held.x - held.x0) < 5) print(); cur.pull = 0; } if (held?.p) { held.p.rest = held.p.r * .5 + (Math.random() - .5) * .2; } held = null; cv.style.cursor = ''; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  const print = () => { if (cur) { cur.auto = true; kit.hint('Printing'); } };
  kit.button('Print it', print); kit.button('Tear it off', () => { kit.audio(); if (cur && cur.l > .12) tear(SX, SY - cur.l * L * .6); else print(); }); kit.hint('Pull it out'); cur = fresh();
  const step = dt => {
    t += dt;
    if (cur) {
      if (cur.auto) { const was = cur.goal; cur.goal = Math.min(1, cur.goal + dt * .42 * ((t * 7 | 0) % 5 ? 1.2 : 0)); if ((tick += cur.goal - was) > .013) { tick = 0; kit.noise(.022, 1900 + Math.random() * 500, 4, .045); } if (cur.goal >= 1 && cur.auto) { cur.auto = false; kit.hint('Now tear it off'); } }
      const was = cur.l; cur.l += (cur.goal - cur.l) * Math.min(1, dt * (cur.l < .19 && !held ? 3 : 14)); const br = kit.reduce ? 0 : Math.sin(t * 1.1 + cur.from) * .06, bt = .12 + cur.l * .28 + br - (cur.pull || 0) * .6; cur.bv += ((bt - cur.bend) * 60 - cur.bv * 6 + (cur.l - was) * -40) * dt; cur.bend += cur.bv * dt; cur.lv += (((cur.pull || 0) * .8 - cur.lean) * 70 - cur.lv * 8) * dt; cur.lean += cur.lv * dt;
    }
    for (const p of torn) {
      if (held?.p === p) { const nx = held.x - held.dx, ny = held.y - held.dy, k = Math.min(1, dt * 22); p.vx = (nx - p.x) * k / Math.max(dt, .004); p.x += (nx - p.x) * k; p.y += (ny - p.y) * k; p.bv += ((-p.vx * .0009) * 60 - p.b * 34 - p.bv * 5) * dt; p.r += (Math.max(-.5, Math.min(.5, p.vx * .0006)) - p.r) * Math.min(1, dt * 5); }
      else { if (p.goto) { p.x += (p.goto[0] - p.x) * Math.min(1, dt * 3.4); p.y += (p.goto[1] - p.y) * Math.min(1, dt * 3.4); } p.bv += (-p.b * 30 - p.bv * 6) * dt; p.r += (p.rest - p.r) * Math.min(1, dt * 4); }
      p.b = Math.max(-1.1, Math.min(1.1, p.b + p.bv * dt));
    }
  };
  const draw = () => {
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
    const all = torn.filter(p => held?.p !== p), piece = p => {
      const S0 = spine(p.len, 0, 0, 0, p.b), m = S0[N >> 1], ca = Math.cos(p.r), sa = Math.sin(p.r), x = p.x - (m[0] * ca - m[1] * sa), y = p.y - (m[0] * sa + m[1] * ca), S = spine(p.len, x, y, p.r, p.b), up = held?.p === p;
      if (layer.width !== cv.width || layer.height !== cv.height) { layer.width = cv.width; layer.height = cv.height; } const C = c; lc.setTransform(dpr, 0, 0, dpr, 0, 0); lc.clearRect(0, 0, W, H); c2(lc, () => { strip(S, p.len, 0, p, .8); teeth(S[0][0], S[0][1], S[0][2], p, 1); });
      C.save(); C.setTransform(1, 0, 0, 1, 0, 0); C.shadowColor = 'rgba(0,0,0,.6)'; C.shadowBlur = (up ? 46 : 18) * dpr; C.shadowOffsetY = (up ? 30 : 8) * dpr; C.drawImage(layer, 0, 0); C.restore();
    };
    all.forEach(piece);
    if (cur) { const len = Math.max(1, cur.l * L), S = spine(len, SX, SY + 6, cur.lean, cur.bend); strip(S, len, 0, cur, 1); }
    /* the slot */
    const sw = pw * 1.34, sh = 34, g = c.createLinearGradient(0, SY, 0, SY + sh); g.addColorStop(0, '#26262a'); g.addColorStop(1, '#101013'); c.fillStyle = '#000'; c.beginPath(); c.roundRect(SX - pw / 2 - 9, SY - 3, pw + 18, 8, 4); c.fill(); c.save(); c.shadowColor = 'rgba(0,0,0,.8)'; c.shadowBlur = 24; c.fillStyle = g; c.beginPath(); c.roundRect(SX - sw / 2, SY + 2, sw, H, 16); c.fill(); c.restore(); c.lineWidth = 1; const e = c.createLinearGradient(SX - sw / 2, 0, SX + sw / 2, 0); e.addColorStop(0, 'rgba(255,138,85,0)'); e.addColorStop(.3, 'rgba(255,138,85,.8)'); e.addColorStop(.5, '#fff'); e.addColorStop(.7, 'rgba(95,120,255,.8)'); e.addColorStop(1, 'rgba(95,120,255,0)'); c.strokeStyle = e; c.beginPath(); c.moveTo(SX - sw / 2 + 14, SY + 2.5); c.lineTo(SX + sw / 2 - 14, SY + 2.5); c.stroke();
    c.fillStyle = cur?.auto ? '#ff3b30' : 'rgba(255,59,48,.35)'; c.beginPath(); c.arc(SX + sw / 2 - 18, SY + 20, 3, 0, 7); c.fill();
    if (held?.p) piece(held.p);
  };
  new ResizeObserver(() => { size(); draw(); }).observe(stage); size();
  return { run: ticker(dt => { step(dt); draw(); }) };
};
