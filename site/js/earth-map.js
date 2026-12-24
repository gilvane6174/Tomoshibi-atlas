// 地球儀の陸の色と雲：世界全体の平らな絵（経度×緯度）を、計算だけで作る。画像ファイルも外部通信も使わない。
// 色は気候のおおまかな印象で、いまの植生ではない。雲の形は作りもので、いまの天気ではない。
// 砂漠や森の境目は、模様（ノイズ）でゆがめて入り組ませる。まるい色のかたまりを重ねる描き方はしない
// （スマホで、砂漠が黄色い円の重なりに見えたことがあるため）。
// 陸の気候のおおまかな色分け（中心の経度・緯度、半径（度）、色、濃さ）。写真寄りの絵柄のときだけ使う。
// 実際の衛星写真の色合いを、ごく大まかにまねたもの（正確な植生図ではない）
const DESERT = '#cdb383';
const DRY = '#b39a6e';
const SAVANNA = '#8f8550';
const STEPPE = '#9c9468';
const HIGHLAND = '#7d6f55';
const MOUNTAIN = '#6a5c48';
const FOREST = '#2e5329';
const BOREAL = '#3f4f36';
const TUNDRA = '#8c8a72';
const ICE = '#f1f4f6';
export const CLIMATE = [
  [-8, 23, 9, DESERT, 0.9],
  [2, 25, 10, DESERT, 0.9],
  [12, 24, 10, DESERT, 0.9],
  [22, 23, 9, DESERT, 0.9],
  [30, 24, 7, DESERT, 0.85],
  [45, 23, 8, DESERT, 0.85],
  [52, 20, 6, DESERT, 0.8],
  [58, 31, 5, DRY, 0.7],
  [71, 27, 4, DRY, 0.6],
  [83, 39, 5, DRY, 0.75],
  [103, 43, 6, DRY, 0.7],
  [125, -25, 9, '#c4955f', 0.8],
  [135, -26, 9, '#c4955f', 0.8],
  [143, -28, 5, DRY, 0.6],
  [20, -24, 6, DRY, 0.6],
  [15, -23, 3, DESERT, 0.6],
  [-112, 34, 5, DRY, 0.6],
  [-106, 30, 4, DRY, 0.5],
  [-69, -44, 5, DRY, 0.5],
  [-69, -24, 3, DRY, 0.6],
  [-62, -4, 12, FOREST, 0.6],
  [-55, -9, 8, FOREST, 0.5],
  [20, 0, 8, FOREST, 0.6],
  [110, 2, 8, FOREST, 0.5],
  [-100, 56, 12, BOREAL, 0.5],
  [-75, 52, 8, BOREAL, 0.45],
  [40, 60, 12, BOREAL, 0.5],
  [90, 60, 14, BOREAL, 0.5],
  [125, 60, 10, BOREAL, 0.5],
  [-110, 68, 10, TUNDRA, 0.5],
  [-80, 66, 6, TUNDRA, 0.45],
  [70, 70, 10, TUNDRA, 0.5],
  [110, 71, 10, TUNDRA, 0.5],
  [150, 68, 9, TUNDRA, 0.45],
  [20, 12, 9, SAVANNA, 0.55],
  [-2, 12, 7, SAVANNA, 0.5],
  [30, -12, 8, SAVANNA, 0.45],
  [38, 5, 5, HIGHLAND, 0.4],
  [78, 21, 7, SAVANNA, 0.4],
  [-48, -15, 7, SAVANNA, 0.45],
  [-63, -35, 6, STEPPE, 0.45],
  [-100, 45, 8, STEPPE, 0.45],
  [60, 48, 10, STEPPE, 0.55],
  [105, 45, 6, STEPPE, 0.5],
  [88, 33, 7, HIGHLAND, 0.6],
  [113, 28, 7, FOREST, 0.45],
  [102, 15, 7, FOREST, 0.5],
  [138, 37, 4, FOREST, 0.45],
  [-75, 5, 6, FOREST, 0.5],
  [20, 50, 8, FOREST, 0.3],
  [-82, 37, 7, FOREST, 0.35],
  [135, -20, 7, DRY, 0.45],
  [-70, -28, 3, MOUNTAIN, 0.5],
  [-71, -36, 3, MOUNTAIN, 0.5],
  [-72, -44, 3, MOUNTAIN, 0.5],
  [-74, -50, 3, MOUNTAIN, 0.5],
  [-76, -12, 3, MOUNTAIN, 0.5],
  [-78, -2, 3, MOUNTAIN, 0.5],
  [-75, 6, 3, MOUNTAIN, 0.5],
  [-112, 44, 3, MOUNTAIN, 0.5],
  [-116, 50, 3, MOUNTAIN, 0.5],
  [-108, 38, 3, MOUNTAIN, 0.5],
  [-122, 56, 3, MOUNTAIN, 0.5],
  [80, 32, 3, MOUNTAIN, 0.5],
  [86, 29, 3, MOUNTAIN, 0.5],
  [92, 28, 3, MOUNTAIN, 0.5],
  [72, 36, 3, MOUNTAIN, 0.5],
  [44, 40, 3, MOUNTAIN, 0.5],
  [10, 46, 3, MOUNTAIN, 0.5],
  [7, 45.5, 3, MOUNTAIN, 0.5],
  [-42, 72, 12, ICE, 0.95],
  [-40, 64, 6, ICE, 0.9],
  [-45, 78, 8, ICE, 0.95],
  ...Array.from({ length: 12 }, (_, i) => [i * 30 - 180, -80, 16, ICE, 0.95]),
];

