const META = JSON.parse(document.getElementById('labdata').textContent);
const loaders = {
  bloom: () => import('./bloom.js'),
  gather: () => import('./gather.js'),
  ascii: () => import('./ascii.js'),
  'line-type': () => import('./line-type.js'),
  field: () => import('./field.js'),
  burst: () => import('./burst.js'),
  mirror: () => import('./mirror.js'),
  sound: () => import('./sound.js'),
  orbit: () => import('./orbit.js'),
  drift: () => import('./drift.js'),
  ribbon: () => import('./ribbon.js'),
  echo: () => import('./echo.js'),
};

const $ = id => document.getElementById(id);
const stage = $('stage'), menu = $('menu'), info = $('info'), panel = $('panel');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let current = null, token = 0;

/* sheets */
const sheets = [[$('choose'), menu], [$('infoBtn'), info], [$('panelBtn'), panel]];
const R = matchMedia('(prefers-reduced-motion: reduce)').matches;
[...menu.children].forEach((li, i) => li.style.setProperty('--i', i));
const isOpen = s => s.classList.contains('open');
const hide = s => {
  if (!isOpen(s)) return;
  s.classList.remove('open'); clearTimeout(s._t);
  s._t = setTimeout(() => { if (!isOpen(s)) s.hidden = true; }, R ? 0 : 260);
};
const reveal = s => { clearTimeout(s._t); s.hidden = false; s.getBoundingClientRect(); s.classList.add('open'); };
const close = except => sheets.forEach(([b, s]) => { if (s !== except) { hide(s); b.setAttribute('aria-expanded', 'false'); } });
sheets.forEach(([b, s]) => b.addEventListener('click', () => {
  const open = !isOpen(s); close(s); open ? reveal(s) : hide(s); b.setAttribute('aria-expanded', open);
}));
addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
stage.addEventListener('pointerdown', () => close());
menu.addEventListener('click', e => { if (e.target.closest('a')) close(); });

/* a canvas that fills the stage. Experiments draw white on black into a
   scene; present() lays it on the page, either plain or as light: a
   white-hot core with warm and cool fringes and a soft bloom, like the ray
   across the site. */
export function canvas2d() {
  const view = document.createElement('canvas');
  const vctx = view.getContext('2d');
  const scene = document.createElement('canvas');
  const ctx = scene.getContext('2d', { willReadFrequently: false });
  const warm = document.createElement('canvas'), cool = document.createElement('canvas');
  const wctx = warm.getContext('2d'), cctx = cool.getContext('2d');
  stage.appendChild(view);
  const s = { cv: view, scene, ctx, w: 0, h: 0, dpr: 1, onresize: null };
  const fit = () => {
    const r = stage.getBoundingClientRect();
    s.dpr = Math.min(devicePixelRatio || 1, 2);
    s.w = r.width; s.h = r.height;
    for (const c of [view, scene, warm, cool]) { c.width = Math.max(1, Math.round(r.width * s.dpr)); c.height = Math.max(1, Math.round(r.height * s.dpr)); }
    ctx.setTransform(s.dpr, 0, 0, s.dpr, 0, 0);
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, s.w, s.h);
    s.onresize && s.onresize();
  };
  const tint = (c, g, col) => {
    g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, c.width, c.height);
    g.drawImage(scene, 0, 0);
    g.globalCompositeOperation = 'multiply'; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height);
  };
  s.present = mode => {
    const W = view.width, H = view.height, o = 1.4 * s.dpr;
    vctx.setTransform(1, 0, 0, 1, 0, 0);
    vctx.globalCompositeOperation = 'source-over'; vctx.globalAlpha = 1; vctx.filter = 'none';
    vctx.fillStyle = '#0D0D0F'; vctx.fillRect(0, 0, W, H);
    vctx.globalCompositeOperation = 'lighter';
    if (mode === 'light') {
      vctx.filter = `blur(${12 * s.dpr}px)`; vctx.globalAlpha = .55; vctx.drawImage(scene, 0, 0);
      vctx.filter = `blur(${3 * s.dpr}px)`; vctx.globalAlpha = .5; vctx.drawImage(scene, 0, 0);
      vctx.filter = 'none';
      tint(warm, wctx, '#ff8a55'); vctx.globalAlpha = .95; vctx.drawImage(warm, 0, -o);
      tint(cool, cctx, '#5f78ff'); vctx.drawImage(cool, 0, o);
      vctx.globalAlpha = 1;
    }
    vctx.drawImage(scene, 0, 0);
    vctx.globalCompositeOperation = 'source-over';
  };
  s.ro = new ResizeObserver(fit); s.ro.observe(stage); fit();
  return s;
}
export const INK = { type: 'chips', id: 'ink', label: 'Ink', options: [['light', 'Light'], ['white', 'White']] };
export const SPEC = ['#ff9a6b', '#ffe39a', '#9cf2d2', '#7fb4ff', '#a98bff'];
export const spec = t => `hsl(${(t * 280 + 10) % 360},90%,72%)`;
export const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const pointer = el => {
  const p = { x: -9999, y: -9999, down: false, inside: false };
  const at = e => { const r = el.getBoundingClientRect(); p.x = e.clientX - r.left; p.y = e.clientY - r.top; };
  el.addEventListener('pointermove', e => { at(e); p.inside = true; });
  el.addEventListener('pointerdown', e => { at(e); p.down = true; p.inside = true; });
  addEventListener('pointerup', () => p.down = false);
  el.addEventListener('pointerleave', () => { p.inside = false; p.x = p.y = -9999; });
  return p;
};
export function loop(fn) {
  let id, on = true;
  const f = t => { if (!on) return; fn(t); id = requestAnimationFrame(f); };
  id = requestAnimationFrame(f);
  return () => { on = false; cancelAnimationFrame(id); };
}

