// 季節の絵「water」。その日に、この1枚だけを読む（season.js）
import { stage, rng, bake, shape, grain, clamp, abs, sin, sqrt, TAU, hypot, cos, dot, makeAir, baked, drawAir, stamp, ease } from './season-kit.js';
import { dust, spray, noise, mix } from './season-dust.js';

export default (E, d) => {
  // 水をたたえた器に花が浮かび、しずくが、ゆっくり弧を描く
  const { cx, cy, R, wide } = stage(E);
  const r = rng(413), nz = noise(418);
  const K = R * 0.82;
  const by = cy + R * 0.34;
  const bowl = bake(E, K * 2.4, K * 1.5, (B) => {
    const c = B.ctx, p = shape('M-1 -.3C-.95 .22 -.5 .48 0 .48C.5 .48 .95 .22 1 -.3Z', K), foot = shape('M-.3 .44C-.26 .52 -.34 .58 -.42 .61C-.2 .66 .2 .66 .42 .61C.34 .58 .26 .52 .3 .44Z', K);
    const half = (v) => { let a = 0, b = 1; for (let i = 0; i < 12; i++) { const t = (a + b) / 2, q = 1 - t; if (-0.3 * q ** 3 + 0.66 * q * q * t + 1.44 * q * t * t + 0.48 * t ** 3 < v) a = t; else b = t; } const q = 1 - a; return Math.max(0.05, q ** 3 + 2.85 * q * q * a + 1.5 * q * a * a); }; // その高さでの、器の幅の半分
    // 銀の器：打ち出しの模様（花びら・ふちの帯）を、光と影の粒だけで描く。ふちは、粒がほどけて消える
    const silver = (x, y) => {
      const u = x / K, v = y / K, th = Math.asin(clamp(u / half(v), -1, 1)), n = nz(th * 14, v * 22, 4), petal = abs(sin(th * 7)), arc = v - 0.02 - 0.16 * sqrt(petal), line = Math.exp(-((arc / 0.018) ** 2)), band = Math.exp(-(((v + 0.215) / 0.009) ** 2)) + Math.exp(-(((v + 0.165) / 0.009) ** 2)), bead = Math.exp(-(((v + 0.19) / 0.014) ** 2)) * clamp(sin(th * 74) * 1.6);
      const l = (0.2 + 0.72 * Math.exp(-(((th + 0.62) / 0.34) ** 2)) + 0.36 * Math.exp(-(((th - 0.85) / 0.2) ** 2)) + 0.16 * cos(th)) * (0.66 + 0.68 * n) * (1 - 0.45 * clamp((v - 0.1) / 0.42)) * (arc > 0 ? 1 - 0.28 * Math.exp(-arc * 14) : 1.12) + 0.5 * line + 0.42 * band + 0.6 * bead;
      return mix([26 + 40 * l, 38 + 52 * l, 74 + 74 * l], [255, 250, 236], clamp(l * 0.92 - 0.12));
    };
    dust(B, foot, [-K * 0.5, K * 0.4, K * 0.5, K * 0.72], (x, y) => { const k = silver(x * 1.7, y * 0.4), e = 0.62 + 0.7 * Math.exp(-(((y / K - 0.605) / 0.016) ** 2)); return [k[0] * e, k[1] * e, k[2] * e]; }, { soft: 1.5, step: 1.2, seed: 415, glint: 1.4 });
    dust(B, p, [-K * 1.03, -K * 0.34, K * 1.03, K * 0.52], silver, { soft: 1.9, step: 1.2, seed: 416, glint: 1.7 });
    // 水：まん中から広がる波紋と、手前のふちの影
    const top = new Path2D(); top.ellipse(0, -K * 0.3, K * 0.985, K * 0.195, 0, 0, TAU);
    dust(B, top, [-K, -K * 0.52, K, -K * 0.08], (x, y) => { const u = x / K, v = (y + K * 0.3) / (K * 0.2), q = hypot(u, v), n = nz(u * 9 + 3, v * 7, 4), w = clamp(cos(q * 24 + n * 2.4) * 1.5 - 0.55), l = 0.34 + 0.55 * n + 0.5 * w * (1 - q * 0.5) + 0.42 * Math.exp(-((u + 0.3) ** 2) * 9 - (v + 0.3) ** 2 * 3); return mix([10 + 26 * l, 46 + 86 * l, 78 + 98 * l], [232, 252, 255], clamp(l - 0.62) * 0.95 * (1 - 0.6 * clamp((v - 0.72) * 4))); }, { soft: 1.2, step: 1.2, seed: 417, glint: 2.2, spark: ['white', 'sky', 'teal'] });
    // 器のふち：線を引かず、光る粒を帯のように集める。手前と左上ほど多く、明るい
    spray(B, [-K * 1.1, -K * 0.56, K * 1.1, -K * 0.04], Math.round(15000 * (0.5 + 0.5 * d)), () => { const an = r() * TAU, f = clamp(0.34 + 0.5 * sin(an) + 0.42 * clamp(-cos(an - 0.5))), g = (r() + r() + r() - 1.5) / 1.5, q = 1 + g * 0.021, z = r(), l = 0.4 + 0.6 * z; if (r() > 0.35 + 0.65 * f) return null; return [cos(an) * K * q, -K * 0.3 + sin(an) * K * 0.2 * q + g * K * 0.012, 255 * l, 246 * l, 226 * l, (0.35 + 0.6 * z) * (1 - abs(g) * 0.6), z > 0.93 ? 2 : 1]; });
    // 器のまわりに、ただよう光の粉
    spray(B, [-K * 1.18, -K * 0.6, K * 1.18, K * 0.74], Math.round(5200 * (0.5 + 0.5 * d)), () => { const v = r() * 0.77 - 0.3, s = r() < 0.5 ? -1 : 1, g = -Math.log(1 - r() * 0.97) * 0.032; return [s * (half(v) + g) * K, v * K + (r() - 0.5) * K * 0.03, 186, 214, 244, 0.5 * r() * Math.exp(-g * 18), 1]; });
    c.globalCompositeOperation = 'lighter';
  });
  const F = R * 0.17;
  const blossoms = [['white', 'cream', '#8d96b4', 'gold'], ['pink', 'rose', '#98486a', 'gold'], ['gold', 'orange', '#9a6420', 'cream']].map(([c1, c2, bg, mid]) => bake(E, F * 2.3, F * 2.3, (B) => {
    for (let m = 0; m < 5; m++) {
      B.ctx.save(); B.ctx.rotate((m / 5) * TAU);
      const p = shape('M0 0C.5 -.12 .66 -.7 .2 -1C-.1 -.98 -.36 -.5 0 0Z', F);
      B.ctx.globalCompositeOperation = 'source-over'; B.ctx.globalAlpha = 1; B.ctx.fillStyle = bg; B.ctx.fill(p);
      grain(B, p, [-F * 0.3, -F, F * 0.6, 0], 1.6 * d, (x, y, z) => { const u = -y / F; return [u < 0.34 && z > u ? mid : z < 0.6 ? c1 : c2, 0.36 + z * 0.32, 0.16 + 0.34 * z + 0.3 * clamp(x / F * 2)]; });
      B.ctx.restore();
    }
  }));
  const float = [[-0.55, -0.02, 0, 0.9], [-0.12, 0.05, 1, 1.1], [0.36, -0.03, 2, 0.95], [0.68, 0.03, 0, 0.7], [-0.8, 0.03, 2, 0.62]];
  const loose = Array.from({ length: wide ? 9 : 6 }, (_, i) => ({ x: (i % 2 ? 1 : -1) * (wide ? 0.75 + r() * 1.1 : 0.45 + r() * 0.5), y: -0.98 + r() * 0.8, k: 0.32 + r() * 0.4, c: i % 3, j: r() * TAU }));
  const drops = Array.from({ length: (420 * d) | 0 }, () => { const an = r() * TAU; return { vx: cos(an) * (0.12 + r() * 0.62), h: 0.5 + r() * 0.62, dz: sin(an), b: r(), z: r(), c: ['white', 'sky', 'cream', 'teal'][(r() * 4) | 0] }; });
  const air = makeAir(110 * d, ['sky', 'white', 'pink'], 414);
  return baked((t, a) => {
    const { ctx } = E;
    drawAir(E, air, t, a * 0.8, 0.008);
    ctx.globalCompositeOperation = 'source-over';
    for (const q of loose) stamp(E, blossoms[q.c], cx + q.x * R + sin(t * 0.35 + q.j) * R * 0.05, cy + q.y * R + t * R * 0.022, a * 0.72, q.j + t * 0.09, q.k);
    ctx.globalCompositeOperation = 'lighter';
    dot(E, 'sky', cx, by - K * 0.4, K * 1.5, a * 0.13);
    ctx.globalCompositeOperation = 'source-over';
    stamp(E, bowl, cx, by, a);
    for (const [x, y, c, k] of float) { const p = t * 0.4 + c * 2 + x * 3; ctx.save(); ctx.translate(cx + x * K * 0.9, by - K * 0.3 + y * K + sin(p) * 1.4); ctx.scale(1, 0.62); stamp(E, blossoms[c], 0, 0, a, x * 4 + t * 0.05, k); ctx.restore(); }
    ctx.globalCompositeOperation = 'lighter';
    for (const q of drops) { // しずく：3.6秒かけて、ゆっくり上がって落ちる
      const u = (t / 3.6 + q.b) % 1;
      const y = by - K * 0.32 - 4 * q.h * u * (1 - u) * R * 1.05 + q.dz * K * 0.06 * u;
      dot(E, q.c, cx + q.vx * u * R * 1.12, y, (1 + q.z * 1.5) * E.k, a * (0.4 + 0.6 * q.z) * ease(u * 8) * ease((1 - u) * 6));
    }
  });
};
