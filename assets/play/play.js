/* one thing to handle on a project page. Loads as you get near it and only
   runs while it is on screen. */
const box = document.querySelector('.play');
if (box) {
  const stage = box.querySelector('.pstage'), hint = box.querySelector('.phint'), acts = box.querySelector('.pacts');
  let inst = null, vis = false, job = null, last = '';
  const kit = {
    IMG: new URL('../../img/', import.meta.url).href,
    reduce: matchMedia('(prefers-reduced-motion: reduce)').matches,
    hint(t) { if (t === last) return; last = t; hint.classList.add('sw'); setTimeout(() => { hint.textContent = last; hint.classList.remove('sw'); }, 180); },
    button(label, fn) { const b = document.createElement('button'); b.type = 'button'; b.className = 'pill glass m'; b.textContent = label; b.addEventListener('click', () => fn(b)); acts.appendChild(b); return b; },
    img: src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = kit.IMG + src; }),
    /* a page still scrolls under a finger unless the finger lands on something */
    grab(el, hit) { el.addEventListener('touchstart', e => { const t = e.changedTouches[0], r = el.getBoundingClientRect(); if (hit(t.clientX - r.left, t.clientY - r.top)) e.preventDefault(); }, { passive: false }); },
    ac: null,
    audio() { try { kit.ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (kit.ac.state === 'suspended') kit.ac.resume(); } catch (e) {} return kit.ac; },
    /* recorded sounds: fetched and decoded early, so they play the moment they are needed */
    async samples(set) { kit.wav ||= {}; const dec = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, 44100); await Promise.all(Object.entries(set).map(async ([k, files]) => { kit.wav[k] = []; for (const f of files) try { const b = await (await fetch(new URL(`./sound/${f}.wav`, import.meta.url))).arrayBuffer(); kit.wav[k].push(await dec.decodeAudioData(b)); } catch (e) { console.warn('sound', f); } })); },
    play(k, vol = .6, wait = 0) { const ac = kit.audio(), l = kit.wav?.[k]; if (!ac || !l?.length) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = l[Math.random() * l.length | 0]; s.playbackRate.value = .95 + Math.random() * .1; g.gain.value = vol; s.connect(g).connect(ac.destination); s.start(ac.currentTime + wait); },
    /* a hiss that slides from one pitch to another: tape, paper, fabric */
    swish(sec, a, b, q, vol) {
      const ac = kit.audio(); if (!ac) return; const n = ac.createBufferSource(), u = ac.createBuffer(1, ac.sampleRate * sec, ac.sampleRate), d = u.getChannelData(0), t = ac.currentTime; for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; n.buffer = u;
      const f = ac.createBiquadFilter(), g = ac.createGain(); f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(a, t); f.frequency.exponentialRampToValueAtTime(b, t + sec); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + sec * .25); g.gain.linearRampToValueAtTime(0, t + sec); n.connect(f).connect(g).connect(ac.destination); n.start();
    },
    noise(sec, freq, q, vol, type = 'bandpass') {
      const ac = kit.audio(); if (!ac) return; const n = ac.createBufferSource(), b = ac.createBuffer(1, Math.max(1, ac.sampleRate * sec), ac.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 1.6; n.buffer = b;
      const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; const g = ac.createGain(); g.gain.value = vol; n.connect(f).connect(g).connect(ac.destination); n.start();
    },
  };
  kit.tone = (f, sec, vol = .1, type = 'sine', to = f, wait = 0) => { const ac = kit.audio(); if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + wait; o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + sec); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + sec); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + sec + .02); };
  const near = new IntersectionObserver(es => {
    if (!es.some(e => e.isIntersecting)) return; near.disconnect();
    job = import('./' + box.dataset.play + '.js').then(m => m.default(stage, kit)).then(i => { inst = i; box.classList.add('ready'); inst.run?.(vis); }).catch(e => { console.error(e); box.remove(); });
  }, { rootMargin: '500px' });
  near.observe(box);
  new IntersectionObserver(es => { vis = es[es.length - 1].isIntersecting; inst?.run?.(vis); }).observe(stage);
}
/* a loop that stops when it is off screen */
export function ticker(fn) {
  let id = 0, on = false, last = 0;
  const f = t => { if (!on) return; const dt = Math.min(.04, (t - (last || t - 16)) / 1000); last = t; fn(dt, t / 1000); id = requestAnimationFrame(f); };
  return v => { if (v === on) return; on = v; last = 0; if (v) id = requestAnimationFrame(f); else cancelAnimationFrame(id); };
}
