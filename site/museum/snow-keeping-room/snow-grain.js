// 雪の保管部屋：部屋の絵を、こまかな光の粒に変えて見せる層。
// いま見えている絵を一度だけ読み取り、色と明るさをもとに粒を四枚の層へ分けて焼く。
// 四枚をゆっくり代わるがわる息をするように重ね、うすくにじませた一枚を下に敷く（点滅はしない）。
(function () {
  'use strict';
  const D = document, G = window, TAU = Math.PI * 2;
  const mk = (w, h) => { const o = D.createElement('canvas'); o.width = Math.max(4, Math.round(w)); o.height = Math.max(4, Math.round(h)); return o; };
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), ss = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const INK = ['255,236,196', '255,206,128', '255,168,112', '255,196,206', '206,206,255', '255,250,238'];
  const TEX = [];
  function dot(i) { // やわらかな光の玉（色ちがいで六つ）
    if (TEX[i]) return TEX[i];
    const o = mk(48, 48), c = o.getContext('2d'), g = c.createRadialGradient(24, 24, 0, 24, 24, 24);
    g.addColorStop(0, 'rgba(255,255,250,1)'); g.addColorStop(0.14, `rgba(${INK[i]},.95)`); g.addColorStop(0.36, `rgba(${INK[i]},.26)`); g.addColorStop(1, `rgba(${INK[i]},0)`);
    c.fillStyle = g; c.fillRect(0, 0, 48, 48); TEX[i] = o; return o;
  }
  function put(c, i, x, y, r, a) { if (a < 0.012) return; c.globalAlpha = a > 1 ? 1 : a; c.drawImage(dot(i), x - r, y - r, r * 2, r * 2); }
  // src：粒にする絵（透けた所には置かない）。px：画面の1画素が、この絵の何画素か
  // まばらに散らした粒を四枚に分ける。一粒ごとに明るさと色の濃さを変え、ときどき大きな粒と、にじむ光をまぜる。
  // 近くでは一粒ずつ、離れると、きらめく絵に見える。色あいは保ったまま明るくする
  function grains(lay, D0, w, h, px, seed, X0, Y0) {
    let sd = seed >>> 0; const rnd = () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; }, W0 = D0.width, H0 = D0.height, P = D0.data, big = px >= 1.45;
    lay.forEach((o) => {
      const c = o.getContext('2d'), id = c.createImageData(W0, H0), Q = id.data, glow = [], n = Math.round(W0 * H0 * (big ? 0.075 : 0.13));
      const set = (x, y, R0, G0, B0, a) => { if (x < 0 || y < 0 || x >= W0 || y >= H0) return; const e = (y * W0 + x) * 4; if (Q[e + 3] > a) return; Q[e] = R0; Q[e + 1] = G0; Q[e + 2] = B0; Q[e + 3] = a; };
      for (let i = 0; i < n; i++) {
        let x = rnd() * W0 | 0, y = rnd() * H0 | 0; const e = (y * W0 + x) * 4, al = P[e + 3]; if (al < 60) continue;
        const l = (P[e] * 0.35 + P[e + 1] * 0.5 + P[e + 2] * 0.15) / 255, v = rnd(), z = rnd(), g = 1.45 + 1.15 * rnd();
        let R0 = P[e] * g + 30, G0 = P[e + 1] * g + 20, B0 = P[e + 2] * g + 13; const m = Math.max(R0, G0, B0); if (m > 252) { const t = 252 / m; R0 *= t; G0 *= t; B0 *= t; }
        const a = Math.min(1, 0.26 + 1.1 * l) * (0.4 + 0.6 * v) * (1 - 0.42 * ss(0.5, 0.95, l)) * al;
        if (rnd() < 0.03) { const an = rnd() * TAU, d = 20 * px * Math.pow(rnd(), 2); x = Math.round(x + Math.cos(an) * d); y = Math.round(y + Math.sin(an) * d); } // ふちから、少しだけこぼれる
        set(x, y, R0, G0, B0, a); if (big || z > 0.985) { const f = z > 0.985 ? 1 : 0.62; set(x + 1, y, R0, G0, B0, a * f); set(x, y + 1, R0, G0, B0, a * f); set(x + 1, y + 1, R0, G0, B0, a * f * 0.8); }
        if (z > 0.9945 && l > 0.05) glow.push([x, y, 0.3 + 0.6 * l, v, z]);
      }
      c.putImageData(id, X0, Y0); c.save(); c.beginPath(); c.rect(X0, Y0, W0, H0); c.clip(); c.globalCompositeOperation = 'lighter'; const st = Math.max(1, Math.ceil(glow.length / 2600));
      for (let i = 0; i < glow.length; i += st) { const [x, y, q, v] = glow[i]; put(c, i % 4 === 1 ? 5 : i % 7 === 3 ? 2 : 0, X0 + x, Y0 + y, (v > 0.93 ? 7.5 : 3.2 + 1.6 * v) * px, q); }
      c.restore();
    });
  }
  function bake(src, px) {
    const w = src.width, h = src.height, lay = [0, 1, 2, 3].map(() => mk(w, h)); grains(lay, src.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h), w, h, px, 90210, 0, 0);
    const m = mk(w / 6, h / 6), mc = m.getContext('2d'); mc.imageSmoothingEnabled = true; mc.imageSmoothingQuality = 'high'; mc.drawImage(src, 0, 0, m.width, m.height); return { lay, blur: m };
  }
  // 一部だけ描き直す（本を動かしたとき）
  function patch(z, src, px, x, y, w, h) {
    x = Math.max(0, Math.floor(x)); y = Math.max(0, Math.floor(y)); w = Math.min(src.width - x, Math.ceil(w)); h = Math.min(src.height - y, Math.ceil(h)); if (w < 2 || h < 2) return;
    grains(z.lay, src.getContext('2d', { willReadFrequently: true }).getImageData(x, y, w, h), w, h, px, 90210 + x * 7 + y * 13, x, y);
  }
  // box の所へ重ねる。lv：0〜1、amp：粒のただよう幅
  function draw(c, z, box, lv, T, amp, gain) {
    const [X, Y, w, h] = box, a0 = lv * (gain || 1);
    c.imageSmoothingEnabled = true; c.globalAlpha = Math.min(1, 0.1 * a0); c.drawImage(z.blur, X, Y, w, h);
    for (let j = 0; j < 4; j++) { const p = j * TAU / 4; c.globalAlpha = Math.min(1, a0 * (0.68 + 0.3 * Math.sin(T * 0.62 + p))); c.drawImage(z.lay[j], X + Math.sin(T * 0.31 + p) * amp, Y + Math.cos(T * 0.27 + p * 1.3) * amp, w, h); }
    c.globalAlpha = 1;
  }
  // 粒ごとに決まった値（0〜1）。並びがそろって、かたまって見えないように
  const H = new Float32Array(4096); { let sd = 7; for (let i = 0; i < 4096; i++) { sd = (sd * 1664525 + 1013904223) >>> 0; H[i] = sd / 4294967296; } }
  const hash = (i, k) => H[(i * 5 + k * 811) & 4095];
  G.SnowGrain = { hash, bake, patch, draw, put, mk, ss };
})();
