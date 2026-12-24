// 吉岡美術館 毒の棟 P-01 誰も知らない星座
// はじめに、黒い画面に一行。そのあと、色とりどりの煙の宇宙。
// ・小さな道化たちが、群れになって、いつも黒い穴へ吸いこまれていく
// ・ときどき穴が口を大きく開けて道化を飲みこみ、縮む。中に小さな黒い穴ができ、一瞬、目になってこちらを見て、消える
// ・5周ごとに穴が一つ増える。やがて画面が目で埋まり、真っ暗になる
// ・暗闇に「楽しい」「楽しい」「楽しくない」。どれを選んでも、巨大な道化が笑って、こちらを飲みこむ。そしてまた、目と暗闇へ
// ・抜け出す道は、左上の「吉岡美術館」だけ
// 2D の canvas だけで描く。外部の読み込み・保存・通信はない。innerHTML は使わない。点滅はしない（明るさは、ゆっくり変わる）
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
  const emit = (t, v) => { try { G.dispatchEvent(new CustomEvent('mu-const', { detail: { t, v: v || 0 } })); } catch (e) { } };
  function rng(seed) { let s = (seed * 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

  let W = 1, H = 1, dpr = 1, quality = 'auto', M = 100;
  let T = 0, last = 0, paused = true, speed = 1, dirty = true;
  // 場面：intro（黒い画面の一行）→ loop（穴と道化）→ eyes（目で埋まる）→ black（選ぶ）→ clown（巨大な道化）→ after（ことば）→ eyes …
  let phase = 'intro', phaseT = 0, choice = '';
  const LOOP = 6, ADD_EVERY = 5, MAX_HOLES = 6;
  let loops = 0, loopT = 0, nextHole = 0;
  const HOLES = [], CLOWNS = [], STARS = [], LINKS = [], EYES = [], SMOKE = [];
  let pointer = null;

  // =====================================================================
  // 小さな道化（色ちがいを、あらかじめ小さな絵にしておく）
  // =====================================================================
  const SUITS = [['#e8463c', '#f5d34a'], ['#f5c242', '#3c6fe8'], ['#3cc7b5', '#e84fa0'], ['#9a5be8', '#f0e24a'], ['#f08a3c', '#2fae6a'], ['#e84f8a', '#5fd0ff']];
  let SPR = [];
  function buildSprites() {
    SPR = [];
    for (const [a, b] of SUITS) for (let f = 0; f < 2; f++) {
      const s = D.createElement('canvas'); s.width = 48; s.height = 64; const c = s.getContext('2d'); c.translate(24, 34); c.lineCap = 'round'; c.lineJoin = 'round';
      const leg = f ? 1 : -1;
      // 足と靴
      c.strokeStyle = b; c.lineWidth = 4; c.beginPath(); c.moveTo(-4, 8); c.lineTo(-6 + leg * 2, 20); c.moveTo(4, 8); c.lineTo(6 - leg * 2, 20); c.stroke();
      c.fillStyle = '#c0302a'; c.beginPath(); c.ellipse(-8 + leg * 2, 21, 5, 2.6, 0, 0, TAU); c.ellipse(8 - leg * 2, 21, 5, 2.6, 0, 0, TAU); c.fill();
      // 体（ひし形の模様）
      c.fillStyle = a; c.beginPath(); c.moveTo(-8, -6); c.lineTo(8, -6); c.lineTo(7, 10); c.lineTo(-7, 10); c.closePath(); c.fill();
      c.fillStyle = b; c.beginPath(); c.moveTo(0, -6); c.lineTo(4, 2); c.lineTo(0, 10); c.lineTo(-4, 2); c.closePath(); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, 1.4, 0, TAU); c.arc(0, 5, 1.4, 0, TAU); c.fill();
      // 腕（ばんざい／横）
      c.strokeStyle = a; c.lineWidth = 3.4; c.beginPath(); c.moveTo(-7, -4); c.lineTo(-15, f ? -12 : -2); c.moveTo(7, -4); c.lineTo(15, f ? -2 : -12); c.stroke();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(-15, f ? -12 : -2, 2.2, 0, TAU); c.arc(15, f ? -2 : -12, 2.2, 0, TAU); c.fill();
      // ひだ襟
      c.fillStyle = '#f4f0e8'; for (let i = 0; i < 7; i++) { const ang = Math.PI + i * Math.PI / 6; c.beginPath(); c.arc(Math.cos(ang) * 6, -7 + Math.sin(ang) * 1.5, 2.6, 0, TAU); c.fill(); }
      // 顔
      c.fillStyle = '#f7f1e6'; c.beginPath(); c.arc(0, -13, 6, 0, TAU); c.fill();
      c.fillStyle = '#e0302a'; c.beginPath(); c.arc(0, -12.4, 1.8, 0, TAU); c.fill();
      c.strokeStyle = '#d0202a'; c.lineWidth = 1.2; c.beginPath(); c.arc(0, -12, 3.6, 0.25, Math.PI - 0.25); c.stroke();
      c.fillStyle = '#111'; c.fillRect(-3, -16, 1.4, 1.6); c.fillRect(1.6, -16, 1.4, 1.6);
      // とんがり帽子
      c.fillStyle = b; c.beginPath(); c.moveTo(-5, -17); c.lineTo(5, -17); c.lineTo(2, -30); c.closePath(); c.fill();
      c.fillStyle = a; c.beginPath(); c.arc(2, -30, 2.4, 0, TAU); c.fill();
      // 髪
      c.fillStyle = '#f06a2a'; c.beginPath(); c.arc(-6.5, -13, 2.6, 0, TAU); c.arc(6.5, -13, 2.6, 0, TAU); c.fill();
      SPR.push(s);
    }
  }

  // =====================================================================
  // 色とりどりの煙（大きなにじみを、ゆっくり動かす）
  // =====================================================================
  const SMOKE_HUES = [[255, 70, 170], [60, 210, 200], [255, 150, 60], [150, 90, 255], [90, 255, 140], [255, 220, 80], [60, 140, 255]];
  let PUFF = [];
  function buildSmoke() {
    PUFF = [];
    for (let i = 0; i < SMOKE_HUES.length; i++) {
      const s = D.createElement('canvas'); s.width = s.height = 256; const c = s.getContext('2d'), r = rng(i + 3), [cr, cg, cb] = SMOKE_HUES[i];
      for (let k = 0; k < 26; k++) { const x = 128 + (r() - 0.5) * 150, y = 128 + (r() - 0.5) * 150, rr = 30 + r() * 70, g = c.createRadialGradient(x, y, 0, x, y, rr); g.addColorStop(0, `rgba(${cr},${cg},${cb},${(0.12 + r() * 0.12).toFixed(3)})`); g.addColorStop(1, `rgba(${cr},${cg},${cb},0)`); c.fillStyle = g; c.fillRect(0, 0, 256, 256); }
      PUFF.push(s);
    }
    SMOKE.length = 0;
    for (let i = 0; i < 12; i++) SMOKE.push({ k: i % PUFF.length, x: R(0, 1), y: R(0, 1), s: R(0.5, 1.1), vx: R(-0.006, 0.006), vy: R(-0.004, 0.004), rot: R(0, TAU), vr: R(-0.03, 0.03), ph: R(0, TAU) });
  }
  let BGSTARS = null;
  function buildStars() {
    if (!BGSTARS) BGSTARS = D.createElement('canvas');
    BGSTARS.width = cv.width; BGSTARS.height = cv.height;
    const c = BGSTARS.getContext('2d'), r = rng(8); c.setTransform(dpr, 0, 0, dpr, 0, 0);
    for (let i = 0; i < 600; i++) { const s = r(); c.fillStyle = `rgba(${230 + r() * 25 | 0},${220 + r() * 35 | 0},255,${(0.2 + s * 0.6).toFixed(3)})`; c.fillRect(r() * W, r() * H, s > 0.95 ? 2 : 1, s > 0.95 ? 2 : 1); }
  }

  // =====================================================================
  // 穴
  // =====================================================================
  function addHole() {
    let best = null;
    for (let t = 0; t < 40; t++) {
      const x = R(0.12, 0.88) * W, y = R(0.18, 0.8) * H; let d = 1e9;
      for (const h of HOLES) d = Math.min(d, Math.hypot(h.x - x, h.y - y));
      if (!best || d > best[2]) best = [x, y, d];
    }
    const h = { x: best[0], y: best[1], r: M * R(0.05, 0.07), base: 0, mouth: 0, mouthT: -1, eyeT: -1, look: [0, 0], ph: R(0, TAU), born: T, hue: R(0, 360) };
    h.base = h.r; HOLES.push(h); emit('hole', HOLES.length);
    return h;
  }
  function spawnClown(nearEdge) {
    const k = Math.floor(Math.random() * SPR.length);
    let x, y;
    if (nearEdge) { const e = Math.floor(Math.random() * 4); x = e === 0 ? -20 : e === 1 ? W + 20 : R(0, W); y = e === 2 ? -20 : e === 3 ? H + 20 : R(0, H); }
    else { x = R(0, W); y = R(0, H); }
    // 群れ：近くに数人ずつ
    const n = 1 + Math.floor(Math.random() * 4);
    for (let i = 0; i < n; i++) CLOWNS.push({ k: (k + (i % 2)) % SPR.length, x: x + R(-30, 30), y: y + R(-30, 30), a: R(0, TAU), spin: R(-3, 3), s: R(0.55, 1.05), h: null, vx: 0, vy: 0, life: 0 });
  }
  function nearestHole(x, y) { let b = null, bd = 1e9; for (const h of HOLES) { const d = Math.hypot(h.x - x, h.y - y); if (d < bd) { bd = d; b = h; } } return b; }

  // =====================================================================
  // 目
  // =====================================================================
  function drawEye(c, x, y, r, open, lx, ly, iris) {
    if (open <= 0.02) return;
    c.save(); c.translate(x, y);
    const hgt = r * 0.62 * open;
    c.beginPath(); c.moveTo(-r, 0); c.quadraticCurveTo(0, -hgt * 1.6, r, 0); c.quadraticCurveTo(0, hgt * 1.6, -r, 0); c.closePath();
    c.save(); c.clip();
    const g = c.createRadialGradient(0, 0, r * 0.1, 0, 0, r); g.addColorStop(0, '#fbf6ea'); g.addColorStop(0.7, '#eadfc8'); g.addColorStop(1, '#b89a80');
    c.fillStyle = g; c.fillRect(-r, -r, r * 2, r * 2);
    c.strokeStyle = 'rgba(190,40,40,.5)'; c.lineWidth = Math.max(0.5, r * 0.025);
    for (let i = 0; i < 6; i++) { const a = i * 1.1 + 0.3, sx = Math.cos(a) * r, sy = Math.sin(a) * r * 0.5; c.beginPath(); c.moveTo(sx, sy); c.quadraticCurveTo(sx * 0.6 + r * 0.1, sy * 0.4, sx * 0.4, sy * 0.25); c.stroke(); }
    const d = Math.hypot(lx, ly) || 1, k = Math.min(1, d / (r * 6)), ix = lx / d * r * 0.32 * k, iy = ly / d * r * 0.18 * k;
    const ig = c.createRadialGradient(ix, iy, 0, ix, iy, r * 0.45); ig.addColorStop(0, iris[0]); ig.addColorStop(0.8, iris[1]); ig.addColorStop(1, '#100808');
    c.fillStyle = ig; c.beginPath(); c.arc(ix, iy, r * 0.42, 0, TAU); c.fill();
    c.fillStyle = '#050304'; c.beginPath(); c.arc(ix, iy, r * 0.17, 0, TAU); c.fill();
    c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.arc(ix - r * 0.12, iy - r * 0.12, r * 0.07, 0, TAU); c.fill();
    c.restore();
    c.strokeStyle = 'rgba(20,8,10,.9)'; c.lineWidth = Math.max(1, r * 0.06); c.stroke();
    c.restore();
  }
  const IRIS = [['#7fe0ff', '#1d5a8a'], ['#c8ff6a', '#2f6a1a'], ['#ffb04a', '#8a3a10'], ['#ff6aa8', '#701a40'], ['#c9a0ff', '#3a1a70']];

  // =====================================================================
  // 巨大な道化
  // =====================================================================
  function drawBigClown(c, mouth, shake, zoom, fade) {
    const s = Math.min(W, H) * 0.42;
    c.save(); c.translate(W / 2 + shake * Math.sin(T * 40) * s * 0.02, H * 0.52 + shake * Math.cos(T * 33) * s * 0.015);
    const mY = s * 0.42;
    c.translate(0, mY); c.scale(zoom, zoom); c.translate(0, -mY);
    c.rotate(Math.sin(T * 3) * 0.04 * shake);
    c.globalAlpha = fade;
    // 髪（両わきの、もじゃもじゃ）
    for (const sd of [-1, 1]) for (let i = 0; i < 14; i++) { const a = -0.9 + i * 0.13, rr = s * (0.25 + 0.06 * Math.sin(i * 2.3)); c.fillStyle = i % 2 ? '#e8501e' : '#c23a14'; c.beginPath(); c.arc(sd * s * 0.78 + Math.cos(a) * sd * rr * 0.5, -s * 0.1 + Math.sin(a) * rr * 1.2, rr * 0.55, 0, TAU); c.fill(); }
    // 顔
    const fg = c.createRadialGradient(-s * 0.2, -s * 0.35, s * 0.1, 0, 0, s * 1.1); fg.addColorStop(0, '#fbf8f0'); fg.addColorStop(0.7, '#e2dccd'); fg.addColorStop(1, '#8d8678');
    c.fillStyle = fg; c.beginPath(); c.ellipse(0, 0, s * 0.82, s, 0, 0, TAU); c.fill();
    // ひび・しわ・汚れた白粉
    c.strokeStyle = 'rgba(90,80,70,.35)'; c.lineWidth = Math.max(1, s * 0.006);
    const cr = rng(5);
    for (let i = 0; i < 18; i++) { let x = (cr() - 0.5) * s * 1.3, y = (cr() - 0.5) * s * 1.6; c.beginPath(); c.moveTo(x, y); for (let j = 0; j < 4; j++) { x += (cr() - 0.5) * s * 0.12; y += (cr() - 0.3) * s * 0.1; c.lineTo(x, y); } c.stroke(); }
    for (const sd of [-1, 1]) { const sg = c.createRadialGradient(sd * s * 0.32, -s * 0.1, 0, sd * s * 0.32, -s * 0.1, s * 0.35); sg.addColorStop(0, 'rgba(60,30,50,.35)'); sg.addColorStop(1, 'rgba(60,30,50,0)'); c.fillStyle = sg; c.fillRect(sd * s * 0.32 - s * 0.35, -s * 0.45, s * 0.7, s * 0.7); }
    // 頬の赤い丸（にじんでいる）
    for (const sd of [-1, 1]) { const rg = c.createRadialGradient(sd * s * 0.5, s * 0.12, 0, sd * s * 0.5, s * 0.12, s * 0.2); rg.addColorStop(0, 'rgba(220,40,60,.45)'); rg.addColorStop(1, 'rgba(220,40,60,0)'); c.fillStyle = rg; c.fillRect(sd * s * 0.5 - s * 0.2, s * -0.08, s * 0.4, s * 0.4); }
    // 小さな帽子
    c.fillStyle = '#5b2a8a'; c.beginPath(); c.moveTo(-s * 0.32, -s * 0.9); c.lineTo(s * 0.3, -s * 0.94); c.lineTo(s * 0.1, -s * 1.6); c.closePath(); c.fill();
    c.fillStyle = '#f0d04a'; c.beginPath(); c.arc(s * 0.1, -s * 1.6, s * 0.08, 0, TAU); c.fill();
    // 目（黒い菱の化粧と、どこも見ていない目）
    for (const sd of [-1, 1]) {
      c.fillStyle = '#16101a'; c.beginPath(); c.moveTo(sd * s * 0.32, -s * 0.72); c.lineTo(sd * s * 0.5, -s * 0.32); c.lineTo(sd * s * 0.32, s * 0.02); c.lineTo(sd * s * 0.14, -s * 0.32); c.closePath(); c.fill();
      drawEye(c, sd * s * 0.32, -s * 0.32, s * 0.14, 1, sd * -s * 0.2 + Math.sin(T * 5 + sd) * s * 0.3, s * 0.1, ['#ffef5a', '#a02010']);
      c.fillStyle = 'rgba(170,20,30,.22)'; c.beginPath(); c.ellipse(sd * s * 0.32, -s * 0.32, s * 0.15, s * 0.06, 0, 0, TAU); c.fill();
      c.strokeStyle = '#16101a'; c.lineWidth = s * 0.03; c.beginPath(); c.moveTo(sd * s * 0.12, -s * 0.66 - sd * s * 0.04); c.quadraticCurveTo(sd * s * 0.32, -s * 0.9, sd * s * 0.55, -s * 0.6); c.stroke();
    }
    // 赤い鼻
    const ng = c.createRadialGradient(-s * 0.04, -s * 0.05, 0, 0, 0, s * 0.15); ng.addColorStop(0, '#ff9080'); ng.addColorStop(1, '#a01010');
    c.fillStyle = ng; c.beginPath(); c.arc(0, -s * 0.02, s * 0.15, 0, TAU); c.fill();
    // 口：耳まで裂けた赤い笑い。開くと、黒い奥と、とがった歯の列
    const op = clamp(mouth, 0, 1), mw = s * 0.72, mh = s * (0.08 + 0.75 * op);
    c.fillStyle = 'rgba(184,20,28,.35)'; c.beginPath(); c.ellipse(-mw * 0.9, s * 0.25, s * 0.16, s * 0.07, -0.4, 0, TAU); c.ellipse(mw * 0.85, s * 0.3, s * 0.18, s * 0.06, 0.5, 0, TAU); c.fill();
    c.fillStyle = '#b8141c'; c.beginPath(); c.moveTo(-mw - s * 0.06, s * 0.28); c.quadraticCurveTo(0, s * 0.28 + mh * 1.25 + s * 0.12, mw + s * 0.06, s * 0.28); c.quadraticCurveTo(0, s * 0.18 - s * 0.05, -mw - s * 0.06, s * 0.28); c.fill();
    c.save(); c.beginPath(); c.moveTo(-mw, s * 0.3); c.quadraticCurveTo(0, s * 0.3 + mh * 1.2, mw, s * 0.3); c.quadraticCurveTo(0, s * 0.3 - mh * 0.25, -mw, s * 0.3); c.closePath();
    const ig = c.createRadialGradient(0, s * 0.3 + mh * 0.5, 0, 0, s * 0.3 + mh * 0.5, mw); ig.addColorStop(0, '#000'); ig.addColorStop(0.7, '#200006'); ig.addColorStop(1, '#5a0010');
    c.fillStyle = ig; c.fill(); c.clip();
    c.fillStyle = '#e2d39a';
    for (let i = 0; i < 16; i++) { const u = (i + 0.5) / 16, x = -mw + u * mw * 2, yTop = s * 0.3 - mh * 0.25 * Math.sin(u * Math.PI) + s * 0.01, yBot = s * 0.3 + mh * 1.2 * Math.sin(u * Math.PI) * 0.86; const tw = mw * 2 / 16 * 0.48, th = s * 0.09 * (0.6 + 0.4 * Math.sin(u * Math.PI)); c.beginPath(); c.moveTo(x - tw, yTop); c.lineTo(x, yTop + th); c.lineTo(x + tw, yTop); c.fill(); c.beginPath(); c.moveTo(x - tw, yBot); c.lineTo(x, yBot - th); c.lineTo(x + tw, yBot); c.fill(); }
    c.restore();
    c.globalAlpha = 1;
    c.restore();
  }

  // =====================================================================
  // 描く
  // =====================================================================
  function drawSpace(c) {
    c.fillStyle = '#05030a'; c.fillRect(0, 0, W, H);
    c.globalAlpha = 0.85; c.drawImage(BGSTARS, 0, 0, W, H); c.globalAlpha = 1;
    c.save(); c.globalCompositeOperation = 'screen';
    for (const p of SMOKE) {
      const size = M * 1.15 * p.s * (1 + 0.08 * Math.sin(T * 0.2 + p.ph)), x = (((p.x + p.vx * T) % 1.4 + 1.4) % 1.4 - 0.2) * W, y = (((p.y + p.vy * T) % 1.4 + 1.4) % 1.4 - 0.2) * H;
      c.save(); c.translate(x, y); c.rotate(p.rot + p.vr * T); c.globalAlpha = 0.46 + 0.16 * Math.sin(T * 0.15 + p.ph); c.drawImage(PUFF[p.k], -size / 2, -size / 2, size, size); c.restore();
    }
    c.restore();
  }
  function drawConstellations(c) {
    c.save(); c.globalCompositeOperation = 'lighter';
    c.strokeStyle = 'rgba(220,200,255,.35)'; c.lineWidth = 1;
    for (const [a, b] of LINKS) { const p = STARS[a], q = STARS[b]; if (!p || !q) continue; const u = ease((T - Math.max(p.t0, q.t0)) / 1.2); if (u <= 0) continue; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(lerp(p.x, q.x, u), lerp(p.y, q.y, u)); c.stroke(); }
    for (const s of STARS) {
      const a = ease((T - s.t0) / 0.8) * (0.7 + 0.3 * Math.sin(T * 1.3 + s.ph));
      const g = c.createRadialGradient(s.x, s.y, 0, s.x, s.y, 10); g.addColorStop(0, `rgba(255,245,255,${(0.9 * a).toFixed(3)})`); g.addColorStop(0.3, `rgba(230,190,255,${(0.35 * a).toFixed(3)})`); g.addColorStop(1, 'rgba(200,150,255,0)');
      c.fillStyle = g; c.fillRect(s.x - 10, s.y - 10, 20, 20);
    }
    c.restore();
  }
  function drawHole(c, h) {
    const r = h.r, mo = h.mouth;
    c.save(); c.translate(h.x, h.y);
    // 降着の光の輪（色がゆっくり回る）
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 3; i++) {
      const rr = r * (1.5 + i * 0.45), hue = (h.hue + T * 20 + i * 60) % 360;
      const g = c.createRadialGradient(0, 0, r * 0.9, 0, 0, rr); g.addColorStop(0, `hsla(${hue},100%,65%,0)`); g.addColorStop(0.55, `hsla(${hue},100%,62%,${(0.22 - i * 0.05).toFixed(3)})`); g.addColorStop(1, `hsla(${hue},100%,55%,0)`);
      c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, rr, rr * (0.92 - i * 0.08), h.ph + T * 0.15 * (i + 1), 0, TAU); c.fill();
    }
    c.restore();
    if (mo > 0.01) {
      // 口を開ける：上下の顎、ぎざぎざの歯、赤黒い奥
      const op = mo, rw = r * (1 + op * 0.9), rh = r * (0.2 + op * 1.25);
      c.fillStyle = '#000'; c.beginPath(); c.ellipse(0, 0, rw * 1.05, rh * 1.05 + r * 0.15, 0, 0, TAU); c.fill();
      const ig = c.createRadialGradient(0, 0, 0, 0, 0, rw); ig.addColorStop(0, '#000'); ig.addColorStop(0.6, '#1a0008'); ig.addColorStop(1, '#4a0614');
      c.fillStyle = ig; c.beginPath(); c.ellipse(0, 0, rw, rh, 0, 0, TAU); c.fill();
      c.fillStyle = '#efe6c6';
      const n = 11;
      for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, x = -rw + u * 2 * rw, yy = rh * Math.sqrt(Math.max(0, 1 - Math.pow((x / rw), 2))), tw = rw / n * 0.9, th = r * 0.32 * (0.5 + 0.5 * Math.sin(u * Math.PI)); c.beginPath(); c.moveTo(x - tw, -yy); c.lineTo(x, -yy + th); c.lineTo(x + tw, -yy); c.fill(); c.beginPath(); c.moveTo(x - tw, yy); c.lineTo(x, yy - th); c.lineTo(x + tw, yy); c.fill(); }
    } else {
      const g = c.createRadialGradient(0, 0, r * 0.6, 0, 0, r * 1.15); g.addColorStop(0, '#000'); g.addColorStop(0.85, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g; c.beginPath(); c.arc(0, 0, r * 1.15, 0, TAU); c.fill();
    }
    // 穴の中の、もう一つの小さな穴が、一瞬「目」になる
    if (h.eyeT >= 0) {
      const e = T - h.eyeT, open = e < 0.5 ? ease(e / 0.5) : e < 2.2 ? 1 : 1 - ease((e - 2.2) / 0.5), rr = r * 0.42;
      const lx = (pointer ? pointer[0] : W / 2) - h.x, ly = (pointer ? pointer[1] : H * 0.6) - h.y;
      c.fillStyle = '#000'; c.beginPath(); c.arc(0, 0, rr * (0.3 + 0.8 * ease(e / 0.3)), 0, TAU); c.fill();
      drawEye(c, 0, 0, rr, open, lx, ly, h.iris || IRIS[0]);
    }
    c.restore();
  }
  function drawClowns(c) {
    for (const k of CLOWNS) {
      const h = k.h; let sx = 1, sy = 1, rot = k.a;
      if (h) { const d = Math.hypot(k.x - h.x, k.y - h.y), near = clamp(1 - d / (h.r * 6), 0, 1); sx = 1 - near * 0.55; sy = 1 + near * 0.9; rot = Math.atan2(h.y - k.y, h.x - k.x) + Math.PI / 2; }
      const s = M * 0.032 * k.s * (h ? clamp(Math.hypot(k.x - h.x, k.y - h.y) / (h.r * 2.2), 0.15, 1) : 1);
      c.save(); c.translate(k.x, k.y); c.rotate(rot); c.scale(sx, sy);
      c.drawImage(SPR[k.k * 2 + ((T * 4 + k.s * 10) % 2 < 1 ? 0 : 1)] || SPR[0], -s * 0.75, -s * 1.06, s * 1.5, s * 2);
      c.restore();
    }
  }
  function render() {
    dirty = false;
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (phase === 'intro' || phase === 'black' || phase === 'after') { cx.fillStyle = '#000'; cx.fillRect(0, 0, W, H); return; }
    if (phase === 'clown') {
      cx.fillStyle = '#000'; cx.fillRect(0, 0, W, H);
      const e = phaseT, fade = ease(e / 1.6), laugh = e > 1.4 && e < 4.4 ? 0.35 + 0.35 * Math.abs(Math.sin((e - 1.4) * 5)) : e >= 4.4 ? 0.7 + 0.3 * ease((e - 4.4) / 0.8) : 0.1;
      const zoom = e > 5.2 ? 1 + Math.pow((e - 5.2) / 1.3, 3) * 9 : 1, shake = e > 1.4 && e < 4.4 ? 1 : 0.3;
      drawBigClown(cx, laugh, shake, zoom, fade);
      if (e > 6.3) { cx.fillStyle = `rgba(0,0,0,${ease((e - 6.3) / 0.4).toFixed(3)})`; cx.fillRect(0, 0, W, H); }
      return;
    }
    drawSpace(cx);
    drawConstellations(cx);
    for (const h of HOLES) drawHole(cx, h);
    drawClowns(cx);
    if (phase === 'eyes') {
      const lx = pointer ? pointer[0] : W / 2, ly = pointer ? pointer[1] : H / 2;
      for (const e of EYES) { const open = ease((T - e.t0) / 0.6); cx.fillStyle = '#000'; cx.beginPath(); cx.arc(e.x, e.y, e.r * 1.25 * Math.min(1, open * 1.5), 0, TAU); cx.fill(); drawEye(cx, e.x, e.y, e.r, open, lx - e.x, ly - e.y, e.iris); }
      const dark = ease((phaseT - 7) / 2.5);
      if (dark > 0) { cx.fillStyle = `rgba(0,0,0,${dark.toFixed(3)})`; cx.fillRect(0, 0, W, H); }
    }
  }

  // =====================================================================
  // 動き
  // =====================================================================
  function setPhase(p) {
    phase = p; phaseT = 0; dirty = true;
    B.classList.toggle('trapped', p !== 'intro' && p !== 'loop');
    showTrap();
    emit(p);
  }
  function startEyes() {
    setPhase('eyes'); EYES.length = 0;
  }
  function update(dt) {
    phaseT += dt;
    if (phase === 'intro') { if (phaseT > 6) setPhase('loop'); return; }
    if (phase === 'clown') { if (phaseT > 7) setPhase('after'); return; }
    if (phase === 'black' || phase === 'after') return;
    // 星座：ときどき、ひとりでに結ばれる
    if (Math.random() < dt * 0.35 && STARS.length < 90) { const last = STARS[STARS.length - 1], x = last && Math.random() < 0.7 ? clamp(last.x + R(-M * 0.25, M * 0.25), 20, W - 20) : R(0.05, 0.95) * W, y = last && Math.random() < 0.7 ? clamp(last.y + R(-M * 0.2, M * 0.2), 20, H - 20) : R(0.05, 0.6) * H; STARS.push({ x, y, t0: T, ph: R(0, TAU) }); if (last && Math.random() < 0.7 && Math.hypot(last.x - x, last.y - y) < M * 0.4) LINKS.push([STARS.length - 2, STARS.length - 1]); }
    // 道化：いつも、どこかから流れてきて、穴へ
    const want = phase === 'eyes' ? 120 : 150 + HOLES.length * 30;
    if (CLOWNS.length < want && Math.random() < dt * 8) spawnClown(Math.random() < 0.6);
    for (const k of CLOWNS) {
      if (!k.h || !HOLES.includes(k.h)) k.h = nearestHole(k.x, k.y);
      const h = k.h; if (!h) continue;
      const dx = h.x - k.x, dy = h.y - k.y, d = Math.hypot(dx, dy) || 1;
      const pull = (h.mouth > 0.2 ? 6 : 1) * M * 0.9 / Math.max(d, h.r);
      const tang = 0.9 * Math.min(1.6, M * 0.6 / d);
      k.vx += (dx / d * pull * 40 - dy / d * tang * 40 - k.vx) * Math.min(1, dt * 1.6);
      k.vy += (dy / d * pull * 40 + dx / d * tang * 40 - k.vy) * Math.min(1, dt * 1.6);
      k.x += k.vx * dt; k.y += k.vy * dt; k.a += k.spin * dt;
      if (d < h.r * (h.mouth > 0.2 ? 1.6 : 0.8)) k.dead = true;
    }
    for (let i = CLOWNS.length - 1; i >= 0; i--) if (CLOWNS[i].dead) { CLOWNS.splice(i, 1); }
    // 穴：一周ごとに、どれか一つが口を開けて飲みこむ
    if (phase === 'loop') {
      loopT += dt;
      if (loopT > LOOP) {
        loopT = 0; loops++;
        const h = HOLES[nextHole % HOLES.length]; nextHole++;
        if (h && h.mouthT < 0) { h.mouthT = T; emit('mouth'); }
        if (loops % ADD_EVERY === 0) { if (HOLES.length < MAX_HOLES) addHole(); else startEyes(); }
      }
    }
    for (const h of HOLES) {
      h.r = h.base * (1 + 0.06 * Math.sin(T * 1.1 + h.ph));
      if (h.mouthT >= 0) {
        const e = T - h.mouthT;
        h.mouth = e < 0.9 ? ease(e / 0.9) : e < 2.2 ? 1 : 1 - ease((e - 2.2) / 0.25);
        if (e > 2.2 && e < 2.5) h.r = h.base * (1 - 0.35 * ease((e - 2.2) / 0.3));
        if (e > 2.5 && !h.gulped) { h.gulped = true; emit('gulp'); }
        if (e > 2.9) { h.r = h.base * lerp(0.65, 1, ease((e - 2.9) / 1.5)); }
        if (e > 3.1 && h.eyeT < 0) { h.eyeT = T; h.iris = pick(IRIS); emit('eye'); }
        if (e > 6.5) { h.mouthT = -1; h.gulped = false; h.mouth = 0; }
      }
      if (h.eyeT >= 0 && T - h.eyeT > 3) h.eyeT = -1;
    }
    // 目で埋まる
    if (phase === 'eyes') {
      if (phaseT < 7 && Math.random() < dt * (6 + phaseT * 14)) { const r = M * R(0.03, 0.09); EYES.push({ x: R(0, W), y: R(0, H), r, t0: T, iris: pick(IRIS) }); if (EYES.length % 10 === 0) emit('eyes', EYES.length); }
      if (phaseT > 9.6) setPhase('black');
    }
  }

  // =====================================================================
  // 選ぶ（画面の上に、うすい文字のボタン）
  // =====================================================================
  let trap = null;
  function btn(label, fn, cls) { const b = D.createElement('button'); b.type = 'button'; b.textContent = label; if (cls) b.className = cls; b.addEventListener('click', fn); return b; }
  function showTrap() {
    if (!trap) { trap = D.createElement('div'); trap.id = 'trap'; trap.setAttribute('role', 'group'); B.appendChild(trap); }
    while (trap.firstChild) trap.removeChild(trap.firstChild);
    trap.className = '';
    if (phase === 'intro') {
      const p = D.createElement('p'); p.className = 'trap-intro'; p.textContent = L('これは、待てない人間へのアンチテーゼです。', 'This is an antithesis to people who cannot wait.'); trap.appendChild(p);
      trap.className = 'on intro'; return;
    }
    if (phase === 'black') {
      trap.className = 'on choose';
      const row = D.createElement('div'); row.className = 'trap-row';
      row.appendChild(btn(L('楽しい', 'Fun'), () => pickChoice('fun'), 'trap-c1'));
      row.appendChild(btn(L('楽しい', 'Fun'), () => pickChoice('fun'), 'trap-c2'));
      row.appendChild(btn(L('楽しくない', 'Not fun'), () => pickChoice('notfun'), 'trap-c3'));
      trap.appendChild(row); setTimeout(() => { const f = trap.querySelector('button'); if (f) f.focus(); }, 1200); return;
    }
    if (phase === 'after') {
      trap.className = 'on after';
      const p = D.createElement('p'); p.className = 'trap-say';
      p.textContent = choice === 'fun' ? L('また会おうね', 'See you again') : L('僕は楽しかったよ', 'I had fun'); trap.appendChild(p);
      const row = D.createElement('div'); row.className = 'trap-row';
      if (choice === 'fun') row.appendChild(btn(L('帰る', 'Go home'), back));
      else { row.appendChild(btn(L('また会う', 'See you again'), back)); row.appendChild(btn(L('もう会わない', 'Never again'), back)); }
      trap.appendChild(row); setTimeout(() => { const f = trap.querySelector('button'); if (f) f.focus(); }, 1500); return;
    }
  }
  function pickChoice(c) { choice = c; emit('choose', c === 'fun' ? 1 : 0); setPhase('clown'); emit('laugh'); }
  // どのボタンを選んでも、目と暗闇へ戻る（抜け出すのは、左上の「吉岡美術館」だけ）
  function back() { emit('back'); startEyes(); }

  // =====================================================================
  // 触れる
  // =====================================================================
  cv.addEventListener('pointermove', (e) => { pointer = [e.clientX, e.clientY]; });
  cv.addEventListener('pointerdown', (e) => {
    if (e.button && e.button !== 0) return;
    pointer = [e.clientX, e.clientY];
    if (phase !== 'loop' && phase !== 'eyes') return;
    const h = HOLES.find((q) => Math.hypot(q.x - e.clientX, q.y - e.clientY) < q.r * 1.4);
    if (h && phase === 'loop') { if (h.mouthT < 0) { h.mouthT = T; emit('mouth'); } return; }
    const last = STARS[STARS.length - 1];
    STARS.push({ x: e.clientX, y: e.clientY, t0: T, ph: R(0, TAU) });
    if (last && T - last.t0 < 3) LINKS.push([STARS.length - 2, STARS.length - 1]);
    emit('star'); dirty = true;
  });

  // =====================================================================
  // ボタン
  // =====================================================================
  let notice = null;
  function showNotice(msg, ms) { const n = $('notice'); if (!n) return; n.textContent = msg; n.classList.add('on'); clearTimeout(notice); notice = setTimeout(() => n.classList.remove('on'), ms || 8000); }
  const pauseBtn = $('pause');
  const setPaused = (v) => { paused = v; if (pauseBtn) { pauseBtn.setAttribute('aria-pressed', String(v)); pauseBtn.textContent = v ? L('動きを再開する', 'Resume') : L('動きを止める', 'Pause'); } last = 0; dirty = true; };
  if (pauseBtn) pauseBtn.addEventListener('click', () => setPaused(!paused));
  const addBtn = $('add'); if (addBtn) addBtn.addEventListener('click', () => { if (phase !== 'loop') return; STARS.push({ x: R(0.1, 0.9) * W, y: R(0.1, 0.7) * H, t0: T, ph: R(0, TAU) }); emit('star'); dirty = true; });
  const speedBtn = $('speed');
  if (speedBtn) speedBtn.addEventListener('click', () => { const SP = [1, 1.25, 1.5, 2]; speed = SP[(SP.indexOf(speed) + 1) % SP.length]; speedBtn.textContent = speed === 1 ? L('速さ：ふつう', 'Speed: normal') : L(`速さ：×${speed}`, `Speed: ×${speed}`); speedBtn.setAttribute('aria-pressed', String(speed !== 1)); });
  const restart = $('restart'); if (restart) restart.addEventListener('click', () => { if (B.classList.contains('trapped')) return; seed(); setPhase('loop'); });
  const textBtn = $('textBtn'), textSec = $('text');
  if (textBtn && textSec) textBtn.addEventListener('click', () => { const open = !textSec.classList.contains('on'); textSec.classList.toggle('on', open); textBtn.setAttribute('aria-expanded', String(open)); });
  const qSel = $('quality'); if (qSel) qSel.addEventListener('change', (e) => { quality = e.target.value; resize(); });
  const imm = $('immerse'); if (imm) imm.addEventListener('click', () => B.classList.add('immersive'));
  const rest = $('restore'); if (rest) rest.addEventListener('click', () => B.classList.remove('immersive'));
  D.addEventListener('keydown', (e) => { if (e.key === 'Escape') B.classList.remove('immersive'); });

  // =====================================================================
  // はじまり
  // =====================================================================
  function resize() {
    const ow = W, oh = H;
    W = Math.max(1, G.innerWidth); H = Math.max(1, G.innerHeight);
    const dev = G.devicePixelRatio || 1;
    dpr = quality === 'eco' ? 1 : quality === 'high' ? Math.min(dev, 2.5) : Math.min(dev, 1.6);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    M = Math.min(W, H) * 0.85 + Math.max(W, H) * 0.12;
    if (ow > 1) { const fx = W / ow, fy = H / oh; for (const a of [HOLES, CLOWNS, STARS, EYES]) for (const p of a) { p.x *= fx; p.y *= fy; } }
    buildStars(); dirty = true;
  }
  function seed() {
    HOLES.length = 0; CLOWNS.length = 0; STARS.length = 0; LINKS.length = 0; EYES.length = 0;
    loops = 0; loopT = 0; nextHole = 0; T = 0;
    addHole();
    for (let i = 0; i < 50; i++) spawnClown(false);
    for (let i = 0; i < 24; i++) { const x = R(0.05, 0.95) * W, y = R(0.05, 0.7) * H; STARS.push({ x, y, t0: -1, ph: R(0, TAU) }); if (i % 4 && i) LINKS.push([i - 1, i]); }
  }
  function frame(now) {
    requestAnimationFrame(frame);
    if (D.hidden) { last = 0; return; }
    let dt = last ? (now - last) / 1000 : 0; last = now; dt = Math.min(dt, 0.05) * speed;
    if (paused) { if (dirty) render(); return; }
    T += dt; update(dt); render();
  }
  G.addEventListener('resize', resize);
  buildSprites(); buildSmoke(); resize(); seed();
  function begin() {
    setPhase('intro');
    if (reduce) { setPaused(true); phase = 'loop'; B.classList.remove('trapped'); showTrap(); render(); showNotice(L('動きを減らす設定に合わせて、止めた状態で表示しています。「動きを再開する」で動きます。', 'Shown paused to match your reduced-motion setting. Press “Resume” to start.'), 12000); }
    else setPaused(false);
  }
  const gate = $('gate');
  if (gate && B.dataset.wing === 'poison') {
    B.classList.add('gated'); gate.hidden = false; render();
    $('gateEnter').addEventListener('click', () => { gate.hidden = true; B.classList.remove('gated'); begin(); if (pauseBtn) pauseBtn.focus(); });
    $('gateEnter').focus();
  } else begin();
  requestAnimationFrame(frame);
})();
