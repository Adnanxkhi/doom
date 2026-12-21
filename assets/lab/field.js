import { canvas2d, loop, pointer, INK } from './core.js';

export default {
  controls: [
    { type: 'range', id: 'gap', label: 'Spacing', min: 14, max: 70, step: 1, value: 32 },
    { type: 'range', id: 'reach', label: 'Reach', min: 60, max: 600, step: 5, value: 260 },
    { type: 'range', id: 'grow', label: 'Grow', min: 0, max: 3, step: 0.05, value: 1.2 },
    { type: 'chips', id: 'mark', label: 'Mark', options: [['cross', 'Cross'], ['line', 'Line'], ['dot', 'Dot']] },
    INK,
  ],
  mount(stage, p) {
    const s = canvas2d(stage);
    const ptr = pointer(stage);
    const ripples = [];
    stage.addEventListener('pointerdown', e => { const r = stage.getBoundingClientRect(); ripples.push({ x: e.clientX - r.left, y: e.clientY - r.top, t: 0 }); });
    let idle = 0;
    const stop = loop(time => {
      const { ctx, w, h } = s, G = p.gap, R = p.reach;
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h);
      let px = ptr.x, py = ptr.y;
      if (px < -999) { idle += .01; px = w / 2 + Math.cos(idle) * w * .3; py = h / 2 + Math.sin(idle * 1.3) * h * .3; }
      for (const r of ripples) r.t += 9;
      while (ripples.length && ripples[0].t > Math.hypot(w, h)) ripples.shift();
      ctx.lineCap = 'round';
      for (let y = G / 2; y < h; y += G) for (let x = G / 2; x < w; x += G) {
        const dx = px - x, dy = py - y, d = Math.hypot(dx, dy);
        let k = Math.max(0, 1 - d / R);
        for (const r of ripples) { const rd = Math.abs(Math.hypot(r.x - x, r.y - y) - r.t); if (rd < 40) k = Math.max(k, (1 - rd / 40) * (1 - r.t / 1400)); }
        const len = G * .22 * (1 + k * p.grow * 1.6), a = Math.atan2(dy, dx);
        ctx.strokeStyle = ctx.fillStyle = `rgba(255,255,255,${.22 + k * .78})`;
        ctx.lineWidth = 1 + k * 1.2;
        ctx.save(); ctx.translate(x, y); ctx.rotate(a);
        if (p.mark === 'dot') { ctx.beginPath(); ctx.arc(0, 0, len * .35, 0, 7); ctx.fill(); }
        else {
          ctx.beginPath(); ctx.moveTo(-len, 0); ctx.lineTo(len, 0);
          if (p.mark === 'cross') { ctx.moveTo(0, -len * .6); ctx.lineTo(0, len * .6); }
          ctx.stroke();
        }
        ctx.restore();
      }
      s.present(p.ink);
    });
    return { destroy() { stop(); s.ro.disconnect(); } };
  }
};
