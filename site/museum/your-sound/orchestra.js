// 君の音：オーケストラ風の BGM。音はすべてこの場で合成する（録音・外部の読み込みはなし）。
// ・曲の形（前奏→1番→サビ→…→語り→最後のサビ→転調→おわり）と和音の流れ（song-chords.js）、
//   旋律（song-melody.js：もとの曲から書き出した旋律）にそって、弦・ピアノ・ハープ・木管・ホルン・ティンパニを重ねる。
// ・歌声は入れない。旋律は、場面ごとにチェロ → ヴァイオリン → フルート → 弦の合奏… と受け渡していく。
// ・時間は「曲の時間」で決まり、速さを変えると、音の高さはそのままでテンポだけが変わる。
// window.YS_ORCH.create(actx, { tl, chords, melody }) → { start(songT, map), stop(fade), resync(map), setMaster(v) }
//   map(songT) → その曲の時間が鳴る AudioContext の時刻、map.speed → 速さ
(function () {
  'use strict';
  const G = typeof window !== 'undefined' ? window : globalThis;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);

  // 場面ごとの編成（0〜1）。I は全体の強さ
  const ARR = {
    intro: { I: 0.18, pad: 0.25, hi: 0, piano: 1, arp: 'slow', harp: 0, bell: 0.55, rain: 0.7, mel: '', cnt: 0, horn: 0, timp: 0 },
    v1: { I: 0.32, pad: 0.5, hi: 0.15, piano: 0.9, arp: 'eighth', harp: 0.2, bell: 0, rain: 0.25, mel: 'cello', cnt: 0, horn: 0, timp: 0 },
    c1: { I: 0.72, pad: 0.85, hi: 0.6, piano: 0.45, arp: 'block', harp: 0.85, bell: 0.2, rain: 0, mel: 'vlns', cnt: 0.55, horn: 0.35, timp: 0.5 },
    v2: { I: 0.35, pad: 0.45, hi: 0.2, piano: 0.9, arp: 'eighth', harp: 0.25, bell: 0, rain: 0.35, mel: 'vln', cnt: 0, horn: 0, timp: 0, pizz: 0.7 },
    c2: { I: 0.85, pad: 0.95, hi: 0.8, piano: 0.4, arp: 'block', harp: 1, bell: 0.25, rain: 0, mel: 'vlnOct', cnt: 0.7, horn: 0.6, timp: 0.65 },
    v3: { I: 0.38, pad: 0.35, hi: 0.55, piano: 0.3, arp: 'slow', harp: 0.75, bell: 0.85, rain: 0, mel: 'flute', cnt: 0, horn: 0, timp: 0 },
    br: { I: 0.5, pad: 0.6, hi: 0.4, piano: 0.75, arp: 'eighth', harp: 0.4, bell: 0, rain: 0.3, mel: 'cello', cnt: 0.4, horn: 0.3, timp: 0.3, build: 1 },
    v4: { I: 0.34, pad: 0.45, hi: 0.3, piano: 0.9, arp: 'eighth', harp: 0.3, bell: 0.3, rain: 0, mel: 'oboe', cnt: 0, horn: 0, timp: 0 },
    spoken: { I: 0.2, pad: 0.15, hi: 0.3, piano: 1, arp: 'slow', harp: 0, bell: 0.35, rain: 0.8, mel: '', cnt: 0, horn: 0, timp: 0 },
    c3: { I: 0.9, pad: 1, hi: 0.85, piano: 0.45, arp: 'block', harp: 1, bell: 0.3, rain: 0, mel: 'vlnOct', cnt: 0.75, horn: 0.7, timp: 0.7, low: 1 },
    c4: { I: 1, pad: 1, hi: 1, piano: 0.5, arp: 'block', harp: 1, bell: 0.4, rain: 0, mel: 'vlnOct', cnt: 0.85, horn: 0.9, timp: 0.85, low: 1 },
    end: { I: 0.36, pad: 0.45, hi: 0.5, piano: 0.85, arp: 'slow', harp: 0.6, bell: 0.5, rain: 0.2, mel: 'vln', cnt: 0, horn: 0.2, timp: 0, fade: 1 },
  };

  function plan(tl, chords, melody) {
    const S = tl.sections, DUR = tl.dur;
    const secIdx = (t) => { let i = 0; for (let j = 0; j < S.length; j++) if (t >= S[j].t) i = j; return i; };
    const secEnd = (i) => (i + 1 < S.length ? S[i + 1].t : DUR);
    const arr = (t) => ARR[S[secIdx(t)].id] || ARR.v1;
    // 全体の強さ：場面の切りかわりは 3 秒かけて。サビの前は少しふくらみ、橋は少しずつ高まる。おわりは消えていく
    function inten(t) {
      const i = secIdx(t), s = S[i], A = ARR[s.id] || ARR.v1, P = i > 0 ? ARR[S[i - 1].id] || ARR.v1 : A;
      // 大きく変わるところ（静か→サビ）は、6 秒かけてゆっくり（急に大きくしない）
      const xf = Math.abs(A.I - P.I) > 0.4 ? 6 : 3;
      let v = P.I + (A.I - P.I) * ss(0, xf, t - s.t);
      const e = secEnd(i), nxt = i + 1 < S.length ? ARR[S[i + 1].id] : null;
      if (A.build) v = A.I + (0.95 - A.I) * ss(s.t, e - 8, t) - 0.45 * ss(e - 8, e - 1, t);
      if (nxt && nxt.I > A.I + 0.2 && !A.build) v += (nxt.I - A.I) * 0.4 * ss(e - (nxt.I - A.I > 0.4 ? 7 : 3), e, t);
      if (A.fade) v *= 1 - ss(s.t + 14, DUR, t);
      return clamp(v, 0, 1);
    }
    const sing = (tl.lines || []).filter((l) => l.kind === 'sing');
    // 旋律は、歌詞の行があるところだけ歌う（行ごとに息つぎ）
    const lineOf = (t) => { for (let i = 0; i < sing.length; i++) { const l = sing[i]; if (t >= l.t0 - 0.45 && t < l.t1 + 0.2) return i; } return -1; };
    const ev = [];
    const STEP = 60 / melody.bpm / melody.step, BEAT = STEP * 4;
    // 和音ごとの声部（前の和音から近い音を選んで、なめらかにつなぐ）
    let prevHi = [67, 71, 74], prevMid = [59, 62];
    const nearest = (pc, ref, lo, hi) => { let best = 0, bd = 1e9; for (let m = lo; m <= hi; m++) if (((m % 12) + 12) % 12 === pc) { const d = Math.abs(m - ref); if (d < bd) { bd = d; best = m; } } return best; };
    for (let k = 0; k < chords.length; k++) {
      const c = chords[k], t0 = c[0], t1 = k + 1 < chords.length ? chords[k + 1][0] : DUR;
      if (t0 >= DUR - 0.5) continue;
      const root = c[1], third = c[2] ? 4 : 3, dur = Math.max(0.4, t1 - t0), A = arr(t0);
      const pcs = [root % 12, (root + third) % 12, (root + 7) % 12];
      const hi = prevHi.map((m, i) => nearest(pcs[(i + 1) % 3], m, 62, 81));
      const mid = prevMid.map((m, i) => nearest(pcs[i % 3], m, 52, 66));
      prevHi = hi; prevMid = mid;
      const bass = 36 + root, cel = 48 + root;
      ev.push({ t: t0, k: 'pad', d: dur, m: [bass, cel], lv: A.pad, low: 1 });
      ev.push({ t: t0, k: 'pad', d: dur, m: mid, lv: A.pad * 0.8 });
      if (A.hi) ev.push({ t: t0, k: 'pad', d: dur, m: hi, lv: A.hi * 0.7, hi: 1 });
      if (A.low) ev.push({ t: t0, k: 'pad', d: dur, m: [bass - 12], lv: 0.6, low: 1 });
      if (A.horn) ev.push({ t: t0, k: 'horn', d: dur, m: [48 + ((root + 7) % 12), 48 + ((root + third) % 12) + 12], lv: A.horn });
      if (A.cnt) ev.push({ t: t0 + Math.min(dur * 0.25, BEAT), k: 'cnt', d: dur * 0.75, m: [nearest(pcs[1], 76, 69, 81)], lv: A.cnt });
      // ピアノ
      if (A.piano) {
        const tones = [cel, cel + 7, cel + 12, cel + 12 + third, cel + 19, cel + 12 + third, cel + 12, cel + 7];
        if (A.arp === 'eighth') for (let s = 0, n = 0; s < dur - 0.05; s += STEP * 2, n++) ev.push({ t: t0 + s, k: 'piano', m: tones[n % 8], lv: A.piano * (n % 4 === 0 ? 1 : 0.72) });
        else if (A.arp === 'slow') for (let s = 0, n = 0; s < dur - 0.05; s += BEAT, n++) { ev.push({ t: t0 + s, k: 'piano', m: [cel, cel + 7, cel + 12 + third, cel + 19][n % 4] + (n % 4 === 3 ? 0 : 0), lv: A.piano * (n % 4 === 0 ? 1 : 0.8) }); }
        else for (let s = 0; s < dur - 0.05; s += BEAT * 2) { for (const m of [cel - 12, cel + 7, cel + 12 + third]) ev.push({ t: t0 + s, k: 'piano', m, lv: A.piano * 0.7 }); }
      }
      // ハープ（和音のはじめに、上へのぼる分散和音）
      if (A.harp) { const up = [cel, cel + third, cel + 7, cel + 12, cel + 12 + third, cel + 19, cel + 24]; up.forEach((m, n) => ev.push({ t: t0 + n * STEP * (A.arp === 'block' ? 1 : 1.5), k: 'harp', m: m + 12, lv: A.harp * (1 - n * 0.06) })); }
      if (A.pizz) for (let s = 0; s < dur - 0.05; s += BEAT) ev.push({ t: t0 + s, k: 'pizz', m: s % (BEAT * 2) < 0.01 ? bass + 12 : cel + 7, lv: A.pizz });
      if (A.bell && (k % 2 === 0)) ev.push({ t: t0 + BEAT * 0.5, k: 'bell', m: 84 + pcs[(k >> 1) % 3], lv: A.bell });
      if (A.timp && (Math.abs(t0 - S[secIdx(t0)].t) < 0.3)) ev.push({ t: t0, k: 'timp', m: 36 + (root % 12 > 7 ? root - 12 : root), lv: A.timp, roll: 1 });
    }
    // 転調の前（最後のサビの前）に、ティンパニのロールと弦のふくらみ
    const c4 = S.find((s) => s.id === 'c4');
    if (c4) { ev.push({ t: c4.t - 3.4, k: 'timp', m: 40, lv: 0.75, roll: 1, len: 3.4 }); ev.push({ t: c4.t, k: 'cym', lv: 0.5 }); }
    const c1 = S.find((s) => s.id === 'c1'); if (c1) ev.push({ t: c1.t, k: 'cym', lv: 0.3 });
    const c3 = S.find((s) => s.id === 'c3'); if (c3) ev.push({ t: c3.t, k: 'cym', lv: 0.4 });
    // 旋律
    const notes = melody.notes;
    let phrase = null;
    const flush = () => { if (phrase && phrase.n.length) ev.push(phrase); phrase = null; };
    for (const n of notes) {
      const t = n[0] * STEP; let d = n[1] * STEP;
      const li = lineOf(t);
      if (li < 0) { flush(); continue; }
      d = Math.min(d, sing[li].t1 + 0.35 - t);
      if (d < STEP * 0.6) continue;
      const A = arr(t);
      if (!A.mel) { flush(); continue; }
      let inst = A.mel;
      const s = S[secIdx(t)];
      if (s.id === 'br' && t > (s.t + secEnd(secIdx(t))) / 2) inst = 'vlns';
      if (phrase && (phrase.inst !== inst || phrase.li !== li || t - phrase.end > STEP * 1.2)) flush();
      if (!phrase) phrase = { t, k: 'mel', inst, n: [], end: t, li };
      phrase.n.push([t, d, n[2]]); phrase.end = t + d;
    }
    flush();
    // おわり：歌が終わったあとの旋律を、オルゴールのような小さな音で、ひとつずつ（足あとが窓へ向かうあいだ）
    const lastSing = sing.length ? sing[sing.length - 1].t1 : DUR;
    for (const n of notes) {
      const t = n[0] * STEP;
      if (t < lastSing + 0.5 || t > DUR - 2.5) continue;
      ev.push({ t, k: 'box', m: n[2] + 12, lv: 1 - 0.55 * ss(DUR - 12, DUR - 2, t), d: n[1] * STEP });
    }
    ev.sort((a, b) => a.t - b.t);
    return { ev, inten, arr, STEP };
  }

  function create(ac, opt) {
    const P = plan(opt.tl, opt.chords, opt.melody);
    const out = ac.createGain(); out.gain.value = 0.0001;
    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -20; comp.knee.value = 18; comp.ratio.value = 3.5; comp.attack.value = 0.02; comp.release.value = 0.4;
    out.connect(comp); comp.connect(opt.out || ac.destination);
    // 残響（広いホール）
    const len = Math.round(ac.sampleRate * 4.2), ir = ac.createBuffer(2, len, ac.sampleRate);
    let q = 24680;
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) { q = (q * 16807) % 2147483647; const tt = i / ac.sampleRate; d[i] = (q / 1073741823.5 - 1) * Math.pow(1 - i / len, 2.2) * (tt < 0.02 ? tt / 0.02 : 1); } }
    const verb = ac.createConvolver(); verb.buffer = ir;
    const wet = ac.createGain(); wet.gain.value = 0.55; verb.connect(wet); wet.connect(out);
    const dry = ac.createGain(); dry.gain.value = 0.75; dry.connect(out);
    const bus = ac.createGain(); bus.connect(dry); bus.connect(verb);
    // 弦のゆれ（ビブラート）
    const lfo = ac.createOscillator(); lfo.frequency.value = 5.1; lfo.start();
    // 雨の音（ごく小さく）
    const nb = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), nd = nb.getChannelData(0);
    for (let i = 0; i < nd.length; i++) { q = (q * 16807) % 2147483647; nd[i] = q / 1073741823.5 - 1; }
    const rainSrc = ac.createBufferSource(); rainSrc.buffer = nb; rainSrc.loop = true;
    const rainF = ac.createBiquadFilter(); rainF.type = 'bandpass'; rainF.frequency.value = 3200; rainF.Q.value = 0.4;
    const rainG = ac.createGain(); rainG.gain.value = 0;
    rainSrc.connect(rainF); rainF.connect(rainG); rainG.connect(dry); rainSrc.start();

    let map = null, idx = 0, timer = 0, live = [], master = 0.5, on = false, gen = 0;
    const track = (nodes, g, at, kind) => { live.push({ nodes, g, at, kind: kind || '' }); if (live.length > 400) live.splice(0, 100); };
    const env = (g, at, atk, peak, hold, rel) => {
      g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(peak, at + atk);
      g.gain.setValueAtTime(peak, at + Math.max(atk, hold)); g.gain.exponentialRampToValueAtTime(0.0001, at + Math.max(atk, hold) + rel);
      return at + Math.max(atk, hold) + rel + 0.05;
    };
    function osc(type, f, at, end, dst, det) {
      const o = ac.createOscillator(); o.type = type; o.frequency.value = f; if (det) o.detune.value = det;
      o.connect(dst); o.start(at); o.stop(end); o.onended = () => { try { o.disconnect(); } catch (e) { } };
      return o;
    }
    // ---- 楽器 ----
    function pad(e, at, sp, I) {
      const d = e.d / sp, lv = e.lv * (0.2 + 0.8 * Math.pow(I, 1.15)) * (e.low ? 0.5 : e.hi ? 0.32 : 0.36) / Math.max(1, e.m.length * 0.8);
      if (lv < 0.002) return;
      const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = (e.low ? 500 : 900) + 2600 * I * (e.hi ? 1 : 0.6); f.Q.value = 0.5;
      const g = ac.createGain(); f.connect(g); g.connect(bus);
      const end = env(g, at, Math.min(1.4, d * 0.45) + (e.hi ? 0.3 : 0), lv, d, 1.6);
      const vd = ac.createGain(); vd.gain.value = e.low ? 3 : 7; lfo.connect(vd);
      const os = [];
      for (const m of e.m) for (const dt of (e.low ? [-5, 6] : [-9, 0, 8])) { const o = osc('sawtooth', hz(m), at, end, f, dt); vd.connect(o.detune); os.push(o); }
      track(os, g, at);
    }
    function horn(e, at, sp, I) {
      const d = e.d / sp, lv = e.lv * I * 0.07;
      const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 520 + 700 * I; f.Q.value = 1.2;
      const g = ac.createGain(); f.connect(g); g.connect(bus);
      const end = env(g, at, 0.5, lv, d, 1.0);
      track(e.m.map((m) => osc('sawtooth', hz(m), at, end, f, 3)), g, at);
    }
    function cnt(e, at, sp, I) { // 木管の長い音（対旋律）
      const d = e.d / sp, lv = e.lv * I * 0.045;
      const g = ac.createGain(); g.connect(bus);
      const end = env(g, at, 0.35, lv, d, 0.8);
      const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2400; f.connect(g);
      const vd = ac.createGain(); vd.gain.value = 9; lfo.connect(vd);
      const o = osc('triangle', hz(e.m[0]), at, end, f); vd.connect(o.detune);
      track([o], g, at);
    }
    function piano(e, at, sp, I) {
      const v = e.lv * (0.45 + 0.55 * Math.min(1, I + 0.3)) * 0.075, f0 = hz(e.m), dec = clamp(3.4 - (e.m - 48) * 0.05, 1.2, 3.6);
      const g = ac.createGain(); const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1800 + 1600 * I; lp.connect(g); g.connect(bus);
      g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(v, at + 0.006); g.gain.exponentialRampToValueAtTime(v * 0.35, at + 0.35); g.gain.exponentialRampToValueAtTime(0.0001, at + dec);
      const end = at + dec + 0.05;
      const g2 = ac.createGain(); g2.gain.value = 0.32; g2.connect(lp);
      const g3 = ac.createGain(); g3.gain.value = 0.1; g3.connect(lp);
      track([osc('sine', f0, at, end, lp), osc('sine', f0 * 2.003, at, end, g2), osc('triangle', f0 * 3.01, at, Math.min(end, at + 0.6), g3)], g, at);
    }
    function harp(e, at, sp, I) {
      const v = e.lv * (0.5 + 0.5 * I) * 0.05, f0 = hz(e.m);
      const g = ac.createGain(); g.connect(bus);
      g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(v, at + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, at + 1.8);
      const g2 = ac.createGain(); g2.gain.value = 0.25; g2.connect(g);
      track([osc('triangle', f0, at, at + 1.9, g), osc('sine', f0 * 2, at, at + 0.9, g2)], g, at);
    }
    function pizz(e, at, sp, I) {
      const v = e.lv * 0.05 * (0.5 + 0.5 * I), f0 = hz(e.m);
      const g = ac.createGain(); const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1200; lp.connect(g); g.connect(bus);
      g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(v, at + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.5);
      track([osc('triangle', f0, at, at + 0.55, lp)], g, at);
    }
    function bell(e, at, sp, I) {
      const v = e.lv * 0.03, f0 = hz(e.m);
      const g = ac.createGain(); g.connect(bus);
      g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(v, at + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, at + 3);
      const g2 = ac.createGain(); g2.gain.value = 0.3; g2.connect(g);
      track([osc('sine', f0, at, at + 3.1, g), osc('sine', f0 * 2.76, at, at + 1.2, g2)], g, at);
    }
    function timp(e, at, sp, I) {
      const n = e.roll ? Math.round((e.len || 1.6) / 0.11) : 1, L = (e.len || 1.6) / sp;
      const g = ac.createGain(); g.connect(bus);
      const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 260; lp.connect(g);
      g.gain.setValueAtTime(0.0001, at);
      if (e.roll) { g.gain.linearRampToValueAtTime(e.lv * 0.05, at + 0.05); g.gain.linearRampToValueAtTime(e.lv * 0.14, at + L); g.gain.exponentialRampToValueAtTime(0.0001, at + L + 1.6); }
      else { g.gain.linearRampToValueAtTime(e.lv * 0.14, at + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, at + 1.6); }
      const end = at + L + 1.7;
      const o = osc('sine', hz(e.m), at, end, lp);
      // 皮をたたく音（ロールのつぶ）
      const ns = ac.createBufferSource(); ns.buffer = nb; ns.loop = true;
      const ng = ac.createGain(); ng.gain.value = 0.25; ns.connect(ng); ng.connect(lp); ns.start(at); ns.stop(end);
      void n;
      track([o, ns], g, at);
    }
    function cym(e, at) {
      const ns = ac.createBufferSource(); ns.buffer = nb; ns.loop = true;
      const hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 5000;
      const g = ac.createGain(); ns.connect(hp); hp.connect(g); g.connect(bus);
      g.gain.setValueAtTime(0.0001, at - 1.2); g.gain.linearRampToValueAtTime(e.lv * 0.02, at); g.gain.exponentialRampToValueAtTime(0.0001, at + 3.5);
      ns.start(Math.max(ac.currentTime, at - 1.2)); ns.stop(at + 3.6);
      track([ns], g, at);
    }
    // 旋律（ひとつのフレーズを、ひとつの声で、なめらかにつないで歌う）
    const MEL = {
      cello: { sh: -12, type: 'sawtooth', lp: 1700, n: 1, lv: 0.085, vib: 14, atk: 0.12 },
      vln: { sh: 0, type: 'sawtooth', lp: 3200, n: 1, lv: 0.06, vib: 16, atk: 0.09 },
      vlns: { sh: 0, type: 'sawtooth', lp: 3000, n: 3, lv: 0.05, vib: 10, atk: 0.14 },
      vlnOct: { sh: 0, type: 'sawtooth', lp: 3400, n: 3, lv: 0.05, vib: 10, atk: 0.14, oct: 1 },
      flute: { sh: 12, type: 'triangle', lp: 4200, n: 1, lv: 0.07, vib: 9, atk: 0.08, breath: 1 },
      oboe: { sh: 0, type: 'square', lp: 2100, n: 1, lv: 0.035, vib: 11, atk: 0.07 },
    };
    function mel(e, at, sp, I, map) {
      const M = MEL[e.inst] || MEL.vln;
      const first = e.n[0], last = e.n[e.n.length - 1];
      const tEnd = map(last[0] + last[1]);
      const g = ac.createGain(); const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = M.lp; lp.Q.value = 0.7;
      const body = ac.createBiquadFilter(); body.type = 'peaking'; body.frequency.value = M.sh < 0 ? 600 : 2600; body.gain.value = 4; body.Q.value = 1.2;
      lp.connect(body); body.connect(g); g.connect(bus);
      const lv = M.lv * (0.55 + 0.45 * I);
      g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(lv, at + M.atk);
      // 音ごとに少しふくらませる（弓の動き）
      for (const n of e.n) { const a = map(n[0]), b = map(n[0] + n[1]); if (b - a > 0.5) { g.gain.setValueAtTime(lv, a + 0.05); g.gain.linearRampToValueAtTime(lv * 1.18, a + (b - a) * 0.5); g.gain.linearRampToValueAtTime(lv * 0.95, b); } }
      g.gain.setValueAtTime(lv * 0.95, tEnd); g.gain.exponentialRampToValueAtTime(0.0001, tEnd + 0.6);
      const end = tEnd + 0.7;
      const vd = ac.createGain(); vd.gain.setValueAtTime(0, at);
      for (const n of e.n) { const a = map(n[0]), b = map(n[0] + n[1]); vd.gain.setValueAtTime(0, a); if (b - a > 0.3) vd.gain.linearRampToValueAtTime(M.vib, Math.min(b, a + 0.45)); }
      lfo.connect(vd);
      const os = [];
      const voices = M.n === 1 ? [0] : [-8, 0, 7];
      for (const oc of M.oct ? [0, 12] : [0]) for (const dt of voices) {
        const o = ac.createOscillator(); o.type = M.type; o.detune.value = dt;
        const f = (n) => hz(n[2] + M.sh + oc);
        o.frequency.setValueAtTime(f(first), at);
        for (let i = 1; i < e.n.length; i++) { const a = map(e.n[i][0]); o.frequency.setValueAtTime(f(e.n[i - 1]), Math.max(at, a - 0.06)); o.frequency.exponentialRampToValueAtTime(f(e.n[i]), a + 0.01); }
        vd.connect(o.detune);
        const og = ac.createGain(); og.gain.value = oc ? 0.45 : 1; o.connect(og); og.connect(lp);
        o.start(at); o.stop(end); o.onended = () => { try { o.disconnect(); } catch (er) { } };
        os.push(o);
      }
      if (M.breath) { const ns = ac.createBufferSource(); ns.buffer = nb; ns.loop = true; const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = hz(first[2] + 12 + M.sh); bp.Q.value = 6; const ngn = ac.createGain(); ngn.gain.value = 0.25; ns.connect(bp); bp.connect(ngn); ngn.connect(lp); ns.start(at); ns.stop(end); os.push(ns); }
      track(os, g, at, 'mel');
    }
    // オルゴール（澄んだ、すぐに消えていく小さな音。上の倍音がほんの少し）
    function box(e, at, sp) {
      const v = e.lv * 0.05, f0 = hz(e.m), dec = clamp(1.6 + (e.d || 1) / sp * 0.6, 1.8, 3.6);
      const g = ac.createGain(); g.connect(bus);
      g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(v, at + 0.005); g.gain.exponentialRampToValueAtTime(v * 0.4, at + 0.4); g.gain.exponentialRampToValueAtTime(0.0001, at + dec);
      const g2 = ac.createGain(); g2.gain.setValueAtTime(0.16, at); g2.gain.exponentialRampToValueAtTime(0.001, at + 0.9); g2.connect(g);
      const g3 = ac.createGain(); g3.gain.setValueAtTime(0.05, at); g3.gain.exponentialRampToValueAtTime(0.001, at + 0.35); g3.connect(g);
      track([osc('sine', f0, at, at + dec + 0.05, g), osc('sine', f0 * 3.0, at, at + 1, g2), osc('sine', f0 * 5.4, at, at + 0.4, g3)], g, at);
    }
    const FN = { pad, horn, cnt, piano, harp, pizz, bell, timp, cym, mel, box };

    function tick() {
      if (!on || !map) return;
      const now = ac.currentTime, sp = map.speed || 1;
      const songNow = map.inv(now);
      // 雨と全体の音量
      const A = P.arr(songNow);
      rainG.gain.setTargetAtTime((A.rain || 0) * 0.012, now, 1.2);
      while (idx < P.ev.length) {
        const e = P.ev[idx], at = map(e.t);
        if (at > now + 1.2) break;
        idx++;
        if (at < now - 0.02) continue;
        try { FN[e.k](e, at, sp, P.inten(e.t), map); } catch (er) { /* 鳴らせない音はとばす */ }
      }
    }
    // fade: 鳴っている音も消す時間（0 なら、まだ始まっていない音だけ取り消す）。only: その種類の鳴っている音だけ消す
    function cancelFuture(fade, only) {
      const now = ac.currentTime;
      const hit = (L) => fade && (!only || L.kind === only);
      for (const L of live) {
        try {
          if (L.at > now + 0.01) { for (const n of L.nodes) n.stop(0); }
          else if (hit(L)) { L.g.gain.cancelScheduledValues(now); L.g.gain.setValueAtTime(Math.max(0.0001, L.g.gain.value), now); L.g.gain.exponentialRampToValueAtTime(0.0001, now + fade); for (const n of L.nodes) n.stop(now + fade + 0.05); }
        } catch (er) { /* もう止まっている */ }
      }
      live = live.filter((L) => L.at <= now + 0.01 && !hit(L));
    }
    function seek(m) {
      map = m; idx = 0;
      const s0 = map.inv(ac.currentTime);
      while (idx < P.ev.length && P.ev[idx].t < s0 - 0.01) idx++;
    }
    return {
      start(m) {
        on = true; gen++; cancelFuture(0.05); seek(m);
        const n = ac.currentTime; out.gain.cancelScheduledValues(n); out.gain.setValueAtTime(0.0001, n); out.gain.linearRampToValueAtTime(master, n + 1.2);
        tick(); clearInterval(timer); timer = setInterval(tick, 150);
      },
      // 速さが変わったとき：先の音を取り消して、いまの位置から組みなおす
      // （伸ばしている和音はそのまま残し、旋律だけをそっと消して、次の句から新しい速さで歌いなおす）
      resync(m) { cancelFuture(0.35, 'mel'); seek(m); tick(); },
      stop(fade) {
        on = false; clearInterval(timer);
        const n = ac.currentTime;
        try { out.gain.cancelScheduledValues(n); out.gain.setValueAtTime(Math.max(0.0001, out.gain.value), n); out.gain.linearRampToValueAtTime(0.0001, n + (fade ? 1.6 : 0.1)); } catch (e) { }
        const g0 = gen; setTimeout(() => { if (gen === g0 && !on) cancelFuture(0.05); }, fade ? 1700 : 150);
      },
      setMaster(v) { master = v; },
    };
  }
  G.YS_ORCH = { create, plan, ARR };
})();
