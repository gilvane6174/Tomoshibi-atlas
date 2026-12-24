// 季節の演出：トップの画面を開くたびに、光の粒でできた絵が静かに出る。ふだんの日は鯨、決まった日はその日の絵（season-days.js）。
// ・画像は使わず、すべてこの場で点を描く。外部の読み込み・保存・通信はない。
// ・画面の操作をさえぎらない（押す・さわる・キーを打つと、すぐに消える）。点滅・速い動き・音は入れない。
// ・「視差効果を減らす」設定の人には、動かない絵をうっすら見せるだけにする。
// ・言葉は、祝うことを求めない短い文にする（ひとりで過ごす人・喪中の人・祝わない人もいるため）。

const TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (x) => { const t = clamp(x); return t * t * (3 - 2 * t); };
const { sin, cos, sqrt, hypot, abs } = Math;

const TEXT = {
  welcome: { ja: '今日も、良い日になりますように。', kana: 'きょうも、いい ひに なりますように。', en: 'May today be a good day for you.' },
  christmas: { ja: 'おだやかなひとときを。', kana: 'おだやかな ひとときを。', en: 'Wishing you a quiet moment.' },
  yearend: { ja: '一年、おつかれさまでした。', kana: 'いちねん、おつかれさまでした。', en: 'You’ve come a long way this year.' },
  newyear: { ja: '新しい年も、あなたのペースで。', kana: 'あたらしい としも、あなたの ペースで。', en: 'A new year, at your own pace.' },
  kindness: { ja: '自分にも、やさしい日に。', kana: 'じぶんにも、やさしい ひに。', en: 'Be kind to yourself today, too.' },
  earthday: { ja: '今日も、この星で。', kana: 'きょうも、この ほしで。', en: 'Here, on this planet, today.' },
  stars: { ja: '願いごとは、小さくてもいい。', kana: 'ねがいごとは、ちいさくても いい。', en: 'Small wishes count, too.' },
  moon: { ja: '月を眺める日に。', kana: 'つきを ながめる ひに。', en: 'A day for looking up at the moon.' },
  lantern: { ja: '灯をくわえて、夜の散歩。', kana: 'あかりを くわえて、よるの さんぽ。', en: 'An evening stroll with a little light.' },
};

// 決まった並びの乱数（いつ見ても同じ絵になる）
function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// 色ごとの、ふちのやわらかい光の点
const COLORS = {
  gold: [255, 214, 140], amber: [226, 158, 92], brown: [184, 122, 78], cream: [255, 240, 214], white: [240, 246, 255],
  red: [240, 84, 88], rose: [255, 150, 170], pink: [255, 196, 214], blue: [130, 186, 255], sky: [170, 220, 255],
  teal: [104, 214, 206], violet: [186, 160, 255], green: [140, 214, 158], ink: [120, 134, 190], orange: [255, 170, 92],
};
function makeSprites(size = 24) {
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
const tone = (cols, k) => {
  const m = [0, 1, 2].map((i) => cols.reduce((n, c) => n + COLORS[c][i], 0) / cols.length);
  return `rgb(${m.map((v, i) => Math.round(v * 0.2 * k + [5, 8, 17][i])).join(',')})`;
};
// 3点をなめらかに通る線（翼のふち）
const arc3 = (a, b, c, u) => {
  const [p, q, r] = [(1 - u) * (1 - 2 * u), 4 * u * (1 - u), u * (2 * u - 1)];
  return [a[0] * p + b[0] * q + c[0] * r, a[1] * p + b[1] * q + c[1] * r];
};
const FEATHERS = 15;
class Figure {
  constructor(parts, pose, density, seed) {
    this.parts = parts;
    const rand = rng(seed);
    const D = 4300 * density;
    const len = (g) => hypot(g[2] - g[0], g[3] - g[1]);
    const inside = (g, x, y) => { // 部品の中へどれだけ入っているか（1 が芯、0 がふち、負は外）
      const [dx, dy] = [g[2] - g[0], g[3] - g[1]];
      const h = clamp(((x - g[0]) * dx + (y - g[1]) * dy) / (dx * dx + dy * dy || 1e-9));
      return 1 - hypot(x - g[0] - dx * h, y - g[1] - dy * h) / lerp(g[4], g[5], h);
    };
    this.inside = inside;
    parts.forEach((p, at) => {
      const g = pose[p.id];
      p.dots = [];
      p.near = [];
      p.tone = tone(p.base || p.colors, (p.alpha ?? 1) * (p.glow ? 2.2 : 1));
      if (!g) return;
      const add = (o) => p.dots.push({ j: rand() * TAU, z: rand() ** 1.6, c: p.colors[(rand() * p.colors.length) | 0], hi: rand() < 0.05 ? 0.38 : 0, ...o });
      const size = p.wing ? 0.62 : p.quad ? abs((g[4] - g[0]) * (g[7] - g[3]) - (g[6] - g[2]) * (g[5] - g[1])) / 2 : (len(g) + g[4] + g[5]) * 2 * Math.max(g[4], g[5]);
      const n = Math.max(10, Math.round(size * D));
      if (!p.wing && !p.quad) p.near = parts.filter((q, k) => { const b = pose[q.id]; return k !== at && b && !q.quad && !q.wing && q.colors === p.colors && (q.alpha ?? 1) === (p.alpha ?? 1) && [0, 0.25, 0.5, 0.75, 1].some((h) => [0, 0.5, 1].some((m) => hypot(lerp(g[0], g[2], h) - lerp(b[0], b[2], m), lerp(g[1], g[3], h) - lerp(b[1], b[3], m)) < (lerp(g[4], g[5], h) + lerp(b[4], b[5], m)) * 0.8)); });
      for (let i = 0; i < n; i++) {
        const u = (0.5 + i * 0.7548776662 + rand() * 0.09) % 1;
        const v = (0.5 + i * 0.5698402910 + rand() * 0.22) % 1;
        if (p.quad || p.wing) { add({ u, v }); continue; }
        // 細い所・丸い端では粒を減らし、どこも同じ濃さにする
        const d = len(g);
        const m = u * (d + g[4] + g[5]) - g[4];
        const cap = m < 0 ? sqrt(clamp(1 - (m / g[4]) ** 2)) : m > d ? sqrt(clamp(1 - ((m - d) / g[5]) ** 2)) : 1;
        if (rand() > (cap * lerp(g[4], g[5], clamp(m / (d || 1e-6)))) / Math.max(g[4], g[5]) + 0.06) continue;
        add({ u, v: v * 2 - 1 });
      }
    });
  }
  draw(E, pose, X, Y, S, t, alpha) {
    const { ctx } = E;
    const spr = E.fine;
    const px = (x) => X + x * S;
    const py = (y) => Y - y * S;
    const unit = clamp(S * 0.0128 * E.k, 0.72, 1.6);
    const put = (q, x, y, al) => {
      const r = unit * (0.74 + q.z * 0.95);
      const k = alpha * al * (0.92 + 0.08 * sin(t * 1.2 + q.j));
      ctx.globalAlpha = k < 1 ? k : 1;
      ctx.drawImage(spr[q.c], px(x) - r, py(y) - r, r * 2, r * 2);
    };
    const lay = (p) => { ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = alpha * 0.96; ctx.fillStyle = p.tone; ctx.beginPath(); };
    for (const p of this.parts) {
      const g = pose[p.id];
      if (!g) continue;
      const k = p.alpha ?? 1;
      if (p.wing) { this.wing(ctx, p, g, k, lay, put, px, py); continue; }
      if (p.eye) {
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = alpha;
        for (const [c, r, o] of [['#05070d', 1.25, 0], [p.eye, 0.95, 0], ['#fff', 0.36, 0.35]]) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(px(g[0] - g[4] * o), py(g[1] + g[4] * o), g[4] * S * r, 0, TAU); ctx.fill(); }
        continue;
      }
      if (p.quad) {
        lay(p);
        ctx.moveTo(px(g[0]), py(g[1]));
        for (let i = 2; i < 8; i += 2) ctx.lineTo(px(g[i]), py(g[i + 1]));
        ctx.fill();
        ctx.globalCompositeOperation = 'lighter';
        for (const q of p.dots) put(q, lerp(lerp(g[0], g[2], q.u), lerp(g[6], g[4], q.u), q.v), lerp(lerp(g[1], g[3], q.u), lerp(g[7], g[5], q.u), q.v), k * (0.2 + 0.4 * abs(q.v * 2 - 1) ** 3 + q.hi));
        continue;
      }
      const [ax, ay, bx, by, ra, rb] = g;
      const d = hypot(bx - ax, by - ay) || 1e-6;
      const [ex, ey] = [(bx - ax) / d, (by - ay) / d];
      const an = Math.atan2(-ey, ex);
      const to = Math.acos(clamp((ra - rb) / d, -1, 1)); // 2つの円に接する線で、くびれのない輪郭にする
      lay(p);
      if (d > abs(ra - rb)) {
        ctx.arc(px(ax), py(ay), ra * S, an + to, an - to + TAU);
        ctx.arc(px(bx), py(by), rb * S, an - to, an + to);
      } else ctx.arc(px(ra > rb ? ax : bx), py(ra > rb ? ay : by), Math.max(ra, rb) * S, 0, TAU);
      ctx.fill();
      ctx.globalCompositeOperation = 'lighter';
      const near = p.near.map((q) => pose[q.id]).filter(Boolean);
      const L = d + ra + rb;
      for (const q of p.dots) {
        const m = q.u * L - ra;
        const r = lerp(ra, rb, clamp(m / d));
        const e = m < 0 ? m / ra : m > d ? (m - d) / rb : 0;
        const w = sqrt(1 - e * e) * q.v;
        const x = ax + ex * m - ey * w * r;
        const y = ay + ey * m + ex * w * r;
        let J = 0;
        for (const b of near) { const o = this.inside(b, x, y) * 2.4; if (o > J) J = o; }
        const f = 1 - ease(J);
        const nx = (ex * e - ey * w) * f;
        const ny = (ey * e + ex * w) * f;
        const rim = Math.max(0, nx * nx + ny * ny - 0.72) / 0.28;
        const lit = 0.17 + 1.45 * clamp(-0.34 * nx + 0.84 * ny + 0.15) ** 1.4 + 0.5 * rim * (0.35 + 0.65 * clamp(ny + 0.4)) + q.hi + 0.09 * (1 - f) + (p.glow ? 0.5 : 0);
        put(q, x, y, k * lit);
      }
    }
  }
  // 翼：前のふちと後ろのふちをなめらかな線でつなぎ、羽を1枚ずつ並べて見せる
  wing(ctx, p, g, k, lay, put, px, py) {
    const [l0, l1, l2, t0, t1, t2] = g;
    const at = (u, v) => {
      const a = arc3(l0, l1, l2, u);
      const b = arc3(t0, t1, t2, u);
      const fr = (u * FEATHERS) % 1;
      const w = v * (1 - (0.05 + 0.13 * u) * (2 * fr - 1) ** 2) * (u > 0.86 ? sqrt(clamp(1 - ((u - 0.86) / 0.14) ** 2)) : 1);
      return [lerp(a[0], b[0], w), lerp(a[1], b[1], w)];
    };
    lay(p);
    for (let i = 0; i <= 30; i++) { const [x, y] = at(i / 30, 0); ctx.lineTo(px(x), py(y)); }
    for (let i = FEATHERS * 6; i >= 0; i--) { const [x, y] = at(Math.min(0.9999, i / (FEATHERS * 6)), 1); ctx.lineTo(px(x), py(y)); }
    ctx.fill();
    // 横から見て細くなったときに、粒が重なって光りすぎないようにする
    const [c1, c2] = [at(0.5, 0), at(0.5, 0.98)];
    const thin = clamp(0.3 + hypot(c1[0] - c2[0], c1[1] - c2[1]) * hypot(l2[0] - l0[0], l2[1] - l0[1]) * 1.5);
    ctx.globalCompositeOperation = 'lighter';
    for (const q of p.dots) {
      const [x, y] = at(q.u, q.v);
      const fr = (q.u * FEATHERS) % 1;
      const quill = q.v > 0.3 ? 1 - 0.72 * abs(2 * fr - 1) ** 1.6 : 0.8; // 羽と羽のあいだは暗い
      const dark = p.dark && q.v > 0.42 - q.u * 0.2;
      const c = q.c;
      if (dark) q.c = q.z < 0.6 ? 'ink' : 'violet';
      put(q, x, y, k * thin * (dark ? 0.32 : 1) * ((0.27 + 1.2 * (1 - q.v) ** 2.6) * quill + 0.2 * q.v ** 6 + q.hi * 0.8));
      q.c = c;
    }
  }
}

