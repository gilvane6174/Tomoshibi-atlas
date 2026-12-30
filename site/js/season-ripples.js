// 季節の絵「ripples」：青い光の輪が、しずかに広がって、重なる。その日に、この1枚だけを読む（season.js）
import { stage, rng, dot, sin, cos, ease, clamp, TAU, starField, makeAir, drawAir } from './season-kit.js';

export default (E, d) => {
  const { cx, cy, R, wide } = stage(E);
  if (!E.calm) E.T = 9;
  const r = rng(923), stars = starField(E, d, 924, 0.45), air = makeAir(90 * d, ['blue', 'sky', 'white'], 925), X = R * (wide ? 2.2 : 1.1);
  const from = (wide ? [[-1.1, 0.06, 0, 'sky'], [0.95, -0.12, 0.9, 'blue'], [0.02, 0.34, 1.9, 'blue']] : [[-0.42, 0.0, 0, 'sky'], [0.46, -0.2, 0.9, 'blue'], [0.04, 0.36, 1.9, 'blue']]).map(([x, y, b, c]) => ({ x: x * R, y: y * R, b, c }));
  const N = Math.round(520 * d), pt = Array.from({ length: N }, (_, i) => ({ a: i * 2.39996323, o: (r() + r() - 1), z: r(), j: r() * TAU })), RING = 5;
  return (t, a) => {
    stars(t, a * 0.7); drawAir(E, air, t, a * 0.6, -0.012);
    E.ctx.globalCompositeOperation = 'lighter';
    for (const s of from) {
      const x0 = cx + s.x, y0 = cy + s.y, on = ease((t - s.b * 0.6 + 0.4) / 1.4);
      dot(E, s.c, x0, y0, R * 0.42, a * on * 0.3); dot(E, 'white', x0, y0, R * 0.05, a * on * (0.8 + 0.2 * sin(t * 1.1 + s.b))); dot(E, s.c, x0, y0, R * 0.13, a * on * 0.8);
      for (let k = 0; k < RING; k++) {
        const e = (t + 3 - s.b - k * 1.55) / 7.2; if (e <= 0 || e >= 1) continue;
        const q = R * 1.7 * (1 - (1 - e) ** 1.5), al = a * ease(e * 6) * (1 - e) ** 1.25, m = Math.min(N, Math.round(N * clamp(0.3 + e)));
        for (let i = 0; i < m; i++) { const p = pt[i], w = R * (0.012 + 0.05 * e) * p.o, x = s.x + cos(p.a) * (q + w), y = s.y + sin(p.a) * (q + w) * 0.62, edge = clamp((1 - Math.abs(x / X)) * 4) * clamp((R * 1.15 - Math.abs(y)) / (R * 0.4)); if (edge > 0) dot(E, p.z < 0.55 ? s.c : p.z < 0.85 ? 'blue' : 'white', cx + x, cy + y, (0.8 + 1.5 * p.z * p.z) * E.k, al * edge * (0.34 + 0.66 * p.z) * (0.9 + 0.1 * sin(t + p.j))); }
      }
    }
  };
};
