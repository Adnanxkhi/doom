import { canvas2d, loop, reduce, INK } from './core.js';

/* The three main modes of Pashtun music, plus Yeman. Semitones above the
   home note, worked out from John Baily's rubab tutor (oart.eu). */
const MODE = { pari: [0, 2, 4, 7, 9], bairami: [0, 1, 3, 5, 7, 8, 10], kesturi: [0, 2, 3, 5, 7, 9, 10], yeman: [0, 2, 4, 6, 7, 9, 11] };

export default {
  controls: [
    { type: 'chips', id: 'mode', label: 'Mode', options: [['pari', 'Pari'], ['bairami', 'Bairami'], ['kesturi', 'Kesturi'], ['yeman', 'Yeman']] },
    { type: 'range', id: 'strings', label: 'Strings', min: 5, max: 30, step: 1, value: 15 },
    { type: 'range', id: 'ring', label: 'Ring', min: 0.5, max: 6, step: 0.1, value: 2.2 },
    { type: 'range', id: 'room', label: 'Room', min: 0, max: 0.8, step: 0.01, value: 0.28 },
    { type: 'chips', id: 'drone', label: 'Drone (shahtar)', options: [['off', 'Off'], ['on', 'On']] },
    { type: 'chips', id: 'sound', label: 'Sound', options: [['on', 'On'], ['off', 'Off']] },
    INK,
  ],
  mount(stage, p, opt = {}) {
    const s = canvas2d(stage);
    let ac = null, out = null, wet = null, cache = {}, S = [], t = 0, idle = 0, touched = false, drone = 0;
    const hint = document.createElement('p'); hint.className = 'hint m'; hint.style.top = '86%'; stage.appendChild(hint);
    hint.textContent = opt.quiet ? '' : 'Click once for sound, then strum';

    const start = () => {
      if (ac || opt.quiet) return ac && ac.resume();
      ac = new (window.AudioContext || window.webkitAudioContext)();
      out = ac.createGain(); out.gain.value = .55; const comp = ac.createDynamicsCompressor(); let tail = out;
      for (const [fr, q, db] of [[215, 2.2, 7], [430, 2.6, 5], [1150, 1.6, 4]]) { const b = ac.createBiquadFilter(); b.type = 'peaking'; b.frequency.value = fr; b.Q.value = q; b.gain.value = db; tail.connect(b); tail = b; }   // goatskin and mulberry
      const hs = ac.createBiquadFilter(); hs.type = 'highshelf'; hs.frequency.value = 4200; hs.gain.value = -7; tail.connect(hs); hs.connect(comp); comp.connect(ac.destination); start.bus = comp;
      const d1 = ac.createDelay(1), d2 = ac.createDelay(1), f1 = ac.createGain(), f2 = ac.createGain(), lp = ac.createBiquadFilter();
      wet = ac.createGain(); wet.gain.value = p.room; d1.delayTime.value = .113; d2.delayTime.value = .271; f1.gain.value = .5; f2.gain.value = .45; lp.frequency.value = 2600;
      wet.connect(lp); lp.connect(d1); lp.connect(d2); d1.connect(f2); f2.connect(d2); d2.connect(f1); f1.connect(d1); d1.connect(out); d2.connect(out);
      hint.textContent = '';
    };
    /* a plucked string: noise going round a loop that gets duller each lap */
    const note = semi => {
      const key = semi + ':' + p.ring;
      if (cache[key]) return cache[key];
      const sr = ac.sampleRate, f = 146.83 * Math.pow(2, semi / 12), len = Math.floor(sr * Math.min(6, p.ring + .6));
      const b = ac.createBuffer(1, len, sr), d = b.getChannelData(0), per = sr / f, n = Math.floor(per), fr = per - n;
      const ringb = new Float32Array(n + 1); let lp = 0;
      for (let i = 0; i <= n; i++) { const w = Math.random() * 2 - 1; lp += (w - lp) * .72; ringb[i] = lp * (i < n * .5 ? 1 : .8); }
      const loss = Math.pow(.001, 1 / (f * p.ring)); let k = 0, prev = 0;
      for (let i = 0; i < len; i++) {
        const a = ringb[k], c = ringb[(k + 1) % (n + 1)];
        const v = ((1 - fr * .5) * a + (fr * .5) * c) * .5 + prev * .5; prev = a;
        d[i] = a; ringb[k] = v * loss; k = (k + 1) % (n + 1);
      }
      for (let i = 0; i < 600; i++) d[len - 1 - i] *= i / 600;
      return cache[key] = b;
    };
    const play = (semi, vel, pan) => {
      if (!ac || ac.state !== 'running' || p.sound === 'off') return;
      const n = ac.createBufferSource(), g = ac.createGain(); n.buffer = note(semi); g.gain.value = Math.min(.55, .12 + vel * .4);
      const pn = ac.createStereoPanner ? ac.createStereoPanner() : null;
      n.connect(g); if (pn) { pn.pan.value = pan; g.connect(pn); pn.connect(out); pn.connect(wet); } else { g.connect(out); g.connect(wet); }
      n.start();
      const k = ac.createBufferSource(), kg = ac.createGain(), kf = ac.createBiquadFilter(); if (!cache.tick) { const b = cache.tick = ac.createBuffer(1, ac.sampleRate * .03, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3; }
      k.buffer = cache.tick; kf.type = 'bandpass'; kf.frequency.value = 900; kg.gain.value = .1 + vel * .16; k.connect(kf); kf.connect(kg); kg.connect(out); k.start();
    };

    const build = () => {
      const r = MODE[p.mode], n = p.strings, m = Math.min(90, s.w * .07);
      S = Array.from({ length: n }, (_, i) => {
        const o = S[i] || {};
        return { x: m + (s.w - m * 2) * (n > 1 ? i / (n - 1) : .5), semi: r[i % r.length] + 12 * Math.floor(i / r.length), sa: i % r.length === 0, a: o.a || 0, u: .5, ph: 0, hold: 0 };
      });
    };
    s.onresize = build; build();
    const pluck = (q, y, vel, silent) => { q.a = Math.min(1, Math.max(q.a, .25 + vel * .75)); q.u = Math.min(.94, Math.max(.06, y / s.h)); q.ph = 0; q.dir = q.dir === 1 ? -1 : 1; for (const o of S) if (o !== q && [0, 7].includes(((o.semi - q.semi) % 12 + 12) % 12)) { o.a = Math.max(o.a, .13 * q.a); }
      if (!silent) play(q.semi, vel, (q.x / s.w) * 1.4 - .7); };

    let px = null, py = 0, down = false, grabbed = null;
    const at = e => { const r = stage.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const move = e => {
      const [x, y] = at(e); touched = true; idle = 0;
      if (px !== null && !grabbed) {
        const v = Math.min(1, Math.abs(x - px) / 70);
        for (const q of S) if ((q.x - px) * (q.x - x) <= 0 && x !== px) {
          if (down && e.pointerType !== 'touch') { grabbed = q; break; }
          pluck(q, y, v);
        }
      }
      if (grabbed) {
        grabbed.hold = x - grabbed.x; grabbed.u = Math.min(.94, Math.max(.06, y / s.h));
        if (Math.abs(grabbed.hold) > 110) { const g = grabbed; grabbed = null; g.hold = 0; pluck(g, y, 1); }
      }
      px = x; py = y;
    };
    stage.addEventListener('pointerdown', e => { start(); ac && ac.resume(); down = true; const [x, y] = at(e); px = x; const q = S.reduce((b, c) => Math.abs(c.x - x) < Math.abs(b.x - x) ? c : b, S[0]); if (q && Math.abs(q.x - x) < 24) { if (e.pointerType === 'touch') pluck(q, y, .7); else grabbed = q; } });
    stage.addEventListener('pointermove', move);
    stage.addEventListener('pointerleave', () => { px = null; });
    const up = () => { down = false; if (grabbed) { const g = grabbed, v = Math.min(1, Math.abs(g.hold) / 90 + .15); grabbed = null; g.hold = 0; pluck(g, g.u * s.h, v); } };
    addEventListener('pointerup', up);
    const keys = 'asdfghjkl;qwertyuiop';
    const key = e => { if (e.metaKey || e.ctrlKey || e.repeat || /INPUT|TEXTAREA/.test(e.target.tagName)) return; const i = keys.indexOf(e.key.toLowerCase()); if (i >= 0 && S[i]) { start(); pluck(S[i], s.h * (.3 + .4 * Math.random()), .7); } };
    if (!opt.quiet) addEventListener('keydown', key);

    let last = 0;
    const stop = loop(now => {
      const dt = Math.min(.05, (now - last) / 1000 || .016); last = now; t += dt; idle += dt;
      const { ctx, w, h } = s;
      if (!reduce && idle > (touched ? 7 : .8)) {        // a breeze goes through it when nobody is playing
        const k = (t * .23) % 1.25; const i = Math.floor(k * S.length);
        if (S[i] && S[i].bz !== Math.floor(t * .23 / 1.25)) { S[i].bz = Math.floor(t * .23 / 1.25); pluck(S[i], h * (.5 + .32 * Math.sin(t * 1.7)), .35, true); }
      }
      if (p.drone === 'on' && ac) { drone -= dt; if (drone < 0) { const seq = [-12, -5, -12, 0]; const i = (stop.i = ((stop.i || 0) + 1) % 4); play(seq[i], .22, 0); drone = i === 3 ? 1.5 : .85; } }
      ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(0, 0, w, h);
      ctx.lineJoin = 'round';
      S.forEach((q, i) => {
        q.a *= Math.exp(-dt * 3.2 / p.ring); q.ph += dt * (34 + i * 1.6);
        const thick = 2.2 - 1.5 * (i / Math.max(1, S.length - 1)), amp = Math.min(30, s.w * .022) * q.a;
        ctx.strokeStyle = `rgba(255,255,255,${.26 + (q.sa ? .16 : 0) + .6 * Math.min(1, q.a * 1.6 + (q.hold ? 1 : 0))})`; ctx.lineWidth = thick;
        ctx.beginPath(); ctx.moveTo(q.x, 0);
        if (q.hold) { ctx.lineTo(q.x + q.hold, q.u * h); ctx.lineTo(q.x, h); }
        else if (q.a > .004) {
          for (let k = 1; k <= 48; k++) {
            const u = k / 48; let d = 0;
            for (let m = 1; m <= 5; m++) d += Math.sin(m * Math.PI * q.u) / m * Math.sin(m * Math.PI * u) * Math.cos(q.ph * m) * Math.pow(q.a, (m - 1) * .5);
            ctx.lineTo(q.x + d * amp * (q.dir || 1), u * h);
          }
        } else ctx.lineTo(q.x, h);
        ctx.stroke();
      });
      s.present(p.ink);
    });
    return {
      set(id, v) { if (id === 'mode' || id === 'strings') build(); if (id === 'ring') cache = {}; if (id === 'room' && wet) wet.gain.value = v; if (id === 'drone' && v === 'on') { start(); drone = 0; } },
      audio: () => ac && { ac, node: start.bus },
      destroy() { stop(); removeEventListener('pointerup', up); removeEventListener('keydown', key); ac?.close(); s.ro.disconnect(); }
    };
  }
};