/* control panel built from each experiment's list */
function buildPanel(ex, params) {
  panel.innerHTML = '';
  const set = (id, v) => { params[id] = v; current?.inst?.set?.(id, v); };
  for (const c of ex.controls || []) {
    const f = document.createElement('div'); f.className = 'fld';
    const fid = 'c-' + c.id;
    if (c.type === 'range') {
      params[c.id] = c.value;
      f.innerHTML = `<label class="lbl m" for="${fid}"><span>${esc(c.label)}</span><span class="dim"></span></label><input type="range" id="${fid}" min="${c.min}" max="${c.max}" step="${c.step}" value="${c.value}">`;
      const inp = f.querySelector('input'), out = f.querySelector('.dim');
      const show = () => out.textContent = (+inp.value).toFixed(c.step < 1 ? (c.step < .1 ? 2 : 1) : 0);
      show(); inp.addEventListener('input', () => { show(); set(c.id, +inp.value); });
    } else if (c.type === 'text') {
      params[c.id] = c.value;
      f.innerHTML = `<label class="lbl m" for="${fid}">${esc(c.label)}</label><input type="text" id="${fid}" maxlength="${c.max || 24}" autocomplete="off" spellcheck="false">`;
      const inp = f.querySelector('input'); inp.value = c.value;
      inp.addEventListener('input', () => set(c.id, inp.value));
    } else if (c.type === 'chips') {
      params[c.id] = c.options[0][0];
      f.innerHTML = `<span class="lbl m">${esc(c.label)}</span><div class="chips" role="group" aria-label="${esc(c.label)}">` +
        c.options.map(([v, t], i) => `<button type="button" data-v="${v}" aria-pressed="${!i}"${i ? '' : ' class="on"'}>${esc(t)}</button>`).join('') + '</div>';
      f.querySelector('.chips').addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return;
        f.querySelectorAll('button').forEach(x => { const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
        set(c.id, b.dataset.v);
      });
    } else if (c.type === 'file') {
      f.innerHTML = `<label class="lbl m" for="${fid}">${esc(c.label)}</label><input type="file" id="${fid}" accept="${c.accept}">`;
      f.querySelector('input').addEventListener('change', e => e.target.files[0] && current?.inst?.file?.(c.id, e.target.files[0]));
    } else if (c.type === 'buttons') {
      f.className = 'acts';
      f.innerHTML = c.items.map(([id, t]) => `<button type="button" class="m" data-a="${id}">${esc(t)}</button>`).join('');
      f.addEventListener('click', e => { const b = e.target.closest('button'); if (b) current?.inst?.action?.(b.dataset.a, b); });
    }
    panel.appendChild(f);
  }
  const note = document.createElement('p'); note.className = 'm dim'; note.textContent = ex.how; panel.appendChild(note);
}

async function show(id) {
  const meta = META.find(m => m.id === id) || META[0];
  const my = ++token;
  if (current) { current.inst?.destroy?.(); current = null; }
  stage.innerHTML = '';
  stage.setAttribute('aria-label', meta.title + ': ' + meta.info);
  menu.querySelectorAll('a').forEach(a => a.classList.toggle('on', a.dataset.id === meta.id));
  $('infoBtn').querySelector('.nm').textContent = `${meta.title}, ${meta.year}`;
  info.querySelector('h2').textContent = meta.title;
  info.querySelector('.i1').textContent = meta.info;
  info.querySelector('.i2').textContent = meta.how;
  document.title = `${meta.title} — Lab — Doom`;
  const mod = (await loaders[meta.id]()).default;
  if (my !== token) return;
  const params = {};
  const ex = { ...mod, how: meta.how };
  buildPanel(ex, params);
  current = { meta, inst: mod.mount(stage, params) };
}

$('exportBtn').addEventListener('click', () => {
  const c = current?.inst?.snapshot ? current.inst.snapshot() : stage.querySelector('canvas');
  if (c) window.doomExport(c, 'doom-' + current.meta.id);
});

const route = () => {
  const id = location.hash.slice(1);
  if (META.some(m => m.id === id)) show(id);
  else { const pick = META[Math.floor(Math.random() * META.length)].id; history.replaceState(null, '', '#' + pick); show(pick); }
};
addEventListener('hashchange', route);
route();
