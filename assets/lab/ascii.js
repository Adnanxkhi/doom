import { canvas2d, loop, pointer, INK } from './lab.js';

const SETS = { classic: ' .:-=+*#%@', blocks: ' ░▒▓█', binary: ' 01', doom: ' .doomDOOM' };

export default {
  controls: [
    { type: 'buttons', items: [['camera', 'Use camera']] },
    { type: 'file', id: 'src', label: 'Or load an image or video', accept: 'image/*,video/*' },
    { type: 'range', id: 'cell', label: 'Cell size', min: 6, max: 28, step: 1, value: 12 },
    { type: 'range', id: 'contrast', label: 'Contrast', min: 0.5, max: 3, step: 0.05, value: 1.4 },
    { type: 'chips', id: 'set', label: 'Characters', options: [['classic', 'Classic'], ['blocks', 'Blocks'], ['binary', 'Binary'], ['doom', 'Doom']] },
    INK,
  ],
  mount(stage, p) {
    const s = canvas2d();
    const ptr = pointer(stage);
    const off = document.createElement('canvas'), g = off.getContext('2d', { willReadFrequently: true });
    let src = null, stream = null, video = null, t0 = performance.now();
    const hint = document.createElement('p'); hint.className = 'hint m'; stage.appendChild(hint);
    const say = t => { hint.textContent = t; hint.hidden = !t; };
    say('');

    const demo = (cols, rows, t) => {
      const cx = ptr.x > -999 ? ptr.x / s.w * cols : cols / 2, cy = ptr.y > -999 ? ptr.y / s.h * rows : rows / 2;
      const grd = g.createRadialGradient(cx, cy, 0, cx, cy, Math.max(cols, rows) * .6);
      grd.addColorStop(0, '#fff'); grd.addColorStop(1, '#000');
      g.fillStyle = grd; g.fillRect(0, 0, cols, rows);
      g.fillStyle = '#000'; g.font = `500 ${rows * .6}px "Instrument Sans", sans-serif`;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.globalAlpha = .55 + .45 * Math.sin(t / 900); g.fillText('DOOM', cols / 2, rows / 2); g.globalAlpha = 1;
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
      ctx.font = `${cell}px "Terminal Mono", monospace`; ctx.textBaseline = 'top';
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
    const stopStream = () => { stream?.getTracks().forEach(t => t.stop()); stream = null; };
    return {
      async action(a, btn) {
        if (a !== 'camera') return;
        try {
          stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } });
          video = document.createElement('video'); video.muted = true; video.playsInline = true; video.srcObject = stream;
          await video.play(); src = video; say(''); btn.textContent = 'Camera on';
        } catch (e) { say('The camera isn’t available here. Load an image or video instead.'); setTimeout(() => say(''), 4000); }
      },
      file(id, f) {
        stopStream();
        const url = URL.createObjectURL(f);
        if (f.type.startsWith('video/')) {
          const v = document.createElement('video'); v.src = url; v.loop = true; v.muted = true; v.playsInline = true;
          v.play().then(() => src = v);
        } else { const im = new Image(); im.onload = () => src = im; im.src = url; }
      },
      destroy() { stop(); stopStream(); s.ro.disconnect(); }
    };
  }
};
