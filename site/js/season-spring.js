// 季節の絵「spring」。その日に、この1枚だけを読む（season.js）
import { stage, rng, bake, TAU, shape, grain, abs, clamp, sqrt, dot, cos, sin, hypot, makeAir, baked, drawAir, stamp, ease } from './season-kit.js';

export default (E, d) => {
  // 花の輪がゆっくり開き、まん中で2匹の蝶が舞う
  const { cx, cy, R, wide } = stage(E);
  const r = rng(321);
  const F = R * 0.2;
  const kinds = [['pink', 'rose', '#8a3f5c', 5], ['gold', 'cream', '#8f6a22', 8], ['violet', 'sky', '#4c3f8f', 6], ['white', 'cream', '#6d7796', 7], ['orange', 'gold', '#8f4a20', 6]].map(([c1, c2, bg, n], i) => bake(E, F * 2.4, F * 2.4, (B) => {
    const c = B.ctx;
    for (const [m0, len, w] of [[0, 1, 0.42], [0.5, 0.72, 0.34]]) for (let m = 0; m < n; m++) {
      const an = ((m + m0) / n) * TAU;
      c.save();
      c.rotate(an);
      const p = shape(`M0 0C${w} ${-len * 0.25} ${w * 1.15} ${-len * 0.8} ${w * 0.3} ${-len}Q0 ${-len * 0.9} ${-w * 0.3} ${-len}C${-w * 1.15} ${-len * 0.8} ${-w} ${-len * 0.25} 0 0Z`, F);
      const g = c.createLinearGradient(0, 0, 0, -F * len);
      g.addColorStop(0, '#2c2438'); g.addColorStop(1, bg);
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = 0.96; c.fillStyle = g; c.fill(p);
      grain(B, p, [-F * w, -F * len, F * w, 0], 1.1 * d, (x, y, z) => { const u = -y / F / len, e = abs(x) / (F * w); return [z < u ? c1 : c2, 0.36 + z * 0.36, 0.14 + 0.4 * u * z + 0.45 * e ** 3 + 0.2 * clamp(1 - e * 9)]; });
      c.restore();
    }
    c.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 150; k++) { const q = sqrt(k / 150) * F * 0.2, b = k * 2.399963; dot(B, k % 4 ? 'gold' : 'orange', cos(b) * q, sin(b) * q, 0.55, 0.75); }
  }));
  const leaf = bake(E, F * 2, F * 0.8, (B) => {
    const p = shape('M-1 0C-.5 -.42 .4 -.4 1 0C.4 .4 -.5 .42 -1 0Z', F);
    B.ctx.globalAlpha = 0.95; B.ctx.fillStyle = '#1d4a3a'; B.ctx.fill(p);
    grain(B, p, [-F, -F * 0.4, F, F * 0.4], 1 * d, (x, y, z) => [z < 0.6 ? 'green' : 'teal', 0.36 + z * 0.3, 0.12 + 0.3 * z + 0.5 * clamp(1 - abs(y) / F * 26) + 0.25 * clamp(1 - abs((x / F * 7 + abs(y) / F * 7) % 1) * 5)]);
  }, true);
  const W = R * 0.36;
  const fore = 'M0 -.05C.25 -1.15 1.35 -1.1 1.05 -.3Q.6 -.1 0 .08Z';
  const hind = 'M0 0C1 .05 .95 .85 .35 .8Q.12 .5 0 .1Z';
  const wing = (c1, c2, bg) => bake(E, W * 2.6, W * 2.6, (B) => {
    for (const f of [hind, fore]) {
      const p = shape(f, W);
      B.ctx.globalCompositeOperation = 'source-over'; B.ctx.globalAlpha = 0.94; B.ctx.fillStyle = bg; B.ctx.fill(p);
      grain(B, p, [0, -W * 1.2, W * 1.35, W], 1.1 * d, (x, y, z) => { const q = hypot(x, y) / W, an = Math.atan2(y, x), vein = clamp(1 - abs(((an * 5) % 1 + 1) % 1 - 0.5) * 12); return [vein > 0.4 || q > 1.02 ? 'cream' : z < q * 0.7 ? c1 : c2, 0.34 + z * 0.34, 0.15 + 0.28 * z + 0.4 * vein + 0.35 * clamp(q - 0.75)]; });
      B.ctx.globalCompositeOperation = 'lighter'; B.ctx.globalAlpha = 0.5; B.ctx.strokeStyle = 'rgba(255,240,214,.7)'; B.ctx.lineWidth = 0.7; B.ctx.stroke(p);
    }
  });
  const body = bake(E, W * 0.4, W * 1.6, (B) => { B.ctx.globalCompositeOperation = 'lighter'; for (let n = 0; n < 220; n++) { const u = n / 220; dot(B, n % 3 ? 'cream' : 'gold', sin(n * 2.4) * W * 0.035 * sin(Math.PI * u), (u - 0.45) * W * 0.95, 0.6, 0.6); } for (const m of [-1, 1]) for (let n = 0; n < 40; n++) { const u = n / 40; dot(B, 'cream', m * W * 0.17 * u * u, -W * (0.42 + 0.3 * u), 0.5, 0.6); } });
  const flies = [[wing('sky', 'violet', '#25407c'), 0, 1], [wing('gold', 'orange', '#7a4a1c'), 2.6, 0.74]];
  const n = wide ? 22 : 16;
  const [rx, ry] = [R * (wide ? 1.62 : 0.8), R * (wide ? 0.78 : 0.8)];
  const ring = Array.from({ length: n }, (_, i) => { const an = (i / n) * TAU + 0.12; return { an, x: cos(an) * rx * (1 + (r() - 0.5) * 0.07), y: sin(an) * ry * (1 + (r() - 0.5) * 0.12), k: 0.62 + r() * 0.5, c: (i * 2 + (i % 3)) % 5, at: 0.15 + (i / n) * 1.5, j: r() * TAU }; });
  const dust = makeAir(130 * d, ['cream', 'gold', 'pink'], 322);
  return baked((t, a) => {
    const { ctx } = E;
    drawAir(E, dust, t, a * 0.9, -0.012);
    ctx.globalCompositeOperation = 'source-over';
    for (const q of ring) for (const m of [-1, 0, 1]) stamp(E, leaf, cx + q.x + cos(q.an + m * 1.3) * F * 0.9, cy + q.y + sin(q.an + m * 1.3) * F * 0.8, a * 0.85 * ease(t / 1.2), q.an + m * 1.2 + sin(t * 0.6 + q.j) * 0.04, 0.9);
    for (const q of ring) {
      const on = E.calm ? 1 : ease((t - q.at) / 2.4);
      stamp(E, kinds[q.c], cx + q.x, cy + q.y, a * (0.3 + 0.7 * on), q.j + sin(t * 0.45 + q.j) * 0.05 + (1 - on) * 0.5, q.k * (0.32 + 0.68 * on));
    }
    for (const [w, ph, k] of flies) {
      const p = t * 0.36 + (ph ? Math.PI : 0) + 0.5; // 向かい合って、ゆっくり回る
      const x = cx + cos(p) * rx * 0.36;
      const y = cy + sin(p) * ry * 0.3 + sin(t * 1.1 + ph) * R * 0.03;
      const f = 0.36 + 0.6 * (0.5 + 0.5 * cos(t * 3 + ph)); // ゆっくりした羽ばたき
      const tilt = 0.28 * cos(p * 0.9 + ph) + 0.22;
      for (const s of [-1, 1]) { ctx.globalCompositeOperation = 'source-over'; stamp(E, w, x, y, a, tilt, k * s * f, k); }
      ctx.globalCompositeOperation = 'lighter';
      stamp(E, body, x, y, a, tilt, k);
    }
  });
};
