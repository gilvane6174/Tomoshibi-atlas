// 季節の絵「sparks」：ひとつずつ、ちがうリズムで光る星。その日に、この1枚だけを読む（season.js）
import { stage, rng, dot, sin, cos, ease, lerp, TAU, starField, bake, stamp, baked, melt } from './season-kit.js';
import { range, ridge } from './season-dust.js';

export default (E, d) => {
  const { cx, cy, R, wide } = stage(E);
  const r = rng(402), X = R * (wide ? 2.1 : 1.02), stars = starField(E, d, 403, 0.6);
  const cols = ['sky', 'blue', 'white', 'blue', 'violet', 'sky', 'cream', 'teal', 'blue', 'sky'];
  // 形も、とがり方もちがう星。光の筋の数だけ変える
  const make = (c, n, long) => bake(E, 90 * E.k, 90 * E.k, (B) => {
    const q = rng(n * 31 + long * 100), S = 40 * E.k; B.ctx.globalCompositeOperation = 'lighter'; dot(B, c === 'white' ? 'sky' : c, 0, 0, S * 0.8, 0.6);
    for (let k = 0; k < n; k++) { const a = -Math.PI / 2 + k / n * TAU, l = S * (k % 2 ? 0.55 : 1) * long; for (let i = 0; i < 90; i++) { const u = q() ** 1.5, w = (1 - u) * S * 0.05 * (q() - 0.5) * 2; dot(B, q() < 0.1 ? 'white' : c, cos(a) * u * l - sin(a) * w, sin(a) * u * l + cos(a) * w, 0.6 + (1 - u) * 1.0, (1 - u) * (0.25 + 0.5 * q())); } }
    for (let i = 0; i < 260; i++) { const a = q() * TAU, k = q() ** 0.7 * S * 0.2; dot(B, q() < 0.3 ? 'white' : c, cos(a) * k, sin(a) * k, 0.9, 0.5 * q() + 0.2); }
  }, true);
  const kinds = cols.map((c, i) => make(c, [4, 6, 8, 5, 4, 8, 6, 5, 8, 6][i], [1, 0.8, 0.62, 0.9, 1.1, 0.7, 0.9, 0.8, 0.6, 1][i]));
  const place = []; for (let n = 0; n < 900 && place.length < (wide ? 34 : 24); n++) { const x = (r() * 2 - 1) * X * 0.93, y = lerp(-1.02, 0.2, r()) * R; if (place.every((q) => (q.x - x) ** 2 + (q.y - y) ** 2 > (R * 0.27) ** 2)) place.push({ x, y, i: place.length % cols.length, k: 0.5 + 0.75 * r(), f: 0.38 + 1.15 * r(), j: r() * TAU, f2: 0.2 + 0.6 * r() }); }
  const hill = bake(E, X * 2.04, R * 1.3, (B) => {
    for (const [y0, amp, wd, sd, hi, lo, fog] of [[0.1, 0.5, 1.2, 61, [96, 138, 212], [26, 48, 106], [70, 100, 166]], [0.2, 0.42, 1.7, 73, [58, 104, 182], [12, 32, 78], [38, 74, 136]], [0.36, 0.26, 2.3, 88, [44, 72, 122], [8, 16, 42], [16, 28, 62]]]) { const t = ridge(sd, R, amp, wd); range(B, X, R * 0.64, (x) => R * y0 + t(x), { hi, lo, fog, seed: sd, S: R, deep: 0.4, glint: 0.7 }); }
    melt(B, X, R * 0.64, 0.2, 0, 0.34);
  });
  return baked((t, a) => {
    const { ctx } = E;
    stars(t, a); ctx.globalCompositeOperation = 'source-over'; stamp(E, hill, cx, cy + R * 0.72, a);
    ctx.globalCompositeOperation = 'lighter';
    // 明るくなる速さも、休む長さも、ひとつずつちがう（いちばん速いものでも、息をするくらい）
    for (const q of place) { const b = 0.5 + 0.5 * sin(t * q.f + q.j), v = lerp(b, b * b * b, 0.5 + 0.5 * sin(q.j * 3)), g = 0.8 + 0.2 * sin(t * q.f2 + q.j * 2); stamp(E, kinds[q.i], cx + q.x, cy + q.y, a * ease((t + 0.3 - q.j * 0.12) / 1.1) * (0.16 + 0.84 * v) * g, sin(q.j) * 0.3, q.k * (0.82 + 0.24 * v)); }
  });
};
