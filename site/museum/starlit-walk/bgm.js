// 吉岡美術館 展示ごとの音楽（歌詞なし・その場で合成する環境音楽）。
// 星空の散歩道の専用の写し（preset "starlit"：夜空の子守歌）。共有の ../museum-bgm.js は変えていない。
// ・音は最初は鳴らない。「音：なし」ボタンを押したときだけ鳴る（押すたびに入・切）。
// ・音はすべてこの場で合成する。音声ファイル・外部の読み込み・保存・通信はない。innerHTML は使わない。
// ・ページを隠すと止まり、戻すと続きから鳴る。急に大きな音は出さない。
(function () {
  'use strict';
  const D = document;
  const cs = D.currentScript;
  const PRESET = cs && cs.dataset ? cs.dataset.preset : '';
  const ctrl = D.getElementById('ctrl');
  if (!ctrl || !PRESET) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  const EN = (D.documentElement.lang || '').toLowerCase().startsWith('en');
  const LABEL = EN ? ['Sound: off', 'Sound: on'] : ['音：なし', '音：あり'];

  const btn = D.createElement('button');
  btn.type = 'button'; btn.id = 'bgmBtn';
  btn.setAttribute('aria-pressed', 'false');
  btn.textContent = LABEL[0];
  btn.title = EN ? 'Play or stop the music of this exhibit (no lyrics)' : 'この展示の音楽（歌詞なし）を鳴らす・止める';
  const pz = D.getElementById('pause');
  if (pz && pz.parentNode === ctrl) ctrl.insertBefore(btn, pz.nextSibling); else ctrl.appendChild(btn);

  let ctx = null, master = null, bus = null, verb = null, echo = null, noiseBuf = null, timer = 0, on = false, stopT = 0;
  const R = Math.random;
  const rr = (a, b) => a + (b - a) * R();
  const pick = (arr) => arr[Math.floor(R() * arr.length)];
  const mf = (m) => 440 * Math.pow(2, (m - 69) / 12);

  // ---------- 基本の部品 ----------
  function makeIR(sec, decay) {
    const sr = ctx.sampleRate, n = Math.floor(sec * sr);
    const b = ctx.createBuffer(2, n, sr);
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c);
      let lp = 0;
      for (let i = 0; i < n; i++) {
        const t = i / sr;
        lp = lp * 0.55 + (R() * 2 - 1) * 0.45;
        d[i] = (t < 0.012 ? 0 : lp) * Math.exp(-t / decay);
      }
    }
    return b;
  }
  function build() {
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18; comp.ratio.value = 3; comp.attack.value = 0.02; comp.release.value = 0.4;
    master.connect(comp); comp.connect(ctx.destination);
    bus = ctx.createGain(); bus.gain.value = 1; bus.connect(master);
    verb = ctx.createConvolver(); verb.buffer = makeIR(4.5, 1.1);
    const vg = ctx.createGain(); vg.gain.value = 0.55; verb.connect(vg); vg.connect(master);
    const dl = ctx.createDelay(2.0); dl.delayTime.value = 0.42;
    const fb = ctx.createGain(); fb.gain.value = 0.38;
    const dlp = ctx.createBiquadFilter(); dlp.type = 'lowpass'; dlp.frequency.value = 2400;
    dl.connect(dlp); dlp.connect(fb); fb.connect(dl);
    const eo = ctx.createGain(); eo.gain.value = 0.6; dlp.connect(eo); eo.connect(bus); eo.connect(verb);
    echo = dl;
    const n = ctx.sampleRate * 3;
    noiseBuf = ctx.createBuffer(1, n, ctx.sampleRate);
    const nd = noiseBuf.getChannelData(0);
    for (let i = 0; i < n; i++) nd[i] = R() * 2 - 1;
  }
  // 出口：dry と reverb と echo の量
  function out(node, o) {
    o = o || {};
    const g = ctx.createGain(); g.gain.value = 1;
    node.connect(g);
    g.connect(bus);
    if (o.rv !== 0) { const s = ctx.createGain(); s.gain.value = o.rv == null ? 0.5 : o.rv; g.connect(s); s.connect(verb); }
    if (o.ec) { const s = ctx.createGain(); s.gain.value = o.ec; g.connect(s); s.connect(echo); }
    return g;
  }
  function env(g, t, a, peak, d, r) {
    const p = g.gain;
    p.cancelScheduledValues(t); p.setValueAtTime(0.0001, t);
    p.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t + Math.max(a, 0.004));
    p.setTargetAtTime(0.0001, t + a + d, r / 3);
  }
  // 単音（減衰する音）: kind = box（オルゴール）, bell（鐘）, glass（グラス）, kalimba, piano, plip（水滴）, reed（古いレコードの笛）
  function note(freq, t, kind, gain, o) {
    o = o || {};
    const parts = {
      box: [[1, 1, 1.4], [2, 0.32, 0.5], [3.01, 0.12, 0.3], [5.97, 0.05, 0.15]],
      bell: [[1, 1, 3.5], [2.76, 0.35, 1.6], [5.4, 0.16, 0.8], [0.5, 0.25, 4]],
      glass: [[1, 1, 2.6], [2.32, 0.28, 1.2], [4.25, 0.1, 0.6]],
      kalimba: [[1, 1, 1.1], [5.9, 0.12, 0.12], [2, 0.12, 0.4]],
      piano: [[1, 1, 2.2], [2, 0.42, 1.4], [3, 0.2, 0.9], [4, 0.1, 0.6]],
      plip: [[1, 1, 0.09]],
      reed: [[1, 1, 0.5], [2, 0.5, 0.45], [3, 0.35, 0.4], [4, 0.2, 0.35]],
    }[kind] || [[1, 1, 1]];
    const wob = o.wob || 0;
    const sum = ctx.createGain(); sum.gain.value = 1;
    let filt = null;
    if (o.lp) { filt = ctx.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = o.lp; sum.connect(filt); }
    out(filt || sum, o);
    const dur = o.dur || 0;
    for (const [mul, amp, dec] of parts) {
      const os = ctx.createOscillator(); os.type = 'sine';
      os.frequency.setValueAtTime(freq * mul, t);
      if (kind === 'plip') os.frequency.exponentialRampToValueAtTime(freq * 0.55, t + 0.06);
      if (wob) os.detune.setValueAtTime(wob, t);
      const g = ctx.createGain();
      const life = kind === 'reed' ? Math.max(dur, 0.2) : dec * 1.0;
      if (kind === 'reed') {
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(gain * amp, t + 0.03);
        g.gain.setValueAtTime(gain * amp, t + life);
        g.gain.exponentialRampToValueAtTime(0.0001, t + life + 0.12);
      } else env(g, t, 0.004, gain * amp, 0, life);
      os.connect(g); g.connect(sum);
      os.start(t); os.stop(t + (kind === 'reed' ? life + 0.2 : life * 4 + 0.2));
    }
  }
  // 持続音（ゆっくり入って抜ける）
  function tone(freq, t, dur, gain, o) {
    o = o || {};
    const os = ctx.createOscillator(); os.type = o.type || 'sine';
    os.frequency.setValueAtTime(freq, t);
    if (o.to) os.frequency.exponentialRampToValueAtTime(o.to, t + dur * (o.glideAt || 0.8));
    if (o.det) os.detune.value = o.det;
    let src = os;
    if (o.vib) {
      const l = ctx.createOscillator(); l.frequency.value = o.vibHz || 5;
      const lg = ctx.createGain(); lg.gain.value = o.vib; l.connect(lg); lg.connect(os.detune);
      l.start(t); l.stop(t + dur + 0.5);
    }
    let node = src;
    if (o.lp) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; f.Q.value = o.q || 0.7; node.connect(f); node = f; }
    const g = ctx.createGain(); g.gain.value = 0;
    const a = o.a == null ? Math.min(2, dur * 0.4) : o.a, r = o.r == null ? Math.min(2.5, dur * 0.5) : o.r;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + a);
    g.gain.setValueAtTime(gain, t + Math.max(a, dur - r));
    g.gain.linearRampToValueAtTime(0, t + dur);
    node.connect(g); out(g, o);
    os.start(t); os.stop(t + dur + 0.05);
  }
  // 雑音の一音（叩く・軋む・パチッ）
  function burst(t, freq, q, gain, len, o) {
    o = o || {};
    const s = ctx.createBufferSource(); s.buffer = noiseBuf;
    const f = ctx.createBiquadFilter(); f.type = o.type || 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    const g = ctx.createGain(); env(g, t, o.a || 0.002, gain, 0, len);
    s.connect(f); f.connect(g); out(g, o);
    s.start(t, R() * 2); s.stop(t + len * 4 + 0.1);
  }
  // ずっと鳴る層（風・波・ハム）
  function layerNoise(o) {
    const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    const f = ctx.createBiquadFilter(); f.type = o.type || 'lowpass'; f.frequency.value = o.freq; f.Q.value = o.q || 0.7;
    const g = ctx.createGain(); g.gain.value = o.gain;
    s.connect(f); f.connect(g);
    if (o.lfo) {
      const l = ctx.createOscillator(); l.frequency.value = o.lfo;
      const lg = ctx.createGain(); lg.gain.value = o.gain * (o.depth || 0.8);
      l.connect(lg); lg.connect(g.gain); l.start();
    }
    if (o.flfo) {
      const l = ctx.createOscillator(); l.frequency.value = o.flfo;
      const lg = ctx.createGain(); lg.gain.value = o.fdepth || o.freq * 0.5;
      l.connect(lg); lg.connect(f.frequency); l.start();
    }
    out(g, { rv: o.rv == null ? 0.3 : o.rv });
    s.start();
  }
  function layerOsc(freqs, o) {
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp || 800; f.Q.value = o.q || 0.8;
    const g = ctx.createGain(); g.gain.value = o.gain;
    f.connect(g);
    if (o.flfo) {
      const l = ctx.createOscillator(); l.frequency.value = o.flfo;
      const lg = ctx.createGain(); lg.gain.value = o.fdepth || (o.lp || 800) * 0.4;
      l.connect(lg); lg.connect(f.frequency); l.start();
    }
    if (o.lfo) {
      const l = ctx.createOscillator(); l.frequency.value = o.lfo;
      const lg = ctx.createGain(); lg.gain.value = o.gain * (o.depth || 0.6);
      l.connect(lg); lg.connect(g.gain); l.start();
    }
    const oscs = [];
    freqs.forEach((fr, i) => {
      const os = ctx.createOscillator(); os.type = o.type || 'sine';
      os.frequency.value = fr; os.detune.value = (o.spread || 0) * (i % 2 ? 1 : -1) + rr(-3, 3);
      const og = ctx.createGain(); og.gain.value = 1 / freqs.length;
      os.connect(og); og.connect(f); os.start(); oscs.push(os);
    });
    out(g, { rv: o.rv == null ? 0.6 : o.rv });
    return {
      to(fs, t, glide) { oscs.forEach((os, i) => { if (fs[i]) os.frequency.setTargetAtTime(fs[i], t + S.t0, glide || 1.5); }); },
    };
  }

  // ---------- 展示ごとの曲 ----------
  // init(): ずっと鳴る層を作る。step(t, until): until までの出来事を予約する（何度も呼ばれる）。
  const P = {};
  let S = {};

  // 星空の散歩道：
  // 夜空の子守歌（変ホ長調、ゆっくりした三拍子）。あたたかい和音が、息をするように重なって入れかわり、オルゴールが短い旋律を歌う。
  // 高い所で、星がひとつ、またひとつ、小さく鳴る。遠くに、うすい波の音。
  // 低いうなり・音程がすべる音・にごった倍音の鐘・急に大きい音は使わない（夜にひとりで聞いても、こわくならないように）
  P.starlit = {
    vol: 1.0,
    init() {
      S.beat = 1.15; S.bar = S.beat * 6;
      // 和音：[低音, 和音の音…]
      S.A = [[39, 58, 62, 65, 67], [44, 56, 60, 63, 67], [43, 58, 63, 65, 70], [44, 56, 60, 63, 70], [41, 56, 60, 63, 67], [43, 55, 58, 63, 67], [46, 53, 58, 63, 65], [46, 53, 58, 62, 65]];
      // 旋律：和音ごとの [何拍目, 高さ]
      S.M = [[[0, 70], [2, 75], [3, 79]], [[0, 77], [2, 75], [3, 72]], [[0, 70], [2, 75], [3, 77], [4, 79]], [[0, 75], [3, 72]], [[0, 72], [2, 75], [3, 80]], [[0, 79], [2, 77], [3, 75]], [[0, 77], [2, 75], [3, 70]], [[0, 74], [2, 70]]];
      S.N = [[[0, 79], [3, 82]], [[0, 84], [2, 82], [3, 79]], [[0, 82], [2, 79], [3, 75]], [[0, 75], [2, 77], [3, 79]], [[0, 80], [2, 79], [3, 75]], [[0, 79], [2, 75], [3, 70]], [[0, 72], [2, 75], [3, 77]], [[0, 77], [3, 74]]];
      S.sec = S.sec | 0; S.ci = 0; S.ch = 0.3; S.cur = S.A[0]; S.now = []; S.star = 4;
      layerNoise({ type: 'lowpass', freq: 420, q: 0.3, gain: 0.011, lfo: 0.075, depth: 0.7, rv: 0.3 });
      const rel = () => ctx.currentTime - S.t0;
      // 星を選んだとき：いまの和音の音が、下から順に、そっとひらく
      window.addEventListener('mu-garden', () => {
        if (!on || !ctx) return;
        const t = rel() + 0.05; let c = S.cur; for (const q of S.now) if (q[0] <= t) c = q[1];
        c.slice(1).forEach((m, i) => note(mf(m + 12), t + i * 0.2, 'harp', 0.026, { rv: 1.1, ec: 0.16, lp: 3200 }));
      });
    },
    step(t, u) {
      while (S.ch < u) {
        const T0 = S.ch, c = S.A[S.ci], b = S.beat, v = S.sec % 4; S.now.push([T0, c]); if (S.now.length > 4) S.now.shift(); S.cur = c;
        // 和音：前の和音と重なりながら、入れかわる
        c.forEach((m, i) => { tone(mf(m), T0, S.bar + 3, i ? 0.021 : 0.05, { type: i ? 'triangle' : 'sine', lp: i ? 950 : 300, a: 2.6, r: 3.6, rv: i ? 0.8 : 0.3 }); if (i > 1 && v > 0) tone(mf(m + 12), T0 + 0.4, S.bar + 2.4, 0.0055, { type: 'sine', a: 3, r: 3.4, rv: 1.3 }); });
        // ゆりかごのような、低いハープ
        [0, 1, 2, 3, 4, 5].forEach((k) => note(mf(c[[1, 2, 4, 3, 4, 2][k]]), T0 + k * b + rr(-0.012, 0.012), 'harp', k % 3 ? 0.02 : 0.03, { rv: 0.7, lp: 1500 }));
        // 旋律：一回目と二回目はオルゴール、三回目は少し高く、四回目は休む（星の音だけ）
        if (v < 3) for (const [k, m] of (v === 2 ? S.N : S.M)[S.ci]) { note(mf(m), T0 + k * b + rr(0, 0.02), 'box', 0.052, { rv: 0.95, ec: 0.14, lp: 3600 }); if (v === 1) note(mf(m - 12), T0 + k * b, 'harp', 0.022, { rv: 0.8, lp: 1600 }); }
        S.ch += S.bar; if (++S.ci === 8) { S.ci = 0; S.sec++; }
      }
      while (S.star < u) {
        // 星：高い所で、小さく
        let c = S.cur; for (const q of S.now) if (q[0] <= S.star) c = q[1];
        const m = pick(c.slice(2)); note(mf(m + 24), S.star, 'harp', rr(0.006, 0.011), { rv: 1.5, ec: 0.3 }); if (R() < 0.35) note(mf(pick(c.slice(2)) + 24), S.star + 0.5, 'harp', 0.006, { rv: 1.5, ec: 0.3 });
        S.star += S.sec % 4 === 3 ? rr(1.2, 3) : rr(2.5, 6);
      }
    },
  };

  const PRE = P[PRESET];
  if (!PRE) { btn.remove(); return; }

  function tick() {
    if (!ctx || !on) return;
    const t = ctx.currentTime - S.t0;
    try { PRE.step(t, t + 2.0); } catch (e) { /* 予約の失敗は静かに無視 */ }
  }
  // step は相対時刻で書いてあるので、予約時に ctx の時刻へずらす
  function shiftAll() {
    // 予約関数の時刻引数を ctx 時刻にずらすため、note/tone/burst を包む
    const off = () => S.t0;
    const n0 = note, t0 = tone, b0 = burst;
    note = (f, t, k, g, o) => n0(f, t + off(), k, g, o);
    tone = (f, t, d, g, o) => t0(f, t + off(), d, g, o);
    burst = (t, f, q, g, l, o) => b0(t + off(), f, q, g, l, o);
  }

  let inited = false;
  function start() {
    if (!ctx) { try { build(); } catch (e) { btn.disabled = true; return; } }
    clearTimeout(stopT);
    if (ctx.state === 'suspended') ctx.resume();
    if (!inited) {
      S = { t0: ctx.currentTime + 0.1 };
      shiftAll();
      PRE.init();
      inited = true;
    }
    const g = master.gain, now = ctx.currentTime;
    g.cancelScheduledValues(now); g.setValueAtTime(g.value, now);
    g.linearRampToValueAtTime(PRE.vol, now + 3.0);
    if (!timer) timer = setInterval(tick, 400);
    tick();
  }
  function stop() {
    if (!ctx) return;
    const g = master.gain, now = ctx.currentTime;
    g.cancelScheduledValues(now); g.setValueAtTime(g.value, now);
    g.linearRampToValueAtTime(0, now + 1.2);
    clearTimeout(stopT);
    stopT = setTimeout(() => { if (!on && ctx) ctx.suspend(); }, 1400);
  }
  btn.addEventListener('click', () => {
    on = !on;
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    btn.textContent = LABEL[on ? 1 : 0];
    if (on) start(); else stop();
  });
  D.addEventListener('visibilitychange', () => {
    if (!ctx || !on) return;
    if (D.hidden) ctx.suspend(); else ctx.resume();
  });
  // ほかのページから「戻る」で帰ってきたときに、また音を出せるようにする。
  // ブラウザが画面をそのまま取っておくとき（persisted）は、閉じずに止めるだけにし、帰ってきたら「音なし」から始める（自動では鳴らさない）
  window.addEventListener('pagehide', (e) => {
    if (!ctx) return;
    try { if (e.persisted) ctx.suspend(); else ctx.close(); } catch (er) { }
  });
  window.addEventListener('pageshow', (e) => { if (e.persisted && on) btn.click(); });
})();
