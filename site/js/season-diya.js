// 季節の絵「diya」。その日に、この1枚だけを読む（season.js）
import { stage, rng, bake, TAU, sin, dot, abs, cos, shape, grain, clamp, flame, baked, ease, stamp } from './season-kit.js';

export default (E, d) => {
  // 色の砂の花もようと、素焼きの小さな灯り。内側から順に灯る
  const { cx, cy, R, wide } = stage(E);
  const [rx, ry] = [R * (wide ? 1.5 : 0.98), R * 0.92];
  const r = rng(1029);
  const sand = bake(E, rx * 2.1, ry * 2.1, (B) => {
    B.ctx.globalCompositeOperation = 'lighter';
    const cols = ['rose', 'orange', 'gold', 'violet', 'teal', 'pink'];
    for (const [n, r0, len, w, c, off] of [[8, 0.08, 0.2, 0.075, 0, 0], [16, 0.27, 0.16, 0.05, 1, 0.5], [16, 0.44, 0.17, 0.062, 3, 0], [32, 0.62, 0.12, 0.032, 4, 0.5], [32, 0.76, 0.12, 0.04, 2, 0], [48, 0.9, 0.07, 0.02, 5, 0.5]]) for (let m = 0; m < n; m++) {
      const an = ((m + off) / n) * TAU;
      for (let i = 0; i < 9000 * d * len * w * 9; i++) { const u = r(), e = r() * 2 - 1, s = sin(Math.PI * u ** 0.8), v = e * s, q = r0 + u * len, z = r(); dot(B, abs(e) > 0.82 ? 'cream' : cols[(c + (abs(e) < 0.34 ? 2 : 0)) % 6], (cos(an) * q - sin(an) * v * w) * rx, (sin(an) * q + cos(an) * v * w) * ry, (0.7 + z ** 3 * 0.8) * B.k, 0.2 + 0.55 * z * z); }
    }
    for (const q of [0.255, 0.43, 0.61, 0.75, 0.885]) for (let n = 0; n < 900 * q; n++) { const an = (n / (900 * q)) * TAU; dot(B, 'cream', cos(an) * q * rx, sin(an) * q * ry, 0.5, 0.4); }
  });
  const S = R * 0.085;
  const lamp = bake(E, S * 2.6, S * 2.2, (B) => {
    const c = B.ctx, p = shape('M-1 -.12Q-.7 .74 0 .74Q.7 .74 1 -.12Q0 .2 -1 -.12Z', S);
    const g = c.createLinearGradient(0, -S * 0.2, 0, S * 0.8);
    g.addColorStop(0, '#d47a40'); g.addColorStop(1, '#4e2418');
    c.fillStyle = g; c.fill(p);
    c.fillStyle = '#8a4522'; c.beginPath(); c.ellipse(0, -S * 0.12, S, S * 0.27, 0, 0, TAU); c.fill();
    grain(B, p, [-S, -S * 0.2, S, S * 0.75], 2 * d, (x, y, z) => [z < 0.5 ? 'orange' : 'gold', 0.36 + z * 0.3, 0.14 + 0.36 * z + 0.4 * clamp(1 - abs(y / S - 0.34) * 14)]);
    c.globalCompositeOperation = 'lighter';
    for (let n = 0; n < 120; n++) { const an = (n / 120) * TAU; dot(B, 'gold', cos(an) * S, -S * 0.12 + sin(an) * S * 0.27, 0.5, 0.55); }
  });
  const fire = flame(E, S * 1.2, d);
  const lamps = [[0, 0, 0.3, 1.25]];
  for (const [n, q, at] of [[8, 0.35, 0.9], [16, 0.685, 1.7]]) for (let m = 0; m < n; m++) { const an = ((m + 0.5) / n) * TAU; lamps.push([cos(an) * q, sin(an) * q, at + (m / n) * 1.2, 1]); }
  lamps.sort((p, q) => p[1] - q[1]);
  return baked((t, a) => {
    const { ctx } = E;
    const lit = E.calm ? 1 : ease(t / 3.2);
    ctx.globalCompositeOperation = 'lighter';
    dot(E, 'orange', cx, cy, R * 1.5, a * 0.13 * lit);
    stamp(E, sand, cx, cy, a * (0.45 + 0.55 * lit));
    for (const [lx, ly, at, k] of lamps) {
      const on = E.calm ? 1 : ease((t - at) / 1.1);
      const [x, y] = [cx + lx * rx, cy + ly * ry];
      ctx.globalCompositeOperation = 'source-over';
      stamp(E, lamp, x, y, a, 0, k);
      ctx.globalCompositeOperation = 'lighter';
      const f = 0.96 + 0.04 * sin(t * 1.2 + at * 7);
      dot(E, 'orange', x, y - S * 0.6, S * 3.2 * k, a * 0.26 * on * f);
      stamp(E, fire, x, y - S * 0.1 * k, a * on, sin(t * 0.8 + at * 5) * 0.04, k, k * f * (0.5 + 0.5 * on));
    }
  });
};
