// 季節の絵「harvest」。その日に、この1枚だけを読む（season.js）
import { stage, rng, bake, dot, sin, shape, grain, clamp, abs, TAU, makeAir, baked, drawAir, stamp, sqrt, cos } from './season-kit.js';
import { dust, mix } from './season-dust.js';

export default (E, d) => {
  // 実った穂の束が、風にゆれる
  const { cx, cy, R, wide } = stage(E);
  const r = rng(1016);
  const L = R * 1.62;
  const ears = [0, 1, 2].map((v) => bake(E, R * 0.7, L * 1.08, (B) => { // 茎の根もとは下の端。穂先は、実の重みで少しかたむく
    const c = B.ctx, y0 = L / 2, bend = (u) => (v === 1 ? 0.05 : 0.11) * R * u ** 3.2;
    c.globalCompositeOperation = 'lighter';
    for (let n = 0; n < 1100; n++) { const u = n / 1100; dot(B, u < 0.5 ? 'green' : n % 3 ? 'gold' : 'amber', bend(u) + sin(n * 2.4) * 0.9, y0 - u * L * 0.97, 0.5, 0.5); }
    for (let m = 0; m < 26; m++) {
      const u = 0.6 + (m / 26) * 0.37, s = m % 2 ? 1 : -1, w = R * 0.034, len = R * (0.092 - 0.03 * (m / 26));
      c.save(); c.translate(bend(u) + s * w * 0.7, y0 - u * L * 0.97); c.rotate(s * 0.42 + (v === 1 ? 0.04 : 0.1));
      const p = shape('M0 .1C.62 -.1 .55 -.72 0 -1C-.55 -.72 -.62 -.1 0 .1Z', 1); const k = new Path2D(); k.addPath(p, { a: w * 0.9, d: len });
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.fillStyle = ['#8a5c1e', '#a3702a', '#7d4e1c'][v]; c.fill(k);
      grain(B, k, [-w, -len, w, len * 0.1], 2.6 * d, (x, y, z) => [z < 0.5 ? 'gold' : z < 0.8 ? 'amber' : 'cream', 0.36 + z * 0.3, 0.16 + 0.4 * z * clamp(0.8 - x / w) + 0.4 * clamp(1 - abs(x / w) * 6)]);
      c.globalCompositeOperation = 'lighter';
      if (v !== 2) for (let n = 0; n < 60; n++) { const q = n / 60; dot(B, 'cream', s * q * q * w * 0.8, -len - q * R * 0.17, 0.42, 0.42 * (1 - q)); } // のぎ
      c.restore();
    }
  }, true));
  const blade = bake(E, R * 0.3, L * 0.8, (B) => { const p = new Path2D(); p.addPath(shape('M-.5 1C-.4 .2 -.2 -.6 .9 -1C.3 -.4 .4 .3 .4 1Z', 1), { a: R * 0.05, d: L * 0.36 }); B.ctx.fillStyle = '#24482c'; B.ctx.fill(p); grain(B, p, [-R * 0.05, -L * 0.36, R * 0.05, L * 0.36], 1.4 * d, (x, y, z) => [z < 0.7 ? 'green' : 'gold', 0.36 + z * 0.3, 0.14 + 0.36 * z]); }, true);
  const n = wide ? 23 : 15;
  const stalks = Array.from({ length: n }, (_, i) => { const u = (i / (n - 1)) * 2 - 1; return { u, an: u * (wide ? 0.98 : 0.56), k: (1 - u * u * 0.16) * (0.86 + r() * 0.16), v: (i * 2) % 3, j: r() * TAU, o: r() }; }).sort((p, q) => p.o - q.o);
  const knot = cy + R * 0.58, kw = wide ? 1.12 : 0.92; // 縄でしばる所
  // 結び目の下：切りそろえた茎。縄でしばられているので、ここはゆれない
  const hold = R * 0.14, foot = bake(E, R * 0.9, R * 0.62, (B) => { const f = rng(1019); for (const back of [true, false]) for (let i = 0; i < (back ? 26 : 22); i++) { const u = (i + 0.5 + (f() - 0.5) * 0.7) / (back ? 26 : 22) * 2 - 1, a = -u * hold * 0.86, b = -u * R * 0.3 + (f() - 0.5) * R * 0.02, h = R * (0.27 + 0.03 * f() - 0.05 * u * u), w = R * 0.0085, p = new Path2D(), y0 = -R * 0.03; p.moveTo(a - w, y0); p.quadraticCurveTo(a - w + (b - a) * 0.25, h * 0.4, b - w, h); p.lineTo(b + w, h); p.quadraticCurveTo(a + w + (b - a) * 0.25, h * 0.4, a + w, y0); p.closePath(); const g = f(), k = back ? 0.5 : 1; dust(B, p, [Math.min(a, b) - w * 2, y0, Math.max(a, b) + w * 2, h + 1], (x, y) => { const v = clamp((y - y0) / (h - y0)), l = k * (0.55 + 0.5 * g) * (0.8 + 0.4 * v); return mix([62 * l, 116 * l, 74 * l], [196 * l, 176 * l, 96 * l], 0.1 + 0.8 * v * g); }, { soft: 0.4, step: 2, glint: 0.8, seed: 30 + i, spark: ['gold', 'cream'] }); } });
  // わらの縄：束に二重に巻き、手前でひと結び。二本よりの筋を、縄の向きにそって流す
  const band = bake(E, R * 0.6, R * 0.56, (B) => {
    const q = hold * 1.06, th = R * 0.034, ropeAlong = (P, seed, n = 90) => { // P(t) は縄の道すじ
      const p = new Path2D(), L0 = [], L1 = []; let len = 0; const S = []; for (let i = 0; i <= n; i++) { const [x, y, k = 1] = P(i / n), [x2, y2] = P(Math.min(1, i / n + 0.01)), [x1, y1] = P(Math.max(0, i / n - 0.01)), d0 = Math.hypot(x2 - x1, y2 - y1) || 1, nx = -(y2 - y1) / d0, ny = (x2 - x1) / d0; if (i) len += Math.hypot(x - S[i - 1][0], y - S[i - 1][1]); S.push([x, y, nx, ny, len, k]); const bump = th * k * (1 + 0.12 * abs(sin(len / th * 1.5))); L0.push([x + nx * bump, y + ny * bump]); L1.unshift([x - nx * bump, y - ny * bump]); }
      [...L0, ...L1].forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); const X = S.map((a) => a[0]), Y = S.map((a) => a[1]);
      dust(B, p, [Math.min(...X) - th * 1.4, Math.min(...Y) - th * 1.4, Math.max(...X) + th * 1.4, Math.max(...Y) + th * 1.4], (x, y) => { let b = S[0], m = 1e9; for (const a of S) { const e = (a[0] - x) ** 2 + (a[1] - y) ** 2; if (e < m) { m = e; b = a; } } const v = ((x - b[0]) * b[2] + (y - b[1]) * b[3]) / (th * b[5]), u = b[4] / th, tw = abs(sin(u * 1.5 + v * 1.15)) ** 0.7, l = (0.16 + 1.0 * tw) * (1.1 - 0.85 * v * v); return mix([120 * l, 74 * l, 34 * l], [255 * l, 232 * l, 176 * l], tw); }, { soft: 0.4, step: 0.9, glint: 0.7, gap: 0.8, grit: 0.5, fill: 0.85, seed, spark: ['gold', 'cream'] });
    };
    const wrap = (y, tilt) => (t) => { const u = t * 2 - 1; return [u * q, y + tilt * u + th * 1.5 * (1 - u * u), 0.72 + 0.28 * sqrt(1 - u * u * 0.98)]; };
    ropeAlong(wrap(-th * 1.15, th * 0.2), 41); ropeAlong(wrap(th * 0.95, -th * 0.15), 42);
    // 垂れた端（結び目の下から）→ 結び目
    ropeAlong((t) => [-th * 0.6 - th * 3.6 * t ** 1.3, th * 1.6 + th * 5.4 * t - th * 0.8 * t * t, 0.72 - 0.16 * t], 44, 60); ropeAlong((t) => [th * 0.7 + th * 2.4 * sin(t * 1.5), th * 1.6 + th * 4.4 * t, 0.72 - 0.16 * t], 45, 60);
    ropeAlong((t) => [th * (1.25 * cos(3.6 - t * 4.4)), th * (0.5 + 1.7 * sin(3.6 - t * 4.4)), 0.7], 46, 60); ropeAlong((t) => [th * (-1.3 + 2.6 * t), th * (1.7 - 2.1 * t + 0.6 * sin(t * 3.14)), 0.8], 47, 40);
  });
  const motes = makeAir(190 * d, ['gold', 'amber', 'cream'], 1017);
  return baked((t, a) => {
    const { ctx } = E;
    ctx.globalCompositeOperation = 'lighter';
    dot(E, 'orange', cx, cy - R * 0.1, R * 1.7, a * 0.18);
    drawAir(E, motes, t, a * 0.95, -0.012);
    ctx.globalCompositeOperation = 'source-over';
    stamp(E, foot, cx, knot, a, 0, kw, 1);
    for (const q of stalks) {
      const w = sin(t * 0.75 - q.u * 1.6 + q.j * 0.15) * 0.028; // 風は、左から右へ通りすぎる。縄の所を軸に、上だけがゆれる
      const x = cx + q.u * hold * 0.8 * kw;
      if (q.o < 0.5) stamp(E, blade, x, knot + R * 0.04, a * 0.9, q.an * 1.12 + w, q.u < 0 ? -1 : 1, q.k * 0.92, 0, L * 0.36);
      stamp(E, ears[q.v], x, knot + R * 0.04, a, q.an + w, (q.u < 0 ? -q.k : q.k) * 0.9, q.k * 0.9, 0, L * 0.5);
    }
    stamp(E, band, cx, knot, a, 0, kw, kw);
  });
};
