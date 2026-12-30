// 季節の絵「tree」：年を重ねた大きな木と、夕日。その日に、この1枚だけを読む（season.js）
import { stage, rng, dot, sin, cos, lerp, clamp, ease, sqrt, abs, TAU, bake, stamp, baked, makeAir, drawAir, melt, duskSky, shape } from './season-kit.js';
import { dust, spray, noise, mix, sunBall, growTree } from './season-dust.js';

export default (E, d) => {
  const { cx, cy, R, wide } = stage(E);
  if (!E.calm) E.T = 9;
  const r = rng(1001), X = R * (wide ? 2.1 : 1.04), G = R * 0.62, sx = R * (wide ? 1.05 : 0.62), sy = R * 0.3, D = R * 0.26;
  const sky = bake(E, X * 2.04, R * 2.4, (B) => { duskSky(B, X, -R * 1.15, R * 0.95, 1002, [[0, 'ink', 0.32], [0.21, 'violet', 0.34], [0.4, 'rose', 0.36], [0.57, 'orange', 0.5], [0.72, 'gold', 0.62]], 26000 * d); melt(B, X, R * 1.2, 0.2, 0.18, 0.4); });
  const sun = sunBall(E, D, [[0, [255, 236, 186]], [0.5, [255, 192, 104]], [1, [246, 124, 66]]], 1005), nz = noise(1006);
  const blade = {}, hill = bake(E, X * 2.04, R * 1.12, (B) => {
    const c = B.ctx, top = (x) => -R * 0.42 - R * 0.07 * cos(x / R * 1.1), p = new Path2D(); p.moveTo(-X, R * 0.45); for (let i = 0; i <= 80; i++) { const x = lerp(-X, X, i / 80); p.lineTo(x, top(x)); } p.lineTo(X, R * 0.45); p.closePath();
    // 夕日の側は金色、木かげは左へ長くのびる
    dust(B, p, [-X, -R * 0.52, X, R * 0.45], (x, y) => { const v = (y - top(x)) / R, sh = clamp((abs(x + v * R * 0.9) / R - 0.42 - 0.3 * v) * 4), n = nz(x / R * 9, y / R * 26, 4), g = clamp(0.35 + x / X * 0.5 + (0.3 - v) * 0.5), l = (0.5 + 0.85 * n) * (0.42 + 0.58 * sh) * (1.12 - v * 0.7); return mix([74 * l, 92 * l, 52 * l], [232 * l, 170 * l, 88 * l], g * (0.55 + 0.7 * n) * (0.35 + 0.65 * sh)); }, { soft: 2, seed: 11, glint: 1.2, step: 2.2, spark: ['gold', 'cream'] });
    // 草の先：細かい粒を、短い葉の向きにそって置く
    spray(B, [-X, -R * 0.6, X, R * 0.45], 52000 * d, (i) => { const k = i % 9; if (!k) { blade.x = (r() * 2 - 1) * X; blade.v = r() ** 1.2; blade.a = (r() - 0.5) * 0.9; blade.h = R * (0.022 + 0.05 * blade.v) * (0.6 + 0.7 * r()); blade.z = r(); } const u = k / 8, x = blade.x + blade.a * blade.h * u * u, y = top(blade.x) + blade.v * R * 0.62 - blade.h * u, sh = clamp((abs(blade.x + blade.v * R * 0.56) / R - 0.45) * 4), l = (0.45 + 0.75 * u) * (0.45 + 0.55 * sh), g = clamp(0.3 + blade.x / X * 0.5 + 0.3 * blade.z), c = mix([108, 128, 66], [255, 206, 118], g); return [x, y, c[0] * l, c[1] * l, c[2] * l, 0.75, 1]; });
    melt(B, X, R * 0.56, 0.18, 0, 0.42);
  });
  const crown = []; const tree = bake(E, R * 3.3, R * 2.6, (B) => {
    const c = B.ctx, base = R * 0.98, trunk = new Path2D();
    trunk.addPath(shape('M-.36 .03C-.2 -.04 -.17 -.2 -.15 -.42C-.14 -.56 -.2 -.66 -.3 -.76L-.2 -.8C-.12 -.72 -.06 -.68 0 -.68C.06 -.68 .14 -.74 .22 -.84L.32 -.78C.2 -.66 .15 -.56 .16 -.42C.18 -.2 .22 -.04 .4 .03C.2 .06 -.2 .06 -.36 .03Z', R * 0.84), { f: base });
    // 太い枝が五方へゆったり開き、その先が細かく分かれて、まるい樹冠になる
    const g = growTree(rng(1031), { roots: [[-0.2, -0.46, -0.24], [-0.1, -0.2, -0.36], [0.02, 0.07, -0.4], [0.13, 0.3, -0.34], [0.2, 0.52, -0.2]].map(([a, u, v]) => [0, 0.35, 0.7, 1].map((t) => [lerp(a * 0.5, u, t ** 1.5) * R, base + (-0.5 + v * t + 0.02 * sin(t * 5 + a * 20)) * R])), many: 1100, step: R * 0.03, reach: R * 0.3, near: R * 0.062, tip: R * 0.0042, power: 1.92, lift: 0.06, wander: 0.7, stout: R * 0.05, inside: (q) => { for (;;) { const x = q() * 2 - 1, y = q() * 2 - 1, k = x * x + y * y; if (k < 1 && q() < 0.25 + k && y < 0.72 - 0.42 * (1 - x * x)) return [x * R * 1.1, -R * 0.2 + y * R * 0.76]; } } });
    trunk.addPath(g.path); for (let i = 0; i < g.tips.length; i++) if (g.tips.length < 260 || i % Math.ceil(g.tips.length / 260) === 0) crown.push(g.tips[i]);
    // 葉：枝先ごとの、まるいしげみ。奥の暗い葉 → 幹と枝 → 手前の、夕日を受けた葉。どれも細かい粒
    const puff = crown.map(([x, y]) => ({ x: x + (r() - 0.5) * R * 0.06, y: y + (r() - 0.6) * R * 0.05, s: R * (0.06 + 0.1 * r() ** 1.6), z: r() })).sort((a, b) => a.z - b.z);
    const leafN = clamp(R * R * E.dpr * E.dpr * 5.2, E.W < 600 ? 90000 : 160000, E.W < 600 ? 200000 : 420000) * (0.5 + 0.5 * d);
    const leaves = (n, dark) => { let g = puff[0]; const per = Math.max(1, Math.round(n / puff.length)); spray(B, [-R * 1.65, -R * 1.3, R * 1.65, R * 0.7], n, (i) => { g = puff[Math.min(puff.length - 1, (i / per) | 0)]; const a = r() * TAU, q = sqrt(r()) * (r() < 0.3 ? 1.5 : 1), u = cos(a) * q * 1.2, v = sin(a) * q * 0.82, m = nz((g.x + u * g.s) / R * 16, (g.y + v * g.s) / R * 16, 3); if (m < (dark ? 0.2 : 0.3 + 0.12 * (v + 0.4))) return null; const lit = clamp(0.32 + (g.x / R) * 0.34 - (g.y / R + 0.2) * 0.2 + u * 0.14 - v * 0.2 + (m - 0.5) * 0.9 + g.z * 0.12), z = r(), c = dark ? mix([26, 34, 24], [70, 62, 34], lit) : lit < 0.5 ? mix([58, 70, 34], [168, 126, 48], lit * 2) : mix([190, 138, 52], [255, 226, 150], lit * 2 - 1), l = 0.62 + 0.62 * z; return [g.x + u * g.s, g.y + v * g.s, c[0] * l, c[1] * l, c[2] * l, dark ? 0.9 : 0.86, z > 0.93 ? 2 : 1]; }); };
    leaves(leafN * 0.8, true);
    dust(B, trunk, [-R * 1.2, -R * 0.9, R * 1.2, base + R * 0.08], (x, y) => { const bark = nz(x / R * 34 + nz(y / R * 5, 3, 2) * 5, y / R * 7, 4), l = (0.35 + 1.1 * bark * bark * 1.6) * (0.5 + 0.7 * clamp(0.45 + x / R * 1.5)); return mix([96 * l, 60 * l, 44 * l], [255 * l, 176 * l, 100 * l], clamp((x / R + 0.06) * 2.4) * bark); }, { soft: 1, step: 1.8, seed: 12, glint: 0.6, spark: ['gold', 'amber'] });
    leaves(leafN, false);
    c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 900 * d; i++) { const g = puff[(r() * puff.length) | 0], a = r() * TAU, q = sqrt(r()) * g.s; if (r() < 0.45 + g.x / R * 0.45) dot(B, r() < 0.6 ? 'gold' : 'cream', g.x + cos(a) * q, g.y + sin(a) * q * 0.8, 0.9 + 0.5 * r(), 0.55 * r()); }
  });
  // 木の下の、だれでも座れる長いす
  const bench = bake(E, R * 0.7, R * 0.4, (B) => { for (const f of ['M-.28 -.02L.28 -.02L.28 .025L-.28 .025Z', 'M-.27 -.15L.27 -.15L.27 -.105L-.27 -.105Z', 'M-.23 .02L-.19 .02L-.19 .15L-.23 .15Z', 'M.19 .02L.23 .02L.23 .15L.19 .15Z', 'M-.22 -.11L-.19 -.11L-.19 0L-.22 0Z', 'M.19 -.11L.22 -.11L.22 0L.19 0Z']) { const p = shape(f, R); dust(B, p, [-R * 0.3, -R * 0.17, R * 0.3, R * 0.17], (x, y) => { const l = 0.55 + 0.7 * nz(x / R * 8, y / R * 70, 3) + 0.25 * clamp(x / R * 3); return [176 * l, 112 * l, 62 * l]; }, { soft: 0.5, step: 1.4, glint: 1.4, spark: ['gold', 'cream'] }); } });
  const fall = Array.from({ length: 26 }, () => ({ b: r() * 12 - 5, x: (r() - 0.6) * R * 1.6, y: -R * (0.1 + 0.6 * r()), j: r() * TAU, c: r() < 0.5 ? 'gold' : 'orange', k: 0.7 + r() })), motes = makeAir(110 * d, ['gold', 'orange', 'cream'], 1003), tx = -R * (wide ? 0.25 : 0.12);
  return baked((t, a) => {
    const { ctx } = E;
    ctx.globalCompositeOperation = 'source-over'; stamp(E, sky, cx, cy, a);
    ctx.globalCompositeOperation = 'lighter'; dot(E, 'orange', cx + sx, cy + sy, D * 5, a * 0.32); dot(E, 'gold', cx + sx, cy + sy, D * 2.2, a * 0.5);
    ctx.globalCompositeOperation = 'source-over'; stamp(E, sun, cx + sx, cy + sy + t * R * 0.008, a);
    stamp(E, hill, cx, cy + R * 0.92, a); stamp(E, tree, cx + tx, cy + R * (0.62 - 0.98 * (wide ? 1 : 0.8)), a, 0, wide ? 1 : 0.8, wide ? 1 : 0.8, 0, 0); stamp(E, bench, cx + tx + R * 0.52, cy + R * 0.62, a, 0, wide ? 1 : 0.9);
    ctx.globalCompositeOperation = 'lighter';
    for (const q of fall) { const e = t - q.b; if (e < 0) continue; const y = q.y + e * R * 0.1, x = q.x - e * R * 0.03 + sin(e * 1.1 + q.j) * R * 0.05; if (y < G) dot(E, q.c, cx + tx + x, cy + y, 2 * q.k * E.k, a * 0.8 * ease(e) * ease((G - y) / (R * 0.12))); }
    drawAir(E, motes, t, a * 0.7, -0.008);
  });
};