// 2つの骨でできた足（付け根・曲げの角度・長さ）。角度は真下が 0、前がプラス
const leg = (x, y, a, b, l1, l2) => {
  const kx = x + sin(a) * l1;
  const ky = y - cos(a) * l1;
  return [x, y, kx, ky, kx + sin(a + b) * l2, ky - cos(a + b) * l2];
};

// ---- 四つ足の動物 ----
function quadLegs(pose, t, { front, back, l1, l2, r, speed, reach, far = 0.06 }) {
  const step = (name, base, ph, isFront) => {
    const a = sin(t * speed + ph) * reach + (isFront ? 0.08 : -0.05);
    const lift = Math.max(0, cos(t * speed + ph));
    const b = isFront ? -0.15 - lift * reach * 1.9 : 0.25 - lift * reach * 1.7 - 0.1;
    const o = name.endsWith('F') ? far : 0;
    const [x0, y0, x1, y1, x2, y2] = leg(base[0] + o, base[1], a, b, l1, l2);
    pose[name + '1'] = [x0, y0, x1, y1, r, r * 0.52];
    pose[name + '2'] = [x1, y1, x2, y2, r * 0.5, r * 0.36];
    pose[name + '3'] = [x2, y2, x2 + 0.045, y2 - 0.02, r * 0.5, r * 0.42];
  };
  step('foN', front, 0, true);
  step('foF', front, 0.9, true);
  step('baN', back, 2.6, false);
  step('baF', back, 3.5, false);
}
const legParts = (n, colors, hoof, k = 1) => ['foF', 'baF', 'foN', 'baN'].flatMap((id) => {
  const alpha = id.endsWith('F') ? 0.55 : 1;
  return [
    { id: id + '1', colors, alpha }, { id: id + '2', colors, alpha }, { id: id + '3', colors: hoof, alpha },
  ];
});

// トナカイと、その背に乗るサンタ
function riderParts() {
  const fur = ['amber', 'brown', 'brown', 'gold'];
  const coat = ['red', 'red', 'red', 'rose'];
  const horn = ['gold', 'cream'];
  const L = legParts(1, fur, ['cream', 'amber']);
  const antler = (s, alpha) => ['a', 'b', 'c', 'd', 'e', 'f'].map((k) => ({ id: 'h' + s + k, colors: horn, alpha }));
  return [
    ...L.slice(0, 6), ...antler('F', 0.5),
    { id: 'tail', colors: ['cream', 'white'] },
    { id: 'body', colors: fur }, { id: 'rump', colors: fur }, { id: 'neck', colors: fur }, { id: 'mane', colors: ['cream', 'gold', 'amber', 'brown'] },
    ...L.slice(6),
    { id: 'head', colors: fur }, { id: 'nose', colors: ['cream', 'amber'] }, { id: 'ear', colors: ['amber', 'cream'] }, ...antler('N', 1),
    { id: 'eye', colors: ['white'], eye: '#2a1a12' },
    { id: 'sack', colors: ['gold', 'orange', 'cream', 'amber'] }, { id: 'sackTop', colors: ['cream', 'gold'] },
    { id: 'cloth', colors: ['green', 'teal', 'gold'] },
    { id: 'torso', colors: coat }, { id: 'hem', colors: ['white', 'cream'] },
    { id: 'thigh', colors: coat }, { id: 'shin', colors: coat }, { id: 'boot', colors: ['ink', 'white'] },
    { id: 'face', colors: ['cream', 'pink'], base: ['rose', 'orange'] }, { id: 'look', colors: ['white'], eye: '#2a1a12' }, { id: 'beard', colors: ['white', 'white', 'cream'], base: ['blue', 'sky', 'cream'] },
    { id: 'hat1', colors: coat }, { id: 'hat2', colors: coat }, { id: 'brim', colors: ['white', 'cream'] }, { id: 'pom', colors: ['white'] },
    { id: 'arm1', colors: coat }, { id: 'arm2', colors: coat }, { id: 'glove', colors: ['white', 'cream'] },
    { id: 'rein1', colors: ['gold'] }, { id: 'rein2', colors: ['gold'] },
  ];
}
function riderPose(t) {
  const p = {};
  const sp = 3.1;
  const b = sin(t * sp + 0.5) * 0.035;
  const nod = sin(t * sp + 1.2) * 0.03;
  quadLegs(p, t, { front: [0.52, -0.08 + b], back: [-0.78, -0.04 + b], l1: 0.46, l2: 0.5, r: 0.115, speed: sp, reach: 0.62 });
  p.body = [-0.62, 0.1 + b, 0.5, 0.12 + b, 0.27, 0.3];
  p.rump = [-0.8, 0.1 + b, -0.6, 0.1 + b, 0.24, 0.27];
  p.tail = [-1.04, 0.24 + b, -1.14, 0.3 + b + nod, 0.07, 0.04];
  p.neck = [0.62, 0.24 + b, 0.98, 0.78 + b + nod, 0.23, 0.13];
  p.mane = [0.74, 0.12 + b, 0.98, 0.56 + b + nod, 0.15, 0.08];
  const hx = 1.04;
  const hy = 0.86 + b + nod;
  p.head = [hx, hy, hx + 0.27, hy - 0.1, 0.13, 0.085];
  p.nose = [hx + 0.33, hy - 0.125, hx + 0.38, hy - 0.14, 0.072, 0.06];
  p.ear = [hx - 0.1, hy + 0.08, hx - 0.26, hy + 0.13, 0.05, 0.02];
  p.eye = [hx + 0.09, hy + 0.035, hx + 0.095, hy + 0.035, 0.02, 0.02];
  // 角：後ろへ反ってから前へ起き上がる主枝と、4本の小枝
  for (const [s, o] of [['N', 0], ['F', 0.1]]) {
    const x = hx - 0.02 + o;
    const y = hy + 0.11;
    p['h' + s + 'a'] = [x, y, x - 0.2, y + 0.3, 0.03, 0.026];
    p['h' + s + 'b'] = [x - 0.2, y + 0.3, x - 0.14, y + 0.62, 0.026, 0.02];
    p['h' + s + 'c'] = [x - 0.14, y + 0.62, x + 0.08, y + 0.82, 0.02, 0.01];
    p['h' + s + 'd'] = [x - 0.06, y + 0.1, x + 0.2, y + 0.24, 0.022, 0.01];
    p['h' + s + 'e'] = [x - 0.18, y + 0.44, x - 0.38, y + 0.6, 0.02, 0.01];
    p['h' + s + 'f'] = [x - 0.15, y + 0.6, x - 0.24, y + 0.84, 0.018, 0.01];
  }
  const y = b * 1.15;
  const x = -0.16;
  p.cloth = [x - 0.2, 0.4 + y, x + 0.24, 0.4 + y, 0.06, 0.06];
  p.sack = [x - 0.52, 0.75 + y, x - 0.47, 0.82 + y, 0.33, 0.3];
  p.sackTop = [x - 0.36, 1.12 + y, x - 0.24, 1.08 + y, 0.07, 0.05];
  p.torso = [x, 0.6 + y, x + 0.06, 0.98 + y, 0.26, 0.19];
  p.hem = [x - 0.2, 0.46 + y, x + 0.2, 0.46 + y, 0.06, 0.06];
  p.thigh = [x + 0.06, 0.47 + y, x + 0.36, 0.28 + y, 0.13, 0.105];
  p.shin = [x + 0.36, 0.27 + y, x + 0.3, -0.04 + y, 0.095, 0.075];
  p.boot = [x + 0.3, -0.1 + y, x + 0.42, -0.14 + y, 0.075, 0.06];
  p.face = [x + 0.13, 1.25 + y, x + 0.15, 1.25 + y, 0.15, 0.14];
  p.look = [x + 0.2, 1.275 + y, x + 0.2, 1.275 + y, 0.017, 0.017];
  p.beard = [x + 0.2, 1.14 + y, x + 0.21, 0.98 + y, 0.13, 0.08];
  p.brim = [x - 0.04, 1.37 + y, x + 0.26, 1.35 + y, 0.045, 0.045];
  const f = sin(t * 1.7) * 0.05;
  p.hat1 = [x + 0.1, 1.44 + y, x - 0.03, 1.66 + y, 0.135, 0.08];
  p.hat2 = [x - 0.03, 1.66 + y, x - 0.26, 1.64 + y + f, 0.075, 0.035];
  p.pom = [x - 0.31, 1.6 + y + f, x - 0.32, 1.6 + y + f, 0.065, 0.065];
  p.arm1 = [x + 0.08, 0.93 + y, x + 0.24, 0.7 + y, 0.095, 0.08];
  p.arm2 = [x + 0.24, 0.7 + y, x + 0.5, 0.76 + y, 0.08, 0.065];
  p.glove = [x + 0.56, 0.78 + y, x + 0.58, 0.78 + y, 0.065, 0.06];
  p.rein1 = [x + 0.6, 0.77 + y, 0.88, 0.62 + b, 0.008, 0.008];
  p.rein2 = [0.88, 0.62 + b, hx + 0.24, hy - 0.12, 0.008, 0.008];
  return p;
}

