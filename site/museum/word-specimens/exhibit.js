// 吉岡美術館 毒の棟 P-13 言葉の標本室
// 古い部屋の大きな障子。言葉が蝶になって飛び、つかまえると障子の桝に針でとめられ、色が抜けて標本になる。
// 標本で桝がうまると、障子の向こうから手が何本も突き破り、巨大な目がのぞく。障子は破りつくされて桟（窓の骨格）だけになり、
// 向こうの顔はニタニタ笑って去っていく。そのとき、まだ飛んでいた蝶はみな腐って、翅がもげ、粉になって床に落ちる。
// しばらくして障子は張りなおされ、床の粉から言葉はまた生まれる。
// 2D の canvas だけで描く（光の粒の仕上げは ../museum-paint.js）。外部の読み込み・保存・通信はない。HTML を文字列で書きかえない。点滅はしない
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
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  function rng(seed) { let s = (seed * 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  const hsh = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
  const emit = (t, v) => { try { G.dispatchEvent(new CustomEvent('mu-demo', { detail: { t, v: v || 0 } })); } catch (e) { } };
  // 読み上げ用（#notice）。画面には出さない（共通の見た目で隠す）
  let noticeT = 0;
  function say(ja, en, ms) { const n = $('notice'); if (!n) return; n.textContent = L(ja, en); clearTimeout(noticeT); noticeT = setTimeout(() => { n.textContent = ''; }, ms || 7000); }
  const FONT = '"Hiragino Mincho ProN","Yu Mincho","Noto Serif JP",serif';
  const S = { W: 1, H: 1, M: 100, T: 0, idle: 0, dpr: 1, pointer: null };

  // ---------- 小さな道具 ----------
  function mk(w, h) { const c = D.createElement('canvas'); c.width = Math.max(1, Math.ceil(w * S.dpr)); c.height = Math.max(1, Math.ceil(h * S.dpr)); const x = c.getContext('2d'); x.setTransform(S.dpr, 0, 0, S.dpr, 0, 0); return { c, x, w, h }; }
  function hex(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function shade(h, k, a) { const c = hex(h); const t = k < 0 ? 0 : 255, m = Math.abs(k); const r = c.map((v) => Math.round(v + (t - v) * m)); return a == null ? `rgb(${r[0]},${r[1]},${r[2]})` : `rgba(${r[0]},${r[1]},${r[2]},${a})`; }
  const hsla = (h, s, l, a) => `hsla(${h.toFixed(1)},${s.toFixed(1)}%,${l.toFixed(1)}%,${a.toFixed(3)})`;
  // 円柱のような陰影の帯（指・腕）
  function limb(c, x1, y1, x2, y2, w1, w2, col, k) {
    const dx = x2 - x1, dy = y2 - y1, Ln = Math.hypot(dx, dy) || 1, nx = -dy / Ln, ny = dx / Ln; k = k || 0;
    const g = c.createLinearGradient(x1 + nx * w1, y1 + ny * w1, x1 - nx * w1, y1 - ny * w1);
    g.addColorStop(0, shade(col, -0.6 + k)); g.addColorStop(0.32, shade(col, -0.12 + k)); g.addColorStop(0.55, shade(col, 0.2 + k)); g.addColorStop(0.82, shade(col, -0.22 + k)); g.addColorStop(1, shade(col, -0.7 + k));
    c.fillStyle = g; c.beginPath();
    const an = Math.atan2(ny, nx);
    c.moveTo(x1 + nx * w1, y1 + ny * w1); c.lineTo(x2 + nx * w2, y2 + ny * w2); c.arc(x2, y2, w2, an, an + Math.PI, true);
    c.lineTo(x1 - nx * w1, y1 - ny * w1); c.arc(x1, y1, w1, an + Math.PI, an, true); c.fill();
  }
  // 逆光の帯：向こうの赤い明かりで、ふちだけが光る（手前からはわずかな明かり）
  function limbRim(c, x1, y1, x2, y2, w1, w2, col, rim) {
    const dx = x2 - x1, dy = y2 - y1, Ln = Math.hypot(dx, dy) || 1, nx = -dy / Ln, ny = dx / Ln;
    const g = c.createLinearGradient(x1 + nx * w1, y1 + ny * w1, x1 - nx * w1, y1 - ny * w1);
    g.addColorStop(0, rim); g.addColorStop(0.1, shade(col, -0.25)); g.addColorStop(0.35, shade(col, -0.5)); g.addColorStop(0.6, shade(col, -0.1)); g.addColorStop(0.85, shade(col, -0.55)); g.addColorStop(1, shade(col, -0.75));
    c.fillStyle = g; c.beginPath();
    const an = Math.atan2(ny, nx);
    c.moveTo(x1 + nx * w1, y1 + ny * w1); c.lineTo(x2 + nx * w2, y2 + ny * w2); c.arc(x2, y2, w2, an, an + Math.PI, true);
    c.lineTo(x1 - nx * w1, y1 - ny * w1); c.arc(x1, y1, w1, an + Math.PI, an, true); c.fill();
  }
  function blob(c, x, y, rx, ry, rgb, a) { const g = c.createRadialGradient(x, y, 0, x, y, Math.max(rx, ry)); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`); c.fillStyle = g; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill(); }

  // ===================== 言葉 =====================
  const WORDS = EN ? ['like', 'thank you', 'it’s okay', 'I love you', 'sorry', 'hang in there', 'good work', 'see you tomorrow', 'I’m home'] : ['いいね', 'ありがとう', 'だいじょうぶ', 'すき', 'ごめんね', 'がんばれ', 'おつかれ', 'また明日', 'ただいま'];
  const LIKE = WORDS[0], HOME = WORDS[WORDS.length - 1];
  const NPAN = 12;

  // ===================== 蝶（翅の片側を前もって描く） =====================
  // 片側の翅：前翅は先がとがり外縁が波打つ。後翅は丸く、細い尾がある。翅脈・縁の帯と白い斑・鱗粉・透けた窓。
  // 美しさの中の不気味さ：後翅の目玉模様（よく見ると人の目）、ふちのただれ、虫食いの穴。
  const SPR = new Map();
  const SU = 56; // 下描きの大きさ（片側の幅）
  function wingPal(hue, v) {
    if (v === 'gray') return { h: 38, s: 0.1, l: 1.02, a: 0.94 };
    if (v === 'rot') return { h: 22 + (hue % 20), s: 0.42, l: 0.42, a: 0.95 };
    return { h: hue, s: 1, l: 1, a: 0.9 };
  }
  function forePath(x, u, r) {
    x.beginPath(); x.moveTo(0, -0.06 * u);
    x.bezierCurveTo(0.22 * u, -0.5 * u, 0.62 * u, -0.86 * u, 0.98 * u, -0.8 * u);
    // 外縁（小さく波打つ）
    const n = 7; let px = 0.98 * u, py = -0.8 * u;
    for (let i = 1; i <= n; i++) { const t = i / n, ex = lerp(0.98, 0.6, t) * u - Math.sin(t * Math.PI) * 0.06 * u, ey = lerp(-0.8, 0.02, t) * u; const mx = (px + ex) / 2 + 0.035 * u * (0.6 + r() * 0.5), my = (py + ey) / 2; x.quadraticCurveTo(mx, my, ex, ey); px = ex; py = ey; }
    x.bezierCurveTo(0.42 * u, 0.06 * u, 0.18 * u, 0.04 * u, 0, -0.06 * u); x.closePath();
  }
  function hindPath(x, u, r) {
    x.beginPath(); x.moveTo(0.02 * u, 0.0);
    x.bezierCurveTo(0.3 * u, -0.02 * u, 0.7 * u, 0.05 * u, 0.74 * u, 0.26 * u);
    const n = 6; let px = 0.74 * u, py = 0.26 * u;
    for (let i = 1; i <= n; i++) { const t = i / n, an = lerp(-0.1, 1.55, t), ex = 0.36 * u + Math.cos(an) * 0.38 * u, ey = 0.3 * u + Math.sin(an) * 0.36 * u; const mx = (px + ex) / 2 + Math.cos(an) * 0.04 * u * (0.5 + r()), my = (py + ey) / 2 + Math.sin(an) * 0.04 * u * (0.5 + r()); x.quadraticCurveTo(mx, my, ex, ey); px = ex; py = ey; }
    // 尾
    x.quadraticCurveTo(0.34 * u, 0.74 * u, 0.3 * u, 1.0 * u); x.quadraticCurveTo(0.26 * u, 1.04 * u, 0.24 * u, 0.98 * u); x.quadraticCurveTo(0.22 * u, 0.74 * u, 0.12 * u, 0.6 * u);
    x.bezierCurveTo(0.04 * u, 0.42 * u, 0.0, 0.2 * u, 0.02 * u, 0.0); x.closePath();
  }
  function halfWing(hue, v) {
    const hb = Math.round(hue / 15) * 15 % 360, key = hb + '|' + v + '|' + S.dpr;
    let s = SPR.get(key); if (s) return s;
    const u = SU, cw = u * 1.08, ch = u * 2.1, o = mk(cw, ch), x = o.x, P = wingPal(hb, v), r = rng(hb * 7 + (v === 'rot' ? 3 : v === 'gray' ? 2 : 1));
    x.translate(0.02 * u, 0.98 * u);
    const H = P.h, sat = (k) => clamp(k * P.s, 0, 100), lt = (k) => clamp(k * P.l, 0, 100);
    const paint = (path, cxp, cyp, rad, h2) => {
      path(x, u, rng(hb + 11));
      const g = x.createRadialGradient(0, 0, u * 0.04, cxp, cyp, rad);
      g.addColorStop(0, hsla(H, sat(40), lt(9), P.a)); g.addColorStop(0.28, hsla(H, sat(62), lt(26), P.a)); g.addColorStop(0.62, hsla(h2, sat(80), lt(48), P.a * 0.92)); g.addColorStop(0.86, hsla(h2 + 18, sat(86), lt(62), P.a * 0.8)); g.addColorStop(1, hsla(H, sat(35), lt(10), P.a));
      x.fillStyle = g; x.fill();
    };
    paint(hindPath, 0.3 * u, 0.3 * u, u * 0.75, H + 25);
    paint(forePath, 0.55 * u, -0.45 * u, u * 1.0, H - 20);
    // 縁の暗い帯と白い斑
    x.save(); forePath(x, u, rng(hb + 11)); x.clip();
    for (const [lw, al] of [[0.26, 0.16], [0.17, 0.22], [0.1, 0.3], [0.045, 0.35]]) { x.strokeStyle = hsla(H, sat(30), lt(7), al); x.lineWidth = u * lw; forePath(x, u, rng(hb + 11)); x.stroke(); } // 縁の帯はふちほど濃く、内へにじむ（一本の線にしない）
    for (let i = 0; i < 7; i++) { const t = (i + 0.5) / 7, px = lerp(0.9, 0.6, t) * u - Math.sin(t * Math.PI) * 0.1 * u, py = lerp(-0.74, -0.02, t) * u; blob(x, px, py, u * 0.025, u * 0.02, v === 'rot' ? '120,100,70' : '255,250,235', 0.85); }
    // 透けた窓（翅の先の近くに、薄く抜けた小部屋）
    x.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 3; i++) { x.fillStyle = 'rgba(0,0,0,.55)'; x.beginPath(); x.ellipse((0.62 + i * 0.09) * u, (-0.55 + i * 0.07) * u, u * 0.045, u * 0.08, -0.7, 0, TAU); x.fill(); }
    x.globalCompositeOperation = 'source-over';
    x.restore();
    x.save(); hindPath(x, u, rng(hb + 11)); x.clip();
    for (const [lw, al] of [[0.22, 0.16], [0.14, 0.22], [0.08, 0.3], [0.04, 0.35]]) { x.strokeStyle = hsla(H, sat(30), lt(7), al); x.lineWidth = u * lw; hindPath(x, u, rng(hb + 11)); x.stroke(); }
    for (let i = 0; i < 6; i++) { const an = lerp(-0.1, 1.5, (i + 0.5) / 6); blob(x, 0.36 * u + Math.cos(an) * 0.32 * u, 0.3 * u + Math.sin(an) * 0.3 * u, u * 0.022, u * 0.022, v === 'rot' ? '110,90,60' : '255,245,225', 0.8); }
    // 目玉模様（外から黒・金・黒の輪、その中に湿った白目と瞳）
    const ex = 0.4 * u, ey = 0.36 * u, er = 0.13 * u;
    x.fillStyle = 'rgba(8,4,6,.92)'; x.beginPath(); x.ellipse(ex, ey, er * 1.25, er * 1.1, 0.3, 0, TAU); x.fill();
    x.fillStyle = v === 'gray' ? 'rgba(170,165,150,.9)' : v === 'rot' ? 'rgba(120,90,40,.9)' : hsla(H + 180, 80, 62, 0.95); x.beginPath(); x.ellipse(ex, ey, er * 1.05, er * 0.92, 0.3, 0, TAU); x.fill();
    x.fillStyle = 'rgba(10,5,6,.95)'; x.beginPath(); x.ellipse(ex, ey, er * 0.86, er * 0.74, 0.3, 0, TAU); x.fill();
    const sg = x.createRadialGradient(ex - er * 0.2, ey - er * 0.2, er * 0.05, ex, ey, er * 0.75);
    sg.addColorStop(0, v === 'rot' ? '#a89470' : '#fffaf0'); sg.addColorStop(0.7, v === 'rot' ? '#6e5c40' : '#e5d9c4'); sg.addColorStop(1, v === 'rot' ? '#3a2c1c' : '#9c8774');
    x.fillStyle = sg; x.beginPath(); x.moveTo(ex - er * 0.72, ey); x.quadraticCurveTo(ex, ey - er * 0.72, ex + er * 0.72, ey); x.quadraticCurveTo(ex, ey + er * 0.62, ex - er * 0.72, ey); x.fill();
    const ig = x.createRadialGradient(ex + er * 0.06, ey, 0, ex + er * 0.06, ey, er * 0.34);
    ig.addColorStop(0, '#050304'); ig.addColorStop(0.32, '#0a0606'); ig.addColorStop(0.36, v === 'gray' ? '#58554d' : '#5e4a22'); ig.addColorStop(0.85, v === 'gray' ? '#36342e' : '#2d220f'); ig.addColorStop(1, '#0b0705');
    x.fillStyle = ig; x.beginPath(); x.arc(ex + er * 0.06, ey, er * 0.34, 0, TAU); x.fill();
    x.fillStyle = 'rgba(255,255,255,.85)'; x.beginPath(); x.arc(ex - er * 0.06, ey - er * 0.12, er * 0.07, 0, TAU); x.fill();
    x.strokeStyle = 'rgba(150,30,30,.45)'; x.lineWidth = 0.6; for (let k = 0; k < 4; k++) { const a0 = r() * TAU; x.beginPath(); x.moveTo(ex + Math.cos(a0) * er * 0.7, ey + Math.sin(a0) * er * 0.5); x.lineTo(ex + Math.cos(a0) * er * 0.42, ey + Math.sin(a0) * er * 0.3); x.stroke(); }
    x.restore();
    // 翅脈（根もとから細く、先ほど淡く）
    x.lineCap = 'round';
    const vein = (x1, y1, cx1, cy1, x2, y2) => { const g = x.createLinearGradient(x1, y1, x2, y2); g.addColorStop(0, hsla(H, sat(30), lt(6), 0.75)); g.addColorStop(1, hsla(H, sat(30), lt(10), 0.15)); x.strokeStyle = g; x.lineWidth = u * 0.012; x.beginPath(); x.moveTo(x1, y1); x.quadraticCurveTo(cx1, cy1, x2, y2); x.stroke(); };
    x.save(); forePath(x, u, rng(hb + 11)); x.clip();
    for (let i = 0; i < 8; i++) { const t = i / 7, tx = lerp(0.95, 0.5, t) * u, ty = lerp(-0.78, 0.0, t) * u; vein(0.02 * u, -0.04 * u, tx * 0.45, ty * 0.6 - 0.05 * u, tx, ty); }
    x.restore(); x.save(); hindPath(x, u, rng(hb + 11)); x.clip();
    for (let i = 0; i < 7; i++) { const an = lerp(-0.2, 1.7, i / 6); vein(0.03 * u, 0.02 * u, 0.2 * u, 0.15 * u, 0.36 * u + Math.cos(an) * 0.4 * u, 0.3 * u + Math.sin(an) * 0.38 * u); }
    x.restore();
    // ただれ（ふち近くの茶色いしみ、まん中がにぶく光る）と虫食いの穴
    x.save(); x.globalCompositeOperation = 'source-atop';
    const nU = v === 'rot' ? 9 : 3;
    for (let i = 0; i < nU; i++) { const fore = r() < 0.55, px = fore ? (0.55 + r() * 0.35) * u : (0.35 + r() * 0.35) * u, py = fore ? (-0.65 + r() * 0.55) * u : (0.2 + r() * 0.4) * u, rr = u * (0.04 + r() * 0.07);
      blob(x, px, py, rr * 1.3, rr, v === 'gray' ? '60,52,40' : '72,30,14', 0.6); blob(x, px - rr * 0.2, py - rr * 0.2, rr * 0.35, rr * 0.3, v === 'gray' ? '150,140,120' : '190,150,90', 0.35); }
    for (let i = 0; i < 260; i++) { const px = r() * u, py = (r() * 1.9 - 0.9) * u; x.fillStyle = v === 'rot' ? `rgba(60,40,20,${(0.1 + r() * 0.25).toFixed(2)})` : hsla(H + r() * 40 - 20, sat(70), lt(70 + r() * 25), 0.12 + r() * 0.25); x.fillRect(px, py, 0.7, 0.7); }
    x.restore();
    x.globalCompositeOperation = 'destination-out';
    const nH = v === 'rot' ? 14 : 4;
    for (let i = 0; i < nH; i++) { const fore = r() < 0.5, an = r() * TAU, px = fore ? (0.6 + r() * 0.38) * u : (0.4 + r() * 0.36) * u, py = fore ? (-0.75 + r() * 0.7) * u : (0.15 + r() * 0.55) * u, rr = u * (0.015 + r() * (v === 'rot' ? 0.06 : 0.03));
      x.beginPath(); for (let k = 0; k < 7; k++) { const a = an + k / 7 * TAU, q = rr * (0.6 + r() * 0.7); k ? x.lineTo(px + Math.cos(a) * q, py + Math.sin(a) * q) : x.moveTo(px + Math.cos(a) * q, py + Math.sin(a) * q); } x.closePath(); x.fill(); }
    if (v === 'rot') { for (let i = 0; i < 6; i++) { const t = r(), px = lerp(0.98, 0.6, t) * u, py = lerp(-0.8, 0.0, t) * u; x.beginPath(); x.moveTo(px + 0.1 * u, py - 0.05 * u); x.lineTo(px - 0.08 * u, py + 0.02 * u); x.lineTo(px + 0.1 * u, py + 0.09 * u); x.fill(); } }
    x.globalCompositeOperation = 'source-over';
    s = { c: o.c, w: cw, h: ch, ox: 0.02 * u, oy: 0.98 * u, u };
    SPR.set(key, s); return s;
  }
  function bodySpr(v) {
    const key = 'body|' + v + '|' + S.dpr; let s = SPR.get(key); if (s) return s;
    const u = SU, o = mk(u * 0.5, u * 1.9), x = o.x, cxb = u * 0.25;
    const col = v === 'gray' ? '#5d574c' : v === 'rot' ? '#3a2a1a' : '#2a2026';
    x.strokeStyle = shade(col, 0.2, 0.9); x.lineWidth = 0.8; x.lineCap = 'round';
    for (const sg of [-1, 1]) { x.beginPath(); x.moveTo(cxb + sg * 0.02 * u, 0.28 * u); x.quadraticCurveTo(cxb + sg * 0.1 * u, 0.05 * u, cxb + sg * 0.2 * u, 0.02 * u); x.stroke(); x.fillStyle = shade(col, 0.1); x.beginPath(); x.ellipse(cxb + sg * 0.2 * u, 0.02 * u, 0.018 * u, 0.03 * u, sg * 0.6, 0, TAU); x.fill(); }
    limb(x, cxb, 0.36 * u, cxb, 0.62 * u, 0.06 * u, 0.055 * u, col, 0.1);
    for (let i = 0; i < 7; i++) limb(x, cxb, (0.66 + i * 0.1) * u, cxb, (0.74 + i * 0.1) * u, (0.05 - i * 0.004) * u, (0.046 - i * 0.004) * u, col, 0.05);
    x.fillStyle = shade(col, 0.15); x.beginPath(); x.arc(cxb, 0.31 * u, 0.045 * u, 0, TAU); x.fill();
    x.strokeStyle = shade(col, 0.4, 0.35); x.lineWidth = 0.5; for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU; x.beginPath(); x.moveTo(cxb + Math.cos(a) * 0.04 * u, 0.48 * u + Math.sin(a) * 0.1 * u); x.lineTo(cxb + Math.cos(a) * 0.08 * u, 0.48 * u + Math.sin(a) * 0.14 * u); x.stroke(); }
    s = { c: o.c, w: u * 0.5, h: u * 1.9, ox: cxb, oy: 0.98 * u, u }; SPR.set(key, s); return s;
  }
  const GLOW = new Map();
  function glowSpr(hue) {
    const hb = Math.round(hue / 30) * 30 % 360; let g = GLOW.get(hb); if (g) return g;
    const c = D.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, hsla(hb, 90, 70, 0.55)); gr.addColorStop(0.35, hsla(hb, 90, 60, 0.2)); gr.addColorStop(1, hsla(hb, 90, 50, 0)); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); GLOW.set(hb, c); return c;
  }
  // 蝶を描く。k：はばたき（0〜1、0 で翅が閉じる）。mix：腐りの度合い。v0：ふだんの絵（live か gray）
  function drawFly(c, x, y, hue, size, k, tilt, mix, v0, wl, wr) {
    const s = size / SU;
    c.save(); c.translate(x, y); c.rotate(tilt); c.scale(s, s);
    const kk = 0.12 + 0.88 * k;
    for (const sg of [-1, 1]) {
      if ((sg < 0 && wl === false) || (sg > 0 && wr === false)) continue;
      c.save(); c.scale(sg * kk, 1);
      const a = halfWing(hue, v0);
      if (mix < 1) { c.globalAlpha *= 1; c.drawImage(a.c, -a.ox, -a.oy, a.w, a.h); }
      if (mix > 0) { const b = halfWing(hue, 'rot'); c.globalAlpha = (c.globalAlpha || 1) * mix; c.drawImage(b.c, -b.ox, -b.oy, b.w, b.h); }
      c.restore();
    }
    const bd = bodySpr(mix > 0.5 ? 'rot' : v0); c.drawImage(bd.c, -bd.ox, -bd.oy - 0.42 * SU, bd.w, bd.h);
    c.restore();
  }

  // ===================== 部屋と障子の配置 =====================
  function layout() {
    const W = S.W, H = S.H, port = H > W * 1.15;
    const cols = port ? 3 : 6, rows = port ? 4 : 2;
    let x0, x1, y0, y1;
    if (port) { x0 = W * 0.05; x1 = W * 0.95; y0 = H * 0.33; y1 = H * 0.87; }
    else { x0 = W * 0.06; x1 = W * 0.94; y0 = H * 0.24; y1 = H * 0.87; }
    const ft = Math.max(7, Math.min(W, H) * 0.018), bw = Math.max(4, ft * 0.62), kw = Math.max(1.4, ft * 0.2);
    const iw = (x1 - x0 - ft * 2 - bw * (cols - 1)) / cols, ih = (y1 - y0 - ft * 2 - bw * (rows - 1)) / rows;
    const pan = [];
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) pan.push({ x: x0 + ft + i * (iw + bw), y: y0 + ft + j * (ih + bw), w: iw, h: ih, i, j });
    S.L = { port, cols, rows, x0, x1, y0, y1, ft, bw, kw, pan, floor: y1, win: port ? [W * 0.84, H * 0.2] : [W * 0.87, H * 0.13] };
  }

  // 壁・床・鴨居と敷居（動かないので前もって描く）
  function makeBg() {
    const { W, H } = S, Lr = S.L, o = mk(W, H), x = o.x;
    let g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0d0807'); g.addColorStop(0.5, '#1d130d'); g.addColorStop(1, '#120b08'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    // 板壁：細い木目、板の継ぎ目
    const r = rng(77);
    const bwid = Math.max(36, W / 16);
    for (let bx = 0; bx < W; bx += bwid) {
      const lg = x.createLinearGradient(bx, 0, bx + bwid, 0); const t = 0.9 + r() * 0.25;
      lg.addColorStop(0, `rgba(10,6,4,.55)`); lg.addColorStop(0.06, `rgba(${Math.round(52 * t)},${Math.round(34 * t)},${Math.round(22 * t)},.35)`); lg.addColorStop(0.5, `rgba(${Math.round(62 * t)},${Math.round(40 * t)},${Math.round(25 * t)},.25)`); lg.addColorStop(1, 'rgba(10,6,4,.4)');
      x.fillStyle = lg; x.fillRect(bx, 0, bwid, Lr.floor);
      for (let k = 0; k < 9; k++) { const gx = bx + r() * bwid; x.strokeStyle = `rgba(${r() < 0.5 ? '120,84,52' : '8,5,3'},${(0.05 + r() * 0.08).toFixed(3)})`; x.lineWidth = 0.6 + r() * 0.9; x.beginPath(); x.moveTo(gx, 0); for (let yy = 0; yy <= Lr.floor; yy += 24) x.lineTo(gx + Math.sin(yy * 0.012 + k + bx) * (2 + r() * 2), yy); x.stroke(); }
    }
    // 障子の明かりが壁と天井に返す、やわらかな光
    const scx = (Lr.x0 + Lr.x1) / 2, scy = (Lr.y0 + Lr.y1) / 2, sw = Lr.x1 - Lr.x0;
    g = x.createRadialGradient(scx, scy, sw * 0.1, scx, scy, sw * 0.8); g.addColorStop(0, 'rgba(255,190,120,.18)'); g.addColorStop(0.5, 'rgba(200,120,60,.07)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    // 床：板の間（奥へ向かう継ぎ目）と、障子の明かりの映り込み
    const fy = Lr.floor;
    g = x.createLinearGradient(0, fy, 0, H); g.addColorStop(0, '#2a1a10'); g.addColorStop(1, '#0c0705'); x.fillStyle = g; x.fillRect(0, fy, W, H - fy);
    x.strokeStyle = 'rgba(0,0,0,.45)'; x.lineWidth = 1;
    for (let i = -14; i <= 14; i++) { x.beginPath(); x.moveTo(W / 2 + i * W * 0.045, fy); x.lineTo(W / 2 + i * W * 0.16, H); x.stroke(); }
    g = x.createLinearGradient(0, fy, 0, H); g.addColorStop(0, 'rgba(255,200,130,.22)'); g.addColorStop(0.4, 'rgba(255,180,110,.06)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(Lr.x0, fy, Lr.x1 - Lr.x0, H - fy);
    // 鴨居（上の溝の木）と敷居（下）
    const beam = (yy, hh, top) => { const bg = x.createLinearGradient(0, yy, 0, yy + hh); bg.addColorStop(0, top ? '#3c2616' : '#4a2e1a'); bg.addColorStop(0.5, top ? '#24160c' : '#2c1b0f'); bg.addColorStop(1, '#100905'); x.fillStyle = bg; x.fillRect(0, yy, W, hh); x.fillStyle = 'rgba(255,200,140,.12)'; x.fillRect(0, top ? yy + hh - 1.5 : yy, W, 1.2); };
    beam(Lr.y0 - Lr.ft * 2.2, Lr.ft * 2.2, true);
    beam(Lr.y1, Lr.ft * 0.9, false);
    // 四隅を暗く
    g = x.createRadialGradient(W / 2, H * 0.5, Math.min(W, H) * 0.3, W / 2, H * 0.5, Math.max(W, H) * 0.75); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.6)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    S.bg = o;
  }
  // 障子紙（桝ごとに、繊維のある和紙。向こうからの明かりで中ほどが明るい）
  function makePaper() {
    const Lr = S.L, o = mk(S.W, S.H), x = o.x, r = rng(31);
    for (const p of Lr.pan) {
      const g = x.createRadialGradient(p.x + p.w * 0.5, p.y + p.h * 0.45, Math.min(p.w, p.h) * 0.1, p.x + p.w * 0.5, p.y + p.h * 0.5, Math.max(p.w, p.h) * 0.8);
      g.addColorStop(0, '#d9bd8e'); g.addColorStop(0.55, '#b8935f'); g.addColorStop(1, '#6e5233'); x.fillStyle = g; x.fillRect(p.x - 1, p.y - 1, p.w + 2, p.h + 2);
      x.save(); x.beginPath(); x.rect(p.x, p.y, p.w, p.h); x.clip();
      // 楮の繊維
      for (let i = 0; i < p.w * p.h / 90; i++) { const fx = p.x + r() * p.w, fy = p.y + r() * p.h, an = r() * TAU, ln = 3 + r() * 14; x.strokeStyle = r() < 0.6 ? `rgba(255,240,210,${(0.05 + r() * 0.12).toFixed(3)})` : `rgba(80,55,30,${(0.04 + r() * 0.07).toFixed(3)})`; x.lineWidth = 0.4 + r() * 0.5; x.beginPath(); x.moveTo(fx, fy); x.quadraticCurveTo(fx + Math.cos(an + 0.6) * ln * 0.5, fy + Math.sin(an + 0.6) * ln * 0.5, fx + Math.cos(an) * ln, fy + Math.sin(an) * ln); x.stroke(); }
      // 古い紙のしみ
      for (let i = 0; i < 2; i++) blob(x, p.x + r() * p.w, p.y + r() * p.h, p.w * (0.08 + r() * 0.12), p.h * (0.06 + r() * 0.1), '90,60,30', 0.12);
      x.restore();
    }
    return o;
  }
  // 桟（障子の骨格）：外の框、桝を分ける太い桟、桝の中の細い組子
  function makeLattice() {
    const Lr = S.L, o = mk(S.W, S.H), x = o.x;
    const wood = (rx, ry, rw, rh, vert, k) => { const g = vert ? x.createLinearGradient(rx, 0, rx + rw, 0) : x.createLinearGradient(0, ry, 0, ry + rh); g.addColorStop(0, shade('#3a2414', -0.55)); g.addColorStop(0.3, shade('#3a2414', 0.08 + k)); g.addColorStop(0.55, shade('#3a2414', -0.1)); g.addColorStop(1, shade('#3a2414', -0.7)); x.fillStyle = g; x.fillRect(rx, ry, rw, rh); };
    for (const p of Lr.pan) {
      // 組子：縦 1 本・横 2 本
      for (let i = 1; i < 2; i++) wood(p.x + p.w * i / 2 - Lr.kw / 2, p.y, Lr.kw, p.h, true, -0.1);
      for (let j = 1; j < 3; j++) wood(p.x, p.y + p.h * j / 3 - Lr.kw / 2, p.w, Lr.kw, false, -0.1);
    }
    const { x0, x1, y0, y1, ft, bw, cols, rows } = Lr, p0 = Lr.pan[0];
    for (let i = 1; i < cols; i++) wood(p0.x + i * (p0.w + bw) - bw, y0, bw, y1 - y0, true, 0);
    for (let j = 1; j < rows; j++) wood(x0, p0.y + j * (p0.h + bw) - bw, x1 - x0, bw, false, 0);
    wood(x0, y0, ft, y1 - y0, true, 0.06); wood(x1 - ft, y0, ft, y1 - y0, true, 0.06); wood(x0, y0, x1 - x0, ft, false, 0.06); wood(x0, y1 - ft, x1 - x0, ft, false, 0.02);
    // 木目の細い線
    const r = rng(5); x.globalCompositeOperation = 'source-atop';
    for (let i = 0; i < 260; i++) { const vx = r() < 0.5, px = x0 + r() * (x1 - x0), py = y0 + r() * (y1 - y0); x.strokeStyle = `rgba(${r() < 0.5 ? '150,100,60' : '0,0,0'},${(0.06 + r() * 0.1).toFixed(3)})`; x.lineWidth = 0.5; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (vx ? 0 : 30 + r() * 60), py + (vx ? 30 + r() * 60 : 0)); x.stroke(); }
    x.globalCompositeOperation = 'source-over';
    return o;
  }

  // ===================== 向こうの顔（窓辺の、窓の外の人と同じ画風：陰影・粒子・顔いっぱいの笑い） =====================
  let FACE = null;
  function makeFace(fw) {
    const a = fw / 2, b = fw * 0.74, Sz = Math.ceil(fw * 2.4), o = mk(Sz, Sz), x = o.x, cxf = Sz / 2, cyf = Sz * 0.5, r = rng(913);
    const skin = '#c8bba5';
    const ell = (ex, ey, rx, ry, rot) => { x.beginPath(); x.ellipse(ex, ey, Math.abs(rx), Math.abs(ry), rot || 0, 0, TAU); };
    // 首と肩（暗がりに溶ける）
    let g = x.createLinearGradient(0, cyf + b * 0.7, 0, cyf + b * 2.2); g.addColorStop(0, shade(skin, -0.45)); g.addColorStop(0.4, 'rgba(30,14,12,.9)'); g.addColorStop(1, 'rgba(8,3,3,0)');
    x.fillStyle = g; x.beginPath(); x.moveTo(cxf - a * 0.42, cyf + b * 0.7); x.lineTo(cxf - a * 0.5, cyf + b * 1.3); x.quadraticCurveTo(cxf - a * 1.9, cyf + b * 1.45, cxf - a * 2.4, cyf + b * 2.2); x.lineTo(cxf + a * 2.4, cyf + b * 2.2); x.quadraticCurveTo(cxf + a * 1.9, cyf + b * 1.45, cxf + a * 0.5, cyf + b * 1.3); x.lineTo(cxf + a * 0.42, cyf + b * 0.7); x.fill();
    // 耳
    for (const sg of [-1, 1]) { const eg = x.createRadialGradient(cxf + sg * a * 0.95, cyf, 0, cxf + sg * a * 0.95, cyf, a * 0.24); eg.addColorStop(0, shade(skin, -0.1)); eg.addColorStop(1, shade(skin, -0.6)); x.fillStyle = eg; ell(cxf + sg * a * 0.96, cyf - b * 0.02, a * 0.14, b * 0.22, sg * 0.12); x.fill(); }
    // 顔の形：面長で、頬がこけ、笑いのぶんだけあごが横に張る
    const face = () => { x.beginPath(); x.moveTo(cxf, cyf - b); x.bezierCurveTo(cxf + a * 0.78, cyf - b, cxf + a * 1.0, cyf - b * 0.5, cxf + a * 0.96, cyf - b * 0.02); x.bezierCurveTo(cxf + a * 0.94, cyf + b * 0.42, cxf + a * 0.78, cyf + b * 0.8, cxf + a * 0.38, cyf + b * 0.98); x.quadraticCurveTo(cxf, cyf + b * 1.08, cxf - a * 0.38, cyf + b * 0.98); x.bezierCurveTo(cxf - a * 0.78, cyf + b * 0.8, cxf - a * 0.94, cyf + b * 0.42, cxf - a * 0.96, cyf - b * 0.02); x.bezierCurveTo(cxf - a * 1.0, cyf - b * 0.5, cxf - a * 0.78, cyf - b, cxf, cyf - b); x.closePath(); };
    g = x.createRadialGradient(cxf - a * 0.3, cyf - b * 0.45, a * 0.05, cxf, cyf, a * 1.3);
    g.addColorStop(0, shade(skin, 0.3)); g.addColorStop(0.45, skin); g.addColorStop(0.8, shade(skin, -0.38)); g.addColorStop(1, shade(skin, -0.7)); x.fillStyle = g; face(); x.fill();
    x.save(); face(); x.clip();
    const bl = (ex, ey, rx, ry, rgb, al) => blob(x, ex, ey, rx, ry, rgb, al);
    for (const sg of [-1, 1]) { bl(cxf + sg * a * 0.62, cyf + b * 0.3, a * 0.3, b * 0.2, '60,22,26', 0.4); bl(cxf + sg * a * 0.88, cyf - b * 0.38, a * 0.24, b * 0.3, '50,24,28', 0.35); bl(cxf + sg * a * 0.52, cyf + b * 0.06, a * 0.2, b * 0.08, '255,240,228', 0.3); }
    bl(cxf - a * 0.12, cyf - b * 0.66, a * 0.5, b * 0.2, '255,246,236', 0.32);
    bl(cxf, cyf + b * 1.0, a * 0.8, b * 0.22, '40,14,18', 0.55);
    // 額の深いしわ
    x.strokeStyle = 'rgba(70,32,34,.4)'; x.lineWidth = Math.max(0.8, a * 0.016);
    for (let k = 0; k < 4; k++) { const yy = cyf - b * (0.5 + k * 0.09); x.beginPath(); x.moveTo(cxf - a * (0.52 - k * 0.04), yy + b * 0.03); x.quadraticCurveTo(cxf, yy - b * (0.05 + 0.02 * Math.sin(k * 2.1)), cxf + a * (0.5 - k * 0.03), yy + b * 0.04); x.stroke(); }
    // 目のくぼみ（深く暗い）
    const er = a * 0.25, ey = cyf - b * 0.12, exs = a * 0.42;
    for (const sg of [-1, 1]) { bl(cxf + sg * exs, ey + er * 0.1, er * 2.0, er * 1.7, '22,6,10', 0.78); bl(cxf + sg * exs, ey + er * 1.3, er * 1.2, er * 0.45, '30,10,16', 0.5); }
    // 鼻（細く長い）
    bl(cxf + a * 0.04, cyf + b * 0.22, a * 0.15, b * 0.06, '50,20,26', 0.55); bl(cxf - a * 0.03, cyf + b * 0.0, a * 0.045, b * 0.22, '255,240,228', 0.32);
    x.fillStyle = 'rgba(28,8,12,.78)'; ell(cxf - a * 0.08, cyf + b * 0.24, a * 0.038, b * 0.022, 0.3); x.fill(); ell(cxf + a * 0.1, cyf + b * 0.24, a * 0.038, b * 0.022, -0.3); x.fill();
    // 口：顔の幅いっぱい、口角は頬の上まで吊りあがった笑い。歯は一本ずつ
    const my = cyf + b * 0.5, mw = a * 0.84, lc = [cxf - mw, my - b * 0.22], rc = [cxf + mw, my - b * 0.26];
    const mouth = () => { x.beginPath(); x.moveTo(lc[0], lc[1]); x.quadraticCurveTo(cxf, my + b * 0.02, rc[0], rc[1]); x.quadraticCurveTo(cxf + mw * 0.55, my + b * 0.3, cxf, my + b * 0.3); x.quadraticCurveTo(cxf - mw * 0.6, my + b * 0.3, lc[0], lc[1]); x.closePath(); };
    bl(cxf, my + b * 0.1, mw * 1.25, b * 0.3, '70,24,30', 0.32);
    x.fillStyle = '#120406'; mouth(); x.fill();
    x.save(); mouth(); x.clip();
    const upY = (t) => { const uu = (t + 1) / 2; return (1 - uu) * (1 - uu) * lc[1] + 2 * uu * (1 - uu) * (my + b * 0.02) + uu * uu * rc[1]; };
    x.fillStyle = '#7a2e36'; x.beginPath(); for (let i = 0; i <= 20; i++) { const t = -1 + i / 10, xx = cxf + t * mw; i ? x.lineTo(xx, upY(t) + b * 0.04) : x.moveTo(xx, upY(t) + b * 0.04); } x.lineTo(rc[0], rc[1] - b * 0.1); x.lineTo(lc[0], lc[1] - b * 0.1); x.closePath(); x.fill();
    const nT = 14, midY = (t) => upY(t) + b * (0.13 - 0.03 * t * t);
    for (let row = 0; row < 2; row++) for (let i = 0; i < nT; i++) {
      const t0 = -1 + (i + 0.06) * 2 / nT, t1 = -1 + (i + 0.94) * 2 / nT, tm = (t0 + t1) / 2;
      if (hsh(i + row * 20, 7) < 0.1) continue;
      const xa = cxf + t0 * mw, xb = cxf + t1 * mw, w = xb - xa;
      const top = row === 0 ? upY(tm) + b * 0.03 : midY(tm) + b * 0.022, bot = row === 0 ? midY(tm) - b * 0.006 * (1 + hsh(i, 3)) : top + b * (0.11 - 0.05 * tm * tm);
      const tg = x.createLinearGradient(xa, 0, xb, 0); tg.addColorStop(0, shade('#dcd2b4', -0.5 - 0.2 * Math.abs(tm))); tg.addColorStop(0.42, shade('#dcd2b4', 0.08 - 0.25 * Math.abs(tm))); tg.addColorStop(1, shade('#dcd2b4', -0.4 - 0.25 * Math.abs(tm)));
      x.fillStyle = tg; x.beginPath(); x.moveTo(xa, top); x.lineTo(xb, top); x.lineTo(xb - w * 0.05, bot - w * 0.25 * (row ? -1 : 1)); x.quadraticCurveTo((xa + xb) / 2, bot + w * 0.12 * (row ? -1 : 1), xa + w * 0.05, bot - w * 0.25 * (row ? -1 : 1)); x.closePath(); x.fill();
      x.fillStyle = 'rgba(120,96,40,.22)'; x.fillRect(xa, top, w, (bot - top) * 0.35);
    }
    const dg = x.createRadialGradient(cxf, my + b * 0.12, 0, cxf, my + b * 0.12, mw); dg.addColorStop(0, 'rgba(0,0,0,0)'); dg.addColorStop(0.7, 'rgba(0,0,0,.15)'); dg.addColorStop(1, 'rgba(0,0,0,.65)'); x.fillStyle = dg; x.fillRect(cxf - mw * 1.1, my - b * 0.5, mw * 2.2, b * 0.9);
    x.restore();
    x.strokeStyle = shade(skin, -0.65); x.lineWidth = Math.max(1, a * 0.026); mouth(); x.stroke();
    x.strokeStyle = 'rgba(255,235,225,.3)'; x.lineWidth = Math.max(0.8, a * 0.013); x.beginPath(); x.moveTo(cxf - mw * 0.55, my + b * 0.34); x.quadraticCurveTo(cxf, my + b * 0.41, cxf + mw * 0.5, my + b * 0.33); x.stroke();
    // 頬に刻まれる笑いじわ
    x.strokeStyle = 'rgba(50,16,22,.55)'; x.lineWidth = Math.max(1, a * 0.024);
    x.beginPath(); x.moveTo(lc[0] - a * 0.03, lc[1] + b * 0.06); x.quadraticCurveTo(cxf - a * 0.66, cyf + b * 0.1, cxf - a * 0.24, cyf + b * 0.16); x.stroke();
    x.beginPath(); x.moveTo(rc[0] + a * 0.03, rc[1] + b * 0.06); x.quadraticCurveTo(cxf + a * 0.68, cyf + b * 0.08, cxf + a * 0.26, cyf + b * 0.15); x.stroke();
    for (const [ux, uy] of [lc, rc]) { x.beginPath(); x.arc(ux, uy, a * 0.07, -0.5, 1.4); x.stroke(); }
    x.restore();
    // 頭の上から垂れる、細くぬれた長い髪（まばら）
    x.lineCap = 'round';
    for (let k = 0; k < 70; k++) { const sg = k % 2 ? 1 : -1, u = r(), sx = cxf + sg * a * (0.2 + u * 0.75), sy = cyf - b * (0.95 - u * 0.5), ln = b * (0.6 + r() * 1.3); x.strokeStyle = `rgba(${10 + r() * 20 | 0},${8 + r() * 10 | 0},${8 + r() * 10 | 0},${(0.35 + r() * 0.5).toFixed(2)})`; x.lineWidth = Math.max(0.6, a * (0.006 + r() * 0.01)); x.beginPath(); x.moveTo(sx, sy); x.bezierCurveTo(sx + sg * a * (0.15 + r() * 0.2), sy + ln * 0.3, sx + sg * a * (0.2 + r() * 0.3), sy + ln * 0.7, sx + sg * a * (0.1 + r() * 0.4), sy + ln); x.stroke(); }
    // 画素の粒子と、影の中の細かな斜線
    const pc = D.createElement('canvas'); pc.width = pc.height = 128; const px = pc.getContext('2d');
    for (let i = 0; i < 1400; i++) { const v = r(); px.fillStyle = v < 0.5 ? `rgba(0,0,0,${(r() * 0.22).toFixed(3)})` : `rgba(255,255,255,${(r() * 0.12).toFixed(3)})`; px.fillRect(r() * 128, r() * 128, 1 + r(), 1 + r()); }
    px.strokeStyle = 'rgba(0,0,0,.12)'; px.lineWidth = 0.7; for (let i = 0; i < 90; i++) { const sx = r() * 128, sy = r() * 128; px.beginPath(); px.moveTo(sx, sy); px.lineTo(sx + 8 + r() * 10, sy - 10 - r() * 8); px.stroke(); }
    x.globalCompositeOperation = 'source-atop'; x.fillStyle = x.createPattern(pc, 'repeat'); x.fillRect(0, 0, Sz, Sz); x.globalCompositeOperation = 'source-over';
    return { o, Sz, cxf, cyf, exs, ey: ey - cyf, er, fw, skin };
  }
  // 目（毎回描く）：湿った白目と細い血管、小さな瞳。ニタニタすると下まぶたが押しあがる
  function drawEye(c, ex, ey, R, lx, ly, smile, skin, seed) {
    const sclera = () => { c.beginPath(); c.ellipse(ex, ey, R, R * 0.92, 0, 0, TAU); };
    blob(c, ex, ey, R * 1.9, R * 1.7, '20,5,8', 0.55);
    let g = c.createRadialGradient(ex - R * 0.3, ey - R * 0.35, R * 0.1, ex, ey, R);
    g.addColorStop(0, '#fffcf2'); g.addColorStop(0.55, '#ece2cf'); g.addColorStop(0.86, '#c4b098'); g.addColorStop(1, '#7d6656'); c.fillStyle = g; sclera(); c.fill();
    c.save(); sclera(); c.clip();
    c.strokeStyle = 'rgba(165,32,32,.45)'; c.lineWidth = Math.max(0.6, R * 0.018);
    for (let k = 0; k < 12; k++) { const an = hsh(k, seed) * TAU, r0 = R * 1.02, r1 = R * (0.5 + 0.28 * hsh(k, seed * 3)); c.beginPath(); c.moveTo(ex + Math.cos(an) * r0, ey + Math.sin(an) * r0); c.quadraticCurveTo(ex + Math.cos(an + 0.22) * (r0 + r1) / 2, ey + Math.sin(an + 0.22) * (r0 + r1) / 2, ex + Math.cos(an + 0.07) * r1, ey + Math.sin(an + 0.07) * r1); c.stroke(); }
    const ix = ex + lx * R * 0.42, iy = ey + ly * R * 0.32, ir = R * 0.36;
    g = c.createRadialGradient(ix, iy, ir * 0.15, ix, iy, ir);
    g.addColorStop(0, '#2c2a1e'); g.addColorStop(0.5, '#5f5a3e'); g.addColorStop(0.8, '#3c3826'); g.addColorStop(1, 'rgba(18,16,10,.95)'); c.fillStyle = g; c.beginPath(); c.arc(ix, iy, ir, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(160,150,110,.25)'; c.lineWidth = Math.max(0.5, R * 0.01); for (let k = 0; k < 24; k++) { const an = k / 24 * TAU; c.beginPath(); c.moveTo(ix + Math.cos(an) * ir * 0.3, iy + Math.sin(an) * ir * 0.3); c.lineTo(ix + Math.cos(an + 0.1) * ir * 0.92, iy + Math.sin(an + 0.1) * ir * 0.92); c.stroke(); }
    c.fillStyle = '#000'; c.beginPath(); c.arc(ix, iy, ir * 0.3, 0, TAU); c.fill();
    c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.arc(ix - ir * 0.35, iy - ir * 0.42, Math.max(0.8, ir * 0.13), 0, TAU); c.fill();
    // 下まぶた（笑うと押しあがる）
    const lo = R * (0.95 - 0.75 * smile);
    g = c.createLinearGradient(0, ey + lo - R * 0.2, 0, ey + R); g.addColorStop(0, shade(skin, -0.35)); g.addColorStop(0.4, shade(skin, -0.05)); g.addColorStop(1, shade(skin, -0.3));
    c.fillStyle = g; c.beginPath(); c.moveTo(ex - R * 1.1, ey + R * 0.2); c.quadraticCurveTo(ex, ey + lo - R * 0.35 * smile, ex + R * 1.1, ey + R * 0.2); c.lineTo(ex + R * 1.1, ey + R * 1.2); c.lineTo(ex - R * 1.1, ey + R * 1.2); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(255,220,210,.5)'; c.lineWidth = Math.max(0.8, R * 0.03); c.beginPath(); c.moveTo(ex - R * 0.85, ey + R * 0.25 + (lo - R * 0.35 * smile) * 0.1); c.quadraticCurveTo(ex, ey + lo - R * 0.35 * smile - R * 0.02, ex + R * 0.85, ey + R * 0.25); c.stroke();
    c.restore();
    c.strokeStyle = 'rgba(18,5,8,.9)'; c.lineWidth = Math.max(1.2, R * 0.09); c.beginPath(); c.ellipse(ex, ey, R, R * 0.92, 0, Math.PI * 1.02, Math.PI * 1.98); c.stroke();
    c.strokeStyle = 'rgba(40,14,20,.5)'; c.lineWidth = Math.max(1, R * 0.045); c.beginPath(); c.ellipse(ex, ey - R * 0.05, R * 1.3, R * 1.22, 0, Math.PI * 1.12, Math.PI * 1.88); c.stroke();
    c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.ellipse(ex - R * 0.42, ey - R * 0.5, R * 0.15, R * 0.07, -0.6, 0, TAU); c.fill();
  }
  // 手（指は長く、関節が浮き、爪は黒ずんでいる）。手首が (0,0)、指は +y の向き。curl：曲げ（0 伸ばす〜1 つかむ）
  const SKIN_H = '#6e6058', RIM_H = 'rgba(225,105,80,.85)';
  function drawHand(c, x, y, ang, s, curl, sil, side) {
    c.save(); c.translate(x, y); c.rotate(ang); c.scale(side || 1, 1);
    const col = SKIN_H;
    if (sil) { c.fillStyle = c.strokeStyle = '#000'; c.lineCap = 'round'; }
    const finger = (bx, by, a0, len, w, bendDir) => {
      const parts = [0.46, 0.3, 0.24], bend = [0.25, 0.65, 0.55]; let px = bx, py = by, an = a0, ww = w;
      for (let k = 0; k < 3; k++) {
        an += curl * bend[k] * bendDir; const ln = len * parts[k] * (1 - curl * 0.18 * k);
        const nx = px - Math.sin(an) * ln, ny = py + Math.cos(an) * ln, w2 = ww * 0.88;
        if (sil) { c.lineWidth = ww * 2; c.beginPath(); c.moveTo(px, py); c.lineTo(nx, ny); c.stroke(); }
        else {
          limbRim(c, px, py, nx, ny, ww, w2, col, RIM_H);
          // 関節のしわ
          // 節の赤黒いくすみと、浅いしわ
          blob(c, px, py, ww * 1.1, ww * 1.1, k ? '90,40,40' : '70,30,30', 0.35);
          c.strokeStyle = 'rgba(50,28,24,.28)'; c.lineWidth = Math.max(0.4, ww * 0.08);
          { const jx = px - Math.sin(an) * ww * 0.3, jy = py + Math.cos(an) * ww * 0.3; c.beginPath(); c.moveTo(jx + Math.cos(an) * ww * 0.55, jy + Math.sin(an) * ww * 0.55); c.quadraticCurveTo(jx - Math.sin(an) * ww * 0.25, jy + Math.cos(an) * ww * 0.25, jx - Math.cos(an) * ww * 0.5, jy - Math.sin(an) * ww * 0.5); c.stroke(); }
          if (k === 2) blob(c, nx, ny, ww * 1.3, ww * 1.3, '40,50,70', 0.3);
          if (k === 2) { // 長く黒ずんだ爪
            c.save(); c.translate(nx + Math.sin(an) * w2 * 0.9, ny - Math.cos(an) * w2 * 0.9); c.rotate(an);
            const ng = c.createLinearGradient(-w2, 0, w2, 0); ng.addColorStop(0, '#2a2216'); ng.addColorStop(0.45, '#7d6c4c'); ng.addColorStop(1, '#221a10'); c.fillStyle = ng;
            c.beginPath(); c.moveTo(-w2 * 0.72, 0); c.quadraticCurveTo(-w2 * 0.8, w2 * 1.3, 0, w2 * 2.1); c.quadraticCurveTo(w2 * 0.8, w2 * 1.3, w2 * 0.72, 0); c.closePath(); c.fill();
            c.fillStyle = 'rgba(255,245,220,.25)'; c.beginPath(); c.ellipse(-w2 * 0.2, w2 * 0.7, w2 * 0.15, w2 * 0.5, 0, 0, TAU); c.fill(); c.restore();
          }
        }
        px = nx; py = ny; ww = w2;
      }
    };
    // 手首（穴の奥から出てくる。根もとは暗がりへ消える）
    if (!sil) limbRim(c, 0, -0.34 * s, 0, 0.04 * s, 0.17 * s, 0.21 * s, col, RIM_H);
    // 手の甲
    if (sil) { c.beginPath(); c.moveTo(-0.22 * s, -0.04 * s); c.lineTo(0.22 * s, -0.04 * s); c.lineTo(0.27 * s, 0.44 * s); c.lineTo(-0.26 * s, 0.44 * s); c.closePath(); c.fill(); }
    else {
      const g = c.createLinearGradient(-0.27 * s, 0, 0.27 * s, 0); g.addColorStop(0, RIM_H); g.addColorStop(0.06, shade(col, -0.3)); g.addColorStop(0.3, shade(col, -0.5)); g.addColorStop(0.58, shade(col, 0.02)); g.addColorStop(0.94, shade(col, -0.45)); g.addColorStop(1, RIM_H);
      c.fillStyle = g; c.beginPath(); c.moveTo(-0.2 * s, -0.06 * s); c.quadraticCurveTo(0, -0.1 * s, 0.2 * s, -0.06 * s); c.quadraticCurveTo(0.29 * s, 0.2 * s, 0.27 * s, 0.46 * s); c.quadraticCurveTo(0, 0.5 * s, -0.26 * s, 0.46 * s); c.quadraticCurveTo(-0.29 * s, 0.2 * s, -0.2 * s, -0.06 * s); c.closePath(); c.fill();
      // 浮き出た骨と筋、血管
      for (let i = 0; i < 4; i++) { const fx = (-0.19 + i * 0.127) * s; for (let q = 0; q < 5; q++) { const t = q / 4; blob(c, lerp(fx * 0.35, fx, t), lerp(0.04, 0.42, t) * s, 0.03 * s, 0.05 * s, '235,225,205', 0.1); } blob(c, fx, 0.43 * s, 0.05 * s, 0.04 * s, '245,235,215', 0.22); }
      for (let i = 0; i < 9; i++) blob(c, (hsh(i, 2) - 0.5) * 0.45 * s, hsh(i, 5) * 0.42 * s, 0.05 * s, 0.04 * s, hsh(i, 7) < 0.5 ? '80,60,40' : '60,70,60', 0.16);
      c.strokeStyle = 'rgba(70,80,100,.28)'; c.lineWidth = Math.max(0.6, s * 0.012); c.beginPath(); c.moveTo(-0.05 * s, -0.04 * s); c.bezierCurveTo(-0.12 * s, 0.12 * s, 0.02 * s, 0.22 * s, -0.06 * s, 0.38 * s); c.moveTo(0.08 * s, -0.02 * s); c.bezierCurveTo(0.14 * s, 0.14 * s, 0.06 * s, 0.24 * s, 0.13 * s, 0.38 * s); c.stroke();
      blob(c, 0.0, 0.28 * s, 0.22 * s, 0.12 * s, '255,245,230', 0.1);
      blob(c, 0.0, 0.0, 0.3 * s, 0.12 * s, '10,3,3', 0.5);
      c.strokeStyle = 'rgba(255,140,105,.55)'; c.lineWidth = Math.max(0.6, s * 0.012); c.beginPath(); c.moveTo(-0.2 * s, -0.06 * s); c.quadraticCurveTo(-0.29 * s, 0.2 * s, -0.26 * s, 0.46 * s); c.moveTo(0.2 * s, -0.06 * s); c.quadraticCurveTo(0.29 * s, 0.2 * s, 0.27 * s, 0.46 * s); c.stroke();
    }
    const fl = [0.52, 0.6, 0.57, 0.46], fw = [0.054, 0.058, 0.055, 0.047];
    for (let i = 0; i < 4; i++) { const bx = (-0.19 + i * 0.127) * s; finger(bx, 0.43 * s, (i - 1.5) * 0.17 * (1 - curl * 0.4) + (hsh(i, 9) - 0.5) * 0.12, fl[i] * s, fw[i] * s, i < 2 ? -1 : 1); }
    if (!sil) { const g = c.createLinearGradient(0, -0.1 * s, 0, 0.5 * s); g.addColorStop(0, 'rgba(12,4,4,.75)'); g.addColorStop(0.5, 'rgba(12,4,4,.1)'); g.addColorStop(1, 'rgba(12,4,4,0)'); c.globalCompositeOperation = 'source-atop'; c.fillStyle = g; c.fillRect(-0.5 * s, -0.2 * s, s, 0.8 * s); c.globalCompositeOperation = 'source-over'; }
    finger(0.25 * s, 0.1 * s, -1.0 + curl * 0.5, 0.36 * s, 0.066 * s, 1);
    if (!sil) { const g = c.createLinearGradient(0, -0.36 * s, 0, 0.02 * s); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.globalCompositeOperation = 'destination-out'; c.fillStyle = g; c.fillRect(-0.5 * s, -0.36 * s, s, 0.38 * s); c.fillStyle = '#000'; c.fillRect(-0.5 * s, -0.8 * s, s, 0.441 * s); c.globalCompositeOperation = 'source-over'; }
    c.restore();
  }
  function drawArm(c, x, y, ang, s, a) { // 穴の奥へ消える前腕（向こう側の暗がりに沈む）
    c.save(); c.globalAlpha *= a; c.translate(x, y); c.rotate(ang);
    limb(c, 0, -s * 1.3, 0, 0.02 * s, s * 0.11, s * 0.15, '#6e665a', -0.25);
    const g = c.createLinearGradient(0, -s * 1.3, 0, 0); g.addColorStop(0, 'rgba(10,3,3,1)'); g.addColorStop(0.7, 'rgba(10,3,3,.2)'); g.addColorStop(1, 'rgba(10,3,3,0)'); c.fillStyle = g; c.fillRect(-s * 0.2, -s * 1.35, s * 0.4, s * 1.4);
    c.restore();
  }

  // ===================== 破れ =====================
  // 破れの形は桝の中の割合で持つ（画面の大きさが変わっても同じ場所にもう一度あける）
  function tearPoly(pi, cxn, cyn, rxn, ryn, seed) { const r = rng(seed), n = 22, pts = []; for (let i = 0; i < n; i++) { const an = i / n * TAU, q = 0.62 + r() * 0.55 + (i % 3 === 0 ? 0.25 : 0); pts.push([cxn + Math.cos(an) * rxn * q, cyn + Math.sin(an) * ryn * q]); } return { pi, pts, seed }; }
  function applyTear(t, paper) {
    const p = S.L.pan[t.pi]; if (!p) return; const x = paper.x;
    x.save(); x.beginPath(); x.rect(p.x, p.y, p.w, p.h); x.clip();
    // 破れのまわりの皺（放射状の折れ）
    const cxn = t.pts.reduce((s, q) => s + q[0], 0) / t.pts.length, cyn = t.pts.reduce((s, q) => s + q[1], 0) / t.pts.length, r = rng(t.seed + 5);
    x.globalCompositeOperation = 'source-atop';
    for (let i = 0; i < 18; i++) { const q = t.pts[Math.floor(r() * t.pts.length)], qx = p.x + q[0] * p.w, qy = p.y + q[1] * p.h, dx = qx - (p.x + cxn * p.w), dy = qy - (p.y + cyn * p.h), d = Math.hypot(dx, dy) || 1, ln = (8 + r() * 30) * (p.w / 140);
      x.strokeStyle = r() < 0.5 ? 'rgba(60,35,18,.35)' : 'rgba(255,235,200,.25)'; x.lineWidth = 0.6 + r() * 0.8; x.beginPath(); x.moveTo(qx, qy); x.lineTo(qx + dx / d * ln + (r() - 0.5) * 6, qy + dy / d * ln + (r() - 0.5) * 6); x.stroke(); }
    x.globalCompositeOperation = 'destination-out'; x.fillStyle = '#000'; x.beginPath();
    t.pts.forEach((q, i) => { const qx = p.x + q[0] * p.w, qy = p.y + q[1] * p.h; i ? x.lineTo(qx, qy) : x.moveTo(qx, qy); }); x.closePath(); x.fill();
    // ちぎれた縁の繊維（穴の中へ毛羽立つ）
    x.globalCompositeOperation = 'source-over';
    for (let i = 0; i < t.pts.length; i++) { const q = t.pts[i], qx = p.x + q[0] * p.w, qy = p.y + q[1] * p.h, dx = p.x + cxn * p.w - qx, dy = p.y + cyn * p.h - qy, d = Math.hypot(dx, dy) || 1;
      for (let k = 0; k < 4; k++) { const ln = 2 + r() * 6, ox = (r() - 0.5) * 6, oy = (r() - 0.5) * 6; x.strokeStyle = `rgba(235,210,170,${(0.3 + r() * 0.4).toFixed(2)})`; x.lineWidth = 0.5; x.beginPath(); x.moveTo(qx + ox, qy + oy); x.lineTo(qx + ox + dx / d * ln + (r() - 0.5) * 3, qy + oy + dy / d * ln + (r() - 0.5) * 3); x.stroke(); } }
    x.restore();
  }
  function rebuildPaper() { S.paper = makePaper(); if (S.brk) { for (const t of S.brk.tears) applyTear(t, S.paper); for (const pi of S.brk.shredded) shredPanel(pi, S.paper, true); } }
  function shredPanel(pi, paper, quiet) {
    const p = S.L.pan[pi], x = paper.x, r = rng(pi * 31 + 7);
    x.save(); x.beginPath(); x.rect(p.x - 1, p.y - 1, p.w + 2, p.h + 2); x.clip(); x.globalCompositeOperation = 'destination-out'; x.fillStyle = '#000';
    // 桟のきわに、ちぎれ残りのぎざぎざだけを残す
    const m = Math.min(p.w, p.h) * 0.022, n = 44; x.beginPath();
    for (let i = 0; i < n; i++) { const t = i / n, per = 2 * (p.w + p.h), d = t * per; let qx, qy; if (d < p.w) { qx = p.x + d; qy = p.y; } else if (d < p.w + p.h) { qx = p.x + p.w; qy = p.y + d - p.w; } else if (d < 2 * p.w + p.h) { qx = p.x + p.w - (d - p.w - p.h); qy = p.y + p.h; } else { qx = p.x; qy = p.y + p.h - (d - 2 * p.w - p.h); }
      const ins = m * (0.2 + r() * 1.3) * (r() < 0.1 ? 2.6 : 1), mx = p.x + p.w / 2, my = p.y + p.h / 2, dx = mx - qx, dy = my - qy, dd = Math.hypot(dx, dy) || 1; const px = qx + dx / dd * ins, py = qy + dy / dd * ins; i ? x.lineTo(px, py) : x.moveTo(px, py); }
    x.closePath(); x.fill(); x.restore();
    if (quiet) return;
    // 紙きれが舞い落ちる
    for (let i = 0; i < 6; i++) addPart({ k: 'scrap', x: p.x + r() * p.w, y: p.y + r() * p.h, vx: R(-40, 40), vy: R(-30, 20), rot: R(0, TAU), vr: R(-4, 4), s: R(3.5, 9) * (p.w / 130), seed: Math.floor(r() * 1e6), life: 0 });
  }

  // ===================== 粒（粉・紙きれ・もげた翅・落ちる標本） =====================
  function addPart(o) { if (S.parts.length > 520) { const i = S.parts.findIndex((q) => q.k === 'dust'); S.parts.splice(i < 0 ? 0 : i, 1); } S.parts.push(o); }
  function landY(x) { return S.L.floor + 4 + hsh(x * 0.05, 3) * (S.H - S.L.floor) * 0.45; }
  function stepParts(dt) {
    for (const q of S.parts) {
      q.life += dt;
      if (q.rest) { q.restT += dt; continue; }
      if (q.k === 'dust') { q.vy += 40 * dt; q.vx *= 1 - dt * 1.2; q.vy *= 1 - dt * 0.6; q.x += q.vx * dt + Math.sin(q.life * 3 + q.seed) * 6 * dt; q.y += q.vy * dt; }
      else if (q.k === 'scrap') { q.vy += 60 * dt; q.vy = Math.min(q.vy, 60); q.vx *= 1 - dt * 0.8; q.x += (q.vx + Math.sin(q.life * 2.2 + q.seed) * 40) * dt; q.y += q.vy * dt; q.rot += q.vr * dt; }
      else { q.vy += 90 * dt; q.vy = Math.min(q.vy, q.k === 'wing' ? 55 : 140); q.x += (q.vx + (q.k === 'wing' ? Math.sin(q.life * 3 + q.seed) * 50 : 0)) * dt; q.y += q.vy * dt; q.rot += q.vr * dt; }
      if (q.ly == null) q.ly = landY(q.x);
      if (q.y >= q.ly) { q.y = q.ly; q.rest = true; q.restT = 0; if (q.k === 'dust') bakeDust(q); }
    }
    // 床に落ちた翅や標本は、しばらくして崩れて粉になる
    for (const q of S.parts) if (q.rest && (q.k === 'wing' || q.k === 'body' || q.k === 'spec') && q.restT > 2.5 && !q.crumbled) { q.crumbled = true; for (let i = 0; i < 14; i++) bakeDust({ x: q.x + R(-1, 1) * q.s, y: q.y + R(-0.2, 0.3) * q.s * 0.4, c: q.k === 'spec' ? 1 : 0 }); }
    S.parts = S.parts.filter((q) => !(q.k === 'dust' && q.rest) && !(q.crumbled && q.restT > 4));
  }
  function bakeDust(q) { const x = S.floorCv.x, r = Math.random(); x.fillStyle = q.c ? `rgba(150,140,120,${(0.35 + r * 0.4).toFixed(2)})` : `rgba(${110 + r * 50 | 0},${80 + r * 35 | 0},${55 + r * 25 | 0},${(0.35 + r * 0.45).toFixed(2)})`; const s = 0.8 + Math.random() * 1.6; x.fillRect(q.x, q.y, s, s * 0.7); S.dustN++; }
  function drawParts(c) {
    for (const q of S.parts) {
      if (q.k === 'dust') { c.fillStyle = q.glint ? `rgba(255,210,150,${(0.6 * (1 - q.life / 6)).toFixed(3)})` : `rgba(${q.c ? '170,160,140' : '140,105,70'},.75)`; c.fillRect(q.x, q.y, q.s, q.s); continue; }
      const fade = (q.crumbled ? Math.max(0, 1 - q.restT / 1.2) : 1) * (S.brk && S.brk.t > 45 ? Math.max(0, 1 - (S.brk.t - 45) / 4) : 1); if (fade <= 0) continue;
      c.save(); c.globalAlpha = fade; c.translate(q.x, q.y);
      if (q.k === 'scrap') { c.rotate(q.rot); const r = rng(q.seed), s = q.s; c.scale(1, 0.4 + 0.6 * Math.abs(Math.cos(q.life * 3 + q.seed))); c.beginPath(); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU, d = s * (0.5 + r() * 0.6); i ? c.lineTo(Math.cos(a) * d, Math.sin(a) * d) : c.moveTo(Math.cos(a) * d, Math.sin(a) * d); } c.closePath(); const g = c.createLinearGradient(-s, -s, s, s); g.addColorStop(0, q.rest ? '#8a7454' : '#c9ae82'); g.addColorStop(1, q.rest ? '#3a2a1a' : '#6a4f30'); c.fillStyle = g; c.fill(); }
      else if (q.k === 'wing') { c.rotate(q.rot); c.scale(q.side * (0.4 + 0.6 * Math.abs(Math.cos(q.life * 4 + q.seed))), 1); const a = halfWing(q.hue, 'rot'), sc = q.s / SU; c.scale(sc, sc); c.drawImage(a.c, -a.ox, -a.oy, a.w, a.h); }
      else if (q.k === 'body') { c.rotate(q.rot); const bd = bodySpr('rot'), sc = q.s / SU; c.scale(sc, sc); c.drawImage(bd.c, -bd.ox, -bd.oy - 0.42 * SU, bd.w, bd.h); }
      else if (q.k === 'spec') { c.rotate(q.rot); drawFly(c, 0, 0, q.hue, q.s, 0.9, 0, 0.6, 'gray'); }
      c.restore();
    }
  }

  // ===================== 場面 =====================
  const SC = {
    hello: ['言葉の標本室。古い部屋の大きな障子のまわりを、言葉が蝶になって飛んでいます。', 'A specimen room of words. Words fly as butterflies around a great paper screen.'],
    init(S) {
      S.fly = []; S.pins = []; S.home = 0; S.since = 0; S.parts = []; S.brk = null; S.fullT = 0; S.cr = 0; S.dustN = 0; S.born = 0;
      layout(); makeBg(); S.paper = makePaper(); S.lat = makeLattice(); S.floorCv = mk(S.W, S.H);
      for (let i = 0; i < 9; i++) this.spawn(S, WORDS[i % WORDS.length]);
    },
    resize(S) { if (!S.paper) return; layout(); makeBg(); rebuildPaper(); S.lat = makeLattice(); const old = S.floorCv; S.floorCv = mk(S.W, S.H); if (old) S.floorCv.x.drawImage(old.c, 0, 0, S.W, S.H); FACE = null; },
    spawn(S, w, x, y) {
      if (S.fly.length > 40) return;
      S.fly.push({ w, x: x == null ? R(0.1, 0.9) * S.W : x, y: y == null ? R(0.1, 0.6) * S.H : y, a: R(0, TAU), v: R(26, 48), ph: R(0, 6), fr: R(7, 10), hue: R(0, 360), seed: Math.floor(R(1, 1e6)), tilt: 0, rot: null, catch: null, wl: true, wr: true, born: S.T });
    },
    slotFree(S) { const used = new Set(S.pins.map((p) => p.slot)); for (const f of S.fly) if (f.catch) used.add(f.catch.slot); for (let i = 0; i < NPAN; i++) if (!used.has(i)) return i; return -1; },
    tap(S, U, x, y) {
      if (S.brk) return;
      let best = null, bd = Math.max(34, S.M * 0.075);
      for (const f of S.fly) { if (f.catch || f.rot) continue; const d = Math.hypot(f.x - x, f.y - y); if (d < bd) { bd = d; best = f; } }
      if (!best) return;
      const slot = this.slotFree(S); if (slot < 0) return;
      best.catch = { slot, t0: S.T, x0: best.x, y0: best.y };
      emit('tap');
      if (best.w === LIKE) { this.spawn(S, LIKE, best.x, best.y); this.spawn(S, LIKE, best.x, best.y); emit('bad'); say('「いいね」は、つかまえるたびに増えていく。', '“Like” multiplies every time it is caught.', 3500); }
      if (best.w === HOME) S.since = 0;
    },
    act(S) { if (S.brk) return; this.spawn(S, pick(WORDS)); },
    // ---------- 動き ----------
    update(S, U, dt) {
      const Lr = S.L; S.since += dt;
      const b = S.brk;
      for (const f of S.fly) {
        f.ph += dt * f.fr * (f.catch ? 0.6 : 1) * (b && !f.rot ? 1.4 : 1);
        if (f.catch) { const p = Lr.pan[f.catch.slot], k = ease((S.T - f.catch.t0) / 1.0), tx = p.x + p.w / 2, ty = p.y + p.h * (Lr.port ? 0.3 : 0.36); f.x = lerp(f.catch.x0, tx, k) + Math.sin(k * Math.PI) * 20; f.y = lerp(f.catch.y0, ty, k) - Math.sin(k * Math.PI) * 30; if (k >= 1) { f.gone = true; S.pins.push({ w: f.w, n: Math.floor(1000 + Math.random() * 9e6), hue: f.hue, slot: f.catch.slot, t0: S.T, seed: f.seed }); } continue; }
        if (f.rot) { this.rotStep(S, f, dt); continue; }
        f.a += (Math.sin(S.T * 0.7 + f.ph * 0.13) * 1.6 + (Math.random() - 0.5) * 2.5) * dt;
        const sp = f.v * (b ? 1.5 : 1);
        f.x += Math.cos(f.a) * sp * dt; f.y += Math.sin(f.a) * sp * dt * 0.7 + Math.sin(f.ph) * 10 * dt;
        f.tilt = Math.cos(f.a) * 0.25;
        if (f.x < -50) f.x = S.W + 40; if (f.x > S.W + 50) f.x = -40;
        const top = Math.max(S.H * 0.08, S.W < 700 ? 176 : Math.min(150, S.H * 0.3)), bot = Lr.floor - S.H * 0.08; if (f.y < top) f.a = Math.abs(f.a); if (f.y > bot) f.a = -Math.abs(f.a); f.y = clamp(f.y, top - 10, bot + 10);
        if (f.w === HOME && S.since > 25 && !b) {
          const [wx, wy] = Lr.win; f.x = lerp(f.x, wx, dt * 0.7); f.y = lerp(f.y, wy, dt * 0.7);
          if (Math.hypot(f.x - wx, f.y - wy) < 8 && !f.gone) { f.gone = true; S.home = 1; emit('heal'); say('「ただいま」は、つかまえられないまま、小さな窓の明かりへ帰った。', '“I’m home” was never caught, and went back to the small lit window.'); }
        }
      }
      S.fly = S.fly.filter((f) => !f.gone);
      if (!b) {
        if (!S.fly.some((f) => f.w === HOME) && !S.pins.some((p) => p.w === HOME) && Math.random() < dt * 0.05) { this.spawn(S, HOME); S.since = 0; }
        if (S.fly.filter((f) => !f.catch).length < 5) this.act(S);
        if (S.pins.length >= NPAN) { S.fullT += dt; if (S.fullT > 2.5) this.startBreak(S); } else S.fullT = 0;
      } else this.breakStep(S, dt);
      if (S.home) S.home = Math.max(0, S.home - dt * 0.04);
      stepParts(dt);
    },
    rotStep(S, f, dt) {
      const r = f.rot, p = (S.T - r.t0) / r.dur;
      f.ph += dt * f.fr * (1 - Math.min(0.9, p));
      if (!r.fall) { f.x += Math.cos(f.a) * 12 * dt + (Math.random() - 0.5) * 30 * dt; f.y += (8 + p * 40) * dt; f.tilt += (Math.random() - 0.5) * dt * 3; }
      if (r.mode === 'wings') {
        if (p > 0.4 && f.wl) { f.wl = false; addPart({ k: 'wing', x: f.x, y: f.y, vx: R(-30, -5), vy: R(-10, 10), rot: f.tilt, vr: R(-3, 3), s: r.s, hue: f.hue, side: -1, seed: R(0, 9), life: 0 }); }
        if (p > 0.62 && f.wr) { f.wr = false; addPart({ k: 'wing', x: f.x, y: f.y, vx: R(5, 30), vy: R(-10, 10), rot: f.tilt, vr: R(-3, 3), s: r.s, hue: f.hue, side: 1, seed: R(0, 9), life: 0 }); r.fall = true; }
      } else if (p > 0.3) {
        const n = Math.min(6, Math.ceil(dt * 70)); for (let i = 0; i < n; i++) addPart({ k: 'dust', x: f.x + R(-1, 1) * r.s, y: f.y + R(-0.6, 0.8) * r.s, vx: R(-15, 15), vy: R(-5, 20), s: R(0.8, 2), c: 0, glint: Math.random() < 0.15, seed: R(0, 9), life: 0 });
        if (p > 0.95) { f.gone = true; addPart({ k: 'body', x: f.x, y: f.y, vx: 0, vy: 10, rot: f.tilt, vr: R(-2, 2), s: r.s, seed: 0, life: 0 }); }
      }
      if (r.fall) { r.vy = (r.vy || 0) + 160 * dt; f.y += r.vy * dt; f.tilt += dt * 2; if (f.y > landY(f.x)) { f.gone = true; addPart({ k: 'body', x: f.x, y: landY(f.x), vx: 0, vy: 0, rot: f.tilt, vr: 0, s: r.s, seed: 0, life: 0, rest: true, restT: 0 }); for (let i = 0; i < 10; i++) bakeDust({ x: f.x + R(-8, 8), y: landY(f.x) + R(-2, 2) }); } }
    },
    // ---------- 障子が破られる ----------
    startBreak(S) {
      const Lr = S.L, r = rng(Math.floor(S.T * 1000));
      const first = Lr.port ? 4 : (r() < 0.5 ? 2 : 3);
      const order = []; for (let i = 0; i < NPAN; i++) if (i !== first) order.push(i);
      for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
      const ev = []; order.forEach((pi, k) => ev.push({ t: 10.6 + k * 0.42, pi })); order.slice().reverse().forEach((pi, k) => ev.push({ t: 15.2 + k * 0.28, pi, second: true }));
      ev.push({ t: 13.0, pi: first, second: true });
      S.brk = { t: 0, first, ev, tears: [], shredded: [], hands: [], fallen: new Set(), said: 0, look: [0, 0], lookT: 0, rotted: false };
      FACE = null;
      emit('bad'); say('標本で桝がうまると、障子の向こうに何かが来た。', 'With every square filled, something came to the other side of the screen.', 5000);
    },
    addHandTear(S, pi, big, second) {
      const b = S.brk, p = S.L.pan[pi], seed = Math.floor(Math.random() * 1e6), r = rng(seed);
      const cxn = 0.3 + r() * 0.4, cyn = second ? 0.4 + r() * 0.3 : 0.25 + r() * 0.25;
      const t0 = tearPoly(pi, cxn, cyn, 0.12, 0.1, seed); b.tears.push(t0); applyTear(t0, S.paper);
      b.hands.push({ pi, t0: b.t, cxn, cyn, seed, dur: big ? 3.0 : 1.4, big, side: r() < 0.5 ? -1 : 1, ang: R(-0.35, 0.35), rip: 0 });
      if (!b.fallen.has(pi)) { b.fallen.add(pi); const pin = S.pins.find((q) => q.slot === pi); if (pin) { pin.fell = true; addPart({ k: 'spec', x: p.x + p.w / 2, y: p.y + p.h * 0.36, vx: R(-20, 20), vy: R(-20, 0), rot: 0, vr: R(-2, 2), s: Math.min(p.w, p.h) * 0.3, hue: pin.hue, seed: R(0, 9), life: 0 }); } }
      emit('thud');
    },
    breakStep(S, dt) {
      const b = S.brk; b.t += dt; const t = b.t, Lr = S.L;
      S.cr = t < 45 ? ease(t / 3) * (1 - ease((t - 30) / 5)) : 0;
      // 1) 影の手が近づき、指が突き破る（最初の桝）
      if (t >= 5 && !b.punched) { b.punched = true; this.addHandTear(S, b.first, true, false); }
      // 2) 一気に裂く
      for (const h of b.hands) {
        const ht = t - h.t0, rr = h.big ? clamp((ht - 1.4) / 0.8, 0, 1) : clamp((ht - 0.35) / 0.5, 0, 1);
        if (rr > 0 && !h.ripped1) { h.ripped1 = true; const tr = tearPoly(h.pi, h.cxn, Math.min(0.75, h.cyn + 0.2), h.big ? 0.3 : 0.22, h.big ? 0.36 : 0.26, h.seed + 1); b.tears.push(tr); applyTear(tr, S.paper); emit('crash'); }
        if (rr >= 1 && !h.ripped2 && h.big) { h.ripped2 = true; const tr = tearPoly(h.pi, 0.5, 0.55, 0.4, 0.42, h.seed + 2); b.tears.push(tr); applyTear(tr, S.paper); }
        h.rip = rr;
      }
      b.hands = b.hands.filter((h) => t - h.t0 < h.dur);
      // 3) 次々に突き破る
      for (const e of b.ev) if (!e.done && t >= e.t) { e.done = true; if (b.hands.length < 5) this.addHandTear(S, e.pi, false, e.second); }
      // 4) 飛んでいた蝶は腐って落ちる
      if (t > 11 && !b.rotted) { b.rotted = true; S.fly.forEach((f, i) => { if (!f.catch) f.rot = { t0: S.T + (i % 9) * 0.6 + Math.random() * 1.5, dur: R(3.5, 5.5), mode: Math.random() < 0.5 ? 'wings' : 'powder', s: S.M * 0.045 }; }); }
      for (const f of S.fly) if (f.rot && S.T < f.rot.t0) { f.rotWait = true; } else f.rotWait = false;
      // 5) 残りの紙をむしりとる
      if (t > 18.6) { const k = Math.floor((t - 18.6) / 0.14); for (let i = 0; i < NPAN && b.shredded.length <= k && b.shredded.length < NPAN; i++) { const pi = (i * 5 + 3) % NPAN; if (!b.shredded.includes(pi)) { b.shredded.push(pi); shredPanel(pi, S.paper, false); if (b.shredded.length % 3 === 0) emit('crash'); } } }
      if (t > 8.2 && !b.said1) { b.said1 = true; say('破れた穴から、巨大な目がこちらをのぞいている。', 'A giant eye looks in through the hole.', 5000); }
      if (t > 22.5 && !b.said2) { b.said2 = true; emit('bad'); say('障子は破りつくされ、桟だけが残った。向こうの顔が、ニタニタと笑っている。', 'The paper is torn away; only the frame remains. The face beyond grins and grins.', 7000); }
      if (t > 30 && !b.said3) { b.said3 = true; say('顔は笑いながら去っていった。床には、言葉だったものの粉が積もっている。', 'Still grinning, the face went away. Dust of what were words lies on the floor.', 7000); }
      // 6) 張りなおし
      if (t > 45 && !b.repap) { b.repap = true; b.fresh = makePaper(); emit('heal'); S.pins = []; }
      if (t > 49 && S.born < 9 && t > 49 + S.born * 0.45) { const x = R(Lr.x0, Lr.x1); this.spawn(S, WORDS[S.born % WORDS.length], x, Lr.floor - 6); const f = S.fly[S.fly.length - 1]; if (f) f.a = -Math.PI / 2 + R(-0.6, 0.6); S.born++; }
      if (t > 54) { S.paper = b.fresh || makePaper(); S.brk = null; S.born = 0; S.floorCv = mk(S.W, S.H); S.parts = S.parts.filter((q) => !q.rest); emit('loop'); say('障子は張りなおされ、床の粉から、言葉はまた生まれた。', 'The screen was papered anew, and from the dust the words were born again.', 6000); }
    },
    // ---------- 絵 ----------
    draw(c, S) {
      const { W, H } = S, Lr = S.L, b = S.brk, t = b ? b.t : 0;
      c.drawImage(S.bg.c, 0, 0, W, H);
      // 小さな窓（「ただいま」が帰るところ）
      const [wx, wy] = Lr.win, wr = Math.max(16, S.M * 0.032);
      const hl = 0.12 + S.home * 0.85;
      let g = c.createRadialGradient(wx, wy, 0, wx, wy, wr * 4); g.addColorStop(0, `rgba(255,200,120,${(hl * 0.35).toFixed(3)})`); g.addColorStop(1, 'rgba(255,160,80,0)'); c.fillStyle = g; c.fillRect(wx - wr * 4, wy - wr * 4, wr * 8, wr * 8);
      g = c.createRadialGradient(wx, wy - wr * 0.2, 0, wx, wy, wr); g.addColorStop(0, `rgba(255,236,190,${hl.toFixed(3)})`); g.addColorStop(1, `rgba(200,120,50,${(hl * 0.7).toFixed(3)})`); c.fillStyle = g; c.beginPath(); c.arc(wx, wy, wr, 0, TAU); c.fill();
      c.strokeStyle = '#2a190e'; c.lineWidth = Math.max(1.5, wr * 0.09); c.beginPath(); c.moveTo(wx - wr, wy); c.lineTo(wx + wr, wy); c.moveTo(wx, wy - wr); c.lineTo(wx, wy + wr); c.moveTo(wx - wr * 0.86, wy - wr * 0.5); c.lineTo(wx + wr * 0.86, wy - wr * 0.5); c.moveTo(wx - wr * 0.86, wy + wr * 0.5); c.lineTo(wx + wr * 0.86, wy + wr * 0.5); c.stroke();
      c.strokeStyle = '#3c2616'; c.lineWidth = Math.max(3, wr * 0.22); c.beginPath(); c.arc(wx, wy, wr * 1.05, 0, TAU); c.stroke();
      // 障子の向こう（穴からだけ見える）
      if (b && t > 4.5) this.drawBeyond(c, S);
      // 障子紙（張りなおしの間は、新しい紙を桝ごとに重ねる）
      c.drawImage(S.paper.c, 0, 0, W, H);
      if (b && b.fresh) { for (const p of Lr.pan) { const k = ease((t - 45 - ((p.i + p.j * Lr.cols) % NPAN) * 0.3) / 1.6); if (k <= 0) continue; c.save(); c.globalAlpha = k; c.beginPath(); c.rect(p.x, p.y, p.w, p.h); c.clip(); c.drawImage(b.fresh.c, 0, 0, W, H); c.restore(); } }
      // 向こうの明かりが赤く濁る
      if (S.cr > 0.01) { c.save(); c.globalCompositeOperation = 'multiply'; c.fillStyle = `rgba(${Math.round(255 - 105 * S.cr)},${Math.round(255 - 170 * S.cr)},${Math.round(255 - 175 * S.cr)},1)`; c.fillRect(Lr.x0, Lr.y0, Lr.x1 - Lr.x0, Lr.y1 - Lr.y0); c.restore(); }
      // 影の手（向こうから紙に近づいてくる）
      if (b && t > 1.6 && t < 5.4) this.drawShadowHand(c, S, t);
      c.drawImage(S.lat.c, 0, 0, W, H);
      // 標本
      for (const pin of S.pins) if (!pin.fell) this.drawPin(c, S, pin);
      // 突き破ってきた手
      if (b) for (const h of b.hands) this.drawHandIn(c, S, h);
      // 床の粉と、落ちたもの
      c.drawImage(S.floorCv.c, 0, 0, W, H);
      drawParts(c);
      // 飛ぶ言葉
      const fs = Math.max(12, S.M * 0.023);
      c.font = `${fs}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'top';
      for (const f of S.fly) {
        const sz = S.M * 0.048 * (f.catch ? lerp(1, 0.9, ease((S.T - f.catch.t0) / 1)) : 1);
        const born = clamp((S.T - f.born) / 1.2, 0, 1);
        let mix = 0, al = born;
        if (f.rot && !f.rotWait) { const p = (S.T - f.rot.t0) / f.rot.dur; mix = clamp(p / 0.35, 0, 1); if (f.rot.mode === 'powder' && p > 0.3) al *= clamp(1 - (p - 0.3) / 0.65, 0, 1); }
        const flap = Math.abs(Math.cos(f.ph));
        c.save(); c.globalAlpha = al;
        if (mix < 0.6) { c.globalCompositeOperation = 'lighter'; const gs = sz * 3.2; c.globalAlpha = al * 0.45 * (1 - mix); c.drawImage(glowSpr(f.hue), f.x - gs, f.y - gs, gs * 2, gs * 2); c.globalCompositeOperation = 'source-over'; c.globalAlpha = al; }
        drawFly(c, f.x, f.y, f.hue, sz, flap, f.tilt, mix, 'live', f.wl, f.wr);
        // 言葉（まわりに暗いにじみを敷いて読みやすく）
        const ty = f.y + sz * 0.95 + (f.rot && !f.rotWait ? Math.max(0, (S.T - f.rot.t0)) * 6 : 0);
        c.globalAlpha = al * (1 - mix * 0.6);
        c.lineJoin = 'round'; c.strokeStyle = 'rgba(10,5,4,.55)'; c.lineWidth = 4; c.strokeText(f.w, f.x, ty);
        c.fillStyle = mix > 0.3 ? 'rgba(190,170,140,.9)' : 'rgba(255,246,228,.95)'; c.fillText(f.w, f.x, ty);
        c.restore();
      }
      c.textBaseline = 'alphabetic';
    },
    drawPin(c, S, pin) {
      const p = S.L.pan[pin.slot]; if (!p) return;
      const k = clamp((S.T - pin.t0) / 2.4, 0, 1), sz = Math.min(p.w, p.h * 1.1) * (S.L.port ? 0.26 : 0.3), bx = p.x + p.w / 2, by = p.y + p.h * (S.L.port ? 0.3 : 0.36);
      const tremble = S.brk ? Math.sin(S.T * 23 + pin.slot) * Math.min(2, S.brk.t) * 0.6 : 0;
      blob(c, bx + sz * 0.12, by + sz * 0.15, sz * 1.1, sz * 0.75, '40,22,10', 0.35);
      c.save(); c.globalAlpha = 1 - k; drawFly(c, bx + tremble, by, pin.hue, sz, 0.95, 0, 0, 'live'); c.restore();
      if (k > 0) { c.save(); c.globalAlpha = k; drawFly(c, bx + tremble, by, pin.hue, sz, 0.95, 0, 0, 'gray'); c.restore(); }
      // 針
      c.strokeStyle = 'rgba(30,26,24,.9)'; c.lineWidth = 1; c.beginPath(); c.moveTo(bx + tremble, by - sz * 0.5); c.lineTo(bx + tremble + 1, by + sz * 0.1); c.stroke();
      g1(c, bx + tremble, by - sz * 0.5, Math.max(1.6, sz * 0.06));
      // 札
      const port = S.L.port, sw = p.w * (port ? 0.9 : 0.84), sh = p.h * (port ? 0.38 : 0.29), sx = p.x + (p.w - sw) / 2, sy = p.y + p.h * (port ? 0.58 : 0.65);
      const sg = c.createLinearGradient(sx, sy, sx, sy + sh); sg.addColorStop(0, '#efe4cc'); sg.addColorStop(1, '#cdbb98'); c.fillStyle = 'rgba(30,16,8,.35)'; c.fillRect(sx + 2, sy + 2, sw, sh); c.fillStyle = sg; c.fillRect(sx, sy, sw, sh);
      c.strokeStyle = 'rgba(90,60,30,.35)'; c.lineWidth = 0.6; c.strokeRect(sx + 2.5, sy + 2.5, sw - 5, sh - 5);
      const fs = Math.max(10, Math.min(sw * 0.15, sh * (port ? 0.3 : 0.32)));
      c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = '#2e2418'; c.font = `${fs}px ${FONT}`; c.fillText(pin.w, sx + sw / 2, sy + sh * 0.42);
      c.fillStyle = '#4a3c2a'; c.font = `${Math.max(9, fs * 0.7)}px ${FONT}`;
      c.fillText(L(`使用 ${pin.n.toLocaleString()} 回`, `used ${pin.n.toLocaleString()}×`), sx + sw / 2, sy + sh * 0.68); c.fillText(L('意味：うすれた', 'meaning: faded'), sx + sw / 2, sy + sh * 0.9);
      g1(c, sx + sw / 2, sy + 3, 1.6);
      function g1(cc, x, y, r) { const gg = cc.createRadialGradient(x - r * 0.3, y - r * 0.3, 0, x, y, r); gg.addColorStop(0, '#e8e2d8'); gg.addColorStop(0.5, '#7a7268'); gg.addColorStop(1, '#2a2622'); cc.fillStyle = gg; cc.beginPath(); cc.arc(x, y, r, 0, TAU); cc.fill(); }
    },
    drawShadowHand(c, S, t) {
      const p = S.L.pan[S.brk.first], k = clamp((t - 1.6) / 3.4, 0, 1), cxp = p.x + p.w * 0.5, cyp = p.y + p.h * 0.22;
      const s = p.h * lerp(1.3, 0.75, ease(k)), blur = lerp(26, 5, ease(k)), al = Math.min(1, k * 2.2) * 0.75 * (t > 5 ? 1 - (t - 5) / 0.4 : 1);
      c.save(); c.beginPath(); c.rect(p.x, p.y, p.w, p.h); c.clip();
      // 紙のふくらみ（押されたところが明るむ）
      blob(c, cxp, cyp + s * 0.3, s * 0.5, s * 0.45, '255,220,170', 0.18 * k);
      c.shadowColor = `rgba(20,4,4,${al.toFixed(3)})`; c.shadowBlur = blur * S.dpr; c.shadowOffsetX = 10000 * S.dpr;
      drawHand(c, cxp - 10000, cyp - s * 0.3 + Math.sin(t * 2) * 3, Math.sin(t * 1.3) * 0.15, s, 0.15 + 0.2 * Math.sin(t * 3) ** 2, true, 1);
      c.restore();
    },
    handPose(S, h) {
      const p = S.L.pan[h.pi], ht = S.brk.t - h.t0;
      const appear = h.big ? ease(ht / 0.3) : ease(ht / 0.15), out = 1 - ease((ht - (h.dur - 0.5)) / 0.5);
      const s = p.h * (h.big ? 0.8 : 0.66), hx = p.x + p.w * h.cxn, hy0 = p.y + p.h * h.cyn - s * 0.25;
      const hy = hy0 + h.rip * p.h * 0.32 + Math.sin(ht * 11) * 1.5 * (1 - h.rip), curl = h.rip > 0 ? 0.4 + h.rip * 0.6 : 0.15 + 0.25 * Math.abs(Math.sin(ht * 7)), sc = lerp(0.82, 1, appear) * lerp(0.9, 1, out);
      return { a: appear * out, hx, hy, s: s * sc, curl };
    },
    drawHandIn(c, S, h) {
      const q = this.handPose(S, h); if (q.a <= 0.01) return;
      // 手は小さな下絵に描いてから重ねる（手首側を暗く沈める処理を、手の中だけにかけるため）
      const size = Math.ceil(q.s * 2.6), cw = Math.ceil(size * S.dpr);
      if (!this.hb || this.hb.c.width < cw) { const c2 = D.createElement('canvas'); c2.width = c2.height = cw; this.hb = { c: c2, x: c2.getContext('2d') }; }
      const hb = this.hb; hb.x.setTransform(1, 0, 0, 1, 0, 0); hb.x.clearRect(0, 0, cw, cw); hb.x.setTransform(S.dpr, 0, 0, S.dpr, 0, 0);
      drawHand(hb.x, size / 2, size * 0.32, h.ang, q.s, q.curl, false, h.side);
      c.save(); c.globalAlpha = q.a; c.drawImage(hb.c, 0, 0, cw, cw, q.hx - size / 2, q.hy - size * 0.32, size, size); c.restore();
    },
    drawBeyond(c, S) {
      const Lr = S.L, b = S.brk, t = b.t, x0 = Lr.x0, y0 = Lr.y0, sw = Lr.x1 - Lr.x0, sh = Lr.y1 - Lr.y0;
      c.save(); c.beginPath(); c.rect(x0, y0, sw, sh); c.clip();
      const dim = 1 - ease((t - 31) / 6);
      let g = c.createRadialGradient(x0 + sw * 0.5, y0 + sh * 0.45, 0, x0 + sw * 0.5, y0 + sh * 0.5, Math.max(sw, sh) * 0.7);
      g.addColorStop(0, `rgba(${Math.round(48 * dim + 6)},${Math.round(12 * dim + 3)},${Math.round(12 * dim + 3)},1)`); g.addColorStop(1, 'rgba(6,2,2,1)'); c.fillStyle = g; c.fillRect(x0, y0, sw, sh);
      // 顔：はじめは目だけが穴いっぱいに見えるほど近く、紙がなくなると、少し下がって顔ぜんたいが見える
      if (t < 36) {
        const full = Math.min(sh * 0.9, sw * 0.84);
        if (!FACE || Math.abs(FACE.fw - full * 1.7) > 2) FACE = makeFace(full * 1.7);
        const p = Lr.pan[b.first], hx = p.x + p.w * 0.5, hy = p.y + p.h * 0.55;
        const zEye = clamp((Math.min(p.w, p.h) * 0.42) / (FACE.er), 0.5, 3) ;
        const back = ease((t - 19) / 3.5), fwNow = lerp(FACE.fw * zEye, full, back) ;
        const sc = fwNow / FACE.fw;
        const eyeX = -FACE.exs, eyeY = FACE.ey; // 見ている人から見て左の目
        const leave = ease((t - 30) / 5);
        let fcx = lerp(hx - eyeX * sc, x0 + sw * 0.5, back), fcy = lerp(hy - eyeY * sc, y0 + sh * 0.5 + full * 0.06, back);
        const laugh = clamp((t - 22.5) / 1, 0, 1) * (1 - clamp((t - 29) / 1.5, 0, 1));
        fcy += Math.sin(t * 8.5) * full * 0.008 * laugh + Math.sin(t * 0.9) * 3;
        fcx += -leave * sw * 0.7; fcy += leave * sh * 0.08;
        const tilt = Math.sin(t * 0.35) * 0.12 * back + leave * -0.2, fade = 1 - leave;
        c.save(); c.globalAlpha = fade; c.translate(fcx, fcy); c.rotate(tilt); c.scale(sc * (1 - leave * 0.25), sc * (1 - leave * 0.25));
        c.drawImage(FACE.o.c, -FACE.Sz / 2, -FACE.Sz / 2, FACE.Sz, FACE.Sz);
        // 目：はじめはあちこちを見回し、やがてこちらに止まる。笑うほど下まぶたが押しあがる
        if (t < b.lookT || t < 10.5) { if (t > b.lookT) { b.look = [R(-1, 1), R(-0.8, 0.8)]; b.lookT = t + R(0.4, 1.1); } }
        else b.look = [b.look[0] * 0.9, b.look[1] * 0.9];
        if (!b.lk) b.lk = [0, 0]; b.lk[0] += (b.look[0] - b.lk[0]) * 0.25; b.lk[1] += (b.look[1] - b.lk[1]) * 0.25;
        const smile = clamp((t - 11.5) / 2.5, 0, 1) * 0.45 + clamp((t - 21) / 2, 0, 1) * 0.3;
        for (const sg of [-1, 1]) drawEye(c, sg * FACE.exs, FACE.ey, FACE.er * (sg > 0 ? 1.04 : 1), b.lk[0], b.lk[1], smile, FACE.skin, sg + 3);
        c.restore();
        // 赤い暗がりに沈める
        g = c.createRadialGradient(fcx, fcy, full * 0.2, fcx, fcy, full * 1.3); g.addColorStop(0, 'rgba(60,0,0,0)'); g.addColorStop(1, `rgba(8,1,1,${(0.6 * fade).toFixed(3)})`); c.fillStyle = g; c.fillRect(x0, y0, sw, sh);
        c.globalCompositeOperation = 'multiply'; c.fillStyle = 'rgb(235,196,184)'; c.fillRect(x0, y0, sw, sh); c.globalCompositeOperation = 'source-over';
      }
      // 穴の奥へつづく腕（向こうの暗がりに沈む）
      for (const h of b.hands) { const q = this.handPose(S, h); if (q.a > 0.01) drawArm(c, q.hx, q.hy, h.ang, q.s, q.a); }
      c.restore();
    },
  };
  const U = { emit, say };
  // ==============================================================

  let quality = 'auto', last = 0, paused = true, speed = 1, dirty = true;
  cv.addEventListener('pointermove', (e) => { S.pointer = [e.clientX, e.clientY]; });
  cv.addEventListener('pointerleave', () => { S.pointer = null; });
  cv.addEventListener('pointerdown', (e) => { if (e.button && e.button !== 0) return; S.idle = 0; S.pointer = [e.clientX, e.clientY]; if (SC.tap) SC.tap(S, U, e.clientX, e.clientY); dirty = true; });
  ['keydown', 'wheel'].forEach((t) => D.addEventListener(t, () => { S.idle = 0; }, { passive: true }));
  const pauseBtn = $('pause');
  const setPaused = (v) => { paused = v; if (pauseBtn) { pauseBtn.setAttribute('aria-pressed', String(v)); pauseBtn.textContent = v ? L('動きを再開する', 'Resume') : L('動きを止める', 'Pause'); } last = 0; dirty = true; };
  if (pauseBtn) pauseBtn.addEventListener('click', () => setPaused(!paused));
  const addBtn = $('add'); if (addBtn) addBtn.addEventListener('click', () => { S.idle = 0; if (SC.act) SC.act(S, U); dirty = true; });
  const speedBtn = $('speed');
  if (speedBtn) speedBtn.addEventListener('click', () => { const SP = [1, 1.25, 1.5, 2]; speed = SP[(SP.indexOf(speed) + 1) % SP.length]; speedBtn.textContent = speed === 1 ? L('速さ：ふつう', 'Speed: normal') : L(`速さ：×${speed}`, `Speed: ×${speed}`); speedBtn.setAttribute('aria-pressed', String(speed !== 1)); });
  const restart = $('restart'); if (restart) restart.addEventListener('click', () => { S.T = 0; S.idle = 0; SC.init(S, U); emit('loop'); dirty = true; });
  const textBtn = $('textBtn'), textSec = $('text');
  if (textBtn && textSec) textBtn.addEventListener('click', () => { const open = !textSec.classList.contains('on'); textSec.classList.toggle('on', open); textBtn.setAttribute('aria-expanded', String(open)); });
  const qSel = $('quality'); if (qSel) qSel.addEventListener('change', (e) => { quality = e.target.value; resize(); });
  const imm = $('immerse'); if (imm) imm.addEventListener('click', () => B.classList.add('immersive'));
  const rest = $('restore'); if (rest) rest.addEventListener('click', () => B.classList.remove('immersive'));
  D.addEventListener('keydown', (e) => { if (e.key === 'Escape') B.classList.remove('immersive'); });

  function resize() {
    S.W = Math.max(1, G.innerWidth); S.H = Math.max(1, G.innerHeight);
    const dev = G.devicePixelRatio || 1;
    const nd = quality === 'eco' ? 1 : quality === 'high' ? Math.min(dev, 2.5) : Math.min(dev, 1.6);
    if (nd !== S.dpr) { SPR.clear(); }
    S.dpr = nd;
    cv.width = Math.round(S.W * S.dpr); cv.height = Math.round(S.H * S.dpr);
    S.M = Math.min(S.W, S.H) * 0.8 + Math.max(S.W, S.H) * 0.2;
    if (SC.resize) SC.resize(S, U);
    dirty = true;
  }
  function render() { cx.setTransform(S.dpr, 0, 0, S.dpr, 0, 0); SC.draw(cx, S, U); dirty = false; }
  function frame(now) {
    requestAnimationFrame(frame);
    if (D.hidden) { last = 0; return; }
    let dt = last ? (now - last) / 1000 : 0; last = now; dt = Math.min(dt, 0.05) * speed;
    if (paused) { if (dirty) render(); return; }
    S.T += dt; S.idle += dt; SC.update(S, U, dt); render();
  }
  G.addEventListener('resize', resize);
  S.W = Math.max(1, G.innerWidth); S.H = Math.max(1, G.innerHeight);
  resize(); SC.init(S, U);
  function begin() {
    if (reduce) { for (let i = 0; i < 60; i++) SC.update(S, U, 0.05); S.T += 3; setPaused(true); render(); say('動きを減らす設定に合わせて、止めた状態で表示しています。「動きを再開する」で動きます。', 'Shown paused to match your reduced-motion setting. Press “Resume” to start.', 12000); }
    else { setPaused(false); say(SC.hello[0], SC.hello[1], 9000); }
  }
  const gate = $('gate');
  if (gate && B.dataset.wing === 'poison') {
    B.classList.add('gated'); gate.hidden = false; render();
    $('gateEnter').addEventListener('click', () => { gate.hidden = true; B.classList.remove('gated'); begin(); if (pauseBtn) pauseBtn.focus(); });
    $('gateEnter').focus();
  } else begin();
  requestAnimationFrame(frame);
})();
