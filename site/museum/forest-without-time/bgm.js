// 吉岡美術館 展示ごとの音楽（歌詞なし・その場で合成する環境音楽）。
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
  const clampN = (v, a, b) => Math.max(a, Math.min(b, v));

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

  // S-02 雪の保管部屋：あたたかい和音、ゆっくりのオルゴール、暖炉のぱちぱち
  P.snowroom = {
    vol: 1.02,
    init() {
      S.pad = layerOsc([40, 47, 52, 56, 59].map(mf), { type: 'triangle', lp: 900, flfo: 0.04, fdepth: 250, gain: 0.12 });
      layerNoise({ freq: 600, gain: 0.012, lfo: 0.05, rv: 0.2 });
      S.mb = 1.5; S.fire = 0.5; S.ch = 18; S.ci = 0;
      S.scale = [64, 66, 68, 71, 73, 76, 78, 80, 83];
    },
    step(t, u) {
      while (S.mb < u) {
        let idx = Math.floor(rr(2, 6)); const n = Math.floor(rr(4, 8));
        for (let i = 0; i < n; i++) {
          idx = Math.max(0, Math.min(S.scale.length - 1, idx + pick([-2, -1, 1, 1, 2])));
          note(mf(S.scale[idx]), S.mb + i * 0.5 + rr(-0.015, 0.015), 'box', 0.05, { rv: 0.7, ec: 0.15 });
        }
        S.mb += n * 0.5 + rr(3, 6);
      }
      while (S.fire < u) {
        burst(S.fire, rr(1500, 4500), 1.2, rr(0.01, 0.035), 0.02, { rv: 0.1 });
        S.fire += rr(0.08, 0.7);
      }
      while (S.ch < u) {
        const chords = [[40, 47, 52, 56, 59], [45, 52, 57, 59, 64], [37, 44, 52, 56, 61], [42, 49, 54, 57, 61]];
        S.ci = (S.ci + 1) % chords.length; S.pad.to(chords[S.ci].map(mf), S.ch, 3);
        S.ch += 20;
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

  // S-04 名前のない庭：カリンバのような粒、明るい空気の和音、風
  P.garden = {
    vol: 0.92,
    init() {
      S.pad = layerOsc([43, 50, 55, 59, 62].map(mf), { type: 'sine', lp: 1200, gain: 0.1, lfo: 0.05, depth: 0.4 });
      layerNoise({ type: 'bandpass', freq: 900, q: 0.6, gain: 0.02, lfo: 0.06, rv: 0.3 });
      S.k = 1; S.ch = 16; S.ci = 0;
    },
    step(t, u) {
      const sc = [67, 69, 71, 74, 76, 79, 81, 83, 86];
      while (S.k < u) {
        note(mf(pick(sc)), S.k, 'kalimba', 0.06, { rv: 0.6, ec: 0.35 });
        S.k += pick([0.35, 0.7, 0.7, 1.05, 1.4, 2.1]);
      }
      while (S.ch < u) {
        const chords = [[43, 50, 55, 59, 62], [48, 55, 59, 64, 67], [40, 47, 52, 55, 62], [45, 52, 57, 60, 64]];
        S.ci = (S.ci + 1) % chords.length; S.pad.to(chords[S.ci].map(mf), S.ch, 2.5);
        S.ch += 16;
      }
    },
  };

  // S-05 世界が眠っている間に：夜の子守歌のような、やわらかい鍵盤の和音
  P.sleepcity = {
    vol: 2.26,
    init() {
      layerNoise({ freq: 220, gain: 0.03, rv: 0.2 });
      S.c = 0.5; S.ci = 0; S.mel = 3;
    },
    step(t, u) {
      const chords = [[41, 57, 60, 64, 69], [40, 55, 59, 62, 67], [38, 53, 57, 60, 65], [36, 52, 55, 59, 64]];
      while (S.c < u) {
        const ch = chords[S.ci]; S.ci = (S.ci + 1) % chords.length;
        ch.forEach((m, i) => note(mf(m), S.c + i * 0.11, 'piano', i === 0 ? 0.05 : 0.03, { rv: 0.7, lp: 1600 }));
        S.c += 6.4;
      }
      while (S.mel < u) {
        note(mf(pick([72, 74, 76, 79, 81])), S.mel, 'piano', 0.028, { rv: 0.8, ec: 0.25, lp: 2200 });
        S.mel += rr(1.6, 4.8);
      }
    },
  };

  // P-01 誰も知らない星座：音の狂ったオルゴールのワルツ、短二度で唸る低音
  P.constellations = {
    vol: 0.6,
    init() {
      layerOsc([36, 37].map(mf), { type: 'sine', lp: 300, gain: 0.12, lfo: 0.04, depth: 0.4 });
      S.w = 1; S.idx = 4; S.beat = 0;
      S.sc = [60, 62, 63, 66, 67, 68, 71, 72, 75];
    },
    step(t, u) {
      while (S.w < u) {
        const b = S.beat % 3;
        if (R() > 0.12) {
          S.idx = Math.max(0, Math.min(S.sc.length - 1, S.idx + pick([-2, -1, 1, 2, 0])));
          note(mf(S.sc[S.idx]), S.w, 'box', b === 0 ? 0.05 : 0.032, { wob: rr(-45, 45), rv: 0.8, ec: 0.2 });
          if (b === 0) note(mf(S.sc[S.idx] - 24), S.w, 'box', 0.03, { wob: rr(-30, 30), rv: 0.6 });
        }
        S.beat++;
        S.w += 0.52 * (1 + 0.25 * Math.sin(S.beat * 0.21)) + (b === 2 && R() < 0.15 ? 0.6 : 0);
      }
    },
  };

  // P-02 時間のない森：低い不協和のうなり、風、木を叩く音、ゆっくり下がる音
  // 場面で強弱をはっきりつける。花が咲くあいだは静か。大蛇が来ると、低い不規則な心臓の鼓動、ゆがんだ低い不協和音、
  //   這う音が、数秒かけて満ちてくる（急に大きくはしない）。口が迫ると鼓動は速くなり和音はきしみながら上ずる。
  //   人が走ってくると、速い鼓動と細い耳鳴り。のみこまれると、すべてがすっと引いて、静けさに戻る。
  //   場面は scene.js が body の data-forest に書く（calm / bloom / snake / gape / run / eat）
  P.forest = {
    vol: 0.94,
    init() {
      const now = ctx.currentTime;
      const mkG = (v) => { const g = ctx.createGain(); g.gain.setValueAtTime(v, now); return g; };
      // 1) ふだんのうなり
      S.gDrone = mkG(0.55); S.gDrone.connect(bus);
      const lpD = ctx.createBiquadFilter(); lpD.type = 'lowpass'; lpD.frequency.value = 260; lpD.Q.value = 0.8; lpD.connect(S.gDrone);
      const lD = ctx.createOscillator(); lD.frequency.value = 0.03; const lDg = ctx.createGain(); lDg.gain.value = 120; lD.connect(lDg); lDg.connect(lpD.frequency); lD.start();
      [33, 34, 40].forEach((m, i) => { const os = ctx.createOscillator(); os.type = 'sawtooth'; os.frequency.value = mf(m); os.detune.value = (i % 2 ? 8 : -8) + rr(-3, 3); const g = ctx.createGain(); g.gain.value = 0.12 / 3; os.connect(g); g.connect(lpD); os.start(); });
      const sv = ctx.createGain(); sv.gain.value = 0.25; S.gDrone.connect(sv); sv.connect(verb);
      // 2) 風
      S.gWind = mkG(0.8); S.gWind.connect(bus);
      { const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true; const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 420; f.Q.value = 0.8; const g = ctx.createGain(); g.gain.value = 0.05;
        const l = ctx.createOscillator(); l.frequency.value = 0.045; const lg = ctx.createGain(); lg.gain.value = 0.045; l.connect(lg); lg.connect(g.gain); l.start();
        const l2 = ctx.createOscillator(); l2.frequency.value = 0.03; const lg2 = ctx.createGain(); lg2.gain.value = 200; l2.connect(lg2); lg2.connect(f.frequency); l2.start();
        s.connect(f); f.connect(g); g.connect(S.gWind); const w = ctx.createGain(); w.gain.value = 0.3; g.connect(w); w.connect(verb); s.start(); }
      // 3) 大蛇の和音：半音でぶつかる低い音を、ゆがませて（倍音がざらつく）、ゆっくり閉じたり開いたりする暗いフィルターに通す
      S.gSnake = mkG(0.0001); S.gSnake.connect(bus);
      { const vs = ctx.createGain(); vs.gain.value = 0.4; S.gSnake.connect(vs); vs.connect(verb); }
      const ws = ctx.createWaveShaper(); const N = 1024, cv = new Float32Array(N); for (let i = 0; i < N; i++) { const x = i / (N - 1) * 2 - 1; cv[i] = Math.tanh(x * 3.2) * 0.8; } ws.curve = cv; ws.oversample = '2x';
      S.lpS = ctx.createBiquadFilter(); S.lpS.type = 'lowpass'; S.lpS.frequency.setValueAtTime(320, now); S.lpS.Q.value = 4;
      const lS = ctx.createOscillator(); lS.frequency.value = 0.07; const lSg = ctx.createGain(); lSg.gain.value = 110; lS.connect(lSg); lSg.connect(S.lpS.frequency); lS.start();
      const pre = ctx.createGain(); pre.gain.value = 0.55; pre.connect(ws); ws.connect(S.lpS); const post = ctx.createGain(); post.gain.value = 0.11; S.lpS.connect(post); post.connect(S.gSnake);
      S.cl = [[29, 0], [30, 0], [35, 0], [41, 0], [42, 0]].map(([m], i) => { const os = ctx.createOscillator(); os.type = i < 2 ? 'sawtooth' : 'triangle'; os.frequency.value = mf(m); os.detune.value = rr(-12, 12);
        const l = ctx.createOscillator(); l.frequency.value = rr(0.05, 0.13); const lg = ctx.createGain(); lg.gain.value = rr(10, 22); l.connect(lg); lg.connect(os.detune); l.start();
        const g = ctx.createGain(); g.gain.value = 1 / 5; os.connect(g); g.connect(pre); os.start(); return os; });
      // 4) 這う音：かすれた高い雑音が、うねりながら寄っては離れる
      S.gSlither = mkG(0.0001); S.gSlither.connect(bus);
      { const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true; const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2600; f.Q.value = 1.6; const g = ctx.createGain(); g.gain.value = 0.03;
        const l = ctx.createOscillator(); l.frequency.value = 0.6; const lg = ctx.createGain(); lg.gain.value = 0.026; l.connect(lg); lg.connect(g.gain); l.start();
        const l2 = ctx.createOscillator(); l2.frequency.value = 0.23; const lg2 = ctx.createGain(); lg2.gain.value = 900; l2.connect(lg2); lg2.connect(f.frequency); l2.start();
        s.connect(f); f.connect(g); g.connect(S.gSlither); s.start(); }
      // 5) 耳鳴り：わずかにずれた二つの細い音がうなる（人が走ってくるとき）
      S.gRing = mkG(0.0001); S.gRing.connect(bus);
      [1760, 1767.5].forEach((f) => { const os = ctx.createOscillator(); os.type = 'sine'; os.frequency.value = f; const g = ctx.createGain(); g.gain.value = 0.006; os.connect(g); g.connect(S.gRing); os.start(); });
      S.knock = 4; S.creep = 6; S.cm = 70; S.hb = 3; S.lv = 0; S.mode = '';
    },
    // 場面ごとの目標（音量は数秒かけて移る）
    mix: {
      calm: { drone: 0.42, wind: 0.75, snake: 0.0001, sl: 0.0001, ring: 0.0001, hb: 0, hbI: 1.25, lp: 260, det: 0, tau: 3.5 },
      bloom: { drone: 0.62, wind: 0.9, snake: 0.05, sl: 0.0001, ring: 0.0001, hb: 0.25, hbI: 1.15, lp: 300, det: 0, tau: 4 },
      snake: { drone: 0.85, wind: 0.55, snake: 0.85, sl: 0.9, ring: 0.0001, hb: 1, hbI: 1.0, lp: 420, det: 0, tau: 2.6 },
      gape: { drone: 0.9, wind: 0.35, snake: 1.1, sl: 0.5, ring: 0.25, hb: 1.15, hbI: 0.7, lp: 640, det: 55, tau: 1.8 },
      run: { drone: 0.55, wind: 0.4, snake: 0.35, sl: 0.2, ring: 0.9, hb: 0.9, hbI: 0.55, lp: 360, det: 20, tau: 1.6 },
      eat: { drone: 0.12, wind: 0.2, snake: 0.0001, sl: 0.0001, ring: 0.0001, hb: 0, hbI: 1.4, lp: 200, det: -30, tau: 0.6 },
    },
    step(t, u) {
      const md = (D.body && D.body.dataset.forest) || 'calm', M = this.mix[md] || this.mix.calm;
      if (md !== S.mode) {
        S.mode = md; const now = ctx.currentTime;
        S.gDrone.gain.setTargetAtTime(M.drone, now, M.tau); S.gWind.gain.setTargetAtTime(M.wind, now, M.tau);
        S.gSnake.gain.setTargetAtTime(M.snake, now, M.tau); S.gSlither.gain.setTargetAtTime(M.sl, now, M.tau); S.gRing.gain.setTargetAtTime(M.ring, now, M.tau * 1.4);
        S.lpS.frequency.setTargetAtTime(M.lp, now, M.tau * 1.5);
        S.cl.forEach((os, i) => os.frequency.setTargetAtTime(mf([29, 30, 35, 41, 42][i]) * Math.pow(2, M.det * (1 + i * 0.12) / 1200), now, 4));
      }
      // 鼓動の強さは、少しずつしか変えない（0.4 秒ごとに最大 0.04。満ちるまで約 10 秒）
      S.lv += clampN(M.hb - S.lv, -0.12, 0.04);
      // 心臓の鼓動：ドクン（低い音が沈む）＋ドン。間はふぞろいで、ときどき抜けたり、詰まったりする
      while (S.hb < u) {
        if (S.lv > 0.02) {
          const a = 0.16 * S.lv;
          tone(56, S.hb, 0.3, a, { type: 'sine', to: 34, glideAt: 0.85, a: 0.025, r: 0.24, lp: 160, rv: 0.12 });
          tone(112, S.hb, 0.12, a * 0.22, { type: 'triangle', to: 60, glideAt: 0.8, a: 0.02, r: 0.09, lp: 300, rv: 0.1 });
          tone(48, S.hb + 0.27, 0.32, a * 0.72, { type: 'sine', to: 30, glideAt: 0.85, a: 0.03, r: 0.26, lp: 140, rv: 0.14 });
          burst(S.hb, 90, 0.9, a * 0.35, 0.06, { type: 'lowpass', rv: 0.1, a: 0.02 });
        }
        const I = M.hbI;
        S.hb += R() < 0.08 ? I * rr(1.7, 2.1) : R() < 0.1 ? I * rr(0.45, 0.6) : I * rr(0.88, 1.12);
      }
      const quiet = md === 'calm' || md === 'eat';
      while (S.knock < u) {
        const n = pick([1, 2, 3]);
        if (md !== 'eat') for (let i = 0; i < n; i++) burst(S.knock + i * 0.22, rr(600, 900), 8, quiet ? 0.05 : 0.08, 0.05, { rv: 0.9 });
        S.knock += quiet ? rr(9, 18) : rr(4, 9);
      }
      while (S.creep < u) {
        if (md !== 'eat') tone(mf(S.cm), S.creep, 5, quiet ? 0.016 : 0.028, { type: 'sine', vib: md === 'snake' || md === 'gape' ? 26 : 12, vibHz: 4.5, rv: 1.0, to: mf(S.cm - (md === 'gape' ? 3 : 1)) });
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

  // P-06 呼吸する絵画：吸って吐く息の音、オルガンの塊、遠い鈍い音
  P.paint = {
    vol: 1.08,
    init() {
      layerNoise({ freq: 700, gain: 0.07, lfo: 1 / 7, depth: 0.95, rv: 0.4 });
      layerOsc([50, 51, 57, 62, 63].map(mf), { type: 'triangle', lp: 900, gain: 0.08, lfo: 1 / 14, depth: 0.7 });
      S.th = 5;
    },
    step(t, u) {
      while (S.th < u) {
        tone(46, S.th, 1.6, 0.13, { type: 'sine', a: 0.04, r: 1.4, lp: 120, rv: 0.8 });
        S.th += rr(12, 18);
      }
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

  // P-09 踊りつづける空っぽのおじさん：古いレコードのようなワルツ、回転のゆれ、針の雑音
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
