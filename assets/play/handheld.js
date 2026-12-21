import { ticker } from './play.js';

/* MRCH: the handheld from the mockup, switched on. Restock is a small game
   made for it: catch the merch, spell M R C H, mind the knock-offs. */
const W = 110, H = 100, PAL = ['#86b05c', '#648f45', '#40672c', '#20361a'];
const LOGO = '#...................###############...........#####.......########.#########\n###.............##..################........#########.....########.#########\n#####.........####..#################.....#############...########.#########\n######......######..##################...###############..########.#########\n########..########..###################..###############..########.#########\n#########.########..###################.################..########.#########\n##################..###################.###############...##################\n##################..#################################.....##################\n##################..################################......##################\n##################..##################.###########........##################\n##################..##################.############.......##################\n##################..#################...#############.....##################\n##################..################....###############...##################\n##################..################....################..##################\n##################..#########.#######....###############..########.#########\n##################..#########.#######....###############..########.#########\n##################..#########.########....#############...########.#########\n##################..#########.#########....###########....########.#########\n##################..#########.#########......#######......########.#########'.split('\n');
const FONT = { A: '257555', B: '656556', C: '744447', D: '655556', E: '746447', F: '746444', G: '745557', H: '557555', I: '722227', J: '111157', K: '556655', L: '444447', M: '577555', N: '655555', O: '755557', P: '757444', Q: '755761', R: '756655', S: '747117', T: '722222', U: '555557', V: '555552', W: '555775', X: '552255', Y: '557222', Z: '712447', 0: '755557', 1: '262227', 2: '717447', 3: '717117', 4: '557111', 5: '747117', 6: '747557', 7: '711222', 8: '757557', 9: '757117', ' ': '000000', '!': '222202', '+': '027200', '-': '007000', '.': '000002', ':': '020020' };
const ART = {
  card: ['.#######.', '.#.....#.', '.#.###.#.', '.#.###.#.', '.#.###.#.', '.#.....#.', '.#.###.#.', '.#.....#.', '.#######.'],
  disc: ['..#####..', '.#.....#.', '#...#...#', '#..###..#', '#.##.##.#', '#..###..#', '#...#...#', '.#.....#.', '..#####..'],
  rose: ['...###...', '..#.#.#..', '..##.##..', '..#.#.#..', '...###...', '....#.#..', '..#.###..', '..###....', '....#....'],
  robo: ['....#....', '.#######.', '.#.....#.', '.#.#.#.#.', '.#.....#.', '.#.###.#.', '.#######.', '..#...#..', '.##...##.'],
  gift: ['..##.##..', '...###...', '#########', '#...#...#', '#########', '#...#...#', '#...#...#', '#...#...#', '#########'],
  fake: ['.#######.', '#########', '##..#..##', '##..#..##', '####.####', '#########', '.#######.', '.#.#.#.#.', '.#.#.#.#.'],
};
const GOOD = ['card', 'disc', 'rose', 'robo', 'gift'], HEART = ['.#.#.', '#####', '#####', '.###.', '..#..'];
export default async (stage, kit) => {
  const root = document.createElement('div'); root.className = 'hh-w';
  root.innerHTML = `<div class="hh" tabindex="0" role="group" aria-label="Restock, a small game. Left and right arrows move, space dashes, enter starts."><img src="${kit.IMG}play/mrch-dev.webp" alt="" draggable="false"><canvas class="hh-s" width="${W}" height="${H}"></canvas><i class="hh-g"></i><button type="button" class="hh-l" data-k="l" aria-label="Left"></button><button type="button" class="hh-r" data-k="r" aria-label="Right"></button><button type="button" class="hh-b" data-k="a" aria-label="B, dash"></button><button type="button" class="hh-a" data-k="a" aria-label="A, dash"></button><button type="button" class="hh-e" data-k="m" aria-label="Select, sound on or off"></button><button type="button" class="hh-t" data-k="s" aria-label="Start"></button></div>`;
  stage.appendChild(root); const dev = root.querySelector('.hh'), c = root.querySelector('canvas').getContext('2d'), pic = root.querySelector('img'); await pic.decode?.().catch(() => {});
  const KEY = 'doom-restock'; let best = 0; try { best = +localStorage.getItem(KEY) || 0; } catch (e) {}
  const down = {}; let mode = 'title', t = 0, px = W / 2, vx = 0, dash = 0, cool = 0, items = [], next = 1, score = 0, lives = 3, word = 0, bits = [], shake = 0, flash = '', ft = 0, sound = true, lvl = 0, wait = 0;
  const bip = (f, d = .07, v = .06, to = f, w = 0) => sound && kit.tone(f, d, v, 'square', to, w), box = (x, y, w, h, s) => { c.fillStyle = PAL[s]; c.fillRect(x | 0, y | 0, w, h); };
  const text = (s, x, y, col = 3, mid = false, k = 1) => { s = String(s).toUpperCase(); if (mid) x -= (s.length * 4 - 1) * k / 2; x = Math.round(x); c.fillStyle = PAL[col]; for (const ch of s) { const g = FONT[ch] || FONT[' ']; for (let r = 0; r < 6; r++) for (let q = 0; q < 3; q++) if (+g[r] & (4 >> q)) c.fillRect(x + q * k, y + r * k, k, k); x += 4 * k; } };
  const art = (a, x, y, col = 3) => { x = Math.round(x); y = Math.round(y); c.fillStyle = PAL[col]; a.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] === '#') c.fillRect(x + i, y + j, 1, 1); }); };
  const pop = (x, y, n, s = 34) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28; bits.push({ x, y, vx: Math.cos(a) * s * Math.random(), vy: Math.sin(a) * s * Math.random() - 18, l: .5 + Math.random() * .4 }); } }, say = s => { flash = s; ft = 1.1; };
  const begin = () => { mode = 'play'; items = []; bits = []; score = word = lvl = 0; lives = 3; px = W / 2; vx = 0; next = .5; wait = .6; [523, 659, 784, 1047].forEach((f, i) => bip(f, .09, .06, f, i * .08)); kit.hint('Catch the merch. Mind the knock-offs'); };
  const over = () => { mode = 'over'; wait = .9; if (score > best) { best = score; try { localStorage.setItem(KEY, best); } catch (e) {} say('New best'); } [392, 330, 262, 196].forEach((f, i) => bip(f, .16, .07, f * .96, i * .14)); kit.hint('Press start to go again'); };
  const hurt = () => { lives--; shake = .3; bip(150, .22, .1, 60); if (lives <= 0) over(); };
  const press = k => { if (k === 's') { if (mode !== 'play' && wait <= 0) begin(); else if (mode === 'play' && wait <= 0) { mode = 'pause'; kit.hint('Paused'); } else if (mode === 'pause') mode = 'play'; } else if (k === 'm') { sound = !sound; say(sound ? 'Sound on' : 'Sound off'); bip(880); } else if (k === 'a') { if (mode === 'play' && cool <= 0) { const d = down.l ? -1 : down.r ? 1 : Math.sign(vx) || 1; dash = .13; vx = d * 230; cool = .45; bip(300, .1, .05, 900); } else if ((mode === 'title' || mode === 'over') && wait <= 0) begin(); } };
  const drop = () => {
    lvl += .02; const bad = Math.random() < Math.min(.34, .12 + lvl * .16), let_ = !bad && Math.random() < .3; items.push({ k: bad ? 'fake' : let_ ? 'L' : GOOD[Math.random() * 5 | 0], ch: 'MRCH'[word], x: 8 + Math.random() * (W - 25), y: 9, v: 24 + Math.min(44, lvl * 26) + Math.random() * 9 }); next = Math.max(.42, 1.15 - lvl * .42) * (.75 + Math.random() * .5);
  };
  const step = dt => {
    t += dt; wait -= dt; ft -= dt; shake = Math.max(0, shake - dt); cool -= dt; bits = bits.filter(b => { b.l -= dt; b.vy += 90 * dt; b.x += b.vx * dt; b.y += b.vy * dt; return b.l > 0; });
    if (mode !== 'play') return; dash -= dt; const ax = (down.r ? 1 : 0) - (down.l ? 1 : 0); if (dash <= 0) vx += (ax * 88 - vx) * Math.min(1, dt * 14); px += vx * dt; if (px < 9) { px = 9; vx = 0; } if (px > W - 9) { px = W - 9; vx = 0; }
    if (wait <= 0) next -= dt; if (next <= 0) drop();
    items = items.filter(i => {
      i.y += i.v * dt; if (i.y + 9 > 80 && i.y < 86 && Math.abs(i.x + 4.5 - px) < 12) {
        if (i.k === 'fake') { pop(px, 80, 14); say('Knock-off!'); hurt(); return false; }
        if (i.k === 'L') { if (i.ch === 'MRCH'[word]) { word++; score += 5; bip(660 + word * 110, .1, .07); if (word === 4) { word = 0; score += 50; say('Restocked +50'); pop(px, 60, 40, 70); [784, 988, 1175, 1568].forEach((f, n) => bip(f, .1, .06, f, n * .07)); } } else score += 2; } else { score += 10; bip(740, .06, .06, 990); } pop(i.x + 4, 80, 6); return false;
      } if (i.y > 84) { if (i.k !== 'fake' && i.k !== 'L') { pop(i.x + 4, 90, 8); hurt(); } return false; } return true;
    });
  };
  const draw = () => {
    c.setTransform(1, 0, 0, 1, shake > 0 ? Math.round(Math.sin(t * 90) * 1.6) : 0, 0); box(-2, 0, W + 4, H, 0);
    if (mode === 'title') { for (let i = 0; i < 7; i++) { const a = ART[GOOD[i % 5]], y = (t * (9 + i * 2.3) + i * 41) % 125 - 12; art(a, 4 + i * 15.4, y, 1); } const y = 30 + Math.round(Math.sin(t * 2) * 2); box(14, y - 4, 83, 28, 0); LOGO.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] === '#') { c.fillStyle = PAL[3]; c.fillRect(17 + i, y + j, 1, 1); } }); text('Restock', W / 2, 60, 3, true); if (t % 1 < .62) text('Press start', W / 2, 74, 3, true); if (best) text('Best ' + best, W / 2, 90, 2, true); }
    else {
      for (let y = 22; y < 84; y += 20) { box(0, y, W, 1, 1); for (let x = (y * 3) % 17; x < W; x += 22) box(x, y - 4, 5, 4, 1); } box(0, 90, W, 1, 3); for (let x = 0; x < W; x += 4) box(x, 92 + (x >> 2) % 2 * 3, 2, 1, 2);
      for (const i of items) if (i.k === 'L') { box(i.x, i.y, 9, 9, 3); c.fillStyle = PAL[0]; const g = FONT[i.ch]; for (let r = 0; r < 6; r++) for (let q = 0; q < 3; q++) if (+g[r] & (4 >> q)) c.fillRect(Math.round(i.x) + 3 + q, Math.round(i.y) + 2 + r, 1, 1); } else art(ART[i.k], i.x, i.y, i.k === 'fake' && t % .3 < .12 ? 2 : 3);
      const x = Math.round(px); box(x - 10, 80, 20, 10, 3); box(x - 9, 81, 18, 8, 1); box(x - 5, 76, 1, 5, 3); box(x + 4, 76, 1, 5, 3); box(x - 4, 75, 8, 1, 3); 'MRCH'.split('').forEach((l, i) => i < 4 && box(x - 7 + i * 4, 84, 2, 2, 3)); if (dash > 0) for (let i = 1; i < 4; i++) box(x - Math.sign(vx) * (10 + i * 4), 82 + i, 3, 1, 2);
      box(0, 0, W, 9, 3); text(String(score).padStart(4, '0'), 3, 2, 0); 'MRCH'.split('').forEach((l, i) => text(l, 40 + i * 7, 2, i < word ? 0 : 2)); for (let i = 0; i < 3; i++) art(HEART, W - 21 + i * 7, 2, i < lives ? 0 : 2);
      if (mode !== 'play') { box(16, 34, 78, 34, 3); box(17, 35, 76, 32, 0); text(mode === 'pause' ? 'Paused' : 'Sold out', W / 2, 39, 3, true); text(mode === 'pause' ? 'Press start' : 'Score ' + score, W / 2, 49, 3, true); if (mode === 'over') text('Best ' + best, W / 2, 58, 2, true); }
    }
    for (const b of bits) box(b.x, b.y, 1, 1, 3); if (ft > 0) { const w = flash.length * 4 + 5; box(W / 2 - w / 2, 22, w, 10, 3); text(flash, W / 2, 24, 0, true); }
  };
  const btn = k => dev.querySelectorAll(`[data-k=${k}]`), set = (k, v, el) => { if (v && !down[k]) press(k); down[k] = v; (el ? [el] : btn(k)).forEach(b => b.classList.toggle('dn', v)); };
  dev.querySelectorAll('button').forEach(b => { const k = b.dataset.k; b.addEventListener('touchstart', e => e.preventDefault(), { passive: false }); b.addEventListener('pointerdown', e => { e.preventDefault(); kit.audio(); dev.focus({ preventScroll: true }); b.setPointerCapture(e.pointerId); set(k, true, b); }); const up = () => set(k, false, b); b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('click', e => { if (e.detail === 0) { press(k); } }); });
  const KEYS = { ArrowLeft: 'l', a: 'l', ArrowRight: 'r', d: 'r', ' ': 'a', z: 'a', x: 'a', ArrowUp: 'a', Enter: 's' };
  dev.addEventListener('keydown', e => { const k = KEYS[e.key.length === 1 ? e.key.toLowerCase() : e.key]; if (!k || e.target !== dev) return; e.preventDefault(); if (!e.repeat) { kit.audio(); set(k, true); } }); dev.addEventListener('keyup', e => { const k = KEYS[e.key.length === 1 ? e.key.toLowerCase() : e.key]; if (k) set(k, false); }); dev.addEventListener('blur', () => Object.keys(down).forEach(k => set(k, false)));
  root.querySelector('.hh-s').addEventListener('pointerdown', () => { kit.audio(); dev.focus({ preventScroll: true }); if (mode !== 'play') press('s'); });
  kit.button('Start', () => { kit.audio(); dev.focus({ preventScroll: true }); if (mode === 'play') return; press('s'); }); kit.hint('Press start. Arrow keys or the pad to move');
  draw(); const run = ticker(dt => { step(dt); draw(); });
  return { run(v) { run(v); if (!v && mode === 'play') mode = 'pause'; } };
};
