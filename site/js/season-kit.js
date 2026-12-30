// 季節の絵の、共通の道具（色・乱数・光の点・粒の絵の下ごしらえ）。ほかの絵の部品（この場所の .js）と season.js が読む

export const TAU = Math.PI * 2;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ease = (x) => { const t = clamp(x); return t * t * (3 - 2 * t); };
export const { sin, cos, sqrt, hypot, abs } = Math;
// 決まった並びの乱数（いつ見ても同じ絵になる）
export function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// 色ごとの、ふちのやわらかい光の点
const COLORS = {
  gold: [255, 214, 140], amber: [226, 158, 92], brown: [184, 122, 78], cream: [255, 240, 214], white: [240, 246, 255],
  red: [240, 84, 88], rose: [255, 150, 170], pink: [255, 196, 214], blue: [130, 186, 255], sky: [170, 220, 255],
  teal: [104, 214, 206], violet: [186, 160, 255], green: [140, 214, 158], ink: [120, 134, 190], orange: [255, 170, 92],
};
export function makeSprites(size = 24) {
  const out = {};
  const h = size / 2;
  for (const [k, [r, g, b]] of Object.entries(COLORS)) {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const x = c.getContext('2d');
    const g1 = x.createRadialGradient(h, h, 0, h, h, h);
    g1.addColorStop(0, `rgba(${(r + 510) / 3 | 0},${(g + 510) / 3 | 0},${(b + 510) / 3 | 0},1)`);
    g1.addColorStop(0.22, `rgba(${r},${g},${b},.95)`);
    g1.addColorStop(0.5, `rgba(${r},${g},${b},.28)`);
    g1.addColorStop(1, `rgba(${r},${g},${b},0)`);
    x.fillStyle = g1;
    x.fillRect(0, 0, size, size);
    out[k] = c;
  }
  return out;
}
// ---- 形のもと ----
// bone：2点と両端の太さ（[ax,ay,bx,by,ra,rb]）。体・足・首など。 quad：4点の面（[x,y]×4）。翼・ひれ・帽子など。
// どちらも、中にまいた粒を、その時々の位置に置き直して動かす。y は上がプラス。
// 面を色で埋めてから、細かい粒をむらなくのせ、左上からの光で丸みを出す。同じ色の隣り合う部品は、重なる所のふちを消して一続きに見せる
export const tone = (cols, k) => {
  const m = [0, 1, 2].map((i) => cols.reduce((n, c) => n + COLORS[c][i], 0) / cols.length);
  return `rgb(${m.map((v, i) => Math.round(v * 0.2 * k + [5, 8, 17][i])).join(',')})`;
};
export function curve(xs, ys, x) {
  let i = 0;
  while (i < xs.length - 2 && x > xs[i + 1]) i++;
  const h = xs[i + 1] - xs[i];
  const m = (j) => (j <= 0 ? (ys[1] - ys[0]) / (xs[1] - xs[0]) : j >= xs.length - 1 ? (ys[j] - ys[j - 1]) / (xs[j] - xs[j - 1]) : (ys[j + 1] - ys[j - 1]) / (xs[j + 1] - xs[j - 1]));
  const u = clamp((x - xs[i]) / h);
  const u2 = u * u;
  const u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * ys[i] + (u3 - 2 * u2 + u) * h * m(i) + (3 * u2 - 2 * u3) * ys[i + 1] + (u3 - u2) * h * m(i + 1);
}
// ---- 場面 ----
// 1つの点を置く
export function dot(E, c, x, y, r, a) {
  if (a <= 0.004) return;
  E.ctx.globalAlpha = a > 1 ? 1 : a;
  E.ctx.drawImage((r < E.small ? E.fine : E.spr)[c], x - r, y - r, r * 2, r * 2);
}

// ゆっくり舞う光の粒（空気）
export function makeAir(n, colors, seed) {
  const r = rng(seed);
  return Array.from({ length: n }, () => ({ x: r(), y: r(), z: 0.35 + r() * 0.65, j: r() * TAU, c: colors[(r() * colors.length) | 0] }));
}

