// 季節の絵「baobab」。その日に、この1枚だけを読む（season.js）
import { stage, starField, bake, TAU, clamp, cos, rng, shape, sin, abs, sqrt, lerp, dot, makeAir, baked, ease, stamp, drawAir } from './season-kit.js';
import { dust, spray, noise, mix, sunBall, growTree } from './season-dust.js';

export default (E, d) => {
  // 夕日の前に立つ大きな木。星がひとつずつ見えてくる
  const { cx, cy, R, wide } = stage(E);
  const stars = starField(E, d, 124, 0.7);
  const D = R * 0.76;
  const sun = sunBall(E, D, [[0, [255, 214, 130]], [0.4, [252, 158, 78]], [0.72, [232, 92, 66]], [1, [160, 46, 72]]], 124, 1.2), nz = noise(126);
  const tree = bake(E, R * 2.7, R * 2.36, (B) => {
    const c = B.ctx, r = rng(24);
    const G = R * 0.92;
    const trunk = new Path2D();
    trunk.addPath(shape('M-.33 .02C-.2 -.05 -.21 -.32 -.17 -.62C-.15 -.76 -.17 -.86 -.21 -.95C-.12 -1.02 .12 -1.02 .21 -.95C.17 -.86 .16 -.76 .18 -.62C.22 -.32 .2 -.05 .34 .02Z', R * 0.86), { f: G });
    // バオバブらしく、太い幹の上から短く太い枝が開き、先だけが細かく分かれて、平たい傘になる
    const top = G - R * 0.8, g = growTree(rng(27), { roots: [[-0.085, -0.42, -0.2], [-0.05, -0.17, -0.27], [0, 0.03, -0.3], [0.05, 0.2, -0.25], [0.085, 0.44, -0.18]].map(([a, u, v]) => [0, 0.35, 0.7, 1].map((t) => [lerp(a, u, t ** 1.25) * R, top + (0.12 * (1 - t) ** 2 + v * t + 0.012 * sin(t * 6 + a * 30)) * R])), many: 900, step: R * 0.028, reach: R * 0.3, near: R * 0.058, tip: R * 0.0046, power: 1.78, lift: 0.13, wander: 0.95, stout: R * 0.058, inside: (q) => { const x = q() * 2 - 1, k = sqrt(1 - x * x * 0.92); return [x * R * 1.02, top - R * (0.12 + 0.3 * k + (q() ** 0.7 - 0.5) * 0.5 * k)]; } }), tips = g.tips; trunk.addPath(g.path);
    // 地面：夕日のうつる、乾いた草原。ふちへ向かって、うすれて消える
    const land = new Path2D(), gx = R * 1.27; land.ellipse(0, G + R * 0.02, gx, R * 0.13, 0, 0, TAU);
    dust(B, land, [-gx, G - R * 0.12, gx, G + R * 0.16], (x, y) => { const u = x / gx, n = nz(x / R * 6, y / R * 40, 4), l = (0.35 + 0.95 * n) * (1 - u * u) * clamp(1.25 - (y - G) / (R * 0.14) * 0.6), sh = clamp(abs(x) / R * 2.4 - 0.35 + (y - G) / R * 2); return mix([44 * l, 22 * l, 26 * l], [236 * l, 138 * l, 74 * l], sh * (0.5 + 0.5 * n)); }, { soft: 5, step: 2, seed: 61, glint: 1.4, spark: ['gold', 'orange'] });
    // 幹と枝：木の皮の縦のすじ。ふちだけ、夕日の色に光る
    dust(B, trunk, [-R * 1.25, -R * 0.95, R * 1.25, G + R * 0.05], (x, y) => { const bark = nz(x / R * 40 + nz(y / R * 4, 5, 2) * 6, y / R * 5, 4), t = clamp(abs(x) / (R * 0.2)), l = 0.45 + 1.1 * bark * bark * 1.5; return mix([58 * l, 32 * l, 44 * l], [216 * l, 116 * l, 74 * l], (y > 0 ? t ** 2.2 : 0.42) * (0.35 + 0.8 * bark)); }, { soft: 0.9, step: 1.6, seed: 62, glint: 0.7, spark: ['amber', 'gold'] });
    // 葉：枝先ごとに、平たい雲のようなしげみを重ねる。上の面は夕日をうけて明るく、下の面は影になる
    const puff = tips.map(([x, y]) => [x, y - R * 0.012, R * (0.085 + 0.085 * r()), r()]).sort((p, q) => p[1] - q[1]), each = Math.round(900 * (0.5 + 0.5 * d));
    spray(B, [-R * 1.34, -R * 1.17, R * 1.34, R * 0.6], puff.length * each, (i) => {
      const [px, py, s, tone] = puff[(i / each) | 0], an = r() * TAU, q = sqrt(r()), u = cos(an) * q * s * 1.5, v = sin(an) * q * s * (sin(an) > 0 ? 0.34 : 0.62), m = nz((px + u) / R * 26, (py + v) / R * 26, 3);
      if (m < 0.2 + q * q * 0.24) return null;
      const up = clamp(0.42 - v / (s * 0.9) + (m - 0.5) * 1.1), z = r(), side = clamp(abs(px + u) / R * 0.7), k = mix(mix([30, 34, 26], [86, 104, 44], up * 1.15), mix([176, 150, 62], [250, 176, 88], side), clamp(up * 1.5 - 0.78) * (0.55 + 0.45 * tone)), l = 0.55 + 0.7 * z * (0.6 + 0.6 * m);
      return [px + u, py + v, k[0] * l, k[1] * l, k[2] * l, 0.92, z > 0.93 ? 2 : 1];
    });
    // ひらりと落ちた葉が、草原に少し
    spray(B, [-R * 1.3, G - R * 0.16, R * 1.3, G + R * 0.16], Math.round(900 * (0.5 + 0.5 * d)), () => { const x = (r() + r() - 1) * R * 0.95, y = G + (r() - 0.35) * R * 0.1, z = r(); return [x, y, 150 * (0.4 + z), 122 * (0.4 + z), 48 * (0.4 + z), 0.8, z > 0.8 ? 2 : 1]; });
    c.globalCompositeOperation = 'lighter';
  });
  // 木の下に集まる、小さな灯り
  const camp = [-0.74, -0.5, -0.3, 0.33, 0.52, 0.79].map((x, i) => ({ x: x * (wide ? 1.04 : 0.9), y: 0.05 * sin(i * 2.4 + 1), k: 0.8 + 0.3 * sin(i * 1.7), j: i * 1.9 }));
  const motes = makeAir(150 * d, ['orange', 'gold', 'cream'], 125);
  return baked((t, a) => {
    stars(t, a * ease(t / 3));
    const { ctx } = E;
    const y = cy - R * 0.04 + t * R * 0.012;
    ctx.globalCompositeOperation = 'lighter';
    dot(E, 'orange', cx, y, D * 2.6, a * 0.22);
    ctx.globalCompositeOperation = 'source-over';
    stamp(E, sun, cx, y, a * 0.95);
    stamp(E, tree, cx, cy + R * 0.04, a, 0, wide ? 1.04 : 0.88);
    ctx.globalCompositeOperation = 'lighter';
    camp.forEach((q, i) => { const on = (E.calm ? 1 : ease((t - 1 - i * 0.35) / 1.6)) * (0.92 + 0.08 * sin(t * 1.1 + q.j)), x = cx + q.x * R, y0 = cy + (0.98 + q.y) * R * (wide ? 1.0 : 0.87); dot(E, 'orange', x, y0, R * 0.16 * q.k, a * on * 0.42); dot(E, 'gold', x, y0, R * 0.045 * q.k, a * on * 0.9); dot(E, 'cream', x, y0, R * 0.018 * q.k, a * on); });
    drawAir(E, motes, t, a * 0.8, -0.012);
  });
};
