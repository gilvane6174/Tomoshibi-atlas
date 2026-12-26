// 雪の保管部屋：赤い椅子の、白いペルシャ猫。
// 長い毛は、一本ずつ向きと明るさを変えて一度だけ焼いておく（しっぽ・体・頭の三枚）。
// 毎コマは、呼吸・しっぽの先・まばたき・なでられたときの表情だけを動かす。座標は椅子の足もとを原点にした単位。
(function () {
  'use strict';
  const G = window, D = document, TAU = Math.PI * 2;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, t) => a + (b - a) * t;
  let sd = 1; const rnd = () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; };
  const HEAD = [-64, -252], TAIL = [44, -196];
  let S = null; // { q, tail, body, head }
  const SH = [134, 116, 124], MD = [226, 212, 204], HI = [255, 252, 244];
  function col(l, a) { const t = clamp(l, 0, 1), A = t < 0.5 ? SH : MD, B = t < 0.5 ? MD : HI, k = t < 0.5 ? t * 2 : t * 2 - 1; return `rgba(${A.map((v, i) => Math.round(mix(v, B[i], k))).join(',')},${a})`; }
  // 毛のかたまり。だ円の中から毛を生やす。外側・下側から先に描き、上の毛がかぶさるようにする
  function tuft(c, cx, cy, rx, ry, n, o) {
    const a = []; for (let i = 0; i < n; i++) { const t = rnd() * TAU, r = Math.sqrt(rnd()); a.push([Math.cos(t) * r, Math.sin(t) * r, rnd(), rnd(), rnd()]); }
    a.sort((p, q) => (o.down ? q[1] - p[1] : Math.hypot(q[0], q[1]) - Math.hypot(p[0], p[1]))); c.lineCap = 'round';
    for (const [u, v, p, q, w] of a) {
      const x = cx + u * rx, y = cy + v * ry, ang = Math.atan2(v * ry + (o.fall || 0) * ry, u * rx) + (p - 0.5) * 0.9, ln = o.len * (0.55 + 0.75 * q), bend = (w - 0.5) * 0.8;
      const l = 0.7 - 0.34 * u * 0.8 - 0.42 * v + (p - 0.5) * 0.42 + (o.lift || 0), x1 = x + Math.cos(ang) * ln * 0.55, y1 = y + Math.sin(ang) * ln * 0.55, x2 = x + Math.cos(ang + bend) * ln, y2 = y + Math.sin(ang + bend) * ln + ln * 0.12;
      c.strokeStyle = col(l, (0.42 + 0.45 * q).toFixed(2)); c.lineWidth = 0.55 + 0.75 * w; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x1, y1, x2, y2); c.stroke();
    }
  }
  function base(c, cx, cy, rx, ry) { const g = c.createRadialGradient(cx - rx * 0.3, cy - ry * 0.45, 2, cx, cy, Math.max(rx, ry) * 1.05); g.addColorStop(0, '#fbf4ea'); g.addColorStop(0.55, '#dfd0c8'); g.addColorStop(1, '#a8949a'); c.fillStyle = g; c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, TAU); c.fill(); }
  const BOX = [-170, -330, 330, 250];
  function sheet(q) { const o = D.createElement('canvas'); o.width = Math.ceil(BOX[2] * q); o.height = Math.ceil(BOX[3] * q); const c = o.getContext('2d'); c.setTransform(q, 0, 0, q, -BOX[0] * q, -BOX[1] * q); return [o, c]; }
  function build(q) {
    q = clamp(q, 0.6, 3); if (S && Math.abs(S.q - q) < 0.02) return S; sd = 4242;
    const [tail, t] = sheet(q), [body, b] = sheet(q), [head, h] = sheet(q), N = q > 1.2 ? 1.25 : 1;
    // しっぽ：ひじ掛けの上から、ふさふさと垂れる
    for (let i = 0; i <= 11; i++) { const u = i / 11, x = TAIL[0] + 40 * Math.sin(u * 1.75), y = TAIL[1] + 78 * u * u + 6 * u, r = 10 + 9 * Math.sin(u * 2.5); base(t, x, y, r * 0.8, r * 0.8); }
    for (let i = 11; i >= 0; i--) { const u = i / 11, x = TAIL[0] + 40 * Math.sin(u * 1.75), y = TAIL[1] + 78 * u * u + 6 * u, r = 10 + 9 * Math.sin(u * 2.5); tuft(t, x, y, r, r, 210 * N, { len: 13, fall: 0.7, lift: -0.02 }); }
    // 体：まるくおさまった背中、胸の長い毛
    base(b, 6, -206, 66, 34); tuft(b, 8, -206, 70, 36, 2300 * N, { len: 17, fall: 0.55, down: true });
    base(b, -46, -204, 38, 32); tuft(b, -46, -204, 42, 34, 1700 * N, { len: 19, fall: 0.95, down: true, lift: 0.08 });
    // 前足：ひじ掛けに、ちょこんと
    for (const px of [-86, -50]) { base(b, px, -182, 15, 10); tuft(b, px, -183, 15, 9, 420 * N, { len: 7, fall: 0.2, lift: 0.16 }); b.strokeStyle = 'rgba(120,96,100,.5)'; b.lineWidth = 1; for (const k of [-5, 0.5, 6]) { b.beginPath(); b.moveTo(px + k, -179); b.quadraticCurveTo(px + k - 0.8, -175, px + k - 0.4, -172.5); b.stroke(); } }
    // 頭：横に広く、耳は小さくはなれて、ほおの毛がふくらむ
    const [hx, hy] = HEAD;
    for (const s of [-1, 1]) {
      h.save(); h.translate(hx + s * 27, hy - 25); h.rotate(s * 0.42);
      let g = h.createLinearGradient(0, -20, 0, 10); g.addColorStop(0, '#f3e6de'); g.addColorStop(1, '#cdbab4'); h.fillStyle = g; h.beginPath(); h.moveTo(-13, 11); h.quadraticCurveTo(-10, -14, 0, -18); h.quadraticCurveTo(10, -14, 13, 11); h.closePath(); h.fill();
      g = h.createLinearGradient(0, -14, 0, 10); g.addColorStop(0, '#e9b4aa'); g.addColorStop(1, '#c98a86'); h.fillStyle = g; h.beginPath(); h.moveTo(-7.5, 10); h.quadraticCurveTo(-6, -8, 0, -12); h.quadraticCurveTo(6, -8, 7.5, 10); h.closePath(); h.fill();
      h.lineCap = 'round'; for (let i = 0; i < 70; i++) { const u = rnd() * 2 - 1, e = rnd() < 0.5; h.strokeStyle = col(0.66 + rnd() * 0.34, 0.75); h.lineWidth = 0.7; h.beginPath(); if (e) { h.moveTo(u * 11, 11); h.quadraticCurveTo(u * 7, 2, u * 3 + (rnd() - 0.5) * 5, -6 - rnd() * 7); } else { const v = rnd(), X = Math.sign(u) * mix(13, 1, v), Y = mix(10, -18, v); h.moveTo(X, Y); h.lineTo(X + Math.sign(u) * 2.4, Y - 4 - rnd() * 3); } h.stroke(); }
      h.restore();
    }
    base(h, hx, hy + 2, 41, 34);
    for (const s of [-1, 1]) tuft(h, hx + s * 30, hy + 13, 20, 20, 900 * N, { len: 17, fall: 0.5, lift: s < 0 ? 0.06 : -0.14 });
    tuft(h, hx, hy + 2, 39, 32, 2700 * N, { len: 11, fall: 0.12, lift: 0.1 });
    tuft(h, hx, hy - 20, 19, 10, 460 * N, { len: 10, fall: -0.8, lift: 0.18 });
    // 目のくぼみと、口もとのふくらみ
    for (const s of [-1, 1]) { const g = h.createRadialGradient(hx + s * 15, hy + 1, 3, hx + s * 15, hy + 1, 14); g.addColorStop(0, 'rgba(150,112,104,.34)'); g.addColorStop(1, 'rgba(150,112,104,0)'); h.fillStyle = g; h.fillRect(hx + s * 15 - 15, hy - 14, 30, 30); }
    for (const s of [-1, 1]) { const g = h.createRadialGradient(hx + s * 6.5 - 1, hy + 14, 1, hx + s * 6.5, hy + 15, 10.5); g.addColorStop(0, 'rgba(255,253,248,1)'); g.addColorStop(0.62, 'rgba(250,240,232,.85)'); g.addColorStop(1, 'rgba(236,220,212,0)'); h.fillStyle = g; h.fillRect(hx + s * 6.5 - 12, hy + 3, 24, 24); }
    S = { q, tail, body, head }; return S;
  }
  // 目・鼻・口（毎コマ）。mood：0＝ふだん、1＝なでられて、うっとり
  function face(c, T, mood, still) {
    const cyc = still ? 3 : T % 7.3, blink = cyc < 0.5 ? Math.sin(cyc / 0.5 * Math.PI) : 0, open = clamp(1 - mood * 1.15 - blink * 0.96, 0, 1);
    for (const s of [-1, 1]) {
      const x = s * 15, y = 1; c.save(); c.translate(x, y);
      if (open > 0.1) {
        c.save(); c.beginPath(); c.ellipse(0, 0.6, 8.6, 8 * open, 0, 0, TAU); c.fillStyle = '#3a2420'; c.fill(); c.beginPath(); c.ellipse(0, 0.6, 7.6, 7.2 * open, 0, 0, TAU); c.clip();
        const g = c.createRadialGradient(0, 3, 1, 0, 0, 8.4); g.addColorStop(0, '#ffd67a'); g.addColorStop(0.5, '#e2892c'); g.addColorStop(1, '#8a4212'); c.fillStyle = g; c.fillRect(-9, -9, 18, 18);
        c.fillStyle = '#1a0e0c'; c.beginPath(); c.ellipse(-0.4, 0.3, 3.7, 5, 0, 0, TAU); c.fill(); c.fillStyle = 'rgba(40,14,6,.4)'; c.fillRect(-9, -9, 18, 5.6);
        c.fillStyle = 'rgba(255,255,255,.95)'; c.beginPath(); c.arc(-2.7, -2.4, 1.9, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,240,220,.6)'; c.beginPath(); c.arc(2.6, 3, 1, 0, TAU); c.fill(); c.restore();
      }
      const e = 1 - open; // 閉じると、にっこりと弧をえがく
      c.strokeStyle = `rgba(64,38,38,${(0.5 + 0.45 * e).toFixed(2)})`; c.lineWidth = 1.5 + 0.5 * e; c.lineCap = 'round'; c.beginPath(); c.moveTo(-8.8, 1 + 3 * e); c.quadraticCurveTo(0, mix(-15, -5.5, e), 8.8, 1 + 3 * e); c.stroke();
      c.restore();
      if (mood > 0.02) { const g = c.createRadialGradient(s * 25, 13, 0, s * 25, 13, 9); g.addColorStop(0, `rgba(255,150,140,${(0.34 * mood).toFixed(3)})`); g.addColorStop(1, 'rgba(255,150,140,0)'); c.fillStyle = g; c.fillRect(s * 25 - 10, 3, 20, 20); }
    }
    c.fillStyle = '#d98482'; c.beginPath(); c.moveTo(-4, 6.4); c.quadraticCurveTo(0, 5, 4, 6.4); c.quadraticCurveTo(3, 10, 0, 10.8); c.quadraticCurveTo(-3, 10, -4, 6.4); c.fill(); c.fillStyle = 'rgba(255,226,220,.8)'; c.beginPath(); c.ellipse(-1.2, 7, 1.4, 0.7, -0.2, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(110,68,68,.9)'; c.lineWidth = 1.2; c.lineCap = 'round'; const m = 1.2 + 2.4 * mood, w = 6 + 2.4 * mood;
    c.beginPath(); c.moveTo(0, 10.8); c.lineTo(0, 13.4); c.moveTo(-w, 14.2 - m * 0.55); c.quadraticCurveTo(-w * 0.5, 14.4 + m, 0, 13.4); c.quadraticCurveTo(w * 0.5, 14.4 + m, w, 14.2 - m * 0.55); c.stroke();
    c.strokeStyle = 'rgba(255,250,244,.7)'; c.lineWidth = 0.6; for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(s * 10, 12 + i * 1.6); c.quadraticCurveTo(s * 28, 7 + i * 4 - mood * 2, s * (44 + i), 9 + i * 6 - mood * 3); c.stroke(); }
  }
  // c は、椅子の足もとを原点にした座標
  function draw(c, T, mood, still, only, bare) { // only：顔だけを重ねる。bare：顔（目・鼻・口）を描かない
    if (!S) return; const [X, Y, w, h] = BOX, br = still ? 0 : Math.sin(T * (1.15 - 0.25 * mood)), sw = still ? 0 : Math.sin(T * 0.6) * 0.05 + Math.sin(T * 0.23) * 0.04;
    c.save(); if (!only) { const g = c.createRadialGradient(-10, -178, 6, -10, -178, 96); g.addColorStop(0, 'rgba(30,6,6,.5)'); g.addColorStop(1, 'rgba(30,6,6,0)'); c.save(); c.translate(0, -178 * 0.72); c.scale(1, 0.28); c.fillStyle = g; c.fillRect(-110, -280, 200, 200); c.restore(); }
    if (!only) { c.save(); c.translate(TAIL[0], TAIL[1]); c.rotate(sw * (1 + mood * 0.8)); c.translate(-TAIL[0], -TAIL[1]); c.drawImage(S.tail, X, Y, w, h); c.restore();
    c.save(); c.translate(0, -174); c.scale(1 + 0.006 * br, 1 + 0.018 * br); c.translate(0, 174); c.drawImage(S.body, X, Y, w, h); c.restore(); }
    const nod = still ? 0 : Math.sin(T * 0.45) * 0.02 + mood * Math.sin(T * 1.05) * 0.055; // なでられると、手にすり寄るように、ゆっくりかしげる
    c.translate(HEAD[0] - 3 * mood, HEAD[1] + 0.7 * br * -1 + 4 * mood + 22); c.rotate(nod - 0.09 * mood); c.translate(0, -22);
    if (!only) { const g = c.createRadialGradient(0, 26, 4, 0, 26, 40); g.addColorStop(0, 'rgba(96,66,70,.42)'); g.addColorStop(1, 'rgba(96,66,70,0)'); c.fillStyle = g; c.fillRect(-42, 14, 84, 40);
      c.save(); c.translate(-HEAD[0], -HEAD[1]); c.drawImage(S.head, X, Y, w, h); c.restore(); }
    c.scale(1.18, 1.18); c.translate(0, -1); if (!bare) face(c, T, mood, still); c.restore();
  }
  G.SnowCat = { build, draw, hit: (x, y) => ((x - 2) / 78) ** 2 + ((y + 205) / 42) ** 2 < 1 || ((x + 64) / 52) ** 2 + ((y + 254) / 46) ** 2 < 1 || (x > 40 && x < 104 && y > -200 && y < -96), mid: [-34, -226] };
})();
