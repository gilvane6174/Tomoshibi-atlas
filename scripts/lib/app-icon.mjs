// ホーム画面に置いたときのアイコン（暗い夜空に、ともしびのある静かな地球）を、組み立てのときに描いて作る。
// 画像ファイルはリポジトリに置かない（付帯情報の心配をなくし、画像を置かない決まりもそのままにするため）。
// 海岸線は site/data/geo/countries-110m.json。外部の読み込みはなく、同じ中身なら毎回同じ絵になる。
import { deflateSync, crc32 as zcrc } from 'node:zlib';

const RAD = Math.PI / 180;
const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

// ---- なめらかなむら（雲・陸の濃淡） ----
const TAB = (() => { let s = 20261225; const t = new Float32Array(4096); for (let i = 0; i < 4096; i++) { s = (s * 16807) % 2147483647; t[i] = s / 2147483647; } return t; })();
const at = (i, j, k) => TAB[(i * 73 + j * 1237 + k * 2741 + ((i ^ (j << 3) ^ (k << 6)) * 31)) & 4095];
function vn(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let f = x - i, g = y - j, e = z - k;
  f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); e = e * e * (3 - 2 * e);
  const a = at(i, j, k) + (at(i + 1, j, k) - at(i, j, k)) * f, b = at(i, j + 1, k) + (at(i + 1, j + 1, k) - at(i, j + 1, k)) * f;
  const c = at(i, j, k + 1) + (at(i + 1, j, k + 1) - at(i, j, k + 1)) * f, d = at(i, j + 1, k + 1) + (at(i + 1, j + 1, k + 1) - at(i, j + 1, k + 1)) * f;
  const p = a + (b - a) * g, q = c + (d - c) * g; return p + (q - p) * e;
}
function fb(x, y, z, o) { let s = 0, a = 0.5; for (let i = 0; i < o; i++) { s += a * vn(x, y, z); x = x * 2.03 + 17; y = y * 2.03 + 5; z = z * 2.03 + 9; a *= 0.5; } return s; }

// ---- 陸の地図（経度 × 緯度の表）。横の線ごとに、国の形の内側を塗る ----
const GW = 2160, GH = 1080;
function landGrid(geo) {
  const G = new Float32Array(GW * GH);
  for (const f of geo.features) {
    const g = f.geometry; if (!g) continue;
    for (const poly of g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : []) for (let y = 0; y < GH; y++) {
      const lat = 90 - ((y + 0.5) * 180) / GH, xs = [];
      for (const ring of poly) for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [x1, y1] = ring[j], [x2, y2] = ring[i];
        if (y1 > lat !== y2 > lat) xs.push(x1 + ((lat - y1) / (y2 - y1)) * (x2 - x1));
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.max(0, Math.ceil(((xs[k] + 180) * GW) / 360 - 0.5)); x < GW && x + 0.5 < ((xs[k + 1] + 180) * GW) / 360; x++) G[y * GW + x] = 1;
    }
  }
  // 少しにじませて、海岸をなめらかに
  const T = new Float32Array(GW * GH);
  for (let n = 0; n < 2; n++) {
    for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) T[y * GW + x] = (G[y * GW + ((x + GW - 1) % GW)] + 2 * G[y * GW + x] + G[y * GW + ((x + 1) % GW)]) / 4;
    for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) G[y * GW + x] = (T[Math.max(0, y - 1) * GW + x] + 2 * T[y * GW + x] + T[Math.min(GH - 1, y + 1) * GW + x]) / 4;
  }
  return (lat, lon) => {
    const u = ((((lon + 180) / 360) % 1) + 1) % 1 * GW - 0.5, v = ((90 - lat) / 180) * GH - 0.5, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j;
    const p = (x, y) => G[Math.min(GH - 1, Math.max(0, y)) * GW + ((x + GW) % GW)];
    return (p(i, j) * (1 - a) + p(i + 1, j) * a) * (1 - b) + (p(i, j + 1) * (1 - a) + p(i + 1, j + 1) * a) * b;
  };
}

// ---- 灯り：[緯度, 経度, 明るさ]。どれも小さな点で、にじみはごく弱く（大きくにじませると、燃えているように見えるため） ----
const LAMPS = [[35.7, 139.6, 1], [37.4, 127, 0.55], [31, 121, 0.55], [39.9, 116.4, 0.5], [22.6, 114, 0.5], [25, 121.4, 0.45], [14.6, 121, 0.6], [13.7, 100.5, 0.6], [1.4, 103.8, 0.6], [-6.3, 106.8, 0.6], [22.6, 88.4, 0.5], [28.6, 77.2, 0.5], [13, 80.2, 0.5], [47.9, 106.9, 0.4], [62, 129.7, 0.35], [-12.5, 130.8, 0.45], [-31.9, 115.9, 0.55], [-33.8, 151.1, 0.6], [-9.4, 147.2, 0.4], [30.6, 104, 0.45], [43.8, 87.6, 0.35]];

