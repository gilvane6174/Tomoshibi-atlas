// 吉岡美術館 静寂の棟 S-03 誰にも届かない灯台：空の惑星・岬・家・灯台・灯台守の部屋を、こまかい光の粒のかたまりで描く層
// 海と空は scene.js（WebGL）のまま。ここは、はじめに一度だけ粒を焼いた絵を作り、毎コマはそれを重ねるだけ（軽い）
// ・粒：ふつうに塗った下絵の色を一粒ずつ拾い、明るさと色を少しずつ変えて置く。ふちの粒は、少し外へほどける
// ・外部の読み込み・保存・通信はしない。点滅はしない（粒は数秒かけて、ゆっくり明るさが揺れる）
(function () {
  'use strict';
  const D = document, B = D.body, G = window, TAU = Math.PI * 2;
  let seed = 1; const rnd = () => { seed ^= seed << 13; seed >>>= 0; seed ^= seed >>> 17; seed ^= seed << 5; seed >>>= 0; return seed / 4294967296; };
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), ss = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); }, mix = (a, b, k) => a + (b - a) * k;
  const NT = new Float32Array(65536); for (let i = 0; i < 65536; i++) NT[i] = rnd();
  const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); const a = (j & 255) << 8, b = ((j + 1) & 255) << 8, p = i & 255, q = (i + 1) & 255; return mix(mix(NT[a | p], NT[a | q], f), mix(NT[b | p], NT[b | q], f), g); };
  const fbm = (x, y) => vn(x, y) * 0.53 + vn(x * 2.1 + 7, y * 2.1 + 3) * 0.27 + vn(x * 4.3 + 1, y * 4.3 + 9) * 0.14 + vn(x * 8.7, y * 8.7) * 0.06;
  const mk = (w, h) => { const c = D.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  const rgba = (r, g, b, a) => `rgba(${r},${g},${b},${a.toFixed(3)})`;
  const lin = (c, x0, y0, x1, y1, st) => { const g = c.createLinearGradient(x0, y0, x1, y1); st.forEach(([k, v]) => g.addColorStop(k, v)); return g; };
  const glow = (c, x, y, r, col, a) => { if (a < 0.003 || r <= 0) return; const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${col},${a.toFixed(3)})`); g.addColorStop(0.35, `rgba(${col},${(a * 0.38).toFixed(3)})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };

  // ---- 粒を焼く。src の色を shade(x, y, rgba) で光に当て、o.n 粒を置く ----
  // o：n 一画素あたりの粒の数、base 下地の濃さ、spill ふちからほどける粒の割合、far ほどける距離、amp 明るさのばらつき、hue 色のゆらぎ、add 足し算の絵（背景は黒）
  function grain(src, o, shade) {
    const w = src.width, h = src.height, S = src.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data, F = new Float32Array(w * h * 4), t = [0, 0, 0, 0], N = Math.round(w * h * o.n), k = o.k || 1;
    const get = (x, y) => { const i = (y * w + x) * 4; t[3] = S[i + 3] / 255; t[0] = S[i]; t[1] = S[i + 1]; t[2] = S[i + 2]; if (shade) shade(x, y, t); };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; if (!S[i + 3]) continue; get(x, y); const a = t[3] * (o.baseA === undefined ? 1 : o.baseA), b = o.base * a; F[i] = t[0] * b; F[i + 1] = t[1] * b; F[i + 2] = t[2] * b; F[i + 3] = a; }
    const put = (i, wgt, r, g, b) => { const q = 1 - wgt; F[i] = F[i] * q + r * wgt; F[i + 1] = F[i + 1] * q + g * wgt; F[i + 2] = F[i + 2] * q + b * wgt; F[i + 3] = F[i + 3] * q + wgt; };
    for (let n = 0; n < N; n++) {
      let x = rnd() * (w - 2), y = rnd() * (h - 2); const xi = x | 0, yi = y | 0; if (S[(yi * w + xi) * 4 + 3] < 40) continue; get(xi, yi);
      const z = rnd(), big = z > 0.985, amp = big ? 1.9 + rnd() * o.amp : 0.62 + rnd() * rnd() * o.amp, ph = vn(x * 0.012 / k, y * 0.012 / k) * 5 + rnd() * 4;
      let r = t[0] * amp * (1 + o.hue * Math.sin(ph)), g = t[1] * amp * (1 + o.hue * 0.6 * Math.sin(ph + 2.1)), b = t[2] * amp * (1 + o.hue * Math.sin(ph + 4.2));
      if (big) { r += 26; g += 26; b += 30; }
      let wgt = (0.5 + 0.5 * rnd()) * t[3];
      if (rnd() < o.spill) { const ang = rnd() * TAU, d = o.far * Math.pow(rnd(), 2.4); x += Math.cos(ang) * d; y += Math.sin(ang) * d - d * 0.25; wgt *= 0.75; if (x < 0 || y < 0 || x > w - 2 || y > h - 2) continue; }
      const X = x | 0, Y = y | 0, fx = x - X, fy = y - Y, i = (Y * w + X) * 4, s = big ? 1.5 : 1;
      put(i, Math.min(1, wgt * (1 - fx) * (1 - fy) * s), r, g, b); put(i + 4, Math.min(1, wgt * fx * (1 - fy) * s), r, g, b); put(i + w * 4, Math.min(1, wgt * (1 - fx) * fy * s), r, g, b); put(i + w * 4 + 4, Math.min(1, wgt * fx * fy * s), r, g, b);
    }
    const out = mk(w, h), c = out.getContext('2d'), I = c.createImageData(w, h), P = I.data;
    for (let i = 0; i < F.length; i += 4) { const a = F[i + 3]; if (a <= 0.002) continue; P[i] = F[i] / a; P[i + 1] = F[i + 1] / a; P[i + 2] = F[i + 2] / a; P[i + 3] = a * 255; }
    c.putImageData(I, 0, 0); return out;
  }

  // ---- 外：岬・家・灯台（寸法は scene.js の lhX・landTop と同じ） ----
  const lhX = (a) => Math.min(0.48, a * 0.5 - 0.2);
  const landTop = (x, Lx) => { const dx = x - Lx; let y = -0.095 + 0.02 * (fbm(x * 9 + 40, 1) - 0.5); y += 0.012 * Math.exp(-(((dx + 0.2) * 14) ** 2)) - 0.008 * Math.exp(-(((dx - 0.15) * 10) ** 2)); y = mix(y, -0.093, Math.exp(-dx * dx * 900)); y = mix(y, -0.096, Math.exp(-((dx + 0.1) ** 2) * 420)); return y - 1.1 * Math.pow(Math.max(-dx - 0.1, 0), 1.4) + 0.02 * ss(0.05, 0.3, dx); };
  const X0 = -0.36, YT = 0.29, YB = -0.225; // 焼く範囲（Lx からの横、上、下）
  function bakeLand(a, U) {
    const Lx = lhX(a), xl = Lx + X0, xr = Math.max(a / 2, Lx + 0.12) + 0.01, w = (xr - xl) * U, h = (YT - YB) * U, s = mk(w, h), c = s.getContext('2d'), X = (x) => (x - xl) * U, Y = (y) => (YT - y) * U, u = U / 760;
    c.lineCap = c.lineJoin = 'round'; seed = 97;
    // 岬：上は月あかりの草、下へ向かって青から紫の岩へ
    const top = [], N = 220; for (let i = 0; i <= N; i++) { const x = mix(xl, xr, i / N); top.push([X(x), Y(landTop(x, Lx))]); }
    const wl = (x) => -0.19 + 0.012 * (fbm(x * 24, 3) - 0.5);
    const land = () => { c.beginPath(); top.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); for (let i = N; i >= 0; i--) { const x = mix(xl, xr, i / N); c.lineTo(X(x), Y(Math.min(landTop(x, Lx), wl(x)))); } c.closePath(); };
    c.save(); land(); c.fillStyle = lin(c, 0, Y(-0.08), 0, Y(-0.195), [[0, '#40567a'], [0.22, '#33436c'], [0.6, '#242a50'], [1, '#141733']]); c.fill(); c.clip();
    for (let k = 0; k < 900; k++) { // 岩の面：月（左上）に向いた面は青白く、陰は濃い紫
      const x = mix(xl, xr, rnd()), t0 = landTop(x, Lx), y = mix(t0 - 0.008, -0.2, Math.pow(rnd(), 0.8)), f = fbm(x * 26, y * 46), W1 = (0.006 + 0.02 * rnd()) * U, H1 = (0.0025 + 0.007 * rnd()) * U, lit = f > 0.5; c.save(); c.translate(X(x), Y(y)); c.rotate(0.24 + (rnd() - 0.5) * 0.5); c.fillStyle = lit ? rgba(118 + 60 * f, 146 + 50 * f, 208, 0.1 + 0.22 * f * ss(Lx + 0.2, Lx - 0.3, x)) : rgba(14, 10, 38, 0.24); c.beginPath(); c.moveTo(-W1, 0); c.lineTo(-W1 * 0.3, -H1); c.lineTo(W1, -H1 * 0.4); c.lineTo(W1 * 0.5, H1); c.closePath(); c.fill(); c.restore(); }
    for (let k = 0; k < 9; k++) { c.strokeStyle = rgba(150, 178, 232, 0.12); c.lineWidth = 1.1 * u; c.beginPath(); for (let i = 0; i <= 90; i++) { const x = mix(xl, xr, i / 90), y = landTop(x, Lx) - 0.012 - k * 0.0095 + 0.008 * (fbm(x * 12, k * 3) - 0.5) + (x - Lx) * 0.02; i ? c.lineTo(X(x), Y(y)) : c.moveTo(X(x), Y(y)); } c.stroke(); }
    c.globalCompositeOperation = 'lighter'; glow(c, X(Lx - 0.1), Y(-0.1), 0.085 * U, '255,164,92', 0.34); glow(c, X(Lx), Y(-0.098), 0.085 * U, '255,176,108', 0.3); c.restore();
    for (let k = 0; k < 2600; k++) { const x = mix(xl, xr, rnd()), y = landTop(x, Lx), n = Math.min(1, Math.exp(-Math.abs(x - Lx + 0.05) * 9)), l = (0.0025 + 0.006 * rnd()) * U; c.strokeStyle = rnd() < 0.3 * n ? rgba(255, 196, 128, 0.4) : rgba(96 + 70 * rnd(), 158 + 40 * rnd(), 176, 0.45); c.lineWidth = 0.8 * u; const px = X(x), py = Y(y - 0.004 * rnd()); c.beginPath(); c.moveTo(px, py); c.quadraticCurveTo(px + 0.3 * l, py - l * 0.6, px + l * (0.3 + 0.4 * rnd()), py - l); c.stroke(); }
    for (let k = 0; k < 150; k++) { const x = mix(xl, xr, rnd()), y = landTop(x, Lx) + 0.004 * rnd(); c.fillStyle = [rgba(255, 220, 160, 0.9), rgba(236, 170, 214, 0.85), rgba(170, 214, 255, 0.85)][k % 3]; c.beginPath(); c.arc(X(x), Y(y), (0.5 + 0.7 * rnd()) * u, 0, TAU); c.fill(); }
    for (let k = 0; k < 130; k++) { const x = mix(xl + 0.02, xr, rnd()), y = wl(x) + 0.008 * (rnd() - 0.3), r = (0.003 + 0.007 * rnd()) * U; if (y > landTop(x, Lx)) continue; c.fillStyle = lin(c, X(x) - r, Y(y) - r, X(x) + r, Y(y) + r, [[0, '#7088b8'], [0.45, '#2a3058'], [1, '#0e0f26']]); c.beginPath(); c.ellipse(X(x), Y(y), r, r * 0.62, 0, 0, TAU); c.fill(); }
    // 小道の三つの灯
    for (let i = 0; i < 3; i++) { const x = Lx - 0.225 + i * 0.035, y = landTop(x, Lx); c.strokeStyle = '#1a1c34'; c.lineWidth = 1.4 * u; c.beginPath(); c.moveTo(X(x), Y(y)); c.lineTo(X(x), Y(y + 0.0085)); c.stroke(); glow(c, X(x), Y(y + 0.0095), 0.018 * U, '255,190,110', 0.8); c.fillStyle = '#fff0cc'; c.beginPath(); c.arc(X(x), Y(y + 0.0095), 1.7 * u, 0, TAU); c.fill(); }
    // 灯台守の家
    { const hx = Lx - 0.1, hy = landTop(hx, Lx) - 0.003, x = (q) => X(hx + q), y = (q) => Y(hy + q);
      c.fillStyle = lin(c, x(-0.042), 0, x(0.042), 0, [[0, '#a9b8dc'], [0.35, '#7680ae'], [1, '#3c3a62']]); c.fillRect(x(-0.04), y(0.035), 0.08 * U, 0.037 * U);
      c.strokeStyle = 'rgba(30,30,66,.35)'; c.lineWidth = 0.7 * u; for (let r = 1; r < 7; r++) { c.beginPath(); c.moveTo(x(-0.04), y(r * 0.0053)); c.lineTo(x(0.04), y(r * 0.0053)); c.stroke(); }
      c.fillStyle = '#4a4870'; c.fillRect(x(0.0175), y(0.068), 0.0095 * U, 0.03 * U); c.fillStyle = '#6e74a4'; c.fillRect(x(0.0165), y(0.069), 0.0115 * U, 0.003 * U);
      c.fillStyle = lin(c, x(-0.047), y(0.034), x(0.047), y(0.034), [[0, '#8ea2d6'], [0.46, '#5c5c94'], [0.52, '#3a3462'], [1, '#231f42']]); c.beginPath(); c.moveTo(x(-0.0475), y(0.0325)); c.lineTo(x(0), y(0.0625)); c.lineTo(x(0.0475), y(0.0325)); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(20,18,46,.4)'; for (let k = 1; k < 6; k++) { const f = k / 6; c.beginPath(); c.moveTo(x(-0.0475 * f), y(0.0625 - 0.03 * f)); c.lineTo(x(0.0475 * f), y(0.0625 - 0.03 * f)); c.stroke(); } c.strokeStyle = 'rgba(214,228,255,.8)'; c.lineWidth = 1.3 * u; c.beginPath(); c.moveTo(x(-0.0475), y(0.0325)); c.lineTo(x(0), y(0.0625)); c.stroke();
      for (const q of [-0.0185, 0.0155]) { glow(c, x(q), y(0.017), 0.03 * U, '255,170,90', 0.45); c.fillStyle = lin(c, 0, y(0.026), 0, y(0.007), [[0, '#ffe7b0'], [1, '#ff9f4c']]); c.fillRect(x(q - 0.0078), y(0.026), 0.0156 * U, 0.0182 * U); c.strokeStyle = '#4c2c26'; c.lineWidth = 1.2 * u; c.strokeRect(x(q - 0.0078), y(0.026), 0.0156 * U, 0.0182 * U); c.beginPath(); c.moveTo(x(q), y(0.026)); c.lineTo(x(q), y(0.0078)); c.moveTo(x(q - 0.0078), y(0.0165)); c.lineTo(x(q + 0.0078), y(0.0165)); c.stroke(); }
    }
    // 灯台：真珠のような白い塔。左は月の青、右は夜の紫、足もとと上は灯の金色
    { const TB = -0.1, GY = 0.168, th = GY - TB, x = (q) => X(Lx + q), hw = (f) => 0.0232 + 0.0118 * Math.pow(1 - f, 1.6) + (f > 0.93 ? 0.008 * ss(0.93, 1, f) : 0) + (f < 0.05 ? 0.003 : 0);
      const body = (f0, f1) => { c.beginPath(); for (let i = 0; i <= 40; i++) { const f = mix(f0, f1, i / 40); c.lineTo(x(-hw(f)), Y(TB + f * th)); } for (let i = 40; i >= 0; i--) { const f = mix(f0, f1, i / 40); c.lineTo(x(hw(f)), Y(TB + f * th)); } c.closePath(); };
      const side = (st) => lin(c, x(-0.03), 0, x(0.03), 0, st);
      body(0, 1); c.fillStyle = side([[0, '#8fa4dc'], [0.13, '#f2f4ff'], [0.36, '#cfd2ee'], [0.62, '#8480b4'], [0.88, '#3f3a68'], [1, '#6a78b8']]); c.fill();
      for (const [f0, f1] of [[0.7, 0.85], [0.3, 0.43]]) { body(f0, f1); c.fillStyle = side([[0, '#a84a78'], [0.14, '#f08a86'], [0.4, '#c04a5c'], [0.68, '#742a52'], [1, '#3c1c44']]); c.fill(); }
      c.save(); body(0, 1); c.clip(); c.lineWidth = 0.7 * u; for (let k = 0; k < 30; k++) { const yy = TB + th * k / 30, o = k % 2 ? 0 : 0.5; c.strokeStyle = 'rgba(40,38,84,.24)'; c.beginPath(); c.moveTo(x(-0.04), Y(yy)); c.quadraticCurveTo(x(0), Y(yy - 0.0016), x(0.04), Y(yy)); c.stroke(); for (let q = -4; q < 5; q++) { const an = (q + o) * 0.36; if (Math.abs(an) > 1.5) continue; const xx = Math.sin(an) * hw(k / 30); c.beginPath(); c.moveTo(x(xx), Y(yy)); c.lineTo(x(xx), Y(yy + th / 30)); c.stroke(); } }
      c.globalCompositeOperation = 'lighter'; c.fillStyle = lin(c, 0, Y(GY), 0, Y(GY - 0.07), [[0, 'rgba(255,180,100,.5)'], [1, 'rgba(255,180,100,0)']]); c.fillRect(x(-0.05), Y(GY), 0.1 * U, 0.07 * U); c.fillStyle = lin(c, 0, Y(TB), 0, Y(TB + 0.06), [[0, 'rgba(255,170,96,.36)'], [1, 'rgba(255,170,96,0)']]); c.fillRect(x(-0.05), Y(TB + 0.06), 0.1 * U, 0.06 * U); c.restore();
      const win = (qx, f, r) => { const yy = Y(TB + th * f); glow(c, x(qx), yy, 0.022 * U, '255,176,96', 0.5); c.fillStyle = lin(c, 0, yy - r * 2 * U, 0, yy + r * 2 * U, [[0, '#fff0c4'], [1, '#ff9c48']]); c.beginPath(); c.moveTo(x(qx - r), yy + r * 1.5 * U); c.lineTo(x(qx - r), yy - r * 0.6 * U); c.arc(x(qx), yy - r * 0.6 * U, r * U, Math.PI, 0); c.lineTo(x(qx + r), yy + r * 1.5 * U); c.closePath(); c.fill(); c.strokeStyle = '#4a2c3a'; c.lineWidth = 1.1 * u; c.stroke(); c.beginPath(); c.moveTo(x(qx), yy - r * 1.6 * U); c.lineTo(x(qx), yy + r * 1.5 * U); c.stroke(); };
      win(-0.003, 0.58, 0.0048); win(0.004, 0.23, 0.0044);
      c.fillStyle = lin(c, x(-0.012), 0, x(0.004), 0, [[0, '#7a4a48'], [1, '#2e1a30']]); c.beginPath(); c.moveTo(x(-0.0105), Y(TB)); c.lineTo(x(-0.0105), Y(TB + 0.015)); c.arc(x(-0.004), Y(TB + 0.015), 0.0065 * U, Math.PI, 0); c.lineTo(x(0.0025), Y(TB)); c.closePath(); c.fill(); c.strokeStyle = 'rgba(255,190,116,.9)'; c.lineWidth = 1 * u; c.stroke();
      // 灯室
      const l0 = GY + 0.009, l1 = GY + 0.04; c.fillStyle = side([[0, '#5a5e90'], [0.5, '#2c2a50'], [1, '#17152e']]); c.fillRect(x(-0.0215), Y(GY + 0.0095), 0.043 * U, 0.0075 * U); glow(c, x(0), Y((l0 + l1) / 2), 0.05 * U, '255,196,116', 0.8);
      c.fillStyle = side([[0.17, '#c8803c'], [0.5, '#ffe2a0'], [0.83, '#b06a38']]); c.fillRect(x(-0.0195), Y(l1), 0.039 * U, (l1 - l0) * U); for (let k = 0; k < 9; k++) { const yy = mix(l0, l1, (k + 0.5) / 9); c.strokeStyle = k % 2 ? 'rgba(255,252,236,.95)' : 'rgba(255,190,104,.8)'; c.lineWidth = 1.5 * u; c.beginPath(); c.moveTo(x(-0.012), Y(yy)); c.lineTo(x(0.012), Y(yy)); c.stroke(); }
      glow(c, x(0), Y((l0 + l1) / 2), 0.016 * U, '255,255,244', 1); c.strokeStyle = '#2c2038'; c.lineWidth = 1.2 * u; for (const q of [-0.0195, -0.0125, 0, 0.0125, 0.0195]) { c.beginPath(); c.moveTo(x(q), Y(l0)); c.lineTo(x(q), Y(l1)); c.stroke(); }
      c.fillStyle = side([[0, '#94a4d8'], [0.4, '#4a4a7c'], [1, '#201c3c']]); c.fillRect(x(-0.0355), Y(GY + 0.0035), 0.071 * U, 0.005 * U); c.strokeStyle = '#54568a'; c.lineWidth = 0.9 * u; for (let k = -6; k <= 6; k++) { const q = Math.sin(k * 0.24) * 0.0335; c.beginPath(); c.moveTo(x(q), Y(GY + 0.0035)); c.lineTo(x(q), Y(GY + 0.0165)); c.stroke(); } c.strokeStyle = '#ffd9a0'; for (const q of [0.0105, 0.0165]) { c.beginPath(); c.moveTo(x(-0.0335), Y(GY + q)); c.lineTo(x(0.0335), Y(GY + q)); c.stroke(); }
      const dy = GY + 0.0405; c.fillStyle = lin(c, x(-0.022), Y(dy + 0.018), x(0.02), Y(dy), [[0, '#d6fff0'], [0.24, '#6fc4b8'], [0.6, '#2c6a7c'], [1, '#1a2c4c']]); c.beginPath(); c.moveTo(x(-0.0235), Y(dy)); c.bezierCurveTo(x(-0.02), Y(dy + 0.02), x(-0.006), Y(dy + 0.019), x(0), Y(dy + 0.021)); c.bezierCurveTo(x(0.006), Y(dy + 0.019), x(0.02), Y(dy + 0.02), x(0.0235), Y(dy)); c.closePath(); c.fill(); c.strokeStyle = '#ffcf8c'; c.lineWidth = 1.6 * u; c.beginPath(); c.moveTo(x(-0.0238), Y(dy)); c.lineTo(x(0.0238), Y(dy)); c.stroke();
      c.fillStyle = '#e8eeff'; c.beginPath(); c.arc(x(0), Y(dy + 0.0225), 2.3 * u, 0, TAU); c.fill(); c.strokeStyle = '#a8b8e4'; c.lineWidth = 1.1 * u; c.beginPath(); c.moveTo(x(0), Y(dy + 0.0225)); c.lineTo(x(0), Y(dy + 0.036)); c.stroke();
    }
    // ふちを画面の外へ消さないため、左端と水ぎわは粒がほどけて海へとける
    c.globalCompositeOperation = 'destination-out'; c.fillStyle = lin(c, 0, Y(-0.183), 0, Y(-0.208), [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,1)']]); c.fillRect(0, Y(-0.183), w, h);
    return { img: grain(s, { n: 1.5, base: 0.5, spill: 0.055, far: 0.03 * U, amp: 1.4, hue: 0.13, k: u }), xl, Lx };
  }

  // ---- 空の星たち：地球（この海の空に、月のかわりに浮かぶ）、間近の木星、火星、遠くの土星・海王星・金星・月 ----
  // 実際の大きさや距離の比ではない。どこでもない場所の空
  const lerp3 = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
  const SKIN = {
    earth(x, y, z, u, v) { const wx = u + 0.22 * (fbm(u * 5 + 2, v * 5) - 0.5), wy = v + 0.22 * (fbm(u * 5 + 9, v * 5 + 4) - 0.5), l = fbm(wx * 2.7 + 21, wy * 3 + 5), land = ss(0.515, 0.54, l), dry = ss(0.45, 0.65, fbm(u * 5 + 3, v * 6)), cs = fbm(u * 3 + 50, v * 6 + 31), cl = ss(0.5, 0.7, fbm(u * 4 + 1.6 * cs, v * 8 + 2.2 * cs + 7)); let c = lerp3([18, 62, 168], [54, 150, 224], ss(0.4, 0.515, l)); c = lerp3(c, lerp3([48, 138, 82], [206, 176, 112], dry), land); c = lerp3(c, [242, 249, 255], ss(0.84, 0.9, Math.abs(v) + 0.12 * (l - 0.5))); return lerp3(c, [255, 255, 255], cl * 0.8); },
    jupiter(x, y, z, u, v) {
      const sx = (u + 0.42) / 0.25, sy = (v + 0.4) / 0.1, d = Math.sqrt(sx * sx + sy * sy) + 0.1 * (fbm(u * 12, v * 20) - 0.5), n1 = fbm(u * 3 + 7, v * 10), n2 = fbm(u * 13 + 3 * n1, v * 34), w = v * 15 + 1.5 * (n1 - 0.5) + 1.1 * (n2 - 0.5) + 1.2 * Math.exp(-d * d * 0.5) * Math.sign(sy), b = 0.5 + 0.5 * Math.sin(w + 0.4), q = 0.5 + 0.5 * Math.sin(w * 2.7 + 1);
      let c = lerp3([255, 236, 204], [196, 104, 62], ss(0.5, 0.9, b)); c = lerp3(c, [150, 70, 58], 0.42 * ss(0.8, 1, b) * q); c = lerp3(c, [236, 178, 132], 0.4 * ss(0.45, 0.8, q) * (1 - b)); c = lerp3(c, [255, 250, 238], 0.5 * ss(0.62, 0.78, n2)); c = lerp3(c, [122, 92, 128], 0.5 * ss(0.7, 0.98, Math.abs(v))); c = lerp3(c, [255, 240, 216], 0.8 * (ss(1.5, 1.15, d) - ss(1.1, 0.9, d))); return lerp3(c, lerp3([200, 58, 40], [244, 134, 86], 0.35 + 0.35 * Math.sin(d * 7 + 6 * fbm(u * 9, v * 16))), ss(1.02, 0.86, d));
    },
    mars(x, y, z, u, v) { const l = fbm(u * 3.6 + 61, v * 4.2 + 12); let c = lerp3([240, 142, 86], [128, 54, 44], ss(0.48, 0.66, l)); c = lerp3(c, [255, 190, 136], 0.5 * ss(0.56, 0.72, fbm(u * 6 + 4, v * 6))); return lerp3(c, [255, 246, 240], ss(0.86, 0.93, -v + 0.08 * (l - 0.5))); },
    saturn(x, y, z, u, v) { return lerp3([250, 226, 172], [196, 150, 104], 0.5 + 0.5 * Math.sin(v * 17 + 0.5 * fbm(u * 3, v * 8))); },
    neptune(x, y, z, u, v) { return lerp3([70, 116, 236], [140, 208, 255], ss(0.4, 0.7, fbm(u * 2, v * 9 + 3))); },
    venus(x, y, z, u, v) { return lerp3([255, 232, 186], [230, 176, 126], fbm(u * 2 + 9, v * 6)); },
    moon(x, y) { const m = ss(0.42, 0.62, fbm(x * 2.3 + 11, y * 2.3 + 4)); return [250 - 52 * m, 242 - 40 * m, 230 - 16 * m]; },
  };
  const RIM = { earth: [110, 180, 255], jupiter: [255, 176, 140], mars: [255, 140, 96], saturn: [255, 220, 160], neptune: [130, 180, 255], venus: [255, 220, 180], moon: [226, 232, 255] };
  // 球は、地図のような帯の絵を一度だけ焼き、少しずつずらしながら丸く写す。だから、表面の粒ごと、ゆっくり自転して見える
  const SPIN = { earth: 100, jupiter: 210, mars: 130, saturn: 80, neptune: 90, venus: 160, moon: 240 }; // 一回りにかかる秒数（本物の速さではない）
  function bakeBody(kind, r, U, tilt) {
    const pad = kind === 'saturn' ? 2.5 : 1.3, w = Math.max(8, Math.round(r * 2 * pad)), img = mk(w, w), ic = img.getContext('2d'), I = ic.createImageData(w, w), P = I.data, m = w / 2, ct = Math.cos(tilt), st = Math.sin(tilt), rim = RIM[kind]; seed = 11 + kind.length * 7;
    const TW = Math.max(16, Math.min(1500, Math.round(TAU * r))), TH = Math.max(8, Math.min(520, Math.round(r * 2))), tx = new Uint8ClampedArray(TW * TH * 3);
    for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) { const v = (y + 0.5) / TH * 2 - 1, u = x / TW * TAU - Math.PI, k = ss(Math.PI - 0.6, Math.PI, u); let q = SKIN[kind](u, v, 0, u, v); if (k > 0) q = lerp3(q, SKIN[kind](u - TAU, v, 0, u - TAU, v), k); const z = rnd(), g = (z > 0.975 ? 1.35 + 0.8 * rnd() : 0.5 + 0.66 * Math.sqrt(rnd())) * (kind === 'jupiter' ? 0.86 : 1), i = (y * TW + x) * 3, e = z > 0.975 ? 40 : 0; tx[i] = q[0] * g + e; tx[i + 1] = q[1] * g + e; tx[i + 2] = q[2] * g + e; }
    const px = [], cut = kind === 'jupiter' ? m + 0.07 * U : w; // 木星は、水平線の上に出る所だけ
    for (let y = 0; y < w && y < cut; y++) for (let x = 0; x < w; x++) { const dx = (x - m) / r, dy = (y - m) / r, d = dx * dx + dy * dy; if (d >= 1) continue; const z = Math.sqrt(1 - d), X = dx * ct + dy * st, v = -dx * st + dy * ct, u = Math.atan2(X, z), lit = clamp(-0.62 * dx - 0.5 * dy + 0.62 * z, 0, 1), i = (y * w + x) * 4; px.push(i, (u + Math.PI) / TAU * TW, Math.min(TH - 1, Math.max(0, Math.floor((v + 1) / 2 * TH))) * TW, 0.1 + 1.02 * Math.pow(lit, 0.8), Math.pow(1 - z, 3) * (0.25 + 0.95 * lit)); P[i + 3] = 255 * Math.min(1, (1 - Math.sqrt(d)) * r); }
    const Q = new Float32Array(px), n = Q.length;
    // ふちから、ほんの少しほどけた粒（動かない）
    const sp = mk(w, w), q = sp.getContext('2d'); for (let k = 0, N = Math.round(r * 9); k < N; k++) { const an = rnd() * TAU, d = r * (0.985 + 0.24 * Math.pow(rnd(), 2.6)), lit = clamp(0.35 - 0.62 * Math.cos(an) - 0.5 * Math.sin(an), 0.08, 1); q.fillStyle = rgba(rim[0], rim[1], rim[2], (0.2 + 0.6 * rnd()) * lit); const e = (0.5 + 0.7 * rnd()) * Math.max(1, U / 760); q.fillRect(m + Math.cos(an) * d, m + Math.sin(an) * d, e, e); }
    let back = null, front = null; if (kind === 'saturn') { // 輪：粒だけで。奥の半分は本体のうしろ
      const ring = (fr) => { const o = mk(w, w), q = o.getContext('2d'); q.translate(m, m); q.rotate(tilt); for (let k = 0; k < 5200; k++) { const a = rnd() * Math.PI + (fr ? 0 : Math.PI), d = 1.35 + 0.95 * rnd(); if (d > 1.9 && d < 1.98) continue; const al = (0.3 + 0.6 * rnd()) * (0.55 + 0.45 * Math.sin(d * 23)); q.fillStyle = k % 3 ? `rgba(246,222,176,${al.toFixed(3)})` : `rgba(206,196,236,${al.toFixed(3)})`; const e = Math.max(0.6, 0.9 * U / 760) * (0.6 + 0.6 * rnd()); q.fillRect(Math.cos(a) * d * r, Math.sin(a) * d * r * 0.3, e, e); } return o; }; back = ring(false); front = ring(true); }
    const ball = mk(w, w), bc = ball.getContext('2d'); let was = -9;
    const spin = (T, step) => { // T の向きへ回す。動きが step 画素より小さいあいだは、描き直さない
      const off = ((T / SPIN[kind]) % 1 + 1) % 1 * TW; if (was > -9 && Math.abs(off - was) < step) return false; was = off;
      for (let j = 0; j < n; j += 5) { let c = Q[j + 1] - off; if (c < 0) c += TW; const c0 = c | 0, f = c - c0, A = (Q[j + 2] + c0) * 3, Z = (Q[j + 2] + (c0 + 1 >= TW ? 0 : c0 + 1)) * 3, l = Q[j + 3], e = Q[j + 4], i = Q[j]; P[i] = (tx[A] + (tx[Z] - tx[A]) * f) * l + rim[0] * e + 9; P[i + 1] = (tx[A + 1] + (tx[Z + 1] - tx[A + 1]) * f) * l + rim[1] * e + 6; P[i + 2] = (tx[A + 2] + (tx[Z + 2] - tx[A + 2]) * f) * l + rim[2] * e + 22; }
      bc.putImageData(I, 0, 0); ic.clearRect(0, 0, w, w); if (back) ic.drawImage(back, 0, 0); ic.drawImage(sp, 0, 0); ic.drawImage(ball, 0, 0); if (front) ic.drawImage(front, 0, 0); return true;
    };
    spin(0, 0); return { img, r, w, spin };
  }
  // 粒の輪（地球のまわり）と、空ぜんたいの、星雲のうずまき
  function bakeHalo(r, U) { const R = r * 3, h = mk(R * 2, R * 2), q = h.getContext('2d'); q.globalCompositeOperation = 'lighter'; seed = 19; for (let k = 0; k < 5200; k++) { const z = rnd(), ring = z < 0.36 ? 1.45 : z < 0.6 ? 1.95 : 0, a = rnd() * TAU, d = ring ? r * (ring + (rnd() + rnd() - 1) * 0.1) : r * (1.02 + 1.9 * Math.pow(rnd(), 1.9)), al = (ring ? 0.42 : 0.55) * (1 - ss(r * 1.9, R, d)) * (0.3 + 0.7 * rnd()); q.fillStyle = [`rgba(170,214,255,${al.toFixed(3)})`, `rgba(255,232,202,${al.toFixed(3)})`, `rgba(214,196,255,${al.toFixed(3)})`][k % 3]; const e = (0.4 + 0.65 * rnd() * rnd()) * Math.max(1, U / 760); q.fillRect(R + Math.cos(a) * d, R + Math.sin(a) * d, e, e); } return { img: h, R }; }
  function bakeVeil(a, U) {
    const w = a * U * 0.75, h = 0.52 * U * 0.75, o = mk(w, h), q = o.getContext('2d'); q.globalCompositeOperation = 'lighter'; seed = 23; const cx = w * 0.56, cy = h * 0.62;
    for (let i = 0; i < 60; i++) { const an = i * 0.43, d = (0.08 + i * 0.019) * U * 0.75, col = ['150,96,255', '64,170,220', '255,110,170', '96,110,255'][i % 4]; glow(q, cx + Math.cos(an) * d * 1.35, cy + Math.sin(an) * d * 0.62, (0.05 + 0.07 * rnd()) * U, col, 0.14); }
    const n = Math.min(46000, w * h * 0.13); for (let i = 0; i < n; i++) { const d0 = Math.pow(rnd(), 0.7), arm = i % 3, an = arm * TAU / 3 + d0 * 6.4 + (rnd() + rnd() + rnd() - 1.5) * 0.75, d = d0 * U * 0.95, x = cx + Math.cos(an) * d * 1.1, y = cy + Math.sin(an) * d * 0.46; if (x < 0 || y < 0 || x > w || y > h) continue; const al = (0.26 + 0.74 * rnd() * rnd()) * (1 - 0.5 * d0); q.fillStyle = [`rgba(196,164,255,${al.toFixed(3)})`, `rgba(140,220,240,${al.toFixed(3)})`, `rgba(255,170,206,${al.toFixed(3)})`, `rgba(255,232,196,${al.toFixed(3)})`][(arm + (rnd() < 0.3 ? 1 : 0) + (rnd() < 0.12 ? 2 : 0)) % 4]; const e = 0.5 + 0.7 * rnd() * rnd(); q.fillRect(x, y, e, e); }
    q.globalCompositeOperation = 'destination-out'; q.fillStyle = lin(q, 0, h * 0.78, 0, h, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,1)']]); q.fillRect(0, h * 0.78, w, h * 0.23); return o;
  }
  // 置き場所：[種類, x, y, 半径, 傾き, ゆれの大きさ]。奥から手前の順
  const SKY = (a) => (a < 1 ? [['neptune', 0.205, 0.215, 0.009, 0.3, 0.002], ['venus', -0.045, 0.36, 0.006, 0, 0.002], ['saturn', 0.155, 0.27, 0.02, -0.38, 0.003], ['jupiter', -0.02, 0.0, 0.2, 0.2, 0.004], ['mars', 0.2, 0.37, 0.034, 0.35, 0.005], ['moon', -0.055, 0.325, 0.013, 0, 0.004], ['earth', -0.145, 0.245, 0.072, 0.4, 0.005]]
    : [['neptune', 0.1, 0.435, 0.011, 0.3, 0.002], ['venus', -0.12, 0.33, 0.007, 0, 0.002], ['saturn', 0.29, 0.385, 0.027, -0.38, 0.003], ['jupiter', 0.075, 0.02, 0.29, 0.2, 0.004], ['mars', Math.min(0.68, a / 2 - 0.08), 0.36, 0.056, 0.35, 0.005], ['moon', Math.max(-0.42, -a * 0.5 + 0.09) + 0.135, 0.355, 0.015, 0, 0.004], ['earth', Math.max(-0.42, -a * 0.5 + 0.09), 0.255, 0.088, 0.4, 0.005]]);
  const HZ = -0.02;
  function drawBody(c, P, x, y, H, a) { const k = H / S.U, w = P.w * k; c.globalAlpha = a; c.drawImage(P.img, x - w / 2, y - w / 2, w, w); }
  function drawHalo(c, x, y, T, a, z) { const h = S.halo, k = S.H / S.U * z; c.save(); c.globalCompositeOperation = 'lighter'; c.translate(x, y); for (const [sp, q] of [[0.011, 1], [-0.007, 0.84]]) { c.save(); c.rotate(T * sp + q * 3); c.globalAlpha = a * q * (0.82 + 0.18 * Math.sin(T * 0.5 + q * 5)); c.drawImage(h.img, -h.R * k * q, -h.R * k * q, h.R * 2 * k * q, h.R * 2 * k * q); c.restore(); } c.restore(); }
  // 惑星の自転：大きなものは、1コマに一つだけ描き直す
  let TURN = 0; function turn(T) { const ks = Object.keys(S.sky), n = ks.length; for (let i = 0; i < n; i++) { const k = ks[(TURN + i) % n], b = S.sky[k]; if (b.spin(T, S.eco ? 1.1 : 0.45) && b.r > 40) { TURN = (TURN + i + 1) % n; break; } } }
  function drawSky(c, X, Y, T, a, out) {
    const H = S.H; c.save(); c.beginPath(); c.rect(0, 0, S.W, Y(HZ + 0.001)); c.clip();
    c.globalCompositeOperation = 'lighter'; c.globalAlpha = out * (0.86 + 0.12 * Math.sin(T * 0.19)); c.drawImage(S.veil, 0, 0, S.W, 0.52 * H); c.globalCompositeOperation = 'source-over';
    const NN = G.LhNight; if (NN) { NN.stars(c, S.W, Y(HZ + 0.03), T, out, S.eco, H / 900 * 0.6 + 0.4); NN.meteors(c, S.W, H, Y(HZ + 0.02), T, out, S.eco); }
    turn(T);
    const at = SKY(a).map((q, i) => [q[0], X(q[1] + q[5] * Math.sin(T * 0.07 + i * 2)), Y(q[2] + q[5] * Math.cos(T * 0.09 + i)), q[3] * H]);
    for (const [kd, x, y, r] of at) { const m = RIM[kd].join(','); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 1; glow(c, x, y, r * (kd === 'jupiter' ? 1.45 : 2.3), m, (kd === 'jupiter' ? 0.36 : 0.42) * out); if (kd === 'earth') drawHalo(c, x, y, T, out, 1); c.globalCompositeOperation = 'source-over'; drawBody(c, S.sky[kd], x, y, H, out); }
    // 灯台の光の帯が、惑星の手前を通る（空の上の帯は scene.js。惑星に隠れるぶんだけ、ここで描き足す）
    c.beginPath(); for (const [, x, y, r] of at) { c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); } c.clip(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = out;
    for (let k = 0; k < 2; k++) { const an = T * 0.42 + k * Math.PI, ca = Math.cos(an), sg = ca >= 0 ? 1 : -1, pj = Math.max(Math.abs(ca), 0.06), len = 1.7 * H, x0 = X(lhX(a)), y0 = Y(0.1925), fc = (0.45 + 0.55 * ss(-0.3, 0.7, -Math.sin(an))) * Math.sqrt(pj); for (let j = 1; j < 6; j++) { const w = Math.min(0.075 / pj, 1.4) * len * j / 4.2; c.fillStyle = lin(c, x0, 0, x0 + sg * len * 0.8, 0, [[0, rgba(255, 234, 190, 0.075 * fc)], [1, 'rgba(255,234,190,0)']]); c.beginPath(); c.moveTo(x0, y0 - 3); c.lineTo(x0 + sg * len, y0 + 0.018 * len - w); c.lineTo(x0 + sg * len, y0 + 0.018 * len + w); c.lineTo(x0, y0 + 3); c.closePath(); c.fill(); } }
    // 木星の足もとは、水平線の霞にとける
    c.globalCompositeOperation = 'source-over'; c.fillStyle = lin(c, 0, Y(0.07), 0, Y(HZ), [[0, 'rgba(30,38,72,0)'], [1, 'rgba(30,38,72,.62)']]); c.fillRect(0, Y(0.07), S.W, 0.1 * H); c.restore(); c.globalAlpha = 1;
  }

  // ---- 中：灯台守の部屋 ----
  const geo = (a) => { const T0 = a < 1 ? 0 : 0.2, wu = a < 1 ? 0.15 : 0.2, x0 = 0.9 * Math.tan(T0 - wu / 1.2), x1 = 0.9 * Math.tan(T0 + wu / 1.2); return { T0, cx: (x0 + x1) / 2, hw: (x1 - x0) / 2, yb: -0.062, ys: 0.135, dx0: 0.9 * Math.tan(T0 - 0.32), dx1: 0.9 * Math.tan(T0 + 0.32) }; };
  function bakeRoom(a, U) {
    const w = a * U, h = U, s = mk(w, h), c = s.getContext('2d'), X = (x) => (x + a / 2) * U, Y = (y) => (0.5 - y) * U, u = U / 760, g = geo(a); c.lineCap = c.lineJoin = 'round'; seed = 53;
    const FL = (x) => -0.3 - 0.055 * Math.cos(x * 1.5), CE = (x) => 0.375 + 0.05 * Math.cos(x * 1.5); // 丸い部屋の、床と天井のふち
    const wood = (x, y, W1, H1, base, vert) => { c.save(); c.beginPath(); c.rect(x, y, W1, H1); c.clip(); c.fillStyle = base; c.fillRect(x, y, W1, H1); const n = Math.ceil((vert ? W1 : H1) / (2.2 * u)); for (let k = 0; k < n; k++) { c.strokeStyle = k % 3 ? 'rgba(40,16,14,.22)' : 'rgba(255,214,160,.16)'; c.lineWidth = (0.5 + rnd()) * u; const o = (k + rnd()) * 2.2 * u, b = (rnd() - 0.5) * 6 * u; c.beginPath(); if (vert) { c.moveTo(x + o, y); c.quadraticCurveTo(x + o + b, y + H1 / 2, x + o, y + H1); } else { c.moveTo(x, y + o); c.quadraticCurveTo(x + W1 / 2, y + o + b, x + W1, y + o); } c.stroke(); } c.restore(); };
    // 壁：しっくいの大きなむら、ゆるく弧をえがく石の段
    c.fillStyle = '#c9bcae'; c.fillRect(0, 0, w, h); for (let k = 0; k < 420; k++) { const x = rnd() * w, y = rnd() * h, r = (0.02 + 0.07 * rnd()) * U; glow(c, x, y, r, k % 2 ? '240,228,214' : '150,132,140', 0.16); }
    c.lineWidth = 1.3 * u; for (let r = -7; r < 9; r++) { const yy = r * 0.058, bow = (x) => yy * (1 + 0.1 * (1 - Math.cos(x * 1.4))); c.strokeStyle = 'rgba(84,64,76,.34)'; c.beginPath(); for (let i = 0; i <= 40; i++) { const x = mix(-a / 2, a / 2, i / 40), y = bow(x) + 0.004 * (vn(x * 30, r * 5) - 0.5); i ? c.lineTo(X(x), Y(y)) : c.moveTo(X(x), Y(y)); } c.stroke(); for (let q = -14; q < 15; q++) { const an = (q + (r & 1) * 0.5 + 0.3 * vn(q * 3.3, r * 7.7)) * 0.13, x = 0.9 * Math.tan(clamp(an, -1.2, 1.2)); if (vn(q * 5.1, r * 3.3) < 0.3) continue; c.strokeStyle = 'rgba(84,64,76,.26)'; c.beginPath(); c.moveTo(X(x), Y(bow(x))); c.lineTo(X(x + 0.002), Y(bow(x) + 0.058)); c.stroke(); } }
    // 天井：放射の梁
    c.save(); c.beginPath(); c.moveTo(0, 0); for (let i = 0; i <= 60; i++) { const x = mix(-a / 2, a / 2, i / 60); c.lineTo(X(x), Y(CE(x))); } c.lineTo(w, 0); c.closePath(); c.clip(); c.fillStyle = '#6a4636'; c.fillRect(0, 0, w, h); for (let k = -16; k <= 16; k++) { const x0 = k * 0.095, big = k % 4 === 0; c.strokeStyle = big ? '#8a5c40' : 'rgba(34,16,18,.6)'; c.lineWidth = (big ? 17 : 1.6) * u; c.beginPath(); c.moveTo(X(x0), Y(CE(x0) - 0.004)); c.lineTo(X(x0 * 3), Y(0.62)); c.stroke(); } c.restore(); c.strokeStyle = '#8c6046'; c.lineWidth = 7 * u; c.beginPath(); for (let i = 0; i <= 60; i++) { const x = mix(-a / 2, a / 2, i / 60); i ? c.lineTo(X(x), Y(CE(x))) : c.moveTo(X(x), Y(CE(x))); } c.stroke();
    // 床：奥へ集まる板、まんなかに丸い敷物
    c.save(); c.beginPath(); c.moveTo(0, h); for (let i = 0; i <= 60; i++) { const x = mix(-a / 2, a / 2, i / 60); c.lineTo(X(x), Y(FL(x))); } c.lineTo(w, h); c.closePath(); c.clip(); c.fillStyle = '#7c5240'; c.fillRect(0, 0, w, h); for (let k = -40; k <= 40; k++) { const x0 = k * 0.05; c.strokeStyle = 'rgba(30,12,16,.55)'; c.lineWidth = 1.5 * u; c.beginPath(); c.moveTo(X(x0), Y(-0.29)); c.lineTo(X(x0 * 2.1), Y(-0.6)); c.stroke(); c.strokeStyle = 'rgba(255,206,150,.12)'; for (let q = 0; q < 5; q++) { const o = rnd() * 0.05; c.lineWidth = 0.8 * u; c.beginPath(); c.moveTo(X(x0 + o), Y(-0.29)); c.lineTo(X((x0 + o) * 2.1), Y(-0.6)); c.stroke(); } }
    { const rx = a < 1 ? 0 : -0.14, ry = -0.43; for (const [r, col] of [[0.3, '#3c4a86'], [0.285, '#e0b478'], [0.27, '#8c3a5a'], [0.2, '#e0b478'], [0.19, '#34508c'], [0.1, '#e8c890'], [0.088, '#a04868']]) { c.fillStyle = col; c.beginPath(); c.ellipse(X(rx), Y(ry), r * U, r * 0.24 * U, 0, 0, TAU); c.fill(); } for (let k = 0; k < 36; k++) { const an = k / 36 * TAU; c.fillStyle = k % 2 ? '#f0dcb0' : '#6ea0c0'; c.beginPath(); c.ellipse(X(rx + Math.cos(an) * 0.234), Y(ry + Math.sin(an) * 0.234 * 0.24), 7 * u, 3 * u, 0, 0, TAU); c.fill(); } } c.restore();
    { const y0 = c.createLinearGradient(0, Y(-0.25), 0, Y(-0.36)); y0.addColorStop(0, 'rgba(24,12,24,0)'); y0.addColorStop(0.75, 'rgba(24,12,24,.5)'); y0.addColorStop(1, 'rgba(24,12,24,0)'); c.fillStyle = y0; c.fillRect(0, Y(-0.25), w, 0.11 * U); }
    c.strokeStyle = '#7e5644'; c.lineWidth = 8 * u; c.beginPath(); for (let i = 0; i <= 60; i++) { const x = mix(-a / 2, a / 2, i / 60); i ? c.lineTo(X(x), Y(FL(x) + 0.006)) : c.moveTo(X(x), Y(FL(x) + 0.006)); } c.stroke();
    // 窓：厚い石の縁、木の枠と桟。ガラスの所は穴（後ろの夜の海が見える）
    const arch = (gx, gy) => { const hw = g.hw + gx, yb = g.yb - gy; c.beginPath(); c.moveTo(X(g.cx - hw), Y(yb)); c.lineTo(X(g.cx - hw), Y(g.ys)); c.ellipse(X(g.cx), Y(g.ys), hw * U, (g.hw + gx) * U, 0, Math.PI, 0); c.lineTo(X(g.cx + hw), Y(yb)); c.closePath(); };
    arch(0.05, 0.016); c.fillStyle = '#a89c9c'; c.fill(); for (let k = 0; k <= 12; k++) { const an = Math.PI * k / 12, r0 = g.hw + 0.004, r1 = g.hw + 0.05; c.strokeStyle = 'rgba(66,48,64,.6)'; c.lineWidth = 1.5 * u; c.beginPath(); c.moveTo(X(g.cx + Math.cos(an) * r0), Y(g.ys + Math.sin(an) * r0)); c.lineTo(X(g.cx + Math.cos(an) * r1), Y(g.ys + Math.sin(an) * r1)); c.stroke(); } for (let k = 1; k < 4; k++) for (const q of [-1, 1]) { const yy = mix(g.yb, g.ys, k / 4); c.beginPath(); c.moveTo(X(g.cx + q * g.hw), Y(yy)); c.lineTo(X(g.cx + q * (g.hw + 0.05)), Y(yy)); c.stroke(); }
    arch(0.05, 0.016); c.strokeStyle = 'rgba(255,240,222,.5)'; c.lineWidth = 2 * u; c.stroke(); arch(0.012, 0.004); c.fillStyle = '#8a5c42'; c.fill(); c.fillStyle = '#b48462'; c.fillRect(X(g.cx - g.hw - 0.062), Y(g.yb - 0.008), (g.hw + 0.062) * 2 * U, 0.016 * U);
    c.save(); arch(0, 0); c.clip(); c.globalCompositeOperation = 'destination-out'; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'source-over'; c.strokeStyle = '#7a5040'; c.lineWidth = 8 * u; c.beginPath(); c.moveTo(X(g.cx), Y(0.6)); c.lineTo(X(g.cx), Y(-0.1)); c.moveTo(X(g.cx - 0.3), Y(0.045)); c.lineTo(X(g.cx + 0.3), Y(0.045)); c.moveTo(X(g.cx - 0.3), Y(g.ys + 0.01)); c.lineTo(X(g.cx + 0.3), Y(g.ys + 0.01)); c.stroke(); c.restore();
    // 左：灯室へのぼる木の急な階段と、壁の気圧計
    if (a > 1.05) {
      const xa = -0.715, xb = -0.475; c.fillStyle = 'rgba(30,16,26,.42)'; c.beginPath(); c.moveTo(X(xa + 0.02), Y(-0.33)); c.lineTo(X(xa + 0.07), Y(0.41)); c.lineTo(X(xb + 0.05), Y(0.41)); c.lineTo(X(xb + 0.045), Y(-0.33)); c.closePath(); c.fill();
      for (let k = 0; k < 11; k++) { const f = k / 10.6, yy = mix(-0.29, 0.4, f), x0 = mix(xa, xa + 0.05, f), x1 = mix(xb, xb + 0.012, f), th = mix(0.024, 0.016, f); wood(X(x0), Y(yy), (x1 - x0) * U, th * U, '#a8714c'); c.fillStyle = 'rgba(255,226,180,.35)'; c.fillRect(X(x0), Y(yy), (x1 - x0) * U, 2 * u); c.fillStyle = 'rgba(28,12,20,.5)'; c.fillRect(X(x0), Y(yy) + th * U, (x1 - x0) * U, 0.012 * U); }
      for (const [x0, x1] of [[xa, xa + 0.05], [xb, xb + 0.012]]) { c.strokeStyle = '#8c5a3e'; c.lineWidth = 15 * u; c.beginPath(); c.moveTo(X(x0), Y(-0.335)); c.lineTo(X(x1), Y(0.43)); c.stroke(); c.strokeStyle = 'rgba(255,218,168,.4)'; c.lineWidth = 2 * u; c.beginPath(); c.moveTo(X(x0) + 5 * u, Y(-0.33)); c.lineTo(X(x1) + 5 * u, Y(0.43)); c.stroke(); }
      const bx = X(-0.285), by = Y(0.15), r = 0.044 * U; c.fillStyle = 'rgba(30,16,26,.4)'; c.beginPath(); c.arc(bx + 4 * u, by + 6 * u, r * 1.04, 0, TAU); c.fill(); c.fillStyle = lin(c, bx - r, by - r, bx + r, by + r, [[0, '#ffe2a0'], [0.5, '#c08a44'], [1, '#6a4020']]); c.beginPath(); c.arc(bx, by, r, 0, TAU); c.fill(); c.fillStyle = '#f6ecd4'; c.beginPath(); c.arc(bx, by, r * 0.78, 0, TAU); c.fill(); c.strokeStyle = '#4a3024'; for (let k = 0; k < 24; k++) { const an = Math.PI * 0.75 + k / 23 * Math.PI * 1.5; c.lineWidth = (k % 6 ? 0.8 : 1.8) * u; c.beginPath(); c.moveTo(bx + Math.cos(an) * r * 0.6, by + Math.sin(an) * r * 0.6); c.lineTo(bx + Math.cos(an) * r * 0.72, by + Math.sin(an) * r * 0.72); c.stroke(); } c.strokeStyle = '#a03c3c'; c.lineWidth = 2 * u; c.beginPath(); c.moveTo(bx - r * 0.12, by + r * 0.1); c.lineTo(bx + r * 0.45, by - r * 0.4); c.stroke();
      // 海図の小さな額
      wood(X(-0.35), Y(0.03), 0.13 * U, 0.095 * U, '#8a5a3c'); c.fillStyle = '#e8dcc0'; c.fillRect(X(-0.342), Y(0.022), 0.114 * U, 0.079 * U); c.strokeStyle = '#6a86a8'; c.lineWidth = 0.9 * u; for (let k = 0; k < 5; k++) { c.beginPath(); for (let i = 0; i <= 20; i++) c.lineTo(X(-0.342 + 0.114 * i / 20), Y(-0.002 - k * 0.011 + 0.012 * (vn(i * 0.35, k * 0.7) - 0.5))); c.stroke(); } c.fillStyle = '#b04c4c'; c.beginPath(); c.arc(X(-0.262), Y(-0.016), 2.4 * u, 0, TAU); c.fill();
    }
    // 右：本棚
    const sx = g.T0 ? 0.47 : 0.3; if (a / 2 > sx + 0.06) for (let k = 0; k < 3; k++) { const yy = 0.215 - k * 0.135; let x = sx + 0.012; const cols = ['#a83c44', '#2f6d80', '#c89a48', '#54458c', '#3c7a5c', '#c86a4a']; while (x < a / 2 + 0.02) { const bw = 0.012 + 0.012 * rnd(), bh = 0.058 + 0.034 * rnd(); if (rnd() < 0.9) { const col = cols[Math.floor(rnd() * 6)]; c.fillStyle = col; c.fillRect(X(x), Y(yy + bh), bw * U, bh * U); c.fillStyle = lin(c, X(x), 0, X(x + bw), 0, [[0, 'rgba(255,240,220,.34)'], [0.35, 'rgba(255,240,220,.06)'], [1, 'rgba(20,8,20,.45)']]); c.fillRect(X(x), Y(yy + bh), bw * U, bh * U); c.fillStyle = '#f0cf8c'; c.fillRect(X(x), Y(yy + bh * 0.84), bw * U, 1.6 * u); c.fillRect(X(x), Y(yy + bh * 0.2), bw * U, 1.6 * u); } x += bw + 0.001; } wood(X(sx), Y(yy), (a / 2 - sx + 0.02) * U, 0.014 * U, '#a06c48'); c.fillStyle = 'rgba(28,14,24,.4)'; c.fillRect(X(sx), Y(yy - 0.014), (a / 2 - sx) * U, 0.012 * U); }
    // 机
    { const x0 = g.dx0, x1 = g.dx1, yt = -0.13, yf = -0.215; c.fillStyle = lin(c, 0, Y(yf - 0.02), 0, Y(yf - 0.19), [[0, 'rgba(20,10,22,.62)'], [0.55, 'rgba(20,10,22,.45)'], [1, 'rgba(20,10,22,0)']]); c.fillRect(X(x0 + 0.01), Y(yf - 0.02), (x1 - x0 - 0.02) * U, 0.17 * U); for (const q of [x0 + 0.012, x1 - 0.036]) wood(X(q), Y(yf), 0.024 * U, 0.215 * U, '#80513c', true);
      c.save(); c.beginPath(); c.moveTo(X(x0 + 0.02), Y(yt)); c.lineTo(X(x1 - 0.02), Y(yt)); c.lineTo(X(x1 + 0.012), Y(yf + 0.008)); c.lineTo(X(x0 - 0.012), Y(yf + 0.008)); c.closePath(); c.clip(); wood(X(x0 - 0.02), Y(yt), (x1 - x0 + 0.04) * U, 0.09 * U, '#b47a50'); c.restore(); wood(X(x0 - 0.012), Y(yf + 0.01), (x1 - x0 + 0.024) * U, 0.042 * U, '#94603f'); c.fillStyle = 'rgba(255,228,184,.5)'; c.fillRect(X(x0 - 0.012), Y(yf + 0.01), (x1 - x0 + 0.024) * U, 1.8 * u); c.fillStyle = '#f0c878'; c.beginPath(); c.arc(X((x0 + x1) / 2), Y(yf - 0.011), 3.4 * u, 0, TAU); c.fill();
      // 航海日誌
      const tb = g.T0 - 0.13, bx = 0.9 * Math.tan(tb), by = 0.9 * -0.17 / (1.03 * Math.cos(tb)) - 0.016, bw = 0.092, bh = 0.024; c.fillStyle = 'rgba(30,14,20,.45)'; c.beginPath(); c.ellipse(X(bx), Y(by - 0.022), 0.105 * U, 0.012 * U, 0, 0, TAU); c.fill(); c.fillStyle = '#7c2e3c'; c.beginPath(); c.moveTo(X(bx - bw + 0.004), Y(by + bh)); c.lineTo(X(bx + bw - 0.004), Y(by + bh)); c.lineTo(X(bx + bw + 0.012), Y(by - bh - 0.004)); c.lineTo(X(bx - bw - 0.012), Y(by - bh - 0.004)); c.closePath(); c.fill();
      for (const q of [-1, 1]) { c.fillStyle = lin(c, X(bx), 0, X(bx + q * bw), 0, [[0, '#b8a488'], [0.18, '#f4e8cc'], [1, '#fff6e0']]); c.beginPath(); c.moveTo(X(bx), Y(by + bh - 0.005)); c.quadraticCurveTo(X(bx + q * bw * 0.4), Y(by + bh + 0.006), X(bx + q * (bw - 0.008)), Y(by + bh - 0.003)); c.lineTo(X(bx + q * (bw + 0.004)), Y(by - bh)); c.quadraticCurveTo(X(bx + q * bw * 0.45), Y(by - bh + 0.01), X(bx), Y(by - bh - 0.002)); c.closePath(); c.fill(); c.strokeStyle = 'rgba(70,54,84,.6)'; c.lineWidth = 0.9 * u; for (let k = 0; k < 6; k++) { const yy = by + bh - 0.01 - k * 0.0068; c.beginPath(); for (let i = 0; i <= 26; i++) c.lineTo(X(bx + q * mix(0.012, bw - 0.014 - (k === 5 ? 0.03 : 0), i / 26)), Y(yy + 0.0012 * Math.sin(i * 2.1 + k))); c.stroke(); } }
      // カップと、ろうそくの受け皿（炎は毎コマ描く）
      const tm = g.T0 + 0.15, mx = 0.9 * Math.tan(tm), my = 0.9 * -0.17 / Math.cos(tm) - 0.004, mw = 0.9 * 0.032 / 1; c.fillStyle = 'rgba(30,14,20,.45)'; c.beginPath(); c.ellipse(X(mx + 0.006), Y(my), mw * 1.35 * U, 0.008 * U, 0, 0, TAU); c.fill(); c.strokeStyle = '#d8d4dc'; c.lineWidth = 5 * u; c.beginPath(); c.arc(X(mx + mw), Y(my + 0.034), 0.015 * U, -1.3, 1.5); c.stroke(); c.fillStyle = lin(c, X(mx - mw), 0, X(mx + mw), 0, [[0, '#f6f2ee'], [0.5, '#d2ccd4'], [1, '#76708c']]); c.beginPath(); c.moveTo(X(mx - mw), Y(my + 0.063)); c.lineTo(X(mx - mw * 0.86), Y(my + 0.006)); c.quadraticCurveTo(X(mx), Y(my - 0.006), X(mx + mw * 0.86), Y(my + 0.006)); c.lineTo(X(mx + mw), Y(my + 0.063)); c.closePath(); c.fill(); c.fillStyle = '#4a74b0'; c.fillRect(X(mx - mw * 0.97), Y(my + 0.047), mw * 1.94 * U, 0.008 * U); c.fillStyle = '#fbf6ee'; c.beginPath(); c.ellipse(X(mx), Y(my + 0.063), mw * U, 0.0065 * U, 0, 0, TAU); c.fill(); c.fillStyle = '#6c3a28'; c.beginPath(); c.ellipse(X(mx), Y(my + 0.0625), mw * 0.86 * U, 0.0048 * U, 0, 0, TAU); c.fill();
      const q = cand(a); c.fillStyle = lin(c, X(q[0] - 0.024), 0, X(q[0] + 0.024), 0, [[0, '#ffdf9c'], [1, '#7a4c24']]); c.beginPath(); c.ellipse(X(q[0]), Y(q[1]), 0.024 * U, 0.0068 * U, 0, 0, TAU); c.fill(); c.fillStyle = lin(c, X(q[0] - 0.009), 0, X(q[0] + 0.009), 0, [[0, '#fff6e2'], [1, '#c8a890']]); c.fillRect(X(q[0] - 0.0085), Y(q[1] + 0.05), 0.017 * U, 0.05 * U); }
    // 窓から床へ落ちる月あかり（光の当たる所だけの絵）
    const ms = mk(w / 24, h / 24), mc = ms.getContext('2d'); mc.scale(ms.width / w, ms.height / h); mc.fillStyle = '#fff'; const mx0 = g.cx - (g.T0 ? 0.16 : 0.02); mc.beginPath(); mc.moveTo(X(mx0 - 0.1), Y(-0.33)); mc.lineTo(X(mx0 + 0.1), Y(-0.33)); mc.lineTo(X(mx0 + 0.02), Y(-0.5)); mc.lineTo(X(mx0 - 0.3), Y(-0.5)); mc.closePath(); mc.fill(); const ml = mk(w / 4, h / 4), m2 = ml.getContext('2d'); m2.imageSmoothingQuality = 'high'; m2.drawImage(ms, 0, 0, ml.width, ml.height); const MD = m2.getImageData(0, 0, ml.width, ml.height).data, mlAt = (x, y) => MD[(Math.min(ml.height - 1, y >> 2) * ml.width + Math.min(ml.width - 1, x >> 2)) * 4 + 3] / 255;
    const v1 = Math.hypot(a, 1) * 0.56, v0 = Math.min(a, 1) * 0.42, vig = (x, y) => 1 - 0.7 * clamp((Math.hypot(x, y) - v0) / (v1 - v0), 0, 1); // すみは暗く
    const Lp = lampRest(a), cd = cand(a), o = { n: 1.25, spill: 0.03, far: 0.016 * U, amp: 1.35, hue: 0.07, k: u, base: 0.66 };
    const amb = grain(s, o, (x, y, t) => { const px = x / U - a / 2, py = 0.5 - y / U, dw = Math.hypot((px - g.cx) * 0.9, py - 0.1), k = 0.17 + 0.5 * Math.exp(-dw * 4.6) + 0.75 * mlAt(x, y), dc = Math.hypot(px - cd[0], py - cd[1] - 0.06), q = 0.62 * Math.exp(-dc * 9), v = vig(px, py); t[0] *= v * (0.52 * k + 1.1 * q); t[1] *= v * (0.66 * k + 0.66 * q); t[2] *= v * (1.12 * k + 0.34 * q); });
    seed = 71; const lit = grain(s, o, (x, y, t) => { const px = x / U - a / 2, py = 0.5 - y / U, dx = px - Lp[0], dy = py - Lp[1], d2 = dx * dx + dy * dy, k = vig(px, py) * 1.12 / (1 + d2 * 6) * (1 - 0.32 * ss(0.02, 0.2, py - Lp[1])) * (1 - 0.35 * ss(0.5, 1.1, Math.hypot(px, py))); t[0] *= 1.06 * k; t[1] *= (0.67 + 0.1 * Math.exp(-d2 * 14)) * k; t[2] *= (0.36 + 0.16 * Math.exp(-d2 * 14)) * k; });
    // 窓から斜めにさす月あかりの筋（小さく描いて引きのばし、ふちをやわらかく）
    const ray = mk(a * 96, 96), rc = ray.getContext('2d'), rx = (x) => (x + a / 2) * 96, ry = (y) => (0.5 - y) * 96;
    for (let k = 0; k < 12; k++) { const e = k * 0.011; rc.fillStyle = lin(rc, 0, ry(g.yb + 0.02), 0, ry(-0.46), [[0, 'rgba(150,182,255,0)'], [0.16, 'rgba(150,182,255,.034)'], [1, 'rgba(150,182,255,0)']]); rc.beginPath(); rc.moveTo(rx(g.cx - g.hw + e), ry(0)); rc.lineTo(rx(g.cx + g.hw - e), ry(0)); rc.lineTo(rx(mx0 + 0.13 - e * 1.4), ry(-0.5)); rc.lineTo(rx(mx0 - 0.34 + e * 1.4), ry(-0.5)); rc.closePath(); rc.fill(); }
    return { amb, lit, ray, lamp: [1, 0.12].map((v) => bakeLamp(U, v)) };
  }
  const lampRest = (a) => { const z = a < 1 ? 0.85 : 0.62; return [0.9 * (a < 1 ? -0.13 : -0.05) / z, 0.9 * 0.19 / z]; };
  const cand = (a) => { const tc = a < 1 ? -0.2 : 0.45; return [0.9 * Math.tan(tc), 0.9 * -0.17 / (1.1 * Math.cos(tc)) - 0.016]; };

  // ---- 毎コマ ----
  const S = { cv: null, c: null, W: 0, H: 0, U: 0, key: '', land: null, sky: null, halo: null, veil: null, room: null, dust: [], motes: [], ease: 1, eco: false, slow: 0, last: 0 };
  function size(o) {
    if (!S.cv) { S.cv = D.createElement('canvas'); S.cv.id = 'grain'; S.cv.setAttribute('aria-hidden', 'true'); const f = D.getElementById('fx'); (f ? f.parentNode : B).insertBefore(S.cv, f || null); S.c = S.cv.getContext('2d'); }
    // 画質：軽いときは粗く、きれいなときは細かく焼く。「ふつう」で重いときは、一段ずつ粗くする
    const qs = D.getElementById('quality'), q = qs ? qs.value : 'auto'; S.eco = q === 'eco';
    const d = q === 'eco' ? 1 : Math.min(G.devicePixelRatio || 1, 2), k = Math.min(1, Math.sqrt((q === 'eco' ? 0.62e6 : q === 'high' ? 3.6e6 : 2.2e6 * S.ease) / (o.W * o.H * d * d))) * d, key = o.W + 'x' + o.H + '@' + k.toFixed(3); if (key === S.key) return;
    const nt = performance.now(); if (S.land) { if (S.want !== key) { S.want = key; S.wantT = nt; } if (nt - S.wantT < 300) return; } // 大きさを変えている途中は、落ち着くまで焼き直さない
    S.key = key; S.W = o.W; S.H = o.H; S.U = o.H * k; S.cv.width = Math.round(o.W * k); S.cv.height = Math.round(o.H * k); S.k = k; const a = o.W / o.H; S.a = a; S.room = null; S.homeP = null; S.land = bakeLand(a, S.U); S.sky = {}; for (const q of SKY(a)) S.sky[q[0]] = bakeBody(q[0], q[3] * S.U, S.U, q[4]); S.halo = bakeHalo((a < 1 ? 0.072 : 0.088) * S.U, S.U); S.veil = bakeVeil(a, S.U);
    seed = 5; S.dust = []; const Lx = S.land.Lx; for (let i = 0; i < 260; i++) { const t = i < 120; S.dust.push({ x: t ? Lx + (rnd() - 0.5) * 0.07 : mix(Lx - 0.3, a / 2, rnd()), y: t ? mix(-0.09, 0.22, rnd()) : -0.1 - 0.05 * rnd(), v: 0.4 + rnd(), ph: rnd() * TAU, s: 0.45 + 0.8 * rnd() * rnd(), c: i % 4 }); }
    S.motes = []; for (let i = 0; i < 300; i++) S.motes.push({ x: rnd(), y: rnd(), v: 0.3 + rnd(), ph: rnd() * TAU, s: 0.4 + 0.9 * rnd() * rnd() });
  }
  const COL = ['198,216,255', '255,226,180', '236,206,255', '190,240,236'];
  function draw(o) {
    if (B.classList.contains('no-gl') && !o.fallback) return; // WebGL が使えないときは、fallback.js から呼ばれたときだけ描く
    { const t = performance.now(), g = t - S.last; S.last = t; if (!S.eco && g > 34 && g < 400) S.slow++; else S.slow = Math.max(0, S.slow - 0.5); if (S.slow > 45 && S.ease > 0.35) { S.ease *= 0.55; S.slow = -60; } }
    size(o); const c = S.c, { H, a } = S, T = o.T, X = (x) => (x + a / 2) * H, Y = (y) => (0.5 - y) * H, rm = o.room, hm = o.home || 0, out = 1 - Math.max(rm, hm);
    c.setTransform(S.k, 0, 0, S.k, 0, 0); c.clearRect(0, 0, S.W, S.H);
    if (out > 0.01) {
      drawSky(c, X, Y, T, a, out);
      const L = S.land, w = L.img.width / S.k, h = L.img.height / S.k; c.globalAlpha = out; c.drawImage(L.img, X(L.xl), Y(YT), w, h);
      // ランプの芯を下げて出てくると、塔の小窓と戸口のあかりも落ちる
      const dk = out * (1 - o.lamp) * 0.95, q0 = L.Lx; if (dk > 0.01) { c.globalAlpha = dk; c.fillStyle = '#4a4878'; for (const [qx, qy, rx, ry] of [[-0.003, 0.0555, 0.0062, 0.0098], [0.004, -0.0384, 0.0058, 0.0092]]) { c.beginPath(); c.ellipse(X(q0 + qx), Y(qy), rx * H, ry * H, 0, 0, TAU); c.fill(); } }
      c.globalAlpha = 1; for (let i = 0; i < (S.eco ? 16 : 46); i++) { const v = (T * 0.035 + i * 0.618) % 1, x = q0 - 0.078 + 0.05 * v + 0.007 * Math.sin(v * 9 - T * 0.4 + i), y = -0.03 + 0.12 * v; glow(c, X(x), Y(y), (0.004 + 0.016 * v) * H, '186,194,224', 0.1 * Math.sin(v * Math.PI) * out); } // 煙突のけむり
      c.globalCompositeOperation = 'lighter'; for (let i = S.eco ? 130 : 0; i < S.dust.length; i++) { const p = S.dust[i]; const k = (T * 0.028 * p.v + p.ph / TAU) % 1, x = p.x + 0.012 * Math.sin(T * 0.24 * p.v + p.ph) + 0.018 * k, y = p.y + 0.055 * k, q = Math.sin(k * Math.PI) * (0.55 + 0.3 * Math.sin(T * 0.9 * p.v + p.ph * 3)); c.fillStyle = `rgba(${COL[p.c]},${(0.75 * q * out).toFixed(3)})`; c.beginPath(); c.arc(X(x), Y(y), p.s * (H / 760 * 0.5 + 0.5), 0, TAU); c.fill(); }
      c.globalCompositeOperation = 'source-over'; if (G.LhNight) G.LhNight.fish(c, X, Y, H, T, out, S.eco); c.globalCompositeOperation = 'lighter';
      const gl = 0.5 + 0.5 * o.face; glow(c, X(L.Lx), Y(0.1925), 0.16 * H, '255,206,138', (0.3 + 0.22 * gl) * out); glow(c, X(L.Lx), Y(0.1925), 0.035 * H, '255,246,222', (0.55 + 0.35 * gl) * out); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
    }
    if (rm > 0.01) {
      if (!S.room) S.room = bakeRoom(a, S.U); turn(T); const g = geo(a), lp = o.lamp * (0.95 + 0.035 * Math.sin(T * 0.7) + 0.02 * Math.sin(T * 1.7 + 1));
      { const x0 = 0.9 * Math.tan(g.T0), z = a < 1 ? 1 : 0.8; for (const [kd, dx, y, k] of [['saturn', -0.07, 0.225, a < 1 ? 1 : 0.72], ['mars', -0.085, 0.09, a < 1 ? 0.7 : 0.42], ['earth', 0.05, 0.185, z]]) { const px = X(x0 + dx), py = Y(y + 0.003 * Math.sin(T * 0.08 + dx * 40)); if (kd === 'earth') { c.globalCompositeOperation = 'lighter'; c.globalAlpha = 1; glow(c, px, py, 0.2 * H * z, '120,180,255', 0.3 * rm); drawHalo(c, px, py, T, rm, z); c.globalCompositeOperation = 'source-over'; } drawBody(c, S.sky[kd], px, py, H * k, rm); } c.globalAlpha = 1; }
      c.globalAlpha = rm; c.drawImage(S.room.amb, 0, 0, S.W, S.H); c.globalCompositeOperation = 'lighter'; c.globalAlpha = rm * lp; c.save(); c.beginPath(); c.rect(0, 0, S.W, S.H); winPath(c, g, X, Y, H); c.clip('evenodd'); c.drawImage(S.room.lit, 0, 0, S.W, S.H); c.restore(); c.globalAlpha = 1;
      // 窓から斜めにさす月あかり
      c.globalAlpha = rm * (0.55 + 0.45 * (1 - o.lamp)); c.drawImage(S.room.ray, 0, 0, S.W, S.H); c.globalAlpha = 1;
      const [lx, ly] = o.lampAt, px = X(lx), py = Y(ly), s = o.scale * H;
      glow(c, px, py, 0.62 * H, '255,168,92', 0.2 * lp * rm); glow(c, px, py, 0.2 * H, '255,206,140', 0.42 * lp * rm); const q = cand(a), fx = X(q[0]), fy = Y(q[1] + 0.066), fl = 0.9 + 0.07 * Math.sin(T * 1.3) + 0.04 * Math.sin(T * 2.3 + 1); glow(c, fx, fy, 0.13 * H, '255,176,96', 0.36 * fl * rm);
      const tb = 0.9 * Math.tan(g.T0 - 0.13); if (o.log > 0.01) glow(c, X(tb), Y(-0.17), 0.17 * H, '255,214,150', 0.6 * o.log * rm); c.globalCompositeOperation = 'source-over'; c.globalAlpha = rm;
      c.fillStyle = lin(c, 0, fy - 0.02 * H, 0, fy + 0.014 * H, [[0, 'rgba(255,190,96,.3)'], [0.45, '#fff2c4'], [1, '#ff9a48']]); c.beginPath(); c.moveTo(fx + Math.sin(T * 0.9) * 1.6, fy - 0.021 * H * fl); c.quadraticCurveTo(fx + 0.0085 * H, fy + 0.004 * H, fx, fy + 0.014 * H); c.quadraticCurveTo(fx - 0.0085 * H, fy + 0.004 * H, fx + Math.sin(T * 0.9) * 1.6, fy - 0.021 * H * fl); c.fill();
      drawLamp(c, X, Y, px, py, s, o, lp, a); c.globalAlpha = rm; if (o.mug) drawSteam(c, X(o.mug[0]), Y(o.mug[1]), o.mw * H, H, T, o.lamp, rm); c.globalCompositeOperation = 'lighter';
      for (let i = S.eco ? 180 : 0; i < S.motes.length; i++) { const m = S.motes[i]; const x = (m.x + 0.02 * Math.sin(T * 0.1 * m.v + m.ph)) * S.W, y = ((m.y - T * 0.0036 * m.v + 10) % 1) * H, d = Math.hypot(x - px, y - py) / H, e = Math.hypot(x - X(g.cx - 0.08), y - Y(-0.1)) / H, wm = Math.exp(-d * d * 9) * lp, cl = Math.exp(-e * e * 9) * (0.5 + 0.5 * (1 - o.lamp)), k = 0.6 + 0.35 * Math.sin(T * 0.7 * m.v + m.ph * 3); c.globalAlpha = Math.min(1, (wm + cl) * k * 0.9) * rm; if (c.globalAlpha < 0.02) continue; c.fillStyle = wm > cl ? '#ffdca4' : '#c4d6ff'; c.beginPath(); c.arc(x, y, m.s * (H / 760 * 0.5 + 0.5), 0, TAU); c.fill(); }
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    }
    if (hm > 0.01 && G.LhHome) G.LhHome.draw(c, o, hm);
  }
  function winPath(c, g, X, Y, H) { c.moveTo(X(g.cx - g.hw), Y(g.yb)); c.lineTo(X(g.cx - g.hw), Y(g.ys)); c.ellipse(X(g.cx), Y(g.ys), g.hw * H, g.hw * H, 0, Math.PI, 0); c.lineTo(X(g.cx + g.hw), Y(g.yb)); c.closePath(); }
  // ランプ：鎖でゆっくり揺れる、真鍮とガラスの灯。これも粒で焼いておく（灯した絵と、芯を下げた絵）
  function bakeLamp(U, lp) {
    const z = U * 1.45, s = mk(z * 0.13, z * 0.18), c = s.getContext('2d'); seed = 31; c.translate(s.width / 2, s.height * 0.56); c.scale(z, z);
    const br = (w) => lin(c, -w, 0, w, 0, [[0, '#ffe9b4'], [0.3, '#d8a050'], [0.7, '#7c4c22'], [1, '#c88c48']]);
    c.fillStyle = br(0.04); c.beginPath(); c.moveTo(-0.014, -0.082); c.quadraticCurveTo(0, -0.092, 0.014, -0.082); c.quadraticCurveTo(0.022, -0.06, 0.052, -0.045); c.lineTo(-0.052, -0.045); c.quadraticCurveTo(-0.022, -0.06, -0.014, -0.082); c.closePath(); c.fill();
    c.fillStyle = lin(c, 0, -0.045, 0, 0.045, [[0, rgba(240, 170 + 20 * lp, 96, 0.3 + 0.7 * lp)], [0.55, rgba(255, 226, 164, 0.35 + 0.65 * lp)], [1, rgba(236, 140, 70, 0.3 + 0.7 * lp)]]); c.beginPath(); c.moveTo(-0.03, -0.045); c.bezierCurveTo(-0.046, -0.015, -0.046, 0.02, -0.028, 0.045); c.lineTo(0.028, 0.045); c.bezierCurveTo(0.046, 0.02, 0.046, -0.015, 0.03, -0.045); c.closePath(); c.fill(); c.strokeStyle = 'rgba(255,246,224,.7)'; c.lineWidth = 0.002; c.stroke();
    c.strokeStyle = '#a87438'; c.lineWidth = 0.0034; for (const q of [-0.04, 0.04]) { c.beginPath(); c.moveTo(q, -0.045); c.lineTo(q, 0.048); c.stroke(); } c.fillStyle = br(0.05); c.fillRect(-0.048, 0.044, 0.096, 0.01); c.fillRect(-0.034, 0.053, 0.068, 0.009);
    return grain(s, { n: 1.8, base: 0.82, spill: 0.02, far: 0.02 * U, amp: 0.8, hue: 0.06, k: U / 760 });
  }
  function drawLamp(c, X, Y, x, y, s, o, lp, a) {
    s *= 0.88; const z = a < 1 ? 0.85 : 0.62, hx = X(0.9 * (a < 1 ? -0.13 : -0.05) / z), hy = Y(0.9 * 0.55 / z); c.strokeStyle = '#8a6238'; c.lineWidth = 0.005 * s; c.setLineDash([0.01 * s, 0.005 * s]); c.beginPath(); c.moveTo(hx, hy); c.lineTo(x + Math.sin(o.sw) * -0.086 * s, y - 0.086 * s); c.stroke(); c.setLineDash([]);
    const w = 0.13 * s, h = 0.18 * s, a0 = c.globalAlpha, [on, off] = S.room.lamp; c.save(); c.translate(x, y); c.rotate(-o.sw); c.drawImage(off, -w / 2, -h * 0.56, w, h); c.globalAlpha = a0 * clamp((o.lamp - 0.12) / 0.88, 0, 1); c.drawImage(on, -w / 2, -h * 0.56, w, h); c.globalAlpha = a0; c.scale(s, s);
    const f = 0.35 + 0.65 * lp; c.globalCompositeOperation = 'lighter'; glow(c, 0, 0.012, 0.034 * f, '255,240,200', 0.9); c.globalCompositeOperation = 'source-over'; c.fillStyle = '#fffbea'; c.beginPath(); c.moveTo(0, 0.03 - 0.056 * f); c.quadraticCurveTo(0.014 * f, 0.012, 0, 0.032); c.quadraticCurveTo(-0.014 * f, 0.012, 0, 0.03 - 0.056 * f); c.fill(); c.restore();
  }
  // カップの湯気：やわらかな煙のかたまりを、二すじの流れにそって重ねる。のぼるほど広がり、ほどけて、光の粒になって消える
  let PUFF = null;
  function puff() { if (PUFF) return PUFF; PUFF = mk(64, 64); const p = PUFF.getContext('2d'), g = p.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,244,228,.9)'); g.addColorStop(0.4, 'rgba(255,238,220,.34)'); g.addColorStop(1, 'rgba(255,236,220,0)'); p.fillStyle = g; p.fillRect(0, 0, 64, 64); return PUFF; }
  function steamAt(k, u, T, w, h) { // u：0＝カップの口、1＝消えるところ
    const s = k ? -1 : 1, t = T * 0.34;
    return [s * w * 0.3 * (1 - u) + w * (Math.sin(u * 4.6 - t * 2 + k * 2.4) * 0.62 * u + Math.sin(u * 9 - t * 3.1 + k) * 0.2 * u + (fbm(u * 2.4 - t, k * 7 + 2) - 0.5) * 2.3 * u * u), -u * h];
  }
  function drawSteam(c, x, y, w, H, T, lamp, rm) {
    const p = puff(), h = H * 0.235, y0 = y - w * 0.42, n = S.eco ? 22 : 54; c.save(); c.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 2; k++) for (let i = 0; i < n; i++) {
      const u = (i / n + T * 0.045) % 1, [dx, dy] = steamAt(k, u, T, w, h), a = ss(0, 0.16, u) * Math.pow(1 - u, 1.35) * (0.7 + 0.3 * Math.sin(i * 1.9 + T * 0.5)), r = w * (0.2 + 0.85 * u);
      c.globalAlpha = 0.17 * a * (0.5 + 0.5 * lamp) * rm * (S.eco ? 1.9 : 1); c.drawImage(p, x + dx - r, y0 + dy - r * 1.25, r * 2, r * 2.5);
    }
    for (let i = 0; i < (S.eco ? 24 : 90); i++) { // すじのまわりで、こまかい粒がきらめく
      const u = (i * 0.618 + T * 0.05 * (0.7 + 0.6 * NT[i])) % 1, k = i & 1, [dx, dy] = steamAt(k, u, T, w, h), q = (NT[i + 200] - 0.5) * w * (0.25 + 1.3 * u), a = ss(0.05, 0.3, u) * (1 - ss(0.72, 1, u)) * (0.45 + 0.4 * Math.sin(T * 0.9 + i * 2.1)); if (a < 0.02) continue;
      c.globalAlpha = a * rm * 0.85; c.fillStyle = i % 3 ? '#ffe9c8' : '#dfe6ff'; c.beginPath(); c.arc(x + dx + q, y0 + dy, 0.5 + 0.7 * NT[i + 400], 0, TAU); c.fill();
    }
    c.restore();
  }
  G.LhKit = { S, grain, mk, lin, glow, rgba, mix, ss, clamp, fbm, vn, rnd, drawSteam, drawBody, drawHalo, turn, setSeed: (v) => { seed = v; } };
  G.LhGrain = { draw };
})();
