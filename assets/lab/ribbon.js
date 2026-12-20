import { canvas2d, loop, pointer, reduce, INK } from './lab.js';

export default {
  controls: [
    { type: 'range', id: 'strands', label: 'Strands', min: 1, max: 24, step: 1, value: 9 },
    { type: 'range', id: 'width', label: 'Width', min: 4, max: 120, step: 1, value: 46 },
    { type: 'range', id: 'twist', label: 'Twist', min: 0, max: 0.5, step: 0.01, value: 0.14 },
    { type: 'range', id: 'follow', label: 'Follow', min: 0.02, max: 0.5, step: 0.01, value: 0.18 },
    INK,
  ],
  mount(stage, p) {
    const s = canvas2d();
    const ptr = pointer(stage);
    const N = 90;
    let pts = Array.from({ length: N }, () => ({ x: s.w / 2, y: s.h / 2 })), t = 0;
    const stop = loop(() => {
      const { ctx, w, h } = s;
      if (!reduce) t += .012;
      let tx = ptr.x, ty = ptr.y;
      if (!ptr.inside) { tx = w / 2 + Math.sin(t * 1.3) * w * .32; ty = h / 2 + Math.sin(t * 2.1) * h * .26; }
      pts[0].x += (tx - pts[0].x) * p.follow * 1.6; pts[0].y += (ty - pts[0].y) * p.follow * 1.6;
      for (let i = 1; i < N; i++) { pts[i].x += (pts[i - 1].x - pts[i].x) * p.follow * 2.2; pts[i].y += (pts[i - 1].y - pts[i].y) * p.follow * 2.2; }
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