export function drawAir(E, air, t, a, fall = 0.02) {
  E.ctx.globalCompositeOperation = 'lighter';
  for (const q of air) {
    const y = (((q.y + t * fall * q.z) % 1) + 1) % 1;
    const x = q.x + sin(t * 0.35 + q.j) * 0.012;
    dot(E, q.c, x * E.W, y * E.H, (1 + q.z * 2.6) * E.k, a * q.z * 0.55 * ease(y * 6) * ease((1 - y) * 6));
  }
}
// 横切るものが後ろに残す光の尾
export function drawTrail(E, trail, path, t, a, S, ox, oy) {
  E.ctx.globalCompositeOperation = 'lighter';
  for (const q of trail) {
    const born = q.b * E.T;
    const age = t - born;
    if (age < 0 || age > q.life) continue;
    const [px, py] = path(born);
    const k = age / q.life;
    const x = px + (ox + q.ox * 0.25) * S - age * S * 0.05;
    const y = py - (oy + q.oy * 0.5) * S + age * age * S * 0.03 + sin(age * 1.6 + q.j) * S * 0.05;
    dot(E, q.c, x, y, (1.6 + q.z * 3) * E.k * (1 - k * 0.4), a * (1 - k) * ease(age * 4) * (0.55 + 0.6 * q.z));
  }
}

export function makeTrail(n, colors, seed) {
  const r = rng(seed);
  return Array.from({ length: n }, () => ({ b: r(), life: 1 + r() * 1.7, ox: r() * 2 - 1, oy: r() * 2 - 1, z: r(), j: r() * TAU, c: colors[(r() * colors.length) | 0] }));
}
// 画面を左から右へ横切る道。進む速さは一定で、中ほどで少し高くなる
export const crossing = (E, S, from, to, y, arc) => (t) => {
  const p = t / E.T;
  return [lerp(-from * S, E.W + to * S, p), E.H * y - sin(clamp(p) * Math.PI) * E.H * arc];
};
// ---- 細かい粒の絵を先に作って動かすための道具 ----
// 絵の置き場所：画面の中ほど。下の文と重ならない広さにおさめる（cx・cy は中心、R は上下の半分の高さ）
export function stage(E) {
  const wide = E.W > E.H * 1.15;
  return { wide, cx: E.W / 2, cy: E.H * (wide ? 0.445 : 0.42), R: wide ? Math.min(E.H * 0.3, E.W * 0.21) : Math.min(E.W * 0.46, E.H * 0.235) };
}

export const baked = (f) => { f.low = true; return f; }; // 動かすのは作っておいた絵だけなので軽い。文は下のほうへ置く
// 絵を1枚作る。中心が原点で、画面の細かさに合わせた大きさで描く
export function bake(E, w, h, paint, flat) { // flat：たくさん並べる絵は、またたきを省いて1枚にまとめる
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w * E.dpr));
  c.height = Math.max(1, Math.ceil(h * E.dpr));
  const ctx = c.getContext('2d');
  ctx.setTransform(E.dpr, 0, 0, E.dpr, c.width / 2, c.height / 2);
  const lit = []; // 明るい粒は別の2枚に分けておき、かわるがわる、ゆっくり明るさを変える
  const more = () => {
    while (lit.length < 2) {
      const n = document.createElement('canvas');
      n.width = c.width;
      n.height = c.height;
      lit.push(n.getContext('2d'));
    }
    return lit;
  };
  // ふちをぼかすなど、全部の重なりに同じことをする
  const all = (f) => { for (const x of [ctx, ...lit]) { x.save(); x.setTransform(E.dpr, 0, 0, E.dpr, c.width / 2, c.height / 2); x.globalAlpha = 1; f(x); x.restore(); } };
  paint({ ...E, ctx, more, all });
  if (flat) { all((x) => { if (x === ctx) { x.globalCompositeOperation = 'lighter'; for (const n of lit) x.drawImage(n.canvas, -c.width / 2 / E.dpr, -c.height / 2 / E.dpr, c.width / E.dpr, c.height / E.dpr); } }); lit.length = 0; }
  return { c, lit: lit.map((x) => x.canvas), w: c.width / E.dpr, h: c.height / E.dpr, j: (w * 7 + h * 3) % TAU };
}

