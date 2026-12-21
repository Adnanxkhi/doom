import { canvas2d, loop, pointer, INK, IMG, fontsReady, openCamera } from './core.js';

const SETS = { classic: ' .:-=+*#%@', blocks: ' ░▒▓█', binary: ' 01', doom: ' .doomDOOM', pashto: ' .ادرهوسښګ' };

export default {
  controls: [
    { type: 'buttons', items: [['camera', 'Use camera']] },
    { type: 'file', id: 'src', label: 'Or load an image or video', accept: 'image/*,video/*' },
    { type: 'range', id: 'cell', label: 'Cell size', min: 6, max: 28, step: 1, value: 9 },
    { type: 'range', id: 'contrast', label: 'Contrast', min: 0.5, max: 3, step: 0.05, value: 1.4 },
    { type: 'chips', id: 'set', label: 'Characters', options: [['classic', 'Classic'], ['blocks', 'Blocks'], ['binary', 'Binary'], ['doom', 'Doom'], ['pashto', 'پښتو']] },
    INK,
  ],
  mount(stage, p) {
    const s = canvas2d(stage);
    const ptr = pointer(stage);
    const off = document.createElement('canvas'), g = off.getContext('2d', { willReadFrequently: true });
    let src = null, stream = null, t0 = performance.now();
    const hint = document.createElement('p'); hint.className = 'hint m'; stage.appendChild(hint);
    const say = t => { hint.textContent = t; hint.hidden = !t; };
    say('');

    /* until you load something, it reads the portfolio */
    const reel = ['posters/04', 'archives/01', 'siren/04', 'house-brew/05', 'khussa-mahal/01', 'archives/03', 'posters/08'].sort(() => Math.random() - .5);
    let ri = -1, a0 = null, b0 = null, swap = 0;
    const nextArt = () => { ri = (ri + 1) % reel.length; const i = new Image(); i.onload = () => { a0 = b0; b0 = i; swap = performance.now(); }; i.src = IMG + reel[ri] + '-t.webp'; };
    fontsReady(); nextArt(); const timer = setInterval(() => src || document.hidden || nextArt(), 6500);
    const place = (im, cols, rows, a) => { const k = Math.min(Math.max(cols / im.naturalWidth, rows * 1.65 / im.naturalHeight), 1.25 * rows * 1.65 / im.naturalHeight), dw = im.naturalWidth * k, dh = im.naturalHeight * k / 1.65; g.globalAlpha = a; g.drawImage(im, (cols - dw) / 2, (rows - dh) * .3, dw, dh); g.globalAlpha = 1; };
    const demo = (cols, rows) => {
      g.fillStyle = '#000'; g.fillRect(0, 0, cols, rows);
      const k = Math.min(1, (performance.now() - swap) / 1100);
      if (a0 && k < 1) place(a0, cols, rows, 1); if (b0) place(b0, cols, rows, k);
      if (ptr.x > -999) { const x = ptr.x / s.w * cols, y = ptr.y / s.h * rows, r = rows * .55, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(255,255,255,.38)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.globalCompositeOperation = 'overlay'; g.fillStyle = q; g.fillRect(0, 0, cols, rows); g.globalCompositeOperation = 'source-over'; }
    };
    const stop = loop(t => {
      const { ctx, w, h } = s, cell = p.cell;
      const cols = Math.max(1, Math.floor(w / (cell * .6))), rows = Math.max(1, Math.floor(h / cell));
      off.width = cols; off.height = rows;
      if (src) {
        const sw = src.videoWidth || src.naturalWidth || src.width, sh = src.videoHeight || src.naturalHeight || src.height;
        const k = Math.max(cols / sw, (rows * 1.65) / sh);
        const dw = sw * k, dh = sh * k / 1.65;
        g.save(); if (stream) { g.translate(cols, 0); g.scale(-1, 1); }
        g.drawImage(src, (cols - dw) / 2, (rows - dh) / 2, dw, dh); g.restore();
      } else demo(cols, rows, t - t0);
      const d = g.getImageData(0, 0, cols, rows).data, chars = SETS[p.set] || SETS.classic, L = chars.length - 1;
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h);
      ctx.font = `${cell}px "Terminal Mono", "Plex Arabic", monospace`; ctx.textBaseline = 'top';
      const cw = w / cols;
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
        const i = (y * cols + x) * 4;
        let l = (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255;
        l = Math.min(1, Math.max(0, (l - .5) * p.contrast + .5));
        const ch = chars[Math.round(l * L)];
        if (ch === ' ') continue;
        ctx.fillStyle = `rgba(255,255,255,${.3 + l * .7})`;
        ctx.fillText(ch, x * cw, y * cell);
      }
      s.present(p.ink);
    });
    const stopStream = () => { stream?.stop(); stream = null; };
    return {
      async action(a, btn) {
        if (a !== 'camera') return;
        try {
          const cam = await openCamera(); stopStream(); stream = cam; src = cam.video; say(''); btn.textContent = 'Camera on';
        } catch (e) { say(e.message); setTimeout(() => say(''), 6500); }
      },
      file(id, f) {
        stopStream();
        const url = URL.createObjectURL(f);
        if (f.type.startsWith('video/')) {
          const v = document.createElement('video'); v.src = url; v.loop = true; v.muted = true; v.playsInline = true;
          v.play().then(() => src = v);
        } else { const im = new Image(); im.onload = () => src = im; im.src = url; }
      },
      destroy() { stop(); clearInterval(timer); stopStream(); s.ro.disconnect(); }
    };
  }
};
