// 吉岡美術館 毒の棟 P-02 時間のない森
// オーロラの光が差しこむ、色とりどりの深い森。一周（約70秒）のあいだに、花が咲き、大きな蛇が這ってきて花を食べ、
// 最後にこちらへ顔を向けて口を開け、牙からよだれを垂らして、画面ごと飲みこむ。そしてまた最初から。
// ・2周目：森の奥を、だれかが遠ざかっていく（花には重ならない）
// ・3周目：その人が花をかき分けて、おびえた顔でこちらへ走ってきて、口の形だけで「にげて」と言い、蛇に食べられる
//   そのあと、偶数の周でこれをくり返す（奇数の周は、奥を遠ざかっていく）
// 2D の canvas だけで描く。外部の読み込み・保存・通信はない。HTML 文字列の差し込みは使わない。点滅はしない。血の描写はない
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
  const emit = (t, v) => { try { G.dispatchEvent(new CustomEvent('mu-forest', { detail: { t, v: v || 0 } })); } catch (e) { } };
  function rng(seed) { let s = (seed * 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

  let W = 1, H = 1, dpr = 1, quality = 'auto', M = 100, GY = 0;
  let T = 0, last = 0, paused = true, speed = 1, dirty = true;
  // 一周の時間割（秒）
  const P_FLOWER = 32, P_SNAKE = 52, P_BLACK = 68;
  let lt = 0, loop = 1, shake = 0;
  const FL = [], SPORES = [], PETALS = [], DRIPS = [];
  let snake = null, person = null, eyesInDark = null, branch = { t: -99, drop: -1 }, pointer = null, mouthing = null;

  // =====================================================================
  // 背景（木の幹と地面は一度だけ描く。空とオーロラは毎回）
  // =====================================================================
  let BG = null;
  const AUR = [[80, 255, 170], [60, 220, 255], [255, 80, 200], [170, 100, 255], [120, 255, 90]];
  function buildBG() {
    if (!BG) BG = D.createElement('canvas');
    BG.width = cv.width; BG.height = cv.height;
    const c = BG.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
    const r = rng(4);
    // 地面（苔と落ち葉）
    let g = c.createLinearGradient(0, GY - H * 0.04, 0, H); g.addColorStop(0, '#0d1a22'); g.addColorStop(0.3, '#0a1416'); g.addColorStop(1, '#040707');
    c.fillStyle = g; c.beginPath(); c.moveTo(0, GY); for (let x = 0; x <= W; x += W / 20) c.lineTo(x, GY + Math.sin(x / W * 7) * H * 0.008); c.lineTo(W, H); c.lineTo(0, H); c.closePath(); c.fill();
    for (let i = 0; i < 400; i++) { const z = r(), y = GY + (H - GY) * z, x = r() * W, s = (0.3 + z) * M * 0.03; const col = AUR[(r() * AUR.length) | 0]; c.fillStyle = `rgba(${col[0] * 0.25 | 0},${col[1] * 0.25 | 0},${col[2] * 0.25 | 0},${(0.15 + r() * 0.2).toFixed(3)})`; c.beginPath(); c.ellipse(x, y, s * (1 + r()), s * 0.4, r() * 3, 0, TAU); c.fill(); }
    // 幹：奥ほど細く、オーロラの色が縁を撫でる
    for (let layer = 0; layer < 3; layer++) {
      const n = [12, 8, 5][layer], dark = [0.5, 0.75, 0.95][layer];
      for (let i = 0; i < n; i++) {
        const x = (i + r() * 0.8) / n * W * 1.1 - W * 0.05, w = M * (0.012 + r() * 0.02) * (1 + layer * 1.0), base = GY + H * (0.01 + layer * 0.05) + r() * H * 0.03;
        const col = AUR[(r() * AUR.length) | 0], side = r() < 0.5 ? -1 : 1;
        const tg = c.createLinearGradient(x - w, 0, x + w, 0);
        const rim = `rgba(${col[0]},${col[1]},${col[2]},${(0.32 - layer * 0.07).toFixed(3)})`, body = `rgba(${4 + layer * 2},${8 + layer * 2},${12 + layer * 2},${dark})`;
        if (side < 0) { tg.addColorStop(0, rim); tg.addColorStop(0.18, body); tg.addColorStop(1, body); } else { tg.addColorStop(0, body); tg.addColorStop(0.82, body); tg.addColorStop(1, rim); }
        c.fillStyle = tg; c.beginPath(); c.moveTo(x - w * 0.8, -10); c.bezierCurveTo(x - w * 0.6, base * 0.4, x - w * 1.1, base * 0.8, x - w * 1.8, base); c.lineTo(x + w * 1.8, base); c.bezierCurveTo(x + w * 1.1, base * 0.8, x + w * 0.6, base * 0.4, x + w * 0.8, -10); c.closePath(); c.fill();
        if (layer === 2) { c.strokeStyle = `rgba(${col[0]},${col[1]},${col[2]},.12)`; c.lineWidth = 1; for (let k = 0; k < 5; k++) { const xx = x + (r() - 0.5) * w; c.beginPath(); c.moveTo(xx, r() * base * 0.5); c.lineTo(xx + (r() - 0.5) * 6, base * (0.6 + r() * 0.4)); c.stroke(); } }
      }
    }
    // 垂れる蔓
    for (let i = 0; i < 22; i++) { const x = r() * W, len = H * (0.1 + r() * 0.3); c.strokeStyle = 'rgba(6,14,14,.9)'; c.lineWidth = 1 + r() * 2.5; c.beginPath(); c.moveTo(x, -5); c.quadraticCurveTo(x + (r() - 0.5) * 40, len * 0.5, x + (r() - 0.5) * 20, len); c.stroke(); }
    // 右上の太い枝
    c.fillStyle = '#030607'; c.beginPath(); c.moveTo(W + 10, H * 0.06); c.quadraticCurveTo(W * 0.82, H * 0.1, W * 0.66, H * 0.15); c.lineTo(W * 0.66, H * 0.18); c.quadraticCurveTo(W * 0.82, H * 0.15, W + 10, H * 0.14); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(120,255,180,.25)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(W + 10, H * 0.06); c.quadraticCurveTo(W * 0.82, H * 0.1, W * 0.66, H * 0.15); c.stroke();
    branch.x = W * 0.72; branch.y = H * 0.17;
    // 端を暗く
    g = c.createRadialGradient(W / 2, H * 0.55, Math.min(W, H) * 0.25, W / 2, H * 0.55, Math.hypot(W, H) * 0.7); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.55)');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
  }
  function drawSky(c) {
    let g = c.createLinearGradient(0, 0, 0, GY); g.addColorStop(0, '#040818'); g.addColorStop(0.6, '#0b1d36'); g.addColorStop(1, '#12283a');
    c.fillStyle = g; c.fillRect(0, 0, W, GY + 4);
    c.save(); c.globalCompositeOperation = 'lighter';
    // オーロラの幕（色が流れ、ゆっくり波打つ）
    for (let k = 0; k < 5; k++) {
      const col = AUR[k], y0 = H * (0.02 + k * 0.05), hgt = H * (0.25 + 0.08 * Math.sin(T * 0.13 + k));
      for (let x = 0; x < W; x += 6) {
        const u = x / W, wv = Math.sin(u * (5 + k) + T * (0.15 + k * 0.04) + k * 1.3) * 0.5 + Math.sin(u * 13 - T * 0.2 + k) * 0.25, a = Math.max(0, 0.24 * (0.4 + 0.6 * Math.sin(u * 3.1 + T * 0.1 + k * 2)) * (0.6 + 0.4 * wv));
        if (a < 0.004) continue;
        const yy = y0 + wv * H * 0.05;
        const gg = c.createLinearGradient(0, yy, 0, yy + hgt); gg.addColorStop(0, `rgba(${col[0]},${col[1]},${col[2]},0)`); gg.addColorStop(0.25, `rgba(${col[0]},${col[1]},${col[2]},${a.toFixed(3)})`); gg.addColorStop(1, `rgba(${col[0]},${col[1]},${col[2]},0)`);
        c.fillStyle = gg; c.fillRect(x, yy, 7, hgt);
      }
    }
    // 森の奥の光の筋
    for (let i = 0; i < 4; i++) { const x = W * (0.2 + i * 0.2) + Math.sin(T * 0.1 + i) * W * 0.03, col = AUR[(i + 1) % AUR.length], a = 0.05 + 0.03 * Math.sin(T * 0.3 + i); const gg = c.createLinearGradient(x, 0, x + W * 0.05, GY); gg.addColorStop(0, `rgba(${col[0]},${col[1]},${col[2]},${a.toFixed(3)})`); gg.addColorStop(1, `rgba(${col[0]},${col[1]},${col[2]},0)`); c.fillStyle = gg; c.beginPath(); c.moveTo(x - W * 0.02, 0); c.lineTo(x + W * 0.02, 0); c.lineTo(x + W * 0.09, GY + H * 0.1); c.lineTo(x + W * 0.01, GY + H * 0.1); c.closePath(); c.fill(); }
    c.restore();
  }
  function drawMist(c) {
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 4; i++) {
      const col = AUR[(i + 2) % AUR.length], mx = ((T * (8 + i * 4) + i * W * 0.37) % (W * 1.6)) - W * 0.3, my = GY + H * (0.02 + i * 0.08), mr = W * (0.35 + i * 0.08);
      c.save(); c.translate(mx, my); c.scale(1, 0.16); const g = c.createRadialGradient(0, 0, 0, 0, 0, mr); g.addColorStop(0, `rgba(${col[0]},${col[1]},${col[2]},0.07)`); g.addColorStop(1, `rgba(${col[0]},${col[1]},${col[2]},0)`); c.fillStyle = g; c.fillRect(-mr, -mr, mr * 2, mr * 2); c.restore();
    }
    for (const p of SPORES) { const a = 0.35 + 0.3 * Math.sin(T * p.sp + p.ph), g = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 4); g.addColorStop(0, `rgba(${p.c[0]},${p.c[1]},${p.c[2]},${a.toFixed(3)})`); g.addColorStop(1, `rgba(${p.c[0]},${p.c[1]},${p.c[2]},0)`); c.fillStyle = g; c.fillRect(p.x - p.r * 4, p.y - p.r * 4, p.r * 8, p.r * 8); }
    if (eyesInDark) { const e = T - eyesInDark.t0, a = Math.sin(clamp(e / 4, 0, 1) * Math.PI) * 0.9; for (const sd of [-1, 1]) { const x = eyesInDark.x + sd * M * 0.012, y = eyesInDark.y, g = c.createRadialGradient(x, y, 0, x, y, M * 0.01); g.addColorStop(0, `rgba(230,255,120,${a.toFixed(3)})`); g.addColorStop(1, 'rgba(230,255,120,0)'); c.fillStyle = g; c.fillRect(x - M * 0.01, y - M * 0.01, M * 0.02, M * 0.02); } }
    c.restore();
  }

  // =====================================================================
  // 花（咲き終えた姿を小さな絵にしておく）
  // =====================================================================
  const FCOL = [[230, 30, 50], [255, 90, 30], [255, 200, 40], [255, 110, 180], [160, 70, 230], [50, 120, 255], [245, 245, 250], [40, 220, 200]];
  function flowerSprite(r, col, seed) {
    const s = D.createElement('canvas'), size = Math.ceil(r * 2.4); s.width = s.height = size; const c = s.getContext('2d'), rr = rng(seed); c.translate(size / 2, size / 2);
    const layers = 3 + Math.floor(rr() * 2);
    for (let l = 0; l < layers; l++) {
      const n = 7 + Math.floor(rr() * 6), len = r * (1 - l * 0.22), w = len * (0.42 + rr() * 0.12), off = rr() * TAU;
      for (let i = 0; i < n; i++) {
        c.save(); c.rotate(off + i * TAU / n);
        const g = c.createLinearGradient(0, 0, 0, -len);
        const deep = `rgb(${col[0] * 0.45 | 0},${col[1] * 0.45 | 0},${col[2] * 0.45 | 0})`, mid = `rgb(${col[0]},${col[1]},${col[2]})`, tip = `rgba(${Math.min(255, col[0] + 120)},${Math.min(255, col[1] + 120)},${Math.min(255, col[2] + 120)},0.85)`;
        g.addColorStop(0, deep); g.addColorStop(0.55, mid); g.addColorStop(1, tip);
        c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-w, -len * 0.3, -w * 0.7, -len * 0.92, 0, -len); c.bezierCurveTo(w * 0.7, -len * 0.92, w, -len * 0.3, 0, 0); c.fill();
        c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = 1; c.stroke();
        c.restore();
      }
    }
    const cg = c.createRadialGradient(0, 0, 0, 0, 0, r * 0.25); cg.addColorStop(0, '#fff3a0'); cg.addColorStop(1, `rgb(${col[0] * 0.3 | 0},${col[1] * 0.3 | 0},${col[2] * 0.3 | 0})`);
    c.fillStyle = cg; c.beginPath(); c.arc(0, 0, r * 0.22, 0, TAU); c.fill();
    c.fillStyle = '#ffe57a'; for (let i = 0; i < 14; i++) { const a = rr() * TAU, q = r * (0.08 + rr() * 0.16); c.beginPath(); c.arc(Math.cos(a) * q, Math.sin(a) * q, Math.max(0.8, r * 0.025), 0, TAU); c.fill(); }
    return s;
  }
  function addFlower(x, y, big) {
    if (FL.length > 70) return;
    const z = clamp((y - GY) / (H - GY), 0, 1);
    if (z < 0.3) big = false; // 奥の小道（人が歩く所）に、大きな花をかぶせない
    const r = M * (big ? R(0.13, 0.2) : R(0.035, 0.075)) * (0.55 + 0.6 * z);
    const col = pick(FCOL), f = { x, y, r, col, t0: T, spr: null, rot: R(0, TAU), eaten: -1, sway: 0, push: 0 };
    f.spr = flowerSprite(r, col, Math.floor(R(1, 1e6)));
    FL.push(f); FL.sort((a, b) => a.y - b.y);
    emit('bloom', big ? 1 : 0);
    return f;
  }
  function drawFlowers(c) {
    for (const f of FL) {
      const g = ease((T - f.t0) / 1.0), e = f.eaten >= 0 ? 1 - ease((T - f.eaten) / 0.5) : 1, s = g * e;
      if (s <= 0.01) continue;
      const size = f.spr.width / dpr * 0 + f.r * 2.4 * s;
      c.save(); c.translate(f.x + f.push, f.y); c.rotate(f.rot + f.sway + (1 - g) * 0.8); c.scale(1, 0.72);
      c.drawImage(f.spr, -size / 2, -size / 2, size, size); c.restore();
    }
    for (const p of PETALS) { const a = 1 - p.age / p.life; c.fillStyle = `rgba(${p.col[0]},${p.col[1]},${p.col[2]},${a.toFixed(3)})`; c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.beginPath(); c.ellipse(0, 0, p.r, p.r * 0.4, 0, 0, TAU); c.fill(); c.restore(); }
  }

  // =====================================================================
  // 人（奥を遠ざかる／花をかき分けて走ってくる）
  // =====================================================================
  function drawPerson(c, p) {
    const s = p.s, run = p.mode === 'run', ph = T * (run ? 9 : 3.2), facing = p.mode === 'away' ? -1 : 1;
    c.save(); c.translate(p.x, p.y);
    if (p.fall) { c.rotate(p.fall * 0.9); }
    const rim = 'rgba(120,255,200,.5)', body = '#07090c';
    // 脚
    c.strokeStyle = body; c.lineCap = 'round'; c.lineWidth = s * 0.09;
    const sw = Math.sin(ph) * (run ? 0.55 : 0.3);
    c.beginPath(); c.moveTo(0, -s * 0.45); c.lineTo(Math.sin(sw) * s * 0.3, 0); c.moveTo(0, -s * 0.45); c.lineTo(-Math.sin(sw) * s * 0.3, 0); c.stroke();
    // 胴（外套）
    c.fillStyle = body; c.beginPath(); c.moveTo(-s * 0.13, -s * 0.9); c.lineTo(s * 0.13, -s * 0.9); c.lineTo(s * 0.17, -s * 0.42); c.lineTo(-s * 0.17, -s * 0.42); c.closePath(); c.fill();
    c.strokeStyle = rim; c.lineWidth = Math.max(1, s * 0.012); c.beginPath(); c.moveTo(s * 0.13, -s * 0.9); c.lineTo(s * 0.17, -s * 0.42); c.stroke();
    // 腕（走るときは、前へ伸ばして振る）
    c.strokeStyle = body; c.lineWidth = s * 0.07;
    if (run) { c.beginPath(); c.moveTo(-s * 0.12, -s * 0.84); c.lineTo(-s * 0.32, -s * 0.62 + Math.sin(ph) * s * 0.12); c.moveTo(s * 0.12, -s * 0.84); c.lineTo(s * 0.34, -s * 0.66 - Math.sin(ph) * s * 0.12); c.stroke(); }
    else { c.beginPath(); c.moveTo(-s * 0.12, -s * 0.84); c.lineTo(-s * 0.16 - Math.sin(ph) * s * 0.06, -s * 0.5); c.moveTo(s * 0.12, -s * 0.84); c.lineTo(s * 0.16 + Math.sin(ph) * s * 0.06, -s * 0.5); c.stroke(); }
    // 頭と顔
    const hy = -s * 1.02, hr = s * 0.11;
    if (facing > 0 && s > M * 0.08) {
      c.fillStyle = '#d9d2c6'; c.beginPath(); c.ellipse(0, hy, hr * 0.85, hr, 0, 0, TAU); c.fill();
      c.fillStyle = '#1a1210'; c.beginPath(); c.arc(0, hy - hr * 0.35, hr * 0.95, Math.PI, TAU); c.fill(); // 髪
      // おびえた目
      for (const sd of [-1, 1]) { c.fillStyle = '#fbf8f0'; c.beginPath(); c.ellipse(sd * hr * 0.35, hy, hr * 0.2, hr * 0.24, 0, 0, TAU); c.fill(); c.fillStyle = '#0a0806'; c.beginPath(); c.arc(sd * hr * 0.35, hy, hr * 0.07, 0, TAU); c.fill(); }
      c.strokeStyle = '#2a1a14'; c.lineWidth = Math.max(1, hr * 0.06); for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(sd * hr * 0.15, hy - hr * 0.42); c.lineTo(sd * hr * 0.55, hy - hr * 0.32); c.stroke(); }
      // 口：「に・げ・て」の形
      const m = mouthing ? mouthing.shape : 0.5;
      c.fillStyle = '#2a0a0a'; c.beginPath(); c.ellipse(0, hy + hr * 0.5, hr * (0.22 + 0.15 * (m === 0 ? 1 : 0)), hr * (0.08 + 0.2 * m), 0, 0, TAU); c.fill();
    } else {
      c.fillStyle = body; c.beginPath(); c.arc(0, hy, hr, 0, TAU); c.fill();
    }
    c.strokeStyle = rim; c.lineWidth = Math.max(1, s * 0.01); c.beginPath(); c.arc(0, hy, hr, -0.8, 0.6); c.stroke();
    c.restore();
  }

  // =====================================================================
  // 蛇
  // =====================================================================
  function newSnake() {
    const seg = 70, pts = [], dir = Math.random() < 0.5 ? 1 : -1;
    const sx = dir > 0 ? -M * 0.3 : W + M * 0.3, sy = lerp(GY, H, 0.55);
    for (let i = 0; i < seg; i++) pts.push([sx - dir * i * M * 0.045, sy]);
    return { pts, dir, w: M * 0.15, hx: sx, hy: sy, ang: dir > 0 ? 0 : Math.PI, t0: T, target: null, lick: -1, strike: null, hue: R(0, 360) };
  }
  function drawSnakeBody(c, sn) {
    const P = sn.pts, n = P.length;
    // 胴（太い帯）
    for (let pass = 0; pass < 2; pass++) {
      c.lineCap = 'round'; c.lineJoin = 'round';
      c.strokeStyle = pass ? 'rgba(30,60,50,1)' : 'rgba(0,0,0,.45)'; c.lineWidth = sn.w * (pass ? 1 : 1.12);
      c.beginPath(); P.forEach(([x, y], i) => { const yy = y + (pass ? 0 : sn.w * 0.12); i ? c.lineTo(x, yy) : c.moveTo(x, yy); }); c.stroke();
    }
    // 菱形の鱗と、オーロラ色の光沢
    for (let i = 1; i < n - 1; i += 1) {
      const [x, y] = P[i], [x2, y2] = P[i - 1], a = Math.atan2(y - y2, x - x2), u = i / n, w = sn.w * (1 - u * 0.65) * (i < 4 ? 0.8 + i * 0.05 : 1);
      c.save(); c.translate(x, y); c.rotate(a);
      const hue = (sn.hue + i * 5 + T * 20) % 360;
      c.fillStyle = `hsla(${hue},70%,${i % 2 ? 22 : 16}%,1)`; c.beginPath(); c.moveTo(-w * 0.3, 0); c.lineTo(0, -w * 0.38); c.lineTo(w * 0.3, 0); c.lineTo(0, w * 0.38); c.closePath(); c.fill();
      c.fillStyle = `hsla(${(hue + 40) % 360},90%,60%,.28)`; c.beginPath(); c.ellipse(0, -w * 0.18, w * 0.22, w * 0.07, 0, 0, TAU); c.fill();
      c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.arc(0, w * 0.2, w * 0.08, 0, TAU); c.fill();
      c.restore();
    }
    // 頭
    const [hx, hy] = P[0]; const a = sn.ang, w = sn.w;
    c.save(); c.translate(hx, hy); c.rotate(a);
    c.fillStyle = '#10261e'; c.beginPath(); c.moveTo(-w * 0.4, -w * 0.55); c.quadraticCurveTo(w * 0.9, -w * 0.62, w * 1.15, 0); c.quadraticCurveTo(w * 0.9, w * 0.62, -w * 0.4, w * 0.55); c.closePath(); c.fill();
    c.strokeStyle = `hsla(${(sn.hue + T * 20) % 360},90%,60%,.4)`; c.lineWidth = 1.4; c.stroke();
    for (const sd of [-1, 1]) { c.fillStyle = '#e6ff5a'; c.beginPath(); c.ellipse(w * 0.55, sd * w * 0.3, w * 0.12, w * 0.08, 0, 0, TAU); c.fill(); c.fillStyle = '#000'; c.beginPath(); c.ellipse(w * 0.57, sd * w * 0.3, w * 0.02, w * 0.07, 0, 0, TAU); c.fill(); }
    if (sn.lick >= 0) { const e = T - sn.lick, out = Math.sin(clamp(e / 0.6, 0, 1) * Math.PI); if (out > 0) { c.strokeStyle = '#d0204a'; c.lineWidth = Math.max(1.5, w * 0.05); c.beginPath(); c.moveTo(w * 1.1, 0); c.lineTo(w * (1.1 + out * 0.9), 0); c.lineTo(w * (1.25 + out * 0.95), -w * 0.12); c.moveTo(w * (1.1 + out * 0.9), 0); c.lineTo(w * (1.25 + out * 0.95), w * 0.12); c.stroke(); } }
    c.restore();
  }
  // 大きく迫る顔：おしゃれで不気味に。細い瞳、あごが落ちて口が開き、長い牙からよだれが糸を引いて垂れる
  function drawFace(c, e) {
    const s = Math.min(W, H) * 0.55 * (1 + ease((e - 9) / 2.6) * 2.5), op = ease((e - 2.2) / 4), cxp = W / 2, cyp = H * 0.42 + s * 0.05;
    c.save(); c.translate(cxp + Math.sin(T * 0.7) * s * 0.02, cyp);
    // 頭の背と鱗
    const hg = c.createLinearGradient(0, -s, 0, s * 0.4); hg.addColorStop(0, '#0b1f1a'); hg.addColorStop(1, '#03080a');
    c.fillStyle = hg; c.beginPath(); c.moveTo(-s * 1.1, -s * 0.2); c.quadraticCurveTo(-s * 0.9, -s * 0.95, 0, -s * 1.05); c.quadraticCurveTo(s * 0.9, -s * 0.95, s * 1.1, -s * 0.2); c.quadraticCurveTo(s * 0.7, s * 0.05, 0, s * 0.08); c.quadraticCurveTo(-s * 0.7, s * 0.05, -s * 1.1, -s * 0.2); c.closePath(); c.fill();
    for (let row = 0; row < 9; row++) for (let i = -8; i <= 8; i++) {
      const x = i * s * 0.11 + (row % 2) * s * 0.055, y = -s * 0.95 + row * s * 0.1, d = Math.abs(x) / s; if (d > 0.95 - row * 0.02) continue;
      const hue = (160 + i * 9 + T * 18 + row * 14) % 360, sh = 0.5 + 0.5 * Math.sin(T * 0.8 + i * 0.6 - row * 0.5);
      c.fillStyle = `hsla(${hue},45%,${9 + (row % 2) * 3 + sh * 4}%,0.97)`; c.beginPath(); c.moveTo(x, y - s * 0.05); c.quadraticCurveTo(x + s * 0.055, y - s * 0.01, x + s * 0.06, y); c.quadraticCurveTo(x + s * 0.03, y + s * 0.045, x, y + s * 0.055); c.quadraticCurveTo(x - s * 0.03, y + s * 0.045, x - s * 0.06, y); c.quadraticCurveTo(x - s * 0.055, y - s * 0.01, x, y - s * 0.05); c.closePath(); c.fill();
      c.strokeStyle = `hsla(${(hue + 50) % 360},100%,70%,${(0.08 + 0.22 * sh).toFixed(3)})`; c.lineWidth = 1; c.stroke();
    }
    // 眉の骨（目の上の、張り出した鱗）
    for (const sd of [-1, 1]) { c.fillStyle = '#050c0b'; c.beginPath(); c.moveTo(sd * s * 0.3, -s * 0.42); c.quadraticCurveTo(sd * s * 0.55, -s * 0.58, sd * s * 0.86, -s * 0.4); c.quadraticCurveTo(sd * s * 0.6, -s * 0.47, sd * s * 0.3, -s * 0.42); c.fill(); c.strokeStyle = 'rgba(120,255,200,.35)'; c.lineWidth = 1.2; c.stroke(); }
    // 目：光る黄緑、縦に細い瞳
    for (const sd of [-1, 1]) {
      const ex = sd * s * 0.55, ey = -s * 0.32;
      const gl = c.createRadialGradient(ex, ey, 0, ex, ey, s * 0.3); gl.addColorStop(0, 'rgba(220,255,80,.35)'); gl.addColorStop(1, 'rgba(220,255,80,0)'); c.fillStyle = gl; c.fillRect(ex - s * 0.3, ey - s * 0.3, s * 0.6, s * 0.6);
      const eg = c.createRadialGradient(ex - s * 0.03, ey - s * 0.03, 0, ex, ey, s * 0.13); eg.addColorStop(0, '#fbff9a'); eg.addColorStop(0.6, '#b8e22a'); eg.addColorStop(1, '#3a5a06');
      c.fillStyle = eg; c.beginPath(); c.ellipse(ex, ey, s * 0.14, s * 0.1, sd * -0.25, 0, TAU); c.fill();
      const pw = s * (0.012 + 0.015 * (1 - op)); c.fillStyle = '#000'; c.beginPath(); c.ellipse(ex, ey, pw, s * 0.09, 0, 0, TAU); c.fill();
      c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.arc(ex - s * 0.04, ey - s * 0.035, s * 0.012, 0, TAU); c.fill();
    }
    // 鼻の穴
    for (const sd of [-1, 1]) { c.fillStyle = '#000'; c.beginPath(); c.ellipse(sd * s * 0.12, -s * 0.02, s * 0.025, s * 0.012, sd * 0.4, 0, TAU); c.fill(); }
    // 口：上あご（固定）と、落ちていく下あご
    const jaw = s * (0.05 + 0.95 * op);
    const mg = c.createRadialGradient(0, jaw * 0.6, 0, 0, jaw * 0.6, s * 1.0); mg.addColorStop(0, '#000'); mg.addColorStop(0.45, '#25040c'); mg.addColorStop(1, '#7a1a2e');
    c.fillStyle = mg; c.beginPath(); c.moveTo(-s * 0.95, s * 0.02); c.quadraticCurveTo(0, s * 0.14, s * 0.95, s * 0.02); c.quadraticCurveTo(s * 0.85, jaw * 1.1, 0, jaw * 1.25 + s * 0.05); c.quadraticCurveTo(-s * 0.85, jaw * 1.1, -s * 0.95, s * 0.02); c.closePath(); c.fill();
    // のどの奥の、ひだ
    c.strokeStyle = 'rgba(160,40,70,.35)'; c.lineWidth = Math.max(1, s * 0.006); for (let i = 1; i < 6; i++) { c.beginPath(); c.ellipse(0, jaw * 0.75, s * 0.12 * i, jaw * 0.08 * i, 0, Math.PI * 0.1, Math.PI * 0.9); c.stroke(); }
    // 舌
    if (op > 0.3) { const fl = Math.sin(T * 9) * 0.5 + 0.5, tl = s * (0.25 + 0.35 * fl) * op; c.strokeStyle = '#c21846'; c.lineWidth = s * 0.035; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, jaw * 0.9); c.quadraticCurveTo(s * 0.05 * Math.sin(T * 7), jaw * 0.9 + tl * 0.5, 0, jaw * 0.9 + tl); c.stroke(); c.lineWidth = s * 0.018; c.beginPath(); c.moveTo(0, jaw * 0.9 + tl); c.lineTo(-s * 0.06, jaw * 0.9 + tl + s * 0.07); c.moveTo(0, jaw * 0.9 + tl); c.lineTo(s * 0.06, jaw * 0.9 + tl + s * 0.07); c.stroke(); }
    // 長い牙（上あごから）と、下あごの小さな歯
    const fang = (sd) => { const fx = sd * s * 0.42, fy = s * 0.07, len = s * (0.18 + 0.32 * op); const fg = c.createLinearGradient(fx, fy, fx, fy + len); fg.addColorStop(0, '#f4efde'); fg.addColorStop(1, '#bfb48e'); c.fillStyle = fg; c.beginPath(); c.moveTo(fx - s * 0.035, fy); c.quadraticCurveTo(fx - s * 0.02, fy + len * 0.7, fx + sd * -s * 0.015, fy + len); c.quadraticCurveTo(fx + s * 0.01, fy + len * 0.6, fx + s * 0.035, fy); c.closePath(); c.fill(); return [fx + sd * -s * 0.015, fy + len]; };
    const tips = [fang(-1), fang(1)];
    c.fillStyle = '#d8cfb4'; for (let i = 0; i < 12; i++) { const u = (i + 0.5) / 12, x = lerp(-s * 0.8, s * 0.8, u), y = lerp(s * 0.02, jaw * 1.1, Math.sin(u * Math.PI)); c.beginPath(); c.moveTo(x - s * 0.02, y); c.lineTo(x, y - s * 0.05); c.lineTo(x + s * 0.02, y); c.fill(); }
    // 上あごと下あごのあいだに張る、よだれの糸
    if (op > 0.35) { c.strokeStyle = 'rgba(225,245,238,.5)'; c.lineWidth = Math.max(1, s * 0.004); for (let i = 0; i < 5; i++) { const x = s * (-0.6 + i * 0.3) + Math.sin(i * 7) * s * 0.05, top = s * 0.08, bot = jaw * 1.05 * Math.sin((i + 0.5) / 5 * Math.PI); c.beginPath(); c.moveTo(x, top); c.quadraticCurveTo(x + s * 0.03 * Math.sin(T * 1.3 + i), (top + bot) * 0.62, x + s * 0.01, bot); c.stroke(); } }
    // よだれ：牙の先から糸を引き、ふくらんで、落ちる
    if (op > 0.2) for (const tp of tips) if (Math.random() < 0.06) DRIPS.push({ ax: tp[0], ay: tp[1], len: 0, v: 0, free: false, x: 0, y: 0, r: s * R(0.012, 0.02), s, t0: T });
    for (const d of DRIPS) {
      if (d.s !== s && !d.free) { d.ax *= s / d.s; d.ay *= s / d.s; d.r *= s / d.s; d.s = s; }
      c.strokeStyle = 'rgba(225,245,238,.8)'; c.fillStyle = 'rgba(235,250,244,.88)'; c.lineWidth = Math.max(1.4, d.r * 0.45);
      if (!d.free) { c.beginPath(); c.moveTo(d.ax, d.ay); c.quadraticCurveTo(d.ax + d.r * 0.4, d.ay + d.len * 0.5, d.ax, d.ay + d.len); c.stroke(); c.beginPath(); c.ellipse(d.ax, d.ay + d.len, d.r * 0.7, d.r, 0, 0, TAU); c.fill(); }
      else { c.beginPath(); c.ellipse(d.x, d.y, d.r * 0.6, d.r * 1.2, 0, 0, TAU); c.fill(); c.beginPath(); c.moveTo(d.x, d.y - d.r); c.lineTo(d.x, d.y - d.r * 4); c.stroke(); }
    }
    c.restore();
  }

  // =====================================================================
  // 描く
  // =====================================================================
  // 横から伸びる蛇の頭（左を向く）。tipX は口の先、open は 0〜1
  function drawLunge(c, tipX, y, s, Lj, open) {
    c.save(); c.translate(tipX + Lj, y);
    const jaw = (sd, ang) => {
      c.save(); c.rotate(sd * ang);
      const g = c.createLinearGradient(0, -sd * s * 0.4, 0, sd * s * 0.1); g.addColorStop(0, '#0c2219'); g.addColorStop(1, '#051009');
      c.fillStyle = g; c.beginPath(); c.moveTo(s * 0.2, -sd * s * 0.42); c.quadraticCurveTo(-Lj * 0.55, -sd * s * 0.4, -Lj, -sd * s * 0.05); c.lineTo(-Lj + s * 0.06, sd * s * 0.02); c.quadraticCurveTo(-Lj * 0.5, sd * s * 0.04, s * 0.2, sd * s * 0.05); c.closePath(); c.fill();
      c.strokeStyle = `hsla(${(150 + T * 30) % 360},90%,60%,.35)`; c.lineWidth = 1.4; c.stroke();
      for (let i = 0; i < 9; i++) { const x = -Lj * (0.1 + i * 0.09), yy = -sd * s * (0.18 + 0.1 * Math.sin(i)); c.fillStyle = `hsla(${(160 + i * 15 + T * 30) % 360},50%,16%,.9)`; c.beginPath(); c.ellipse(x, yy, s * 0.05, s * 0.035, 0, 0, TAU); c.fill(); }
      c.fillStyle = '#efe7cf';
      for (let i = 0; i < 6; i++) { const x = -Lj * (0.2 + i * 0.12), ty = sd * s * 0.03; c.beginPath(); c.moveTo(x - s * 0.03, ty); c.lineTo(x, ty + sd * s * (i === 0 ? 0.2 : 0.07)); c.lineTo(x + s * 0.03, ty); c.fill(); }
      c.restore();
    };
    const ang = open * 0.55;
    // 口の奥
    if (open > 0.05) { c.fillStyle = '#4a0a18'; c.beginPath(); c.moveTo(s * 0.2, 0); c.lineTo(-Lj * Math.cos(ang), -Lj * Math.sin(ang) * 0.95); c.lineTo(-Lj * Math.cos(ang), Lj * Math.sin(ang) * 0.95); c.closePath(); c.fill(); }
    jaw(-1, ang * 0.9); jaw(1, ang);
    // 頭のうしろ（首）
    c.fillStyle = '#081a12'; c.beginPath(); c.ellipse(s * 0.9, 0, s * 0.95, s * 0.48, 0, 0, TAU); c.fill(); c.fillRect(s * 0.9, -s * 0.42, W, s * 0.84);
    c.fillStyle = '#e6ff5a'; c.beginPath(); c.ellipse(-Lj * 0.08, -s * 0.34 - Math.sin(ang) * s * 0.3, s * 0.06, s * 0.045, 0, 0, TAU); c.fill();
    c.fillStyle = '#000'; c.beginPath(); c.ellipse(-Lj * 0.08, -s * 0.34 - Math.sin(ang) * s * 0.3, s * 0.012, s * 0.04, 0, 0, TAU); c.fill();
    c.restore();
  }
  function render() {
    dirty = false;
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const sk = shake > 0 ? [Math.sin(T * 60) * shake * M * 0.012, Math.cos(T * 47) * shake * M * 0.01] : [0, 0];
    cx.translate(sk[0], sk[1]);
    drawSky(cx);
    cx.setTransform(1, 0, 0, 1, sk[0] * dpr, sk[1] * dpr); cx.drawImage(BG, 0, 0); cx.setTransform(dpr, 0, 0, dpr, sk[0] * dpr, sk[1] * dpr);
    drawMist(cx);
    // 枝からぶら下がる小さな蛇
    if (branch.t > 0) { const e = T - branch.t; if (e < 6) { const drop = e < 3 ? ease(e / 3) * M * 0.12 : M * 0.12 + Math.pow(Math.max(0, e - 3.4), 2) * M * 0.6; cx.strokeStyle = '#0d2a1e'; cx.lineWidth = M * 0.01; cx.lineCap = 'round'; cx.beginPath(); cx.moveTo(branch.x, branch.y); for (let i = 1; i <= 10; i++) { const u = i / 10; cx.lineTo(branch.x + Math.sin(u * 6 + T * 4) * M * 0.01, branch.y + drop * u + (e > 3.4 ? drop * 0 : 0)); } cx.stroke(); } }
    if (person && person.mode === 'away') drawPerson(cx, person);
    drawFlowers(cx);
    if (person && person.mode !== 'away' && !person.gone) drawPerson(cx, person);
    if (snake) drawSnakeBody(cx, snake);
    // 食べる一瞬：横から蛇の頭が伸びてきて、あごで包みこみ、閉じて、引いていく
    if (person && (person.mode === 'eaten' || person.mode === 'done') && person.eat) {
      const e = T - person.eat;
      if (e < 1.6) {
        const s = person.s * 1.25, Lj = s * 1.5;
        const inK = ease(Math.min(1, e / 0.3)), outK = ease((e - 0.6) / 0.9);
        const tipX = lerp(W + Lj * 1.2, person.x - s * 0.35, inK) + outK * (W - person.x + Lj * 2.5);
        const open = e < 0.3 ? 1 : 1 - ease((e - 0.3) / 0.14), y = person.y - person.s * 0.55;
        drawLunge(cx, tipX, y, s, Lj, open);
      }
    }
    // 落ちた片方の靴
    if (person && person.shoe) { const sh = person.shoe; cx.fillStyle = '#1a1412'; cx.save(); cx.translate(sh.x, sh.y); cx.rotate(sh.r); cx.beginPath(); cx.ellipse(0, 0, M * 0.025, M * 0.012, 0, 0, TAU); cx.fill(); cx.restore(); }
    // 「にげて」（声は出ない。口の形だけ。字幕をうすく）
    if (mouthing) { const a = Math.min(1, (T - mouthing.t0) / 0.4) * (1 - ease((T - mouthing.t0 - 2.4) / 0.6)); if (a > 0) { cx.save(); cx.font = `${Math.round(M * 0.035)}px "Hiragino Mincho ProN","Yu Mincho","Noto Serif JP",serif`; cx.textAlign = 'center'; cx.fillStyle = `rgba(240,240,250,${(0.55 * a).toFixed(3)})`; cx.fillText(L('（にげて）', '(run)'), person ? person.x : W / 2, (person ? person.y - person.s * 1.35 : H / 2)); cx.restore(); } }
    for (const p of PETALS) void p;
    // 迫る顔
    if (lt > P_SNAKE && lt < P_BLACK) {
      const e = lt - P_SNAKE;
      cx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cx.fillStyle = `rgba(0,0,0,${(0.6 * ease(e / 2)).toFixed(3)})`; cx.fillRect(0, 0, W, H);
      if (e < 12) drawFace(cx, e);
      const bk = ease((e - 11) / 0.6); if (bk > 0) { cx.fillStyle = `rgba(0,0,0,${bk.toFixed(3)})`; cx.fillRect(0, 0, W, H); }
    }
  }

  // =====================================================================
  // 動き
  // =====================================================================
  function startLoop() {
    lt = 0; FL.length = 0; PETALS.length = 0; DRIPS.length = 0; snake = null; mouthing = null; shake = 0;
    for (let i = 0; i < 5; i++) addFlower(R(0.05, 0.95) * W, R(GY + (H - GY) * 0.15, H * 0.95), false);
    person = null;
    // 周ごとの出来事
    if (loop === 2 || (loop >= 5 && loop % 2 === 1)) person = { mode: 'away', x: Math.random() < 0.5 ? W * 0.08 : W * 0.92, y: GY + H * 0.01, s: M * 0.11, t0: 5 + R(0, 3), vx: 0 };
    else if (loop === 3 || (loop >= 4 && loop % 2 === 0)) person = { mode: 'wait', x: W * R(0.4, 0.6), y: GY + H * 0.01, s: M * 0.06, t0: 6 + R(0, 2) };
    emit('loop', loop);
  }
  function update(dt) {
    lt += dt;
    shake = Math.max(0, shake - dt * 1.6);
    // 胞子
    if (SPORES.length < 70 && Math.random() < dt * 6) SPORES.push({ x: R(0, W), y: R(0, H), vx: R(-6, 6), vy: R(-6, 6), r: M * R(0.002, 0.006), c: pick(AUR), sp: R(0.5, 1.5), ph: R(0, TAU), life: R(8, 16), age: 0 });
    for (const p of SPORES) { p.age += dt; p.x += (p.vx + Math.sin(T * 0.4 + p.ph) * 5) * dt; p.y += (p.vy + Math.cos(T * 0.3 + p.ph) * 5) * dt; }
    for (let i = SPORES.length - 1; i >= 0; i--) if (SPORES[i].age > SPORES[i].life) SPORES.splice(i, 1);
    if (!eyesInDark && Math.random() < dt * 0.05 && lt < P_FLOWER) eyesInDark = { x: R(0.15, 0.85) * W, y: R(GY - H * 0.2, GY - H * 0.03), t0: T };
    if (eyesInDark && T - eyesInDark.t0 > 4) eyesInDark = null;
    if (branch.t < 0 || T - branch.t > 6) { if (Math.random() < dt * 0.02 && lt < P_FLOWER) { branch.t = T; emit('hiss'); } }
    // 花：勝手に咲いていく
    if (lt < P_FLOWER && Math.random() < dt * 1.4) addFlower(R(0.03, 0.97) * W, R(GY + (H - GY) * 0.12, H * 0.97), Math.random() < 0.08);
    for (const f of FL) { f.sway *= Math.exp(-dt * 2); f.push *= Math.exp(-dt * 1.5); }
    for (const p of PETALS) { p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 40 * dt; p.rot += p.vr * dt; }
    for (let i = PETALS.length - 1; i >= 0; i--) if (PETALS[i].age > PETALS[i].life) PETALS.splice(i, 1);
    for (let i = FL.length - 1; i >= 0; i--) if (FL[i].eaten >= 0 && T - FL[i].eaten > 0.6) FL.splice(i, 1);
    // 人
    if (person) {
      const p = person;
      if (p.mode === 'away' && lt > p.t0) {
        // 奥の小道を、森の闇の方へ歩いていく（花より奥。だんだん小さく）
        const e = lt - p.t0, k = clamp(e / 18, 0, 1), sx = p.x0 == null ? (p.x0 = p.x) : p.x0;
        p.x = lerp(sx, W * 0.5 + (sx < W / 2 ? -1 : 1) * W * 0.04, k); p.y = GY + H * 0.01 - H * 0.02 * k; p.s = M * 0.11 * (1 - 0.7 * k);
        if (k >= 1) person = null;
      } else if (p.mode === 'wait' && lt > p.t0) { p.mode = 'run'; p.t1 = lt; emit('steps'); }
      else if (p.mode === 'run') {
        // 花をかき分けて、こちらへ走ってくる
        const e = lt - p.t1, k = clamp(e / 7, 0, 1);
        p.y = lerp(GY + H * 0.01, H * 0.88, ease(k)); p.s = M * lerp(0.06, 0.42, Math.pow(k, 1.3)); p.x += Math.sin(T * 3) * dt * M * 0.02;
        for (const f of FL) { const d = Math.abs(f.x - p.x); if (Math.abs(f.y - p.y) < M * 0.05 && d < p.s * 0.6) { f.sway = (f.x < p.x ? -1 : 1) * 0.6; f.push = (f.x < p.x ? -1 : 1) * p.s * 0.25; if (Math.random() < dt * 3) PETALS.push({ x: f.x, y: f.y, vx: R(-40, 40), vy: R(-60, -10), rot: R(0, TAU), vr: R(-4, 4), r: f.r * 0.3, col: f.col, age: 0, life: 1.5 }); } }
        if (k >= 1 && !mouthing) { mouthing = { t0: T, shape: 0 }; p.mode = 'plead'; p.t2 = lt; emit('plead'); }
      } else if (p.mode === 'plead') {
        const e = lt - p.t2; mouthing.shape = e < 0.6 ? 0.2 : e < 1.2 ? 0.8 : e < 1.8 ? 0.5 : 0.3;
        if (e > 2.6) { p.mode = 'eaten'; p.eat = T; emit('eat'); }
      } else if (p.mode === 'eaten') {
        const e = T - p.eat;
        if (e > 0.4 && !p.gone) { p.gone = true; shake = 1; p.shoe = { x: p.x - p.s * 0.1, y: p.y + p.s * 0.02, r: 0.4 }; emit('crunch'); }
        if (e > 1.6) { mouthing = null; p.mode = 'done'; }
      }
    }
    if (person && person.gone && person.mode !== 'eaten') { /* 靴だけが残る */ }
    // 蛇：花を食べながら這ってくる
    if (lt > P_FLOWER && lt < P_SNAKE) {
      if (!snake) { snake = newSnake(); emit('snake'); }
      const sn = snake, [hx, hy] = sn.pts[0];
      let tx = null;
      if (pointer && Math.hypot(pointer[0] - hx, pointer[1] - hy) < M * 0.5) { tx = pointer; if (sn.lick < 0 || T - sn.lick > 1.2) sn.lick = T; }
      else { if (!sn.target || sn.target.eaten >= 0 || !FL.includes(sn.target)) sn.target = FL.filter((f) => f.eaten < 0).sort((a, b) => Math.hypot(a.x - hx, a.y - hy) - Math.hypot(b.x - hx, b.y - hy))[0] || null; if (sn.target) tx = [sn.target.x, sn.target.y]; else tx = [sn.dir > 0 ? W + M : -M, hy]; }
      const want = Math.atan2(tx[1] - hy, tx[0] - hx); let da = want - sn.ang; while (da > Math.PI) da -= TAU; while (da < -Math.PI) da += TAU;
      sn.ang += clamp(da, -dt * 2.2, dt * 2.2);
      const sp = M * 0.2;
      const nx = hx + Math.cos(sn.ang) * sp * dt, ny = clamp(hy + Math.sin(sn.ang) * sp * dt, GY + H * 0.05, H * 0.96);
      sn.pts[0] = [nx, ny];
      const segL = M * 0.045;
      for (let i = 1; i < sn.pts.length; i++) { const [px, py] = sn.pts[i - 1], [qx, qy] = sn.pts[i], d = Math.hypot(qx - px, qy - py) || 1; if (d > segL) sn.pts[i] = [px + (qx - px) / d * segL, py + (qy - py) / d * segL]; }
      for (const f of FL) if (f.eaten < 0 && Math.hypot(f.x - nx, f.y - ny) < sn.w * 0.9) { f.eaten = T; emit('eatflower'); for (let i = 0; i < 6; i++) PETALS.push({ x: f.x, y: f.y, vx: R(-50, 50), vy: R(-70, -10), rot: R(0, TAU), vr: R(-5, 5), r: f.r * 0.3, col: f.col, age: 0, life: 1.3 }); }
      if (Math.random() < dt * 0.4) sn.lick = T;
    }
    if (lt > P_SNAKE && !update.faceSaid) { update.faceSaid = true; emit('face'); }
    if (lt > P_SNAKE + 11 && !update.blackSaid) { update.blackSaid = true; emit('swallow'); }
    for (const d of DRIPS) { if (!d.free) { d.len += dt * d.r * (3 + d.len / d.r * 0.4); if (d.len > d.r * 14) { d.free = true; d.x = d.ax; d.y = d.ay + d.len; d.v = 0; } } else { d.v += 900 * dt; d.y += d.v * dt; } }
    for (let i = DRIPS.length - 1; i >= 0; i--) if (DRIPS[i].free && DRIPS[i].y > H) DRIPS.splice(i, 1);
    if (lt > P_BLACK) { loop++; update.faceSaid = false; update.blackSaid = false; startLoop(); }
  }

  // =====================================================================
  // 触れる・ボタン
  // =====================================================================
  cv.addEventListener('pointermove', (e) => { pointer = [e.clientX, e.clientY]; });
  cv.addEventListener('pointerleave', () => { pointer = null; });
  cv.addEventListener('pointerdown', (e) => {
    if (e.button && e.button !== 0) return;
    pointer = [e.clientX, e.clientY];
    if (lt > P_SNAKE) return;
    if (branch.x && Math.hypot(e.clientX - branch.x, e.clientY - branch.y) < M * 0.1) { branch.t = T; emit('hiss'); return; }
    if (snake && Math.hypot(e.clientX - snake.pts[0][0], e.clientY - snake.pts[0][1]) < M * 0.25) { snake.lick = T; emit('hiss'); return; }
    if (e.clientY > GY) { addFlower(e.clientX, e.clientY, Math.random() < 0.1); dirty = true; }
  });
  let notice = null;
  function showNotice(msg, ms) { const n = $('notice'); if (!n) return; n.textContent = msg; n.classList.add('on'); clearTimeout(notice); notice = setTimeout(() => n.classList.remove('on'), ms || 8000); }
  const pauseBtn = $('pause');
  const setPaused = (v) => { paused = v; if (pauseBtn) { pauseBtn.setAttribute('aria-pressed', String(v)); pauseBtn.textContent = v ? L('動きを再開する', 'Resume') : L('動きを止める', 'Pause'); } last = 0; dirty = true; };
  if (pauseBtn) pauseBtn.addEventListener('click', () => setPaused(!paused));
  const addBtn = $('add'); if (addBtn) addBtn.addEventListener('click', () => { if (lt < P_SNAKE) { const f = addFlower(R(0.05, 0.95) * W, R(GY + (H - GY) * 0.15, H * 0.95), Math.random() < 0.1); if (f && paused) f.t0 = T - 2; dirty = true; } });
  const speedBtn = $('speed');
  if (speedBtn) speedBtn.addEventListener('click', () => { const SP = [1, 1.25, 1.5, 2]; speed = SP[(SP.indexOf(speed) + 1) % SP.length]; speedBtn.textContent = speed === 1 ? L('速さ：ふつう', 'Speed: normal') : L(`速さ：×${speed}`, `Speed: ×${speed}`); speedBtn.setAttribute('aria-pressed', String(speed !== 1)); });
  const restart = $('restart'); if (restart) restart.addEventListener('click', () => { loop = 1; update.faceSaid = false; update.blackSaid = false; startLoop(); dirty = true; });
  const textBtn = $('textBtn'), textSec = $('text');
  if (textBtn && textSec) textBtn.addEventListener('click', () => { const open = !textSec.classList.contains('on'); textSec.classList.toggle('on', open); textBtn.setAttribute('aria-expanded', String(open)); });
  const qSel = $('quality'); if (qSel) qSel.addEventListener('change', (e) => { quality = e.target.value; resize(); });
  const imm = $('immerse'); if (imm) imm.addEventListener('click', () => B.classList.add('immersive'));
  const rest = $('restore'); if (rest) rest.addEventListener('click', () => B.classList.remove('immersive'));
  D.addEventListener('keydown', (e) => { if (e.key === 'Escape') B.classList.remove('immersive'); });

  function resize() {
    const ow = W, oh = H;
    W = Math.max(1, G.innerWidth); H = Math.max(1, G.innerHeight);
    const dev = G.devicePixelRatio || 1;
    dpr = quality === 'eco' ? 1 : quality === 'high' ? Math.min(dev, 2.5) : Math.min(dev, 1.6);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    M = Math.min(W, H) * 0.8 + Math.max(W, H) * 0.2; GY = H * (W / H < 0.9 ? 0.5 : 0.56);
    if (ow > 1) { const fx = W / ow, fy = H / oh; for (const f of FL) { f.x *= fx; f.y *= fy; } }
    buildBG(); dirty = true;
  }
  function frame(now) {
    requestAnimationFrame(frame);
    if (D.hidden) { last = 0; return; }
    let dt = last ? (now - last) / 1000 : 0; last = now; dt = Math.min(dt, 0.05) * speed;
    if (paused) { if (dirty) render(); return; }
    T += dt; update(dt); render();
  }
  G.addEventListener('resize', resize);
  resize(); loop = 1; startLoop();
  function begin() {
    if (reduce) { for (let i = 0; i < 30; i++) addFlower(R(0.03, 0.97) * W, R(GY + (H - GY) * 0.12, H * 0.97), i % 9 === 0); T += 3; setPaused(true); render(); showNotice(L('動きを減らす設定に合わせて、止めた状態で表示しています。「動きを再開する」で動きます。', 'Shown paused to match your reduced-motion setting. Press “Resume” to start.'), 12000); }
    else { setPaused(false); showNotice(L('オーロラの差しこむ、時間のない森です。地面に触れると、花が咲きます。何も記録しません。', 'A forest without time, lit by auroras. Touch the ground and a flower blooms. Nothing is recorded.'), 9000); }
  }
  const gate = $('gate');
  if (gate && B.dataset.wing === 'poison') {
    B.classList.add('gated'); gate.hidden = false; render();
    $('gateEnter').addEventListener('click', () => { gate.hidden = true; B.classList.remove('gated'); begin(); if (pauseBtn) pauseBtn.focus(); });
    $('gateEnter').focus();
  } else begin();
  requestAnimationFrame(frame);
})();
