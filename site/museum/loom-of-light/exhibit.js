// 吉岡美術館 毒の棟 P-14 光を織る部屋
// 夜の工房。大きな機（はた）が光の糸で布を織り、布は高い窓の外へ「出荷」されていく。
// 機の足もとには七人の織り手。手にした光の糸で機を動かしている（その光は、糸を伝って布へ吸いこまれていく）。
// 「もっと速く」を押すたびに、布はきれいになり、織り手は薄く細くなる。四回目、織り手のいた場所に「だれかたすけて」。
// 文字が消えると、横からロボットが来て並び、人の代わりに織りはじめる（布は冷たく整った色になる）。
// ロボットの間は「もっと速く」のかわりに「人間に戻る」。押すとロボットは去り、人が戻って、最初の画面から。
// そのあと、また「もっと速く」で人が消えきると、もう誰も来ない。布は、穴のあいた茶色と黒の塊になり、展示の仕掛けは何も動かなくなる。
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
    const fx = port ? W * 0.1 : W * 0.31, fw = port ? W * 0.8 : W * 0.38, fy = port ? H * 0.17 : H * 0.19, fell = port ? H * 0.46 : H * 0.53;
    const hed = port ? H * 0.51 : H * 0.6, back = port ? H * 0.6 : H * 0.7, feet = port ? H * 0.82 : H * 0.92;
    const ax0 = port ? W * 0.1 : W * 0.2, ax1 = port ? W * 0.9 : W * 0.8, n = 7, sp = (ax1 - ax0) / (n - 1);
    const wh = Math.min(port ? H * 0.15 : H * 0.25, sp * (port ? 2.1 : 1.45));
    const xs = []; for (let i = 0; i < n; i++) xs.push(ax0 + i * sp);
    S.L = { port, fx, fw, fy, fell, fh: fell - fy, hed, back, feet, xs, wh, sp, win: [fx - fw * 0.06, port ? H * 0.04 : H * 0.03, fw * 1.12, fy - (port ? H * 0.04 : H * 0.03) + H * 0.015] };
  }
  function makeBg() {
    const { W, H } = S, Lr = S.L, o = mk(W, H), x = o.x, r = rng(9);
    let g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#07060c'); g.addColorStop(0.55, '#110c18'); g.addColorStop(1, '#0a0709'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    // 石と漆喰の壁：大きなむら
    for (let i = 0; i < 40; i++) blob(x, r() * W, r() * Lr.feet, W * (0.05 + r() * 0.12), H * (0.04 + r() * 0.1), r() < 0.5 ? '40,30,50' : '5,3,8', 0.25);
    // 窓：夜空と遠い町のあかり（布はここから外へ出ていく）
    const [wx, wy, ww, whh] = Lr.win;
    g = x.createLinearGradient(0, wy, 0, wy + whh); g.addColorStop(0, '#0b1430'); g.addColorStop(1, '#1d2a4c'); x.fillStyle = g; x.fillRect(wx, wy, ww, whh);
    for (let i = 0; i < 70; i++) { const sx = wx + r() * ww, sy = wy + r() * whh * 0.8, a = 0.2 + r() * 0.6; x.fillStyle = `rgba(230,235,255,${a.toFixed(2)})`; x.fillRect(sx, sy, r() < 0.15 ? 1.6 : 0.9, r() < 0.15 ? 1.6 : 0.9); }
    for (let i = 0; i < 30; i++) { const bx = wx + r() * ww, bh = whh * (0.08 + r() * 0.2); x.fillStyle = 'rgba(8,8,16,.9)'; x.fillRect(bx, wy + whh - bh, ww * (0.02 + r() * 0.04), bh); if (r() < 0.6) { x.fillStyle = 'rgba(255,200,120,.7)'; x.fillRect(bx + 2, wy + whh - bh * 0.7, 1.2, 1.2); } }
    x.strokeStyle = '#1a1210'; x.lineWidth = Math.max(4, W * 0.006); x.strokeRect(wx, wy, ww, whh);
    // 床
    g = x.createLinearGradient(0, Lr.feet - H * 0.04, 0, H); g.addColorStop(0, 'rgba(26,18,22,0)'); g.addColorStop(0.2, '#1a1216'); g.addColorStop(1, '#07050a'); x.fillStyle = g; x.fillRect(0, Lr.feet - H * 0.04, W, H);
    for (let i = 0; i < 9; i++) { x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 1; const yy = Lr.feet + (H - Lr.feet) * (i / 9) ** 1.6; x.beginPath(); x.moveTo(0, yy); x.lineTo(W, yy); x.stroke(); }
    S.bg = o;
  }

  // ===================== 布 =====================
  const ROWS = 48;
  function weave(c, y, rh, row, hue, mode, w) {
    row += 4096; // 負の段でも模様がくずれないように
    const ws = Math.max(2.4, w / 150), n = Math.ceil(w / ws), rr = rng(row * 131 + 7);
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
        if (v > 0.72) { h = band ? hue + 184 : hue + 152; sat = band ? 40 : 48; l = band ? 45 : 38; }
        else { h = hue + (rr() - 0.5) * 6; sat = 46; l = 16 + v * 14; }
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
  function addRow(hue, mode) {
    const o = S.cloth, x = o.x, rh = S.rowH;
    x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'copy'; x.drawImage(o.c, 0, -Math.round(rh * S.dpr)); x.restore();
    x.save(); x.setTransform(S.dpr, 0, 0, S.dpr, 0, 0); weave(x, o.h - rh - 0.5, rh + 0.5, S.rowN, hue, mode, o.w); x.restore();
    S.rowN++;
  }
  // 腐った布：茶色と黒、穴、ほつれた糸。p：0〜1
  function makeRag(p) {
    const Lr = S.L, w = Lr.fw, h = Lr.fh, o = mk(w, h * 1.25), x = o.x, r = rng(777);
    const top = h * (0.04 + 0.26 * p), sq = 0.18 * p; S.ragTop = top; S.ragSq = sq;
    // 形：上から縮み、両端がくびれ、下がちぎれて垂れる
    const shape = () => { x.beginPath(); const n = 26; for (let i = 0; i <= n; i++) { const t = i / n, xx = w * lerp(sq * (0.5 + hsh(i, 1)), 1 - sq * (0.5 + hsh(i, 2)), t), yy = top + Math.sin(t * Math.PI) * h * 0.06 * p + (hsh(i, 3) - 0.5) * h * 0.06 * p; i ? x.lineTo(xx, yy) : x.moveTo(xx, yy); }
      for (let i = 0; i <= 14; i++) { const t = i / 14, xx = w * (1 - sq * (0.6 + 0.8 * Math.sin(t * Math.PI)) - (hsh(i, 4) - 0.5) * 0.06 * p), yy = lerp(top, h, t); x.lineTo(xx, yy); }
      for (let i = 0; i <= 70; i++) { const t = 1 - i / 70, xx = w * lerp(sq, 1 - sq, t), yy = h + (hsh(i, 5) < 0.22 ? h * 0.12 * p * hsh(i, 6) : 0) - hsh(i, 7) * h * 0.06 * p; x.lineTo(xx, yy); }
      for (let i = 0; i <= 14; i++) { const t = 1 - i / 14, xx = w * (sq * (0.6 + 0.8 * Math.sin(t * Math.PI)) + (hsh(i, 8) - 0.5) * 0.06 * p), yy = lerp(top, h, t); x.lineTo(xx, yy); } x.closePath(); };
    x.save(); shape(); x.clip();
    // もとの布を、たるませて写す
    for (let k = 0; k < 24; k++) { const y0 = h * k / 24, dy = Math.sin(k * 0.7 + 1) * h * 0.02 * p + top * (1 - k / 24) * 0.0; x.drawImage(S.ragSrc.c, 0, Math.round(y0 * S.dpr), S.ragSrc.c.width, Math.ceil(h / 24 * S.dpr) + 1, 0, y0 + dy + top * 0.5 * (1 - k / 24), w, h / 24 + 1); }
    x.globalCompositeOperation = 'multiply';
    x.fillStyle = `rgb(${Math.round(255 - 150 * p)},${Math.round(255 - 185 * p)},${Math.round(255 - 205 * p)})`; x.fillRect(0, 0, w, h * 1.25);
    x.globalCompositeOperation = 'source-atop';
    x.fillStyle = `rgba(52,34,18,${(0.55 * ease(p * 1.2)).toFixed(3)})`; x.fillRect(0, 0, w, h * 1.25);
    for (let i = 0; i < 70 * p; i++) blob(x, r() * w, top + r() * (h - top), w * (0.015 + r() * 0.05), h * (0.01 + r() * 0.04), r() < 0.65 ? '6,4,2' : '96,66,30', 0.5 + r() * 0.4);
    for (let i = 0; i < 900 * p; i++) { x.fillStyle = r() < 0.55 ? 'rgba(0,0,0,.45)' : 'rgba(140,100,54,.3)'; x.fillRect(r() * w, top + r() * (h - top), 1 + r() * 2.5, 0.8 + r()); }
    // 皺（布が丸まった塊）
    for (let i = 0; i < 26 * p; i++) { const sx = r() * w, sy = top + r() * (h - top); x.strokeStyle = r() < 0.5 ? 'rgba(0,0,0,.45)' : 'rgba(150,110,60,.25)'; x.lineWidth = 1 + r() * 2; x.beginPath(); x.moveTo(sx, sy); x.quadraticCurveTo(sx + (r() - 0.5) * w * 0.2, sy + (r() - 0.5) * h * 0.1, sx + (r() - 0.5) * w * 0.3, sy + (r() - 0.5) * h * 0.2); x.stroke(); }
    // 穴
    const holes = []; for (let i = 0; i < Math.round(16 * p); i++) { const hx = w * (0.15 + r() * 0.7), hy = top + (h - top) * (0.1 + r() * 0.8), hr = Math.min(w, h) * (0.02 + r() * 0.08) * (0.4 + p), pts = []; for (let k = 0; k < 18; k++) { const a = k / 18 * TAU, q = hr * (0.4 + r() * 0.85); pts.push([hx + Math.cos(a) * q, hy + Math.sin(a) * q * 0.8]); } holes.push([hx, hy, hr, pts]); }
    // 穴のまわりの焦げ・ほつれ
    for (const [hx, hy, hr] of holes) blob(x, hx, hy, hr * 1.9, hr * 1.6, '6,4,2', 0.85);
    x.globalCompositeOperation = 'destination-out'; x.fillStyle = '#000';
    for (const [, , , pts] of holes) { x.beginPath(); pts.forEach((q, k) => (k ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1]))); x.closePath(); x.fill(); }
    // 穴のふちから飛び出た糸くず
    x.globalCompositeOperation = 'source-over'; x.lineCap = 'round';
    for (const [hx, hy, hr, pts] of holes) for (let k = 0; k < pts.length; k++) { if (r() < 0.35) continue; const [qx, qy] = pts[k], dx = hx - qx, dy = hy - qy, dl = Math.hypot(dx, dy) || 1, ln = hr * (0.2 + r() * 0.45);
      x.strokeStyle = r() < 0.5 ? 'rgba(120,86,46,.8)' : 'rgba(30,20,10,.9)'; x.lineWidth = 0.6 + r() * 0.7; x.beginPath(); x.moveTo(qx, qy); x.lineTo(qx + dx / dl * ln + (r() - 0.5) * 3, qy + dy / dl * ln + (r() - 0.5) * 3); x.stroke(); }
    x.restore();
    // ほつれて垂れた糸
    x.lineCap = 'round';
    for (let i = 0; i < 40 * p; i++) { const sx = w * (sq + r() * (1 - 2 * sq)), sy = h - r() * h * 0.06, ln = h * (0.04 + r() * 0.18) * p; x.strokeStyle = r() < 0.5 ? 'rgba(40,26,14,.85)' : 'rgba(90,64,34,.7)'; x.lineWidth = 0.6 + r() * 0.8; x.beginPath(); x.moveTo(sx, sy); x.quadraticCurveTo(sx + (r() - 0.5) * 10, sy + ln * 0.5, sx + (r() - 0.5) * 14, sy + ln); x.stroke(); }
    return o;
  }

  // ===================== 人とロボット =====================
  const CLOTH = ['#33405e', '#6e3a2c', '#8a6a34', '#4c5a48', '#5b3d5a', '#3e4e66', '#7a4a3a'];
  const HAIR = ['bun', 'short', 'scarf', 'long', 'short', 'bun', 'scarf'];
  // 後ろ姿の織り手（機のほうを向いて小さな腰かけに座り、両手で光の糸を引いている）。u：高さ/100
  function drawWeaver(c, i, x, feet, h, st) {
    const u = h / 100, k = st.life, sway = st.sway, rest = st.rest, col = CLOTH[i % 7], rim = st.rim;
    if (k <= 0.01) return null;
    c.save(); c.translate(x, feet); c.globalAlpha *= clamp(0.12 + k * 0.88, 0, 1); c.scale(0.55 + 0.45 * k, 1);
    // 腰かけ（低い木の台。衣のすそからのぞく）
    const step = Math.sin(st.ph) * (rest ? 0 : 1);
    let g = c.createLinearGradient(0, -16 * u, 0, 0); g.addColorStop(0, '#5a3c22'); g.addColorStop(0.3, '#3a2616'); g.addColorStop(1, '#120a06'); c.fillStyle = g;
    c.beginPath(); c.moveTo(-15 * u, -15 * u); c.lineTo(15 * u, -15 * u); c.lineTo(13 * u, 0); c.lineTo(-13 * u, 0); c.closePath(); c.fill();
    blob(c, 0, 0, 22 * u, 3.5 * u, '0,0,0', 0.55);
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
    for (const sg of [-1, 1]) { const pull = walk ? 0 : (sg > 0 ? Math.sin(st.ph) : -Math.sin(st.ph)) * 4 * u;
      const sx = sg * 12 * u, sy = -60 * u, ex = sg * 16 * u, ey = walk ? -44 * u : -74 * u + pull * 0.5, hx = sg * (walk ? 13 : 8) * u, hy = walk ? -32 * u : -92 * u + pull;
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

  // ===================== 場面 =====================
  const THIN = [1, 0.74, 0.5, 0.28, 0];
  const HELP = EN ? Array.from('someone help me') : Array.from('だれかたすけて');
  const btnAdd = $('add'), btnHuman = $('human');
  function setButtons() {
    const robot = S.mode === 'robot' || S.mode === 'robotIn';
    const had = D.activeElement;
    if (btnAdd) { btnAdd.hidden = robot; btnAdd.setAttribute('aria-disabled', S.mode === 'human' ? 'false' : 'true'); }
    if (btnHuman) { btnHuman.hidden = !robot; btnHuman.setAttribute('aria-disabled', S.mode === 'robot' ? 'false' : 'true'); }
    // 押していたボタンが消えたら、入れかわったボタンへ（キーボードの位置を失わないように）
    if (had && had === btnAdd && robot && btnHuman) btnHuman.focus();
    else if (had && had === btnHuman && !robot && btnAdd) btnAdd.focus();
  }
  const SC = {
    hello: ['光を織る部屋。足もとの織り手たちが、光の糸で布を織っています。', 'A room that weaves light. Weavers at the foot of the loom work it with threads of light.'],
    init(S) {
      S.mode = 'human'; S.round = 1; S.thin = 0; S.life = 1; S.spd = 1; S.shut = 0; S.ship = 0; S.rowN = 0; S.hue = 222; S.rest = 0; S.mt = 0; S.motes = []; S.ruin = 0; S.rag = null; S.ragStep = -1; S.robots = []; S.ph = 0; S.restK = 0; S.shutFall = 0;
      layout(); makeBg(); makeCloth(); setButtons();
    },
    resize(S) { if (!S.cloth) return; layout(); makeBg(); const keep = S.rowN; makeCloth(); S.rowN = keep; if (S.mode === 'ruin') { S.ragSrc = S.cloth; S.ragStep = -1; } },
    tap(S, U, x, y) {
      if (S.mode !== 'human' && S.mode !== 'robot') return;
      S.hue = (x / S.W) * 360; emit('tap');
      if (S.rest) { S.rest = 0; }
    },
    act(S) {
      if (S.mode !== 'human') return; // 文字・ロボット・崩れたあとは、何も動かない
      S.rest = 0; S.thin = Math.min(4, S.thin + 1); emit('bad');
      if (S.thin >= 4) {
        if (S.round === 1) { S.mode = 'text'; S.mt = 0; say('四回目。織り手のいた場所に、人のかわりに「だれかたすけて」の文字が浮かんだ。', 'The fourth time. Where the weavers were, instead of people, the words “someone help me” appeared.', 7000); }
        else { S.mode = 'ruin'; S.mt = 0; S.ragSrc = mk(S.L.fw, S.L.fh); S.ragSrc.x.drawImage(S.cloth.c, 0, 0, S.L.fw, S.L.fh); say('織り手は消えた。もう、誰も来ない。', 'The weavers are gone. No one comes anymore.', 7000); }
        setButtons();
      }
    },
    human(S) {
      if (S.mode !== 'robot') return;
      S.mode = 'robotOut'; S.mt = 0; emit('heal'); setButtons();
      say('ロボットは去り、織り手たちが戻ってきた。', 'The robots left, and the weavers came back.', 6000);
    },
    update(S, U, dt) {
      const Lr = S.L; S.mt += dt; S.ph += dt * (S.rest ? 0 : 1);
      // 休み：しばらく何もしないと、機が止まり、織り手は手を下ろして布を見あげる（薄さも少しずつ戻る）
      if (S.mode === 'human' && !S.rest && S.idle > 20) { S.rest = 1; emit('heal'); say('機が止まった。織り手たちは手を下ろし、出荷されなかった最後の一枚を見あげている。', 'The loom stopped. The weavers lower their hands and look up at the last piece, the one never shipped.'); }
      if (S.rest && S.mode === 'human') { S.restK = Math.min(1, S.restK + dt * 0.5); S.thin = 0; } else S.restK = Math.max(0, S.restK - dt * 1.5);
      // 織り手の濃さ
      let target = THIN[Math.min(4, S.thin)];
      if (S.mode === 'robot' || S.mode === 'robotIn' || S.mode === 'ruin') target = 0;
      if (S.mode === 'text') target = 0;
      if (S.mode === 'robotOut') target = clamp((S.mt - 1.2) / 2, 0, 1);
      S.life += (target - S.life) * Math.min(1, dt * (S.mode === 'text' || S.mode === 'ruin' ? 1.2 : 2.2));
      // 速さ
      let spd = S.mode === 'robot' ? 5.5 : S.mode === 'ruin' ? Math.max(0, 1 - S.mt / 3) * 4 : S.mode === 'text' || S.mode === 'robotIn' ? 0.6 : 1 + S.thin * 1.25;
      if (S.rest) spd = 0;
      S.spd += (spd - S.spd) * Math.min(1, dt * 2);
      // 杼が走り、一段ずつ織れる
      if (S.mode !== 'ruin' || S.mt < 3) {
        S.shut += dt * S.spd * 1.1;
        if (S.shut >= 1) { S.shut -= 1; addRow(S.hue + (Math.random() - 0.5) * 10, S.mode === 'robot' ? 'robot' : 'human'); S.hue += (Math.random() - 0.5) * 4; emit('tick'); if (S.rowN % ROWS === 0) S.ship++; }
      }
      // 場面の移りかわり
      if (S.mode === 'text' && S.mt > 8.5) {
        S.mode = 'robotIn'; S.mt = 0; S.robots = Lr.xs.map((x, i) => ({ x: S.W + Lr.sp * 0.6 + (6 - i) * 0 + i * Lr.sp * 0.55, tx: x, wph: R(0, 6), ph: i * 0.0 })); emit('thud');
        say('横から、ロボットたちがやってきて並び、人のかわりに織りはじめた。', 'From the side, robots came and lined up, and began to weave in place of the people.', 7000);
        setButtons();
      }
      if (S.mode === 'robotIn') { let done = true; for (const r of S.robots) { r.x = Math.max(r.tx, r.x - dt * S.W * 0.24); r.wph += dt * 7; if (r.x > r.tx + 0.5) done = false; } if (done && S.mt > 2) { S.mode = 'robot'; S.mt = 0; setButtons(); } }
      if (S.mode === 'robot') for (const r of S.robots) r.ph += dt * 6;
      if (S.mode === 'robotOut') { for (const r of S.robots) { r.x += dt * S.W * (0.08 + S.mt * 0.06); r.wph += dt * 7; } if (S.mt > 4) { S.robots = []; S.mode = 'human'; S.round = 2; S.thin = 0; S.life = 1; S.spd = 1; S.idle = 0; S.rest = 0; S.hue = 222; makeCloth(); setButtons(); } }
      if (S.mode === 'ruin') { S.ruin = clamp((S.mt - 1.5) / 7, 0, 1); const st = Math.floor(S.ruin * 10); if (st !== S.ragStep) { S.ragStep = st; S.rag = makeRag(st / 10); if (st === 3 || st === 8) emit('crash'); } S.shutFall = Math.min(1, S.shutFall + dt * 0.8 * (S.mt > 2.5 ? 1 : 0)); }
      // 光の粒：織り手の手から、糸を伝って布へ
      const flow = S.mode === 'human' && !S.rest ? S.life * (0.4 + S.thin * 0.5) : S.mode === 'robot' ? 1.2 : 0;
      if (Math.random() < dt * 14 * flow && S.motes.length < 90) { const i = Math.floor(Math.random() * 7); S.motes.push({ i, t: 0, d: R(1.6, 2.6), cold: S.mode === 'robot', off: R(-1, 1) }); }
      for (const m of S.motes) m.t += dt * (0.6 + S.spd * 0.15);
      S.motes = S.motes.filter((m) => m.t < m.d);
    },
    draw(c, S) {
      const { W, H } = S, Lr = S.L, ru = S.mode === 'ruin' ? S.ruin : 0;
      c.drawImage(S.bg.c, 0, 0, W, H);
      const hue = S.mode === 'robot' ? 205 : S.hue, warm = S.mode === 'robot' ? 0 : 1;
      const lightK = (1 - ru * 0.75) * (S.rest ? 0.75 : 1);
      // 布の光が部屋に落ちる
      let g = c.createRadialGradient(Lr.fx + Lr.fw / 2, Lr.fy + Lr.fh * 0.6, Lr.fw * 0.1, Lr.fx + Lr.fw / 2, Lr.fy + Lr.fh * 0.6, Math.max(W, H) * 0.7);
      g.addColorStop(0, hsla(hue, warm ? 70 : 20, 55, 0.22 * lightK)); g.addColorStop(1, hsla(hue, 50, 30, 0)); c.fillStyle = g; c.fillRect(0, 0, W, H);
      // 出荷の札（窓の横）
      c.save(); c.font = `${Math.max(12, S.M * 0.02)}px ${FONT}`; c.textAlign = 'left'; c.fillStyle = 'rgba(230,220,200,.55)';
      const [wx, wy, ww, wh] = Lr.win; const tx = Lr.port ? wx + 4 : wx + ww + W * 0.02, ty = Lr.port ? wy + wh + S.M * 0.035 : wy + wh * 0.55;
      if (!Lr.port) c.fillText(L(`出荷 ${S.ship} 反`, `${S.ship} bolts shipped`), tx, ty); else { c.textAlign = 'center'; c.fillText(L(`出荷 ${S.ship} 反`, `${S.ship} bolts shipped`), W / 2, Lr.feet + S.M * 0.07); }
      c.restore();
      // 機の柱と梁
      const px0 = Lr.fx - Lr.fw * 0.09, px1 = Lr.fx + Lr.fw * 1.09, pw = Math.max(6, Lr.fw * 0.035);
      for (const xx of [px0, px1]) { limb(c, xx, Lr.fy - H * 0.03, xx, Lr.feet - H * 0.02, pw / 2, pw / 2, '#3a2618', hsla(hue, 60, 70, 0.6 * lightK)); }
      limb(c, px0 - pw, Lr.fy, px1 + pw, Lr.fy, pw * 0.55, pw * 0.55, '#4a3220', hsla(hue, 60, 75, 0.7 * lightK));
      // 布（上は窓の向こうへ出ていく）
      if (!ru) {
        c.drawImage(S.cloth.c, Lr.fx, Lr.fy, Lr.fw, Lr.fh);
        // 窓へ上がっていく布
        c.save(); c.beginPath(); c.rect(wx, wy, ww, wh); c.clip();
        const up = Lr.fy - wy; c.globalAlpha = 0.85; c.drawImage(S.cloth.c, 0, 0, S.cloth.c.width, S.cloth.c.height * (up / Lr.fh) , Lr.fx + Lr.fw * 0.03, wy, Lr.fw * 0.94, up);
        g = c.createLinearGradient(0, wy, 0, Lr.fy); g.addColorStop(0, 'rgba(11,20,48,1)'); g.addColorStop(1, 'rgba(11,20,48,0)'); c.globalAlpha = 1; c.fillStyle = g; c.fillRect(wx, wy, ww, up);
        c.restore();
        // 布の光（ふちのにじみ）
        g = c.createLinearGradient(Lr.fx, 0, Lr.fx + Lr.fw, 0); g.addColorStop(0, 'rgba(0,0,0,.35)'); g.addColorStop(0.08, 'rgba(0,0,0,0)'); g.addColorStop(0.92, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.35)'); c.fillStyle = g; c.fillRect(Lr.fx, Lr.fy, Lr.fw, Lr.fh);
        c.save(); c.globalCompositeOperation = 'lighter'; blob(c, Lr.fx + Lr.fw / 2, Lr.fy + Lr.fh * 0.7, Lr.fw * 0.6, Lr.fh * 0.5, warm ? '255,200,150' : '150,190,230', 0.12 * lightK); c.restore();
      } else {
        // 腐っていく布（茶色と黒、穴、ほつれ）
        if (ru < 0.35) { c.save(); c.globalAlpha = 1 - ru / 0.35; c.drawImage(S.ragSrc.c, Lr.fx, Lr.fy, Lr.fw, Lr.fh); c.restore(); }
        if (S.rag) {
          blob(c, Lr.fx + Lr.fw / 2, Lr.fy + Lr.fh * 0.55, Lr.fw * 0.5, Lr.fh * 0.5, '176,124,72', 0.85 * ru);
          // 梁から、ゆるんだ糸で吊られている
          c.save(); c.lineCap = 'round';
          for (let k = 0; k < 11; k++) { const t = (k + 0.5) / 11, x0 = Lr.fx + Lr.fw * (0.04 + 0.92 * t), x1 = Lr.fx + Lr.fw * lerp(S.ragSq + 0.03, 1 - S.ragSq - 0.03, t), y1 = Lr.fy + S.ragTop + 4;
            c.strokeStyle = k % 3 ? 'rgba(70,48,28,.75)' : 'rgba(30,20,12,.85)'; c.lineWidth = k % 4 ? 0.9 : 1.6; c.beginPath(); c.moveTo(x0, Lr.fy); c.quadraticCurveTo((x0 + x1) / 2 + (hsh(k, 9) - 0.5) * 12, (Lr.fy + y1) / 2 + S.ragTop * 0.3, x1, y1); c.stroke(); }
          c.restore();
          c.save(); c.globalAlpha = Math.min(1, 0.4 + ru * 2); c.drawImage(S.rag.c, Lr.fx, Lr.fy, Lr.fw, Lr.fh * 1.25); c.restore();
        }
      }
      // 経糸：布の下から綜絖を通って奥の巻き棒へ
      const nW = Lr.port ? 46 : 64, shed = S.mode === 'ruin' ? 0 : Math.sin(S.shut * Math.PI) * Lr.fh * 0.03, sag = ru;
      c.lineWidth = 0.7;
      for (let i = 0; i < nW; i++) { const t = (i + 0.5) / nW, xa = Lr.fx + t * Lr.fw, xb = Lr.fx + Lr.fw * (0.08 + t * 0.84), up = i % 2 ? shed : -shed, yh = Lr.hed + up;
        c.strokeStyle = ru ? `rgba(${120 - 60 * ru | 0},${100 - 60 * ru | 0},${80 - 50 * ru | 0},.45)` : hsla(hue + (t - 0.5) * 30, warm ? 60 : 15, 75, 0.38 * lightK);
        c.beginPath(); c.moveTo(xa, Lr.fell); c.quadraticCurveTo((xa + xb) / 2, yh + sag * Lr.fh * 0.12, xb, yh); c.lineTo(xb, Lr.back); c.stroke(); }
      // 綜絖の枠（二枚が交互に上下）
      for (const k of [-1, 1]) { const yy = Lr.hed + (S.mode === 'ruin' ? 0 : k * shed) + k * 4; limb(c, Lr.fx - Lr.fw * 0.02, yy, Lr.fx + Lr.fw * 1.02, yy, 2.2, 2.2, '#4a3422', hsla(hue, 50, 70, 0.5 * lightK)); }
      // 奥の巻き棒
      limb(c, Lr.fx - Lr.fw * 0.04, Lr.back, Lr.fx + Lr.fw * 1.04, Lr.back, pw * 0.5, pw * 0.5, '#3a2618', hsla(hue, 60, 70, 0.4 * lightK));
      // 筬（おさ）と杼（ひ）
      const beat = S.mode === 'ruin' ? 0 : Math.pow(Math.max(0, Math.sin(S.shut * TAU)), 6);
      const ry = Lr.fell + Lr.fh * 0.05 - beat * Lr.fh * 0.04;
      limb(c, Lr.fx - Lr.fw * 0.03, ry, Lr.fx + Lr.fw * 1.03, ry, 2.6, 2.6, '#5a3c22', hsla(hue, 60, 78, 0.6 * lightK));
      const sxp = Lr.fx + (0.5 - 0.5 * Math.cos(S.shut * Math.PI)) * Lr.fw * (S.rowN % 2 ? 1 : -1) + (S.rowN % 2 ? 0 : Lr.fw);
      let shx = clamp(sxp, Lr.fx - 10, Lr.fx + Lr.fw + 10), shy = Lr.fell + Lr.fh * 0.02;
      if (S.mode === 'ruin') { shy = lerp(shy, Lr.feet - 4, ease(S.shutFall)); }
      if (!ru || S.mt < 3) { c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = hsla(hue, warm ? 85 : 20, 75, 0.7 * lightK); c.lineWidth = 1.2; c.beginPath(); c.moveTo(S.rowN % 2 ? Lr.fx : Lr.fx + Lr.fw, Lr.fell); c.lineTo(shx, shy); c.stroke(); c.restore(); }
      const sl = Math.max(18, Lr.fw * 0.07);
      g = c.createLinearGradient(0, shy - 4, 0, shy + 4); g.addColorStop(0, '#c89a60'); g.addColorStop(0.5, '#7a5230'); g.addColorStop(1, '#2a180c'); c.fillStyle = g; c.beginPath(); c.moveTo(shx - sl / 2, shy); c.quadraticCurveTo(shx, shy - 5, shx + sl / 2, shy); c.quadraticCurveTo(shx, shy + 5, shx - sl / 2, shy); c.fill();
      if (!ru) blob(c, shx, shy, sl * 0.4, 5, warm ? '255,220,170' : '180,220,255', 0.6 * lightK);
      // 光の糸と、伝っていく光の粒
      const hands = [];
      Lr.xs.forEach((x, i) => {
        const st = { life: S.life, sway: Math.sin(S.ph * (1 + S.thin * 0.7) * 2.2 + i) * (S.rest ? 0 : 1), rest: S.rest && S.restK > 0.3, ph: S.ph * (2 + S.thin * 1.6) * 2 + i * 0.7, rim: hsla(hue, 70, 78, 0.75 * lightK) };
        const hs = drawWeaver(c, i, x, Lr.feet, Lr.wh, st); hands[i] = hs;
      });
      for (const r of S.robots) { const i = S.robots.indexOf(r); const hs = drawRobot(c, i, r.x, Lr.feet, Lr.wh, { walk: S.mode === 'robot' ? 0 : 1, wph: r.wph, ph: r.ph, a: 1 }); if (S.mode === 'robot') hands[i] = hs; }
      c.save(); c.globalCompositeOperation = 'lighter';
      hands.forEach((hs, i) => { if (!hs || (S.rest && S.mode === 'human')) return; const a = S.mode === 'robot' ? 0.5 : 0.45 * S.life; if (a < 0.02) return;
        for (const [hx, hy] of hs) { const tx = Lr.fx + Lr.fw * (0.1 + 0.8 * i / 6), ty = Lr.back; c.strokeStyle = S.mode === 'robot' ? `rgba(150,210,255,${a.toFixed(3)})` : hsla(hue + 20, 80, 75, a); c.lineWidth = 0.8; c.beginPath(); c.moveTo(hx, hy); c.quadraticCurveTo((hx + tx) / 2, (hy + ty) / 2 + 10, tx, ty); c.stroke(); } });
      for (const m of S.motes) { const hs = hands[m.i]; if (!hs) continue; const [hx, hy] = hs[m.off > 0 ? 1 : 0], k = m.t / m.d;
        let mx, my; if (k < 0.5) { const q = k / 0.5, tx = Lr.fx + Lr.fw * (0.1 + 0.8 * m.i / 6); mx = lerp(hx, tx, q); my = lerp(hy, Lr.back, q) + Math.sin(q * Math.PI) * 10; } else { const q = (k - 0.5) / 0.5, tx = Lr.fx + Lr.fw * (0.1 + 0.8 * m.i / 6); mx = lerp(tx, Lr.fx + Lr.fw * (0.5 + m.off * 0.3), q); my = lerp(Lr.back, Lr.fell, q); }
        blob(c, mx, my, 5, 5, m.cold ? '160,215,255' : '255,215,160', 0.55 * Math.sin(k * Math.PI)); }
      c.restore();
      // 「だれかたすけて」（織り手のいた場所に、人のかわりに）
      if (S.mode === 'text') {
        const a = clamp((S.mt - 0.6) / 1.4, 0, 1) * (1 - clamp((S.mt - 6.6) / 1.8, 0, 1));
        if (a > 0.01) {
          const fsz = Math.min(Lr.wh * 0.42, (Lr.xs[6] - Lr.xs[0]) / Math.max(1, HELP.length - 1) * (EN ? 1.3 : 0.9));
          c.save(); c.font = `${fsz}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
          HELP.forEach((ch, j) => { const x = HELP.length === 7 ? Lr.xs[j] : lerp(Lr.xs[0], Lr.xs[6], j / (HELP.length - 1)), y = Lr.feet - Lr.wh * 0.45 + Math.sin(S.T * 3 + j) * 1.5; const aa = a * clamp((S.mt - 0.6 - j * 0.12) / 0.8, 0, 1);
            blob(c, x, y, fsz * 0.9, fsz * 0.9, '255,230,200', 0.12 * aa);
            c.globalAlpha = aa; c.fillStyle = 'rgba(255,240,225,.92)'; c.fillText(ch, x + Math.sin(S.T * 13 + j * 3) * 0.6, y); });
          c.restore();
        }
      }
      // 休み：窓の外の星がよく見える
      if (S.rest && S.mode === 'human') { c.save(); c.globalAlpha = S.restK * 0.5; g = c.createRadialGradient(W / 2, H * 0.1, 0, W / 2, H * 0.1, W * 0.6); g.addColorStop(0, 'rgba(255,240,210,.15)'); g.addColorStop(1, 'rgba(255,240,210,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H); c.restore(); }
      // 崩れたあと：部屋の明かりも落ちる
      if (ru) { c.fillStyle = `rgba(6,4,4,${(0.22 * ru).toFixed(3)})`; c.fillRect(0, 0, W, H); }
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
  // 崩れたあとは、展示の中のボタンは何も動かない（「最初から」「← 吉岡美術館」「English」「操作を表示」と音のボタンだけ使える）
  const LOCK = ['pause', 'add', 'human', 'speed', 'textBtn', 'immerse'];
  let locked = false;
  function setLock(v) {
    locked = v;
    for (const id of LOCK) { const b = $(id); if (!b) continue; if (v) b.setAttribute('aria-disabled', 'true'); else if (id !== 'add' && id !== 'human') b.setAttribute('aria-disabled', 'false'); }
    const q = $('quality'); if (q) q.disabled = v;
    if (v) { const ts = $('text'), tb = $('textBtn'); if (ts) ts.classList.remove('on'); if (tb) tb.setAttribute('aria-expanded', 'false'); }
    if (!v) setButtons();
  }
  D.addEventListener('click', (e) => { if (!locked) return; const t = e.target && e.target.closest ? e.target.closest('button') : null; if (t && LOCK.indexOf(t.id) >= 0) { e.stopPropagation(); e.preventDefault(); } }, true);
  if (btnAdd) btnAdd.addEventListener('click', () => {
    if (locked) return;
    S.idle = 0; SC.act(S, U); dirty = true;
    if (S.mode === 'ruin') {
      setLock(true);
      // 止めていたときは、崩れきった絵まで進めてから見せる（止めるボタンはもう効かないので）
      if (paused) { for (let i = 0; i < 260; i++) SC.update(S, U, 0.05); render(); }
    }
  });
  if (btnHuman) btnHuman.addEventListener('click', () => { S.idle = 0; SC.human(S, U); dirty = true; });
  const speedBtn = $('speed');
  if (speedBtn) speedBtn.addEventListener('click', () => { const SP = [1, 1.25, 1.5, 2]; speed = SP[(SP.indexOf(speed) + 1) % SP.length]; speedBtn.textContent = speed === 1 ? L('速さ：ふつう', 'Speed: normal') : L(`速さ：×${speed}`, `Speed: ×${speed}`); speedBtn.setAttribute('aria-pressed', String(speed !== 1)); });
  const restart = $('restart'); if (restart) restart.addEventListener('click', () => { setLock(false); S.T = 0; S.idle = 0; SC.init(S, U); emit('loop'); dirty = true; });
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
