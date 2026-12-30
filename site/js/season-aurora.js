// 季節の絵「aurora」。その日に、この1枚だけを読む（season.js）
import { stage, starField, bake, rng, clamp, lerp, sin, grain, TAU, glints, baked, dot, stamp } from './season-kit.js';

export default (E, d) => {
  // 雪の山なみの上に、光のカーテンがゆっくりゆれる
  const { cx, cy, R, wide } = stage(E);
  const X = R * (wide ? 2.1 : 1.02);
  const hy = cy + R * 0.42;
  const stars = starField(E, d, 1211, 0.8);
  const strip = [['140,255,200', '80,220,190', '110,110,230'], ['120,240,220', '90,160,240', '190,120,230']].map(([c0, c1, c2]) => { // たての光の1本。裾が明るく、上へ向かって淡い紫になる
    const c = document.createElement('canvas'); c.width = 1; c.height = 256; const x = c.getContext('2d'), g = x.createLinearGradient(0, 256, 0, 0);
    for (const [o, q, s] of [[0, c0, 0], [0.05, c0, 0.5], [0.13, c0, 0.62], [0.4, c1, 0.28], [0.72, c2, 0.12], [1, c2, 0]]) g.addColorStop(o, `rgba(${q},${s})`);
    x.fillStyle = g; x.fillRect(0, 0, 1, 256); return c;
  });
  const range = bake(E, X * 2, R * 1.2, (B) => {
    const c = B.ctx, r = rng(1212);
    for (const [k, h, s, bg, lit] of [[0, 0.62, 5, '#111b34', 0.85], [1, 0.46, 7, '#0a1224', 1.05]]) {
      const pts = Array.from({ length: s * 2 + 1 }, (_, i) => [((i / (s * 2)) * 2 - 1) * X, -R * h * (i % 2 ? 0.62 + r() * 0.38 : 0.18 + r() * 0.2) + R * 0.28 * k * 0.4]);
      const f = (x) => { const u = clamp((x / X + 1) / 2, 0, 0.9999) * s * 2, i = u | 0; return lerp(pts[i][1], pts[i + 1][1], u - i) + (sin(x * 0.11) + sin(x * 0.047 + 2)) * R * 0.007; };
      const p = new Path2D(); p.moveTo(-X, R * 0.2); for (let x = -X; x <= X; x += 2) p.lineTo(x, f(x)); p.lineTo(X, R * 0.2); p.closePath();
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.fillStyle = bg; c.fill(p);
      grain(B, p, [-X, -R * 0.65, X, R * 0.2], 0.95 * d, (x, y, z) => { const dep = (y - f(x)) / R, face = f(x + 4) > f(x - 4) ? 0.45 : 1, snow = clamp(1.05 - dep * (4.4 + 1.8 * sin(x * 0.09 + y * 0.12) + 1.5 * sin(x * 0.21 - y * 0.07))); return [snow > 0.25 ? (z < 0.6 ? 'white' : 'sky') : z < 0.7 ? 'ink' : 'teal', 0.36 + z * 0.34, (0.06 + 0.1 * z + (0.16 + 0.44 * z) * snow * face) * lit * 1.25]; });
    }
    B.all((c) => { c.globalCompositeOperation = 'destination-in'; const g = c.createLinearGradient(-X, 0, X, 0); for (const [o, q] of [[0, 0], [0.16, 1], [0.84, 1], [1, 0]]) g.addColorStop(o, `rgba(0,0,0,${q})`); c.fillStyle = g; c.fillRect(-X - 2, -R, X * 2 + 4, R * 2); const g2 = c.createLinearGradient(0, -R * 0.06, 0, R * 0.2); g2.addColorStop(0, '#000'); g2.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g2; c.fillRect(-X - 2, -R, X * 2 + 4, R * 2); });
  });
  const r = rng(1213);
  const spark = Array.from({ length: (4400 * d) | 0 }, () => ({ u: r() * 2 - 1, v: r() ** 1.7, c: (r() * 3) | 0, z: r() ** 2, j: r() * TAU }));
  const sea = glints(E, X, R * 0.34, 1214, ['teal', 'green', 'sky'], 5200 * d, false);
  const wave = (i, u, t) => 0.16 * sin(u * 2.6 + t * 0.16 + i * 2.2) + 0.075 * sin(u * 6.1 - t * 0.23 + i);
  const power = (i, u, t) => clamp(0.56 + 0.26 * sin(u * 8.2 + t * 0.32 + i * 1.3) + 0.18 * sin(u * 19 - t * 0.27 + i * 3)) * clamp(1 - u * u) ** 1.2;
  const tall = (i, u, t) => R * (0.86 - i * 0.14 + 0.16 * sin(u * 4.3 + t * 0.2 + i));
  const foot = (i, u, t) => cy + R * (0.12 - i * 0.2 + wave(i, u, t));
  // 光のカーテンは、小さな下絵に描いてから広げる（ぼけて見えるものなので粗くてよく、大きな画面でも軽い）
  const cell = 2.5;
  const low = document.createElement('canvas');
  low.width = Math.ceil((X * 2) / cell);
  low.height = Math.ceil((R * 1.9) / cell);
  const lx = low.getContext('2d');
  const y0 = cy - R * 1.35;
  return baked((t, a) => {
    const { ctx } = E;
    stars(t, a);
    ctx.globalCompositeOperation = 'lighter';
    lx.globalCompositeOperation = 'source-over';
    lx.globalAlpha = 1;
    lx.clearRect(0, 0, low.width, low.height);
    lx.globalCompositeOperation = 'lighter';
    for (const i of [2, 1, 0]) for (let n = 0; n < low.width; n++) {
      const u = ((n + 0.5) / low.width) * 2 - 1;
      const k = power(i, u, t);
      if (k < 0.01) continue;
      const h = tall(i, u, t);
      lx.globalAlpha = k * (0.82 - i * 0.16);
      lx.drawImage(strip[i % 2], n, (foot(i, u, t) - h - y0) / cell, 1, (h * 1.05) / cell);
    }
    ctx.globalAlpha = clamp(a) * 0.62;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(low, cx - X, y0, X * 2, low.height * cell);
    for (const q of spark) { const k = power(q.c, q.u, t); if (k > 0.02) dot(E, q.v < 0.28 ? 'green' : q.v < 0.55 ? 'teal' : 'violet', cx + q.u * X, foot(q.c, q.u, t) - (q.v * 0.92 - 0.02) * tall(q.c, q.u, t), (0.8 + q.z * 1.5) * E.k, a * k * (0.34 + 0.6 * q.z) * (1 - q.v * 0.72) * (0.8 + 0.2 * sin(t * 1.1 + q.j))); }
    ctx.globalCompositeOperation = 'source-over';
    stamp(E, range, cx, hy + R * 0.1, a);
    sea(t, a * 0.9, cx, hy + R * 0.28);
  });
};
