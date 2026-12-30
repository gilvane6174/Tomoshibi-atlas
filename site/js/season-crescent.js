// 季節の絵「crescent」。その日に、この1枚だけを読む（season.js）
import { stage, starField, bake, shape, rng, grain, hypot, clamp, lerp, ease, abs, baked, dot, stamp, sin, cos } from './season-kit.js';

export default (E, d) => {
  // 細い月と星。上からさがる灯りが、ゆっくり揺れる
  const { cx, cy, R, wide } = stage(E);
  const M = R * 0.56;
  const stars = starField(E, d, 310, 1);
  const moon = bake(E, M * 2.2, M * 2.2, (B) => {
    const p = shape('M.5 -.866A1 1 0 1 0 .866 .5A.88 .88 0 1 1 .5 -.866Z', M);
    const g = B.ctx.createLinearGradient(-M, -M * 0.4, M * 0.5, M);
    g.addColorStop(0, '#f6e6b6'); g.addColorStop(1, '#a88a4c');
    B.ctx.fillStyle = g; B.ctx.fill(p);
    const r = rng(311), pits = Array.from({ length: 16 }, () => [r() * 1.6 - 1, r() * 1.8 - 0.9, 0.05 + r() * 0.13]);
    grain(B, p, [-M, -M, M, M], 0.75 * d, (x, y, z) => { let s = 0; for (const [u, v, w] of pits) { const q = hypot(x / M - u, y / M - v) / w; if (q < 1.15) s += q > 0.8 ? 0.22 : -0.12; } return [z > 0.55 ? 'cream' : z > 0.2 ? 'gold' : 'white', 0.36 + z * 0.4, clamp(0.16 + 0.32 * z + s + 0.3 * clamp(hypot(x, y) / M - 0.86) * 6)]; }, 0.42);
  });
  const S = R * 0.27;
  const prof = [[0, -0.98], [0.1, -0.86], [0.2, -0.7], [0.46, -0.46], [0.54, 0], [0.34, 0.5], [0.16, 0.68], [0.07, 0.8], [0, 1]];
  const wAt = (v) => { for (let i = 0; i < prof.length - 1; i++) if (v <= prof[i + 1][1]) return lerp(prof[i][0], prof[i + 1][0], ease((v - prof[i][1]) / (prof[i + 1][1] - prof[i][1]))); return 0; };
  const lamp = bake(E, S * 1.4, S * 2.2, (B) => {
    const p = new Path2D();
    for (let n = 0; n <= 80; n++) { const v = lerp(-0.98, 1, n / 80); p.lineTo(wAt(v) * S, v * S); }
    for (let n = 80; n >= 0; n--) { const v = lerp(-0.98, 1, n / 80); p.lineTo(-wAt(v) * S, v * S); }
    const g = B.ctx.createRadialGradient(0, 0, 0, 0, 0, S * 0.9);
    for (const [o, q] of [[0, '#fff0c0'], [0.3, '#f5b050'], [0.7, '#97501f'], [1, '#4a2616']]) g.addColorStop(o, q);
    B.ctx.fillStyle = g; B.ctx.fill(p);
    grain(B, p, [-S * 0.55, -S, S * 0.55, S], 1 * d, (x, y, z) => { // 透かし彫り：斜めの格子と、たての骨
      const v = y / S, u = Math.asin(clamp(x / S / (wAt(v) || 1), -1, 1)) / Math.PI;
      const net = Math.max(clamp(1 - abs((((u * 8 + v * 5) % 1) + 1) % 1 - 0.5) * 9), clamp(1 - abs((((u * 8 - v * 5) % 1) + 1) % 1 - 0.5) * 9));
      const band = Math.max(...[-0.7, -0.46, 0.5, 0.68].map((m) => clamp(1 - abs(v - m) * 40)));
      return [band > 0.2 ? 'gold' : net > 0.3 ? 'cream' : 'orange', 0.36 + z * 0.3, 0.1 + 0.16 * z + 0.5 * net * (abs(v) < 0.66 ? 1 : 0.4) + 0.6 * band];
    }, 0.36);
  });
  const lamps = (wide ? [[-1.02, -0.02, 1], [-1.52, -0.46, 0.76], [-1.98, 0.22, 0.84], [1.0, 0.08, 1], [1.5, -0.42, 0.76], [1.98, 0.26, 0.84]] : [[-0.86, -0.36, 0.72], [0.86, -0.22, 0.76], [-0.68, 0.44, 0.7], [0.7, 0.56, 0.74]]).map(([x, y, k], i) => ({ x, y, k, j: i * 1.9 }));
  return baked((t, a) => {
    const { ctx } = E;
    stars(t, a);
    ctx.globalCompositeOperation = 'lighter';
    dot(E, 'gold', cx - M * 0.5, cy - R * 0.12, M * 2.6, a * 0.11);
    ctx.globalCompositeOperation = 'source-over';
    stamp(E, moon, cx, cy - R * 0.12, a, -0.12);
    for (const g of lamps) {
      const top = cy - R * 1.6;
      const len = cy + g.y * R - top;
      const an = sin(t * 0.55 + g.j) * 0.028;
      const [x, y] = [cx + g.x * R - sin(an) * len, top + cos(an) * len];
      ctx.globalCompositeOperation = 'lighter';
      for (let n = 0; n < 60; n++) { const u = n / 60, l = lerp(Math.max(0, len - R * 0.95), len - S * 0.96 * g.k, u); dot(E, n % 3 ? 'gold' : 'cream', cx + g.x * R - sin(an) * l, top + cos(an) * l, (0.8 + (n * 0.618 % 1) * 0.5) * E.k, a * 0.6 * ease(u * 1.6)); }
      ctx.globalCompositeOperation = 'lighter';
      dot(E, 'orange', x, y, S * 2.5 * g.k, a * 0.26 * (0.95 + 0.05 * sin(t * 0.8 + g.j)));
      ctx.globalCompositeOperation = 'source-over';
      stamp(E, lamp, x, y, a, an, g.k);
      ctx.globalCompositeOperation = 'lighter';
      dot(E, 'cream', x, y, S * 0.5 * g.k, a * 0.5);
      ctx.globalCompositeOperation = 'source-over';
    }
  });
};
