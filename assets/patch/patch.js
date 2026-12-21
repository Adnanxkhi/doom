import { raster, clean, random, outline, SHAPES, COLOURS } from './flower.js';
import { open } from './store.js';

const root = document.getElementById('patch');
if (root) start();
async function start() {
  const $ = s => root.querySelector(s), cv = $('.gd-c'), g = cv.getContext('2d'), tip = $('.gd-tip'), count = $('.gd-n'), msg = $('.gd-msg'), dlg = document.getElementById('grow'), C = 2;
  const R = matchMedia('(prefers-reduced-motion: reduce)').matches, own = JSON.parse(root.querySelector('script').textContent), mine = new Set((() => { try { return JSON.parse(localStorage.getItem('doom-mine') || '[]'); } catch (e) { return []; } })());
  let W = 1, H = 1, world = 1, cam = 0, vel = 0, t = 0, all = [], store = null, vis = false, hover = null, drag = null, mx = -1e4, my = -1e4;
  const say = (s, ms) => { msg.textContent = s; clearTimeout(say.t); if (ms) say.t = setTimeout(() => msg.textContent = '', ms); };

  /* the first flowers are the projects, one each */
  const rnd = s => { let a = s * 9301 + 49297; return () => ((a = (a * 9301 + 49297) % 233280) / 233280); }, names = Object.keys(SHAPES);
  const first = own.map((p, i) => { const q = rnd(+p.n + 7); q(); return { id: 'p' + i, own: p, x: (i + .5) / own.length + (q() - .5) * .03, d: q(), at: 0, f: clean({ p: SHAPES[names[i % names.length]], n: Math.max(4, Math.min(18, p.p + 1)), l: 1 + (q() * 3 | 0), s: 25 + q() * 60, w: 70 + q() * 60, k: 3 + q() * 4, f: 0, c: ['#ffffff', '#ffffff', '#ffffff', '#ffffff'], m: q() * 4 | 0, z: 20 + q() * 50, h: 15 + q() * 75, b: (q() - .5) * 90, v: q() * 4 | 0, e: 30 + q() * 50 }) }; });
  const dress = v => ({ ...v, ph: Math.random() * 6.28, sp: null, lean: 0, born: null });
  const layout = () => { world = Math.max(W, Math.round(all.length * (W < 260 ? 26 : 34))); cam = Math.max(0, Math.min(world - W, cam)); all.sort((a, b) => a.d - b.d); };
  const size = () => { const r = cv.getBoundingClientRect(); if (!r.width) return; const mid = world > 1 ? (cam + W / 2) / world : .5; W = Math.ceil(r.width / C); H = Math.ceil(r.height / C); cv.width = W; cv.height = H; layout(); cam = Math.max(0, Math.min(world - W, mid * world - W / 2)); draw(); };
  const sprite = v => { if (v.born !== null) { const k = R ? 1 : Math.min(1, (t - v.born) / 2.2), q = Math.round(k * 22); if (q !== v.q) { v.q = q; v.sp = raster(v.f, q / 22); } if (k >= 1) v.born = null; } return v.sp ||= raster(v.f); };
  const place = v => [Math.round(v.x * (world - 60) + 30 - cam), Math.round(H - 7 - (1 - v.d) * Math.min(34, H * .13))];

  const grass = document.createElement('canvas'); let gw = 0;
  const draw = () => {
    g.clearRect(0, 0, W, H); if (gw !== world + H) { gw = world + H; const w = Math.min(world, 4096); grass.width = w; grass.height = 46; const q = grass.getContext('2d'), r = rnd(5); for (let i = 0; i < w * .5; i++) { const y = r() * 38, h = 2 + r() * 5, x = r() * w; q.fillStyle = `rgba(255,255,255,${.05 + (y / 38) * .2})`; for (let k = 0; k < h; k++) if ((x + k * 3 + y | 0) % 3) q.fillRect(x + (r() < .3 ? 1 : 0) | 0, 8 + y - k | 0, 1, 1); } }
    for (let x = -(Math.round(cam) % grass.width); x < W; x += grass.width) g.drawImage(grass, x, H - 46);
    for (const v of all) {
      const [x, y] = place(v); if (x < -90 || x > W + 90) continue; const s = sprite(v), top = y - s.h; g.globalAlpha = v === hover ? 1 : .5 + v.d * .5;
      const sway = R ? 0 : Math.sin(t * .9 + v.ph + x * .012) * 1.5 + Math.sin(t * 2.3 + v.ph) * .5, amp = sway + v.lean, bands = Math.min(s.h, 14), headH = Math.min(s.h, Math.ceil(s.hy + s.R));
      const X = x - s.bx, hd = Math.round(amp); g.drawImage(s.cv, 0, 0, s.w, headH, X + hd, top, s.w, headH);
      for (let b = 0, y0 = headH; y0 < s.h; b++) { const bh = Math.max(1, Math.min(4, s.h - y0)), u = 1 - (y0 - headH + bh / 2) / Math.max(1, s.h - headH); g.drawImage(s.cv, 0, y0, s.w, bh, X + Math.round(amp * u * u), top + y0, s.w, bh); y0 += bh; }
      v.hx = X + hd + s.hx; v.hy = top + s.hy; v.hr = s.R;
    }
    g.globalAlpha = 1;
  };
  let last = 0;
  const loop = now => {
    requestAnimationFrame(loop); if (!vis || document.hidden || now - last < 40) return; const dt = Math.min(.1, (now - last) / 1000); last = now; t += dt;
    if (!drag) { cam += vel * dt; vel *= Math.exp(-3 * dt); cam = Math.max(0, Math.min(world - W, cam)); }
    for (const v of all) { const dx = (v.hx || 0) - mx, dy = (v.hy || 0) - my, d = Math.hypot(dx, dy), to = d < 60 && v !== hover ? Math.sign(dx || 1) * (60 - d) * .16 : 0; v.lean += (to - v.lean) * Math.min(1, dt * 6); }
    draw(); if (hover && !drag) spot();
  };
  const spot = () => { tip.style.transform = `translate(${Math.max(70, Math.min(W * C - 70, hover.hx * C))}px,${Math.max(30, (hover.hy - hover.hr) * C - 12)}px)`; };
  const under = (x, y) => { let b = null; for (const v of all) if (v.hr && Math.hypot(v.hx - x, v.hy - y) < v.hr * .85) b = v; return b; };
  const show = v => { if (v === hover) return; hover = v; tip.classList.toggle('on', !!v); cv.style.cursor = v ? 'pointer' : 'grab'; if (!v) return; const d = v.own ? v.own.t : (mine.has(v.id) ? 'Yours, ' : 'A visitor, ') + new Date(v.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); tip.querySelector('b').textContent = d; tip.querySelector('span').textContent = v.own ? 'Open the project' : 'Grow one like it'; spot(); };
  const xy = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / C, (e.clientY - r.top) / C]; };
  cv.addEventListener('pointerdown', e => { const [x] = xy(e); drag = { x, c: cam, mv: 0, id: e.pointerId, lx: x, lt: performance.now() }; vel = 0; });
  cv.addEventListener('pointermove', e => { const [x, y] = xy(e); mx = x; my = y; if (drag) { drag.mv = Math.max(drag.mv, Math.abs(x - drag.x)); if (drag.mv > 3) { if (!cv.hasPointerCapture(drag.id)) cv.setPointerCapture(drag.id); show(null); cam = Math.max(0, Math.min(world - W, drag.c - (x - drag.x))); const n = performance.now(); vel = vel * .6 - (x - drag.lx) / Math.max(8, n - drag.lt) * 1000 * .4; drag.lx = x; drag.lt = n; } } else if (e.pointerType !== 'touch') show(under(x, y)); });
  const up = e => { if (!drag) return; const [x, y] = xy(e), tap = drag.mv < 4 && e.type === 'pointerup'; if (performance.now() - drag.lt > 120) vel = 0; drag = null; if (!tap) return; const v = under(x, y); if (e.pointerType === 'touch' && v && hover !== v) return show(v); if (!v) return show(null); if (v.own) location.href = `work/${v.own.s}.html`; else edit(v.f); };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('pointerleave', () => { mx = my = -1e4; if (!drag) show(null); });
  cv.addEventListener('wheel', e => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) { e.preventDefault(); cam = Math.max(0, Math.min(world - W, cam + e.deltaX / C)); } }, { passive: false });
  cv.addEventListener('keydown', e => { const k = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (k) { e.preventDefault(); vel = k * 260; } });
  const label = () => { count.textContent = `(${all.length})`; };
  all = first.map(dress); label(); new ResizeObserver(size).observe(cv); size(); cam = 0;
  new IntersectionObserver(es => { vis = es[es.length - 1].isIntersecting; if (vis) wake(); }, { rootMargin: '300px' }).observe(cv); requestAnimationFrame(loop);
  let woke = null; const wake = () => woke ||= (async () => {
    try { store = await open(root.dataset); const got = (await store.list()).filter(Boolean); const known = new Set(all.map(v => v.id)); all.push(...got.filter(v => !known.has(v.id)).map(dress)); layout(); label(); }
    catch (e) { console.warn('garden', e); say('Other people’s flowers couldn’t load just now'); }
  })();

  /* ---- growing one ---- */
  const q = s => dlg.querySelector(s), pv = q('.gr-c'), pg = pv.getContext('2d'), pad = q('.gr-pad'), pc = pad.getContext('2d'); let f = random(true), ps = null, pts = null, prev = 0, raf = 0, shape = '', saving = false;
  const RANGES = [['n', 'Petals', 3, 24], ['l', 'Layers', 1, 4], ['s', 'Size', 0, 100], ['w', 'Width', 20, 180], ['t', 'Twist', -100, 100], ['k', 'Lines', 1, 9], ['z', 'Centre size', 0, 100], ['h', 'Height', 0, 100], ['b', 'Lean', -100, 100], ['v', 'Leaves', 0, 6], ['e', 'Leaf size', 0, 100]];
  const fld = ([k, n, a, b]) => `<div class="fld"><label class="lbl m" for="gr-${k}"><span>${n}</span></label><input type="range" id="gr-${k}" data-k="${k}" min="${a}" max="${b}" step="1"></div>`, chips = (k, n, o) => `<div class="fld"><span class="lbl m">${n}</span><div class="chips" data-c="${k}" role="group" aria-label="${n}">${o.map(([v, s]) => `<button type="button" data-v="${v}">${s}</button>`).join('')}</div></div>`, by = k => fld(RANGES.find(r => r[0] === k));
  const TABS = {
    petal: `<div class="gr-two"><div>${chips('p', 'Shape', [['round', 'Round'], ['point', 'Pointed'], ['heart', 'Heart'], ['tulip', 'Tulip'], ['needle', 'Needle'], ['frill', 'Frilled'], ['spoon', 'Spoon']])}</div><div class="gr-draw"></div></div>` + ['n', 'l', 's', 'w', 't'].map(by).join(''),
    fill: chips('f', 'Fill', [[0, 'Lines'], [1, 'Dots'], [2, 'Solid']]) + by('k') + chips('m', 'Centre', [[0, 'Disc'], [1, 'Rings'], [2, 'Seeds'], [3, 'Star'], [4, 'None']]) + by('z'),
    stem: ['h', 'b', 'v', 'e'].map(by).join(''),
    colour: ['Petal', 'Petal tip', 'Centre', 'Stem'].map((n, i) => `<div class="fld"><span class="lbl m">${n}</span><div class="sw" data-col="${i}" role="group" aria-label="${n} colour">${COLOURS.map(c => `<button type="button" data-v="${c}" style="--c:${c}" aria-label="${c}"></button>`).join('')}<label class="any" title="Any colour"><input type="color" aria-label="${n}: any colour"></label></div></div>`).join(''),
  };
  for (const k in TABS) q(`[data-tab=${k}]`).innerHTML = TABS[k]; q('.gr-draw').append(q('.gr-padbox')); q('.gr-padbox').hidden = false;
  const sync = () => {
    dlg.querySelectorAll('[data-k]').forEach(i => { i.value = f[i.dataset.k]; i.style.setProperty('--v', (i.value - i.min) / (i.max - i.min)); }); shape = Object.keys(SHAPES).find(k => SHAPES[k].join() === f.p.join()) || '';
    dlg.querySelectorAll('[data-c]').forEach(c => c.querySelectorAll('button').forEach(b => { const on = (c.dataset.c === 'p' ? shape : String(f[c.dataset.c])) === b.dataset.v; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }));
    dlg.querySelectorAll('[data-col]').forEach(c => { const v = f.c[c.dataset.col]; let hit = false; c.querySelectorAll('button').forEach(b => { const on = b.dataset.v === v; hit ||= on; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); const a = c.querySelector('.any'); a.classList.toggle('on', !hit); a.querySelector('input').value = v; a.style.setProperty('--c', hit ? 'transparent' : v); }); redraw(); drawPad();
  };
  const redraw = () => { ps = raster(f); };
  const paint = now => {
    raf = dlg.open ? requestAnimationFrame(paint) : 0; if (now - prev < 40) return; prev = now; const r = pv.getBoundingClientRect(); if (!r.width || !ps) return; const Z = Math.max(2, Math.floor(Math.min(r.height / 172, r.width / 104))), w = Math.ceil(r.width / Z), h = Math.ceil(r.height / Z); if (pv.width !== w || pv.height !== h) { pv.width = w; pv.height = h; } pg.clearRect(0, 0, w, h);
    const s = ps, x = Math.round(w / 2 - s.bx - (s.hx - s.bx) / 2), top = Math.round(h - 4 - s.h - Math.max(0, (h - s.h) / 2 - 6)), a = R ? 0 : Math.sin(now / 1000 * 1.1) * 1.6, hh = Math.min(s.h, Math.ceil(s.hy + s.R)); pg.drawImage(s.cv, 0, 0, s.w, hh, x + Math.round(a), top, s.w, hh); for (let y = hh; y < s.h; y += 3) { const b = Math.min(3, s.h - y), u = 1 - (y - hh) / Math.max(1, s.h - hh); pg.drawImage(s.cv, 0, y, s.w, b, x + Math.round(a * u * u), top + y, s.w, b); }
  };
  /* the pad: one petal, base at the bottom, drawn by hand */
  const PW = 150, PH = 168, sc = 138, toPad = ([x, y]) => [PW / 2 + x * sc, PH - 14 - y * sc], from = (x, y) => [(x - PW / 2) / sc, (PH - 14 - y) / sc];
  const drawPad = () => {
    const d = Math.min(3, devicePixelRatio || 1); if (pad.width !== PW * d || pad.height !== PH * d) { pad.width = PW * d; pad.height = PH * d; } pc.setTransform(d, 0, 0, d, 0, 0); pc.clearRect(0, 0, PW, PH); pc.strokeStyle = 'rgba(255,255,255,.14)'; pc.setLineDash([2, 4]); pc.beginPath(); pc.moveTo(PW / 2, 8); pc.lineTo(PW / 2, PH - 14); pc.stroke(); pc.setLineDash([]);
    if (pts) { pc.strokeStyle = '#fff'; pc.lineWidth = 1.6; pc.beginPath(); pts.forEach((p, i) => { const [x, y] = toPad(p); i ? pc.lineTo(x, y) : pc.moveTo(x, y); }); pc.stroke(); }
    else for (const [o, c] of [[-1, 'rgba(255,138,85,.9)'], [1, 'rgba(95,120,255,.9)'], [0, '#fff']]) { pc.strokeStyle = c; pc.lineWidth = 1.4; pc.beginPath(); for (let i = 0; i <= 96; i++) { const t = i / 96 * f.p.length, a = t | 0, k = t - a, r = (f.p[a % 24] * (1 - k) + f.p[(a + 1) % 24] * k) / 100 * .8, an = t / 24 * Math.PI * 2, [x, y] = toPad([Math.sin(an) * r, .5 + Math.cos(an) * r]); i ? pc.lineTo(x, y + o) : pc.moveTo(x, y + o); } pc.stroke(); }
    pc.lineWidth = 1; pc.fillStyle = '#fff'; pc.beginPath(); pc.arc(PW / 2, PH - 14, 2.5, 0, 7); pc.fill();
  };
  const pxy = e => { const r = pad.getBoundingClientRect(); return from((e.clientX - r.left) / r.width * PW, (e.clientY - r.top) / r.height * PH); };
  pad.addEventListener('pointerdown', e => { e.preventDefault(); pad.setPointerCapture(e.pointerId); pts = [pxy(e)]; drawPad(); }); pad.addEventListener('pointermove', e => { if (!pts) return; const p = pxy(e), l = pts[pts.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) > .012 && pts.length < 600) { pts.push(p); drawPad(); } });
  const done = () => { if (!pts) return; const p = pts; pts = null; const xs = p.map(a => a[0]), ys = p.map(a => a[1]); if (p.length > 6 && Math.max(...ys) - Math.min(...ys) > .12 && Math.max(...xs) - Math.min(...xs) > .03) { f.p = outline([[0, 0], ...p, ...(Math.hypot(p[p.length - 1][0], p[p.length - 1][1]) > .12 ? [[0, 0]] : [])]); f = clean(f); } sync(); };
  pad.addEventListener('pointerup', done); pad.addEventListener('pointercancel', done);
  dlg.addEventListener('input', e => { const i = e.target; if (i.dataset.k) { f[i.dataset.k] = +i.value; i.style.setProperty('--v', (i.value - i.min) / (i.max - i.min)); redraw(); } else if (i.type === 'color') { f.c[i.closest('[data-col]').dataset.col] = i.value; sync(); } });
  dlg.addEventListener('click', e => {
    const b = e.target.closest('button'); if (e.target === dlg) return dlg.close(); if (!b) return; const c = b.closest('[data-c]'), s = b.closest('[data-col]');
    if (c) { if (c.dataset.c === 'p') f.p = SHAPES[b.dataset.v].slice(); else f[c.dataset.c] = +b.dataset.v; sync(); } else if (s) { f.c[s.dataset.col] = b.dataset.v; sync(); }
    else if (b.dataset.t) tab(b.dataset.t); else if (b.dataset.do === 'close') dlg.close(); else if (b.dataset.do === 'random') { f = random(); sync(); } else if (b.dataset.do === 'plant') plant();
  });
  const tab = k => { dlg.querySelectorAll('[data-t]').forEach(b => { const on = b.dataset.t === k; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); }); dlg.querySelectorAll('[data-tab]').forEach(d => d.hidden = d.dataset.tab !== k); };
  const err = q('.gr-err'), go = q('[data-do=plant]');
  function edit(from) { f = clean(from ? { ...from, c: [...from.c], p: [...from.p] } : random(true)); err.textContent = ''; tab('petal'); dlg.showModal(); sync(); if (!raf) raf = requestAnimationFrame(paint); wake(); }
  dlg.addEventListener('close', () => { raf = 0; });
  $('.gd-add').addEventListener('click', () => edit());
  /* the emptiest patch of ground in view */
  const room = () => { let best = [-1, .5, .5]; for (let i = 0; i < 40; i++) { const px = cam + 40 + Math.random() * Math.max(1, W - 80), d = .35 + Math.random() * .65, x = Math.max(0, Math.min(1, (px - 30) / (world - 60))), s = Math.min(...all.map(v => Math.hypot(v.x * (world - 60) + 30 - px, (v.d - d) * 40))); if (s > best[0]) best = [s, x, d]; } return best; };
  async function plant() {
    if (saving) return; saving = true; go.disabled = true; go.textContent = 'Planting'; err.textContent = ''; const [, x, d] = room(), v = { f: clean(f), x: +x.toFixed(4), d: +d.toFixed(3) };
    try {
      await woke; if (!store) throw new Error('closed'); const r = await store.plant(v), n = dress(r); mine.add(r.id); try { localStorage.setItem('doom-mine', JSON.stringify([...mine].slice(-60))); } catch (e) {}
      const c = x * (world - 60) + 30; all.push(n); layout(); label(); cam = Math.max(0, Math.min(world - W, x * (world - 60) + 30 - W / 2)); dlg.close(); cv.scrollIntoView({ block: 'center', behavior: R ? 'auto' : 'smooth' }); n.born = t + .35; n.sp = null; n.q = -1; say(store.shared ? 'Planted. It’s here for everyone now' : 'Planted. Only you can see it on this version', 6000);
    } catch (e) { err.textContent = e.busy ? 'That’s plenty for now. Come back in an hour.' : 'It couldn’t be planted. Check your connection and try again.'; }
    saving = false; go.disabled = false; go.textContent = 'Plant it';
  }
}