// n：一辺の画素、r：地球の半径（一辺を1として）
function paint(n, r, land) {
  const px = Buffer.alloc(n * n * 3), C = n / 2, R = n * r, lon0 = 128, lat0 = 17, roll = -10 * RAD, sl = Math.sin(lat0 * RAD), cl = Math.cos(lat0 * RAD), cr = Math.cos(roll), sr = Math.sin(roll);
  const L = [-0.62, -0.58, 0.53];
  const lamps = LAMPS.map(([la, lo, a]) => {
    const d = (lo - lon0) * RAD, X = Math.cos(la * RAD) * Math.sin(d), Y = Math.sin(la * RAD) * cl - Math.cos(la * RAD) * Math.cos(d) * sl, Z = Math.sin(la * RAD) * sl + Math.cos(la * RAD) * Math.cos(d) * cl;
    return { x: X * cr + Y * sr, y: -(Y * cr - X * sr), z: Z, a };
  }).filter((q) => q.z > 0.08);
  const stars = []; { let s = 91; const rn = () => (s = (s * 16807) % 2147483647) / 2147483647; while (stars.length < 46) { const x = rn(), y = rn(), k = rn(), d = Math.hypot(x - 0.5, y - 0.5) / r; if (d > 1.12) stars.push({ x: x * n, y: y * n, r: n * (k > 0.9 ? 0.0034 : k > 0.6 ? 0.0022 : 0.0015), a: k > 0.9 ? 0.95 : 0.35 + 0.4 * rn(), w: rn() < 0.35 }); } }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = (i + 0.5 - C) / R, y = (j + 0.5 - C) / R, d = Math.hypot(x, y), u = i / n, v = j / n;
    // 夜空：ほとんど黒い紺。右上から左下へ、ごくうすい星のもや
    let c = mix([3, 5, 13], [8, 11, 26], ss(0, 1.2, v * 0.7 + u * 0.35));
    const mw = Math.exp(-(((v - (0.92 - u * 0.8)) / 0.2) ** 2)); if (d > 0.98) c = mix(c, [30, 32, 58], mw * fb(u * 5, v * 5, 2, 4) * 0.62);
    const lt = clamp(0.5 - 0.5 * ((x * 0.73 + y * 0.68) / Math.max(0.001, d)));
    if (d > 1) { const g = Math.exp(-(d - 1) * 13) * (0.1 + 0.42 * lt) + Math.exp(-(d - 1) * 3.6) * 0.09 * lt; c = [c[0] + 112 * g, c[1] + 142 * g, c[2] + 176 * g]; }
    if (d <= 1.006) {
      const z = Math.sqrt(Math.max(0, 1 - d * d)), yy = -y, X = x * cr - yy * sr, Y = yy * cr + x * sr, sinLat = Y * cl + z * sl, lat = Math.asin(Math.max(-1, Math.min(1, sinLat))), Zc = z * cl - Y * sl, lon = Math.atan2(X, Zc) + lon0 * RAD;
      const P = [Math.cos(lat) * Math.cos(lon) * 2, sinLat * 2, Math.cos(lat) * Math.sin(lon) * 2], A = fb(P[0] * 3 + 4, P[1] * 3 + 9, P[2] * 3 + 7, 5), B = fb(P[0] * 9 + 4, P[1] * 9 + 3, P[2] * 9 + 8, 4);
      const ld = ss(0.34, 0.62, land(lat / RAD, lon / RAD)), day = ss(-0.35, 0.95, x * L[0] + y * L[1] + z * L[2]);
      const sea = mix([13, 33, 52], [30, 66, 86], ss(0.3, 0.7, A)), gr = mix(mix([72, 100, 98], [94, 116, 106], ss(0.25, 0.75, B)), [176, 186, 188], ss(58, 78, Math.abs(lat / RAD) + B * 10));
      let e = mix(sea, gr, ld); const shore = clamp(1 - Math.abs(land(lat / RAD, lon / RAD) - 0.42) / 0.3); e = mix(e, [148, 172, 168], shore * 0.16);
      const cloud = ss(0.54, 0.78, fb(P[0] * 2 + fb(P[0] * 3, P[1] * 3, P[2] * 3, 3) * 1.4 + 11, P[1] * 4.2 + 6, P[2] * 2 + 15, 5)) * 0.42;
      e = mix(e, [196, 208, 212], cloud);
      let q = e.map((w) => w * (0.17 + 0.95 * day));
      const rim = (1 - z) ** 3 * (0.08 + 0.74 * lt); q = [q[0] + 120 * rim, q[1] + 152 * rim, q[2] + 184 * rim];
      c = mix(c, q, ss(1.006, 0.994, d));
    }
    // ともしび：淡い金色の、小さな灯り。日本の灯りだけ、すこし大きい
    for (const q of lamps) {
      const e = Math.hypot(x - q.x, y - q.y), w = q.a === 1 ? 0.026 : 0.0135; if (e > w * 8) continue;
      const core = Math.exp(-((e / w) ** 2)) * (0.45 + 0.55 * q.a), halo = Math.exp(-((e / (w * 3.1)) ** 2)) * 0.2 * q.a;
      c = mix(c, [255, 238, 200], clamp(core)); c = [c[0] + 230 * halo, c[1] + 200 * halo, c[2] + 146 * halo];
    }
    const o = (j * n + i) * 3; for (let k = 0; k < 3; k++) px[o + k] = Math.max(0, Math.min(255, Math.round(c[k])));
  }
  for (const s of stars) { const w = Math.ceil(s.r * 4); for (let j = Math.max(0, Math.floor(s.y - w)); j < Math.min(n, s.y + w); j++) for (let i = Math.max(0, Math.floor(s.x - w)); i < Math.min(n, s.x + w); i++) { const g = Math.exp(-((Math.hypot(i + 0.5 - s.x, j + 0.5 - s.y) / s.r) ** 2)) * s.a, o = (j * n + i) * 3, col = s.w ? [255, 226, 186] : [214, 226, 246]; for (let k = 0; k < 3; k++) px[o + k] = Math.min(255, Math.round(px[o + k] + col[k] * g)); } }
  return px;
}
// 面積で平均して縮める
function shrink(src, n, m) {
  const out = Buffer.alloc(m * m * 3), k = n / m;
  for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) {
    const x0 = x * k, x1 = x0 + k, y0 = y * k, y1 = y0 + k, s = [0, 0, 0]; let W = 0;
    for (let j = Math.floor(y0); j < Math.min(n, Math.ceil(y1)); j++) for (let i = Math.floor(x0); i < Math.min(n, Math.ceil(x1)); i++) { const w = (Math.min(i + 1, x1) - Math.max(i, x0)) * (Math.min(j + 1, y1) - Math.max(j, y0)), o = (j * n + i) * 3; W += w; for (let c = 0; c < 3; c++) s[c] += src[o + c] * w; }
    for (let c = 0; c < 3; c++) out[(y * m + x) * 3 + c] = Math.round(s[c] / W);
  }
  return out;
}
// 付帯情報のない PNG（IHDR・IDAT・IEND だけ）
let CT = null;
function crc(b) { if (zcrc) return zcrc(b); if (!CT) CT = Array.from({ length: 256 }, (_, i) => { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; }); let c = 0xffffffff; for (const v of b) c = CT[(c ^ v) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
function png(rgb, n, round) {
  const chunk = (t, d) => { const h = Buffer.alloc(4), b = Buffer.concat([Buffer.from(t, 'latin1'), d]), c = Buffer.alloc(4); h.writeUInt32BE(d.length); c.writeUInt32BE(crc(b) >>> 0); return Buffer.concat([h, b, c]); };
  const ih = Buffer.alloc(13); ih.writeUInt32BE(n, 0); ih.writeUInt32BE(n, 4); ih[8] = 8; ih[9] = round ? 6 : 2;
  if (round) { // 角を丸く抜く（パソコンの画面にそのまま並ぶため）。角のほかは不透明
    const q = n * 0.22, out = Buffer.alloc((n * 4 + 1) * n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const dx = Math.max(q - x - 0.5, x + 0.5 - (n - q), 0), dy = Math.max(q - y - 0.5, y + 0.5 - (n - q), 0), o = y * (n * 4 + 1) + 1 + x * 4;
      rgb.copy(out, o, (y * n + x) * 3, (y * n + x) * 3 + 3); out[o + 3] = Math.round(255 * clamp(q - Math.hypot(dx, dy) + 0.5));
    }
    return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', deflateSync(out, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
  }
  const raw = Buffer.alloc((n * 3 + 1) * n); for (let y = 0; y < n; y++) { const o = y * (n * 3 + 1); raw[o] = 1; for (let i = 0; i < n * 3; i++) raw[o + 1 + i] = (rgb[y * n * 3 + i] - (i > 2 ? rgb[y * n * 3 + i - 3] : 0)) & 255; }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

// 返すもの：{ ファイル名: 中身 }。180 は iPhone・iPad（角は端末が丸くする）、192・512 はパソコンなど（角を丸く抜いてある）。
// mask は、丸や角丸に切り抜く端末のために、まわりの余白を広くとった絵
export function makeIcons(geo) {
  const land = landGrid(geo), N = 768, a = paint(N, 0.385, land), b = paint(N, 0.33, land);
  return { 'icon-180.png': png(shrink(a, N, 180), 180), 'icon-192.png': png(shrink(a, N, 192), 192, true), 'icon-512.png': png(shrink(a, N, 512), 512, true), 'icon-mask-512.png': png(shrink(b, N, 512), 512) };
}