// 明るい粒のまたたき（点滅ではなく、息をするくらいの速さ）
export const twinkle = (s, i, t) => 0.72 + 0.28 * sin(t * 1.25 + s.j + i * 2.6);
// 作っておいた絵を置く。ax・ay は、回すときの軸（絵の中心からの位置）
export function stamp(E, s, x, y, a, rot = 0, kx = 1, ky = kx, ax = 0, ay = 0) {
  if (a <= 0.004) return;
  const { ctx } = E;
  ctx.save();
  ctx.globalAlpha = a > 1 ? 1 : a;
  ctx.translate(x, y);
  if (rot) ctx.rotate(rot);
  ctx.scale(kx, ky);
  ctx.drawImage(s.c, -s.w / 2 - ax, -s.h / 2 - ay, s.w, s.h);
  sparkle(E, s, a, -s.w / 2 - ax, -s.h / 2 - ay);
  ctx.restore();
}

function sparkle(E, s, a, x, y) {
  if (!s.lit.length) return;
  E.ctx.globalCompositeOperation = 'lighter';
  s.lit.forEach((c, i) => { E.ctx.globalAlpha = clamp(a * twinkle(s, i, E.now)); E.ctx.drawImage(c, x, y, s.w, s.h); });
}

export const shape = (path, k) => { const p = new Path2D(); p.addPath(new Path2D(path), { a: k, d: k }); return p; };
// 形を、光の粒の集まりとして描く。塗った面は暗く沈めて地の色だけ残し、大きさも明るさもちがう粒を散らす。
// box は形を囲む四角、many は粒の多さ、look は場所ごとの色・（使わない値）・明るさ
export function grain(B, path, [x0, y0, x1, y1], many, look, dim = 0.56) {
  const { ctx } = B;
  const m = ctx.getTransform();
  const lit = B.more();
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = dim;
  ctx.fillStyle = '#03060e';
  ctx.fill(path);
  ctx.globalAlpha = 1;
  for (const x of lit) { x.setTransform(m); x.globalAlpha = 1; x.globalCompositeOperation = 'destination-out'; x.fill(path); x.globalCompositeOperation = 'lighter'; }
  const n = Math.min(26000, (x1 - x0) * (y1 - y0) * abs(m.a * m.d - m.b * m.c) / (B.dpr * B.dpr) * (0.1 + 0.17 * sqrt(many)));
  const r = rng(((x1 - x0) * 97 + n) | 0);
  const L = lit.map((x) => ({ ...B, ctx: x }));
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) {
    let x = lerp(x0, x1, (0.5 + i * 0.7548776662 + r() * 0.05) % 1);
    let y = lerp(y0, y1, (0.5 + i * 0.5698402910 + r() * 0.05) % 1);
    if (!ctx.isPointInPath(path, m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f)) continue;
    const z = r();
    const [c, , al] = look(x, y, z);
    const big = r() ** 2.2;
    if (r() < 0.035) { x += (r() - 0.5) * 13; y += (r() - 0.5) * 13; } // 少しだけ、ふちからこぼれる
    dot(r() < 0.42 ? L[i % 2] : B, c, x, y, (0.95 + big * 1.35) * B.k, clamp(al * (0.62 + 1.5 * big) + 0.1 * big));
  }
}

// ろうそくなどの炎。根もとが原点
export function flame(E, s, d) {
  return bake(E, s * 1.4, s * 2.8, (B) => {
    const p = shape('M0 -1.3C.12 -.86 .4 -.5 .36 -.2C.33 .06 .16 .1 0 .1C-.16 .1 -.33 .06 -.36 -.2C-.4 -.5 -.12 -.86 0 -1.3Z', s);
    const g = B.ctx.createLinearGradient(0, s * 0.1, 0, -s * 1.3);
    for (const [o, c] of [[0, 'rgba(110,130,220,.5)'], [0.16, '#ffb04a'], [0.45, '#ffe2a0'], [0.8, '#ffc265'], [1, 'rgba(255,150,70,.3)']]) g.addColorStop(o, c);
    B.ctx.fillStyle = g;
    B.ctx.fill(p);
    grain(B, p, [-s * 0.4, -s * 1.3, s * 0.4, s * 0.1], 2 * d, (x, y, z) => ['cream', 0.4 + z * 0.3, 0.2 + 0.3 * z]);
    dot(B, 'cream', 0, -s * 0.34, s * 0.42, 0.7);
  });
}

