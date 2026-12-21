import { canvas2d, loop, reduce, INK } from './core.js';

export default {
  controls: [
    { type: 'buttons', items: [['beat', 'Play a loop'], ['mic', 'Use microphone'], ['pause', 'Pause track']] },
    { type: 'file', id: 'track', label: 'Or load an audio file', accept: 'audio/*' },
    { type: 'range', id: 'gain', label: 'Sensitivity', min: 0.2, max: 4, step: 0.05, value: 1.4 },
    { type: 'range', id: 'rings', label: 'Rings', min: 1, max: 12, step: 1, value: 5 },
    { type: 'range', id: 'smooth', label: 'Smoothing', min: 0, max: 0.95, step: 0.01, value: 0.8 },
    INK,
  ],
  mount(stage, p, opt = {}) {
    const s = canvas2d(stage);
    let ac = null, an = null, data = null, wave = null, stream = null, audio = null, srcNode = null;
    const hint = document.createElement('p'); hint.className = 'hint m'; hint.style.top = '88%'; stage.appendChild(hint);
    const say = t => hint.textContent = t;
    say(opt.quiet ? '' : 'Click to play a loop, or use your own track');
    const ensure = () => {
      if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); an = ac.createAnalyser(); an.fftSize = 1024; data = new Uint8Array(an.frequencyBinCount); wave = new Uint8Array(an.fftSize); }
      an.smoothingTimeConstant = p.smooth;
      return ac.resume();
    };
    /* a small beat made on the spot: kick, hat, bass and a chord */
    let beat = 0, bar = 0, nextT = 0, bus = null, nz = null;
    const hitAt = (t0, i) => {
      const env = (g, a, d) => { g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(a, t0 + .004); g.gain.exponentialRampToValueAtTime(.0001, t0 + d); };
      const osc = (type, f, a, d, f2) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t0); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + .11); env(g, a, d); o.connect(g); g.connect(bus); o.start(t0); o.stop(t0 + d + .05); };
      const st = i % 16, ch = [[45, 60, 64, 67], [41, 60, 65, 69], [48, 59, 64, 67], [43, 59, 62, 67]][Math.floor(i / 16) % 4], hz = m => 440 * Math.pow(2, (m - 69) / 12);
      if (st % 4 === 0) osc('sine', 150, .9, .28, 44);
      if (st % 2 === 1 || st === 14) { const n = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter(); n.buffer = nz; f.type = 'highpass'; f.frequency.value = 7000; env(g, st % 4 === 3 ? .16 : .08, .06); n.connect(f); f.connect(g); g.connect(bus); n.start(t0); n.stop(t0 + .1); }
      if ([0, 3, 6, 10, 13].includes(st)) osc('triangle', hz(ch[0]) * (st === 13 ? 2 : 1), .34, .24);
      if (st === 4 || st === 10) ch.slice(1).forEach(m => osc('sine', hz(m + 12), .09, .7));
    };
    const stopBeat = () => { clearInterval(beat); beat = 0; if (bus) { try { bus.disconnect(); } catch (e) {} bus = null; } };
    const playBeat = async () => {
      await ensure(); detach(); if (!nz) { nz = ac.createBuffer(1, ac.sampleRate * .2, ac.sampleRate); const d = nz.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
      bus = ac.createGain(); bus.gain.value = .55; bus.connect(an); an.connect(ac.destination); bar = 0; nextT = ac.currentTime + .06; say('');
      beat = setInterval(() => { while (nextT < ac.currentTime + .25) { hitAt(nextT, bar++); nextT += 60 / 104 / 4; } }, 60);
    };
    const btnBeat = () => document.querySelector('[data-a=beat]');
    const toggleBeat = async () => { if (beat) stopBeat(); else await playBeat(); const b = btnBeat(); if (b) b.textContent = beat ? 'Stop the loop' : 'Play a loop'; };
    if (!opt.quiet) stage.addEventListener('pointerdown', () => { if (beat || (!stream && !(audio && !audio.paused))) toggleBeat(); });
    const detach = () => { stopBeat(); const b = btnBeat(); if (b) b.textContent = 'Play a loop'; try { srcNode?.disconnect(); an?.disconnect(); } catch (e) {} stream?.getTracks().forEach(t => t.stop()); stream = null; audio?.pause(); };
    let t = 0;
    const stop = loop(() => {
      const { ctx, w, h } = s, cx = w / 2, cy = h / 2, R = Math.min(w, h) * .32;
      ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fillRect(0, 0, w, h);
      if (!reduce) t += .01;
      const live = an && (beat || stream || (audio && !audio.paused));
      if (live) { an.getByteFrequencyData(data); an.getByteTimeDomainData(wave); }
      const n = p.rings, bins = 160;
      ctx.globalCompositeOperation = 'lighter';
      for (let r = 0; r < n; r++) {
        const base = R * (.35 + .65 * (r + 1) / n);
        ctx.beginPath();
        for (let i = 0; i <= bins; i++) {
          const a = i / bins * Math.PI * 2 - Math.PI / 2;
          const bi = Math.floor(Math.abs(Math.sin(i / bins * Math.PI)) * (data ? data.length * .55 : 1));
          const v = live ? data[bi] / 255 : (Math.sin(a * 3 + t * 2 + r) * .5 + .5) * .25;
          const rad = base + v * R * .45 * p.gain * (1 - r / (n + 2));
          const x = cx + Math.cos(a) * rad, y = cy + Math.sin(a) * rad;
          i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        }
        ctx.closePath();
        ctx.strokeStyle = `rgba(255,255,255,${.35 + .65 * (r + 1) / n})`;
        ctx.lineWidth = 1.3; ctx.stroke();
      }
      if (live) {
        ctx.beginPath();
        for (let i = 0; i < wave.length; i += 4) {
          const x = w * .15 + (i / wave.length) * w * .7, y = cy + (wave[i] - 128) / 128 * h * .12 * p.gain;
          i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        }
        ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 1; ctx.stroke();
      }
      ctx.globalCompositeOperation = 'source-over';
      s.present(p.ink);
    });
    return {
      set(id, v) { if (id === 'smooth' && an) an.smoothingTimeConstant = v; },
      async action(a, btn) {
        if (a === 'beat') return toggleBeat();
        if (a === 'pause') { if (audio) { audio.paused ? audio.play() : audio.pause(); btn.textContent = audio.paused ? 'Play track' : 'Pause track'; } return; }
        try {
          await ensure(); detach();
          stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          srcNode = ac.createMediaStreamSource(stream); srcNode.connect(an); say('');
        } catch (e) { say('The microphone isn’t available here. Play the loop or load an audio file instead.'); }
      },
      async file(id, f) {
        await ensure(); detach();
        audio = new Audio(URL.createObjectURL(f)); audio.loop = true;
        srcNode = ac.createMediaElementSource(audio); srcNode.connect(an); an.connect(ac.destination);
        try { await audio.play(); say(''); } catch (e) { say('Press Play track to start'); }
      },
      destroy() { stop(); detach(); ac?.close(); s.ro.disconnect(); }
    };
  }
};
