// 吉岡美術館 毒の棟 P-14 光を織る部屋
// 夜の工房。大きな機（はた）が光の糸で布を織り、布は高い窓の外へ「出荷」されていく。
// 機の足もとには七人の織り手。手にした光の糸で機を動かしている（その光は、糸を伝って布へ吸いこまれていく）。
// 何もしなければ、少し織ったあと、みんなで一時間の休憩（本物の一時間。左の時計は見ている人の時刻）。そのあとまた織り、退勤し、また出社する。
// 「もっと速く」を押したときだけ、織り手は薄くなり、四回目に「だれかたすけて」。まんなかに「ロボットに変わる」。
//   押さずにいると、だんだん暗くなって「労働はほどほどに」。押すと、ロボットが代わりに織る。
// ロボットは、急がせると数人ずつこわれ、急がせないと布がつまる（「メンテナンスしてください」）。どちらも「人間に代わる」で、人が戻ってくる。
// 2D の canvas だけで描く（光の粒の仕上げは ../museum-paint.js）。外部の読み込み・保存・通信はない。保存はしない（開き直すと、休憩もはじめから）。HTML を文字列で書きかえない。点滅はしない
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
  function rng(seed) { let s = (seed * 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  const hsh = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
  const emit = (t, v) => { try { G.dispatchEvent(new CustomEvent('mu-demo', { detail: { t, v: v || 0 } })); } catch (e) { } };
  // 読み上げ用（#notice）。画面には出さない（共通の見た目で隠す）
  let noticeT = 0;
  function say(ja, en, ms) { const n = $('notice'); if (!n) return; n.textContent = L(ja, en); clearTimeout(noticeT); noticeT = setTimeout(() => { n.textContent = ''; }, ms || 7000); }
  const FONT = '"Hiragino Mincho ProN","Yu Mincho","Noto Serif JP",serif';
  const S = { W: 1, H: 1, M: 100, T: 0, idle: 0, dpr: 1, pointer: null };

  function mk(w, h) { const c = D.createElement('canvas'); c.width = Math.max(1, Math.ceil(w * S.dpr)); c.height = Math.max(1, Math.ceil(h * S.dpr)); const x = c.getContext('2d'); x.setTransform(S.dpr, 0, 0, S.dpr, 0, 0); return { c, x, w, h }; }
  function hex(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function shade(h, k, a) { const c = hex(h); const t = k < 0 ? 0 : 255, m = Math.abs(k); const r = c.map((v) => Math.round(v + (t - v) * m)); return a == null ? `rgb(${r[0]},${r[1]},${r[2]})` : `rgba(${r[0]},${r[1]},${r[2]},${a})`; }
  const hsla = (h, s, l, a) => `hsla(${(((h % 360) + 360) % 360).toFixed(1)},${s.toFixed(1)}%,${l.toFixed(1)}%,${a.toFixed(3)})`;
  function blob(c, x, y, rx, ry, rgb, a) { if (rx <= 0 || ry <= 0 || a <= 0) return; const g = c.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`); c.save(); c.translate(x, y); c.scale(rx, ry); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 1, 0, TAU); c.fill(); c.restore(); }
  // 上から光を受ける円柱（腕・脚・柱）。rim：上の布の光の色
  function limb(c, x1, y1, x2, y2, w1, w2, col, rim) {
    const dx = x2 - x1, dy = y2 - y1, Ln = Math.hypot(dx, dy) || 1, nx = -dy / Ln, ny = dx / Ln;
    const g = c.createLinearGradient(x1 + nx * w1, y1 + ny * w1, x1 - nx * w1, y1 - ny * w1);
    g.addColorStop(0, rim || shade(col, -0.55)); g.addColorStop(0.18, shade(col, -0.1)); g.addColorStop(0.45, shade(col, 0.12)); g.addColorStop(0.8, shade(col, -0.35)); g.addColorStop(1, shade(col, -0.7));
    c.fillStyle = g; c.beginPath(); const an = Math.atan2(ny, nx);
    c.moveTo(x1 + nx * w1, y1 + ny * w1); c.lineTo(x2 + nx * w2, y2 + ny * w2); c.arc(x2, y2, w2, an, an + Math.PI, true);
    c.lineTo(x1 - nx * w1, y1 - ny * w1); c.arc(x1, y1, w1, an + Math.PI, an, true); c.fill();
  }

  // ===================== 配置 =====================
  function layout() {
    const W = S.W, H = S.H, port = H > W * 1.15;
    const fx = port ? W * 0.27 : W * 0.31, fw = port ? W * 0.63 : W * 0.38, fy = port ? H * 0.17 : H * 0.19, fell = port ? H * 0.46 : H * 0.53;
    const hed = port ? H * 0.51 : H * 0.6, back = port ? H * 0.6 : H * 0.7, feet = port ? H * 0.82 : H * 0.92;
    const ax0 = port ? W * 0.1 : W * 0.2, ax1 = port ? W * 0.9 : W * 0.8, n = 7, sp = (ax1 - ax0) / (n - 1);
    const wh = Math.min(port ? H * 0.15 : H * 0.25, sp * (port ? 2.1 : 1.45));
    const xs = []; for (let i = 0; i < n; i++) xs.push(ax0 + i * sp);
    S.L = { port, fx, fw, fy, fell, fh: fell - fy, hed, back, feet, xs, wh, sp, ck: port ? [W * 0.115, H * 0.27, W * 0.078] : [W * 0.12, H < 520 ? H * 0.42 : H * 0.345, Math.min(H * 0.075, W * 0.05)], win: [fx - fw * 0.06, port ? H * 0.04 : H * 0.03, fw * 1.12, fy - (port ? H * 0.04 : H * 0.03) + H * 0.015] };
  }
  // 織りの間：石のアーチ、月の見える大きな窓、糸巻きの棚、吊りランプ、磨かれた木の床。細い筆を重ねて描き、一度だけ作っておく
  function makeBg() {
    const { W, H } = S, Lr = S.L, o = mk(W, H), x = o.x, r = rng(9), port = Lr.port, q = Math.sqrt(W * H) / 1000;
    const fl = Lr.feet - H * 0.045; // 床の始まり
    let g = x.createLinearGradient(0, 0, 0, fl); g.addColorStop(0, '#141230'); g.addColorStop(0.55, '#251c3a'); g.addColorStop(1, '#38242e'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    // 漆喰の壁：細い筆あと
    x.lineCap = 'round';
    for (let i = 0; i < 2600; i++) { const px = r() * W, py = r() * fl, d = Math.hypot((px - W / 2) / (W * 0.6), (py - H * 0.4) / (H * 0.6)), a = -0.5 + Math.sin(px / (190 * q) + py / (240 * q)) * 0.7, l = (8 + r() * 26) * q, warm = r() < 0.4;
      x.strokeStyle = warm ? `rgba(${120 + r() * 50 | 0},${78 + r() * 30 | 0},${80 + r() * 30 | 0},${(0.2 * (1.2 - Math.min(1, d))).toFixed(3)})` : `rgba(${50 + r() * 30 | 0},${44 + r() * 30 | 0},${90 + r() * 50 | 0},${(0.22 * (1.25 - Math.min(1, d))).toFixed(3)})`;
      x.lineWidth = (0.7 + r() * 2) * q; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + Math.cos(a) * l * 0.5, py + Math.sin(a) * l * 0.5 + 2, px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke(); }
    // 窓：上がまるいアーチ。月と、遠い町のあかり（布はここから外へ出ていく）
    const [wx, wy, ww, whh] = Lr.win, ar = Math.min(whh * 0.7, ww * 0.22);
    const arch = (e) => { x.beginPath(); x.moveTo(wx - e, wy + whh); x.lineTo(wx - e, wy + ar); x.quadraticCurveTo(wx - e, wy - e, wx + ww * 0.25, wy - e); x.lineTo(wx + ww * 0.75, wy - e); x.quadraticCurveTo(wx + ww + e, wy - e, wx + ww + e, wy + ar); x.lineTo(wx + ww + e, wy + whh); x.closePath(); };
    const fr = Math.max(4, W * 0.008);
    arch(fr * 1.9); x.fillStyle = '#120c14'; x.fill(); arch(fr); g = x.createLinearGradient(wx, wy, wx + ww, wy + whh); g.addColorStop(0, '#6a4a34'); g.addColorStop(0.5, '#33221c'); g.addColorStop(1, '#5a3e2c'); x.fillStyle = g; x.fill();
    x.save(); arch(0); x.clip();
    g = x.createLinearGradient(0, wy, 0, wy + whh); g.addColorStop(0, '#0a1236'); g.addColorStop(0.6, '#24356e'); g.addColorStop(1, '#5a5a92'); x.fillStyle = g; x.fillRect(wx, wy, ww, whh);
    for (let i = 0; i < 260; i++) { const a = 0.05 + r() * 0.12; x.strokeStyle = r() < 0.5 ? `rgba(120,150,230,${a.toFixed(3)})` : `rgba(180,140,210,${a.toFixed(3)})`; x.lineWidth = (0.6 + r() * 1.4) * q; const px = wx + r() * ww, py = wy + r() * whh; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + 12 * q, py - 4 * q, px + 26 * q, py + (r() - 0.5) * 8 * q); x.stroke(); }
    for (let i = 0; i < 90; i++) { const sx = wx + r() * ww, sy = wy + r() * whh * 0.75, k = r(); blob(x, sx, sy, (k > 0.9 ? 3.4 : 1.7) * q + 0.6, (k > 0.9 ? 3.4 : 1.7) * q + 0.6, '235,240,255', 0.35 + r() * 0.6); }
    const mx = wx + ww * 0.88, my = wy + whh * 0.36, mr = Math.min(whh * 0.2, ww * 0.06); blob(x, mx, my, mr * 5, mr * 5, '200,210,255', 0.35); x.fillStyle = '#f6efdc'; x.beginPath(); x.arc(mx, my, mr, 0, TAU); x.fill(); blob(x, mx - mr * 0.3, my + mr * 0.2, mr * 0.7, mr * 0.6, '190,180,170', 0.4);
    for (let i = 0; i < 44; i++) { const bx = wx + r() * ww, bw = ww * (0.018 + r() * 0.035), bh = whh * (0.07 + r() * 0.17); x.fillStyle = 'rgba(16,16,38,.92)'; x.fillRect(bx, wy + whh - bh, bw, bh); if (r() < 0.4) { x.beginPath(); x.moveTo(bx - 1, wy + whh - bh); x.lineTo(bx + bw / 2, wy + whh - bh - bw * 0.7); x.lineTo(bx + bw + 1, wy + whh - bh); x.fill(); } if (r() < 0.75) blob(x, bx + bw * 0.5, wy + whh - bh * (0.3 + r() * 0.4), 2.6 * q + 0.8, 2.6 * q + 0.8, '255,206,130', 0.95); }
    x.restore();
    // 糸巻きの棚（左右の壁。細い画面では、下のほうに少しだけ）
    const HU = [8, 28, 44, 150, 196, 226, 268, 330];
    const spool = (px, py, sz, h) => { g = x.createLinearGradient(px - sz * 0.5, 0, px + sz * 0.5, 0); g.addColorStop(0, `hsl(${h},42%,20%)`); g.addColorStop(0.35, `hsl(${h},58%,56%)`); g.addColorStop(1, `hsl(${h},46%,17%)`); x.fillStyle = g; x.beginPath(); x.moveTo(px - sz * 0.42, py - sz * 0.95); x.quadraticCurveTo(px - sz * 0.62, py - sz * 0.5, px - sz * 0.42, py - sz * 0.06); x.lineTo(px + sz * 0.42, py - sz * 0.06); x.quadraticCurveTo(px + sz * 0.62, py - sz * 0.5, px + sz * 0.42, py - sz * 0.95); x.closePath(); x.fill();
      x.strokeStyle = `hsla(${h},70%,78%,.28)`; x.lineWidth = 0.7; for (let k = 1; k < 8; k++) { x.beginPath(); x.moveTo(px - sz * 0.45, py - sz * k * 0.115); x.lineTo(px + sz * 0.45, py - sz * k * 0.115 - sz * 0.05); x.stroke(); } x.fillStyle = '#7a5434'; x.fillRect(px - sz * 0.46, py - sz * 1.03, sz * 0.92, sz * 0.09); x.fillRect(px - sz * 0.46, py - sz * 0.07, sz * 0.92, sz * 0.08); };
    if (!port) for (const sd of [0, 1]) {
      const x0 = sd ? W * 0.795 : W * 0.035, x1 = sd ? W * 0.965 : W * 0.205, n = 3, top = H * 0.27, gap = H * 0.115 * (sd ? 1 : 1.12);
      for (let k = sd ? 0 : 3; k < n + (sd ? 0 : 1); k++) { const y = top + k * gap, sz = Math.min(gap * 0.62, (x1 - x0) / 5.4), m = 5; blob(x, (x0 + x1) / 2, y + 10, (x1 - x0) * 0.6, 16, '0,0,0', 0.5);
        for (let i = 0; i < m; i++) if (r() > 0.12) spool(x0 + (x1 - x0) * (i + 0.5) / m, y, sz * (0.86 + r() * 0.2), HU[Math.floor(r() * 8)]);
        g = x.createLinearGradient(0, y, 0, y + H * 0.014); g.addColorStop(0, '#8a6040'); g.addColorStop(0.3, '#4e3322'); g.addColorStop(1, '#1c110c'); x.fillStyle = g; x.fillRect(x0 - 8, y, x1 - x0 + 16, H * 0.014); }
    }
    // 床：磨かれた板。窓と布の光をうけて、奥ほど明るい
    g = x.createLinearGradient(0, fl, 0, H); g.addColorStop(0, '#6a4236'); g.addColorStop(0.35, '#3a2224'); g.addColorStop(1, '#0d080d'); x.fillStyle = g; x.fillRect(0, fl, W, H - fl);
    g = x.createLinearGradient(0, fl - H * 0.03, 0, fl); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.55)'); x.fillStyle = g; x.fillRect(0, fl - H * 0.03, W, H * 0.03);
    x.fillStyle = '#5a3c2c'; x.fillRect(0, fl - H * 0.004, W, H * 0.005);
    for (let i = -14; i <= 14; i++) { const xt = W / 2 + i * W * 0.05, xb = W / 2 + i * W * 0.15; x.strokeStyle = 'rgba(6,3,5,.5)'; x.lineWidth = 1.1; x.beginPath(); x.moveTo(xt, fl); x.lineTo(xb, H); x.stroke(); }
    for (let i = 0; i < 700; i++) { const v = r(), py = fl + (H - fl) * v, px = r() * W, l = (14 + 50 * v) * q; x.strokeStyle = r() < 0.5 ? `rgba(170,110,80,${(0.12 * (1 - v * 0.6)).toFixed(3)})` : 'rgba(10,5,8,.16)'; x.lineWidth = (0.6 + r()) * q; x.beginPath(); x.moveTo(px, py); x.lineTo(px + l * (px - W / 2) / W, py + l * 0.25); x.stroke(); }
    // かごに入った糸玉（足もと）
    const ball = (px, py, sz, h) => { g = x.createRadialGradient(px - sz * 0.35, py - sz * 0.4, sz * 0.1, px, py, sz); g.addColorStop(0, `hsl(${h},62%,68%)`); g.addColorStop(0.55, `hsl(${h},50%,42%)`); g.addColorStop(1, `hsl(${h},45%,14%)`); x.fillStyle = g; x.beginPath(); x.arc(px, py, sz, 0, TAU); x.fill(); x.save(); x.clip(); x.strokeStyle = `hsla(${h},70%,82%,.32)`; x.lineWidth = Math.max(0.6, sz * 0.06); for (let k = 0; k < 9; k++) { x.beginPath(); x.ellipse(px, py, sz, sz * (0.2 + 0.1 * k), k * 0.7, 0, Math.PI); x.stroke(); } x.restore(); };
    const bk = (px, py, sz) => { blob(x, px, py + sz * 0.6, sz * 1.9, sz * 0.5, '0,0,0', 0.6); [[-0.6, -0.25, 0.5], [0.55, -0.3, 0.48], [0, -0.6, 0.56]].forEach(([dx, dy, k], i) => ball(px + dx * sz, py + dy * sz, sz * k, HU[(i * 3 + Math.round(px)) % 8])); g = x.createLinearGradient(px - sz, 0, px + sz, 0); g.addColorStop(0, '#2e1c10'); g.addColorStop(0.4, '#9a6c40'); g.addColorStop(1, '#2a180e'); x.fillStyle = g; x.beginPath(); x.moveTo(px - sz * 1.15, py - sz * 0.15); x.quadraticCurveTo(px, py + sz * 0.15, px + sz * 1.15, py - sz * 0.15); x.lineTo(px + sz * 0.85, py + sz * 0.62); x.quadraticCurveTo(px, py + sz * 0.85, px - sz * 0.85, py + sz * 0.62); x.closePath(); x.fill(); x.strokeStyle = 'rgba(30,16,8,.5)'; x.lineWidth = 1; for (let k = -5; k <= 5; k++) { x.beginPath(); x.moveTo(px + k * sz * 0.2, py - sz * 0.02); x.lineTo(px + k * sz * 0.15, py + sz * 0.7); x.stroke(); } };
    if (port) { bk(W * 0.17, Math.min(H * 0.9, H - 72 - W * 0.064), W * 0.075); ball(W * 0.38, H * 0.93, W * 0.032, 28); } else { bk(W * 0.105, H * 0.8, H * 0.05); bk(W * 0.895, H * 0.81, H * 0.046); ball(W * 0.165, H * 0.855, H * 0.022, 330); }
    // 吊りランプ
    S.lamps = port ? [[W * 0.1, H * 0.585], [W * 0.95, H * 0.6]] : [[W * 0.228, H * 0.12], [W * 0.772, H * 0.12]];
    for (const [lx, ly] of S.lamps) { const lz = port ? W * 0.032 : H * 0.03; if (!port) { x.strokeStyle = '#1a1012'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(lx, 0); x.lineTo(lx, ly - lz); x.stroke(); }
      blob(x, lx, ly, lz * 13, lz * 13, '255,166,90', 0.34); blob(x, lx, ly, lz * 3.4, lz * 3.4, '255,200,130', 0.42); g = x.createRadialGradient(lx, ly, 0, lx, ly, lz * 1.1); g.addColorStop(0, '#fff2cc'); g.addColorStop(0.5, '#ffc070'); g.addColorStop(1, '#a4501e'); x.fillStyle = g; x.beginPath(); x.moveTo(lx - lz * 0.6, ly - lz * 0.9); x.quadraticCurveTo(lx - lz * 1.15, ly, lx - lz * 0.6, ly + lz * 0.9); x.lineTo(lx + lz * 0.6, ly + lz * 0.9); x.quadraticCurveTo(lx + lz * 1.15, ly, lx + lz * 0.6, ly - lz * 0.9); x.closePath(); x.fill(); x.fillStyle = '#2a1812'; x.fillRect(lx - lz * 0.66, ly - lz * 1.05, lz * 1.32, lz * 0.2); x.fillRect(lx - lz * 0.66, ly + lz * 0.85, lz * 1.32, lz * 0.18); }
    // 四すみの暗さ
    g = x.createRadialGradient(W / 2, H * 0.5, Math.min(W, H) * 0.35, W / 2, H * 0.5, Math.hypot(W, H) * 0.6); g.addColorStop(0, 'rgba(4,2,8,0)'); g.addColorStop(1, 'rgba(3,2,8,.5)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    S.bg = o;
  }

  // ===================== 布 =====================
  const ROWS = 72;
  function weave(c, y, rh, row, hue, mode, w, mess) {
    mess = mess || 0;
    row += 4096; // 負の段でも模様がくずれないように
    const ws = Math.max(1.8, w / 190), n = Math.ceil(w / ws), rr = rng(row * 131 + 7);
    for (let i = 0; i < n; i++) {
      const xx = i * ws;
      let v, h, sat, l;
      if (mode === 'robot') { v = (i % 6 < 3 ? 0.5 : 0.56) + (row % 2 ? 0.02 : 0); h = 212; sat = 14; l = 26 + v * 22; }
      else {
        // 絣（かすり）：藍の地に、茜と黄土の菱。縁はにじむ（手で括った糸のずれ）
        const a = Math.abs(((i / 9 + row / 5) % 4) - 2) - 1, b = Math.abs(((((i / 9 - row / 5) % 4) + 4) % 4) - 2) - 1;
        const jit = (hsh(row, (i >> 2) * 3 + 1) - 0.5) * 0.3;
        v = clamp(Math.max(Math.abs(a), Math.abs(b)) * (Math.sin(row * 0.3) * 0.2 + 0.9) + jit + (rr() - 0.5) * 0.1, 0, 1);
        const band = Math.sin(row * 0.11) > 0.55;
        if (v > 0.72) { h = band ? hue + 176 : hue + 148; sat = band ? 46 : 44; l = band ? 40 : 34; }
        else if (v > 0.66) { h = hue + 120; sat = 30; l = 24; }
        else { h = hue + (rr() - 0.5) * 8 + 14 * Math.sin(row * 0.07); sat = 44; l = 13 + v * 15; }
      }
      if (mess > 0) { // 柄がずれ、にごった色がまざっていく
        const q = hsh(Math.floor(i / 5 + Math.sin(row * 0.7) * 3 * mess), Math.floor(row / 3)), z = hsh(i, row); if (q < mess * 0.95) { h = [38, 74, 22, 300, 96][Math.floor(z * 5)] + (z - 0.5) * 30; sat = 30 + 20 * q; l = 9 + 24 * hsh(row, i + 3); } else l *= 1 - 0.3 * mess; if (z < mess * 0.06) l = 3;
      }
      const over = (i + row) % 2 === 0;
      c.fillStyle = hsla(h, sat, l * (over ? 1.1 : 0.74), 1); c.fillRect(xx, y, ws + 0.3, rh + 0.3);
      // 糸のふくらみ（上が明るく、下が影）
      c.fillStyle = over ? `rgba(255,255,255,${mode === 'robot' ? 0.12 : 0.18})` : 'rgba(0,0,0,.18)'; c.fillRect(xx + ws * 0.15, y + rh * 0.1, ws * 0.7, rh * 0.28);
      c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(xx, y + rh * 0.82, ws + 0.3, rh * 0.18);
    }
  }
  function makeCloth() {
    const Lr = S.L, o = mk(Lr.fw, Lr.fh); S.cloth = o; S.rowH = Lr.fh / ROWS;
    for (let r = 0; r < ROWS; r++) weave(o.x, r * S.rowH, S.rowH, r - ROWS + (S.rowN || 0), S.hue + 12 * Math.sin(r * 0.21), 'human', Lr.fw);
  }
  function addRow(hue, mode, mess) {
    const o = S.cloth, x = o.x, rh = S.rowH;
    x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'copy'; x.drawImage(o.c, 0, -Math.round(rh * S.dpr)); x.restore();
    x.save(); x.setTransform(S.dpr, 0, 0, S.dpr, 0, 0); weave(x, o.h - rh - 0.5, rh + 0.5, S.rowN, hue, mode, o.w, mess); x.restore();
    S.rowN++; if (S.txt) S.txt.r++;
  }
  // 布に織りこまれていく文字「メンテナンスしてください」。布の糸の目で、下の織り口から一段ずつ出てくる（文字の上のほうが先）。布といっしょにのぼり、まんなかまで来たら、機が止まる
  function maintArt() {
    const Lr = S.L, k = S.dpr, key = [Lr.fw, Lr.fh, k].join(); if (S.mArt && S.mArt.key === key) return S.mArt;
    const LN = Lr.port ? L('メンテナンス|してください', 'MAINTENANCE|REQUIRED').split('|') : [MAINT], len = Math.max(...LN.map((t) => t.length)), fs = Math.min(Lr.fh * (LN.length > 1 ? 0.17 : 0.21), Lr.fw * (EN ? 1.4 : 0.9) / len), lh = fs * 1.32, h = Math.ceil(lh * LN.length + fs * 0.3), o = mk(Lr.fw, h), x = o.x, rh = S.rowH;
    x.font = `600 ${fs}px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
    LN.forEach((t, i) => { const y = fs * 0.15 + lh * (i + 0.5); x.strokeStyle = 'rgba(8,9,18,.62)'; x.lineWidth = fs * 0.24; x.strokeText(t, Lr.fw / 2, y); x.strokeStyle = 'rgba(8,9,18,.8)'; x.lineWidth = fs * 0.1; x.strokeText(t, Lr.fw / 2, y); });
    LN.forEach((t, i) => { x.fillStyle = '#fbf2dc'; x.fillText(t, Lr.fw / 2, fs * 0.15 + lh * (i + 0.5)); });
    // 糸の目：横糸のすき間と、たて糸の細い影、糸ごとのわずかな色のちがい
    x.globalCompositeOperation = 'source-atop'; const th = Math.max(1.6, rh / 3);
    for (let y = 0, j = 0; y < h; y += th, j++) { x.fillStyle = hsh(j, 61) < 0.5 ? `rgba(255,206,150,${0.1 + 0.2 * hsh(j, 62)})` : `rgba(150,190,230,${0.06 + 0.16 * hsh(j, 62)})`; x.fillRect(0, y, Lr.fw, th * 0.6); x.fillStyle = 'rgba(10,10,20,.34)'; x.fillRect(0, y + th * 0.72, Lr.fw, th * 0.28); }
    for (let u = 0; u < Lr.fw; u += 3.1) { x.fillStyle = 'rgba(10,10,20,.12)'; x.fillRect(u + hsh(u, 63), 0, 0.8, h); }
    // かすれた下絵（織り出したばかりのところに使う）
    const f = mk(Lr.fw, h); f.x.drawImage(o.c, 0, 0, Lr.fw, h); f.x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < Lr.fw * h / 26; i++) { f.x.globalAlpha = 0.5 + 0.5 * hsh(i, 64); f.x.fillRect(Lr.fw * hsh(i, 65), Math.floor(h * hsh(i, 66) / th) * th, 4 + 16 * hsh(i, 67), th); }
    return (S.mArt = { key, o, f, h, step: Math.round(rh * k) / k, need: Math.ceil((Lr.fh * 0.48 + h / 2) / (Math.round(rh * k) / k)) });
  }
  function drawMaint(c) {
    const t = S.txt; if (!t) return; const Lr = S.L, M = maintArt(), y = Lr.fy + Lr.fh - t.r * M.step; if (y + M.h < Lr.fy) { S.txt = null; return; }
    c.save(); c.beginPath(); c.rect(Lr.fx, Lr.fy, Lr.fw, Lr.fh); c.clip();
    const q = clamp(t.r / M.need, 0, 1), a = 0.55 + 0.45 * ease(q / 0.6), sharp = ease((q - 0.25) / 0.55); c.globalAlpha = a * (1 - sharp); c.drawImage(M.f.c, Lr.fx, y, Lr.fw, M.h); c.globalAlpha = a * sharp; c.drawImage(M.o.c, Lr.fx, y, Lr.fw, M.h); c.restore();
  }
  // ===================== 人とロボット =====================
  const CLOTH = ['#33405e', '#6e3a2c', '#8a6a34', '#4c5a48', '#5b3d5a', '#3e4e66', '#7a4a3a'];
  const HAIR = ['bun', 'short', 'scarf', 'long', 'short', 'bun', 'scarf'];
  // 後ろ姿の織り手（機のほうを向いて小さな腰かけに座り、両手で光の糸を引いている）。u：高さ/100
  function drawWeaver(c, i, x, feet, h, st) {
    const u = h / 100, k = st.life, sway = st.sway, rest = st.rest, col = CLOTH[i % 7], rim = st.rim;
    if (k <= 0.01) return null;
    c.save(); c.translate(x, feet); c.globalAlpha *= clamp(0.12 + k * 0.88, 0, 1); c.scale(0.55 + 0.45 * k, 1);
    const step = Math.sin(st.ph) * (rest ? 0 : 1); let g;
    // 踏み木を踏む足（すその下で交互に）
    for (const sg of [-1, 1]) { const lift = Math.max(0, sg * step) * 2.5 * u; g = c.createRadialGradient(sg * 9 * u, -2 * u - lift, 0, sg * 9 * u, -2 * u - lift, 5 * u); g.addColorStop(0, '#3a2a20'); g.addColorStop(1, '#0c0806'); c.fillStyle = g; c.beginPath(); c.ellipse(sg * 9 * u, -1.8 * u - lift, 4.6 * u, 2 * u, 0, 0, TAU); c.fill(); }
    // 胴とすそ（後ろ姿。腰かけにかぶさる衣。上から布の光を受け、肩と背中のふちが明るい）
    const bx = sway * 2 * u, sh = -58 * u;
    g = c.createLinearGradient(0, sh, 0, -6 * u); g.addColorStop(0, shade(col, 0.28)); g.addColorStop(0.35, col); g.addColorStop(0.75, shade(col, -0.45)); g.addColorStop(1, shade(col, -0.75));
    c.fillStyle = g; c.beginPath(); c.moveTo(bx - 11 * u, sh + 2 * u); c.quadraticCurveTo(bx, sh - 3 * u, bx + 11 * u, sh + 2 * u);
    c.quadraticCurveTo(bx + 14 * u, -42 * u, bx * 0.6 + 12 * u, -32 * u); c.quadraticCurveTo(19 * u, -20 * u, 18 * u, -9 * u);
    c.quadraticCurveTo(9 * u, -6 * u, 0, -8 * u); c.quadraticCurveTo(-9 * u, -6 * u, -18 * u, -9 * u);
    c.quadraticCurveTo(-19 * u, -20 * u, bx * 0.6 - 12 * u, -32 * u); c.quadraticCurveTo(bx - 14 * u, -42 * u, bx - 11 * u, sh + 2 * u); c.closePath(); c.fill();
    // すその横からの照り返し
    g = c.createLinearGradient(-18 * u, 0, 18 * u, 0); g.addColorStop(0, 'rgba(0,0,0,.45)'); g.addColorStop(0.3, 'rgba(0,0,0,0)'); g.addColorStop(0.7, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.45)');
    c.fillStyle = g; c.fillRect(-19 * u, -34 * u, 38 * u, 27 * u);
    // 背中のしわと帯
    c.strokeStyle = shade(col, -0.5, 0.55); c.lineWidth = Math.max(0.6, 0.8 * u); c.beginPath(); c.moveTo(bx - 4 * u, sh + 6 * u); c.quadraticCurveTo(bx - 6 * u, -42 * u, bx - 3 * u, -30 * u); c.moveTo(bx + 5 * u, sh + 8 * u); c.quadraticCurveTo(bx + 7 * u, -44 * u, bx + 4 * u, -32 * u); c.stroke();
    g = c.createLinearGradient(0, -36 * u, 0, -31 * u); g.addColorStop(0, shade(col, -0.2)); g.addColorStop(1, shade(col, -0.65)); c.fillStyle = g; c.fillRect(bx - 14 * u, -36 * u, 28 * u, 5 * u);
    c.strokeStyle = rim; c.lineWidth = Math.max(0.8, 1.2 * u); c.beginPath(); c.moveTo(bx - 12 * u, sh + 3 * u); c.quadraticCurveTo(bx, sh - 3 * u, bx + 12 * u, sh + 3 * u); c.stroke();
    // 腕：光の糸を引く（交互に引く）。休むときは下ろして、上の布を見あげる
    const hands = [];
    for (const sg of [-1, 1]) {
      const pull = rest ? 0 : (sg > 0 ? step : -step) * 4 * u;
      const sx = bx + sg * 11 * u, sy = sh + 3 * u, hx = rest ? bx + sg * 9 * u : bx + sg * 7 * u, hy = rest ? -32 * u : sh - 30 * u + pull, ex = bx + sg * 15 * u, ey = rest ? -44 * u : sh - 12 * u + pull * 0.5;
      limb(c, sx, sy, ex, ey, 3.4 * u, 3 * u, col, rim); limb(c, ex, ey, hx, hy, 3 * u, 2.4 * u, col, rim);
      g = c.createRadialGradient(hx, hy - u, 0, hx, hy, 3 * u); g.addColorStop(0, '#e8c8a8'); g.addColorStop(1, '#7a5a44'); c.fillStyle = g; c.beginPath(); c.arc(hx, hy, 2.6 * u, 0, TAU); c.fill();
      hands.push([x + (hx) * (0.55 + 0.45 * k), feet + hy]);
    }
    // 首と頭（後ろから。髪）
    const hx0 = bx + sway * u, hy0 = sh - 12 * u - (rest ? 1 : 0) * 2 * u;
    limb(c, hx0, sh + 2 * u, hx0, sh - 6 * u, 3.2 * u, 3 * u, '#b08a6c');
    const hair = HAIR[i % 7], hc = i % 3 === 0 ? '#2a1a12' : i % 3 === 1 ? '#18120e' : '#3a2a20';
    g = c.createRadialGradient(hx0 - 2 * u, hy0 - 5 * u, u, hx0, hy0, 9 * u); g.addColorStop(0, shade(hc, 0.3)); g.addColorStop(0.6, hc); g.addColorStop(1, shade(hc, -0.6)); c.fillStyle = g;
    c.beginPath(); c.ellipse(hx0, hy0, 7.5 * u, 8.5 * u, 0, 0, TAU); c.fill();
    if (hair === 'bun') { c.beginPath(); c.arc(hx0, hy0 - 8 * u, 4 * u, 0, TAU); c.fill(); }
    else if (hair === 'long') { c.beginPath(); c.moveTo(hx0 - 7 * u, hy0); c.quadraticCurveTo(hx0 - 8 * u, sh + 14 * u, hx0, sh + 16 * u); c.quadraticCurveTo(hx0 + 8 * u, sh + 14 * u, hx0 + 7 * u, hy0); c.fill(); }
    else if (hair === 'scarf') { g = c.createRadialGradient(hx0 - 2 * u, hy0 - 6 * u, u, hx0, hy0, 10 * u); g.addColorStop(0, shade(col, 0.45)); g.addColorStop(1, shade(col, -0.4)); c.fillStyle = g; c.beginPath(); c.ellipse(hx0, hy0 - 1 * u, 8.3 * u, 9 * u, 0, Math.PI, 0); c.lineTo(hx0 + 8 * u, hy0 + 3 * u); c.lineTo(hx0 - 8 * u, hy0 + 3 * u); c.fill(); }
    c.strokeStyle = 'rgba(255,240,220,.18)'; c.lineWidth = Math.max(0.5, 0.5 * u); for (let q = 0; q < 6; q++) { c.beginPath(); c.moveTo(hx0 - 5 * u + q * 2 * u, hy0 - 7 * u); c.quadraticCurveTo(hx0 - 6 * u + q * 2.2 * u, hy0, hx0 - 5 * u + q * 2 * u, hy0 + 6 * u); c.stroke(); }
    c.strokeStyle = rim; c.lineWidth = Math.max(0.8, 1.1 * u); c.beginPath(); c.arc(hx0, hy0, 7.8 * u, Math.PI * 1.15, Math.PI * 1.85); c.stroke();
    c.restore();
    return hands;
  }
  // ロボット（後ろ姿。白い陶器のような殻、真鍮の関節、背中の細い光の継ぎ目。目の光は奥でゆっくり明滅しない）
  function drawRobot(c, i, x, feet, h, st) {
    const u = h / 100, walk = st.walk, rim = 'rgba(160,210,255,.8)';
    c.save(); c.translate(x, feet - Math.abs(Math.sin(st.wph)) * 2 * u * walk); c.globalAlpha *= st.a;
    const shell = '#c8ccd2', brass = '#9a7a3c', dark = '#20242c';
    // 脚（ピストン）
    for (const sg of [-1, 1]) { const sw = Math.sin(st.wph + (sg > 0 ? 0 : Math.PI)) * 5 * u * walk + (walk ? 0 : Math.sin(st.ph) * sg * 1.5 * u);
      limb(c, sg * 6 * u, -38 * u, sg * 7 * u + sw * 0.5, -20 * u, 3.4 * u, 2.6 * u, shell, rim); limb(c, sg * 7 * u + sw * 0.5, -20 * u, sg * 7 * u + sw, -2 * u, 2.2 * u, 2.2 * u, '#7a8088');
      g0(c, sg * 7 * u + sw * 0.5, -20 * u, 2.8 * u, brass);
      c.fillStyle = dark; c.beginPath(); c.ellipse(sg * 7.5 * u + sw, -1.5 * u, 4.5 * u, 2 * u, 0, 0, TAU); c.fill(); }
    // 胴：卵形の殻、背中に縦の光の継ぎ目と放熱の溝
    let g = c.createLinearGradient(-14 * u, 0, 14 * u, 0); g.addColorStop(0, shade(shell, -0.6)); g.addColorStop(0.3, shade(shell, 0.05)); g.addColorStop(0.55, shade(shell, 0.3)); g.addColorStop(0.85, shade(shell, -0.35)); g.addColorStop(1, shade(shell, -0.7));
    c.fillStyle = g; c.beginPath(); c.moveTo(-12 * u, -62 * u); c.quadraticCurveTo(0, -68 * u, 12 * u, -62 * u); c.quadraticCurveTo(15 * u, -48 * u, 10 * u, -36 * u); c.quadraticCurveTo(0, -32 * u, -10 * u, -36 * u); c.quadraticCurveTo(-15 * u, -48 * u, -12 * u, -62 * u); c.closePath(); c.fill();
    c.fillStyle = 'rgba(0,0,0,.35)'; for (let q = 0; q < 5; q++) c.fillRect(-7 * u, (-56 + q * 3.4) * u, 14 * u, 0.9 * u);
    const glow = 0.55 + 0.25 * Math.sin(st.ph * 0.5);
    c.fillStyle = `rgba(150,220,255,${glow.toFixed(3)})`; c.fillRect(-0.6 * u, -64 * u, 1.2 * u, 26 * u);
    blob(c, 0, -50 * u, 6 * u, 14 * u, '120,200,255', 0.25 * glow);
    c.strokeStyle = rim; c.lineWidth = Math.max(0.7, u); c.beginPath(); c.moveTo(-11 * u, -61 * u); c.quadraticCurveTo(0, -67 * u, 11 * u, -61 * u); c.stroke();
    // 腕：ぴたりと同じ速さで糸を引く
    const hands = [];
    for (const sg of [-1, 1]) { const pull = walk || st.stop ? 0 : (sg > 0 ? Math.sin(st.ph) : -Math.sin(st.ph)) * 4 * u;
      const sx = sg * 12 * u, sy = -60 * u, ex = sg * 16 * u, ey = walk ? -44 * u : st.stop ? -52 * u : -74 * u + pull * 0.5, hx = sg * (walk ? 13 : st.stop ? 9 : 8) * u, hy = walk ? -32 * u : st.stop ? -70 * u + Math.sin(st.ph * 2) * 2 * u : -92 * u + pull;
      limb(c, sx, sy, ex, ey, 2.8 * u, 2.4 * u, shell, rim); g0(c, ex, ey, 2.6 * u, brass); limb(c, ex, ey, hx, hy, 2.2 * u, 1.8 * u, '#8a9098', rim);
      c.fillStyle = dark; c.beginPath(); c.arc(hx, hy, 2.4 * u, 0, TAU); c.fill(); hands.push([x + hx, feet + hy]); }
    // 頭：つるりとした楕円、後ろにアンテナと小さな灯
    limb(c, 0, -64 * u, 0, -70 * u, 2.4 * u, 2.2 * u, '#7a8088');
    g = c.createRadialGradient(-3 * u, -82 * u, u, 0, -78 * u, 11 * u); g.addColorStop(0, '#f4f6f8'); g.addColorStop(0.6, shell); g.addColorStop(1, shade(shell, -0.65)); c.fillStyle = g; c.beginPath(); c.ellipse(0, -78 * u, 8 * u, 9.5 * u, 0, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = Math.max(0.5, 0.6 * u); c.beginPath(); c.ellipse(0, -78 * u, 8 * u, 3 * u, 0, 0, Math.PI); c.stroke();
    c.strokeStyle = '#5a5f66'; c.lineWidth = Math.max(0.6, 0.7 * u); c.beginPath(); c.moveTo(3 * u, -86 * u); c.lineTo(5 * u, -94 * u); c.stroke();
    blob(c, 5 * u, -94.5 * u, 3 * u, 3 * u, '150,220,255', 0.7 * glow); c.fillStyle = '#dff4ff'; c.beginPath(); c.arc(5 * u, -94.5 * u, 0.9 * u, 0, TAU); c.fill();
    c.strokeStyle = rim; c.lineWidth = Math.max(0.7, u); c.beginPath(); c.arc(0, -78 * u, 8.2 * u, Math.PI * 1.15, Math.PI * 1.85); c.stroke();
    c.restore();
    return hands;
    function g0(cc, x0, y0, r, col) { const gg = cc.createRadialGradient(x0 - r * 0.3, y0 - r * 0.4, 0, x0, y0, r); gg.addColorStop(0, shade(col, 0.5)); gg.addColorStop(0.6, col); gg.addColorStop(1, shade(col, -0.6)); cc.fillStyle = gg; cc.beginPath(); cc.arc(x0, y0, r, 0, TAU); cc.fill(); }
  }

  // ---------- 休憩・行き帰りの人（前向き・横向き） ----------
  const SKIN = ['#e2bd9c', '#c99872', '#ecccb0', '#b98360', '#deb594', '#d2a37e', '#8f6246'];
  const HAIRC = ['#2a1a12', '#18120e', '#6a4a30', '#241812', '#3a2a20', '#14100e', '#1c1410'];
  const POSE = ['coffee', 'read', 'cat', 'coffee', 'nap', 'read', 'coffee'];
  function stool(c, x, feet, u, a) {
    if (a <= 0.01) return; c.save(); c.translate(x, feet); c.globalAlpha *= a;
    blob(c, 0, 0, 22 * u, 3.5 * u, '0,0,0', 0.55);
    const g = c.createLinearGradient(0, -16 * u, 0, 0); g.addColorStop(0, '#6a4628'); g.addColorStop(0.3, '#3a2616'); g.addColorStop(1, '#120a06'); c.fillStyle = g;
    c.beginPath(); c.moveTo(-14 * u, -15 * u); c.lineTo(14 * u, -15 * u); c.lineTo(12.5 * u, 0); c.lineTo(9 * u, 0); c.lineTo(8 * u, -9 * u); c.lineTo(-8 * u, -9 * u); c.lineTo(-9 * u, 0); c.lineTo(-12.5 * u, 0); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,214,160,.22)'; c.fillRect(-14 * u, -15.6 * u, 28 * u, 1.1 * u); c.restore();
  }
  function face(c, i, hx, hy, u, tilt, asleep) { // 前向きの顔：目を細めて、くつろいでいる
    const hc = HAIRC[i % 7], sk = SKIN[i % 7], col = CLOTH[i % 7], hair = HAIR[i % 7];
    c.save(); c.translate(hx, hy); c.rotate(tilt);
    let g = c.createRadialGradient(-2 * u, -5 * u, u, 0, 0, 10 * u); g.addColorStop(0, shade(hc, 0.28)); g.addColorStop(1, shade(hc, -0.4)); c.fillStyle = g;
    if (hair === 'long') { c.beginPath(); c.moveTo(-8 * u, -2 * u); c.quadraticCurveTo(-10 * u, 12 * u, -7 * u, 17 * u); c.lineTo(7 * u, 17 * u); c.quadraticCurveTo(10 * u, 12 * u, 8 * u, -2 * u); c.fill(); }
    c.beginPath(); c.ellipse(0, -1 * u, 8.4 * u, 9 * u, 0, 0, TAU); c.fill();
    if (hair === 'bun') { c.beginPath(); c.arc(0, -10 * u, 4 * u, 0, TAU); c.fill(); }
    g = c.createRadialGradient(-2 * u, -2 * u, u, 0, u, 8 * u); g.addColorStop(0, shade(sk, 0.25)); g.addColorStop(0.7, sk); g.addColorStop(1, shade(sk, -0.35)); c.fillStyle = g;
    c.beginPath(); c.ellipse(0, 1.2 * u, 6.5 * u, 7.2 * u, 0, 0, TAU); c.fill();
    // 前髪・頭巾
    if (hair === 'scarf') { g = c.createLinearGradient(0, -10 * u, 0, 0); g.addColorStop(0, shade(col, 0.4)); g.addColorStop(1, shade(col, -0.25)); c.fillStyle = g; c.beginPath(); c.moveTo(-8.6 * u, 1 * u); c.quadraticCurveTo(-9 * u, -11 * u, 0, -11 * u); c.quadraticCurveTo(9 * u, -11 * u, 8.6 * u, 1 * u); c.quadraticCurveTo(5 * u, -5 * u, 0, -5 * u); c.quadraticCurveTo(-5 * u, -5 * u, -8.6 * u, 1 * u); c.fill(); }
    else { c.fillStyle = shade(hc, 0.06); c.beginPath(); c.moveTo(-7.4 * u, 1 * u); c.quadraticCurveTo(-8.6 * u, -9.6 * u, 0, -9.8 * u); c.quadraticCurveTo(8.6 * u, -9.6 * u, 7.4 * u, 1 * u); c.quadraticCurveTo(5.8 * u, -3.6 * u, 1.5 * u, -4.4 * u); c.quadraticCurveTo(-3 * u, -4.2 * u, -7.4 * u, 1 * u); c.fill(); }
    c.strokeStyle = 'rgba(40,20,14,.8)'; c.lineCap = 'round'; c.lineWidth = Math.max(0.7, 0.62 * u);
    for (const s of [-1, 1]) { c.beginPath(); if (asleep) c.arc(s * 2.7 * u, 1.2 * u, 1.25 * u, 0.15 * Math.PI, 0.85 * Math.PI); else c.arc(s * 2.7 * u, 2.4 * u, 1.25 * u, 1.15 * Math.PI, 1.85 * Math.PI); c.stroke(); blob(c, s * 4 * u, 3.8 * u, 2 * u, 1.4 * u, '230,110,90', 0.32); }
    c.beginPath(); c.arc(0, 4 * u, 1.5 * u, 0.2 * Math.PI, 0.8 * Math.PI); c.stroke();
    c.restore();
  }
  function hand(c, i, x, y, u) { const sk = SKIN[i % 7], g = c.createRadialGradient(x - 0.6 * u, y - 0.8 * u, 0, x, y, 2.8 * u); g.addColorStop(0, shade(sk, 0.3)); g.addColorStop(1, shade(sk, -0.4)); c.fillStyle = g; c.beginPath(); c.arc(x, y, 2.4 * u, 0, TAU); c.fill(); }
  function robe(c, i, u, sh) {
    const col = CLOTH[i % 7]; let g = c.createLinearGradient(0, sh, 0, -5 * u); g.addColorStop(0, shade(col, 0.26)); g.addColorStop(0.4, col); g.addColorStop(1, shade(col, -0.62)); c.fillStyle = g;
    c.beginPath(); c.moveTo(-11 * u, sh + 2 * u); c.quadraticCurveTo(0, sh - 3 * u, 11 * u, sh + 2 * u); c.quadraticCurveTo(14 * u, -42 * u, 13 * u, -32 * u); c.quadraticCurveTo(20 * u, -24 * u, 18 * u, -8 * u); c.quadraticCurveTo(9 * u, -5 * u, 0, -7 * u); c.quadraticCurveTo(-9 * u, -5 * u, -18 * u, -8 * u); c.quadraticCurveTo(-20 * u, -24 * u, -13 * u, -32 * u); c.quadraticCurveTo(-14 * u, -42 * u, -11 * u, sh + 2 * u); c.closePath(); c.fill();
    g = c.createLinearGradient(-18 * u, 0, 18 * u, 0); g.addColorStop(0, 'rgba(0,0,0,.42)'); g.addColorStop(0.3, 'rgba(0,0,0,0)'); g.addColorStop(0.72, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.42)'); c.fillStyle = g; c.fillRect(-20 * u, -34 * u, 40 * u, 28 * u);
    c.strokeStyle = shade(col, -0.55, 0.6); c.lineWidth = Math.max(0.6, 0.8 * u); c.beginPath(); c.moveTo(-6 * u, -27 * u); c.quadraticCurveTo(-8 * u, -17 * u, -9 * u, -9 * u); c.moveTo(6 * u, -27 * u); c.quadraticCurveTo(8 * u, -17 * u, 9 * u, -9 * u); c.moveTo(0, -30 * u); c.lineTo(0, -9 * u); c.stroke();
    c.fillStyle = shade(col, -0.35); c.fillRect(-13 * u, -36 * u, 26 * u, 4 * u);
    c.fillStyle = '#e8dcc6'; c.beginPath(); c.moveTo(-4.5 * u, sh); c.lineTo(0, sh + 9 * u); c.lineTo(4.5 * u, sh); c.closePath(); c.fill();
  }
  const steam = (c, x, y, u, t, k) => { c.save(); c.globalCompositeOperation = 'lighter'; for (let q = 0; q < 6; q++) { const v = ((t * 0.16 + q / 6 + k * 0.37) % 1); blob(c, x + Math.sin(v * 5 + q + t * 0.4) * 2.4 * u * v, y - v * 20 * u, (1.4 + 3.4 * v) * u, (2 + 4 * v) * u, '255,236,214', 0.16 * Math.sin(v * Math.PI)); } c.restore(); };
  // 休憩している人（腰かけに前向き）。コーヒー・読書・ひざの猫・うたた寝
  function drawRest(c, i, x, feet, h, t, a) {
    const u = h / 100, br = Math.sin(t * 0.9 + i * 1.7) * 0.5, sh = (-57 + br * 0.5) * u, pose = POSE[i % 7], col = CLOTH[i % 7];
    c.save(); c.translate(x, feet); c.globalAlpha *= a;
    for (const s of [-1, 1]) { c.fillStyle = '#2a1a14'; c.beginPath(); c.ellipse(s * 7 * u, -2 * u, 4.8 * u, 2.6 * u, s * 0.12, 0, TAU); c.fill(); }
    robe(c, i, u, sh);
    const arm = (s, hx, hy) => { const ex = s * 15.5 * u, ey = lerp(sh, hy, 0.62) + 4 * u; limb(c, s * 11 * u, sh + 3 * u, ex, ey, 3.3 * u, 3 * u, col); limb(c, ex, ey, hx, hy, 2.9 * u, 2.3 * u, col); hand(c, i, hx, hy, u); };
    let tilt = Math.sin(t * 0.35 + i) * 0.05, hx = 0, hy = sh - 11 * u;
    limb(c, 0, sh + 2 * u, 0, sh - 5 * u, 3 * u, 2.8 * u, SKIN[i % 7]);
    if (pose === 'nap') { tilt = 0.3 + 0.03 * br; hx = 3 * u; hy += 1.6 * u; }
    if (pose === 'read') { tilt = 0.02; hy += 1.2 * u; }
    if (pose === 'cat') tilt = -0.12;
    // 一口：ゆっくり持ちあげて、ゆっくり下ろす（人ごとに時をずらす）
    const sp = (t * 0.055 + i * 0.29) % 1, sip = pose === 'coffee' ? ease(clamp((sp - 0.1) / 0.14, 0, 1)) * (1 - ease(clamp((sp - 0.42) / 0.16, 0, 1))) : 0;
    face(c, i, hx, hy + sip * 0.6 * u, u, tilt, pose === 'nap' || sip > 0.5);
    if (pose === 'coffee') {
      const mx = 1.5 * u, my = lerp(-38 * u, sh - 2.6 * u, sip); arm(-1, mx - 4 * u, my + 1.6 * u); 
      const g = c.createLinearGradient(mx - 4 * u, 0, mx + 4 * u, 0); g.addColorStop(0, '#f6eee0'); g.addColorStop(0.6, '#d8c8b0'); g.addColorStop(1, '#8a7860'); c.fillStyle = g; c.beginPath(); c.moveTo(mx - 3.8 * u, my - 3.6 * u); c.lineTo(mx + 3.8 * u, my - 3.6 * u); c.quadraticCurveTo(mx + 3.4 * u, my + 3.8 * u, mx, my + 3.8 * u); c.quadraticCurveTo(mx - 3.4 * u, my + 3.8 * u, mx - 3.8 * u, my - 3.6 * u); c.fill();
      c.fillStyle = '#3a2014'; c.beginPath(); c.ellipse(mx, my - 3.6 * u, 3.6 * u, 1.1 * u, 0, 0, TAU); c.fill(); arm(1, mx + 4.4 * u, my + 0.6 * u); steam(c, mx, my - 5 * u, u, t, i);
    } else if (pose === 'read') {
      const by = -40 * u, pg = (t * 0.045 + i * 0.4) % 1, fl = pg > 0.93 ? (pg - 0.93) / 0.07 : 0, bc = i % 2 ? '#7a2f2a' : '#2f5a58';
      arm(-1, -8 * u, by + 3 * u); arm(1, 8 * u, by + 3 * u);
      c.fillStyle = bc; c.beginPath(); c.moveTo(0, by + 7 * u); c.lineTo(-11.5 * u, by + 4.5 * u); c.lineTo(-10.5 * u, by - 7 * u); c.lineTo(0, by - 4.5 * u); c.lineTo(10.5 * u, by - 7 * u); c.lineTo(11.5 * u, by + 4.5 * u); c.closePath(); c.fill();
      for (const s of [-1, 1]) { const g = c.createLinearGradient(0, 0, s * 10 * u, 0); g.addColorStop(0, '#b8a684'); g.addColorStop(0.3, '#f6ecd2'); g.addColorStop(1, '#dccba6'); c.fillStyle = g; c.beginPath(); c.moveTo(0, by + 5.6 * u); c.quadraticCurveTo(s * 5 * u, by + 2.4 * u, s * 10.4 * u, by + 3.6 * u); c.lineTo(s * 9.6 * u, by - 7.4 * u); c.quadraticCurveTo(s * 5 * u, by - 8.6 * u, 0, by - 5.4 * u); c.closePath(); c.fill(); c.strokeStyle = 'rgba(90,70,50,.4)'; c.lineWidth = 0.5; for (let q = 0; q < 5; q++) { c.beginPath(); c.moveTo(s * 1.8 * u, by - 3.6 * u + q * 1.8 * u); c.lineTo(s * 8.4 * u, by - 5.2 * u + q * 1.8 * u); c.stroke(); } }
      if (fl > 0) { const q = Math.cos(fl * Math.PI); c.fillStyle = 'rgba(255,246,222,.9)'; c.beginPath(); c.moveTo(0, by + 5.4 * u); c.quadraticCurveTo(q * 5 * u, by - 1 * u, q * 9.6 * u, by + 1 * u); c.lineTo(q * 9 * u, by - 10 * u); c.quadraticCurveTo(q * 4 * u, by - 10 * u, 0, by - 5.4 * u); c.fill(); }
      hand(c, i, -9.6 * u, by + 3 * u, u); hand(c, i, 9.6 * u, by + 3 * u, u);
    } else if (pose === 'cat') {
      const cy = -30 * u, st = Math.sin(t * 0.8) * 3 * u; arm(-1, -8 * u, cy + 1 * u);
      let g = c.createRadialGradient(-2 * u, cy - 4 * u, u, 0, cy, 12 * u); g.addColorStop(0, '#f2d8b0'); g.addColorStop(0.6, '#d09a5c'); g.addColorStop(1, '#6a4022'); c.fillStyle = g; c.beginPath(); c.ellipse(0, cy, 11 * u, (6.4 + br * 0.3) * u, 0, 0, TAU); c.fill();
      c.beginPath(); c.arc(-8 * u, cy + 0.6 * u, 4.4 * u, 0, TAU); c.fill(); for (const s of [-1, 1]) { c.beginPath(); c.moveTo(-8 * u + s * 3.6 * u, cy - 1.6 * u); c.lineTo(-8 * u + s * 3.2 * u, cy - 6 * u); c.lineTo(-8 * u + s * 0.4 * u, cy - 3.4 * u); c.fill(); }
      c.strokeStyle = 'rgba(60,30,14,.75)'; c.lineWidth = Math.max(0.6, 0.5 * u); for (const s of [-1, 1]) { c.beginPath(); c.arc(-8 * u + s * 1.7 * u, cy + 0.6 * u, 0.9 * u, 0.1 * Math.PI, 0.9 * Math.PI); c.stroke(); }
      c.strokeStyle = '#c08a4e'; c.lineWidth = 2.6 * u; c.lineCap = 'round'; c.beginPath(); c.moveTo(10 * u, cy + 2 * u); c.quadraticCurveTo(15 * u, cy + 7 * u, (6 + br) * u, cy + 6 * u); c.stroke(); arm(1, 3 * u + st, cy - 5.6 * u);
    } else { arm(-1, -5 * u, -29 * u); arm(1, 5 * u, -29 * u); // うたた寝：ひざかけ
      const g = c.createLinearGradient(0, -30 * u, 0, -8 * u); g.addColorStop(0, '#a4665e'); g.addColorStop(1, '#4a2630'); c.fillStyle = g; c.beginPath(); c.moveTo(-15 * u, -28 * u); c.quadraticCurveTo(0, -33 * u, 15 * u, -28 * u); c.quadraticCurveTo(20 * u, -18 * u, 17 * u, -10 * u); c.quadraticCurveTo(0, -5 * u, -17 * u, -10 * u); c.quadraticCurveTo(-20 * u, -18 * u, -15 * u, -28 * u); c.fill(); c.strokeStyle = 'rgba(255,214,190,.28)'; c.lineWidth = Math.max(0.6, 0.7 * u); for (let q = -3; q <= 3; q++) { c.beginPath(); c.moveTo(q * 4 * u, -30 * u); c.lineTo(q * 5 * u, -8 * u); c.stroke(); } hand(c, i, -4 * u, -30 * u, u); hand(c, i, 4 * u, -30 * u, u); }
    c.restore();
  }
  // 歩く人（横向き）。broom：箒で掃く
  function drawWalk(c, i, x, feet, h, ph, dir, a, broom, moving) {
    const u = h / 100 * 1.06, col = CLOTH[i % 7], sk = SKIN[i % 7], hc = HAIRC[i % 7], mv = moving ? 1 : 0, sw = Math.sin(ph) * mv;
    c.save(); c.translate(x, feet - Math.abs(Math.cos(ph)) * 1.2 * u * mv); blob(c, 0, Math.abs(Math.cos(ph)) * 1.2 * u * mv, 15 * u, 3 * u, '0,0,0', 0.5 * a); c.scale(dir, 1); c.globalAlpha *= a;
    for (const s of [-1, 1]) { const f = s * sw * 8 * u; limb(c, 0, -30 * u, f * 0.5 + u, -16 * u, 3.4 * u, 2.8 * u, '#3a2c30'); limb(c, f * 0.5 + u, -16 * u, f, -3 * u, 2.6 * u, 2.2 * u, '#2c2226'); c.fillStyle = '#1c1210'; c.beginPath(); c.ellipse(f + 1.6 * u, -1.8 * u, 4.4 * u, 2 * u, 0, 0, TAU); c.fill(); }
    if (!broom) { const bx = -sw * 7 * u - 2 * u; limb(c, -1 * u, -56 * u, bx, -38 * u, 3 * u, 2.4 * u, shade(col, -0.35)); const g = c.createLinearGradient(0, -38 * u, 0, -24 * u); g.addColorStop(0, '#8a5c38'); g.addColorStop(1, '#3a2214'); c.fillStyle = g; c.beginPath(); c.moveTo(bx - 6 * u, -35 * u); c.lineTo(bx + 6 * u, -35 * u); c.lineTo(bx + 5 * u, -24 * u); c.lineTo(bx - 5 * u, -24 * u); c.closePath(); c.fill(); }
    let g = c.createLinearGradient(-10 * u, 0, 10 * u, 0); g.addColorStop(0, shade(col, -0.55)); g.addColorStop(0.55, shade(col, 0.1)); g.addColorStop(1, shade(col, -0.2)); c.fillStyle = g;
    c.beginPath(); c.moveTo(-6 * u, -60 * u); c.quadraticCurveTo(0, -64 * u, 6 * u, -59 * u); c.quadraticCurveTo(9 * u, -44 * u, 11 * u, -22 * u); c.quadraticCurveTo(0, -18 * u, -11 * u, -22 * u); c.quadraticCurveTo(-9 * u, -44 * u, -6 * u, -60 * u); c.fill();
    limb(c, 0, -60 * u, u, -65 * u, 2.6 * u, 2.4 * u, sk);
    // 頭（横顔）
    g = c.createRadialGradient(u, -76 * u, u, 0, -74 * u, 9 * u); g.addColorStop(0, shade(hc, 0.25)); g.addColorStop(1, shade(hc, -0.4)); c.fillStyle = g; c.beginPath(); c.ellipse(-0.8 * u, -74 * u, 8 * u, 8.6 * u, 0, 0, TAU); c.fill(); if (HAIR[i % 7] === 'bun') { c.beginPath(); c.arc(-8 * u, -78 * u, 3.8 * u, 0, TAU); c.fill(); } if (HAIR[i % 7] === 'long') { c.beginPath(); c.moveTo(-8 * u, -76 * u); c.quadraticCurveTo(-11 * u, -62 * u, -7 * u, -56 * u); c.lineTo(-u, -60 * u); c.lineTo(0, -74 * u); c.fill(); }
    c.fillStyle = sk; c.beginPath(); c.moveTo(0, -79 * u); c.quadraticCurveTo(6 * u, -80 * u, 7 * u, -75 * u); c.lineTo(8.6 * u, -72.6 * u); c.lineTo(7 * u, -71.6 * u); c.quadraticCurveTo(7 * u, -66 * u, 2 * u, -66 * u); c.quadraticCurveTo(-1.6 * u, -70 * u, 0, -79 * u); c.fill();
    if (HAIR[i % 7] === 'scarf') { c.fillStyle = shade(col, 0.2); c.beginPath(); c.moveTo(3.6 * u, -80.6 * u); c.quadraticCurveTo(-4 * u, -86 * u, -9 * u, -77 * u); c.quadraticCurveTo(-9 * u, -66 * u, -2 * u, -64 * u); c.quadraticCurveTo(-1.4 * u, -74 * u, 3.6 * u, -80.6 * u); c.fill(); }
    c.strokeStyle = 'rgba(40,20,14,.8)'; c.lineWidth = Math.max(0.7, 0.6 * u); c.beginPath(); c.arc(4.4 * u, -74 * u, 1.1 * u, 1.1 * Math.PI, 1.9 * Math.PI); c.stroke(); blob(c, 4.4 * u, -71 * u, 1.8 * u, 1.2 * u, '230,110,90', 0.3);
    if (broom) { const q = Math.sin(ph * 0.9) * 5 * u, bx = 21 * u + q; c.strokeStyle = '#8a6238'; c.lineWidth = 1.7 * u; c.lineCap = 'round'; c.beginPath(); c.moveTo(5 * u, -62 * u); c.lineTo(bx, -10 * u); c.stroke(); g = c.createLinearGradient(0, -13 * u, 0, 0); g.addColorStop(0, '#d0a45e'); g.addColorStop(1, '#6a4a22'); c.fillStyle = g; c.beginPath(); c.moveTo(bx - 2 * u, -13 * u); c.lineTo(bx + 2.4 * u, -13 * u); c.lineTo(bx + 7.5 * u, 0); c.lineTo(bx - 5 * u, 0); c.closePath(); c.fill();
      const hy1 = -51 * u, hy2 = -36 * u, px = (y) => lerp(5 * u, bx, (y + 62 * u) / (52 * u)); limb(c, 1 * u, -57 * u, px(hy1), hy1, 3 * u, 2.3 * u, col); limb(c, 2 * u, -55 * u, px(hy2), hy2, 3 * u, 2.3 * u, col); hand(c, i, px(hy1), hy1, u); hand(c, i, px(hy2), hy2, u); }
    else { const hx = sw * 8 * u + 2 * u; limb(c, u, -57 * u, hx * 0.6, -46 * u, 3 * u, 2.7 * u, col); limb(c, hx * 0.6, -46 * u, hx, -36 * u, 2.7 * u, 2.2 * u, col); hand(c, i, hx, -35 * u, u); }
    c.restore();
  }
  // ---------- こわれたロボットの部品 ----------
  function part(c, p, u) {
    const shell = '#c8ccd2', s = p.s * u; c.save(); c.translate(p.x, p.y); c.rotate(p.r); let g;
    const sg = (r) => { g = c.createRadialGradient(-r * 0.35, -r * 0.4, 0, 0, 0, r * 1.15); g.addColorStop(0, '#eef2f6'); g.addColorStop(0.55, p.k === 'gear' || p.k === 'bolt' ? '#a8843e' : shell); g.addColorStop(1, '#2a2e36'); c.fillStyle = g; };
    if (p.k === 'head') { sg(9 * s); c.beginPath(); c.ellipse(0, 0, 8 * s, 9.4 * s, 0, 0, TAU); c.fill(); c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineWidth = 0.7 * s; c.beginPath(); c.moveTo(-3 * s, -8 * s); c.lineTo(0, -3 * s); c.lineTo(-2 * s, 2 * s); c.stroke(); blob(c, 2 * s, 2 * s, 3 * s, 3 * s, '120,190,235', 0.35 * p.g); }
    else if (p.k === 'torso') { sg(14 * s); c.beginPath(); c.moveTo(-12 * s, -10 * s); c.quadraticCurveTo(0, -16 * s, 12 * s, -9 * s); c.lineTo(9 * s, 4 * s); c.lineTo(4 * s, 1 * s); c.lineTo(0, 7 * s); c.lineTo(-5 * s, 2 * s); c.lineTo(-11 * s, 6 * s); c.closePath(); c.fill(); c.fillStyle = 'rgba(0,0,0,.4)'; for (let q = 0; q < 3; q++) c.fillRect(-7 * s, (-8 + q * 3) * s, 13 * s, 0.9 * s); }
    else if (p.k === 'limb') { limb(c, -8 * s, 0, 8 * s, 1.5 * s, 2.8 * s, 2.2 * s, shell); c.fillStyle = '#20242c'; c.beginPath(); c.arc(9 * s, 1.5 * s, 2.3 * s, 0, TAU); c.fill(); }
    else if (p.k === 'gear') { sg(4 * s); c.beginPath(); for (let q = 0; q < 16; q++) { const a = q / 16 * TAU, r = (q % 2 ? 3.2 : 4.3) * s; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fill(); c.fillStyle = '#1a1410'; c.beginPath(); c.arc(0, 0, 1.3 * s, 0, TAU); c.fill(); }
    else if (p.k === 'coil') { c.strokeStyle = '#9aa2ac'; c.lineWidth = 0.9 * s; c.beginPath(); for (let q = 0; q <= 40; q++) { const a = q / 40; c.lineTo((a - 0.5) * 14 * s, Math.sin(a * 34) * 2 * s); } c.stroke(); }
    else { sg(1.6 * s); c.beginPath(); c.arc(0, 0, 1.4 * s, 0, TAU); c.fill(); }
    c.restore();
  }

  // ===================== 場面 =====================
  // 流れ： work（織る）→ break（一時間の休憩。本物の一時間）→ work → leave（退勤）→ away（誰もいない部屋）→ arrive（出社）→ work …
  // 「もっと速く」を押したときだけ： work → 四回で text（だれかたすけて）→ ボタン「ロボットに変わる」。押さないままだと暗くなって end（労働はほどほどに）
  // ロボット： robotIn → robot。「もっと速く」を続けると数人ずつこわれて wreck。押さずにいると布がつまって jam。どちらも「人間に代わる」で人へ戻る
  const THIN = [1, 0.74, 0.5, 0.28, 0], BREAK_MS = 3600000;
  const WORK1 = 45, WORK2 = 75, AWAY = 14; // 休憩までの仕事、退勤までの仕事、誰もいない時間（秒）
  const HELP = EN ? Array.from('someone help me') : Array.from('だれかたすけて');
  const MAINT = L('メンテナンスしてください', 'MAINTENANCE REQUIRED');
  const BREAKS = [0, 2, 2, 2, 1]; // 「もっと速く」一回ごとに、こわれるロボットの数
  const btnAdd = $('add'), turn = $('turn'), swapBtn = $('swap'), endLine = $('endLine'), toTop = $('toTop');
  let swapTo = '';
  function setButtons() { if (btnAdd) btnAdd.setAttribute('aria-disabled', ['work', 'break', 'leave', 'away', 'robot'].indexOf(S.mode) >= 0 ? 'false' : 'true'); }
  // まんなかに出るボタンと、最後の言葉
  function showTurn(kind) {
    if (!turn || swapTo === kind) return; const had = turn.contains(D.activeElement); swapTo = kind;
    turn.hidden = !kind; swapBtn.hidden = kind !== 'robot' && kind !== 'human'; endLine.hidden = toTop.hidden = kind !== 'end';
    if (kind === 'robot') swapBtn.textContent = L('ロボットに変わる', 'Change to robots');
    if (kind === 'human') swapBtn.textContent = L('人間に代わる', 'Change to people');
    if (had) { if (kind === 'end') toTop.focus(); else if (!kind && btnAdd) btnAdd.focus(); }
  }
  const brkEnd = $('brkEnd'); // 休憩のあいだだけ、左下に出る小さなボタン
  const setMode = (m) => { S.mode = m; S.mt = 0; setButtons(); if (brkEnd && brkEnd.hidden !== (m !== 'break')) { if (m !== 'break' && D.activeElement === brkEnd && btnAdd) btnAdd.focus(); brkEnd.hidden = m !== 'break'; } };
  if (brkEnd) brkEnd.addEventListener('click', () => { if (S.mode !== 'break') return; S.idle = 0; startWork('leave'); emit('loop'); say('休憩は、おしまい。みんな席にもどって、また織りはじめた。', 'Break is over. Everyone returns to their seats and begins to weave again.', 7000); dirty = true; });
  function goBreak() { S.brkAt = Date.now(); S.thin = 0; setMode('break'); emit('heal'); say('機が止まった。みんなで、一時間の休憩。コーヒーをのんだり、本を読んだり、ねこをなでたり。時計は、本物の時刻。', 'The loom stops. Everyone takes a one-hour break: coffee, books, a cat on a lap. The clock shows the real time.', 9000); }
  function startWork(next) { S.wt = 0; S.next = next; setMode('work'); }
  function arrive() { const Lr = S.L; S.thin = 0; S.folk = Lr.xs.map((x, i) => ({ i, x: -Lr.wh * 0.5 - (6 - i) * Lr.sp * 0.7, tx: x, ph: i * 1.3, go: 0 })); setMode('arrive'); say('織り手たちが、出社してきた。', 'The weavers come to work.', 5000); }
  function scrap(r, i) { // ロボットが、ばらばらの部品になって落ちる
    const Lr = S.L, u = Lr.wh / 100, y0 = Lr.feet, add = (k, dx, dy, n) => { for (let q = 0; q < n; q++) S.parts.push({ k, i, x: r.x + (dx + R(-4, 4)) * u, y: y0 + (dy + R(-5, 5)) * u, vx: R(-26, 26) * u, vy: R(-34, 4) * u, r: R(-0.3, 0.3), vr: R(-3, 3), s: k === 'bolt' ? R(0.8, 1.5) : R(0.9, 1.08), fl: y0 + R(-15, 3) * u, g: 1, w: R(0, 0.5), off: R(0.02, 0.32) }); };
    add('head', 0, -78, 1); add('torso', 0, -50, 1); add('limb', -14, -60, 1); add('limb', 14, -60, 1); add('limb', -7, -20, 1); add('limb', 7, -20, 1); add('gear', 0, -46, 3); add('coil', 0, -44, 1); add('bolt', 0, -48, 9);
  }
  const SC = {
    hello: ['光を織る部屋。足もとの織り手たちが、光の糸で布を織っています。', 'A room that weaves light. Weavers at the foot of the loom work it with threads of light.'],
    init(S) {
      S.thin = 0; S.life = 1; S.spd = 1; S.shut = 0; S.ship = 0; S.rowN = 0; S.hue = S.base = 222; S.motes = []; S.robots = []; S.parts = []; S.folk = []; S.ph = 0; S.wW = 1; S.wB = 0; S.wF = 0; S.dim = 0; S.dark = 0; S.mess = 0; S.push = 0; S.rt = 0; S.mode = 'work'; S.sweep = null; S.seat = 1;
      layout(); makeBg(); makeCloth(); startWork('break'); S.oW = S.W; S.tapT = -9; S.rip = []; S.boost = 0; S.txt = null; showTurn('');
    },
    resize(S) { if (!S.cloth) return; const ow = S.oW || S.W, oh = S.oH || S.H; layout(); makeBg(); const kx = S.W / ow, ky = S.H / oh; S.robots.forEach((r, i) => { const away = r.x - r.tx; r.tx = S.L.xs[r.i]; r.x = r.tx + away * kx; }); for (const f of S.folk) { const away = f.x - f.tx; f.tx = f.tx < 0 ? f.tx : S.L.xs[f.i]; f.x = f.tx + away * kx; } for (const p of S.parts) { p.x *= kx; p.y *= ky; p.fl = S.L.feet + (p.fl - S.L.feet) * 0; } S.oW = S.W; S.oH = S.H; const keep = S.rowN; makeCloth(); S.rowN = keep; },
    tap(S, U, x, y) {
      if (['work', 'break', 'robot'].indexOf(S.mode) < 0) return;
      S.rip.push({ x, y, t: 0 }); if (S.rip.length > 6) S.rip.shift();
      emit('tap'); if (S.mode === 'break') return; // 休憩中は、画面に触れても起こさない（光の輪だけ）
      if (S.mode === 'work') S.base = (x / S.W) * 360;
      // 触れるたびに、仕事がはやくなる（続けて触れても、一段ずつ）
      S.boost = 1; if (S.T - S.tapT > 1.6 && U.act) { S.tapT = S.T; U.act(); }
    },
    act(S) { // もっと速く
      if (S.mode === 'leave' || S.mode === 'away') { arrive(); return; } // 帰ったあとに急がせると、呼びもどされる
      if (S.mode === 'break') startWork('break');
      if (S.mode === 'work') {
        S.wt = 0; S.thin = Math.min(4, S.thin + 1); emit('bad');
        if (S.thin >= 4) { setMode('text'); say('四回目。織り手のいた場所に、人のかわりに「だれかたすけて」の文字が浮かんだ。', 'The fourth time. Where the weavers were, instead of people, the words “someone help me” appeared.', 7000); }
      } else if (S.mode === 'robot') {
        S.rt = 0; S.push++; emit('bad'); let n = BREAKS[Math.min(S.push, BREAKS.length) - 1];
        const ok = S.robots.filter((r) => !r.brk); if (S.push >= BREAKS.length) n = ok.length;
        for (let q = 0; q < n && ok.length; q++) ok.splice(Math.floor(Math.random() * ok.length), 1)[0].brk = 0.01 + q * 0.001;
        if (n) say('急がせすぎて、ロボットがこわれはじめた。部品が床に落ちる。', 'Pushed too hard, the robots begin to break. Parts fall to the floor.', 6000);
      }
    },
    swap(S) {
      if (swapTo === 'robot' && S.mode === 'text') {
        showTurn(''); const Lr = S.L; S.txt = null; S.robots = Lr.xs.map((x, i) => ({ i, x: S.W + Lr.sp * 0.6 + i * Lr.sp * 0.55, tx: x, wph: R(0, 6), ph: 0, brk: 0 })); S.push = 0; S.rt = 0; setMode('robotIn'); emit('thud');
        say('横から、ロボットたちがやってきて並び、人のかわりに織りはじめた。', 'From the side, robots came and lined up, and began to weave in place of the people.', 7000);
      } else if (swapTo === 'human') {
        showTurn(''); emit('heal');
        if (S.mode === 'wreck') { S.sweep = { x: S.W + S.L.wh * 0.5, ph: 0 }; setMode('clean'); say('ひとりがやってきて、床の部品を箒で掃いていく。', 'One person comes and sweeps the parts from the floor.', 7000); }
        else { setMode('robotOut'); say('ロボットたちは帰っていく。', 'The robots leave.', 5000); }
      }
    },
    update(S, U, dt) {
      const Lr = S.L, m = S.mode, to = (k, v, r) => { S[k] += (v - S[k]) * Math.min(1, dt * r); }; S.mt += dt;
      const busy = m === 'work' || (m === 'robot' && S.robots.some((r) => !r.brk));
      S.ph += dt * (m === 'work' ? 1 : 0);
      to('life', m === 'text' ? 0 : m === 'work' ? THIN[Math.min(4, S.thin)] : 1, m === 'text' ? 1.2 : 2.2);
      to('wW', m === 'work' || m === 'text' ? 1 : 0, 1.6); to('wB', m === 'break' ? 1 : 0, 1.4); to('wF', m === 'leave' || m === 'arrive' ? 1 : 0, 3);
      to('seat', m === 'text' || m === 'end' || m === 'robotIn' || m === 'robot' || m === 'robotOut' || m === 'jam' || m === 'wreck' ? 0 : 1, 1.2);
      to('dim', m === 'away' ? 0.62 : m === 'leave' ? 0.3 : m === 'break' ? 0.1 : 0, 0.7);
      // 速さ
      const nR = S.robots.filter((r) => !r.brk).length;
      let spd = m === 'work' ? 1 + S.thin * 1.25 : m === 'text' ? 0.35 : m === 'robot' ? (3.4 + S.push * 1.1) * (nR / 7) * (1 - 0.8 * ease((S.mess - 0.72) / 0.28)) : 0;
      S.boost = Math.max(0, S.boost - dt * 0.35); if (busy) spd *= 1 + S.boost * 0.8;
      for (const p of S.rip) p.t += dt; S.rip = S.rip.filter((p) => p.t < 1.4);
      to('spd', spd, 1.6);
      // 杼が走り、一段ずつ織れる
      if (S.spd > 0.03) S.shut += dt * S.spd * 1.1;
      if (S.shut >= 1) { S.shut -= 1; addRow(S.hue + (Math.random() - 0.5) * 10, m === 'robot' ? 'robot' : 'human', S.mess); S.hue += (((S.base - S.hue + 540) % 360) - 180) * 0.08 + (Math.random() - 0.5) * 2; emit('tick'); if (S.rowN % ROWS === 0) S.ship++; }
      if (m === 'work') {
        S.wt += dt; if (S.mess > 0) S.mess = Math.max(0, S.mess - dt * 0.2);
        if (S.thin && S.wt > 24) S.thin = 0; // 急がせなければ、少しずつ元の濃さに戻る
        if (S.wt > (S.next === 'break' ? WORK1 : WORK2)) { if (S.next === 'break') goBreak(); else { S.folk = Lr.xs.map((x, i) => ({ i, x, tx: -Lr.wh, ph: i * 1.3, go: 0.8 + i * 0.7 })); setMode('leave'); S.thin = 0; say('きょうの仕事は、おしまい。みんな帰っていく。', 'Work is over for the day. Everyone goes home.', 6000); } }
      } else if (m === 'break') { if (Date.now() - S.brkAt >= BREAK_MS) { startWork('leave'); emit('loop'); say('一時間たった。みんな席にもどって、また織りはじめた。', 'An hour has passed. Everyone returns to work.', 7000); } }
      else if (m === 'leave' || m === 'arrive') {
        let done = true; for (const f of S.folk) { if (S.mt < f.go) { done = false; f.mv = false; continue; } const d = f.tx - f.x, st = dt * Math.max(46, S.W * 0.085); f.mv = Math.abs(d) > 1; if (f.mv) { f.x += Math.sign(d) * Math.min(Math.abs(d), st); f.ph += dt * 5.2; done = false; } }
        if (done) { if (m === 'leave') setMode('away'); else startWork('break'); }
      } else if (m === 'away') { if (S.mt > AWAY) arrive(); }
      else if (m === 'text') {
        if (S.mt > 7 && swapTo !== 'robot') { showTurn('robot'); say('まんなかに「ロボットに変わる」のボタンが出た。', 'A button appears in the middle: “Change to robots”.', 6000); }
        S.dark = ease((S.mt - 8) / 26); if (S.mt > 34) { setMode('end'); showTurn('end'); say('労働はほどほどに。', 'Work in moderation.', 9000); }
      } else if (m === 'end') S.dark = 1;
      else if (m === 'robotIn') { let done = true; for (const r of S.robots) { r.x = Math.max(r.tx, r.x - dt * S.W * 0.2); r.wph += dt * 7; if (r.x > r.tx + 0.5) done = false; } if (done && S.mt > 2) setMode('robot'); }
      else if (m === 'robot') {
        S.rt += dt; for (const r of S.robots) if (!r.brk) r.ph += dt * (4 + S.spd * 0.5);
        if (!S.txt && S.rt > 16 && nR) { S.mess = Math.min(0.5, S.mess + dt / 42); if (S.mess >= 0.5) S.txt = { r: reduce ? maintArt().need : 0 }; }
        else if (S.txt && nR) S.mess = Math.max(S.mess, Math.min(1, 0.5 + 0.5 * S.txt.r / maintArt().need)); // 文字がまんなかまでのぼるほど、布がつまっていく
        if (S.mess >= 1) { setMode('jam'); emit('thud'); say('布がつまって、機が止まった。布に「メンテナンスしてください」の文字。ロボットたちは困っている。', 'The cloth jams and the loom stops. The cloth reads “maintenance required”. The robots are puzzled.', 8000); }
        if (!nR && !S.robots.length) { setMode('wreck'); emit('crash'); }
      } else if (m === 'jam') { for (const r of S.robots) r.ph += dt; if (S.mt > 7) S.dark = 0.72 * ease((S.mt - 7) / 7); if (S.mt > 12) showTurn('human'); }
      else if (m === 'wreck') { S.dark = 0.72 * ease((S.mt - 3) / 7); if (S.mt > 8) showTurn('human'); }
      else if (m === 'robotOut') { for (const r of S.robots) { r.x += dt * S.W * 0.13; r.wph += dt * 6; } if (S.robots.every((r) => r.x > S.W + Lr.wh)) { S.robots = []; arrive(); } }
      else if (m === 'clean') {
        const w = S.sweep; w.x -= dt * Math.max(40, S.W * 0.075); w.ph += dt * 4.4; const edge = w.x - Lr.wh * 0.24;
        for (const p of S.parts) if (p.x > edge - Lr.wh * p.off) { p.x += (edge - Lr.wh * p.off - p.x) * Math.min(1, dt * 7); p.r -= dt * (0.6 + p.w * 2); }
        if (w.x < -Lr.wh * 0.9) { S.parts = []; S.sweep = null; S.mess = Math.max(S.mess, 0.5); arrive(); }
      }
      if (m !== 'text' && m !== 'end' && m !== 'jam' && m !== 'wreck') to('dark', 0, 1.6);
      // こわれていくロボット：小さくふるえてから、くずれ落ちる
      for (const r of S.robots) if (r.brk) { r.brk += dt; if (r.brk > 1.3) { scrap(r, r.i); r.gone = true; emit('crash'); } } S.robots = S.robots.filter((r) => !r.gone);
      for (const p of S.parts) { if (p.set) { p.g = Math.max(0, p.g - dt * 0.12); continue; } p.vy += Lr.wh * 3.2 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; if (p.y > p.fl) { p.y = p.fl; if (p.vy > Lr.wh * 0.35) { p.vy *= -0.24; p.vx *= 0.55; p.vr *= 0.45; } else p.set = true; } }
      // 光の粒：手から、糸を伝って布へ
      const flow = m === 'work' ? S.life * (0.6 + S.thin * 0.5) : m === 'robot' ? 1.2 * (1 - S.mess) : 0;
      if (Math.random() < dt * 16 * flow && S.motes.length < 90) { const c = m === 'robot' ? S.robots.filter((r) => !r.brk).map((r) => r.i) : [0, 1, 2, 3, 4, 5, 6]; if (c.length) S.motes.push({ i: c[Math.floor(Math.random() * c.length)], t: 0, d: R(1.6, 2.6), cold: m === 'robot', off: R(-1, 1) }); }
      for (const q of S.motes) q.t += dt * (0.6 + S.spd * 0.15); S.motes = S.motes.filter((q) => q.t < q.d);
    },
    draw(c, S) {
      const { W, H } = S, Lr = S.L, m = S.mode, robo = S.robots.length > 0 || m === 'wreck';
      c.drawImage(S.bg.c, 0, 0, W, H);
      const hue = robo ? 205 : S.hue, warm = robo ? 0 : 1, lightK = (1 - S.wB * 0.35) * (1 - S.dim * 0.7) * (1 - 0.6 * S.mess * (robo ? 1 : 0)) * (m === 'wreck' || m === 'clean' ? 0.4 : 1);
      let g = c.createRadialGradient(Lr.fx + Lr.fw / 2, Lr.fy + Lr.fh * 0.6, Lr.fw * 0.1, Lr.fx + Lr.fw / 2, Lr.fy + Lr.fh * 0.6, Math.max(W, H) * 0.7);
      g.addColorStop(0, hsla(hue, warm ? 70 : 20, 55, 0.26 * lightK)); g.addColorStop(1, hsla(hue, 50, 30, 0)); c.fillStyle = g; c.fillRect(0, 0, W, H);
      const [wx, wy, ww, wh] = Lr.win;
      drawClock(c, S, m === 'break' || S.wB > 0.03 ? S.wB : 0);
      c.save(); c.font = `600 ${Math.max(16, S.M * 0.022)}px ${FONT}`; const wr = (t, x, y) => { c.strokeStyle = 'rgba(10,6,12,.85)'; c.lineWidth = 4; c.strokeText(t, x, y); c.fillStyle = '#fff4dc'; c.fillText(t, x, y); }; c.textAlign = 'center'; c.lineJoin = 'round'; if (Lr.port) { const y = Lr.ck[1] + Lr.ck[2] * 3.1 + S.wB * 26; /* 休憩中は「あと◯分」のぶん、下へ */ wr(L(`出荷 ${S.ship} 反`, `${S.ship} bolt${S.ship === 1 ? '' : 's'}`), Lr.ck[0], y); if (L('', 'en')) wr('shipped', Lr.ck[0], y + Math.max(16, S.M * 0.022) * 1.3); } else wr(L(`出荷 ${S.ship} 反`, `${S.ship} bolt${S.ship === 1 ? '' : 's'} shipped`), W * 0.88, H * 0.2); c.restore();
      // 機の柱と梁
      const px0 = Lr.fx - Lr.fw * 0.09, px1 = Lr.fx + Lr.fw * 1.09, pw = Math.max(6, Lr.fw * 0.035);
      for (const xx of [px0, px1]) limb(c, xx, Lr.fy - H * 0.03, xx, Lr.feet - H * 0.02, pw / 2, pw / 2, '#3a2618', hsla(hue, 60, 70, 0.6 * lightK));
      limb(c, px0 - pw, Lr.fy, px1 + pw, Lr.fy, pw * 0.55, pw * 0.55, '#4a3220', hsla(hue, 60, 75, 0.7 * lightK));
      c.drawImage(S.cloth.c, Lr.fx, Lr.fy, Lr.fw, Lr.fh);
      c.save(); { const ar = Math.min(wh * 0.7, ww * 0.22); c.beginPath(); c.moveTo(wx, wy + wh); c.lineTo(wx, wy + ar); c.quadraticCurveTo(wx, wy, wx + ww * 0.25, wy); c.lineTo(wx + ww * 0.75, wy); c.quadraticCurveTo(wx + ww, wy, wx + ww, wy + ar); c.lineTo(wx + ww, wy + wh); c.closePath(); c.clip(); }
      const up = Lr.fy - wy; c.globalAlpha = 0.85; c.drawImage(S.cloth.c, 0, 0, S.cloth.c.width, S.cloth.c.height * (up / Lr.fh), Lr.fx + Lr.fw * 0.03, wy, Lr.fw * 0.94, up);
      g = c.createLinearGradient(0, wy, 0, Lr.fy); g.addColorStop(0, 'rgba(10,18,50,.96)'); g.addColorStop(1, 'rgba(10,18,50,0)'); c.globalAlpha = 1; c.fillStyle = g; c.fillRect(Lr.fx + Lr.fw * 0.03, wy, Lr.fw * 0.94, up); c.restore();
      // 糸の光：織り目そのものを、やわらかく光らせる。ゆっくり流れるつや
      c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = (warm ? 0.5 : 0.18) * lightK; c.drawImage(S.cloth.c, Lr.fx, Lr.fy, Lr.fw, Lr.fh); c.globalAlpha = 1;
      { const k = (S.T * 0.045) % 1.6 - 0.3, xx = Lr.fx + Lr.fw * k; g = c.createLinearGradient(xx - Lr.fw * 0.22, Lr.fy, xx + Lr.fw * 0.22, Lr.fy + Lr.fh * 0.25); g.addColorStop(0, 'rgba(255,236,206,0)'); g.addColorStop(0.5, `rgba(255,236,206,${((warm ? 0.16 : 0.06) * lightK).toFixed(3)})`); g.addColorStop(1, 'rgba(255,236,206,0)'); c.fillStyle = g; c.fillRect(Lr.fx, Lr.fy, Lr.fw, Lr.fh); }
      // 布からほどけて、窓の月へのぼる光の粒
      for (let k = 0; k < 120; k++) { const v = (hsh(k, 1) + S.T * (0.008 + 0.014 * hsh(k, 2))) % 1, x = Lr.fx + Lr.fw * (hsh(k, 3) * 1.16 - 0.08) + Math.sin(S.T * 0.3 + k) * 9, y = lerp(Lr.fell, wy + 8, v), a = Math.sin(v * Math.PI) * (0.35 + 0.35 * Math.sin(S.T * (0.4 + hsh(k, 4)) + k)) * lightK, r = 0.7 + 1.5 * hsh(k, 5) * hsh(k, 6); if (a > 0.02) { c.fillStyle = warm ? hsla(hue + (k % 3 === 0 ? 150 : 20), 80, 82, a) : `rgba(176,212,240,${(a * 0.6).toFixed(3)})`; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); } }
      c.restore();
      // 布につまった文字
      drawMaint(c);
      // 磨かれた床に、布の色がうつる
      { const ry = Lr.feet - H * 0.02, rh = H - ry; c.save(); c.beginPath(); c.rect(0, ry, W, rh); c.clip(); c.globalAlpha = 0.24 * lightK; c.translate(0, ry); c.scale(1, -0.42); c.drawImage(S.cloth.c, Lr.fx - Lr.fw * 0.05, -Lr.fh, Lr.fw * 1.1, Lr.fh); c.restore();
        g = c.createLinearGradient(0, ry, 0, H); g.addColorStop(0, 'rgba(20,12,18,0)'); g.addColorStop(0.62, 'rgba(12,7,12,.9)'); g.addColorStop(1, 'rgba(8,5,9,.96)'); c.fillStyle = g; c.fillRect(0, ry, W, rh); }
      g = c.createLinearGradient(Lr.fx, 0, Lr.fx + Lr.fw, 0); g.addColorStop(0, 'rgba(0,0,0,.4)'); g.addColorStop(0.08, 'rgba(0,0,0,0)'); g.addColorStop(0.92, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.4)'); c.fillStyle = g; c.fillRect(Lr.fx, Lr.fy, Lr.fw, Lr.fh);
      c.save(); c.globalCompositeOperation = 'lighter'; blob(c, Lr.fx + Lr.fw / 2, Lr.fy + Lr.fh * 0.7, Lr.fw * 0.6, Lr.fh * 0.5, warm ? '255,200,150' : '150,190,230', 0.12 * lightK); c.restore();
      // 経糸
      const nW = Lr.port ? 46 : 64, shed = Math.sin(S.shut * Math.PI) * Lr.fh * 0.03, tang = robo ? S.mess : 0; c.lineWidth = 0.7;
      for (let i = 0; i < nW; i++) { const t = (i + 0.5) / nW, xa = Lr.fx + t * Lr.fw, xb = Lr.fx + Lr.fw * (0.08 + t * 0.84) + (hsh(i, 21) - 0.5) * tang * Lr.fw * 0.16, u2 = i % 2 ? shed : -shed, yh = Lr.hed + u2;
        c.strokeStyle = hsla(hue + (t - 0.5) * 30, warm ? 60 : 15, 75, 0.38 * lightK); c.beginPath(); c.moveTo(xa, Lr.fell); c.quadraticCurveTo((xa + xb) / 2 + (hsh(i, 22) - 0.5) * tang * 40, yh + tang * Lr.fh * 0.1 * hsh(i, 23), xb, yh); c.lineTo(xb, Lr.back); c.stroke(); }
      if (tang > 0.35) { c.save(); c.strokeStyle = 'rgba(150,140,112,.55)'; c.lineWidth = 1; const n = Math.floor((tang - 0.35) * 26); for (let q = 0; q < n; q++) { const bx = Lr.fx + Lr.fw * hsh(q, 31), by = Lr.fell + Lr.fh * 0.05 * hsh(q, 32), rr = Lr.fh * (0.03 + 0.06 * hsh(q, 33)); c.beginPath(); for (let j = 0; j < 22; j++) { const a = j * 0.9; c.lineTo(bx + Math.cos(a + q) * rr * hsh(j, q), by + Math.sin(a * 1.3) * rr * hsh(q, j + 9)); } c.stroke(); } c.restore(); }
      for (const k of [-1, 1]) { const yy = Lr.hed + k * shed + k * 4; limb(c, Lr.fx - Lr.fw * 0.02, yy, Lr.fx + Lr.fw * 1.02, yy, 2.2, 2.2, '#4a3422', hsla(hue, 50, 70, 0.5 * lightK)); }
      limb(c, Lr.fx - Lr.fw * 0.04, Lr.back, Lr.fx + Lr.fw * 1.04, Lr.back, pw * 0.5, pw * 0.5, '#3a2618', hsla(hue, 60, 70, 0.4 * lightK));
      // 筬（おさ）と杼（ひ）
      const beat = Math.pow(Math.max(0, Math.sin(S.shut * TAU)), 6), ry = Lr.fell + Lr.fh * 0.05 - beat * Lr.fh * 0.04; limb(c, Lr.fx - Lr.fw * 0.03, ry, Lr.fx + Lr.fw * 1.03, ry, 2.6, 2.6, '#5a3c22', hsla(hue, 60, 78, 0.6 * lightK));
      const shx = clamp(Lr.fx + (0.5 - 0.5 * Math.cos(S.shut * Math.PI)) * Lr.fw * (S.rowN % 2 ? 1 : -1) + (S.rowN % 2 ? 0 : Lr.fw), Lr.fx - 10, Lr.fx + Lr.fw + 10), shy = Lr.fell + Lr.fh * 0.02, sl = Math.max(18, Lr.fw * 0.07);
      c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = hsla(hue, warm ? 85 : 20, 75, 0.7 * lightK); c.lineWidth = 1.2; c.beginPath(); c.moveTo(S.rowN % 2 ? Lr.fx : Lr.fx + Lr.fw, Lr.fell); c.lineTo(shx, shy); c.stroke(); c.restore();
      g = c.createLinearGradient(0, shy - 4, 0, shy + 4); g.addColorStop(0, '#c89a60'); g.addColorStop(0.5, '#7a5230'); g.addColorStop(1, '#2a180c'); c.fillStyle = g; c.beginPath(); c.moveTo(shx - sl / 2, shy); c.quadraticCurveTo(shx, shy - 5, shx + sl / 2, shy); c.quadraticCurveTo(shx, shy + 5, shx - sl / 2, shy); c.fill(); blob(c, shx, shy, sl * 0.4, 5, warm ? '255,220,170' : '180,220,255', 0.6 * lightK);
      // 腰かけと人
      const u = Lr.wh / 100, hands = []; if (S.seat > 0.02) for (const x of Lr.xs) stool(c, x, Lr.feet, u, S.seat);
      if (S.wB > 0.02) { c.save(); c.globalCompositeOperation = 'lighter'; blob(c, W / 2, Lr.feet - Lr.wh * 0.5, W * 0.42, Lr.wh * 1.1, '255,176,104', 0.1 * S.wB); c.restore(); }
      Lr.xs.forEach((x, i) => {
        if (S.wB > 0.02) drawRest(c, i, x, Lr.feet, Lr.wh, S.T, S.wB);
        if (S.wW > 0.02 && S.life > 0.01) { c.save(); c.globalAlpha = S.wW; hands[i] = drawWeaver(c, i, x, Lr.feet, Lr.wh, { life: S.life, sway: Math.sin(S.ph * (1 + S.thin * 0.7) * 2.2 + i), rest: 0, ph: S.ph * (2 + S.thin * 1.6) * 2 + i * 0.7, rim: hsla(hue, 70, 78, 0.75 * lightK) }); c.restore(); }
      });
      if (S.wF > 0.02) for (const f of S.folk) drawWalk(c, f.i, f.x, Lr.feet, Lr.wh, f.ph, m === 'leave' ? -1 : 1, S.wF, false, f.mv);
      for (const p of S.parts) if (p.y < Lr.feet) part(c, p, u);
      for (const r of S.robots) {
        const shk = r.brk ? Math.sin(r.brk * 21) * 0.9 * u * Math.min(1, r.brk) : 0, walk = m === 'robotIn' || m === 'robotOut' ? 1 : 0, jam = m === 'jam' ? 1 : 0;
        c.save(); if (jam || r.brk) { const tl = jam ? Math.sin(S.T * 0.9 + r.i * 1.9) * 0.07 : -0.05 * r.brk; c.translate(r.x, Lr.feet); c.rotate(tl); c.translate(-r.x, -Lr.feet); }
        const hs = drawRobot(c, r.i, r.x + shk, Lr.feet, Lr.wh, { walk, wph: r.wph, ph: jam ? Math.sin(S.T * 0.7 + r.i) * 0.6 : r.ph, a: 1, stop: jam }); c.restore(); if (m === 'robot' && !r.brk) hands[r.i] = hs;
        if (r.brk) { c.save(); c.globalCompositeOperation = 'lighter'; for (let q = 0; q < 7; q++) { const v = (r.brk * 1.4 + hsh(q, r.i)) % 1; blob(c, r.x + (hsh(q, r.i + 5) - 0.5) * 34 * u * v, Lr.feet - (58 - 40 * v * v) * u, 2.2 * u, 2.2 * u, '255,206,130', 0.5 * (1 - v)); } c.restore(); }
        if (jam) { c.save(); c.globalAlpha = 0.75 * ease((S.mt - 0.6 - r.i * 0.15) / 1); c.font = `${15 * u}px ${FONT}`; c.textAlign = 'center'; c.fillStyle = '#cfe6f6'; c.fillText(L('？', '?'), r.x + 9 * u, Lr.feet - (98 + Math.sin(S.T + r.i) * 1.6) * u); c.restore(); }
      }
      if (S.sweep) drawWalk(c, 2, S.sweep.x, Lr.feet + 3 * u, Lr.wh, S.sweep.ph, -1, 1, true, true);
      for (const p of S.parts) if (p.y >= Lr.feet) part(c, p, u);
      // 光の糸と、伝っていく光の粒
      c.save(); c.globalCompositeOperation = 'lighter';
      hands.forEach((hs, i) => { if (!hs) return; const a = m === 'robot' ? 0.5 * (1 - S.mess * 0.8) : 0.45 * S.life * S.wW; if (a < 0.02) return; for (const [hx, hy] of hs) { const tx = Lr.fx + Lr.fw * (0.1 + 0.8 * i / 6), ty = Lr.back; c.strokeStyle = robo ? `rgba(150,210,255,${a.toFixed(3)})` : hsla(hue + 20, 80, 75, a); c.lineWidth = 0.8; c.beginPath(); c.moveTo(hx, hy); c.quadraticCurveTo((hx + tx) / 2, (hy + ty) / 2 + 10, tx, ty); c.stroke(); } });
      for (const q of S.motes) { const hs = hands[q.i]; if (!hs) continue; const [hx, hy] = hs[q.off > 0 ? 1 : 0], k = q.t / q.d, tx = Lr.fx + Lr.fw * (0.1 + 0.8 * q.i / 6); let mx, my; if (k < 0.5) { const v = k / 0.5; mx = lerp(hx, tx, v); my = lerp(hy, Lr.back, v) + Math.sin(v * Math.PI) * 10; } else { const v = (k - 0.5) / 0.5; mx = lerp(tx, Lr.fx + Lr.fw * (0.5 + q.off * 0.3), v); my = lerp(Lr.back, Lr.fell, v); } blob(c, mx, my, 5, 5, q.cold ? '160,215,255' : '255,215,160', 0.55 * Math.sin(k * Math.PI)); }
      c.restore();
      if (S.dim > 0.01) { c.fillStyle = `rgba(6,5,16,${(0.8 * S.dim).toFixed(3)})`; c.fillRect(0, 0, W, H); }
      // 「だれかたすけて」（織り手のいた場所に、人のかわりに）
      if (m === 'text') { const a0 = clamp((S.mt - 0.6) / 1.4, 0, 1), fsz = Math.min(Lr.wh * 0.42, (Lr.xs[6] - Lr.xs[0]) / Math.max(1, HELP.length - 1) * (EN ? 1.3 : 0.9)); c.save(); c.font = `${fsz}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; HELP.forEach((ch, j) => { const x = HELP.length === 7 ? Lr.xs[j] : lerp(Lr.xs[0], Lr.xs[6], j / (HELP.length - 1)), y = Lr.feet - Lr.wh * 0.45 + Math.sin(S.T * 1.4 + j) * 1.5, aa = a0 * clamp((S.mt - 0.6 - j * 0.12) / 0.8, 0, 1); blob(c, x, y, fsz * 0.9, fsz * 0.9, '255,230,200', 0.12 * aa); c.globalAlpha = aa; c.fillStyle = 'rgba(255,240,225,.92)'; c.fillText(ch, x, y); }); c.restore(); }
      c.save(); c.globalCompositeOperation = 'lighter'; for (const p of S.rip) { const k = p.t / 1.4, a = (1 - k) * (1 - k); blob(c, p.x, p.y, 26 + 30 * k, 26 + 30 * k, '255,220,170', 0.3 * a); c.strokeStyle = hsla(hue, 80, 80, 0.7 * a); c.lineWidth = 1.4; c.beginPath(); c.arc(p.x, p.y, 10 + 74 * ease(k), 0, TAU); c.stroke(); } c.restore();
      if (S.dark > 0.004) { c.fillStyle = `rgba(2,2,5,${Math.min(1, S.dark).toFixed(3)})`; c.fillRect(0, 0, W, H); }
    },
  };
  // 壁の時計：見ている人の、本物の時刻。休憩のあいだは、一時間の進みが、文字盤のまわりに灯っていく
  function drawClock(c, S, rest) {
    const [x, y, r] = S.L.ck, d = new Date(), mn = d.getMinutes() + d.getSeconds() / 60, hr = d.getHours() % 12 + mn / 60, at = (v, q) => [x + Math.sin(v * TAU) * q, y - Math.cos(v * TAU) * q];
    c.save(); blob(c, x, y + r * 0.25, r * 1.5, r * 1.5, '0,0,0', 0.5); let g = c.createLinearGradient(x - r, y - r, x + r, y + r); g.addColorStop(0, '#f0cf8c'); g.addColorStop(0.45, '#8a5e2c'); g.addColorStop(1, '#3a2410'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
    g = c.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.1, x, y, r * 0.88); g.addColorStop(0, '#fff6df'); g.addColorStop(0.75, '#e6d3ab'); g.addColorStop(1, '#a98a5c'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 0.86, 0, TAU); c.fill();
    for (let k = 0; k < 60; k++) { const b = k % 5 === 0, [x0, y0] = at(k / 60, r * (b ? 0.66 : 0.74)), [x1, y1] = at(k / 60, r * 0.8); c.strokeStyle = b ? '#3a2414' : 'rgba(58,36,20,.45)'; c.lineWidth = Math.max(0.6, r * (b ? 0.04 : 0.014)); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); }
    c.lineCap = 'round'; c.strokeStyle = '#2a1810'; for (const [v, l, w] of [[hr / 12, 0.42, 0.075], [mn / 60, 0.64, 0.045]]) { const [ex, ey] = at(v, r * l); c.lineWidth = r * w; c.beginPath(); c.moveTo(x, y); c.lineTo(ex, ey); c.stroke(); } { const [ex, ey] = at(d.getSeconds() / 60, r * 0.66); c.strokeStyle = '#a4482e'; c.lineWidth = Math.max(0.6, r * 0.018); c.beginPath(); c.moveTo(x, y); c.lineTo(ex, ey); c.stroke(); }
    c.fillStyle = '#c89a4e'; c.beginPath(); c.arc(x, y, r * 0.07, 0, TAU); c.fill();
    if (rest > 0.01) {
      const p = clamp((Date.now() - S.brkAt) / BREAK_MS, 0, 1), s = new Date(S.brkAt), a0 = (s.getMinutes() + s.getSeconds() / 60) / 60 * TAU - Math.PI / 2; c.globalAlpha = rest; c.strokeStyle = 'rgba(255,220,160,.2)'; c.lineWidth = r * 0.07; c.beginPath(); c.arc(x, y, r * 1.14, 0, TAU); c.stroke(); c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgba(255,190,104,.95)'; c.beginPath(); c.arc(x, y, r * 1.14, a0, a0 + Math.max(0.02, p * TAU)); c.stroke(); blob(c, x + Math.cos(a0 + p * TAU) * r * 1.14, y + Math.sin(a0 + p * TAU) * r * 1.14, r * 0.28, r * 0.28, '255,214,150', 0.8); c.restore();
      const f = Math.max(S.L.port ? (EN ? 13.5 : 16) : 17, r * 0.36), left = Math.max(1, Math.ceil((1 - p) * 60)), wr = (t, yy, z) => { c.font = `600 ${z}px ${FONT}`; c.strokeStyle = 'rgba(10,6,12,.85)'; c.lineWidth = 4; const xx = Math.max(x, c.measureText(t).width / 2 + 7); c.strokeText(t, xx, yy); c.fillStyle = '#fff4dc'; c.fillText(t, xx, yy); }; c.textAlign = 'center'; c.lineJoin = 'round'; wr(L('休憩中', 'On a break'), y + r * 1.24 + f * 1.1, f); wr(L(`あと ${left} 分`, `${left} min left`), y + r * 1.24 + f * 2.35, f * 0.95);
    }
    c.restore();
  }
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
  function doAct() { S.idle = 0; SC.act(S, U); dirty = true; }
  U.act = doAct; // 画面に触れても、「もっと速く」と同じことが起きる
  if (btnAdd) btnAdd.addEventListener('click', doAct);
  if (swapBtn) swapBtn.addEventListener('click', () => { S.idle = 0; SC.swap(S, U); dirty = true; });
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
    S.dpr = quality === 'eco' ? 1 : quality === 'high' ? Math.min(dev, 2.5) : Math.min(dev, 1.6);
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
