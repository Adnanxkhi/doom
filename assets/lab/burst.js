import { canvas2d, loop, INK } from './lab.js';

export default {
  controls: [
    { type: 'range', id: 'count', label: 'Sparks', min: 20, max: 400, step: 5, value: 140 },
    { type: 'range', id: 'gravity', label: 'Gravity', min: 0, max: 0.5, step: 0.01, value: 0.12 },
    { type: 'range', id: 'trail', label: 'Trail', min: 0, max: 0.95, step: 0.01, value: 0.82 },
    INK,
    { type: 'buttons', items: [['clear', 'Clear']] },
  ],
  mount(stage, p) {
    const s = canvas2d();
    let sparks = [], down = false, last = 0, auto = 0;
    const burst = (x, y, n) => {
      const hue = Math.random();
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2, v = 2 + Math.random() * 9;
        sparks.push({ x, y, px: x, py: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2, life: 1, hue: (hue + Math.random() * .25) % 1 });
      }
      if (sparks.length > 6000) sparks = sparks.slice(-6000);
    };
    const at = e => { const r = stage.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    stage.addEventListener('pointerdown', e => { down = true; burst(...at(e), p.count); });
    stage.addEventListener('pointermove', e => { if (down && performance.now() - last > 40) { last = performance.now(); burst(...at(e), Math.round(p.count / 4)); } });
    const up = () => down = false;
    addEventListener('pointerup', up);
    const clear = () => { sparks = []; s.ctx.fillStyle = '#000'; s.ctx.fillRect(0, 0, s.w, s.h); };
    s.onresize = clear; clear();
    const stop = loop(t => {
      const { ctx, w, h } = s;
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = `rgba(0,0,0,${1 - p.trail})`; ctx.fillRect(0, 0, w, h);
      if (!sparks.length && t - auto > 2600) { auto = t; burst(w * (.3 + Math.random() * .4), h * (.3 + Math.random() * .3), p.count); }
      ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
      for (const q of sparks) {
        q.px = q.x; q.py = q.y;
        q.vy += p.gravity; q.vx *= .985; q.vy *= .985;
        q.x += q.vx; q.y += q.vy; q.life -= .009;
        ctx.strokeStyle = `rgba(255,255,255,${q.life})`;
        ctx.lineWidth = 1.6 * q.life + .4;
        ctx.beginPath(); ctx.moveTo(q.px, q.py); ctx.lineTo(q.x, q.y); ctx.stroke();
      }
      sparks = sparks.filter(q => q.life > 0 && q.y < h + 50);
      ctx.globalCompositeOperation = 'source-over';
      s.present(p.ink);
    });
    return {
      action(a) { if (a === 'clear') clear(); },
      destroy() { stop(); removeEventListener('pointerup', up); s.ro.disconnect(); }
    };
  }
};
