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
  lunar: { ja: '月のめぐりの、新しい年に。', kana: 'つきの めぐりの、あたらしい としに。', en: 'For the new year of the moon.' },
  spring: { ja: '昼と夜が、同じくらいになるころ。', kana: 'ひると よるが、おなじ くらいに なる ころ。', en: 'When day and night are nearly equal.' },
  carp: { ja: '風にのって、のびのびと。', kana: 'かぜに のって、のびのびと。', en: 'Swimming freely in the wind.' },
  vesak: { ja: '満月の夜、水に浮かぶ灯り。', kana: 'まんげつの よる、みずに うかぶ あかり。', en: 'Lights on the water, under a full moon.' },
  peace: { ja: 'しずかな空が、続きますように。', kana: 'しずかな そらが、つづきますように。', en: 'May the skies stay peaceful.' },
  mind: { ja: 'こころも、休んでいい。', kana: 'こころも、やすんで いい。', en: 'Your mind may rest, too.' },
  solstice: { ja: '長い夜に、小さな灯りを。', kana: 'ながい よるに、ちいさな あかりを。', en: 'A small light for the longest night.' },
  crescent: { ja: '細い月の下で、分けあう夜。', kana: 'ほそい つきの したで、わけあう よる。', en: 'A night to share, under a slender moon.' },
  diya: { ja: '灯りを並べて、夜をあたたかく。', kana: 'あかりを ならべて、よるを あたたかく。', en: 'Small lamps to warm the night.' },
  candles: { ja: '一晩に一つずつ、灯りがふえる。', kana: 'ひとばんに ひとつずつ、あかりが ふえる。', en: 'One more light, each night.' },
  baobab: { ja: '大きな木の下に、集まるように。', kana: 'おおきな きの したに、あつまるように。', en: 'Like gathering under a great tree.' },
  water: { ja: '水と花で、すがすがしく。', kana: 'みずと はなで、すがすがしく。', en: 'Fresh water, fresh flowers.' },
  kites: { ja: '色もかたちも、ちがうまま空へ。', kana: 'いろも かたちも、ちがうまま そらへ。', en: 'Every color and shape, in the same sky.' },
  ocean: { ja: '海も、ゆっくり息をしている。', kana: 'うみも、ゆっくり いきを している。', en: 'The ocean breathes slowly, too.' },
  midsummer: { ja: '長い昼にも、短い昼にも。', kana: 'ながい ひるにも、みじかい ひるにも。', en: 'On the longest day, or the shortest.' },
  matariki: { ja: '夜明け前の空に、星がもどる。', kana: 'よあけまえの そらに、ほしが もどる。', en: 'The stars return before dawn.' },
  balloons: { ja: 'はなれていても、同じ空の下。', kana: 'はなれていても、おなじ そらの した。', en: 'Far apart, under the same sky.' },
  harvest: { ja: '実りを、分けあう日に。', kana: 'みのりを、わけあう ひに。', en: 'A day for sharing the harvest.' },
  boats: { ja: '小さな船にも、おだやかな海を。', kana: 'ちいさな ふねにも、おだやかな うみを。', en: 'Calm seas for every small boat.' },
  aurora: { ja: '山は、いつも静かにそこにある。', kana: 'やまは、いつも しずかに そこに ある。', en: 'The mountains are there, quiet as ever.' },
  dawn: { ja: 'おはようございます。今日は、できるぶんだけで大丈夫。', kana: 'おはようございます。きょうは、できる ぶんだけで だいじょうぶ。', en: 'Good morning. Today, as much as you can is enough.' },
  latenight: { ja: '眠れなくても、大丈夫。ゆっくり、休んでいってください。', kana: 'ねむれなくても、だいじょうぶ。ゆっくり、やすんでいって ください。', en: 'It’s all right if sleep won’t come. Stay and rest a while.' },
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
      p.tone = tone(p.base || p.colors, (p.alpha ?? 1) * (p.lum ?? (p.glow ? 2.2 : 1)));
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
    const lay = (p) => { ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = alpha * (p.solid ? 1 : 0.96); ctx.fillStyle = p.tone; ctx.beginPath(); };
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
  const night = kind === 'dove' ? ['white', 'white', 'sky'] : ['blue', 'blue', 'sky', 'ink']; // 白い羽の影は青
  const tip = crane ? ['ink', 'ink', 'violet'] : w;
  return [
    { id: 'wF', wing: 1, dark: crane, colors: ['sky', 'blue', 'white'], base: kind === 'dove' ? ['sky', 'blue'] : ['blue', 'blue', 'ink'], alpha: kind === 'dove' ? 0.8 : 0.62 },
    ...(crane ? [{ id: 'l1', colors: ['ink', 'violet'] }] : []),
    { id: 'tail', quad: 1, colors: crane ? tip : w, base: night },
    { id: 'body', colors: w, base: night }, { id: 'n1', colors: w, base: night }, { id: 'n2', colors: crane ? ['ink', 'white'] : w, base: night },
    { id: 'head', colors: w, base: night }, { id: 'crown', colors: crane ? ['red', 'rose'] : w }, { id: 'beak', colors: crane ? ['cream', 'ink'] : ['orange', 'gold'] },
    { id: 'wN', wing: 1, dark: crane, colors: w, base: night },
  ].map((p) => (kind === 'dove' ? { ...p, lum: p.id === 'wF' ? 2 : 2.8 } : p)); // 鳩は白く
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
  if (kind === 'dove') Object.assign(p, { body: [-0.3, b, 0.24, 0.05 + b, 0.12, 0.17], n1: [0.26, 0.07 + b, 0.4, 0.13 + b, 0.15, 0.11], n2: [0.4, 0.13 + b, 0.46, 0.16 + b, 0.1, 0.09], head: [0.49, 0.18 + b, 0.55, 0.18 + b, 0.095, 0.08], crown: [0.5, 0.24 + b, 0.52, 0.24 + b, 0.02, 0.02], beak: [0.63, 0.165 + b, 0.72, 0.15 + b, 0.026, 0.01] });
  if (crane) p.l1 = [-0.5, -0.02 + b, -1.15, -0.05 + b + g * 0.02, 0.02, 0.012];
  // 翼：付け根は広く、先へ向かって細く長い。打ち下ろしでは先が遅れてしなる
  const wing = (s, o, k) => {
    const a1 = 0.25 + f * 0.75;
    const a2 = a1 + g * 0.55 - 0.1;
    const [y1, x1] = [sin(a1) * 0.62 * k, 0.02 - cos(a1) * 0.12];
    const [y2, x2] = [y1 + sin(a2) * 0.8 * k, x1 - 0.3 - cos(a2) * 0.2];
    p[s] = [[0.27 + o, 0.08 + b], [x1 + 0.2 + o, y1 + 0.08 + b], [x2 + 0.1 + o, y2 + 0.04 + b], [-0.32 + o, 0.05 + b], [x1 - 0.4 + o, y1 + b], [x2 - 0.12 + o, y2 - 0.02 + b]];
  };
  const w = kind === 'dove' ? 0.78 : 1; // 鳩の翼は短い
  wing('wF', 0.14, 0.9 * w);
  wing('wN', 0, w);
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
    this.pecN = fin((n * 0.03) | 0);
    this.pecF = fin((n * 0.015) | 0);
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
    // 胸びれ：小さくて丸い手。付け根から後ろ下へ流れ、ゆっくり水をなでる
    const pec = (pts, k) => {
      const i = (WHALE_N * (k ? 0.33 : 0.25)) | 0;
      const h = k ? -0.66 : -0.9;
      const x0 = bx[i] + nx[i] * bot[i] * h;
      const y0 = by[i] + ny[i] * bot[i] * h;
      const g = (k ? 0.95 : 1.05) + 0.2 * sin(t * 0.9 - (k ? 0 : 0.5));
      const at = (u, w) => {
        const f = g - 0.3 * u; // 先へ行くほど、うしろへ反る
        const l = (k ? 0.26 : 0.2) * u;
        const m = (w - 0.5) * 0.125 * sqrt(Math.max(0, 1 - (2 * u - 0.86) ** 2 * (u > 0.43 ? 0.77 : 0.62)));
        return [x0 - cos(f) * l + sin(f) * m, y0 - sin(f) * l - cos(f) * m];
      };
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = a * (k ? 0.8 : 0.45);
      ctx.fillStyle = base;
      ctx.beginPath();
      for (let q = 0; q <= 16; q++) { const [x, y] = at(q / 16, 0); ctx.lineTo(X + x * S, Y - y * S); }
      for (let q = 16; q >= 0; q--) { const [x, y] = at(q / 16, 1); ctx.lineTo(X + x * S, Y - y * S); }
      ctx.fill();
      glow(k ? 0.3 : 0.08);
      ctx.globalCompositeOperation = 'lighter';
      for (const p of pts) {
        const [x, y] = at(p.u, p.w * 0.5 + 0.5);
        put(x, y, unit * (0.62 + p.z * 0.5), a * (k ? 1 : 0.42) * (0.36 + 0.6 * abs(p.w) ** 3 + 0.2 * p.u), p.c);
      }
    };
    flu(this.fluF, 0);
    pec(this.pecF, 0);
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
    pec(this.pecN, 1);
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
    // 横に広い画面では、文が水面の上にくる。光の粒を文の下まで切れ目なく続け、文の所だけ少しおさえる
    const wide = E.W > E.H * 1.15;
    const more = wide ? Array.from({ length: (5200 * d) | 0 }, () => ({ x: r() * 2 - 1, y: r() ** 1.25, j: r() * TAU, z: r() ** 2, c: ['gold', 'orange', 'gold', 'cream', 'rose'][(r() * 5) | 0] })) : [];
    const draw = (t, a) => {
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
        const low = wide ? 1 - 0.8 * ease(1.5 - hypot((q.x * w) / 190, (q.y * E.H * 0.2 - E.H * 0.1 + 50) / 28)) : 1;
        dot(E, q.c, E.W / 2 + q.x * w + sin(t * 0.8 + q.j) * 4, hy + 3 + q.y * E.H * 0.2, (0.8 + q.z * 1.3) * E.k, a * low * 0.85 * band * (1 - q.x * q.x) * (1 - q.y));
      }
      const bright = ease(t / 2.6);
      for (const q of more) {
        const w = R * (0.72 + q.y * 1.5);
        const x = q.x * w + sin(t * 0.7 + q.j) * 4;
        const y = q.y * E.H * 0.235;
        const line = (0.5 + 0.5 * sin(q.y * 70 - t * 0.7 + sin(q.x * 5 + t * 0.3) * 0.9)) ** 1.6; // 横に流れる波の筋
        const calm = 1 - 0.74 * ease(1.5 - hypot(x / 190, (y - E.H * 0.1 + 47) / 28));  // 文の読みやすさのため
        dot(E, q.c, E.W / 2 + x, hy + 2 + y, (0.8 + q.z * 1.7) * E.k, 1.35 * a * bright * calm * (0.12 + 0.88 * line) * (0.34 + 0.66 * q.z) * (1 - q.x * q.x) * (1 - q.y ** 2) * (0.85 + 0.15 * sin(t * 1.1 + q.j)));
      }
      fly(t, a);
    };
    draw.clear = wide;
    return draw;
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
  // ---- ここから下は、細かい粒の絵を先に1枚ずつ作っておき、それを動かす場面（bake と stamp）。絵は画面の中ほど、文はその下 ----
  lunar: (E, d) => {
    // 赤い紙の灯りが、ゆっくり夜空へのぼっていく
    const { cx, cy, R, wide } = stage(E);
    const S = R * 0.36;
    const lamp = bake(E, S * 2.6, S * 3.4, (B) => {
      const c = B.ctx;
      const body = shape('M-.5 -.76C-.9 -.7 -1 -.32 -1 0C-1 .32 -.9 .7 -.5 .76L.5 .76C.9 .7 1 .32 1 0C1 -.32 .9 -.7 .5 -.76Z', S);
      const g = c.createRadialGradient(0, S * 0.12, 0, 0, 0, S * 1.08);
      for (const [p, q] of [[0, '#ffcf7e'], [0.22, '#ff8f45'], [0.55, '#d23a2a'], [1, '#65101f']]) g.addColorStop(p, q);
      c.fillStyle = g;
      c.fill(body);
      grain(B, body, [-S, -S * 0.8, S, S * 0.8], 0.42 * d, (x, y, z) => {
        const u = x / (S * sqrt(clamp(1 - (y / S / 0.98) ** 2, 0.1)));
        const rib = clamp(1 - abs(((Math.asin(clamp(u, -1, 1)) / Math.PI) * 9 + 9.5) % 1 - 0.5) * 9); // 丸みに沿った、たての骨
        return [rib > 0.3 ? 'gold' : z < 0.5 ? 'red' : z < 0.8 ? 'orange' : 'rose', 0.42 + z * 0.4, 0.16 + 0.55 * rib + 0.3 * z * z + 0.25 * abs(u) ** 6];
      }, 0.3);
      for (const m of [-1, 1]) {
        const cap = shape(`M-.52 ${m * 0.74}L.52 ${m * 0.74}L.46 ${m * 0.88}L-.46 ${m * 0.88}Z`, S);
        c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.fillStyle = '#a8752c'; c.fill(cap);
        grain(B, cap, [-S * 0.6, S * (m < 0 ? -0.9 : 0.7), S * 0.6, S * (m < 0 ? -0.7 : 0.9)], 0.9 * d, (x, y, z) => ['gold', 0.4 + z * 0.4, 0.3 + 0.5 * z]);
      }
      c.globalCompositeOperation = 'lighter';
      for (let n = 0; n < 34; n++) dot(B, 'gold', 0, -S * (0.9 + n * 0.018), 0.7, 0.5);
      for (let i = 0; i < 15; i++) for (let n = 0; n < 70; n++) { const u = n / 70; dot(B, u < 0.12 ? 'cream' : i % 3 ? 'red' : 'gold', (i - 7) * S * 0.017 * (1 + u * 0.7), S * (0.9 + u * 0.7), 0.5, 0.5 * (1 - u * 0.75)); }
    });
    const place = wide ? [[0, 0.06, 1], [-1.16, -0.14, 0.74], [1.18, -0.02, 0.8], [-0.62, 0.52, 0.5], [0.66, -0.52, 0.52], [-1.9, 0.4, 0.52], [1.92, -0.5, 0.46], [-0.5, -0.66, 0.36], [0.62, 0.56, 0.38]] : [[0, 0.02, 1], [-0.62, -0.5, 0.56], [0.64, -0.38, 0.62], [-0.68, 0.42, 0.44], [0.66, 0.46, 0.48], [0.06, -0.82, 0.36]];
    const lamps = place.map(([x, y, k], i) => ({ x, y, k, j: i * 1.7 })).sort((p, q) => p.k - q.k);
    const dust = makeAir(170 * d, ['gold', 'orange', 'cream'], 207);
    return baked((t, a) => {
      drawAir(E, dust, t, a * 0.9, -0.022);
      for (const q of lamps) {
        const x = cx + q.x * R + sin(t * 0.42 + q.j) * R * 0.022;
        const y = cy + q.y * R + R * 0.1 - t * R * 0.026 * (0.6 + q.k * 0.5);
        E.ctx.globalCompositeOperation = 'lighter';
        dot(E, 'orange', x, y, S * q.k * 2.3, a * 0.25 * (0.95 + 0.05 * sin(t * 0.8 + q.j)));
        E.ctx.globalCompositeOperation = 'source-over';
        stamp(E, lamp, x, y, a * (0.5 + 0.5 * clamp(q.k * 1.2)), sin(t * 0.5 + q.j) * 0.035, q.k);
      }
    });
  },
  spring: (E, d) => {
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
  },
  carp: (E, d) => {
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
  },
  vesak: (E, d) => lotusPond(E, d, { moon: true, c: ['pink', 'rose', 'cream'], bg: ['#7c3350', '#c98a4e'], float: ['cream', 'pink'], seed: 520 }),
  mind: (E, d) => lotusPond(E, d, { moon: false, c: ['teal', 'green', 'cream'], bg: ['#1c5a5c', '#7fa05e'], float: ['gold', 'green', 'teal'], seed: 1010 }),
  peace: (E, d) => {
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
  },
  solstice: (E, d) => {
    // 長い夜の、ガラスの器に入った小さな灯り。雪が静かに降る
    const { cx, cy, R, wide } = stage(E);
    const S = R * (wide ? 0.36 : 0.3);
    const glass = bake(E, S * 2.2, S * 2.4, (B) => {
      const c = B.ctx;
      const p = shape('M-.62 -.82C-.86 -.4 -.9 .3 -.62 .78Q0 1 .62 .78C.9 .3 .86 -.4 .62 -.82Q0 -.68 -.62 -.82Z', S);
      const g = c.createRadialGradient(0, S * 0.16, 0, 0, S * 0.1, S);
      for (const [o, q] of [[0, '#ffd894'], [0.25, '#e58f3e'], [0.62, '#7c3a26'], [1, '#2a1a34']]) g.addColorStop(o, q);
      c.fillStyle = g; c.fill(p);
      grain(B, p, [-S * 0.9, -S * 0.85, S * 0.9, S], 0.75 * d, (x, y, z) => { const q = hypot(x, y - S * 0.16) / S, star = clamp(cos(Math.atan2(y - S * 0.16, x) * 6) * 1.4 - q) * clamp(q * 3); return [z < 0.4 ? 'cream' : q < 0.55 ? 'gold' : z < 0.8 ? 'orange' : 'violet', 0.36 + z * 0.36, 0.13 + 0.3 * z * (1.1 - q) + 0.35 * star + 0.4 * clamp(abs(x) / S - 0.72) * 4]; }, 0.34);
      const wax = shape('M-.26 .2L.26 .2L.26 .74L-.26 .74Z', S);
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = 0.5; c.fillStyle = '#ffe9c4'; c.fill(wax);
      grain(B, wax, [-S * 0.26, S * 0.2, S * 0.26, S * 0.74], 1 * d, (x, y, z) => ['cream', 0.4 + z * 0.3, 0.3 * (1 - (y / S - 0.2))], 0.12);
      c.globalCompositeOperation = 'lighter';
      for (let n = 0; n < 420; n++) { const an = (n / 420) * TAU; dot(B, 'cream', cos(an) * S * 0.63, -S * 0.77 + sin(an) * S * 0.1, 0.55, 0.45); }
    });
    const fire = flame(E, S * 0.55, d);
    const place = wide ? [[-1.5, -0.12, 0.62], [1.5, -0.12, 0.62], [-0.78, 0.02, 0.84], [0.78, 0.02, 0.84], [0, 0.26, 1.2]] : [[-0.56, -0.44, 0.58], [0.56, -0.44, 0.58], [-0.54, 0.2, 0.8], [0.54, 0.2, 0.8], [0, 0.5, 1.02], [0, -0.14, 0.7]];
    const snow = makeAir(420 * d, ['white', 'sky', 'cream'], 1222);
    return baked((t, a) => {
      drawAir(E, snow, t, a, 0.026);
      place.forEach(([x, y, k], i) => {
        const [X, Y] = [cx + x * R, cy + y * R];
        const f = 0.96 + 0.04 * sin(t * 1.1 + i * 1.7);
        E.ctx.globalCompositeOperation = 'lighter';
        dot(E, 'orange', X, Y, S * k * 2.6, a * 0.24 * f);
        E.ctx.globalCompositeOperation = 'source-over';
        stamp(E, glass, X, Y, a * (0.6 + 0.4 * clamp(k)), 0, k);
        E.ctx.globalCompositeOperation = 'lighter';
        stamp(E, fire, X, Y + S * 0.18 * k, a, sin(t * 0.7 + i) * 0.04, k, k * f);
        for (let n = 0; n < 24; n++) dot(E, 'gold', X + sin(n * 2.4 + t * 0.3) * S * 0.5 * k * (1 - n / 30), Y + S * k * (0.98 + n * 0.018), 0.8 * E.k, a * 0.3 * (1 - n / 24));
      });
    });
  },
  crescent: (E, d) => {
    // 細い月と星。上からさがる灯りが、ゆっくり揺れる
    const { cx, cy, R, wide } = stage(E);
    const M = R * 0.56;
    const stars = starField(E, d, 310, 1);
    const moon = bake(E, M * 2.2, M * 2.2, (B) => {
      const p = shape('M.5 -.866A1 1 0 1 0 .866 .5A.88 .88 0 1 1 .5 -.866Z', M);
      const g = B.ctx.createLinearGradient(-M, -M * 0.4, M * 0.5, M);
      g.addColorStop(0, '#f6e6b6'); g.addColorStop(1, '#a88a4c');
      B.ctx.fillStyle = g; B.ctx.fill(p);
      const r = rng(311), pits = Array.from({ length: 16 }, () => [r() * 1.6 - 1, r() * 1.8 - 0.9, 0.05 + r() * 0.13]);
      grain(B, p, [-M, -M, M, M], 0.75 * d, (x, y, z) => { let s = 0; for (const [u, v, w] of pits) { const q = hypot(x / M - u, y / M - v) / w; if (q < 1.15) s += q > 0.8 ? 0.22 : -0.12; } return [z > 0.55 ? 'cream' : z > 0.2 ? 'gold' : 'white', 0.36 + z * 0.4, clamp(0.16 + 0.32 * z + s + 0.3 * clamp(hypot(x, y) / M - 0.86) * 6)]; }, 0.42);
    });
    const S = R * 0.27;
    const prof = [[0, -0.98], [0.1, -0.86], [0.2, -0.7], [0.46, -0.46], [0.54, 0], [0.34, 0.5], [0.16, 0.68], [0.07, 0.8], [0, 1]];
    const wAt = (v) => { for (let i = 0; i < prof.length - 1; i++) if (v <= prof[i + 1][1]) return lerp(prof[i][0], prof[i + 1][0], ease((v - prof[i][1]) / (prof[i + 1][1] - prof[i][1]))); return 0; };
    const lamp = bake(E, S * 1.4, S * 2.2, (B) => {
      const p = new Path2D();
      for (let n = 0; n <= 80; n++) { const v = lerp(-0.98, 1, n / 80); p.lineTo(wAt(v) * S, v * S); }
      for (let n = 80; n >= 0; n--) { const v = lerp(-0.98, 1, n / 80); p.lineTo(-wAt(v) * S, v * S); }
      const g = B.ctx.createRadialGradient(0, 0, 0, 0, 0, S * 0.9);
      for (const [o, q] of [[0, '#fff0c0'], [0.3, '#f5b050'], [0.7, '#97501f'], [1, '#4a2616']]) g.addColorStop(o, q);
      B.ctx.fillStyle = g; B.ctx.fill(p);
      grain(B, p, [-S * 0.55, -S, S * 0.55, S], 1 * d, (x, y, z) => { // 透かし彫り：斜めの格子と、たての骨
        const v = y / S, u = Math.asin(clamp(x / S / (wAt(v) || 1), -1, 1)) / Math.PI;
        const net = Math.max(clamp(1 - abs((((u * 8 + v * 5) % 1) + 1) % 1 - 0.5) * 9), clamp(1 - abs((((u * 8 - v * 5) % 1) + 1) % 1 - 0.5) * 9));
        const band = Math.max(...[-0.7, -0.46, 0.5, 0.68].map((m) => clamp(1 - abs(v - m) * 40)));
        return [band > 0.2 ? 'gold' : net > 0.3 ? 'cream' : 'orange', 0.36 + z * 0.3, 0.1 + 0.16 * z + 0.5 * net * (abs(v) < 0.66 ? 1 : 0.4) + 0.6 * band];
      }, 0.36);
    });
    const lamps = (wide ? [[-1.02, -0.02, 1], [-1.52, -0.46, 0.76], [-1.98, 0.22, 0.84], [1.0, 0.08, 1], [1.5, -0.42, 0.76], [1.98, 0.26, 0.84]] : [[-0.86, -0.36, 0.72], [0.86, -0.22, 0.76], [-0.68, 0.44, 0.7], [0.7, 0.56, 0.74]]).map(([x, y, k], i) => ({ x, y, k, j: i * 1.9 }));
    return baked((t, a) => {
      const { ctx } = E;
      stars(t, a);
      ctx.globalCompositeOperation = 'lighter';
      dot(E, 'gold', cx - M * 0.5, cy - R * 0.12, M * 2.6, a * 0.11);
      ctx.globalCompositeOperation = 'source-over';
      stamp(E, moon, cx, cy - R * 0.12, a, -0.12);
      for (const g of lamps) {
        const top = cy - R * 1.6;
        const len = cy + g.y * R - top;
        const an = sin(t * 0.55 + g.j) * 0.028;
        const [x, y] = [cx + g.x * R - sin(an) * len, top + cos(an) * len];
        ctx.globalCompositeOperation = 'lighter';
        for (let n = 0; n < 60; n++) { const u = n / 60, l = lerp(Math.max(0, len - R * 0.95), len - S * 0.96 * g.k, u); dot(E, n % 3 ? 'gold' : 'cream', cx + g.x * R - sin(an) * l, top + cos(an) * l, (0.8 + (n * 0.618 % 1) * 0.5) * E.k, a * 0.6 * ease(u * 1.6)); }
        ctx.globalCompositeOperation = 'lighter';
        dot(E, 'orange', x, y, S * 2.5 * g.k, a * 0.26 * (0.95 + 0.05 * sin(t * 0.8 + g.j)));
        ctx.globalCompositeOperation = 'source-over';
        stamp(E, lamp, x, y, a, an, g.k);
        ctx.globalCompositeOperation = 'lighter';
        dot(E, 'cream', x, y, S * 0.5 * g.k, a * 0.5);
        ctx.globalCompositeOperation = 'source-over';
      }
    });
  },
  diya: (E, d) => {
    // 色の砂の花もようと、素焼きの小さな灯り。内側から順に灯る
    const { cx, cy, R, wide } = stage(E);
    const [rx, ry] = [R * (wide ? 1.5 : 0.98), R * 0.92];
    const r = rng(1029);
    const sand = bake(E, rx * 2.1, ry * 2.1, (B) => {
      B.ctx.globalCompositeOperation = 'lighter';
      const cols = ['rose', 'orange', 'gold', 'violet', 'teal', 'pink'];
      for (const [n, r0, len, w, c, off] of [[8, 0.08, 0.2, 0.075, 0, 0], [16, 0.27, 0.16, 0.05, 1, 0.5], [16, 0.44, 0.17, 0.062, 3, 0], [32, 0.62, 0.12, 0.032, 4, 0.5], [32, 0.76, 0.12, 0.04, 2, 0], [48, 0.9, 0.07, 0.02, 5, 0.5]]) for (let m = 0; m < n; m++) {
        const an = ((m + off) / n) * TAU;
        for (let i = 0; i < 9000 * d * len * w * 9; i++) { const u = r(), e = r() * 2 - 1, s = sin(Math.PI * u ** 0.8), v = e * s, q = r0 + u * len, z = r(); dot(B, abs(e) > 0.82 ? 'cream' : cols[(c + (abs(e) < 0.34 ? 2 : 0)) % 6], (cos(an) * q - sin(an) * v * w) * rx, (sin(an) * q + cos(an) * v * w) * ry, (0.7 + z ** 3 * 0.8) * B.k, 0.2 + 0.55 * z * z); }
      }
      for (const q of [0.255, 0.43, 0.61, 0.75, 0.885]) for (let n = 0; n < 900 * q; n++) { const an = (n / (900 * q)) * TAU; dot(B, 'cream', cos(an) * q * rx, sin(an) * q * ry, 0.5, 0.4); }
    });
    const S = R * 0.085;
    const lamp = bake(E, S * 2.6, S * 2.2, (B) => {
      const c = B.ctx, p = shape('M-1 -.12Q-.7 .74 0 .74Q.7 .74 1 -.12Q0 .2 -1 -.12Z', S);
      const g = c.createLinearGradient(0, -S * 0.2, 0, S * 0.8);
      g.addColorStop(0, '#d47a40'); g.addColorStop(1, '#4e2418');
      c.fillStyle = g; c.fill(p);
      c.fillStyle = '#8a4522'; c.beginPath(); c.ellipse(0, -S * 0.12, S, S * 0.27, 0, 0, TAU); c.fill();
      grain(B, p, [-S, -S * 0.2, S, S * 0.75], 2 * d, (x, y, z) => [z < 0.5 ? 'orange' : 'gold', 0.36 + z * 0.3, 0.14 + 0.36 * z + 0.4 * clamp(1 - abs(y / S - 0.34) * 14)]);
      c.globalCompositeOperation = 'lighter';
      for (let n = 0; n < 120; n++) { const an = (n / 120) * TAU; dot(B, 'gold', cos(an) * S, -S * 0.12 + sin(an) * S * 0.27, 0.5, 0.55); }
    });
    const fire = flame(E, S * 1.2, d);
    const lamps = [[0, 0, 0.3, 1.25]];
    for (const [n, q, at] of [[8, 0.35, 0.9], [16, 0.685, 1.7]]) for (let m = 0; m < n; m++) { const an = ((m + 0.5) / n) * TAU; lamps.push([cos(an) * q, sin(an) * q, at + (m / n) * 1.2, 1]); }
    lamps.sort((p, q) => p[1] - q[1]);
    return baked((t, a) => {
      const { ctx } = E;
      const lit = E.calm ? 1 : ease(t / 3.2);
      ctx.globalCompositeOperation = 'lighter';
      dot(E, 'orange', cx, cy, R * 1.5, a * 0.13 * lit);
      stamp(E, sand, cx, cy, a * (0.45 + 0.55 * lit));
      for (const [lx, ly, at, k] of lamps) {
        const on = E.calm ? 1 : ease((t - at) / 1.1);
        const [x, y] = [cx + lx * rx, cy + ly * ry];
        ctx.globalCompositeOperation = 'source-over';
        stamp(E, lamp, x, y, a, 0, k);
        ctx.globalCompositeOperation = 'lighter';
        const f = 0.96 + 0.04 * sin(t * 1.2 + at * 7);
        dot(E, 'orange', x, y - S * 0.6, S * 3.2 * k, a * 0.26 * on * f);
        stamp(E, fire, x, y - S * 0.1 * k, a * on, sin(t * 0.8 + at * 5) * 0.04, k, k * f * (0.5 + 0.5 * on));
      }
    });
  },
  candles: (E, d) => {
    // 並んだろうそくが、一本ずつ、ゆっくり灯る
    const { cx, cy, R, wide } = stage(E);
    const n = 8;
    const step = (R * (wide ? 2.9 : 1.94)) / n;
    const w = Math.min(step * 0.27, R * 0.085);
    const H = R * 0.92;
    const base = cy + R * 0.68;
    const r = rng(2512);
    const wax = ['blue', 'cream', 'sky', 'white'].map((col, i) => bake(E, w * 5, H + w * 5, (B) => {
      const c = B.ctx, y0 = -H / 2, y1 = H / 2;
      const p = new Path2D();
      p.moveTo(-w, y0); p.ellipse(0, y0, w, w * 0.3, 0, Math.PI, TAU); p.lineTo(w, y1); p.ellipse(0, y1, w, w * 0.3, 0, 0, Math.PI); p.closePath();
      const g = c.createLinearGradient(-w, 0, w, 0);
      const [k1, k2] = [['#1c2f5e', '#5c86c8'], ['#5f4a34', '#d8c39a'], ['#27506e', '#8cc0dc'], ['#4b566e', '#c8d2e4']][i];
      g.addColorStop(0, k1); g.addColorStop(0.38, k2); g.addColorStop(1, k1);
      const dish = shape('M-2 0C-1.6 .9 1.6 .9 2 0Q0 .5 -2 0Z', w);
      c.save(); c.translate(0, y1); c.fillStyle = '#7d5a28'; c.fill(dish); c.beginPath(); c.ellipse(0, 0, w * 2, w * 0.5, 0, 0, TAU); c.fillStyle = '#a37a3a'; c.fill(); c.restore();
      c.globalCompositeOperation = 'lighter';
      for (let m = 0; m < 700; m++) { const an = r() * TAU, q = 1 - r() ** 3 * 0.6; dot(B, m % 3 ? 'gold' : 'cream', cos(an) * w * 2 * q, y1 + sin(an) * w * 0.5 * q + (r() < 0.4 ? w * 0.3 * r() : 0), 0.5, 0.34); }
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.fillStyle = g; c.fill(p);
      grain(B, p, [-w, y0 - w * 0.3, w, y1 + w * 0.3], 2.2 * d, (x, y, z) => { const v = (y - y0) / H, u = x / w, twist = clamp(1 - abs((((u * 0.5 + v * 6) % 1) + 1) % 1 - 0.5) * 7); return [v < 0.3 && z > v * 2 ? 'cream' : col, 0.36 + z * 0.34, 0.12 + 0.24 * z + 0.3 * twist + 0.5 * clamp(0.22 - v) * 3 + 0.3 * clamp(1 - abs(u + 0.3) * 6)]; });
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.strokeStyle = '#2a2020'; c.lineWidth = Math.max(1, w * 0.12); c.beginPath(); c.moveTo(0, y0); c.lineTo(0, y0 - w * 0.5); c.stroke();
    }));
    const fire = flame(E, w * 2.1, d);
    const dust = makeAir(150 * d, ['gold', 'cream', 'sky'], 2513);
    return baked((t, a) => {
      const { ctx } = E;
      drawAir(E, dust, t, a * 0.9, -0.012);
      for (let i = 0; i < n; i++) {
        const x = cx + (i - (n - 1) / 2) * step;
        const on = E.calm ? 1 : ease((t - 0.35 - i * 0.6) / 1.3);
        const f = 0.96 + 0.04 * sin(t * 1.05 + i * 1.7);
        const y = base - H / 2 - sin(((i + 0.5) / n) * Math.PI) * R * 0.1;
        ctx.globalCompositeOperation = 'source-over';
        stamp(E, wax[i % 4], x, y, a);
        ctx.globalCompositeOperation = 'lighter';
        dot(E, 'orange', x, y - H / 2 - w * 1.4, w * 8, a * 0.22 * on * f);
        stamp(E, fire, x, y - H / 2 - w * 0.3, a * on, sin(t * 0.7 + i) * 0.04, 1, f * (0.45 + 0.55 * on));
      }
    });
  },
  baobab: (E, d) => {
    // 夕日の前に立つ大きな木。星がひとつずつ見えてくる
    const { cx, cy, R, wide } = stage(E);
    const stars = starField(E, d, 124, 0.7);
    const D = R * 0.72;
    const sun = bake(E, D * 2.1, D * 2.1, (B) => {
      const p = new Path2D(); p.arc(0, 0, D, 0, TAU);
      const g = B.ctx.createLinearGradient(0, -D, 0, D);
      g.addColorStop(0, '#ffcf7a'); g.addColorStop(0.5, '#ee7b3c'); g.addColorStop(1, '#8a2a3a');
      B.ctx.fillStyle = g; B.ctx.fill(p);
      grain(B, p, [-D, -D, D, D], 0.42 * d, (x, y, z) => [y < -D * 0.2 ? (z < 0.6 ? 'gold' : 'cream') : z < 0.6 ? 'orange' : 'rose', 0.4 + z * 0.4, 0.1 + 0.3 * z * (0.8 - y / D * 0.5) + 0.2 * clamp(cos(y / D * 26) * 2 - 1)], 0.36);
    });
    const tree = bake(E, R * 2.6, R * 2.3, (B) => {
      const c = B.ctx, r = rng(24);
      const G = R * 0.92;
      const trunk = new Path2D();
      trunk.addPath(shape('M-.33 .02C-.2 -.05 -.21 -.32 -.17 -.62C-.15 -.8 -.2 -.92 -.25 -1L.25 -1C.19 -.9 .16 -.8 .18 -.62C.22 -.32 .2 -.05 .34 .02Z', R * 0.86), { f: G });
      const tips = [];
      const limb = (x, y, an, len, w, k) => {
        const [x2, y2] = [x + sin(an) * len, y - cos(an) * len];
        const [mx, my] = [(x + x2) / 2 + cos(an) * len * 0.13 * (k % 2 ? 1 : -1), (y + y2) / 2];
        const q = new Path2D(); q.moveTo(x - cos(an) * w, y - sin(an) * w); q.quadraticCurveTo(mx - cos(an) * w * 0.8, my, x2 - cos(an) * w * 0.55, y2); q.lineTo(x2 + cos(an) * w * 0.55, y2); q.quadraticCurveTo(mx + cos(an) * w * 0.8, my, x + cos(an) * w, y + sin(an) * w); q.closePath();
        trunk.addPath(q);
        if (k === 0) { tips.push([x2, y2]); return; }
        for (const m of k > 2 ? [-1, 0, 1] : [-1, 1]) limb(x2, y2, an + m * (0.42 + r() * 0.2) + (r() - 0.5) * 0.12, len * (0.68 + r() * 0.12), w * 0.56, k - 1);
      };
      for (const m of [-2, -1, 0, 1, 2]) limb(m * R * 0.085, G - R * 0.82, m * 0.42, R * (0.34 - abs(m) * 0.015), R * 0.06, 3);
      c.fillStyle = '#1a0f1c'; c.fill(trunk, 'nonzero');
      grain(B, trunk, [-R * 1.2, -R * 0.75, R * 1.2, G + 4], 0.9 * d, (x, y, z) => [z < 0.5 ? 'amber' : z < 0.85 ? 'brown' : 'gold', 0.36 + z * 0.34, 0.1 + 0.26 * z * clamp(0.7 + x / R) + 0.22 * clamp(cos(x / R * 70 + sin(y / R * 9)) * 1.5 - 0.6)]);
      c.globalCompositeOperation = 'lighter';
      for (const [x, y] of tips) for (let n = 0; n < 46 * d; n++) { const an = r() * TAU, q = sqrt(r()) * R * 0.1, z = r(); dot(B, z < 0.45 ? 'green' : z < 0.8 ? 'teal' : 'gold', x + cos(an) * q * 1.3, y + sin(an) * q * 0.7, 0.45 + z * 0.4, 0.18 + 0.3 * z); }
      for (let n = 0; n < 9000 * d; n++) { const u = r() * 2 - 1, z = r(); dot(B, z < 0.6 ? 'amber' : 'orange', u * R * 1.25, G + r() ** 1.8 * R * 0.16 + u * u * R * 0.03, 0.5 + z * 0.4, 0.6 * (1 - u * u) * z); }
    });
    const dust = makeAir(150 * d, ['orange', 'gold', 'cream'], 125);
    return baked((t, a) => {
      stars(t, a * ease(t / 3));
      const { ctx } = E;
      const y = cy - R * 0.04 + t * R * 0.012;
      ctx.globalCompositeOperation = 'lighter';
      dot(E, 'orange', cx, y, D * 2.6, a * 0.22);
      ctx.globalCompositeOperation = 'source-over';
      stamp(E, sun, cx, y, a * 0.95);
      stamp(E, tree, cx, cy + R * 0.04, a, 0, wide ? 1.04 : 0.88);
      drawAir(E, dust, t, a * 0.8, -0.012);
    });
  },
  water: (E, d) => {
    // 水をたたえた器に花が浮かび、しずくが、ゆっくり弧を描く
    const { cx, cy, R, wide } = stage(E);
    const r = rng(413);
    const K = R * 0.82;
    const by = cy + R * 0.34;
    const bowl = bake(E, K * 2.4, K * 1.5, (B) => {
      const c = B.ctx, p = shape('M-1 -.3C-.95 .22 -.5 .48 0 .48C.5 .48 .95 .22 1 -.3Z', K), foot = shape('M-.34 .46L.34 .46L.42 .6L-.42 .6Z', K);
      const g = c.createLinearGradient(-K, 0, K, 0);
      for (const [o, q] of [[0, '#33405e'], [0.3, '#a9b9d2'], [0.55, '#5b6c90'], [1, '#273250']]) g.addColorStop(o, q);
      for (const q of [foot, p]) {
        c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.fillStyle = g; c.fill(q);
        grain(B, q, [-K, -K * 0.32, K, K * 0.62], 0.75 * d, (x, y, z) => { const v = y / K, u = x / K, pet = clamp(1 - abs(v - 0.12 - 0.1 * abs(sin(u * 11))) * 34), band = clamp(1 - abs(v + 0.2) * 40) + clamp(1 - abs(v + 0.26) * 40); return [pet > 0.3 || band > 0.3 ? 'cream' : z < 0.6 ? 'white' : 'sky', 0.36 + z * 0.34, 0.09 + 0.22 * z * clamp(1 - abs(u + 0.36) * 1.3) + 0.45 * pet + 0.4 * band]; });
      }
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
      const w = c.createRadialGradient(0, -K * 0.3, 0, 0, -K * 0.3, K);
      w.addColorStop(0, '#3f8fa8'); w.addColorStop(1, '#123450');
      const top = new Path2D(); top.ellipse(0, -K * 0.3, K, K * 0.2, 0, 0, TAU);
      c.fillStyle = w; c.fill(top);
      grain(B, top, [-K, -K * 0.5, K, -K * 0.1], 1.4 * d, (x, y, z) => { const q = hypot(x, (y + K * 0.3) * 5) / K; return [z < 0.5 ? 'sky' : z < 0.8 ? 'teal' : 'white', 0, 0.12 + 0.2 * z + 0.36 * clamp(cos(q * 26) * 1.5 - 0.5)]; });
      for (let n = 0; n < 1400; n++) { const an = (n / 1400) * TAU; dot(B, 'white', cos(an) * K, -K * 0.3 + sin(an) * K * 0.2, 0.55, 0.5); }
    });
    const F = R * 0.17;
    const blossoms = [['white', 'cream', '#8d96b4', 'gold'], ['pink', 'rose', '#98486a', 'gold'], ['gold', 'orange', '#9a6420', 'cream']].map(([c1, c2, bg, mid]) => bake(E, F * 2.3, F * 2.3, (B) => {
      for (let m = 0; m < 5; m++) {
        B.ctx.save(); B.ctx.rotate((m / 5) * TAU);
        const p = shape('M0 0C.5 -.12 .66 -.7 .2 -1C-.1 -.98 -.36 -.5 0 0Z', F);
        B.ctx.globalCompositeOperation = 'source-over'; B.ctx.globalAlpha = 1; B.ctx.fillStyle = bg; B.ctx.fill(p);
        grain(B, p, [-F * 0.3, -F, F * 0.6, 0], 1.6 * d, (x, y, z) => { const u = -y / F; return [u < 0.34 && z > u ? mid : z < 0.6 ? c1 : c2, 0.36 + z * 0.32, 0.16 + 0.34 * z + 0.3 * clamp(x / F * 2)]; });
        B.ctx.restore();
      }
    }));
    const float = [[-0.55, -0.02, 0, 0.9], [-0.12, 0.05, 1, 1.1], [0.36, -0.03, 2, 0.95], [0.68, 0.03, 0, 0.7], [-0.8, 0.03, 2, 0.62]];
    const loose = Array.from({ length: wide ? 9 : 6 }, (_, i) => ({ x: (i % 2 ? 1 : -1) * (wide ? 0.75 + r() * 1.1 : 0.45 + r() * 0.5), y: -0.98 + r() * 0.8, k: 0.32 + r() * 0.4, c: i % 3, j: r() * TAU }));
    const drops = Array.from({ length: (420 * d) | 0 }, () => { const an = r() * TAU; return { vx: cos(an) * (0.12 + r() * 0.62), h: 0.5 + r() * 0.62, dz: sin(an), b: r(), z: r(), c: ['white', 'sky', 'cream', 'teal'][(r() * 4) | 0] }; });
    const dust = makeAir(110 * d, ['sky', 'white', 'pink'], 414);
    return baked((t, a) => {
      const { ctx } = E;
      drawAir(E, dust, t, a * 0.8, 0.008);
      ctx.globalCompositeOperation = 'source-over';
      for (const q of loose) stamp(E, blossoms[q.c], cx + q.x * R + sin(t * 0.35 + q.j) * R * 0.05, cy + q.y * R + t * R * 0.022, a * 0.72, q.j + t * 0.09, q.k);
      ctx.globalCompositeOperation = 'lighter';
      dot(E, 'sky', cx, by - K * 0.4, K * 1.5, a * 0.13);
      ctx.globalCompositeOperation = 'source-over';
      stamp(E, bowl, cx, by, a);
      for (const [x, y, c, k] of float) { const p = t * 0.4 + c * 2 + x * 3; ctx.save(); ctx.translate(cx + x * K * 0.9, by - K * 0.3 + y * K + sin(p) * 1.4); ctx.scale(1, 0.62); stamp(E, blossoms[c], 0, 0, a, x * 4 + t * 0.05, k); ctx.restore(); }
      ctx.globalCompositeOperation = 'lighter';
      for (const q of drops) { // しずく：3.6秒かけて、ゆっくり上がって落ちる
        const u = (t / 3.6 + q.b) % 1;
        const y = by - K * 0.32 - 4 * q.h * u * (1 - u) * R * 1.05 + q.dz * K * 0.06 * u;
        dot(E, q.c, cx + q.vx * u * R * 1.12, y, (1 + q.z * 1.5) * E.k, a * (0.4 + 0.6 * q.z) * ease(u * 8) * ease((1 - u) * 6));
      }
    });
  },
  kites: (E, d) => {
    // 形も模様もちがう凧が、同じ風にのる
    const { cx, cy, R, wide } = stage(E);
    const S = R * 0.42;
    const poly = (n, k = 1, off = 0) => `M${Array.from({ length: n }, (_, i) => { const an = ((i + off) / n) * TAU - TAU / 4; return `${(cos(an) * k).toFixed(3)} ${(sin(an) * k).toFixed(3)}`; }).join('L')}Z`;
    const make = (path, pal, paint) => bake(E, S * 2.5, S * 2.6, (B) => {
      const p = shape(path, S);
      B.ctx.fillStyle = '#241c33'; B.ctx.fill(p);
      grain(B, p, [-S * 1.2, -S * 1.2, S * 1.2, S * 1.2], 1.9 * d, (x, y, z) => { const [i, edge] = paint(x / S, y / S); return [edge > 0.4 ? 'cream' : pal[((i % pal.length) + pal.length) % pal.length], 0.46 + z * 0.3, 0.42 + 0.3 * z + 0.3 * edge]; });
      B.ctx.globalCompositeOperation = 'lighter'; B.ctx.globalAlpha = 0.7; B.ctx.strokeStyle = 'rgba(255,236,200,.8)'; B.ctx.lineWidth = 1; B.ctx.stroke(p);
    });
    const near = (v, w) => clamp(1 - abs(v) * w);
    const kites = [
      make(poly(12), ['red', 'gold', 'teal', 'violet', 'orange', 'sky'], (x, y) => { const q = hypot(x, y), an = (Math.atan2(y, x) / TAU + 1) * 12, k = Math.floor(q * 5); return [Math.floor(an + (k % 2) * 0.5) + k, Math.max(near((q * 5) % 1 - 0.5, 0) * 0, near(((q * 5 + 0.5) % 1) - 0.5, 14), near(((an + (k % 2) * 0.5 + 0.5) % 1) - 0.5, 22 * q))]; }),
      make('M0 -1.1L.78 -.2L0 1.1L-.78 -.2Z', ['pink', 'violet', 'sky'], (x, y) => { const q = abs(x) / 0.78 + abs(y + 0.2) / (y < -0.2 ? 0.9 : 1.3); return [Math.floor(q * 5), Math.max(near(x, 40), near(y + 0.2, 40), near(((q * 5 + 0.5) % 1) - 0.5, 9))]; }),
      make('M0 -.55C.3 -.95 1.1 -.75 1.15 -.1C.85 -.25 .6 -.1 .5 .25C.35 .1 .15 .2 0 .75C-.15 .2 -.35 .1 -.5 .25C-.6 -.1 -.85 -.25 -1.15 -.1C-1.1 -.75 -.3 -.95 0 -.55Z', ['orange', 'gold', 'red'], (x, y) => { const q = hypot(abs(x) - 0.55, y + 0.3); return [Math.floor(q * 7), Math.max(near(((q * 7 + 0.5) % 1) - 0.5, 8), near(x, 30))]; }),
      make(poly(6, 1, 0.5), ['teal', 'green', 'cream', 'blue'], (x, y) => { const h = Math.max(abs(x), abs(x) * 0.5 + abs(y) * 0.866); return [Math.floor(h * 4) + (y > 0 ? 1 : 0), Math.max(near(((h * 4 + 0.5) % 1) - 0.5, 10), near(x, 34))]; }),
      make('M-.7 -.95L.7 -.95L.7 .95L-.7 .95Z', ['blue', 'white', 'rose'], (x, y) => { const q = hypot(x, y + 0.15); return [q < 0.42 ? 2 : Math.floor((y + 2) * 4), Math.max(near(q - 0.42, 26), near(((y * 4 + 0.5) % 1 + 1) % 1 - 0.5, 9) * (q > 0.42 ? 1 : 0))]; }),
    ];
    const bow = ['gold', 'rose', 'sky', 'teal'].map((c) => bake(E, S * 0.34, S * 0.2, (B) => { const p = shape('M0 0L-.9 -.5L-.9 .5ZM0 0L.9 -.5L.9 .5Z', S * 0.16); B.ctx.fillStyle = tone([c], 2.4); B.ctx.fill(p); grain(B, p, [-S * 0.16, -S * 0.1, S * 0.16, S * 0.1], 2 * d, (x, y, z) => [c, 0.4 + z * 0.3, 0.3 + 0.4 * z]); }));
    const place = (wide ? [[0, -0.14, 0, 1.18], [-1.16, 0.1, 1, 0.78], [1.22, 0.02, 2, 0.82], [-2.0, -0.3, 3, 0.64], [2.04, -0.36, 4, 0.6]] : [[0, 0.02, 0, 1.0], [-0.62, -0.6, 1, 0.56], [0.6, -0.64, 2, 0.6], [-0.66, 0.5, 3, 0.46], [0.68, 0.46, 4, 0.44]]).map(([x, y, i, k]) => ({ x, y, i, k, j: i * 1.6 }));
    const dust = makeAir(150 * d, ['white', 'sky', 'gold'], 521);
    return baked((t, a) => {
      const { ctx } = E;
      drawAir(E, dust, t, a * 0.9, -0.008);
      for (const q of [...place].reverse()) {
        const an = sin(t * 0.55 + q.j) * 0.09 + q.x * 0.08;
        const x = cx + q.x * R + sin(t * 0.4 + q.j) * R * 0.045;
        const y = cy + q.y * R + sin(t * 0.52 + q.j * 1.4) * R * 0.04;
        const s = S * q.k;
        const [x1, y1] = [x - sin(an) * s, y + cos(an) * s];
        const tail = (u) => [x1 + sin(u * 4.4 - t * 1.25 + q.j) * s * 0.26 * u + s * 0.18 * u, y1 + u * s * 1.05];
        ctx.globalCompositeOperation = 'lighter';
        for (let n = 0; n < 44; n++) dot(E, n % 3 ? 'gold' : 'cream', ...tail(n / 44), 1 * E.k, a * 0.6);
        ctx.globalCompositeOperation = 'source-over';
        for (let n = 1; n <= 6; n++) { const [bx, b2] = tail(n / 6); stamp(E, bow[(n + q.i) % 4], bx, b2, a, sin(t * 0.9 - n + q.j) * 0.4, q.k); }
        stamp(E, kites[q.i], x, y, a, an, q.k);
      }
    });
  },
  ocean: (E, d) => {
    // くらげが、ゆっくり傘をひらいては閉じ、海の中をただよう
    const { cx, cy, R, wide } = stage(E);
    const S = R * 0.46;
    const bell = ['blue', 'violet', 'teal'].map((col, i) => bake(E, S * 2.4, S * 2, (B) => {
      const c = B.ctx, p = shape('M-1 .3C-1.02 -.5 -.55 -.92 0 -.92C.55 -.92 1.02 -.5 1 .3Q.86 .42 .72 .3Q.55 .44 .36 .32Q.18 .46 0 .33Q-.18 .46 -.36 .32Q-.55 .44 -.72 .3Q-.86 .42 -1 .3Z', S);
      const g = c.createRadialGradient(0, S * 0.05, S * 0.05, 0, 0, S * 1.05);
      const [k1, k2] = [['rgba(120,180,255,.5)', 'rgba(30,60,130,.82)'], ['rgba(200,160,255,.5)', 'rgba(70,45,130,.82)'], ['rgba(140,240,226,.45)', 'rgba(20,86,96,.82)']][i];
      g.addColorStop(0, k1); g.addColorStop(1, k2);
      c.fillStyle = g; c.fill(p);
      grain(B, p, [-S, -S, S, S * 0.5], 0.85 * d, (x, y, z) => { const u = x / S, v = y / S, q = hypot(u, (v - 0.1) * 0.98), an = Math.atan2(u, 0.5 - v), rib = clamp(1 - abs((((an * 5.1) % 1) + 1) % 1 - 0.5) * 8), dome = clamp(1 - abs(q - 0.52) * 22); return [q > 0.86 || dome > 0.3 ? 'white' : z < 0.6 ? col : 'sky', 0.34 + z * 0.4, 0.08 + 0.2 * z + 0.24 * rib * clamp(q) + 0.4 * dome + 0.55 * clamp((q - 0.8) * 5) + 0.3 * clamp(-v - u * 0.5 - 0.55)]; });
      c.globalCompositeOperation = 'lighter';
      const r = rng(608 + i);
      for (const m of [0, 1, 2, 3]) for (let n = 0; n < 420 * d; n++) { const an = r() * TAU, q = 0.13 + r() * 0.035; dot(B, 'pink', ((m - 1.5) * 0.2 + cos(an) * q * 0.62) * S, (-0.16 - (m === 1 || m === 2 ? 0.08 : 0) + sin(an) * q * 0.75) * S, 0.5, 0.36); }
    }));
    const jelly = (wide ? [[0, -0.16, 0, 1], [-1.22, 0.02, 1, 0.68], [1.2, -0.28, 2, 0.62], [-1.98, -0.42, 2, 0.36], [2, 0.3, 1, 0.36]] : [[0.02, -0.26, 0, 0.98], [-0.66, 0.34, 1, 0.42], [0.68, 0.1, 2, 0.42]]).map(([x, y, c, k], i) => ({ x, y, c, k, j: i * 2.1 }));
    const r = rng(68);
    const plank = Array.from({ length: (900 * d) | 0 }, () => ({ x: r() * 2 - 1, y: r() * 2 - 1, z: r(), j: r() * TAU, c: ['sky', 'blue', 'teal', 'white'][(r() * 4) | 0] }));
    return baked((t, a) => {
      const { ctx } = E;
      ctx.globalCompositeOperation = 'lighter';
      dot(E, 'blue', cx, cy, R * 1.9, a * 0.13);
      for (const q of plank) { const x = q.x * (wide ? 2.3 : 1.05), y = q.y * 1.1; dot(E, q.c, cx + (x + sin(t * 0.2 + q.j) * 0.03) * R, cy + (y - t * 0.012 * (0.4 + q.z)) * R, (0.5 + q.z ** 3 * 1.1) * E.k, a * (0.1 + 0.34 * q.z) * ease((1 - abs(q.x)) * 4) * ease((1 - abs(q.y)) * 3)); }
      for (const q of jelly) {
        const ph = t * 1.15 + q.j;
        const open = sin(ph);
        const s = S * q.k;
        const x = cx + q.x * R + sin(t * 0.3 + q.j) * R * 0.04;
        const y = cy + q.y * R + R * 0.08 - t * R * 0.018 + sin(ph - 1.2) * s * 0.05;
        const tilt = sin(t * 0.32 + q.j) * 0.1;
        const [kx, ky] = [1 + open * 0.055, 1 - open * 0.045];
        ctx.save(); ctx.translate(x, y); ctx.rotate(tilt);
        dot(E, bellGlow[q.c], 0, 0, s * 1.9, a * 0.2);
        for (let m = 0; m < 17; m++) { // 触手：遅れてなびく、光の粒の連なり
          const u0 = (m - 8) / 8.6, mid = m % 4 === 2, len = (mid ? 1.35 : 1.75 + 0.4 * sin(m * 2.1)) * s;
          const many = Math.round((mid ? 58 : 46) * (0.45 + 0.55 * q.k));
          for (let n = 0; n < many; n++) {
            const v = (n + 0.5) / many, h = ((n * 0.618034 + m * 0.37) % 1), w = (mid ? 0.03 : 0.008) * (h - 0.5) * 2;
            dot(E, mid ? (h < 0.5 ? 'pink' : 'white') : h < 0.3 ? 'white' : bellGlow[q.c], (u0 * kx * (1 - v * 0.32) + sin(v * 4.2 - t * 1.05 + m * 0.5 + q.j) * 0.11 * v + w) * s, s * 0.3 * ky + v * len * (1 - open * 0.03), (0.75 + h * h * 1.1) * E.k, a * (0.3 + 0.55 * h) * (1 - v) ** 0.8);
          }
        }
        ctx.globalCompositeOperation = 'source-over';
        stamp(E, bell[q.c], 0, 0, a * 0.94, 0, q.k * kx, q.k * ky);
        ctx.restore();
        ctx.globalCompositeOperation = 'lighter';
      }
    });
  },
  midsummer: (E, d) => {
    // 水平線の上の太陽。光の輪が、ゆっくり広がる
    const { cx, cy, R, wide } = stage(E);
    const r = rng(621);
    const D = R * 0.46;
    const hy = cy + R * 0.28;
    const sun = bake(E, D * 2.1, D * 2.1, (B) => {
      const p = new Path2D(); p.arc(0, 0, D, 0, TAU);
      const g = B.ctx.createRadialGradient(0, 0, 0, 0, 0, D);
      g.addColorStop(0, '#fff2c4'); g.addColorStop(0.6, '#ffc05c'); g.addColorStop(1, '#e0743a');
      B.ctx.fillStyle = g; B.ctx.fill(p);
      grain(B, p, [-D, -D, D, D], 0.5 * d, (x, y, z) => { const q = hypot(x, y) / D; return [z < 0.5 ? 'cream' : z < 0.8 ? 'gold' : 'orange', 0.4 + z * 0.4, 0.1 + 0.26 * z + 0.2 * clamp(sin(q * 34 + Math.atan2(y, x) * 3) * 1.4 - 0.5)]; }, 0.22);
    });
    const half = wide ? 2.1 : 1.02;
    const rays = bake(E, R * 3.2, R * 3.2, (B) => { // 放射の粒：外へ行くほど細かく薄い
      B.ctx.globalCompositeOperation = 'lighter';
      for (let n = 0; n < 7000 * d; n++) { const m = (r() * 48) | 0, q = 0.52 + r() ** 1.5 * (m % 2 ? 0.62 : 0.95), an = (m / 48) * TAU + (r() - 0.5) * 0.045 * (m % 2 ? 1 : 1.7), z = r(); dot(B, z < 0.5 ? 'gold' : z < 0.8 ? 'cream' : 'orange', cos(an) * q * R, sin(an) * q * R, (0.7 + z ** 3 * 1.2) * B.k, (0.16 + 0.5 * z * z) * ease((1.5 - q) * 1.4)); }
    });
    const sea = glints(E, half * R, R * 0.62, 622, ['gold', 'orange', 'cream'], 9000 * d, true);
    const herb = bake(E, R * 0.5, R * 0.9, (B) => {
      B.ctx.globalCompositeOperation = 'lighter';
      const H = R * 0.8;
      for (let n = 0; n < 260; n++) { const u = n / 260; dot(B, 'green', u * u * R * 0.05, H / 2 - u * H * 0.86, 0.6, 0.5); }
      for (const [u, m] of [[0.3, 1], [0.42, -1], [0.55, 1], [0.66, -1]]) for (let n = 0; n < 130; n++) { const q = n / 130; dot(B, n % 3 ? 'green' : 'teal', u * u * R * 0.05 + m * q * R * 0.12 * sin(q * 2.2 + 0.4), H / 2 - u * H * 0.86 - q * R * 0.1 + (r() - 0.5) * 4 * sin(Math.PI * q), 0.5, 0.5); }
      const [hx, h2] = [R * 0.05, H / 2 - H * 0.88];
      for (let m = 0; m < 18; m++) { const an = (m / 18) * TAU; for (let n = 0; n < 60; n++) { const q = n / 60; dot(B, 'white', hx + cos(an) * R * (0.028 + q * 0.062) + (r() - 0.5) * 3 * sin(Math.PI * q), h2 + sin(an) * R * (0.028 + q * 0.062) * 0.8 + (r() - 0.5) * 2, 0.5, 0.42); } }
      for (let n = 0; n < 260; n++) { const q = sqrt(n / 260) * R * 0.032, an = n * 2.4; dot(B, n % 3 ? 'gold' : 'orange', hx + cos(an) * q, h2 + sin(an) * q * 0.8, 0.55, 0.7); }
    });
    const field = Array.from({ length: wide ? 16 : 10 }, (_, i) => { const s = i % 2 ? 1 : -1, u = r(); return { x: s * (half * (0.5 + 0.48 * u)), k: 0.55 + r() * 0.5, j: r() * TAU, s }; });
    return baked((t, a) => {
      const { ctx } = E;
      const y = hy - D * 0.42 + t * R * 0.006;
      ctx.globalCompositeOperation = 'lighter';
      dot(E, 'orange', cx, y, R * 1.7, a * 0.24);
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, E.W, hy); ctx.clip();
      stamp(E, rays, cx, y, a * (0.8 + 0.1 * sin(t * 0.5)), t * 0.018);
      stamp(E, rays, cx, y, a * 0.4, -t * 0.014, 1.12);
      ctx.globalCompositeOperation = 'source-over';
      stamp(E, sun, cx, y, a);
      ctx.restore();
      sea(t, a, cx, hy);
      ctx.globalCompositeOperation = 'lighter';
      for (const q of field) stamp(E, herb, cx + q.x * R, hy + R * 0.7, a * 0.85, sin(t * 0.5 + q.j) * 0.045 + q.s * 0.05, q.k * q.s * -1, q.k, 0, R * 0.4);
    });
  },
  matariki: (E, d) => {
    // 冬の夜明け前、地平の近くにのぼる星の集まり
    const { cx, cy, R, wide } = stage(E);
    const r = rng(625);
    const stars = starField(E, d, 626, 0.85);
    const half = wide ? 2.1 : 1.02;
    const mist = bake(E, R * 3, R * 2, (B) => { B.ctx.globalCompositeOperation = 'lighter'; for (let n = 0; n < 15000 * d; n++) { const g = () => (r() + r() + r() - 1.5) / 1.5, x = g(), y = g() * 0.62 + x * -0.22, z = r(), w = 0.55 + 0.45 * sin(x * 9 + y * 7) * cos(y * 11 - x * 4); dot(B, z < 0.5 ? 'blue' : z < 0.78 ? 'violet' : z < 0.95 ? 'sky' : 'white', x * R * 1.35, y * R * 0.95, (0.6 + z ** 6 * 1.3) * B.k, 0.4 * w * z * z + 0.03); } });
    const flare = bake(E, 120, 120, (B) => { const c = B.ctx; for (const [q, s] of [[58, 0.34], [24, 0.55], [9, 1]]) { const g = c.createRadialGradient(0, 0, 0, 0, 0, q); g.addColorStop(0, `rgba(235,244,255,${s})`); g.addColorStop(0.35, `rgba(170,205,255,${s * 0.32})`); g.addColorStop(1, 'rgba(120,160,255,0)'); c.fillStyle = g; c.fillRect(-60, -60, 120, 120); } c.globalCompositeOperation = 'lighter'; for (let n = 0; n < 900; n++) { const an = r() * TAU, q = r() ** 2 * 50; dot(B, 'white', cos(an) * q, sin(an) * q, 0.45, 0.28 * (1 - q / 50)); } });
    // 九つの星。明るさと並びは、実際のすばる（プレアデス）に近づけた
    const nine = [[0.02, 0.0, 1.25], [0.52, 0.03, 0.95], [0.53, -0.11, 0.62], [-0.33, 0.17, 0.92], [-0.42, -0.17, 0.9], [-0.27, -0.34, 0.82], [-0.56, -0.06, 0.76], [-0.5, -0.37, 0.7], [-0.17, -0.31, 0.5]];
    const land = bake(E, half * R * 2, R * 0.6, (B) => {
      const c = B.ctx, X = half * R;
      for (const [k, amp, s, bg, col] of [[0, 0.17, 2.1, '#0d1730', 'blue'], [0.07, 0.1, 3.3, '#060c1a', 'ink']]) {
        const f = (u) => -R * 0.02 + k * R - R * amp * (0.5 + 0.3 * sin(u * s + k * 20) + 0.2 * sin(u * s * 2.7 + 1)) * (1 - u ** 6);
        const p = new Path2D(); p.moveTo(-X, R * 0.12); for (let n = 0; n <= 120; n++) { const u = n / 60 - 1; p.lineTo(u * X, f(u)); } p.lineTo(X, R * 0.12); p.closePath();
        c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.fillStyle = bg; c.fill(p);
        grain(B, p, [-X, -R * 0.3, X, R * 0.12], 0.7 * d, (x, y, z) => { const e = clamp(1 - (y - f(x / X)) / (R * 0.05)); return [e > 0.5 ? 'sky' : col, 0.38 + z * 0.3, (0.05 + 0.07 * z + 0.4 * e * e) * clamp(1.4 - y / R * 10)]; });
      }
      B.all((c) => { c.globalCompositeOperation = 'destination-in'; const g = c.createLinearGradient(-X, 0, X, 0); for (const [o, q] of [[0, 0], [0.2, 1], [0.8, 1], [1, 0]]) g.addColorStop(o, `rgba(0,0,0,${q})`); c.fillStyle = g; c.fillRect(-X - 2, -R, X * 2 + 4, R * 2); const g2 = c.createLinearGradient(0, R * 0.02, 0, R * 0.12); g2.addColorStop(0, '#000'); g2.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g2; c.fillRect(-X - 2, -R, X * 2 + 4, R * 2); });
    });
    const sea = glints(E, half * R, R * 0.34, 627, ['sky', 'blue', 'white'], 5200 * d, false);
    const hy = cy + R * 0.62;
    return baked((t, a) => {
      const { ctx } = E;
      stars(t, a);
      const up = -t * R * 0.008;
      ctx.globalCompositeOperation = 'lighter';
      dot(E, 'orange', cx, hy, R * 1.2, a * 0.1);
      dot(E, 'blue', cx, cy - R * 0.2, R * 1.5, a * 0.13);
      stamp(E, mist, cx, cy - R * 0.22 + up, a * 0.95, 0.1 + t * 0.004);
      nine.forEach(([x, y, k], i) => { const on = E.calm ? 1 : ease((t - 0.2 - i * 0.24) / 1.8); stamp(E, flare, cx + x * R * 1.12, cy - R * 0.18 + y * R * 1.1 + up, a * on * (0.93 + 0.07 * sin(t * 0.8 + i * 1.7)), 0, k * R * 0.0052 * (0.7 + 0.3 * on)); });
      ctx.globalCompositeOperation = 'source-over';
      stamp(E, land, cx, hy, a);
      sea(t, a * 0.8, cx, hy + R * 0.12);
    });
  },
  balloons: (E, d) => {
    // 気球が、雲の上をゆっくり流れていく
    const { cx, cy, R, wide } = stage(E);
    const S = R * 0.44;
    const r = rng(730);
    const make = (pal, dark, pat) => bake(E, S * 2.2, S * 3.1, (B) => {
      const c = B.ctx;
      c.translate(0, -S * 0.38); B.oy = -S * 0.38;
      const p = shape('M0 -1.05C.62 -1.05 1 -.6 1 -.08C1 .46 .52 .78 .2 1.18L-.2 1.18C-.52 .78 -1 .46 -1 -.08C-1 -.6 -.62 -1.05 0 -1.05Z', S);
      const g = c.createRadialGradient(-S * 0.3, -S * 0.4, 0, 0, 0, S * 1.35);
      g.addColorStop(0, dark[0]); g.addColorStop(1, dark[1]);
      c.fillStyle = g; c.fill(p);
      const half = (v) => (v < -0.08 ? sqrt(clamp(1 - ((v + 0.08) / 0.97) ** 2)) : lerp(1, 0.2, ease((v + 0.08) / 1.3) * 0.9 + clamp((v + 0.08) / 1.3) * 0.1));
      grain(B, p, [-S, -S * 1.05, S, S * 1.18], 0.8 * d, (x, y, z) => {
        const v = y / S, u = Math.asin(clamp(x / S / Math.max(0.12, half(v)), -1, 1)) / Math.PI; // 布の丸みに沿った向き
        const seam = clamp(1 - abs((((u * 10 + 0.5) % 1) + 1) % 1 - 0.5) * 11), light = clamp(0.62 - x / S * 0.5 - v * 0.24);
        return [seam > 0.5 ? 'cream' : pal[pat(u, v)], 0.36 + z * 0.42, 0.1 + (0.18 + 0.36 * z) * light + 0.16 * seam];
      }, 0.44);
      c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.7; c.strokeStyle = 'rgba(255,230,190,.6)'; c.lineWidth = 0.8;
      for (const m of [-1, -0.4, 0.4, 1]) { c.beginPath(); c.moveTo(m * S * 0.19, S * 1.18); c.lineTo(m * S * 0.15, S * 1.44); c.stroke(); }
      const b = shape('M-.18 1.44L.18 1.44L.14 1.7Q0 1.74 -.14 1.7Z', S);
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.fillStyle = '#5a3418'; c.fill(b);
      grain(B, b, [-S * 0.2, S * 1.42, S * 0.2, S * 1.75], 2 * d, (x, y, z) => ['amber', 0.4 + z * 0.3, 0.2 + 0.4 * clamp(cos(x / S * 90) * cos(y / S * 90) * 2)]);
      c.globalCompositeOperation = 'lighter'; dot(B, 'orange', 0, S * 1.2, S * 0.24, 0.6); dot(B, 'cream', 0, S * 1.24, S * 0.07, 0.8);
    });
    const m = (n, k) => ((Math.floor(n) % k) + k) % k;
    const all = [
      make(['red', 'gold', 'orange', 'cream'], ['#8f3524', '#3a1220'], (u, v) => m(u * 10 + 20.5, 4)),
      make(['teal', 'sky', 'white'], ['#1d6470', '#0c2238'], (u, v) => m(v * 5 + 9 + (m(u * 10 + 20.5, 2) ? 0.5 : 0), 3)),
      make(['violet', 'pink', 'gold'], ['#57408f', '#211438'], (u, v) => m(u * 5 + v * 3 + 20, 3)),
    ];
    const cloud = bake(E, R * 3.2, R * 0.8, (B) => { B.ctx.globalCompositeOperation = 'lighter'; const puff = Array.from({ length: 13 }, (_, i) => [(i / 12) * 2.5 - 1.25, (r() - 0.5) * 0.1, 0.14 + r() * 0.17]); for (let n = 0; n < 17000 * d; n++) { const [x, y, q] = puff[(r() * 13) | 0], an = r() * TAU, w = sqrt(r()), z = r(), up = -sin(an) * w; dot(B, up > 0.35 ? 'white' : z < 0.6 ? 'blue' : 'violet', (x + cos(an) * w * q * 1.5) * R, (y + sin(an) * w * q * (up > 0 ? 1 : 0.5)) * R, 0.42 + z * 0.4, (0.06 + 0.2 * clamp(up + 0.4)) * (1.1 - w * 0.7) * (1 - (x / 1.4) ** 2)); } });
    const place = (wide ? [[0, -0.06, 0, 1.08], [-1.16, 0.16, 1, 0.7], [1.18, -0.16, 2, 0.76], [-1.9, -0.42, 2, 0.38], [1.94, 0.3, 1, 0.42]] : [[0.02, -0.06, 0, 1], [-0.66, -0.44, 1, 0.46], [0.68, -0.52, 2, 0.42], [0.7, 0.44, 1, 0.3]]).map(([x, y, i, k], n) => ({ x, y, i, k, j: n * 1.9 }));
    const stars = starField(E, d, 731, 0.6);
    return baked((t, a) => {
      const { ctx } = E;
      stars(t, a);
      ctx.globalCompositeOperation = 'lighter';
      dot(E, 'orange', cx, cy + R * 0.5, R * 1.7, a * 0.1);
      stamp(E, cloud, cx - R * 0.5 + t * R * 0.02, cy + R * 0.5, a * 0.7, 0, wide ? 1.2 : 0.62);
      ctx.globalCompositeOperation = 'source-over';
      for (const q of [...place].reverse()) stamp(E, all[q.i], cx + q.x * R + (t - 4) * R * 0.018 * (1.4 - q.k), cy + q.y * R + sin(t * 0.42 + q.j) * R * 0.035, a * (0.62 + 0.38 * clamp(q.k * 1.3)), sin(t * 0.36 + q.j) * 0.025, q.k);
      ctx.globalCompositeOperation = 'lighter';
      stamp(E, cloud, cx + R * 0.4 - t * R * 0.026, cy + R * 0.84, a, 0, wide ? 1.35 : 0.66);
    });
  },
  harvest: (E, d) => {
    // 実った穂の束が、風にゆれる
    const { cx, cy, R, wide } = stage(E);
    const r = rng(1016);
    const L = R * 1.62;
    const ears = [0, 1, 2].map((v) => bake(E, R * 0.7, L * 1.08, (B) => { // 茎の根もとは下の端。穂先は、実の重みで少しかたむく
      const c = B.ctx, y0 = L / 2, bend = (u) => (v === 1 ? 0.05 : 0.11) * R * u ** 3.2;
      c.globalCompositeOperation = 'lighter';
      for (let n = 0; n < 1100; n++) { const u = n / 1100; dot(B, u < 0.5 ? 'green' : n % 3 ? 'gold' : 'amber', bend(u) + sin(n * 2.4) * 0.9, y0 - u * L * 0.97, 0.5, 0.5); }
      for (let m = 0; m < 26; m++) {
        const u = 0.6 + (m / 26) * 0.37, s = m % 2 ? 1 : -1, w = R * 0.034, len = R * (0.092 - 0.03 * (m / 26));
        c.save(); c.translate(bend(u) + s * w * 0.7, y0 - u * L * 0.97); c.rotate(s * 0.42 + (v === 1 ? 0.04 : 0.1));
        const p = shape('M0 .1C.62 -.1 .55 -.72 0 -1C-.55 -.72 -.62 -.1 0 .1Z', 1); const k = new Path2D(); k.addPath(p, { a: w * 0.9, d: len });
        c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.fillStyle = ['#8a5c1e', '#a3702a', '#7d4e1c'][v]; c.fill(k);
        grain(B, k, [-w, -len, w, len * 0.1], 2.6 * d, (x, y, z) => [z < 0.5 ? 'gold' : z < 0.8 ? 'amber' : 'cream', 0.36 + z * 0.3, 0.16 + 0.4 * z * clamp(0.8 - x / w) + 0.4 * clamp(1 - abs(x / w) * 6)]);
        c.globalCompositeOperation = 'lighter';
        if (v !== 2) for (let n = 0; n < 60; n++) { const q = n / 60; dot(B, 'cream', s * q * q * w * 0.8, -len - q * R * 0.17, 0.42, 0.42 * (1 - q)); } // のぎ
        c.restore();
      }
    }, true));
    const blade = bake(E, R * 0.3, L * 0.8, (B) => { const p = new Path2D(); p.addPath(shape('M-.5 1C-.4 .2 -.2 -.6 .9 -1C.3 -.4 .4 .3 .4 1Z', 1), { a: R * 0.05, d: L * 0.36 }); B.ctx.fillStyle = '#24482c'; B.ctx.fill(p); grain(B, p, [-R * 0.05, -L * 0.36, R * 0.05, L * 0.36], 1.4 * d, (x, y, z) => [z < 0.7 ? 'green' : 'gold', 0.36 + z * 0.3, 0.14 + 0.36 * z]); }, true);
    const n = wide ? 23 : 15;
    const stalks = Array.from({ length: n }, (_, i) => { const u = (i / (n - 1)) * 2 - 1; return { u, an: u * (wide ? 0.98 : 0.56), k: (1 - u * u * 0.16) * (0.86 + r() * 0.16), v: (i * 2) % 3, j: r() * TAU, o: r() }; }).sort((p, q) => p.o - q.o);
    const base = cy + R * 0.96;
    const band = bake(E, R * 0.6, R * 0.24, (B) => { const p = shape('M-1 -.5Q0 -.2 1 -.5L.94 .4Q0 .7 -.94 .4Z', R * 0.16); B.ctx.fillStyle = '#8a3a2c'; B.ctx.fill(p); grain(B, p, [-R * 0.16, -R * 0.1, R * 0.16, R * 0.12], 1.8 * d, (x, y, z) => [z < 0.6 ? 'red' : 'gold', 0.4 + z * 0.3, 0.2 + 0.4 * z]); });
    const dust = makeAir(190 * d, ['gold', 'amber', 'cream'], 1017);
    return baked((t, a) => {
      const { ctx } = E;
      ctx.globalCompositeOperation = 'lighter';
      dot(E, 'orange', cx, cy - R * 0.1, R * 1.7, a * 0.18);
      drawAir(E, dust, t, a * 0.95, -0.012);
      ctx.globalCompositeOperation = 'source-over';
      for (const q of stalks) {
        const w = sin(t * 0.75 - q.u * 1.6 + q.j * 0.15) * 0.03; // 風は、左から右へ通りすぎる
        if (q.o < 0.5) stamp(E, blade, cx + q.u * R * 0.05, base, a * 0.9, q.an * 1.25 + w, q.u < 0 ? -1 : 1, q.k, 0, L * 0.36);
        stamp(E, ears[q.v], cx + q.u * R * 0.09, base, a, q.an + w, q.u < 0 ? -q.k : q.k, q.k, 0, L * 0.5);
      }
      stamp(E, band, cx, base - R * 0.34, a, 0, wide ? 1.5 : 1.1, 1);
    });
  },
  // ---- 時刻限定の絵 ----
  dawn: (E, d) => {
    // 朝4時〜7時：霧の湖に、ゆっくり朝日がのぼる。手前では、露をのせた花が風にゆれる
    const { cx, cy, R, wide } = stage(E);
    if (!E.calm) E.T = 10.5; // いつもより少し長く、ゆっくり
    const r = rng(407), half = wide ? 2.2 : 1.08, hy = cy + R * 0.3, sr = R * (wide ? 0.2 : 0.17);
    const side = (u) => ease((1 - abs(u)) * (wide ? 2 : 3)); // 左右のふちは、暗がりへとけこむ
    const cut = (B, w) => B.all((x) => { x.globalCompositeOperation = 'destination-in'; const g = x.createLinearGradient(-w, 0, w, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.16, 'rgba(0,0,0,.45)'); g.addColorStop(0.36, '#000'); g.addColorStop(0.64, '#000'); g.addColorStop(0.84, 'rgba(0,0,0,.45)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(-w, -E.H, w * 2, E.H * 2); });
    // 空：下から、金・薔薇・すみれ。細い雲のすじ
    const skyH = R * 1.62;
    const sky = [0, 1].map((q) => bake(E, half * R * 2, skyH, (B) => {
      const c0 = B.ctx, W2 = half * R; if (!q) { const g = c0.createLinearGradient(0, -skyH / 2, 0, skyH / 2); for (const [o, k] of [[0, '#1b2350'], [0.3, '#4c3f86'], [0.55, '#a85f94'], [0.76, '#e8907f'], [0.92, '#ffb98a'], [1, '#ffd0a0']]) g.addColorStop(o, k); c0.globalAlpha = 0.82; c0.fillStyle = g; c0.fillRect(-W2, -skyH / 2, W2 * 2, skyH); c0.globalAlpha = 1; }
      B.ctx.globalCompositeOperation = 'lighter';
      if (!q) for (const [c, x, y, k, al] of [['amber', 0, 0.5, 1.5, 0.5], ['orange', 0, 0.46, 0.95, 0.5], ['rose', -0.55, 0.3, 1.1, 0.26], ['rose', 0.6, 0.28, 1.1, 0.26], ['violet', 0, -0.12, 1.5, 0.24]]) dot(B, c, x * half * R, y * skyH, R * k, al);
      for (let n = 0; n < 26000 * d; n++) {
        const v = r() ** 0.8, u = r() * 2 - 1, z = r(), cl = clamp(sin(u * 3.1 + v * 17 + sin(u * 7) * 0.8) * 1.7 + sin(u * 11 - v * 31) * 0.5 - 0.5);
        const c = cl > 0.35 ? (v > 0.55 ? (z < 0.5 ? 'cream' : 'gold') : z < 0.6 ? 'pink' : 'rose') : v > 0.8 ? (z < 0.6 ? 'gold' : 'orange') : v > 0.55 ? (z < 0.5 ? 'rose' : 'orange') : v > 0.28 ? (z < 0.5 ? 'violet' : 'rose') : z < 0.6 ? 'blue' : 'violet';
        dot(B, c, u * half * R, (v - 0.5) * skyH, 0.6 + r() ** 5 * 1.5, 0.16 + 0.5 * z * z + 0.4 * cl);
      }
      cut(B, W2); B.all((x) => { x.globalCompositeOperation = 'destination-in'; const g = x.createLinearGradient(0, -skyH / 2, 0, skyH / 2); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.18, 'rgba(0,0,0,.28)'); g.addColorStop(0.5, '#000'); x.fillStyle = g; x.fillRect(-W2, -skyH, W2 * 2, skyH * 2); });
    }));
    const sun = bake(E, sr * 7, sr * 7, (B) => {
      B.ctx.globalCompositeOperation = 'lighter'; dot(B, 'orange', 0, 0, sr * 3.4, 0.75); dot(B, 'gold', 0, 0, sr * 2, 0.8);
      const p = new Path2D(); p.arc(0, 0, sr, 0, TAU); B.ctx.globalCompositeOperation = 'source-over'; B.ctx.fillStyle = '#ffdf9e'; B.ctx.fill(p);
      grain(B, p, [-sr, -sr, sr, sr], 2.4 * d, (x, y, z) => [z < 0.5 ? 'cream' : 'gold', 0.4, 0.3 + 0.35 * z], 0.05);
    });
    const rays = bake(E, R * 3, R * 3, (B) => { B.ctx.globalCompositeOperation = 'lighter'; for (let k = 0; k < 17; k++) { const an = (k / 17) * TAU + r() * 0.16, w = 0.05 + r() * 0.07; for (let n = 0; n < 520 * d; n++) { const q = r() ** 0.7, b = an + (r() + r() - 1) * w; dot(B, n % 4 ? 'gold' : 'cream', cos(b) * q * R * 1.45, sin(b) * q * R * 1.45, 0.6 + r() * 0.9, 0.36 * (1 - q) * ease(q * 6)); } } });
    // 霧をはさんで、三つの山なみ。遠いほど明るく、かすむ
    const hills = [[0.3, 0.17, 3.1, '#7a4c6c', ['rose', 'pink', 'violet'], 0.62], [0.17, 0.14, 1.2, '#4c3a66', ['violet', 'ink', 'rose'], 0.46], [0.07, 0.09, 5.4, '#26364c', ['teal', 'ink', 'green'], 0.36]].map(([base, amp, sd, bg, cols, lum], q) => bake(E, half * R * 2, R * 0.62, (B) => {
      const top = (x) => R * 0.3 - R * (base + amp * (sin(x / R * 1.7 + sd) * 0.55 + sin(x / R * 3.9 + sd * 2) * 0.28 + sin(x / R * 9 + sd) * 0.07)), p = new Path2D(); p.moveTo(-half * R, R * 0.3); for (let i = 0; i <= 120; i++) { const x = lerp(-half * R, half * R, i / 120); p.lineTo(x, top(x)); } p.lineTo(half * R, R * 0.3); p.closePath();
      B.ctx.fillStyle = bg; B.ctx.fill(p); grain(B, p, [-half * R, -R * 0.3, half * R, R * 0.3], 1.5 * d, (x, y, z) => { const e = clamp(1 - (y - top(x)) / (R * 0.05)); return [cols[z < 0.5 ? 0 : z < 0.8 ? 1 : 2], 0.4, (0.1 + 0.3 * z) * lum + 0.42 * e * ease(1.2 - abs(x) / R) * (1 - q * 0.2)]; }, 0.3); cut(B, half * R);
    }));
    const water = bake(E, half * R * 2, R * 0.82, (B) => { const c = B.ctx, g = c.createLinearGradient(0, -R * 0.41, 0, R * 0.41); g.addColorStop(0, '#6a4452'); g.addColorStop(0.4, '#2c3a58'); g.addColorStop(1, 'rgba(8,14,30,0)'); c.fillStyle = g; c.fillRect(-half * R, -R * 0.41, half * R * 2, R * 0.82); c.globalCompositeOperation = 'lighter'; for (let n = 0; n < 9000 * d; n++) { const v = r() ** 1.3, u = r() * 2 - 1, z = r(); dot(B, z < 0.3 ? 'rose' : z < 0.5 ? 'gold' : z < 0.75 ? 'violet' : 'sky', u * half * R, (v - 0.5) * R * 0.82, 0.55 + r() * 0.6, (0.12 + 0.3 * r()) * (1 - v * 0.8)); } cut(B, half * R); });
    const path = glints(E, R * 0.52, R * 0.76, 408, ['gold', 'cream', 'orange'], 13000 * d, true), shine = glints(E, half * R, R * 0.76, 409, ['pink', 'gold', 'white'], 6000 * d, false);
    const mist = [0, 1, 2].map(() => bake(E, R * 2.6, R * 0.3, (B) => { B.ctx.globalCompositeOperation = 'lighter'; for (let n = 0; n < 5200 * d; n++) { const u = (r() + r() + r() - 1.5) / 1.5, v = (r() + r() + r() - 1.5) / 1.5; dot(B, ['cream', 'pink', 'white'][n % 3], u * R * 1.25, v * R * 0.13 + sin(u * 5) * R * 0.018, 0.6 + r() * 1.1, 0.42 * (1 - abs(u))); } }));
    // 手前の花。白い花びらと金の芯、葉には露
    const bloom = [['white', 'cream', '#8a8fa6'], ['pink', 'white', '#a86a86'], ['violet', 'pink', '#6e5a9c']].map(([c1, c2, bg]) => bake(E, R * 0.3, R * 0.3, (B) => { const s = R * 0.1; for (let k = 0; k < 9; k++) { const p = new Path2D(); p.addPath(shape('M0 .1C.34 -.2 .3 -.86 0 -1C-.3 -.86 -.34 -.2 0 .1Z', s)); B.ctx.save(); B.ctx.rotate((k / 9) * TAU); B.ctx.scale(1, 0.98); B.ctx.globalCompositeOperation = 'source-over'; B.ctx.globalAlpha = 1; B.ctx.fillStyle = bg; B.ctx.fill(p); grain(B, p, [-s * 0.34, -s, s * 0.34, s * 0.1], 2.6 * d, (x, y, z) => [z < 0.6 ? c1 : c2, 0.4, 0.24 + 0.36 * z * clamp(-y / s + 0.35) + 0.12 * clamp(-x / s + 0.3)], 0.2); B.ctx.restore(); } const p = new Path2D(); p.arc(0, 0, s * 0.27, 0, TAU); B.ctx.globalCompositeOperation = 'source-over'; B.ctx.fillStyle = '#a86c1e'; B.ctx.fill(p); grain(B, p, [-s * 0.3, -s * 0.3, s * 0.3, s * 0.3], 3 * d, (x, y, z) => [z < 0.7 ? 'gold' : 'cream', 0.4, 0.3 + 0.5 * z * clamp(0.7 - (x + y) / s)], 0.2); }, true));
    const n = wide ? 34 : 17, stalks = Array.from({ length: n }, (_, i) => { const u = (i + 0.5) / n * 2 - 1, e = abs(u); return { x: cx + (u + (r() - 0.5) * 0.05) * half * R * 0.96, h: R * (0.2 + 0.34 * e ** 1.6 + 0.12 * r()) * (e < 0.3 ? 0.66 : 1), k: (0.5 + 0.5 * r()) * (e < 0.3 ? 0.75 : 1), v: (r() * 3) | 0, j: r() * TAU, o: r(), a: side(u * 0.93), g: Array.from({ length: 5 }, () => [r() - 0.5, 0.4 + r() * 0.7]) }; }).sort((p, q) => p.o - q.o);
    const by = cy + R * (wide ? 1.06 : 1.12), motes = makeAir(150 * d, ['gold', 'cream', 'rose', 'white'], 410), stars = starField(E, d, 411, 0.35);
    return baked((t, a) => {
      const { ctx } = E, up = ease(t / 8.5), sy = hy + sr * 0.75 - up * R * 0.56;
      stars(t, a * (1 - 0.7 * up)); ctx.globalCompositeOperation = 'source-over';
      stamp(E, sky[0], cx, hy - skyH / 2, a * (0.42 + 0.58 * up)); ctx.globalCompositeOperation = 'lighter'; stamp(E, sky[1], cx, hy - skyH / 2, a * (0.5 + 0.42 * up) * (0.88 + 0.12 * sin(t * 0.6)));
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, E.W, hy); ctx.clip(); ctx.globalCompositeOperation = 'lighter'; stamp(E, rays, cx, sy, a * ease((up - 0.2) * 1.5) * 0.9, t * 0.018); ctx.globalCompositeOperation = 'source-over'; stamp(E, sun, cx, sy, a); ctx.restore();
      hills.forEach((s, i) => { ctx.globalCompositeOperation = 'source-over'; stamp(E, s, cx, hy - R * 0.3, a); ctx.globalCompositeOperation = 'lighter'; stamp(E, mist[i], cx + sin(t * 0.13 + i * 2) * R * 0.3 + (i - 1) * R * 0.7, hy - R * (0.16 - i * 0.055), a * (0.95 - 0.3 * up), 0, wide ? 1.3 : 0.8, 1); });
      ctx.globalCompositeOperation = 'source-over'; stamp(E, water, cx, hy + R * 0.41, a); shine(t, a * 0.8, cx, hy); path(t, a * (0.35 + 0.65 * up), cx, hy);
      ctx.globalCompositeOperation = 'lighter'; dot(E, 'gold', cx, sy, R * 1.5, a * 0.16 * up); stamp(E, mist[1], cx - t * R * 0.03, hy + R * 0.03, a * 0.8, 0, wide ? 1.7 : 0.85, 0.8);
      for (const q of stalks) {
        const w = sin(t * 0.7 - q.x / R * 0.9 + q.j * 0.12) * 0.055, X = (u) => q.x + (w + 0.03 * sin(q.j)) * u * u * q.h * 1.6, Y = (u) => by - u * q.h; ctx.globalCompositeOperation = 'lighter';
        for (let i = 0, m = Math.round(q.h / 2.4); i < m; i++) { const u = i / m; dot(E, i % 3 ? 'green' : 'teal', X(u), Y(u), 1.45 * E.k, a * q.a * (0.35 + 0.6 * u)); }
        for (const [gx, gl] of q.g) for (let i = 0; i < 16; i++) { const u = i / 16; dot(E, i % 2 ? 'green' : 'teal', q.x + gx * R * 0.16 + (gx * 0.6 + w * 2) * u * u * q.h * gl, by - u * q.h * gl * 0.8, (1.2 - 0.7 * u) * E.k, a * q.a * 0.75 * (0.35 + u)); }
        const dw = 0.5 + 0.5 * sin(t * 0.9 + q.j); dot(E, 'white', q.x + q.g[0][0] * R * 0.2, by - q.h * 0.55, 2.6 * E.k, a * q.a * (0.35 + 0.5 * dw)); // 葉の露
        ctx.globalCompositeOperation = 'source-over'; stamp(E, bloom[q.v], X(1), Y(1), a * q.a, w * 2 + sin(q.j) * 0.3, q.k * (0.82 + 0.18 * up), q.k * 0.72 * (0.82 + 0.18 * up));
      }
      drawAir(E, motes, t, a * (0.5 + 0.6 * up), -0.016);
    });
  },
  latenight: (E, d) => {
    // 夜22時〜朝4時：星の見える窓辺。眠っている猫と、湯気の立つ飲みもの、小さなランプ。急がなくていい夜
    const { cx, cy, R, wide } = stage(E);
    if (!E.calm) E.T = 10.5;
    const r = rng(2204), w = R * (wide ? 1.12 : 0.84), y0 = cy - R * 1.0, y1 = cy + R * 0.56, hh = y1 - y0, S = R * (wide ? 1 : 0.86);
    const arch = (k) => { const p = new Path2D(), a = w * k, t = y0 - cy - (k - 1) * w * 0.9, b = y1 - cy; p.moveTo(-a, b); p.lineTo(-a, t + a * 0.62); p.bezierCurveTo(-a, t + a * 0.08, -a * 0.5, t, 0, t); p.bezierCurveTo(a * 0.5, t, a, t + a * 0.08, a, t + a * 0.62); p.lineTo(a, b); p.closePath(); return p; };
    const mx = w * 0.38, my = -R * 0.54, mr = R * 0.16;
    const view = bake(E, w * 2.2, R * 2.3, (B) => { // 窓の外
      const c = B.ctx, p = arch(1), g = c.createLinearGradient(0, -R, 0, R * 0.56); for (const [o, k] of [[0, '#070b28'], [0.5, '#152350'], [0.82, '#2f4880'], [1, '#54598e']]) g.addColorStop(o, k);
      c.save(); c.fillStyle = g; c.fill(p); B.all((x) => x.clip(p)); c.clip(p); c.globalCompositeOperation = 'lighter';
      for (let n = 0; n < 7000 * d; n++) { const u = r(), q = (r() + r() + r() - 1.5) * 0.36, x = lerp(-w * 1.1, w * 1.1, u) + q * w * 0.4, y = lerp(R * 0.3, -R * 1.05, u) + q * R; dot(B, ['violet', 'sky', 'pink', 'white'][(r() * 4) | 0], x, y, 0.5 + r() ** 8 * 1.6, 0.1 + 0.42 * r() * r()); } // 天の川
      for (let n = 0; n < 1500 * d; n++) { const z = r(); dot(B, ['white', 'sky', 'cream'][n % 3], (r() * 2 - 1) * w, lerp(-R, R * 0.4, r()), 0.55 + z ** 12 * 2.6, 0.25 + 0.65 * z * z); }
      for (let n = 0; n < 6000 * d; n++) dot(B, z4(r()), (r() * 2 - 1) * w, lerp(-R, R * 0.56, r()), 0.7, 0.13 * r() + 0.04);
      dot(B, 'cream', mx, my, mr * 4.6, 0.5); dot(B, 'white', mx, my, mr * 2.2, 0.5);
      const m = new Path2D(); m.arc(mx, my, mr, 0, TAU); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.fillStyle = '#cfc6a8'; c.fill(m); grain(B, m, [mx - mr, my - mr, mx + mr, my + mr], 3 * d, (x, y, z) => { const u = (x - mx) / mr, v = (y - my) / mr, k = sin(u * 4.1 + 1) * sin(v * 3.7 - 0.6) > 0.32 ? 0.5 : 1; return [z < 0.7 ? 'cream' : 'white', 0.4, (0.34 + 0.4 * z) * k]; }, 0.1);
      for (const [b, am, sd, bg, cs] of [[0.3, 0.11, 0.8, '#1f2f5c', ['ink', 'violet']], [0.42, 0.07, 3.3, '#121c40', ['ink', 'blue']]]) { const p2 = new Path2D(), top = (x) => R * b - R * am * (sin(x / R * 2.4 + sd) * 0.6 + sin(x / R * 5.3 + sd * 3) * 0.3); p2.moveTo(-w * 1.1, R); for (let i = 0; i <= 90; i++) { const x = lerp(-w * 1.1, w * 1.1, i / 90); p2.lineTo(x, top(x)); } p2.lineTo(w * 1.1, R); p2.closePath(); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.fillStyle = bg; c.fill(p2); grain(B, p2, [-w, R * (b - am), w, R * 0.6], 1.2 * d, (x, y, z) => [cs[z < 0.6 ? 0 : 1], 0.4, 0.08 + 0.16 * z + 0.4 * clamp(1 - (y - top(x)) / (R * 0.03))], 0.2); c.globalCompositeOperation = 'lighter'; for (let n = 0; n < 34; n++) { const x = (r() * 2 - 1) * w, y = top(x) + R * (0.02 + 0.07 * r()); dot(B, 'gold', x, y, 4 * E.k, 0.3); dot(B, 'cream', x, y, 1.6 * E.k, 0.9); } } // 遠くの町にも、起きている灯り
      c.restore();
    });
    const frame = bake(E, w * 2.7, R * 2.5, (B) => {
      const c = B.ctx, p = arch(1.09), a1 = w, t1 = y0 - cy, b1 = y1 - cy; p.moveTo(-a1, b1); p.lineTo(a1, b1); p.lineTo(a1, t1 + a1 * 0.62); p.bezierCurveTo(a1, t1 + a1 * 0.08, a1 * 0.5, t1, 0, t1); p.bezierCurveTo(-a1 * 0.5, t1, -a1, t1 + a1 * 0.08, -a1, t1 + a1 * 0.62); p.closePath(); /* 内がわは逆まわり：窓の穴 */ const wood = (x, y, z) => [z < 0.45 ? 'brown' : z < 0.8 ? 'amber' : 'gold', 0.4, 0.14 + 0.36 * z * (0.6 + 0.4 * sin(y / R * 60 + sin(x / R * 30))) + 0.1 * clamp(-x / w)];
      c.fillStyle = '#4e2f22'; c.fill(p); grain(B, p, [-w * 1.12, -R * 1.14, w * 1.12, R * 0.58], 3 * d, wood, 0.1);
      for (const [x, y, a, b] of [[0, (-R * 1 + R * 0.56) / 2, w * 0.022, R * 0.78], [0, -R * 0.2, w, w * 0.02]]) { const k = new Path2D(); k.rect(x - a, y - b, a * 2, b * 2); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.fillStyle = '#4e2f22'; c.fill(k); grain(B, k, [x - a, y - b, x + a, y + b], 3 * d, wood, 0.15); }
    });
    const drape = [-1, 1].map((s) => bake(E, w * 1.2, R * 1.76, (B) => { // 薄いカーテン。ひだに月の光
      const c = B.ctx, p = new Path2D(), a = w * 0.36, t = -R * 0.84, b = R * 0.84; p.moveTo(-s * a, t); p.lineTo(s * a * 0.55, t); p.bezierCurveTo(s * a * 0.2, t + R * 0.7, -s * a * 0.35, t + R * 1.05, -s * a * 0.62, b); p.lineTo(-s * a * 1.12, b); p.closePath();
      c.globalAlpha = 0.82; c.fillStyle = '#3a3566'; c.fill(p); c.globalAlpha = 1; grain(B, p, [-a * 1.15, t, a * 1.15, b], 1.5 * d, (x, y, z) => { const v = (y - t) / (b - t), f = sin((x + s * v * v * a * 0.9) / a * (15 + 9 * v)); return [z < 0.5 ? 'violet' : z < 0.8 ? 'blue' : 'cream', 0.4, (0.1 + 0.34 * z) * (0.35 + 0.65 * clamp(0.5 + 0.5 * f)) + 0.24 * clamp(f - 0.75) * 3]; }, 0.35);
    }));
    const sill = bake(E, w * 2.9, R * 0.22, (B) => { const p = shape('M-1 -.5L1 -.5L1.04 -.1L.98 .5L-.98 .5L-1.04 -.1Z', 1), k = new Path2D(); k.addPath(p, { a: w * 1.3, d: R * 0.1 }); B.ctx.fillStyle = '#6a4128'; B.ctx.fill(k); grain(B, k, [-w * 1.36, -R * 0.05, w * 1.36, R * 0.05], 3 * d, (x, y, z) => [z < 0.4 ? 'brown' : z < 0.75 ? 'amber' : 'gold', 0.4, 0.16 + 0.34 * z + 0.36 * clamp(1 - (y + R * 0.05) / (R * 0.016)) + 0.14 * clamp(1 - abs(x - w * 0.62) / (w * 0.6))], 0.2); });
    const cat = bake(E, S * 1.3, S * 0.7, (B) => { // まるくなって眠る猫
      const c = B.ctx, fur = (lx, ly) => (x, y, z) => { const st = sin((x * 0.9 + y * 0.35) / S * 62 + sin(y / S * 26) * 1.1) > 0.45, l = clamp(0.62 - (x - lx) / S * 0.5 - (y - ly) / S * 1.7); return [st ? (z < 0.6 ? 'amber' : 'brown') : z < 0.5 ? 'gold' : z < 0.8 ? 'orange' : 'cream', 0.4, (0.12 + 0.46 * z) * (0.45 + 0.75 * l) * (st ? 0.42 : 1)]; };
      const part = (path, bg, box, look, dm = 0.16) => { const p = shape(path, S); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.fillStyle = bg; c.fill(p); grain(B, p, box.map((v) => v * S), 3 * d, look, dm); return p; };
      part('M-.5 .2C-.56 -.04 -.34 -.24 -.02 -.25C.3 -.26 .53 -.08 .52 .1C.51 .2 .42 .22 .3 .22L-.4 .22C-.46 .22 -.49 .22 -.5 .2Z', '#a86a34', [-0.56, -0.26, 0.54, 0.23], fur(0, -0.05));
      part('M.5 .06C.6 .2 .4 .27 .1 .25C-.06 .24 -.16 .23 -.16 .18C-.16 .13 -.04 .15 .1 .16C.3 .17 .42 .14 .42 .02Z', '#b87a3e', [-0.17, 0, 0.56, 0.27], fur(0.2, 0.12)); // しっぽ
      for (const s of ['M-.5 -.02L-.52 -.2L-.37 -.11Z', 'M-.25 -.12L-.17 -.24L-.13 -.06Z']) part(s, '#8a5228', [-0.53, -0.25, -0.12, 0], (x, y, z) => [z < 0.5 ? 'rose' : 'gold', 0.4, 0.2 + 0.4 * z]);
      { const h0 = shape('M-.57 .06C-.58 -.1 -.46 -.17 -.33 -.17C-.19 -.17 -.07 -.09 -.07 .05C-.07 .16 -.2 .22 -.32 .22C-.45 .22 -.57 .17 -.57 .06Z', S); B.all((x) => { x.globalCompositeOperation = 'source-atop'; x.globalAlpha = 0.5; x.fillStyle = '#3a200c'; x.fill(h0); }); }
      part('M-.55 .06C-.56 -.08 -.45 -.15 -.33 -.15C-.2 -.15 -.09 -.08 -.09 .05C-.09 .16 -.2 .22 -.32 .22C-.45 .22 -.55 .17 -.55 .06Z', '#bd8046', [-0.56, -0.16, -0.08, 0.23], fur(-0.32, 0));
      part('M-.42 .1C-.42 .05 -.37 .04 -.32 .055C-.27 .04 -.22 .05 -.22 .1C-.22 .17 -.27 .2 -.32 .2C-.37 .2 -.42 .17 -.42 .1Z', '#d8c0a0', [-0.43, 0.03, -0.21, 0.21], (x, y, z) => [z < 0.7 ? 'cream' : 'white', 0.4, 0.24 + 0.4 * z]);
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = 0.9; c.strokeStyle = '#43240f'; c.lineCap = 'round'; c.lineWidth = Math.max(1, S * 0.011); for (const x of [-0.435, -0.205]) { c.beginPath(); c.arc(x * S, S * 0.02, S * 0.042, 0.25, Math.PI - 0.25); c.stroke(); } c.lineWidth = Math.max(0.8, S * 0.007); c.beginPath(); c.moveTo(-0.32 * S, 0.1 * S); c.quadraticCurveTo(-0.33 * S, 0.14 * S, -0.365 * S, 0.132 * S); c.moveTo(-0.32 * S, 0.1 * S); c.quadraticCurveTo(-0.31 * S, 0.14 * S, -0.275 * S, 0.132 * S); c.stroke(); c.fillStyle = '#c86a6a'; c.beginPath(); c.ellipse(-0.32 * S, 0.092 * S, S * 0.016, S * 0.011, 0, 0, TAU); c.fill(); c.globalAlpha = 0.5; c.strokeStyle = '#fff2dc'; c.lineWidth = Math.max(0.6, S * 0.004); for (const s of [-1, 1]) for (const q of [-0.02, 0.012, 0.045]) { c.beginPath(); c.moveTo((-0.32 + s * 0.09) * S, (0.115 + q * 0.4) * S); c.lineTo((-0.32 + s * 0.25) * S, (0.1 + q) * S); c.stroke(); }
    });
    const mug = bake(E, S * 0.42, S * 0.36, (B) => { const c = B.ctx, ring = shape('M.1 -.07C.2 -.1 .22 .06 .09 .075L.09 .045C.17 .03 .16 -.05 .1 -.035Z', S), p = shape('M-.115 -.115L.115 -.115C.115 .02 .1 .125 .06 .13L-.06 .13C-.1 .125 -.115 .02 -.115 -.115Z', S); for (const [q, bx] of [[ring, [0.08, -0.1, 0.21, 0.08]], [p, [-0.12, -0.12, 0.12, 0.13]]]) { c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.fillStyle = '#2f6a78'; c.fill(q); grain(B, q, bx.map((v) => v * S), 3.4 * d, (x, y, z) => [y / S > -0.02 && y / S < 0.03 ? 'cream' : z < 0.6 ? 'teal' : 'sky', 0.4, (0.16 + 0.46 * z) * (0.5 + 0.6 * clamp(0.6 + x / S * 4))], 0.18); } const e = shape('M-.112 -.115A.112 .026 0 1 0 .112 -.115A.112 .026 0 1 0 -.112 -.115Z', S); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.fillStyle = '#7a4a2a'; c.fill(e); grain(B, e, [-0.112 * S, -0.142 * S, 0.112 * S, -0.088 * S], 3 * d, (x, y, z) => [z < 0.6 ? 'amber' : 'cream', 0.4, 0.2 + 0.4 * z], 0.2); });
    const lampS = S * 0.13, lamp = bake(E, S * 0.5, S * 0.62, (B) => { const c = B.ctx, wood = (x, y, z) => [z < 0.5 ? 'amber' : 'gold', 0.4, 0.2 + 0.4 * z]; dot(B, 'orange', 0, 0, S * 0.25, 0.7); dot(B, 'gold', 0, 0, S * 0.14, 0.8); for (const [f, bg, bx, lk] of [['M-.1 .13L.1 .13L.115 .17L-.115 .17Z', '#5a3a20', [-0.12, 0.13, 0.12, 0.17], wood], ['M-.09 -.13C-.08 -.2 .08 -.2 .09 -.13Z', '#5a3a20', [-0.1, -0.2, 0.1, -0.13], wood]]) { const p = shape(f, S); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.fillStyle = bg; c.fill(p); grain(B, p, bx.map((v) => v * S), 3 * d, lk, 0.15); } const p = shape('M-.085 -.13L.085 -.13C.12 -.02 .11 .08 .09 .13L-.09 .13C-.11 .08 -.12 -.02 -.085 -.13Z', S); c.globalAlpha = 0.42; c.fillStyle = '#ffcf86'; c.fill(p); c.globalCompositeOperation = 'lighter'; for (let n = 0; n < 1500 * d; n++) { const x = (r() * 2 - 1) * 0.115, y = lerp(-0.13, 0.13, r()); if (abs(x) > 0.085 + 0.03 * (1 - ((y - 0.02) / 0.15) ** 2)) continue; dot(B, n % 3 ? 'gold' : 'cream', x * S, y * S, 0.8 + r() * 0.8, 0.2 + 0.5 * r() * (abs(x) > 0.09 ? 1.6 : 0.8)); } c.globalAlpha = 0.8; c.strokeStyle = '#d8a45c'; c.lineWidth = Math.max(1, S * 0.008); c.beginPath(); c.arc(0, -0.2 * S, 0.06 * S, Math.PI, TAU); c.stroke(); });
    const fire = flame(E, lampS * 0.55, d), book = bake(E, S * 0.5, S * 0.16, (B) => { for (const [y, bg, c1, wd] of [[0.045, '#7a3044', 'rose', 0.2], [0, '#2c4c78', 'blue', 0.18]]) { const p = new Path2D(); p.rect(-wd * S, (y - 0.02) * S, wd * 2 * S, 0.042 * S); B.ctx.globalCompositeOperation = 'source-over'; B.ctx.globalAlpha = 1; B.ctx.fillStyle = bg; B.ctx.fill(p); grain(B, p, [-wd * S, (y - 0.02) * S, wd * S, (y + 0.022) * S], 3 * d, (x, yy, z) => [x > wd * S * 0.9 ? 'cream' : z < 0.8 ? c1 : 'cream', 0.4, 0.2 + 0.4 * z], 0.2); } });
    const steam = Array.from({ length: Math.round(170 * d) }, () => [r(), r() * 2 - 1, r() * TAU, r()]), stars = starField(E, d, 2205, 0.55), motes = makeAir(120 * d, ['gold', 'cream', 'amber', 'violet'], 2206), tw = Array.from({ length: 26 }, () => [(r() * 2 - 1) * w * 0.86, lerp(-R * 0.72, R * 0.12, r()), r() * TAU, 0.6 + r()]);
    const ty = y1 - R * 0.02, lx = cx + w * 0.64, gx = cx + w * (wide ? 0.24 : 0.3), kx = cx - w * 0.34;
    return baked((t, a) => {
      const { ctx } = E, br = 1 + 0.02 * sin(t * 1.15);
      stars(t, a * 0.8); ctx.globalCompositeOperation = 'lighter'; dot(E, 'violet', cx, cy - R * 0.2, R * 1.9, a * 0.13); dot(E, 'orange', lx, ty - S * 0.1, R * 1.3, a * (0.2 + 0.02 * sin(t * 0.9)));
      ctx.globalCompositeOperation = 'source-over'; stamp(E, view, cx, cy, a);
      ctx.globalCompositeOperation = 'lighter'; for (const [x, y, j, k] of tw) dot(E, 'white', cx + x, cy + y, (2 + 2.2 * k) * E.k, a * 0.75 * (0.5 + 0.5 * sin(t * 0.8 + j)) ** 2);
      const m = (t - 4.2) / 2.6; if (m > 0 && m < 1) for (let i = 0; i < 26; i++) { const u = ease(m) - i * 0.012; if (u > 0) dot(E, i ? 'sky' : 'white', cx + lerp(-w * 0.1, -w * 0.72, u), cy - R * lerp(0.74, 0.42, u), (2.6 - i * 0.07) * E.k, a * sin(m * Math.PI) * (1 - i / 26) * 0.8); } // ゆっくり流れる星をひとつ
      ctx.globalCompositeOperation = 'source-over'; stamp(E, frame, cx, cy, a);
      drape.forEach((s, i) => { const q = i ? 1 : -1; ctx.globalCompositeOperation = 'source-over'; stamp(E, s, cx + q * w * 1.04, y1 - R * 1.68, a, q * 0.012 * sin(t * 0.5 + i), 1 + 0.03 * sin(t * 0.42 + i * 1.4), 1, 0, -R * 0.84); }); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 150; i++) dot(E, i % 3 ? 'amber' : 'gold', cx + lerp(-w * 1.5, w * 1.5, i / 149), y1 - R * 1.69 + (i % 3 - 1) * 1.1, 1.5 * E.k, a * 0.8 * ease((1 - abs(i / 75 - 1)) * 9 + 0.3));
      ctx.globalCompositeOperation = 'source-over'; stamp(E, sill, cx, y1 + R * 0.03, a);
      stamp(E, book, gx + S * 0.02, ty - S * 0.045, a); stamp(E, mug, gx, ty - S * 0.2, a); stamp(E, cat, kx, ty - S * 0.2 + S * 0.22, a, 0, 1, br, 0, S * 0.22);
      stamp(E, lamp, lx, ty - S * 0.16, a); ctx.globalCompositeOperation = 'lighter'; stamp(E, fire, lx, ty - S * 0.12, a * (0.92 + 0.08 * sin(t * 1.7)), sin(t * 1.3) * 0.04); dot(E, 'gold', lx, ty - S * 0.15, S * 0.62, a * (0.3 + 0.03 * sin(t * 1.1))); dot(E, 'orange', kx + S * 0.2, ty - S * 0.1, S * 0.6, a * 0.08);
      for (const [p, x, j, z] of steam) { const v = (p + t * 0.085) % 1; dot(E, z < 0.7 ? 'white' : 'cream', gx + (x * 0.07 * (1 - v * 0.4) + sin(v * 6 + t * 0.6 + j * 0.2) * 0.035 * (0.4 + v)) * S, ty - S * (0.33 + v * 0.46), (1 + 2.4 * v) * E.k, a * 0.34 * sin(v * Math.PI) * (0.4 + 0.6 * z)); }
      drawAir(E, motes, t, a * 0.75, -0.01);
    });
  },
  boats: (E, d) => {
    // 星をうつす水の上を、紙の小舟が進む
    const { cx, cy, R, wide } = stage(E);
    const S = R * 0.42;
    const stars = starField(E, d, 1120, 0.8);
    const boat = [['white', 'sky', '#7f8fb4', '#4a5a86'], ['rose', 'pink', '#a8506a', '#6c2c48'], ['gold', 'cream', '#a87c34', '#6a481c'], ['teal', 'sky', '#2f8a8c', '#17505c'], ['violet', 'pink', '#6d5cae', '#3c3070']].map(([c1, c2, b1, b2]) => bake(E, S * 2.3, S * 2, (B) => {
      const c = B.ctx;
      for (const [f, bg, lum] of [['M0 -.82L.42 .1L0 .22Z', b2, 0.6], ['M0 -.82L-.42 .1L0 .22Z', b1, 1], ['M-1 -.06L0 .16L1 -.06L.6 .56L-.6 .56Z', b1, 0.95], ['M0 .16L1 -.06L.6 .56L0 .56Z', b2, 0.62]]) { // 折り紙の面：光の当たる側と、影の側
        const p = shape(f, S);
        c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.fillStyle = bg; c.fill(p);
        grain(B, p, [-S, -S * 0.85, S, S * 0.6], 1 * d, (x, y, z) => [z < 0.6 ? c1 : c2, 0.36 + z * 0.36, (0.1 + 0.36 * z + 0.16 * clamp(-y / S + 0.3)) * lum]);
        c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.6; c.strokeStyle = 'rgba(255,246,228,.8)'; c.lineWidth = 0.8; c.stroke(p);
      }
    }));
    const half = wide ? 2.1 : 1.02;
    const hy = cy - R * (wide ? 0.26 : 0.3);
    const sea = glints(E, half * R, R * 1.1, 1121, ['sky', 'blue', 'white', 'gold'], 11000 * d, false);
    const lampS = R * 0.05;
    const place = (wide ? [[-1.62, -0.06, 3, 0.42], [1.56, -0.04, 4, 0.44], [-0.86, 0.1, 1, 0.64], [0.92, 0.14, 2, 0.68], [0, 0.3, 0, 1.06]] : [[-0.6, -0.2, 3, 0.42], [0.62, -0.15, 4, 0.44], [-0.54, 0.18, 1, 0.6], [0.58, 0.22, 2, 0.6], [0.0, 0.42, 0, 0.94]]).map(([x, y, i, k], n) => ({ x, y, i, k, j: n * 1.6 }));
    return baked((t, a) => {
      const { ctx } = E;
      stars(t, a);
      sea(t, a, cx, hy);
      for (const q of place) {
        const s = S * q.k;
        const x = cx + q.x * R + (t - 4) * R * 0.02 * q.k;
        const y = cy + q.y * R + sin(t * 0.7 + q.j) * s * 0.035;
        const an = sin(t * 0.6 + q.j) * 0.035;
        ctx.globalCompositeOperation = 'source-over';
        stamp(E, boat[q.i], x, y + s * 1.04, a * 0.2, -an, q.k, -q.k * 0.8); // 水にうつる姿
        ctx.globalCompositeOperation = 'lighter';
        dot(E, 'orange', x - s * 0.62, y - s * 0.1, s * 1.1, a * 0.22);
        ctx.globalCompositeOperation = 'source-over';
        stamp(E, boat[q.i], x, y, a, an, q.k);
        ctx.globalCompositeOperation = 'lighter';
        dot(E, 'orange', x - s * 0.62, y - s * 0.08, lampS * 2.2 * q.k, a * 0.75 * (0.95 + 0.05 * sin(t * 0.9 + q.j)));
        dot(E, 'cream', x - s * 0.62, y - s * 0.08, lampS * q.k, a);
        for (let n = 0; n < 40; n++) { const u = n / 40; dot(E, 'gold', x - s * 0.62 + sin(n * 2.4 + t * 0.5) * s * 0.1 * (1 + u), y + s * (0.6 + u * 0.6), 0.7 * E.k, a * 0.34 * (1 - u)); }
      }
    });
  },
  aurora: (E, d) => {
    // 雪の山なみの上に、光のカーテンがゆっくりゆれる
    const { cx, cy, R, wide } = stage(E);
    const X = R * (wide ? 2.1 : 1.02);
    const hy = cy + R * 0.42;
    const stars = starField(E, d, 1211, 0.8);
    const strip = [['140,255,200', '80,220,190', '110,110,230'], ['120,240,220', '90,160,240', '190,120,230']].map(([c0, c1, c2]) => { // たての光の1本。裾が明るく、上へ向かって淡い紫になる
      const c = document.createElement('canvas'); c.width = 1; c.height = 256; const x = c.getContext('2d'), g = x.createLinearGradient(0, 256, 0, 0);
      for (const [o, q, s] of [[0, c0, 0], [0.05, c0, 0.5], [0.13, c0, 0.62], [0.4, c1, 0.28], [0.72, c2, 0.12], [1, c2, 0]]) g.addColorStop(o, `rgba(${q},${s})`);
      x.fillStyle = g; x.fillRect(0, 0, 1, 256); return c;
    });
    const range = bake(E, X * 2, R * 1.2, (B) => {
      const c = B.ctx, r = rng(1212);
      for (const [k, h, s, bg, lit] of [[0, 0.62, 5, '#111b34', 0.85], [1, 0.46, 7, '#0a1224', 1.05]]) {
        const pts = Array.from({ length: s * 2 + 1 }, (_, i) => [((i / (s * 2)) * 2 - 1) * X, -R * h * (i % 2 ? 0.62 + r() * 0.38 : 0.18 + r() * 0.2) + R * 0.28 * k * 0.4]);
        const f = (x) => { const u = clamp((x / X + 1) / 2, 0, 0.9999) * s * 2, i = u | 0; return lerp(pts[i][1], pts[i + 1][1], u - i) + (sin(x * 0.11) + sin(x * 0.047 + 2)) * R * 0.007; };
        const p = new Path2D(); p.moveTo(-X, R * 0.2); for (let x = -X; x <= X; x += 2) p.lineTo(x, f(x)); p.lineTo(X, R * 0.2); p.closePath();
        c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.fillStyle = bg; c.fill(p);
        grain(B, p, [-X, -R * 0.65, X, R * 0.2], 0.95 * d, (x, y, z) => { const dep = (y - f(x)) / R, face = f(x + 4) > f(x - 4) ? 0.45 : 1, snow = clamp(1.05 - dep * (4.4 + 1.8 * sin(x * 0.09 + y * 0.12) + 1.5 * sin(x * 0.21 - y * 0.07))); return [snow > 0.25 ? (z < 0.6 ? 'white' : 'sky') : z < 0.7 ? 'ink' : 'teal', 0.36 + z * 0.34, (0.06 + 0.1 * z + (0.16 + 0.44 * z) * snow * face) * lit * 1.25]; });
      }
      B.all((c) => { c.globalCompositeOperation = 'destination-in'; const g = c.createLinearGradient(-X, 0, X, 0); for (const [o, q] of [[0, 0], [0.16, 1], [0.84, 1], [1, 0]]) g.addColorStop(o, `rgba(0,0,0,${q})`); c.fillStyle = g; c.fillRect(-X - 2, -R, X * 2 + 4, R * 2); const g2 = c.createLinearGradient(0, -R * 0.06, 0, R * 0.2); g2.addColorStop(0, '#000'); g2.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g2; c.fillRect(-X - 2, -R, X * 2 + 4, R * 2); });
    });
    const r = rng(1213);
    const spark = Array.from({ length: (4400 * d) | 0 }, () => ({ u: r() * 2 - 1, v: r() ** 1.7, c: (r() * 3) | 0, z: r() ** 2, j: r() * TAU }));
    const sea = glints(E, X, R * 0.34, 1214, ['teal', 'green', 'sky'], 5200 * d, false);
    const wave = (i, u, t) => 0.16 * sin(u * 2.6 + t * 0.16 + i * 2.2) + 0.075 * sin(u * 6.1 - t * 0.23 + i);
    const power = (i, u, t) => clamp(0.56 + 0.26 * sin(u * 8.2 + t * 0.32 + i * 1.3) + 0.18 * sin(u * 19 - t * 0.27 + i * 3)) * clamp(1 - u * u) ** 1.2;
    const tall = (i, u, t) => R * (0.86 - i * 0.14 + 0.16 * sin(u * 4.3 + t * 0.2 + i));
    const foot = (i, u, t) => cy + R * (0.12 - i * 0.2 + wave(i, u, t));
    // 光のカーテンは、小さな下絵に描いてから広げる（ぼけて見えるものなので粗くてよく、大きな画面でも軽い）
    const cell = 2.5;
    const low = document.createElement('canvas');
    low.width = Math.ceil((X * 2) / cell);
    low.height = Math.ceil((R * 1.9) / cell);
    const lx = low.getContext('2d');
    const y0 = cy - R * 1.35;
    return baked((t, a) => {
      const { ctx } = E;
      stars(t, a);
      ctx.globalCompositeOperation = 'lighter';
      lx.globalCompositeOperation = 'source-over';
      lx.globalAlpha = 1;
      lx.clearRect(0, 0, low.width, low.height);
      lx.globalCompositeOperation = 'lighter';
      for (const i of [2, 1, 0]) for (let n = 0; n < low.width; n++) {
        const u = ((n + 0.5) / low.width) * 2 - 1;
        const k = power(i, u, t);
        if (k < 0.01) continue;
        const h = tall(i, u, t);
        lx.globalAlpha = k * (0.82 - i * 0.16);
        lx.drawImage(strip[i % 2], n, (foot(i, u, t) - h - y0) / cell, 1, (h * 1.05) / cell);
      }
      ctx.globalAlpha = clamp(a) * 0.62;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(low, cx - X, y0, X * 2, low.height * cell);
      for (const q of spark) { const k = power(q.c, q.u, t); if (k > 0.02) dot(E, q.v < 0.28 ? 'green' : q.v < 0.55 ? 'teal' : 'violet', cx + q.u * X, foot(q.c, q.u, t) - (q.v * 0.92 - 0.02) * tall(q.c, q.u, t), (0.8 + q.z * 1.5) * E.k, a * k * (0.34 + 0.6 * q.z) * (1 - q.v * 0.72) * (0.8 + 0.2 * sin(t * 1.1 + q.j))); }
      ctx.globalCompositeOperation = 'source-over';
      stamp(E, range, cx, hy + R * 0.1, a);
      sea(t, a * 0.9, cx, hy + R * 0.28);
    });
  },
};
// ---- 細かい粒の絵を先に作って動かすための道具 ----
// 絵の置き場所：画面の中ほど。下の文と重ならない広さにおさめる（cx・cy は中心、R は上下の半分の高さ）
function stage(E) {
  const wide = E.W > E.H * 1.15;
  return { wide, cx: E.W / 2, cy: E.H * (wide ? 0.445 : 0.42), R: wide ? Math.min(E.H * 0.3, E.W * 0.21) : Math.min(E.W * 0.46, E.H * 0.235) };
}
const baked = (f) => { f.low = true; return f; }; // 動かすのは作っておいた絵だけなので軽い。文は下のほうへ置く
// 絵を1枚作る。中心が原点で、画面の細かさに合わせた大きさで描く
function bake(E, w, h, paint, flat) { // flat：たくさん並べる絵は、またたきを省いて1枚にまとめる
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
const twinkle = (s, i, t) => 0.72 + 0.28 * sin(t * 1.25 + s.j + i * 2.6);
// 作っておいた絵を置く。ax・ay は、回すときの軸（絵の中心からの位置）
function stamp(E, s, x, y, a, rot = 0, kx = 1, ky = kx, ax = 0, ay = 0) {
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
const shape = (path, k) => { const p = new Path2D(); p.addPath(new Path2D(path), { a: k, d: k }); return p; };
// 形を、光の粒の集まりとして描く。塗った面は暗く沈めて地の色だけ残し、大きさも明るさもちがう粒を散らす。
// box は形を囲む四角、many は粒の多さ、look は場所ごとの色・（使わない値）・明るさ
function grain(B, path, [x0, y0, x1, y1], many, look, dim = 0.56) {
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
function flame(E, s, d) {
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
function starField(E, d, seed, k) {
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
function glints(E, half, h, seed, cols, n, path) {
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
const bellGlow = ['blue', 'violet', 'teal'];
const z4 = (z) => (z < 0.4 ? 'blue' : z < 0.7 ? 'violet' : z < 0.9 ? 'sky' : 'white');
// 水に浮かぶ、花の形の灯り。中央の大きな花を、小さな花がかこむ
function lotusPond(E, d, { moon, c: cols, bg, float, seed }) {
  const { cx, cy, R, wide } = stage(E);
  const S = R * 0.46;
  const flower = bake(E, S * 2.7, S * 1.9, (B) => {
    const c = B.ctx;
    c.translate(0, S * 0.42);
    for (const [n, len, w, spread, lum] of [[9, 1.16, 0.24, 1.42, 0.62], [7, 1.02, 0.25, 1.05, 0.8], [5, 0.86, 0.25, 0.66, 1], [3, 0.7, 0.23, 0.32, 1.15]]) for (const m of Array.from({ length: n }, (_, i) => i - (n - 1) / 2).sort((p, q) => abs(q) - abs(p))) {
      c.save();
      c.rotate((m / ((n - 1) / 2)) * spread);
      const p = shape(`M0 .06C${w} ${-len * 0.2} ${w * 1.05} ${-len * 0.68} 0 ${-len}C${-w * 1.05} ${-len * 0.68} ${-w} ${-len * 0.2} 0 .06Z`, S);
      const g = c.createLinearGradient(0, 0, 0, -S * len);
      g.addColorStop(0, bg[1]); g.addColorStop(0.5, bg[0]); g.addColorStop(1, tone([cols[0]], 1.5 + lum));
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = 0.96; c.fillStyle = g; c.fill(p);
      grain(B, p, [-S * w, -S * len, S * w, S * 0.06], 1 * d, (x, y, z) => { const u = -y / S / len, e = abs(x) / S / (w * 0.8 * sin(Math.PI * clamp(u * 0.86 + 0.1)) + 0.01), vein = clamp(1 - abs(((e * 3.2) % 1) - 0.5) * 7); return [u < 0.3 && z > u * 2 ? 'gold' : z < 0.55 ? cols[0] : z < 0.85 ? cols[1] : cols[2], 0.34 + z * 0.36, (0.12 + 0.24 * z + 0.12 * vein + 0.4 * clamp(e - 0.6) + 0.3 * clamp(u - 0.75) * 3) * lum]; });
      c.restore();
    }
    c.globalCompositeOperation = 'lighter';
    const r = rng(seed);
    for (let n = 0; n < 500; n++) { const an = r() * TAU, q = sqrt(r()); dot(B, 'gold', cos(an) * q * S * 0.2, -S * 0.3 + sin(an) * q * S * 0.12, 0.5, 0.4); }
  });
  const M = R * 0.24;
  const disc = moon && bake(E, M * 2.1, M * 2.1, (B) => {
    const p = new Path2D(); p.arc(0, 0, M, 0, TAU);
    B.ctx.fillStyle = '#d9cda8'; B.ctx.fill(p);
    const r = rng(seed + 5), sea = Array.from({ length: 9 }, () => [r() * 1.4 - 0.7, r() * 1.4 - 0.7, 0.12 + r() * 0.22]);
    grain(B, p, [-M, -M, M, M], 1.1 * d, (x, y, z) => { let s = 0; for (const [u, v, w] of sea) s += clamp(1.2 - hypot(x / M - u, y / M - v) / w) * 0.22; return [z < 0.6 ? 'cream' : 'white', 0.36 + z * 0.34, clamp(0.26 + 0.26 * z - s)]; });
  });
  const half = wide ? 2.1 : 1.02;
  const hy = cy - R * 0.06;
  const sea = glints(E, half * R, R * 1.05, seed + 1, moon ? ['blue', 'sky', 'cream'] : ['teal', 'sky', 'blue'], 11000 * d, false);
  const way = moon && glints(E, R * 0.7, R * 0.95, seed + 2, ['cream', 'white'], 5000 * d, true);
  const place = (wide ? [[-1.7, 0.08, 0.34], [1.72, 0.1, 0.34], [-0.62, 0.06, 0.38], [0.66, 0.08, 0.38], [-1.14, 0.42, 0.62], [1.16, 0.44, 0.62], [0, 0.44, 1]] : [[-0.6, 0.02, 0.36], [0.62, 0.04, 0.36], [-0.62, 0.58, 0.5], [0.64, 0.6, 0.5], [0, 0.34, 0.92]]).map(([x, y, k], i) => ({ x, y: moon ? y + 0.06 : y - 0.12, k, j: i * 1.7 }));
  const stars = starField(E, d, seed + 3, moon ? 0.8 : 0.55);
  const air = makeAir(170 * d, float, seed + 4);
  return baked((t, a) => {
    const { ctx } = E;
    stars(t, a);
    if (moon) { ctx.globalCompositeOperation = 'lighter'; dot(E, 'cream', cx, cy - R * 0.66, M * 3.4, a * 0.22); ctx.globalCompositeOperation = 'source-over'; stamp(E, disc, cx, cy - R * 0.66, a); }
    sea(t, a, cx, hy);
    if (way) way(t, a, cx, hy);
    for (const q of place) {
      const s = S * q.k;
      const x = cx + q.x * R + sin(t * 0.28 + q.j) * R * 0.03;
      const y = cy + q.y * R + sin(t * 0.7 + q.j) * s * 0.03;
      const breath = 0.94 + 0.06 * sin(t * 0.75 + q.j);
      for (let m = 0; m < 2; m++) { // 水の輪が、ゆっくり広がって消える
        const u = (t / 5.2 + m / 2 + q.j) % 1;
        ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a * 0.26 * (1 - u) * ease(u * 5); ctx.strokeStyle = moon ? 'rgb(255,226,214)' : 'rgb(170,240,226)'; ctx.lineWidth = 0.9;
        ctx.beginPath(); ctx.ellipse(x, y + s * 0.42, s * (0.9 + u * 1.1), s * (0.9 + u * 1.1) * 0.24, 0, 0, TAU); ctx.stroke();
      }
      ctx.globalCompositeOperation = 'source-over';
      stamp(E, flower, x, y + s * 0.92, a * 0.16, 0, q.k, -q.k * 0.6);
      ctx.globalCompositeOperation = 'lighter';
      dot(E, 'orange', x, y, s * 2, a * 0.2 * breath);
      ctx.globalCompositeOperation = 'source-over';
      stamp(E, flower, x, y, a, sin(t * 0.5 + q.j) * 0.02, q.k);
      ctx.globalCompositeOperation = 'lighter';
      dot(E, 'gold', x, y + s * 0.02, s * 0.52, a * 0.5 * breath);
      dot(E, 'cream', x, y + s * 0.02, s * 0.22, a * 0.8 * breath);
    }
    drawAir(E, air, t, a * 0.9, -0.012);
  });
}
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
  for (const w of (TEXT[id][mode] || TEXT[id].ja).match(mode === 'en' ? /.+/g : /[^。、]+[。、]?/g)) { const b = document.createElement('bdi'); b.textContent = w; tx.append(b); } // 読点・句点の所でだけ、行を変える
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
  if (scene.low) tx.classList.add('season-low');
  if (scene.clear) tx.classList.add('season-clear');
  let slow = 0;
  let count = 0;
  let t0 = null;
  let last = 0;
  let t = 0;
  let step = 1 / 60;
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
    // 1こまの間隔のばらつきをならし、動きをなめらかにする。重い端末でも、急に飛ばず、長引きもしない
    const dt = Math.min(0.12, (now - last) / 1000);
    step = abs(dt - step) > 0.03 ? dt : lerp(step, dt, 0.18);
    t += now > t0 ? step : 0;
    // はじめのうちに遅いと分かった端末では、粒を減らして作り直す（まだうっすらとしか見えていない）
    if (count >= 0 && now > t0 && !scene.low) {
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
      E.now = calm ? 2 : t;
      scene(calm ? 4 * 0.5 : t, a);
    } catch {
      return finish(); // 描けない端末で、暗い幕だけが残らないように
    }
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  return { leave };
}
