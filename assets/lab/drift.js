import { canvas2d, loop, pointer, INK } from './core.js';

export default {
  controls: [
    { type: 'range', id: 'count', label: 'Particles', min: 200, max: 6000, step: 100, value: 2500 },
    { type: 'range', id: 'zoom', label: 'Flow scale', min: 0.5, max: 6, step: 0.1, value: 2.2 },
    { type: 'range', id: 'speed', label: 'Speed', min: 0.2, max: 4, step: 0.1, value: 1.4 },
    { type: 'range', id: 'trail', label: 'Trail', min: 0.5, max: 0.99, step: 0.01, value: 0.93 },
    INK,
  ],
  mount(stage, p) {
    const s = canvas2d(stage);
    const ptr = pointer(stage);
    let parts = [], t = 0;
    const spawn = () => ({ x: Math.random() * s.w, y: Math.random() * s.h, life: 60 + Math.random() * 240 });
    const fill = () => { while (parts.length < p.count) parts.push(spawn()); parts.length = p.count; };
    s.onresize = () => { parts = []; fill(); };
    fill();
    const ang = (x, y) => {
      const z = p.zoom / 600;
      return Math.sin(x * z + t) * 2.1 + Math.cos(y * z * 1.3 - t * .7) * 1.7 + Math.sin((x + y) * z * .6 + t * .3) * 1.2;
    };
    const stop = loop(() => {
      const { ctx, w, h } = s;
      t += .0025;
      fill();
      ctx.fillStyle = `rgba(0,0,0,${1 - p.trail})`; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 1;
      ctx.beginPath();
      for (const q of parts) {
        let a = ang(q.x, q.y);
        const dx = q.x - ptr.x, dy = q.y - ptr.y, d2 = dx * dx + dy * dy;
        let vx = Math.cos(a) * p.speed, vy = Math.sin(a) * p.speed;
        if (d2 < 40000) { const k = (1 - d2 / 40000) * 3; vx += -dy / Math.sqrt(d2 + 1) * k; vy += dx / Math.sqrt(d2 + 1) * k; }
        ctx.moveTo(q.x, q.y); q.x += vx; q.y += vy; ctx.lineTo(q.x, q.y);
        if (--q.life < 0 || q.x < 0 || q.y < 0 || q.x > w || q.y > h) Object.assign(q, spawn());
      }
      ctx.stroke();
      s.present(p.ink);
    });
    return { destroy() { stop(); s.ro.disconnect(); } };
  }
};
