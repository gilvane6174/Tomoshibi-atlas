// 季節の絵「perseids」：ペルセウス座流星群のころ。湖のほとりで、細い光の糸が、ゆっくり降りてくる。その日に、この1枚だけを読む（season.js）
import { stage, rng, dot, sin, cos, lerp, clamp, ease, abs, TAU, starField, bake, stamp, baked, melt } from './season-kit.js';
import { dust, spray, noise, mix, ramp, range, ridge } from './season-dust.js';

export default (E, d) => {
  const { cx, cy, R, wide } = stage(E);
  if (!E.calm) E.T = 10.5;
  const r = rng(812), nz = noise(814), X = R * (wide ? 2.2 : 1.06), G = R * 0.42, stars = starField(E, d, 813, 0.7);
  // 空：藍から、すみれ、地平のうすい桃色へ。天の川も、細かい粒だけで
  const SKY = [[0, [14, 20, 52]], [0.42, [34, 42, 98]], [0.72, [82, 74, 138]], [0.9, [150, 112, 152]], [1, [206, 154, 158]]];
  const sky = bake(E, X * 2.04, R * 2.5, (B) => {
    const p = new Path2D(); p.rect(-X, -R * 1.22, X * 2, R * 1.22 + G);
    dust(B, p, [-X, -R * 1.22, X, G], (x, y) => { const v = (y + R * 1.22) / (R * 1.22 + G), c = ramp(SKY, clamp(v + (nz(x / R * 1.6, y / R * 3, 3) - 0.5) * 0.12)), l = 0.8 + 0.3 * nz(x / R * 3, y / R * 3, 3); return [c[0] * l, c[1] * l, c[2] * l]; }, { soft: 0, step: 4, seed: 101, fill: 0.62, gap: 0.8, grit: 0.7, glint: 0.12, spark: ['white', 'sky'] });
    spray(B, [-X, -R * 1.22, X, G], Math.round(90000 * (0.45 + 0.55 * d)), () => { // 天の川
      const u = r() * 2.3 - 1.15, g = (r() + r() + r() + r() - 2) / 2, x = u * X * 0.6 + g * R * 0.62, y = -u * R * 0.92 + g * R * 0.4 - R * 0.36, n = nz(x / R * 5, y / R * 5, 4), rift = Math.exp(-(((g - 0.12 * sin(u * 4 + 1)) / 0.12) ** 2)); if (y > G - R * 0.1 || r() < rift * 0.72 * n * 1.6 || r() > (n - 0.26) * 3.4) return null;
      const z = r(), c = z < 0.45 ? [186, 196, 255] : z < 0.75 ? [240, 214, 246] : [255, 236, 206], big = r() > 0.992; return [x, y, c[0], c[1], c[2], (big ? 0.95 : 0.12 + 0.5 * z * z) * (1 - abs(g) * 0.9) * clamp((G - y) / (R * 0.5)), big ? 2 : 1]; });
    melt(B, X, R * 1.25, 0.2, 0.2, 0);
  });
  // 遠い山なみと、星あかりをうつす湖
  const land = bake(E, X * 2.04, R * 1.8, (B) => {
    const lake = new Path2D(); lake.rect(-X, 0, X * 2, R * 0.62);
    dust(B, lake, [-X, 0, X, R * 0.62], (x, y) => { const v = y / (R * 0.62), wv = nz(x / R * 2.2, y / R * 46, 3), c = ramp(SKY, clamp(1 - v * 0.95 + (wv - 0.5) * 0.24)), l = (0.42 + 0.5 * wv) * (1 - v * 0.42); return [c[0] * l, c[1] * l, c[2] * l]; }, { soft: 0, step: 2.4, seed: 102, glint: 0.9, spark: ['white', 'sky', 'pink'] });
    for (const [y0, amp, wd, sd, hi, lo, fog] of [[0.02, 0.4, 1.2, 111, [118, 106, 168], [54, 52, 112], [168, 126, 162]], [0.03, 0.22, 2, 133, [70, 74, 134], [28, 32, 78], [96, 84, 134]]]) { const t = ridge(sd, R, amp, wd); range(B, X, R * 0.035, (x) => R * y0 + t(x) - R * 0.02, { hi, lo, fog, seed: sd, S: R, deep: 0.3, glint: 0.4 }); }
    // 手前の岸と、小さな木立
    const shore = new Path2D(), top = (x) => R * (0.5 - 0.17 * abs(x / X) ** 1.6 * (x < 0 ? 1.25 : 0.8) + 0.03 * (nz(x / R * 3 + 5, 2, 3) - 0.5)); shore.moveTo(-X, R * 0.9); for (let i = 0; i <= 120; i++) { const x = lerp(-X, X, i / 120); shore.lineTo(x, top(x)); } shore.lineTo(X, R * 0.9); shore.closePath();
    dust(B, shore, [-X, 0, X, R * 0.9], (x, y) => { const n = nz(x / R * 9, y / R * 24, 4), l = 0.4 + 0.9 * n, v = clamp((y - top(x)) / (R * 0.1)); return mix([84 * l, 96 * l, 142 * l], [20 * l, 28 * l, 58 * l], v); }, { soft: 1.6, step: 2.2, seed: 103, glint: 0.8, spark: ['sky', 'white'] });
    const trees = Array.from({ length: wide ? 26 : 15 }, () => { const s = r() < 0.6 ? -1 : 1, x = s * X * (0.98 - 0.52 * r() ** 0.8); return [x, top(x) + R * 0.02, R * (0.16 + 0.24 * r())]; }).sort((a, b) => a[2] - b[2]), per = Math.round(5200 * (0.5 + 0.5 * d));
    spray(B, [-X, -R * 0.4, X, R * 0.7], trees.length * per, (i) => { const [x, y, h] = trees[(i / per) | 0], v = r() ** 0.72, tier = 0.62 + 0.38 * (1 - ((v * 7) % 1)), u = (r() + r() - 1) * tier * v * 0.27, z = r(), l = 0.4 + 0.8 * clamp(0.5 + u * 2.4) * z, c = mix([9, 14, 34], [66, 78, 132], l * l * 0.8); return [x + u * h, y - h * (1 - v) - (r() < 0.5 ? abs(u) * -h * 0.25 : 0), c[0], c[1], c[2], 0.9, 1]; });
    melt(B, X, R * 0.9, 0.18, 0, 0.3);
  });
  // 流れ星：頭の光らない、細い糸。右上のほうから、やわらかな弧で降りて、金の粉になってほどける
  const col = [['gold', 'cream'], ['sky', 'white'], ['pink', 'cream'], ['gold', 'white'], ['teal', 'sky'], ['cream', 'gold'], ['violet', 'pink']];
  const go = [[0.5, -1.02, 2.5, 0.92, 0.5], [0.02, -0.92, 2.36, 0.8, 1.9], [0.78, -0.72, 2.56, 0.72, 3.2], [-0.24, -0.98, 2.3, 0.7, 4.3], [0.36, -0.66, 2.46, 0.66, 5.5], [0.66, -1.08, 2.5, 0.9, 6.6], [-0.04, -0.72, 2.4, 0.6, 7.6]].map(([x, y, an, l, b], i) => ({ x: x * X * 0.9, y: y * R, an, l: l * R * (wide ? 1.15 : 0.95), b, c: col[i], life: 2.2, p: Array.from({ length: 150 }, () => [r(), r() * 2 - 1, r(), r() * TAU]) }));
  const at = (m, u) => { const an = m.an - 0.16 * u; return [m.x + cos(an) * m.l * u, m.y + sin(an) * m.l * u]; };
  const water = Array.from({ length: Math.round(170 * d) }, () => ({ x: r() * 2 - 1, v: r(), j: r() * TAU, z: r() }));
  return baked((t, a) => {
    const { ctx } = E; stars(t, a * 0.6); ctx.globalCompositeOperation = 'source-over'; stamp(E, sky, cx, cy, a);
    ctx.globalCompositeOperation = 'lighter';
    for (const m of go) {
      const e = (E.calm ? 2.6 + m.b * 0.12 : t) - m.b * (E.calm ? 0 : 1); if (e < 0 || e > 6) continue;
      const u = ease(e / m.life), fade = ease(1 - (e - m.life * 0.62) / 1.7);
      if (fade > 0) for (let i = 0; i < 90; i++) { const g = i / 89, q = u - (1 - g) * 0.8 * (0.25 + 0.75 * u); if (q < 0) continue; const [x, y] = at(m, q); dot(E, i % 3 ? m.c[0] : m.c[1], cx + x, cy + y, (0.75 + 0.75 * g) * E.k, a * fade * 0.6 * ease(g * 1.25) * ease((1 - g) * 5 + 0.25)); }
      const [hx, hy] = at(m, u); dot(E, m.c[0], cx + hx, cy + hy, 9 * E.k, a * fade * 0.2); // ほのかな、にじみだけ
      for (const [g, w, z, j] of m.p) { const o = e - g * m.life * 0.9; if (o < 0 || g > u + 0.02) continue; const [x, y] = at(m, g), f = ease(o / 0.5) * Math.exp(-o * (0.42 + 0.5 * z)) * (0.6 + 0.4 * sin(t * 2 + j)); dot(E, z < 0.6 ? m.c[0] : m.c[1], cx + x + w * R * 0.03 * (0.4 + o) + sin(o * 0.9 + j) * R * 0.012, cy + y + o * o * R * 0.006 + o * R * 0.018, (0.7 + 0.9 * z) * E.k, a * f * 0.62); }
    }
    ctx.globalCompositeOperation = 'source-over'; stamp(E, land, cx, cy + G, a);
    ctx.globalCompositeOperation = 'lighter';
    for (const q of water) dot(E, q.z < 0.5 ? 'sky' : q.z < 0.8 ? 'cream' : 'pink', cx + q.x * X * 0.8 + sin(t * 0.5 + q.j) * 3, cy + G + R * (0.05 + 0.34 * q.v), (0.7 + 0.8 * q.z) * E.k, a * (0.5 + 0.5 * sin(t * 0.9 + q.j)) * 0.6 * (1 - abs(q.x) ** 3));
  });
};
