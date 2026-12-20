import { canvas2d, loop, reduce, INK } from './lab.js';

export default {
  controls: [
    { type: 'buttons', items: [['mic', 'Use microphone'], ['pause', 'Pause track']] },
    { type: 'file', id: 'track', label: 'Or load an audio file', accept: 'audio/*' },
    { type: 'range', id: 'gain', label: 'Sensitivity', min: 0.2, max: 4, step: 0.05, value: 1.4 },
    { type: 'range', id: 'rings', label: 'Rings', min: 1, max: 12, step: 1, value: 5 },
    { type: 'range', id: 'smooth', label: 'Smoothing', min: 0, max: 0.95, step: 0.01, value: 0.8 },
    INK,
  ],
  mount(stage, p) {
    const s = canvas2d();
    let ac = null, an = null, data = null, wave = null, stream = null, audio = null, srcNode = null;
    const hint = document.createElement('p'); hint.className = 'hint m'; hint.style.top = '88%'; stage.appendChild(hint);
    const say = t => hint.textContent = t;
    say('Turn on the microphone or load a track from the control panel');
    const ensure = () => {
      if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); an = ac.createAnalyser(); an.fftSize = 1024; data = new Uint8Array(an.frequencyBinCount); wave = new Uint8Array(an.fftSize); }
      an.smoothingTimeConstant = p.smooth;
      return ac.resume();
    };
    const detach = () => { try { srcNode?.disconnect(); an?.disconnect(); } catch (e) {} stream?.getTracks().forEach(t => t.stop()); stream = null; audio?.pause(); };
    let t = 0;
    const stop = loop(() => {
      const { ctx, w, h } = s, cx = w / 2, cy = h / 2, R = Math.min(w, h) * .32;
      ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fillRect(0, 0, w, h);
      if (!reduce) t += .01;
      const live = an && (stream || (audio && !audio.paused));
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
        if (a === 'pause') { if (audio) { audio.paused ? audio.play() : audio.pause(); btn.textContent = audio.paused ? 'Play track' : 'Pause track'; } return; }
        try {
          await ensure(); detach();
          stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          srcNode = ac.createMediaStreamSource(stream); srcNode.connect(an); say('');
        } catch (e) { say('The microphone isn’t available here. Load an audio file instead.'); }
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
