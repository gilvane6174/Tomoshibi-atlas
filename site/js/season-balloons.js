// 季節の絵「balloons」。その日に、この1枚だけを読む（season.js）
import { stage, rng, bake, shape, sqrt, clamp, lerp, ease, grain, abs, cos, dot, TAU, sin, starField, baked, stamp } from './season-kit.js';

export default (E, d) => {
  // 気球が、雲の上をゆっくり流れていく
  const { cx, cy, R, wide } = stage(E);
  const S = R * 0.44;
  const r = rng(730);
  const make = (pal, dark, pat) => bake(E, S * 2.2, S * 3.1, (B) => {
    const c = B.ctx;
    c.translate(0, -S * 0.38); B.oy = -S * 0.38;
    const p = shape('M0 -1.05C.62 -1.05 1 -.6 1 -.08C1 .46 .52 .78 .2 1.18L-.2 1.18C-.52 .78 -1 .46 -1 -.08C-1 -.6 -.62 -1.05 0 -1.05Z', S);
    const g = c.createRadialGradient(-S * 0.3, -S * 0.4, 0, 0, 0, S * 1.35);
    g.addColorStop(0, dark[0]); g.addColorStop(1, dark[1]);
    c.fillStyle = g; c.fill(p);
    const half = (v) => (v < -0.08 ? sqrt(clamp(1 - ((v + 0.08) / 0.97) ** 2)) : lerp(1, 0.2, ease((v + 0.08) / 1.3) * 0.9 + clamp((v + 0.08) / 1.3) * 0.1));
    grain(B, p, [-S, -S * 1.05, S, S * 1.18], 0.8 * d, (x, y, z) => {
      const v = y / S, u = Math.asin(clamp(x / S / Math.max(0.12, half(v)), -1, 1)) / Math.PI; // 布の丸みに沿った向き
      const seam = clamp(1 - abs((((u * 10 + 0.5) % 1) + 1) % 1 - 0.5) * 11), light = clamp(0.62 - x / S * 0.5 - v * 0.24);
      return [seam > 0.5 ? 'cream' : pal[pat(u, v)], 0.36 + z * 0.42, 0.1 + (0.18 + 0.36 * z) * light + 0.16 * seam];
    }, 0.44);
    c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.7; c.strokeStyle = 'rgba(255,230,190,.6)'; c.lineWidth = 0.8;
    for (const m of [-1, -0.4, 0.4, 1]) { c.beginPath(); c.moveTo(m * S * 0.19, S * 1.18); c.lineTo(m * S * 0.15, S * 1.44); c.stroke(); }
    const b = shape('M-.18 1.44L.18 1.44L.14 1.7Q0 1.74 -.14 1.7Z', S);
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.fillStyle = '#5a3418'; c.fill(b);
    grain(B, b, [-S * 0.2, S * 1.42, S * 0.2, S * 1.75], 2 * d, (x, y, z) => ['amber', 0.4 + z * 0.3, 0.2 + 0.4 * clamp(cos(x / S * 90) * cos(y / S * 90) * 2)]);
    c.globalCompositeOperation = 'lighter'; dot(B, 'orange', 0, S * 1.2, S * 0.24, 0.6); dot(B, 'cream', 0, S * 1.24, S * 0.07, 0.8);
  });
  const m = (n, k) => ((Math.floor(n) % k) + k) % k;
  const all = [
    make(['red', 'gold', 'orange', 'cream'], ['#8f3524', '#3a1220'], (u, v) => m(u * 10 + 20.5, 4)),
    make(['teal', 'sky', 'white'], ['#1d6470', '#0c2238'], (u, v) => m(v * 5 + 9 + (m(u * 10 + 20.5, 2) ? 0.5 : 0), 3)),
    make(['violet', 'pink', 'gold'], ['#57408f', '#211438'], (u, v) => m(u * 5 + v * 3 + 20, 3)),
  ];
  const cloud = bake(E, R * 3.2, R * 0.8, (B) => { B.ctx.globalCompositeOperation = 'lighter'; const puff = Array.from({ length: 13 }, (_, i) => [(i / 12) * 2.5 - 1.25, (r() - 0.5) * 0.1, 0.14 + r() * 0.17]); for (let n = 0; n < 17000 * d; n++) { const [x, y, q] = puff[(r() * 13) | 0], an = r() * TAU, w = sqrt(r()), z = r(), up = -sin(an) * w; dot(B, up > 0.35 ? 'white' : z < 0.6 ? 'blue' : 'violet', (x + cos(an) * w * q * 1.5) * R, (y + sin(an) * w * q * (up > 0 ? 1 : 0.5)) * R, 0.42 + z * 0.4, (0.06 + 0.2 * clamp(up + 0.4)) * (1.1 - w * 0.7) * (1 - (x / 1.4) ** 2)); } });
  const place = (wide ? [[0, -0.06, 0, 1.08], [-1.16, 0.16, 1, 0.7], [1.18, -0.16, 2, 0.76], [-1.9, -0.42, 2, 0.38], [1.94, 0.3, 1, 0.42]] : [[0.02, -0.06, 0, 1], [-0.66, -0.44, 1, 0.46], [0.68, -0.52, 2, 0.42], [0.7, 0.44, 1, 0.3], [-0.7, 0.32, 2, 0.35]]).map(([x, y, i, k], n) => ({ x, y, i, k, j: n * 1.9 }));
  const stars = starField(E, d, 731, 0.6);
  return baked((t, a) => {
    const { ctx } = E;
    stars(t, a);
    ctx.globalCompositeOperation = 'lighter';
    dot(E, 'orange', cx, cy + R * 0.5, R * 1.7, a * 0.1);
    stamp(E, cloud, cx - R * 0.5 + t * R * 0.02, cy + R * 0.5, a * 0.7, 0, wide ? 1.2 : 0.62);
    ctx.globalCompositeOperation = 'source-over';
    for (const q of [...place].reverse()) stamp(E, all[q.i], cx + q.x * R + (t - 4) * R * 0.018 * (1.4 - q.k), cy + q.y * R + sin(t * 0.42 + q.j) * R * 0.035, a * (0.62 + 0.38 * clamp(q.k * 1.3)), sin(t * 0.36 + q.j) * 0.025, q.k);
    ctx.globalCompositeOperation = 'lighter';
    stamp(E, cloud, cx + R * 0.4 - t * R * 0.026, cy + R * 0.84, a, 0, wide ? 1.35 : 0.66);
  });
};