// 細かい星空。3枚の絵が、ごくゆっくり明るさを変える
export function starField(E, d, seed, k) {
  const r = rng(seed);
  const n = clamp((E.W * E.H) / 900, 300, 1500) * d * k;
  const three = [0, 1, 2].map(() => bake(E, E.W, E.H, (B) => {
    B.ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < n / 3; i++) { const z = r(), y = r(); dot(B, ['white', 'cream', 'sky', 'blue'][(r() * 4) | 0], (r() - 0.5) * E.W, (y - 0.5) * E.H, 0.45 + z ** 10 * 1.7, (0.14 + 0.5 * z * z) * (1 - y * 0.55)); }
  }));
  return (t, a) => {
    E.ctx.globalCompositeOperation = 'lighter';
    three.forEach((s, i) => stamp(E, s, E.W / 2, E.H / 2, a * (0.86 + 0.14 * sin(t * 0.7 + i * 2.1))));
  };
}

// 水面のきらめき。中ほどが明るく、ふちへ向かって消える。path なら、まん中に光の道をつくる
export function glints(E, half, h, seed, cols, n, path) {
  const r = rng(seed);
  const two = [0, 1, 2].map(() => bake(E, half * 2, h, (B) => {
    B.ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < n / 3 / 4; i++) {
      const v = r() ** 1.25, u = path ? (r() + r() + r() - 1.5) / 1.5 * (0.42 + v * 0.7) : r() * 2 - 1, z = r(), m = 2 + ((r() * 7 * (0.4 + v)) | 0), c = cols[(r() * cols.length) | 0];
      const al = (0.2 + 0.7 * z) * ease((1 - abs(u)) * 3.2) * ease((1 - v) * 2.4) * (0.15 + 0.85 * ease(v * 5));
      for (let j = 0; j < m; j++) dot(B, c, u * half + (j - m / 2) * 1.1, (v - 0.5) * h, 0.5 + 0.3 * v, al * (1 - abs(j - m / 2) / m));
    }
  }));
  return (t, a, x, y) => {
    E.ctx.globalCompositeOperation = 'lighter';
    two.forEach((s, i) => stamp(E, s, x + sin(t * 0.32 + i * 2.1) * 5, y + h / 2, a * (0.78 + 0.22 * sin(t * 0.62 + i * 2.1))));
  };
}

// 絵の左右（と、必要なら上下）のふちを、暗がりへとけこませる。x・y は中心からの幅、kx・ky はとける幅の割合
export function melt(B, x, y, kx = 0.18, kyTop = 0, kyBot = 0) {
  B.all((c) => {
    c.globalCompositeOperation = 'destination-in';
    const fill = (g, stops) => { for (const [o, q] of stops) g.addColorStop(o, `rgba(0,0,0,${q})`); c.fillStyle = g; c.fillRect(-x - 4, -y - 4, x * 2 + 8, y * 2 + 8); };
    fill(c.createLinearGradient(-x, 0, x, 0), [[0, 0], [kx, 1], [1 - kx, 1], [1, 0]]);
    if (kyTop || kyBot) fill(c.createLinearGradient(0, -y, 0, y), [[0, kyTop ? 0 : 1], [kyTop, 1], [1 - kyBot, 1], [1, kyBot ? 0 : 1]]);
  });
}
// 空の粒：上から下へ色が移る、細かい光の粒の空。cols は [高さ 0〜1, 色の名前, 明るさ] の並び
export function duskSky(B, x, y0, y1, seed, cols, n) {
  const r = rng(seed), g = B.ctx.createLinearGradient(0, y0, 0, y1); // 下地：うすい色の空
  for (const [o, c, al] of cols) g.addColorStop(o, tone([c], 0.5 + al * 3.4));
  B.ctx.globalCompositeOperation = 'source-over'; B.ctx.globalAlpha = 1; B.ctx.fillStyle = g; B.ctx.fillRect(-x, y0, x * 2, y1 - y0);
  B.ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) {
    const v = r(), u = r() * 2 - 1, z = r(), q = clamp(v + (r() - 0.5) * 0.16);
    let k = 0;
    while (k < cols.length - 1 && q > cols[k + 1][0]) k++;
    dot(B, cols[k][1], u * x, lerp(y0, y1, v), 0.65 + z ** 8 * 1.2, cols[k][2] * (0.5 + 1.1 * z * z) * (0.6 + 0.4 * sin(u * 5 + v * 9) * sin(v * 13 - u * 3)));
  }
}
