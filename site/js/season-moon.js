// 季節の絵「moon」。その日に、この1枚だけを読む（season.js）
import { ease, lerp, cos, sin, rng, sqrt, hypot, TAU, curve, abs, clamp, dot } from './season-kit.js';
import { Figure } from './season-figure.js';

// ---- うさぎ ----
function rabbitParts() {
  const base = ['blue', 'violet', 'cream', 'white', 'ink']; // 白い毛の影は、うすい青むらさき
  const c = ['white', 'cream', 'white', 'pink'];
  const far = { colors: c, base, alpha: 0.72, lum: 2.2, solid: true };
  const fur = { base, lum: 2.1, solid: true }; // 毛の下地は明るめに、すき間なく塗る（うしろの草や文字が透けないように）
  return [
    { id: 'earF', ...far }, { id: 'F1', ...far }, { id: 'F2', ...far }, { id: 'B1', ...far }, { id: 'B2', ...far }, { id: 'B3', ...far },
    { id: 'tail', colors: ['white'], ...fur }, { id: 'loin', colors: c, ...fur }, { id: 'chest', colors: c, ...fur }, { id: 'neck', colors: c, ...fur },
    { id: 'f1', colors: c, ...fur }, { id: 'f2', colors: c, ...fur },
    { id: 'b1', colors: c, ...fur }, { id: 'b2', colors: c, ...fur }, { id: 'b3', colors: c, ...fur },
    { id: 'head', colors: c, ...fur }, { id: 'ear', colors: ['white', 'pink'], ...fur }, { id: 'eye', colors: ['red'], eye: '#c8414e' },
  ];
}

// ひと跳びの形。しゃがむ → 後ろ足で蹴る → 伸びて飛ぶ → 前足から着く → 後ろ足を前へ引きつける、を順になめらかにつなぐ。
// 角度は真下が 0、前がプラス。並びは：体の傾き・腰の高さ・背の丸み・もも・すね・後ろ足・前足の上・前足の下・耳
const HOP = [
  [0, 0.04, 0.36, 0.1, 0.95, -0.85, 1.45, -0.25, 0.3, -0.35],
  [0.2, 0.3, 0.47, 0.02, 0.1, -0.95, 0.15, 0.75, -0.2, -0.6],
  [0.34, 0.24, 0.74, -0.03, -0.6, -1.1, -0.85, 1.15, 0.7, -0.95],
  [0.54, -0.02, 0.86, -0.02, -0.7, -1.3, -1.25, 1.2, 1.1, -1.1],
  [0.74, -0.24, 0.66, 0.07, 0.3, -0.75, -0.1, 0.55, 0.35, -0.6],
  [0.88, -0.2, 0.46, 0.13, 1, -0.4, 1, 0.05, 0.12, -0.3],
  [1, 0.04, 0.36, 0.1, 0.95, -0.85, 1.45, -0.25, 0.3, -0.35],
];
function hopAt(h) {
  let k = 0;
  while (k < HOP.length - 2 && h >= HOP[k + 1][0]) k++;
  const w = ease((h - HOP[k][0]) / (HOP[k + 1][0] - HOP[k][0]));
  return HOP[k].map((v, n) => lerp(v, HOP[k + 1][n], w));
}

function rabbitPose(h) { // h：0〜1 のひと跳び。原点は地面
  const [, tilt, high, curl, th, sh, ft, fu, fl, er] = hopAt(h);
  const p = {};
  const [c, n] = [cos(tilt), sin(tilt)];
  const at = (x, y) => [x * c - y * n, high + x * n + y * c];
  const hip = at(-0.3, 0);
  const mid = at(-0.04, 0.05 + curl);
  const sho = at(0.24, 0.02);
  p.loin = [...hip, ...mid, 0.215, 0.19];
  p.chest = [...mid, ...sho, 0.185, 0.145];
  p.tail = [...at(-0.52, 0.08), ...at(-0.55, 0.1), 0.075, 0.065];
  const seg = (o, a, l) => [o[0] + sin(a) * l, o[1] - cos(a) * l];
  const hind = (names, dx, da) => {
    const a = [hip[0] + dx + 0.02, hip[1] - 0.05];
    const k = seg(a, th + da, 0.23);
    const q = seg(k, sh + da, 0.22);
    const e = seg(q, ft + da * 0.5, 0.2);
    p[names + '1'] = [...a, ...k, 0.15, 0.085];
    p[names + '2'] = [...k, ...q, 0.07, 0.045];
    p[names + '3'] = [...q, ...e, 0.045, 0.038];
  };
  const fore = (names, dx, da) => {
    const a = [sho[0] + dx, sho[1] - 0.06];
    const k = seg(a, fu + da, 0.17);
    p[names + '1'] = [...a, ...k, 0.07, 0.045];
    p[names + '2'] = [...k, ...seg(k, fl + da, 0.17), 0.043, 0.034];
  };
  hind('B', 0.07, 0.1);
  hind('b', 0, 0);
  fore('F', 0.07, 0.14);
  fore('f', 0, 0);
  // 頭は体が傾いても水平に近く保つ。耳は動きに少し遅れてなびく
  const hd = [sho[0] + 0.2, sho[1] + 0.21 - tilt * 0.12];
  p.neck = [...sho, ...hd, 0.13, 0.11];
  p.head = [...hd, hd[0] + 0.13, hd[1] - 0.045, 0.135, 0.085];
  const ear = (o, d) => { const e = [hd[0] - 0.04 + o, hd[1] + 0.09]; return [...e, e[0] + sin(er + d) * 0.36, e[1] + cos(er + d) * 0.36, 0.045, 0.034]; };
  p.ear = ear(0, 0);
  p.earF = ear(0.05, 0.16);
  p.eye = [hd[0] + 0.07, hd[1] + 0.03, hd[0] + 0.072, hd[1] + 0.03, 0.018, 0.018];
  return p;
}

