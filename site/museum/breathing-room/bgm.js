// 吉岡美術館 展示ごとの音楽（歌詞なし・その場で合成する環境音楽）。
// 深呼吸の間 専用の写し（../museum-bgm.js から複製。breath の曲だけを変えた。ほかの曲はもとのまま）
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

  let ctx = null, quiet = null, master = null, bus = null, verb = null, echo = null, noiseBuf = null, timer = 0, on = false, stopT = 0;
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
    master.connect(comp); quiet = window.TomoshibiSound.exit(ctx, { isOn: () => on }); comp.connect(quiet.node);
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
  // 景色ごとの音の口（もとの曲・蝉しぐれ・蛍の夜）。口ごとに音量を持ち、景色が替わるとゆっくり入れ替える
  const gates = {}; let mode = 'base', side = 'none'; // side：もとの曲に重ねる、その景色だけの音（夕風の草原の鳥・沈んだ森の海）
  const open = (k) => k === mode || k === side;
  function gateOf(k) {
    if (!gates[k]) { const g = (to) => { const n = ctx.createGain(); n.gain.value = open(k) ? 1 : 0; n.connect(to); return n; }; gates[k] = { dry: g(bus), wet: g(verb), ec: g(echo) }; }
    return gates[k];
  }
  function setGates() {
    if (!ctx) return; for (const k of [mode, side]) if (k !== 'none' && !gates[k]) for (const q of Object.values(gateOf(k))) q.gain.value = 0;
    for (const n in gates) for (const q of Object.values(gates[n])) { q.gain.cancelScheduledValues(ctx.currentTime); q.gain.setTargetAtTime(open(n) ? 1 : 0, ctx.currentTime, open(n) ? 1.6 : 0.9); }
  }
  // 出口：dry と reverb と echo の量
  function out(node, o) {
    o = o || {};
    const g = ctx.createGain(); g.gain.value = 1;
    node.connect(g); const gt = gateOf(o.g || 'base');
    g.connect(gt.dry);
    if (o.rv !== 0) { const s = ctx.createGain(); s.gain.value = o.rv == null ? 0.5 : o.rv; g.connect(s); s.connect(gt.wet); }
    if (o.ec) { const s = ctx.createGain(); s.gain.value = o.ec; g.connect(s); s.connect(gt.ec); }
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
    out(g, { rv: o.rv == null ? 0.3 : o.rv, g: o.g });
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
    out(g, { rv: o.rv == null ? 0.6 : o.rv, g: o.g });
    return {
      to(fs, t, glide) { oscs.forEach((os, i) => { if (fs[i]) os.frequency.setTargetAtTime(fs[i], t + S.t0, glide || 1.5); }); },
    };
  }

  // ---------- 展示ごとの曲 ----------
  // init(): ずっと鳴る層を作る。step(t, until): until までの出来事を予約する（何度も呼ばれる）。
  const P = {};
  let S = {};

  // 風鈴：高いガラスの音が、一つから四つ、間をあけて鳴る
  const FURIN = [93, 96, 98, 100, 103];
  function furin(t, g, vol) { const n = 1 + Math.floor(R() * 4), b = pick(FURIN); for (let i = 0; i < n; i++) note(mf(i % 2 ? b : pick(FURIN)), t + i * rr(0.16, 0.5), 'glass', vol * (1 - i * 0.16), { rv: 1.2, ec: 0.2, g }); }
  // ---- 夏の声：波形をその場で計算して作る（録音は使っていない）。はじめて選ばれたときに1回だけ作り、あとは速さと置き場所を変えてくり返し使う
  // まとめて計算すると絵が1秒ほど止まって見えるので、少しずつ（1回に8ミリ秒まで）進める。できあがるまでは null を返し、その声は少しあとから鳴る
  const SR = 32000, VOICE = {}, JOBS = [];
  function* job(v, fn) {
    const d = v.b.getChannelData(0), n = d.length; yield* fn(d, n);
    let m = 0; for (let i = 0; i < n; i++) m = Math.max(m, Math.abs(d[i])); yield; if (m > 0) for (let i = 0; i < n; i++) d[i] /= m;
    v.ok = true;
  }
  const work = () => { const t = performance.now(); while (JOBS.length && performance.now() - t < 8) if (JOBS[0].next().done) JOBS.shift(); if (JOBS.length) setTimeout(work, 12); };
  function render(name, sec, fn) {
    if (!VOICE[name]) { VOICE[name] = { b: ctx.createBuffer(1, Math.floor(sec * SR), SR), ok: false }; JOBS.push(job(VOICE[name], fn)); if (JOBS.length === 1) setTimeout(work, 0); }
    return VOICE[name].ok ? VOICE[name].b : null;
  }
  // 共鳴（ざらついた音を、虫の声の高さにしぼる）
  const reso = (f, q) => { const w = 2 * Math.PI * f / SR, a = Math.sin(w) / (2 * q), b0 = a / (1 + a), a1 = -2 * Math.cos(w) / (1 + a), a2 = (1 - a) / (1 + a); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; return (x) => { const y = b0 * (x - x2) - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; return y; }; };
  const smooth = (v, a, b) => { const k = Math.max(0, Math.min(1, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
  // 蝉の声の作り方：毎秒100〜250回の決まった速さで震わせると、ハエやハチの羽音に聞こえる。
  // 本物の蝉は4000〜8000ヘルツの高い音が中心なので、その高さの音だけを使い、震えは不規則にする（低い音は cry の hp でも切る）
  const grit = (rate, sec) => { let g = 0, nx = 0; const k = Math.exp(-1 / (SR * sec)); return () => { if (--nx <= 0) { g = 0.55 + 0.45 * R(); nx = (SR / rate) * rr(0.35, 1.65); } g *= k; return g; }; };
  // 高い音を何本か束ねる。1本ずつ細かくゆらいで、澄みすぎない声になる
  const reeds = (fs, ws, jit) => { const ph = fs.map(() => R() * 6.283); return (bend) => { let s = 0; for (let k = 0; k < fs.length; k++) { ph[k] += fs[k] * bend * 6.283 / SR + jit * (R() - 0.5); s += ws[k] * Math.sin(ph[k]); } return s; }; };
  // 油蝉：ジリジリジリ…と、油がはねるような、ざらざらした高い声
  const abura = () => render('abura', 7, function* (d, n) { const r1 = reso(4900, 4), r2 = reso(6500, 4), r3 = reso(8300, 4), g1 = grit(38, 0.010), g2 = grit(23, 0.022); for (let i = 0; i < n; i++) { if (!(i & 1023)) yield; const t = i / SR, x = (R() * 2 - 1) * (0.30 + 0.55 * g1() + 0.35 * g2()); d[i] = (r1(x) + 0.95 * r2(x) + 0.55 * r3(x)) * (0.84 + 0.10 * Math.sin(t * 6.283 / 3.5) + 0.06 * Math.sin(t * 6.283 / 0.7)); } for (let i = 0; i < 3200; i++) { const k = i / 3200; d[i] = d[i] * k + d[n - 3200 + i] * (1 - k); } });
  // みんみん蝉：ミーン、ミンミンミンミン、ミー
  const minmin = () => render('minmin', 9.6, function* (d, n) { const v = reeds([3720, 4180, 4730, 5210, 8350], [0.42, 1, 0.72, 0.34, 0.16], 0.30), r1 = reso(4400, 5), g = grit(60, 0.008); for (let i = 0; i < n; i++) { if (!(i & 1023)) yield; const t = i / SR; let e = 0, bend = 0;
    if (t < 1.5) { e = smooth(t, 0, 0.5) * (1 - 0.72 * smooth(t, 1.05, 1.45)); bend = 0.3 * smooth(t, 0, 0.3); }
    else if (t < 7.3) { const u = ((t - 1.5) / 0.58) % 1; e = (0.16 + 0.84 * smooth(u, 0, 0.20) * (1 - smooth(u, 0.50, 0.98))) * (0.82 + 0.18 * Math.sin((t - 1.5) * 0.9)); bend = smooth(u, 0, 0.25) * (1 - 0.8 * smooth(u, 0.45, 1)); }
    else { e = smooth(t, 7.3, 7.45) * (1 - smooth(t, 7.7, 9.5)); bend = 1 - 1.5 * smooth(t, 7.5, 9.4); }
    d[i] = (v(0.97 + 0.055 * bend) + 0.9 * r1((R() * 2 - 1) * (0.4 + 0.6 * g()))) * e; } });
  // くま蝉：シャアシャアシャア…と、大きく波打つ声
  const kuma = () => render('kuma', 8, function* (d, n) { const r1 = reso(5300, 3), r2 = reso(7400, 3), r3 = reso(9200, 4), g = grit(52, 0.009); let ph = 0; for (let i = 0; i < n; i++) { if (!(i & 1023)) yield; const t = i / SR; ph += 4.75 / SR; const u = ph % 1, e = 0.14 + 0.86 * smooth(u, 0, 0.26) * (1 - smooth(u, 0.50, 0.97)), x = (R() * 2 - 1) * (0.7 + 0.4 * g()); d[i] = (r1(x) + 0.9 * r2(x) + 0.5 * r3(x)) * e * smooth(t, 0, 1.4) * (1 - smooth(t, 6.3, 7.95)); } });
  // つくつくぼうし：ツクツクボーシ、ツクツクボーシ… ツクツクウィーヨー、ジー
  const tsuku = () => render('tsuku', 13, function* (d, n) { const a = reeds([4550, 5060, 5630], [1, 0.55, 0.3], 0.26), b = reeds([3380, 3790, 4260], [1, 0.6, 0.3], 0.26), r1 = reso(5200, 4), bd = { v: 1 }; for (let i = 0; i < n; i++) { if (!(i & 1023)) yield; const t = i / SR; let e = 0, hi = 0.5, pr = 1, rough = 0.35;
    if (t < 0.9) { e = 0.40 * smooth(t, 0, 0.3); hi = 0.6; rough = 1.3; }
    else if (t < 9.3) { const k = (t - 0.9) / 0.84, u = k % 1, g = 0.55 + 0.45 * Math.min(1, k / 3); if (u < 0.13) { e = Math.sin(Math.PI * u / 0.13); hi = 1; } else if (u < 0.17) e = 0.02; else if (u < 0.30) { e = Math.sin(Math.PI * (u - 0.17) / 0.13); hi = 1; } else if (u < 0.36) e = 0.02; else if (u < 0.68) { e = smooth(u, 0.36, 0.41) * (1 - 0.3 * smooth(u, 0.55, 0.68)); hi = 0.08; pr = 0.97; } else { e = 0.8 * (1 - smooth(u, 0.80, 0.97)); hi = 0.8; pr = 1.04; } e *= g; }
    else if (t < 11.7) { const u = ((t - 9.3) / 0.8) % 1; if (u < 0.12) { e = Math.sin(Math.PI * u / 0.12); hi = 1; } else if (u < 0.26) { e = Math.sin(Math.PI * Math.max(0, u - 0.15) / 0.11); hi = 1; } else { e = smooth(u, 0.28, 0.36) * (1 - smooth(u, 0.86, 1)); hi = u < 0.62 ? 0.2 + 1.8 * (u - 0.3) : 0.8 - 1.4 * (u - 0.62); } }
    else { e = 0.5 * (1 - smooth(t, 11.9, 12.9)); hi = 0.6; rough = 1.3; }
    bd.v += (pr - bd.v) * 0.002; d[i] = (a(bd.v) * hi + b(bd.v) * (1 - hi) + rough * r1(R() * 2 - 1)) * Math.max(0, e); } });
  // ひぐらし：カナカナカナ…と、澄んだ声
  const kana = () => render('kana', 5.6, function* (d, n) { let ph = 0, u0 = 0; for (let i = 0; i < n; i++) { if (!(i & 1023)) yield; const t = i / SR, k = t / 5.4; u0 += (4.2 + 4.6 * smooth(k, 0.1, 0.75)) / SR; const u = u0 % 1; ph += (4050 - 420 * k - 150 * u) * 6.283 / SR + 0.06 * (R() - 0.5); d[i] = (Math.sin(ph) + 0.16 * Math.sin(ph * 2)) * smooth(u, 0, 0.12) * (1 - smooth(u, 0.45, 0.95)) * smooth(k, 0, 0.12) * (1 - smooth(k, 0.7, 1)); } });
  // かじかがえる：フィー、フィフィフィ… と、笛のように澄んだ声
  const kajika = () => render('kajika', 4.2, function* (d, n) { let ph = 0; for (let i = 0; i < n; i++) { if (!(i & 1023)) yield; const t = i / SR; let e = 0, f = 1850; if (t < 0.55) { e = smooth(t, 0, 0.12) * (1 - smooth(t, 0.35, 0.54)); f = 1700 + 420 * smooth(t, 0, 0.4); } else if (t > 0.72) { const k = (t - 0.72) / 0.19, u = k % 1, m = (t - 0.72) / 3.2; e = smooth(u, 0, 0.2) * (1 - smooth(u, 0.45, 0.9)) * (1 - smooth(m, 0.55, 1)); f = 2150 - 210 * m + 190 * Math.sin(Math.PI * Math.min(1, u * 1.3)); } ph += f * 6.283 / SR; d[i] = (Math.sin(ph) + 0.10 * Math.sin(ph * 2)) * e; } });
  // 鈴虫：リーン、リーン
  const suzu = () => render('suzu', 3.4, function* (d, n) { let ph = 0; for (let i = 0; i < n; i++) { if (!(i & 1023)) yield; const t = i / SR, u = (t % 1.05) / 1.05, a = t < 3.15 ? smooth(u, 0, 0.25) * (1 - smooth(u, 0.6, 0.98)) : 0; ph += 4150 * 6.283 / SR; d[i] = Math.sin(ph + 0.3 * Math.sin(t * 6.283 * 9)) * a * (0.5 + 0.5 * Math.sin(t * 6.283 * 27)); } });
  // 作っておいた声を鳴らす。dist：0 近い 〜 1 遠い、pan：左右
  function cry(buf, t, vol, o) {
    if (!buf) return false; o = o || {}; const s = ctx.createBufferSource(); s.buffer = buf; s.playbackRate.value = o.rate || 1; if (o.loop) s.loop = true;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.g === 'semi' ? 13000 - 5500 * (o.dist || 0) : 9500 - 6200 * (o.dist || 0); const g = ctx.createGain(), len = o.dur || buf.duration / (o.rate || 1), a = o.a == null ? 0.05 : o.a, r = o.r == null ? 0.2 : o.r;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + a); if (!o.loop || o.dur) { g.gain.setValueAtTime(vol, t + Math.max(a, len - r)); g.gain.linearRampToValueAtTime(0, t + len); }
    if (o.g === 'semi') { const h = ctx.createBiquadFilter(); h.type = 'highpass'; h.frequency.value = 2400; h.Q.value = 0.7; s.connect(h); h.connect(f); } else s.connect(f); f.connect(g); let node = g; if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = o.pan || 0; g.connect(p); node = p; }
    out(node, { rv: 0.10 + 0.55 * (o.dist || 0), g: o.g }); s.start(t, o.at || 0); if (!o.loop || o.dur) s.stop(t + len + 0.1); return g;
  }
  // 夕方の鳥：カッコウの遠い声と、つぐみのような短い口笛
  function whistle(t, f0, f1, len, vol, far) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len * 0.85); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(0.05, len * 0.3)); g.gain.setTargetAtTime(0, t + len * 0.6, len * 0.16); o.connect(g); out(g, { rv: far ? 1.5 : 1.0, ec: 0.16, g: 'sougen' }); o.start(t); o.stop(t + len + 0.6); }
  function cuckoo(t, vol) { const n = 3 + Math.floor(R() * 3), b = rr(0.96, 1.03); for (let i = 0; i < n; i++) { const u = t + i * 1.32; whistle(u, 700 * b, 680 * b, 0.20, vol, true); whistle(u + 0.34, 556 * b, 540 * b, 0.42, vol * 0.9, true); } return n * 1.32; }
  function thrush(t, vol) { let u = t; const n = 3 + Math.floor(R() * 4), base = rr(1750, 2250); for (let i = 0; i < n; i++) { const f = base * pick([0.75, 0.84, 1, 1.12, 1.26, 1.5]), len = rr(0.12, 0.34); whistle(u, f * rr(0.9, 1.08), f * rr(0.88, 1.16), len, vol * rr(0.6, 1), false); u += len + rr(0.05, 0.2); } return u - t; }
  // 蝉しぐれ・蛍の夜の曲（どちらも、選ばれているあいだだけ音の口が開く）
  const EX = {
    init() {
      if (mode === 'semi') EX.semi(); if (mode === 'hotaru') EX.hotaru(); if (side === 'sougen') EX.sougen(); if (side === 'shizumu') EX.shizumu();
    },
    semi() { // 日本の夏の昼：四方の木で、何びきもの蝉が重なって鳴く。曲は、そのうしろで小さく続く
      if (S.sm) return;
      S.sm = { pad: layerOsc([48, 55, 60, 64, 67, 74].map(mf), { type: 'sine', lp: 1300, gain: 0.030, lfo: 0.05, depth: 0.25, spread: 4, g: 'semi' }), ci: 0, ch: S.now + 18, min: S.now + 0.8, kuma: S.now + 5, tsu: S.now + 12, kana: S.now + 26, abu: S.now + 3, fr: S.now + 14, side: 1, chorus: true };
      layerNoise({ freq: 700, gain: 0.010, lfo: 0.06, depth: 0.7, g: 'semi' }); // 葉をわたる風
    },
    hotaru() { // 蛍の川辺：せせらぎと、かじかがえると、草むらの虫
      if (S.ht) return;
      S.ht = { pad: layerOsc([45, 52, 57, 64, 68, 71].map(mf), { type: 'sine', lp: 1100, flfo: 0.03, fdepth: 260, gain: 0.060, lfo: 0.045, depth: 0.35, spread: 6, g: 'hotaru' }), ci: 0, ch: S.now + 16, mel: S.now + 5, st: S.now + 2, kj: S.now + 3, sz: S.now + 6, dr: S.now + 1, owl: S.now + 24 };
      layerNoise({ type: 'bandpass', freq: 620, q: 0.7, gain: 0.050, lfo: 0.11, depth: 0.35, flfo: 0.23, fdepth: 160, rv: 0.35, g: 'hotaru' }); layerNoise({ type: 'bandpass', freq: 1700, q: 0.9, gain: 0.022, lfo: 0.31, depth: 0.5, flfo: 0.17, fdepth: 420, rv: 0.3, g: 'hotaru' }); // 小川のせせらぎ
    },
    sougen() { if (S.sg) return; S.sg = { cu: S.now + 3, th: S.now + 9, in: S.now + 5 }; layerNoise({ freq: 520, gain: 0.034, lfo: 0.07, depth: 0.75, flfo: 0.05, fdepth: 180, rv: 0.4, g: 'sougen' }); }, // 草をわたる風と、夕方の鳥
    shizumu() { if (S.sz) return; S.sz = { bb: S.now + 2, wh: S.now + 8 }; layerNoise({ freq: 210, gain: 0.060, lfo: 0.05, depth: 0.5, rv: 0.6, g: 'shizumu' }); }, // 水の底の、低いうねり
    step(u) {
      const m = S.sm, h = S.ht, g = S.sg, z = S.sz, T = (v) => S.t0 + v, skip = (q, now) => { for (const k of Object.keys(q)) if (!['pad', 'ci', 'side', 'chorus'].includes(k) && q[k] < now) q[k] = now + rr(1, 5); };
      if (mode === 'semi' && m) {
        skip(m, S.now); const C = [[48, 55, 60, 64, 67, 74], [45, 52, 60, 64, 67, 71], [41, 53, 57, 60, 67, 72], [43, 55, 59, 62, 69, 74]], pan = () => (m.side = -m.side) * rr(0.25, 0.85);
        while (m.ch < u) { m.ci = (m.ci + 1) % 4; m.pad.to(C[m.ci].map(mf), m.ch, 3.5); m.ch += 18; }
        if (m.chorus && abura()) { m.chorus = false; [[0.13, 0.97, -0.75, 0.40], [0.11, 1.03, 0.7, 0.50], [0.09, 1.08, 0.1, 0.80], [0.08, 0.92, -0.25, 0.95]].forEach(([v, rate, pan, dist]) => cry(abura(), T(S.now) + 0.1, v, { rate, pan, dist, loop: true, a: 2.5, at: R() * 5, g: 'semi' })); } // ずっと続く、油蝉の合唱
        while (m.abu < u) { if (!abura()) break; const l = rr(9, 15); cry(abura(), T(m.abu), rr(0.17, 0.27), { rate: rr(0.94, 1.06), pan: pan(), dist: rr(0, 0.4), loop: true, dur: l, a: 1.6, r: 2.4, at: R() * 5, g: 'semi' }); m.abu += rr(6, 11); } // 近くの木で鳴きはじめる一ぴき
        while (m.min < u) { if (!minmin()) break; cry(minmin(), T(m.min), rr(0.32, 0.46), { rate: rr(0.95, 1.05), pan: pan(), dist: rr(0, 0.55), g: 'semi' }); m.min += rr(5, 9); }
        while (m.kuma < u) { if (!kuma()) break; cry(kuma(), T(m.kuma), rr(0.17, 0.27), { rate: rr(0.96, 1.05), pan: pan(), dist: rr(0.05, 0.5), g: 'semi' }); m.kuma += rr(8, 14); }
        while (m.tsu < u) { if (!tsuku()) break; cry(tsuku(), T(m.tsu), rr(0.30, 0.42), { rate: rr(0.96, 1.04), pan: pan(), dist: rr(0.05, 0.5), g: 'semi' }); m.tsu += rr(17, 28); }
        while (m.kana < u) { if (!kana()) break; cry(kana(), T(m.kana), rr(0.09, 0.13), { rate: rr(0.95, 1.04), pan: pan(), dist: 0.8, g: 'semi' }); m.kana += rr(20, 34); }
        while (m.fr < u) { furin(m.fr, 'semi', 0.022); m.fr += rr(12, 22); }
      }
      if (mode === 'hotaru' && h) {
        skip(h, S.now); const C = [[45, 52, 57, 64, 68, 71], [42, 54, 57, 61, 64, 69], [38, 50, 57, 61, 66, 69], [40, 52, 56, 59, 66, 71]], SC = [76, 78, 81, 83, 85, 88, 90];
        while (h.ch < u) { h.ci = (h.ci + 1) % 4; const c = C[h.ci]; h.pad.to(c.map(mf), h.ch, 4.5); tone(mf(c[3] + 12), h.ch + 1, 11, 0.012, { type: 'sine', a: 4, r: 5, rv: 1.3, vib: 5, vibHz: 4, g: 'hotaru' }); h.ch += 17; }
        while (h.mel < u) { let k = Math.floor(rr(1, SC.length - 1)); const n = pick([3, 4, 5]); for (let i = 0; i < n; i++) { k = Math.max(0, Math.min(SC.length - 1, k + pick([-2, -1, 1, 1, 2]))); note(mf(SC[k] - 12), h.mel + i * rr(0.95, 1.35), i % 2 ? 'bell' : 'box', i % 2 ? 0.012 : 0.020, { rv: 1.3, ec: 0.3, lp: 3200, g: 'hotaru' }); } h.mel += rr(11, 18); }
        while (h.st < u) { note(mf(pick(SC) + 12), h.st, 'glass', 0.005, { rv: 1.5, ec: 0.35, g: 'hotaru' }); h.st += rr(3, 7); } // 蛍の明滅のような、ごく小さな粒
        while (h.kj < u) { if (!kajika()) break; const far = rr(0.25, 0.9); cry(kajika(), T(h.kj), 0.070 * (1.15 - far), { rate: rr(0.94, 1.08), pan: rr(-0.8, 0.8), dist: far, g: 'hotaru' }); h.kj += rr(3.2, 8); }
        while (h.sz < u) { if (!suzu()) break; cry(suzu(), T(h.sz), rr(0.012, 0.022), { rate: rr(0.97, 1.04), pan: rr(-0.9, 0.9), dist: 0.3, g: 'hotaru' }); h.sz += rr(4, 8); }
        while (h.dr < u) { note(mf(pick([79, 83, 86, 88])), h.dr, 'plip', rr(0.004, 0.009), { rv: 0.9, g: 'hotaru' }); h.dr += rr(0.7, 2.6); } // 石のあいだで、水がこぽりと鳴る
        while (h.owl < u) { for (const [d, l, f] of [[0, 0.34, 345], [0.55, 0.42, 330], [2.1, 0.22, 350], [2.45, 0.20, 345], [2.8, 0.5, 325]]) tone(f, h.owl + d, l, 0.012, { type: 'sine', a: 0.06, r: 0.2, rv: 1.5, g: 'hotaru' }); h.owl += rr(34, 58); } // 遠くの山の、ふくろう
      }
      if (side === 'sougen' && g) { skip(g, S.now);
        while (g.cu < u) { g.cu += cuckoo(T(g.cu), 0.040) + rr(13, 24); }
        while (g.th < u) { const k = 1 + Math.floor(R() * 3); for (let i = 0; i < k; i++) g.th += thrush(T(g.th), 0.026) + rr(0.7, 1.6); g.th += rr(7, 14); }
        while (g.in < u) { if (!suzu()) break; cry(suzu(), T(g.in), 0.010, { rate: rr(0.90, 0.98), pan: rr(-0.8, 0.8), dist: 0.5, g: 'sougen' }); g.in += rr(6, 12); } }
      if (side === 'shizumu' && z) { skip(z, S.now);
        while (z.bb < u) { const n = 2 + Math.floor(R() * 5); for (let i = 0; i < n; i++) note(mf(rr(64, 84)), z.bb + i * rr(0.06, 0.17), 'plip', rr(0.010, 0.024), { rv: 1.1, lp: 1800, g: 'shizumu' }); z.bb += rr(2.2, 5); }
        while (z.wh < u) { const f = rr(150, 210); tone(f, z.wh, 3.4, 0.050, { type: 'sine', to: f * rr(1.25, 1.55), a: 1.1, r: 1.6, rv: 1.6, vib: 12, vibHz: 3.2, lp: 900, g: 'shizumu' }); if (R() < 0.6) tone(f * 1.45, z.wh + 3.6, 3, 0.036, { type: 'sine', to: f * 1.05, a: 0.9, r: 1.5, rv: 1.6, vib: 10, vibHz: 3, lp: 900, g: 'shizumu' }); z.wh += rr(16, 30); } } // 遠いくじらの歌
    },
  };
  // ししおどし：竹が石を打つ「かこん」。竹の口がはねる短い「か」のすぐあとに、空洞に響く「こん」。
  // 雑音は使わず、竹の筒の響き（基音と、割り切れない高さの倍音）を重ねて作り、庭に長く残す
  function kakon(t) {
    const hit = (at, freq, vol, parts) => {
      const sum = ctx.createGain(); sum.gain.value = vol; out(sum, { rv: 1.5, ec: 0.24 });
      for (const [mul, amp, dec] of parts) {
        const os = ctx.createOscillator(), g = ctx.createGain(), f = freq * mul;
        os.type = 'sine'; os.frequency.setValueAtTime(f * 1.045, at); os.frequency.exponentialRampToValueAtTime(f, at + 0.028); // 打った瞬間だけ、わずかに高い
        g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(amp, at + 0.0016); g.gain.exponentialRampToValueAtTime(0.0001, at + dec);
        os.connect(g); g.connect(sum); os.start(at); os.stop(at + dec + 0.02);
      }
    };
    hit(t, 812, 0.060, [[1, 1, 0.075], [2.31, 0.42, 0.040], [4.10, 0.16, 0.020]]);
    hit(t + 0.082, 431, 0.155, [[1, 1, 0.46], [1.52, 0.20, 0.26], [2.76, 0.34, 0.13], [5.40, 0.13, 0.045], [8.93, 0.05, 0.018]]);
    for (let i = 0; i < 3; i++) note(mf(pick([88, 91, 93])), t + 0.9 + i * 0.34, 'plip', 0.007, { rv: 0.9 }); // あとから落ちる、小さなしずく
  }
  // 景色が替わった知らせは、音を鳴らしていないときも受け取っておく（あとから「音：あり」にしたとき、その景色の曲で始まる）
  if (PRESET === 'breath') window.addEventListener('mu-scene', (e) => {
    const sc = (e.detail && e.detail.scene) || '';
    if (/^(mode|side)-/.test(sc)) { if (sc[0] === 'm') mode = sc.slice(5); else side = sc.slice(5); setGates(); if (inited) { S.now = ctx.currentTime - S.t0; EX.init(); } return; }
    if (sc === 'knock' && on && ctx && inited && mode === 'base') kakon(ctx.currentTime - S.t0 + 0.02);
  });

  // S-01 深呼吸の間（くじら・森・鼓動）：深い和音、遠いくじらの歌、やさしい鼓動、光の粒の鈴
  P.breath = {
    // （深呼吸の間 専用の写し）：深い低音のもやもやした層（低い三角波の和音・低いうなりの雑音・低い鼓動・下からのびる鯨の声）をやめた。
    // 中ほどの高さの、やわらかく明るい和音（D・Bm・G・A の add9 系）がゆっくり移り、和音ごとに竪琴のような分散和音、
    // ときどき笛のような短い旋律、高い鈴。鼓動は映像の鼓動（mu-beat）にあわせて、やわらかいピアノとガラスの鈴で。
    // 鯨がはじけて水が散る場面と、海から地上へ出る場面（mu-scene）では、和音が明るく広がって高まる（今までどおり）
    vol: 0.66,
    init() {
      S.chords = [[50, 57, 62, 64, 66, 69], [47, 54, 59, 62, 66, 69], [43, 55, 59, 62, 66, 71], [45, 52, 57, 61, 64, 69]];
      S.scale = [62, 64, 66, 69, 71, 74, 76, 78, 81, 83];
      S.pad = layerOsc(S.chords[0].map(mf), { type: 'sine', lp: 1600, flfo: 0.05, fdepth: 300, gain: 0.12, lfo: 0.0625, depth: 0.18, spread: 4 });
      S.air = layerOsc([74, 81].map(mf), { type: 'sine', lp: 2600, gain: 0.012, lfo: 0.05, depth: 0.5 });
      S.mel = 9; S.spark = 1; S.ch = 20; S.ci = 0; S.grandUntil = -1; S.lastBeatAt = -9; S.now = 0; EX.init();
      const rel = () => ctx.currentTime - S.t0;
      window.addEventListener('mu-beat', (e) => {
        if (!on || !ctx) return;
        const t = rel() + 0.02, lub = !(e.detail && e.detail.lub === false);
        if (t - S.lastBeatAt < 0.12) return; S.lastBeatAt = t;
        // 鼓動：低くうなる音はやめ、やわらかなピアノの一音に、ガラスの鈴の倍音を重ねる
        const c = S.chords[S.ci];
        note(mf(lub ? c[1] : c[0] + 12), t, 'piano', lub ? 0.024 : 0.016, { rv: 0.9, lp: 1500 });
        note(mf(lub ? pick([74, 78, 81]) : pick([69, 73, 76])), t + 0.01, 'glass', lub ? 0.016 : 0.011, { rv: 1.1, ec: 0.22, lp: 3400 });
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
      const up = [[50, 57, 62, 66, 69, 74], [55, 59, 62, 67, 71, 74], [57, 61, 64, 69, 73, 76], [50, 57, 62, 66, 69, 78]];
      up.forEach((c, i) => S.pad.to(c.map(mf), t + i * (len / 4), 2.2));
      [62, 66, 69, 74, 78, 81].forEach((m, i) => tone(mf(m), t + i * 0.35, len, 0.010 + (i < 3 ? 0.005 : 0), { type: 'triangle', lp: 2200 + i * 160, a: 3.2, r: 4, rv: 1.1, vib: 6, vibHz: 4.6, det: (i % 2 ? 5 : -5) }));
      tone(mf(50), t, len, 0.03, { type: 'sine', lp: 600, a: 2.5, r: 4, rv: 0.7 });
      const arp = [74, 78, 81, 86, 90, 93, 98];
      for (let k = 0; k < 14; k++) note(mf(arp[k % arp.length] + (k >= 7 ? 0 : -12)), t + 1.2 + k * 0.42, 'glass', 0.02, { rv: 1.2, ec: 0.25 });
      for (let k = 0; k < 6; k++) note(mf(pick([86, 90, 93, 98])), t + len * 0.55 + k * rr(0.5, 0.9), 'bell', 0.014, { rv: 1.3, ec: 0.3 });
    },
    step(t, u) {
      S.now = t; EX.step(u);
      while (S.mel < u) {
        if (S.mel < S.grandUntil) { S.mel = S.grandUntil + 3; continue; }
        // 笛のような短い旋律（3〜5音）。音階の中を、となりの音へ歩くように。ときどき下に三度の響き
        const sc = S.scale, n = Math.floor(rr(3, 6)), beat = pick([0.9, 1.05, 1.2]);
        let idx = Math.floor(rr(2, sc.length - 2));
        for (let i = 0; i < n; i++) {
          idx = Math.max(0, Math.min(sc.length - 1, idx + pick([-1, -1, 1, 1, 2, -2])));
          const len = beat * (i === n - 1 ? 2.4 : 1.25), tt = S.mel + i * beat;
          tone(mf(sc[idx]), tt, len, 0.026, { type: 'sine', a: 0.22, r: Math.min(1.2, len * 0.6), rv: 1.2, ec: 0.18, vib: 5, vibHz: 4.4, lp: 2600 });
          if (i === n - 1 && R() < 0.6) tone(mf(sc[Math.max(0, idx - 2)]), tt, len, 0.014, { type: 'sine', a: 0.3, r: 1.2, rv: 1.2, vib: 4, vibHz: 4.1 });
        }
        S.mel += n * beat + rr(9, 16);
      }
      while (S.spark < u) {
        note(mf(pick([74, 76, 78, 81, 83, 86, 88])), S.spark, 'bell', 0.018, { rv: 0.9, ec: 0.3 });
        S.spark += rr(3, 7);
      }
      while (S.ch < u) {
        if (S.ch < S.grandUntil) { S.ch = S.grandUntil + 2; continue; }
        S.ci = (S.ci + 1) % S.chords.length; const c = S.chords[S.ci];
        S.pad.to(c.map(mf), S.ch, 3);
        S.air.to([c[3] + 12, c[5] + 12].map(mf), S.ch, 4);
        // 和音が移るたびに、竪琴のような分散和音をそっと
        for (let i = 0; i < 6; i++) note(mf(c[i] + 12), S.ch + 0.4 + i * 0.22, i % 2 ? 'glass' : 'box', 0.016, { rv: 1.1, ec: 0.2 });
        S.ch += 20;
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

  // S-04 名前のない庭：静かな、この世ではない洞の中。ゆっくり動く低い響き、遠くの水の滴り、
  // ガラスのような音が長く残る。花が咲く・花に触れる（mu-garden）と、その花の色にあわせた高さの、小さな音が鳴る
  P.garden = {
    vol: 0.85,
    init() {
      S.pad = layerOsc([38, 45, 50, 57, 61].map(mf), { type: 'sine', lp: 700, flfo: 0.03, fdepth: 260, gain: 0.12, lfo: 0.04, depth: 0.35 });
      S.hi = layerOsc([74, 81].map(mf), { type: 'triangle', lp: 1800, gain: 0.012, lfo: 0.09, depth: 0.8, spread: 7 });
      layerNoise({ type: 'bandpass', freq: 420, q: 0.5, gain: 0.014, lfo: 0.03, depth: 0.7, flfo: 0.02, fdepth: 200, rv: 0.6 });
      S.drip = 2; S.gl = 6; S.ch = 24; S.ci = 0; S.low = 10;
      // ふしぎな音階（全音を多めに）
      S.sc = [62, 64, 66, 68, 69, 71, 73, 74, 76, 78, 80, 81, 83, 85, 86, 88];
      const rel = () => ctx.currentTime - S.t0;
      const hueNote = (h) => S.sc[Math.max(0, Math.min(S.sc.length - 1, Math.floor((h % 360) / 360 * S.sc.length)))];
      window.addEventListener('mu-garden', (e) => {
        if (!on || !ctx) return;
        const d = e.detail || {}, t = rel() + 0.02;
        if (d.t === 'bloom') { const m = hueNote(d.v); note(mf(m), t, 'glass', 0.022, { rv: 1.4, ec: 0.35 }); note(mf(m + 7), t + 0.18, 'glass', 0.012, { rv: 1.4, ec: 0.35 }); }
        else if (d.t === 'sprout') note(mf(hueNote(d.v) - 12), t, 'kalimba', 0.025, { rv: 1.2, ec: 0.3 });
        else if (d.t === 'touch') { const m = hueNote(d.v); [0, 4, 7, 11].forEach((k, i) => note(mf(m + k), t + i * 0.09, 'bell', 0.012, { rv: 1.4, ec: 0.35 })); }
        else if (d.t === 'wave') { for (let i = 0; i < 9; i++) note(mf(S.sc[2 + i]), t + i * 0.45, 'glass', 0.012, { rv: 1.5, ec: 0.3 }); }
      });
    },
    step(t, u) {
      while (S.drip < u) {
        // 洞の天井から落ちる水（遠くで、長く響く）
        note(rr(900, 1700), S.drip, 'plip', rr(0.02, 0.045), { rv: 1.6, ec: 0.5 });
        S.drip += rr(1.8, 6.5);
      }
      while (S.gl < u) {
        const n = Math.floor(rr(2, 5)); let i = Math.floor(rr(3, S.sc.length - 4));
        for (let k = 0; k < n; k++) { i = Math.max(0, Math.min(S.sc.length - 1, i + pick([-2, -1, 1, 2, 3]))); note(mf(S.sc[i]), S.gl + k * rr(0.7, 1.4), k % 2 ? 'glass' : 'bell', 0.016, { rv: 1.5, ec: 0.4 }); }
        S.gl += rr(7, 13);
      }
      while (S.low < u) {
        // 遠い、低いうなり（洞の奥の空気）
        tone(mf(pick([26, 29, 31])), S.low, 14, 0.04, { type: 'sine', a: 5, r: 6, rv: 1.0, lp: 220, vib: 4, vibHz: 0.15 });
        S.low += rr(16, 26);
      }
      while (S.ch < u) {
        const chords = [[38, 45, 50, 57, 61], [36, 43, 50, 55, 62], [40, 47, 52, 56, 63], [35, 42, 49, 54, 61]];
        S.ci = (S.ci + 1) % chords.length; S.pad.to(chords[S.ci].map(mf), S.ch, 5);
        S.hi.to([chords[S.ci][3] + 24, chords[S.ci][4] + 24].map(mf), S.ch, 6);
        S.ch += 24;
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
  // 画面を隠した・閉じた・移ったときの音の下げ方は、音の出口（js/sound-exit.js）がまとめて受け持つ。
  // ほかのページから「戻る」で帰ってきたときは「音なし」から始める（自動では鳴らさない）
  window.addEventListener('pageshow', (e) => { if (e.persisted && on) btn.click(); });
})();
