import { ticker } from './play.js';

/* Burger Cult: a sheet of stickers. Peel one and it goes anywhere on the page. */
const KIND = [['bc-0', 1], ['bc-3', 1.12], ['bc-1', 1], ['bc-4', 1.06]];
export default async (stage, kit) => {
  kit.samples({ peel: ['peel-1', 'peel-2'], stick: ['stick'] });
  const ims = await Promise.all(KIND.map(([n]) => kit.img(`play/${n}.webp`))), backs = ims.map(im => { const b = document.createElement('canvas'); b.width = im.naturalWidth; b.height = im.naturalHeight; const g = b.getContext('2d'); g.drawImage(im, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#e9e4d8'; g.fillRect(0, 0, b.width, b.height); return b; });
  const sheet = document.createElement('div'); sheet.className = 'pl-s'; stage.appendChild(sheet); const layer = document.createElement('div'); layer.className = 'pl-l'; document.body.appendChild(layer);
  const dpr = Math.min(2, devicePixelRatio || 1); let slots = [], free = [], held = null, z = 1, moving = new Set(), lx = 0, ly = 0;
  const box = (i, d) => { const im = ims[i], k = d * KIND[i][1] / Math.max(im.naturalWidth, im.naturalHeight); return [im.naturalWidth * k, im.naturalHeight * k]; };
  /* a sticker is a canvas, so it can fold. k is how far it has peeled, a the direction it peels from */
  const make = (i, d) => { const cv = document.createElement('canvas'), [w, h] = box(i, d), P = 16; cv.width = (w + P * 2) * dpr; cv.height = (h + P * 2) * dpr; cv.style.width = w + P * 2 + 'px'; cv.style.height = h + P * 2 + 'px'; cv.className = 'pl-k'; const s = { i, d, w, h, P, cv, g: cv.getContext('2d'), k: 0, a: -.7, r: 0, sc: 1, up: 0, tk: 0, tu: 0, x: 0, y: 0 }; paint(s); cv._s = s; return s; };
  const paint = s => {
    const { g, w, h, P } = s, im = ims[s.i], X = -w / 2, Y = -h / 2; g.setTransform(dpr, 0, 0, dpr, (w / 2 + P) * dpr, (h / 2 + P) * dpr); g.clearRect(-w, -h, w * 2, h * 2); g.shadowColor = `rgba(0,0,0,${.28 + s.up * .2})`; g.shadowBlur = (3 + s.up * 11) * dpr; g.shadowOffsetY = (1 + s.up * 6) * dpr;
    if (s.k < .004) { g.drawImage(im, X, Y, w, h); g.shadowColor = 'transparent'; return; }
    const R = Math.hypot(w, h) / 2 * .82, u = R * (1 - 2 * s.k), B = 2 * R + 60, c = Math.cos(s.a), n = Math.sin(s.a);
    g.save(); g.rotate(s.a); g.beginPath(); g.rect(-B, -B, B + u, B * 2); g.rotate(-s.a); g.clip(); g.drawImage(im, X, Y, w, h); g.restore(); g.shadowColor = 'transparent';
    /* what has come up is folded back over the line, showing the paper side */
    g.save(); g.rotate(s.a); g.beginPath(); g.rect(-B, -B, B + u, B * 2); g.clip(); g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 9 * dpr; g.shadowOffsetX = -3 * dpr * c; g.transform(-1, 0, 0, 1, 2 * u, 0); g.beginPath(); g.rect(u, -B, B, B * 2); g.rotate(-s.a); g.clip(); g.drawImage(backs[s.i], X, Y, w, h); g.restore();
    g.save(); g.rotate(s.a); g.globalCompositeOperation = 'source-atop'; const G = g.createLinearGradient(u - R * .5, 0, u, 0); G.addColorStop(0, 'rgba(0,0,0,0)'); G.addColorStop(.72, 'rgba(255,255,255,.2)'); G.addColorStop(1, 'rgba(0,0,0,.34)'); g.fillStyle = G; g.fillRect(u - R * .5, -B, R * .5, B * 2); g.restore();
  };
  const place = s => { s.cv.style.transform = `translate(${s.x - s.w / 2 - s.P}px,${s.y - s.h / 2 - s.P}px) rotate(${s.r}rad) scale(${s.sc})`; };
  const size = () => { const W = stage.clientWidth, H = stage.clientHeight, cols = W < 640 ? 2 : 4, rows = W < 640 ? 3 : 2, d = Math.min(W * .9 / cols * .84, H * .88 / rows * .9); sheet.innerHTML = ''; slots = []; const w = Math.min(W * .94, cols * d * 1.3), h = Math.min(H * .94, rows * d * 1.16); sheet.style.width = w + 'px'; sheet.style.height = h + 'px'; for (let q = 0; q < cols * rows; q++) { const s = { i: (q + (q >= cols ? (cols === 4 ? 2 : 0) : 0)) % 4, d: d * .96, x: w * (q % cols + .5) / cols, y: h * ((q / cols | 0) + .5) / rows }; const o = document.createElement('i'); o.style.cssText = `left:${s.x}px;top:${s.y}px;width:${d * .8}px;height:${d * .8}px`; sheet.appendChild(o); slots.push(s); fill(s); } };
  const fill = s => { const k = make(s.i, s.d); k.x = s.x; k.y = s.y; k.r = ((slots.indexOf(s) * 37 + 11) % 9 - 4) * .035; k.slot = s; s.k = k; place(k); sheet.appendChild(k.cv); k.cv.animate?.([{ opacity: 0 }, { opacity: 1 }], 300); arm(k); };
  const wake = s => { moving.add(s); };
  const loose = s => { const r = sheet.getBoundingClientRect(), q = s.slot; s.x += r.left + scrollX; s.y += r.top + scrollY; s.slot = null; q.k = null; layer.appendChild(s.cv); free.push(s); setTimeout(() => { if (!q.k && slots.includes(q)) fill(q); }, 1400); if (free.length > 40) free.shift().cv.remove(); };
  const lift = (s, px, py) => { if (s.slot) loose(s); s.cv.style.zIndex = ++z; const dx = px - s.x, dy = py - s.y; s.a = Math.hypot(dx, dy) > 6 ? Math.atan2(dy, dx) - s.r : -.7; s.tk = .25; s.k = Math.max(s.k, .02); s.up = 0; s.tu = 1; s.peel = 1; wake(s); kit.play('peel', .7); };
  const slap = s => { s.tk = 0; s.tu = 0; s.peel = 0; wake(s); kit.play('stick', .7); };
  const arm = s => {
    s.cv.addEventListener('touchstart', e => e.preventDefault(), { passive: false });
    s.cv.addEventListener('pointerdown', e => { if (held) return; e.preventDefault(); kit.audio(); lift(s, e.pageX - (s.slot ? sheet.getBoundingClientRect().left + scrollX : 0), e.pageY - (s.slot ? sheet.getBoundingClientRect().top + scrollY : 0)); held = { s, id: e.pointerId, ox: s.x - e.pageX, oy: s.y - e.pageY, mv: 0, sx: e.clientX, sy: e.clientY }; lx = e.clientX; ly = e.clientY; document.documentElement.style.cursor = 'grabbing'; kit.hint('Stick it anywhere on the page'); });
  };
  addEventListener('pointermove', e => { if (!held || e.pointerId !== held.id) return; lx = e.clientX; ly = e.clientY; held.mv = Math.max(held.mv, Math.hypot(lx - held.sx, ly - held.sy)); });
  const up = e => { if (!held || e.pointerId !== held.id) return; const { s, mv } = held; held = null; document.documentElement.style.cursor = ''; if (mv < 5) s.tr = s.r + .26; slap(s); kit.hint(free.length < 2 ? 'Try one further down the page' : 'Peel them off again any time'); };
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
  const clamp = s => { const D = document.documentElement; s.x = Math.max(s.w * .3, Math.min(D.clientWidth - s.w * .3, s.x)); s.y = Math.max(70, Math.min(D.scrollHeight - s.h * .4, s.y)); };
  kit.button('Slap some for me', () => { kit.audio(); const w = document.documentElement.clientWidth; for (let q = 0; q < 5; q++) setTimeout(() => { const f = slots.filter(s => s.k), t = f[Math.random() * f.length | 0]; if (!t) return; const s = t.k; loose(s); s.cv.style.zIndex = ++z; s.k = .3; s.up = 1; s.sc = 1.25; const r = stage.getBoundingClientRect(); s.x = w * (.1 + .8 * ((q * .37 + Math.random() * .3) % 1)); s.y = r.top + scrollY + (Math.random() < .5 ? -.12 : 1.02) * r.height + (Math.random() - .3) * 130; s.r = (Math.random() - .5) * .9; clamp(s); slap(s); }, kit.reduce ? 0 : q * 170); kit.hint('Peel them off again any time'); });
  kit.button('Clear them', () => { free.forEach((s, i) => setTimeout(() => { s.cv.animate?.([{ opacity: 1 }, { opacity: 0 }], 200); setTimeout(() => s.cv.remove(), 180); }, i * 40)); if (free.length) { kit.play('peel', .7); kit.play('peel', .5, .14); } free = []; kit.hint('Peel one'); });
  new ResizeObserver(size).observe(stage); size(); kit.hint('Peel one');
  const step = dt => {
    if (held) { const s = held.s, m = innerHeight, b = 90; if (ly > m - b) scrollBy(0, (ly - m + b) * 9 * dt); else if (ly < b + 40 && scrollY > 0) scrollBy(0, (ly - b - 40) * 7 * dt); const x = lx + scrollX + held.ox, y = ly + scrollY + held.oy, k = Math.min(1, dt * 24), vx = (x - s.x) * k; s.x += vx; s.y += (y - s.y) * k; s.r += (Math.max(-.3, Math.min(.3, vx * .012)) - s.r * .02) * Math.min(1, dt * 5); clamp(s); wake(s); }
    for (const s of moving) { const f = kit.reduce ? 1 : Math.min(1, dt * (s.peel ? 9 : 17)); s.k += (s.tk - s.k) * f; s.up += (s.tu - s.up) * f; s.sc += (1 + s.up * .07 - s.sc) * f; if (s.tr !== undefined) { s.r += (s.tr - s.r) * f; if (Math.abs(s.tr - s.r) < .004) s.tr = undefined; } paint(s); place(s); if (held?.s !== s && Math.abs(s.k - s.tk) < .003 && Math.abs(s.up - s.tu) < .01 && s.tr === undefined) { s.k = s.tk; s.up = s.tu; s.sc = 1; paint(s); place(s); moving.delete(s); } }
  };
  /* stickers live all over the page, so this keeps going when the sheet is off screen */
  let id = 0, last = 0; const tick = t => { const dt = Math.min(.04, (t - (last || t - 16)) / 1000); last = t; if (held || moving.size) step(dt); id = requestAnimationFrame(tick); }; id = requestAnimationFrame(tick);
  return { run() {} };
};
