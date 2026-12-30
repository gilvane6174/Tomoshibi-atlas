// 吉岡美術館 静寂の棟 S-02 雪の保管部屋
// 雪の夜の、暗い山小屋の部屋。明かりは暖炉・ろうそく・ランタンだけ。暖炉は少し左、右に霜のついた大きな窓、暖炉を向いた毛皮の赤い椅子、床に開いた本。人物なし。雪と月あかりは窓の外だけ。
// ・床に散らばった色とりどりの本を、指で本棚へ運ぶ（立てる本・表紙を見せる本・壁に掛ける薄い本・すき間にだけ入る本・地球儀のとなりにだけ入る本）
// ・本棚がいっぱいになったら（または、いつでも大きく）本棚を揺らすと、本が元の場所の近くへ落ちる。うっかり揺れないよう、何度も左右に振ったときだけ
// ・かごの薪を暖炉へ運ぶと、火が大きくなる。放っておくと、やがて消える。薪がなくなったら、壁のスイッチでシャンデリアがともる
// 2D の canvas だけで描く。外部の読み込み・保存・通信はない。HTML 文字列の差し込みは使わない。音はこのフォルダの bgm.js（ボタンを押したときだけ）に、出来事を知らせるだけ
// 丸太の壁・梁・石積みの暖炉・窓の雪をしんしんと。本は背表紙・表紙・小口が見える描き方に。炎はゆっくりやわらかく。
//   本をしまう場所と、しまった瞬間は光の粒で示す。museum-paint の重ね描きは外した（本が読みにくくなるため）。
(function () {
  'use strict';
  const D = document, B = D.body, G = window;
  const EN = (D.documentElement.lang || '').toLowerCase().startsWith('en');
  const L = (ja, en) => (EN ? en : ja);
  const $ = (id) => D.getElementById(id);
  const cv = $('scene');
  if (!cv || !cv.getContext) return;
  const cx = cv.getContext('2d');
  if (!cx) return;
  const reduce = !!(G.matchMedia && G.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const TAU = Math.PI * 2;
  const R = (a, b) => a + (b - a) * Math.random();
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
  const emit = (t, v) => { try { G.dispatchEvent(new CustomEvent('mu-snow', { detail: { t, v: v || 0 } })); } catch (e) { /* 音は鳴らなくてよい */ } };
  function rng(seed) { let s = (seed * 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

  // =====================================================================
  // 配置（舞台の座標。横長と縦長で2通り）
  // =====================================================================
  let LY = null, W = 1, H = 1, dpr = 1, k = 1, ox = 0, oy = 0, quality = 'auto';
  function layout() {
    const port = W / H < 0.9;
    // 参考画像の雰囲気（暗い山小屋、暖炉・ろうそく・ランタンだけの橙の光、霜の窓の外は青白く明るい）に。
    // 構図は替える：石積みの暖炉を少し左に、右に大きな窓をひとつ、暖炉を向いた赤い椅子、床に開いた本。人物は描かない
    if (!port) {
      LY = { port, SW: 1600, SH: 1000, FY: 742, CY: 118, vp: { x: 760, y: 300 },
        win: { x: 1066, y: 168, w: 430, h: 460, cols: 2, rows: 3 }, moon: { x: 1360, y: 236, r: 40 },
        shelf: { x: 66, y: 292, s: 1 },
        fire: { x: 500, w: 400, top: -40, mantelY: 432, ox: 600, oy: 530, ow: 200, oh: 206 },
        basket: { x: 390, y: 682, w: 80, h: 62 }, sw: { x: 985, y: 470 }, chand: { x: 968, y: 206, s: 0.9 },
        chair: { x: 1150, y: 836, s: 1 }, read: { x: 698, y: 846, w: 150, h: 64 }, flLantern: { x: 1404, y: 902, s: 1.5 },
        area: { x0: 110, x1: 1010, y0: 800, y1: 968 } };
    } else {
      // 縦長：上に梁の天井、左に暖炉、右上に窓、その下に本棚。手前の床に、開いた本と散らばった本、右手前に赤い椅子
      LY = { port, SW: 1000, SH: 1920, FY: 1310, CY: 214, vp: { x: 470, y: 780 },
        win: { x: 540, y: 248, w: 400, h: 384, cols: 2, rows: 3 }, moon: { x: 850, y: 300, r: 34 },
        shelf: { x: 650, y: 860, s: 1 },
        fire: { x: 40, w: 400, top: -40, mantelY: 1000, ox: 140, oy: 1098, ow: 200, oh: 206 },
        basket: { x: 466, y: 1250, w: 80, h: 62 }, sw: { x: 548, y: 846 }, chand: { x: 372, y: 372, s: 1.06 },
        chair: { x: 768, y: 1668, s: 1.14 }, read: { x: 236, y: 1400, w: 176, h: 72 }, flLantern: { x: 948, y: 1808, s: 1.6 },
        area: { x0: 60, x1: 620, y0: 1420, y1: 1860 } };
    }
    k = Math.min(W / LY.SW, H / LY.SH); ox = (W - LY.SW * k) / 2; oy = (H - LY.SH * k) / 2;
    const w = LY.win, m = 14, pw = (w.w - m * (w.cols - 1)) / w.cols, ph = (w.h - m * (w.rows - 1)) / w.rows;
    LY.panes = [];
    for (let r = 0; r < w.rows; r++) for (let c = 0; c < w.cols; c++) LY.panes.push({ x: w.x + c * (pw + m), y: w.y + r * (ph + m), w: pw, h: ph });
    LY.sillTop = w.y + w.h + 8;
    // 床の開いた本（#bookBtn で言葉が読める）
    LY.readBook = LY.read;
    // 炉床に置いたランタン
    LY.hLantern = { x: LY.fire.x + 30, y: LY.FY + 8, s: LY.port ? 1.15 : 1.1 };
    // シャンデリアの灯
    const ch = LY.chand, s = ch.s; LY.bulbs = []; LY.crystals = [];
    for (let i = 0; i < 10; i++) { const a = i * TAU / 10 + 0.2; LY.bulbs.push({ x: ch.x + Math.cos(a) * 142 * s, y: ch.y + Math.sin(a) * 25 * s - 18 * s, front: Math.sin(a) > 0, t: 0 }); }
    for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + 0.5; LY.bulbs.push({ x: ch.x + Math.cos(a) * 74 * s, y: ch.y + Math.sin(a) * 13 * s - 84 * s, front: Math.sin(a) > 0, t: 1 }); }
    // 硝子のしずく：受け皿の下、輪のふち、まんなかの玉へ集まる房
    const dq = (x, y, r) => LY.crystals.push({ x, y, r, ph: x * 0.7 + y * 1.3 });
    for (const b of LY.bulbs) for (const q of [-1, 0, 1]) dq(b.x + q * 7 * s, b.y + (39 + (q ? 0 : 7)) * s, (q ? 3 : 4) * s);
    for (let i = 0; i < 26; i++) { const a = i * TAU / 26, z = i % 2; dq(ch.x + Math.cos(a) * 100 * s, ch.y + Math.sin(a) * 17 * s + (42 + z * 9) * s, (3.4 + z * 1.6) * s); }
    for (let r = 0; r < 4; r++) for (let i = 0; i < 12 - r * 2; i++) { const n = 12 - r * 2, a = i * TAU / n + r * 0.4, q = 66 - r * 17; dq(ch.x + Math.cos(a) * q * s, ch.y + Math.sin(a) * q * 0.17 * s + (54 + r * 13) * s, (3.4 + r * 0.4) * s); }
    dq(ch.x, ch.y + 112 * s, 8 * s);
    // ろうそく：炉棚の上に太さと高さの違う四本、窓台に硝子の器のろうそく二つ
    const fx = LY.fire, my = fx.mantelY - 22, st = LY.sillTop;
    LY.candles = [{ x: fx.x + 44, y: my, h: 50, r: 7 }, { x: fx.x + 70, y: my, h: 32, r: 6 }, { x: fx.x + fx.w - 76, y: my, h: 38, r: 6.5 }, { x: fx.x + fx.w - 48, y: my, h: 58, r: 7.5 },
      { x: w.x + (port ? 34 : w.w - 62), y: st, h: 18, r: 6, sill: true }, { x: w.x + (port ? 58 : w.w - 38), y: st, h: 12, r: 5, sill: true }];
    // 散らばった本を置かない所（椅子・開いた本・ランタン）
    const c0 = LY.chair, cs = c0.s, rb = LY.readBook, fl = LY.flLantern;
    LY.excl = [{ x: c0.x - 160 * cs, y: c0.y - 140 * cs, w: 320 * cs, h: 170 * cs }, { x: rb.x - 34, y: rb.y - 26, w: rb.w + 68, h: rb.h + 50 }, { x: fl.x - 46 * fl.s, y: fl.y - 50 * fl.s, w: 92 * fl.s, h: 70 * fl.s }];
    // 左下の「あかりをともす」のうしろにも、本を置かない
    const cp = window.matchMedia('(max-width: 1024px), (pointer: coarse)').matches, bt = H - (cp ? 62 : 128), bb = cp ? H : H - 84;
    LY.excl.push({ x: -ox / k, y: (bt - 14 - oy) / k, w: ((cp ? 14 : 20) + 156) / k, h: (bb - bt + 28) / k });
  }
  const inExcl = (x, y, px, py) => LY.excl.some((r) => x > r.x - (px || 0) && x < r.x + r.w + (px || 0) && y > r.y - (py || 0) && y < r.y + r.h + (py || 0));
  // 落ちる先が椅子や開いた本の上なら、その本のもとの場所へ
  function freeSpot(bk, tx, ty) { return inExcl(tx, ty, 40, 12) && bk.home ? [bk.home.x, bk.home.y] : [tx, ty]; }
  const toStage = (px, py) => [(px - ox) / k, (py - oy) / k];

  // =====================================================================
  // 本棚（棚の中の座標。幅 290・高さ 460）
  // =====================================================================
  const ROWS = [[24, 150], [166, 292], [308, 430]];
  const FIXED = [[18, 0, 16, 110, '#6b3a2e'], [46, 0, 18, 112, '#2e4a5c'], [64, 0, 15, 104, '#7a6a3a'], [110, 1, 17, 110, '#4a5d3a'], [127, 1, 14, 100, '#7d3b3b'], [152, 1, 19, 114, '#3b3f6b']];
  const SLOTS0 = [['g1', 'gap', 34, 0, 12, 100], ['u1', 'up', 84, 0, 22, 112], ['u2', 'up', 110, 0, 18, 96], ['gl', 'globe', 174, 0, 20, 100],
    ['f1', 'face', 24, 1, 78, 104], ['g2', 'gap', 141, 1, 11, 95], ['u3', 'up', 176, 1, 24, 118], ['u4', 'up', 204, 1, 20, 104],
    ['u5', 'up', 20, 2, 28, 112], ['f2', 'face', 136, 2, 84, 102], ['t1', 'thin', 40, -1, 70, 92], ['t2', 'thin', 172, -1, 70, 92]];
  // 本の色は、古い布張り・革装の落ち着いた色に（色とりどりのまま、あざやかすぎないように）。帯と題字は金
  const BOOKS0 = [['gap', 11, 98, '#b8863a', '#f0d79a'], ['gap', 10, 93, '#3f7c74', '#e6cf96'],
    ['up', 22, 112, '#a3402f', '#ecc97e'], ['up', 18, 96, '#2c5c80', '#e3c884'], ['up', 24, 118, '#45744a', '#e9cf8a'], ['up', 20, 104, '#74456e', '#ead09a'], ['up', 28, 112, '#b3653f', '#f2d9a2'],
    ['globe', 18, 96, '#1f4466', '#e3bd62'], ['face', 76, 102, '#94372f', '#efd49a'], ['face', 82, 100, '#33507f', '#ecd39c'],
    ['thin', 68, 90, '#c49a48', '#6e2f26'], ['thin', 66, 88, '#634f8a', '#ecd8a8']];
  const WALL_TOP = -162;
  let slots = [], books = [], fullShown = false;
  const BS = () => LY.shelf.s;
  function slotRect(s) {
    const sh = LY.shelf, b = BS();
    if (s.row < 0) return { x: sh.x + s.x * b, y: sh.y + WALL_TOP * b, w: s.w * b, h: s.h * b };
    const bot = ROWS[s.row][1];
    return { x: sh.x + s.x * b + SHK.dx, y: sh.y + (bot - s.h) * b, w: s.w * b, h: s.h * b };
  }
  // 本を入れたときの中心（下をそろえる。壁の本は上をそろえる）
  function slotPos(s, bk) {
    const r = slotRect(s), b = BS();
    if (s.row < 0) return [r.x + r.w / 2, r.y + bk.h * b / 2 + 4];
    return [r.x + bk.w * b / 2 + (s.kind === 'face' ? (r.w - bk.w * b) / 2 : 0), r.y + r.h - bk.h * b / 2];
  }
  const fits = (bk, s) => bk.kind === s.kind && bk.w <= s.w + 1 && bk.h <= s.h + 1 && s.w - bk.w <= (bk.kind === 'face' ? 6 : bk.kind === 'thin' ? 8 : 5);
  function homeBooks(all) {
    const a = LY.area, placed = [];
    for (const bk of books) {
      if (!all && bk.state !== 'floor') continue;
      let best = null;
      for (let tries = 0; tries < 80; tries++) {
        const x = R(a.x0, a.x1), y = R(a.y0, a.y1);
        if (inExcl(x, y, 56, 18) && tries < 79) continue;
        let d = 1e9; for (const p of placed) d = Math.min(d, Math.hypot(p[0] - x, (p[1] - y) * 1.6));
        if (!best || d > best[2]) best = [x, y, d];
        if (d > 95) break;
      }
      placed.push(best);
      bk.home = { x: best[0], y: best[1], rot: R(-0.9, 0.9) };
      if (all || bk.state === 'floor') { bk.x = bk.home.x; bk.y = bk.home.y; bk.rot = bk.home.rot; bk.state = 'floor'; bk.slot = null; }
    }
  }
  function seedBooks() {
    slots = SLOTS0.map(([id, kind, x, row, w, h]) => ({ id, kind, x, row, w, h, book: null }));
    books = BOOKS0.map(([kind, w, h, col, col2], i) => ({ i, kind, w, h, col, col2, state: 'floor', slot: null, x: 0, y: 0, rot: 0, vx: 0, vy: 0, vr: 0, swing: 0, home: null, anim: null }));
    homeBooks(true);
    fullShown = false;
  }

  // =====================================================================
  // 状態
  // =====================================================================
  let T = 0, last = 0, paused = false, speed = 1, dirty = true;
  const FIRE = { fuel: 2.6, lv: 0.9, ember: 0, flare: 0, out: false, logs: 6, sparks: [], wisps: [], wispT: 0, logAnim: null, crackT: 0, emitT: 0, toldOut: false, toldLogs: false };
  const CH = { on: false, lv: 0, sq: 0, open: 0, swell: 0, b: [], stars: [] };
  const SHK = { dx: 0, v: 0, grab: null };
  let HOLD = null; // { type: 'book'|'log'|'shelf', ... }
  const SNOW = [];
  function seedSnow() {
    // しんしんと降る雪。遠い・中くらい・近いの三つの奥行きで、どれもゆっくり
    SNOW.length = 0;
    for (let i = 0; i < 200; i++) {
      const z = i < 110 ? 0 : i < 170 ? 1 : 2;
      SNOW.push({ x: Math.random(), y: Math.random(), z, r: z === 0 ? R(0.6, 1.1) : z === 1 ? R(1.1, 1.9) : R(2.2, 3.6), sp: z === 0 ? R(0.010, 0.017) : z === 1 ? R(0.017, 0.028) : R(0.028, 0.042), ph: R(0, TAU), sw: R(0.004, 0.012) * (z + 1) * 0.6, a: z === 0 ? R(0.45, 0.7) : z === 1 ? R(0.7, 0.9) : R(0.55, 0.8) });
    }
  }
  function seedStars() { // 灯ったときに部屋いっぱいへひらく、光の星
    CH.stars.length = 0; const n = W < 700 ? 640 : 1200;
    for (let i = 0; i < n; i++) { const d = Math.sqrt(R(0.004, 1)), arm = i % 3; CH.stars.push({ d, a: arm * TAU / 3 + d * 3.4 + R(-0.75, 0.75), dl: R(0, 1.1), sp: R(0.4, 1.2) * (i % 9 ? 1 : 0.5), ph: R(0, TAU), s: R(0.6, 1.7), c: Math.floor(R(0, 6)), big: i % 7 === 0, stay: i % 3 === 0 }); }
  }

  // =====================================================================
  // 描き方の小道具
  // =====================================================================
  function rrect(c, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function star8(c, x, y, r, col, lw) {
    c.save(); c.strokeStyle = col; c.lineWidth = lw || 1.4; c.lineCap = 'round';
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4; c.beginPath(); c.moveTo(x - Math.cos(a) * r, y - Math.sin(a) * r); c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); c.stroke(); }
    c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + Math.PI / 8, q = r * 0.55; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.stroke();
    c.restore();
  }
  // 薪。char：0＝新しい薪、1＝炭になった薪、2＝燃えている薪（樹皮が黒く焦げ、割れ目に赤いおき火）
  function drawLog(c, x, y, len, rot, char, th) {
    th = th || 17; char = char === true ? 1 : char || 0;
    c.save(); c.translate(x, y); c.rotate(rot);
    const g = c.createLinearGradient(0, -th / 2, 0, th / 2);
    if (char === 3) { g.addColorStop(0, '#1c100a'); g.addColorStop(1, '#070302'); }
    else if (char === 1) { g.addColorStop(0, '#2e221c'); g.addColorStop(1, '#0c0806'); } else if (char === 2) { g.addColorStop(0, '#4a3324'); g.addColorStop(0.5, '#2a1c14'); g.addColorStop(1, '#100a07'); } else { g.addColorStop(0, '#8a5a34'); g.addColorStop(0.5, '#6b4426'); g.addColorStop(1, '#3f2716'); }
    c.fillStyle = g; rrect(c, -len / 2, -th / 2, len, th, th * 0.4); c.fill();
    // 樹皮のすじ（細く、強弱をつけて）
    const rr = rng(Math.floor(len * 7 + th * 13));
    for (let i = 0; i < 6; i++) { const yy = -th / 2 + th * (0.14 + i * 0.15), x0 = -len / 2 + 4 + rr() * 10, x1 = len / 2 - 6 - rr() * 18; c.strokeStyle = char ? 'rgba(0,0,0,.4)' : `rgba(30,18,8,${(0.25 + rr() * 0.3).toFixed(3)})`; c.lineWidth = 0.6 + rr() * 0.9; c.beginPath(); c.moveTo(x0, yy); c.bezierCurveTo(x0 + (x1 - x0) * 0.3, yy + (rr() - 0.5) * 2, x0 + (x1 - x0) * 0.7, yy + (rr() - 0.5) * 2, x1, yy + (rr() - 0.5) * 1.5); c.stroke(); }
    if (char) {
      // おき火の割れ目：ゆっくり息をするように光る
      c.save(); c.globalCompositeOperation = 'lighter';
      const br = 0.55 + 0.45 * (0.5 + 0.5 * sn(T * 0.6, len * 0.01 + th));
      for (let i = 0; i < 7; i++) { const cx0 = -len / 2 + len * (0.12 + rr() * 0.76), cy0 = -th * (0.1 - rr() * 0.4), cl = 6 + rr() * 14; c.strokeStyle = `rgba(255,${(80 + rr() * 60) | 0},20,${((char >= 2 ? 0.55 : 0.4) * br * (0.6 + rr() * 0.4)).toFixed(3)})`; c.lineWidth = 0.9 + rr() * 1.2; c.beginPath(); c.moveTo(cx0, cy0); c.lineTo(cx0 + cl * 0.5, cy0 + (rr() - 0.5) * 3); c.lineTo(cx0 + cl, cy0 + (rr() - 0.5) * 3); c.stroke(); }
      const lg = c.createLinearGradient(0, th / 2, 0, -th / 2); lg.addColorStop(0, `rgba(255,110,30,${(0.35 * br).toFixed(3)})`); lg.addColorStop(0.5, 'rgba(255,90,20,0)');
      c.fillStyle = lg; rrect(c, -len / 2, -th / 2, len, th, th * 0.4); c.fill();
      c.restore();
    }
    // 切り口
    if (char) { c.fillStyle = '#1a110c'; c.beginPath(); c.ellipse(len / 2 - 2, 0, th * 0.22, th / 2, 0, 0, TAU); c.fill(); c.strokeStyle = 'rgba(255,110,30,.5)'; c.lineWidth = 1; c.beginPath(); c.ellipse(len / 2 - 2, 0, th * 0.18, th * 0.42, 0, 0, TAU); c.stroke(); }
    else { const eg = c.createRadialGradient(len / 2 - 2, 0, 0, len / 2 - 2, 0, th / 2); eg.addColorStop(0, '#c99a62'); eg.addColorStop(0.7, '#b0814e'); eg.addColorStop(1, '#6b4426'); c.fillStyle = eg; c.beginPath(); c.ellipse(len / 2 - 2, 0, th * 0.22, th / 2, 0, 0, TAU); c.fill(); c.strokeStyle = 'rgba(110,64,28,.45)'; c.lineWidth = 0.7; c.beginPath(); c.ellipse(len / 2 - 2, 0, th * 0.12, th * 0.27, 0, 0, TAU); c.stroke(); }
    c.restore();
  }

  // ---- 本 ----
  // 立てた姿（背表紙、または表紙）。中心 (x, y)
  // ゆっくりした、なめらかなゆらぎ（-1〜1）
  function sn(t, s) { return Math.sin(t + s * 1.7) * 0.5 + Math.sin(t * 1.73 + s * 3.1) * 0.3 + Math.sin(t * 2.91 + s * 0.7) * 0.2; }
  // ぼんやり光る粒（前もって一度だけ描いておく）
  let GLOW = null, FLAKE = null;
  function glowTex() {
    if (GLOW) return GLOW;
    GLOW = D.createElement('canvas'); GLOW.width = GLOW.height = 64;
    const x = GLOW.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,246,220,1)'); g.addColorStop(0.18, 'rgba(255,226,160,.75)'); g.addColorStop(0.5, 'rgba(255,190,110,.18)'); g.addColorStop(1, 'rgba(255,170,90,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    return GLOW;
  }
  function flakeTex() {
    if (FLAKE) return FLAKE;
    FLAKE = D.createElement('canvas'); FLAKE.width = FLAKE.height = 32;
    const x = FLAKE.getContext('2d'), g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(250,252,255,.8)'); g.addColorStop(0.7, 'rgba(235,242,255,.18)'); g.addColorStop(1, 'rgba(235,242,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 32, 32);
    return FLAKE;
  }
  function spark(c, tex, x, y, r, a) { if (a <= 0.003) return; c.globalAlpha = Math.min(1, a); c.drawImage(tex, x - r, y - r, r * 2, r * 2); c.globalAlpha = 1; }

  // ---- 本 ----
  // 背表紙（左上 x0, y0、幅 w、高さ h）。丸みのある背、金の帯、題名の札
  function spineAt(c, x0, y0, w, h, col, col2, b, kind) {
    const g = c.createLinearGradient(x0, 0, x0 + w, 0);
    g.addColorStop(0, shade(col, -0.5)); g.addColorStop(0.16, shade(col, 0.1)); g.addColorStop(0.42, shade(col, 0.02)); g.addColorStop(0.78, shade(col, -0.22)); g.addColorStop(1, shade(col, -0.55));
    c.fillStyle = g; rrect(c, x0, y0, w, h, Math.min(w * 0.22, 2.5 * b)); c.fill();
    // 布の目
    c.fillStyle = 'rgba(255,255,255,.05)'; for (let y = y0 + 3 * b; y < y0 + h - 2 * b; y += 3 * b) c.fillRect(x0 + 1, y, w - 2, 0.6 * b);
    // 帯（上下に二本ずつ。盛り上がった金の線）
    const band = (yy) => { c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(x0 + 0.5, yy + 1.2 * b, w - 1, 0.8 * b); c.fillStyle = col2; c.globalAlpha = 0.9; c.fillRect(x0 + 0.5, yy, w - 1, 1.3 * b); c.globalAlpha = 1; c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x0 + w * 0.15, yy, w * 0.25, 0.6 * b); };
    band(y0 + h * 0.07); band(y0 + h * 0.11); band(y0 + h * 0.87); band(y0 + h * 0.91);
    // 題名の札
    const lw = w * 0.66, lh = Math.min(h * 0.2, 22 * b), lx = x0 + (w - lw) / 2, ly = y0 + h * 0.2;
    c.fillStyle = shade(col2, -0.08); c.fillRect(lx, ly, lw, lh); c.strokeStyle = 'rgba(0,0,0,.28)'; c.lineWidth = 0.6 * b; c.strokeRect(lx, ly, lw, lh);
    c.fillStyle = 'rgba(40,24,14,.55)'; for (let i = 0; i < 3; i++) c.fillRect(lx + lw * 0.2, ly + lh * (0.25 + i * 0.22), lw * (i === 1 ? 0.45 : 0.6), 0.8 * b);
    // 小さな紋
    const ey = y0 + h * 0.62, er = Math.min(w * 0.22, 4 * b);
    c.fillStyle = col2; c.globalAlpha = 0.85;
    if (kind === 'globe') { c.strokeStyle = col2; c.lineWidth = 0.9 * b; c.beginPath(); c.arc(x0 + w / 2, ey, er * 1.4, 0, TAU); c.moveTo(x0 + w / 2 - er * 1.4, ey); c.lineTo(x0 + w / 2 + er * 1.4, ey); c.moveTo(x0 + w / 2, ey - er * 1.4); c.quadraticCurveTo(x0 + w / 2 + er, ey, x0 + w / 2, ey + er * 1.4); c.stroke(); }
    else { c.beginPath(); c.moveTo(x0 + w / 2, ey - er); c.lineTo(x0 + w / 2 + er * 0.7, ey); c.lineTo(x0 + w / 2, ey + er); c.lineTo(x0 + w / 2 - er * 0.7, ey); c.closePath(); c.fill(); }
    c.globalAlpha = 1;
    // 背の丸みの光
    c.fillStyle = 'rgba(255,240,220,.16)'; c.fillRect(x0 + w * 0.18, y0 + 2 * b, Math.max(0.8, w * 0.1), h - 4 * b);
  }
  // 表紙を見せた本（左上 x0, y0）
  function coverAt(c, x0, y0, w, h, col, col2, b, kind) {
    // 小口（ページの重なり）を右と下に少し
    c.fillStyle = '#e9dfc6'; c.fillRect(x0 + 3 * b, y0 + 2 * b, w, h);
    c.strokeStyle = 'rgba(120,96,60,.45)'; c.lineWidth = 0.5 * b; for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(x0 + w + i * 0.7 * b, y0 + 3 * b); c.lineTo(x0 + w + i * 0.7 * b, y0 + h + 1.5 * b); c.stroke(); }
    const g = c.createLinearGradient(x0, y0, x0 + w, y0 + h); g.addColorStop(0, shade(col, 0.12)); g.addColorStop(0.5, col); g.addColorStop(1, shade(col, -0.22));
    c.fillStyle = g; rrect(c, x0, y0, w, h, 2 * b); c.fill();
    // 背の折り目
    c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(x0 + w * 0.09, y0, 1.2 * b, h); c.fillStyle = 'rgba(255,255,255,.14)'; c.fillRect(x0 + w * 0.09 + 1.2 * b, y0, 1 * b, h);
    c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(x0, y0, w * 0.09, h);
    // 枠と角金
    const ix = x0 + w * 0.17, iy = y0 + 6 * b, iw = w * 0.76, ih = h - 12 * b;
    c.strokeStyle = col2; c.globalAlpha = 0.75; c.lineWidth = 1 * b; c.strokeRect(ix, iy, iw, ih); c.lineWidth = 0.5 * b; c.strokeRect(ix + 2.5 * b, iy + 2.5 * b, iw - 5 * b, ih - 5 * b); c.globalAlpha = 1;
    c.fillStyle = col2; for (const [qx, qy, sx, sy] of [[x0 + w, y0, -1, 1], [x0 + w, y0 + h, -1, -1]]) { c.beginPath(); c.moveTo(qx, qy); c.lineTo(qx + sx * 8 * b, qy); c.lineTo(qx, qy + sy * 8 * b); c.closePath(); c.fill(); }
    // 題名の札
    const px = ix + iw * 0.15, pw = iw * 0.7, py = iy + ih * 0.12, ph = Math.max(8 * b, ih * 0.16);
    c.fillStyle = col2; c.globalAlpha = 0.92; rrect(c, px, py, pw, ph, 2 * b); c.fill(); c.globalAlpha = 1;
    c.fillStyle = 'rgba(40,24,14,.6)'; c.fillRect(px + pw * 0.16, py + ph * 0.36, pw * 0.68, 1.1 * b); c.fillRect(px + pw * 0.28, py + ph * 0.62, pw * 0.44, 0.8 * b);
    // 絵
    const mx = ix + iw / 2, my = iy + ih * 0.62;
    if (kind === 'face') star8(c, mx, my, Math.min(iw, ih) * 0.2, col2, 1.1 * b);
    else { c.fillStyle = col2; c.globalAlpha = 0.85; c.beginPath(); c.arc(mx + iw * 0.14, my - ih * 0.1, iw * 0.08, 0, TAU); c.fill(); c.beginPath(); c.moveTo(mx - iw * 0.18, my + ih * 0.16); c.lineTo(mx - iw * 0.06, my - ih * 0.1); c.lineTo(mx + iw * 0.06, my + ih * 0.16); c.closePath(); c.fill(); c.globalAlpha = 1; }
    // 布の光
    const sh = c.createLinearGradient(x0, y0, x0 + w * 0.6, y0 + h * 0.4); sh.addColorStop(0, 'rgba(255,245,225,.16)'); sh.addColorStop(1, 'rgba(255,245,225,0)');
    c.fillStyle = sh; c.fillRect(x0, y0, w, h);
  }
  // 立てた姿（背表紙、または表紙）。中心 (x, y)
  function bookStand(c, bk, x, y, rot, s) {
    const b = BS() * (s || 1), w = bk.w * b, h = bk.h * b;
    c.save(); c.translate(x, y); if (rot) c.rotate(rot);
    c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(-w / 2 + 2.5 * b, -h / 2 + 3 * b, w, h);
    if (bk.kind === 'face' || bk.kind === 'thin') coverAt(c, -w / 2, -h / 2, w, h, bk.col, bk.col2, b, bk.kind);
    else spineAt(c, -w / 2, -h / 2, w, h, bk.col, bk.col2, b, bk.kind);
    c.restore();
  }
  // 床に寝かせた姿：表紙が上。厚みの面に、紙の束（小口）と、丸い背。表紙は布の目と、金の箔押しの題字と枠。
  // 札のように見えないよう、題名の四角い札はやめ、細い金の線だけにした
  function bookLie(c, bk, x, y, rot) {
    const b = BS(), len = bk.h * b, dep = (bk.kind === 'face' || bk.kind === 'thin' ? bk.w : bk.h * 0.66) * b * 0.42, th = Math.max(5 * b, (bk.kind === 'face' ? 10 : bk.kind === 'thin' ? 5 : bk.w * 0.55) * b);
    c.save(); c.translate(x, y);
    // 床に落ちる影（やわらかく）
    const sg = c.createRadialGradient(4, th * 0.9, 2, 4, th * 0.9, len * 0.62); sg.addColorStop(0, 'rgba(12,5,1,.55)'); sg.addColorStop(1, 'rgba(12,5,1,0)');
    c.save(); c.scale(1, (dep * 0.8 + th) / (len * 0.62)); c.fillStyle = sg; c.beginPath(); c.arc(4, th * 0.9 * (len * 0.62) / (dep * 0.8 + th), len * 0.62, 0, TAU); c.fill(); c.restore();
    c.rotate(rot * 0.35);
    const L0 = -len / 2, T0 = -dep / 2, sp = Math.max(3 * b, len * 0.06), cv0 = 1.4 * b;
    // 厚みの面：表紙の板（上下）と、そのあいだの紙の束。紙は少し奥へ引っこんでいる
    c.fillStyle = shade(bk.col, -0.5); rrect(c, L0, T0 + dep - 1, len, th + 1, 1.5 * b); c.fill();
    const pg = c.createLinearGradient(0, T0 + dep, 0, T0 + dep + th); pg.addColorStop(0, '#efe3c6'); pg.addColorStop(0.5, '#e2d3b0'); pg.addColorStop(1, '#bfae8a');
    c.fillStyle = pg; c.fillRect(L0 + sp, T0 + dep + cv0, len - sp - 2.4 * b, th - cv0 * 2);
    const rr = rng(bk.i * 31 + 7);
    for (let yy = T0 + dep + cv0 + 1.1 * b; yy < T0 + dep + th - cv0 - 0.4 * b; yy += 0.9 * b + rr() * 0.8 * b) { c.strokeStyle = `rgba(110,86,52,${(0.18 + rr() * 0.22).toFixed(3)})`; c.lineWidth = 0.45 * b; c.beginPath(); c.moveTo(L0 + sp + 1, yy); c.lineTo(L0 + len - 3 * b - rr() * 2, yy + (rr() - 0.5) * 0.4); c.stroke(); }
    // 丸い背（左端）：ふくらみの光と影
    const sgd = c.createLinearGradient(0, T0 + dep, 0, T0 + dep + th); sgd.addColorStop(0, shade(bk.col, 0.05)); sgd.addColorStop(0.45, shade(bk.col, -0.25)); sgd.addColorStop(1, shade(bk.col, -0.6));
    c.fillStyle = sgd; rrect(c, L0, T0 + dep, sp + 1, th, 2 * b); c.fill();
    c.fillStyle = bk.col2; c.globalAlpha = 0.7; c.fillRect(L0 + 1, T0 + dep + th * 0.28, sp - 1, 0.7 * b); c.fillRect(L0 + 1, T0 + dep + th * 0.68, sp - 1, 0.7 * b); c.globalAlpha = 1;
    // 表紙：布の色の濃淡（光は左上から）と、すり切れた角
    const g = c.createLinearGradient(L0, T0, L0 + len * 0.8, T0 + dep); g.addColorStop(0, shade(bk.col, 0.14)); g.addColorStop(0.55, bk.col); g.addColorStop(1, shade(bk.col, -0.24));
    c.fillStyle = g; rrect(c, L0, T0, len, dep, 2 * b); c.fill();
    c.save(); rrect(c, L0, T0, len, dep, 2 * b); c.clip();
    // 布の目（ごく細かい斜めの線）と、まだらなむら
    c.strokeStyle = 'rgba(255,240,220,.05)'; c.lineWidth = 0.5 * b; for (let xx = L0 - dep; xx < L0 + len; xx += 2.2 * b) { c.beginPath(); c.moveTo(xx, T0 + dep); c.lineTo(xx + dep * 0.6, T0); c.stroke(); }
    for (let i = 0; i < 3; i++) { const mx = L0 + rr() * len, my = T0 + rr() * dep, mr = 6 * b + rr() * len * 0.25, mg = c.createRadialGradient(mx, my, 0, mx, my, mr); mg.addColorStop(0, rr() < 0.5 ? 'rgba(255,236,210,.07)' : 'rgba(10,4,2,.12)'); mg.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = mg; c.fillRect(mx - mr, my - mr, mr * 2, mr * 2); }
    // 背の部分（色が少し濃い）と、背と表紙の境の溝
    c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(L0, T0, sp, dep); c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(L0 + sp, T0, 0.8 * b, dep); c.fillStyle = 'rgba(255,240,215,.12)'; c.fillRect(L0 + sp + 0.8 * b, T0, 0.7 * b, dep);
    // すり切れた角（白っぽく）
    for (const [qx, qy] of [[L0 + len, T0], [L0 + len, T0 + dep]]) { const wg = c.createRadialGradient(qx, qy, 0, qx, qy, 5 * b); wg.addColorStop(0, 'rgba(240,220,190,.22)'); wg.addColorStop(1, 'rgba(240,220,190,0)'); c.fillStyle = wg; c.fillRect(qx - 6 * b, qy - 6 * b, 12 * b, 12 * b); }
    c.restore();
    // 金の箔押し：細い二重の枠、題字の線、小さな紋
    c.strokeStyle = bk.col2; c.globalAlpha = 0.55; c.lineWidth = 0.6 * b; c.strokeRect(L0 + sp + 3.2 * b, T0 + 2.6 * b, len - sp - 6.4 * b, dep - 5.2 * b); c.globalAlpha = 0.3; c.strokeRect(L0 + sp + 4.6 * b, T0 + 4 * b, len - sp - 9.2 * b, dep - 8 * b); c.globalAlpha = 1;
    const tcx = L0 + sp + (len - sp) * 0.5, tw = (len - sp) * 0.34;
    c.fillStyle = bk.col2; c.globalAlpha = 0.85; c.fillRect(tcx - tw / 2, T0 + dep * 0.3, tw, Math.max(0.8, 0.9 * b)); c.globalAlpha = 0.6; c.fillRect(tcx - tw * 0.34, T0 + dep * 0.3 + 2.4 * b, tw * 0.68, Math.max(0.6, 0.7 * b)); c.globalAlpha = 1;
    c.fillStyle = bk.col2; c.globalAlpha = 0.7; const ey = T0 + dep * 0.68, er = Math.min(dep * 0.1, 3.2 * b);
    c.beginPath(); c.moveTo(tcx - er * 1.6, ey); c.lineTo(tcx, ey - er); c.lineTo(tcx + er * 1.6, ey); c.lineTo(tcx, ey + er); c.closePath(); c.fill(); c.globalAlpha = 1;
    // 表紙の上のふちの、かすかな光
    c.fillStyle = 'rgba(255,236,205,.2)'; c.fillRect(L0 + sp, T0 + 0.4, len - sp - 2 * b, 0.8 * b);
    // しおりのひも（ときどき）
    if (bk.i % 3 === 0) { c.strokeStyle = shade(bk.col2 === '#6e2f26' ? '#8a2a24' : '#8a2a24', 0); c.lineWidth = 1.3 * b; c.beginPath(); c.moveTo(L0 + len * 0.62, T0 + dep + th * 0.5); c.quadraticCurveTo(L0 + len * 0.66, T0 + dep + th + 6 * b, L0 + len * 0.6, T0 + dep + th + 11 * b); c.stroke(); }
    c.restore();
  }
  function lieBox(bk) { const b = BS(), len = bk.h * b, dep = (bk.kind === 'face' || bk.kind === 'thin' ? bk.w : bk.h * 0.66) * b * 0.42; return { hw: len / 2 + 6, hh: dep / 2 + 12 }; }

  // ---- 窓の外 ----
  // 雪をたっぷりのせたトウヒ。枝の層は下へしなだれ、上の面に雪が積もる（輪郭線は使わず、塗りの重なりで）
  function spruce(c, x, by, h, dark, mid, snow, snowA, rr, lit) {
    const n = 10 + Math.floor(h / 28), top = by - h;
    // 幹のまわりの暗い芯
    c.fillStyle = dark; c.beginPath(); c.moveTo(x, top); c.lineTo(x + h * 0.06, by); c.lineTo(x - h * 0.06, by); c.closePath(); c.fill();
    for (let i = 0; i < n; i++) {
      const u = (i + 1) / n, y = top + h * 0.92 * Math.pow(i / n, 0.95), th = h * 0.92 / n * 1.7, hw = h * (0.04 + 0.3 * Math.pow(u, 0.9));
      for (const sd of [-1, 1]) {
        const L = hw * (0.7 + 0.4 * rr()), dr = th * (0.45 + 0.3 * rr()), tx = x + sd * L, ty = y + dr;
        // 枝のかたまり（下のふちは、細い針葉のぎざぎざ）
        c.fillStyle = rr() < 0.5 ? dark : mid; c.beginPath(); c.moveTo(x, y - th * 0.2);
        c.quadraticCurveTo(x + sd * L * 0.55, y - th * 0.12, tx, ty);
        const m = 3 + Math.floor(L / 10);
        for (let j = m; j >= 0; j--) { const f = j / m, xx = x + sd * L * f, yy = y + dr * f * f + th * 0.25 * (0.6 + 0.4 * (1 - f)); c.lineTo(xx + sd * 2, yy + th * (0.12 + 0.16 * rr())); c.lineTo(xx, yy); }
        c.closePath(); c.fill();
        // 枝の上に積もった雪：ところどころ、かたまりで
        const q = 2 + Math.floor(L / 13 + rr() * 2);
        for (let j = 0; j < q; j++) {
          if (rr() < 0.38) continue;
          const f = 0.12 + 0.8 * (j + rr() * 0.9) / q, sx = x + sd * L * f, sy = y - th * (0.1 + 0.1 * rr()) + dr * f * f * 0.9, rw = L * (0.04 + 0.13 * rr()) + 1.2, rh = th * (0.06 + 0.14 * rr()) + 0.8;
          const g = c.createRadialGradient(sx - rw * 0.3, sy - rh * 0.5, 0, sx, sy, rw);
          const a = snowA * (lit ? (sd < 0 ? 0.95 : 0.75) : 0.85) * (0.75 + 0.25 * rr());
          g.addColorStop(0, `rgba(${snow},${a.toFixed(3)})`); g.addColorStop(0.7, `rgba(${snow},${(a * 0.85).toFixed(3)})`); g.addColorStop(1, `rgba(${snow},0)`);
          c.fillStyle = g; c.beginPath(); c.ellipse(sx, sy, rw, rh, sd * 0.25 * f, 0, TAU); c.fill();
        }
      }
    }
    // てっぺんの雪
    const tg = c.createRadialGradient(x, top + h * 0.02, 0, x, top + h * 0.02, h * 0.04); tg.addColorStop(0, `rgba(${snow},${snowA.toFixed(3)})`); tg.addColorStop(1, `rgba(${snow},0)`); c.fillStyle = tg; c.beginPath(); c.arc(x, top + h * 0.02, h * 0.04, 0, TAU); c.fill();
  }
  // 窓の外の景色：雪のふる夜の森。遠いほど青白い霧にとける。月は雪雲の向こうに、ぼんやり
  // 動かない所は二枚の絵に描いておく（奥＝OUTB、手前の木と硝子の霜＝OUTF）。毎回は雪だけ描く
  let OUTB = null, OUTF = null;
  function blurLayer(paint, ww, hh, sc) {
    const t = D.createElement('canvas'); t.width = Math.max(4, Math.round(ww * sc)); t.height = Math.max(4, Math.round(hh * sc));
    const tc = t.getContext('2d'); paint(tc, sc); return t;
  }
  // hi：触れた所だけに見せる、霜もくもりもない、くっきりした景色（木の場所は同じ）
  function buildOutside(hi) {
    const w = LY.win, m = LY.moon, s = k * dpr * (hi ? Math.min(2, 2200 / (LY.win.h * k * dpr)) : 1), ww = Math.max(4, Math.round(w.w * s)), hh = Math.max(4, Math.round(w.h * s));
    const mk = () => { const cc = D.createElement('canvas'); cc.width = ww; cc.height = hh; return cc; };
    const LB = mk(), LF = mk(); if (hi) { OUTHB = LB; OUTHF = LF; } else { OUTB = LB; OUTF = LF; }
    let c = LB.getContext('2d'); c.setTransform(s, 0, 0, s, -w.x * s, -w.y * s);
    const sr = rng(21);
    // 空は雪の降る夕暮れ。部屋の暗さとくらべて、青白く明るい（上は灰青、下ほど雪あかりで白っぽく）
    let g = c.createLinearGradient(0, w.y, 0, w.y + w.h); g.addColorStop(0, hi ? '#1c2c62' : '#46557a'); g.addColorStop(0.4, hi ? '#4c68a8' : '#7586aa'); g.addColorStop(0.72, hi ? '#a6b4e0' : '#a9b7d1'); g.addColorStop(1, hi ? '#e6d6ea' : '#c9d3e5');
    c.fillStyle = g; c.fillRect(w.x, w.y, w.w, w.h);
    // 雪雲の向こうの、ぼんやり明るいところ（月の形は描かない）
    g = c.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.r * 7); g.addColorStop(0, 'rgba(240,244,255,.42)'); g.addColorStop(0.3, 'rgba(214,224,248,.18)'); g.addColorStop(1, 'rgba(190,204,236,0)');
    c.fillStyle = g; c.fillRect(w.x, w.y, w.w, w.h);
    // 雪雲のむら（やわらかい塗りを何層も）
    for (let i = 0; i < 26; i++) { const x = w.x + sr() * w.w, y = w.y + sr() * w.h * 0.6, r = 40 + sr() * 110, a = 0.05 + sr() * 0.08, cg = c.createRadialGradient(x, y, 0, x, y, r); cg.addColorStop(0, sr() < 0.6 ? `rgba(150,165,205,${a.toFixed(3)})` : `rgba(10,16,40,${(a * 1.3).toFixed(3)})`); cg.addColorStop(1, 'rgba(0,0,0,0)'); c.save(); c.translate(x, y); c.scale(1.8, 0.6); c.translate(-x, -y); c.fillStyle = cg; c.fillRect(x - r, y - r, r * 2, r * 2); c.restore(); }
    const hy = w.y + w.h * 0.6;
    if (hi) skyDetail(c, w, m);
    // 遠い森（三つの奥行き。奥ほど霧にとけて青白く、ぼやける）
    const far = (cc2, sc, z) => {
      cc2.setTransform(s * sc, 0, 0, s * sc, -w.x * s * sc, -w.y * s * sc);
      const r2 = rng(31 + z), col = ['#8796b6', '#68789c', '#47577a'][z], sn2 = ['222,229,242', '230,236,247', '238,243,251'][z], sa = [0.6, 0.78, 0.88][z];
      const base = hy + z * w.h * 0.05, n = [26, 18, 11][z];
      // 雪の丘
      cc2.fillStyle = ['#b2bfd7', '#bfcbe0', '#cfd9ea'][z]; cc2.beginPath(); cc2.moveTo(w.x - 10, w.y + w.h + 10);
      for (let x = -10; x <= w.w + 10; x += 10) cc2.lineTo(w.x + x, base + 8 - Math.sin(x / w.w * (2.4 + z) + z * 1.7) * (10 + z * 4));
      cc2.lineTo(w.x + w.w + 10, w.y + w.h + 10); cc2.closePath(); cc2.fill();
      for (let i = 0; i < n; i++) { const x = w.x - 10 + (i + r2() * 0.8) * (w.w + 20) / n, hgt = [34, 56, 86][z] * (0.65 + r2() * 0.6); spruce(cc2, x, base + 12 - Math.sin((x - w.x) / w.w * (2.4 + z) + z * 1.7) * (10 + z * 4), hgt, col, col, sn2, sa, r2, false); }
      // 霧
      const fg = cc2.createLinearGradient(0, base - 60, 0, base + 30); fg.addColorStop(0, 'rgba(170,184,214,0)'); fg.addColorStop(0.7, `rgba(196,208,230,${[0.5, 0.34, 0.18][z] * (hi ? 0.45 : 1)})`); fg.addColorStop(1, 'rgba(200,212,232,0)');
      cc2.fillStyle = fg; cc2.fillRect(w.x - 10, base - 60, w.w + 20, 90);
    };
    for (let z = 0; z < 3; z++) { const sc = hi ? 1 : [0.28, 0.4, 0.6][z], L2 = blurLayer((cc2) => far(cc2, sc, z), ww, hh, sc); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = true; c.drawImage(L2, 0, 0, ww, hh); c.restore(); }
    // 手前の雪原（月あかりで、ほのかに明るい）
    g = c.createLinearGradient(0, hy + 40, 0, w.y + w.h); g.addColorStop(0, '#d9e2ef'); g.addColorStop(1, '#b3c1d8');
    c.fillStyle = g; c.beginPath(); c.moveTo(w.x, w.y + w.h); for (let x = 0; x <= w.w; x += 8) c.lineTo(w.x + x, hy + 70 - Math.sin(x / w.w * 2.2 + 2) * 12); c.lineTo(w.x + w.w, w.y + w.h); c.closePath(); c.fill();
    for (let i = 0; i < 40; i++) { const x = w.x + sr() * w.w, y = hy + 74 + sr() * (w.h * 0.3), r = 10 + sr() * 40, gg2 = c.createRadialGradient(x, y, 0, x, y, r); gg2.addColorStop(0, sr() < 0.5 ? 'rgba(236,242,252,.14)' : 'rgba(70,86,130,.12)'); gg2.addColorStop(1, 'rgba(0,0,0,0)'); c.save(); c.translate(x, y); c.scale(2.2, 0.45); c.translate(-x, -y); c.fillStyle = gg2; c.fillRect(x - r, y - r, r * 2, r * 2); c.restore(); }
    // 遠い小屋の灯（ひとつ）
    { const cxh = w.x + w.w * 0.3, cyh = hy + 30; c.fillStyle = '#3a4566'; c.fillRect(cxh - 11, cyh - 10, 22, 12); c.fillStyle = 'rgba(236,242,252,.9)'; c.beginPath(); c.moveTo(cxh - 15, cyh - 9); c.lineTo(cxh, cyh - 21); c.lineTo(cxh + 15, cyh - 9); c.closePath(); c.fill();
      c.fillStyle = '#ffcf86'; c.fillRect(cxh - 4, cyh - 6, 4.5, 4.5); spark(c, glowTex(), cxh - 2, cyh - 4, 18, 0.55); }
    // ---- 手前（OUTF）：大きなトウヒと、硝子の霜 ----
    if (hi) snowDetail(c, w, hy);
    c = LF.getContext('2d'); c.setTransform(s, 0, 0, s, -w.x * s, -w.y * s);
    const r3 = rng(55);
    spruce(c, w.x + w.w * 0.12, w.y + w.h + 30, w.h * 0.9, '#1e2a3a', '#2a3a4c', '242,246,252', 0.97, r3, true);
    spruce(c, w.x + w.w * 0.93, w.y + w.h + 24, w.h * 0.76, '#1c2737', '#283749', '240,245,252', 0.95, r3, true);
    spruce(c, w.x + w.w * 0.62, w.y + w.h + 44, w.h * 0.46, '#2a384a', '#34445a', '236,242,250', 0.92, r3, true);
    if (hi) { treeDetail(c, w, ww, hh); return; }
    // 霜：枠のすみから、細かな氷の結晶がにじむ。下には雪が吹きだまる
    for (const p of LY.panes) {
      for (const [qx, qy, rad] of [[p.x, p.y + p.h, p.w * 0.55], [p.x + p.w, p.y + p.h, p.w * 0.5], [p.x, p.y, p.w * 0.35], [p.x + p.w, p.y, p.w * 0.3]]) {
        const fg = c.createRadialGradient(qx, qy, 0, qx, qy, rad); fg.addColorStop(0, 'rgba(238,244,255,.62)'); fg.addColorStop(0.45, 'rgba(226,236,252,.2)'); fg.addColorStop(1, 'rgba(220,232,252,0)'); c.fillStyle = fg; c.fillRect(p.x, p.y, p.w, p.h);
        c.lineWidth = 0.55;
        for (let i = 0; i < 30; i++) {
          c.strokeStyle = `rgba(244,248,255,${(0.18 + r3() * 0.3).toFixed(3)})`; const a = r3() * TAU, d = r3() * rad * 0.55, x0 = qx + Math.cos(a) * d, y0 = qy + Math.sin(a) * d; if (x0 < p.x || x0 > p.x + p.w || y0 < p.y || y0 > p.y + p.h) continue; const L3 = 3 + r3() * 7, b = r3() * TAU; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0 + Math.cos(b) * L3, y0 + Math.sin(b) * L3); c.moveTo(x0 + Math.cos(b) * L3 * 0.5, y0 + Math.sin(b) * L3 * 0.5); c.lineTo(x0 + Math.cos(b + 0.7) * L3 * 0.9, y0 + Math.sin(b + 0.7) * L3 * 0.9); c.stroke(); }
      }
      const dg = c.createLinearGradient(0, p.y + p.h - 16, 0, p.y + p.h); dg.addColorStop(0, 'rgba(244,248,255,0)'); dg.addColorStop(0.45, 'rgba(244,248,255,.8)'); dg.addColorStop(1, 'rgba(252,253,255,.97)');
      c.fillStyle = dg; c.beginPath(); c.moveTo(p.x, p.y + p.h); c.quadraticCurveTo(p.x + 3, p.y + p.h - 15, p.x + p.w * 0.22, p.y + p.h - 9); c.quadraticCurveTo(p.x + p.w * 0.55, p.y + p.h - 4, p.x + p.w - 8, p.y + p.h - 11); c.quadraticCurveTo(p.x + p.w, p.y + p.h - 14, p.x + p.w, p.y + p.h); c.closePath(); c.fill();
      // 硝子のくもり（下ほど白く）
      const cg = c.createLinearGradient(0, p.y + p.h * 0.55, 0, p.y + p.h); cg.addColorStop(0, 'rgba(200,214,240,0)'); cg.addColorStop(1, 'rgba(200,214,240,.12)'); c.fillStyle = cg; c.fillRect(p.x, p.y, p.w, p.h);
      // 霜の結晶（羊歯の葉のように枝分かれする、細く白い模様）。枠のふちから内へのびる。上のふちと下のすみに多く
      c.save(); c.beginPath(); c.rect(p.x, p.y, p.w, p.h); c.clip(); c.lineCap = 'round';
      const fern = (x, y, a, len, dep) => {
        const ex = x + Math.cos(a) * len, ey = y + Math.sin(a) * len;
        c.strokeStyle = `rgba(246,250,255,${(0.2 + r3() * 0.3) * (dep ? 0.75 : 1)})`; c.lineWidth = dep ? 0.7 : 1.1; c.beginPath(); c.moveTo(x, y); c.lineTo(ex, ey); c.stroke();
        if (dep < 2) { const nb = 2 + Math.floor(len / 7); for (let j = 1; j <= nb; j++) { const t = j / (nb + 1), bx = x + (ex - x) * t, by = y + (ey - y) * t, bl = len * (0.45 - 0.25 * t) * (0.6 + r3() * 0.5); fern(bx, by, a - 0.9 - r3() * 0.3, bl, dep + 1); fern(bx, by, a + 0.9 + r3() * 0.3, bl, dep + 1); } }
      };
      const nf = Math.round(p.w / 9);
      for (let i = 0; i < nf; i++) { const x = p.x + r3() * p.w; fern(x, p.y - 1, Math.PI / 2 + (r3() - 0.5) * 1.1, 10 + r3() * 26 * (1 - Math.abs((x - p.x) / p.w - 0.5)), 0); }
      for (let i = 0; i < 6; i++) { const sd = i % 2, x = sd ? p.x + p.w : p.x, y = p.y + p.h - r3() * p.h * 0.5; fern(x, y, (sd ? Math.PI : 0) + (r3() - 0.5) * 1.2 - 0.4, 10 + r3() * 18, 0); }
      const hz = c.createLinearGradient(0, p.y, 0, p.y + 26); hz.addColorStop(0, 'rgba(236,242,252,.5)'); hz.addColorStop(1, 'rgba(236,242,252,0)'); c.fillStyle = hz; c.fillRect(p.x, p.y, p.w, 26);
      c.restore();
    }
  }
  // くっきり版だけの細部：雲のあいだの星と月、雪原のきらめきと足あと、枝の雪の粒
  function skyDetail(c, w, m) {
    const q = rng(77), fr = Math.PI * 2; c.save();
    for (let i = 0; i < 260; i++) { const x = w.x + q() * w.w, y = w.y + Math.pow(q(), 1.5) * w.h * 0.5, z = q(), a = (0.35 + 0.65 * q()) * (1 - (y - w.y) / (w.h * 0.62)); c.fillStyle = [`rgba(255,250,236,${a.toFixed(3)})`, `rgba(206,222,255,${a.toFixed(3)})`, `rgba(255,222,196,${a.toFixed(3)})`][i % 3]; c.beginPath(); c.arc(x, y, z > 0.95 ? 1.5 : 0.35 + 0.5 * q(), 0, fr); c.fill(); if (z > 0.95) spark(c, glowTex(), x, y, 9, 0.5); }
    c.globalAlpha = 1; spark(c, glowTex(), m.x, m.y, m.r * 3, 0.55); const g = c.createRadialGradient(m.x - m.r * 0.25, m.y - m.r * 0.25, m.r * 0.1, m.x, m.y, m.r * 0.62); g.addColorStop(0, '#fffdf2'); g.addColorStop(0.8, '#f0e6d8'); g.addColorStop(1, '#d6d2e4'); c.fillStyle = g; c.beginPath(); c.arc(m.x, m.y, m.r * 0.6, 0, fr); c.fill();
    for (let i = 0; i < 9; i++) { c.fillStyle = 'rgba(176,170,196,.3)'; c.beginPath(); c.ellipse(m.x + (q() - 0.5) * m.r * 0.8, m.y + (q() - 0.5) * m.r * 0.8, m.r * (0.05 + 0.1 * q()), m.r * (0.04 + 0.07 * q()), q() * 3, 0, fr); c.fill(); } c.restore();
  }
  function snowDetail(c, w, hy) {
    const q = rng(78); c.save(); c.lineCap = 'round';
    for (let i = 0; i < 60; i++) { const y = hy + 74 + Math.pow(q(), 1.2) * (w.h * 0.34), x = w.x + q() * w.w, l = 20 + q() * 60; c.strokeStyle = i % 2 ? 'rgba(120,140,190,.2)' : 'rgba(255,255,255,.55)'; c.lineWidth = 0.6 + q() * 0.7; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + l / 2, y - 4 - q() * 5, x + l, y + 1); c.stroke(); }
    for (let i = 0; i < 26; i++) { const u = i / 25, x = w.x + w.w * (0.31 + 0.2 * Math.sin(u * 2.6)) + (i % 2 ? 3 : -3) * (0.5 + u), y = hy + 34 + u * u * w.h * 0.34; c.fillStyle = 'rgba(92,112,166,.5)'; c.beginPath(); c.ellipse(x, y, 1.1 + 2.6 * u, 0.6 + 1.3 * u, 0, 0, TAU); c.fill(); }
    for (let i = 0; i < 700; i++) { const x = w.x + q() * w.w, y = hy + 62 + q() * (w.h * 0.36), a = 0.3 + 0.7 * q(); c.fillStyle = i % 4 ? `rgba(255,255,255,${a.toFixed(2)})` : `rgba(${i % 8 ? '190,214,255' : '255,220,190'},${a.toFixed(2)})`; const e = 0.5 + 0.9 * q() * q(); c.fillRect(x, y, e, e); }
    c.restore();
  }
  function treeDetail(c, w) {
    const q = rng(79); c.save(); c.globalCompositeOperation = 'source-atop';
    for (let i = 0; i < 5200; i++) { const x = w.x + q() * w.w, y = w.y + q() * w.h, a = 0.25 + 0.6 * q(), e = 0.4 + 0.9 * q() * q(); c.fillStyle = i % 5 === 0 ? `rgba(70,96,120,${(a * 0.7).toFixed(2)})` : i % 7 === 0 ? `rgba(200,220,255,${a.toFixed(2)})` : `rgba(255,255,255,${a.toFixed(2)})`; c.fillRect(x, y, e, e); }
    c.restore();
  }
  // 触れた所だけ、しばらくくっきり見える。ふちは光の粒でほどけ、少しずつ元にもどる
  const LENS = []; let OUTHB = null, OUTHF = null, LCV = null;
  function addLens(x, y) { const l = LENS[LENS.length - 1]; if (l && Math.hypot(l.x - x, l.y - y) < 26 && l.age < 2.5) return; LENS.push({ x, y, age: 0, ph: R(0, TAU) }); if (LENS.length > 9) LENS.shift(); if (paused) for (const q of LENS) q.age = Math.max(q.age, 1.2); dirty = true; }
  const lensA = (l) => ease(l.age / 1.1) * (1 - ease((l.age - 4.5) / 5.5));
  function drawLens(c) {
    if (!LENS.length) return; if (!OUTHB) buildOutside(true);
    const w = LY.win, s = Math.min(2, k * dpr * 1.25), rad = LY.port ? 112 : 128; if (!LCV) LCV = D.createElement('canvas'); const lw = Math.round(w.w * s), lh = Math.round(w.h * s); if (LCV.width !== lw || LCV.height !== lh) { LCV.width = lw; LCV.height = lh; }
    const q = LCV.getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, lw, lh); q.setTransform(s, 0, 0, s, -w.x * s, -w.y * s);
    for (const l of LENS) { const a = lensA(l), r = rad * (0.45 + 0.55 * ease(l.age / 1.4)), g = q.createRadialGradient(l.x, l.y, r * 0.42, l.x, l.y, r); g.addColorStop(0, `rgba(0,0,0,${a.toFixed(3)})`); g.addColorStop(0.55, `rgba(0,0,0,${(a * 0.75).toFixed(3)})`); g.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = g; q.fillRect(l.x - r, l.y - r, r * 2, r * 2); }
    q.globalCompositeOperation = 'source-in'; q.imageSmoothingQuality = 'high'; q.drawImage(OUTHB, w.x, w.y, w.w, w.h); q.globalCompositeOperation = 'source-atop'; q.drawImage(OUTHF, w.x, w.y, w.w, w.h);
    // 近くを落ちる、六つの腕の雪の結晶
    q.lineCap = 'round'; for (let i = 0; i < 26; i++) { const x = w.x + (((i * 0.618 + 0.02 * Math.sin(T * 0.4 + i)) % 1) * w.w), y = w.y + (((i * 0.377 + T * (0.012 + 0.012 * (i % 3) / 2)) % 1) * w.h), r = 3 + (i % 5) * 1.1; q.save(); q.translate(x, y); q.rotate(T * 0.12 + i); q.strokeStyle = 'rgba(255,255,255,.92)'; q.lineWidth = 0.7; for (let j = 0; j < 6; j++) { q.rotate(TAU / 6); q.beginPath(); q.moveTo(0, 0); q.lineTo(0, r); q.moveTo(0, r * 0.55); q.lineTo(r * 0.24, r * 0.8); q.moveTo(0, r * 0.55); q.lineTo(-r * 0.24, r * 0.8); q.stroke(); } q.restore(); }
    c.save(); c.imageSmoothingQuality = 'high'; c.drawImage(LCV, w.x, w.y, w.w, w.h); c.globalCompositeOperation = 'lighter';
    for (const l of LENS) { const a = lensA(l), r = rad * (0.45 + 0.55 * ease(l.age / 1.4)) * 0.86; for (let i = 0; i < 90; i++) { const an = i * 2.399 + l.ph + T * 0.03, d = r + Math.sin(i * 7.3) * 15 + Math.sin(T * 0.5 + i) * 2.5, tw = 0.5 + 0.5 * Math.sin(T * 0.9 + i * 1.7); spark(c, glowTex(), l.x + Math.cos(an) * d, l.y + Math.sin(an) * d, 1.4 + 2.2 * (i % 4) / 3, a * (0.2 + 0.5 * tw)); } }
    c.restore();
  }
  function drawOutside(c) {
    const w = LY.win;
    if (!OUTB) buildOutside(false);
    c.save(); c.beginPath(); c.rect(w.x, w.y, w.w, w.h); c.clip();
    c.drawImage(OUTB, w.x, w.y, w.w, w.h);
    // 雪雲が、ゆっくり流れる
    for (let i = 0; i < 3; i++) {
      const cxx = w.x + (((i * 0.37 + T * (0.004 + i * 0.002)) % 1.4) - 0.2) * w.w, cyy = w.y + w.h * (0.15 + i * 0.12), rx = 120 + i * 30;
      const cg = c.createRadialGradient(cxx, cyy, 0, cxx, cyy, rx); cg.addColorStop(0, 'rgba(160,176,214,.09)'); cg.addColorStop(1, 'rgba(160,176,214,0)');
      c.save(); c.translate(cxx, cyy); c.scale(1, 0.3); c.translate(-cxx, -cyy); c.fillStyle = cg; c.fillRect(cxx - rx, cyy - rx, rx * 2, rx * 2); c.restore();
    }
    const flake = flakeTex();
    const snowLayer = (z) => { for (const f of SNOW) { if (f.z !== z) continue; const x = w.x + (((f.x + Math.sin(T * 0.3 + f.ph) * f.sw) % 1 + 1) % 1) * w.w, y = w.y + f.y * w.h; if (z === 0) { c.globalAlpha = f.a * 0.8; c.fillStyle = '#eef3ff'; c.fillRect(x - f.r * 0.6, y - f.r * 0.6, f.r * 1.2, f.r * 1.2); c.globalAlpha = 1; } else spark(c, flake, x, y, f.r * (z === 2 ? 2.4 : 1.7), f.a * (z === 2 ? 0.8 : 0.9)); } };
    snowLayer(0); snowLayer(1);
    c.drawImage(OUTF, w.x, w.y, w.w, w.h);
    snowLayer(2);
    drawLens(c);
    const warm = 0.05 * FIRE.lvShow + 0.05 * CH.lv;
    if (warm > 0.005) { c.fillStyle = `rgba(255,170,90,${warm.toFixed(3)})`; c.fillRect(w.x, w.y, w.w, w.h); }
    c.restore();
  }

  // ---- 本棚（くるみ色の木） ----
  function drawShelf(c) {
    const sh = LY.shelf, s = sh.s;
    c.save(); c.translate(sh.x + SHK.dx, sh.y); c.translate(145 * s, 460 * s); c.rotate(SHK.dx * 0.0016); c.translate(-145 * s, -460 * s); c.scale(s, s);
    // 背板：縦の板張り、奥は暗く
    const bg = c.createLinearGradient(0, 0, 0, 460); bg.addColorStop(0, '#2c1a0f'); bg.addColorStop(1, '#3a2414');
    c.fillStyle = bg; c.fillRect(8, 10, 274, 425);
    c.fillStyle = 'rgba(0,0,0,.25)'; for (let x = 8 + 34; x < 282; x += 34) c.fillRect(x, 10, 1.5, 425);
    c.fillStyle = 'rgba(255,200,150,.04)'; for (let x = 8 + 35.5; x < 282; x += 34) c.fillRect(x, 10, 1, 425);
    for (const [t0] of ROWS) { const sg = c.createLinearGradient(0, t0, 0, t0 + 46); sg.addColorStop(0, 'rgba(0,0,0,.5)'); sg.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = sg; c.fillRect(14, t0, 262, 46); }
    for (const [, b0] of ROWS) { const sg = c.createLinearGradient(0, b0 - 30, 0, b0); sg.addColorStop(0, 'rgba(0,0,0,0)'); sg.addColorStop(1, 'rgba(0,0,0,.22)'); c.fillStyle = sg; c.fillRect(14, b0 - 30, 262, 30); }
    const wood = (x0, y0, x1, y1, vert) => { const g = vert ? c.createLinearGradient(x0, 0, x1, 0) : c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, '#8a5a34'); g.addColorStop(0.25, '#6e4427'); g.addColorStop(0.8, '#55331c'); g.addColorStop(1, '#3a2212'); return g; };
    // 側板
    c.fillStyle = wood(0, 0, 14, 0, true); c.fillRect(0, 6, 14, 454); c.fillStyle = wood(276, 0, 290, 0, true); c.fillRect(276, 6, 14, 454);
    c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(13, 22, 2.5, 410); c.fillRect(274.5, 22, 2, 410);
    // 頭の飾り板
    c.fillStyle = wood(0, 0, 0, 22); c.fillRect(-8, 0, 306, 22); c.fillStyle = 'rgba(255,214,170,.28)'; c.fillRect(-8, 0, 306, 1.5); c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(-8, 15, 306, 1.2); c.fillRect(-4, 22, 298, 3);
    // 棚板（前の縁に光）
    for (const [, b0] of ROWS) { c.fillStyle = wood(0, b0, 0, b0 + 16); c.fillRect(14, b0, 262, 16); c.fillStyle = 'rgba(255,214,170,.3)'; c.fillRect(14, b0, 262, 1.4); c.fillStyle = 'rgba(0,0,0,.45)'; c.fillRect(14, b0 + 16, 262, 4); }
    // 台輪
    c.fillStyle = wood(0, 430, 0, 460); c.fillRect(0, 430, 290, 30); c.fillStyle = 'rgba(255,214,170,.22)'; c.fillRect(0, 430, 290, 1.4); c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(8, 440, 274, 1.2);
    // 木目
    c.strokeStyle = 'rgba(30,14,6,.25)'; c.lineWidth = 0.8; const rr = rng(9);
    for (let i = 0; i < 14; i++) { const vx = rr() < 0.5 ? 2 + rr() * 10 : 278 + rr() * 10; c.beginPath(); c.moveTo(vx, 30 + rr() * 60); c.bezierCurveTo(vx + (rr() - 0.5) * 3, 160, vx + (rr() - 0.5) * 3, 300, vx, 400 + rr() * 30); c.stroke(); }
    // 動かない本
    for (const [x, row, w, h, col] of FIXED) spineAt(c, x, ROWS[row][1] - h, w, h, col, '#d9bd7c', 1, 'up');
    // 飾り：鉢・地球儀・花瓶・横に積んだ本・小箱
    let b0 = ROWS[0][1];
    let gr = c.createLinearGradient(140, 0, 164, 0); gr.addColorStop(0, '#8a4a28'); gr.addColorStop(0.5, '#b8693c'); gr.addColorStop(1, '#7a3e20');
    c.fillStyle = gr; c.beginPath(); c.moveTo(140, b0 - 22); c.lineTo(164, b0 - 22); c.lineTo(161, b0); c.lineTo(143, b0); c.closePath(); c.fill();
    c.strokeStyle = '#3f7a50'; c.lineWidth = 2; for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (i - 2.5) * 0.35; c.beginPath(); c.moveTo(152, b0 - 22); c.quadraticCurveTo(152 + Math.cos(a) * 10, b0 - 40, 152 + Math.cos(a) * 18, b0 - 22 + Math.sin(a) * 28); c.stroke(); }
    // 地球儀
    c.fillStyle = '#5a3a22'; c.beginPath(); c.ellipse(230, b0 - 3, 20, 4, 0, 0, TAU); c.fill(); c.fillRect(227, b0 - 30, 6, 28);
    c.strokeStyle = '#b8924a'; c.lineWidth = 2.2; c.beginPath(); c.arc(230, b0 - 66, 33, Math.PI * 0.62, Math.PI * 2.38); c.stroke();
    const gg = c.createRadialGradient(220, b0 - 78, 4, 230, b0 - 66, 30); gg.addColorStop(0, '#c9d9c0'); gg.addColorStop(0.5, '#6f8f8a'); gg.addColorStop(1, '#2d4650');
    c.fillStyle = gg; c.beginPath(); c.arc(230, b0 - 66, 28, 0, TAU); c.fill();
    c.fillStyle = 'rgba(176,150,96,.75)'; c.beginPath(); c.ellipse(222, b0 - 74, 10, 7, 0.6, 0, TAU); c.ellipse(238, b0 - 58, 8, 11, -0.3, 0, TAU); c.ellipse(240, b0 - 80, 5, 4, 0, 0, TAU); c.fill();
    b0 = ROWS[1][1];
    gr = c.createLinearGradient(238, 0, 268, 0); gr.addColorStop(0, '#cfc4ae'); gr.addColorStop(0.4, '#f3ecdc'); gr.addColorStop(1, '#b8ab92');
    c.fillStyle = gr; c.beginPath(); c.moveTo(244, b0); c.quadraticCurveTo(236, b0 - 26, 248, b0 - 38); c.lineTo(258, b0 - 38); c.quadraticCurveTo(270, b0 - 26, 262, b0); c.closePath(); c.fill();
    c.strokeStyle = '#4a6a44'; c.lineWidth = 1.6; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(253, b0 - 36); c.lineTo(240 + i * 7, b0 - 80 + Math.abs(i - 2) * 8); c.stroke(); }
    c.fillStyle = '#c9a04f'; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(240 + i * 7, b0 - 80 + Math.abs(i - 2) * 8, 2.2, 0, TAU); c.fill(); }
    b0 = ROWS[2][1];
    // 横に積んだ本（小口が見える）
    [[56, 70, 14, '#7d3b3b'], [60, 64, 12, '#2f5a7a'], [54, 72, 16, '#8a6a34']].reduce((y, [x, w, h, col]) => {
      c.fillStyle = shade(col, -0.2); rrect(c, x, y - h, w, h, 2); c.fill();
      c.fillStyle = '#efe4cc'; c.fillRect(x + 2, y - h + 2, w - 6, h - 4);
      c.strokeStyle = 'rgba(120,96,60,.45)'; c.lineWidth = 0.5; for (let yy = y - h + 3.5; yy < y - 2; yy += 1.5) { c.beginPath(); c.moveTo(x + 2, yy); c.lineTo(x + w - 4, yy); c.stroke(); }
      const sg = c.createLinearGradient(0, y - h, 0, y); sg.addColorStop(0, shade(col, 0.15)); sg.addColorStop(1, shade(col, -0.35)); c.fillStyle = sg; c.fillRect(x + w - 7, y - h, 7, h);
      c.fillStyle = '#d9bd7c'; c.fillRect(x + w - 6, y - h + 2, 1, h - 4); c.fillRect(x + w - 2, y - h + 2, 1, h - 4);
      return y - h;
    }, b0);
    gr = c.createLinearGradient(0, b0 - 30, 0, b0); gr.addColorStop(0, '#8a5a34'); gr.addColorStop(1, '#5a3a22'); c.fillStyle = gr; c.fillRect(232, b0 - 30, 38, 30);
    c.fillStyle = 'rgba(255,214,170,.25)'; c.fillRect(232, b0 - 30, 38, 1.2); c.fillStyle = '#c9a04f'; c.fillRect(248, b0 - 20, 6, 6);
    c.restore();
  }

  // 暗さと明かり：参考画像のように、部屋は夜の暗さに沈み、火・ろうそく・ランタン・窓の雪あかりのまわりだけが
  // やわらかく明るい。小さな画布に「暗さの地図」を描いて、明かりのある所を丸くくりぬき、引きのばして重ねる（にじんで、やわらかい）
  let LMAP = null;
  function lightMap() {
    const sc = 0.25, lw = Math.max(8, Math.round(W * sc)), lh = Math.max(8, Math.round(H * sc));
    if (!LMAP) LMAP = D.createElement('canvas');
    if (LMAP.width !== lw || LMAP.height !== lh) { LMAP.width = lw; LMAP.height = lh; }
    const m = LMAP.getContext('2d'), fl = FIRE.lvShow, ch = CH.lv, fk = 0.92 + 0.05 * sn(T * 0.7, 1) + 0.03 * sn(T * 1.7, 4);
    m.setTransform(1, 0, 0, 1, 0, 0); m.globalCompositeOperation = 'source-over'; m.clearRect(0, 0, lw, lh);
    m.fillStyle = 'rgba(10,5,3,1)'; m.fillRect(0, 0, lw, lh);
    m.setTransform(k * lw / W, 0, 0, k * lh / H, ox * lw / W, oy * lh / H);
    m.globalCompositeOperation = 'destination-out';
    const hole = (x, y, r, a, sy) => { if (a <= 0.004) return; const g = m.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(0,0,0,${Math.min(1, a).toFixed(3)})`); g.addColorStop(0.35, `rgba(0,0,0,${(Math.min(1, a) * 0.62).toFixed(3)})`); g.addColorStop(0.7, `rgba(0,0,0,${(Math.min(1, a) * 0.2).toFixed(3)})`); g.addColorStop(1, 'rgba(0,0,0,0)'); m.fillStyle = g; if (sy && sy !== 1) { m.save(); m.translate(x, y); m.scale(1, sy); m.translate(-x, -y); m.fillRect(x - r, y - r, r * 2, r * 2); m.restore(); } else m.fillRect(x - r, y - r, r * 2, r * 2); };
    const f = LY.fire, fx = f.ox + f.ow / 2, fy = f.oy + f.oh - 50, port = LY.port;
    // いつも少しだけ見える（真っ暗にはしない）
    m.fillStyle = 'rgba(0,0,0,0.12)'; m.fillRect(-2000, -2000, 8000, 8000);
    // 暖炉の火：いちばん大きなあかり。火の大きさとゆらぎで広がりが変わる
    hole(fx, fy, (port ? 600 : 700) * (0.5 + 0.55 * fl) * fk, 0.2 + 0.8 * fl * fk);
    hole(fx, fy - 30, (port ? 300 : 340) * (0.6 + 0.5 * fl) * fk, 0.6 * fl);
    hole(fx, LY.FY + 40, (port ? 460 : 560) * (0.5 + 0.5 * fl), 0.55 * fl * fk, 0.4);
    // 窓の雪あかり（青白い）：窓のまわりと、窓の下の床
    const w = LY.win; hole(w.x + w.w / 2, w.y + w.h * 0.5, w.w * 0.85, 0.42); hole(w.x + w.w / 2, LY.FY + 70, w.w * 0.85, 0.26, 0.4);
    // ろうそく・ランタン（ゆらぎに合わせて、ほんの少し）
    for (const cd of LY.candles) hole(cd.x, cd.y - cd.h - 8, cd.sill ? 110 : 150, (cd.sill ? 0.36 : 0.46) * (0.94 + 0.06 * sn(T * 1.3, cd.x * 0.01)));
    for (const ln of [LY.hLantern, LY.flLantern]) hole(ln.x, ln.y - 26 * ln.s, 170 * ln.s, 0.6 * (0.94 + 0.06 * sn(T * 1.1, ln.x * 0.01)));
    // シャンデリア：部屋じゅうが明るくなる
    if (ch > 0.01) { hole(LY.chand.x, LY.chand.y + 60, 1500, 0.95 * ch); }
    // 窓の硝子の所は、いつも外の景色のまま（手前の椅子やシャンデリアは除く）
    if (GLASSM) { m.setTransform(1, 0, 0, 1, 0, 0); m.drawImage(GLASSM, 0, 0, lw, lh); }
    return LMAP;
  }
  function lighting(c) {
    const fl = FIRE.lvShow, ch = CH.lv;
    const X0 = -ox / k - 10, Y0 = -oy / k - 10, X1 = (W - ox) / k + 10, Y1 = (H - oy) / k + 10;
    // 暗さの地図を重ねる
    const lm = lightMap();
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = true; try { c.imageSmoothingQuality = 'high'; } catch (e) { }
    c.globalAlpha = 0.9 - 0.25 * ch; c.drawImage(lm, 0, 0, cv.width, cv.height); c.restore();
    // 部屋の隅は、いつも少し暗い（あかりの届かない所）
    { const vx = LY.SW / 2, vy = LY.SH * 0.5, vr = Math.hypot(LY.SW, LY.SH) * 0.6, vg = c.createRadialGradient(vx, vy, vr * 0.42, vx, vy, vr), va = 0.5 - 0.25 * ch;
      vg.addColorStop(0, 'rgba(8,4,2,0)'); vg.addColorStop(1, `rgba(8,4,2,${va.toFixed(3)})`); c.fillStyle = vg; c.fillRect(X0, Y0, X1 - X0, Y1 - Y0); }
    c.save(); c.globalCompositeOperation = 'lighter';
    // 窓からの雪あかり：硝子のまわりと、窓の下の床に、青白い光がうっすら
    const w = LY.win;
    { const mg = c.createRadialGradient(w.x + w.w / 2, w.y + w.h / 2, w.w * 0.3, w.x + w.w / 2, w.y + w.h / 2, w.w * 1.1); mg.addColorStop(0, 'rgba(120,150,210,.10)'); mg.addColorStop(1, 'rgba(120,150,210,0)'); c.fillStyle = mg; c.fillRect(w.x - w.w, w.y - w.h, w.w * 3, w.h * 3); }
    // （床の青白い光は、暗さの地図のほうで、やわらかく）
    const f = LY.fire, fx = f.ox + f.ow / 2, fy = f.oy + f.oh - 40;
    if (fl > 0.01) {
      // 部屋をなでる火のあかり：ゆっくり、ふくらんだり しぼんだり
      const fk = 0.9 + 0.06 * sn(T * 0.8, 1) + 0.04 * sn(T * 1.9, 4);
      // 火の色は「重ね焼き」で。明るい面だけが橙にそまり、石の目地や物の陰は暗いまま残る（もやがかからない）
      { const og = c.createRadialGradient(fx, fy, 10, fx, fy, LY.port ? 760 : 900); og.addColorStop(0, `rgba(255,150,60,${(0.62 * fl * fk).toFixed(3)})`); og.addColorStop(0.35, `rgba(255,120,40,${(0.4 * fl * fk).toFixed(3)})`); og.addColorStop(1, 'rgba(255,110,40,0)');
        c.save(); c.globalCompositeOperation = 'overlay'; c.fillStyle = og; c.fillRect(fx - 900, fy - 900, 1800, 1800); c.restore(); }
      const g = c.createRadialGradient(fx, fy, 10, fx, fy, 820); g.addColorStop(0, `rgba(255,140,50,${(0.2 * fl * fk).toFixed(3)})`); g.addColorStop(0.25, `rgba(255,110,35,${(0.08 * fl * fk).toFixed(3)})`); g.addColorStop(1, 'rgba(255,100,30,0)');
      c.fillStyle = g; c.fillRect(fx - 820, fy - 820, 1640, 1640);
      // 天井の梁の下の面に、火の色がうっすら届く
      { const cy0 = LY.CY * 0.4, rr2 = LY.port ? 520 : 760, rg2 = c.createRadialGradient(fx, cy0, 0, fx, cy0, rr2); rg2.addColorStop(0, `rgba(255,130,60,${(0.07 * fl * fk).toFixed(3)})`); rg2.addColorStop(1, 'rgba(255,120,50,0)'); c.save(); c.translate(fx, cy0); c.scale(1, 0.3); c.translate(-fx, -cy0); c.fillStyle = rg2; c.fillRect(fx - rr2, cy0 - rr2, rr2 * 2, rr2 * 2); c.restore(); }
      // 石のアーチの内がわが、火に照らされて橙に
      const ag = c.createRadialGradient(fx, f.oy + f.oh * 0.6, f.ow * 0.3, fx, f.oy + f.oh * 0.6, f.ow * 0.95); ag.addColorStop(0, `rgba(255,120,40,${(0.2 * fl * fk).toFixed(3)})`); ag.addColorStop(1, 'rgba(255,100,30,0)');
      c.fillStyle = ag; c.fillRect(fx - f.ow, f.oy - f.ow * 0.5, f.ow * 2, f.oh + f.ow);
      // 炉の前の床にたまる光と、磨いた床板に映る縦長の照り返し
      const py = LY.FY + 34, pr = f.w * 1.3;
      c.save(); c.translate(fx, py); c.scale(1, 0.24);
      const pg = c.createRadialGradient(0, 0, 0, 0, 0, pr); pg.addColorStop(0, `rgba(255,150,70,${(0.32 * fl * fk).toFixed(3)})`); pg.addColorStop(1, 'rgba(255,130,50,0)');
      c.fillStyle = pg; c.fillRect(-pr, -pr, pr * 2, pr * 2); c.restore();
      for (let i = 0; i < 5; i++) {
        // 床板の木目にそって、細く途切れがちな照り返し
        const u = (i - 2) / 2, rx = fx + u * f.ow * 0.36 + sn(T * 0.45, i + 5) * 5, ry = LY.FY + 30, rh = (LY.port ? 190 : 240) * (0.55 + 0.45 * fl) * (1 - Math.abs(u) * 0.35), rw = 7 + 9 * (1 - Math.abs(u));
        const rg = c.createLinearGradient(0, ry, 0, ry + rh); rg.addColorStop(0, `rgba(255,165,75,${(0.12 * fl * fk * (1 - Math.abs(u) * 0.5)).toFixed(3)})`); rg.addColorStop(0.5, `rgba(255,150,60,${(0.05 * fl * fk).toFixed(3)})`); rg.addColorStop(1, 'rgba(255,140,50,0)');
        c.fillStyle = rg; c.beginPath(); c.ellipse(rx, ry + rh / 2, rw, rh / 2, 0, 0, TAU); c.fill();
      }
    }
    // ランタン：床にうつる小さな照り返し
    for (const ln of [LY.hLantern, LY.flLantern]) { const s = ln.s || 1, rg = c.createLinearGradient(0, ln.y, 0, ln.y + 90 * s); rg.addColorStop(0, 'rgba(255,180,100,.16)'); rg.addColorStop(1, 'rgba(255,170,90,0)'); c.fillStyle = rg; c.beginPath(); c.ellipse(ln.x, ln.y + 45 * s, 11 * s, 45 * s, 0, 0, TAU); c.fill(); }
    if (ch > 0.01) {
      const cxx = LY.chand.x, cyy = LY.chand.y, br = 0.9 + 0.1 * Math.sin(T * 0.7);
      const g = c.createRadialGradient(cxx, cyy, 10, cxx, cyy, 1100); g.addColorStop(0, `rgba(255,228,175,${(0.22 * ch * br).toFixed(3)})`); g.addColorStop(0.3, `rgba(255,215,160,${(0.07 * ch * br).toFixed(3)})`); g.addColorStop(1, 'rgba(255,215,160,0)');
      c.fillStyle = g; c.fillRect(cxx - 1100, cyy - 1100, 2200, 2200);
    }
    // ランタンとろうそくのまわりの、ほのかなあかり
    for (const ln of [LY.hLantern, LY.flLantern]) { const s = ln.s || 1, lx = ln.x, ly = ln.y - 24 * s, r = 130 * s, lg = c.createRadialGradient(lx, ly, 0, lx, ly, r); lg.addColorStop(0, 'rgba(255,170,90,.18)'); lg.addColorStop(1, 'rgba(255,160,80,0)'); c.fillStyle = lg; c.fillRect(lx - r, ly - r, r * 2, r * 2); }
    // 椅子のふちに、暖炉の火があたる（火の大きさで変わる）
    if (fl > 0.01) { const chr = LY.chair, s2 = chr.s, ex = chr.x - 110 * s2, ey = chr.y - 150 * s2, r = 190 * s2, cg = c.createRadialGradient(ex, ey, 0, ex, ey, r); cg.addColorStop(0, `rgba(255,120,60,${(0.13 * fl).toFixed(3)})`); cg.addColorStop(1, 'rgba(255,110,50,0)'); c.fillStyle = cg; c.fillRect(ex - r, ey - r, r * 2, r * 2); }
    c.restore();
  }
  function flame(c, x, y, w, h, sway, a) {
    const g = c.createLinearGradient(0, y, 0, y - h); g.addColorStop(0, `rgba(255,245,200,${a})`); g.addColorStop(0.3, `rgba(255,190,70,${a * 0.9})`); g.addColorStop(0.7, `rgba(240,90,30,${a * 0.55})`); g.addColorStop(1, 'rgba(180,40,20,0)');
    c.fillStyle = g; c.beginPath(); c.moveTo(x - w, y); c.quadraticCurveTo(x - w * 0.95, y - h * 0.5, x + sway, y - h); c.quadraticCurveTo(x + w * 0.95, y - h * 0.5, x + w, y); c.closePath(); c.fill();
  }
  // 炎の舌：根元はふくらみ、先はしなやかに細く、ゆっくり揺れる
  function tongue(c, x, y, w, h, lean, a, core) {
    if (h < 2 || a <= 0.004) return;
    const g = c.createRadialGradient(x, y - h * 0.12, 0, x + lean * 0.3, y - h * 0.3, h * 0.95);
    if (core) { g.addColorStop(0, `rgba(255,246,214,${a.toFixed(3)})`); g.addColorStop(0.35, `rgba(255,210,120,${(a * 0.8).toFixed(3)})`); g.addColorStop(1, 'rgba(255,150,50,0)'); }
    else { g.addColorStop(0, `rgba(255,226,150,${a.toFixed(3)})`); g.addColorStop(0.28, `rgba(255,158,52,${(a * 0.82).toFixed(3)})`); g.addColorStop(0.62, `rgba(222,74,22,${(a * 0.5).toFixed(3)})`); g.addColorStop(1, 'rgba(130,24,8,0)'); }
    c.fillStyle = g; c.beginPath(); c.moveTo(x - w, y);
    c.bezierCurveTo(x - w * 1.15 - lean * 0.2, y - h * 0.32, x - w * 0.5 + lean * 0.75, y - h * 0.7, x + lean, y - h);
    c.bezierCurveTo(x + w * 0.5 + lean * 0.75, y - h * 0.7, x + w * 1.15 - lean * 0.2, y - h * 0.32, x + w, y);
    c.quadraticCurveTo(x, y + w * 0.35, x - w, y); c.closePath(); c.fill();
  }
  const FLAY = [];
  // 炎用の小さな画布（舞台の炉の口に合わせて座標をそろえる。上に一割のびしろ）
  function fireLayer(i, w, h) {
    let cv2 = FLAY[i]; if (!cv2) { cv2 = FLAY[i] = D.createElement('canvas'); cv2.width = w; cv2.height = h; }
    const fc = cv2.getContext('2d'), f = LY.fire, sx = w / f.ow, sy = h / (f.oh * 1.1);
    fc.setTransform(1, 0, 0, 1, 0, 0); fc.globalCompositeOperation = 'source-over'; fc.clearRect(0, 0, w, h);
    fc.setTransform(sx, 0, 0, sy, -f.ox * sx, -(f.oy - f.oh * 0.1) * sy); fc.globalCompositeOperation = 'lighter';
    return fc;
  }
  function drawFire(c) {
    const f = LY.fire, s = f.ow / 180, bx = f.ox + f.ow / 2, by = f.oy + f.oh - 18, I = FIRE.lvShow + FIRE.flare * 0.9;
    c.save(); hearthPath(c, 0); c.clip(); c.globalCompositeOperation = 'lighter';
    const fk = 0.92 + 0.08 * sn(T * 0.8, 2);
    // 奥の壁に映る火
    if (I > 0.02) { const bg = c.createRadialGradient(bx, by - 50 * s, 0, bx, by - 50 * s, 150 * s); bg.addColorStop(0, `rgba(255,120,40,${(0.32 * Math.min(1.3, I) * fk).toFixed(3)})`); bg.addColorStop(1, 'rgba(200,60,20,0)'); c.fillStyle = bg; c.fillRect(bx - 150 * s, by - 200 * s, 300 * s, 230 * s); }
    // おき火：薪の上で、ゆっくり息をするように
    const em = Math.max(I, FIRE.ember * 0.5);
    if (em > 0.01) {
      const eg = c.createRadialGradient(bx, by + 4, 2, bx, by + 4, 86 * s); eg.addColorStop(0, `rgba(255,110,36,${(0.36 * Math.min(1, em + 0.2)).toFixed(3)})`); eg.addColorStop(1, 'rgba(200,40,10,0)'); c.fillStyle = eg; c.fillRect(bx - 90 * s, by - 50 * s, 180 * s, 80 * s);
      const gt = glowTex(), er = rng(17);
      for (let i = 0; i < 14; i++) { const x = bx + (er() - 0.5) * 120 * s, y = by - er() * 22 * s, ph = er() * TAU, a = Math.min(1, em + 0.15) * (0.35 + 0.3 * Math.sin(T * (0.4 + er() * 0.5) + ph)); spark(c, gt, x, y, (6 + er() * 8) * s, a); }
    }
    if (I > 0.02) {
      // 炎は三つの細かさで重ねる。いちばん粗い層は深い赤の大きな揺らぎ、まん中は橙、細かい層は先の細い金色の舌。
      // どれもゆっくり（1〜2秒の周期）で、根もとだけが白っぽく明るい。ずっと眺めていられるように、急な動きはしない
      const Hh = 160 * s * Math.min(1.6, I), A = Math.min(1, 0.5 + 0.35 * I);
      const LA = fireLayer(0, 40, 46), LB = fireLayer(1, 90, 100), LC = fireLayer(2, 170, 190);
      const main = c; c = LA;
      for (let i = 0; i < 5; i++) {
        const u = (i - 2) / 2, n1 = sn(T * 0.55 + i * 0.8, i), n2 = sn(T * 0.38, i + 7);
        tongue(c, bx + u * 50 * s + n2 * 5 * s, by + 6, 32 * s * (1 - Math.abs(u) * 0.3), Hh * (0.7 + 0.3 * (1 - Math.abs(u)) + 0.12 * n1), n2 * 16 * s + u * 6 * s, A * 0.3, false);
      }
      c = LB;
      for (let i = 0; i < 7; i++) {
        const u = (i - 3) / 3, n1 = sn(T * 0.8 + i * 1.1, i + 3), n2 = sn(T * 0.5, i + 11);
        tongue(c, bx + u * 44 * s + n2 * 4 * s, by + 3, 15 * s * (1 - Math.abs(u) * 0.35), Hh * (0.46 + 0.3 * (1 - Math.abs(u)) + 0.16 * n1), n2 * 13 * s, A * 0.36, false);
      }
      // 先からはなれて昇る小さな炎
      for (const p of FIRE.wisps) { const u = p.age / p.life, a = A * 0.45 * Math.sin(Math.PI * Math.min(1, u * 1.4)) * (1 - u); tongue(c, p.x, p.y, p.w * (1 - u * 0.6), p.h * (1 - u * 0.4), Math.sin(p.age * 1.6 + p.ph) * 4 * s, a, false); }
      c = LC;
      // 細い金色の舌（ゆっくり伸び縮みする）
      for (let i = 0; i < 6; i++) {
        const u = (i - 2.5) / 2.5, ph = T * (0.42 + 0.05 * i) + i * 1.7, grow = 0.5 + 0.5 * Math.sin(ph), n2 = sn(T * 0.6, i + 41);
        tongue(c, bx + u * 36 * s + n2 * 3 * s, by - 2, 6 * s * (1 - Math.abs(u) * 0.3), Hh * (0.3 + 0.32 * grow) * (1 - Math.abs(u) * 0.35), n2 * 10 * s, A * 0.4 * (0.5 + 0.5 * grow), false);
      }
      // 根もとの明るいところ（低く、横に広い）
      for (let i = 0; i < 3; i++) { const n1 = sn(T * 0.7 + i, i + 20); tongue(c, bx + (i - 1) * 26 * s, by, 14 * s, Hh * (0.16 + 0.04 * n1), sn(T * 0.5, i + 30) * 5 * s, A * 0.32, true); }
      c = main;
      c.imageSmoothingEnabled = true; try { c.imageSmoothingQuality = 'high'; } catch (e) { }
      c.drawImage(LA.canvas, f.ox, f.oy - f.oh * 0.1, f.ow, f.oh * 1.1);
      c.drawImage(LB.canvas, f.ox, f.oy - f.oh * 0.1, f.ow, f.oh * 1.1);
      c.drawImage(LC.canvas, f.ox, f.oy - f.oh * 0.1, f.ow, f.oh * 1.1);
      // 炎全体を包む、やわらかな光
      spark(c, glowTex(), bx, by - Hh * 0.3, Hh * 0.9, 0.14 * A * fk);
    }
    const gt = glowTex();
    for (const p of FIRE.sparks) { const a = Math.max(0, 1 - p.age / p.life); spark(c, gt, p.x, p.y, p.r * 3.2, a * 0.9); }
    c.restore();
  }
  // 炉の前の、低い鉄の柵。火を背にして黒く、ふちだけ火の色に光る
  function drawGuard(c) {
    const f = LY.fire, s = f.ow / 180, x0 = f.ox + 16 * s, x1 = f.ox + f.ow - 16 * s, yb = f.oy + f.oh + 3, h = 24 * s, I = Math.min(1.3, FIRE.lvShow + FIRE.flare * 0.6);
    c.save();
    c.fillStyle = 'rgba(16,9,5,.78)';
    c.fillRect(x0, yb - 5 * s, x1 - x0, 4.5 * s); c.fillRect(x0 + 3 * s, yb - h, x1 - x0 - 6 * s, 2.6 * s);
    const n = 10, dx = (x1 - x0) / n;
    for (let i = 0; i <= n; i++) { const x = x0 + i * dx, tall = i % 2 === 0, top = yb - h - (tall ? 9 : 3) * s; c.fillRect(x - 0.8 * s, top, 1.6 * s, yb - top); if (tall) { c.beginPath(); c.arc(x, top - 1.5 * s, 2 * s, 0, TAU); c.fill(); } }
    for (let i = 0; i < n; i += 2) { const xa = x0 + i * dx, xb = xa + dx * 2; c.beginPath(); c.moveTo(xa, yb - h * 0.45); c.quadraticCurveTo((xa + xb) / 2, yb - h * 1.05, xb, yb - h * 0.45); c.lineTo(xb, yb - h * 0.45 + 2 * s); c.quadraticCurveTo((xa + xb) / 2, yb - h * 1.05 + 3 * s, xa, yb - h * 0.45 + 2 * s); c.closePath(); c.fill(); }
    for (const fx of [x0 - 3 * s, x1 + 3 * s]) { c.beginPath(); c.ellipse(fx, yb - 2 * s, 5 * s, 3 * s, 0, 0, TAU); c.fill(); }
    if (I > 0.02) { c.globalCompositeOperation = 'lighter'; const rg = c.createLinearGradient(0, yb - h - 12 * s, 0, yb); rg.addColorStop(0, `rgba(255,150,60,${(0.22 * I).toFixed(3)})`); rg.addColorStop(1, `rgba(255,110,40,${(0.08 * I).toFixed(3)})`); c.fillStyle = rg; c.fillRect(x0 + 3 * s, yb - h - 0.6 * s, x1 - x0 - 6 * s, 0.9 * s); for (let i = 0; i <= n; i += 2) { const x = x0 + i * dx; c.fillRect(x - 1.1 * s, yb - h - 9 * s, 0.7 * s, h + 4 * s); } }
    c.restore();
  }
  function drawLights(c) {
    c.save(); c.globalCompositeOperation = 'lighter';
    // ろうそくとランタン（ゆっくり、やさしく揺れる。炎の芯は白っぽく、まわりに橙のにじみ）
    const gt = glowTex();
    const cand = (x, y, s, sd) => { const fl = sn(T * 1.2, sd) * 1.4, hh = (12.5 + sn(T * 1.6, sd + 3) * 1.4) * s; spark(c, gt, x, y - 8 * s, 30 * s, 0.32 + 0.04 * sn(T * 1.4, sd)); flame(c, x + fl * 0.3, y, 3.2 * s, hh, fl, 0.95); spark(c, gt, x, y - 3 * s, 5 * s, 0.7); };
    for (const cd of LY.candles) cand(cd.x, cd.y - cd.h - 2, cd.sill ? 0.9 : 1.05, cd.x * 0.01);
    for (const h of [LY.hLantern, LY.flLantern]) { cand(h.x, h.y - 21 * h.s, h.s * 0.85, h.x * 0.01); spark(c, gt, h.x, h.y - 26 * h.s, 26 * h.s, 0.3); }
    // シャンデリア
    drawChandLight(c);
    c.restore();
  }
  // 本がぜんぶ入ったら、本棚そのものが、こまかい光の粒のかたまりになって光る
  const FULL = { on: false, lv: 0, t: 0, lay: null, key: '' };
  function buildFull() {
    const sh = LY.shelf, b = BS(), s = k * dpr, X = sh.x - 40 * b, Y = sh.y + (WALL_TOP - 34) * b, w = 370 * b, h = (460 - WALL_TOP + 64) * b, src = D.createElement('canvas'); src.width = Math.max(4, Math.round(w * s)); src.height = Math.max(4, Math.round(h * s));
    const q = src.getContext('2d', { willReadFrequently: true }), dx = SHK.dx; SHK.dx = 0; q.setTransform(s, 0, 0, s, -X * s, -Y * s); drawSlotBooks(q, true); drawShelf(q); drawSlotBooks(q, false); SHK.dx = dx;
    const P = q.getImageData(0, 0, src.width, src.height).data, rr = rng(41), W2 = src.width, H2 = src.height, u = Math.max(1, s * 1.1); FULL.box = [X, Y, w, h]; FULL.lay = [];
    for (let j = 0; j < 4; j++) { const o = D.createElement('canvas'); o.width = W2; o.height = H2; const c = o.getContext('2d'); for (let i = 0, n = Math.min(42000, W2 * H2 * 0.11); i < n; i++) { let x = rr() * W2, y = rr() * H2; const e = ((y | 0) * W2 + (x | 0)) * 4; if (P[e + 3] < 60) continue; const l = (P[e] + P[e + 1] + P[e + 2]) / 765, g = 1.5 + rr() * 1.1, a = Math.min(1, 0.3 + 1.1 * l) * (0.45 + 0.55 * rr()), z = rr(); if (rr() < 0.05) { const an = rr() * TAU, d = 26 * s * Math.pow(rr(), 2); x += Math.cos(an) * d; y += Math.sin(an) * d; } c.fillStyle = `rgba(${Math.min(255, P[e] * g + 34) | 0},${Math.min(255, P[e + 1] * g + 24) | 0},${Math.min(255, P[e + 2] * g + 16) | 0},${a.toFixed(3)})`; const r = z > 0.985 ? 1.7 * u : (0.55 + 0.5 * rr()) * u; c.fillRect(x, y, r, r); if (z > 0.994) { c.globalAlpha = 0.6; c.drawImage(glowTex(), x - 5 * u, y - 5 * u, 10 * u, 10 * u); c.globalAlpha = 1; } } FULL.lay.push(o); }
  }
  function stepFull(dt) {
    const on = fullShown && slots.every((q) => q.book); if (on && !FULL.on) { FULL.on = true; FULL.t = 0; FULL.lay = null; } if (!on) FULL.on = false; if (FULL.on) FULL.t += dt; FULL.lv = clamp(FULL.lv + (FULL.on ? dt / 1.2 : -dt / 1.1), 0, 1); if (!FULL.lv) FULL.lay = null;
  }
  function drawFull(c) {
    if (paused && fullShown && slots.every((q) => q.book)) { FULL.on = true; FULL.lv = 1; FULL.t = Math.max(FULL.t, 9); }
    if (FULL.lv < 0.005) return; if (!FULL.lay) buildFull(); const [X, Y, w, h] = FULL.box, lv = FULL.lv, t = FULL.t, dx = SHK.dx, gt = glowTex(), rise = ease(t / 4.2), swell = ease(t / 3) * (1 - 0.5 * ease((t - 6) / 6)), y1 = Y + h * (1 - rise * 1.06);
    c.save(); c.globalCompositeOperation = 'lighter';
    { const mx = X + w / 2 + dx, my = Y + h * 0.6, r = h * 0.85, g = c.createRadialGradient(mx, my, 0, mx, my, r); g.addColorStop(0, `rgba(255,206,128,${(0.34 * swell * lv).toFixed(3)})`); g.addColorStop(0.5, `rgba(255,176,104,${(0.13 * swell * lv).toFixed(3)})`); g.addColorStop(1, 'rgba(255,160,90,0)'); c.fillStyle = g; c.fillRect(mx - r, my - r, r * 2, r * 2); }
    // 下から上へ、粒の光が満ちていく。満ちたあとは、四つの層がゆっくり代わるがわる息をする
    c.save(); c.beginPath(); c.rect(X - 60, y1, w + 120, Y + h - y1 + 4); c.clip(); FULL.lay.forEach((o, j) => { c.globalAlpha = lv * Math.min(1, (0.62 + 0.36 * Math.sin(T * 0.62 + j * TAU / 4)) * (0.85 + 0.4 * swell)); c.drawImage(o, X + dx, Y, w, h); }); c.restore();
    if (rise < 1) for (let i = 0; i < 80; i++) { const x = X + 40 + (i * 0.618 % 1) * (w - 80), y = y1 + Math.sin(i * 5.1) * 16; spark(c, gt, x + dx, y, 2 + (i % 5), 0.75 * Math.sin(rise * Math.PI)); }
    // 棚から立ちのぼって、部屋へほどける粒
    for (let i = 0; i < (quality === 'eco' ? 60 : 170); i++) { const sp = 0.05 + 0.05 * ((i * 7) % 11) / 11, v = (T * sp + i * 0.618) % 1, x = X + 30 + ((i * 0.377) % 1) * (w - 60) + Math.sin(T * 0.4 + i) * 13 * v, y = Y + h * (0.97 - 1.02 * v), a = Math.sin(v * Math.PI) * (0.35 + 0.35 * Math.sin(T * 0.8 + i * 2.1)) * lv * rise; if (a > 0.02) spark(c, gt, x + dx * (1 - v), y, 1.6 + 2.6 * ((i * 3) % 7) / 7, a); }
    c.restore();
  }
  function drawHints(c) {
    const gt = glowTex();
    // 運んでいる本が入る場所を、光の粒でそっと示す
    if (HOLD && HOLD.type === 'book') {
      const bk = HOLD.bk;
      c.save(); c.globalCompositeOperation = 'lighter';
      for (const s of slots) {
        if (s.book || !fits(bk, s)) continue;
        const r = slotRect(s), on = HOLD.cand === s, x0 = r.x - 3, y0 = r.y - 3, w = r.w + 6, h = r.h + 6, per = 2 * (w + h), n = Math.max(8, Math.round(per / (on ? 6 : 9)));
        for (let i = 0; i < n; i++) {
          let d = (i / n) * per; let x, y;
          if (d < w) { x = x0 + d; y = y0; } else if ((d -= w) < h) { x = x0 + w; y = y0 + d; } else if ((d -= h) < w) { x = x0 + w - d; y = y0 + h; } else { d -= w; x = x0; y = y0 + h - d; }
          const tw = 0.5 + 0.5 * Math.sin(T * 2.2 + i * 0.9);
          spark(c, gt, x, y, on ? 5 : 3.6, (on ? 0.55 : 0.28) + (on ? 0.4 : 0.25) * tw);
        }
        if (on) {
          const fg = c.createLinearGradient(0, r.y + r.h, 0, r.y); fg.addColorStop(0, 'rgba(255,214,140,.22)'); fg.addColorStop(1, 'rgba(255,214,140,.04)'); c.fillStyle = fg; c.fillRect(r.x, r.y, r.w, r.h);
          for (let j = 0; j < 12; j++) { const ph = ((T * 0.45 + j * 0.137) % 1 + 1) % 1, x = r.x + (((j * 0.618) % 1) * 0.9 + 0.05) * r.w, y = r.y + r.h - ph * r.h * 1.15; spark(c, gt, x, y, 3.4, Math.sin(ph * Math.PI) * 0.8); }
        }
      }
      c.restore();
    }
    if (HOLD && HOLD.type === 'log') {
      c.save(); c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 40; i++) { const [x, y] = archPt(8, i / 39), tw = 0.5 + 0.5 * Math.sin(T * 2.2 + i * 0.8); spark(c, gt, x, y, HOLD.over ? 5 : 3.6, (HOLD.over ? 0.6 : 0.3) + 0.3 * tw); }
      c.restore();
    }
    // 薪がなくなったら、スイッチをそっと示す
    if (FIRE.logs === 0 && !CH.on && !(HOLD && HOLD.type === 'log')) {
      // 線の輪ではなく、ゆっくり明滅する光の粒の輪で
      const sw = LY.sw, p = 0.5 + 0.5 * Math.sin(T * 1.6);
      c.save(); c.globalCompositeOperation = 'lighter'; spark(c, gt, sw.x, sw.y, 46 + 6 * p, 0.14 + 0.16 * p);
      for (let i = 0; i < 16; i++) { const a = i * TAU / 16 + T * 0.25; spark(c, gt, sw.x + Math.cos(a) * 30, sw.y + Math.sin(a) * 36, 3.6, 0.2 + 0.35 * (0.5 + 0.5 * Math.sin(T * 1.6 + i * 0.8))); }
      c.restore();
    }
  }
  // 本をしまった瞬間の、光の粒
  const GLINT = [];
  function glintSlot(s) {
    if (paused) return;
    const r = slotRect(s);
    GLINT.push({ ring: true, r, age: 0, life: 1.3 });
    for (let i = 0; i < 36; i++) { const ang = R(0, TAU), sp = R(12, 54); GLINT.push({ x: r.x + R(-4, r.w + 4), y: r.y + R(0, r.h), vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - R(16, 40), age: -R(0, 0.3), life: R(1.0, 1.9), sz: R(5, 11) }); }
    if (GLINT.length > 300) GLINT.splice(0, GLINT.length - 300);
  }
  function drawGlints(c) {
    if (!GLINT.length) return;
    const gt = glowTex();
    c.save(); c.globalCompositeOperation = 'lighter';
    for (const p of GLINT) {
      if (p.age < 0) continue;
      const u = p.age / p.life;
      if (p.ring) { const r = p.r, a = 0.5 * (1 - u) * (1 - u), g = c.createRadialGradient(r.x + r.w / 2, r.y + r.h / 2, 0, r.x + r.w / 2, r.y + r.h / 2, Math.max(r.w, r.h) * (0.6 + 0.5 * u)); g.addColorStop(0, `rgba(255,226,160,${a.toFixed(3)})`); g.addColorStop(1, 'rgba(255,210,140,0)'); c.fillStyle = g; c.fillRect(r.x - r.w, r.y - r.h * 0.6, r.w * 3, r.h * 2.2); continue; }
      spark(c, gt, p.x, p.y, p.sz * (1 - u * 0.4), Math.sin(Math.PI * Math.min(1, u * 2.5)) * (1 - u) * 0.95);
    }
    c.restore();
  }
  // 床に寝かせた姿（表紙が上）
  function shade(hex, a) {
    const n = parseInt(hex.slice(1), 16); let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    if (a >= 0) { r += (255 - r) * a; g += (255 - g) * a; b += (255 - b) * a; } else { r *= 1 + a; g *= 1 + a; b *= 1 + a; }
    return `rgb(${r | 0},${g | 0},${b | 0})`;
  }

  // =====================================================================
  // 動かない部分（壁・床・窓枠・暖炉・木・シャンデリアの本体）は一度だけ描いて取っておく
  // =====================================================================
  let STATIC = null;
  function buildStatic() {
    if (!STATIC) STATIC = D.createElement('canvas');
    STATIC.width = cv.width; STATIC.height = cv.height;
    const c = STATIC.getContext('2d');
    c.setTransform(dpr * k, 0, 0, dpr * k, dpr * ox, dpr * oy);
    const r = rng(3), FY = LY.FY, X0 = -ox / k - 10, X1 = (W - ox) / k + 10, Y0 = -oy / k - 10, Y1 = (H - oy) / k + 10;
    // 丸太を積んだ山小屋の壁・太い梁の天井・幅の広い床板（参考画像の雰囲気だけ。形や配置は写さない）
    drawLogWall(c, X0, X1, FY, r);
    drawCeiling(c, X0, X1, Y0, r);
    drawFloor(c, X0, X1, FY, Y1, r);
    // 窓
    drawWindow(c);
    // 石積みの暖炉
    drawFireplace(c);
    // 本棚の後ろの影と、壁のフック
    const sh = LY.shelf, s = sh.s;
    c.fillStyle = 'rgba(20,10,4,.35)'; c.fillRect(sh.x + 10 * s, sh.y + 8 * s, 290 * s, 452 * s);
    for (const xx of [75, 207]) { const hx = sh.x + xx * s, hy = sh.y + (WALL_TOP - 8) * s; c.fillStyle = '#b8924a'; c.beginPath(); c.arc(hx, hy, 4.5 * s, 0, TAU); c.fill(); c.strokeStyle = '#8a6a30'; c.lineWidth = 2 * s; c.beginPath(); c.moveTo(hx, hy); c.quadraticCurveTo(hx + 6 * s, hy + 10 * s, hx, hy + 12 * s); c.stroke(); }
    c.fillStyle = 'rgba(20,10,4,.3)'; c.fillRect(sh.x + 26 * s, sh.y + (WALL_TOP - 2) * s, 238 * s, 2 * s);
    // スイッチの板（古い真鍮の縁の、生成りの板）
    const sw = LY.sw; { const sg = c.createRadialGradient(sw.x + 3, sw.y + 4, 4, sw.x + 3, sw.y + 4, 34); sg.addColorStop(0, 'rgba(0,0,0,.35)'); sg.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = sg; c.fillRect(sw.x - 34, sw.y - 34, 70, 72); }
    { const pg = c.createLinearGradient(sw.x - 15, sw.y - 22, sw.x + 15, sw.y + 22); pg.addColorStop(0, '#b89a62'); pg.addColorStop(0.5, '#8a6c3c'); pg.addColorStop(1, '#5a4422'); c.fillStyle = pg; rrect(c, sw.x - 16, sw.y - 23, 32, 46, 6); c.fill();
      const ig = c.createLinearGradient(sw.x - 12, sw.y - 19, sw.x + 12, sw.y + 19); ig.addColorStop(0, '#efe4cc'); ig.addColorStop(1, '#c9b894'); c.fillStyle = ig; rrect(c, sw.x - 12.5, sw.y - 19.5, 25, 39, 4); c.fill(); }
    c.fillStyle = '#8a7046'; c.beginPath(); c.arc(sw.x, sw.y - 15, 1.5, 0, TAU); c.arc(sw.x, sw.y + 15, 1.5, 0, TAU); c.fill();
    // 薪のかご
    drawBasket(c);
    // 炉床のランタン
    drawLanternBody(c, LY.hLantern.x, LY.hLantern.y, LY.hLantern.s);
    // 画布の目（ごく細かな粒）：平らな塗りに見えないように
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = c.createPattern(grainTex(), 'repeat'); c.fillRect(0, 0, STATIC.width, STATIC.height); c.restore();
    // 窓の硝子の所だけ透かす（外の景色は毎回描く）
    c.save(); c.globalCompositeOperation = 'destination-out'; c.fillStyle = '#000'; for (const p of LY.panes) c.fillRect(p.x, p.y, p.w, p.h); c.restore();
    // 硝子より手前にあるもの：窓台の小物と、シャンデリア（灯のない本体）
    drawSillItems(c);
    drawChandelier(c);
    // 手前にあるもの：椅子・床のランタン・開いた本。本棚より手前に描くので、別の一枚に
    if (!FRONT) FRONT = D.createElement('canvas');
    FRONT.width = cv.width; FRONT.height = cv.height;
    const f2 = FRONT.getContext('2d'); f2.setTransform(dpr * k, 0, 0, dpr * k, dpr * ox, dpr * oy);
    drawReadBook(f2);
    drawChair(f2);
    drawLanternBody(f2, LY.flLantern.x, LY.flLantern.y, LY.flLantern.s);
    f2.save(); f2.setTransform(1, 0, 0, 1, 0, 0); f2.globalCompositeOperation = 'source-atop'; f2.fillStyle = f2.createPattern(grainTex(), 'repeat'); f2.fillRect(0, 0, FRONT.width, FRONT.height); f2.restore();
    // 暗さの地図で「いつも外の景色のまま」にする硝子の所：硝子から、手前にあるもの（椅子・シャンデリアなど）を除く
    const lw = Math.max(8, Math.round(W * 0.25)), lh = Math.max(8, Math.round(H * 0.25));
    if (!GLASSM) GLASSM = D.createElement('canvas');
    GLASSM.width = lw; GLASSM.height = lh;
    const gm = GLASSM.getContext('2d');
    gm.setTransform(k * lw / W, 0, 0, k * lh / H, ox * lw / W, oy * lh / H); gm.fillStyle = '#000'; for (const p of LY.panes) gm.fillRect(p.x, p.y, p.w, p.h);
    gm.setTransform(1, 0, 0, 1, 0, 0); gm.globalCompositeOperation = 'destination-out'; gm.drawImage(STATIC, 0, 0, lw, lh); gm.drawImage(FRONT, 0, 0, lw, lh); gm.setTransform(k * lw / W, 0, 0, k * lh / H, ox * lw / W, oy * lh / H); if (G.SnowCat) { G.SnowCat.build(LY.chair.s * k * dpr); gm.translate(LY.chair.x, LY.chair.y); gm.scale(LY.chair.s, LY.chair.s); G.SnowCat.draw(gm, 0, 0, true); } gm.setTransform(1, 0, 0, 1, 0, 0); gm.globalCompositeOperation = 'source-over';
  }
  let FRONT = null, GLASSM = null;
  let GRAIN = null;
  function grainTex() {
    if (GRAIN) return GRAIN;
    GRAIN = D.createElement('canvas'); GRAIN.width = 128; GRAIN.height = 128;
    const x = GRAIN.getContext('2d'), id = x.createImageData(128, 128), d = id.data, rr = rng(41);
    for (let i = 0; i < d.length; i += 4) { const v = rr(), lt = v > 0.5; d[i] = lt ? 255 : 30; d[i + 1] = lt ? 236 : 18; d[i + 2] = lt ? 210 : 8; d[i + 3] = Math.floor(Math.abs(v - 0.5) * 2 * 17); }
    x.putImageData(id, 0, 0);
    return GRAIN;
  }
  // 筆でなでたような、やわらかなむら（明るい・暗いをごく薄く重ねる）
  function mottle(c, x0, y0, x1, y1, n, rr, light, dark) {
    for (let i = 0; i < n; i++) {
      const x = x0 + rr() * (x1 - x0), y = y0 + rr() * (y1 - y0), rad = 30 + rr() * 110, lt = rr() < 0.5;
      const g = c.createRadialGradient(x, y, 0, x, y, rad); g.addColorStop(0, lt ? light : dark); g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g; c.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
  }
  const LOGC = ['#6a3f24', '#5e3820', '#70442a', '#643b22', '#5a351e'];
  function drawLogWall(c, X0, X1, FY, rr) {
    const CY = LY.CY;
    c.fillStyle = '#21130a'; c.fillRect(X0, CY, X1 - X0, FY - CY);
    const lh = 44;
    for (let i = 0; FY - i * lh > CY - lh; i++) {
      const yB = FY - i * lh, yT = yB - lh, base = LOGC[Math.floor(rr() * LOGC.length)];
      // 丸太のふくらみ：上の面に光、下へゆっくり陰る（輪郭線は描かない）
      const g = c.createLinearGradient(0, yT, 0, yB);
      g.addColorStop(0, shade(base, -0.35)); g.addColorStop(0.18, shade(base, 0.12)); g.addColorStop(0.42, base); g.addColorStop(0.8, shade(base, -0.3)); g.addColorStop(1, shade(base, -0.68));
      c.fillStyle = g; c.fillRect(X0, yT, X1 - X0, lh);
      // 木目：丸太にそって流れる、ゆらいだ細い線（太さも濃さもまちまち）
      for (let x = X0 + rr() * 40; x < X1; x += 30 + rr() * 60) {
        const y = yT + 7 + rr() * (lh - 14), len = 70 + rr() * 240, dark = rr() < 0.7;
        c.strokeStyle = dark ? `rgba(30,14,6,${(0.1 + rr() * 0.18).toFixed(3)})` : `rgba(255,214,160,${(0.03 + rr() * 0.05).toFixed(3)})`; c.lineWidth = 0.5 + rr() * 1.3;
        c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x + len * 0.3, y + (rr() - 0.5) * 5, x + len * 0.7, y + (rr() - 0.5) * 5, x + len, y + (rr() - 0.5) * 3); c.stroke();
      }
      // 節と、乾いて割れた筋
      for (let x = X0 + rr() * 300; x < X1; x += 220 + rr() * 380) {
        const y = yT + lh * (0.35 + rr() * 0.3), rx = 4 + rr() * 6, kg = c.createRadialGradient(x, y, 0, x, y, rx * 2.2);
        kg.addColorStop(0, 'rgba(28,12,4,.6)'); kg.addColorStop(0.45, 'rgba(40,18,6,.25)'); kg.addColorStop(1, 'rgba(40,18,6,0)');
        c.save(); c.translate(x, y); c.scale(1, 0.48); c.translate(-x, -y); c.fillStyle = kg; c.fillRect(x - rx * 2.2, y - rx * 2.2, rx * 4.4, rx * 4.4); c.restore();
        if (rr() < 0.5) { const cl = 30 + rr() * 90; c.strokeStyle = 'rgba(14,6,2,.35)'; c.lineWidth = 0.9 + rr(); c.beginPath(); c.moveTo(x + 10, y + 2); c.quadraticCurveTo(x + cl * 0.5, y + 3 + rr() * 2, x + cl, y + 1); c.stroke(); }
      }
      // 丸太と丸太のすき間：深い影に、しっくいがかすかにのぞく
      const jg = c.createLinearGradient(0, yT - 3, 0, yT + 5); jg.addColorStop(0, 'rgba(8,3,0,.55)'); jg.addColorStop(0.5, 'rgba(150,120,88,.16)'); jg.addColorStop(1, 'rgba(8,3,0,0)');
      c.fillStyle = jg; c.fillRect(X0, yT - 3, X1 - X0, 8);
    }
    mottle(c, X0, CY, X1, FY, 80, rr, 'rgba(255,200,140,.04)', 'rgba(14,6,2,.1)');
    // 幅木
    const g = c.createLinearGradient(0, FY - 18, 0, FY + 2); g.addColorStop(0, '#3e2614'); g.addColorStop(0.2, '#2e1c0e'); g.addColorStop(1, '#170c06');
    c.fillStyle = g; c.fillRect(X0, FY - 18, X1 - X0, 20);
  }
  // 天井：太い梁が手前へのびる。奥の壁で横の梁（桁）に乗る。梁の下の面だけが、下からの火の色をうける
  function drawCeiling(c, X0, X1, Y0, rr) {
    const CY = LY.CY, vp = LY.vp;
    let g = c.createLinearGradient(0, Y0, 0, CY); g.addColorStop(0, '#0b0604'); g.addColorStop(1, '#1e110a');
    c.fillStyle = g; c.fillRect(X0, Y0, X1 - X0, CY - Y0 + 4);
    // 天井板（手前ほど幅が広い）
    for (let i = 0, y = CY - 4; y > Y0; i++) {
      const step = 9 + i * 4.5; y -= step;
      const jg = c.createLinearGradient(0, y - 1.5, 0, y + 3 + i * 0.4); jg.addColorStop(0, 'rgba(0,0,0,0)'); jg.addColorStop(0.4, `rgba(0,0,0,${(0.3 + rr() * 0.2).toFixed(3)})`); jg.addColorStop(1, 'rgba(255,200,150,.03)');
      c.fillStyle = jg; c.fillRect(X0, y - 1.5, X1 - X0, 4.5 + i * 0.4);
    }
    mottle(c, X0, Y0, X1, CY, 18, rr, 'rgba(255,190,130,.025)', 'rgba(0,0,0,.12)');
    // 手前へのびる梁（遠近）
    const sc = (y) => (y - vp.y) / (CY - vp.y), xAt = (x0, y) => vp.x + (x0 - vp.x) * sc(y);
    const sp = LY.port ? 250 : 250, bw = LY.port ? 70 : 76, x0s = vp.x - Math.ceil((vp.x - X0) / sc(Y0) / sp + 1) * sp;
    for (let xb = x0s + sp * 0.5; xb < vp.x + (X1 - vp.x) / sc(Y0) + sp; xb += sp) {
      const L0 = xb - bw / 2, R0 = xb + bw / 2, side = xb > vp.x ? -1 : 1, dep = 30;
      const pts = (xx) => [[xAt(xx, CY), CY], [xAt(xx, Y0), Y0]];
      // 側面（中央を向いた面。暗い）
      const se = side < 0 ? L0 : R0;
      const [a0, a1] = pts(se), so = (y) => side * dep * sc(y) * 0.55;
      c.fillStyle = '#1e110a'; c.beginPath(); c.moveTo(a0[0], a0[1]); c.lineTo(a1[0], a1[1]); c.lineTo(a1[0] + so(Y0), a1[1] - dep * sc(Y0) * 0.3); c.lineTo(a0[0] + so(CY), a0[1]); c.closePath(); c.fill();
      // 下の面（火の色をうけて、ふちが少し明るい）
      const [l0, l1] = pts(L0), [r0, r1] = pts(R0);
      const bg = c.createLinearGradient(l1[0], 0, r1[0], 0); bg.addColorStop(0, '#3a2312'); bg.addColorStop(0.2, '#6a4426'); bg.addColorStop(0.6, '#7a4f2d'); bg.addColorStop(1, '#3a2212');
      c.fillStyle = bg; c.beginPath(); c.moveTo(l0[0], l0[1]); c.lineTo(l1[0], l1[1]); c.lineTo(r1[0], r1[1]); c.lineTo(r0[0], r0[1]); c.closePath(); c.fill();
      c.save(); c.clip();
      // 斧の削り跡と木目（梁にそって）
      for (let j = 0; j < 9; j++) { const u = rr(), ya = CY - rr() * 40, yb = Y0; c.strokeStyle = `rgba(20,10,4,${(0.18 + rr() * 0.25).toFixed(3)})`; c.lineWidth = 0.6 + rr() * 1.6; c.beginPath(); c.moveTo(xAt(L0 + u * bw, ya), ya); c.lineTo(xAt(L0 + u * bw + (rr() - 0.5) * 4, yb), yb); c.stroke(); }
      for (let j = 0; j < 4; j++) { const y = Y0 + rr() * (CY - Y0), xm = xAt(xb, y), wv = bw * sc(y), hg = c.createRadialGradient(xm, y, 0, xm, y, wv * 0.9); hg.addColorStop(0, rr() < 0.5 ? 'rgba(255,200,140,.06)' : 'rgba(0,0,0,.18)'); hg.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = hg; c.fillRect(xm - wv, y - wv, wv * 2, wv * 2); }
      // 奥ほど暗い
      const dg = c.createLinearGradient(0, CY, 0, Y0); dg.addColorStop(0, 'rgba(6,3,1,.5)'); dg.addColorStop(0.5, 'rgba(6,3,1,0)'); dg.addColorStop(1, 'rgba(6,3,1,.15)'); c.fillStyle = dg; c.fillRect(X0, Y0, X1 - X0, CY - Y0);
      c.restore();
    }
    // 奥の壁の上の、横の梁（桁）
    g = c.createLinearGradient(0, CY - 10, 0, CY + 40); g.addColorStop(0, '#3a2414'); g.addColorStop(0.15, '#5c3b21'); g.addColorStop(0.55, '#3e2715'); g.addColorStop(1, '#170d06');
    c.fillStyle = g; c.fillRect(X0, CY - 10, X1 - X0, 50);
    for (let x = X0 + rr() * 30; x < X1; x += 40 + rr() * 70) { const y = CY + rr() * 34, len = 100 + rr() * 260; c.strokeStyle = `rgba(22,10,4,${(0.15 + rr() * 0.22).toFixed(3)})`; c.lineWidth = 0.6 + rr() * 1.2; c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x + len * 0.4, y + (rr() - 0.5) * 4, x + len * 0.6, y + (rr() - 0.5) * 4, x + len, y); c.stroke(); }
    g = c.createLinearGradient(0, CY + 40, 0, CY + 90); g.addColorStop(0, 'rgba(0,0,0,.5)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.fillRect(X0, CY + 40, X1 - X0, 50);
  }
  // 床：幅の広い板が、手前へ向かって広がる。継ぎ目と、板ごとの色の違い、ろうを引いたつや
  function drawFloor(c, X0, X1, FY, Y1, rr) {
    const vp = LY.vp, yB = Math.max(Y1, LY.SH) + 10, sc = (y) => (y - vp.y) / (FY - vp.y), xAt = (x0, y) => vp.x + (x0 - vp.x) * sc(y);
    let g = c.createLinearGradient(0, FY, 0, yB); g.addColorStop(0, '#2e1a0d'); g.addColorStop(0.35, '#4a2c16'); g.addColorStop(1, '#5a361c');
    c.fillStyle = g; c.fillRect(X0, FY, X1 - X0, yB - FY);
    const bw = LY.port ? 44 : 50, sB = sc(yB), xs = vp.x + (X0 - vp.x) / sB - bw * 2, xe = vp.x + (X1 - vp.x) / sB + bw * 2;
    const COLS = ['#5c361c', '#523019', '#663d21', '#57331b', '#6b4225', '#4c2c16', '#61391e'];
    for (let x0 = vp.x + Math.floor((xs - vp.x) / bw) * bw; x0 < xe; x0 += bw) {
      const x1 = x0 + bw;
      let y = FY;
      while (y < yB) {
        const ye = Math.min(yB, y + (50 + rr() * 150) * sc(y) * (LY.port ? 1.3 : 1));
        const col = COLS[Math.floor(rr() * COLS.length)];
        c.save(); c.beginPath(); c.moveTo(xAt(x0, y), y); c.lineTo(xAt(x1, y), y); c.lineTo(xAt(x1, ye), ye); c.lineTo(xAt(x0, ye), ye); c.closePath();
        const pg = c.createLinearGradient(xAt(x0, ye), 0, xAt(x1, ye), 0); pg.addColorStop(0, shade(col, -0.12)); pg.addColorStop(0.5, shade(col, 0.05)); pg.addColorStop(1, shade(col, -0.18));
        c.fillStyle = pg; c.fill(); c.clip();
        // 木目：板にそって
        for (let j = 0; j < 4; j++) { const u = 0.12 + rr() * 0.76, w0 = (rr() - 0.5) * 0.08; c.strokeStyle = rr() < 0.75 ? `rgba(24,10,3,${(0.1 + rr() * 0.16).toFixed(3)})` : `rgba(255,206,150,${(0.03 + rr() * 0.04).toFixed(3)})`; c.lineWidth = (0.5 + rr() * 1.1) * sc(ye); c.beginPath(); c.moveTo(xAt(x0 + bw * u, y), y); c.quadraticCurveTo(xAt(x0 + bw * (u + w0), (y + ye) / 2), (y + ye) / 2, xAt(x0 + bw * (u + w0 * 0.5), ye), ye); c.stroke(); }
        // 継ぎ目（板の端）
        const jg = c.createLinearGradient(0, ye - 3 * sc(ye), 0, ye + 1); jg.addColorStop(0, 'rgba(10,4,1,0)'); jg.addColorStop(1, 'rgba(10,4,1,.55)'); c.fillStyle = jg; c.fillRect(xAt(x0, ye) - 4, ye - 3 * sc(ye), xAt(x1, ye) - xAt(x0, ye) + 8, 3 * sc(ye) + 1);
        c.restore();
        y = ye;
      }
      // 板と板のあいだ：暗いすき間と、となりの板のふちの、かすかな光
      c.fillStyle = 'rgba(10,4,1,.6)'; c.beginPath(); c.moveTo(xAt(x1, FY) - 0.5, FY); c.lineTo(xAt(x1, yB) - 0.5 * sB, yB); c.lineTo(xAt(x1, yB) + 1.6 * sB, yB); c.lineTo(xAt(x1, FY) + 0.9, FY); c.closePath(); c.fill();
      c.fillStyle = 'rgba(255,214,170,.05)'; c.beginPath(); c.moveTo(xAt(x1, FY) + 0.9, FY); c.lineTo(xAt(x1, yB) + 1.6 * sB, yB); c.lineTo(xAt(x1, yB) + 3 * sB, yB); c.lineTo(xAt(x1, FY) + 1.5, FY); c.closePath(); c.fill();
    }
    // 奥（壁ぎわ）ほど暗い
    g = c.createLinearGradient(0, FY, 0, FY + (LY.port ? 260 : 180)); g.addColorStop(0, 'rgba(6,2,0,.55)'); g.addColorStop(1, 'rgba(6,2,0,0)');
    c.fillStyle = g; c.fillRect(X0, FY, X1 - X0, LY.port ? 260 : 180);
    mottle(c, X0, FY, X1, Y1, 34, rr, 'rgba(255,200,140,.035)', 'rgba(14,6,2,.09)');
  }
  // 窓：カーテンはなし。丸太の壁の厚みに沈んだ、太い木枠の大きな窓。窓台は厚い板
  function drawWindow(c) {
    const w = LY.win, st = LY.sillTop, rr = rng(19);
    // 窓のまわりの壁は、外の明るさとくらべて暗く沈む
    const cxw = w.x + w.w / 2, cyw = w.y + w.h / 2, sg = c.createRadialGradient(cxw, cyw, Math.min(w.w, w.h) * 0.45, cxw, cyw, Math.max(w.w, w.h) * 0.95);
    sg.addColorStop(0, 'rgba(6,3,1,.55)'); sg.addColorStop(1, 'rgba(6,3,1,0)'); c.fillStyle = sg; c.fillRect(w.x - w.w * 0.6, w.y - w.h * 0.6, w.w * 2.2, w.h * 2.2);
    // 外枠：荒く削った太い木
    const F = 36, fx0 = w.x - F, fy0 = w.y - F - 4, fw = w.w + F * 2, fh = w.h + F + 14;
    let g = c.createLinearGradient(fx0, 0, fx0 + fw, 0); g.addColorStop(0, '#3a2414'); g.addColorStop(0.5, '#4a2f1a'); g.addColorStop(1, '#2a180c');
    c.fillStyle = g; c.fillRect(fx0, fy0, fw, fh);
    c.save(); c.beginPath(); c.rect(fx0, fy0, fw, fh); c.clip();
    for (let i = 0; i < 46; i++) {
      const vert = i % 2, x = fx0 + rr() * fw, y = fy0 + rr() * fh, len = 40 + rr() * 140;
      c.strokeStyle = rr() < 0.75 ? `rgba(18,8,3,${(0.15 + rr() * 0.25).toFixed(3)})` : `rgba(255,206,150,${(0.03 + rr() * 0.05).toFixed(3)})`; c.lineWidth = 0.5 + rr() * 1.3;
      c.beginPath(); c.moveTo(x, y); if (vert) c.quadraticCurveTo(x + (rr() - 0.5) * 3, y + len / 2, x + (rr() - 0.5) * 2, y + len); else c.quadraticCurveTo(x + len / 2, y + (rr() - 0.5) * 3, x + len, y + (rr() - 0.5) * 2); c.stroke();
    }
    mottle(c, fx0, fy0, fx0 + fw, fy0 + fh, 10, rr, 'rgba(255,200,140,.05)', 'rgba(0,0,0,.2)');
    c.restore();
    // 壁の厚み（硝子のまわりの内がわ）：外の雪あかりで、ふちだけ青白く
    const rv = 18;
    const face = (pts, c0, c1, gx0, gy0, gx1, gy1) => { const fg = c.createLinearGradient(gx0, gy0, gx1, gy1); fg.addColorStop(0, c0); fg.addColorStop(1, c1); c.fillStyle = fg; c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) c.lineTo(p[0], p[1]); c.closePath(); c.fill(); };
    face([[w.x - rv, w.y - rv], [w.x + w.w + rv, w.y - rv], [w.x + w.w, w.y], [w.x, w.y]], '#120a05', '#3a3644', 0, w.y - rv, 0, w.y);
    face([[w.x - rv, w.y - rv], [w.x, w.y], [w.x, w.y + w.h], [w.x - rv, w.y + w.h + 6]], '#140b06', '#46424f', w.x - rv, 0, w.x, 0);
    face([[w.x + w.w + rv, w.y - rv], [w.x + w.w, w.y], [w.x + w.w, w.y + w.h], [w.x + w.w + rv, w.y + w.h + 6]], '#0e0804', '#3a3644', w.x + w.w + rv, 0, w.x + w.w, 0);
    // 桟（硝子を切り抜いたあとに残る所）：濃い木、外の光でふちがわずかに明るい
    g = c.createLinearGradient(w.x, 0, w.x + w.w, 0); g.addColorStop(0, '#2a190d'); g.addColorStop(0.5, '#3a2414'); g.addColorStop(1, '#24150a');
    c.fillStyle = g; c.fillRect(w.x, w.y, w.w, w.h);
    for (const p of LY.panes) { const pg = c.createLinearGradient(0, p.y - 10, 0, p.y + 2); pg.addColorStop(0, 'rgba(170,186,220,0)'); pg.addColorStop(1, 'rgba(170,186,220,.18)'); c.fillStyle = pg; c.fillRect(p.x - 6, p.y - 10, p.w + 12, 12); }
    // 窓台：厚い板。手前のふちに、部屋の火の色
    c.fillStyle = 'rgba(8,3,0,.5)'; c.fillRect(w.x - 52, st + 16, w.w + 104, 18);
    g = c.createLinearGradient(0, st - 4, 0, st + 22); g.addColorStop(0, '#5e3c22'); g.addColorStop(0.3, '#4a2e19'); g.addColorStop(0.75, '#352011'); g.addColorStop(1, '#1e1108');
    c.fillStyle = g; c.fillRect(w.x - 56, st - 4, w.w + 112, 26);
    const sl = c.createLinearGradient(0, st - 4, 0, st + 2); sl.addColorStop(0, 'rgba(200,214,240,.22)'); sl.addColorStop(1, 'rgba(200,214,240,0)'); c.fillStyle = sl; c.fillRect(w.x - 56, st - 4, w.w + 112, 6);
    for (let i = 0; i < 6; i++) { const y = st + 2 + rr() * 16, x = w.x - 50 + rr() * 60; c.strokeStyle = `rgba(16,7,2,${(0.2 + rr() * 0.2).toFixed(3)})`; c.lineWidth = 0.6 + rr(); c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x + w.w * 0.3, y + (rr() - 0.5) * 3, x + w.w * 0.6, y + (rr() - 0.5) * 3, x + w.w + 40, y); c.stroke(); }
  }
  // ろうそくの本体（火は毎回 drawLights で）。jar：硝子の器に入ったもの
  function drawCandleBody(c, cd, jar) {
    const r = cd.r, x = cd.x, y = cd.y, h = cd.h;
    const sh = c.createRadialGradient(x + 3, y, 0, x + 3, y, r * 3); sh.addColorStop(0, 'rgba(6,2,0,.5)'); sh.addColorStop(1, 'rgba(6,2,0,0)');
    c.save(); c.translate(x + 3, y); c.scale(1, 0.28); c.translate(-x - 3, -y); c.fillStyle = sh; c.fillRect(x - r * 3, y - r * 3, r * 6 + 6, r * 6); c.restore();
    // ろう：光が中から透けるように、上ほど明るく温かい
    const g = c.createLinearGradient(x - r, 0, x + r, 0); g.addColorStop(0, '#9c8a6c'); g.addColorStop(0.3, '#eadcbc'); g.addColorStop(0.62, '#dccaa4'); g.addColorStop(1, '#7e6c52');
    c.fillStyle = g; rrect(c, x - r, y - h, r * 2, h, 1.5); c.fill();
    const tg = c.createLinearGradient(0, y - h, 0, y - h + Math.min(h, 22)); tg.addColorStop(0, 'rgba(255,214,150,.55)'); tg.addColorStop(1, 'rgba(255,200,130,0)'); c.fillStyle = tg; c.fillRect(x - r, y - h, r * 2, Math.min(h, 22));
    // とけたふちと、たれたろう
    c.fillStyle = '#f3e6c8'; c.beginPath(); c.ellipse(x, y - h, r, r * 0.3, 0, 0, TAU); c.fill();
    c.fillStyle = 'rgba(150,120,80,.45)'; c.beginPath(); c.ellipse(x, y - h + 0.4, r * 0.62, r * 0.17, 0, 0, TAU); c.fill();
    const rr = rng(Math.floor(x * 3 + h)); for (let i = 0; i < 2; i++) { const dx = x - r * 0.5 + rr() * r, dl = 4 + rr() * Math.min(14, h * 0.4); const dg = c.createLinearGradient(0, y - h, 0, y - h + dl); dg.addColorStop(0, 'rgba(250,240,218,.9)'); dg.addColorStop(1, 'rgba(240,226,196,.3)'); c.fillStyle = dg; rrect(c, dx - 1.3, y - h, 2.6, dl, 1.3); c.fill(); }
    c.strokeStyle = 'rgba(30,18,10,.8)'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(x, y - h); c.lineTo(x + 0.4, y - h - 3.5); c.stroke();
    if (jar) {
      const jg = c.createLinearGradient(x - r - 5, 0, x + r + 5, 0); jg.addColorStop(0, 'rgba(210,222,240,.22)'); jg.addColorStop(0.18, 'rgba(210,222,240,.05)'); jg.addColorStop(0.8, 'rgba(210,222,240,.04)'); jg.addColorStop(1, 'rgba(210,222,240,.18)');
      c.fillStyle = jg; rrect(c, x - r - 5, y - h - 8, r * 2 + 10, h + 8, 3); c.fill();
      c.fillStyle = 'rgba(235,242,255,.22)'; c.beginPath(); c.ellipse(x, y - h - 8, r + 5, 2.2, 0, 0, TAU); c.fill();
    }
  }
  function drawSillItems(c) { for (const cd of LY.candles) if (cd.sill) drawCandleBody(c, cd, true); }
  // 床に開いた本：暖炉の前に、開いたまま置かれた本と、ばらけた紙が二枚。ここに触れると言葉が読める
  function drawReadBook(c) {
    const r = LY.readBook, cxm = r.x + r.w / 2, cym = r.y + r.h / 2, W2 = r.w, H2 = r.w * 0.66, sq = r.h / H2 * 0.92, rr = rng(63);
    // 床に落ちる影
    const sg = c.createRadialGradient(cxm + 8, cym + 6, 0, cxm + 8, cym + 6, W2 * 0.75); sg.addColorStop(0, 'rgba(8,3,0,.55)'); sg.addColorStop(1, 'rgba(8,3,0,0)');
    c.save(); c.translate(cxm, cym); c.scale(1, sq * 0.7); c.translate(-cxm, -cym); c.fillStyle = sg; c.fillRect(cxm - W2, cym - W2, W2 * 2, W2 * 2); c.restore();
    const sheet = (x, y, w, h, rot) => {
      c.save(); c.translate(x, y); c.scale(1, sq); c.rotate(rot);
      c.fillStyle = 'rgba(6,2,0,.35)'; c.fillRect(-w / 2 + 3, -h / 2 + 4, w, h);
      const pg = c.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2); pg.addColorStop(0, '#efe5cd'); pg.addColorStop(1, '#cdbd9a'); c.fillStyle = pg; c.fillRect(-w / 2, -h / 2, w, h);
      for (let i = 0; i < 9; i++) { const yy = -h / 2 + 10 + i * (h - 18) / 8; let xx = -w / 2 + 8; while (xx < w / 2 - 14) { const ln = 6 + rr() * 16; c.strokeStyle = `rgba(60,44,30,${(0.16 + rr() * 0.16).toFixed(3)})`; c.lineWidth = 0.8 + rr() * 0.5; c.beginPath(); c.moveTo(xx, yy); c.quadraticCurveTo(xx + ln / 2, yy + (rr() - 0.5) * 2.4, xx + ln, yy + (rr() - 0.5)); c.stroke(); xx += ln + 3 + rr() * 4; } }
      c.restore();
    };
    sheet(cxm - W2 * 0.62, cym + 10, W2 * 0.5, W2 * 0.64, -0.35);
    sheet(cxm + W2 * 0.55, cym + 14, W2 * 0.48, W2 * 0.62, 0.42);
    c.save(); c.translate(cxm, cym); c.scale(1, sq); c.rotate(-0.06);
    // 表紙の板
    c.fillStyle = '#3e1812'; rrect(c, -W2 / 2 - 5, -H2 / 2 - 4, W2 + 10, H2 + 9, 3); c.fill();
    // 紙の束の厚み（手前のふち）
    c.fillStyle = '#cbbb98'; c.fillRect(-W2 / 2 + 1, H2 / 2 - 3, W2 - 2, 6);
    for (let i = 0; i < 4; i++) { c.fillStyle = `rgba(120,96,62,${(0.25 + i * 0.08).toFixed(3)})`; c.fillRect(-W2 / 2 + 2, H2 / 2 - 2 + i * 1.4, W2 - 4, 0.5); }
    for (const sd of [-1, 1]) {
      const ex = sd * (W2 / 2 - 2);
      c.beginPath(); c.moveTo(0, -H2 / 2 + 3); c.quadraticCurveTo(sd * W2 * 0.22, -H2 / 2 - 7, ex, -H2 / 2 + 1); c.lineTo(ex, H2 / 2 - 1); c.quadraticCurveTo(sd * W2 * 0.22, H2 / 2 - 6, 0, H2 / 2 + 1); c.closePath();
      const pg = c.createLinearGradient(0, 0, ex, 0); pg.addColorStop(0, '#8e7a58'); pg.addColorStop(0.16, '#e3d5b6'); pg.addColorStop(0.6, '#f3eadb'); pg.addColorStop(1, '#d8c8a6');
      c.fillStyle = pg; c.fill();
      // 文字の行（細く、ことばのかたまりごとに途切れる）
      for (let i = 0; i < 10; i++) {
        const yy = -H2 / 2 + 12 + i * (H2 - 24) / 9; let u = 0.14;
        while (u < 0.88) { const du = 0.06 + rr() * 0.14, x0 = sd * W2 / 2 * u, x1 = sd * W2 / 2 * Math.min(0.88, u + du), bow = -3 * (1 - u) * (1 - Math.abs(yy) / H2); c.strokeStyle = `rgba(58,42,28,${(0.22 + rr() * 0.14).toFixed(3)})`; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x0, yy + bow); c.lineTo(x1, yy + bow * 0.8); c.stroke(); u += du + 0.03; }
      }
    }
    // のどの影と、しおりのひも
    const gg = c.createLinearGradient(-10, 0, 10, 0); gg.addColorStop(0, 'rgba(40,24,10,0)'); gg.addColorStop(0.5, 'rgba(40,24,10,.45)'); gg.addColorStop(1, 'rgba(40,24,10,0)'); c.fillStyle = gg; c.fillRect(-10, -H2 / 2, 20, H2);
    c.strokeStyle = '#8e2620'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(1, -H2 / 2 + 4); c.bezierCurveTo(8, 0, -4, H2 * 0.3, 6, H2 / 2 + 16); c.stroke();
    c.restore();
  }
  // ランタン：黒い鉄の枠に、灯のうつる硝子。灯の光は毎回 drawLights で。y は底
  function drawLanternBody(c, x, y, s) {
    c.save(); c.translate(x, y); c.scale(s, s);
    const sh = c.createRadialGradient(4, 0, 0, 4, 0, 26); sh.addColorStop(0, 'rgba(6,2,0,.6)'); sh.addColorStop(1, 'rgba(6,2,0,0)'); c.save(); c.scale(1, 0.25); c.fillStyle = sh; c.fillRect(-24, -26, 56, 52); c.restore();
    // 硝子（中の灯で、あたたかく）
    const gg = c.createRadialGradient(0, -22, 1, 0, -24, 22); gg.addColorStop(0, 'rgba(255,230,170,.95)'); gg.addColorStop(0.35, 'rgba(240,160,80,.7)'); gg.addColorStop(1, 'rgba(110,50,18,.75)');
    c.fillStyle = gg; c.fillRect(-11, -44, 22, 38);
    c.fillStyle = '#f2e4c6'; rrect(c, -3.5, -22, 7, 15, 1.5); c.fill();
    // 鉄の柱と屋根・台（ふちに灯の色）
    const post = (px) => { const pg = c.createLinearGradient(px - 1.6, 0, px + 1.6, 0); pg.addColorStop(0, '#0e0906'); pg.addColorStop(px < 0 ? 1 : 0, 'rgba(200,110,50,.9)'); c.fillStyle = pg; c.fillRect(px - 1.6, -45, 3.2, 40); };
    post(-12); post(12); c.fillStyle = 'rgba(14,9,6,.85)'; c.fillRect(-0.7, -44, 1.4, 38);
    let g = c.createLinearGradient(0, -8, 0, 0); g.addColorStop(0, 'rgba(190,100,40,.8)'); g.addColorStop(0.3, '#2a1d14'); g.addColorStop(1, '#0c0805'); c.fillStyle = g; rrect(c, -15, -8, 30, 8, 2); c.fill();
    g = c.createLinearGradient(0, -58, 0, -44); g.addColorStop(0, '#2a1f17'); g.addColorStop(0.8, '#120c08'); g.addColorStop(1, 'rgba(200,110,50,.8)'); c.fillStyle = g;
    c.beginPath(); c.moveTo(-15, -44); c.quadraticCurveTo(-8, -52, 0, -58); c.quadraticCurveTo(8, -52, 15, -44); c.closePath(); c.fill();
    c.strokeStyle = '#1c140e'; c.lineWidth = 1.8; c.beginPath(); c.arc(0, -63, 5, Math.PI * 0.85, Math.PI * 2.15); c.stroke();
    c.restore();
  }
  // 毛皮（羊の毛皮）：やわらかな塗りの上に、短い毛の筆あとをたくさん重ねる。光は左（暖炉）から
  function fur(c, blobs, rr, n) {
    for (const [x, y, rx, ry] of blobs) { c.save(); c.translate(x, y); c.scale(1, ry / rx); const g = c.createRadialGradient(-rx * 0.35, -rx * 0.35, 0, 0, 0, rx * 1.08); g.addColorStop(0, 'rgba(232,218,192,1)'); g.addColorStop(0.55, 'rgba(196,176,146,1)'); g.addColorStop(0.85, 'rgba(150,130,104,.92)'); g.addColorStop(1, 'rgba(120,100,78,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, rx * 1.08, 0, TAU); c.fill(); c.restore(); }
    let mx0 = 1e9, mx1 = -1e9; for (const b of blobs) { mx0 = Math.min(mx0, b[0] - b[2]); mx1 = Math.max(mx1, b[0] + b[2]); }
    c.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const b = blobs[Math.floor(rr() * blobs.length)], a = rr() * TAU, d = Math.sqrt(rr()) * 1.05, x = b[0] + Math.cos(a) * b[2] * d, y = b[1] + Math.sin(a) * b[3] * d;
      const L = 3 + rr() * 7, ang = Math.PI / 2 + (rr() - 0.5) * 1.8, lit = 1 - (x - mx0) / Math.max(1, mx1 - mx0), v = rr();
      c.strokeStyle = v < 0.5 + lit * 0.25 ? `rgba(252,${(236 - lit * 8) | 0},${(206 - lit * 20) | 0},${(0.22 + rr() * 0.38).toFixed(3)})` : v < 0.9 ? `rgba(170,150,122,${(0.25 + rr() * 0.3).toFixed(3)})` : `rgba(70,56,42,${(0.3 + rr() * 0.3).toFixed(3)})`;
      c.lineWidth = 0.6 + rr() * 1.2;
      c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(ang) * L * 0.5 + (rr() - 0.5) * 3, y + Math.sin(ang) * L * 0.5, x + Math.cos(ang) * L, y + Math.sin(ang) * L); c.stroke();
    }
  }
  // 赤い椅子：深い赤のベルベットの、ひじ掛けのある椅子。暖炉のほうを向いている（前は左）。背と、ひじ掛けに羊の毛皮
  function drawChair(c) {
    const ch = LY.chair, s = ch.s, rr = rng(77);
    c.save(); c.translate(ch.x, ch.y); c.scale(s, s);
    let g = c.createRadialGradient(0, 0, 10, 0, 0, 190); g.addColorStop(0, 'rgba(6,2,0,.7)'); g.addColorStop(1, 'rgba(6,2,0,0)');
    c.save(); c.scale(1, 0.17); c.fillStyle = g; c.fillRect(-190, -190, 380, 380); c.restore();
    const tuft = (x, y) => { const tg = c.createRadialGradient(x, y, 0, x, y, 9); tg.addColorStop(0, 'rgba(20,2,2,.45)'); tg.addColorStop(1, 'rgba(20,2,2,0)'); c.fillStyle = tg; c.fillRect(x - 9, y - 9, 18, 18); const hg = c.createRadialGradient(x - 2, y + 6, 0, x - 2, y + 6, 7); hg.addColorStop(0, 'rgba(255,150,110,.12)'); hg.addColorStop(1, 'rgba(255,150,110,0)'); c.fillStyle = hg; c.fillRect(x - 9, y, 14, 14); };
    const nap = (x0, y0, x1, y1, n) => { for (let i = 0; i < n; i++) { const x = x0 + rr() * (x1 - x0), y = y0 + rr() * (y1 - y0), rad = 8 + rr() * 26, mg = c.createRadialGradient(x, y, 0, x, y, rad); mg.addColorStop(0, rr() < 0.45 ? 'rgba(255,150,120,.07)' : 'rgba(10,0,0,.14)'); mg.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = mg; c.fillRect(x - rad, y - rad, rad * 2, rad * 2); } };
    // 背もたれ
    c.beginPath(); c.moveTo(34, -130); c.bezierCurveTo(26, -232, 40, -318, 96, -330); c.bezierCurveTo(142, -336, 156, -300, 154, -250); c.lineTo(150, -130); c.closePath();
    g = c.createLinearGradient(28, 0, 156, 0); g.addColorStop(0, '#8e3024'); g.addColorStop(0.3, '#661a17'); g.addColorStop(0.72, '#430f0e'); g.addColorStop(1, '#220707');
    c.fillStyle = g; c.fill(); c.save(); c.clip(); nap(30, -335, 156, -130, 26);
    for (const [tx, ty] of [[70, -286], [112, -292], [62, -238], [104, -244], [140, -250], [84, -196], [126, -200]]) tuft(tx, ty);
    const rg = c.createLinearGradient(0, -336, 0, -300); rg.addColorStop(0, 'rgba(255,150,110,.2)'); rg.addColorStop(1, 'rgba(255,150,110,0)'); c.fillStyle = rg; c.fillRect(20, -340, 140, 40);
    c.restore();
    // 背にかけた毛皮
    fur(c, [[104, -322, 52, 18], [86, -294, 44, 30], [72, -254, 38, 32], [62, -214, 32, 22]], rr, 380);
    // 向こうのひじ掛け
    g = c.createLinearGradient(0, -190, 0, -164); g.addColorStop(0, '#5a1715'); g.addColorStop(1, '#2a0808'); c.fillStyle = g; c.beginPath(); c.ellipse(-26, -176, 80, 13, -0.02, 0, TAU); c.fill();
    // 座面のクッション
    c.beginPath(); c.moveTo(-104, -170); c.quadraticCurveTo(-20, -186, 66, -178); c.lineTo(60, -148); c.quadraticCurveTo(-20, -156, -108, -146); c.closePath();
    g = c.createLinearGradient(0, -186, 0, -146); g.addColorStop(0, '#b4473a'); g.addColorStop(1, '#6a1a18'); c.fillStyle = g; c.fill();
    // 背に立てかけたクッション（くすんだ赤に、古い金の小さな模様）
    c.save(); c.translate(42, -214); c.rotate(-0.28);
    c.beginPath(); c.moveTo(-34, -30); c.quadraticCurveTo(0, -38, 34, -30); c.quadraticCurveTo(40, 0, 34, 30); c.quadraticCurveTo(0, 36, -34, 30); c.quadraticCurveTo(-40, 0, -34, -30); c.closePath();
    g = c.createRadialGradient(-10, -10, 2, 0, 0, 44); g.addColorStop(0, '#a3382e'); g.addColorStop(0.6, '#6e1d1a'); g.addColorStop(1, '#3a0d0c'); c.fillStyle = g; c.fill();
    c.save(); c.clip(); for (let i = 0; i < 16; i++) { const px = -28 + (i % 4) * 18 + ((i >> 2) % 2) * 9, py = -24 + (i >> 2) * 16, pg = c.createRadialGradient(px, py, 0, px, py, 5); pg.addColorStop(0, 'rgba(214,170,96,.32)'); pg.addColorStop(1, 'rgba(214,170,96,0)'); c.fillStyle = pg; c.fillRect(px - 5, py - 5, 10, 10); } c.restore();
    c.restore();
    // 手前のひじ掛け（横の面）
    c.beginPath(); c.moveTo(-112, -150); c.bezierCurveTo(-118, -176, -98, -192, -76, -188); c.lineTo(84, -192); c.bezierCurveTo(106, -192, 114, -172, 106, -150); c.lineTo(112, -44); c.lineTo(-116, -44); c.closePath();
    g = c.createLinearGradient(0, -192, 0, -44); g.addColorStop(0, '#a63e34'); g.addColorStop(0.1, '#7e241f'); g.addColorStop(0.5, '#561513'); g.addColorStop(1, '#2a0807');
    c.fillStyle = g; c.fill(); c.save(); c.clip();
    g = c.createLinearGradient(-116, 0, 112, 0); g.addColorStop(0, 'rgba(255,120,60,.2)'); g.addColorStop(0.4, 'rgba(255,120,60,0)'); g.addColorStop(1, 'rgba(0,0,0,.35)'); c.fillStyle = g; c.fillRect(-120, -200, 240, 160);
    g = c.createLinearGradient(0, -170, 0, -146); g.addColorStop(0, 'rgba(10,0,0,0)'); g.addColorStop(0.5, 'rgba(10,0,0,.28)'); g.addColorStop(1, 'rgba(10,0,0,0)'); c.fillStyle = g; c.fillRect(-120, -170, 240, 24);
    nap(-116, -192, 112, -44, 40);
    // ひじ掛けの面の、ゆるいふくらみとしわ（縦にやわらかく）
    for (const [fx2, fw] of [[-60, 26], [4, 34], [64, 24]]) { const wg = c.createLinearGradient(fx2 - fw, 0, fx2 + fw, 0); wg.addColorStop(0, 'rgba(10,0,0,0)'); wg.addColorStop(0.45, 'rgba(255,140,110,.06)'); wg.addColorStop(0.7, 'rgba(10,0,0,.16)'); wg.addColorStop(1, 'rgba(10,0,0,0)'); c.fillStyle = wg; c.fillRect(fx2 - fw, -170, fw * 2, 126); }
    c.restore();
    // ひじ掛けの前の面（暖炉のほうを向き、いちばん火に照らされる）と、巻いたところ
    c.beginPath(); c.moveTo(-110, -188); c.bezierCurveTo(-136, -186, -140, -150, -126, -138); c.lineTo(-126, -46); c.lineTo(-112, -44); c.lineTo(-110, -150); c.closePath();
    g = c.createLinearGradient(-140, 0, -110, 0); g.addColorStop(0, '#c4553e'); g.addColorStop(1, '#842820'); c.fillStyle = g; c.fill();
    g = c.createRadialGradient(-122, -170, 2, -120, -166, 22); g.addColorStop(0, '#5a1412'); g.addColorStop(0.35, '#9a3428'); g.addColorStop(0.75, '#cc5c44'); g.addColorStop(1, 'rgba(204,92,68,0)');
    c.fillStyle = g; c.beginPath(); c.ellipse(-120, -166, 16, 20, 0, 0, TAU); c.fill();
    // 台と、短い木の脚
    g = c.createLinearGradient(0, -50, 0, -10); g.addColorStop(0, '#5e1714'); g.addColorStop(0.3, '#45100e'); g.addColorStop(1, '#200606'); c.fillStyle = g; rrect(c, -128, -50, 244, 40, 8); c.fill();
    g = c.createLinearGradient(0, -52, 0, -44); g.addColorStop(0, 'rgba(255,140,100,.16)'); g.addColorStop(1, 'rgba(255,140,100,0)'); c.fillStyle = g; c.fillRect(-126, -52, 240, 8);
    for (const lx of [-112, -50, 96]) { g = c.createLinearGradient(lx - 6, 0, lx + 6, 0); g.addColorStop(0, '#6a4426'); g.addColorStop(0.5, '#3a2414'); g.addColorStop(1, '#140a05'); c.fillStyle = g; rrect(c, lx - 5, -14, 10, 14, 3); c.fill(); }
    // ひじ掛けにかけた毛皮（猫が上に寝ているので、上の面だけ）
    fur(c, [[-20, -190, 66, 13], [12, -184, 44, 10]], rr, 300);
    c.restore();
  }
  // 暖炉の口（上の角が丸いアーチ）
  function hearthPath(c, grow) {
    const f = LY.fire, g = grow || 0, x = f.ox - g, y = f.oy - g, w = f.ow + 2 * g, h = f.oh + g, r = w * 0.34;
    c.beginPath(); c.moveTo(x, y + h); c.lineTo(x, y + r); c.arcTo(x, y, x + r, y, r); c.lineTo(x + w - r, y); c.arcTo(x + w, y, x + w, y + r, r); c.lineTo(x + w, y + h); c.closePath();
  }
  // アーチにそった点（u：左下 0 → 上 → 右下 1）
  function archPt(g, u) {
    const f = LY.fire, x = f.ox - g, y = f.oy - g, w = f.ow + 2 * g, h = f.oh + g, r = w * 0.34;
    const sides = h - r, arc = r * Math.PI / 2, top = w - 2 * r, L = 2 * sides + 2 * arc + top; let d = u * L;
    if (d < sides) return [x, y + h - d]; d -= sides;
    if (d < arc) { const a = Math.PI + d / r; return [x + r + Math.cos(a) * r, y + r + Math.sin(a) * r]; } d -= arc;
    if (d < top) return [x + r + d, y]; d -= top;
    if (d < arc) { const a = -Math.PI / 2 + d / r; return [x + w - r + Math.cos(a) * r, y + r + Math.sin(a) * r]; } d -= arc;
    return [x + w, y + r + d];
  }
  const STONE = ['#3a322c', '#463b33', '#2f2924', '#4b4037', '#3b332c', '#52453a', '#332b26', '#483c31', '#2b2622', '#40372f', '#4a4038', '#37302a'];
  function stoneAt(c, pts, rr, light) {
    const col = STONE[Math.floor(rr() * STONE.length)];
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of pts) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
    c.beginPath(); const n = pts.length;
    for (let i = 0; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n], mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2; if (i === 0) c.moveTo(mx, my); else c.quadraticCurveTo(p[0], p[1], mx, my); }
    c.quadraticCurveTo(pts[0][0], pts[0][1], (pts[0][0] + pts[1][0]) / 2, (pts[0][1] + pts[1][1]) / 2); c.closePath();
    c.fillStyle = light ? shade(col, 0.08) : col; c.fill();
    const g = c.createLinearGradient(x0, y0, x1 * 0.3 + x0 * 0.7, y1); g.addColorStop(0, 'rgba(255,220,180,.2)'); g.addColorStop(0.4, 'rgba(255,220,180,0)'); g.addColorStop(1, 'rgba(6,3,1,.55)');
    c.fillStyle = g; c.fill();
    c.strokeStyle = 'rgba(8,5,3,.32)'; c.lineWidth = 2.4; c.stroke(); c.strokeStyle = 'rgba(8,5,3,.28)'; c.lineWidth = 1; c.stroke();
    for (let i = 0; i < 4; i++) { const bx = x0 + rr() * (x1 - x0), by = y0 + rr() * (y1 - y0), br = 4 + rr() * Math.min(x1 - x0, y1 - y0) * 0.4, bg = c.createRadialGradient(bx, by, 0, bx, by, br); bg.addColorStop(0, rr() < 0.5 ? 'rgba(255,236,210,.10)' : 'rgba(30,18,10,.16)'); bg.addColorStop(1, 'rgba(0,0,0,0)'); c.save(); c.clip(); c.fillStyle = bg; c.fillRect(bx - br, by - br, br * 2, br * 2); c.restore(); }
    c.save(); c.clip(); for (let i = 0; i < 22; i++) { c.fillStyle = rr() < 0.4 ? 'rgba(255,232,200,.12)' : 'rgba(8,5,3,.28)'; const d = 0.8 + rr() * 2.6; c.beginPath(); c.ellipse(x0 + rr() * (x1 - x0), y0 + rr() * (y1 - y0), d, d * 0.6, rr() * 3, 0, TAU); c.fill(); } c.restore();
    // 上の面のふち：わずかに明るい（荒く割った石の角）
    c.save(); c.clip(); c.strokeStyle = 'rgba(255,220,180,.09)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x0 + 3, y0 + 3); c.lineTo(x1 - 4, y0 + 2); c.stroke(); c.restore();
  }
  function blob(x, y, w, h, rr) {
    const j = () => (rr() - 0.5) * Math.min(w, h) * 0.26;
    return [[x + j(), y + j()], [x + w / 2 + j(), y + j() * 0.5], [x + w + j(), y + j()], [x + w + j() * 0.5, y + h / 2 + j()], [x + w + j(), y + h + j()], [x + w / 2 + j(), y + h + j() * 0.5], [x + j(), y + h + j()], [x + j() * 0.5, y + h / 2 + j()]];
  }
  function drawFireplace(c) {
    const f = LY.fire, FY = LY.FY, rr = rng(5);
    // 石積みの煙突（目地は暗く、石は一つずつ形も色も違う）
    c.fillStyle = 'rgba(8,4,0,.45)'; c.fillRect(f.x + 10, f.top + 6, f.w, FY - f.top);
    c.fillStyle = '#16110e'; c.fillRect(f.x, f.top, f.w, FY - f.top);
    c.save(); c.beginPath(); c.rect(f.x, f.top, f.w, FY - f.top); c.clip();
    for (let y = f.top - 6; y < FY; ) {
      const rh = 30 + rr() * 30; let x = f.x - rr() * 50;
      while (x < f.x + f.w) {
        const sw = 40 + rr() * 64, cxs = x + sw / 2, cys = y + rh / 2;
        const inside = cxs > f.ox - 30 && cxs < f.ox + f.ow + 30 && cys > f.oy - 30 && cys < f.oy + f.oh + 2;
        if (!inside) stoneAt(c, blob(x + 3, y + 3, sw - 6, rh - 6, rr), rr, false);
        x += sw;
      }
      y += rh;
    }
    c.restore();
    // アーチの石（くさび形）
    const NV = 15;
    for (let i = 0; i < NV; i++) {
      const u0 = i / NV + 0.004, u1 = (i + 1) / NV - 0.004, p0 = archPt(2, u0), p1 = archPt(2, u1), q1 = archPt(30, u1), q0 = archPt(30, u0);
      stoneAt(c, [p0, [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2], p1, [(p1[0] + q1[0]) / 2, (p1[1] + q1[1]) / 2], q1, [(q1[0] + q0[0]) / 2, (q1[1] + q0[1]) / 2], q0, [(q0[0] + p0[0]) / 2, (q0[1] + p0[1]) / 2]], rr, false);
    }
    // アーチの上の、すすけた跡
    { const sx = f.ox + f.ow / 2, sy = f.oy + 10, sg = c.createRadialGradient(sx, sy, 0, sx, sy, f.ow * 0.75); sg.addColorStop(0, 'rgba(18,10,6,.5)'); sg.addColorStop(1, 'rgba(18,10,6,0)'); c.fillStyle = sg; c.fillRect(sx - f.ow, sy - f.ow * 0.8, f.ow * 2, f.ow * 1.2); }
    // 炉の中（すすけた奥の壁、左右の奥行き）
    const ig = c.createLinearGradient(0, f.oy, 0, f.oy + f.oh); ig.addColorStop(0, '#070403'); ig.addColorStop(1, '#22120b');
    c.fillStyle = ig; hearthPath(c, 0); c.fill(); c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineWidth = 5; c.stroke();
    c.save(); hearthPath(c, 0); c.clip();
    c.strokeStyle = 'rgba(120,50,30,.22)'; c.lineWidth = 1;
    for (let y = f.oy + 14, i = 0; y < f.oy + f.oh; y += 16, i++) { c.beginPath(); c.moveTo(f.ox, y); c.lineTo(f.ox + f.ow, y); c.stroke(); for (let x = f.ox + (i % 2 ? 10 : 26); x < f.ox + f.ow; x += 32) { c.beginPath(); c.moveTo(x, y - 16); c.lineTo(x, y); c.stroke(); } }
    c.fillStyle = 'rgba(0,0,0,.45)';
    c.beginPath(); c.moveTo(f.ox, f.oy + f.oh); c.lineTo(f.ox, f.oy); c.lineTo(f.ox + f.ow * 0.15, f.oy + f.oh * 0.25); c.lineTo(f.ox + f.ow * 0.15, f.oy + f.oh - 12); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(f.ox + f.ow, f.oy + f.oh); c.lineTo(f.ox + f.ow, f.oy); c.lineTo(f.ox + f.ow * 0.85, f.oy + f.oh * 0.25); c.lineTo(f.ox + f.ow * 0.85, f.oy + f.oh - 12); c.closePath(); c.fill();
    const sg = c.createLinearGradient(0, f.oy, 0, f.oy + f.oh * 0.5); sg.addColorStop(0, 'rgba(0,0,0,.7)'); sg.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = sg; c.fillRect(f.ox, f.oy, f.ow, f.oh * 0.5);
    c.restore();
    // 薪台（鉄）
    c.fillStyle = '#16110f'; c.fillRect(f.ox + 20, f.oy + f.oh - 10, f.ow - 40, 4); c.fillRect(f.ox + 26, f.oy + f.oh - 16, 5, 16); c.fillRect(f.ox + f.ow - 31, f.oy + f.oh - 16, 5, 16);
    c.beginPath(); c.arc(f.ox + 28.5, f.oy + f.oh - 18, 4, 0, TAU); c.arc(f.ox + f.ow - 28.5, f.oy + f.oh - 18, 4, 0, TAU); c.fill();
    // 炉床（大きな平石を三枚）
    const hx0 = f.x - 30, hw = f.w + 60;
    c.fillStyle = 'rgba(8,4,0,.45)'; c.fillRect(hx0 + 4, FY + 18, hw, 8);
    for (let i = 0; i < 3; i++) { const x = hx0 + i * hw / 3; stoneAt(c, blob(x + 1.5, FY - 8, hw / 3 - 3, 28, rr), rr, true); }
    c.fillStyle = 'rgba(255,230,200,.14)'; c.fillRect(hx0 + 4, FY - 7, hw - 8, 1.5);
    // 炉棚：荒く削った、厚い一本の梁。上の面に火の色、下の面は影。斧の跡と割れ
    { const T0 = f.mantelY - 24, B0 = f.mantelY + 22, L0 = f.x - 40, R0 = f.x + f.w + 40;
      const sh = c.createLinearGradient(0, B0, 0, B0 + 26); sh.addColorStop(0, 'rgba(6,3,1,.6)'); sh.addColorStop(1, 'rgba(6,3,1,0)'); c.fillStyle = sh; c.fillRect(L0 + 6, B0, R0 - L0 - 6, 26);
      const mg = c.createLinearGradient(0, T0, 0, B0); mg.addColorStop(0, '#7a4e2c'); mg.addColorStop(0.12, '#5e3b20'); mg.addColorStop(0.55, '#432914'); mg.addColorStop(0.9, '#2a180b'); mg.addColorStop(1, '#180d06');
      c.fillStyle = mg; c.beginPath(); c.moveTo(L0, T0 + 2); c.lineTo(R0, T0); c.lineTo(R0 + 2, B0); c.lineTo(L0 - 1, B0 + 1); c.closePath(); c.fill();
      c.save(); c.clip();
      for (let i = 0; i < 16; i++) { const y = T0 + 4 + rr() * (B0 - T0 - 6), x = L0 + rr() * 80; c.strokeStyle = rr() < 0.8 ? `rgba(20,9,3,${(0.18 + rr() * 0.25).toFixed(3)})` : `rgba(255,200,140,${(0.04 + rr() * 0.05).toFixed(3)})`; c.lineWidth = 0.6 + rr() * 1.4; c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x + f.w * 0.3, y + (rr() - 0.5) * 4, x + f.w * 0.6, y + (rr() - 0.5) * 4, x + f.w + 20 + rr() * 40, y + (rr() - 0.5) * 3); c.stroke(); }
      mottle(c, L0, T0, R0, B0, 10, rr, 'rgba(255,190,120,.06)', 'rgba(0,0,0,.2)');
      // 端の切り口（年輪がかすかに）
      for (const ex of [L0, R0]) { const eg = c.createRadialGradient(ex, (T0 + B0) / 2, 0, ex, (T0 + B0) / 2, (B0 - T0) * 0.8); eg.addColorStop(0, 'rgba(120,76,40,.35)'); eg.addColorStop(1, 'rgba(120,76,40,0)'); c.fillStyle = eg; c.fillRect(ex - 30, T0, 60, B0 - T0); }
      c.restore();
      const tg = c.createLinearGradient(0, T0, 0, T0 + 6); tg.addColorStop(0, 'rgba(255,200,140,.26)'); tg.addColorStop(1, 'rgba(255,200,140,0)'); c.fillStyle = tg; c.fillRect(L0, T0, R0 - L0, 6); }
    // 炉棚の上：もみの小枝を少しだけ（赤い実はわずか）。太さと高さの違うろうそく
    for (let i = 0; i < 70; i++) { const u = rr(), side = u < 0.5 ? 0 : 1, x = side ? f.x + f.w - 30 - rr() * 70 : f.x + 18 + rr() * 80, y = f.mantelY - 24 + rr() * 6; c.strokeStyle = rr() < 0.6 ? `rgba(34,62,40,${(0.6 + rr() * 0.3).toFixed(3)})` : `rgba(66,102,70,${(0.5 + rr() * 0.3).toFixed(3)})`; c.lineWidth = 1.2 + rr(); c.lineCap = 'round'; const a = (side ? -1 : 1) * (0.2 + rr() * 0.6) + (rr() < 0.5 ? Math.PI : 0), L2 = 6 + rr() * 9; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * L2, y + Math.sin(a) * L2 * 0.4 + 1); c.stroke(); }
    for (let i = 0; i < 6; i++) { const x = i < 3 ? f.x + 30 + rr() * 60 : f.x + f.w - 40 - rr() * 60, y = f.mantelY - 23 + rr() * 4, bg = c.createRadialGradient(x - 0.8, y - 0.8, 0, x, y, 2.8); bg.addColorStop(0, '#e06a52'); bg.addColorStop(1, '#6a1410'); c.fillStyle = bg; c.beginPath(); c.arc(x, y, 2.6, 0, TAU); c.fill(); }
    for (const cd of LY.candles) if (!cd.sill) drawCandleBody(c, cd, false);
  }
  function drawBasket(c) {
    const b = LY.basket;
    c.fillStyle = 'rgba(40,20,8,.28)'; c.beginPath(); c.ellipse(b.x + b.w / 2 + 4, b.y + b.h + 2, b.w * 0.58, 8, 0, 0, TAU); c.fill();
    c.strokeStyle = '#8a6434'; c.lineWidth = 3; c.beginPath(); c.ellipse(b.x + b.w / 2, b.y + 4, b.w * 0.42, b.h * 0.7, 0, Math.PI * 1.05, Math.PI * 1.95); c.stroke();
  }
  function drawBasketFront(c) {
    const b = LY.basket;
    const g = c.createLinearGradient(b.x, 0, b.x + b.w, 0); g.addColorStop(0, '#b08a55'); g.addColorStop(0.5, '#d2ad74'); g.addColorStop(1, '#9c7642');
    c.fillStyle = g; c.beginPath(); c.moveTo(b.x, b.y + 12); c.lineTo(b.x + b.w, b.y + 12); c.lineTo(b.x + b.w - 6, b.y + b.h); c.lineTo(b.x + 6, b.y + b.h); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(90,60,25,.55)'; c.lineWidth = 1;
    for (let y = b.y + 18; y < b.y + b.h; y += 7) { c.beginPath(); c.moveTo(b.x + 3, y); c.lineTo(b.x + b.w - 3, y); c.stroke(); }
    for (let x = b.x + 8; x < b.x + b.w - 4; x += 9) { c.beginPath(); c.moveTo(x, b.y + 12); c.lineTo(x - 1, b.y + b.h); c.stroke(); }
    c.fillStyle = '#c69d62'; c.fillRect(b.x - 2, b.y + 8, b.w + 4, 6);
  }
  const drop = (c, x, y, r) => { c.beginPath(); c.moveTo(x, y - r * 2); c.bezierCurveTo(x + r * 0.5, y - r * 0.8, x + r, y - r * 0.2, x + r * 0.9, y + r * 0.5); c.quadraticCurveTo(x, y + r * 1.9, x - r * 0.9, y + r * 0.5); c.bezierCurveTo(x - r, y - r * 0.2, x - r * 0.5, y - r * 0.8, x, y - r * 2); c.closePath(); };
  // 二段の、硝子のシャンデリア（灯のない本体）。金の細い腕、しずくの房、玉の飾り綱
  function drawChandelier(c) {
    const ch = LY.chand, s = ch.s, x0 = ch.x, y0 = ch.y; c.save(); c.lineCap = c.lineJoin = 'round';
    const gold = (a, b) => { const g = c.createLinearGradient(a, 0, b, 0); g.addColorStop(0, '#5c4220'); g.addColorStop(0.3, '#d8b066'); g.addColorStop(0.48, '#fff0c4'); g.addColorStop(0.7, '#a87a38'); g.addColorStop(1, '#4e3618'); return g; };
    for (let y = -60; y < y0 - 150 * s; y += 9) { c.strokeStyle = y % 2 ? '#a8854a' : '#7a5c2c'; c.lineWidth = 1.5; c.beginPath(); c.ellipse(x0, y, ((y + 60) / 9) % 2 ? 1.2 : 2.8, 5, 0, 0, TAU); c.stroke(); }
    const arm = (b) => { const base = b.t ? y0 - 62 * s : y0 + 14 * s, cy = b.y + 28 * s, dx = b.x - x0; c.strokeStyle = gold(x0 - 150 * s, x0 + 150 * s); c.lineWidth = (b.t ? 2.4 : 3) * s; c.beginPath(); c.moveTo(x0, base); c.bezierCurveTo(x0 + dx * 0.32, base + 32 * s, x0 + dx * 0.86, base + 36 * s, b.x, cy + 2 * s); c.stroke(); c.lineWidth = 1.5 * s; c.beginPath(); c.arc(x0 + dx * 0.62, base + 9 * s, 7 * s, 0.4, 4.6); c.stroke();
      c.fillStyle = 'rgba(214,226,240,.5)'; c.beginPath(); c.ellipse(b.x, cy, 13 * s, 4.4 * s, 0, 0, TAU); c.fill(); c.strokeStyle = 'rgba(255,244,214,.8)'; c.lineWidth = 0.9; c.stroke(); c.fillStyle = gold(b.x - 6 * s, b.x + 6 * s); c.fillRect(b.x - 5 * s, cy - 7 * s, 10 * s, 7 * s); const w = c.createLinearGradient(b.x - 4 * s, 0, b.x + 4 * s, 0); w.addColorStop(0, '#fff8e8'); w.addColorStop(1, '#cbb596'); c.fillStyle = w; c.fillRect(b.x - 3.6 * s, b.y + 3 * s, 7.2 * s, 18 * s); };
    // 飾り綱：上の輪から外の腕へ垂れる、硝子の玉
    const swag = (b, back) => { const tx = x0 + (b.x - x0) * 0.2, ty = y0 - 108 * s, n = 17; for (let i = 0; i <= n; i++) { const u = i / n, x = lerp(tx, b.x, u), y = lerp(ty, b.y + 26 * s, u) + Math.sin(u * Math.PI) * 24 * s; c.fillStyle = back ? 'rgba(170,186,210,.4)' : i % 3 ? 'rgba(226,236,250,.78)' : 'rgba(255,238,206,.9)'; c.beginPath(); c.arc(x, y, (1.1 + (i % 3 === 0 ? 0.7 : 0)) * s * 1.1, 0, TAU); c.fill(); } };
    const bs = LY.bulbs; bs.filter((b) => !b.front).forEach((b) => { arm(b); if (!b.t) swag(b, true); });
    // 軸：玉とくびれ
    for (const [y, rx, ry] of [[-150, 7, 5], [-138, 15, 6], [-122, 9, 12], [-106, 21, 7], [-88, 7, 14], [-66, 17, 11], [-44, 8, 16], [-22, 14, 9], [0, 11, 15], [16, 30, 10], [30, 16, 8]]) { c.fillStyle = gold(x0 - rx * s, x0 + rx * s); c.beginPath(); c.ellipse(x0, y0 + y * s, rx * s, ry * s, 0, 0, TAU); c.fill(); }
    for (const [y, r] of [[-122, 8], [-44, 7]]) { const g = c.createRadialGradient(x0 - 3 * s, y0 + (y - 4) * s, 1, x0, y0 + y * s, r * 1.6 * s); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(0.5, 'rgba(180,204,236,.6)'); g.addColorStop(1, 'rgba(120,140,190,.3)'); c.fillStyle = g; c.beginPath(); c.ellipse(x0, y0 + y * s, r * s, r * 1.4 * s, 0, 0, TAU); c.fill(); }
    c.strokeStyle = gold(x0 - 104 * s, x0 + 104 * s); c.lineWidth = 3 * s; c.beginPath(); c.ellipse(x0, y0 + 32 * s, 100 * s, 17 * s, 0, 0, TAU); c.stroke(); c.lineWidth = 1; c.beginPath(); c.ellipse(x0, y0 + 28 * s, 97 * s, 16 * s, 0, 0, TAU); c.stroke();
    for (const q of LY.crystals) { const g = c.createLinearGradient(q.x - q.r, q.y - q.r, q.x + q.r, q.y + q.r); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(0.4, 'rgba(172,194,228,.62)'); g.addColorStop(0.62, 'rgba(226,204,236,.7)'); g.addColorStop(1, 'rgba(255,232,196,.82)'); c.fillStyle = g; drop(c, q.x, q.y, q.r); c.fill(); }
    bs.filter((b) => b.front).forEach((b) => { arm(b); if (!b.t) swag(b, false); });
    c.restore();
  }
  // 灯ったときの光（毎コマ）。スイッチから光の粒がのぼり、灯がひとつずつともり、部屋いっぱいに光の星がひらく
  const PCOL = ['255,226,170', '255,244,222', '255,204,190', '206,224,255', '232,208,255', '255,214,140'];
  function drawChandLight(c) {
    const ch = LY.chand, s = ch.s, lv = CH.lv, sq = CH.sq, gt = glowTex(), x0 = ch.x, y0 = ch.y + 10 * s;
    // スイッチからのぼる光の糸
    if (CH.on && sq < 4) { const sw = LY.sw; for (let i = 0; i < 90; i++) { const u = clamp(sq / 1.5 - (i / 90) * 0.55, 0, 1); if (u <= 0 || u >= 1) continue; const e = ease(u), x = lerp(sw.x, x0, e) + Math.sin(u * 7 + i) * 9 * (1 - u) + Math.sin(u * Math.PI) * 34, y = lerp(sw.y, y0 + 90 * s, e); spark(c, gt, x, y, 2.4 + (i % 4), Math.sin(u * Math.PI) * 0.8); } }
    if (lv < 0.004 && CH.b.every((v) => v < 0.004)) return;
    const X0 = -ox / k, Y0 = -oy / k, X1 = (W - ox) / k, Y1 = (H - oy) / k, far = Math.hypot(LY.SW, LY.SH) * 0.62, open = CH.open, swell = CH.swell;
    // 大きくひろがる光
    { const r = 260 + 560 * open, g = c.createRadialGradient(x0, y0, 0, x0, y0, r); g.addColorStop(0, `rgba(255,232,184,${(0.13 * lv + 0.12 * swell).toFixed(3)})`); g.addColorStop(0.3, `rgba(255,206,142,${(0.07 * lv + 0.09 * swell).toFixed(3)})`); g.addColorStop(1, 'rgba(255,190,130,0)'); c.fillStyle = g; c.fillRect(x0 - r, y0 - r, r * 2, r * 2); }
    // やわらかな光の筋。ゆっくりめぐる
    for (let i = 0; i < 18; i++) { const a = i * TAU / 18 + T * 0.02 + 0.1 * Math.sin(i * 3.1), r = far * (0.5 + 0.3 * Math.sin(i * 1.7)) * open, w = 0.035 + 0.025 * Math.sin(i * 2.3 + T * 0.2), al = (0.05 + 0.07 * swell) * lv * (0.6 + 0.4 * Math.sin(T * 0.35 + i * 1.9)); if (r < 20) continue; const g = c.createRadialGradient(x0, y0, 20, x0, y0, r); g.addColorStop(0, `rgba(255,236,196,${al.toFixed(3)})`); g.addColorStop(1, 'rgba(255,226,180,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0 + Math.cos(a - w) * r, y0 + Math.sin(a - w) * r); c.lineTo(x0 + Math.cos(a + w) * r, y0 + Math.sin(a + w) * r); c.closePath(); c.fill(); }
    // 壁や床にちる、硝子の虹色のかけら
    for (let i = 0; i < 48; i += quality === 'eco' ? 2 : 1) { const a = i * 2.399 + T * 0.012, d = (150 + far * 0.95 * Math.sqrt((i + 1) / 48)) * (0.25 + 0.75 * open), x = x0 + Math.cos(a) * d, y = y0 + 60 + Math.sin(a) * d * 0.72; if (x < X0 || x > X1 || y < Y0 || y > Y1) continue; const al = lv * (0.07 + 0.05 * Math.sin(T * 0.4 + i * 2.1)) + 0.05 * swell, r = 13 + (i % 5) * 5; c.save(); c.translate(x, y); c.rotate(a); c.scale(1, 0.42); const g = c.createLinearGradient(-r, 0, r, 0); g.addColorStop(0, 'rgba(120,150,255,0)'); g.addColorStop(0.22, `rgba(130,160,255,${al.toFixed(3)})`); g.addColorStop(0.45, `rgba(150,255,214,${al.toFixed(3)})`); g.addColorStop(0.65, `rgba(255,232,140,${al.toFixed(3)})`); g.addColorStop(0.84, `rgba(255,140,150,${al.toFixed(3)})`); g.addColorStop(1, 'rgba(255,130,190,0)'); for (let j = 3; j > 0; j--) { c.globalAlpha = 0.45; c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, r, r * j / 3, 0, 0, TAU); c.fill(); } c.restore(); }
    // 灯と、硝子のしずく
    LY.bulbs.forEach((b, i) => { const v = CH.b[i] || 0; if (v < 0.01) return; const br = 0.92 + 0.08 * Math.sin(T * 1.1 + i * 1.7); spark(c, gt, b.x, b.y - 4 * s, 44 * s, 0.2 * v * br); spark(c, gt, b.x, b.y - 4 * s, 13 * s, 0.6 * v); flame(c, b.x, b.y + 3 * s, 3.4 * s, 15 * s * v, Math.sin(T * 1.6 + i) * 0.7, 0.95 * v); });
    LY.crystals.forEach((q, i) => { const tw = Math.max(0, Math.sin(T * 0.55 + q.ph)), a = lv * (0.16 + 0.5 * tw * tw) + 0.1 * swell, hu = PCOL[i % 6]; c.fillStyle = `rgba(${hu},${Math.min(1, a).toFixed(3)})`; drop(c, q.x, q.y, q.r); c.fill(); if (tw > 0.72) { const e = (tw - 0.72) / 0.28 * lv, r = q.r * (2 + 3.2 * e); c.strokeStyle = `rgba(255,250,238,${(0.8 * e).toFixed(3)})`; c.lineWidth = 0.8; c.beginPath(); c.moveTo(q.x - r, q.y); c.lineTo(q.x + r, q.y); c.moveTo(q.x, q.y - r * 1.4); c.lineTo(q.x, q.y + r * 1.4); c.stroke(); } });
    // 部屋いっぱいにひらく光の星。渦をまきながら広がり、そのあとは静かに降りつづける
    for (let i = 0; i < CH.stars.length; i += quality === 'eco' ? 3 : 1) { const p = CH.stars[i], go = ease((sq - 2 - p.dl) / (2.6 + p.d * 2.4)), keep = CH.on ? 1 : lv; if (go <= 0) continue; const d = p.d * far * go, a = p.a + (1 - go) * 1.9 + T * 0.012 * p.sp, fall = ((sq * p.sp * 7 + p.ph * 40) % 260) * go - 60 * go, x = x0 + Math.cos(a) * d + Math.sin(T * 0.23 * p.sp + p.ph) * 12, y = y0 + Math.sin(a) * d * 0.72 + fall * 0.5; if (x < X0 || x > X1 || y < Y0 || y > Y1) continue; const cyc = Math.sin(((sq * p.sp * 7 + p.ph * 40) % 260) / 260 * Math.PI), tw = 0.55 + 0.45 * Math.sin(T * 0.8 * p.sp + p.ph * 3), al = keep * (0.35 + 0.65 * cyc) * tw * (p.stay ? 0.95 : clamp(swell * 1.6, 0, 1)); if (al < 0.02) continue; if (p.big) spark(c, gt, x, y, p.s * 7, al * 0.9); c.fillStyle = `rgba(${PCOL[p.c]},${Math.min(1, al).toFixed(3)})`; c.beginPath(); c.arc(x, y, p.s, 0, TAU); c.fill(); }
  }

  // =====================================================================
  // 毎回描く部分
  // =====================================================================
  function drawSlotBooks(c, wall) {
    for (const s of slots) {
      if (!s.book || (wall ? s.row >= 0 : s.row < 0)) continue;
      const bk = s.book; if (bk.state !== 'slot') continue;
      const [x, y] = slotPos(s, bk);
      if (s.row < 0) {
        const b = BS(), top = LY.shelf.y + WALL_TOP * b - 2;
        c.save(); c.translate(x, top); c.rotate(Math.sin(T * 3.2) * bk.swing * 0.12); c.translate(-x, -top);
        c.strokeStyle = 'rgba(90,60,25,.7)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x, top - 6); c.lineTo(x - bk.w * b * 0.3, y - bk.h * b / 2); c.moveTo(x, top - 6); c.lineTo(x + bk.w * b * 0.3, y - bk.h * b / 2); c.stroke();
        bookStand(c, bk, x, y, 0); c.restore();
      } else bookStand(c, bk, x, y, SHK.dx * 0.0016);
    }
  }
  function drawLogs(c) {
    const b = LY.basket, n = FIRE.logs;
    const pos = [[0.3, 0.42, 0.1], [0.7, 0.4, -0.12], [0.5, 0.3, 0.05], [0.32, 0.18, -0.08], [0.68, 0.17, 0.1], [0.5, 0.06, 0]];
    for (let i = 0; i < Math.min(n, 6); i++) { const [fx, fy, rt] = pos[i]; drawLog(c, b.x + b.w * fx, b.y + b.h * fy, b.w * 0.8, rt + 0.6, false, 15); }
    drawBasketFront(c);
    drawHearthLogs(c, 1);
  }
  // 炉の中の薪。火の上から、もう一度うすく重ねて、炎の中に黒い薪のかたちが見えるように
  function drawHearthLogs(c, a) {
    c.save(); c.globalAlpha = a;
    const f = LY.fire, s = f.ow / 180, bx = f.ox + f.ow / 2, by = f.oy + f.oh - 14, sil = a < 1;
    const vis = Math.min(3, Math.ceil(FIRE.fuel - 0.05)), ch2 = (v) => (sil ? 3 : v);
    drawLog(c, bx, by - 2, 120 * s, 0.03, sil ? 3 : 1, 15 * s);
    if (vis >= 1) drawLog(c, bx - 26 * s, by - 10 * s, 104 * s, 0.14, ch2(FIRE.fuel < 1 ? 1 : 2), 17 * s);
    if (vis >= 2) drawLog(c, bx + 26 * s, by - 13 * s, 100 * s, -0.16, ch2(2), 17 * s);
    if (vis >= 3) drawLog(c, bx, by - 30 * s, 96 * s, 0.04, ch2(2), 16 * s);
    c.restore();
  }
  function drawFloorBooks(c) {
    const list = books.filter((b) => b.state === 'floor').sort((a, b) => a.y - b.y);
    for (const bk of list) bookLie(c, bk, bk.x, bk.y, bk.rot);
  }
  function drawSwitch(c) {
    const sw = LY.sw, on = CH.on;
    c.fillStyle = '#e6dcc7'; rrect(c, sw.x - 6, sw.y - 11, 12, 22, 3); c.fill();
    c.fillStyle = '#fbf6ea'; rrect(c, sw.x - 5, on ? sw.y - 10 : sw.y - 1, 10, 11, 2.5); c.fill(); c.strokeStyle = 'rgba(120,90,50,.4)'; c.lineWidth = 0.8; c.stroke();
  }
  // 暗さと明かり
  function drawHeld(c) {
    if (!HOLD) return;
    if (HOLD.type === 'book') { const bk = HOLD.bk; c.save(); c.shadowColor = 'rgba(0,0,0,.35)'; c.shadowBlur = 14 * k; c.shadowOffsetY = 8 * k; bookStand(c, bk, bk.x, bk.y, Math.sin(T * 4) * 0.03, 1.06); c.restore(); }
    if (HOLD.type === 'log') drawLog(c, HOLD.x, HOLD.y, LY.basket.w * 0.85, -0.25, false, 16);
  }
  function drawAnims(c) {
    for (const bk of books) {
      if (bk.state === 'fall' || bk.state === 'snap' || bk.state === 'fly') bookStand(c, bk, bk.x, bk.y, bk.rot, 1);
    }
    const la = FIRE.logAnim; if (la) drawLog(c, la.x, la.y, LY.basket.w * 0.85, la.rot, false, 16);
  }

  function render() {
    dirty = false;
    grainPrep();
    scene();
    drawFull(cx);
    drawGrain(cx);
    drawHints(cx);
    drawGlints(cx);
    drawHeld(cx);
  }
  let SNAP = '';
  function scene() {
    cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, cv.width, cv.height);
    cx.setTransform(dpr * k, 0, 0, dpr * k, dpr * ox, dpr * oy);
    drawOutside(cx);
    cx.setTransform(1, 0, 0, 1, 0, 0); cx.drawImage(STATIC, 0, 0);
    cx.setTransform(dpr * k, 0, 0, dpr * k, dpr * ox, dpr * oy);
    drawSlotBooks(cx, true);
    drawShelf(cx);
    drawSlotBooks(cx, false);
    drawSwitch(cx);
    drawLogs(cx);
    cx.setTransform(1, 0, 0, 1, 0, 0); cx.drawImage(FRONT, 0, 0); cx.setTransform(dpr * k, 0, 0, dpr * k, dpr * ox, dpr * oy);
    drawFloorBooks(cx);
    drawCat(cx);
    drawAnims(cx);
    lighting(cx);
    if (!SNAP) drawFire(cx);
    drawHearthLogs(cx, 0.92);
    drawGuard(cx);
    drawLights(cx);
  }
  // ---- 椅子の猫 ----
  const CAT = { mood: 0, t: -1 };
  const onChair = (c, fn) => { const ch = LY.chair; c.save(); c.translate(ch.x, ch.y); c.scale(ch.s, ch.s); fn(); c.restore(); };
  function drawCat(c) { if (!G.SnowCat) return; G.SnowCat.build(LY.chair.s * k * dpr); onChair(c, () => G.SnowCat.draw(c, SNAP ? 0 : T, ease(CAT.mood), paused || !!SNAP, false, !!SNAP)); }
  const hitCat = (x, y) => !!G.SnowCat && G.SnowCat.hit((x - LY.chair.x) / LY.chair.s, (y - LY.chair.y) / LY.chair.s);
  function petCat() {
    CAT.t = paused ? 20 : 0; if (paused) CAT.mood = 1; GR.cat.on = 13; if (GR.cat.lv < 0.02) GR.cat.t = 0; emit('purr');
    const sr = $('lineSr'); if (sr) sr.textContent = L('猫が目を細めて、うっとりとくつろいでいます。猫と椅子のまわりが、光の粒でやわらかく輝きます。', 'The cat narrows its eyes and settles, content. Soft grains of light glow around the cat and the chair.');
    dirty = true;
  }
  // =====================================================================
  // 光の粒の絵：部屋ぜんたい（本棚がいっぱいで、明かりがついたとき）・暖炉（薪をくべたとき）・猫（なでたとき）
  // =====================================================================
  const GR = { room: { lv: 0, t: 0, on: 0, z: null }, fire: { lv: 0, t: 0, on: 0, z: null }, cat: { lv: 0, t: 0, on: 0, z: null } };
  const roomReady = () => CH.on && CH.sq > 2.6, allIn = () => FULL.on && fullShown;
  const NS = ['room', 'fire', 'cat'];
  function grainBox(n) {
    if (n === 'room') return [-ox / k, -oy / k, W / k, H / k];
    if (n === 'fire') { const f = LY.fire, y = Math.max(-oy / k, f.top); return [f.x - 70, y, f.w + 140, LY.FY + 60 - y]; }
    const c = LY.chair, s = c.s; return [c.x - 220 * s, c.y - 390 * s, 440 * s, 420 * s];
  }
  // 粒にするもとの絵。部屋は、いま見えている部屋（炎と猫の顔をのぞく）。暖炉と椅子は、それだけを透明な紙に描いたもの
  function grainSrc(n, r) {
    const [X, Y, w, h] = grainBox(n), sc = dpr * k * r, o = G.SnowGrain.mk(w * sc, h * sc), c = o.getContext('2d', { willReadFrequently: true }); c.imageSmoothingQuality = 'high';
    if (n === 'room') { const q = CAT.mood; CAT.mood = 0; SNAP = n; scene(); SNAP = ''; CAT.mood = q; c.drawImage(cv, 0, 0, o.width, o.height); if (GLASSM) { c.globalCompositeOperation = 'destination-out'; c.globalAlpha = 0.66; c.drawImage(GLASSM, 0, 0, o.width, o.height); } return o; } // 硝子の外の雪は、うすい粒にして、降る雪が見えるように
    c.setTransform(sc, 0, 0, sc, -X * sc, -Y * sc);
    if (n === 'fire') { c.globalAlpha = 1; drawFireplace(c); drawLanternBody(c, LY.hLantern.x, LY.hLantern.y, LY.hLantern.s); drawHearthLogs(c, 1); drawGuard(c); const f = LY.fire, g = c.createRadialGradient(f.ox + f.ow / 2, f.oy + f.oh * 0.75, 20, f.ox + f.ow / 2, f.oy + f.oh * 0.75, 560); g.addColorStop(0, 'rgba(255,150,70,.5)'); g.addColorStop(0.45, 'rgba(255,120,60,.22)'); g.addColorStop(1, 'rgba(60,20,40,.3)'); c.globalCompositeOperation = 'source-atop'; c.fillStyle = g; c.fillRect(X, Y, w, h); } else { drawChair(c); G.SnowCat && onChair(c, () => G.SnowCat.draw(c, 0, 1, true, false, true)); }
    return o;
  }
  const grainR = (n) => { const b = grainBox(n), cap = quality === 'eco' ? 1000 : quality === 'high' ? 2600 : 1900; return Math.min(1, cap / (Math.max(b[2], b[3]) * dpr * k)); };
  const bookBox = (bk) => (bk.state === 'floor' ? [bk.x - bk.h * BS() * 1.05 - 12, bk.y - bk.h * BS() * 0.85 - 12, bk.h * BS() * 2.1 + 24, bk.h * BS() * 1.7 + 24] : bk.state === 'slot' ? [bk.x - bk.w * BS() * 0.8, bk.y - bk.h * BS() * 0.62, bk.w * BS() * 1.6, bk.h * BS() * 1.24] : null);
  const bookKey = (bk) => { const s = bk.state === 'slot' && slots.find((q) => q.book === bk); if (s) { const [x, y] = slotPos(s, bk); return ['s', x, y].map((v) => (typeof v === 'number' ? Math.round(v) : v)).join(); } return bk.state === 'floor' ? `f,${Math.round(bk.x)},${Math.round(bk.y)}` : ''; };
  function boxOf(key, bk) { if (!key) return null; const [t, x, y] = key.split(','); return bookBox({ state: t === 's' ? 'slot' : 'floor', x: +x, y: +y, w: bk.w, h: bk.h }); }
  function grainPrep() {
    if (!G.SnowGrain) return;
    for (const n of NS) {
      const z = GR[n]; if (z.lv <= 0) continue; const r = grainR(n);
      if (!z.z) { z.box = grainBox(n); z.z = G.SnowGrain.bake(grainSrc(n, r), r * dpr); if (n === 'room') z.bk = books.map(bookKey); continue; }
      if (n !== 'room') continue;
      // 本を動かしたら、その本のあった所と、置いた所だけを描き直す
      const now = books.map(bookKey), ch = []; now.forEach((q, i) => { if (q !== z.bk[i]) { ch.push(boxOf(z.bk[i], books[i]), boxOf(q, books[i])); } }); if (!ch.length) continue; z.bk = now;
      const src = grainSrc(n, r), sc = dpr * k * r; for (const b of ch) if (b) G.SnowGrain.patch(z.z, src, r * dpr, (b[0] - z.box[0]) * sc, (b[1] - z.box[1]) * sc, b[2] * sc, b[3] * sc);
    }
  }
  function stepGrain(dt) {
    const rm = GR.room; if (roomReady()) { if (!rm.lv) rm.t = 0; rm.on = 1; } else rm.on = 0;
    for (const n of ['room', 'fire', 'cat']) { const z = GR[n]; if (n !== 'room') z.on = Math.max(0, z.on - dt); z.t += dt; z.lv = clamp(z.lv + (z.on ? dt / (n === 'room' ? 2.6 : 1.6) : -dt / (n === 'room' ? 2.2 : 3)), 0, 1); if (!z.lv && !z.on) z.z = z.dark = null; }
    if (CAT.t >= 0) { CAT.t += dt; if (CAT.t > 12) CAT.t = -1; } CAT.mood = clamp(CAT.mood + (CAT.t >= 0 ? dt / 0.9 : -dt / 2.6), 0, 1);
    // 明かりを消すと、少しおいて本棚がひとりでに揺れ、本が落ちて、はじめの部屋にもどる
    if (OFFSH.t >= 0) { const a = OFFSH.t; OFFSH.t += dt; const b = OFFSH.t; for (const [q, v] of [[1.3, 260], [1.75, -330], [2.2, 400]]) if (a < q && b >= q) { SHK.v = v; emit('rattle'); } if (b >= 2.65) { OFFSH.t = -1; if (!CH.on) shakeDrop(); } }
  }
  const OFFSH = { t: -1 };
  function veil(c, z, a) { const [X, Y, w, h] = z.box, q = LY.chand, g = c.createRadialGradient(q.x, q.y, 60 * q.s, q.x, q.y, Math.hypot(w, h) * 0.72), v = (t) => `rgba(12,5,8,${(a * t).toFixed(3)})`; g.addColorStop(0, v(0.12)); g.addColorStop(0.22, v(0.6)); g.addColorStop(1, v(1)); c.fillStyle = g; c.fillRect(X, Y, w, h); } // 灯のそばは、明るいまま
  // 粒の下に敷く、暗い影の形（粒がくっきり見えるように）
  function darkOf(n) { const o = grainSrc(n, Math.min(0.5, grainR(n))), c = o.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-in'; c.fillStyle = '#0a0508'; c.fillRect(0, 0, o.width, o.height); return o; }
  function drawGrain(c) {
    if (!G.SnowGrain) return; const eco = quality === 'eco', put = G.SnowGrain.put, hs = G.SnowGrain.hash;
    if (paused) { if (roomReady()) { GR.room.lv = 1; GR.room.t = 30; } else GR.room.lv = 0; for (const n of ['fire', 'cat']) if (GR[n].on) { GR[n].lv = 1; GR[n].t = 9; } if (['room', 'fire', 'cat'].some((n) => GR[n].lv > 0 && !GR[n].z)) grainPrepNow(); }
    for (const n of ['room', 'fire', 'cat']) {
      const z = GR[n]; if (!z.z || z.lv < 0.004) continue; const lv = ease(z.lv), t = z.t;
      if (n === 'room') veil(c, z, 0.44 * lv); else if (z.dark || (z.dark = darkOf(n))) { c.globalAlpha = 0.5 * lv * (1 - 0.7 * GR.room.lv); c.drawImage(z.dark, ...z.box); c.globalAlpha = 1; }
      const dim = n === 'room' ? 1 : 1 - 0.6 * GR.room.lv;
      c.save(); c.globalCompositeOperation = 'lighter';
      if (n === 'room') {
        // シャンデリアから波のようにひろがる。ふちは、やわらかくゆれる
        const cx0 = LY.chand.x, cy0 = LY.chand.y, far = Math.hypot(LY.SW, LY.SH) * 1.05, go = ease(t / 5.5);
        if (go < 1) { for (const q of [1, 0.9, 0.78]) { c.save(); c.beginPath(); for (let i = 0; i <= 90; i++) { const a = i / 90 * TAU, r = far * go * q * (1 + 0.04 * Math.sin(a * 5 + t + q * 9) + 0.025 * Math.sin(a * 11 - t * 1.4)); c.lineTo(cx0 + Math.cos(a) * r, cy0 + Math.sin(a) * r); } c.clip(); G.SnowGrain.draw(c, z.z, z.box, lv, T, 0.45, q === 1 ? 0.26 : 0.37); c.restore(); }
          for (let i = 0; i < (eco ? 90 : 260); i++) { const a = i * 2.399 + Math.sin(i) * 0.2, r = far * go * (1 - 0.16 * ((i * 0.618) % 1)) * (1 + 0.05 * Math.sin(a * 5 + t)); put(c, i % 6, cx0 + Math.cos(a) * r, cy0 + Math.sin(a) * r, 5 + i % 5 * 2, 0.8 * Math.sin(go * Math.PI)); }
        } else G.SnowGrain.draw(c, z.z, z.box, lv, T, 0.4, 1.12);
        if (FIRE.lvShow > 0.02) grainFire(c, lv * go * 0.7 * Math.min(1, FIRE.lvShow), eco, put);
        const [X, Y, w, h] = z.box; // 光の帯にのって、ゆっくり流れる粒
        for (let i = 0, N = (eco ? 160 : 620) * (allIn() ? 1 : 0.45); i < N; i++) { const u = (hs(i, 0) + T * (0.008 + 0.010 * hs(i, 1))) % 1, b = i % 5, x = X + w * (u * 1.1 - 0.05), y = Y + h * (0.16 + b * 0.17 + 0.09 * Math.sin(u * 6.2 + b * 1.7 + T * 0.08) + (hs(i, 2) - 0.5) * 0.15), a = Math.sin(u * Math.PI) * (0.34 + 0.3 * Math.sin(T * 0.7 + i * 1.7)) * lv * go; put(c, (i + b) % 6, x, y, i % 19 ? 1.3 + (i % 4) * 0.55 : 6, a * 1.25); }
      } else if (n === 'fire') {
        G.SnowGrain.draw(c, z.z, z.box, lv, T, 0.3, dim); grainFire(c, lv * dim, eco, put);
      } else {
        G.SnowGrain.draw(c, z.z, z.box, lv, T, 0.3, dim); const ch = LY.chair, s = ch.s, m = [ch.x - 30 * s, ch.y - 205 * s];
        { const g = c.createRadialGradient(m[0], m[1], 0, m[0], m[1], 210 * s); g.addColorStop(0, `rgba(255,214,190,${(0.2 * lv).toFixed(3)})`); g.addColorStop(1, 'rgba(255,190,200,0)'); c.fillStyle = g; c.fillRect(m[0] - 210 * s, m[1] - 210 * s, 420 * s, 420 * s); }
        for (let i = 0, N = eco ? 90 : 300; i < N; i++) { const u = (hs(i, 0) + T * (0.035 + 0.03 * hs(i, 1))) % 1, a = i * 2.399 + u * 1.5 + T * 0.05, r = (50 + 150 * u + 24 * Math.sin(i)) * s; put(c, [3, 5, 0, 4, 1][i % 5], m[0] + Math.cos(a) * r, m[1] + Math.sin(a) * r * 0.78 - 46 * u * s, (i % 11 ? 2 + i % 4 : 8) * s, Math.sin(u * Math.PI) * (0.5 + 0.3 * Math.sin(T * 0.9 + i)) * lv); }
      }
      c.restore();
      // 粒になっても、うっとりした顔は見えるように
      if (n !== 'fire' && G.SnowCat) { c.save(); c.globalAlpha = lv; onChair(c, () => G.SnowCat.draw(c, T, ease(CAT.mood), paused, true)); c.restore(); }
    }
  }
  function grainPrepNow() { const st = cx.getTransform(); cx.save(); grainPrep(); scene(); drawFull(cx); cx.restore(); cx.setTransform(st); }
  // 粒でできた炎。根もとは白金、のぼるほど橙・薔薇色になり、ほどけた粒は炉棚のまわりへ舞いあがる
  function grainFire(c, lv, eco, put) {
    const hs = G.SnowGrain.hash, f = LY.fire, s = f.ow / 180, bx = f.ox + f.ow / 2, by = f.oy + f.oh - 16, Hh = 168 * s, nn = [0.44, 0.74, 1, 0.8, 0.5];
    { const p = 0.92 + 0.08 * sn(T * 0.7, 2), g = c.createRadialGradient(bx, by - 40 * s, 0, bx, by - 40 * s, 220 * s); g.addColorStop(0, `rgba(255,150,70,${(0.34 * lv * p).toFixed(3)})`); g.addColorStop(0.45, `rgba(255,110,70,${(0.14 * lv * p).toFixed(3)})`); g.addColorStop(1, 'rgba(255,110,110,0)'); c.fillStyle = g; c.fillRect(bx - 220 * s, by - 260 * s, 440 * s, 440 * s); }
    // 五つの舌。下はふくらみ、先は細く、ゆっくりしなる
    for (let i = 0, N = eco ? 380 : 1500; i < N; i++) {
      const tg = i % 5, u = (hs(i, 0) + T * (0.13 + 0.12 * hs(i, 1))) % 1, l = hs(i, 2) * 2 - 1, top = Hh * nn[tg] * (0.9 + 0.12 * sn(T * 0.5, tg)), wd = 23 * s * Math.sin(Math.PI * Math.pow(u * 0.9 + 0.1, 0.55)) + 1.2 * s;
      const x = bx + (tg - 2) * 21 * s * (1 - 0.5 * u) + l * wd + Math.sin(u * 4.6 - T * 1.05 + tg * 1.7) * 11 * s * u * u, y = by + 4 * s - u * top, e = u + Math.abs(l) * 0.32, k2 = e < 0.26 ? 5 : e < 0.5 ? 0 : e < 0.78 ? 1 : e < 1.02 ? 2 : 3;
      put(c, k2, x, y, (1.5 + 1.7 * (1 - u) + (i % 29 ? 0 : 3)) * s, (0.4 + 0.22 * Math.sin(T * 1.2 + i)) * Math.min(1, u * 8) * Math.pow(1 - u, 0.5) * lv);
    }
    for (let i = 0, N = eco ? 70 : 230; i < N; i++) { const u = (hs(i, 3) + T * (0.035 + 0.035 * hs(i, 4))) % 1, sd = i % 2 ? 1 : -1, sp = hs(i, 5), x = bx + sd * (10 + 215 * sp * Math.sin(u * 1.7)) * s + Math.sin(T * 0.4 + i) * 10 * s * u, y = by - 30 * s - (90 + 250 * (1 - sp * 0.4)) * u * s; put(c, [0, 1, 2, 3, 4][i % 5], x, y, (i % 9 ? 1.8 + i % 3 : 7) * s, Math.sin(u * Math.PI) * (0.42 + 0.3 * Math.sin(T * 0.8 + i * 1.9)) * lv); }
  }

  // =====================================================================
  // 動き
  // =====================================================================
  let notice = null;
  function showNotice(msg, ms) {
    const n = $('notice'); if (!n) return;
    n.textContent = msg; n.classList.add('on');
    clearTimeout(notice); notice = setTimeout(() => n.classList.remove('on'), ms || 8000);
  }
  function sparks(n, power) {
    const f = LY.fire, s = f.ow / 180;
    for (let i = 0; i < n; i++) FIRE.sparks.push({ x: f.ox + f.ow / 2 + R(-50, 50) * s, y: f.oy + f.oh - 30 * s, vx: R(-16, 16) * s, vy: -R(40, 120) * s * (power || 1), age: 0, life: R(1.0, 2.4), r: R(0.7, 1.6) * s });
    if (FIRE.sparks.length > 220) FIRE.sparks.splice(0, FIRE.sparks.length - 220);
  }
  function addLog() {
    const wasOut = FIRE.fuel <= 0.02 && FIRE.lv < 0.1;
    FIRE.fuel = Math.min(4, FIRE.fuel + 1); FIRE.flare = 1; FIRE.out = false; FIRE.toldOut = false;
    sparks(22, 1); emit('flare', wasOut ? 1 : 0);
    GR.fire.on = 17; if (GR.fire.lv < 0.02) GR.fire.t = 0; // 薪と暖炉のまわりが、しばらく光の粒になる
    if (wasOut) showNotice(L('火が、また燃えはじめました。', 'The fire is burning again.'), 5000);
    if (FIRE.logs === 0 && !FIRE.toldLogs) { FIRE.toldLogs = true; setTimeout(() => showNotice(L('薪がなくなりました。壁のスイッチで、明かりをつけられます。', 'The logs are gone. The switch on the wall turns on a light.'), 9000), 2200); }
    dirty = true;
  }
  function placeBook(bk, s) {
    bk.state = 'slot'; bk.slot = s; s.book = bk; bk.rot = 0;
    glintSlot(s);
    if (s.row < 0) bk.swing = 1;
    emit('place', s.kind === 'thin' ? 1 : 0);
    if (!fullShown && slots.every((q) => q.book && q.book.state === 'slot')) {
      fullShown = true; emit('full');
      showNotice(L('本がぜんぶ、おさまりました。本棚が、光の粒でかがやいています。本棚をつかんで左右に揺らすと、本が落ちてきます。', 'Every book is in its place, and the bookcase shines with grains of light. Grab the bookcase and shake it from side to side, and the books will fall.'), 10000);
    }
    dirty = true;
  }
  function dropBook(bk, tx, ty, fromShake) {
    if (bk.slot) { bk.slot.book = null; bk.slot = null; }
    bk.state = 'fall';
    bk.vy = fromShake ? -R(80, 260) : -R(0, 60); bk.vr = R(-5, 5);
    const g = 2600, dy = Math.max(0, ty - bk.y), tt = (-bk.vy + Math.sqrt(bk.vy * bk.vy + 2 * g * dy)) / g || 0.25;
    bk.vx = (tx - bk.x) / Math.max(0.2, tt); bk.ty = ty; bk.trot = R(-0.9, 0.9);
    if (paused) { bk.x = tx; bk.y = ty; bk.rot = bk.trot; bk.state = 'floor'; }
  }
  function shakeDrop() {
    const FY = LY.FY, a = LY.area;
    let n = 0;
    for (const bk of books) {
      if (bk.state !== 'slot') continue;
      const s = bk.slot; const [x, y] = slotPos(s, bk); bk.x = x; bk.y = y;
      const [tx, ty] = freeSpot(bk, clamp(bk.home.x + R(-48, 48), a.x0 - 40, a.x1 + 40), clamp(bk.home.y + R(-24, 24), Math.max(FY + 34, a.y0 - 20), LY.SH - 24));
      setTimeout(() => { dropBook(bk, tx, ty, true); dirty = true; }, s.row < 0 ? R(260, 520) : R(0, 220));
      n++;
    }
    fullShown = false;
    if (n) emit('shake', n);
    SHK.v = 520; dirty = true;
    return n;
  }
  function flyBook(bk, s) {
    if (bk.slot) { bk.slot.book = null; bk.slot = null; }
    const [tx, ty] = slotPos(s, bk); s.book = bk;
    if (paused) { bk.x = tx; bk.y = ty; placeBook(bk, s); return; }
    bk.state = 'fly'; bk.anim = { x0: bk.x, y0: bk.y, tx, ty, t: 0, dur: 0.75, s, r0: bk.rot };
  }
  function update(dt) {
    // 雪
    for (const f of SNOW) { f.y += f.sp * dt; f.x += dt * 0.0015 * (f.z + 1); if (f.y > 1.03) { f.y = -0.03; f.x = Math.random(); } }
    // 火：薪が燃え尽きると、おき火になり、やがて消える
    const F = FIRE;
    if (F.fuel > 0) { F.fuel = Math.max(0, F.fuel - dt / 62); if (F.fuel === 0) F.ember = 1; }
    else if (F.ember > 0) F.ember = Math.max(0, F.ember - dt / 26);
    const target = F.fuel > 0 ? 0.42 + 0.58 * Math.min(1, F.fuel / 2) : F.ember * 0.28;
    F.lv += (target - F.lv) * Math.min(1, dt * 0.8);
    F.flare *= Math.exp(-dt / 1.5);
    F.lvShow = F.lv;
    if (F.fuel === 0 && F.ember === 0 && F.lv < 0.02 && !F.out) {
      F.out = true; emit('out');
      if (!F.toldOut) { F.toldOut = true; showNotice(F.logs > 0 ? L('暖炉の火が消えました。かごの薪を暖炉へ運ぶと、また燃えます。', 'The fire has gone out. Carry a log from the basket to the fireplace to light it again.') : L('暖炉の火が消えました。壁のスイッチで、明かりをつけられます。', 'The fire has gone out. The switch on the wall turns on a light.'), 9000); }
    }
    const I = F.lv + F.flare;
    if (I > 0.05 && dt > 0) {
      // 火の粉は少なく、ゆっくり。はぜる音も、まばらに
      if (Math.random() < dt * I * 1.4) sparks(1, 0.6);
      F.crackT -= dt; if (F.crackT <= 0) { F.crackT = R(2.2, 6.5) / Math.max(0.5, I); emit('crackle', Math.min(1, I)); if (Math.random() < 0.5) sparks(1 + (Math.random() * 3 | 0), 0.8); }
      F.wispT -= dt; if (F.wispT <= 0) { F.wispT = R(0.35, 0.9) / Math.max(0.4, I); const f = LY.fire, s = f.ow / 180; F.wisps.push({ x: f.ox + f.ow / 2 + R(-40, 40) * s, y: f.oy + f.oh - 18 - 150 * s * Math.min(1.6, I) * R(0.45, 0.7), w: R(5, 9) * s, h: R(16, 30) * s, vy: -R(26, 48) * s, age: 0, life: R(0.9, 1.6), ph: R(0, TAU) }); }
    }
    F.emitT -= dt; if (F.emitT <= 0) { F.emitT = 1; emit('fire', Math.min(1, I)); }
    for (const p of F.sparks) { p.age += dt; p.vy -= 18 * dt; p.vx += Math.sin(p.age * 2.4 + p.x) * 10 * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
    F.sparks = F.sparks.filter((p) => p.age < p.life);
    for (const p of F.wisps) { p.age += dt; p.y += p.vy * dt; }
    F.wisps = F.wisps.filter((p) => p.age < p.life);
    for (const p of GLINT) { p.age += dt; if (!p.ring && p.age > 0) { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= Math.exp(-dt * 1.4); p.vy = p.vy * Math.exp(-dt * 1.4) - 6 * dt; } }
    for (let i = GLINT.length - 1; i >= 0; i--) if (GLINT[i].age >= GLINT[i].life) GLINT.splice(i, 1);
    const la = F.logAnim;
    if (la) { la.t += dt / 0.7; const u = ease(la.t); la.x = lerp(la.x0, la.x1, u); la.y = lerp(la.y0, la.y1, u) - Math.sin(u * Math.PI) * 120; la.rot = lerp(0.6, -0.2, u); if (la.t >= 1) { F.logAnim = null; addLog(); } }
    // シャンデリア
    stepChand(dt);
    for (const l of LENS) l.age += dt; while (LENS.length && LENS[0].age > 10) LENS.shift();
    stepFull(dt);
    stepGrain(dt);
    // 本棚のゆれ（つかんでいないときは、ばねで戻る）
    if (!(HOLD && HOLD.type === 'shelf')) { SHK.v += (-SHK.dx * 220 - SHK.v * 9) * dt; SHK.dx += SHK.v * dt; if (Math.abs(SHK.dx) < 0.05 && Math.abs(SHK.v) < 0.5) { SHK.dx = 0; SHK.v = 0; } }
    // 本
    for (const bk of books) {
      if (bk.swing) bk.swing = Math.max(0, bk.swing - dt * 0.5);
      if (bk.state === 'fall') {
        bk.vy += 2600 * dt; bk.x += bk.vx * dt; bk.y += bk.vy * dt; bk.rot += bk.vr * dt;
        if (bk.y >= bk.ty && bk.vy > 0) { bk.y = bk.ty; bk.state = 'floor'; bk.rot = bk.trot; emit('drop', bk.w * bk.h / 3000); }
      } else if (bk.state === 'snap' || bk.state === 'fly') {
        if (Math.random() < dt * 40) GLINT.push({ x: bk.x + R(-8, 8), y: bk.y + R(-24, 24), vx: R(-10, 10), vy: -R(5, 22), age: 0, life: R(0.6, 1.2), sz: R(4, 8) });
        const a = bk.anim; a.t += dt / a.dur; const u = ease(a.t);
        bk.x = lerp(a.x0, a.tx, u); bk.y = lerp(a.y0, a.ty, u) - (bk.state === 'fly' ? Math.sin(u * Math.PI) * 90 : 0); bk.rot = lerp(a.r0 || 0, 0, u);
        if (a.t >= 1) { bk.anim = null; placeBook(bk, a.s); }
      }
    }
  }

  // =====================================================================
  // 指・マウス
  // =====================================================================
  function hitSlotBook(x, y) {
    for (const s of slots) { if (!s.book || s.book.state !== 'slot') continue; const r = slotRect(s), bk = s.book, b = BS(), [bx, by] = slotPos(s, bk), hw = bk.w * b / 2 + 5, hh = bk.h * b / 2 + 4; if (Math.abs(x - bx) < hw && Math.abs(y - by) < hh) return bk; void r; }
    return null;
  }
  function hitFloorBook(x, y) {
    const list = books.filter((b) => b.state === 'floor').sort((a, b) => b.y - a.y);
    for (const bk of list) { const { hw, hh } = lieBox(bk), a = -bk.rot * 0.35, dx = x - bk.x, dy = y - bk.y, lx = dx * Math.cos(a) - dy * Math.sin(a), ly = dx * Math.sin(a) + dy * Math.cos(a); if (Math.abs(lx) < hw && Math.abs(ly) < hh) return bk; }
    return null;
  }
  const inRect = (x, y, r, pad) => x > r.x - (pad || 0) && x < r.x + r.w + (pad || 0) && y > r.y - (pad || 0) && y < r.y + r.h + (pad || 0);
  function shelfRect() { const sh = LY.shelf, s = sh.s; return { x: sh.x + SHK.dx, y: sh.y, w: 290 * s, h: 460 * s }; }
  function hearthRect(pad) { const f = LY.fire; return { x: f.ox - pad, y: f.oy - pad, w: f.ow + pad * 2, h: f.oh + pad }; }
  function candidate(bk) {
    let best = null, bd = 1e9; const b = BS();
    for (const s of slots) { if (s.book || !fits(bk, s)) continue; const r = slotRect(s), d = Math.hypot(bk.x - (r.x + r.w / 2), bk.y - (r.y + r.h / 2)); if (d < bd) { bd = d; best = s; } }
    return bd < 70 * b ? best : null;
  }
  function onDown(e) {
    if (e.button && e.button !== 0) return;
    const [x, y] = toStage(e.clientX, e.clientY);
    const sw = LY.sw;
    if (Math.hypot(x - sw.x, y - sw.y) < 30) { toggleLight(); e.preventDefault(); return; }
    if (hitCat(x, y)) { petCat(); HOLD = { type: 'cat', id: e.pointerId }; start(e); return; }
    let bk = hitSlotBook(x, y) || hitFloorBook(x, y);
    if (bk) {
      if (bk.slot) { bk.slot.book = null; bk.slot = null; }
      bk.state = 'held'; bk.x = x; bk.y = y - 10;
      HOLD = { type: 'book', bk, id: e.pointerId, cand: null };
      emit('lift'); start(e); return;
    }
    if (inRect(x, y, LY.basket, 8) && FIRE.logs > 0) { FIRE.logs--; HOLD = { type: 'log', x, y, id: e.pointerId, over: false }; emit('lift'); start(e); return; }
    if (inRect(x, y, hearthRect(0))) { sparks(9, 0.9); FIRE.flare = Math.max(FIRE.flare, FIRE.lv > 0.1 ? 0.3 : 0); emit('crackle', 0.7); dirty = true; return; }
    if (inWin(x, y)) { HOLD = { type: 'win', id: e.pointerId }; addLens(x, y); start(e); return; }
    if (inRect(x, y, shelfRect(), 4)) { HOLD = { type: 'shelf', id: e.pointerId, gx: x, t0: performance.now(), dir: 0, ext: x, rev: [] }; start(e); B.classList.add('sr-grab'); return; }
  }
  const inWin = (x, y) => inRect(x, y, LY.win) && !(Math.abs(x - LY.chair.x - 20 * LY.chair.s) < 74 * LY.chair.s && y > LY.chair.y - 300 * LY.chair.s);
  function start(e) { try { cv.setPointerCapture(e.pointerId); } catch (er) { } e.preventDefault(); dirty = true; }
  function onMove(e) {
    if (!HOLD || e.pointerId !== HOLD.id) { hover(e); return; }
    const [x, y] = toStage(e.clientX, e.clientY);
    if (HOLD.type === 'cat') { if (hitCat(x, y)) { if (CAT.t > 1) CAT.t = 1; GR.cat.on = 13; } }
    else if (HOLD.type === 'win') { if (inWin(x, y)) addLens(x, y); }
    else if (HOLD.type === 'book') { const bk = HOLD.bk; bk.x = x; bk.y = y - 10; HOLD.cand = candidate(bk); }
    else if (HOLD.type === 'log') { HOLD.x = x; HOLD.y = y; HOLD.over = inRect(x, y, hearthRect(46)); }
    else if (HOLD.type === 'shelf') {
      const full = slots.every((q) => q.book && q.book.state === 'slot'), any = books.some((b) => b.state === 'slot');
      SHK.dx = clamp((x - HOLD.gx) * 0.5, -26, 26); SHK.v = 0;
      // うっかり揺らさないように：何度も、大きく左右に振ったときだけ落ちる
      const thr = full ? 22 : 38, now = performance.now();
      if (HOLD.dir === 0) { if (Math.abs(x - HOLD.gx) > thr) { HOLD.dir = Math.sign(x - HOLD.gx); HOLD.ext = x; } }
      else if (HOLD.dir > 0) { if (x > HOLD.ext) HOLD.ext = x; else if (HOLD.ext - x > thr) { HOLD.rev.push(now); HOLD.dir = -1; HOLD.ext = x; emit('rattle'); } }
      else { if (x < HOLD.ext) HOLD.ext = x; else if (x - HOLD.ext > thr) { HOLD.rev.push(now); HOLD.dir = 1; HOLD.ext = x; emit('rattle'); } }
      const win = full ? 1700 : 2300, need = full ? 3 : 6;
      HOLD.rev = HOLD.rev.filter((t) => now - t < win);
      if (any && HOLD.rev.length >= need && now - HOLD.t0 > 250) { shakeDrop(); HOLD = null; B.classList.remove('sr-grab'); }
    }
    dirty = true;
  }
  function onUp(e) {
    if (!HOLD || e.pointerId !== HOLD.id) return;
    const [x, y] = toStage(e.clientX, e.clientY), FY = LY.FY;
    if (HOLD.type === 'book') {
      const bk = HOLD.bk, s = HOLD.cand || candidate(bk);
      if (s) { const [tx, ty] = slotPos(s, bk); s.book = bk; bk.state = 'snap'; bk.anim = { x0: bk.x, y0: bk.y, tx, ty, t: 0, dur: 0.16, s, r0: 0 }; if (paused) { bk.x = tx; bk.y = ty; bk.anim = null; placeBook(bk, s); } }
      else { const [tx, ty] = freeSpot(bk, clamp(x, 30, LY.SW - 30), y > FY + 34 ? Math.min(y, LY.SH - 24) : R(FY + 50, Math.min(LY.SH - 24, FY + 190))); dropBook(bk, tx, ty, false); }
    } else if (HOLD.type === 'log') {
      if (inRect(x, y, hearthRect(46))) addLog(); else { FIRE.logs++; emit('lift'); }
    } else if (HOLD.type === 'shelf') { SHK.v = 0; B.classList.remove('sr-grab'); }
    HOLD = null; dirty = true;
  }
  function hover(e) {
    if (e.pointerType !== 'mouse') return;
    const [x, y] = toStage(e.clientX, e.clientY);
    let cur = 'default';
    if (Math.hypot(x - LY.sw.x, y - LY.sw.y) < 30 || hitCat(x, y)) cur = 'pointer';
    else if (hitSlotBook(x, y) || hitFloorBook(x, y) || (inRect(x, y, LY.basket, 8) && FIRE.logs > 0)) cur = 'grab';
    else if (inRect(x, y, shelfRect(), 4)) cur = 'ew-resize';
    else if (inRect(x, y, hearthRect(0)) || inWin(x, y)) cur = 'pointer';
    if (cv.style.cursor !== cur) cv.style.cursor = cur;
  }
  cv.addEventListener('pointerdown', onDown);
  cv.addEventListener('pointermove', onMove);
  cv.addEventListener('pointerup', onUp);
  cv.addEventListener('pointercancel', onUp);

  function stepChand(dt) {
    CH.sq = CH.on ? CH.sq + dt : CH.sq; const q = CH.sq, tg = CH.on ? ease((q - 1.3) / 5) : 0;
    CH.lv = CH.on ? Math.max(tg, CH.lv - dt * 0.3) : Math.max(0, CH.lv - dt / 2.4); CH.open = CH.on ? Math.max(CH.open, ease((q - 1.8) / 4.6)) : CH.open * Math.exp(-dt * 0.35); if (!CH.on && CH.lv <= 0) CH.open = 0;
    CH.swell = CH.on ? ease((q - 2.4) / 2.4) * (1 - ease((q - 6.5) / 7)) : Math.max(0, CH.swell - dt / 2.4);
    for (let i = 0; i < 16; i++) { const v = CH.b[i] || 0; CH.b[i] = v + ((CH.on && q > 1.3 + i * 0.15 ? 1 : 0) - v) * Math.min(1, dt * (CH.on ? 1.9 : 1.3)); }
  }
  function lampLabel() { const b = $('lightBtn'), l = $('lampBtn'); if (b) b.setAttribute('aria-pressed', String(CH.on)); if (l) l.textContent = CH.on ? L('あかりを消す', 'Turn off the light') : L('あかりをともす', 'Light the lamps'); }
  function toggleLight() {
    CH.on = !CH.on; OFFSH.t = -1; if (CH.on) CH.sq = 0; else if (fullShown && slots.every((q) => q.book)) { if (paused) shakeDrop(); else OFFSH.t = 0; } if (paused) { CH.lv = CH.open = CH.on ? 1 : 0; CH.swell = 0; CH.sq = CH.on ? 30 : 0; for (let i = 0; i < 16; i++) CH.b[i] = CH.lv; } emit(CH.on ? 'light' : 'dark');
    lampLabel();
    if (CH.on && !reduce) showNotice(L('シャンデリアに、灯がひとつずつともり、光が部屋いっぱいにひろがっていきます。', 'One by one the chandelier’s lights come on, and the glow opens out across the whole room.'), 5000);
    dirty = true;
  }

  // =====================================================================
  // ボタン
  // =====================================================================
  const pauseBtn = $('pause');
  const setPaused = (v) => { paused = v; if (pauseBtn) { pauseBtn.setAttribute('aria-pressed', String(v)); pauseBtn.textContent = v ? L('動きを再開する', 'Resume') : L('動きを止める', 'Pause'); } last = 0; dirty = true; };
  if (pauseBtn) pauseBtn.addEventListener('click', () => setPaused(!paused));
  const speedBtn = $('speed');
  if (speedBtn) speedBtn.addEventListener('click', () => { const SP = [1, 1.25, 1.5, 2]; speed = SP[(SP.indexOf(speed) + 1) % SP.length]; speedBtn.textContent = speed === 1 ? L('速さ：ふつう', 'Speed: normal') : L(`速さ：×${speed}`, `Speed: ×${speed}`); speedBtn.setAttribute('aria-pressed', String(speed !== 1)); });
  const addBtn = $('add');
  if (addBtn) addBtn.addEventListener('click', () => {
    if (FIRE.logAnim) return;
    if (FIRE.logs <= 0) { showNotice(L('かごの薪は、もうありません。「最初から」で戻ります。', 'There are no logs left. “Start over” brings them back.'), 6000); return; }
    FIRE.logs--; const b = LY.basket, f = LY.fire;
    if (paused) { addLog(); return; }
    FIRE.logAnim = { t: 0, x0: b.x + b.w / 2, y0: b.y, x1: f.ox + f.ow / 2, y1: f.oy + f.oh - 30, x: b.x, y: b.y, rot: 0.6 }; emit('lift'); dirty = true;
  });
  const shelveBtn = $('shelve');
  if (shelveBtn) shelveBtn.addEventListener('click', () => {
    const floor = books.filter((b) => b.state === 'floor');
    for (const bk of floor) {
      let best = null; for (const s of slots) { if (s.book || !fits(bk, s)) continue; if (!best || (s.w - bk.w) + (s.h - bk.h) < (best.w - bk.w) + (best.h - bk.h)) best = s; }
      if (best) { flyBook(bk, best); emit('lift'); return; }
    }
    showNotice(floor.length ? L('入る場所が空いていません。棚の本を一冊、別の場所へ動かしてみてください。', 'There is no free place that fits. Try moving a book on the shelf to another place.') : L('床の本は、ぜんぶ本棚にしまってあります。', 'All the books on the floor are already on the shelf.'), 7000);
  });
  const shakeBtn = $('shake');
  if (shakeBtn) shakeBtn.addEventListener('click', () => { if (!shakeDrop()) showNotice(L('本棚に本がありません。', 'There are no books on the shelf.'), 5000); });
  const lightBtn = $('lightBtn'); if (lightBtn) lightBtn.addEventListener('click', toggleLight);
  const lampBtn = $('lampBtn'); if (lampBtn) lampBtn.addEventListener('click', toggleLight); // 左下のボタン（メニューの「明かりのスイッチ」と同じ働き）
  const petBtn = $('pet'); if (petBtn) petBtn.addEventListener('click', petCat);
  const restart = $('restart');
  if (restart) restart.addEventListener('click', () => { seed(); dirty = true; });
  const textBtn = $('textBtn'), textSec = $('text');
  if (textBtn && textSec) textBtn.addEventListener('click', () => { const open = !textSec.classList.contains('on'); textSec.classList.toggle('on', open); textBtn.setAttribute('aria-expanded', String(open)); });
  const qSel = $('quality'); if (qSel) qSel.addEventListener('change', (e) => { quality = e.target.value; resize(); });
  const imm = $('immerse'); if (imm) imm.addEventListener('click', () => B.classList.add('immersive'));
  const rest = $('restore'); if (rest) rest.addEventListener('click', () => B.classList.remove('immersive'));
  D.addEventListener('keydown', (e) => { if (e.key === 'Escape') B.classList.remove('immersive'); });

  // ---- 床に開いた本（短い言葉がひとつ読める） ----
  let bookOpen = false, lastLine = -1;
  function placeBookBtn() { const b = $('bookBtn'); if (!b) return; const r = LY.readBook, up = B.classList.contains('compact') ? 0 : 26; b.style.left = `${ox + r.x * k}px`; b.style.top = `${oy + r.y * k - up}px`; b.style.width = `${Math.max(36, r.w * k)}px`; b.style.height = `${Math.max(28, r.h * k) + up}px`; } // up：パソコンでは、本の下のほうが操作のボタンに隠れることがあるので、押せる所を上へ広げる
  function openBook() {
    const box = $('book'); if (!box || bookOpen) return;
    const lines = Array.isArray(G.SNOW_BOOK) ? G.SNOW_BOOK.filter((v) => v && typeof v.ja === 'string' && typeof v.en === 'string') : [];
    let i = lines.length ? Math.floor(Math.random() * lines.length) : -1; if (lines.length > 1 && i === lastLine) i = (i + 1) % lines.length; lastLine = i;
    const txt = i >= 0 ? (EN ? lines[i].en : lines[i].ja) : L('今夜は、白いページのままです。', 'The pages are blank tonight.');
    const r = LY.readBook; box.style.setProperty('--bx', `${ox + (r.x + r.w / 2) * k - W / 2}px`); box.style.setProperty('--by', `${oy + (r.y + r.h / 2) * k - H / 2}px`);
    const t = $('bookText'); t.textContent = '';
    txt.split('\n').forEach((ln, j) => { if (j) t.appendChild(D.createElement('br')); t.appendChild(D.createTextNode(ln)); });
    box.hidden = false; box.classList.remove('closing'); bookOpen = true; B.classList.add('book-open'); emit('page');
    requestAnimationFrame(() => box.classList.add('on'));
    setTimeout(() => { const c = $('bookClose'); if (c) c.focus(); }, 600);
  }
  function closeBook() {
    const box = $('book'); if (!box || !bookOpen) return;
    box.classList.remove('on'); box.classList.add('closing');
    setTimeout(() => { box.hidden = true; box.classList.remove('closing'); bookOpen = false; B.classList.remove('book-open'); const b = $('bookBtn'); if (b) b.focus(); }, 900);
  }
  if ($('bookBtn')) { $('bookBtn').addEventListener('click', openBook); const c = $('bookClose'); if (c) c.addEventListener('click', closeBook); $('book').addEventListener('click', (e) => { if (!e.target.closest('.book-sheet')) closeBook(); }); D.addEventListener('keydown', (e) => { if (e.key === 'Escape' && bookOpen) closeBook(); }); }

  // =====================================================================
  // 大きさ・はじまり
  // =====================================================================
  let lastPort = null;
  function resize() {
    W = Math.max(1, G.innerWidth); H = Math.max(1, G.innerHeight);
    const dev = G.devicePixelRatio || 1;
    dpr = quality === 'eco' ? 1 : quality === 'high' ? Math.min(dev, 2.5) : Math.min(dev, 1.75);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    layout();
    if (lastPort !== null && lastPort !== LY.port) { homeBooks(false); for (const bk of books) if (bk.state !== 'floor' && bk.state !== 'slot') { bk.state = 'floor'; bk.x = bk.home.x; bk.y = bk.home.y; } HOLD = null; }
    lastPort = LY.port;
    OUTB = null; OUTHB = null; FULL.lay = null; for (const n of NS) GR[n].z = GR[n].dark = null; buildStatic(); placeBookBtn(); dirty = true;
  }
  function seed() {
    seedSnow(); seedStars();
    Object.assign(FIRE, { fuel: 2.6, lv: 0.9, lvShow: 0.9, ember: 0, flare: 0, out: false, logs: 6, sparks: [], wisps: [], wispT: 0, logAnim: null, crackT: 1.5, emitT: 0, toldOut: false, toldLogs: false });
    CH.on = false; lampLabel(); CH.lv = CH.sq = CH.open = CH.swell = 0; CH.b.length = 0; LENS.length = 0; FULL.on = false; FULL.lv = 0; OFFSH.t = CAT.t = -1; CAT.mood = 0; for (const n of ['room', 'fire', 'cat']) Object.assign(GR[n], { lv: 0, on: 0, z: null, dark: null }); const lb = $('lightBtn'); if (lb) lb.setAttribute('aria-pressed', 'false');
    SHK.dx = 0; SHK.v = 0; HOLD = null; B.classList.remove('sr-grab');
    seedBooks();
  }
  function frame(now) {
    requestAnimationFrame(frame);
    if (D.hidden) { last = 0; return; }
    let dt = last ? (now - last) / 1000 : 0; last = now; dt = Math.min(dt, 0.05) * speed;
    if (paused) { if (dirty) render(); return; }
    T += dt; update(dt); render();
  }
  G.addEventListener('resize', resize);
  resize(); seed();
  if (reduce) {
    setPaused(true); T = 20; render();
    showNotice(L('動きを減らす設定に合わせて、止めた状態で表示しています。本や薪は、止めたままでも運べます。「動きを再開する」で動きます。', 'Shown paused to match your reduced-motion setting. You can still move the books and logs. Press “Resume” to start.'), 12000);
  } else {
    setPaused(false);
    showNotice(L('暖炉の火がともる、雪の夜の部屋です。床の本を本棚へ、かごの薪を暖炉へ、指で運べます。何も記録しません。', 'A warm room on a snowy night. Carry the books on the floor to the shelf and the logs to the fireplace with your finger. Nothing is recorded.'), 10000);
  }
  setTimeout(() => { if (!OUTHB) buildOutside(true); }, 2600); // 窓のくっきり版は、手のあいたときに先に作っておく
  requestAnimationFrame(frame);
})();
