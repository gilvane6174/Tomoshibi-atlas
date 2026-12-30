// 季節の絵「midsummer」。その日に、この1枚だけを読む（season.js）
import { stage, rng, bake, TAU, grain, hypot, clamp, sin, dot, cos, ease, glints, sqrt, baked, stamp } from './season-kit.js';

export default (E, d) => {
  // 水平線の上の太陽。光の輪が、ゆっくり広がる
  const { cx, cy, R, wide } = stage(E);
  const r = rng(621);
  const D = R * 0.46;
  const hy = cy + R * 0.28;
  const sun = bake(E, D * 2.1, D * 2.1, (B) => {
    const p = new Path2D(); p.arc(0, 0, D, 0, TAU);
    const g = B.ctx.createRadialGradient(0, 0, 0, 0, 0, D);
    g.addColorStop(0, '#fff2c4'); g.addColorStop(0.6, '#ffc05c'); g.addColorStop(1, '#e0743a');
    B.ctx.fillStyle = g; B.ctx.fill(p);
    grain(B, p, [-D, -D, D, D], 0.5 * d, (x, y, z) => { const q = hypot(x, y) / D; return [z < 0.5 ? 'cream' : z < 0.8 ? 'gold' : 'orange', 0.4 + z * 0.4, 0.1 + 0.26 * z + 0.2 * clamp(sin(q * 34 + Math.atan2(y, x) * 3) * 1.4 - 0.5)]; }, 0.22);
  });
  const half = wide ? 2.1 : 1.02;
  const rays = bake(E, R * 3.2, R * 3.2, (B) => { // 放射の粒：外へ行くほど細かく薄い
    B.ctx.globalCompositeOperation = 'lighter';
    for (let n = 0; n < 7000 * d; n++) { const m = (r() * 48) | 0, q = 0.52 + r() ** 1.5 * (m % 2 ? 0.62 : 0.95), an = (m / 48) * TAU + (r() - 0.5) * 0.045 * (m % 2 ? 1 : 1.7), z = r(); dot(B, z < 0.5 ? 'gold' : z < 0.8 ? 'cream' : 'orange', cos(an) * q * R, sin(an) * q * R, (0.7 + z ** 3 * 1.2) * B.k, (0.16 + 0.5 * z * z) * ease((1.5 - q) * 1.4)); }
  });
  const sea = glints(E, half * R, R * 0.62, 622, ['gold', 'orange', 'cream'], 9000 * d, true);
  const herb = bake(E, R * 0.5, R * 0.9, (B) => {
    B.ctx.globalCompositeOperation = 'lighter';
    const H = R * 0.8;
    for (let n = 0; n < 260; n++) { const u = n / 260; dot(B, 'green', u * u * R * 0.05, H / 2 - u * H * 0.86, 0.6, 0.5); }
    for (const [u, m] of [[0.3, 1], [0.42, -1], [0.55, 1], [0.66, -1]]) for (let n = 0; n < 130; n++) { const q = n / 130; dot(B, n % 3 ? 'green' : 'teal', u * u * R * 0.05 + m * q * R * 0.12 * sin(q * 2.2 + 0.4), H / 2 - u * H * 0.86 - q * R * 0.1 + (r() - 0.5) * 4 * sin(Math.PI * q), 0.5, 0.5); }
    const [hx, h2] = [R * 0.05, H / 2 - H * 0.88];
    for (let m = 0; m < 18; m++) { const an = (m / 18) * TAU; for (let n = 0; n < 60; n++) { const q = n / 60; dot(B, 'white', hx + cos(an) * R * (0.028 + q * 0.062) + (r() - 0.5) * 3 * sin(Math.PI * q), h2 + sin(an) * R * (0.028 + q * 0.062) * 0.8 + (r() - 0.5) * 2, 0.5, 0.42); } }
    for (let n = 0; n < 260; n++) { const q = sqrt(n / 260) * R * 0.032, an = n * 2.4; dot(B, n % 3 ? 'gold' : 'orange', hx + cos(an) * q, h2 + sin(an) * q * 0.8, 0.55, 0.7); }
  });
  const field = Array.from({ length: wide ? 16 : 10 }, (_, i) => { const s = i % 2 ? 1 : -1, u = r(); return { x: s * (half * (0.5 + 0.48 * u)), k: 0.55 + r() * 0.5, j: r() * TAU, s }; });
  return baked((t, a) => {
    const { ctx } = E;
    const y = hy - D * 0.42 + t * R * 0.006;
    ctx.globalCompositeOperation = 'lighter';
    dot(E, 'orange', cx, y, R * 1.7, a * 0.24);
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, E.W, hy); ctx.clip();
    stamp(E, rays, cx, y, a * (0.8 + 0.1 * sin(t * 0.5)), t * 0.018);
    stamp(E, rays, cx, y, a * 0.4, -t * 0.014, 1.12);
    ctx.globalCompositeOperation = 'source-over';
    stamp(E, sun, cx, y, a);
    ctx.restore();
    sea(t, a, cx, hy);
    ctx.globalCompositeOperation = 'lighter';
    for (const q of field) stamp(E, herb, cx + q.x * R, hy + R * 0.7, a * 0.85, sin(t * 0.5 + q.j) * 0.045 + q.s * 0.05, q.k * q.s * -1, q.k, 0, R * 0.4);
  });
};
