// 季節の絵「kindness」。その日に、この1枚だけを読む（season.js）
import { rng, sqrt, clamp, TAU, tone, makeAir, drawAir, ease, lerp, cos, sin, abs, dot } from './season-kit.js';

export default (E, d) => {
  // 花びらが集まって、ひとつの花が開き、またほどける
  const r = rng(214);
  const wide = E.W > E.H;
  const R = Math.min(E.W, E.H) * (wide ? 0.25 : 0.3);
  const leaf = (u) => sqrt(clamp(1 - ((u - 0.62) / (u < 0.62 ? 0.63 : 0.38)) ** 2)); // 花びらの幅
  const petals = [];
  for (const [ring, n, len, col] of [[0, 8, 1, ['rose', 'rose', 'violet']], [1, 6, 0.66, ['pink', 'rose', 'pink']], [2, 5, 0.36, ['cream', 'gold', 'cream']]]) {
    for (let p = 0; p < n; p++) {
      const dots = [];
      for (let i = 0; i < [700, 420, 180][ring] * d; i++) {
        const u = (0.5 + i * 0.7548776662 + r() * 0.02) % 1;
        const e = ((0.5 + i * 0.5698402910 + r() * 0.05) % 1) * 2 - 1;
        if (r() > leaf(u) + 0.08) continue;
        dots.push({ u, e, sx: r() * 2 - 1, sy: r() * 2 - 1, j: r() * TAU, z: r(), c: col[(r() * col.length) | 0] });
      }
      petals.push({ ring, ang: ((p + ring * 0.35) / n) * TAU, len, wide: 0.19 + ring * 0.05, tone: tone(col, 1.3 + ring * 0.3), dots });
    }
  }
  const core = Array.from({ length: (260 * d) | 0 }, () => ({ u: sqrt(r()) * 0.13, an: r() * TAU, z: r(), c: r() < 0.7 ? 'gold' : 'cream' }));
  const air = makeAir(80 * d, ['pink', 'cream', 'rose'], 15);
  return (t, a) => {
    drawAir(E, air, t, a, 0.03);
    const open = ease(t / (E.T * 0.5));
    const out = ease((t - E.T * 0.74) / (E.T * 0.26));
    const { ctx } = E;
    const [cx, cy] = [E.W / 2, E.H * (wide ? 0.36 : 0.47)];
    const fill = ease((t / (E.T * 0.42) - 0.45) / 0.55) * (1 - ease(out * 1.7)); // 粒が集まってから、花びらの面が現れる
    for (const p of petals) {
      const o = lerp(0.35, 1, clamp(open * 1.25 - p.ring * 0.08));
      const an = p.ang + t * 0.05 + (1 - open) * 0.6;
      const [c, n] = [cos(an), sin(an)];
      const at = (u, e) => { const [l, w] = [u * p.len * R * o, e * leaf(u) * p.wide * p.len * R * o]; return [cx + c * l - n * w, cy + (n * l + c * w) * 0.96]; };
      if (fill > 0.01) {
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = a * fill * 0.94;
        ctx.fillStyle = p.tone;
        ctx.beginPath();
        for (let i = 0; i <= 28; i++) ctx.lineTo(...at(i / 28, 1));
        for (let i = 28; i >= 0; i--) ctx.lineTo(...at(i / 28, -1));
        ctx.fill();
        ctx.globalCompositeOperation = 'lighter';
      }
      for (const q of p.dots) {
        const g = ease((t / (E.T * 0.42) - q.z * 0.35) / 0.65);
        const [fx, fy] = at(q.u, q.e);
        const x = lerp(cx + q.sx * E.W * 0.6, fx, g) + out * (q.sx * 90 + 60) + cos(t + q.j) * 0.6;
        const y = lerp(cy + q.sy * E.H * 0.6, fy, g) + out * (q.sy * 60 - 40);
        const vein = abs(q.e) < 0.07 ? 0.2 : 0;
        dot(E, q.c, x, y, (1 + q.z * 1.4) * E.k, a * (0.1 + 0.95 * q.u ** 2.4 + 0.55 * abs(q.e) ** 5 + vein * 1.4 + 0.16 * cos(q.e * 14) * q.u) * (0.3 + 0.7 * g) * (1 - out * 0.85));
      }
    }
    for (const q of core) dot(E, q.c, cx + cos(q.an + t * 0.05) * q.u * R, cy + sin(q.an + t * 0.05) * q.u * R, (0.9 + q.z * 1.4) * E.k, a * 0.7 * open * (1 - out));
  };
};
