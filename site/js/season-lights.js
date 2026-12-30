// 季節の絵「lights」：ろうそくから、ランプ、電球、街灯、街の窓へ。灯りが、となりへ移っていく。その日に、この1枚だけを読む（season.js）
import { stage, rng, dot, sin, lerp, clamp, ease, starField, bake, stamp, baked, shape, flame } from './season-kit.js';
import { dust, noise, mix } from './season-dust.js';

export default (E, d) => {
  const { cx, cy, R, wide } = stage(E);
  if (!E.calm) E.T = 10;
  const r = rng(516), stars = starField(E, d, 517, 0.5), S = R * (wide ? 0.68 : 0.54), nz = noise(518), gy = R * 0.46;
  const xs = [-2, -1, 0, 1, 2].map((k) => (k - 0.1) * S * 0.76);
  const TONE = { cream: [250, 232, 198], gold: [246, 196, 116], amber: [190, 122, 66], ink: [74, 88, 140], sky: [140, 170, 214], violet: [112, 98, 168] };
  const piece = (B, f, bg, cols, lum = 1) => { const p = typeof f === 'string' ? shape(f, S) : f; dust(B, p, [-S * 0.6, -S * 2.1, S * 0.6, S * 0.1], (x, y) => { const n = nz(x / S * 12 + 9, y / S * 26 + 60, 3), l = (0.42 + 0.7 * n) * (0.62 + 0.55 * clamp(0.55 + x / S * 1.4)) * lum; const k = mix(TONE[cols[0]], TONE[cols[1]], n); return [k[0] * l, k[1] * l, k[2] * l]; }, { soft: 0.5, step: 1.5, seed: Math.round(lum * 9) + cols[0].length, glint: 0.8 }); return p; };
  const box = (x, y, w, h) => `M${x} ${y}L${x + w} ${y}L${x + w} ${y + h}L${x} ${y + h}Z`, BW = S * 1.4, BH = S * 3.9, off = -S * 0.85; // 絵の原点は、足もとから少し上
  const mk = (f) => bake(E, BW, BH, (B) => { B.ctx.translate(0, -off); f(B); });
  const win = []; const body = [
    mk((B) => { piece(B, 'M-.1 -.42C-.04 -.45 .05 -.44 .1 -.42L.1 0L-.1 0Z', '#e6d6b4', ['cream', 'cream'], 1.1); piece(B, 'M-.26 -.03C-.1 .03 .1 .03 .26 -.03L.2 .06L-.2 .06Z', '#8a5a2c', ['amber', 'gold']); B.ctx.strokeStyle = '#2a1a10'; B.ctx.lineWidth = 1.4; B.ctx.beginPath(); B.ctx.moveTo(0, -S * 0.43); B.ctx.lineTo(0, -S * 0.5); B.ctx.stroke(); }),
    mk((B) => { piece(B, 'M-.22 -.24C-.26 -.1 -.2 0 -.16 .05L.16 .05C.2 0 .26 -.1 .22 -.24Z', '#7a4a24', ['amber', 'gold']); piece(B, box(-0.13, -0.33, 0.26, 0.09), '#b08038', ['gold', 'amber']); const g = shape('M-.12 -.33C-.24 -.5 -.2 -.66 -.09 -.76L-.08 -1L.08 -1L.09 -.76C.2 -.66 .24 -.5 .12 -.33Z', S); B.ctx.globalCompositeOperation = 'lighter'; B.ctx.globalAlpha = 0.14; B.ctx.fillStyle = '#cfe0ff'; B.ctx.fill(g); B.ctx.globalAlpha = 0.6; B.ctx.strokeStyle = 'rgba(214,230,255,.8)'; B.ctx.lineWidth = 1; B.ctx.stroke(g); }),
    mk((B) => { B.ctx.strokeStyle = '#8a6a44'; B.ctx.lineWidth = 1.6; B.ctx.beginPath(); B.ctx.moveTo(0, -S * 2.6); B.ctx.lineTo(0, -S * 1.12); B.ctx.stroke(); piece(B, box(-0.08, -1.14, 0.16, 0.16), '#8a6a3a', ['gold', 'amber']); const g = shape('M-.07 -.98C-.1 -.9 -.24 -.84 -.24 -.64C-.24 -.5 -.13 -.4 0 -.4C.13 -.4 .24 -.5 .24 -.64C.24 -.84 .1 -.9 .07 -.98Z', S); B.ctx.globalCompositeOperation = 'lighter'; B.ctx.globalAlpha = 0.16; B.ctx.fillStyle = '#ffe9c0'; B.ctx.fill(g); B.ctx.globalAlpha = 0.6; B.ctx.strokeStyle = 'rgba(255,240,214,.8)'; B.ctx.lineWidth = 1; B.ctx.stroke(g); }),
    mk((B) => { piece(B, box(-0.03, -1.5, 0.06, 1.52), '#2c3648', ['ink', 'sky']); piece(B, 'M-.14 .03L-.07 -.12L.07 -.12L.14 .03Z', '#2c3648', ['ink', 'sky']); piece(B, 'M-.17 -1.9L.17 -1.9L.1 -2.02L-.1 -2.02Z', '#2c3648', ['ink', 'sky']); const g = shape('M-.15 -1.9L.15 -1.9L.09 -1.5L-.09 -1.5Z', S); B.ctx.globalCompositeOperation = 'lighter'; B.ctx.globalAlpha = 0.16; B.ctx.fillStyle = '#ffe0a8'; B.ctx.fill(g); B.ctx.globalAlpha = 0.6; B.ctx.strokeStyle = 'rgba(200,214,240,.7)'; B.ctx.lineWidth = 1.2; B.ctx.stroke(g); }),
    mk((B) => { for (const [x, w, h] of [[-0.46, 0.3, 1.15], [0.18, 0.3, 1.5], [-0.17, 0.36, 2.0]]) { piece(B, box(x, -h, w, h + 0.03), '#1b2446', ['ink', 'violet'], 0.7, 1.5); for (let i = 0; i < 3; i++) for (let j = 0; j < h / 0.17 - 1; j++) if (r() < 0.72) { const q = [(x + w * (i + 0.5) / 3) * S, (-h + 0.12 + j * 0.17) * S, r()]; if (x !== -0.17 && Math.abs(q[0]) < S * 0.19 && q[1] > -2 * S) continue; win.push(q); } } }),
  ];
  const cap = [[-0.5, 0], [-0.52, 1], [-0.64, 2], [-1.7, 3], [-1.1, 4]].map(([y]) => y * S), fire = flame(E, S * 0.2, d), T0 = 0.5, DT = 1.45, on = (i, t) => (E.calm ? 1 : ease((t - T0 - i * DT) / 1.1));
  const ground = bake(E, R * 4.4, R * 0.3, (B) => { const q = rng(9); B.ctx.globalCompositeOperation = 'lighter'; const X = R * (wide ? 2 : 1); for (let i = 0; i < 5200 * d; i++) { const u = q() * 2 - 1, z = q(); dot(B, z < 0.6 ? 'amber' : z < 0.85 ? 'gold' : 'violet', u * X, (q() ** 2 - 0.4) * R * 0.2, 0.6 + 0.6 * z, 0.4 * z * (1 - u * u)); } });
  const spark = Array.from({ length: Math.round(150 * d) }, () => [r(), r() * 2 - 1, r()]);
  return baked((t, a) => {
    const { ctx } = E, by = cy + gy; stars(t, a); ctx.globalCompositeOperation = 'lighter'; stamp(E, ground, cx, by + R * 0.06, a);
    xs.forEach((x, i) => { const k = on(i, t), px = cx + x, py = by + cap[i], b = 0.95 + 0.05 * sin(t * 1.1 + i * 2); ctx.globalCompositeOperation = 'lighter'; if (k > 0) { dot(E, i === 4 ? 'gold' : 'orange', px, py, S * [1.1, 1.2, 1.4, 1.5, 1.7][i], a * k * 0.34 * b); ctx.save(); ctx.translate(px, by + R * 0.02); ctx.scale(1, 0.18); dot(E, 'gold', 0, 0, S * 1.3, a * k * 0.5); ctx.restore(); } ctx.globalCompositeOperation = 'source-over'; stamp(E, body[i], px, by + off, a * (0.55 + 0.45 * k)); if (k <= 0) return; ctx.globalCompositeOperation = 'lighter';
      if (i < 2) stamp(E, fire, px, by - S * (i ? 0.36 : 0.45), a * k * b, sin(t * 1.2 + i) * 0.04, k * (i ? 1.05 : 1));
      if (i === 2) { dot(E, 'gold', px, py, S * 0.42, a * k * 0.85 * b); dot(E, 'white', px, py, S * 0.17, a * k); }
      if (i === 3) { dot(E, 'gold', px, py, S * 0.36, a * k * 0.9 * b); dot(E, 'white', px, py, S * 0.14, a * k); }
      if (i === 4) for (const [wx, wy, z] of win) { const o = a * ease((t - T0 - i * DT - z * 1.8) / 0.8 + (E.calm ? 9 : 0)); if (o > 0) { dot(E, 'gold', px + wx, by + wy, S * 0.1, o * 0.6); ctx.globalAlpha = clamp(o); ctx.fillStyle = z < 0.7 ? '#ffdc9a' : '#ffb870'; ctx.fillRect(px + wx - S * 0.026, by + wy - S * 0.034, S * 0.052, S * 0.068); } }
    });
    for (let i = 0; i < 4 && !E.calm; i++) { const u = (t - T0 - i * DT - 0.75) / (DT - 0.45); if (u <= 0 || u >= 1.35) continue; for (const [b, w, z] of spark) { const v = clamp(u * 1.25 - b * 0.4); if (v <= 0 || v >= 1) continue; const e = ease(v), x = lerp(xs[i], xs[i + 1], e), y = lerp(cap[i], cap[i + 1], e) - sin(v * Math.PI) * S * 0.26; dot(E, z < 0.7 ? 'gold' : 'cream', cx + x + w * S * 0.05 * sin(v * 9 + z * 9), by + y + w * S * 0.07 * (1 - v), (1 + 1.6 * z) * E.k, a * sin(v * Math.PI) * 0.8); } } // 光の粒が、弧をえがいて、となりの灯りへ
  });
};
