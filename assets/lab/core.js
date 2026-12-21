/* shared by every experiment, on the Lab page and in the live window at home */
/* a canvas that fills the stage. Experiments draw white on black into a
   scene; present() lays it on the page, either plain or as light: a
   white-hot core with warm and cool fringes and a soft bloom, like the ray
   across the site. */
export function canvas2d(stage) {
  const view = document.createElement('canvas');
  const vctx = view.getContext('2d');
  const scene = document.createElement('canvas');
  const ctx = scene.getContext('2d', { willReadFrequently: false });
  const warm = document.createElement('canvas'), cool = document.createElement('canvas');
  const wctx = warm.getContext('2d'), cctx = cool.getContext('2d');
  stage.appendChild(view);
  const s = { cv: view, scene, ctx, w: 0, h: 0, dpr: 1, onresize: null };
  const fit = () => {
    const r = stage.getBoundingClientRect();
    s.w = Math.max(1, r.width); s.h = Math.max(1, r.height);
    s.dpr = Math.max(1, Math.min(devicePixelRatio || 1, 2, Math.sqrt(4.2e6 / (s.w * s.h))));
    for (const c of [view, scene, warm, cool]) { c.width = Math.max(1, Math.round(r.width * s.dpr)); c.height = Math.max(1, Math.round(r.height * s.dpr)); }
    ctx.setTransform(s.dpr, 0, 0, s.dpr, 0, 0);
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, s.w, s.h);
    s.onresize && s.onresize();
  };
  const tint = (c, g, col) => {
    g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, c.width, c.height);
    g.drawImage(scene, 0, 0);
    g.globalCompositeOperation = 'multiply'; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height);
  };
  /* soft bloom: halve the scene a few times and lay the small copies back,
     which is quicker than a blur filter and works in every browser */
  const pyr = Array.from({ length: 5 }, () => { const c = document.createElement('canvas'); return [c, c.getContext('2d')]; });
  s.present = mode => {
    const W = view.width, H = view.height, o = 1.4 * s.dpr;
    vctx.globalCompositeOperation = 'source-over'; vctx.globalAlpha = 1;
    vctx.fillStyle = '#0D0D0F'; vctx.fillRect(0, 0, W, H);
    vctx.globalCompositeOperation = 'lighter';
    if (mode === 'light') {
      let src = scene, w = W, h = H;
      pyr.forEach(([c, g]) => {
        w = Math.max(1, w >> 1); h = Math.max(1, h >> 1);
        if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
        g.globalCompositeOperation = 'copy'; g.imageSmoothingQuality = 'high'; g.drawImage(src, 0, 0, w, h); src = c;
      });
      vctx.imageSmoothingEnabled = true; vctx.imageSmoothingQuality = 'high';
      vctx.globalAlpha = .34; vctx.drawImage(pyr[2][0], 0, 0, W, H);
      vctx.globalAlpha = .32; vctx.drawImage(pyr[3][0], 0, 0, W, H);
      vctx.globalAlpha = .34; vctx.drawImage(pyr[4][0], 0, 0, W, H);
      tint(warm, wctx, '#ff8a55'); vctx.globalAlpha = .95; vctx.drawImage(warm, 0, -o);
      tint(cool, cctx, '#5f78ff'); vctx.drawImage(cool, 0, o);
      vctx.globalAlpha = 1;
    }
    vctx.drawImage(scene, 0, 0);
    vctx.globalCompositeOperation = 'source-over';
  };
  s.ro = new ResizeObserver(fit); s.ro.observe(stage); fit();
  return s;
}
export const INK = { type: 'chips', id: 'ink', label: 'Ink', options: [['light', 'Light'], ['white', 'White']] };
export const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const pointer = el => {
  const p = { x: -9999, y: -9999, down: false, inside: false };
  const at = e => { const r = el.getBoundingClientRect(); p.x = e.clientX - r.left; p.y = e.clientY - r.top; };
  el.addEventListener('pointermove', e => { at(e); p.inside = true; });
  el.addEventListener('pointerdown', e => { at(e); p.down = true; p.inside = true; });
  addEventListener('pointerup', () => p.down = false);
  el.addEventListener('pointerleave', () => { p.inside = false; p.x = p.y = -9999; });
  return p;
};
export function loop(fn) {
  let id, on = true;
  const f = t => { if (!on) return; fn(t); id = requestAnimationFrame(f); };
  id = requestAnimationFrame(f);
  return () => { on = false; cancelAnimationFrame(id); };
}


export const REGISTRY = {
  'drape': () => import('./drape.js'),
  'culture': () => import('./culture.js'),
  'moth': () => import('./moth.js'),
  'strum': () => import('./strum.js'),
  'echo': () => import('./echo.js'),
  'ribbon': () => import('./ribbon.js'),
  'drift': () => import('./drift.js'),
  'sound': () => import('./sound.js'),
  'field': () => import('./field.js'),
  'line-type': () => import('./line-type.js'),
  'ascii': () => import('./ascii.js'),
  'gather': () => import('./gather.js'),
  'bloom': () => import('./bloom.js'),
};
export const defaults = ex => {
  const p = {};
  for (const c of ex.controls || []) if (c.type === 'chips') p[c.id] = c.options[0][0]; else if ('value' in c) p[c.id] = c.value;
  return p;
};
/* where the site's own images live, from any page */
export const IMG = new URL('../../img/', import.meta.url).href;

/* type in any experiment can be English or Pashto */
export const FACE = '"Instrument Sans","Plex Arabic",sans-serif';
export const fontsReady = () => Promise.all([document.fonts.load('500 100px "Instrument Sans"', 'Doom'), document.fonts.load('500 100px "Plex Arabic"', 'رڼا')]);
export const WORDS = [['مینه', 'Love'], ['رڼا', 'Light'], ['سپوږمۍ', 'Moon'], ['ګل', 'Flower'], ['غږ', 'Voice'], ['ننګ', 'Honour'], ['پښتو', 'Pashto']];
export const PASHTO = { type: 'words', id: 'words', for: 'word', label: 'In Pashto', items: WORDS };

/* the visitor's camera, only ever opened from a click. Errors say what to do next. */
export async function openCamera(want = { width: 640, height: 480 }) {
  if (!navigator.mediaDevices?.getUserMedia) throw new Error('This browser won’t share a camera here. Load an image or video instead.');
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ video: want }); } catch (e) {
    throw new Error(e.name === 'NotFoundError' ? 'No camera found. Load an image or video instead.' : e.name === 'NotReadableError' ? 'Another app is using the camera. Close it and press again.' : 'Camera is blocked. Allow it for this page, then press again.');
  }
  const video = document.createElement('video'); video.muted = true; video.playsInline = true; video.srcObject = stream;
  await video.play();
  return { video, stop: () => stream.getTracks().forEach(t => t.stop()) };
}