const W = Math.min(innerWidth, innerHeight) < 700 ? 720 : 900; // 小さい画面では、少し軽い絵にする
const H = W / 2;
const RAD = Math.PI / 180;
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const clamp = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

// なめらかな立体の模様（値ノイズ）。球の表面の点で計算するので、地図の左右の端や極に継ぎ目が出ない
const PERM = (() => {
  let seed = 20261223;
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const p = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [p[i], p[j]] = [p[j], p[i]];
  }
  return Uint8Array.from([...p, ...p]);
})();
function noise(x, y, z) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const zi = Math.floor(z);
  let u = x - xi;
  let v = y - yi;
  let w = z - zi;
  u = u * u * (3 - 2 * u);
  v = v * v * (3 - 2 * v);
  w = w * w * (3 - 2 * w);
  const X = xi & 255;
  const Y = yi & 255;
  const Z = zi & 255;
  const a = PERM[X] + Y;
  const b = PERM[(X + 1) & 255] + Y;
  const h = (i, d) => PERM[(PERM[i & 255] + Z + d) & 255];
  const lerp = (p, q, t) => p + (q - p) * t;
  const lo = lerp(lerp(h(a, 0), h(b, 0), u), lerp(h(a + 1, 0), h(b + 1, 0), u), v);
  const hi = lerp(lerp(h(a, 1), h(b, 1), u), lerp(h(a + 1, 1), h(b + 1, 1), u), v);
  return lerp(lo, hi, w) / 127.5 - 1; // -1〜1
}
function fbm(x, y, z, n) {
  let s = 0;
  let a = 0.55;
  for (let i = 0; i < n; i++) {
    s += a * noise(x, y, z);
    x = x * 2.03 + 17.1;
    y = y * 2.03 + 5.7;
    z = z * 2.03 + 11.3;
    a *= 0.5;
  }
  return s;
}

// 気候の下地（粗い格子。2度ごと）：緯度の帯の色に、砂漠・森・山・氷を混ぜる
const BANDS = [[90, '#e9eff3'], [78, '#dbe3e7'], [71, '#99a096'], [64, '#5f6e52'], [55, '#465c3b'], [45, '#5b6d42'], [35, '#73794a'], [24, '#7f7c4c'], [12, '#4d6a38'], [0, '#2f5630'], [-10, '#3a5f34'], [-20, '#757544'], [-34, '#6d7448'], [-48, '#5d6c4c'], [-60, '#dbe3e7'], [-90, '#eef3f6']].map(([l, c]) => [l, hex(c)]);
function band(lat) {
  for (let i = 1; i < BANDS.length; i++) {
    if (lat >= BANDS[i][0]) {
      const t = (BANDS[i - 1][0] - lat) / (BANDS[i - 1][0] - BANDS[i][0]);
      return BANDS[i][1].map((v, k) => BANDS[i - 1][1][k] + (v - BANDS[i - 1][1][k]) * t);
    }
  }
  return BANDS.at(-1)[1];
}
function baseGrid() {
  const gw = 180;
  const gh = 91;
  const g = new Float32Array(gw * gh * 3);
  const items = CLIMATE.map(([lon, lat, rad, col, a]) => ({ lon, lat, rad: rad * 1.25, col: hex(col), a }));
  for (let j = 0; j < gh; j++) {
    const lat = 90 - j * 2;
    const c0 = band(lat);
    const cl = Math.max(0.15, Math.cos(lat * RAD));
    for (let i = 0; i < gw; i++) {
      const lon = i * 2 - 180;
      const c = [...c0];
      for (const it of items) {
        let dx = Math.abs(lon - it.lon);
        if (dx > 180) dx = 360 - dx;
        dx *= cl;
        const dy = lat - it.lat;
        const d2 = (dx * dx + dy * dy) / (it.rad * it.rad);
        if (d2 > 5) continue;
        const k = it.a * Math.exp(-d2 * 0.95);
        for (let q = 0; q < 3; q++) c[q] += (it.col[q] - c[q]) * k;
      }
      g.set(c, (j * gw + i) * 3);
    }
  }
  return (lon, lat, out) => {
    const x = ((((lon + 180) / 2) % gw) + gw) % gw;
    const y = Math.max(0, Math.min(gh - 1.001, (90 - lat) / 2));
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const fx = x - x0;
    const fy = y - y0;
    const x1 = (x0 + 1) % gw;
    for (let q = 0; q < 3; q++) {
      const a = g[(y0 * gw + x0) * 3 + q] * (1 - fx) + g[(y0 * gw + x1) * 3 + q] * fx;
      const b = g[((y0 + 1) * gw + x0) * 3 + q] * (1 - fx) + g[((y0 + 1) * gw + x1) * 3 + q] * fx;
      out[q] = a * (1 - fy) + b * fy;
    }
  };
}

