import { canvas2d, loop, pointer, reduce, INK } from './core.js';

export default {
  controls: [
    { type: 'range', id: 'strands', label: 'Strands', min: 1, max: 24, step: 1, value: 14 },
    { type: 'range', id: 'width', label: 'Width', min: 4, max: 120, step: 1, value: 74 },
    { type: 'range', id: 'length', label: 'Length', min: 0.3, max: 2.5, step: 0.05, value: 1.1 },
    { type: 'range', id: 'twist', label: 'Twist', min: 0, max: 0.5, step: 0.01, value: 0.14 },
    { type: 'range', id: 'follow', label: 'Follow', min: 0.02, max: 0.5, step: 0.01, value: 0.12 },
    INK,
  ],
  mount(stage, p) {
    const s = canvas2d(stage);
    const ptr = pointer(stage);
    const N = 90;
    let pts = Array.from({ length: N }, (_, i) => ({ x: s.w * (.7 - i * .006), y: s.h / 2 + Math.sin(i * .12) * s.h * .16 })), t = 0;
    const stop = loop(() => {
      const { ctx, w, h } = s;
      if (!reduce) t += .012;
      let tx = ptr.x, ty = ptr.y;
      if (!ptr.inside) { tx = w / 2 + Math.sin(t * 1.3) * w * .32; ty = h / 2 + Math.sin(t * 2.1) * h * .26; }
      if (ptr.inside) { tx += Math.cos(t * 2.4) * 26; ty += Math.sin(t * 3.1) * 26; }
      pts[0].x += (tx - pts[0].x) * p.follow; pts[0].y += (ty - pts[0].y) * p.follow;
      const L = Math.max(4, w * p.length / N);
      for (let i = 1; i < N; i++) {
        const a = pts[i - 1], b = pts[i];
        b.x += Math.sin(t * 2 + i * .11) * .35; b.y += Math.cos(t * 1.7 + i * .09) * .35;
        let dx = b.x - a.x, dy = b.y - a.y; const d = Math.hypot(dx, dy) || 1; b.x = a.x + dx / d * L; b.y = a.y + dy / d * L;
      }
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h);
      const S = p.strands;
      for (let k = 0; k < S; k++) {
        const o = S > 1 ? k / (S - 1) - .5 : 0;
        ctx.beginPath();
        for (let i = 0; i < N - 1; i++) {
          const a = pts[i], b = pts[i + 1];
          let nx = -(b.y - a.y), ny = b.x - a.x; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
          const taper = Math.sin(Math.PI * i / (N - 1));
          const tw = Math.cos(i * p.twist * 2 - t * 3);
          const off = o * p.width * tw * taper;
          const x = a.x + nx * off, y = a.y + ny * off;
          i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        }
        ctx.strokeStyle = `rgba(255,255,255,${.35 + .65 * (1 - Math.abs(o) * 1.6)})`;
        ctx.lineWidth = 1.2; ctx.stroke();
      }
      s.present(p.ink);
    });
    return { destroy() { stop(); s.ro.disconnect(); } };
  }
};
