// 季節の絵「lunar」。その日に、この1枚だけを読む（season.js）
import { stage, bake, shape, grain, sqrt, clamp, abs, dot, makeAir, baked, drawAir, sin, stamp } from './season-kit.js';

// ---- ここから下は、細かい粒の絵を先に1枚ずつ作っておき、それを動かす場面（bake と stamp）。絵は画面の中ほど、文はその下 ----
export default (E, d) => {
  // 赤い紙の灯りが、ゆっくり夜空へのぼっていく
  const { cx, cy, R, wide } = stage(E);
  const S = R * 0.36;
  const lamp = bake(E, S * 2.6, S * 3.4, (B) => {
    const c = B.ctx;
    const body = shape('M-.5 -.76C-.9 -.7 -1 -.32 -1 0C-1 .32 -.9 .7 -.5 .76L.5 .76C.9 .7 1 .32 1 0C1 -.32 .9 -.7 .5 -.76Z', S);
    const g = c.createRadialGradient(0, S * 0.12, 0, 0, 0, S * 1.08);
    for (const [p, q] of [[0, '#ffcf7e'], [0.22, '#ff8f45'], [0.55, '#d23a2a'], [1, '#65101f']]) g.addColorStop(p, q);
    c.fillStyle = g;
    c.fill(body);
    grain(B, body, [-S, -S * 0.8, S, S * 0.8], 0.42 * d, (x, y, z) => {
      const u = x / (S * sqrt(clamp(1 - (y / S / 0.98) ** 2, 0.1)));
      const rib = clamp(1 - abs(((Math.asin(clamp(u, -1, 1)) / Math.PI) * 9 + 9.5) % 1 - 0.5) * 9); // 丸みに沿った、たての骨
      return [rib > 0.3 ? 'gold' : z < 0.5 ? 'red' : z < 0.8 ? 'orange' : 'rose', 0.42 + z * 0.4, 0.16 + 0.55 * rib + 0.3 * z * z + 0.25 * abs(u) ** 6];
    }, 0.3);
    for (const m of [-1, 1]) {
      const cap = shape(`M-.52 ${m * 0.74}L.52 ${m * 0.74}L.46 ${m * 0.88}L-.46 ${m * 0.88}Z`, S);
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.fillStyle = '#a8752c'; c.fill(cap);
      grain(B, cap, [-S * 0.6, S * (m < 0 ? -0.9 : 0.7), S * 0.6, S * (m < 0 ? -0.7 : 0.9)], 0.9 * d, (x, y, z) => ['gold', 0.4 + z * 0.4, 0.3 + 0.5 * z]);
    }
    c.globalCompositeOperation = 'lighter';
    for (let n = 0; n < 34; n++) dot(B, 'gold', 0, -S * (0.9 + n * 0.018), 0.7, 0.5);
    for (let i = 0; i < 15; i++) for (let n = 0; n < 70; n++) { const u = n / 70; dot(B, u < 0.12 ? 'cream' : i % 3 ? 'red' : 'gold', (i - 7) * S * 0.017 * (1 + u * 0.7), S * (0.9 + u * 0.7), 0.5, 0.5 * (1 - u * 0.75)); }
  });
  const place = wide ? [[0, 0.06, 1], [-1.16, -0.14, 0.74], [1.18, -0.02, 0.8], [-0.62, 0.52, 0.5], [0.66, -0.52, 0.52], [-1.9, 0.4, 0.52], [1.92, -0.5, 0.46], [-0.5, -0.66, 0.36], [0.62, 0.56, 0.38]] : [[0, 0.02, 1], [-0.62, -0.5, 0.56], [0.64, -0.38, 0.62], [-0.68, 0.42, 0.44], [0.66, 0.46, 0.48], [0.06, -0.82, 0.36]];
  const lamps = place.map(([x, y, k], i) => ({ x, y, k, j: i * 1.7 })).sort((p, q) => p.k - q.k);
  const dust = makeAir(170 * d, ['gold', 'orange', 'cream'], 207);
  return baked((t, a) => {
    drawAir(E, dust, t, a * 0.9, -0.022);
    for (const q of lamps) {
      const x = cx + q.x * R + sin(t * 0.42 + q.j) * R * 0.022;
      const y = cy + q.y * R + R * 0.1 - t * R * 0.026 * (0.6 + q.k * 0.5);
      E.ctx.globalCompositeOperation = 'lighter';
      dot(E, 'orange', x, y, S * q.k * 2.3, a * 0.25 * (0.95 + 0.05 * sin(t * 0.8 + q.j)));
      E.ctx.globalCompositeOperation = 'source-over';
      stamp(E, lamp, x, y, a * (0.5 + 0.5 * clamp(q.k * 1.2)), sin(t * 0.5 + q.j) * 0.035, q.k);
    }
  });
};
