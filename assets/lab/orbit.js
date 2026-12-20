import { canvas2d, loop, reduce, INK } from './lab.js';

export default {
  controls: [
    { type: 'range', id: 'a', label: 'A', min: -3, max: 3, step: 0.01, value: -1.4 },
    { type: 'range', id: 'b', label: 'B', min: -3, max: 3, step: 0.01, value: 1.6 },
    { type: 'range', id: 'c', label: 'C', min: -3, max: 3, step: 0.01, value: 1.0 },
    { type: 'range', id: 'd', label: 'D', min: -3, max: 3, step: 0.01, value: 0.7 },
    { type: 'range', id: 'gamma', label: 'Gamma', min: 0.2, max: 1.5, step: 0.05, value: 0.55 },
    { type: 'chips', id: 'drift', label: 'Drift', options: [['on', 'On'], ['off', 'Off']] },
    INK,
    { type: 'buttons', items: [['random', 'Randomise'], ['clear', 'Clear']] },
  ],
  mount(stage, p) {
    const s = canvas2d();
    const off = document.createElement('canvas'), g = off.getContext('2d');
    let W = 0, H = 0, buf = null, img = null, x = .1, y = .1, max = 1, t = 0;
    const reset = () => {
      W = Math.max(1, Math.floor(s.w)); H = Math.max(1, Math.floor(s.h));
      off.width = W; off.height = H; buf = new Float32Array(W * H); img = g.createImageData(W, H); max = 1;
    };
    s.onresize = reset; reset();
    const stop = loop(() => {
      let a = p.a, b = p.b, c = p.c, d = p.d;
      if (p.drift === 'on' && !reduce) {
        t += .002; a += Math.sin(t) * .25; b += Math.cos(t * .7) * .25;
        for (let i = 0; i < buf.length; i++) buf[i] *= .9;
        max *= .9;
      }
      const sc = Math.min(W, H) * .22, cx = W / 2, cy = H / 2;
      for (let i = 0; i < 90000; i++) {
        const nx = Math.sin(a * y) + c * Math.cos(a * x), ny = Math.sin(b * x) + d * Math.cos(b * y);
        x = nx; y = ny;
        const px = (cx + x * sc) | 0, py = (cy + y * sc) | 0;
        if (px >= 0 && py >= 0 && px < W && py < H) { const k = py * W + px; const v = ++buf[k]; if (v > max) max = v; }
      }
      const data = img.data, lm = Math.log(1 + max), gm = p.gamma;
      for (let i = 0, j = 0; i < buf.length; i++, j += 4) {
        const v = buf[i] ? Math.pow(Math.log(1 + buf[i]) / lm, gm) * 255 : 0;
        data[j] = data[j + 1] = data[j + 2] = v; data[j + 3] = 255;
      }
      g.putImageData(img, 0, 0);
      s.ctx.drawImage(off, 0, 0, s.w, s.h);
      s.present(p.ink);
    });
    const set = (k, v) => { const el = document.getElementById('c-' + k); if (el) { el.value = v; el.dispatchEvent(new Event('input')); } };
    return {
      set(id) { if ('abcd'.includes(id) && p.drift === 'off') reset(); },
      action(a) {
        if (a === 'clear') reset();
        if (a === 'random') { for (const k of 'abcd') set(k, ((Math.random() * 5 - 2.5)).toFixed(2)); reset(); }
      },
      destroy() { stop(); s.ro.disconnect(); }
    };
  }
};
