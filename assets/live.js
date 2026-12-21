/* the live window at home: a real experiment, running, swapped as you go
   down the names. Only runs while it is on screen. */
import { REGISTRY, defaults } from './lab/core.js';
const box = document.getElementById('live');
if (box) {
  const stage = box.querySelector('.stagebox'), open = box.querySelector('.go'), names = [...document.querySelectorAll('#names a')];
  let cur = null, want = names[0].dataset.id, vis = false, tok = 0, by = false, timer = 0;
  const kill = () => { cur?.destroy?.(); cur = null; };
  const run = async () => {
    const my = ++tok, id = want, mod = (await REGISTRY[id]()).default;
    if (my !== tok) return;
    kill(); stage.innerHTML = '';
    const host = document.createElement('div'); host.className = 'host'; stage.appendChild(host);
    cur = mod.mount(host, defaults(mod), { quiet: true });
    box.classList.remove('swap');
  };
  const pick = (id, now) => {
    if (id === want && cur) return;
    want = id; open.href = 'lab/index.html#' + id;
    names.forEach(a => { const on = a.dataset.id === id; a.classList.toggle('on', on); if (on) open.querySelector('span').textContent = a.dataset.t; });
    box.classList.add('swap'); clearTimeout(timer); timer = setTimeout(() => vis && run(), now ? 0 : 160);
  };
  names.forEach(a => { a.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') { by = true; pick(a.dataset.id); } }); a.addEventListener('focus', () => { by = true; pick(a.dataset.id); }); });
  box.addEventListener('pointerenter', () => by = true);
  new IntersectionObserver(es => {
    const v = es[es.length - 1].isIntersecting; if (v === vis) return; vis = v;
    if (v) run(); else { tok++; kill(); stage.innerHTML = ''; }
  }, { rootMargin: '80px' }).observe(box);
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
    setInterval(() => { if (vis && !by && !document.hidden) pick(names[(names.findIndex(a => a.dataset.id === want) + 1) % names.length].dataset.id); }, 9000);
}
