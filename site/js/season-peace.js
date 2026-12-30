// 季節の絵「peace」。その日に、この1枚だけを読む（season.js）
import { stage, bake, TAU, grain, clamp, abs, lerp, ease, makeAir, rng, dot, cos, sin, baked, stamp, drawAir } from './season-kit.js';
import { birdPose, birdParts } from './season-birds.js';
import { Figure } from './season-figure.js';

export default (E, d) => {
  // 白い鳩の群れが、画面の中ほどをゆっくり横切る。翼は、つけ根側と先の2枚の絵をつないで羽ばたかせる
  const { cx, cy, R, wide } = stage(E);
  const S = R * (wide ? 0.56 : 0.54);
  const chord = [0.6, 0.05];
  const body = bake(E, S * 2.2, S, (B) => {
    const pose = birdPose(0, 0, 'dove');
    new Figure(birdParts('dove').filter((p) => !p.wing).map((p) => ({ ...p, lum: p.id === 'beak' ? 1.6 : 1.75 })), pose, d * 1.15, 921).draw(B, pose, 0, 0, S, 0, 1);
    B.ctx.globalCompositeOperation = 'source-over'; B.ctx.globalAlpha = 1; B.ctx.fillStyle = '#1b2436'; B.ctx.beginPath(); B.ctx.arc(S * 0.545, -S * 0.205, S * 0.016, 0, TAU); B.ctx.fill();
  });
  const w = S * 0.62;
  const inner = bake(E, w * 1.1, w * 1.1, (B) => {
    const p = new Path2D(); p.moveTo(w / 2, -w / 2); p.lineTo(w / 2, w / 2); p.lineTo(-w / 2, w / 2);
    for (let n = 0; n < 5; n++) p.quadraticCurveTo(-w * 0.57, w * (0.5 - (n + 0.35) / 5), -w * 0.47, w * (0.5 - (n + 1) / 5)); // 後ろのふちは、羽の先のまるみ
    p.closePath();
    B.ctx.fillStyle = '#b4c4e4'; B.ctx.fill(p);
    grain(B, p, [-w * 0.55, -w / 2, w / 2, w / 2], 1.2 * d, (x, y, z) => { const u = 0.5 - x / w, v = y / w + 0.5, row = u < 0.3 ? 0 : u < 0.56 ? 1 : 2, q = (((v * 5 + row * 0.5) % 1) + 1) % 1, edge = clamp(1 - q * 7) + clamp(1 - abs(u - [0.3, 0.56, 9][row]) * 26); return [z < 0.7 ? 'white' : z < 0.9 ? 'cream' : 'sky', 0.38 + z * 0.36, clamp(0.2 + 0.3 * z + 0.2 * (1 - u) - 0.16 * edge)]; });
  });
  const outer = bake(E, w * 1.1, w * 1.45, (B) => {
    const H = w * 1.3;
    const p = new Path2D(); p.moveTo(w / 2, H / 2); p.bezierCurveTo(w * 0.52, H * 0.06, w * 0.34, -H * 0.36, w * 0.02, -H / 2);
    for (let n = 0; n < 8; n++) { const q = (n + 1) / 8, x = lerp(0.02, -0.5, q ** 0.8) * w, y = lerp(-0.5, 0.5, q) * H; p.quadraticCurveTo(x - w * 0.1, y - H * 0.115, x + (n < 7 ? w * 0.05 : 0), y); } // 風切り羽
    p.closePath();
    B.ctx.fillStyle = '#b4c4e4'; B.ctx.fill(p);
    grain(B, p, [-w * 0.6, -H / 2, w / 2, H / 2], 1.2 * d, (x, y, z) => { const an = Math.atan2(x - w * 0.42, H * 0.62 - y) * -5.4, q = ((an % 1) + 1) % 1, u = 0.5 - x / w; return [z < 0.7 ? 'white' : z < 0.88 ? 'cream' : 'sky', 0.38 + z * 0.36, clamp(0.2 + 0.3 * z + 0.2 * clamp(1 - u * 2) - 0.22 * clamp(1 - abs(q - 0.5) * 7) * ease(u * 3))]; });
  });
  const place = wide ? [[0.95, 0.05, 1], [-0.45, 0.62, 0.68], [-0.62, -0.56, 0.74], [-1.85, 0.1, 0.56], [2.3, 0.66, 0.46]] : [[0.4, 0, 1], [-0.7, 0.95, 0.62], [-0.8, -0.8, 0.66], [0.72, 1.45, 0.46]];
  const dust = makeAir(190 * d, ['white', 'sky', 'cream'], 13);
  const cloud = bake(E, R * 3.4, R * 1.1, (B) => { const r = rng(921); B.ctx.globalCompositeOperation = 'lighter'; for (let n = 0; n < 9000 * d; n++) { const an = r() * TAU, q = r() ** 0.7, m = (r() * 5) | 0; dot(B, n % 3 ? 'blue' : 'white', ((m - 2) * 0.52 + cos(an) * q * 0.62) * R, (sin(an) * q * (0.3 - abs(m - 2) * 0.06)) * R, 0.5 + r() * 0.4, 0.13 * (1 - q)); } });
  return baked((t, a) => {
    const { ctx } = E;
    ctx.globalCompositeOperation = 'lighter';
    stamp(E, cloud, cx - R * 0.5 - t * R * 0.02, cy + R * 0.62, a);
    stamp(E, cloud, cx + R * 0.7 - t * R * 0.014, cy - R * 0.5, a * 0.6, 0, 0.8);
    drawAir(E, dust, t, a * 0.9, 0.02);
    ctx.globalCompositeOperation = 'source-over';
    const go = (t - E.T / 2) * R * 0.085;
    place.forEach(([dx, dy, k], i) => {
      const ph = t * 1.75 + i * 1.35;
      const f = sin(ph);
      const g = sin(ph - 0.9);
      const s = S * k;
      const x = cx + go * (0.8 + k * 0.2) + dx * S;
      const y = cy - dy * S - sin(ph + 0.4) * s * 0.035;
      const al = a * (0.68 + 0.32 * k);
      const part = (pic, long, from, to, o) => { // 絵のよこを翼の幅、たてを翼の長さに合わせて置く
        ctx.save();
        ctx.globalAlpha = al * o;
        ctx.translate(x + (from[0] + chord[0] / 2 + to[0] / 2) * s, y - (from[1] + chord[1] / 2 + to[1] / 2) * s);
        ctx.transform((chord[0] * s) / w, (-chord[1] * s) / w, (-to[0] * s) / long, (to[1] * s) / long, 0, 0);
        ctx.drawImage(pic.c, -pic.w / 2, -pic.h / 2, pic.w, pic.h);
        ctx.restore();
      };
      const wing = (o, m, alpha) => {
        const a1 = 0.3 + f * 0.72;
        const a2 = a1 + g * 0.5 - 0.08;
        const p0 = [-0.31 + o, 0.06];
        const v1 = [-0.05 - cos(a1) * 0.1, sin(a1) * 0.56 * m];
        const p1 = [p0[0] + v1[0], p0[1] + v1[1]];
        const v2 = [-0.26 - cos(a2) * 0.2, sin(a2) * 0.8 * m];
        part(outer, w * 1.3, p1, v2, alpha);
        part(inner, w, p0, v1, alpha);
      };
      wing(0.13, 0.88, 0.62);
      stamp(E, body, x, y, al, 0, k);
      wing(0, 1, 1);
    });
  });
};
