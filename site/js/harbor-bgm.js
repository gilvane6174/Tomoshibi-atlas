// 夜の港の音。はじめは鳴らない。見る人が選んだときだけ、その場で合成して鳴らす（音声ファイル・通信・保存はなし）。
// ・song：港の子守歌（ヘ長調。フェルトをかけたような、まるい音のピアノ。あたたかい和音と、遠い波）　・waves：波の音だけ　・off：なし
// 低いうなり・音程がすべる音・にごった鐘の音・急に大きい音は使わない。夜にひとりで聞いても、こわくならないように
(function () {
  'use strict';
  const G = window, D = document, mf = (m) => 440 * Math.pow(2, (m - 69) / 12), rr = (a, b) => a + (b - a) * Math.random();
  // 和音：[低音, 和音の音…]
  const CH = [[41, 57, 60, 65, 69], [40, 55, 60, 64, 67], [38, 57, 60, 65, 69], [46, 57, 62, 65, 69], [45, 57, 60, 65, 72], [46, 58, 62, 65, 70], [43, 58, 62, 65, 70], [48, 55, 58, 60, 65]];
  // 旋律：和音ごとの [何拍目, 高さ]。A は語りかけるように、B は少し高く
  const A = [[[0, 69], [1.5, 72], [2, 72]], [[0, 67], [1, 69], [2, 72]], [[0, 77], [1.5, 76], [2, 72]], [[0, 69], [1, 70], [2, 74]], [[0, 72], [1.5, 69], [2, 65]], [[0, 70], [1, 69], [2, 65]], [[0, 67], [1, 70], [2, 74]], [[0, 72], [2.5, 70], [3.2, 67]]];
  const B = [[[0, 81], [1.5, 79], [2, 77]], [[0, 76], [1.5, 77], [2, 79]], [[0, 77], [1.5, 76], [2, 74]], [[0, 74], [1, 77], [2, 81]], [[0, 79], [1.5, 77], [2, 72]], [[0, 74], [1, 72], [2, 70]], [[0, 70], [1, 69], [2, 67]], [[0, 65], [2, 64]]];
  function make(ac, dest) {
    const sr = ac.sampleRate, gain = (v, to) => { const g = ac.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
    const master = gain(0, null), comp = ac.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 3; comp.attack.value = 0.02; comp.release.value = 0.5; master.connect(comp); comp.connect(dest);
    const ir = ac.createBuffer(2, sr * 5, sr); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let y = 0; for (let i = 0; i < d.length; i++) { y = y * 0.62 + (Math.random() * 2 - 1) * 0.38; d[i] = y * Math.exp(-i / sr / 1.5) * Math.min(1, i / sr / 0.02); } }
    const verb = ac.createConvolver(); verb.buffer = ir; verb.connect(gain(0.6, master)); const music = gain(0, master), send = gain(0.55, verb), mv = gain(0, null); music.connect(gain(1, mv)); mv.connect(send); mv.gain.value = 1;
    const sea = gain(0, master), nb = ac.createBuffer(2, sr * 7, sr); for (let c = 0; c < 2; c++) { const d = nb.getChannelData(c); let y = 0; for (let i = 0; i < d.length; i++) { y = y * 0.97 + (Math.random() * 2 - 1) * 0.03; d[i] = y * 5; } const n = sr * 0.5 | 0; for (let i = 0; i < n; i++) { const t = i / n; d[i] = d[i] * t + d[d.length - n + i] * (1 - t); } }
    const wave = (f, g, hz, ph, off) => { const s = ac.createBufferSource(); s.buffer = nb; s.loop = true; s.loopEnd = 6.5; const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = f; lp.Q.value = 0.2; const v = gain(g, sea), l = ac.createOscillator(), lg = gain(g * 0.78, v.gain); l.frequency.value = hz; l.connect(lg); const lf = gain(f * 0.45, lp.frequency); l.connect(lf); s.connect(lp); lp.connect(v); l.start(ph); s.start(0, off); };
    // ひとつの音：丸い立ち上がりと、ゆっくりした消え方
    const piano = (m, t, v) => { const f = mf(m), lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.3; lp.frequency.setValueAtTime(Math.min(3200, 700 + f * 2.4), t); lp.frequency.setTargetAtTime(420 + f, t, 0.7); lp.connect(music); const long = 3.6 * Math.pow(2, (60 - m) / 30); [[1, 1, 1], [2, 0.3, 0.6], [3, 0.1, 0.4], [4, 0.035, 0.28]].forEach(([k, a, d]) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f * k * (1 + 0.0002 * k * k); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * a, t + 0.018); g.gain.setTargetAtTime(0, t + 0.02, long * d / 3); o.connect(g).connect(lp); o.start(t); o.stop(t + long * d * 1.9 + 0.3); }); };
    const pad = (m, t, len, v) => { for (const s of [-4, 4]) { const o = ac.createOscillator(), g = ac.createGain(), lp = ac.createBiquadFilter(); o.type = 'triangle'; o.frequency.value = mf(m); o.detune.value = s; lp.type = 'lowpass'; lp.frequency.value = 760; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 2.2); g.gain.setValueAtTime(v, t + len - 0.2); g.gain.linearRampToValueAtTime(0, t + len + 2.8); o.connect(lp).connect(g).connect(music); o.start(t); o.stop(t + len + 3); } };
    wave(620, 0.11, 0.083, 0, 0); wave(1100, 0.035, 0.061, 3, 2.4); wave(300, 0.09, 0.047, 1, 4.1);
    const beat = 1.08; let n = 0, at = -1;
    // t0〜until の音を予約する。四つのまわりで、少しずつ表情が変わる（四つめは、旋律を休む）
    const step = (now, until) => { if (at < now) at = now + 0.15; while (at < until) { const c = CH[n % 8], v = (n >> 3) % 4, t = at, w = () => rr(-0.014, 0.014), last = n % 8 === 7;
      c.slice(1).forEach((m) => pad(m, t, beat * 4, v ? 0.0105 : 0.007)); pad(c[0], t, beat * 4, 0.016); piano(c[0], t + 0.004, 0.085);
      [[0.5, 1], [1, 2], [1.5, 3], [2.5, 4], [3, 3], [3.5, 2]].forEach(([b, i]) => piano(c[i], t + b * beat + w(), 0.03 + (i === 4 ? 0.006 : 0)));
      if (v < 3) for (const [b, m] of (v === 1 ? B : A)[n % 8]) { const s = 0.098 * rr(0.9, 1.06) * (last ? 0.85 : 1); piano(m, t + b * beat + w() + 0.01, s); if (v === 2) piano(m - 12, t + b * beat + 0.02, s * 0.36); }
      else if (n % 2 === 0) { piano(c[4] + 12, t + beat * 1.02, 0.03); piano(c[3] + 12, t + beat * 2.1, 0.024); }
      at += beat * 4 * (last ? 1.06 : 1); n++; } };
    return { master, music, sea, step, restart: () => { at = -1; } };
  }
  let ac = null, K = null, mode = 'off', tm = 0, st = 0;
  const tick = () => { if (K && mode === 'song' && ac.state === 'running') K.step(ac.currentTime, ac.currentTime + 2.6); };
  function set(m) { // 選んだときの、その一回の操作の中で呼ぶ
    if (m !== 'off' && !ac) { const AC = G.AudioContext || G.webkitAudioContext; if (!AC) return false; try { ac = new AC(); K = make(ac, ac.destination); } catch { ac = null; return false; } }
    const was = mode; mode = m; if (!ac) return true; clearTimeout(st); if (m !== 'off') ac.resume(); const t = ac.currentTime, to = (g, v, s) => { g.cancelScheduledValues(t); g.setTargetAtTime(v, t, s); };
    to(K.master.gain, m === 'off' ? 0 : 1, m === 'off' ? 0.4 : 1.2); to(K.music.gain, m === 'song' ? 1 : 0, 0.8); to(K.sea.gain, m === 'waves' ? 1 : 0.34, 1); if (m === 'song' && was !== 'song') K.restart(); clearInterval(tm); if (m === 'song') { tm = setInterval(tick, 500); tick(); ac.addEventListener('statechange', tick, { once: true }); } if (m === 'off') st = setTimeout(() => { if (mode === 'off') ac.suspend(); }, 2600); return true;
  }
  D.addEventListener('visibilitychange', () => { if (ac && mode !== 'off') { if (D.hidden) ac.suspend(); else ac.resume(); } });
  addEventListener('pagehide', () => { if (ac) ac.suspend(); });
  G.HarborSound = { set, now: () => mode, make };
})();
