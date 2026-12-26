// 吉岡美術館 展示ごとの音楽（歌詞なし・その場で合成する環境音楽）。
// 名前のない庭の専用の写し（preset "garden" だけを、幻想的で壮大な、癒しの曲に書き換えた）。共有の ../museum-bgm.js は変えていない。
// ・音は最初は鳴らない。「音：なし」ボタンを押したときだけ鳴る（押すたびに入・切）。
// ・音はすべてこの場で合成する。音声ファイル・外部の読み込み・保存・通信はない。HTML 文字列の差し込みは使わない。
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
    verb = ctx.createConvolver(); verb.buffer = makeIR(5, 1.6);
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
      harp: [[1, 1, 1.5], [2, 0.36, 0.8], [3.01, 0.12, 0.4]],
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

  // S-01 深呼吸の間（くじら・森・鼓動）：深い和音、遠いくじらの歌、やさしい鼓動、光の粒の鈴
  P.breath = {
    // 不穏さを抜き、癒しに寄せた。鼓動は映像の鼓動（mu-beat）にあわせて、ふしぎで柔らかな音が鳴る。
    // 鯨がはじけて水が散る場面と、海から地上へ出る場面（mu-scene）では、和音が明るく広がり、弦のような音がゆっくり高まる
    vol: 0.66,
    init() {
      S.pad = layerOsc([38, 45, 52, 54, 61].map(mf), { type: 'triangle', lp: 760, flfo: 0.05, fdepth: 280, gain: 0.15, lfo: 0.0625, depth: 0.3 });
      layerNoise({ freq: 360, gain: 0.022, lfo: 0.07, depth: 0.6, rv: 0.4 });
      S.whale = 2; S.spark = 1; S.ch = 20; S.ci = 0; S.grandUntil = -1; S.lastBeatAt = -9;
      const rel = () => ctx.currentTime - S.t0;
      window.addEventListener('mu-beat', (e) => {
        if (!on || !ctx) return;
        const t = rel() + 0.02, lub = !(e.detail && e.detail.lub === false);
        if (t - S.lastBeatAt < 0.12) return; S.lastBeatAt = t;
        // 心臓の音（やわらかな低音）に、ガラスの鈴のような倍音を重ねる。ふしぎで、あたたかい響き
        tone(lub ? 55 : 49, t, 0.32, lub ? 0.085 : 0.06, { type: 'sine', a: 0.03, r: 0.26, rv: 0.25, lp: 170 });
        note(mf(lub ? pick([74, 78, 81]) : pick([69, 73, 76])), t + 0.01, 'glass', lub ? 0.02 : 0.013, { rv: 1.1, ec: 0.22, lp: 3400 });
        if (lub) tone(mf(pick([86, 90, 93])), t + 0.03, 1.6, 0.006, { type: 'sine', a: 0.05, r: 1.4, rv: 1.4, vib: 6, vibHz: 4.5 });
      });
      window.addEventListener('mu-scene', (e) => {
        if (!on || !ctx) return;
        const sc = e.detail && e.detail.scene, t = rel() + 0.05;
        if (sc === 'burst' || sc === 'land') P.breath.grand(t, sc === 'land' ? 14 : 11);
      });
    },
    // 壮大で感動的な高まり：明るい和音へ移り、弦のような音がゆっくり重なり、上へのぼる鈴の分散和音
    grand(t, len) {
      if (t < S.grandUntil) return;
      S.grandUntil = t + len;
      const up = [[38, 50, 54, 57, 62], [43, 50, 55, 59, 66], [45, 52, 57, 61, 64], [38, 50, 57, 62, 66]];
      up.forEach((c, i) => S.pad.to(c.map(mf), t + i * (len / 4), 2.2));
      [50, 54, 57, 62, 66, 69].forEach((m, i) => tone(mf(m), t + i * 0.35, len, 0.012 + (i < 3 ? 0.006 : 0), { type: 'sawtooth', lp: 1500 + i * 160, a: 3.2, r: 4, rv: 1.1, vib: 7, vibHz: 4.6, det: (i % 2 ? 6 : -6) }));
      tone(mf(38), t, len, 0.05, { type: 'triangle', lp: 300, a: 2.5, r: 4, rv: 0.6 });
      const arp = [74, 78, 81, 86, 90, 93, 98];
      for (let k = 0; k < 14; k++) note(mf(arp[k % arp.length] + (k >= 7 ? 0 : -12)), t + 1.2 + k * 0.42, 'glass', 0.02, { rv: 1.2, ec: 0.25 });
      for (let k = 0; k < 6; k++) note(mf(pick([86, 90, 93, 98])), t + len * 0.55 + k * rr(0.5, 0.9), 'bell', 0.014, { rv: 1.3, ec: 0.3 });
    },
    step(t, u) {
      while (S.whale < u) {
        const f = rr(190, 300);
        // 鯨の歌：上へ、やさしくのびる（下へ落ちる音程はやめた）
        tone(f, S.whale, rr(3.5, 5.5), 0.04, { type: 'sine', to: f * pick([1.26, 1.33, 1.5]), vib: 10, vibHz: 3.2, rv: 1.4, a: 1.2, r: 1.8 });
        S.whale += rr(12, 20);
      }
      while (S.spark < u) {
        note(mf(pick([74, 76, 78, 81, 83, 86, 88])), S.spark, 'bell', 0.02, { rv: 0.9, ec: 0.3 });
        S.spark += rr(2.5, 6.5);
      }
      while (S.ch < u) {
        if (S.ch < S.grandUntil) { S.ch = S.grandUntil + 2; continue; }
        const chords = [[38, 45, 52, 54, 61], [35, 47, 50, 54, 61], [43, 50, 54, 57, 62], [45, 52, 57, 61, 64]];
        S.ci = (S.ci + 1) % chords.length; S.pad.to(chords[S.ci].map(mf), S.ch, 3);
        S.ch += 24;
      }
    },
  };

  // S-02 雪の保管部屋：癒しの曲。あたたかい和音がゆっくり移り、オルゴールとチェレスタのような音が静かな旋律を置く。
  // 暖炉が燃えている間だけ、ぱちぱちとはぜる音が、ときどき不規則に鳴る（火の大きさは展示から mu-snow で知らされる）。
  // 薪をくべる・本を置く・本棚を揺らす・明かりをつける、の出来事にも、やわらかな音を返す
  P.snowroom = {
    vol: 0.95,
    init() {
      S.pad = layerOsc([40, 47, 52, 56, 59, 63].map(mf), { type: 'triangle', lp: 820, flfo: 0.035, fdepth: 220, gain: 0.11, lfo: 0.05, depth: 0.25 });
      S.air = layerOsc([64, 71].map(mf), { type: 'sine', lp: 2400, gain: 0.018, lfo: 0.07, depth: 0.6 });
      layerNoise({ freq: 520, gain: 0.008, lfo: 0.04, rv: 0.2 });
      S.mel = 3; S.ch = 22; S.ci = 0; S.bell = 14; S.crk = 0.5; S.fire = 0.8; S.chand = 0; S.phr = 0;
      // 旋律は、和音ごとに合う音だけを使う（E・C#m・A・B の流れ）
      S.chords = [[40, 47, 52, 56, 59, 63], [37, 49, 52, 56, 59, 64], [33, 45, 52, 57, 59, 64], [35, 47, 51, 54, 59, 63]];
      S.scales = [[64, 66, 68, 71, 73, 75, 76, 78, 80, 83], [61, 64, 66, 68, 71, 73, 76, 80], [61, 64, 66, 69, 71, 73, 76, 78, 81], [63, 66, 68, 71, 73, 75, 78, 80, 83]];
      const rel = () => ctx.currentTime - S.t0;
      window.addEventListener('mu-snow', (e) => {
        const d = e.detail || {}, t = rel() + 0.02;
        if (d.t === 'fire') { S.fire = d.v; return; }
        if (d.t === 'light') S.chand = 1; if (d.t === 'dark') S.chand = 0;
        if (!on || !ctx) return;
        if (d.t === 'crackle') { const n = 1 + Math.floor(rr(0, 3 + d.v * 3)); for (let i = 0; i < n; i++) burst(t + i * rr(0.03, 0.12), rr(1800, 5200), rr(0.8, 2), rr(0.03, 0.08) * (0.5 + d.v), 0.012, { rv: 0.12 }); }
        else if (d.t === 'flare') { const s = ctx.createBufferSource(); s.buffer = noiseBuf; const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(300, t + S.t0); f.frequency.exponentialRampToValueAtTime(2600, t + S.t0 + 0.5); f.frequency.exponentialRampToValueAtTime(500, t + S.t0 + 2.2); const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t + S.t0); g.gain.exponentialRampToValueAtTime(0.09, t + S.t0 + 0.35); g.gain.exponentialRampToValueAtTime(0.0001, t + S.t0 + 2.4); s.connect(f); f.connect(g); out(g, { rv: 0.3 }); s.start(t + S.t0, rr(0, 2)); s.stop(t + S.t0 + 2.6);
          burst(t, 140, 1, 0.1, 0.06, { type: 'lowpass', rv: 0.2 }); for (let i = 0; i < 6; i++) burst(t + 0.2 + i * rr(0.05, 0.2), rr(2000, 5000), 1.4, rr(0.04, 0.09), 0.012, { rv: 0.1 });
          [76, 80, 83, 88].forEach((m, i) => note(mf(m), t + 0.3 + i * 0.16, 'glass', 0.016, { rv: 1, ec: 0.2 })); }
        else if (d.t === 'out') { [71, 68, 64].forEach((m, i) => note(mf(m), t + i * 0.6, 'box', 0.03, { rv: 0.9 })); }
        else if (d.t === 'light') { [64, 68, 71, 75, 76, 80, 83, 87, 88].forEach((m, i) => note(mf(m + 12), t + i * 0.13, i % 2 ? 'glass' : 'bell', 0.016, { rv: 1.3, ec: 0.3 })); tone(mf(76), t, 6, 0.01, { type: 'sine', a: 1.5, r: 3, rv: 1.2, vib: 5, vibHz: 4 }); }
        else if (d.t === 'dark') note(mf(64), t, 'box', 0.03, { rv: 0.8 });
        else if (d.t === 'place') { burst(t, 900, 3, 0.07, 0.03, { rv: 0.15 }); note(mf(pick([76, 78, 80, 83, 85])), t + 0.03, 'box', 0.03, { rv: 0.7 }); }
        else if (d.t === 'lift') burst(t, 1400, 2, 0.03, 0.02, { rv: 0.1 });
        else if (d.t === 'drop') { burst(t, 240, 1.2, Math.min(0.12, 0.05 + d.v * 0.05), 0.05, { type: 'lowpass', rv: 0.15 }); burst(t + 0.01, 1200, 1.5, 0.025, 0.02, { rv: 0.1 }); }
        else if (d.t === 'rattle') for (let i = 0; i < 3; i++) burst(t + i * 0.04, rr(600, 1400), 2.5, 0.035, 0.02, { rv: 0.1 });
        else if (d.t === 'shake') { burst(t, 110, 1, 0.12, 0.25, { type: 'lowpass', rv: 0.3 }); for (let i = 0; i < 4; i++) note(mf([71, 68, 66, 64][i]), t + 0.4 + i * 0.22, 'box', 0.03, { rv: 0.8 }); }
        else if (d.t === 'full') [64, 68, 71, 76, 80, 83, 88].forEach((m, i) => note(mf(m), t + i * 0.18, 'bell', 0.022, { rv: 1.2, ec: 0.25 }));
        else if (d.t === 'page') note(mf(83), t, 'glass', 0.02, { rv: 1.2, ec: 0.3 });
      });
    },
    step(t, u) {
      while (S.ch < u) {
        S.ci = (S.ci + 1) % S.chords.length; S.pad.to(S.chords[S.ci].map(mf), S.ch, 3.5);
        S.air.to([S.chords[S.ci][2] + 12, S.chords[S.ci][4] + 12].map(mf), S.ch, 4);
        tone(mf(S.chords[S.ci][0]), S.ch, 11, 0.045, { type: 'sine', a: 3, r: 5, rv: 0.5, lp: 300 });
        S.ch += 16;
      }
      while (S.mel < u) {
        // 4〜7音の静かな句。句と句のあいだは、ゆっくり休む
        const sc = S.scales[S.ci]; let idx = Math.floor(rr(2, sc.length - 3)); const n = Math.floor(rr(4, 8)), beat = pick([0.62, 0.7, 0.8]);
        const kind = S.phr++ % 3 === 2 ? 'glass' : 'box';
        for (let i = 0; i < n; i++) {
          idx = Math.max(0, Math.min(sc.length - 1, idx + pick([-2, -1, -1, 1, 1, 2])));
          const tt = S.mel + i * beat + (i === n - 1 ? beat * 0.4 : 0);
          note(mf(sc[idx]), tt + rr(-0.01, 0.01), kind, kind === 'box' ? 0.045 : 0.02, { rv: 0.8, ec: 0.18 });
          if (i === 0 || i === n - 1) note(mf(sc[idx] - 12), tt, 'piano', 0.02, { rv: 0.7, lp: 1400 });
        }
        S.mel += n * beat + rr(3.5, 7);
      }
      while (S.bell < u) {
        // 遠い鈴の音（ときどき、ごく小さく）。シャンデリアがともっていると、きらめきが少し増える
        const n = S.chand ? 5 : 2;
        for (let i = 0; i < n; i++) note(mf(pick([88, 90, 92, 95, 97, 100])), S.bell + i * rr(0.15, 0.4), 'glass', 0.009, { rv: 1.3, ec: 0.35 });
        S.bell += S.chand ? rr(5, 9) : rr(12, 22);
      }
      while (S.crk < u) {
        // 暖炉のはぜる音（火が小さいほど、まれに・小さく）
        if (S.fire > 0.04) burst(S.crk, rr(1500, 4800), rr(1, 2), rr(0.008, 0.03) * (0.4 + S.fire), 0.014, { rv: 0.08 });
        S.crk += S.fire > 0.04 ? rr(0.12, 0.9) / Math.max(0.35, S.fire) : 1;
      }
    },
  };

  // S-03 誰にも届かない灯台：波の音、低い五度、光が回るたびの遠い鐘、星のきらめき
  P.lighthouse = {
    vol: 0.64,
    init() {
      layerNoise({ freq: 520, gain: 0.07, lfo: 0.085, depth: 0.85, flfo: 0.085, fdepth: 260, rv: 0.4 });
      S.pad = layerOsc([38, 45, 50, 57].map(mf), { type: 'sine', lp: 600, gain: 0.13, lfo: 0.03, depth: 0.3 });
      S.beam = 3; S.star = 1;
    },
    step(t, u) {
      while (S.beam < u) {
        note(mf(pick([69, 74, 76])), S.beam, 'bell', 0.05, { rv: 1.3 });
        S.beam += 9;
      }
      while (S.star < u) {
        note(mf(pick([86, 88, 90, 93, 95, 98])), S.star, 'glass', 0.012, { rv: 1.0, ec: 0.4 });
        S.star += rr(0.8, 3.2);
      }
    },
  };

  // S-04 名前のない庭：
  // 幻想的で、壮大で、あたたかい曲（ニ長調、ゆっくりした四拍子）。四つの場面が、息をするようにひとめぐりする。
  //   一：ハープと、やわらかな和音だけの、静かなはじまり　二：弦がそっと重なり、笛が歌う
  //   三：合唱のような声・厚い弦・高い旋律がひらく、いちばん大きな山　四：オルゴールがもういちど歌って、静けさへ帰る
  // 不協和音・うなり・下へずり落ちる音・急な大きい音は使わない。花・結晶・蝶・ときどき訪れる光の出来事（mu-garden）には、いまの和音の音だけを返す
  P.garden = {
    vol: 0.86,
    init() {
      const B = 0.8; S.bar = B * 8; S.beat = B; // 和音ひとつ＝八拍（6.4秒）
      // 和音：[低音, 和音の音…]
      const A = [[38, 57, 62, 66, 69], [37, 57, 61, 64, 69], [35, 54, 59, 62, 66], [42, 54, 57, 61, 66], [43, 55, 59, 62, 66], [42, 54, 57, 62, 69], [40, 55, 59, 62, 66], [45, 57, 61, 64, 69]];
      const C = [[43, 55, 59, 62, 66], [45, 57, 61, 64, 69], [42, 57, 61, 66, 69], [35, 54, 59, 62, 66], [40, 55, 59, 62, 67], [45, 57, 61, 64, 67], [38, 57, 62, 66, 69], [38, 57, 62, 64, 69]];
      // 旋律：和音ごとの [何拍目, 高さ, 長さ（拍）]
      const m1 = [[[0, 78, 3], [3, 76, 1], [4, 74, 3], [7, 69, 1]], [[0, 76, 4], [4, 73, 2], [6, 76, 2]], [[0, 74, 3], [3, 76, 1], [4, 78, 3], [7, 81, 1]], [[0, 81, 4], [4, 78, 4]], [[0, 83, 3], [3, 81, 1], [4, 79, 2], [6, 78, 2]], [[0, 81, 3], [3, 78, 1], [4, 74, 4]], [[0, 79, 2], [2, 78, 2], [4, 76, 3], [7, 74, 1]], [[0, 76, 6.5]]];
      const m2 = [[[0, 83, 3], [3, 85, 1], [4, 86, 4]], [[0, 88, 3], [3, 86, 1], [4, 85, 4]], [[0, 81, 2], [2, 85, 2], [4, 90, 4]], [[0, 90, 2], [2, 88, 2], [4, 86, 4]], [[0, 79, 2], [2, 83, 2], [4, 88, 3], [7, 86, 1]], [[0, 85, 4], [4, 88, 2], [6, 85, 2]], [[0, 86, 7]], []];
      S.score = [{ ch: A, mel: null, str: 0.25, cho: 0, harp: 1, inst: 'none' }, { ch: A, mel: m1, str: 0.7, cho: 0.25, harp: 1, inst: 'flute' }, { ch: C, mel: m2, str: 1.15, cho: 1, harp: 1.25, inst: 'both' }, { ch: A, mel: m1, str: 0.4, cho: 0.35, harp: 0.7, inst: 'box' }];
      S.sec = 0; S.ci = 0; S.ch = 0.4; S.cur = A[0]; S.now = [];
      S.sc = [62, 64, 66, 69, 71, 74, 76, 78, 81, 83, 86];
      // 洞の中の、ごくうすい空気の音
      layerNoise({ type: 'bandpass', freq: 700, q: 0.4, gain: 0.004, lfo: 0.03, depth: 0.5, flfo: 0.02, fdepth: 200, rv: 0.7 });
      S.drip = 7; S.sh = 11;
      const rel = () => ctx.currentTime - S.t0;
      // いま鳴っている和音の音から、色（0〜360）に合わせてひとつ選ぶ
      const chordAt = (t) => { let c = S.cur; for (const q of S.now) if (q[0] <= t) c = q[1]; return c.slice(1).map((m) => 72 + (m % 12)).sort((x, y) => x - y); };
      const hueNote = (h, t) => { const c = chordAt(t); return c[Math.floor((((h % 360) + 360) % 360) / 360 * c.length)]; };
      const run = (t, n, step, kind, g, up) => { const c = chordAt(t), o = []; for (let k = 0; k < 3; k++) c.forEach((m) => o.push(m - 12 + 12 * k)); if (!up) o.reverse(); for (let i = 0; i < n; i++) note(mf(o[Math.floor(i / n * o.length)]), t + i * step, kind, g * (0.6 + 0.4 * Math.sin(Math.PI * i / n)), { rv: 1.4, ec: 0.22, lp: 4200 }); };
      let lastEv = -9;
      window.addEventListener('mu-garden', (e) => {
        if (!on || !ctx) return;
        const d = e.detail || {}, t = rel() + 0.03;
        if ((d.t === 'sprout' || d.t === 'bloom') && t - lastEv < 1.1) return; // 花が続けて咲いても、音が重なりすぎないように
        lastEv = t;
        if (d.t === 'bloom') { const m = hueNote(d.v, t); note(mf(m), t, 'glass', 0.014, { rv: 1.4, ec: 0.3, lp: 3400 }); }
        else if (d.t === 'sprout') note(mf(hueNote(d.v, t) - 12), t, 'kalimba', 0.013, { rv: 1.2, ec: 0.25, lp: 2400 });
        else if (d.t === 'touch') run(t, 5, 0.12, 'box', 0.012, true);
        else if (d.t === 'crystal') { const m = hueNote(d.v, t); note(mf(m + 12), t, 'glass', 0.011, { rv: 1.6, ec: 0.35, lp: 4600 }); note(mf(m), t + 0.08, 'box', 0.012, { rv: 1.5, ec: 0.25, lp: 3000 }); }
        else if (d.t === 'butterfly') { const c = chordAt(t); note(mf(c[1] + 12), t, 'glass', 0.007, { rv: 1.6, ec: 0.3 }); note(mf(c[2] + 12), t + 0.3, 'glass', 0.006, { rv: 1.6, ec: 0.3 }); }
        else if (d.t === 'wave') run(t, 12, 0.3, 'glass', 0.009, true);
        else if (d.t === 'heal') { run(t, 18, 0.13, 'harp', 0.02, true); strings(chordAt(t), t + 0.4, 9, 0.007, 1500); }
      });
      // 音のゆれ（ビブラート）は、全員でひとつを分け合う
      const vib = ctx.createOscillator(), vg = ctx.createGain(); vib.frequency.value = 4.4; vg.gain.value = 5; vib.connect(vg); vib.start();
      // 和音をまとめて鳴らす（部品をひと組だけにして、軽くする）。ゆっくり入り、ゆっくり抜ける
      const group = (ms, t, dur, g, o) => {
        const t0 = Math.max(ctx.currentTime, t + S.t0), sum = ctx.createGain(), e = ctx.createGain(), p = e.gain; p.setValueAtTime(0, t0); p.linearRampToValueAtTime(g, t0 + o.a); p.setValueAtTime(g, t0 + dur - o.r); p.linearRampToValueAtTime(0, t0 + dur);
        for (const m of ms) for (const k of o.det) { const os = ctx.createOscillator(); os.type = o.type; os.frequency.value = mf(m); os.detune.value = k; if (o.vib) vg.connect(os.detune); os.connect(sum); os.start(t0); os.stop(t0 + dur + 0.05); if (o.vib) os.onended = () => { try { vg.disconnect(os.detune); } catch (er) { } }; }
        for (const [type, f0, q0, g0] of o.f) { const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = f0; f.Q.value = q0; sum.connect(f); if (g0 === 1) f.connect(e); else { const h = ctx.createGain(); h.gain.value = g0; f.connect(h); h.connect(e); } }
        out(e, { rv: o.rv });
      };
      // 弦：高さをほんの少しずらした二つの音
      const strings = S.strings = (ms, t, dur, g, lp) => group(ms, t, dur, g, { type: 'sawtooth', det: [-6, 6], vib: 1, a: 2.4, r: 3.4, rv: 1.1, f: [['lowpass', lp || 1400, 0.3, 1]] });
      S.pad = (ms, t, dur, g) => group(ms, t, dur, g, { type: 'triangle', det: [0], a: 2, r: 3, rv: 1, f: [['lowpass', 1100, 0.5, 1]] });
      // 合唱のような、「あー」に近い声
      S.choir = (ms, t, dur, g) => group(ms, t, dur, g, { type: 'sawtooth', det: [-9, 8], vib: 1, a: 2.6, r: 3.2, rv: 1.5, f: [['bandpass', 640, 3.2, 1], ['bandpass', 1080, 5, 0.5], ['bandpass', 2600, 7, 0.12]] });
      // 笛：息のまじった、まるい音
      S.flute = (m, t, dur, g) => { tone(mf(m), t, dur, g, { type: 'sine', a: 0.22, r: 0.5, vib: 9, vibHz: 4.8, rv: 1.3, ec: 0.16 }); tone(mf(m + 12), t, dur, g * 0.16, { type: 'sine', a: 0.3, r: 0.5, rv: 1.3 }); };
    },
    step(t, u) {
      while (S.ch < u) {
        const sc = S.score[S.sec], c = sc.ch[S.ci], t0 = S.ch, B = S.beat, len = S.bar, k = S.ci / 7;
        S.cur = c; S.now.push([t0, c]); if (S.now.length > 6) S.now.shift();
        // 場面の中でも、少しずつふくらみ、三つめの山の終わりで、ゆるやかに引く
        const sw = S.sec === 0 ? 0.6 + 0.4 * k : S.sec === 1 ? 0.7 + 0.45 * k : S.sec === 2 ? 0.95 + 0.25 * Math.sin(Math.PI * k) : 1 - 0.45 * k;
        // 低音と、あたたかい土台
        tone(mf(c[0]), t0, len + 1.6, 0.075 * sw, { type: 'sine', a: 1.2, r: 2.4, rv: 0.3 }); tone(mf(c[0] + 12), t0, len + 1.6, 0.022 * sw, { type: 'triangle', lp: 500, a: 1.6, r: 2.6, rv: 0.6 });
        const up = c.slice(1); S.pad(up, t0, len + 2.6, 0.017); S.strings(up, t0, len + 2.8, 0.0085 * sc.str * sw, 1000 + 500 * sc.str * sw);
        if (sc.str > 0.6) S.strings([c[3] + 12], t0 + 0.2, len + 2.6, 0.0045 * sc.str * sw, 2000);
        if (sc.cho > 0) S.choir([c[2], c[3] + (sc.cho > 0.8 ? 12 : 0), c[4]], t0, len + 3, 0.02 * sc.cho * sw);
        // ハープ：低い所から上がって、折り返す
        const h = [c[0] + 12, c[1], c[2], c[3], c[4], c[2] + 12, c[3] + 12, c[4] + 12, c[2] + 24, c[4] + 12, c[3] + 12, c[2] + 12, c[4], c[3], c[2], c[1]];
        for (let i = 0; i < 16; i++) { if (S.sec === 0 && S.ci < 2 && i % 2) continue; note(mf(h[i]), t0 + i * B * 0.5 + rr(-0.012, 0.012), 'harp', 0.03 * sc.harp * (0.72 + 0.28 * Math.sin(Math.PI * i / 15)), { rv: 0.9, ec: 0.14, lp: 3600 }); }
        // 旋律
        const ml = sc.mel && sc.mel[S.ci]; if (ml) for (const [b0, m, l] of ml) { const tt = t0 + b0 * B, d = l * B; if (sc.inst !== 'box') S.flute(m, tt, d + 0.35, 0.032 * sw); if (sc.inst === 'both') { tone(mf(m), tt, d + 1.2, 0.0075, { type: 'sawtooth', lp: 1700, q: 0.3, a: 0.5, r: 1.2, rv: 1.2 });  S.flute(m - 12, tt, d + 0.35, 0.02); } if (sc.inst === 'box') { note(mf(m), tt, 'box', 0.04, { rv: 1.2, ec: 0.24 }); note(mf(m - 12), tt, 'harp', 0.016, { rv: 1, lp: 2400 }); } }
        // 山のはじまりと終わりに、きらきらと上がる鈴
        if ((S.sec === 2 && (S.ci === 0 || S.ci === 7)) || (S.sec === 1 && S.ci === 7)) for (let i = 0; i < 14; i++) note(mf([c[1], c[2], c[3], c[4]][i % 4] + 12 * (1 + Math.floor(i / 5))), t0 + len * 0.42 + i * 0.22, 'glass', 0.009, { rv: 1.6, ec: 0.3, lp: 5200 });
        S.ci++; if (S.ci > 7) { S.ci = 0; S.sec = (S.sec + 1) % 4; } S.ch += len;
      }
      while (S.drip < u) { // 天井から落ちる水。曲と同じ調の高さで、遠くに
        note(mf(pick([86, 88, 90, 93])), S.drip, 'plip', rr(0.008, 0.016), { rv: 1.6, ec: 0.4 }); S.drip += rr(5, 13);
      }
      while (S.sh < u) { // 結晶のきらめき
        note(mf(pick([86, 90, 93, 98])), S.sh, 'glass', 0.005, { rv: 1.8, ec: 0.4, lp: 5600 }); S.sh += rr(6, 13);
      }
    },
  };

  // S-05 世界が眠っている間に：夜の子守歌のような、やわらかい鍵盤の和音。
  // 流れ星・灯籠・魔女・窓の明かり（mu-sleep）に小さな音を返し、夜明けには和音が明るく開いて、ゆっくり高まる
  P.sleepcity = {
    vol: 2.0,
    init() {
      layerNoise({ freq: 220, gain: 0.03, rv: 0.2 });
      S.c = 0.5; S.ci = 0; S.mel = 3; S.morning = 0; S.box = 9;
      const rel = () => ctx.currentTime - S.t0;
      window.addEventListener('mu-sleep', (e) => {
        if (!on || !ctx) return;
        const d = e.detail || {}, t = rel() + 0.02;
        if (d.t === 'star') { note(mf(pick([84, 86, 88, 91])), t, 'bell', 0.022, { rv: 1.2, ec: 0.35 }); note(mf(pick([93, 96])), t + 0.4, 'glass', 0.012, { rv: 1.2, ec: 0.3 }); }
        else if (d.t === 'lantern') [72, 76, 79, 84].forEach((m, i) => note(mf(m), t + i * 0.32, 'box', 0.028, { rv: 0.9, ec: 0.2 }));
        else if (d.t === 'witch') { for (let i = 0; i < 12; i++) note(mf(84 + [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26][i]), t + i * 0.09, 'glass', 0.012 * (1 - i / 16), { rv: 1.3, ec: 0.35 }); }
        else if (d.t === 'sleep') note(mf(pick([67, 69, 72])), t, 'piano', 0.025, { rv: 0.8, lp: 1600 });
        else if (d.t === 'cat') [76, 72].forEach((m, i) => note(mf(m), t + i * 0.25, 'box', 0.03, { rv: 0.8 }));
        else if (d.t === 'all') [79, 76, 72, 67].forEach((m, i) => note(mf(m), t + i * 0.5, 'piano', 0.03, { rv: 1.0, lp: 1800 }));
        else if (d.t === 'dawn') P.sleepcity.sunrise(t);
        else if (d.t === 'dusk' || d.t === 'n') S.morning = 0;
      });
    },
    // 夜明け：低い音から明るい和音へひらき、弦のような音がゆっくり高まって、まぶしい朝日にあわせて鈴がのぼる
    sunrise(t) {
      S.morning = 1;
      const seq = [[38, 50, 57, 62, 66], [43, 55, 59, 62, 67], [45, 57, 61, 64, 69], [50, 57, 62, 66, 69, 74]];
      seq.forEach((ch, k) => ch.forEach((m, i) => tone(mf(m), t + k * 5, 7.5, 0.014 + (i ? 0 : 0.01), { type: i ? 'sawtooth' : 'triangle', lp: 900 + k * 400, a: 2.4, r: 3, rv: 1.1, vib: 6, vibHz: 4.4, det: i % 2 ? 5 : -5 })));
      for (let k = 0; k < 16; k++) note(mf([74, 78, 81, 86, 90, 93, 98][k % 7] + (k > 6 ? 0 : -12)), t + 8 + k * 0.4, 'bell', 0.018, { rv: 1.3, ec: 0.3 });
    },
    step(t, u) {
      const night = [[41, 57, 60, 64, 69], [40, 55, 59, 62, 67], [38, 53, 57, 60, 65], [36, 52, 55, 59, 64]];
      const day = [[43, 55, 59, 62, 67], [48, 55, 60, 64, 67], [45, 57, 60, 64, 69], [50, 57, 62, 66, 69]];
      while (S.c < u) {
        const set = S.morning ? day : night, ch = set[S.ci]; S.ci = (S.ci + 1) % set.length;
        ch.forEach((m, i) => note(mf(m), S.c + i * 0.11, 'piano', i === 0 ? 0.05 : 0.03, { rv: 0.7, lp: S.morning ? 2400 : 1600 }));
        S.c += 6.4;
      }
      while (S.mel < u) {
        note(mf(pick(S.morning ? [74, 76, 79, 81, 83, 86] : [72, 74, 76, 79, 81])), S.mel, 'piano', 0.028, { rv: 0.8, ec: 0.25, lp: 2200 });
        S.mel += rr(1.6, 4.8);
      }
      while (S.box < u) {
        // 遠いオルゴール（夜だけ、ときどき）
        if (!S.morning) for (let i = 0; i < 4; i++) note(mf(pick([84, 86, 88, 91, 93])), S.box + i * 0.45, 'box', 0.014, { rv: 1.0, ec: 0.3 });
        S.box += rr(14, 24);
      }
    },
  };

  // P-01 誰も知らない星座：陰鬱と狂気と楽しさがまざった曲。
  // 低い短二度のうなりの上で、音の狂ったオルゴールのワルツと、きらきらした遊びの音（おもちゃのピアノ・鈴・すべる笛）が鳴る。
  // 展示から mu-const で、穴が口を開ける・飲みこむ・目・目で埋まる・暗闇・笑い、を知らせる
  P.constellations = {
    vol: 0.75,
    init() {
      layerOsc([36, 37].map(mf), { type: 'sine', lp: 300, gain: 0.12, lfo: 0.04, depth: 0.4 });
      S.hi = layerOsc([84, 85].map(mf), { type: 'sine', lp: 4000, gain: 0.006, lfo: 0.13, depth: 0.9 });
      S.w = 1; S.idx = 4; S.beat = 0; S.toy = 4; S.slide = 9; S.quiet = 0;
      S.sc = [60, 62, 63, 66, 67, 68, 71, 72, 75];
      const rel = () => ctx.currentTime - S.t0;
      window.addEventListener('mu-const', (e) => {
        const d = e.detail || {};
        if (d.t === 'black' || d.t === 'after') S.quiet = 1; else if (d.t === 'eyes' || d.t === 'loop' || d.t === 'clown') S.quiet = 0;
        if (!on || !ctx) return;
        const t = rel() + 0.02;
        if (d.t === 'mouth') tone(mf(43), t, 1.2, 0.05, { type: 'sawtooth', to: mf(31), lp: 500, rv: 0.6 });
        else if (d.t === 'gulp') { burst(t, 90, 1, 0.16, 0.2, { type: 'lowpass', rv: 0.4 }); tone(mf(40), t, 0.5, 0.06, { type: 'sine', to: mf(28), glideAt: 0.6, rv: 0.4 }); }
        else if (d.t === 'eye') { note(mf(88), t, 'glass', 0.02, { rv: 1.4, ec: 0.35, wob: 30 }); note(mf(89), t + 0.05, 'glass', 0.014, { rv: 1.4, ec: 0.35 }); }
        else if (d.t === 'hole') { tone(mf(26), t, 3, 0.12, { type: 'sine', lp: 200, rv: 0.8 }); for (let i = 0; i < 6; i++) note(mf(72 + i * 3), t + 0.6 + i * 0.12, 'bell', 0.012, { rv: 1.2, wob: rr(-60, 60) }); }
        else if (d.t === 'eyes') { for (let i = 0; i < 3; i++) note(mf(pick([84, 85, 87, 90, 91])), t + i * 0.07, 'glass', 0.01, { rv: 1.3, wob: rr(-50, 50) }); }
        else if (d.t === 'star') note(mf(pick([79, 82, 84, 86])), t, 'bell', 0.016, { rv: 1.1 });
        else if (d.t === 'choose') note(mf(d.v ? 72 : 61), t, 'box', 0.04, { rv: 1.2, wob: -40 });
        else if (d.t === 'laugh') {
          // 笑い声のような、ゆれて下がる音の連なり
          for (let i = 0; i < 14; i++) { const f = mf(70 - i * 0.8 + (i % 2 ? 3 : 0)); tone(f, t + 1.4 + i * 0.2, 0.17, 0.05, { type: 'sawtooth', lp: 1600, to: f * 0.8, glideAt: 0.9, vib: 60, vibHz: 18, rv: 0.6 }); }
          tone(mf(35), t + 5.2, 2, 0.12, { type: 'sawtooth', lp: 400, to: mf(24), rv: 1 }); burst(t + 6.2, 70, 1, 0.2, 0.5, { type: 'lowpass', rv: 0.8 });
        }
        else if (d.t === 'back') note(mf(60), t, 'box', 0.04, { rv: 1, wob: 50 });
      });
    },
    step(t, u) {
      while (S.w < u) {
        const b = S.beat % 3;
        if (!S.quiet && R() > 0.12) {
          S.idx = Math.max(0, Math.min(S.sc.length - 1, S.idx + pick([-2, -1, 1, 2, 0])));
          note(mf(S.sc[S.idx]), S.w, 'box', b === 0 ? 0.05 : 0.032, { wob: rr(-45, 45), rv: 0.8, ec: 0.2 });
          if (b === 0) note(mf(S.sc[S.idx] - 24), S.w, 'box', 0.03, { wob: rr(-30, 30), rv: 0.6 });
        }
        S.beat++;
        S.w += 0.52 * (1 + 0.25 * Math.sin(S.beat * 0.21)) + (b === 2 && R() < 0.15 ? 0.6 : 0);
      }
      while (S.toy < u) {
        // きらきらした遊びの音：明るい分散和音に、ときどき外れた音がまざる
        if (!S.quiet) { const base = pick([72, 74, 77, 79]); [0, 4, 7, 12, 16].forEach((k, i) => note(mf(base + k + (R() < 0.18 ? 1 : 0)), S.toy + i * 0.11, i % 2 ? 'bell' : 'kalimba', 0.018, { rv: 1.0, ec: 0.25 })); }
        S.toy += rr(5, 11);
      }
      while (S.slide < u) {
        if (!S.quiet) { const up = R() < 0.5; tone(mf(up ? 72 : 88), S.slide, 0.9, 0.02, { type: 'sine', to: mf(up ? 88 : 70), glideAt: 0.95, vib: 30, vibHz: 7, rv: 0.9 }); }
        S.slide += rr(12, 22);
      }
    },
  };

  // P-02 時間のない森：低い不協和のうなり、風、木を叩く音、ゆっくり下がる音に、オーロラのような高い揺らぎを足した。
  // 展示から mu-forest で、花・蛇・足音・「にげて」・のみこむ・顔・暗闇を知らせる
  P.forest = {
    vol: 0.94,
    init() {
      layerOsc([33, 34, 40].map(mf), { type: 'sawtooth', lp: 260, flfo: 0.03, fdepth: 120, gain: 0.12, spread: 8 });
      layerNoise({ type: 'bandpass', freq: 420, q: 0.8, gain: 0.05, lfo: 0.045, depth: 0.9, flfo: 0.03, fdepth: 200 });
      S.aur = layerOsc([76, 83, 88].map(mf), { type: 'sine', lp: 3000, gain: 0.008, lfo: 0.07, depth: 0.9, spread: 9 });
      S.knock = 4; S.creep = 6; S.cm = 70; S.quiet = 0;
      const rel = () => ctx.currentTime - S.t0;
      window.addEventListener('mu-forest', (e) => {
        if (!on || !ctx) return;
        const d = e.detail || {}, t = rel() + 0.02;
        if (d.t === 'bloom') note(mf(pick([79, 81, 84, 86, 88]) + (d.v ? -12 : 0)), t, 'glass', d.v ? 0.02 : 0.009, { rv: 1.2, ec: 0.3 });
        else if (d.t === 'snake') { tone(mf(28), t, 6, 0.08, { type: 'sawtooth', lp: 180, rv: 0.6 }); burst(t, 3000, 0.7, 0.03, 1.2, { a: 0.4, rv: 0.4 }); }
        else if (d.t === 'hiss') burst(t, 5200, 0.8, 0.05, 0.6, { a: 0.05, rv: 0.3 });
        else if (d.t === 'eatflower') burst(t, 700, 3, 0.05, 0.05, { rv: 0.2 });
        else if (d.t === 'steps') { for (let i = 0; i < 18; i++) burst(t + i * 0.36 * (1 - i * 0.025), 160 + i * 8, 2, 0.05 + i * 0.004, 0.05, { type: 'lowpass', rv: 0.3 }); }
        else if (d.t === 'plead') { S.quiet = 1; tone(mf(64), t, 2.6, 0.015, { type: 'sine', vib: 25, vibHz: 6, rv: 1.2 }); }
        else if (d.t === 'eat') { burst(t + 0.1, 4800, 0.8, 0.09, 0.25, { a: 0.02, rv: 0.2 }); }
        else if (d.t === 'crunch') { burst(t, 120, 1, 0.22, 0.25, { type: 'lowpass', rv: 0.5 }); burst(t + 0.05, 900, 2, 0.1, 0.08, { rv: 0.3 }); tone(mf(30), t, 3, 0.1, { type: 'sawtooth', lp: 200, to: mf(24), rv: 0.8 }); S.quiet = 0; }
        else if (d.t === 'face') { tone(mf(26), t, 11, 0.12, { type: 'sawtooth', lp: 240, a: 3, r: 1, rv: 0.7 }); tone(mf(27), t, 11, 0.08, { type: 'sawtooth', lp: 240, a: 3, r: 1, rv: 0.7 }); for (let i = 0; i < 6; i++) note(rr(600, 1100), t + 2 + i * rr(1.2, 1.8), 'plip', 0.03, { rv: 1.2, ec: 0.4 }); }
        else if (d.t === 'swallow') { burst(t, 70, 1, 0.25, 0.6, { type: 'lowpass', rv: 1.0 }); }
        else if (d.t === 'loop') S.quiet = 0;
      });
    },
    step(t, u) {
      while (S.knock < u) {
        const n = pick([1, 2, 3]);
        if (!S.quiet) for (let i = 0; i < n; i++) burst(S.knock + i * 0.22, rr(600, 900), 8, 0.08, 0.05, { rv: 0.9 });
        S.knock += rr(6, 15);
      }
      while (S.creep < u) {
        if (!S.quiet) tone(mf(S.cm), S.creep, 5, 0.025, { type: 'sine', vib: 12, vibHz: 4.5, rv: 1.0, to: mf(S.cm - 1) });
        S.cm -= 1; if (S.cm < 58) S.cm = 72;
        S.creep += rr(6, 9);
      }
    },
  };

  // P-03 言葉を救う海：深い海鳴り、オーロラのような高い口笛の滑り、舟のきしみ
  P.sea = {
    // 不穏さは少し残しつつ、ヒーリングを足した（あたたかい和音のうつろい、寄せては返す波、ガラスの鈴のゆっくりした旋律）
    vol: 0.5,
    init() {
      layerOsc([33, 40, 45].map(mf), { type: 'sine', lp: 260, gain: 0.11, lfo: 0.05, depth: 0.4, spread: 6 });
      layerNoise({ freq: 420, gain: 0.07, lfo: 0.085, depth: 0.9, flfo: 0.085, fdepth: 220 }); // 寄せては返す波
      S.pad = layerOsc([45, 52, 57, 59, 64].map(mf), { type: 'triangle', lp: 900, flfo: 0.04, fdepth: 260, gain: 0.08, lfo: 0.05, depth: 0.3 });
      S.wh = 4; S.creak = 9; S.ch = 16; S.ci = 0; S.mel = 3;
      S.scale = [69, 71, 72, 74, 76, 79, 81, 83, 84];
    },
    step(t, u) {
      while (S.wh < u) {
        const f = rr(800, 1300);
        tone(f, S.wh, rr(4, 7), 0.009, { type: 'sine', to: f * rr(0.85, 1.25), vib: 16, vibHz: 2.5, rv: 1.6, a: 1.5, r: 2.5 });
        S.wh += rr(7, 13);
      }
      while (S.creak < u) {
        tone(rr(110, 150), S.creak, rr(0.6, 1.2), 0.022, { type: 'sawtooth', to: rr(70, 95), lp: 600, q: 5, rv: 0.5, a: 0.1, r: 0.4 });
        S.creak += rr(12, 22);
      }
      while (S.ch < u) {
        const chords = [[45, 52, 57, 59, 64], [41, 48, 57, 60, 64], [48, 55, 60, 62, 67], [43, 50, 55, 59, 62]];
        S.ci = (S.ci + 1) % chords.length; S.pad.to(chords[S.ci].map(mf), S.ch, 3.5);
        S.ch += 18;
      }
      while (S.mel < u) {
        let idx = Math.floor(rr(1, 6)); const n = Math.floor(rr(3, 6));
        for (let k = 0; k < n; k++) { idx = Math.max(0, Math.min(S.scale.length - 1, idx + pick([-2, -1, 1, 2]))); note(mf(S.scale[idx]), S.mel + k * 0.9 + rr(-0.03, 0.03), 'glass', 0.022, { rv: 1.1, ec: 0.25 }); }
        S.mel += n * 0.9 + rr(5, 9);
      }
    },
  };

  // P-04 世界のどこかの窓辺：時計の音、うなる短二度、くぐもったオルゴール
  P.window = {
    vol: 0.85,
    init() {
      layerOsc([52, 53].map(mf), { type: 'sine', lp: 600, gain: 0.07, lfo: 0.06, depth: 0.5 });
      S.tick = 0.5; S.k = 0; S.mb = 6;
    },
    step(t, u) {
      while (S.tick < u) {
        burst(S.tick, S.k % 2 ? 2600 : 3400, 10, 0.05, 0.012, { rv: 0.3 });
        S.k++; S.tick += 1.0;
      }
      while (S.mb < u) {
        let m = pick([69, 72, 74, 76]);
        for (let i = 0; i < 5; i++) { note(mf(m), S.mb + i * 0.6, 'box', 0.04, { lp: 650, wob: rr(-25, 25), rv: 0.9 }); m += pick([-3, -2, -1, 1, 2]); }
        S.mb += rr(10, 18);
      }
    },
  };

  // P-05 ともしびの庭：電気のうなり、硝子のような高い光、ゆっくり膨らむ和音
  P.lamps = {
    vol: 1.27,
    init() {
      layerOsc([50, 100, 150, 200], { type: 'sawtooth', lp: 380, gain: 0.04, lfo: 0.3, depth: 0.15 });
      S.pad = layerOsc([53, 60, 64, 66, 71].map(mf), { type: 'triangle', lp: 1100, gain: 0.08, lfo: 0.04, depth: 0.6 });
      S.g = 1;
    },
    step(t, u) {
      const sc = [77, 78, 81, 83, 84, 88, 89, 93];
      while (S.g < u) {
        note(mf(pick(sc)), S.g, 'glass', 0.022, { rv: 1.0, ec: 0.35 });
        S.g += rr(0.6, 2.8);
      }
    },
  };

  // P-06 闇の深呼吸の間：呼吸の案内そのものが曲になる。
  // 展示から mu-dark の step（吸って・止めて・吐いて と、その長さ）が届くたびに、吸う音（高まる息と上がる音）・止める音（ゆれる和音）・吐く音（下がる息と音）を鳴らし、
  // 一秒ごとに小さな音で数える。下には、幻想的で不気味な和音がゆっくり流れる。最後の出来事（布団・窓・小鳥・手）にも音を返す
  P.paint = {
    vol: 1.0,
    init() {
      S.pad = layerOsc([38, 45, 50, 53, 57].map(mf), { type: 'triangle', lp: 700, gain: 0.07, lfo: 0.06, depth: 0.5, spread: 6 });
      S.cnt = []; S.sky = 0;
      const rel = () => ctx.currentTime - S.t0;
      const breath = (t, d, up) => {
        const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
        const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 0.8;
        const g = ctx.createGain(), T0 = t + S.t0;
        f.frequency.setValueAtTime(up ? 380 : 1500, T0); f.frequency.exponentialRampToValueAtTime(up ? 1500 : 320, T0 + d);
        g.gain.setValueAtTime(0.0001, T0); g.gain.exponentialRampToValueAtTime(0.09, T0 + Math.min(1, d * 0.3)); g.gain.setValueAtTime(0.09, T0 + d * 0.75); g.gain.exponentialRampToValueAtTime(0.0001, T0 + d);
        src.connect(f); f.connect(g); out(g, { rv: 0.4 }); src.start(T0, rr(0, 2)); src.stop(T0 + d + 0.1);
      };
      window.addEventListener('mu-dark', (e) => {
        if (!on || !ctx) return;
        const d = e.detail || {}, t = rel() + 0.02;
        if (d.t === 'step' && d.v && typeof d.v === 'object') {
          const { pi, d: len, ci } = d.v, root = [50, 52, 47, 50][ci] || 50;
          if (pi === 0) { breath(t, len, true); tone(mf(root), t, len, 0.05, { type: 'sine', to: mf(root + 7), glideAt: 0.95, rv: 1.0, vib: 6, vibHz: 4 }); }
          else if (pi === 1) { [0, 3, 7, 10, 14].forEach((k, i) => tone(mf(root + 12 + k), t, len, 0.012, { type: i % 2 ? 'triangle' : 'sine', a: 1, r: 1.5, rv: 1.2, vib: 12, vibHz: 0.8 + i * 0.3 })); }
          else { breath(t, len, false); tone(mf(root + 7), t, len, 0.05, { type: 'sine', to: mf(root - 5), glideAt: 0.95, rv: 1.0, vib: 6, vibHz: 4 }); }
          for (let k = 1; k < Math.round(len); k++) note(mf(pi === 1 ? 86 : 81), t + k * len / Math.round(len), 'glass', pi === 1 ? 0.006 : 0.009, { rv: 1.0, ec: 0.25 });
        }
        else if (d.t === 'press') burst(t, 160, 1.5, 0.06, 0.12, { type: 'lowpass', rv: 0.3 });
        else if (d.t === 'stretch') { tone(mf(62), t, 2.6, 0.04, { type: 'sawtooth', lp: 900, to: mf(49), glideAt: 0.9, vib: 40, vibHz: 9, rv: 0.6 }); for (let i = 0; i < 4; i++) burst(t + 0.4 + i * rr(0.3, 0.6), rr(1500, 3000), 6, 0.05, 0.03, { rv: 0.3 }); }
        else if (d.t === 'hands') tone(mf(33), t, 4, 0.06, { type: 'sawtooth', lp: 260, rv: 0.8 });
        else if (d.t === 'splat') { burst(t, 220, 0.9, 0.18, 0.12, { type: 'lowpass', rv: 0.3 }); for (let i = 0; i < 5; i++) note(rr(500, 1100), t + 0.03 + i * 0.05, 'plip', 0.04, { rv: 0.4 }); }
        else if (d.t === 'sun') { [62, 66, 69, 74, 78, 81].forEach((m, i) => tone(mf(m), t + i * 0.25, 9, 0.014, { type: 'triangle', a: 2.5, r: 3, rv: 1.3, vib: 5, vibHz: 4 })); for (let i = 0; i < 10; i++) note(mf([86, 90, 93, 98][i % 4]), t + 2 + i * 0.35, 'bell', 0.014, { rv: 1.3, ec: 0.3 }); }
        else if (d.t === 'finale' || d.t === 'futon') { if (d.t === 'futon') burst(t + 0.9, 140, 0.7, 0.16, 0.4, { type: 'lowpass', a: 0.1, rv: 0.4 }); }
        else if (d.t === 'fall') { burst(t + 1.2, 90, 1, 0.22, 0.3, { type: 'lowpass', rv: 0.6 }); burst(t + 1.25, 700, 3, 0.08, 0.06, { rv: 0.4 }); }
        else if (d.t === 'bird') { [69, 74, 78, 81, 86].forEach((m, i) => tone(mf(m), t + i * 0.3, 2.5, 0.012, { type: 'sine', rv: 1.3 })); for (let i = 0; i < 6; i++) tone(rr(2600, 3600), t + 1.2 + i * 0.13, 0.08, 0.02, { type: 'sine', to: rr(3800, 4600), glideAt: 0.9, rv: 0.5 }); }
        else if (d.t === 'grab') { tone(mf(29), t, 2.5, 0.12, { type: 'sawtooth', lp: 300, rv: 0.8 }); tone(mf(30), t, 2.5, 0.08, { type: 'sawtooth', lp: 300, rv: 0.8 }); }
        else if (d.t === 'slap') burst(t, 1200, 0.7, 0.2, 0.08, { rv: 0.6 });
        else if (d.t === 'round') note(mf(64 + (d.v || 1) * 3), t, 'kalimba', 0.03, { rv: 1.0 });
        else if (d.t === 'lift') for (let i = 0; i < 4; i++) burst(t + i * 0.05, 2400, 2, 0.02, 0.02, { rv: 0.2 });
        else if (d.t === 'caught') tone(mf(35), t, 1.6, 0.08, { type: 'sawtooth', lp: 400, to: mf(30), rv: 0.6 });
        else if (d.t === 'saved') for (let i = 0; i < 3; i++) tone(rr(2800, 3500), t + i * 0.12, 0.09, 0.025, { type: 'sine', to: rr(3900, 4800), glideAt: 0.9, rv: 0.6 });
        else if (d.t === 'free' || d.t === 'sky') { S.sky = 1; for (let i = 0; i < 8; i++) tone(rr(2800, 3800), t + i * 0.14, 0.09, 0.025, { type: 'sine', to: rr(4000, 5000), glideAt: 0.9, rv: 0.7 }); [62, 66, 69, 74].forEach((m, i) => tone(mf(m), t + 0.8, 10, 0.014, { type: 'triangle', a: 3, r: 4, rv: 1.3 })); }
        else if (d.t === 'breath') S.sky = 0;
      });
    },
    step(t, u) {
      // 青空になったら、やさしい鈴だけが、ときどき
      while ((S.skyT || 0) < u) { if (S.sky) note(mf(pick([86, 88, 91, 93])), (S.skyT || 0), 'glass', 0.01, { rv: 1.3, ec: 0.3 }); S.skyT = (S.skyT || 0) + rr(4, 9); }
    },
  };

  // P-07 音の水面：水滴、ゆっくり満ちては途切れる低い和音
  P.sound = {
    vol: 1.91,
    init() {
      layerNoise({ freq: 300, gain: 0.025, rv: 0.4 });
      S.d = 1; S.sw = 4;
    },
    step(t, u) {
      while (S.d < u) {
        note(rr(700, 1400), S.d, 'plip', 0.06, { rv: 1.0, ec: 0.45 });
        S.d += rr(0.9, 4.5);
      }
      while (S.sw < u) {
        const base = pick([45, 47, 44]);
        [base, base + 3, base + 7, base + 10].forEach((m) => tone(mf(m), S.sw, 6, 0.03, { type: 'triangle', a: 5.6, r: 0.08, lp: 900, rv: 0.9 }));
        S.sw += rr(12, 20);
      }
    },
  };

  // P-08 存在しない街：同じ短い旋律が少しずつ狂いながら繰り返す、遠い街のうなり
  P.town = {
    vol: 0.86,
    init() {
      layerNoise({ freq: 180, gain: 0.05, lfo: 0.02, depth: 0.4 });
      layerOsc([38, 45].map(mf), { type: 'sine', lp: 300, gain: 0.08 });
      S.p = 1; S.rep = 0;
    },
    step(t, u) {
      const ph = [74, 71, 69, 71, 66, 69];
      while (S.p < u) {
        const drift = Math.min(60, S.rep * 6);
        const slow = 1 + Math.min(0.3, S.rep * 0.02);
        ph.forEach((m, i) => note(mf(m), S.p + i * 0.55 * slow, 'bell', 0.03, { wob: drift * (i % 2 ? 1 : -0.6), rv: 1.1 }));
        S.rep = (S.rep + 1) % 16;
        S.p += 8.5;
      }
    },
  };

  // P-09 からっぽ：古いレコードのようなワルツ、回転のゆれ、針の雑音
  P.hollow = {
    vol: 1.12,
    init() {
      S.b = 0.5; S.k = 0; S.cr = 0.2;
      // 創作の旋律（8小節×3拍）
      S.mel = [67, 0, 64, 65, 0, 67, 69, 0, 67, 64, 0, 62, 60, 0, 62, 64, 0, 65, 64, 0, 62, 60, 0, 0];
      S.bass = [48, 43, 45, 43, 41, 43, 43, 48];
      S.chord = [[55, 60, 64], [55, 59, 62], [57, 60, 64], [55, 59, 62], [57, 60, 65], [55, 59, 62], [55, 59, 65], [55, 60, 64]];
    },
    step(t, u) {
      const beat = 0.48;
      while (S.b < u) {
        const i = S.k % 24, bar = Math.floor(i / 3), bi = i % 3;
        const wob = 18 * Math.sin(S.b * 2 * Math.PI * 0.45);
        if (bi === 0) note(mf(S.bass[bar]), S.b, 'reed', 0.06, { dur: 0.3, wob, lp: 1400, rv: 0.3 });
        else S.chord[bar].forEach((m) => note(mf(m), S.b, 'reed', 0.018, { dur: 0.16, wob, lp: 1400, rv: 0.3 }));
        const mm = S.mel[i];
        if (mm) note(mf(mm + 12), S.b, 'reed', 0.035, { dur: 0.36, wob, lp: 1800, rv: 0.4 });
        S.k++; S.b += beat;
      }
      while (S.cr < u) {
        burst(S.cr, rr(2000, 6000), 2, rr(0.01, 0.03), 0.006, { rv: 0 });
        S.cr += rr(0.05, 0.5);
      }
    },
  };

  // 毒の棟の展示：一つの形を、展示ごとの気分（body の data-mood）で鳴らし分ける。
  // dark＝低いうなりと不協和、odd＝少しずれた明るいオルゴール、heal＝あたたかい和音、sad＝雨のような静かな音。
  // 展示から mu-demo で、触れた・悪いこと・やさしいこと・時の区切り・どすん・くり返し、を知らせる
  P.demo = {
    vol: 0.6,
    init() {
      const mood = (D.body && D.body.dataset.mood) || 'dark';
      S.mood = mood;
      const BASE = { dark: [33, 34, 40], odd: [45, 52, 57], heal: [48, 55, 60], sad: [41, 48, 53] }[mood] || [33, 40, 45];
      layerOsc(BASE.map(mf), { type: mood === 'dark' ? 'sawtooth' : 'triangle', lp: mood === 'dark' ? 260 : 700, flfo: 0.03, fdepth: 140, gain: mood === 'dark' ? 0.09 : 0.07, lfo: 0.05, depth: 0.4, spread: 7 });
      if (mood === 'sad') layerNoise({ type: 'bandpass', freq: 2600, q: 0.6, gain: 0.03, lfo: 0.05, depth: 0.5 });
      else layerNoise({ type: 'bandpass', freq: 500, q: 0.8, gain: 0.03, lfo: 0.04, depth: 0.8 });
      S.sc = { dark: [57, 58, 61, 63, 64, 66], odd: [72, 74, 76, 77, 79, 81, 83], heal: [72, 74, 76, 79, 81, 84], sad: [69, 72, 74, 76, 79] }[mood] || [69, 72, 76];
      S.mel = 3; S.bad = 0;
      const rel = () => ctx.currentTime - S.t0;
      window.addEventListener('mu-demo', (e) => {
        if (!on || !ctx) return;
        const d = e.detail || {}, t = rel() + 0.02;
        if (d.t === 'tap') note(mf(pick(S.sc) + 12), t, 'glass', 0.016, { rv: 1.1, ec: 0.3 });
        else if (d.t === 'tick') note(mf(pick(S.sc)), t, 'plip', 0.02, { rv: 0.8, ec: 0.2 });
        else if (d.t === 'bad') { tone(mf(pick([30, 31, 35])), t, 3, 0.07, { type: 'sawtooth', lp: 260, rv: 0.7 }); tone(mf(pick([66, 67])), t + 0.1, 2, 0.01, { type: 'sine', vib: 30, vibHz: 7, rv: 1 }); S.bad = Math.min(4, S.bad + 1); }
        else if (d.t === 'heal') { [60, 64, 67, 72, 76].forEach((m, i) => note(mf(m + (S.mood === 'dark' ? -2 : 0)), t + i * 0.22, i % 2 ? 'glass' : 'bell', 0.02, { rv: 1.3, ec: 0.3 })); S.bad = 0; }
        else if (d.t === 'thud' || d.t === 'crash') { burst(t, 90, 1, d.t === 'crash' ? 0.25 : 0.15, 0.6, { type: 'lowpass', rv: 0.8 }); }
        else if (d.t === 'loop') { [76, 72, 69, 64].forEach((m, i) => note(mf(m), t + i * 0.4, 'bell', 0.016, { rv: 1.3, ec: 0.3 })); S.bad = 0; }
      });
    },
    step(t, u) {
      while (S.mel < u) {
        const n = pick([1, 2, 3]);
        for (let i = 0; i < n; i++) note(mf(pick(S.sc) + (S.bad > 2 ? -1 : 0)), S.mel + i * rr(0.3, 0.7), S.mood === 'odd' ? 'box' : 'glass', S.mood === 'odd' ? 0.03 : 0.012, { rv: 1.1, ec: 0.25 });
        S.mel += rr(4, 9);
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
