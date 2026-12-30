// 季節の絵「solstice」。その日に、この1枚だけを読む（season.js）
import { stage, bake, shape, grain, hypot, clamp, cos, abs, TAU, dot, sin, flame, makeAir, baked, drawAir, stamp } from './season-kit.js';

export default (E, d) => {
  // 長い夜の、ガラスの器に入った小さな灯り。雪が静かに降る
  const { cx, cy, R, wide } = stage(E);
  const S = R * (wide ? 0.36 : 0.3);
  const glass = bake(E, S * 2.2, S * 2.4, (B) => {
    const c = B.ctx;
    const p = shape('M-.62 -.82C-.86 -.4 -.9 .3 -.62 .78Q0 1 .62 .78C.9 .3 .86 -.4 .62 -.82Q0 -.68 -.62 -.82Z', S);
    const g = c.createRadialGradient(0, S * 0.16, 0, 0, S * 0.1, S);
    for (const [o, q] of [[0, '#ffd894'], [0.25, '#e58f3e'], [0.62, '#7c3a26'], [1, '#2a1a34']]) g.addColorStop(o, q);
    c.fillStyle = g; c.fill(p);
    grain(B, p, [-S * 0.9, -S * 0.85, S * 0.9, S], 0.75 * d, (x, y, z) => { const q = hypot(x, y - S * 0.16) / S, star = clamp(cos(Math.atan2(y - S * 0.16, x) * 6) * 1.4 - q) * clamp(q * 3); return [z < 0.4 ? 'cream' : q < 0.55 ? 'gold' : z < 0.8 ? 'orange' : 'violet', 0.36 + z * 0.36, 0.13 + 0.3 * z * (1.1 - q) + 0.35 * star + 0.4 * clamp(abs(x) / S - 0.72) * 4]; }, 0.34);
    const wax = shape('M-.26 .2L.26 .2L.26 .74L-.26 .74Z', S);
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = 0.5; c.fillStyle = '#ffe9c4'; c.fill(wax);
    grain(B, wax, [-S * 0.26, S * 0.2, S * 0.26, S * 0.74], 1 * d, (x, y, z) => ['cream', 0.4 + z * 0.3, 0.3 * (1 - (y / S - 0.2))], 0.12);
    c.globalCompositeOperation = 'lighter';
    for (let n = 0; n < 420; n++) { const an = (n / 420) * TAU; dot(B, 'cream', cos(an) * S * 0.63, -S * 0.77 + sin(an) * S * 0.1, 0.55, 0.45); }
  });
  const fire = flame(E, S * 0.55, d);
  const place = wide ? [[-1.5, -0.12, 0.62], [1.5, -0.12, 0.62], [-0.78, 0.02, 0.84], [0.78, 0.02, 0.84], [0, 0.26, 1.2]] : [[-0.56, -0.44, 0.58], [0.56, -0.44, 0.58], [-0.54, 0.2, 0.8], [0.54, 0.2, 0.8], [0, 0.5, 1.02], [0, -0.14, 0.7]];
  const snow = makeAir(420 * d, ['white', 'sky', 'cream'], 1222);
  return baked((t, a) => {
    drawAir(E, snow, t, a, 0.026);
    place.forEach(([x, y, k], i) => {
      const [X, Y] = [cx + x * R, cy + y * R];
      const f = 0.96 + 0.04 * sin(t * 1.1 + i * 1.7);
      E.ctx.globalCompositeOperation = 'lighter';
      dot(E, 'orange', X, Y, S * k * 2.6, a * 0.24 * f);
      E.ctx.globalCompositeOperation = 'source-over';
      stamp(E, glass, X, Y, a * (0.6 + 0.4 * clamp(k)), 0, k);
      E.ctx.globalCompositeOperation = 'lighter';
      stamp(E, fire, X, Y + S * 0.18 * k, a, sin(t * 0.7 + i) * 0.04, k, k * f);
      for (let n = 0; n < 24; n++) dot(E, 'gold', X + sin(n * 2.4 + t * 0.3) * S * 0.5 * k * (1 - n / 30), Y + S * k * (0.98 + n * 0.018), 0.8 * E.k, a * 0.3 * (1 - n / 24));
    });
  });
};