// 絵を作る。画面の動きを止めないよう、数行ずつに分けて計算する。返すもの：陸の色・雲（どちらも RGBA を32ビットに詰めた配列）
export async function makeEarthMap() {
  const land = new Uint32Array(W * H);
  const cloud = new Uint32Array(W * H);
  const at = baseGrid();
  const c = [0, 0, 0];
  let up = new Float32Array(W); // 1行上の土地の高さ（山や谷の陰影を付けるため）
  let since = performance.now();
  for (let j = 0; j < H; j++) {
    const lat = 90 - ((j + 0.5) / H) * 180;
    const cl = Math.cos(lat * RAD);
    const z = Math.sin(lat * RAD);
    // 雲の出やすさ：赤道の近くと中緯度に多く、亜熱帯の砂漠のあたりは少ない
    const al = Math.abs(lat + 2);
    const wet = 0.5 * Math.exp(-((al / 9) ** 2)) + 0.62 * Math.exp(-(((al - 52) / 17) ** 2)) - 0.3 * Math.exp(-(((al - 24) / 9) ** 2));
    const row = new Float32Array(W);
    for (let i = 0; i < W; i++) {
      const lon = ((i + 0.5) / W) * 360 - 180;
      const x = cl * Math.cos(lon * RAD);
      const y = cl * Math.sin(lon * RAD);
      // 境目を入り組ませるゆがみ（大きなうねり＋細かなぎざぎざ）
      const w1 = fbm(x * 5 + 3, y * 5, z * 5, 3);
      const w2 = fbm(x * 5, y * 5 + 9, z * 5 + 4, 3);
      at(lon + (w1 * 9) / Math.max(0.25, cl), lat + w2 * 7, c);
      // 地表の細かなむら（山や谷、森と草地のまだら）
      const n = fbm(x * 17, y * 17, z * 17, 4);
      const ridge = 1 - Math.abs(fbm(x * 9 + 31, y * 9, z * 9, 3)) * 2;
      // 左上から光が当たったときの、山や谷のかすかな陰影（本物の地形ではなく、模様から作った飾り）
      row[i] = ridge * 0.5 + fbm(x * 34 + 5, y * 34, z * 34 + 8, 3) * 0.55;
      const relief = j && i ? Math.max(-0.2, Math.min(0.2, (row[i] - (row[i - 1] + up[i]) / 2) * 0.62)) : 0;
      const m = 1 + n * 0.24 + (ridge - 0.55) * 0.12 + relief;
      const warm = n * 7;
      const R = Math.min(255, Math.max(0, c[0] * m + warm));
      const G = Math.min(255, Math.max(0, c[1] * m + warm * 0.4));
      const B = Math.min(255, Math.max(0, c[2] * m - warm * 0.5));
      land[j * W + i] = (255 << 24) | (B << 16) | (G << 8) | R;
      // 雲：流れにそって引きのばし、渦のようにゆがめた模様
      const s1 = fbm(x * 2.2 + w1 * 0.5, y * 2.2 + 7, z * 3.6, 3);
      const f = fbm(x * 4.2 + s1 * 1.5, y * 4.2 + s1 * 1.1 + 13, z * 7.5 + s1 * 1.3, 5);
      const a = smooth(0.1, 0.66, f + wet * 0.62 - 0.06) * (0.82 + 0.4 * n);
      cloud[j * W + i] = (Math.round(clamp(a) * 235) << 24) | (252 << 16) | (249 << 8) | 246;
    }
    up = row;
    if (performance.now() - since > 12) {
      do await new Promise((r) => setTimeout(r, document.body.classList.contains('season-on') ? 120 : 0));
      while (document.body.classList.contains('season-on')); // 季節の演出のあいだは待つ
      since = performance.now();
    }
  }
  return { w: W, h: H, land, cloud };
}
