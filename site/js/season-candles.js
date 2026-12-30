// 季節の絵「candles」。その日に、この1枚だけを読む（season.js）
import { stage, bake, TAU, shape, dot, sin, sqrt, clamp, abs, flame, makeAir, baked, drawAir, ease, stamp, rng, lerp, cos } from './season-kit.js';
import { dust, noise, mix } from './season-dust.js';

export default (E, d) => {
  // 並んだろうそくが、一本ずつ、ゆっくり灯る
  const { cx, cy, R, wide } = stage(E);
  if (!E.calm) E.T = 10.5; // 全部ともってから、金の粒が広がるまで見せる
  const n = 9, helper = 4; // 8日ぶんの灯りと、火を移すための1本（まん中。少し高く、はじめから灯っている）
  const step = (R * (wide ? 2.9 : 1.94)) / n;
  const w = Math.min(step * 0.27, R * 0.085);
  const H = R * 0.92;
  const base = cy + R * 0.68;
  const nz = noise(2514);
  const wax = [[[34, 62, 132], [138, 184, 246]], [[126, 96, 62], [250, 228, 186]], [[44, 104, 140], [164, 220, 244]], [[104, 118, 152], [236, 242, 252]]].map(([lo, hi], i) => bake(E, w * 5.4, H + w * 5, (B) => {
    const c = B.ctx, y0 = -H / 2, y1 = H / 2, p = new Path2D(), gold = (x, y, l) => { const n = nz(x / w * 9 + i, y / w * 14, 3); return mix([118 * l, 78 * l, 34 * l], [255 * l, 220 * l, 146 * l], clamp(0.15 + 0.85 * n + 0.2 * sin(x / w * 3 + i))); };
    // 受け皿：足、外の皿、くぼみ、ろうを受けるふち
    const foot = shape('M-.5 .3C-.4 .62 -.9 .84 -1.15 .92C-.7 1.12 .7 1.12 1.15 .92C.9 .84 .4 .62 .5 .3Z', w), dish = new Path2D(), well = new Path2D(), cup = shape('M-1.16 -.42C-1.1 .1 -.8 .28 0 .3C.8 .28 1.1 .1 1.16 -.42Q0 -.06 -1.16 -.42Z', w);
    dish.addPath(shape('M-2.1 -.02C-1.75 .62 1.75 .62 2.1 -.02C1.6 -.56 -1.6 -.56 -2.1 -.02Z', w)); well.ellipse(0, -w * 0.06, w * 1.62, w * 0.3, 0, 0, TAU);
    c.save(); c.translate(0, y1);
    dust(B, foot, [-w * 1.3, w * 0.2, w * 1.3, w * 1.15], (x, y) => gold(x, y, 0.5 + 0.4 * clamp(1 - abs(x / w + 0.3))), { soft: 0.4, step: 1.2, seed: 70 + i, glint: 1.6, spark: ['gold', 'cream'] });
    dust(B, dish, [-w * 2.3, -w * 0.6, w * 2.3, w * 0.65], (x, y) => gold(x, y, 0.62 + 0.5 * clamp(0.5 - x / w * 0.24) + 0.4 * Math.exp(-(((y / w - 0.3) / 0.1) ** 2))), { soft: 0.5, step: 1.2, seed: 74 + i, glint: 2, spark: ['gold', 'cream'] });
    dust(B, well, [-w * 1.8, -w * 0.45, w * 1.8, w * 0.35], (x, y) => gold(x, y, 0.36 + 0.42 * clamp(0.3 + y / w * 2) + 0.24 * clamp(-x / w)), { soft: 0.5, step: 1.2, seed: 78 + i, glint: 1 });
    c.restore();
    p.moveTo(-w, y0); p.ellipse(0, y0, w, w * 0.3, 0, Math.PI, TAU); p.lineTo(w, y1); p.ellipse(0, y1, w, w * 0.3, 0, 0, Math.PI); p.closePath();
    dust(B, p, [-w - 2, y0 - w * 0.4, w + 2, y1 + w * 0.4], (x, y) => { // ろう：細くねじれた筋。炎に近い上のほうは、光がすけて明るい
      const v = (y - y0) / H, u = clamp(x / w, -1, 1), th = Math.asin(u), tw = 0.5 + 0.5 * sin(th * 2.2 + v * 44), l = (0.34 + 0.62 * sqrt(1 - u * u * 0.96)) * (0.74 + 0.42 * tw) * (0.82 + 0.4 * nz(u * 3 + i * 5, v * 40, 3)) + 0.26 * Math.exp(-(((u + 0.4) / 0.2) ** 2)), k = mix(lo, hi, clamp(0.25 + 0.6 * l)), gl = Math.exp(-v * 7); return mix([k[0] * l, k[1] * l, k[2] * l], [255, 226, 168], gl * 0.72); }, { soft: 0.7, step: 1.3, seed: 82 + i, glint: 0.9 });
    c.save(); c.translate(0, y1 - w * 0.02); dust(B, cup, [-w * 1.25, -w * 0.5, w * 1.25, w * 0.4], (x, y) => gold(x, y, 0.5 + 0.6 * clamp(0.75 - abs(x / w + 0.4))), { soft: 0.4, step: 1.2, seed: 86 + i, glint: 2, spark: ['gold', 'cream'] }); c.restore();
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.strokeStyle = '#2a2020'; c.lineWidth = Math.max(1, w * 0.12); c.beginPath(); c.moveTo(0, y0); c.lineTo(0, y0 - w * 0.5); c.stroke();
  }));
  const fire = flame(E, w * 2.1, d);
  const motes = makeAir(150 * d, ['gold', 'cream', 'sky'], 2513);
  // 全部のろうそくがともったあと、炎のあたりから金の粉がふわっと舞い上がり、まわりへゆっくり広がる
  const g = rng(2517), gold = Array.from({ length: Math.round(300 * d) }, () => { const i = g() * (n - 1), an = -Math.PI / 2 + ((i / (n - 1)) * 2 - 1) * 1.05 + (g() - 0.5) * 1.5; return { i, an, far: R * (0.16 + 0.95 * g() ** 1.5), b: g() ** 1.4 * 1.6, z: g(), j: g() * TAU, c: ['gold', 'gold', 'amber', 'cream'][(g() * 4) | 0] }; });
  const all = 0.35 + (n - 2) * 0.6 + 1.0;
  return baked((t, a) => {
    const { ctx } = E;
    drawAir(E, motes, t, a * 0.9, -0.012);
    for (let i = 0; i < n; i++) {
      const x = cx + (i - (n - 1) / 2) * step;
      const on = E.calm || i === helper ? 1 : ease((t - 0.35 - (i > helper ? i - 1 : i) * 0.6) / 1.3);
      const f = 0.96 + 0.04 * sin(t * 1.05 + i * 1.7);
      const y = base - H / 2 - sin(((i + 0.5) / n) * Math.PI) * R * 0.1 - (i === helper ? R * 0.13 : 0);
      ctx.globalCompositeOperation = 'source-over';
      stamp(E, wax[i % 4], x, y, a);
      ctx.globalCompositeOperation = 'lighter';
      dot(E, 'orange', x, y - H / 2 - w * 1.4, w * 8, a * 0.22 * on * f);
      stamp(E, fire, x, y - H / 2 - w * 0.3, a * on, sin(t * 0.7 + i) * 0.04, 1, f * (0.45 + 0.55 * on));
    }
    ctx.globalCompositeOperation = 'lighter';
    const e0 = E.calm ? 2.4 : t - all; if (e0 <= 0) return;
    dot(E, 'gold', cx, base - H * 1.02, R * (wide ? 2.3 : 1.5) * (0.5 + 0.5 * ease(e0 / 2.6)), a * 0.16 * ease(e0 / 1.2)); // まわりが、ふわっと明るくなる
    for (const q of gold) {
      const e = e0 - q.b; if (e <= 0) continue; const k = 1 - Math.exp(-e * 0.85), x = cx + (q.i - (n - 1) / 2) * step + cos(q.an) * q.far * k * (wide ? 1.35 : 0.8) + sin(t * 0.7 + q.j) * R * 0.02, y = base - H - w - sin(((q.i + 0.5) / n) * Math.PI) * R * 0.1 + sin(q.an) * q.far * k * 0.72 + Math.max(0, e - 1.4) ** 2 * R * 0.012;
      const tw = 0.55 + 0.45 * sin(t * (1.1 + q.z) + q.j), al = a * ease(e / 0.5) * lerp(1, 0.55, clamp(e / 4)) * tw; dot(E, q.c, x, y, (1.1 + 2.1 * q.z ** 3) * E.k, al); if (q.z > 0.86) dot(E, 'gold', x, y, 7 * E.k, al * 0.3);
    }
  });
};
