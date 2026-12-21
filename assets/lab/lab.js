import { REGISTRY } from './core.js';
const META = JSON.parse(document.getElementById('labdata').textContent);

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
      const show = () => { out.textContent = (+inp.value).toFixed(c.step < 1 ? (c.step < .1 ? 2 : 1) : 0); inp.style.setProperty('--v', (inp.value - c.min) / (c.max - c.min)); };
      show(); inp.addEventListener('input', () => { show(); set(c.id, +inp.value); });
    } else if (c.type === 'text') {
      params[c.id] = c.value;
      f.innerHTML = `<label class="lbl m" for="${fid}">${esc(c.label)}</label><input type="text" id="${fid}" maxlength="${c.max || 24}" autocomplete="off" spellcheck="false" dir="auto">`;
      const inp = f.querySelector('input'); inp.value = c.value;
      inp.addEventListener('input', () => set(c.id, inp.value));
    } else if (c.type === 'chips') {
      params[c.id] = c.options[0][0];
      f.innerHTML = `<span class="lbl m">${esc(c.label)}</span><div class="chips" role="group" data-g="${c.id}" aria-label="${esc(c.label)}">` +
        c.options.map(([v, t], i) => `<button type="button" data-v="${v}" aria-pressed="${!i}"${i ? '' : ' class="on"'}>${esc(t)}</button>`).join('') + '</div>';
      f.querySelector('.chips').addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return;
        f.querySelectorAll('button').forEach(x => { const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
        set(c.id, b.dataset.v);
      });
    } else if (c.type === 'words') {
      f.innerHTML = `<span class="lbl m">${esc(c.label)}</span><div class="chips words">` + c.items.map(([w, m]) => `<button type="button" lang="ps" dir="rtl" data-w="${esc(w)}" title="${esc(m)}">${esc(w)}<small lang="en" dir="ltr">${esc(m)}</small></button>`).join('') + '</div>';
      f.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const i = $('c-' + c.for); i.value = b.dataset.w; i.dispatchEvent(new Event('input')); });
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
  $('infoBtn').querySelector('.nm').textContent = `${meta.title}, ${meta.year} · `;
  info.querySelector('h2').innerHTML = esc(meta.title) + (meta.ps ? ` <span lang="ps" dir="rtl">${esc(meta.ps)}</span>` : '');
  info.querySelector('.i1').textContent = meta.info;
  info.querySelector('.i2').textContent = meta.how;
  document.title = `${meta.title} — Lab — Doom`;
  const mod = (await REGISTRY[meta.id]()).default;
  if (my !== token) return;
  const params = {};
  const ex = { ...mod, how: meta.how };
  buildPanel(ex, params);
  const host = document.createElement('div'); host.className = 'host'; stage.appendChild(host);
  current = { meta, ex, params, inst: mod.mount(host, params) };
}

$('exportBtn').addEventListener('click', () => {
  const c = current?.inst?.snapshot ? current.inst.snapshot() : stage.querySelector('canvas');
  if (c) window.doomExport(c, 'doom-' + current.meta.id);
});

const route = () => {
  const id = location.hash.slice(1);
  if (META.some(m => m.id === id)) show(id);
  else { const first = ['drape', 'strum', 'moth'], pick = first[Math.floor(Math.random() * first.length)]; history.replaceState(null, '', '#' + pick); show(pick); }
};
/* step, shuffle, hide, record */
const ORDER = [...menu.querySelectorAll('a')].map(a => a.dataset.id);
const go = d => { const i = ORDER.indexOf(current?.meta.id); location.hash = ORDER[(i + d + ORDER.length) % ORDER.length]; };
$('prev').onclick = () => go(-1); $('next').onclick = () => go(1);
const SKIP = new Set(['ink', 'sound', 'drone', 'tool', 'rip', 'reflect', 'drift', 'cell', 'density', 'gain', 'smooth', 'words', 'build', 'count', 'spacing', 'speed', 'cut', 'marks']);
const shuffle = () => {
  if (!current) return;
  for (const c of current.ex.controls || []) {
    if (SKIP.has(c.id)) continue;
    const el = document.getElementById('c-' + c.id);
    if (c.type === 'range' && el) {
      const span = c.max - c.min, v = c.value + (Math.random() + Math.random() - 1) * span * .55;
      el.value = Math.min(c.max, Math.max(c.min, v)); el.dispatchEvent(new Event('input'));
    } else if (c.type === 'chips') { const b = panel.querySelectorAll(`[data-g="${c.id}"] button`); b[Math.floor(Math.random() * b.length)]?.click(); }
  }
  for (const a of ['random', 'seed', 'swap']) if (panel.querySelector(`[data-a=${a}]`)) current.inst?.action?.(a);
};
$('shuffle').onclick = shuffle;
const bare = v => { document.body.classList.toggle('bare', v); if (v) close(); };
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || /INPUT|TEXTAREA/.test(e.target.tagName) && e.target.type !== 'range') return;
  if (e.target.type === 'range' && /Arrow/.test(e.key)) return;
  if (e.key === 'ArrowRight') go(1);
  if (e.key === 'ArrowLeft') go(-1);
  if (e.key === '0') shuffle();
  if (e.key === '\\' || e.key === 'Tab' && document.body.classList.contains('bare')) bare(!document.body.classList.contains('bare'));
  if (e.key === 'Escape') bare(false);
});
$('hideBtn').onclick = () => bare(true);
stage.addEventListener('dblclick', () => { if (document.body.classList.contains('bare')) bare(false); });

/* eight seconds of whatever is on the stage, with its sound if it has any */
const rec = $('recBtn');
const type = window.MediaRecorder && ['video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t));
if (!type || !HTMLCanvasElement.prototype.captureStream) rec.remove();
else rec.onclick = () => {
  if (rec._r) return rec._r.stop();
  const cv = stage.querySelector('canvas'); if (!cv) return;
  const st = cv.captureStream(60), au = current.inst?.audio?.();
  let tap; if (au) { tap = au.ac.createMediaStreamDestination(); au.node.connect(tap); tap.stream.getAudioTracks().forEach(t => st.addTrack(t)); }
  const r = rec._r = new MediaRecorder(st, { mimeType: type, videoBitsPerSecond: 14e6 }), bits = [], name = 'doom-' + current.meta.id;
  r.ondataavailable = e => e.data.size && bits.push(e.data);
  const t0 = performance.now(), iv = setInterval(() => { const l = 8 - (performance.now() - t0) / 1000; rec.querySelector('b').textContent = l > 0 ? `Stop ${Math.ceil(l)}` : 'Saving'; if (l <= 0 && r.state === 'recording') r.stop(); }, 100);
  r.onstop = () => {
    clearInterval(iv); rec._r = null; rec.classList.remove('rec'); rec.querySelector('b').textContent = 'Record';
    if (tap) try { au.node.disconnect(tap); } catch (e) {}
    window.doomSave(new Blob(bits, { type: type.split(';')[0] }), name + (type.includes('mp4') ? '.mp4' : '.webm'));
  };
  rec.classList.add('rec'); r.start(250);
};
addEventListener('hashchange', () => rec._r?.stop());
if (/^#(orbit|attan)$/.test(location.hash)) history.replaceState(null, '', '#moth');

addEventListener('hashchange', route);
route();
