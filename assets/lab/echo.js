import { canvas2d, loop, reduce, INK, FACE, PASHTO, fontsReady } from './core.js';

export default {
  controls: [
    { type: 'text', id: 'word', label: 'Text', value: 'doom.cool', max: 20 },
    PASHTO,
    { type: 'range', id: 'rate', label: 'Echoes per second', min: 0.5, max: 12, step: 0.5, value: 4 },
    { type: 'range', id: 'grow', label: 'Grow', min: 0.002, max: 0.04, step: 0.001, value: 0.012 },
    { type: 'range', id: 'spin', label: 'Spin', min: -0.02, max: 0.02, step: 0.001, value: 0.004 },
    { type: 'chips', id: 'style', label: 'Echo', options: [['outline', 'Outline'], ['solid', 'Solid']] },
    INK,
  ],
  mount(stage, p) {
    const s = canvas2d(stage);
    fontsReady();
    let echoes = [], last = 0;
    const font = sz => `500 ${sz}px ${FACE}`;
    const stop = loop(now => {
      const { ctx, w, h } = s, word = (p.word || ' ').trim() || ' ';
      ctx.font = font(100);
      const base = Math.min(h * .22, (w * .5) / Math.max(1, ctx.measureText(word).width / 100));
      if (!reduce && now - last > 1000 / p.rate) { last = now; echoes.push({ k: 1, r: 0, a: 1, word }); }
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (const e of echoes) {
        e.k *= 1 + p.grow; e.r += p.spin; e.a *= .985;
        ctx.save(); ctx.translate(w / 2, h / 2); ctx.rotate(e.r); ctx.scale(e.k, e.k);
        ctx.font = font(base);
        if (p.style === 'solid') { ctx.fillStyle = `rgba(255,255,255,${e.a * .5})`; ctx.fillText(e.word, 0, 0); }
        else { ctx.strokeStyle = `rgba(255,255,255,${e.a})`; ctx.lineWidth = 1 / e.k; ctx.strokeText(e.word, 0, 0); }
        ctx.restore();
      }
      echoes = echoes.filter(e => e.a > .02 && e.k < 40);
      ctx.font = font(base); ctx.fillStyle = '#fff'; ctx.fillText(word, w / 2, h / 2);
      s.present(p.ink);
    });
    return { destroy() { stop(); s.ro.disconnect(); } };
  }
};
