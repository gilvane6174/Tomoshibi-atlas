// 季節の絵「stars」。その日に、この1枚だけを読む（season.js）
import { rng, hypot, TAU, cos, sin, abs, dot, ease, lerp, tone } from './season-kit.js';

export default (E, d) => {
  // 斜めに流れる星の川と、両岸の2つの星、上からさがる色紙
  const r = rng(707);
  const D = hypot(E.W, E.H);
  const river = Array.from({ length: (10500 * d) | 0 }, () => { const g = (r() + r() + r()) / 1.5 - 1; return { u: r(), g, j: r() * TAU, z: r() ** 4, c: ['white', 'sky', 'blue', 'violet', 'cream', 'pink'][(r() * 6) | 0] }; });
  const papers = E.W < 600 ? 5 : 9;
  const paper = Array.from({ length: papers }, (_, i) => ({ x: (i + 0.5) / papers + (r() - 0.5) * 0.06, l: 0.1 + r() * 0.1, j: r() * TAU, c: ['rose', 'gold', 'green', 'sky', 'violet'][i % 5], n: Array.from({ length: (620 * d) | 0 }, () => [r(), r(), r()]) }));
  const an = -0.52;
  const [cx, sx] = [cos(an), sin(an)];
  return (t, a) => {
    E.ctx.globalCompositeOperation = 'lighter';
    for (const q of river) {
      const u = ((q.u + t * 0.012 * (1.2 - abs(q.g))) % 1 - 0.5) * D * 1.25;
      const v = q.g * D * 0.13 * (1 + 0.25 * sin(u / D * 5));
      dot(E, q.c, E.W / 2 + u * cx - v * sx, E.H * 0.52 + u * sx + v * cx, (0.8 + q.z * 3.2) * E.k, a * (0.34 + 0.66 * q.z) * (0.86 + 0.14 * sin(t * 1.2 + q.j)) * (1 - q.g * q.g * 0.6));
    }
    const near = ease(t / (E.T * 0.75));
    for (const [s, c] of [[-1, 'sky'], [1, 'gold']]) {
      const v = s * D * lerp(0.24, 0.13, near);
      const x = E.W / 2 - v * sx;
      const y = E.H * 0.52 + v * cx;
      for (const [R, al] of [[30, 0.4], [15, 0.7], [7, 1]]) dot(E, c, x, y, R * E.k, a * al);
    }
    for (const p of paper) {
      const sw = sin(t * 0.8 + p.j) * 0.09;
      const w = 17 * E.k;
      const h = 78 * E.k;
      const top = p.l * E.H;
      const x0 = p.x * E.W;
      const { ctx } = E;
      ctx.globalAlpha = a * 0.34;
      ctx.strokeStyle = 'rgb(255, 240, 214)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(x0, 0);
      ctx.lineTo(x0 + sw * top, top);
      ctx.stroke();
      ctx.globalAlpha = a * 0.9;
      ctx.fillStyle = tone([p.c], 1.25);
      ctx.beginPath();
      for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) ctx.lineTo(x0 + sw * (top + v * h) + (u - 0.5) * w, top + v * h);
      ctx.fill();
      for (const [u, v, z] of p.n) dot(E, p.c, x0 + sw * (top + v * h) + (u - 0.5) * w, top + v * h, (0.7 + z * 0.9) * E.k, a * (0.16 + 0.5 * abs(u * 2 - 1) ** 5 + 0.14 * (1 - v)));
    }
  };
};