// ---- 鳥（白鳥・鶴） ----
function birdParts(kind) {
  const w = ['white', 'white', 'sky', 'cream'];
  const crane = kind === 'crane';
  const night = ['blue', 'blue', 'sky', 'ink']; // 白い羽の影は青
  const tip = crane ? ['ink', 'ink', 'violet'] : w;
  return [
    { id: 'wF', wing: 1, dark: crane, colors: ['sky', 'blue', 'white'], base: ['blue', 'blue', 'ink'], alpha: 0.62 },
    ...(crane ? [{ id: 'l1', colors: ['ink', 'violet'] }] : []),
    { id: 'tail', quad: 1, colors: crane ? tip : w, base: night },
    { id: 'body', colors: w, base: night }, { id: 'n1', colors: w, base: night }, { id: 'n2', colors: crane ? ['ink', 'white'] : w, base: night },
    { id: 'head', colors: w, base: night }, { id: 'crown', colors: crane ? ['red', 'rose'] : w }, { id: 'beak', colors: crane ? ['cream', 'ink'] : ['orange', 'gold'] },
    { id: 'wN', wing: 1, dark: crane, colors: w, base: night },
  ];
}
function birdPose(t, ph, kind) {
  const crane = kind === 'crane';
  const f = sin(t * 2.3 + ph);
  const g = sin(t * 2.3 + ph - 0.9);
  const b = -f * 0.04;
  const p = {};
  p.body = [-0.36, b, 0.3, 0.04 + b, 0.1, crane ? 0.13 : 0.16];
  p.tail = [-0.3, 0.09 + b, -0.74, 0.045 + b, -0.72, -0.005 + b, -0.3, -0.09 + b];
  p.n1 = [0.36, 0.07 + b, 0.72, 0.13 + b, crane ? 0.075 : 0.09, 0.05];
  p.n2 = [0.72, 0.13 + b, 1.08, 0.15 + b, 0.048, 0.04];
  p.head = [1.12, 0.16 + b, 1.2, 0.15 + b, 0.06, 0.045];
  p.crown = [1.12, 0.205 + b, 1.16, 0.2 + b, 0.02, 0.02];
  p.beak = [1.25, 0.145 + b, crane ? 1.46 : 1.38, 0.12 + b, 0.026, 0.008];
  if (crane) p.l1 = [-0.5, -0.02 + b, -1.15, -0.05 + b + g * 0.02, 0.02, 0.012];
  // 翼：付け根は広く、先へ向かって細く長い。打ち下ろしでは先が遅れてしなる
  const wing = (s, o, k) => {
    const a1 = 0.25 + f * 0.75;
    const a2 = a1 + g * 0.55 - 0.1;
    const [y1, x1] = [sin(a1) * 0.62 * k, 0.02 - cos(a1) * 0.12];
    const [y2, x2] = [y1 + sin(a2) * 0.8 * k, x1 - 0.3 - cos(a2) * 0.2];
    p[s] = [[0.27 + o, 0.08 + b], [x1 + 0.2 + o, y1 + 0.08 + b], [x2 + 0.1 + o, y2 + 0.04 + b], [-0.32 + o, 0.05 + b], [x1 - 0.4 + o, y1 + b], [x2 - 0.12 + o, y2 - 0.02 + b]];
  };
  wing('wF', 0.14, 0.9);
  wing('wN', 0, 1);
  return p;
}

