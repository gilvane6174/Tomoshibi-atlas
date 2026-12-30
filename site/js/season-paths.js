// 季節の絵「paths」：形のちがう灯りが、同じ道を照らす。その日に、この1枚だけを読む（season.js）
import { stage, rng, dot, sin, lerp, clamp, ease, starField, bake, grain, stamp, baked, shape, melt, sqrt } from './season-kit.js';
import { dust, spray, noise, mix, range, ridge } from './season-dust.js';

export default (E, d) => {
  const { cx, cy, R, wide } = stage(E);
  const r = rng(1203), X = R * (wide ? 2.1 : 1.04), stars = starField(E, d, 1204, 0.6);
  const Y = (v) => lerp(-0.12, 0.86, v) * R, mid = (v) => R * (wide ? 0.5 : 0.32) * sin((1 - v) * 4.6 + 0.4) * (0.25 + 0.75 * v) * (1 - v * 0.35), half = (v) => R * lerp(0.02, 0.36, v ** 1.35); // v：0が遠く、1が手前
  const land = bake(E, X * 2.04, R * 2.3, (B) => {
    const nz = noise(1205), p = new Path2D(), top = (x) => -R * 0.14 - R * 0.05 * sin(x / R * 1.8 + 2) - R * 0.02 * sin(x / R * 4.3);
    for (const [y0, amp, wd, sd, hi, lo, fog] of [[0.02, 0.44, 1.2, 9, [122, 98, 184], [44, 30, 92], [88, 74, 146]], [0.04, 0.24, 1.9, 29, [86, 70, 146], [26, 20, 66], [58, 48, 104]]]) { const t = ridge(sd, R, amp, wd); range(B, X, R * 0.2, (x) => R * y0 + t(x), { hi, lo, fog, seed: sd, S: R, deep: 0.34, glint: 0.4 }); } // 遠くの山なみ
    p.moveTo(-X, R * 1.1); for (let i = 0; i <= 90; i++) { const x = lerp(-X, X, i / 90); p.lineTo(x, top(x)); } p.lineTo(X, R * 1.1); p.closePath();
    // 道は、はっきりした線で区切らず、草地へ少しずつ、ほどけていく
    dust(B, p, [-X, -R * 0.24, X, R * 1.1], (x, y) => { const v = clamp((y / R + 0.12) / 0.98), m = mid(v), h = half(v), wob = (nz(x / R * 9, y / R * 22, 3) - 0.5) * (0.5 + 0.4 * v), q = clamp((1.04 - Math.abs(x - m) / h + wob) * 2.6), n = nz(x / R * 7, y / R * 20, 4), n2 = nz(x / R * 40, y / R * 90, 2), far = clamp(1 - v * 3), near = Math.exp(-(((Math.abs(x - m) - h) / (R * 0.28 * (0.3 + v))) ** 2)), gl = 0.38 + 0.95 * n, rl = (0.45 + 0.75 * n2) * (0.8 + 0.3 * sqrt(clamp(1 - Math.abs(x - m) / h))); const g = mix([50 * gl, 46 * gl, 92 * gl], [138 * gl, 112 * gl, 118 * gl], near * 0.62), t = y < -R * 0.11 ? 0 : q; return mix(mix(g, [70, 62, 122], far * 0.5), [236 * rl, 184 * rl, 118 * rl], t); }, { soft: 1.6, step: 2, seed: 51, glint: 1.1, spark: ['cream', 'gold', 'sky'] });
    // 道ばたの草と小さな花
    const b = {}; spray(B, [-X, -R * 0.2, X, R * 1.1], Math.round(70000 * (0.5 + 0.5 * d)), (i) => { const k = i % 9; if (!k) { const v = r() ** 0.8, s = r() < 0.5 ? -1 : 1, e = -Math.log(1 - r() * 0.97) * 0.3; b.v = v; b.x = mid(v) + s * (half(v) * (0.94 + 0.1 * r()) + e * R * (0.2 + 0.8 * v)); b.y = Y(v); b.a = (r() - 0.5); b.h = R * (0.008 + 0.055 * v) * (0.6 + 0.8 * r()); b.z = r(); b.g = Math.exp(-e * 4); } const u = k / 8, l = 0.5 + 0.7 * u; if (k === 8 && b.z > 0.9) return [b.x + b.a * b.h, b.y - b.h, 255, b.z > 0.95 ? 226 : 190, b.z > 0.95 ? 170 : 214, 0.95, 2]; const c = mix([72, 66, 122], [190, 160, 150], b.g * 0.7 + b.z * 0.2); return [b.x + b.a * b.h * u * u, b.y - b.h * u, c[0] * l, c[1] * l, c[2] * l, 0.8, 1]; });
    melt(B, X, R * 1.15, 0.18, 0, 0.26);
  });
  const S = R * 0.2;
  // 灯り：丸い紙・四角い枠・星・三日月・びんの火・花。支える棒の高さも、ちがう
  const kinds = [['M0 -.5C.34 -.5 .46 -.24 .46 0C.46 .24 .34 .5 0 .5C-.34 .5 -.46 .24 -.46 0C-.46 -.24 -.34 -.5 0 -.5Z', '#ffcf80', ['gold', 'cream']], ['M-.34 -.44L.34 -.44L.4 .44L-.4 .44Z', '#ff9a5c', ['orange', 'gold']], ['M0 -.58L.15 -.19L.56 -.18L.24 .08L.35 .48L0 .25L-.35 .48L-.24 .08L-.56 -.18L-.15 -.19Z', '#a8d4ff', ['sky', 'white']], ['M.16 -.52C-.26 -.5 -.48 -.22 -.46 .06C-.44 .36 -.16 .54 .2 .48C-.06 .36 -.16 .18 -.15 -.03C-.14 -.24 -.02 -.42 .16 -.52Z', '#d8c4ff', ['violet', 'white']], ['M-.2 -.5L.2 -.5L.2 -.36C.38 -.26 .38 -.1 .38 .06L.38 .46L-.38 .46L-.38 .06C-.38 -.1 -.38 -.26 -.2 -.36Z', '#8fe0c8', ['teal', 'cream']], ['M0 .06C-.12 -.3 -.06 -.5 0 -.56C.06 -.5 .12 -.3 0 .06C.3 -.2 .5 -.16 .56 -.08C.52 .02 .32 .14 0 .06C.3 .26 .34 .44 .3 .52C.2 .52 .04 .36 0 .06C-.04 .36 -.2 .52 -.3 .52C-.34 .44 -.3 .26 0 .06C-.32 .14 -.52 .02 -.56 -.08C-.5 -.16 -.3 -.2 0 .06Z', '#ffb0c4', ['pink', 'rose']]];
  const lamp = kinds.map(([f, bg, cols], i) => bake(E, S * 1.6, S * 1.6, (B) => {
    const c = B.ctx, p = shape(f, S * 0.92); c.globalCompositeOperation = 'lighter'; dot(B, cols[0], 0, 0, S * 0.75, 0.4); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 0.92; c.fillStyle = bg; c.fill(p);
    grain(B, p, [-S * 0.6, -S * 0.6, S * 0.6, S * 0.6], 3 * d, (x, y, z) => [z < 0.6 ? cols[0] : cols[1], 0, 0.14 + 0.4 * z * clamp(1.2 - Math.hypot(x, y) / S)], 0.02);
    if (i === 1) { c.globalCompositeOperation = 'source-over'; c.globalAlpha = 0.8; c.strokeStyle = '#5a2c18'; c.lineWidth = S * 0.035; c.stroke(p); c.beginPath(); c.moveTo(0, -S * 0.4); c.lineTo(0, S * 0.4); c.moveTo(-S * 0.34, 0); c.lineTo(S * 0.34, 0); c.stroke(); }
    if (i === 0) { c.globalCompositeOperation = 'source-over'; c.globalAlpha = 0.35; c.strokeStyle = '#8a4a20'; c.lineWidth = 1; for (let k = -3; k <= 3; k++) { c.beginPath(); c.ellipse(0, k * S * 0.12, S * 0.42 * sqrt(1 - (k / 4) ** 2), S * 0.05, 0, 0, Math.PI); c.stroke(); } }
    c.globalCompositeOperation = 'lighter'; dot(B, 'white', 0, 0, S * 0.26, 0.6);
  }));
  const put = [[0.98, -1, 0, 1.0], [0.84, 1, 2, 0.8], [0.66, -1, 1, 0.98], [0.52, 1, 4, 0.72], [0.39, -1, 5, 0.9], [0.27, 1, 3, 1.0], [0.16, -1, 0, 0.8]].map(([v, s, i, hh], n) => { const k = lerp(0.2, 1.15, v); return { v, x: mid(v) + s * (half(v) + R * 0.07 * k), y: Y(v), i, k, h: S * 2.1 * hh * k, n }; }).sort((a, b) => a.v - b.v);
  const poles = bake(E, X * 2.04, R * 2.4, (B) => { for (const q of put) { const p = new Path2D(), w = Math.max(0.8, S * 0.05 * q.k); p.rect(q.x - w, q.y - q.h, w * 2, q.h); B.ctx.globalCompositeOperation = 'source-over'; B.ctx.globalAlpha = 1; B.ctx.fillStyle = '#3c2618'; B.ctx.fill(p); dust(B, p, [q.x - w - 1, q.y - q.h, q.x + w + 1, q.y], (x, y) => { const l = 0.7 + 0.5 * clamp((q.y - y) / q.h); return [150 * l, 104 * l, 66 * l]; }, { soft: 0.3, step: 1.5, glint: 2, spark: ['gold', 'cream'] }); } });
  return baked((t, a) => {
    const { ctx } = E; stars(t, a); ctx.globalCompositeOperation = 'source-over'; stamp(E, land, cx, cy, a); stamp(E, poles, cx, cy, a);
    for (const q of put) { const on = E.calm ? 1 : ease((t - 0.2 - q.n * 0.42) / 1.6), b = 0.94 + 0.06 * sin(t * (0.7 + q.i * 0.13) + q.n * 2), c = kinds[q.i][2][0], x = cx + q.x, y = cy + q.y - q.h - S * 0.4 * q.k; ctx.globalCompositeOperation = 'lighter'; dot(E, c, x, y, S * 2.6 * q.k, a * on * 0.36 * b); ctx.save(); ctx.translate(cx + q.x, cy + q.y); ctx.scale(1, 0.26); dot(E, c, 0, 0, S * 3.4 * q.k, a * on * 0.5 * b); ctx.restore(); ctx.globalCompositeOperation = 'source-over'; stamp(E, lamp[q.i], x, y, a * (0.16 + 0.84 * on * b), sin(q.n) * 0.05, q.k); }
  });
};
