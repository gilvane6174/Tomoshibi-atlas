// 季節の絵「braille」：光の粒が、点字の形に集まる。その日に、この1枚だけを読む（season.js）
// 書いてあるのは、かなの点字で「ともしび」（と・も・し・濁る印・ひ）。点の番号は、左の列が上から1・2・3、右の列が4・5・6
import { stage, rng, dot, sin, cos, lerp, ease, sqrt, TAU, starField, makeAir, drawAir, bake, stamp } from './season-kit.js';

const CELLS = [[2, 3, 4, 5], [2, 3, 4, 5, 6], [1, 2, 5, 6], [5], [1, 2, 3, 6]];
export default (E, d) => {
  const { cx, cy, R, wide } = stage(E);
  const r = rng(104), gap = R * (wide ? 0.24 : 0.142), step = gap * 2.55, stars = starField(E, d, 105, 0.5), air = makeAir(80 * d, ['gold', 'cream', 'violet'], 106);
  const spot = [], faint = [];
  CELLS.forEach((c, i) => { for (let n = 1; n <= 6; n++) { const x = (i - 2) * step + (n > 3 ? gap / 2 : -gap / 2), y = (((n - 1) % 3) - 1) * gap; (c.includes(n) ? spot : faint).push([x, y, i]); } });
  const s = gap * 0.36;
  // 紙のふくらみのような、まるい点
  const bump = bake(E, s * 5, s * 5, (B) => {
    const q = rng(107); B.ctx.globalCompositeOperation = 'lighter'; dot(B, 'amber', 0, 0, s * 2.3, 0.4);
    for (let i = 0; i < 900 * d; i++) { const a = q() * TAU, k = sqrt(q()), z = q(), x = cos(a) * k, y = sin(a) * k, l = 0.3 + 0.7 * (0.5 - 0.35 * x - 0.55 * y); dot(B, z < 0.5 ? 'gold' : z < 0.85 ? 'cream' : 'orange', x * s, y * s, 0.6 + 0.6 * z * z, (0.2 + 0.6 * z) * l); }
  });
  const motes = Array.from({ length: Math.round(2400 * d) }, (_, i) => { const q = spot[i % spot.length], a = r() * TAU, k = sqrt(r()) * s; return { x: q[0] + cos(a) * k, y: q[1] + sin(a) * k, ox: (r() - 0.5) * R * (wide ? 4 : 2), oy: (r() - 0.5) * R * 2.2, b: 0.2 + q[2] * 0.32 + r() * 0.9, z: r(), j: r() * TAU, c: r() < 0.6 ? 'gold' : r() < 0.7 ? 'cream' : 'orange' }; });
  return (t, a) => {
    const { ctx } = E;
    stars(t, a * 0.8); drawAir(E, air, t, a * 0.7, -0.01);
    ctx.globalCompositeOperation = 'lighter';
    for (const [x, y, i] of faint) dot(E, 'ink', cx + x, cy + y, s * 0.5, a * 0.5 * ease((t - 0.6 - i * 0.3) / 1.6)); // 点のない所も、うっすら
    for (const q of motes) { const u = ease((t - q.b) / 2.1), al = E.calm ? 0 : (1 - ease((t - q.b - 1.7) / 1.2)); if (al <= 0) continue; const w = (1 - u) * R * 0.12; dot(E, q.c, cx + lerp(q.ox, q.x, u) + sin(t * 0.7 + q.j) * w, cy + lerp(q.oy, q.y, u) + cos(t * 0.6 + q.j) * w, (0.9 + q.z * 1.3) * E.k, a * (0.2 + 0.6 * q.z) * ease(t / 0.8) * al); }
    spot.forEach(([x, y, i], n) => stamp(E, bump, cx + x, cy + y, a * (E.calm ? 1 : ease((t - 1.5 - i * 0.34) / 1.5)) * (0.94 + 0.06 * sin(t * 1.1 + n * 1.7)))); // 左から順に、浮きあがる
  };
};
