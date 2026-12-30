// 季節の絵「cotton」：綿毛の草原。その日に、この1枚だけを読む（season.js）
// 草も花も、じっとしている。綿毛だけが、とてもゆっくり、空へのぼっていく
import { stage, rng, bake, dot, sin, cos, clamp, abs, ease, TAU, starField, baked, stamp, melt, duskSky } from './season-kit.js';
import { range, ridge } from './season-dust.js';

export default (E, d) => {
  const { cx, cy, R, wide } = stage(E);
  if (!E.calm) E.T = 9.5;
  const r = rng(417), X = R * (wide ? 2.15 : 1.05), stars = starField(E, d, 418, 0.35);
  const ground = (x) => R * (0.5 + 0.05 * sin(x / R * 1.7 + 0.6) + 0.02 * sin(x / R * 4.1));
  const field = bake(E, X * 2.04, R * 2.5, (B) => {
    duskSky(B, X, -R * 1.2, R * 0.7, 419, [[0, 'ink', 0.3], [0.3, 'violet', 0.28], [0.52, 'blue', 0.3], [0.68, 'pink', 0.36], [0.82, 'cream', 0.44]], 20000 * d);
    const c = B.ctx;
    // 遠い山なみ：奥ほど淡く、夕あかりの色にとける
    for (const [y0, amp, wd, sd, hi, lo, fog] of [[0.24, 0.5, 1.1, 21, [150, 140, 190], [62, 62, 112], [176, 142, 168]], [0.34, 0.36, 1.5, 33, [104, 122, 168], [34, 44, 84], [122, 116, 152]], [0.47, 0.22, 2.1, 47, [74, 112, 124], [20, 38, 60], [18, 44, 40]]]) { const t = ridge(sd, R, amp, wd); range(B, X, R * 1.2, (x) => R * y0 + t(x), { hi, lo, fog, seed: sd, S: R, deep: 0.42, glint: 0.55, sun: -1 }); }
    // 草：細い葉を、奥から手前へ重ねる
    c.lineCap = 'round';
    for (let i = 0; i < 5200 * d; i++) {
      const v = (i / (5200 * d)) ** 1.2, x = (r() * 2 - 1) * X, y = ground(x) + v * R * 0.66, h = R * (0.05 + 0.14 * v) * (0.6 + 0.7 * r()), a = (r() - 0.5) * 0.7, z = r();
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = 0.72; c.strokeStyle = z < 0.4 ? '#17352f' : z < 0.75 ? '#28533f' : z < 0.93 ? '#4a7a50' : '#8fae72'; c.lineWidth = 0.7 + 1.1 * v;
      c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + sin(a) * h * 0.3, y - h * 0.6, x + sin(a) * h, y - h * cos(a)); c.stroke();
      if (z > 0.55) { c.globalCompositeOperation = 'lighter'; dot(B, z > 0.9 ? 'cream' : 'green', x + sin(a) * h, y - h * cos(a), 0.7 + 0.5 * v, 0.3 * z); }
    }
    melt(B, X, R * 1.25, 0.16, 0.14, 0.12);
  });
  // 綿毛の玉：細い茎のうえに、まるく並んだ種
  const ball = (s, full, seed) => bake(E, s * 2.5, s * 2.5, (B) => {
    const q = rng(seed), c = B.ctx; c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
    dot(B, 'cream', 0, 0, s * 1.5, 0.12);
    for (let i = 0; i < 150; i++) {
      const y = 1 - (i + 0.5) / 75, rr = Math.sqrt(1 - y * y), an = i * 2.39996, x = cos(an) * rr, zz = sin(an) * rr;
      if (i / 150 > full && x > -0.2) continue;
      const k = 0.55 + 0.45 * zz, px = x * s, py = -y * s;
      c.globalAlpha = 0.16 * k + 0.05; c.strokeStyle = '#efe6d2'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(px * 0.12, py * 0.12); c.lineTo(px * 0.8, py * 0.8); c.stroke();
      for (let m = 0; m < 9; m++) { const b = q() * TAU, l = s * 0.24 * (0.6 + 0.5 * q()); dot(B, q() < 0.6 ? 'white' : 'cream', px * 0.86 + cos(b) * l, py * 0.86 + sin(b) * l, 0.6 + 0.35 * k, (0.16 + 0.42 * q()) * k); }
    }
    for (let i = 0; i < 40; i++) dot(B, 'amber', (q() - 0.5) * s * 0.2, (q() - 0.5) * s * 0.2, 0.9, 0.5);
  });
  const sizes = [ball(R * 0.13, 1, 1), ball(R * 0.13, 0.72, 2), ball(R * 0.13, 1, 3)];
  const at = (wide ? [[-1.72, 0.2, 0.7, 0], [-1.3, 0.34, 1.0, 1], [-0.86, 0.14, 0.62, 2], [-0.42, 0.3, 1.25, 1], [0.12, 0.16, 0.7, 0], [0.55, 0.36, 1.35, 0], [1.02, 0.18, 0.75, 1], [1.46, 0.3, 1.05, 2]] : [[-0.78, 0.18, 0.62, 0], [-0.46, 0.34, 1.05, 1], [-0.1, 0.14, 0.6, 2], [0.2, 0.32, 1.3, 1], [0.58, 0.17, 0.7, 0], [0.82, 0.36, 0.95, 2]]).map(([x, y, k, i]) => ({ x: x * R, y: ground(x * R) + y * R, k, i, h: R * (0.34 + 0.12 * k) }));
  const stems = bake(E, X * 2.04, R * 2.5, (B) => { const c = B.ctx; c.lineCap = 'round'; for (const q of at) { c.globalCompositeOperation = 'source-over'; c.globalAlpha = 0.8; c.strokeStyle = '#86a878'; c.lineWidth = 1.6 * q.k + 0.6; c.beginPath(); c.moveTo(q.x, q.y); c.quadraticCurveTo(q.x + R * 0.03, q.y - q.h * 0.5, q.x, q.y - q.h); c.stroke(); c.globalCompositeOperation = 'lighter'; for (let n = 0; n < 60; n++) { const u = n / 60; dot(B, n % 3 ? 'green' : 'cream', q.x + R * 0.03 * 2 * u * (1 - u), q.y - q.h * u, 0.8, 0.32); } } });
  // 飛んでいく綿毛
  const seed1 = bake(E, 34, 40, (B) => { const c = B.ctx, q = rng(9), k = E.k; c.globalCompositeOperation = 'lighter'; c.strokeStyle = '#efe6d2'; c.globalAlpha = 0.6; c.lineWidth = 0.8; c.beginPath(); c.moveTo(0, 9 * k); c.lineTo(0, -3 * k); c.stroke(); dot(B, 'amber', 0, 10 * k, 1.8 * k, 0.9); for (let i = 0; i < 90; i++) { const a = -Math.PI / 2 + (q() - 0.5) * 2.5, l = (5 + 5 * q()) * k; dot(B, q() < 0.7 ? 'white' : 'cream', cos(a) * l, -3 * k + sin(a) * l, 0.75 * k, 0.25 + 0.4 * q()); } }, true);
  const fly = Array.from({ length: Math.round((wide ? 46 : 30) * (0.6 + 0.4 * d)) }, () => { const s = at[(r() * at.length) | 0]; return { x: s.x + (r() - 0.5) * R * 0.2, y: s.y - s.h, b: r() * 9 - 5, v: 0.05 + 0.05 * r(), w: (0.03 + 0.09 * r()), k: 0.5 + 0.7 * r(), j: r() * TAU }; });
  return baked((t, a) => {
    const { ctx } = E;
    stars(t, a * 0.7);
    ctx.globalCompositeOperation = 'source-over'; stamp(E, field, cx, cy, a);
    stamp(E, stems, cx, cy, a);
    ctx.globalCompositeOperation = 'lighter';
    for (const q of at) stamp(E, sizes[q.i], cx + q.x, cy + q.y - q.h, a * 0.95, 0, q.k);
    for (const q of fly) {
      const e = t - q.b; if (e < 0) continue;
      const y = q.y - e * q.v * R - e * e * 0.0016 * R, x = q.x + e * q.w * R + sin(e * 0.4 + q.j) * R * 0.03;
      stamp(E, seed1, cx + x, cy + y, a * ease(e / 1.2) * ease((R * 1.3 + y) / (R * 0.5)) * clamp((1 - abs(x / X)) * 5), 0.25 * sin(e * 0.35 + q.j), q.k);
    }
  });
};
