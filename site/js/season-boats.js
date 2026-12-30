// 季節の絵「boats」。その日に、この1枚だけを読む（season.js）
import { stage, starField, bake, shape, grain, clamp, glints, baked, sin, stamp, dot } from './season-kit.js';

export default (E, d) => {
  // 星をうつす水の上を、紙の小舟が進む
  const { cx, cy, R, wide } = stage(E);
  const S = R * 0.42;
  const stars = starField(E, d, 1120, 0.8);
  const boat = [['white', 'sky', '#5c90cc', '#2f5c9c'], ['blue', 'sky', '#3c6cb4', '#22427c'], ['gold', 'cream', '#a87c34', '#6a481c'], ['teal', 'sky', '#2f8a8c', '#17505c'], ['violet', 'pink', '#6d5cae', '#3c3070']].map(([c1, c2, b1, b2]) => bake(E, S * 2.3, S * 2, (B) => {
    const c = B.ctx;
    for (const [f, bg, lum] of [['M0 -.82L.42 .1L0 .22Z', b2, 0.6], ['M0 -.82L-.42 .1L0 .22Z', b1, 1], ['M-1 -.06L0 .16L1 -.06L.6 .56L-.6 .56Z', b1, 0.95], ['M0 .16L1 -.06L.6 .56L0 .56Z', b2, 0.62]]) { // 折り紙の面：光の当たる側と、影の側
      const p = shape(f, S);
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.fillStyle = bg; c.fill(p);
      grain(B, p, [-S, -S * 0.85, S, S * 0.6], 1 * d, (x, y, z) => [z < 0.6 ? c1 : c2, 0.36 + z * 0.36, (0.1 + 0.36 * z + 0.16 * clamp(-y / S + 0.3)) * lum]);
      c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.6; c.strokeStyle = 'rgba(255,246,228,.8)'; c.lineWidth = 0.8; c.stroke(p);
    }
  }));
  const half = wide ? 2.1 : 1.02;
  const hy = cy - R * (wide ? 0.26 : 0.3);
  const sea = glints(E, half * R, R * 1.1, 1121, ['sky', 'blue', 'white', 'gold'], 11000 * d, false);
  const lampS = R * 0.05;
  const place = (wide ? [[-1.62, -0.06, 3, 0.42], [1.56, -0.04, 4, 0.44], [-0.86, 0.1, 1, 0.64], [0.92, 0.14, 2, 0.68], [0, 0.3, 0, 1.06]] : [[-0.6, -0.2, 3, 0.42], [0.62, -0.15, 4, 0.44], [-0.54, 0.18, 1, 0.6], [0.58, 0.22, 2, 0.6], [0.0, 0.42, 0, 0.94]]).map(([x, y, i, k], n) => ({ x, y, i, k, j: n * 1.6 }));
  return baked((t, a) => {
    const { ctx } = E;
    stars(t, a);
    sea(t, a, cx, hy);
    for (const q of place) {
      const s = S * q.k;
      const x = cx + q.x * R + (t - 4) * R * 0.02 * q.k;
      const y = cy + q.y * R + sin(t * 0.7 + q.j) * s * 0.035;
      const an = sin(t * 0.6 + q.j) * 0.035;
      ctx.globalCompositeOperation = 'source-over';
      stamp(E, boat[q.i], x, y + s * 1.04, a * 0.2, -an, q.k, -q.k * 0.8); // 水にうつる姿
      ctx.globalCompositeOperation = 'lighter';
      dot(E, 'orange', x - s * 0.62, y - s * 0.1, s * 1.1, a * 0.22);
      ctx.globalCompositeOperation = 'source-over';
      stamp(E, boat[q.i], x, y, a, an, q.k);
      ctx.globalCompositeOperation = 'lighter';
      dot(E, 'orange', x - s * 0.62, y - s * 0.08, lampS * 2.2 * q.k, a * 0.75 * (0.95 + 0.05 * sin(t * 0.9 + q.j)));
      dot(E, 'cream', x - s * 0.62, y - s * 0.08, lampS * q.k, a);
      for (let n = 0; n < 40; n++) { const u = n / 40; dot(E, 'gold', x - s * 0.62 + sin(n * 2.4 + t * 0.5) * s * 0.1 * (1 + u), y + s * (0.6 + u * 0.6), 0.7 * E.k, a * 0.34 * (1 - u)); }
    }
  });
};