export default (E, d) => {
  const r = rng(815);
  const R = Math.min(E.W, E.H) * 0.27;
  // 月：まるい粒の集まり。海（暗いところ）は自分で決めた位置に置く
  const maria = [[-0.35, -0.3, 0.3], [0.1, -0.42, 0.22], [0.32, -0.08, 0.26], [-0.12, 0.08, 0.24], [0.42, 0.3, 0.16], [-0.5, 0.16, 0.18]];
  const pts = Array.from({ length: (6400 * d) | 0 }, (_, i) => {
    const q = sqrt((i + 0.5) / (6400 * d)); const an = i * 2.399963 + r() * 0.22; const x = cos(an) * q; const y = sin(an) * q;
    const dark = maria.reduce((m, [mx, my, mr]) => Math.min(m, 0.2 + 0.8 * ease(hypot(x - mx, y - my) / mr / 1.3)), 1);
    return { x, y, b: dark * (0.55 + 0.45 * q), j: r() * TAU, z: r(), c: ['cream', 'gold', 'white', 'cream'][(r() * 4) | 0] };
  });
  // 丘：うさぎが走る地面。草とすすきは、この丘から生える
  const hill = (x) => E.H * (0.645 - 0.03 * sin((x / E.W) * Math.PI) + 0.006 * sin((x / E.W) * 9));
  const blades = Array.from({ length: E.W < 600 ? 90 : 190 }, () => ({ x: r(), h: 0.014 + r() * 0.03, l: r() * 2 - 1, j: r() * TAU, c: r() < 0.7 ? 'green' : 'teal' }));
  // すすきの株と、萩の枝。点の位置は先に決めておき、高いところほど風で大きく揺らす
  const H = Math.min(E.H, E.W * 1.5);
  const curve = (x, h, bend, u) => [x + bend * u * u, h * (u - 0.28 * abs(bend) * u * u * u)];
  const susuki = (cx, k, front) => {
    const p = [];
    const put = (x, y, c, s, al) => p.push({ x: x * H * k, y: y * H * k, c, s, al });
    // 葉：根もとから弓なりに伸び、先へいくほど細い
    for (let i = 0; i < 8; i++) {
      const side = i % 2 ? 1 : -1;
      const [len, out] = [0.09 + r() * 0.09, side * (0.035 + r() * 0.075)];
      const x0 = (r() - 0.5) * 0.02;
      for (let n = 0; n < 46; n++) {
        const u = n / 46;
        const x = x0 + out * u * u * 1.5;
        const y = len * (u * 1.25 - u * u * u * 0.62);
        const w = 0.0034 * sin(Math.PI * Math.min(1, u * 0.86 + 0.14));
        put(x - w, y, 'green', 1.25 * (1 - u * 0.45), 0.42);
        put(x + w, y, u > 0.6 ? 'gold' : 'teal', 1.15 * (1 - u * 0.45), 0.34);
      }
    }
    // 穂：細い茎の先から、細いふさが何本も分かれ、ひとつの側へふわりとしだれる
    const heads = 3 + ((r() * 2) | 0);
    for (let i = 0; i < heads; i++) {
      const [h, bend] = [0.15 + r() * 0.08, (i - (heads - 1) / 2) * 0.036 + (r() - 0.5) * 0.02];
      for (let n = 0; n < 90; n++) { const [x, y] = curve(0, h, bend, n / 90); put(x, y, 'gold', 0.95, 0.4); }
      const [x0, y0] = curve(0, h, bend, 0.97);
      const side = bend + 0.012 >= 0 ? 1 : -1;
      for (let b = 0; b < 13; b++) {
        const f = b / 12;
        const an = Math.PI / 2 - side * (0.02 + f * 0.62) + (r() - 0.5) * 0.06;
        const len = 0.082 - f * 0.026 + r() * 0.008;
        const base = -f * 0.018;
        for (let n = 0; n < 34; n++) {
          const u = n / 34;
          const v = (r() - 0.5) * 0.0052 * sin(Math.PI * Math.min(1, u + 0.12));
          put(x0 + cos(an) * len * u + side * 0.024 * u * u * u + v, y0 + base + sin(an) * len * u - 0.034 * u * u * u - v * side, r() < 0.5 ? 'cream' : r() < 0.55 ? 'white' : 'gold', 0.8 + r() * 0.95, (0.16 + 0.3 * r()) * (0.45 + 0.55 * ease(u * 3)));
        }
      }
    }
    return { cx, p, j: r() * TAU, front, top: 0.26 * H * k };
  };
  const hagi = (cx, k, dir) => {
    const p = [];
    for (let b = 0; b < 4; b++) {
      const [h, out] = [0.075 + r() * 0.05, dir * (0.03 + b * 0.024)];
      for (let n = 0; n < 40; n++) {
        const u = n / 40;
        const x = out * u * u * 1.4;
        const y = h * (u * 1.3 - u * u * 0.72);
        p.push({ x: x * H * k, y: y * H * k, c: 'green', s: 0.95, al: 0.36 });
        if (n % 5 === 4 && u > 0.2) {
          // 3枚ひと組の小さな丸い葉と、先のほうの花
          for (const an of [0.4, 1.57, 2.74]) for (let m = 0; m < 7; m++) {
            const q = (m / 7) * TAU;
            const [lx, ly] = [cos(an) * 0.0075 + cos(q) * 0.0034, sin(an) * 0.0075 + sin(q) * 0.0046];
            p.push({ x: (x + lx) * H * k, y: (y + ly) * H * k, c: 'green', s: 1.05, al: 0.5 });
          }
          if (u > 0.45) for (let m = 0; m < 4; m++) p.push({ x: (x + (r() - 0.5) * 0.014) * H * k, y: (y - 0.004 - r() * 0.012) * H * k, c: r() < 0.6 ? 'rose' : 'pink', s: 1.6 + r(), al: 0.6 });
        }
      }
    }
    return { cx, p, j: r() * TAU, front: true, top: 0.13 * H * k };
  };
  const wide = E.W >= 600;
  const plants = [
    ...(wide ? [[0.05, 1.12], [0.15, 0.9], [0.27, 0.78], [0.72, 0.8], [0.84, 0.98], [0.95, 1.15]] : [[0.07, 1], [0.24, 0.76], [0.78, 0.8], [0.94, 1.02]]).map(([x, k]) => susuki(x, k, false)),
    ...(wide ? [[0.1, 0.62], [0.9, 0.6]] : [[0.0, 0.62], [1, 0.6]]).map(([x, k]) => susuki(x, k, true)),
    ...(wide ? [[0.2, 1, 1], [0.78, 1, -1], [0.36, 0.7, 1]] : [[0.14, 0.9, 1], [0.86, 0.9, -1]]).map(([x, k, s]) => hagi(x, k, s)),
  ];
  const soil = Array.from({ length: (1700 * d) | 0 }, () => ({ x: r(), y: r() * r(), z: r(), c: ['ink', 'green', 'teal', 'gold'][(r() * 4) | 0] }));
  const fig = new Figure(rabbitParts(), rabbitPose(0), d * 1.5, 88);
  const S = clamp(Math.min(E.W * 0.25, E.H * 0.18), 60, 160);
  // 株は一度だけ別の画板に描いておき、根もとを軸に少しずつ傾けて揺らす（毎回すべての点を描くより、ずっと軽い）
  for (const g of plants) {
    const e = Math.ceil(0.2 * H);
    const q = E.dpr;
    const cv = document.createElement('canvas');
    cv.width = e * 2 * q;
    cv.height = Math.ceil((g.top * 1.4 + 12) * q);
    const c = cv.getContext('2d');
    c.setTransform(q, 0, 0, q, e * q, cv.height - 6 * q);
    c.globalCompositeOperation = 'lighter';
    for (const o of g.p) dot({ ctx: c, spr: E.spr }, o.c, o.x, -o.y, o.s * 1.25 * E.k, o.al);
    Object.assign(g, { cv, e, p: null });
  }
  const plant = (g, t, a) => {
    const x0 = g.cx * E.W;
    const lean = (sin(t * 0.85 + g.j) + 0.4 * sin(t * 1.9 + g.j * 2)) * 0.045;
    E.ctx.save();
    E.ctx.transform(1, 0, -lean, 1, x0, hill(x0) + 5);
    E.ctx.globalAlpha = a;
    const h = g.cv.height / E.dpr;
    E.ctx.drawImage(g.cv, -g.e, 6 - h, g.e * 2, h);
    E.ctx.restore();
  };
  const blade = (g, t, a) => {
    const [x0, y0] = [g.x * E.W, hill(g.x * E.W) + 5];
    const b = (g.l * 0.5 + sin(t * 1.1 + g.j) * 0.1) * g.h * E.H;
    for (let i = 0; i < 12; i++) {
      const u = i / 12;
      dot(E, g.c, x0 + b * u * u, y0 - g.h * E.H * u, 1.7 * (1 - u * 0.6) * E.k, a * 0.42);
    }
  };
  return (t, a) => {
    E.ctx.globalCompositeOperation = 'lighter';
    const my = E.H * 0.35 - ease(t / E.T) * E.H * 0.03;
    dot(E, 'cream', E.W / 2, my, R * 2.6, a * 0.13);
    E.ctx.globalCompositeOperation = 'source-over';
    E.ctx.globalAlpha = a * 0.94;
    const face = E.ctx.createRadialGradient(E.W / 2 - R * 0.3, my - R * 0.35, R * 0.1, E.W / 2, my, R);
    for (const [p, c] of [[0, '#9a8f70'], [0.7, '#7b7054'], [1, '#5c5139']]) face.addColorStop(p, c);
    E.ctx.fillStyle = face;
    E.ctx.beginPath();
    E.ctx.arc(E.W / 2, my, R, 0, TAU);
    E.ctx.fill();
    for (const [mx, my2, mr] of maria) {
      const [x, y, w] = [E.W / 2 + mx * R, my + my2 * R, mr * R * 1.35];
      const shade = E.ctx.createRadialGradient(x, y, 0, x, y, w);
      for (const [p, c] of [[0, 'rgba(56, 52, 52, .62)'], [0.5, 'rgba(56, 52, 52, .4)'], [1, 'rgba(56, 52, 52, 0)']]) shade.addColorStop(p, c);
      E.ctx.fillStyle = shade;
      E.ctx.beginPath();
      E.ctx.arc(x, y, w, 0, TAU);
      E.ctx.fill();
    }
    E.ctx.globalCompositeOperation = 'lighter';
    for (const q of pts) dot(E, q.c, E.W / 2 + q.x * R + cos(t * 0.7 + q.j) * 0.4, my + q.y * R, (1.05 + q.z * 1.5) * E.k, a * q.b * (0.42 + 0.55 * q.z) * (0.72 + 0.5 * clamp(0.45 - q.x * 0.5 - q.y * 0.6)));
    // 丘の面
    E.ctx.globalCompositeOperation = 'source-over';
    const ground = E.ctx.createLinearGradient(0, E.H * 0.61, 0, E.H * 0.76);
    ground.addColorStop(0, 'rgba(15, 32, 31, 1)');
    ground.addColorStop(1, 'rgba(6, 10, 20, 0)');
    E.ctx.globalAlpha = a;
    E.ctx.fillStyle = ground;
    E.ctx.beginPath();
    E.ctx.moveTo(0, E.H * 0.76);
    for (let i = 0; i <= 40; i++) E.ctx.lineTo((E.W * i) / 40, hill((E.W * i) / 40) + 3);
    E.ctx.lineTo(E.W, E.H * 0.76);
    E.ctx.fill();
    E.ctx.globalCompositeOperation = 'lighter';
    for (const q of soil) dot(E, q.c, q.x * E.W, hill(q.x * E.W) + 4 + q.y * E.H * 0.1, (0.8 + q.z * 1.2) * E.k, a * 0.46 * (1 - q.y));
    for (const g of plants) if (!g.front) plant(g, t, a);
    // 地面にいるあいだは少しだけ進み、飛んでいるあいだに大きく進む
    const hops = Math.max(4, Math.round((E.W + 2 * S) / (S * 1.5)));
    const n = (t / E.T) * Math.min(hops, 9);
    const h = n % 1;
    const go = Math.floor(n) + 0.18 * h + 0.82 * ease((h - 0.12) / 0.72);
    const x = lerp(-S * 0.8, E.W + S * 0.8, go / Math.min(hops, 9));
    // うさぎは、草よりあとに描く（光を足す描き方の草を上に重ねると、体が透けて見えるため）
    for (const g of blades) blade(g, t, a);
    for (const g of plants) if (g.front) plant(g, t, a);
    fig.draw(E, rabbitPose(h), x, hill(x) + 2, S, t, a);
  };
};
