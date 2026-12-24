// 吉岡美術館 毒の棟 P-06 闇の深呼吸の間
// 台に立てかけた古い風景画。絵の下に「吸って（4）・止めて（7）・吐いて（8）」の案内が出て、絵も一緒に息をする。
// 息の速さは、ふつう → だんだん速く → ゆっくり → ふつう、と変わる。そのあいだに：
//   絵の中の人が一瞬、背中を反らせて奇妙に伸び、もとに戻る／絵の内側から二つの手が押しつけられ、べちゃっと落ちる／
//   絵の中で朝日がまぶしく（いつもの三倍）輝く
// 4回の呼吸のあと：布団が落ちてきて絵をおおい、絵と台がうしろへ倒れる。うしろには、まぶしい朝日と青空の窓。
//   小鳥が降りてきて、こちらを見て、羽を広げる。不気味な大きな手が小鳥をつかんで引きこむ。手が一つこちらへ飛んできて、画面に貼りつき、真っ暗に。
//   「小鳥を助ける」「トップへ」。助けるを選ぶと、絵の隅の小鳥を、人が来る前に指で絵の外へ逃がす遊び（4回）。
//   4回助けると、小鳥はかわいく鳴いて青空へ飛んでいき、青空だけが残る（止まらずに続く）
// 2D の canvas だけで描く。外部の読み込み・保存・通信はない。HTML 文字列の差しこみは使わない。点滅はしない。血の描写はない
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
  const emit = (t, v) => { try { G.dispatchEvent(new CustomEvent('mu-dark', { detail: { t, v: v || 0 } })); } catch (e) { } };
  function rng(seed) { let s = (seed * 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

  let W = 1, H = 1, dpr = 1, quality = 'auto';
  let T = 0, last = 0, paused = true, speed = 1, dirty = true;
  // 4-7-8 の呼吸。1回目ふつう、2回目はだんだん速く、3回目はゆっくり、4回目ふつう
  const CYCLES = [[4, 7, 8], [3.4, 5, 4.4], [5.6, 9.5, 11], [4, 7, 8]];
  const STEPS = [];
  (function () { let t = 0; CYCLES.forEach((c, ci) => c.forEach((d, pi) => { STEPS.push({ ci, pi, t0: t, d }); t += d; })); STEPS.total = t; })();
  // 場面：breath（呼吸）→ finale（布団・窓・小鳥・手）→ choose（選ぶ）→ game（小鳥を助ける）→ sky（青空）
  let phase = 'breath', pt = 0;
  let F = null; // 額と台の位置
  const DENTS = [], SPLASH = [];
  let ART = null;
  const game = { round: 0, bird: null, human: null, drag: null, saved: 0, fail: -1, flyT: -1 };

  // =====================================================================
  // 配置
  // =====================================================================
  function layout() {
    const port = W / H < 0.9;
    const fw = port ? W * 0.78 : Math.min(W * 0.46, H * 0.6 * 1.3), fh = fw / 1.3;
    const fx = (W - fw) / 2, fy = port ? H * 0.2 : H * 0.12;
    const floor = fy + fh + (port ? H * 0.2 : H * 0.22);
    F = { x: fx, y: fy, w: fw, h: fh, b: fw * 0.075, floor, port };
    F.in = { x: fx + F.b, y: fy + F.b, w: fw - F.b * 2, h: fh - F.b * 2 };
    // 窓は、絵のうしろ（絵が倒れると見える）
    F.win = { x: fx + fw * 0.08, y: fy + fh * 0.02, w: fw * 0.84, h: fh * 0.9 };
    buildArt();
  }
  // 風景画（丘・一本の木・川・空）。筆の跡とひび割れを、一度だけ描いておく
  function buildArt() {
    const w = Math.max(10, Math.round(F.in.w * dpr)), h = Math.max(10, Math.round(F.in.h * dpr));
    if (!ART) ART = D.createElement('canvas');
    ART.width = w; ART.height = h;
    const c = ART.getContext('2d'), r = rng(21); c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const iw = F.in.w, ih = F.in.h;
    let g = c.createLinearGradient(0, 0, 0, ih * 0.6); g.addColorStop(0, '#5c5a78'); g.addColorStop(0.55, '#b88f86'); g.addColorStop(1, '#e2bf8e');
    c.fillStyle = g; c.fillRect(0, 0, iw, ih);
    // 遠い丘
    c.fillStyle = '#6f7a6a'; c.beginPath(); c.moveTo(0, ih * 0.6); c.quadraticCurveTo(iw * 0.3, ih * 0.48, iw * 0.6, ih * 0.56); c.quadraticCurveTo(iw * 0.85, ih * 0.6, iw, ih * 0.54); c.lineTo(iw, ih); c.lineTo(0, ih); c.closePath(); c.fill();
    // 手前の丘
    g = c.createLinearGradient(0, ih * 0.55, 0, ih); g.addColorStop(0, '#5f6b3c'); g.addColorStop(1, '#2e3a1c');
    c.fillStyle = g; c.beginPath(); c.moveTo(0, ih * 0.72); c.quadraticCurveTo(iw * 0.45, ih * 0.5, iw, ih * 0.68); c.lineTo(iw, ih); c.lineTo(0, ih); c.closePath(); c.fill();
    // 川
    c.strokeStyle = '#8fa6b0'; c.lineWidth = ih * 0.035; c.lineCap = 'round'; c.beginPath(); c.moveTo(iw * 0.05, ih); c.quadraticCurveTo(iw * 0.4, ih * 0.82, iw * 0.3, ih * 0.72); c.stroke();
    // 一本の木
    const tx = iw * 0.28, ty = ih * 0.6;
    c.fillStyle = '#3a2a1e'; c.fillRect(tx - iw * 0.008, ty - ih * 0.1, iw * 0.016, ih * 0.1);
    for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(${40 + r() * 30 | 0},${60 + r() * 30 | 0},${30 + r() * 20 | 0},.8)`; c.beginPath(); c.arc(tx + (r() - 0.5) * iw * 0.12, ty - ih * 0.18 + (r() - 0.5) * ih * 0.16, iw * 0.025, 0, TAU); c.fill(); }
    // 筆の跡
    for (let i = 0; i < 900; i++) { const x = r() * iw, y = r() * ih, l = 4 + r() * 14, a = r() * 0.6 - 0.3; c.strokeStyle = `rgba(${r() < 0.5 ? '255,240,210' : '30,20,10'},${(0.04 + r() * 0.06).toFixed(3)})`; c.lineWidth = 1 + r() * 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); }
    // 古いニスのひび
    c.strokeStyle = 'rgba(40,25,15,.22)'; c.lineWidth = 0.6;
    for (let i = 0; i < 70; i++) { let x = r() * iw, y = r() * ih; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - 0.5) * 18; y += (r() - 0.5) * 18; c.lineTo(x, y); } c.stroke(); }
    g = c.createRadialGradient(iw / 2, ih / 2, Math.min(iw, ih) * 0.3, iw / 2, ih / 2, Math.hypot(iw, ih) * 0.6); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(40,20,0,.45)');
    c.fillStyle = g; c.fillRect(0, 0, iw, ih);
  }

  // =====================================================================
  // 呼吸のいま
  // =====================================================================
  function breathNow() {
    if (phase !== 'breath') return { ci: 3, pi: 2, k: 1, b: 0, left: 0 };
    let s = STEPS[STEPS.length - 1];
    for (const q of STEPS) if (pt >= q.t0 && pt < q.t0 + q.d) { s = q; break; }
    const k = clamp((pt - s.t0) / s.d, 0, 1);
    const b = s.pi === 0 ? ease(k) : s.pi === 1 ? 1 : 1 - ease(k);
    return { ci: s.ci, pi: s.pi, k, b, left: Math.max(0, Math.ceil(s.d - (pt - s.t0))), step: s };
  }
  // 出来事の時刻（呼吸の何回目の、どこで）
  const at = (ci, pi, frac) => { const s = STEPS.find((q) => q.ci === ci && q.pi === pi); return s.t0 + s.d * (frac || 0); };
  const EV = { stretch: () => at(0, 1, 0.25), handsIn: () => at(1, 0, 0), handsFall: () => at(1, 2, 0.1), sun: () => at(2, 0, 0.2), sunEnd: () => at(2, 2, 0.7) };

  // =====================================================================
  // 描く：部屋・台・額・絵
  // =====================================================================
  function drawRoom(c, sunlit) {
    let g = c.createLinearGradient(0, 0, 0, F.floor); g.addColorStop(0, '#0b0809'); g.addColorStop(1, '#1a1214');
    c.fillStyle = g; c.fillRect(0, 0, W, F.floor);
    g = c.createLinearGradient(0, F.floor, 0, H); g.addColorStop(0, '#1d1410'); g.addColorStop(1, '#090605');
    c.fillStyle = g; c.fillRect(0, F.floor, W, H - F.floor);
    c.strokeStyle = 'rgba(80,50,30,.25)'; c.lineWidth = 1; for (let y = F.floor + 14; y < H; y += 18 + (y - F.floor) * 0.1) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
    // 窓（絵のうしろ。ふだんは絵で見えない）
    drawWindow(c, sunlit);
    // 絵画灯の光
    const lg = c.createRadialGradient(W / 2, F.y - F.h * 0.05, 0, W / 2, F.y + F.h * 0.4, F.w * 0.9); lg.addColorStop(0, 'rgba(255,220,160,.12)'); lg.addColorStop(1, 'rgba(255,220,160,0)');
    c.fillStyle = lg; c.fillRect(0, 0, W, F.floor);
  }
  function drawWindow(c, sunlit) {
    const w = F.win;
    c.fillStyle = '#2a2220'; c.fillRect(w.x - 12, w.y - 12, w.w + 24, w.h + 30);
    c.save(); c.beginPath(); c.rect(w.x, w.y, w.w, w.h); c.clip();
    let g = c.createLinearGradient(0, w.y, 0, w.y + w.h); g.addColorStop(0, '#2f7fe0'); g.addColorStop(0.6, '#79b9f2'); g.addColorStop(1, '#cfe8fb');
    c.fillStyle = g; c.fillRect(w.x, w.y, w.w, w.h);
    for (let i = 0; i < 4; i++) { const cx0 = w.x + ((i * 0.31 + T * 0.01) % 1.2 - 0.1) * w.w, cy0 = w.y + w.h * (0.3 + i * 0.12); c.fillStyle = 'rgba(255,255,255,.85)'; for (let k = 0; k < 5; k++) { c.beginPath(); c.arc(cx0 + k * w.w * 0.035, cy0 + Math.sin(k) * w.h * 0.02, w.w * (0.03 + (k % 2) * 0.015), 0, TAU); c.fill(); } }
    const sx = w.x + w.w * 0.7, sy = w.y + w.h * 0.28, sr = w.w * 0.06;
    g = c.createRadialGradient(sx, sy, 0, sx, sy, w.w * 0.6); g.addColorStop(0, 'rgba(255,255,240,1)'); g.addColorStop(0.08, 'rgba(255,250,220,.95)'); g.addColorStop(0.3, 'rgba(255,240,200,.35)'); g.addColorStop(1, 'rgba(255,240,200,0)');
    c.fillStyle = g; c.fillRect(w.x, w.y, w.w, w.h);
    c.fillStyle = '#fffef4'; c.beginPath(); c.arc(sx, sy, sr, 0, TAU); c.fill();
    c.restore();
    c.fillStyle = '#e9e2d4'; c.fillRect(w.x + w.w / 2 - 5, w.y, 10, w.h); c.fillRect(w.x, w.y + w.h * 0.5 - 5, w.w, 10);
    c.fillStyle = '#d9d0bf'; c.fillRect(w.x - 20, w.y + w.h, w.w + 40, 16); // 窓台
    if (sunlit > 0) { c.save(); c.globalCompositeOperation = 'lighter'; const sg = c.createLinearGradient(w.x, w.y, w.x + w.w * 0.4, H); sg.addColorStop(0, `rgba(255,240,200,${(0.25 * sunlit).toFixed(3)})`); sg.addColorStop(1, 'rgba(255,240,200,0)'); c.fillStyle = sg; c.beginPath(); c.moveTo(w.x, w.y + w.h); c.lineTo(w.x + w.w, w.y + w.h); c.lineTo(w.x + w.w * 1.3, H); c.lineTo(w.x - w.w * 0.2, H); c.closePath(); c.fill(); c.restore(); }
  }
  // 台（イーゼル）と額と絵。fall は 0〜1（うしろへ倒れる）
  function drawEasel(c, br, fall, futon) {
    const fx = F.x, fy = F.y, fw = F.w, fh = F.h;
    c.save();
    if (fall > 0) {
      // 台の足もとを軸に、うしろへ倒れる（正面から見ると、縦につぶれて下がる）
      const k = ease(fall), sy = Math.cos(k * Math.PI * 0.5);
      c.translate(0, F.floor); c.scale(1, Math.max(0.02, sy)); c.translate(0, -F.floor);
      c.globalAlpha = 1 - ease((fall - 0.85) / 0.15);
    }
    // 台
    c.strokeStyle = '#3b2616'; c.lineWidth = fw * 0.02; c.lineCap = 'round';
    c.beginPath(); c.moveTo(fx + fw * 0.2, fy + fh * 0.6); c.lineTo(fx + fw * 0.12, F.floor); c.moveTo(fx + fw * 0.8, fy + fh * 0.6); c.lineTo(fx + fw * 0.88, F.floor); c.moveTo(W / 2, fy - fh * 0.04); c.lineTo(W / 2, F.floor - 4); c.stroke();
    c.fillStyle = '#4a311c'; c.fillRect(fx + fw * 0.08, fy + fh + 4, fw * 0.84, fw * 0.025);
    // 額
    const fg = c.createLinearGradient(fx, fy, fx + fw, fy + fh); fg.addColorStop(0, '#8a6a2a'); fg.addColorStop(0.3, '#e0c070'); fg.addColorStop(0.6, '#9a7630'); fg.addColorStop(1, '#5a421a');
    c.fillStyle = fg; c.fillRect(fx, fy, fw, fh);
    c.strokeStyle = 'rgba(60,40,10,.6)'; c.lineWidth = 2; for (let i = 1; i < 4; i++) c.strokeRect(fx + F.b * i / 4, fy + F.b * i / 4, fw - F.b * i / 2, fh - F.b * i / 2);
    // 絵（息にあわせて、ふくらむ）
    const n = F.in, sc = 1 + 0.025 * br;
    c.save(); c.beginPath(); c.rect(n.x, n.y, n.w, n.h); c.clip();
    c.translate(n.x + n.w / 2, n.y + n.h / 2); c.scale(sc, sc); c.translate(-(n.x + n.w / 2), -(n.y + n.h / 2));
    c.drawImage(ART, n.x, n.y, n.w, n.h);
    drawSunInArt(c, n);
    if (phase === 'breath' || phase === 'finale') drawFigure(c, n);
    // ふくらみの光
    const bg = c.createRadialGradient(n.x + n.w * 0.45, n.y + n.h * 0.45, 0, n.x + n.w / 2, n.y + n.h / 2, n.w * 0.7); bg.addColorStop(0, `rgba(255,240,220,${(0.08 * br).toFixed(3)})`); bg.addColorStop(1, 'rgba(0,0,0,' + (0.15 * br).toFixed(3) + ')');
    c.fillStyle = bg; c.fillRect(n.x, n.y, n.w, n.h);
    // 押したところが、肌のようにへこむ
    for (const d of DENTS) { const a = 1 - (T - d.t0) / 2.4; if (a <= 0) continue; const rr = n.w * 0.08 * (1 + (1 - a) * 0.4); const dg = c.createRadialGradient(d.x, d.y, 0, d.x, d.y, rr); dg.addColorStop(0, `rgba(20,0,0,${(0.35 * a).toFixed(3)})`); dg.addColorStop(0.7, `rgba(255,220,200,${(0.12 * a).toFixed(3)})`); dg.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = dg; c.fillRect(d.x - rr, d.y - rr, rr * 2, rr * 2); c.strokeStyle = `rgba(180,20,30,${(0.5 * a).toFixed(3)})`; c.lineWidth = 1; for (let i = 0; i < 5; i++) { const an = i * 1.3 + d.x; c.beginPath(); c.moveTo(d.x, d.y); c.lineTo(d.x + Math.cos(an) * rr * 1.3, d.y + Math.sin(an) * rr * 1.3); c.stroke(); } }
    drawHands(c, n);
    c.restore();
    // 布団（落ちてきて、絵をおおう）
    if (futon > 0) drawFuton(c, futon);
    c.restore();
  }
  function drawSunInArt(c, n) {
    // 3回目の呼吸で、絵の中の朝日が、いつもの三倍まぶしく輝く
    const s0 = EV.sun(), s1 = EV.sunEnd(), k = phase === 'breath' ? (pt < s0 ? 0 : pt < s1 ? ease((pt - s0) / 4) : 1 - ease((pt - s1) / 3)) : 0;
    if (k <= 0.001) return;
    const sx = n.x + n.w * 0.68, sy = n.y + n.h * (0.62 - 0.25 * k), r = n.w * 0.05;
    c.save(); c.globalCompositeOperation = 'lighter';
    let g = c.createLinearGradient(0, n.y, 0, n.y + n.h); g.addColorStop(0, `rgba(255,220,160,${(0.35 * k).toFixed(3)})`); g.addColorStop(1, `rgba(255,170,90,${(0.15 * k).toFixed(3)})`); c.fillStyle = g; c.fillRect(n.x, n.y, n.w, n.h);
    g = c.createRadialGradient(sx, sy, 0, sx, sy, n.w * 0.8); g.addColorStop(0, `rgba(255,255,240,${k.toFixed(3)})`); g.addColorStop(0.1, `rgba(255,245,200,${(0.9 * k).toFixed(3)})`); g.addColorStop(0.35, `rgba(255,210,140,${(0.4 * k).toFixed(3)})`); g.addColorStop(1, 'rgba(255,200,120,0)');
    c.fillStyle = g; c.fillRect(n.x, n.y, n.w, n.h);
    for (let i = 0; i < 12; i++) { const a = i * TAU / 12 + T * 0.05; c.strokeStyle = `rgba(255,250,220,${(0.3 * k).toFixed(3)})`; c.lineWidth = r * 0.3; c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx + Math.cos(a) * n.w * 0.6, sy + Math.sin(a) * n.w * 0.6); c.stroke(); }
    c.fillStyle = `rgba(255,255,250,${k.toFixed(3)})`; c.beginPath(); c.arc(sx, sy, r, 0, TAU); c.fill();
    c.restore();
  }
  function sunGlareOutside(c) {
    const s0 = EV.sun(), s1 = EV.sunEnd(), k = phase === 'breath' ? (pt < s0 ? 0 : pt < s1 ? ease((pt - s0) / 4) : 1 - ease((pt - s1) / 3)) : 0;
    if (k <= 0.001) return;
    const n = F.in, sx = n.x + n.w * 0.68, sy = n.y + n.h * (0.62 - 0.25 * k);
    c.save(); c.globalCompositeOperation = 'lighter';
    const g = c.createRadialGradient(sx, sy, 0, sx, sy, Math.max(W, H) * 0.8); g.addColorStop(0, `rgba(255,240,200,${(0.5 * k).toFixed(3)})`); g.addColorStop(0.2, `rgba(255,220,160,${(0.2 * k).toFixed(3)})`); g.addColorStop(1, 'rgba(255,200,140,0)');
    c.fillStyle = g; c.fillRect(0, 0, W, H); c.restore();
  }
  // 絵の中の人（丘の上）。1回目の呼吸の「止めて」で、一瞬、背中を反らせて奇妙に伸びる
  function drawFigure(c, n, extra) {
    const s0 = EV.stretch(), e = phase === 'breath' ? pt - s0 : -1, bend = e > 0 && e < 3.2 ? Math.sin(clamp(e / 3.2, 0, 1) * Math.PI) : 0;
    const x = extra ? extra.x : n.x + n.w * 0.62, y = extra ? extra.y : n.y + n.h * 0.57, s = extra ? extra.s : n.h * 0.16;
    c.save(); c.translate(x, y);
    c.fillStyle = '#120c0a'; c.strokeStyle = '#120c0a'; c.lineCap = 'round';
    c.lineWidth = s * 0.07; c.beginPath(); c.moveTo(-s * 0.06, 0); c.lineTo(-s * 0.08, -s * 0.4); c.moveTo(s * 0.06, 0); c.lineTo(s * 0.08, -s * 0.4); c.stroke();
    c.translate(0, -s * 0.4); c.rotate(-bend * 1.5);
    c.beginPath(); c.moveTo(-s * 0.12, 0); c.lineTo(s * 0.12, 0); c.lineTo(s * 0.09, -s * 0.45); c.lineTo(-s * 0.09, -s * 0.45); c.closePath(); c.fill();
    c.lineWidth = s * 0.05; c.beginPath(); c.moveTo(-s * 0.09, -s * 0.4); c.lineTo(-s * 0.12 - bend * s * 0.25, s * 0.15 + bend * s * 0.1); c.moveTo(s * 0.09, -s * 0.4); c.lineTo(s * 0.12 + bend * s * 0.25, s * 0.15 + bend * s * 0.1); c.stroke();
    c.translate(0, -s * 0.45); c.rotate(-bend * 1.4);
    c.beginPath(); c.lineWidth = s * 0.05; c.moveTo(0, 0); c.lineTo(0, -s * 0.08); c.stroke();
    c.beginPath(); c.ellipse(0, -s * 0.15, s * 0.07, s * 0.09, 0, 0, TAU); c.fill();
    c.restore();
  }
  // 絵の内側から押しつけられる、二つの手。やがて、べちゃっと落ちる
  function drawHands(c, n) {
    if (phase !== 'breath') return;
    const t0 = EV.handsIn(), t1 = EV.handsFall(); if (pt < t0) return;
    const inK = ease((pt - t0) / 2), fallE = pt - t1, drop = fallE > 0 ? Math.min(1, Math.pow(fallE / 0.9, 2)) : 0;
    const splat = fallE > 0.9 ? ease((fallE - 0.9) / 0.2) : 0, gone = fallE > 2.6 ? ease((fallE - 2.6) / 1.5) : 0;
    if (gone >= 1) return;
    for (const sd of [-1, 1]) {
      const hx = n.x + n.w * (0.5 + sd * 0.17), hy0 = n.y + n.h * 0.35, hy = lerp(hy0, n.y + n.h * 0.93, drop) + (pt - t0) * n.h * 0.004, s = n.w * 0.12 * inK;
      c.save(); c.translate(hx, hy); c.scale(1 + splat * 0.5, 1 - splat * 0.65); c.rotate(sd * 0.15);
      c.globalAlpha = (1 - gone) * 0.9;
      const g = c.createRadialGradient(0, 0, 0, 0, 0, s); g.addColorStop(0, 'rgba(235,215,200,.95)'); g.addColorStop(1, 'rgba(180,150,130,.6)');
      c.fillStyle = g; c.beginPath(); c.ellipse(0, s * 0.15, s * 0.45, s * 0.5, 0, 0, TAU); c.fill();
      for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * 0.32 + (i === 0 ? -0.5 : 0) * sd, l = s * (i === 0 ? 0.55 : 0.85 - Math.abs(i - 2) * 0.08); c.save(); c.rotate(a + Math.PI / 2); c.beginPath(); c.ellipse(0, -s * 0.25 - l * 0.5, s * 0.08, l * 0.5, 0, 0, TAU); c.fill(); c.restore(); }
      c.restore();
    }
    // べちゃっ：絵の具のしぶき
    if (splat > 0 && !drawHands.splashed) { drawHands.splashed = true; for (let i = 0; i < 30; i++) SPLASH.push({ x: n.x + n.w * (0.5 + (i % 2 ? 0.17 : -0.17)), y: n.y + n.h * 0.93, vx: R(-120, 120), vy: R(-180, -30), r: R(1.5, 4), age: 0, col: Math.random() < 0.5 ? '#8a3a2a' : '#d8c8b0' }); emit('splat'); }
  }
  function drawFuton(c, k) {
    const fx = F.x - F.w * 0.06, fw = F.w * 1.12, top = lerp(-F.h * 1.3, F.y - F.h * 0.06, ease(Math.min(1, k / 0.7))), len = F.h * 1.25;
    const bounce = k > 0.7 && k < 1 ? Math.sin((k - 0.7) / 0.3 * Math.PI) * F.h * 0.03 : 0;
    c.save(); c.translate(0, top + bounce);
    const g = c.createLinearGradient(fx, 0, fx + fw, len); g.addColorStop(0, '#7d3b4a'); g.addColorStop(1, '#4a2030');
    c.fillStyle = g; c.beginPath(); c.moveTo(fx, 0); c.lineTo(fx + fw, 0); c.lineTo(fx + fw + F.w * 0.02, len * 0.95); for (let i = 8; i >= 0; i--) c.quadraticCurveTo(fx + fw * (i + 0.5) / 8, len * (1.02 + 0.03 * Math.sin(i * 2)), fx + fw * i / 8, len * (0.97 + 0.02 * Math.sin(i))); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(240,220,200,.35)'; c.lineWidth = 1.4; c.setLineDash([6, 5]);
    for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(fx, len * i / 6); c.lineTo(fx + fw, len * i / 6); c.stroke(); }
    for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(fx + fw * i / 6, 0); c.lineTo(fx + fw * i / 6, len * 0.95); c.stroke(); }
    c.setLineDash([]);
    c.fillStyle = 'rgba(240,200,120,.45)'; for (let i = 0; i < 12; i++) { const x = fx + fw * ((i % 4) + 0.5) / 4, y = len * (Math.floor(i / 4) + 0.5) / 3.2; c.beginPath(); for (let k2 = 0; k2 < 5; k2++) { const a = k2 * TAU / 5; c.lineTo(x + Math.cos(a) * F.w * 0.03, y + Math.sin(a) * F.w * 0.03); } c.fill(); }
    c.restore();
  }
  // 小鳥（丸くてかわいい）
  function drawBird(c, x, y, s, look, wings, dir) {
    c.save(); c.translate(x, y); c.scale(dir || 1, 1);
    if (wings > 0) { c.fillStyle = '#6fb6e8'; for (const sd of [-1, 1]) { c.save(); c.rotate(sd * (0.3 + wings * 1.1)); c.beginPath(); c.ellipse(sd * s * 0.4, -s * 0.15, s * 0.5, s * 0.22, sd * -0.4, 0, TAU); c.fill(); c.restore(); } }
    const g = c.createRadialGradient(-s * 0.15, -s * 0.2, 0, 0, 0, s * 0.6); g.addColorStop(0, '#bfe6ff'); g.addColorStop(1, '#4f9bd6');
    c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, s * 0.55, s * 0.48, 0, 0, TAU); c.fill();
    c.fillStyle = '#ffe08a'; c.beginPath(); c.ellipse(s * 0.05, s * 0.15, s * 0.32, s * 0.26, 0, 0, TAU); c.fill();
    c.fillStyle = '#3f7fb5'; c.beginPath(); c.moveTo(-s * 0.45, 0); c.lineTo(-s * 0.85, -s * 0.15); c.lineTo(-s * 0.8, s * 0.12); c.closePath(); c.fill();
    const hx = s * 0.32 + look * s * 0.05;
    c.fillStyle = '#f0a03a'; c.beginPath(); c.moveTo(hx + s * 0.2, -s * 0.12); c.lineTo(hx + s * 0.38, -s * 0.06); c.lineTo(hx + s * 0.2, 0); c.closePath(); c.fill();
    c.fillStyle = '#111'; c.beginPath(); c.arc(hx + s * (0.05 + look * 0.04), -s * 0.15, s * 0.07, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(hx + s * (0.07 + look * 0.04), -s * 0.17, s * 0.025, 0, TAU); c.fill();
    c.fillStyle = 'rgba(255,140,150,.6)'; c.beginPath(); c.ellipse(hx + s * 0.02, -s * 0.02, s * 0.07, s * 0.04, 0, 0, TAU); c.fill();
    c.strokeStyle = '#c07a2a'; c.lineWidth = Math.max(1, s * 0.05); c.beginPath(); c.moveTo(-s * 0.08, s * 0.45); c.lineTo(-s * 0.1, s * 0.6); c.moveTo(s * 0.12, s * 0.45); c.lineTo(s * 0.14, s * 0.6); c.stroke();
    c.restore();
  }
  // 不気味な大きな手（青白く、指が長い）。grip は 0〜1（にぎる）
  function drawBigHand(c, x, y, s, rot, grip, palmOut) {
    c.save(); c.translate(x, y); c.rotate(rot);
    const g = c.createLinearGradient(0, s * 0.8, 0, -s); g.addColorStop(0, '#8f8a86'); g.addColorStop(1, '#ddd6cf');
    c.fillStyle = g; c.strokeStyle = 'rgba(60,40,40,.5)'; c.lineWidth = Math.max(1, s * 0.01);
    c.beginPath(); c.moveTo(-s * 0.3, s * 1.2); c.lineTo(-s * 0.32, s * 0.2); c.quadraticCurveTo(0, s * 0.05, s * 0.32, s * 0.2); c.lineTo(s * 0.3, s * 1.2); c.closePath(); c.fill(); c.stroke();
    for (let i = 0; i < 5; i++) {
      const base = -s * 0.3 + i * s * 0.15, len = s * (i === 0 ? 0.55 : i === 4 ? 0.75 : 1.05), a = (i === 0 ? -0.7 : (i - 2.5) * 0.12) * (1 - grip) + (grip * (i === 0 ? 0.4 : 0.9));
      c.save(); c.translate(base, s * 0.2); c.rotate(a);
      c.beginPath(); c.moveTo(-s * 0.055, 0); c.lineTo(-s * 0.045, -len * (1 - grip * 0.45)); c.quadraticCurveTo(0, -len * (1 - grip * 0.45) - s * 0.06, s * 0.045, -len * (1 - grip * 0.45)); c.lineTo(s * 0.055, 0); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#2a1a1e'; c.beginPath(); c.ellipse(0, -len * (1 - grip * 0.45) + s * 0.02, s * 0.03, s * 0.05, 0, 0, TAU); c.fill(); c.fillStyle = g;
      c.strokeStyle = 'rgba(60,40,40,.35)'; for (let k = 1; k < 3; k++) { c.beginPath(); c.moveTo(-s * 0.04, -len * (1 - grip * 0.45) * k / 3); c.lineTo(s * 0.04, -len * (1 - grip * 0.45) * k / 3); c.stroke(); }
      c.restore();
    }
    if (palmOut) { c.strokeStyle = 'rgba(90,60,60,.4)'; c.beginPath(); c.moveTo(-s * 0.25, s * 0.5); c.quadraticCurveTo(0, s * 0.35, s * 0.22, s * 0.6); c.moveTo(-s * 0.2, s * 0.75); c.quadraticCurveTo(0, s * 0.62, s * 0.25, s * 0.8); c.stroke(); }
    c.restore();
  }

  // =====================================================================
  // 場面ごとに描く
  // =====================================================================
  function render() {
    dirty = false;
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (phase === 'sky') { drawSky(cx); return; }
    if (phase === 'choose') { cx.fillStyle = '#000'; cx.fillRect(0, 0, W, H); return; }
    if (phase === 'game') { drawGame(cx); return; }
    const fin = phase === 'finale' ? pt : -1;
    drawRoom(cx, fin > 2.6 ? ease((fin - 2.6) / 1.5) : 0);
    const br = breathNow().b;
    if (fin < 3.4) drawEasel(cx, br, fin > 1.6 ? clamp((fin - 1.6) / 1.6, 0, 1) : 0, fin >= 0 ? clamp(fin / 1.2, 0, 1) : 0);
    // 絵の具のしぶき
    for (const p of SPLASH) { const a = 1 - p.age / 1.8; if (a <= 0) continue; cx.fillStyle = p.col; cx.globalAlpha = a; cx.beginPath(); cx.arc(p.x, p.y, p.r, 0, TAU); cx.fill(); cx.globalAlpha = 1; }
    sunGlareOutside(cx);
    if (fin >= 0) drawFinale(cx, fin);
    drawGuide(cx);
  }
  // 呼吸の案内（絵の下）
  function drawGuide(c) {
    if (phase !== 'breath') return;
    const b = breathNow(), word = [L('吸って', 'Breathe in'), L('止めて', 'Hold'), L('吐いて', 'Breathe out')][b.pi];
    const a = 0.85 - 0.25 * Math.abs(Math.sin(b.k * Math.PI));
    c.save(); c.textAlign = 'center';
    const y = F.y + F.h + Math.min(W, H) * 0.075;
    c.font = `${Math.round(Math.min(W, H) * 0.05)}px "Hiragino Mincho ProN","Yu Mincho","Noto Serif JP",serif`;
    const bw = Math.min(W, H) * 0.36, bg = c.createRadialGradient(W / 2, y, 0, W / 2, y, bw); bg.addColorStop(0, 'rgba(0,0,0,.55)'); bg.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = bg; c.fillRect(W / 2 - bw, y - bw * 0.5, bw * 2, bw);
    c.fillStyle = `rgba(240,232,220,${a.toFixed(3)})`; c.fillText(word, W / 2, y);
    c.font = `${Math.round(Math.min(W, H) * 0.028)}px "Hiragino Mincho ProN","Yu Mincho","Noto Serif JP",serif`;
    c.fillStyle = 'rgba(240,232,220,.55)'; c.fillText(`${b.left}`, W / 2, y + Math.min(W, H) * 0.045);
    // 4回のうち何回目か（小さな丸）
    for (let i = 0; i < 4; i++) { c.fillStyle = i < b.ci ? 'rgba(240,232,220,.6)' : i === b.ci ? 'rgba(240,232,220,.9)' : 'rgba(240,232,220,.18)'; c.beginPath(); c.arc(W / 2 + (i - 1.5) * 16, y + Math.min(W, H) * 0.075, 3.4, 0, TAU); c.fill(); }
    c.restore();
  }
  // 最後：窓・小鳥・手
  function drawFinale(c, e) {
    const w = F.win, sill = { x: w.x + w.w * 0.5, y: w.y + w.h };
    const bs = w.w * 0.09;
    // 小鳥が降りてくる（3.2〜4.4）、こちらを見る、羽を広げる（〜5.8）
    if (e > 3.2 && e < 7) {
      const k = ease((e - 3.2) / 1.2), bx = lerp(w.x + w.w * 1.2, sill.x, k), by = lerp(w.y - w.h * 0.2, sill.y - bs * 0.55, k) - Math.sin(k * Math.PI) * w.h * 0.1;
      let gx = 0, gy = 0;
      if (e > 6.1) { const g2 = ease((e - 6.1) / 0.6); gy = g2 * w.h * 0.9; }
      const look = e > 4.4 && e < 5.2 ? ease((e - 4.4) / 0.4) : e >= 5.2 ? 1 : 0, wings = e > 5.2 && e < 6.1 ? Math.sin((e - 5.2) / 0.9 * Math.PI) : (k < 1 ? Math.abs(Math.sin(T * 18)) : 0);
      if (e < 6.4) drawBird(c, bx + gx, by + gy, bs, look, wings, -1);
    }
    // 大きな手が下からのびて、小鳥をつかみ、引きこむ（5.6〜6.8）
    if (e > 5.6 && e < 7) {
      const up = e < 6.0 ? ease((e - 5.6) / 0.4) : e < 6.1 ? 1 : 1 - ease((e - 6.1) / 0.6), grip = e > 5.95 ? ease((e - 5.95) / 0.15) : 0;
      const hs = w.w * 0.42;
      c.save(); c.beginPath(); c.rect(0, 0, W, sill.y + 2); c.clip();
      drawBigHand(c, sill.x + bs * 0.1, sill.y + hs * 1.1 - up * hs * 1.45, hs, 0.05, grip, false);
      c.restore();
    }
    // 手が一つ、こちらへ飛んできて、画面に貼りつく（7.0〜7.6）、真っ暗に（7.8〜8.8）
    if (e > 7) {
      const k = ease(Math.min(1, (e - 7) / 0.55)), s = lerp(Math.min(W, H) * 0.05, Math.max(W, H) * 0.55, Math.pow(k, 2));
      const squash = e > 7.55 ? Math.min(1, (e - 7.55) / 0.12) : 0;
      c.save(); c.translate(W / 2, H * 0.45); c.scale(1 + squash * 0.06, 1 - squash * 0.05);
      drawBigHand(c, 0, -s * 0.2, s, 0.08, 0, true);
      c.restore();
      if (e > 7.55 && !drawFinale.slap) { drawFinale.slap = true; emit('slap'); }
      const bk = ease((e - 7.9) / 1); if (bk > 0) { c.fillStyle = `rgba(0,0,0,${bk.toFixed(3)})`; c.fillRect(0, 0, W, H); }
    }
  }
  // 遊び：小鳥を助ける
  function gameStart(round) {
    game.round = round;
    const corners = [[0.12, 0.82], [0.88, 0.82], [0.12, 0.2], [0.88, 0.2]], cr = corners[round % 4], n = F.in;
    game.bird = { x: n.x + n.w * cr[0], y: n.y + n.h * cr[1], home: [n.x + n.w * cr[0], n.y + n.h * cr[1]], free: false, flyT: -1 };
    const far = [n.x + n.w * (1 - cr[0]), n.y + n.h * 0.55];
    game.human = { x0: far[0], y0: far[1], t0: T, dur: [8, 6.6, 5.4, 4.4][round] };
    game.fail = -1; game.okT = -1;
    emit('round', round + 1);
  }
  function drawGame(c) {
    drawRoom(c, 0);
    drawEasel(c, 0.3 + 0.3 * Math.sin(T * 1.2), 0, 0);
    const n = F.in, h = game.human, b = game.bird;
    // 人が小鳥へ近づく（絵の中）
    c.save(); c.beginPath(); c.rect(n.x, n.y, n.w, n.h); c.clip();
    if (h && b) {
      const k = clamp((T - h.t0) / h.dur, 0, 1), tx = b.free ? b.home[0] : b.x, ty = b.free ? b.home[1] : b.y;
      const hx = lerp(h.x0, tx, k), hy = lerp(h.y0, ty + n.h * 0.08, k), hs = n.h * lerp(0.16, 0.42, k);
      drawFigure(c, n, { x: hx, y: hy, s: hs });
      if (game.fail >= 0) { const e = T - game.fail; drawBigHand(c, b.home[0], b.home[1] - n.h * 0.1 + (e > 0.5 ? (e - 0.5) * n.h * 1.2 : 0), n.w * 0.12, Math.PI, ease(Math.min(1, e / 0.3)), false); }
    }
    c.restore();
    if (b && game.fail < 0) {
      const look = 0.5 + 0.5 * Math.sin(T * 2);
      if (b.flyT >= 0) { const e = T - b.flyT; drawBird(c, b.x + e * W * 0.25, b.y - e * H * 0.3, n.w * 0.06, 1, Math.abs(Math.sin(T * 20)), 1); }
      else drawBird(c, b.x, b.y, n.w * 0.06, look, game.drag ? Math.abs(Math.sin(T * 16)) * 0.8 : 0, b.x > W / 2 ? -1 : 1);
    }
    // 案内
    c.save(); c.textAlign = 'center'; c.font = `${Math.round(Math.min(W, H) * 0.028)}px "Hiragino Mincho ProN","Yu Mincho","Noto Serif JP",serif`; c.fillStyle = 'rgba(240,232,220,.8)';
    const msg = game.fail >= 0 ? L('間に合わなかった。もう一度。', 'Too late. Once more.') : game.okT >= 0 ? L('逃げられた。', 'Escaped.') : L('人が来る前に、小鳥を指で絵の外へ逃がして', 'Before the person reaches it, drag the little bird out of the painting');
    c.fillText(`${msg}（${game.saved}/4）`, W / 2, F.y + F.h + Math.min(W, H) * 0.075);
    c.restore();
  }
  function drawSky(c) {
    // 青空だけが残る（止まらず、雲が流れつづける）
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#2a78dc'); g.addColorStop(0.6, '#76b6f0'); g.addColorStop(1, '#d4ecfc');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 7; i++) { const x = ((i * 0.23 + T * (0.006 + i * 0.002)) % 1.3 - 0.15) * W, y = H * (0.15 + (i % 4) * 0.18); c.fillStyle = 'rgba(255,255,255,.85)'; for (let k = 0; k < 6; k++) { c.beginPath(); c.arc(x + k * W * 0.025, y + Math.sin(k + i) * H * 0.012, Math.min(W, H) * (0.03 + (k % 3) * 0.012), 0, TAU); c.fill(); } }
    const e = pt;
    if (e < 6) { const bx = W * 0.5 + e * W * 0.12, by = H * 0.6 - e * H * 0.12, s = Math.min(W, H) * 0.06 * (1 - e / 7); drawBird(c, bx, by, s, 1, Math.abs(Math.sin(T * 18)), 1); }
  }

  // =====================================================================
  // 動き
  // =====================================================================
  let lastStep = null;
  function setPhase(p) { phase = p; pt = 0; dirty = true; showChoose(); emit(p); B.classList.toggle('dark-end', p === 'choose' || p === 'game' || p === 'sky'); }
  function update(dt) {
    pt += dt;
    for (const p of SPLASH) { p.age += dt; p.vy += 600 * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.y > F.in.y + F.in.h + 30) { p.vy = 0; p.vx *= 0.5; } }
    for (let i = SPLASH.length - 1; i >= 0; i--) if (SPLASH[i].age > 1.8) SPLASH.splice(i, 1);
    if (phase === 'breath') {
      const b = breathNow();
      if (b.step && b.step !== lastStep) { lastStep = b.step; emit('step', { pi: b.pi, d: b.step.d, ci: b.ci }); }
      if (!update.str && pt > EV.stretch()) { update.str = true; emit('stretch'); }
      if (!update.hin && pt > EV.handsIn()) { update.hin = true; emit('hands'); }
      if (!update.sun && pt > EV.sun()) { update.sun = true; emit('sun'); }
      if (pt >= STEPS.total) { setPhase('finale'); drawFinale.slap = false; }
    } else if (phase === 'finale') {
      if (!update.fut && pt > 0.05) { update.fut = true; emit('futon'); }
      if (!update.fall && pt > 1.8) { update.fall = true; emit('fall'); }
      if (!update.bird && pt > 3.3) { update.bird = true; emit('bird'); }
      if (!update.grab && pt > 5.95) { update.grab = true; emit('grab'); }
      if (pt > 9) setPhase('choose');
    } else if (phase === 'game') {
      const h = game.human, b = game.bird;
      if (b && h && game.fail < 0 && game.okT < 0 && !b.free) {
        const k = (T - h.t0) / h.dur;
        if (k >= 1) { game.fail = T; game.drag = null; emit('caught'); }
      }
      if (game.fail >= 0 && T - game.fail > 2.2) gameStart(game.round);
      if (game.okT >= 0 && T - game.okT > 1.6) { if (game.saved >= 4) { setPhase('sky'); emit('free'); } else gameStart(game.round + 1); }
    }
  }
  function resetBreath() { pt = 0; lastStep = null; update.str = update.hin = update.sun = false; update.fut = update.fall = update.bird = update.grab = false; drawHands.splashed = false; drawFinale.slap = false; DENTS.length = 0; SPLASH.length = 0; }

  // =====================================================================
  // 「小鳥を助ける」「トップへ」
  // =====================================================================
  let box = null;
  function showChoose() {
    if (!box) { box = D.createElement('div'); box.id = 'darkChoose'; box.setAttribute('role', 'group'); B.appendChild(box); }
    while (box.firstChild) box.removeChild(box.firstChild);
    box.className = phase === 'choose' ? 'on' : '';
    if (phase !== 'choose') return;
    const b1 = D.createElement('button'); b1.type = 'button'; b1.textContent = L('小鳥を助ける', 'Save the little bird');
    b1.addEventListener('click', () => { game.saved = 0; setPhase('game'); gameStart(0); });
    const a = D.createElement('a'); a.href = EN ? '../index.en.html' : '../index.html'; a.textContent = L('トップへ', 'Back to the top');
    box.appendChild(b1); box.appendChild(a);
    setTimeout(() => b1.focus(), 600);
  }

  // =====================================================================
  // 触れる
  // =====================================================================
  const inArt = (x, y) => x > F.in.x && x < F.in.x + F.in.w && y > F.in.y && y < F.in.y + F.in.h;
  cv.addEventListener('pointerdown', (e) => {
    if (e.button && e.button !== 0) return;
    const x = e.clientX, y = e.clientY;
    if (phase === 'breath' && inArt(x, y)) { DENTS.push({ x, y, t0: T }); if (DENTS.length > 12) DENTS.shift(); emit('press'); dirty = true; return; }
    if (phase === 'game' && game.bird && game.fail < 0 && game.okT < 0) {
      const b = game.bird, s = F.in.w * 0.06;
      if (Math.hypot(x - b.x, y - b.y) < s * 1.4) { game.drag = { dx: b.x - x, dy: b.y - y, id: e.pointerId }; try { cv.setPointerCapture(e.pointerId); } catch (er) { } emit('lift'); e.preventDefault(); }
    }
  });
  cv.addEventListener('pointermove', (e) => {
    if (!game.drag || e.pointerId !== game.drag.id) return;
    const b = game.bird; b.x = e.clientX + game.drag.dx; b.y = e.clientY + game.drag.dy; dirty = true;
  });
  const endDrag = (e) => {
    if (!game.drag || e.pointerId !== game.drag.id) return;
    game.drag = null; const b = game.bird;
    if (!inArt(b.x, b.y)) { b.free = true; b.flyT = T; game.okT = T; game.saved++; emit('saved', game.saved); }
    else { b.x = lerp(b.x, b.home[0], 0.5); b.y = lerp(b.y, b.home[1], 0.5); }
  };
  cv.addEventListener('pointerup', endDrag); cv.addEventListener('pointercancel', endDrag);

  // =====================================================================
  // ボタン
  // =====================================================================
  let notice = null;
  function showNotice(msg, ms) { const n = $('notice'); if (!n) return; n.textContent = msg; n.classList.add('on'); clearTimeout(notice); notice = setTimeout(() => n.classList.remove('on'), ms || 8000); }
  const pauseBtn = $('pause');
  const setPaused = (v) => { paused = v; if (pauseBtn) { pauseBtn.setAttribute('aria-pressed', String(v)); pauseBtn.textContent = v ? L('動きを再開する', 'Resume') : L('動きを止める', 'Pause'); } last = 0; dirty = true; };
  if (pauseBtn) pauseBtn.addEventListener('click', () => setPaused(!paused));
  const addBtn = $('add');
  if (addBtn) addBtn.addEventListener('click', () => {
    if (phase === 'breath') { DENTS.push({ x: F.in.x + F.in.w * R(0.3, 0.7), y: F.in.y + F.in.h * R(0.3, 0.7), t0: T }); emit('press'); dirty = true; }
    else if (phase === 'game' && game.bird && game.fail < 0 && game.okT < 0) { const b = game.bird; b.x = F.x - F.w * 0.05; b.y = F.y; b.free = true; b.flyT = T; game.okT = T; game.saved++; emit('saved', game.saved); }
  });
  const speedBtn = $('speed');
  if (speedBtn) speedBtn.addEventListener('click', () => { const SP = [1, 1.25, 1.5, 2]; speed = SP[(SP.indexOf(speed) + 1) % SP.length]; speedBtn.textContent = speed === 1 ? L('速さ：ふつう', 'Speed: normal') : L(`速さ：×${speed}`, `Speed: ×${speed}`); speedBtn.setAttribute('aria-pressed', String(speed !== 1)); });
  const restart = $('restart'); if (restart) restart.addEventListener('click', () => { resetBreath(); setPhase('breath'); });
  const textBtn = $('textBtn'), textSec = $('text');
  if (textBtn && textSec) textBtn.addEventListener('click', () => { const open = !textSec.classList.contains('on'); textSec.classList.toggle('on', open); textBtn.setAttribute('aria-expanded', String(open)); });
  const qSel = $('quality'); if (qSel) qSel.addEventListener('change', (e) => { quality = e.target.value; resize(); });
  const imm = $('immerse'); if (imm) imm.addEventListener('click', () => B.classList.add('immersive'));
  const rest = $('restore'); if (rest) rest.addEventListener('click', () => B.classList.remove('immersive'));
  D.addEventListener('keydown', (e) => { if (e.key === 'Escape') B.classList.remove('immersive'); });

  function resize() {
    W = Math.max(1, G.innerWidth); H = Math.max(1, G.innerHeight);
    const dev = G.devicePixelRatio || 1;
    dpr = quality === 'eco' ? 1 : quality === 'high' ? Math.min(dev, 2.5) : Math.min(dev, 1.6);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    layout(); dirty = true;
    if (phase === 'game' && game.bird) gameStart(game.round);
  }
  function frame(now) {
    requestAnimationFrame(frame);
    if (D.hidden) { last = 0; return; }
    let dt = last ? (now - last) / 1000 : 0; last = now; dt = Math.min(dt, 0.05) * speed;
    if (paused) { if (dirty) render(); return; }
    T += dt; update(dt); render();
  }
  G.addEventListener('resize', resize);
  resize(); resetBreath();
  function begin() {
    setPhase('breath');
    if (reduce) { setPaused(true); render(); showNotice(L('動きを減らす設定に合わせて、止めた状態で表示しています。「動きを再開する」で、呼吸の案内が始まります。', 'Shown paused to match your reduced-motion setting. Press “Resume” to start the breathing guide.'), 12000); }
    else { setPaused(false); showNotice(L('絵の下の案内にあわせて、ゆっくり息をしてみてください。吸って4、止めて7、吐いて8。何も記録しません。', 'Breathe slowly with the guide below the painting: in for 4, hold for 7, out for 8. Nothing is recorded.'), 9000); }
  }
  const gate = $('gate');
  if (gate && B.dataset.wing === 'poison') {
    B.classList.add('gated'); gate.hidden = false; render();
    $('gateEnter').addEventListener('click', () => { gate.hidden = true; B.classList.remove('gated'); begin(); if (pauseBtn) pauseBtn.focus(); });
    $('gateEnter').focus();
  } else begin();
  requestAnimationFrame(frame);
})();
