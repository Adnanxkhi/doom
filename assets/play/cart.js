import { ticker } from './play.js';

/* Siren: push the cartridge home and the screen boots, sounds its siren and
   signs an artist in blocks, the way the announcement posters do. */
const SHOWS = ['04', '05', '02'], CW = 540, CH = 720;
export default async (stage, kit) => {
  const root = document.createElement('div'); root.className = 'sc';
  root.innerHTML = `<div class="sc-v"><canvas width="${CW}" height="${CH}"></canvas></div><div class="sc-b"><div class="sc-m"><img class="sc-c" alt="" draggable="false" src="${kit.IMG}play/siren-cart.webp"></div><div class="sc-p"><i></i></div></div>`;
  stage.appendChild(root); const cart = root.querySelector('.sc-c'), well = root.querySelector('.sc-m'), led = root.querySelector('.sc-p i'), cv = root.querySelector('canvas'), c = cv.getContext('2d');
  const [mark, ...ims] = await Promise.all([kit.img('play/siren-mark.webp'), ...SHOWS.map(s => kit.img(`siren/${s}.webp`))]); await cart.decode?.().catch(() => {});
  const N = 12, M = 16, order = Array.from({ length: N * M }, (_, i) => i); let y = 0, vy = 0, goal = 0, inn = false, drag = null, t = 0, on = 0, n = -1, kind = '', plugs = 0, dusty = false, puff = [], shown = 0, sw = 0, tilt = 0, jolt = 0;
  const mix = () => { for (let i = order.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [order[i], order[j]] = [order[j], order[i]]; } }, travel = () => cart.clientHeight * .5;
  const cover = im => { const k = Math.max(CW / im.naturalWidth, CH / im.naturalHeight), w = im.naturalWidth * k, h = im.naturalHeight * k; return [im, (CW - w) / 2, (CH - h) / 2, w, h]; };
  /* two gliding voices, up and over, like the name */
  const siren = () => { const ac = kit.audio(); if (!ac) return; const t0 = ac.currentTime + .1, g = ac.createGain(), f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1500; g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(.075, t0 + .3); g.gain.setValueAtTime(.075, t0 + 1.2); g.gain.linearRampToValueAtTime(0, t0 + 2.1); f.connect(g).connect(ac.destination); for (const [k, d] of [[1, 0], [1.498, 5]]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.detune.value = d; o.frequency.setValueAtTime(196 * k, t0); o.frequency.exponentialRampToValueAtTime(440 * k, t0 + .7); o.frequency.exponentialRampToValueAtTime(262 * k, t0 + 1.35); o.frequency.exponentialRampToValueAtTime(392 * k, t0 + 2); o.connect(f); o.start(t0); o.stop(t0 + 2.2); } };
  const plug = () => { if (inn) return; inn = true; goal = travel(); jolt = 1; plugs++; kit.noise(.05, 1700, 1.2, .3); kit.noise(.09, 220, .8, .4); on = t + .22; dusty = plugs % 3 === 0; if (dusty) { kind = 'bad'; for (let i = 0; i < 5; i++) kit.tone(90 + Math.random() * 1400, .07, .03, 'square', undefined, .25 + i * .11); setTimeout(() => inn && kit.hint('Pull it out and blow on it'), 900); } else { kind = 'boot'; n = (n + 1) % ims.length; siren(); mix(); kit.hint('Pull it out for the next one'); } but.textContent = 'Pull it out'; };
  const pull = () => { if (!inn) return; inn = false; goal = 0; kind = ''; kit.noise(.06, 900, 1.1, .24); kit.hint(dusty ? 'Tap it to blow the dust off' : 'Push it back in'); but.textContent = 'Push it in'; };
  const blow = () => { dusty = false; kit.swish(.55, 700, 1500, .5, .3); for (let i = 0; i < 34; i++) puff.push({ x: .5 + (Math.random() - .5) * .7, y: 1, vx: (Math.random() - .5) * .9, vy: .2 + Math.random() * .5, l: 1 }); plugs = 0; kit.hint('Good as new. Push it in'); jolt = .7; };
  const but = kit.button('Push it in', () => { kit.audio(); if (inn) pull(); else if (dusty) blow(); else plug(); }); kit.button('Next artist', () => { kit.audio(); if (dusty) blow(); if (inn && kind !== 'bad') { n = (n + 1) % ims.length; on = t - 1.9; kind = 'boot'; mix(); kit.noise(.05, 1200, 1, .12); } else { pull(); setTimeout(plug, 420); } });
  cart.addEventListener('touchstart', e => e.preventDefault(), { passive: false });
  cart.addEventListener('pointerdown', e => { e.preventDefault(); kit.audio(); cart.setPointerCapture(e.pointerId); drag = { y: e.clientY, from: y, mv: 0 }; cart.style.cursor = 'grabbing'; });
  cart.addEventListener('pointermove', e => { if (!drag) return; const d = e.clientY - drag.y; drag.mv = Math.max(drag.mv, Math.abs(d)); goal = Math.max(-14, Math.min(travel(), drag.from + d)); if (inn && goal < travel() * .6) pull(), goal = drag.from + d; else if (!inn && goal > travel() * .93 && !dusty) { drag.done = true; plug(); } });
  const up = () => { if (!drag) return; const d = drag; drag = null; cart.style.cursor = ''; if (d.mv < 6) { if (inn) pull(); else if (dusty) blow(); else plug(); return; } if (inn) goal = travel(); else if (goal > travel() * .55) { if (dusty) { goal = 0; kit.hint('Tap it to blow the dust off'); } else plug(); } else goal = 0; };
  cart.addEventListener('pointerup', up); cart.addEventListener('pointercancel', up); kit.hint('Push the cartridge in');
  const INK = ['#5a2de0', '#f05a28', '#b9dcea', '#0b0b0d'];
  const poster = (im, k) => { c.drawImage(...cover(im)); const bw = CW / N, bh = CH / M, hide = order.length * (1 - k) | 0; for (let i = 0; i < hide; i++) { const q = order[i], x = q % N, v = q / N | 0; c.fillStyle = i > hide - 14 ? INK[1 + i % 2] : INK[0]; c.fillRect(Math.floor(x * bw), Math.floor(v * bh), Math.ceil(bw) + 1, Math.ceil(bh) + 1); } };
  const paint = () => {
    const a = t - on; c.fillStyle = '#0b0b0d'; c.fillRect(0, 0, CW, CH);
    if (!kind || a < 0) { c.fillStyle = 'rgba(244,243,241,' + (.35 + .35 * Math.sin(t * 2.6)) + ')'; c.font = '20px "Terminal Mono",monospace'; c.textAlign = 'center'; c.fillText('INSERT CARTRIDGE', CW / 2, CH / 2); }
    else if (kind === 'bad') { for (let i = 0; i < 54; i++) { const s = Math.sin(i * 91.7 + Math.floor(t * 9) * 3.1) * 43758.5, r = s - Math.floor(s), r2 = r * 97 % 1; c.fillStyle = INK[i % 4]; c.fillRect(Math.floor(r * N) * 45, Math.floor(r2 * M) * 45, 45 * (1 + i % 3), i % 4 ? 45 : 12); } c.globalAlpha = .5; c.drawImage(cover(ims[0])[0], 0, 0, 900, 260, Math.sin(t * 40) * 30, 210, CW, 160); c.globalAlpha = 1; }
    else {
      const b = Math.min(1, a / .5), T = 2.05; if (a < T) { c.save(); c.translate(CW / 2, CH / 2); for (let i = 0; i < 9; i++) { const r = 120 + i * 34 + (a * 130 % 34), w = Math.max(0, 1 - i / 9) * b; c.strokeStyle = `rgba(${i % 2 ? '185,220,234' : '122,82,255'},${w * .8})`; c.lineWidth = 7; c.beginPath(); const s = .5 + .32 * Math.sin(a * 6 + i); c.arc(0, 0, r, -s, s); c.stroke(); c.beginPath(); c.arc(0, 0, r, Math.PI - s, Math.PI + s); c.stroke(); } const z = 1 - (1 - b) ** 3; c.rotate((1 - z) * -1.4); c.drawImage(mark, -105 * z, -105 * z, 210 * z, 210 * z); c.restore(); if (a > T - .3) { c.fillStyle = INK[0]; const k = (a - T + .3) / .3 * order.length; for (let i = 0; i < k; i++) { const q = order[i]; c.fillRect(q % N * 45, (q / N | 0) * 45, 46, 46); } } }
      else { poster(ims[n], Math.min(1, (a - T) / 1.3)); if (a > T + 9 && !kit.reduce) { n = (n + 1) % ims.length; on = t - T + .01; mix(); } }
    }
    c.fillStyle = 'rgba(0,0,0,.12)'; for (let i = 0; i < CH; i += 6) c.fillRect(0, i, CW, 2);
  };
  const run = ticker(dt => {
    t += dt; if (drag) y += (goal - y) * Math.min(1, dt * 26); else { vy += ((goal - y) * 260 - vy * 20) * dt; y += vy * dt; } jolt *= Math.exp(-7 * dt); if (inn && !drag) goal = travel();
    const idle = !inn && !drag && !kit.reduce ? Math.sin(t * 1.6) * 5 - 5 : 0; tilt = jolt * Math.sin(t * 46) * 1.4; cart.style.transform = `translate(-50%,${(y + idle).toFixed(1)}px) rotate(${tilt.toFixed(2)}deg)`; led.className = kind && t > on ? (kind === 'bad' ? 'bad' : 'on') : ''; paint();
    if (puff.length) { let p = well.querySelector('canvas'); if (!p) { p = document.createElement('canvas'); well.appendChild(p); } const w = p.width = well.clientWidth, h = p.height = well.clientHeight, g = p.getContext('2d'), b = cart.offsetTop + cart.clientHeight; puff = puff.filter(q => (q.l -= dt * 1.1) > 0); for (const q of puff) { q.x += q.vx * dt; q.y += q.vy * dt * .25; g.fillStyle = `rgba(200,200,205,${q.l * .5})`; const s = 2 + (1 - q.l) * 7; g.fillRect(w / 2 + (q.x - .5) * cart.clientWidth, b - 12 + (q.y - 1) * 120, s, s); } if (!puff.length) p.remove(); }
  });
  paint(); return { run };
};
