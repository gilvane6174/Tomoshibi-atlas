// 季節の絵「kites」。その日に、この1枚だけを読む（season.js）
import { stage, TAU, cos, sin, bake, shape, grain, clamp, abs, hypot, tone, makeAir, baked, drawAir, dot, stamp } from './season-kit.js';

export default (E, d) => {
  // 形も模様もちがう凧が、同じ風にのる
  const { cx, cy, R, wide } = stage(E);
  const S = R * 0.42;
  const poly = (n, k = 1, off = 0) => `M${Array.from({ length: n }, (_, i) => { const an = ((i + off) / n) * TAU - TAU / 4; return `${(cos(an) * k).toFixed(3)} ${(sin(an) * k).toFixed(3)}`; }).join('L')}Z`;
  const make = (path, pal, paint) => bake(E, S * 2.5, S * 2.6, (B) => {
    const p = shape(path, S);
    B.ctx.fillStyle = '#241c33'; B.ctx.fill(p);
    grain(B, p, [-S * 1.2, -S * 1.2, S * 1.2, S * 1.2], 1.9 * d, (x, y, z) => { const [i, edge] = paint(x / S, y / S); return [edge > 0.4 ? 'cream' : pal[((i % pal.length) + pal.length) % pal.length], 0.46 + z * 0.3, 0.42 + 0.3 * z + 0.3 * edge]; });
    B.ctx.globalCompositeOperation = 'lighter'; B.ctx.globalAlpha = 0.7; B.ctx.strokeStyle = 'rgba(255,236,200,.8)'; B.ctx.lineWidth = 1; B.ctx.stroke(p);
  });
  const near = (v, w) => clamp(1 - abs(v) * w);
  const kites = [
    make(poly(12), ['red', 'gold', 'teal', 'violet', 'orange', 'sky'], (x, y) => { const q = hypot(x, y), an = (Math.atan2(y, x) / TAU + 1) * 12, k = Math.floor(q * 5); return [Math.floor(an + (k % 2) * 0.5) + k, Math.max(near((q * 5) % 1 - 0.5, 0) * 0, near(((q * 5 + 0.5) % 1) - 0.5, 14), near(((an + (k % 2) * 0.5 + 0.5) % 1) - 0.5, 22 * q))]; }),
    make('M0 -1.1L.78 -.2L0 1.1L-.78 -.2Z', ['pink', 'violet', 'sky'], (x, y) => { const q = abs(x) / 0.78 + abs(y + 0.2) / (y < -0.2 ? 0.9 : 1.3); return [Math.floor(q * 5), Math.max(near(x, 40), near(y + 0.2, 40), near(((q * 5 + 0.5) % 1) - 0.5, 9))]; }),
    make('M0 -.55C.3 -.95 1.1 -.75 1.15 -.1C.85 -.25 .6 -.1 .5 .25C.35 .1 .15 .2 0 .75C-.15 .2 -.35 .1 -.5 .25C-.6 -.1 -.85 -.25 -1.15 -.1C-1.1 -.75 -.3 -.95 0 -.55Z', ['orange', 'gold', 'red'], (x, y) => { const q = hypot(abs(x) - 0.55, y + 0.3); return [Math.floor(q * 7), Math.max(near(((q * 7 + 0.5) % 1) - 0.5, 8), near(x, 30))]; }),
    make(poly(6, 1, 0.5), ['teal', 'green', 'cream', 'blue'], (x, y) => { const h = Math.max(abs(x), abs(x) * 0.5 + abs(y) * 0.866); return [Math.floor(h * 4) + (y > 0 ? 1 : 0), Math.max(near(((h * 4 + 0.5) % 1) - 0.5, 10), near(x, 34))]; }),
    make('M-.7 -.95L.7 -.95L.7 .95L-.7 .95Z', ['blue', 'white', 'rose'], (x, y) => { const q = hypot(x, y + 0.15); return [q < 0.42 ? 2 : Math.floor((y + 2) * 4), Math.max(near(q - 0.42, 26), near(((y * 4 + 0.5) % 1 + 1) % 1 - 0.5, 9) * (q > 0.42 ? 1 : 0))]; }),
  ];
  const bow = ['gold', 'rose', 'sky', 'teal'].map((c) => bake(E, S * 0.34, S * 0.2, (B) => { const p = shape('M0 0L-.9 -.5L-.9 .5ZM0 0L.9 -.5L.9 .5Z', S * 0.16); B.ctx.fillStyle = tone([c], 2.4); B.ctx.fill(p); grain(B, p, [-S * 0.16, -S * 0.1, S * 0.16, S * 0.1], 2 * d, (x, y, z) => [c, 0.4 + z * 0.3, 0.3 + 0.4 * z]); }));
  const place = (wide ? [[0, -0.14, 0, 1.18], [-1.16, 0.1, 1, 0.78], [1.22, 0.02, 2, 0.82], [-2.0, -0.3, 3, 0.64], [2.04, -0.36, 4, 0.6]] : [[0, 0.02, 0, 1.0], [-0.62, -0.6, 1, 0.56], [0.6, -0.64, 2, 0.6], [-0.66, 0.5, 3, 0.46], [0.68, 0.46, 4, 0.44]]).map(([x, y, i, k]) => ({ x, y, i, k, j: i * 1.6 }));
  const dust = makeAir(150 * d, ['white', 'sky', 'gold'], 521);
  return baked((t, a) => {
    const { ctx } = E;
    drawAir(E, dust, t, a * 0.9, -0.008);
    for (const q of [...place].reverse()) {
      const an = sin(t * 0.55 + q.j) * 0.09 + q.x * 0.08;
      const x = cx + q.x * R + sin(t * 0.4 + q.j) * R * 0.045;
      const y = cy + q.y * R + sin(t * 0.52 + q.j * 1.4) * R * 0.04;
      const s = S * q.k;
      const [x1, y1] = [x - sin(an) * s, y + cos(an) * s];
      const tail = (u) => [x1 + sin(u * 4.4 - t * 1.25 + q.j) * s * 0.26 * u + s * 0.18 * u, y1 + u * s * 1.05];
      ctx.globalCompositeOperation = 'lighter';
      for (let n = 0; n < 44; n++) dot(E, n % 3 ? 'gold' : 'cream', ...tail(n / 44), 1 * E.k, a * 0.6);
      ctx.globalCompositeOperation = 'source-over';
      for (let n = 1; n <= 6; n++) { const [bx, b2] = tail(n / 6); stamp(E, bow[(n + q.i) % 4], bx, b2, a, sin(t * 0.9 - n + q.j) * 0.4, q.k); }
      stamp(E, kites[q.i], x, y, a, an, q.k);
    }
  });
};
