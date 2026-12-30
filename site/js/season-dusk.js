// 季節の絵「dusk」：夕方17時から19時。家々の窓に、灯りがともっていく（season.js が、その時刻にこの1枚だけを読む）
import { stage, rng, dot, sin, lerp, clamp, ease, TAU, starField, bake, grain, stamp, baked, melt, duskSky, makeAir, drawAir } from './season-kit.js';
import { dust, noise, range, ridge, mix } from './season-dust.js';

export default (E, d) => {
  const { cx, cy, R, wide } = stage(E);
  if (!E.calm) E.T = 9.5;
  const r = rng(1719), X = R * (wide ? 2.15 : 1.05), stars = starField(E, d, 1720, 0.7), win = [];
  const sky = bake(E, X * 2.04, R * 2.4, (B) => { duskSky(B, X, -R * 1.18, R * 0.4, 1721, [[0, 'ink', 0.3], [0.3, 'blue', 0.3], [0.5, 'violet', 0.36], [0.7, 'rose', 0.4], [0.86, 'orange', 0.5]], 24000 * d); melt(B, X, R * 1.2, 0.18, 0.2, 0.2); });
  const town = bake(E, X * 2.04, R * 2.2, (B) => {
    const c = B.ctx;
    for (const [y0, amp, wd, sd, hi, lo, fog] of [[0.1, 0.42, 1.1, 5, [150, 104, 150], [58, 44, 100], [196, 116, 118]], [0.2, 0.3, 1.8, 17, [96, 78, 140], [30, 28, 74], [84, 66, 116]]]) { const t = ridge(sd, R, amp, wd); range(B, X, R * 0.9, (x) => R * y0 + t(x), { hi, lo, fog, seed: sd, S: R, deep: 0.36, glint: 0.6 }); }
    const nz = noise(88), wallC = [[70, 66, 118], [62, 62, 116], [54, 54, 106]], roofC = [[150, 96, 140], [168, 98, 128], [120, 92, 158]]; let hn = 0;
    // 家なみ：奥から手前へ、3段
    for (const [y0, k, bg, roof, lum, n] of [[0.24, 0.62, '#232850', ['violet', 'rose'], 0.7, 15], [0.5, 0.88, '#1c2146', ['violet', 'rose'], 0.9, 11], [0.86, 1.25, '#141838', ['violet', 'pink'], 1, 8]]) {
      let x = -X * 1.02 + r() * R * 0.1; const m = wide ? n * 1.35 : n * 0.78, w0 = (X * 2) / m;
      while (x < X) {
        const w = w0 * (0.78 + 0.5 * r()), h = R * 0.24 * k * (0.75 + 0.6 * r()), base = y0 * R + R * 0.03 * sin(x / R * 3), t0 = base - h, rh = R * 0.12 * k * (0.7 + 0.6 * r()), p = new Path2D(), q = new Path2D(), flat = r() < 0.16;
        p.rect(x, t0, w * 0.94, h + R * 0.4); hn += 1; { const wc = wallC[hn % 3], x0 = x; dust(B, p, [x, t0, x + w, base + R * 0.4], (px, py) => { const u = (px - x0) / w, v = (py - t0) / h, l = lum * (0.42 + 0.5 * (1 - u)) * (0.72 + 0.5 * nz(px / R * 26, py / R * 40, 3)) * clamp(1.25 - v * 0.5) * (v < 0.12 ? 0.6 : 1); return [wc[0] * l, wc[1] * l, wc[2] * l]; }, { soft: 0.7, step: 2, seed: hn, glint: 0.25, spark: ['violet', 'pink'] }); }
        if (!flat) { q.moveTo(x - w * 0.06, t0); q.lineTo(x + w * 0.24, t0 - rh); q.lineTo(x + w * 0.72, t0 - rh); q.lineTo(x + w, t0); q.closePath(); { const rc = roofC[(hn * 7) % 3], x0 = x; dust(B, q, [x - w * 0.1, t0 - rh - 2, x + w * 1.04, t0 + 2], (px, py) => { const v = (py - t0 + rh) / rh, u = (px - x0) / w, tile = 0.72 + 0.4 * clamp(Math.sin(v * 24) * 1.4 + 0.2) * (0.6 + 0.8 * nz(px / R * 60, Math.floor(v * 3.8) * 7, 2)), l = lum * tile * (0.62 + 0.5 * (1 - u)); return mix([rc[0] * l, rc[1] * l, rc[2] * l], [255, 170, 150], clamp(0.3 - v * 1.6)); }, { soft: 0.9, step: 1.8, seed: hn + 40, glint: 0.7, spark: ['rose', 'pink', 'cream'] }); } c.globalCompositeOperation = 'lighter'; for (let n = 0; n < 70; n++) { const u = n / 69; dot(B, 'rose', lerp(x + w * 0.24, x + w * 0.72, u), t0 - rh, 0.9, 0.4 * lum); } if (r() < 0.4) { const ch = new Path2D(); ch.rect(x + w * 0.6, t0 - rh * 1.35, w * 0.09, rh * 0.6); dust(B, ch, [x + w * 0.58, t0 - rh * 1.4, x + w * 0.72, t0 - rh * 0.7], () => [96, 74, 122], { soft: 0.5, glint: 0.3 }); } }
        const nx = Math.max(1, Math.round(w / (R * 0.12 * k))), ny = Math.max(1, Math.round(h / (R * 0.17 * k))); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) if (r() < 0.68) { const ww = R * 0.05 * k, wh = R * 0.062 * k, wx = x + w * 0.94 * (i + 0.5) / nx, wy = t0 + h * (j + 0.5) / ny; if (Math.abs(wx) < X * 0.94) win.push({ x: wx, y: wy, w: ww, h: wh, k, c: r() < 0.72 ? 'gold' : r() < 0.6 ? 'orange' : 'cream', b: r(), j: r() * TAU, hide: 0 }); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.fillStyle = '#0c1028'; c.fillRect(wx - ww / 2, wy - wh / 2, ww, wh); for (const v of win) if (v.k < k && v.x > x - ww && v.x < x + w && v.y > t0 - rh * 0.8) v.hide = 1; }
        x += w * (0.98 + 0.22 * r());
      }
    }
    melt(B, X, R * 1.1, 0.16, 0, 0.14);
  });
  const lit = win.filter((q) => !q.hide).sort((a, b) => a.b - b.b); lit.forEach((q, i) => { q.t = -0.4 + 7.2 * (i / lit.length) ** 0.85; });
  const pane = Object.fromEntries(['gold', 'orange', 'cream'].map((c) => [c, bake(E, R * 0.1, R * 0.12, (B) => { const p = new Path2D(), w = R * 0.05, h = R * 0.062; p.rect(-w / 2, -h / 2, w, h); B.ctx.fillStyle = c === 'orange' ? '#f09a50' : '#ffd48a'; B.ctx.fill(p); grain(B, p, [-w / 2, -h / 2, w / 2, h / 2], 4 * d, (x, y, z) => [z < 0.6 ? c : 'cream', 0, 0.2 + 0.4 * z], 0); B.ctx.globalCompositeOperation = 'source-over'; B.ctx.globalAlpha = 0.6; B.ctx.fillStyle = '#3a2418'; B.ctx.fillRect(-0.6, -h / 2, 1.2, h); B.ctx.fillRect(-w / 2, -h * 0.08, w, 1.1); }, true)])), air = makeAir(70 * d, ['cream', 'violet', 'gold'], 1722);
  return baked((t, a) => {
    const { ctx } = E, night = ease(t / 8);
    ctx.globalCompositeOperation = 'source-over'; stamp(E, sky, cx, cy, a * (1 - 0.5 * night)); stars(t, a * (0.15 + 0.85 * night));
    ctx.globalCompositeOperation = 'lighter'; const fy = cy - R * 0.62; dot(E, 'white', cx + X * 0.52, fy, R * 0.032, a * (0.3 + 0.7 * night)); dot(E, 'sky', cx + X * 0.52, fy, R * 0.13, a * 0.4 * night); // いちばん星
    ctx.globalCompositeOperation = 'source-over'; stamp(E, town, cx, cy, a);
    for (const q of lit) { const on = ease((t - q.t) / 1.1); if (on <= 0) continue; const x = cx + q.x, y = cy + q.y; ctx.globalCompositeOperation = 'source-over'; stamp(E, pane[q.c], x, y, a * on, 0, q.k); ctx.globalCompositeOperation = 'lighter'; dot(E, q.c === 'cream' ? 'gold' : q.c, x, y, R * 0.13 * q.k, a * on * (0.3 + 0.03 * sin(t + q.j))); }
    drawAir(E, air, t, a * 0.6, 0.008);
  });
};
