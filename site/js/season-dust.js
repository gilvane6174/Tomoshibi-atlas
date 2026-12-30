// 季節の絵の道具：形を、塗らずに、細かい光の粒の集まりだけで描く（山・木・地面・太陽など）。使う絵だけが読む
import { rng, sin, cos, sqrt, clamp, lerp, dot, bake, TAU } from './season-kit.js';

// なめらかな、むら（0〜1）。重ねると、山はだや木の皮のような細かい模様になる
export function noise(seed) {
  const r = rng(seed), T = new Float32Array(4096); for (let i = 0; i < 4096; i++) T[i] = r();
  const at = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), g = (p, q) => T[((p & 63) + ((q & 63) << 6))]; return lerp(lerp(g(i, j), g(i + 1, j), a), lerp(g(i, j + 1), g(i + 1, j + 1), a), b); };
  const f = (x, y, n = 4) => { let s = 0, w = 0.5, m = 0; for (let i = 0; i < n; i++) { s += w * at(x + i * 17.3, y + i * 9.1); m += w; x *= 2.03; y *= 2.03; w *= 0.5; } return s / m; };
  return f;
}
export const mix = (a, b, t) => { const k = clamp(t); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; };
// 色の並び（[場所 0〜1, [赤,緑,青]]…）から、その場所の色をとる
export const ramp = (list, t) => { let i = 0; while (i < list.length - 2 && t > list[i + 1][0]) i++; const [a, p] = list[i], [b, q] = list[i + 1]; return mix(p, q, (t - a) / (b - a || 1)); };
const paper = (B, w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w * B.dpr)); c.height = Math.max(1, Math.ceil(h * B.dpr)); return c; };

