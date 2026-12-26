// 吉岡美術館：絵を、こまかな光の粒の集まりに変えて見せる、共通の道具
// ・bake：描き終えた一枚の絵を、色はそのままに、明るさのちがう粒の集まりへ置きかえる（はじめに一度だけ）
// ・pass：いま見えている画面から粒だけを拾い、二枚の層をゆっくり代わるがわる明るくして重ねる（動くものにも、粒のきらめきがつく。点滅はしない）
// ・外部の読み込み・保存・通信はしない
(function () {
  'use strict';
  const D = document, G = window, TAU = Math.PI * 2;
  const mk = (w, h) => { const o = D.createElement('canvas'); o.width = Math.max(2, Math.round(w)); o.height = Math.max(2, Math.round(h)); return o; };
  const ss = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  let sd = 1; const rnd = () => { sd = (Math.imul(sd, 1664525) + 1013904223) >>> 0; return sd / 4294967296; };
  let DOT = null; function dot() { if (DOT) return DOT; DOT = mk(48, 48); const c = DOT.getContext('2d'), g = c.createRadialGradient(24, 24, 0, 24, 24, 24); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.13, 'rgba(255,252,240,.8)'); g.addColorStop(0.36, 'rgba(255,240,214,.2)'); g.addColorStop(1, 'rgba(255,236,206,0)'); c.fillStyle = g; c.fillRect(0, 0, 48, 48); return DOT; }
  // o：base 下地の明るさ、n 粒の量、amp 明るさのばらつき、spill ふちからこぼれる割合、seed、star 大きな光の粒の量
  function bake(cv, o) {
    o = Object.assign({ base: 0.7, n: 0.62, amp: 0.95, hue: 0.1, spill: 0.02, star: 1, seed: 11 }, o || {}); sd = o.seed * 7919 + 3;
    const w = cv.width, h = cv.height, c = cv.getContext('2d'); if (w < 4 || h < 4) return cv; const I = c.getImageData(0, 0, w, h), P = I.data, S = new Uint8ClampedArray(P), star = [];
    for (let i = 0; i < P.length; i += 4) { if (!P[i + 3]) continue; const l = (P[i] * 0.35 + P[i + 1] * 0.5 + P[i + 2] * 0.15) / 255, b = o.base + (0.95 - o.base) * ss(0.35, 0.85, l); P[i] *= b; P[i + 1] *= b; P[i + 2] *= b; } // 明るい所は、暗く沈めない
    for (let k = 0, N = Math.round(w * h * o.n); k < N; k++) {
      let x = rnd() * w | 0, y = rnd() * h | 0; const e = (y * w + x) * 4, a = S[e + 3]; if (a < 24) continue; const z = rnd(), l = (S[e] * 0.35 + S[e + 1] * 0.5 + S[e + 2] * 0.15) / 255, g = z > 0.985 ? 1.6 + 0.6 * rnd() : 0.66 + o.amp * rnd() * rnd() * (1 - 0.45 * ss(0.6, 1, l)) + 0.16;
      const ph = rnd() * TAU, lo = 0.24 * ss(0.4, 0.85, l), v = z > 0.985 ? g : g + lo * (1.06 - g) / 0.3 * 0.8, hu = o.hue * (1 + 0.5 * l); let r0 = S[e] * v * (1 + hu * Math.sin(ph)), g0 = S[e + 1] * v * (1 + hu * 0.6 * Math.sin(ph + 2.1)), b0 = S[e + 2] * v * (1 + hu * Math.sin(ph + 4.2)); if (z > 0.985) { r0 += 22; g0 += 22; b0 += 24; } const m = Math.max(r0, g0, b0); if (m > 253) { const t = 253 / m; r0 = r0 * t * 0.9 + 25; g0 = g0 * t * 0.9 + 25; b0 = b0 * t * 0.9 + 25; }
      let out = false; if (rnd() < o.spill) { const an = rnd() * TAU, d = 9 * Math.pow(rnd(), 2.2); x = Math.round(x + Math.cos(an) * d); y = Math.round(y + Math.sin(an) * d); if (x < 0 || y < 0 || x >= w || y >= h) continue; out = true; }
      const i = (y * w + x) * 4, q = 0.55 + 0.45 * rnd(); if (out && P[i + 3] < a) P[i + 3] = Math.max(P[i + 3], a * 0.7); if (!P[i + 3]) continue; P[i] += (r0 - P[i]) * q; P[i + 1] += (g0 - P[i + 1]) * q; P[i + 2] += (b0 - P[i + 2]) * q;
      if (z > 0.9985 && l > 0.2 && star.length < 1400) star.push(x, y, l);
    }
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.putImageData(I, 0, 0); if (o.star) { c.globalCompositeOperation = 'lighter'; const d = dot(); for (let i = 0; i < star.length; i += 3) { const r = (2 + 3 * Math.pow(rnd(), 3)) * o.star; c.globalAlpha = 0.2 + 0.4 * star[i + 2]; c.drawImage(d, star[i] - r, star[i + 1] - r, r * 2, r * 2); } } c.restore(); return cv;
  }
  // 画面ぜんたいの粒。c＝画面、T＝時刻、o：dark もとの絵を沈める量、gain 粒の明るさ、eco 軽い表示
  const L = { w: 0, h: 0, lay: null, buf: null };
  function masks(w, h, big) {
    const T = 512, key = big ? 'b' : 's'; if (!L[key]) { L[key] = [0, 1].map((j) => { sd = 97 + j * 31; const o = mk(T, T), c = o.getContext('2d'), I = c.createImageData(T, T), P = I.data; for (let k = 0, N = T * T * (big ? 0.07 : 0.2); k < N; k++) { const x = rnd() * T | 0, y = rnd() * T | 0, a = 255 * (0.25 + 0.75 * rnd()); for (const [dx, dy, f] of big ? [[0, 0, 1], [1, 0, 0.7], [0, 1, 0.7], [1, 1, 0.5]] : [[0, 0, 1]]) { const i = (((y + dy) & 511) * T + ((x + dx) & 511)) * 4; P[i] = P[i + 1] = P[i + 2] = 255; P[i + 3] = Math.max(P[i + 3], a * f); } } c.putImageData(I, 0, 0); return o; }); }
    return L[key];
  }
  function pass(c, T, o) {
    const cv = c.canvas, w = cv.width, h = cv.height, M = masks(w, h, (o.dpr || 1) > 1.4); if (!L.buf) L.buf = mk(w, h); if (L.buf.width !== w || L.buf.height !== h) { L.buf.width = w; L.buf.height = h; }
    const b = L.buf.getContext('2d'), n = o.eco ? 1 : 2; if (L.pc !== b || L.pk !== M) { L.pc = b; L.pk = M; L.pat = M.map((m) => b.createPattern(m, 'repeat')); }
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
    for (let j = 0; j < n; j++) {
      b.setTransform(1, 0, 0, 1, 0, 0); b.globalCompositeOperation = 'copy'; b.drawImage(cv, 0, 0); b.globalCompositeOperation = 'destination-in'; b.fillStyle = L.pat[j]; b.fillRect(0, 0, w, h); b.globalCompositeOperation = 'source-over';
      if (j === 0 && o.dark) { c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.fillStyle = `rgba(8,5,14,${o.dark})`; c.fillRect(0, 0, w, h); }
      c.globalCompositeOperation = 'lighter'; c.globalAlpha = Math.min(1, (o.gain || 0.6) * (n === 1 ? 1.4 : 1 + 0.35 * Math.sin(T * 0.6 + j * Math.PI))); c.drawImage(L.buf, 0, 0);
    }
    if (o.bloom) { // にじみ：小さくしてから、ひきのばして重ねる
      if (!L.b1) { L.b1 = mk(8, 8); L.b2 = mk(8, 8); } const w1 = Math.round(w / 6), h1 = Math.round(h / 6), w2 = Math.round(w / 24), h2 = Math.round(h / 24); if (L.b1.width !== w1 || L.b1.height !== h1) { L.b1.width = w1; L.b1.height = h1; L.b2.width = w2; L.b2.height = h2; }
      const q1 = L.b1.getContext('2d'), q2 = L.b2.getContext('2d'); q1.globalCompositeOperation = q2.globalCompositeOperation = 'copy'; q1.drawImage(cv, 0, 0, w1, h1); q2.drawImage(L.b1, 0, 0, w2, h2); c.imageSmoothingEnabled = true; c.globalCompositeOperation = 'screen'; c.globalAlpha = o.bloom * 0.6; c.drawImage(L.b1, 0, 0, w, h); c.globalAlpha = o.bloom; c.drawImage(L.b2, 0, 0, w, h);
    }
    c.restore(); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  }
  // ゆっくり明るさの移ろう、大きめのきらめき。box：[x, y, 幅, 高さ]
  const H = []; sd = 5; for (let i = 0; i < 1024; i++) H.push(rnd());
  function twinkle(c, T, box, n, o) { o = o || {}; const d = dot(), k = o.size || 1; c.save(); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < n; i++) { const b = Math.pow(0.5 + 0.5 * Math.sin(T * (0.35 + 0.5 * H[i & 1023]) + H[(i * 3 + 7) & 1023] * TAU), 4); if (b < 0.03) continue; const r = (1.6 + 4.4 * Math.pow(H[(i * 5 + 1) & 1023], 3)) * k * (0.7 + 0.5 * b); c.globalAlpha = Math.min(1, b * (o.a || 0.8)); c.drawImage(d, box[0] + box[2] * H[(i * 7 + 3) & 1023] - r, box[1] + box[3] * H[(i * 11 + 5) & 1023] - r, r * 2, r * 2); } c.restore(); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
  G.MuGrain = { bake, pass, twinkle, mk, dot, H };
})();
