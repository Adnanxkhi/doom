import { canvas2d, INK } from './lab.js';

export default {
  controls: [
    { type: 'range', id: 'seg', label: 'Segments', min: 2, max: 24, step: 1, value: 8 },
    { type: 'range', id: 'brush', label: 'Brush', min: 0.5, max: 14, step: 0.5, value: 2.5 },
    INK,
    { type: 'chips', id: 'reflect', label: 'Reflect', options: [['on', 'On'], ['off', 'Off']] },
    { type: 'buttons', items: [['undo', 'Undo'], ['clear', 'Clear']] },
  ],
  mount(stage, p) {
    const s = canvas2d();
    const strokes = [];
    let cur = null, hue = 0;
    const hint = document.createElement('p'); hint.className = 'hint m'; hint.textContent = 'Draw anywhere'; stage.appendChild(hint);
    const seg = (ctx, st, a, b) => {
      const { w, h } = s, cx = w / 2, cy = h / 2, n = st.seg;
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = st.brush; ctx.lineCap = 'round';
      for (let k = 0; k < n; k++) {
        for (const flip of st.reflect === 'on' ? [1, -1] : [1]) {
          ctx.save(); ctx.translate(cx, cy); ctx.rotate(k * Math.PI * 2 / n); ctx.scale(1, flip);
          ctx.beginPath(); ctx.moveTo(a[0] - cx, a[1] - cy); ctx.lineTo(b[0] - cx, b[1] - cy); ctx.stroke();
          ctx.restore();
        }
      }
    };
    const redraw = () => {
      const { ctx, w, h } = s;
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h);
      for (const st of strokes) for (let i = 1; i < st.pts.length; i++) seg(ctx, st, st.pts[i - 1], st.pts[i]);
      s.present(p.ink);
    };
    s.onresize = redraw; redraw();
    const at = e => { const r = stage.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    stage.addEventListener('pointerdown', e => {
      hint.hidden = true;
      cur = { pts: [at(e)], seg: p.seg, brush: p.brush, ink: p.ink, reflect: p.reflect, hue: hue = (hue + .13) % 1 };
      strokes.push(cur);
    });
    stage.addEventListener('pointermove', e => {
      if (!cur) return;
      const q = at(e), last = cur.pts[cur.pts.length - 1];
      if (Math.hypot(q[0] - last[0], q[1] - last[1]) < 2) return;
      cur.pts.push(q); seg(s.ctx, cur, last, q); s.present(p.ink);
    });
    const up = () => cur = null;
    addEventListener('pointerup', up);
    return {
      set() { redraw(); },
      action(a) { if (a === 'undo') strokes.pop(); if (a === 'clear') strokes.length = 0; redraw(); if (!strokes.length) hint.hidden = false; },
      destroy() { removeEventListener('pointerup', up); s.ro.disconnect(); }
    };
  }
};