// path の形を粒で描く。look(x, y) は、その場所の色 [赤,緑,青]（0〜255。明るさもふくむ）。
// gap：粒のあいだの明るさ、soft：ふちがほどける幅、cover：うしろを隠す濃さ、fill：粒のつまり具合、step：色を調べる細かさ、glint：きらめく粒の多さ
export function dust(B, path, [x0, y0, x1, y1], look, { soft = 1.4, cover = 0.94, fill = 0.7, step = 3, glint = 1, seed = 7, rule = 'nonzero', spark = ['cream', 'white'], grit = 1, gap = 0.46 } = {}) {
  const w = x1 - x0, h = y1 - y0, s = B.dpr, m = paper(B, w, h), q = m.getContext('2d', { willReadFrequently: true }), W = m.width, H = m.height, r = rng(seed * 977 + 5);
  // ふちをやわらかくした型紙：少しずつずらして重ねる
  const n = soft > 0.2 ? 14 : 1; q.fillStyle = '#fff'; q.globalCompositeOperation = 'lighter'; q.globalAlpha = 1 / n + 0.004;
  for (let i = 0; i < n; i++) { const a = i * 2.39996, k = n > 1 ? soft * sqrt((i + 0.5) / n) * 1.5 : 0; q.setTransform(s, 0, 0, s, (cos(a) * k - x0) * s, (sin(a) * k - y0) * s); q.fill(path, rule); }
  const img = q.getImageData(0, 0, W, H), D = img.data, st = step * s, gw = Math.ceil(W / st) + 2, gh = Math.ceil(H / st) + 2, C = new Float32Array(gw * gh * 3), done = new Uint8Array(gw * gh);
  const R = new Float32Array(8192); for (let i = 0; i < 8192; i++) R[i] = r(); let p = 0;
  for (let y = 0, i = 0; y < H; y++) { p = (r() * 8192) | 0; for (let x = 0; x < W; x++, i += 4) {
    const a = D[i + 3]; if (a < 5) { D[i + 3] = 0; continue; }
    const z = R[p = (p + 1) & 8191], u = R[(p * 7 + 311) & 8191], v = R[(p * 13 + 97) & 8191], g = R[(p * 5 + 1777) & 8191];
    const gx = ((x / st + u) | 0), gy = ((y / st + v) | 0), e = gy * gw + gx;
    if (!done[e]) { done[e] = 1; const c = look(x0 + gx * step, y0 + gy * step); C[e * 3] = c[0]; C[e * 3 + 1] = c[1]; C[e * 3 + 2] = c[2]; }
    const edge = a / 255, on = z < fill, l = on ? 1 + grit * (1.5 * g * g * g - 0.28) : gap; // 粒と粒のあいだは、暗がり
    const e3 = e * 3; D[i] = C[e3] * l; D[i + 1] = C[e3 + 1] * l; D[i + 2] = C[e3 + 2] * l; D[i + 3] = 255 * cover * (edge > 0.98 ? 1 : (g < edge * edge * 1.15 ? edge : 0));
  } }
  q.putImageData(img, 0, 0);
  const { ctx } = B, lit = B.more ? B.more() : [];
  for (const x of lit) { x.save(); x.setTransform(ctx.getTransform()); x.globalAlpha = 1; x.globalCompositeOperation = 'destination-out'; x.fill(path, rule); x.restore(); }
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.drawImage(m, x0, y0, W / s, H / s);
  // 少し大きな、きらめく粒。明るい所ほど多い
  const L = lit.map((x) => { x.setTransform(ctx.getTransform()); x.globalCompositeOperation = 'lighter'; return { ...B, ctx: x }; }), N = Math.min(9000, w * h * 0.03 * glint);
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < N; i++) { const x = r() * W, y = r() * H, k = ((y | 0) * W + (x | 0)) * 4; if (D[k + 3] < 200) continue; const b = Math.max(D[k], D[k + 1], D[k + 2]) / 255, z = r(); if (z > 0.12 + b) continue; dot(L.length && i % 3 ? L[i % 2] : B, spark[(r() * spark.length) | 0], x0 + x / s, y0 + y / s, 0.7 + 0.75 * r() ** 3, clamp(0.12 + b * 0.75) * (0.3 + 0.7 * r())); }
}
// ばらばらの粒を、じかに置く（葉のしげみ・砂・しぶき）。put(i) は [x, y, 赤, 緑, 青, 濃さ, 大きさ1〜3] か null
export function spray(B, [x0, y0, x1, y1], n, put) {
  const s = B.dpr, m = paper(B, x1 - x0, y1 - y0), q = m.getContext('2d'), W = m.width, H = m.height, img = q.createImageData(W, H), D = img.data;
  for (let i = 0; i < n; i++) {
    const g = put(i); if (!g) continue; const z = Math.max(1, Math.round(g[6] * s * 0.62)), X = ((g[0] - x0) * s) | 0, Y = ((g[1] - y0) * s) | 0;
    for (let b = 0; b < z; b++) for (let a = 0; a < z; a++) { const x = X + a, y = Y + b; if (x < 0 || y < 0 || x >= W || y >= H || (z > 2 && (a === 0 || a === z - 1) && (b === 0 || b === z - 1))) continue; const k = (y * W + x) * 4, o = g[5], c = D[k + 3] / 255, t = o + c * (1 - o); D[k] = (g[2] * o + D[k] * c * (1 - o)) / t; D[k + 1] = (g[3] * o + D[k + 1] * c * (1 - o)) / t; D[k + 2] = (g[4] * o + D[k + 2] * c * (1 - o)) / t; D[k + 3] = t * 255; }
  }
  q.putImageData(img, 0, 0); B.ctx.globalCompositeOperation = 'source-over'; B.ctx.globalAlpha = 1; B.ctx.drawImage(m, x0, y0, W / s, H / s);
}
// 連なる山：top(x) は尾根の高さ。hi は光の当たる色、lo は影、fog はふもとの霞
export function range(B, X, bottom, top, { hi, lo, fog, seed = 3, S, deep = 0.5, sun = 1, rough = 1, ...o }) {
  const f = noise(seed), p = new Path2D(); let hiY = 1e9; p.moveTo(-X, bottom); for (let i = 0; i <= 160; i++) { const x = lerp(-X, X, i / 160), y = top(x); hiY = Math.min(hiY, y); p.lineTo(x, y); } p.lineTo(X, bottom); p.closePath();
  dust(B, p, [-X, hiY - 4, X, bottom], (x, y) => {
    const v = (y - top(x)) / (S * deep), a = f(x / S * 5 + v * 1.4 * sun, y / S * 3.4, 4), b = f((x + S * 0.03 * sun) / S * 5 + v * 1.4 * sun, (y + S * 0.02) / S * 3.4, 4), l = clamp(0.42 + (a - b) * 6 * rough + (a - 0.5) * 0.7 * rough), c = mix(mix(lo, hi, l), hi, clamp(0.35 - v * 5) * 0.8);
    return mix(c, fog, clamp(v * 0.95 - 0.12));
  }, { seed, step: 2.4, ...o });
}
// 尾根の線。山らしく、とがった所と、なだらかな所がまざる
export const ridge = (seed, S, amp, wide) => { const f = noise(seed); return (x) => { const a = f(x / S * wide + 7.3, 3.1, 2), b = f(x / S * wide * 2.6 + 1.9, 8.7, 4), k = 1 - Math.abs(b * 2 - 1); return -S * amp * (0.25 + 1.1 * a * (0.55 + 0.6 * k)); }; };
// 粒の太陽：まん中は明るく、ふちはほどけて、まわりに光の粉がただよう
export function sunBall(E, D, cols, seed = 5, halo = 1) {
  const f = noise(seed), r = rng(seed + 9);
  return bake(E, D * 3, D * 3, (B) => {
    const p = new Path2D(); p.arc(0, 0, D, 0, TAU);
    spray(B, [-D * 1.5, -D * 1.5, D * 1.5, D * 1.5], D * D * 1.6 * halo, () => { const a = r() * TAU, k = 0.97 + (-Math.log(1 - r() * 0.98)) * 0.085, c = ramp(cols, clamp(0.5 + sin(a) * 0.5)); return k > 1.48 ? null : [cos(a) * k * D, sin(a) * k * D, c[0], c[1], c[2], 0.5 * r() * clamp(1.6 - k), 1]; });
    dust(B, p, [-D - 3, -D - 3, D + 3, D + 3], (x, y) => { const q = Math.hypot(x, y) / D, n = f(x / D * 3.2 + f(y / D * 4, x / D * 4, 2) * 1.6, y / D * 5.4, 4), c = ramp(cols, clamp(0.5 + y / D * 0.5 + (n - 0.5) * 0.3)), l = 1 + 0.5 * (n - 0.5) + 0.3 * (1 - q * q); return [c[0] * l, c[1] * l, c[2] * l]; }, { soft: 2.6, fill: 0.8, gap: 0.8, grit: 0.7, step: 2.2, seed, glint: 0.9, cover: 0.98, spark: ['cream', 'gold'] });
  });
}
// 木の枝：葉のしげる範囲（inside(r) が返す点）へ向かって、枝が少しずつのび、近い枝どうしは自然に分かれて重ならない。太さは、先にある枝の数で決まる
// roots は、幹の道すじ（下から上へ [x, y] の並び）を何本か。返すのは、枝の形・枝先の場所・節の並び
export function growTree(r, { roots, inside, many = 420, step, reach, near, tip, power = 2.35, lift = 0.12, wander = 0.35, stout = 0 }) {
  const N = [], add = (x, y, p, dx, dy) => { N.push({ x, y, p, dx, dy, kids: 0, w: 0, sx: 0, sy: 0, n: 0 }); return N.length - 1; };
  for (const way of roots) { let p = -1; way.forEach(([x, y], i) => { const q = way[Math.max(0, i - 1)], l = Math.hypot(x - q[0], y - q[1]) || 1; p = add(x, y, p, (x - q[0]) / l, (y - q[1]) / l); N[p].fat = stout * (1 - i / way.length) ** 0.8; }); }
  const A = Array.from({ length: many }, () => { const [x, y] = inside(r); return { x, y, b: -1, d: 1e18 }; }); let from = 0, live = A;
  for (let k = 0; k < 220 && live.length; k++) {
    for (const a of live) for (let i = from; i < N.length; i++) { const d = (N[i].x - a.x) ** 2 + (N[i].y - a.y) ** 2; if (d < a.d) { a.d = d; a.b = i; } }
    from = N.length; live = live.filter((a) => a.d > near * near); const act = new Set();
    for (const a of live) if (a.d < reach * reach) { const n = N[a.b], l = sqrt(a.d); n.sx += (a.x - n.x) / l; n.sy += (a.y - n.y) / l; n.n++; act.add(a.b); }
    if (!act.size) { reach *= 1.4; if (reach > step * 90) break; continue; }
    for (const i of act) { const n = N[i]; let x = n.sx / n.n + n.dx * 0.75 + (r() - 0.5) * wander, y = n.sy / n.n + n.dy * 0.75 - lift + (r() - 0.5) * wander; const l = Math.hypot(x, y) || 1; x /= l; y /= l; n.sx = n.sy = n.n = 0; if (n.kids < 3) { n.kids++; add(n.x + x * step, n.y + y * step, i, x, y); } }
  }
  // 先のほうから数えて太さを決める。枝の道すじは、となりの節とならして、なめらかにする
  for (let i = N.length - 1; i >= 0; i--) { const n = N[i]; if (!n.w) { n.end = true; n.w = 1; } if (n.p >= 0) N[n.p].w += n.w; }
  const kid = N.map(() => -1); N.forEach((n, i) => { if (n.p >= 0 && (kid[n.p] < 0 || n.w > N[kid[n.p]].w)) kid[n.p] = i; });
  for (let k = 0; k < 3; k++) { const X = N.map((n, i) => (n.p < 0 || kid[i] < 0 ? [n.x, n.y] : [(N[n.p].x + n.x * 2 + N[kid[i]].x) / 4, (N[n.p].y + n.y * 2 + N[kid[i]].y) / 4])); N.forEach((n, i) => { [n.x, n.y] = X[i]; }); }
  const path = new Path2D(), W = N.map((n) => Math.max(n.fat || 0, tip * n.w ** (1 / power))); // stout：幹から出る所の太さ
  N.forEach((n, i) => {
    if (n.p < 0) return; const q = N[n.p], a = kid[n.p] === i ? W[n.p] : Math.min(W[n.p], W[i] * 1.5), b = W[i], l = Math.hypot(n.x - q.x, n.y - q.y) || 1, u = -(n.y - q.y) / l, v = (n.x - q.x) / l; // 分かれ目は、つけ根を少し太く
    path.moveTo(q.x - u * a, q.y - v * a); path.lineTo(n.x - u * b, n.y - v * b); path.lineTo(n.x + u * b, n.y + v * b); path.lineTo(q.x + u * a, q.y + v * a); path.closePath(); path.moveTo(n.x + b, n.y); path.arc(n.x, n.y, b, 0, TAU); // 向きは幹の形とそろえる（逆だと、重なりに穴があく）
  });
  return { path, tips: N.filter((n) => n.end && n.p >= 0).map((n) => [n.x, n.y]), nodes: N, W };
}
