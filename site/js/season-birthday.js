// 季節の絵「birthday」：サイトを公開した日。年の数だけ、灯りがともる。その日に、この1枚だけを読む（season.js）
import { stage, dot, sin, clamp, ease, starField, bake, grain, stamp, baked, shape, flame, glints, makeAir, drawAir } from './season-kit.js';

export default (E, d) => {
  const { cx, cy, R, wide } = stage(E);
  const n = clamp((E.date?.getFullYear?.() ?? 2027) - 2026, 1, 60), stars = starField(E, d, 1025, 0.7), air = makeAir(90 * d, ['gold', 'cream', 'orange'], 1026), hy = cy + R * 0.36;
  if (!E.calm) E.T = 9;
  // 並べ方：1つならまん中に大きく。ふえたら、手前から奥へ、段をかさねる
  const rows = []; { let left = n, w = Math.min(n, wide ? 7 : 4); while (left > 0) { const k = Math.min(w, left); rows.push(k); left -= k; w += 1; } }
  const S0 = R * (n === 1 ? 0.62 : n < 4 ? 0.44 : n < 9 ? 0.34 : 0.27), put = [];
  rows.forEach((k, j) => { const z = 0.86 ** j, gap = Math.min(S0 * 1.45, (wide ? 3.6 : 1.72) * R / Math.max(1, k)) * (0.6 + 0.4 * z); for (let i = 0; i < k; i++) put.push({ x: (i - (k - 1) / 2) * gap, y: S0 * 0.62 - j * R * 0.13 * z, z, j }); });
  put.sort((a, b) => a.y - b.y); put.forEach((q, i) => { q.b = n === 1 ? 0.7 : 0.4 + (i / n) * Math.min(3.6, n * 0.5); });
  // 灯り：小さな素焼きの皿の火
  const dish = bake(E, S0 * 1.3, S0 * 0.7, (B) => { const p = shape('M-.5 -.1C-.46 .16 -.22 .24 0 .24C.22 .24 .46 .16 .5 -.1C.3 -.02 -.3 -.02 -.5 -.1Z', S0), lip = shape('M-.5 -.1C-.3 -.2 .3 -.2 .5 -.1C.3 -.02 -.3 -.02 -.5 -.1Z', S0); B.ctx.fillStyle = '#7a4226'; B.ctx.fill(p); grain(B, p, [-S0 * 0.5, -S0 * 0.11, S0 * 0.5, S0 * 0.25], 2.6 * d, (x, y, z) => [z < 0.5 ? 'amber' : z < 0.8 ? 'orange' : 'gold', 0, (0.2 + 0.5 * z) * clamp(1.1 - Math.abs(x) / S0 * 1.1)], 0.12); B.ctx.globalCompositeOperation = 'source-over'; B.ctx.globalAlpha = 1; B.ctx.fillStyle = '#b8702e'; B.ctx.fill(lip); grain(B, lip, [-S0 * 0.5, -S0 * 0.2, S0 * 0.5, 0], 3 * d, (x, y, z) => [z < 0.5 ? 'gold' : 'cream', 0, (0.25 + 0.5 * z) * clamp(1.1 - Math.abs(x) / S0 * 1.4)], 0.05); });
  const fire = flame(E, S0 * 0.34, d), sea = glints(E, R * (wide ? 1.9 : 1), R * 0.62, 1027, ['gold', 'orange', 'cream'], 6500 * d, true);
  return baked((t, a) => {
    const { ctx } = E, all = put.reduce((v, q) => v + ease((t - q.b) / 1.4), 0) / n;
    stars(t, a); ctx.globalCompositeOperation = 'lighter'; dot(E, 'orange', cx, hy - S0 * 0.2, R * 1.9, a * all * 0.3); dot(E, 'gold', cx, hy - S0 * 0.2, R * 0.9, a * all * 0.26); sea(t, a * all * 0.85, cx, hy + R * 0.12);
    for (const q of put) { const on = ease((t - q.b) / 1.4), x = cx + q.x, y = hy - R * 0.1 + q.y, b = 0.95 + 0.05 * sin(t * 1.2 + q.x); ctx.globalCompositeOperation = 'source-over'; stamp(E, dish, x, y, a * (0.35 + 0.65 * on), 0, q.z); if (on <= 0) continue; ctx.globalCompositeOperation = 'lighter'; stamp(E, fire, x, y - S0 * 0.09 * q.z, a * on * b, sin(t * 0.9 + q.x) * 0.035, q.z * on, q.z * on * (0.97 + 0.03 * sin(t * 1.5 + q.x))); dot(E, 'gold', x, y - S0 * 0.34 * q.z, S0 * 0.95 * q.z, a * on * 0.38 * b); }
    drawAir(E, air, t, a * all * 0.8, -0.02);
  });
};
