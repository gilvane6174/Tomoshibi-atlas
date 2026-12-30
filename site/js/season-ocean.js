// 季節の絵「ocean」。その日に、この1枚だけを読む（season.js）
import { stage, bake, shape, grain, hypot, clamp, abs, rng, TAU, dot, cos, sin, baked, ease, stamp } from './season-kit.js';

const bellGlow = ['blue', 'violet', 'teal'];

export default (E, d) => {
  // くらげが、ゆっくり傘をひらいては閉じ、海の中をただよう
  const { cx, cy, R, wide } = stage(E);
  const S = R * 0.46;
  const bell = ['blue', 'violet', 'teal'].map((col, i) => bake(E, S * 2.4, S * 2, (B) => {
    const c = B.ctx, p = shape('M-1 .3C-1.02 -.5 -.55 -.92 0 -.92C.55 -.92 1.02 -.5 1 .3Q.86 .42 .72 .3Q.55 .44 .36 .32Q.18 .46 0 .33Q-.18 .46 -.36 .32Q-.55 .44 -.72 .3Q-.86 .42 -1 .3Z', S);
    const g = c.createRadialGradient(0, S * 0.05, S * 0.05, 0, 0, S * 1.05);
    const [k1, k2] = [['rgba(120,180,255,.5)', 'rgba(30,60,130,.82)'], ['rgba(200,160,255,.5)', 'rgba(70,45,130,.82)'], ['rgba(140,240,226,.45)', 'rgba(20,86,96,.82)']][i];
    g.addColorStop(0, k1); g.addColorStop(1, k2);
    c.fillStyle = g; c.fill(p);
    grain(B, p, [-S, -S, S, S * 0.5], 0.85 * d, (x, y, z) => { const u = x / S, v = y / S, q = hypot(u, (v - 0.1) * 0.98), an = Math.atan2(u, 0.5 - v), rib = clamp(1 - abs((((an * 5.1) % 1) + 1) % 1 - 0.5) * 8), dome = clamp(1 - abs(q - 0.52) * 22); return [q > 0.86 || dome > 0.3 ? 'white' : z < 0.6 ? col : 'sky', 0.34 + z * 0.4, 0.08 + 0.2 * z + 0.24 * rib * clamp(q) + 0.4 * dome + 0.55 * clamp((q - 0.8) * 5) + 0.3 * clamp(-v - u * 0.5 - 0.55)]; });
    c.globalCompositeOperation = 'lighter';
    const r = rng(608 + i);
    for (const m of [0, 1, 2, 3]) for (let n = 0; n < 420 * d; n++) { const an = r() * TAU, q = 0.13 + r() * 0.035; dot(B, 'pink', ((m - 1.5) * 0.2 + cos(an) * q * 0.62) * S, (-0.16 - (m === 1 || m === 2 ? 0.08 : 0) + sin(an) * q * 0.75) * S, 0.5, 0.36); }
  }));
  const jelly = (wide ? [[0, -0.16, 0, 1], [-1.22, 0.02, 1, 0.68], [1.2, -0.28, 2, 0.62], [-1.98, -0.42, 2, 0.36], [2, 0.3, 1, 0.36]] : [[0.02, -0.26, 0, 0.98], [-0.66, 0.34, 1, 0.42], [0.68, 0.1, 2, 0.42]]).map(([x, y, c, k], i) => ({ x, y, c, k, j: i * 2.1 }));
  const r = rng(68);
  const plank = Array.from({ length: (900 * d) | 0 }, () => ({ x: r() * 2 - 1, y: r() * 2 - 1, z: r(), j: r() * TAU, c: ['sky', 'blue', 'teal', 'white'][(r() * 4) | 0] }));
  return baked((t, a) => {
    const { ctx } = E;
    ctx.globalCompositeOperation = 'lighter';
    dot(E, 'blue', cx, cy, R * 1.9, a * 0.13);
    for (const q of plank) { const x = q.x * (wide ? 2.3 : 1.05), y = q.y * 1.1; dot(E, q.c, cx + (x + sin(t * 0.2 + q.j) * 0.03) * R, cy + (y - t * 0.012 * (0.4 + q.z)) * R, (0.5 + q.z ** 3 * 1.1) * E.k, a * (0.1 + 0.34 * q.z) * ease((1 - abs(q.x)) * 4) * ease((1 - abs(q.y)) * 3)); }
    for (const q of jelly) {
      const ph = t * 1.15 + q.j;
      const open = sin(ph);
      const s = S * q.k;
      const x = cx + q.x * R + sin(t * 0.3 + q.j) * R * 0.04;
      const y = cy + q.y * R + R * 0.08 - t * R * 0.018 + sin(ph - 1.2) * s * 0.05;
      const tilt = sin(t * 0.32 + q.j) * 0.1;
      const [kx, ky] = [1 + open * 0.055, 1 - open * 0.045];
      ctx.save(); ctx.translate(x, y); ctx.rotate(tilt);
      dot(E, bellGlow[q.c], 0, 0, s * 1.9, a * 0.2);
      for (let m = 0; m < 17; m++) { // 触手：遅れてなびく、光の粒の連なり
        const u0 = (m - 8) / 8.6, mid = m % 4 === 2, len = (mid ? 1.35 : 1.75 + 0.4 * sin(m * 2.1)) * s;
        const many = Math.round((mid ? 58 : 46) * (0.45 + 0.55 * q.k));
        for (let n = 0; n < many; n++) {
          const v = (n + 0.5) / many, h = ((n * 0.618034 + m * 0.37) % 1), w = (mid ? 0.03 : 0.008) * (h - 0.5) * 2;
          dot(E, mid ? (h < 0.5 ? 'pink' : 'white') : h < 0.3 ? 'white' : bellGlow[q.c], (u0 * kx * (1 - v * 0.32) + sin(v * 4.2 - t * 1.05 + m * 0.5 + q.j) * 0.11 * v + w) * s, s * 0.3 * ky + v * len * (1 - open * 0.03), (0.75 + h * h * 1.1) * E.k, a * (0.3 + 0.55 * h) * (1 - v) ** 0.8);
        }
      }
      ctx.globalCompositeOperation = 'source-over';
      stamp(E, bell[q.c], 0, 0, a * 0.94, 0, q.k * kx, q.k * ky);
      ctx.restore();
      ctx.globalCompositeOperation = 'lighter';
    }
  });
};