// ---- 鯨 ----
// 体は、頭から尾まで一続きのなめらかな形。背骨の波が頭から尾へ伝わり、粒はその曲がりにそって動く（節で折れない）。
// 位置：s は頭 0 〜 尾の付け根 1、v は背 +1 〜 腹 -1。背と腹のふくらみは、下の表を曲線でつなぐ
const WHALE_S = [0, 0.03, 0.1, 0.22, 0.36, 0.5, 0.66, 0.82, 1];
const WHALE_TOP = [0.24, 0.25, 0.276, 0.318, 0.342, 0.314, 0.228, 0.132, 0.056];
const WHALE_BOT = [0.24, 0.256, 0.294, 0.342, 0.36, 0.304, 0.198, 0.104, 0.05];
function curve(xs, ys, x) {
  let i = 0;
  while (i < xs.length - 2 && x > xs[i + 1]) i++;
  const h = xs[i + 1] - xs[i];
  const m = (j) => (j <= 0 ? (ys[1] - ys[0]) / (xs[1] - xs[0]) : j >= xs.length - 1 ? (ys[j] - ys[j - 1]) / (xs[j] - xs[j - 1]) : (ys[j + 1] - ys[j - 1]) / (xs[j + 1] - xs[j - 1]));
  const u = clamp((x - xs[i]) / h);
  const u2 = u * u;
  const u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * ys[i] + (u3 - 2 * u2 + u) * h * m(i) + (3 * u2 - 2 * u3) * ys[i + 1] + (u3 - u2) * h * m(i + 1);
}
const WHALE_N = 96; // 背骨を分ける細かさ（あいだは直線でつなぐが、細かいので折れて見えない）
const snout = (s) => sqrt(1 - (1 - Math.min(1, s / 0.12)) ** 2); // 頭を大きく丸くとじる
class Whale {
  constructor(n, seed) {
    const r = rng(seed);
    this.bx = new Float32Array(WHALE_N + 1);
    this.by = new Float32Array(WHALE_N + 1);
    this.nx = new Float32Array(WHALE_N + 1);
    this.ny = new Float32Array(WHALE_N + 1);
    this.top = Float32Array.from({ length: WHALE_N + 1 }, (_, i) => curve(WHALE_S, WHALE_TOP, i / WHALE_N) * snout(i / WHALE_N));
    this.bot = Float32Array.from({ length: WHALE_N + 1 }, (_, i) => curve(WHALE_S, WHALE_BOT, i / WHALE_N) * snout(i / WHALE_N));
    const put = (o) => ({ j: r() * TAU, z: r(), ...o });
    this.body = [];
    // むらなく散る並び（2つの無理数で少しずつずらす）に、わずかな乱れを足す。太い所ほど多く置く
    for (let i = 0, k = 0; k < n && i < n * 6; i++) {
      const s = (0.5 + i * 0.7548776662 + r() * 0.022) % 1;
      const w = (0.5 + i * 0.5698402910 + r() * 0.05) % 1;
      const v = sin((w * 2 - 1) * 1.45) / sin(1.45);
      if (r() > (this.top[(s * WHALE_N) | 0] + this.bot[(s * WHALE_N) | 0]) / 0.7 + 0.08) continue;
      k++;
      // 体の丸み：左上の手前から光が当たる。背は深い青、腹は白っぽく、のどには畝の筋
      const d = sqrt(Math.max(0, 1 - v * v));
      let lit = 0.16 + 0.62 * clamp(v * 0.95 + 0.12) ** 1.5 + 0.24 * Math.max(0, abs(v) - 0.88) / 0.12 + (r() < 0.05 ? 0.3 : 0);
      let c;
      const belly = v < -0.3 - 0.35 * clamp((s - 0.34) / 0.3);
      if (belly && s < 0.62) {
        const g = 0.5 + 0.5 * cos((v + s * 0.12) * 40);
        lit = (0.1 + 0.72 * g * g) * (0.62 + 0.38 * d);
        c = r() < 0.55 ? 'white' : r() < 0.6 ? 'cream' : 'sky';
      } else {
        const q = r();
        c = v > 0.45 ? (q < 0.55 ? 'blue' : q < 0.85 ? 'sky' : 'white') : q < 0.6 ? 'blue' : q < 0.82 ? 'teal' : 'sky';
      }
      // 口の線は、暗くあけておく
      if (s < 0.24 && abs(v - (-0.2 + s * 0.5)) < 0.05) continue;
      this.body.push(put({ s: s * WHALE_N, v: v + (r() - 0.5) * 0.03, lit, c }));
    }
    const fin = (count) => Array.from({ length: count }, (_, i) => put({ u: ((0.5 + i * 0.7548776662 + r() * 0.05) % 1) ** 0.86, w: ((0.5 + i * 0.5698402910 + r() * 0.12) % 1) * 2 - 1, c: ['sky', 'white', 'blue', 'sky'][(r() * 4) | 0] }));
    this.fluN = fin((n * 0.085) | 0);
    this.fluF = fin((n * 0.06) | 0);
    this.dor = fin((n * 0.02) | 0);
  }
  spine(t) {
    const w = 1.28;
    for (let i = 0; i <= WHALE_N; i++) {
      const s = i / WHALE_N;
      const amp = 0.012 + 0.115 * s * s;
      const ph = t * w - s * 2.5;
      const dy = amp * sin(ph);
      this.bx[i] = 1.1 - 2.42 * s;
      this.by[i] = dy + 0.05 * sin(s * 2.6) - 0.03;
      const sl = (0.23 * s * sin(ph) - amp * 2.5 * cos(ph) + 0.13 * cos(s * 2.6)) / -2.42;
      const q = sqrt(1 + sl * sl);
      this.nx[i] = -sl / q;
      this.ny[i] = 1 / q;
    }
  }
  draw(E, X, Y, S, t, a) {
    this.spine(t);
    const { ctx } = E;
    const { bx, by, nx, ny, top, bot } = this;
    const unit = S * 0.0119 * E.k;
    const spr = E.fine;
    const put = (x, y, r, al, c) => { ctx.globalAlpha = al < 1 ? al : 1; ctx.drawImage(spr[c], X + x * S - r, Y - y * S - r, r * 2, r * 2); };
    const base = '#081022';
    // いま描いた形に、うすい光をのせる（粒のすき間が黒く抜けて見えないように）
    const glow = (al, st = 'rgb(116, 170, 232)') => { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a * al; ctx.fillStyle = st; ctx.fill(); };
    // 尾びれ：左右に広がる面を、少し上から見た形。付け根の動きより遅れてあおぐ
    const flu = (pts, k) => {
      const n = WHALE_N;
      const pitch = cos(t * 1.28 - 3.15) * 0.42;
      const side = k ? -1 : 1;
      const at = (u, w) => {
        // 前のふちは後ろへ流れ、先へ行くほど細くとがる
        const c = 0.05 - 0.46 * u ** 1.5 - w * 0.34 * (1 - u) ** 0.7 * (1 + 0.5 * u);
        const lag = sin(t * 1.28 - 3.5) * 0.09 * u * u;
        return [bx[n] + c + u * side * 0.07 + 0.05, by[n] + pitch * c * 0.8 + side * u * 0.36 + lag];
      };
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = a * (k ? 0.72 : 0.45);
      ctx.fillStyle = base;
      ctx.beginPath();
      for (let q = 0; q <= 16; q++) { const [x, y] = at(q / 16, 0); ctx.lineTo(X + x * S, Y - y * S); }
      for (let q = 16; q >= 0; q--) { const [x, y] = at(q / 16, 1); ctx.lineTo(X + x * S, Y - y * S); }
      ctx.fill();
      glow(k ? 0.2 : 0.1);
      ctx.globalCompositeOperation = 'lighter';
      for (const p of pts) {
        const w = p.w * 0.5 + 0.5;
        const [x, y] = at(p.u, w);
        put(x, y, unit * (0.7 + p.z * 0.65), a * (k ? 0.85 : 0.5) * (0.4 + 0.5 * abs(p.w) ** 4) * (1 - 0.6 * p.u ** 4), p.c);
      }
    };
    flu(this.fluF, 0);
    // 体の下地（うしろの粒が透けて形がにごらないように）
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = a * 0.86;
    ctx.fillStyle = base;
    ctx.beginPath();
    for (let i = 0; i <= WHALE_N; i += 2) ctx.lineTo(X + (bx[i] + nx[i] * top[i]) * S, Y - (by[i] + ny[i] * top[i]) * S);
    for (let i = WHALE_N; i >= 0; i -= 2) ctx.lineTo(X + (bx[i] - nx[i] * bot[i]) * S, Y - (by[i] - ny[i] * bot[i]) * S);
    ctx.fill();
    const lg = ctx.createLinearGradient(X + 0.1 * S, Y - 0.3 * S, X, Y + 0.38 * S);
    for (const [o, c] of [[0, '#86bdf0'], [0.22, '#3f76ba'], [0.5, '#142f60'], [0.64, '#22406e'], [0.84, '#7d93b0'], [1, '#263a5c']]) lg.addColorStop(o, c);
    glow(0.42, lg);
    ctx.globalCompositeOperation = 'lighter';
    for (const p of this.dor) {
      // 背びれ：小さな三角。前はなだらか、後ろは少しえぐれる
      const h = (p.w * 0.5 + 0.5) * p.u;
      const q = (0.665 - 0.085 * p.u + 0.055 * h) * WHALE_N;
      const i = q | 0;
      const f = q - i;
      const y = lerp(top[i], top[i + 1], f) - 0.012 + 0.066 * h;
      put(lerp(bx[i], bx[i + 1], f) + nx[i] * y, lerp(by[i], by[i + 1], f) + ny[i] * y, unit * 0.85, a * 0.42, 'sky');
    }
    for (const p of this.body) {
      const i = p.s | 0;
      const f = p.s - i;
      const h = p.v > 0 ? lerp(top[i], top[i + 1], f) * p.v : lerp(bot[i], bot[i + 1], f) * p.v;
      const x = lerp(bx[i], bx[i + 1], f) + lerp(nx[i], nx[i + 1], f) * h;
      const y = lerp(by[i], by[i + 1], f) + lerp(ny[i], ny[i + 1], f) * h;
      // 水面からさす光のゆらめきが、背をゆっくり流れる
      const cau = p.v > -0.2 ? 0.2 * sin(p.s * 0.16 + t * 0.9 + 2 * sin(p.v * 3 + t * 0.35)) ** 2 * (0.4 + p.v * 0.6) : 0;
      put(x, y, unit * (0.66 + p.z * p.z * 1.05), a * (p.lit + cau) * (0.92 + 0.08 * sin(t * 1.1 + p.j)), p.c);
    }
    flu(this.fluN, 1);
    // 目：小さな光を1つ
    const e = (WHALE_N * 0.17) | 0;
    const ex = bx[e] - nx[e] * 0.052;
    const ey = by[e] - ny[e] * 0.052;
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = a * 0.95;
    ctx.fillStyle = '#04070f';
    ctx.beginPath();
    ctx.arc(X + ex * S, Y - ey * S, S * 0.021, 0, TAU);
    ctx.fill();
    ctx.globalCompositeOperation = 'lighter';
    put(ex + 0.004, ey + 0.006, S * 0.014, a, 'white');
  }
}

