// 季節の絵「dawn」。その日に、この1枚だけを読む（season.js）
import { stage, rng, ease, abs, bake, dot, clamp, sin, TAU, grain, cos, lerp, glints, shape, makeAir, starField, baked, stamp, drawAir } from './season-kit.js';

// ---- 時刻限定の絵 ----
export default (E, d) => {
  // 朝4時〜7時：霧の湖に、ゆっくり朝日がのぼる。手前では、露をのせた花が風にゆれる
  const { cx, cy: mid, R, wide } = stage(E), cy = wide ? mid : mid - Math.min(R * 0.24, E.H * 0.052); // 縦の画面では、文から少し離す
  if (!E.calm) E.T = 10.5; // いつもより少し長く、ゆっくり
  const r = rng(407), half = wide ? 2.2 : 1.08, hy = cy + R * 0.3, sr = R * (wide ? 0.2 : 0.17);
  const side = (u) => ease((1 - abs(u)) * (wide ? 2 : 3)); // 左右のふちは、暗がりへとけこむ
  const cut = (B, w) => B.all((x) => { x.globalCompositeOperation = 'destination-in'; const g = x.createLinearGradient(-w, 0, w, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.16, 'rgba(0,0,0,.45)'); g.addColorStop(0.36, '#000'); g.addColorStop(0.64, '#000'); g.addColorStop(0.84, 'rgba(0,0,0,.45)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(-w, -E.H, w * 2, E.H * 2); });
  // 空：下から、金・薔薇・すみれ。細い雲のすじ
  const skyH = R * 1.62;
  const sky = [0, 1].map((q) => bake(E, half * R * 2, skyH, (B) => {
    const c0 = B.ctx, W2 = half * R; if (!q) { const g = c0.createLinearGradient(0, -skyH / 2, 0, skyH / 2); for (const [o, k] of [[0, '#1b2350'], [0.3, '#4c3f86'], [0.55, '#a85f94'], [0.76, '#e8907f'], [0.92, '#ffb98a'], [1, '#ffd0a0']]) g.addColorStop(o, k); c0.globalAlpha = 0.82; c0.fillStyle = g; c0.fillRect(-W2, -skyH / 2, W2 * 2, skyH); c0.globalAlpha = 1; }
    B.ctx.globalCompositeOperation = 'lighter';
    if (!q) for (const [c, x, y, k, al] of [['amber', 0, 0.5, 1.5, 0.5], ['orange', 0, 0.46, 0.95, 0.5], ['rose', -0.55, 0.3, 1.1, 0.26], ['rose', 0.6, 0.28, 1.1, 0.26], ['violet', 0, -0.12, 1.5, 0.24]]) dot(B, c, x * half * R, y * skyH, R * k, al);
    for (let n = 0; n < 26000 * d; n++) {
      const v = r() ** 0.8, u = r() * 2 - 1, z = r(), cl = clamp(sin(u * 3.1 + v * 17 + sin(u * 7) * 0.8) * 1.7 + sin(u * 11 - v * 31) * 0.5 - 0.5);
      const c = cl > 0.35 ? (v > 0.55 ? (z < 0.5 ? 'cream' : 'gold') : z < 0.6 ? 'pink' : 'rose') : v > 0.8 ? (z < 0.6 ? 'gold' : 'orange') : v > 0.55 ? (z < 0.5 ? 'rose' : 'orange') : v > 0.28 ? (z < 0.5 ? 'violet' : 'rose') : z < 0.6 ? 'blue' : 'violet';
      dot(B, c, u * half * R, (v - 0.5) * skyH, 0.6 + r() ** 5 * 1.5, 0.16 + 0.5 * z * z + 0.4 * cl);
    }
    cut(B, W2); B.all((x) => { x.globalCompositeOperation = 'destination-in'; const g = x.createLinearGradient(0, -skyH / 2, 0, skyH / 2); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.18, 'rgba(0,0,0,.28)'); g.addColorStop(0.5, '#000'); x.fillStyle = g; x.fillRect(-W2, -skyH, W2 * 2, skyH * 2); });
  }));
  const sun = bake(E, sr * 7, sr * 7, (B) => {
    B.ctx.globalCompositeOperation = 'lighter'; dot(B, 'orange', 0, 0, sr * 3.4, 0.75); dot(B, 'gold', 0, 0, sr * 2, 0.8);
    const p = new Path2D(); p.arc(0, 0, sr, 0, TAU); B.ctx.globalCompositeOperation = 'source-over'; B.ctx.fillStyle = '#ffdf9e'; B.ctx.fill(p);
    grain(B, p, [-sr, -sr, sr, sr], 2.4 * d, (x, y, z) => [z < 0.5 ? 'cream' : 'gold', 0.4, 0.3 + 0.35 * z], 0.05);
  });
  const rays = bake(E, R * 3, R * 3, (B) => { B.ctx.globalCompositeOperation = 'lighter'; for (let k = 0; k < 17; k++) { const an = (k / 17) * TAU + r() * 0.16, w = 0.05 + r() * 0.07; for (let n = 0; n < 520 * d; n++) { const q = r() ** 0.7, b = an + (r() + r() - 1) * w; dot(B, n % 4 ? 'gold' : 'cream', cos(b) * q * R * 1.45, sin(b) * q * R * 1.45, 0.6 + r() * 0.9, 0.36 * (1 - q) * ease(q * 6)); } } });
  // 霧をはさんで、三つの山なみ。遠いほど明るく、かすむ
  const hills = [[0.3, 0.17, 3.1, '#7a4c6c', ['rose', 'pink', 'violet'], 0.62], [0.17, 0.14, 1.2, '#4c3a66', ['violet', 'ink', 'rose'], 0.46], [0.07, 0.09, 5.4, '#26364c', ['teal', 'ink', 'green'], 0.36]].map(([base, amp, sd, bg, cols, lum], q) => bake(E, half * R * 2, R * 0.62, (B) => {
    const top = (x) => R * 0.3 - R * (base + amp * (sin(x / R * 1.7 + sd) * 0.55 + sin(x / R * 3.9 + sd * 2) * 0.28 + sin(x / R * 9 + sd) * 0.07)), p = new Path2D(); p.moveTo(-half * R, R * 0.3); for (let i = 0; i <= 120; i++) { const x = lerp(-half * R, half * R, i / 120); p.lineTo(x, top(x)); } p.lineTo(half * R, R * 0.3); p.closePath();
    B.ctx.fillStyle = bg; B.ctx.fill(p); grain(B, p, [-half * R, -R * 0.3, half * R, R * 0.3], 1.5 * d, (x, y, z) => { const e = clamp(1 - (y - top(x)) / (R * 0.05)); return [cols[z < 0.5 ? 0 : z < 0.8 ? 1 : 2], 0.4, (0.1 + 0.3 * z) * lum + 0.42 * e * ease(1.2 - abs(x) / R) * (1 - q * 0.2)]; }, 0.3); cut(B, half * R);
  }));
  const water = bake(E, half * R * 2, R * 0.82, (B) => { const c = B.ctx, g = c.createLinearGradient(0, -R * 0.41, 0, R * 0.41); g.addColorStop(0, '#6a4452'); g.addColorStop(0.4, '#2c3a58'); g.addColorStop(1, 'rgba(8,14,30,0)'); c.fillStyle = g; c.fillRect(-half * R, -R * 0.41, half * R * 2, R * 0.82); c.globalCompositeOperation = 'lighter'; for (let n = 0; n < 9000 * d; n++) { const v = r() ** 1.3, u = r() * 2 - 1, z = r(); dot(B, z < 0.3 ? 'rose' : z < 0.5 ? 'gold' : z < 0.75 ? 'violet' : 'sky', u * half * R, (v - 0.5) * R * 0.82, 0.55 + r() * 0.6, (0.12 + 0.3 * r()) * (1 - v * 0.8)); } cut(B, half * R); });
  const path = glints(E, R * 0.52, R * 0.76, 408, ['gold', 'cream', 'orange'], 13000 * d, true), shine = glints(E, half * R, R * 0.76, 409, ['pink', 'gold', 'white'], 6000 * d, false);
  const mist = [0, 1, 2].map(() => bake(E, R * 2.6, R * 0.3, (B) => { B.ctx.globalCompositeOperation = 'lighter'; for (let n = 0; n < 5200 * d; n++) { const u = (r() + r() + r() - 1.5) / 1.5, v = (r() + r() + r() - 1.5) / 1.5; dot(B, ['cream', 'pink', 'white'][n % 3], u * R * 1.25, v * R * 0.13 + sin(u * 5) * R * 0.018, 0.6 + r() * 1.1, 0.42 * (1 - abs(u))); } }));
  // 手前の花。白い花びらと金の芯、葉には露
  const bloom = [['white', 'cream', '#8a8fa6'], ['pink', 'white', '#a86a86'], ['violet', 'pink', '#6e5a9c']].map(([c1, c2, bg]) => bake(E, R * 0.3, R * 0.3, (B) => { const s = R * 0.1; for (let k = 0; k < 9; k++) { const p = new Path2D(); p.addPath(shape('M0 .1C.34 -.2 .3 -.86 0 -1C-.3 -.86 -.34 -.2 0 .1Z', s)); B.ctx.save(); B.ctx.rotate((k / 9) * TAU); B.ctx.scale(1, 0.98); B.ctx.globalCompositeOperation = 'source-over'; B.ctx.globalAlpha = 1; B.ctx.fillStyle = bg; B.ctx.fill(p); grain(B, p, [-s * 0.34, -s, s * 0.34, s * 0.1], 2.6 * d, (x, y, z) => [z < 0.6 ? c1 : c2, 0.4, 0.24 + 0.36 * z * clamp(-y / s + 0.35) + 0.12 * clamp(-x / s + 0.3)], 0.2); B.ctx.restore(); } const p = new Path2D(); p.arc(0, 0, s * 0.27, 0, TAU); B.ctx.globalCompositeOperation = 'source-over'; B.ctx.fillStyle = '#a86c1e'; B.ctx.fill(p); grain(B, p, [-s * 0.3, -s * 0.3, s * 0.3, s * 0.3], 3 * d, (x, y, z) => [z < 0.7 ? 'gold' : 'cream', 0.4, 0.3 + 0.5 * z * clamp(0.7 - (x + y) / s)], 0.2); }, true));
  const n = wide ? 34 : 17, stalks = Array.from({ length: n }, (_, i) => { const u = (i + 0.5) / n * 2 - 1, e = abs(u); return { x: cx + (u + (r() - 0.5) * 0.05) * half * R * 0.96, h: R * (0.2 + 0.34 * e ** 1.6 + 0.12 * r()) * (e < 0.3 ? 0.66 : 1), k: (0.5 + 0.5 * r()) * (e < 0.3 ? 0.75 : 1), v: (r() * 3) | 0, j: r() * TAU, o: r(), a: side(u * 0.93), g: Array.from({ length: 5 }, () => [r() - 0.5, 0.4 + r() * 0.7]) }; }).sort((p, q) => p.o - q.o);
  const by = cy + R * (wide ? 1.06 : 1.12), motes = makeAir(150 * d, ['gold', 'cream', 'rose', 'white'], 410), stars = starField(E, d, 411, 0.35);
  return baked((t, a) => {
    const { ctx } = E, up = ease(t / 8.5), sy = hy + sr * 0.75 - up * R * 0.56;
    stars(t, a * (1 - 0.7 * up)); ctx.globalCompositeOperation = 'source-over';
    stamp(E, sky[0], cx, hy - skyH / 2, a * (0.42 + 0.58 * up)); ctx.globalCompositeOperation = 'lighter'; stamp(E, sky[1], cx, hy - skyH / 2, a * (0.5 + 0.42 * up) * (0.88 + 0.12 * sin(t * 0.6)));
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, E.W, hy); ctx.clip(); ctx.globalCompositeOperation = 'lighter'; stamp(E, rays, cx, sy, a * ease((up - 0.2) * 1.5) * 0.9, t * 0.018); ctx.globalCompositeOperation = 'source-over'; stamp(E, sun, cx, sy, a); ctx.restore();
    hills.forEach((s, i) => { ctx.globalCompositeOperation = 'source-over'; stamp(E, s, cx, hy - R * 0.3, a); ctx.globalCompositeOperation = 'lighter'; stamp(E, mist[i], cx + sin(t * 0.13 + i * 2) * R * 0.3 + (i - 1) * R * 0.7, hy - R * (0.16 - i * 0.055), a * (0.95 - 0.3 * up), 0, wide ? 1.3 : 0.8, 1); });
    ctx.globalCompositeOperation = 'source-over'; stamp(E, water, cx, hy + R * 0.41, a); shine(t, a * 0.8, cx, hy); path(t, a * (0.35 + 0.65 * up), cx, hy);
    ctx.globalCompositeOperation = 'lighter'; dot(E, 'gold', cx, sy, R * 1.5, a * 0.16 * up); stamp(E, mist[1], cx - t * R * 0.03, hy + R * 0.03, a * 0.8, 0, wide ? 1.7 : 0.85, 0.8);
    for (const q of stalks) {
      const w = sin(t * 0.7 - q.x / R * 0.9 + q.j * 0.12) * 0.055, X = (u) => q.x + (w + 0.03 * sin(q.j)) * u * u * q.h * 1.6, Y = (u) => by - u * q.h; ctx.globalCompositeOperation = 'lighter';
      for (let i = 0, m = Math.round(q.h / 2.4); i < m; i++) { const u = i / m; dot(E, i % 3 ? 'green' : 'teal', X(u), Y(u), 1.45 * E.k, a * q.a * (0.35 + 0.6 * u)); }
      for (const [gx, gl] of q.g) for (let i = 0; i < 16; i++) { const u = i / 16; dot(E, i % 2 ? 'green' : 'teal', q.x + gx * R * 0.16 + (gx * 0.6 + w * 2) * u * u * q.h * gl, by - u * q.h * gl * 0.8, (1.2 - 0.7 * u) * E.k, a * q.a * 0.75 * (0.35 + u)); }
      const dw = 0.5 + 0.5 * sin(t * 0.9 + q.j); dot(E, 'white', q.x + q.g[0][0] * R * 0.2, by - q.h * 0.55, 2.6 * E.k, a * q.a * (0.35 + 0.5 * dw)); // 葉の露
      ctx.globalCompositeOperation = 'source-over'; stamp(E, bloom[q.v], X(1), Y(1), a * q.a, w * 2 + sin(q.j) * 0.3, q.k * (0.82 + 0.18 * up), q.k * 0.72 * (0.82 + 0.18 * up));
    }
    drawAir(E, motes, t, a * (0.5 + 0.6 * up), -0.016);
  });
};
