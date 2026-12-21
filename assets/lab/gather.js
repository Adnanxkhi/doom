import { canvas2d, pointer, loop, reduce, INK, FACE, PASHTO, WORDS, fontsReady } from './core.js';

export default {
  controls: [
    { type: 'text', id: 'word', label: 'Word', value: 'DOOM', max: 14 },
    PASHTO,
    { type: 'range', id: 'density', label: 'Density', min: 3, max: 12, step: 1, value: 6 },
    { type: 'range', id: 'pull', label: 'Pull', min: 0.01, max: 0.2, step: 0.01, value: 0.06 },
    { type: 'range', id: 'reach', label: 'Scatter reach', min: 20, max: 260, step: 1, value: 110 },
    { type: 'range', id: 'size', label: 'Point size', min: 0.6, max: 4, step: 0.1, value: 1.4 },
    INK,
  ],
  mount(stage, p) {
    const s = canvas2d(stage);
    const ptr = pointer(stage);
    let pts = [];
    /* until you type, the swarm moves between English and Pashto */
    let own = false, turn = 0; const say = [p.word, WORDS[0][0], WORDS[1][0], WORDS[2][0], WORDS[6][0]];
    const targets = () => {
      const { w, h } = s;
      const off = document.createElement('canvas');
      off.width = Math.max(1, Math.floor(w)); off.height = Math.max(1, Math.floor(h));
      const g = off.getContext('2d');
      const word = ((own ? p.word : say[turn]) || ' ').trim() || ' ';
      let fs = h * .55;
      g.font = `500 ${fs}px ${FACE}`;
      const tw = g.measureText(word).width;
      if (tw > w * .86) fs *= (w * .86) / tw;
      g.font = `500 ${fs}px ${FACE}`;
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff';
      g.fillText(word, w / 2, h / 2);
      const d = g.getImageData(0, 0, off.width, off.height).data, step = p.density, out = [];
      for (let y = 0; y < off.height; y += step) for (let x = 0; x < off.width; x += step) if (d[(y * off.width + x) * 4 + 3] > 128) out.push([x, y]);
      return out;
    };
    const rebuild = () => {
      const t = targets();
      const old = pts;
      pts = t.map(([tx, ty], i) => {
        const o = old[i % (old.length || 1)];
        return { x: o ? o.x : Math.random() * s.w, y: o ? o.y : Math.random() * s.h, vx: 0, vy: 0, tx, ty, hue: tx / s.w };
      });
    };
    s.onresize = rebuild;
    fontsReady().then(rebuild);
    rebuild();
    const timer = reduce ? 0 : setInterval(() => { if (!own && !document.hidden) { turn = (turn + 1) % say.length; rebuild(); } }, 5200);
    const stop = loop(() => {
      const { ctx, w, h } = s;
      ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(0, 0, w, h);
      const R = p.reach, R2 = R * R, sz = p.size;
      for (const q of pts) {
        q.vx += (q.tx - q.x) * p.pull; q.vy += (q.ty - q.y) * p.pull;
        const dx = q.x - ptr.x, dy = q.y - ptr.y, d2 = dx * dx + dy * dy;
        if (d2 < R2) { const f = (1 - d2 / R2) * 6 / Math.sqrt(d2 + 1); q.vx += dx * f; q.vy += dy * f; }
        q.vx *= .82; q.vy *= .82; q.x += q.vx; q.y += q.vy;
        ctx.fillStyle = '#fff';
        ctx.fillRect(q.x - sz / 2, q.y - sz / 2, sz, sz);
      }
      s.present(p.ink);
    });
    return {
      set(id) { if (id === 'word') own = true; if (id === 'word' || id === 'density') rebuild(); },
      destroy() { stop(); clearInterval(timer); s.ro.disconnect(); }
    };
  }
};
