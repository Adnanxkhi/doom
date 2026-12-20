import { canvas2d, loop, pointer, reduce, INK } from './lab.js';

export default {
  controls: [
    { type: 'text', id: 'word', label: 'Word', value: 'Doom', max: 14 },
    { type: 'range', id: 'lines', label: 'Lines', min: 20, max: 160, step: 1, value: 70 },
    { type: 'range', id: 'amp', label: 'Swell', min: 4, max: 60, step: 1, value: 22 },
    { type: 'range', id: 'speed', label: 'Speed', min: 0, max: 3, step: 0.05, value: 1 },
    INK,
  ],
  mount(stage, p) {
    const s = canvas2d();
    const ptr = pointer(stage);
    const K = 3;
    let mask = null, mw = 0, mh = 0;
    const build = () => {
      mw = Math.max(1, Math.ceil(s.w / K)); mh = Math.max(1, Math.ceil(s.h / K));
      const off = document.createElement('canvas'); off.width = mw; off.height = mh;
      const g = off.getContext('2d');
      const word = (p.word || '').trim() || ' ';
      let fs = mh * .62;
      g.font = `500 ${fs}px "Instrument Sans", sans-serif`;
      const tw = g.measureText(word).width;
      if (tw > mw * .88) fs *= mw * .88 / tw;
      g.font = `500 ${fs}px "Instrument Sans", sans-serif`;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.filter = 'blur(2px)'; g.fillStyle = '#fff'; g.fillText(word, mw / 2, mh / 2);
      const d = g.getImageData(0, 0, mw, mh).data;
      mask = new Float32Array(mw * mh);
      for (let i = 0; i < mask.length; i++) mask[i] = d[i * 4 + 3] / 255;
    };
    s.onresize = build;
    document.fonts.load('500 100px "Instrument Sans"').then(build);
    build();
    let t = 0;
    const stop = loop(() => {
      const { ctx, w, h } = s;
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h);
      if (!reduce) t += .02 * p.speed;
      const n = p.lines, gap = h / (n + 1);
      ctx.lineWidth = 1.1; ctx.lineJoin = 'round';
      for (let i = 1; i <= n; i++) {
        const y0 = i * gap, my = Math.min(mh - 1, Math.floor(y0 / K));
        ctx.beginPath();
        for (let x = 0; x <= w; x += 3) {
          const m = mask ? mask[my * mw + Math.min(mw - 1, Math.floor(x / K))] : 0;
          const dx = x - ptr.x, dy = y0 - ptr.y;
          const near = Math.exp(-(dx * dx + dy * dy) / 9000);
          const swell = (m * (1 + .35 * Math.sin(t * 2 + x * .015 + i * .3)) + near * .8) * p.amp;
          const y = y0 - swell + Math.sin(t + x * .006 + i * .12) * 1.5;
          x ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        }
        ctx.strokeStyle = 'rgba(255,255,255,.9)';
        ctx.stroke();
      }
      s.present(p.ink);
    });
    return {
      set(id) { if (id === 'word') build(); },
      destroy() { stop(); s.ro.disconnect(); }
    };
  }
};