// ---- うさぎ ----
function rabbitParts() {
  const base = ['blue', 'violet', 'pink', 'ink']; // 白い毛の影は青むらさき
  const c = ['white', 'cream', 'white', 'pink'];
  const far = { colors: c, base, alpha: 0.6 };
  return [
    { id: 'earF', ...far }, { id: 'F1', ...far }, { id: 'F2', ...far }, { id: 'B1', ...far }, { id: 'B2', ...far }, { id: 'B3', ...far },
    { id: 'tail', colors: ['white'], base }, { id: 'loin', colors: c, base }, { id: 'chest', colors: c, base }, { id: 'neck', colors: c, base },
    { id: 'f1', colors: c, base }, { id: 'f2', colors: c, base },
    { id: 'b1', colors: c, base }, { id: 'b2', colors: c, base }, { id: 'b3', colors: c, base },
    { id: 'head', colors: c, base }, { id: 'ear', colors: ['white', 'pink'], base }, { id: 'eye', colors: ['red'], eye: '#c8414e' },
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

// ---- 灯をくわえた猫 ----
function catParts() {
  const c = ['violet', 'ink', 'ink', 'blue'];
  const tip = ['violet', 'white'];
  const paw = (id, k) => { const o = id === id.toUpperCase() ? { alpha: 0.55 } : {}; return [{ id: id + '1', colors: c, ...o }, { id: id + '2', colors: c, ...o }, { id: id + '3', colors: c, ...o }, { id: id + '4', colors: ['violet', 'white'], ...o }]; };
  return [
    ...paw('F', 0.8), ...paw('B', 1), ...Array.from({ length: 12 }, (_, k) => ({ id: 't' + k, colors: k > 9 ? tip : c })),
    { id: 'loin', colors: c }, { id: 'chest', colors: c }, { id: 'neck', colors: c }, ...paw('b', 1.2), ...paw('f', 1),
    { id: 'e2', quad: 1, colors: ['violet', 'pink'], alpha: 0.7 }, { id: 'head', colors: c }, { id: 'muz', colors: ['violet', 'white'] }, { id: 'e1', quad: 1, colors: ['violet', 'pink'] },
    { id: 'eye', colors: ['gold'], eye: '#f0c04a' },
    { id: 'cord', colors: ['gold'] }, { id: 'lamp', colors: ['orange', 'gold', 'cream'], glow: true }, { id: 'cap', colors: ['cream'] }, { id: 'cap2', colors: ['cream'] },
  ];
}
// 付け根と足首の位置から、あいだの関節を求める（side：曲がる向き。1 は前、-1 は後ろ）
function joint(ax, ay, bx, by, l1, l2, side) {
  const d = clamp(hypot(bx - ax, by - ay), 0.01, l1 + l2 - 0.002);
  const m = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const o = sqrt(Math.max(0, l1 * l1 - m * m)) * side;
  const [ux, uy] = [(bx - ax) / d, (by - ay) / d];
  return [ax + ux * m - uy * o, ay + uy * m + ux * o];
}
// 猫の歩き：足は1本ずつ順に出る（後ろ・前・反対の後ろ・反対の前）。地面についた足は、体の進む速さと同じだけ後ろへ流れるので、すべって見えない。
// step：1歩で進む長さ、v：1秒に進む長さ（どちらも体の大きさを1とした比）
function catPose(t, v, step) {
  const p = {};
  const duty = 0.64;
  const w = t * v * duty / step; // 歩みの回数
  const ground = -0.62;
  const sway = (ph) => sin((w * 2 + ph) * TAU);
  const hipY = 0.03 + sway(0.1) * 0.014;
  const shoY = 0.03 + sway(0.6) * 0.014;
  const foot = (ph) => {
    const k = (((w + ph) % 1) + 1) % 1;
    if (k < duty) return [lerp(0.5, -0.5, k / duty) * step, 0, 0];
    const q = (k - duty) / (1 - duty);
    return [lerp(-0.5, 0.5, ease(q)) * step, sin(q * Math.PI) * 0.1, sin(q * Math.PI)];
  };
  const back = (id, ph, o) => {
    const [fx, fy, up] = foot(ph);
    const [hx, hy] = [-0.44 + o, hipY];
    const [x, y] = [-0.47 + o + fx, ground + fy];
    const [ax, ay] = [x - 0.09 - up * 0.05, y + 0.15 + up * 0.02]; // かかと
    const [kx, ky] = joint(hx, hy, ax, ay, 0.29, 0.3, 1);
    p[id + '1'] = [hx, hy, kx, ky, 0.135, 0.08];
    p[id + '2'] = [kx, ky, ax, ay, 0.068, 0.04];
    p[id + '3'] = [ax, ay, x, y + 0.02, 0.038, 0.034];
    p[id + '4'] = [x, y + 0.015, x + 0.05, y + 0.005 - up * 0.02, 0.038, 0.034];
  };
  const front = (id, ph, o) => {
    const [fx, fy, up] = foot(ph);
    const [hx, hy] = [0.36 + o, shoY - 0.02];
    const [x, y] = [0.38 + o + fx, ground + fy];
    const [ax, ay] = [x - 0.015 - up * 0.07, y + 0.1 + up * 0.03]; // 手首
    const [kx, ky] = joint(hx, hy, ax, ay, 0.27, 0.29, -1);
    p[id + '1'] = [hx, hy, kx, ky, 0.105, 0.06];
    p[id + '2'] = [kx, ky, ax, ay, 0.054, 0.038];
    p[id + '3'] = [ax, ay, x, y + 0.02, 0.036, 0.034];
    p[id + '4'] = [x, y + 0.015, x + 0.045, y + 0.005 - up * 0.02, 0.037, 0.033];
  };
  back('b', 0, 0);
  front('f', 0.75, 0);
  back('B', 0.5, 0.05);
  front('F', 0.25, 0.05);
  const mid = [-0.05, 0.02 + (hipY + shoY) / 2];
  p.loin = [-0.46, hipY + 0.02, ...mid, 0.155, 0.145];
  p.chest = [...mid, 0.37, shoY + 0.04, 0.145, 0.165];
  const nod = sway(0.35) * 0.012;
  const [hx, hy] = [0.66, 0.31 + nod];
  p.neck = [0.4, shoY + 0.09, hx - 0.03, hy - 0.03, 0.135, 0.105];
  p.head = [hx, hy, hx + 0.07, hy - 0.01, 0.145, 0.125];
  p.muz = [hx + 0.15, hy - 0.06, hx + 0.18, hy - 0.065, 0.06, 0.05];
  p.e1 = [hx - 0.13, hy + 0.08, hx - 0.09, hy + 0.27, hx - 0.075, hy + 0.265, hx + 0.02, hy + 0.13];
  p.e2 = [hx + 0.02, hy + 0.12, hx + 0.075, hy + 0.265, hx + 0.09, hy + 0.26, hx + 0.13, hy + 0.09];
  p.eye = [hx + 0.115, hy + 0.025, hx + 0.12, hy + 0.025, 0.018, 0.018];
  // しっぽ：付け根から先へ、波がゆっくり伝わる
  let q = [-0.58, hipY + 0.09];
  const bend = [q];
  let a = 2.05;
  const wag = ease((t - 5) / 0.6); // 終わりぎわに、しっぽを大きめにふる
  for (let k = 0; k < 5; k++) {
    a -= 0.2 - sin(t * 1.5 - k * 0.75) * 0.13 * (1 - wag) - sin((t - 5) * 5.2 - k * 0.55) * 0.27 * wag - (k > 2 ? -0.34 : 0);
    q = [q[0] + cos(a + 0.55) * 0.2, q[1] + sin(a + 0.55) * 0.2];
    bend.push(q);
  }
  // 節のあいだを曲線でつなぐ
  const along = (u) => {
    const i = Math.min(4, u | 0);
    const f = u - i;
    const [p0, p1, p2, p3] = [bend[Math.max(0, i - 1)], bend[i], bend[i + 1], bend[Math.min(5, i + 2)]];
    return [0, 1].map((n) => 0.5 * (2 * p1[n] + (p2[n] - p0[n]) * f + (2 * p0[n] - 5 * p1[n] + 4 * p2[n] - p3[n]) * f * f + (3 * p1[n] - p0[n] - 3 * p2[n] + p3[n]) * f * f * f));
  };
  for (let k = 0; k < 12; k++) p['t' + k] = [...along((k * 5) / 12), ...along(((k + 1) * 5) / 12), 0.056 - k * 0.0021, 0.054 - k * 0.0021];
  const l = sin(w * TAU * 2) * 0.03;
  const m = [hx + 0.2, hy - 0.1];
  p.cord = [...m, m[0] + l * 0.4, m[1] - 0.12, 0.006, 0.006];
  p.cap = [m[0] - 0.04 + l * 0.6, m[1] - 0.14, m[0] + 0.04 + l * 0.6, m[1] - 0.14, 0.018, 0.018];
  p.lamp = [m[0] + l * 0.7, m[1] - 0.25, m[0] + l, m[1] - 0.35, 0.11, 0.11];
  p.cap2 = [m[0] - 0.04 + l, m[1] - 0.47, m[0] + 0.04 + l, m[1] - 0.47, 0.018, 0.018];
  return p;
}

// ---- 場面 ----
// 1つの点を置く
function dot(E, c, x, y, r, a) {
  if (a <= 0.004) return;
  E.ctx.globalAlpha = a > 1 ? 1 : a;
  E.ctx.drawImage((r < E.small ? E.fine : E.spr)[c], x - r, y - r, r * 2, r * 2);
}
// ゆっくり舞う光の粒（空気）
function makeAir(n, colors, seed) {
  const r = rng(seed);
  return Array.from({ length: n }, () => ({ x: r(), y: r(), z: 0.35 + r() * 0.65, j: r() * TAU, c: colors[(r() * colors.length) | 0] }));
}
function drawAir(E, air, t, a, fall = 0.02) {
  E.ctx.globalCompositeOperation = 'lighter';
  for (const q of air) {
    const y = (((q.y + t * fall * q.z) % 1) + 1) % 1;
    const x = q.x + sin(t * 0.35 + q.j) * 0.012;
    dot(E, q.c, x * E.W, y * E.H, (1 + q.z * 2.6) * E.k, a * q.z * 0.55 * ease(y * 6) * ease((1 - y) * 6));
  }
}
// 横切るものが後ろに残す光の尾
function drawTrail(E, trail, path, t, a, S, ox, oy) {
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
function makeTrail(n, colors, seed) {
  const r = rng(seed);
  return Array.from({ length: n }, () => ({ b: r(), life: 1 + r() * 1.7, ox: r() * 2 - 1, oy: r() * 2 - 1, z: r(), j: r() * TAU, c: colors[(r() * colors.length) | 0] }));
}
// 画面を左から右へ横切る道。進む速さは一定で、中ほどで少し高くなる
const crossing = (E, S, from, to, y, arc) => (t) => {
  const p = t / E.T;
  return [lerp(-from * S, E.W + to * S, p), E.H * y - sin(clamp(p) * Math.PI) * E.H * arc];
};

// 陸の場所。北から南へ3度ごとに1行、西経180度から東へ「海のマス数, 陸のマス数, 海, 陸…」の順（1マス3度、1行120マス）。
// サイトの世界地図（Natural Earth、パブリックドメイン）から数えた
const LAND = [
  [120],
  [120],
  [33, 6, 5, 9, 67],
  [28, 8, 2, 16, 11, 1, 1, 1, 23, 2, 27],
  [19, 1, 3, 1, 2, 1, 1, 2, 1, 3, 3, 16, 29, 1, 11, 3, 23],
  [19, 3, 2, 1, 1, 1, 1, 2, 1, 3, 7, 12, 25, 1, 8, 13, 1, 1, 5, 1, 12],
  [7, 2, 14, 3, 2, 1, 1, 7, 5, 8, 32, 2, 1, 28, 7],
  [0, 2, 3, 28, 1, 1, 1, 3, 3, 7, 16, 9, 2, 8, 1, 35],
  [5, 28, 1, 4, 5, 3, 7, 2, 9, 3, 1, 51, 1],
  [5, 24, 5, 2, 8, 2, 16, 4, 1, 45, 1, 1, 1, 3, 2],
  [8, 1, 5, 15, 5, 3, 1, 1, 23, 1, 1, 2, 1, 40, 6, 1, 6],
  [16, 16, 2, 6, 18, 1, 5, 1, 2, 38, 7, 2, 6],
  [17, 16, 1, 7, 16, 1, 1, 2, 1, 46, 4, 1, 7],
  [19, 19, 21, 49, 12],
  [19, 19, 22, 10, 1, 1, 1, 3, 2, 28, 1, 1, 12],
  [19, 18, 20, 1, 1, 3, 1, 7, 3, 3, 1, 28, 2, 1, 12],
  [19, 16, 22, 3, 5, 3, 2, 7, 1, 22, 1, 2, 17],
  [19, 16, 22, 3, 4, 1, 2, 1, 1, 8, 1, 22, 2, 1, 3, 1, 13],
  [20, 14, 24, 5, 9, 28, 4, 2, 14],
  [21, 12, 24, 8, 2, 2, 1, 30, 3, 1, 16],
  [23, 5, 4, 1, 23, 20, 1, 24, 19],
  [24, 4, 27, 22, 1, 1, 1, 20, 20],
  [25, 2, 6, 1, 21, 17, 1, 7, 3, 15, 22],
  [25, 3, 2, 1, 5, 1, 18, 17, 2, 5, 5, 4, 3, 4, 1, 1, 23],
  [27, 4, 24, 18, 1, 4, 6, 3, 4, 1, 1, 3, 4, 1, 19],
  [30, 2, 22, 22, 9, 2, 7, 2, 24],
  [31, 1, 3, 3, 1, 1, 15, 22, 8, 2, 8, 1, 24],
  [34, 6, 16, 21, 24, 1, 18],
  [34, 9, 14, 1, 5, 13, 16, 1, 5, 1, 21],
  [34, 9, 20, 12, 18, 2, 1, 3, 21],
  [33, 12, 18, 11, 20, 1, 2, 2, 1, 1, 1, 1, 1, 1, 15],
  [33, 14, 17, 9, 21, 1, 10, 3, 12],
  [34, 14, 16, 9, 23, 2, 8, 3, 11],
  [34, 14, 17, 8, 47],
  [2, 1, 32, 12, 17, 10, 2, 1, 26, 2, 2, 1, 12],
  [36, 11, 17, 9, 2, 2, 24, 7, 12],
  [37, 10, 17, 8, 3, 1, 24, 9, 11],
  [37, 9, 19, 7, 2, 2, 22, 12, 10],
  [36, 8, 21, 6, 27, 13, 9],
  [36, 8, 21, 6, 27, 13, 9],
  [36, 7, 23, 4, 29, 12, 9],
  [36, 6, 24, 1, 31, 2, 6, 4, 10],
  [35, 6, 66, 3, 8, 1, 1],
  [35, 4, 79, 1, 1],
  [36, 2, 79, 1, 2],
  [35, 3, 78, 1, 3],
  [35, 2, 83],
  [35, 2, 83],
  [120],
  [120],
  [120],
  [39, 1, 80],
  [37, 1, 37, 5, 8, 20, 12],
  [36, 3, 25, 2, 4, 13, 1, 30, 6],
  [27, 5, 1, 1, 2, 3, 15, 62, 4],
  [11, 26, 13, 64, 6],
  [6, 1, 3, 25, 1, 2, 5, 3, 4, 63, 7],
  [9, 30, 3, 72, 6],
  [0, 120],
  [0, 120],
];

const SCENES = {
  christmas: (E, d) => {
    const S = clamp(Math.min(E.W * 0.27, E.H * 0.2), 62, 190);
    const fig = new Figure(riderParts(), riderPose(0), d * 0.9, 1224);
    const path = crossing(E, S, 1.5, 1.6, E.W > E.H ? 0.52 : 0.56, 0.09);
    const trail = makeTrail(900 * d, ['gold', 'cream', 'white', 'sky', 'gold'], 5);
    const air = makeAir(110 * d, ['white', 'sky', 'cream'], 6);
    return (t, a) => {
      drawAir(E, air, t, a, 0.05);
      drawTrail(E, trail, path, t, a, S, -0.9, 0.1);
      const [x, y] = path(t);
      fig.draw(E, riderPose(t), x, y, S, t, a);
    };
  },
  yearend: (E, d) => birds(E, d, 'swan', [[0, 0, 1], [-1.75, 0.62, 0.8], [-1.95, -0.72, 0.74]], 0.5),
  newyear: (E, d) => {
    const r = rng(101);
    const R = Math.min(E.W * 0.3, E.H * 0.27);
    // 昇っていく日：粒の円と、水面の帯
    const sun = Array.from({ length: (5600 * d) | 0 }, (_, i) => ({ q: sqrt((i + 0.5) / (5600 * d)), a: i * 2.399963 + r() * 0.22, j: r() * TAU, z: r(), c: ['orange', 'gold', 'rose', 'gold', 'cream'][(r() * 5) | 0] }));
    const sea = Array.from({ length: (3600 * d) | 0 }, () => ({ x: r() * 2 - 1, y: r() ** 1.7, j: r() * TAU, z: r(), c: ['gold', 'orange', 'rose', 'sky'][(r() * 4) | 0] }));
    const fly = birds(E, d, 'crane', [[0, 0, 1], [-1.9, -0.55, 0.78]], 0.36);
    return (t, a) => {
      const hy = E.H * (E.H > E.W ? 0.56 : 0.66);
      const up = hy + R * 0.85 - (E.calm ? 1 : ease(t / (E.T * 0.74))) * R * 2.13; // 水平線から離れて、丸ごと昇りきる
      E.ctx.globalCompositeOperation = 'lighter';
      for (const [k, al] of [[2.6, 0.2], [1.5, 0.3]]) dot(E, 'orange', E.W / 2, Math.min(up, hy), R * k, a * al * ease(t / 3));
      // 日の面：上は明るい金、下は深い朱。水平線より下は切り取る
      const { ctx } = E;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, E.W, hy);
      ctx.clip();
      const face = ctx.createLinearGradient(0, up - R, 0, up + R);
      for (const [p, c] of [[0, '#a87a30'], [0.55, '#a4571f'], [1, '#8a3327']]) face.addColorStop(p, c);
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = a * 0.92;
      ctx.fillStyle = face;
      ctx.beginPath();
      ctx.arc(E.W / 2, up, R, 0, TAU);
      ctx.fill();
      ctx.globalCompositeOperation = 'lighter';
      for (const q of sun) {
        const y = up + sin(q.a) * q.q * R;
        if (y < hy + 2) dot(E, q.c, E.W / 2 + cos(q.a) * q.q * R + cos(t + q.j) * 0.7, y, (1 + q.z * 1.5) * E.k, a * (0.2 + 0.34 * q.q ** 8 + 0.2 * q.z ** 3 + 0.14 * clamp((up - y) / R)));
      }
      ctx.restore();
      ctx.globalCompositeOperation = 'lighter';
      for (const q of sea) {
        // 水面の光：手前ほど横に広がり、波の筋にそって並ぶ
        const w = R * (0.75 + q.y * 1.7);
        const band = 0.55 + 0.45 * sin(q.y * 58 + t * 0.9 + q.x * 2.4);
        dot(E, q.c, E.W / 2 + q.x * w + sin(t * 0.8 + q.j) * 4, hy + 3 + q.y * E.H * 0.2, (0.8 + q.z * 1.3) * E.k, a * 0.85 * band * (1 - q.x * q.x) * (1 - q.y));
      }
      fly(t, a);
    };
  },
  kindness: (E, d) => {
    // 花びらが集まって、ひとつの花が開き、またほどける
    const r = rng(214);
    const wide = E.W > E.H;
    const R = Math.min(E.W, E.H) * (wide ? 0.25 : 0.3);
    const leaf = (u) => sqrt(clamp(1 - ((u - 0.62) / (u < 0.62 ? 0.63 : 0.38)) ** 2)); // 花びらの幅
    const petals = [];
    for (const [ring, n, len, col] of [[0, 8, 1, ['rose', 'rose', 'violet']], [1, 6, 0.66, ['pink', 'rose', 'pink']], [2, 5, 0.36, ['cream', 'gold', 'cream']]]) {
      for (let p = 0; p < n; p++) {
        const dots = [];
        for (let i = 0; i < [700, 420, 180][ring] * d; i++) {
          const u = (0.5 + i * 0.7548776662 + r() * 0.02) % 1;
          const e = ((0.5 + i * 0.5698402910 + r() * 0.05) % 1) * 2 - 1;
          if (r() > leaf(u) + 0.08) continue;
          dots.push({ u, e, sx: r() * 2 - 1, sy: r() * 2 - 1, j: r() * TAU, z: r(), c: col[(r() * col.length) | 0] });
        }
        petals.push({ ring, ang: ((p + ring * 0.35) / n) * TAU, len, wide: 0.19 + ring * 0.05, tone: tone(col, 1.3 + ring * 0.3), dots });
      }
    }
    const core = Array.from({ length: (260 * d) | 0 }, () => ({ u: sqrt(r()) * 0.13, an: r() * TAU, z: r(), c: r() < 0.7 ? 'gold' : 'cream' }));
    const air = makeAir(80 * d, ['pink', 'cream', 'rose'], 15);
    return (t, a) => {
      drawAir(E, air, t, a, 0.03);
      const open = ease(t / (E.T * 0.5));
      const out = ease((t - E.T * 0.74) / (E.T * 0.26));
      const { ctx } = E;
      const [cx, cy] = [E.W / 2, E.H * (wide ? 0.36 : 0.47)];
      const fill = ease((t / (E.T * 0.42) - 0.45) / 0.55) * (1 - ease(out * 1.7)); // 粒が集まってから、花びらの面が現れる
      for (const p of petals) {
        const o = lerp(0.35, 1, clamp(open * 1.25 - p.ring * 0.08));
        const an = p.ang + t * 0.05 + (1 - open) * 0.6;
        const [c, n] = [cos(an), sin(an)];
        const at = (u, e) => { const [l, w] = [u * p.len * R * o, e * leaf(u) * p.wide * p.len * R * o]; return [cx + c * l - n * w, cy + (n * l + c * w) * 0.96]; };
        if (fill > 0.01) {
          ctx.globalCompositeOperation = 'source-over';
          ctx.globalAlpha = a * fill * 0.94;
          ctx.fillStyle = p.tone;
          ctx.beginPath();
          for (let i = 0; i <= 28; i++) ctx.lineTo(...at(i / 28, 1));
          for (let i = 28; i >= 0; i--) ctx.lineTo(...at(i / 28, -1));
          ctx.fill();
          ctx.globalCompositeOperation = 'lighter';
        }
        for (const q of p.dots) {
          const g = ease((t / (E.T * 0.42) - q.z * 0.35) / 0.65);
          const [fx, fy] = at(q.u, q.e);
          const x = lerp(cx + q.sx * E.W * 0.6, fx, g) + out * (q.sx * 90 + 60) + cos(t + q.j) * 0.6;
          const y = lerp(cy + q.sy * E.H * 0.6, fy, g) + out * (q.sy * 60 - 40);
          const vein = abs(q.e) < 0.07 ? 0.2 : 0;
          dot(E, q.c, x, y, (1 + q.z * 1.4) * E.k, a * (0.1 + 0.95 * q.u ** 2.4 + 0.55 * abs(q.e) ** 5 + vein * 1.4 + 0.16 * cos(q.e * 14) * q.u) * (0.3 + 0.7 * g) * (1 - out * 0.85));
        }
      }
      for (const q of core) dot(E, q.c, cx + cos(q.an + t * 0.05) * q.u * R, cy + sin(q.an + t * 0.05) * q.u * R, (0.9 + q.z * 1.4) * E.k, a * 0.7 * open * (1 - out));
    };
  },
  // ふだんの日：鯨がゆったり泳いで、来てくれた人を迎える
  welcome: (E, d) => {
    const S = clamp(Math.min(E.W * 0.34, E.H * 0.272), 80, 262);
    const fig = new Whale(7800 * d, 422);
    const path = crossing(E, S, 1.3, 2.1, 0.49, 0.07);
    const trail = makeTrail(380 * d, ['sky', 'teal', 'white', 'blue'], 8);
    const air = makeAir(130 * d, ['teal', 'sky', 'green'], 9);
    return (t, a) => {
      drawAir(E, air, t, a, -0.04);
      drawTrail(E, trail, path, t, a * 0.8, S, -1.3, 0);
      const [x, y] = path(t);
      fig.draw(E, x, y, S, t, a);
    };
  },
  earthday: (E, d) => {
    // 光の粒でできた地球。左上から日が差し、夜の側には町の灯がともる。ゆっくり回る
    const r = rng(2204);
    const R = Math.min(E.W * 0.36, E.H * 0.27);
    const grid = LAND.map((row) => row.flatMap((len, k) => Array(len).fill(k % 2 === 1)));
    const land = (lon, lat) => grid[Math.min(59, ((90 - lat) / 3) | 0)][Math.min(119, ((lon + 180) / 3) | 0)];
    const pts = [];
    const n = (21000 * d) | 0;
    for (let i = 0; i < n; i++) {
      // 球の面にむらなく置いてから少し散らす（並びすぎると、網の目のように見えるため）
      const y = clamp(1 - (2 * (i + 0.5)) / n + (r() - 0.5) * 0.03, -1, 1);
      const lon = (i * 2.399963 + (r() - 0.5) * 0.05) % TAU;
      const lat = Math.asin(y);
      const on = land((((lon + TAU) % TAU) / TAU) * 360 - 180, (lat / TAU) * 360);
      if (!on && r() < 0.5) continue;
      const ice = on && (lat > 1.2 || lat < -1.1);
      pts.push({ lon, y, q: cos(lat), on, z: r(), c: ice ? 'white' : on ? ['green', 'teal', 'green', 'gold'][(r() * 4) | 0] : r() < 0.75 ? 'blue' : 'sky', lamp: on && !ice && r() < 0.3 });
    }
    // 雲：何本かの帯に寄せて、陸より少し外側を、少しだけ速く流れる
    const cloud = Array.from({ length: (3000 * d) | 0 }, () => {
      const lon = r() * TAU;
      const lat = [-0.85, -0.35, 0.12, 0.7, 0.95][(r() * 5) | 0] + sin(lon * 3 + 1) * 0.1 + (r() - 0.5) * 0.16;
      return { lon, y: sin(lat), q: cos(lat), z: r() };
    });
    const air = makeAir(130 * d, ['white', 'sky', 'cream'], 23);
    const [tc, ts] = [cos(0.409), sin(0.409)]; // 地軸の傾き 23.4度
    return (t, a) => {
      drawAir(E, air, t, a, 0);
      const cx = E.W / 2;
      const cy = E.H * (E.H > E.W ? 0.42 : 0.38);
      const g = a * ease(t / 1.6);
      dot(E, 'blue', cx, cy, R * 2.1, g * 0.2);
      dot(E, 'sky', cx - R * 0.35, cy - R * 0.3, R * 1.5, g * 0.12);
      const put = (q, spin, h, draw) => {
        const x = q.q * sin(q.lon + spin);
        const z = q.q * cos(q.lon + spin);
        if (z < 0) return;
        const px = x * tc + q.y * ts;
        const py = q.y * tc - x * ts;
        draw(cx + px * R * h, cy - py * R * h, z, clamp((-0.62 * px + 0.42 * py + 0.66 * z + 0.12) * 1.7));
      };
      // 海の面：日の当たる左上は明るい青、右下は夜
      const sea = E.ctx.createRadialGradient(cx - R * 0.42, cy - R * 0.32, R * 0.1, cx - R * 0.2, cy - R * 0.14, R * 1.22);
      for (const [p, c] of [[0, '#2c6396'], [0.45, '#174068'], [0.8, '#0a1c36'], [1, '#050c1c']]) sea.addColorStop(p, c);
      E.ctx.globalCompositeOperation = 'source-over';
      E.ctx.globalAlpha = g * 0.95;
      E.ctx.fillStyle = sea;
      E.ctx.beginPath();
      E.ctx.arc(cx, cy, R, 0, TAU);
      E.ctx.fill();
      E.ctx.globalCompositeOperation = 'lighter';
      const spin = 0.5 + t * 0.3;
      for (const q of pts) put(q, spin, 1, (x, y, z, sun) => {
        const edge = 0.5 + 0.5 * ease(z * 3);
        dot(E, q.c, x, y, (q.on ? 1.25 + q.z * 1.7 : 0.8 + q.z * 0.9) * E.k, g * edge * (q.on ? 0.1 + 0.72 * sun : 0.05 + 0.26 * sun));
        if (q.lamp && sun < 0.35) dot(E, 'orange', x, y, (1 + q.z * 1.4) * E.k, g * edge * (0.35 - sun) * 2.4);
      });
      for (const q of cloud) put(q, spin * 1.12 + 0.4, 1.025, (x, y, z, sun) => dot(E, 'white', x, y, (1.2 + q.z * 2) * E.k, g * (0.05 + 0.32 * sun) * ease(z * 4)));
    };
  },
  stars: (E, d) => {
    // 斜めに流れる星の川と、両岸の2つの星、上からさがる色紙
    const r = rng(707);
    const D = hypot(E.W, E.H);
    const river = Array.from({ length: (10500 * d) | 0 }, () => { const g = (r() + r() + r()) / 1.5 - 1; return { u: r(), g, j: r() * TAU, z: r() ** 4, c: ['white', 'sky', 'blue', 'violet', 'cream', 'pink'][(r() * 6) | 0] }; });
    const papers = E.W < 600 ? 5 : 9;
    const paper = Array.from({ length: papers }, (_, i) => ({ x: (i + 0.5) / papers + (r() - 0.5) * 0.06, l: 0.1 + r() * 0.1, j: r() * TAU, c: ['rose', 'gold', 'green', 'sky', 'violet'][i % 5], n: Array.from({ length: (620 * d) | 0 }, () => [r(), r(), r()]) }));
    const an = -0.52;
    const [cx, sx] = [cos(an), sin(an)];
    return (t, a) => {
      E.ctx.globalCompositeOperation = 'lighter';
      for (const q of river) {
        const u = ((q.u + t * 0.012 * (1.2 - abs(q.g))) % 1 - 0.5) * D * 1.25;
        const v = q.g * D * 0.13 * (1 + 0.25 * sin(u / D * 5));
        dot(E, q.c, E.W / 2 + u * cx - v * sx, E.H * 0.52 + u * sx + v * cx, (0.8 + q.z * 3.2) * E.k, a * (0.34 + 0.66 * q.z) * (0.86 + 0.14 * sin(t * 1.2 + q.j)) * (1 - q.g * q.g * 0.6));
      }
      const near = ease(t / (E.T * 0.75));
      for (const [s, c] of [[-1, 'sky'], [1, 'gold']]) {
        const v = s * D * lerp(0.24, 0.1, near);
        const x = E.W / 2 - v * sx;
        const y = E.H * 0.52 + v * cx;
        for (const [R, al] of [[30, 0.4], [15, 0.7], [7, 1]]) dot(E, c, x, y, R * E.k, a * al);
      }
      for (const p of paper) {
        const sw = sin(t * 0.8 + p.j) * 0.09;
        const w = 17 * E.k;
        const h = 78 * E.k;
        const top = p.l * E.H;
        const x0 = p.x * E.W;
        const { ctx } = E;
        ctx.globalAlpha = a * 0.34;
        ctx.strokeStyle = 'rgb(255, 240, 214)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(x0, 0);
        ctx.lineTo(x0 + sw * top, top);
        ctx.stroke();
        ctx.globalAlpha = a * 0.9;
        ctx.fillStyle = tone([p.c], 1.25);
        ctx.beginPath();
        for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) ctx.lineTo(x0 + sw * (top + v * h) + (u - 0.5) * w, top + v * h);
        ctx.fill();
        for (const [u, v, z] of p.n) dot(E, p.c, x0 + sw * (top + v * h) + (u - 0.5) * w, top + v * h, (0.7 + z * 0.9) * E.k, a * (0.16 + 0.5 * abs(u * 2 - 1) ** 5 + 0.14 * (1 - v)));
      }
    };
  },
  moon: (E, d) => {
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
    const fig = new Figure(rabbitParts(), rabbitPose(0), d * 1.1, 88);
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
      fig.draw(E, rabbitPose(h), x, hill(x) + 2, S, t, a);
      E.ctx.globalCompositeOperation = 'lighter';
      for (const g of blades) blade(g, t, a);
      for (const g of plants) if (g.front) plant(g, t, a);
    };
  },
  lantern: (E, d) => {
    const S = clamp(Math.min(E.W * 0.33, E.H * 0.25), 76, 210);
    const fig = new Figure(catParts(), catPose(0, 0.8, 0.44), d * 1.25, 1031);
    // 猫らしい、ゆっくりした歩み。広い画面では端から端までは行かず、画面の中ほどを歩く
    const v = Math.min(0.92, (E.W / S + 2) / E.T);
    const path = (t) => [E.W / 2 + (t - E.T / 2) * v * S, E.H * (E.W > E.H ? 0.45 : 0.5)];
    const trail = makeTrail(240 * d, ['orange', 'gold', 'violet'], 31);
    const air = makeAir(90 * d, ['violet', 'gold', 'ink'], 32);
    return (t, a) => {
      drawAir(E, air, t, a, -0.02);
      const [x, y] = path(t);
      for (const [k, al] of [[1.5, 0.14], [0.7, 0.3]]) dot(E, 'orange', x + 0.86 * S, y + 0.1 * S, S * k, a * al);
      drawTrail(E, trail, path, t, a * 0.7, S, 0.8, -0.1);
      fig.draw(E, catPose(t, v, 0.44), x, y, S, t, a);
    };
  },
};
function birds(E, d, kind, place, y0) {
  const S = clamp(Math.min(E.W * 0.23, E.H * 0.19), 56, 185);
  const figs = place.map(([, , k], i) => new Figure(birdParts(kind), birdPose(0, 0, kind), d * k * k, 60 + i));
  const path = crossing(E, S, 1.7, 4, y0, 0.08);
  const trail = makeTrail(260 * d, ['sky', 'white', 'cream'], 12);
  const air = makeAir(90 * d, ['white', 'sky', 'cream'], 13);
  return (t, a) => {
    drawAir(E, air, t, a, 0.035);
    drawTrail(E, trail, path, t, a * 0.7, S, -0.6, 0);
    const [x, y] = path(t);
    place.forEach(([dx, dy, k], i) => figs[i].draw(E, birdPose(t, i * 1.3, kind), x + dx * S, y - dy * S, S * k, t, a * (i ? 0.85 : 1)));
  };
}

