// 季節の絵「matariki」。その日に、この1枚だけを読む（season.js）
import { stage, rng, starField, bake, sin, cos, dot, TAU, grain, clamp, glints, baked, stamp, ease } from './season-kit.js';

export default (E, d) => {
  // 冬の夜明け前、地平の近くにのぼる星の集まり
  const { cx, cy, R, wide } = stage(E);
  const r = rng(625);
  const stars = starField(E, d, 626, 0.85);
  const half = wide ? 2.1 : 1.02;
  const mist = bake(E, R * 3, R * 2, (B) => { B.ctx.globalCompositeOperation = 'lighter'; for (let n = 0; n < 15000 * d; n++) { const g = () => (r() + r() + r() - 1.5) / 1.5, x = g(), y = g() * 0.62 + x * -0.22, z = r(), w = 0.55 + 0.45 * sin(x * 9 + y * 7) * cos(y * 11 - x * 4); dot(B, z < 0.5 ? 'blue' : z < 0.78 ? 'violet' : z < 0.95 ? 'sky' : 'white', x * R * 1.35, y * R * 0.95, (0.6 + z ** 6 * 1.3) * B.k, 0.4 * w * z * z + 0.03); } });
  const flare = bake(E, 120, 120, (B) => { const c = B.ctx; for (const [q, s] of [[58, 0.34], [24, 0.55], [9, 1]]) { const g = c.createRadialGradient(0, 0, 0, 0, 0, q); g.addColorStop(0, `rgba(235,244,255,${s})`); g.addColorStop(0.35, `rgba(170,205,255,${s * 0.32})`); g.addColorStop(1, 'rgba(120,160,255,0)'); c.fillStyle = g; c.fillRect(-60, -60, 120, 120); } c.globalCompositeOperation = 'lighter'; for (let n = 0; n < 900; n++) { const an = r() * TAU, q = r() ** 2 * 50; dot(B, 'white', cos(an) * q, sin(an) * q, 0.45, 0.28 * (1 - q / 50)); } });
  // 九つの星。明るさと並びは、実際のすばる（プレアデス）に近づけた
  const nine = [[0.02, 0.0, 1.25], [0.52, 0.03, 0.95], [0.53, -0.11, 0.62], [-0.33, 0.17, 0.92], [-0.42, -0.17, 0.9], [-0.27, -0.34, 0.82], [-0.56, -0.06, 0.76], [-0.5, -0.37, 0.7], [-0.17, -0.31, 0.5]];
  const land = bake(E, half * R * 2, R * 0.6, (B) => {
    const c = B.ctx, X = half * R;
    for (const [k, amp, s, bg, col] of [[0, 0.17, 2.1, '#0d1730', 'blue'], [0.07, 0.1, 3.3, '#060c1a', 'ink']]) {
      const f = (u) => -R * 0.02 + k * R - R * amp * (0.5 + 0.3 * sin(u * s + k * 20) + 0.2 * sin(u * s * 2.7 + 1)) * (1 - u ** 6);
      const p = new Path2D(); p.moveTo(-X, R * 0.12); for (let n = 0; n <= 120; n++) { const u = n / 60 - 1; p.lineTo(u * X, f(u)); } p.lineTo(X, R * 0.12); p.closePath();
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.fillStyle = bg; c.fill(p);
      grain(B, p, [-X, -R * 0.3, X, R * 0.12], 0.7 * d, (x, y, z) => { const e = clamp(1 - (y - f(x / X)) / (R * 0.05)); return [e > 0.5 ? 'sky' : col, 0.38 + z * 0.3, (0.05 + 0.07 * z + 0.4 * e * e) * clamp(1.4 - y / R * 10)]; });
    }
    B.all((c) => { c.globalCompositeOperation = 'destination-in'; const g = c.createLinearGradient(-X, 0, X, 0); for (const [o, q] of [[0, 0], [0.2, 1], [0.8, 1], [1, 0]]) g.addColorStop(o, `rgba(0,0,0,${q})`); c.fillStyle = g; c.fillRect(-X - 2, -R, X * 2 + 4, R * 2); const g2 = c.createLinearGradient(0, R * 0.02, 0, R * 0.12); g2.addColorStop(0, '#000'); g2.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g2; c.fillRect(-X - 2, -R, X * 2 + 4, R * 2); });
  });
  const sea = glints(E, half * R, R * 0.34, 627, ['sky', 'blue', 'white'], 5200 * d, false);
  const hy = cy + R * 0.62;
  return baked((t, a) => {
    const { ctx } = E;
    stars(t, a);
    const up = -t * R * 0.008;
    ctx.globalCompositeOperation = 'lighter';
    dot(E, 'orange', cx, hy, R * 1.2, a * 0.1);
    dot(E, 'blue', cx, cy - R * 0.2, R * 1.5, a * 0.13);
    stamp(E, mist, cx, cy - R * 0.22 + up, a * 0.95, 0.1 + t * 0.004);
    nine.forEach(([x, y, k], i) => { const on = E.calm ? 1 : ease((t - 0.2 - i * 0.24) / 1.8); stamp(E, flare, cx + x * R * 1.12, cy - R * 0.18 + y * R * 1.1 + up, a * on * (0.93 + 0.07 * sin(t * 0.8 + i * 1.7)), 0, k * R * 0.0052 * (0.7 + 0.3 * on)); });
    ctx.globalCompositeOperation = 'source-over';
    stamp(E, land, cx, hy, a);
    sea(t, a * 0.8, cx, hy + R * 0.12);
  });
};
