// 季節の絵「teacups」：湯気の立つ、湯のみがふたつ。その日に、この1枚だけを読む（season.js）
import { stage, rng, dot, sin, cos, clamp, ease, TAU, bake, stamp, baked, makeAir, drawAir, shape, melt, sqrt } from './season-kit.js';
import { dust, noise, mix } from './season-dust.js';

export default (E, d) => {
  const { cx, cy, R, wide } = stage(E);
  const r = rng(1111), S = R * (wide ? 0.95 : 0.8), X = R * (wide ? 1.9 : 1.04), T0 = R * 0.34;
  const nz = noise(1113), spots = [[-0.36, 0.13], [0.36, 0.2]];
  const table = bake(E, X * 2.04, R * 1.2, (B) => { // 木の天板。年輪の筋と、湯のみのまわりのあたたかい明るさ
    const p = new Path2D(); p.ellipse(0, 0, X * 0.97, R * 0.43, 0, 0, TAU);
    dust(B, p, [-X, -R * 0.47, X, R * 0.47], (x, y) => { const q = Math.hypot(x / X, y / (R * 0.44)), g = y / R * 9 + nz(x / R * 1.3, y / R * 3, 3) * 5, ring = 0.5 + 0.5 * sin(g * 5.2 + nz(x / R * 5, y / R * 40, 3) * 2.4), fine = nz(x / R * 3, y / R * 90, 3), warm = clamp(1.05 - Math.hypot(x / R / 1.15, (y / R + 0.04) / 0.42)); let l = (0.34 + 0.34 * ring + 0.42 * fine) * clamp(1.32 - q * 0.95) * (0.62 + 0.75 * warm); for (const [a, b] of spots) l *= 1 - 0.5 * clamp(1.15 - Math.hypot((x - a * S + S * 0.05) / (S * 0.42), (y - b * S + R * 0.06) / (S * 0.13))); return mix([150 * l, 88 * l, 50 * l], [255 * l, 186 * l, 112 * l], warm * 0.75 + ring * 0.12); }, { soft: 3, step: 1.8, seed: 21, glint: 0.9, spark: ['gold', 'cream', 'orange'] });
    melt(B, X, R * 0.6, 0.12);
  });
  const mat = bake(E, S * 1.5, S * 0.5, (B) => { const p = new Path2D(); p.ellipse(0, 0, S * 0.35, S * 0.1, 0, 0, TAU); dust(B, p, [-S * 0.4, -S * 0.14, S * 0.4, S * 0.14], (x, y) => { const q = Math.hypot(x / S / 0.35, y / S / 0.1), l = 0.55 + 0.45 * sin(q * 26) * 0.5 + 0.3 * nz(x / S * 30, y / S * 60, 2) - 0.25 * clamp(1 - q * 1.6); return [222 * l, 176 * l, 112 * l]; }, { soft: 1.6, step: 1.4, seed: 22, glint: 1.2, spark: ['cream', 'gold'] }); });
  // 湯のみ：同じ形で、色ちがい。手に持った丸みと、にじんだ釉薬
  const cup = ({ lo, hi, glaze, seed }) => bake(E, S * 0.9, S * 0.98, (B) => {
    const c = B.ctx, body = shape('M-.235 -.3C-.255 -.04 -.24 .17 -.16 .262C-.12 .3 .12 .3 .16 .262C.24 .17 .255 -.04 .235 -.3C.2 -.24 -.2 -.24 -.235 -.3Z', S), rimIn = new Path2D(), tea = new Path2D(); rimIn.ellipse(0, -S * 0.3, S * 0.235, S * 0.062, 0, 0, TAU); tea.ellipse(0, -S * 0.287, S * 0.2, S * 0.044, 0, 0, TAU);
    const back = new Path2D(); back.addPath(body); back.addPath(rimIn);
    dust(B, back, [-S * 0.28, -S * 0.38, S * 0.28, S * 0.32], (x, y) => { // 左上のやわらかい光。釉薬は、ふちから下へ、にじんで流れる
      const u = x / (S * 0.245), v = (y / S + 0.3) / 0.58, n = clamp(1 - u * u), drip = clamp((0.34 + 0.2 * nz(u * 3.2 + seed, 4, 2) + 0.07 * sin(u * 11 + seed) - v) * 9), sp = nz(x / S * 46, y / S * 46, 3), line = 0.93 + 0.12 * sin(v * 60 + nz(u * 2, v * 9, 2) * 3), hl = Math.exp(-(((u + 0.42) / 0.16) ** 2)) * clamp(1.1 - v) * 0.75, l = (0.3 + 0.78 * sqrt(n)) * (1.02 - 0.32 * v) * line * (0.78 + 0.44 * sp) * (1 - 0.2 * clamp(u)), k = mix(mix(lo, hi, 0.35 + 0.5 * sp), glaze, drip * 0.85); return mix([k[0] * l, k[1] * l, k[2] * l], [255, 248, 234], hl); }, { soft: 0.9, step: 1.3, seed, glint: 0.7 });
    dust(B, rimIn, [-S * 0.25, -S * 0.38, S * 0.25, -S * 0.22], (x, y) => { const l = 0.5 + 0.5 * clamp((y / S + 0.36) * 9); return [glaze[0] * l, glaze[1] * l, glaze[2] * l]; }, { soft: 0.5, step: 1.3, seed: seed + 1, glint: 0.5 });
    dust(B, tea, [-S * 0.22, -S * 0.35, S * 0.22, -S * 0.23], (x, y) => { const l = 0.72 + 0.5 * nz(x / S * 14, y / S * 40, 2) + 0.5 * clamp(1 - Math.hypot((x / S + 0.08) / 0.09, (y / S + 0.295) / 0.018)); return [150 * l, 168 * l, 74 * l]; }, { soft: 0.6, step: 1.3, seed: seed + 2, glint: 0.8, spark: ['cream', 'gold'] });
    c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 900; i++) { const a = r() * TAU, k = 1 + (r() - 0.5) * 0.035; dot(B, 'cream', cos(a) * S * 0.229 * k, -S * 0.3 + sin(a) * S * 0.058 * k, 0.7, 0.18 + 0.32 * r() * (0.6 + 0.4 * sin(a - 0.6))); }
  });
  const cups = [cup({ lo: [44, 82, 132], hi: [120, 170, 214], glaze: [206, 226, 236], seed: 31 }), cup({ lo: [138, 72, 52], hi: [214, 136, 104], glaze: [250, 214, 190], seed: 41 })], at = spots;
  const steam = at.map((_, k) => Array.from({ length: Math.round(230 * d) }, () => ({ u: r(), o: r() * 2 - 1, z: r(), j: r() * TAU, k }))), air = makeAir(100 * d, ['gold', 'amber', 'cream'], 1112);
  return baked((t, a) => {
    const { ctx } = E;
    ctx.globalCompositeOperation = 'lighter'; dot(E, 'orange', cx, cy - R * 0.1, R * 1.7, a * 0.2); dot(E, 'gold', cx, cy, R * 0.9, a * 0.16);
    ctx.globalCompositeOperation = 'source-over'; stamp(E, table, cx, cy + T0, a);
    at.forEach(([x, y], i) => { const px = cx + x * S, py = cy + T0 - R * 0.06 + y * S; ctx.globalCompositeOperation = 'source-over'; stamp(E, mat, px, py, a); stamp(E, cups[i], px, py - S * 0.27, a); });
    ctx.globalCompositeOperation = 'lighter';
    steam.forEach((list, i) => { const [x, y] = at[i], px = cx + x * S, py = cy + T0 - R * 0.06 + y * S - S * 0.56; for (const q of list) { const u = (q.u + t * 0.075 * (0.7 + 0.5 * q.z)) % 1, w = S * (0.05 + 0.13 * u), sx = sin(u * 5.2 - t * 0.55 + i * 2 + q.o * 0.5) * S * 0.07 * u + (i ? -1 : 1) * u * u * S * 0.13; dot(E, q.z < 0.7 ? 'white' : 'cream', px + sx + q.o * w, py - u * S * 0.86, (1.6 + 4.4 * u) * E.k, a * 0.15 * ease(u * 6) * (1 - u) ** 1.3 * (0.6 + 0.6 * q.z)); } }); // ふたつの湯気は、上でゆっくり近づく
    drawAir(E, air, t, a * 0.7, -0.01);
  });
};