// 演出を出す。mode は 'ja'・'kana'・'en'。終わる・さわられると、自分で片づける
export function playSeason(id, mode = 'ja') {
  if (!SCENES[id] || document.querySelector('.season')) return null;
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const box = document.createElement('div');
  box.className = 'season';
  box.setAttribute('aria-hidden', 'true'); // 飾りなので、読み上げの対象にしない
  const cv = document.createElement('canvas');
  const tx = document.createElement('p');
  tx.className = 'season-text';
  tx.lang = mode === 'en' ? 'en' : 'ja';
  tx.textContent = TEXT[id][mode] || TEXT[id].ja;
  // 日本語・ひらがなのときは、下に小さく英語も添える
  if (mode !== 'en') {
    const en = document.createElement('span');
    en.lang = 'en';
    en.textContent = TEXT[id].en;
    tx.append(en);
  }
  box.append(cv, tx);
  const ctx = cv.getContext('2d');
  if (!ctx) return null;
  document.body.append(box);
  document.body.classList.add('season-on'); // 出ているあいだ、後ろの地球儀は描くのを休む（動きがかくつかないように）
  const W = innerWidth;
  const H = innerHeight;
  const dpr = Math.min(devicePixelRatio || 1, 2, Math.max(1, sqrt(3.6e6 / (W * H)))); // 細かい画面では、粒もくっきり描く
  cv.width = Math.round(W * dpr);
  cv.height = Math.round(H * dpr);
  const small = Math.min(W, H) < 500;
  const E = { ctx, W, H, dpr, T: calm ? 4 : 8, calm, k: small ? 0.85 : 1.15, spr: makeSprites(), fine: null, small: 0 };
  // 小さな粒は、描く大きさに近い絵を使う（大きな絵を縮めると、動いたときにちらつくため）
  E.fine = makeSprites(Math.max(6, Math.round(7 * dpr)));
  E.small = 4.5;
  let scene = SCENES[id](E, small ? 0.8 : 1);
  let slow = 0;
  let count = 0;
  let t0 = null;
  let last = 0;
  let t = 0;
  let endAt = null;
  let raf = 0;
  const finish = () => {
    cancelAnimationFrame(raf);
    box.remove();
    document.body.classList.remove('season-on');
    for (const [k, f] of on) removeEventListener(k, f, true);
  };
  const leave = () => { if (endAt === null) { endAt = performance.now(); box.style.transitionDuration = '.36s'; box.classList.add('season-out'); } };
  const on = [['pointerdown', leave], ['keydown', leave], ['wheel', leave], ['resize', leave], ['pagehide', finish], ['visibilitychange', finish]];
  for (const [k, f] of on) addEventListener(k, f, { capture: true, passive: true });
  const frame = (now) => {
    if (t0 === null) { t0 = last = now; box.classList.add('season-in'); }
    t += Math.min(0.12, (now - last) / 1000); // 重い端末でも、急に飛ばず、長引きもしない
    // はじめのうちに遅いと分かった端末では、粒を減らして作り直す（まだうっすらとしか見えていない）
    if (count >= 0 && now > t0) {
      count += 1;
      if (now - last > 42) slow += 1;
      if (count === 8) { count = -1; if (slow >= 5) { scene = SCENES[id](E, small ? 0.42 : 0.55); now = performance.now(); } }
    }
    last = now;
    const out = endAt === null ? 1 : 1 - clamp((now - endAt) / 380);
    if (t >= E.T || out <= 0 || now - t0 > 14000) return finish();
    if (E.T - t < 0.9) box.classList.add('season-out');
    const a = ease(t / 0.7) * ease((E.T - t) / 0.7) * out;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    try {
      scene(calm ? 4 * 0.5 : t, a);
    } catch {
      return finish(); // 描けない端末で、暗い幕だけが残らないように
    }
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  return { leave };
}
