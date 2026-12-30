// 季節の絵「carp」。その日に、この1枚だけを読む（season.js）
import { clamp, twinkle, stage, ease, sin, lerp, bake, grain, abs, cos, TAU, shape, dot, makeAir, baked, drawAir, stamp } from './season-kit.js';

// 横に長い絵を、細いたての帯に分けて、波の高さだけずらして置く
function ribbon(E, s, x, y, a, wave) {
  const { ctx } = E;
  const step = Math.max(1, Math.round(1.5 * E.dpr));
  const x0 = Math.round(x * E.dpr);
  [s.c, ...s.lit].forEach((c, i) => {
    ctx.globalCompositeOperation = i ? 'lighter' : 'source-over';
    ctx.globalAlpha = clamp(i ? a * twinkle(s, i, E.now) : a);
    for (let p = 0; p < c.width; p += step) {
      const w = Math.min(step, c.width - p);
      ctx.drawImage(c, p, 0, w, c.height, (x0 + p) / E.dpr, y - s.h / 2 + wave(p / c.width), w / E.dpr, s.h);
    }
  });
}

export default (E, d) => {
  // 竿の先の風車と、風をはらんで泳ぐ3匹の鯉のぼり
  const { cx, cy, R, wide } = stage(E);
  const L = R * (wide ? 1.9 : 1.62);
  const x0 = cx - L * 0.5;
  const top = cy - R * 0.92;
  const wideAt = (u) => (u < 0.82 ? 0.112 - 0.05 * ease(u / 0.82) + 0.012 * sin(u * 3.4) : lerp(0.062, 0.135, ease((u - 0.82) / 0.18)));
  const fish = [[1, ['blue', 'sky', 'white'], '#232c4c', 'ink'], [0.86, ['rose', 'cream', 'cream'], '#8a2234', 'red'], [0.72, ['sky', 'white', 'white'], '#1d4c86', 'blue']].map(([k, c, bg, base], i) => {
    const S = L * k;
    return { k, S, i, s: bake(E, S, S * 0.34, (B) => {
      const q = B.ctx;
      q.translate(-S / 2, 0); B.ox = -S / 2;
      const p = new Path2D();
      for (let n = 0; n <= 60; n++) p.lineTo((n / 60) * S, -wideAt(n / 60) * S);
      p.quadraticCurveTo(S * 0.97, -S * 0.03, S * 0.925, 0);
      p.quadraticCurveTo(S * 0.97, S * 0.03, S, wideAt(1) * S);
      for (let n = 60; n >= 0; n--) p.lineTo((n / 60) * S, wideAt(n / 60) * S);
      p.closePath();
      const g = q.createLinearGradient(0, -S * 0.11, 0, S * 0.11);
      g.addColorStop(0, bg); g.addColorStop(0.62, bg); g.addColorStop(1, '#cfc9bd');
      q.fillStyle = g; q.fill(p);
      grain(B, p, [0, -S * 0.14, S, S * 0.14], 0.8 * d, (x, y, z) => {
        const u = x / S, v = y / S / wideAt(u);
        const row = Math.floor(u * 20), h = (((v * 3.1 + (row % 2) * 0.5) % 1) + 1) % 1 - 0.5; // うろこ：ずらして並べた弧
        const arc = u > 0.25 && u < 0.8 ? clamp(1 - abs((u * 20) % 1 - 0.86 + h * h * 2.7) * 7) : 0;
        const fin = u > 0.82 ? clamp(cos(v * 26) * 1.6 - 0.2) * 0.8 : 0;
        const gill = clamp(1 - abs(u - 0.215 - 0.03 * (1 - v * v)) * 90);
        const lip = u < 0.035;
        const hi = clamp(1 - abs(v + 0.45) * 3) * 0.22;
        return [lip || v > 0.6 ? c[2] : arc > 0.3 || fin > 0.4 || gill > 0.3 ? c[1] : z > 0.8 ? c[0] : base, 0.36 + z * 0.4, 0.08 + 0.16 * z + 0.85 * arc + 0.45 * fin + 0.5 * gill + (lip ? 0.35 : 0) + hi + 0.25 * abs(v) ** 8];
      });
      q.globalCompositeOperation = 'source-over'; q.globalAlpha = 1;
      for (const [f, m] of [['#f7f3e6', 0.04], ['#10162a', 0.025], ['#ffffff', 0.008]]) { q.fillStyle = f; q.beginPath(); q.arc(S * (m < 0.01 ? 0.123 : 0.13), -S * (m < 0.01 ? 0.04 : 0.03), S * m, 0, TAU); q.fill(); }
    }) };
  });
  const PW = R * 0.2;
  const wheel = bake(E, PW * 2.2, PW * 2.2, (B) => { for (let m = 0; m < 10; m++) { B.ctx.save(); B.ctx.rotate((m / 10) * TAU); const p = shape('M0 0C.2 -.3 .26 -.8 0 -1C-.06 -.7 -.06 -.3 0 0Z', PW); B.ctx.globalCompositeOperation = 'source-over'; B.ctx.globalAlpha = 1; B.ctx.fillStyle = m % 2 ? '#a8752c' : '#a3452a'; B.ctx.fill(p); grain(B, p, [-PW * 0.1, -PW, PW * 0.25, 0], 1.8 * d, (x, y, z) => [m % 2 ? 'gold' : 'orange', 0.4 + z * 0.3, 0.3 + 0.5 * z]); B.ctx.restore(); } });
  const pole = bake(E, 10, R * 2.3, (B) => { B.ctx.globalCompositeOperation = 'lighter'; for (let n = 0; n < 1500; n++) { const u = n / 1500; dot(B, n % 3 ? 'cream' : 'gold', sin(n * 2.4) * 1.5, (u - 0.5) * R * 2.2, 0.6, 0.42 * (1 - u ** 4)); } });
  const dust = makeAir(150 * d, ['sky', 'white', 'cream'], 506);
  return baked((t, a) => {
    drawAir(E, dust, t, a * 0.9, 0.006);
    E.ctx.globalCompositeOperation = 'lighter';
    stamp(E, pole, x0 - 4, top + R * 1.05, a);
    E.ctx.globalCompositeOperation = 'source-over';
    stamp(E, wheel, x0 - 4, top - R * 0.02, a, t * 0.45);
    for (const f of fish) {
      const y = top + R * (0.42 + f.i * 0.55);
      // 絵を細いたての帯に分けて、波の高さだけずらす（なめらかに泳ぐ）
      ribbon(E, f.s, x0, y, a, (u) => (sin(u * 4.6 - t * 1.7 + f.i * 0.9) * 0.05 * (0.12 + u) + 0.03 * u * u) * f.S);
    }
  });
};
