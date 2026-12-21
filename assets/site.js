{
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* clock */
  const clocks = document.querySelectorAll('[data-clock]');
  const tick = () => {
    const t = new Date().toLocaleTimeString('en-GB', { timeZone: 'Asia/Karachi', hour12: false });
    clocks.forEach(c => c.textContent = 'KHI ' + t);
  };
  if (clocks.length) { tick(); setInterval(tick, 1000); }

  /* gliding light under nav items and toggles */
  document.querySelectorAll('[data-glide]').forEach(group => {
    const line = document.createElement('span');
    line.className = 'glide';
    line.setAttribute('aria-hidden', 'true');
    group.appendChild(line);
    const items = [...group.querySelectorAll('a,button')];
    const active = () => items.find(i => i.classList.contains('on'));
    const moveTo = (el, instant) => {
      if (!el) { line.style.opacity = 0; return; }
      const g = group.getBoundingClientRect(), r = el.getBoundingClientRect();
      const inset = Math.min(14, r.width * .18);
      if (instant) line.style.transition = 'none';
      line.style.width = (r.width - inset * 2) + 'px';
      line.style.transform = `translateX(${r.left - g.left + inset}px)`;
      line.style.opacity = 1;
      if (instant) { line.offsetWidth; line.style.transition = ''; }
    };
    items.forEach(i => {
      i.addEventListener('pointerenter', () => moveTo(i));
      i.addEventListener('focus', () => moveTo(i));
    });
    group.addEventListener('pointerleave', () => moveTo(active()));
    group.addEventListener('focusout', e => { if (!group.contains(e.relatedTarget)) moveTo(active()); });
    group.glideTo = el => moveTo(el);
    requestAnimationFrame(() => moveTo(active(), true));
    addEventListener('resize', () => moveTo(active(), true));
    document.fonts && document.fonts.ready.then(() => moveTo(active(), true));
  });

  /* the light on the page takes a project's colours */
  const light = el => window.doomLight && window.doomLight(el ? el.dataset.light.split(',') : null);

  /* images develop out of a bitmap as they come into view */
  if (!reduce && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      const im = e.target, go = () => { im.classList.add('in'); im.addEventListener('animationend', () => im.classList.remove('dev', 'in'), { once: true }); };
      im.complete ? go() : (im.addEventListener('load', go, { once: true }), im.addEventListener('error', go, { once: true }));
    }), { rootMargin: '0px 0px -8% 0px' });
    document.querySelectorAll('.media img').forEach(i => { i.classList.add('dev'); io.observe(i); });
  }

  /* a title travels to the next page */
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href*="work/"],a.next'); if (!a || e.metaKey || e.ctrlKey || e.defaultPrevented) return;
    const t = a.querySelector('.t'); if (!t) return;
    const h = document.querySelector('.ph-head h1'); if (h) h.style.viewTransitionName = 'none';
    document.querySelectorAll('[data-vt]').forEach(x => { x.style.viewTransitionName = ''; x.removeAttribute('data-vt'); });
    t.style.viewTransitionName = 'title'; t.setAttribute('data-vt', '');
  });

  /* copy the address */
  document.querySelectorAll('[data-copy]').forEach(b => b.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = 'Copied'; }
    catch (e) { const r = document.createRange(); r.selectNodeContents(b.previousElementSibling); const s = getSelection(); s.removeAllRanges(); s.addRange(r); b.textContent = 'Selected'; }
    setTimeout(() => b.textContent = 'Copy', 1800);
  }));

  /* list / grid */
  const idx = document.getElementById('index');
  const btns = document.querySelectorAll('[data-view]');
  let gridStart = null;
  const setView = v => {
    if (!idx) return;
    idx.dataset.view = v;
    btns.forEach(b => { const on = b.dataset.view === v; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    const g = btns[0] && btns[0].closest('[data-glide]');
    if (g && g.glideTo) g.glideTo([...btns].find(b => b.dataset.view === v));
    try { localStorage.setItem('doom-view', v); } catch (e) {}
    if (v === 'grid' && gridStart) gridStart();
  };
  btns.forEach(b => b.addEventListener('click', () => setView(b.dataset.view)));

  /* hover preview: image at its own proportions */
  const pv = document.getElementById('peek');
  if (pv && matchMedia('(hover:hover)').matches) {
    const im = pv.querySelector('img');
    let x = 0, y = 0, cx = 0, cy = 0, on = false, want = '';
    document.querySelectorAll('#index .list a.row').forEach(r => {
      r.addEventListener('pointerenter', () => {
        const src = r.dataset.img; want = src; on = true; light(r);
        const n = new Image(); n.src = src;
        (n.decode ? n.decode() : Promise.resolve()).catch(() => {}).then(() => {
          if (want !== src || !on) return;
          const ar = (n.naturalWidth || 1) / (n.naturalHeight || 1);
          pv.style.setProperty('--pw', Math.min(480, Math.max(250, Math.sqrt(118000 * ar))) + 'px');
          im.src = src; pv.classList.remove('in'); pv.offsetWidth; pv.classList.add('on', 'in');
        });
      });
      r.addEventListener('pointerleave', () => { pv.classList.remove('on'); on = false; light(null); });
    });
    addEventListener('pointermove', e => { x = e.clientX; y = e.clientY; });
    const loop = () => {
      cx += (x - cx) * .18; cy += (y - cy) * .18;
      if (on) { const h = pv.offsetHeight; const w = pv.offsetWidth; pv.style.transform = `translate(${cx + 36 + w > innerWidth - 12 ? cx - w - 28 : cx + 28}px,${Math.min(innerHeight - h - 16, Math.max(16, cy - h / 2))}px)`; }
      requestAnimationFrame(loop);
    };
    loop();
  }

  /* grid view: draggable, endless canvas of cards */
  const gv = document.getElementById('gv');
  if (gv && matchMedia('(min-width:901px)').matches) {
    const plane = gv.querySelector('.plane');
    const orig = [...gv.querySelectorAll('.card')];
    const n = orig.length;
    const CW = 240, CH = 470, GX = 330, GY = 560;
    let ox = 0, oy = 0, vx = 0, vy = 0, drag = null, moved = 0, running = false;
    const cols = Math.max(Math.ceil((Math.max(innerWidth, 1440) + 2 * GX) / GX), 5);
    const rows = Math.max(Math.ceil((Math.max(innerHeight, 900) + 2 * GY) / GY), Math.ceil(n / cols)) + 1;
    const W = cols * GX, H = rows * GY;
    const cards = [];
    for (let i = 0; i < cols * rows; i++) {
      let c = orig[i % n];
      if (i >= n) { c = c.cloneNode(true); c.setAttribute('tabindex', '-1'); c.setAttribute('aria-hidden', 'true'); plane.appendChild(c); }
      cards.push(c);
    }
    const base = cards.map((c, i) => ({ x: (i % cols) * GX, y: Math.floor(i / cols) * GY + ((i % cols) % 2 ? GY / 2 : 0) }));
    const wrap = (v, m) => ((v % m) + m) % m;
    const frame = () => {
      if (!drag) { ox += vx; oy += vy; vx *= .94; vy *= .94; }
      const vw = gv.clientWidth, vh = gv.clientHeight;
      cards.forEach((c, i) => {
        const b = base[i];
        let x = wrap(b.x + ox, W) - GX, y = wrap(b.y + oy, H) - GY;
        const cxn = (x + CW / 2 - vw / 2) / (vw / 2);
        const cyn = (y + CH / 2 - vh / 2) / (vh / 2);
        const ry = reduce ? 0 : cxn * -14, rx = reduce ? 0 : cyn * 9;
        const z = reduce ? 0 : -Math.min(1.6, cxn * cxn + cyn * cyn) * 90;
        c.style.transform = `translate3d(${x}px,${y}px,${z}px) rotateY(${ry}deg) rotateX(${rx}deg)`;
      });
      gv.style.backgroundPosition = `${wrap(ox, GX) - GX / 2 + 15}px ${wrap(oy, GY / 2) - 25}px`;
      if (idx && idx.dataset.view === 'grid' && (drag || Math.abs(vx) + Math.abs(vy) > .05)) requestAnimationFrame(frame);
      else running = false;
    };
    const kick = () => { if (!running) { running = true; requestAnimationFrame(frame); } };
    gridStart = () => { ox = gv.clientWidth / 2 - GX * 1.5; oy = 60; kick(); setTimeout(kick, 50); };
    gv.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      drag = { x: e.clientX, y: e.clientY, ox, oy, id: e.pointerId, cap: false }; moved = 0; vx = vy = 0; kick();
    });
    gv.addEventListener('pointermove', e => {
      if (!drag) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      moved = Math.max(moved, Math.hypot(dx, dy));
      if (moved > 6 && !drag.cap) { drag.cap = true; try { gv.setPointerCapture(drag.id); } catch (_) {} gv.classList.add('dragging'); }
      if (!drag.cap) return;
      const nx = drag.ox + dx, ny = drag.oy + dy;
      vx = nx - ox; vy = ny - oy; ox = nx; oy = ny;
    });
    const end = () => { drag = null; gv.classList.remove('dragging'); kick(); };
    gv.addEventListener('pointerup', end);
    gv.addEventListener('pointercancel', end);
    gv.addEventListener('click', e => { if (moved > 6) { e.preventDefault(); e.stopPropagation(); } }, true);
    gv.addEventListener('keydown', e => {
      const k = { ArrowLeft: [40, 0], ArrowRight: [-40, 0], ArrowUp: [0, 40], ArrowDown: [0, -40] }[e.key];
      if (k) { e.preventDefault(); vx = k[0] * .6; vy = k[1] * .6; kick(); }
    });
    orig.forEach((c, i) => c.addEventListener('focus', () => {
      ox = gv.clientWidth / 2 - CW / 2 - base[i].x + GX; oy = gv.clientHeight / 2 - CH / 2 - base[i].y + GY; kick();
    }));
    addEventListener('resize', kick);
    cards.forEach(c => { c.addEventListener('pointerenter', () => { if (!drag) light(c); }); c.addEventListener('pointerleave', () => light(null)); });
  }

  if (idx) { let v = 'list'; try { v = localStorage.getItem('doom-view') || 'list'; } catch (e) {} setView(v); }

  /* export helper for the lab */
  /* save a file. Inside Claude's preview a page has to ask Claude to do it. */
  const viaClaude = window.claude?.use ? Promise.resolve(window.claude.use('downloads')).catch(() => null) : null;
  window.doomSave = async (blob, filename) => {
    const d = viaClaude && await Promise.race([viaClaude, new Promise(r => setTimeout(r, 2500, null))]);
    if (d) try { return await d.save({ filename, data: blob }); } catch (e) { return; }
    const u = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = u; a.download = filename; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 3e4);
  };
  window.doomExport = (canvas, name) => {
    const url = canvas.toDataURL('image/png');
    canvas.toBlob(b => b && window.doomSave(b, name + '.png'), 'image/png');
    let d = document.getElementById('saved');
    if (!d) {
      d = document.createElement('div'); d.id = 'saved'; d.className = 'saved';
      d.innerHTML = '<div class="box"><img alt="Exported image"><p class="m dim">If the download didn’t start, right-click or long-press the image to save it.</p><button class="pill glass m" type="button">Close</button></div>';
      document.body.appendChild(d);
      d.querySelector('button').onclick = () => d.classList.remove('on');
      d.addEventListener('click', e => { if (e.target === d) d.classList.remove('on'); });
    }
    d.querySelector('img').src = url; d.classList.add('on');
  };
}
