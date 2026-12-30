// 季節の絵：水に浮かぶ花と灯り
import { stage, bake, abs, shape, tone, grain, sin, clamp, rng, TAU, sqrt, dot, cos, hypot, glints, starField, makeAir, baked, stamp, ease, drawAir } from './season-kit.js';

// 水に浮かぶ、花の形の灯り。中央の大きな花を、小さな花がかこむ
export function lotusPond(E, d, { moon, c: cols, bg, float, seed }) {
  const { cx, cy, R, wide } = stage(E);
  const S = R * 0.46;
  const flower = bake(E, S * 2.7, S * 1.9, (B) => {
    const c = B.ctx;
    c.translate(0, S * 0.42);
    for (const [n, len, w, spread, lum] of [[9, 1.16, 0.24, 1.42, 0.62], [7, 1.02, 0.25, 1.05, 0.8], [5, 0.86, 0.25, 0.66, 1], [3, 0.7, 0.23, 0.32, 1.15]]) for (const m of Array.from({ length: n }, (_, i) => i - (n - 1) / 2).sort((p, q) => abs(q) - abs(p))) {
      c.save();
      c.rotate((m / ((n - 1) / 2)) * spread);
      const p = shape(`M0 .06C${w} ${-len * 0.2} ${w * 1.05} ${-len * 0.68} 0 ${-len}C${-w * 1.05} ${-len * 0.68} ${-w} ${-len * 0.2} 0 .06Z`, S);
      const g = c.createLinearGradient(0, 0, 0, -S * len);
      g.addColorStop(0, bg[1]); g.addColorStop(0.5, bg[0]); g.addColorStop(1, tone([cols[0]], 1.5 + lum));
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = 0.96; c.fillStyle = g; c.fill(p);
      grain(B, p, [-S * w, -S * len, S * w, S * 0.06], 1 * d, (x, y, z) => { const u = -y / S / len, e = abs(x) / S / (w * 0.8 * sin(Math.PI * clamp(u * 0.86 + 0.1)) + 0.01), vein = clamp(1 - abs(((e * 3.2) % 1) - 0.5) * 7); return [u < 0.3 && z > u * 2 ? 'gold' : z < 0.55 ? cols[0] : z < 0.85 ? cols[1] : cols[2], 0.34 + z * 0.36, (0.12 + 0.24 * z + 0.12 * vein + 0.4 * clamp(e - 0.6) + 0.3 * clamp(u - 0.75) * 3) * lum]; });
      c.restore();
    }
    c.globalCompositeOperation = 'lighter';
    const r = rng(seed);
    for (let n = 0; n < 500; n++) { const an = r() * TAU, q = sqrt(r()); dot(B, 'gold', cos(an) * q * S * 0.2, -S * 0.3 + sin(an) * q * S * 0.12, 0.5, 0.4); }
  });
  const M = R * 0.24;
  const disc = moon && bake(E, M * 2.1, M * 2.1, (B) => {
    const p = new Path2D(); p.arc(0, 0, M, 0, TAU);
    B.ctx.fillStyle = '#d9cda8'; B.ctx.fill(p);
    const r = rng(seed + 5), sea = Array.from({ length: 9 }, () => [r() * 1.4 - 0.7, r() * 1.4 - 0.7, 0.12 + r() * 0.22]);
    grain(B, p, [-M, -M, M, M], 1.1 * d, (x, y, z) => { let s = 0; for (const [u, v, w] of sea) s += clamp(1.2 - hypot(x / M - u, y / M - v) / w) * 0.22; return [z < 0.6 ? 'cream' : 'white', 0.36 + z * 0.34, clamp(0.26 + 0.26 * z - s)]; });
  });
  const half = wide ? 2.1 : 1.02;
  const hy = cy - R * 0.06;
  const sea = glints(E, half * R, R * 1.05, seed + 1, moon ? ['blue', 'sky', 'cream'] : ['teal', 'sky', 'blue'], 11000 * d, false);
  const way = moon && glints(E, R * 0.7, R * 0.95, seed + 2, ['cream', 'white'], 5000 * d, true);
  const place = (wide ? [[-1.7, 0.08, 0.34], [1.72, 0.1, 0.34], [-0.62, 0.06, 0.38], [0.66, 0.08, 0.38], [-1.14, 0.42, 0.62], [1.16, 0.44, 0.62], [0, 0.44, 1]] : [[-0.6, 0.02, 0.36], [0.62, 0.04, 0.36], [-0.62, 0.58, 0.5], [0.64, 0.6, 0.5], [0, 0.34, 0.92]]).map(([x, y, k], i) => ({ x, y: moon ? y + 0.06 : y - 0.12, k, j: i * 1.7 }));
  const stars = starField(E, d, seed + 3, moon ? 0.8 : 0.55);
  const air = makeAir(170 * d, float, seed + 4);
  return baked((t, a) => {
    const { ctx } = E;
    stars(t, a);
    if (moon) { ctx.globalCompositeOperation = 'lighter'; dot(E, 'cream', cx, cy - R * 0.66, M * 3.4, a * 0.22); ctx.globalCompositeOperation = 'source-over'; stamp(E, disc, cx, cy - R * 0.66, a); }
    sea(t, a, cx, hy);
    if (way) way(t, a, cx, hy);
    for (const q of place) {
      const s = S * q.k;
      const x = cx + q.x * R + sin(t * 0.28 + q.j) * R * 0.03;
      const y = cy + q.y * R + sin(t * 0.7 + q.j) * s * 0.03;
      const breath = 0.94 + 0.06 * sin(t * 0.75 + q.j);
      for (let m = 0; m < 2; m++) { // 水の輪が、ゆっくり広がって消える
        const u = (t / 5.2 + m / 2 + q.j) % 1;
        ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a * 0.26 * (1 - u) * ease(u * 5); ctx.strokeStyle = moon ? 'rgb(255,226,214)' : 'rgb(170,240,226)'; ctx.lineWidth = 0.9;
        ctx.beginPath(); ctx.ellipse(x, y + s * 0.42, s * (0.9 + u * 1.1), s * (0.9 + u * 1.1) * 0.24, 0, 0, TAU); ctx.stroke();
      }
      ctx.globalCompositeOperation = 'source-over';
      stamp(E, flower, x, y + s * 0.92, a * 0.16, 0, q.k, -q.k * 0.6);
      ctx.globalCompositeOperation = 'lighter';
      dot(E, 'orange', x, y, s * 2, a * 0.2 * breath);
      ctx.globalCompositeOperation = 'source-over';
      stamp(E, flower, x, y, a, sin(t * 0.5 + q.j) * 0.02, q.k);
      ctx.globalCompositeOperation = 'lighter';
      dot(E, 'gold', x, y + s * 0.02, s * 0.52, a * 0.5 * breath);
      dot(E, 'cream', x, y + s * 0.02, s * 0.22, a * 0.8 * breath);
    }
    drawAir(E, air, t, a * 0.9, -0.012);
  });
}
