import { ticker } from './play.js';

/* Locate: the team badge on its lanyard. Swing it, spin it, put a name on it. */
export default async (stage, kit) => {
  const [front, back, clip, strap] = await Promise.all(['loc-card', 'loc-back', 'loc-clip', 'loc-strap'].map(n => kit.img(`play/${n}.webp`))), IW = front.naturalWidth, IH = front.naturalHeight, SX = 353, SY = 326, NR = 11;
  const cv = document.createElement('canvas'), c = cv.getContext('2d'); stage.appendChild(cv); let W = 0, H = 0, dpr = 1, S = 1, LEN = 1, p = [], phi = 0, om = 0, held = null, t = 0, name = '', flip = 0;
  const face = document.createElement('canvas'); face.width = IW; face.height = IH; const f = face.getContext('2d');
  const letter = async () => { f.clearRect(0, 0, IW, IH); f.drawImage(front, 0, 0); if (!name) return; f.globalCompositeOperation = 'source-atop'; f.fillStyle = '#ff5055'; f.fillRect(0, 922, IW, IH); f.globalCompositeOperation = 'source-over'; const s = name.toLocaleUpperCase(), font = z => `500 ${z}px "Instrument Sans","Plex Arabic",sans-serif`; let z = 142; f.letterSpacing = '-3px'; f.font = font(z); const w = f.measureText(s).width; if (w > IW - 56) z *= (IW - 56) / w; f.font = font(z); f.fillStyle = '#fff'; f.textBaseline = 'middle'; f.strokeStyle = '#fff'; f.lineWidth = z * .026; f.lineJoin = 'round'; f.textAlign = w > IW * .62 ? 'center' : 'left'; for (const k of ['strokeText', 'fillText']) f[k](s, w > IW * .62 ? IW / 2 : 26, 1038); };
  document.fonts?.load('500 40px "Instrument Sans"'); await letter();
  const size = () => { const w = W; W = stage.clientWidth; H = stage.clientHeight; dpr = Math.min(2, devicePixelRatio || 1); cv.width = W * dpr; cv.height = H * dpr; S = Math.min(H * .66 / IH, W * .62 / IW); LEN = Math.max(60, H * .94 - (IH + SY) * S); if (!w || Math.abs(w - W) > 1) p = Array.from({ length: NR + 2 }, (_, i) => { const y = i <= NR ? -20 + (LEN + 20) * i / NR : LEN + (IH * .8 + SY) * S, x = W / 2 + (i > NR ? 120 : i * 5); return { x, y, px: x, py: y }; }); draw(); };
  const pose = () => { const a = p[NR], b = p[NR + 1]; return { x: a.x, y: a.y, a: Math.atan2(b.y - a.y, b.x - a.x) - Math.PI / 2 }; };
  const local = (x, y) => { const q = pose(), dx = x - q.x, dy = y - q.y, k = Math.cos(-q.a), s = Math.sin(-q.a); return [dx * k - dy * s, dx * s + dy * k]; };
  const hit = (x, y) => { const [u, v] = local(x, y), hw = Math.max(34, IW * S / 2 * Math.abs(Math.cos(phi))); return v > 0 && v < (IH + SY) * S + 8 && Math.abs(u) < (v < SY * S ? 40 : hw + 8) ? { u, v: Math.min(1, v / ((IH * .8 + SY) * S)) } : null; }, xy = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  kit.grab(cv, (x, y) => !!hit(x, y));
  cv.addEventListener('pointerdown', e => { const [x, y] = xy(e), h = hit(x, y); if (!h) return; kit.audio(); cv.setPointerCapture(e.pointerId); held = { ...h, x, y, mv: 0, vx: 0 }; cv.style.cursor = 'grabbing'; kit.noise(.05, 2600, 1.4, .08); });
  cv.addEventListener('pointermove', e => { const [x, y] = xy(e); if (!held) { cv.style.cursor = hit(x, y) ? 'grab' : ''; return; } held.mv += Math.abs(x - held.x) + Math.abs(y - held.y); held.vx = held.vx * .7 + (x - held.x) * .3; held.x = x; held.y = y; });
  const turn = d => { om += d * 9.2; kit.swish(.2, 500, 1100, .8, .13); kit.tone(2400, .05, .03, 'triangle', 1900, .03); };
  const up = () => { if (!held) return; if (held.mv < 6) turn(held.u < 0 ? -1 : 1); else om += held.vx * .4; held = null; cv.style.cursor = ''; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  const inp = document.createElement('input'); inp.type = 'text'; inp.maxLength = 16; inp.placeholder = 'Your name'; inp.className = 'pn m glass'; inp.setAttribute('aria-label', 'Name on the badge'); inp.autocomplete = 'off'; inp.spellcheck = false; inp.dir = 'auto'; document.querySelector('.pacts').appendChild(inp);
  inp.addEventListener('input', () => { name = inp.value.trim(); letter(); if (Math.cos(phi) < 0) { flip = Math.round(phi / Math.PI) * Math.PI + Math.PI; } p[NR + 1].px -= 1.4; kit.hint(name ? 'Welcome to the team' : 'Swing it, or tap to turn it'); });
  kit.button('Turn it over', () => { kit.audio(); turn(1); });
  if (window.doomExport) kit.button('Save it', () => { const o = document.createElement('canvas'); o.width = 1080; o.height = 1350; const g = o.getContext('2d'); g.fillStyle = '#fdc75c'; g.fillRect(0, 0, 1080, 1350); g.translate(540, 0); g.rotate(-.05); const k = .86; g.fillStyle = g.createPattern(strap, 'repeat'); g.fillRect(-75 * k, -40, 150 * k, 180); g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 50; g.shadowOffsetY = 26; g.drawImage(face, -SX * k, 120 + SY * k, IW * k, IH * k); g.shadowColor = 'transparent'; g.drawImage(clip, -104 * k, 120, clip.naturalWidth * k, clip.naturalHeight * k); window.doomExport(o, 'doom-locate-badge'); });
  kit.hint('Swing it, or tap to turn it');
  const step = dt => {
    t += dt; const sub = 3, h = dt / sub, CL = (IH * .8 + SY) * S, seg = (LEN + 20) / NR;
    for (let s = 0; s < sub; s++) {
      p.forEach((q, k) => { const d = k > NR ? .9972 : .99, vx = (q.x - q.px) * d, vy = (q.y - q.py) * d; q.px = q.x; q.py = q.y; q.x += vx + (kit.reduce ? 0 : Math.sin(t * .7) * 14 * h * h); q.y += vy + 2500 * h * h; });
      if (held) { const a = p[NR], b = p[NR + 1], v = held.v, dx = (held.x - held.u * Math.cos(pose().a) - a.x - (b.x - a.x) * v) * .4, dy = (held.y - a.y - (b.y - a.y) * v) * .4, w = (1 - v) ** 2 + v * v; a.x += dx * (1 - v) / w; a.y += dy * (1 - v) / w; b.x += dx * v / w; b.y += dy * v / w; }
      for (let it = 0; it < 26; it++) { p[0].x = W / 2; p[0].y = -20; for (let k = 0; k <= NR; k++) { const a = p[k], b = p[k + 1], L = k < NR ? seg : CL, dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1; if (k < NR && d < L) continue; const wa = k ? 1 : 0, wb = k + 1 === NR ? .16 : k === NR ? .6 : 1, m = (d - L) / d / (wa + wb); a.x += dx * m * wa; a.y += dy * m * wa; b.x -= dx * m * wb; b.y -= dy * m * wb; } }
    }
    if (flip) { phi += (flip - phi) * Math.min(1, dt * 7); om = 0; if (Math.abs(flip - phi) < .02) { phi = flip; flip = 0; } } else { const rest = -Math.sin(phi * 2) * (Math.abs(om) < 3 ? 14 : 3); om += rest * dt; om *= Math.exp(-(Math.abs(om) < 3 ? 2.6 : .9) * dt); phi += om * dt; }
  };
  const ribbon = () => { const w = 150 * S * .98; for (let k = 0; k < NR; k++) { const a = p[k], b = p[k + 1], d = Math.hypot(b.x - a.x, b.y - a.y), an = Math.atan2(b.y - a.y, b.x - a.x) - Math.PI / 2; c.save(); c.translate(a.x, a.y); c.rotate(an); c.drawImage(strap, -w / 2, -1, w, d + 3); c.fillStyle = `rgba(0,0,0,${Math.min(.5, .12 + Math.abs(an) * .3)})`; c.fillRect(-w / 2, -1, w, d + 3); const G = c.createLinearGradient(-w / 2, 0, w / 2, 0); G.addColorStop(0, 'rgba(0,0,0,.35)'); G.addColorStop(.12, 'rgba(0,0,0,0)'); G.addColorStop(.88, 'rgba(0,0,0,0)'); G.addColorStop(1, 'rgba(0,0,0,.35)'); c.fillStyle = G; c.fillRect(-w / 2, -1, w, d + 3); c.restore(); } };
  const draw = () => {
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H); if (!p.length) return; ribbon(); const q = pose(), co = Math.cos(phi), fr = co >= 0, sx = Math.max(.014, Math.abs(co)); c.save(); c.translate(q.x, q.y); c.rotate(q.a);
    c.save(); c.scale(sx, 1); c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 40 * dpr; c.shadowOffsetY = 20 * dpr; c.imageSmoothingQuality = 'high'; const X = fr ? -SX * S : -(IW - SX) * S; c.drawImage(fr ? face : back, X, SY * S, IW * S, IH * S); c.shadowColor = 'transparent';
    /* a band of light slides across the plastic as it turns */
    const g = c.createLinearGradient(X, SY * S, X + IW * S, (SY + IH * .5) * S), m = .5 + Math.sin(phi * 2 + q.a * 4) * .6, st = v => Math.max(0, Math.min(1, v)); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(st(m - .16), 'rgba(255,255,255,0)'); g.addColorStop(st(m), 'rgba(255,255,255,.26)'); g.addColorStop(st(m + .16), 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.beginPath(); c.roundRect(X, SY * S, IW * S, IH * S, 27 * S); c.roundRect(-SX * S + (fr ? 258 : 706 - 448 - (706 - 2 * SX)) * S, (SY + 80) * S, 190 * S, 58 * S, 29 * S); c.fillStyle = g; c.fill('evenodd'); c.fillStyle = `rgba(0,0,0,${(1 - sx) * .5})`; c.fill('evenodd'); c.restore();
    if (sx < .16) { c.fillStyle = `rgba(225,225,228,${1 - sx / .16})`; c.fillRect(-2, SY * S + 6, 4, IH * S - 12); }
    c.save(); c.scale((fr ? 1 : -1) * Math.max(.42, sx), 1); c.drawImage(clip, -104 * S, -4, clip.naturalWidth * S, clip.naturalHeight * S + 4); c.restore(); c.restore();
  };
  new ResizeObserver(size).observe(stage); size(); for (let i = 0; i < 40; i++) step(.016);
  return { run: ticker(dt => { step(dt); draw(); }) };
};
