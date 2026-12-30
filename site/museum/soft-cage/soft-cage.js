'use strict';
(function () {
  // ============================================================
  //  柔らかな檻 ― SOFT CAGE
  //  吉岡美術館 毒の棟 MV（歌声なし。歌詞は文字で出す）。映像も音も、すべてこのファイルのコードで作る。
  //  もとになったのは「柔らかな檻」のキービジュアル（生成り色の紙、朱の日輪、黒髪の女性、赤い糸）。
  // ============================================================
  var BPM = 63, BEAT = 60 / BPM, BAR = BEAT * 4, STEP = BEAT / 4, BAR0 = BAR;
  var NBARS = 50, TOTAL = NBARS * BAR, TSTEPS = NBARS * 16;
  var SEC = [['paper', 0, 6], ['sun', 6, 14], ['thread', 14, 24], ['cocoon', 24, 34], ['moth', 34, 43], ['end', 43, 50]];
  var EN = (document.documentElement.lang || '').toLowerCase().indexOf('en') === 0;
  function TX(ja, en) { return EN ? en : ja; }
  function secAt(b) { for (var i = 0; i < SEC.length; i++) { if (b < SEC[i][2]) return SEC[i]; } return SEC[SEC.length - 1]; }

  // ---------- small math ----------
  var TAU = Math.PI * 2;
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function sm(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function win(b, a0, a1, b0, b1) { return sm((b - a0) / (a1 - a0)) * (1 - sm((b - b0) / (b1 - b0))); }
  function hash(n) { n = Math.sin(n * 127.1 + 311.7) * 43758.5453; return n - Math.floor(n); }
  function h2(a, b) { return hash(a * 57.13 + b * 13.71 + 0.5); }
  function vn(x) { var i = Math.floor(x), f = x - i; f = f * f * (3 - 2 * f); return lerp(hash(i), hash(i + 1), f); }

  // ---------- canvases ----------
  var view = document.getElementById('scene');
  var art = document.createElement('canvas');
  var g = art.getContext('2d');
  var paper = document.createElement('canvas');
  var pg = paper.getContext('2d');
  var gl = null, g2 = null;
  try { gl = view.getContext('webgl', { alpha: false, antialias: false, premultipliedAlpha: false }); } catch (e) { gl = null; }
  if (!gl) g2 = view.getContext('2d');
  // 歌詞の文字だけは、仕上げの効果（にじみ・ずれ）がかからない別の透明な画面に描いて、読みやすくする
  var lyc = document.createElement('canvas');
  lyc.id = 'lyrc'; lyc.setAttribute('aria-hidden', 'true');
  view.parentNode.insertBefore(lyc, view.nextSibling);
  var lg = lyc.getContext('2d');
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var W = 2, H = 2, K = 1, CX = 1, CY = 1, L = -1, R = 1, T = -1, B = 1, qual = 1, PXR = 1, portrait = false;
  // 画質（../museum-quality.js の #quality）：軽い・ふつう・きれい
  var qSel = document.getElementById('quality'), QM = qSel ? qSel.value : 'auto';
  if (qSel) qSel.addEventListener('change', function () { QM = qSel.value; qual = 1; resize(); });
  function resize() {
    var cw = Math.max(1, window.innerWidth), ch = Math.max(1, window.innerHeight);
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var maxPix = (Math.min(cw, ch) < 700 ? 0.9e6 : 1.5e6) * qual * (QM === 'eco' ? 0.42 : QM === 'high' ? 2 : 1);
    var s = dpr;
    if (cw * ch * s * s > maxPix) s = Math.sqrt(maxPix / (cw * ch));
    PXR = s;
    W = Math.max(2, Math.round(cw * s)); H = Math.max(2, Math.round(ch * s));
    art.width = W; art.height = H; view.width = W; view.height = H; lyc.width = W; lyc.height = H;
    portrait = H > W * 1.15;
    K = portrait ? Math.min(W / 430, H / 640) : Math.min(W / 700, H / 560);
    CX = W / 2; CY = H * 0.5;
    L = -CX / K; R = (W - CX) / K; T = -CY / K; B = (H - CY) / K;
    if (gl) gl.viewport(0, 0, W, H);
    buildPaper();
  }

  // 生成りの紙：繊維・しみ・すかしを一度だけ描いておく
  function buildPaper() {
    paper.width = W; paper.height = H;
    var gr = pg.createLinearGradient(0, 0, W * 0.3, H);
    gr.addColorStop(0, '#ece3cf'); gr.addColorStop(0.55, '#e4d8bf'); gr.addColorStop(1, '#d9cab0');
    pg.fillStyle = gr; pg.fillRect(0, 0, W, H);
    var i, n = Math.round(W * H / 900);
    for (i = 0; i < 14; i++) { // しみ
      var sx = h2(i, 1) * W, sy = h2(i, 2) * H, sr = (0.08 + h2(i, 3) * 0.22) * Math.max(W, H);
      var rg = pg.createRadialGradient(sx, sy, 0, sx, sy, sr);
      rg.addColorStop(0, 'rgba(150,110,60,' + (0.035 + h2(i, 4) * 0.05) + ')'); rg.addColorStop(0.7, 'rgba(150,110,60,0.015)'); rg.addColorStop(1, 'rgba(150,110,60,0)');
      pg.fillStyle = rg; pg.fillRect(0, 0, W, H);
    }
    pg.lineCap = 'round';
    for (i = 0; i < n; i++) { // 繊維
      var x = h2(i, 11) * W, y = h2(i, 12) * H, a = h2(i, 13) * TAU, l = (2 + h2(i, 14) * 9) * PXR * 1.6;
      pg.strokeStyle = h2(i, 15) > 0.5 ? 'rgba(120,96,60,0.10)' : 'rgba(255,250,238,0.22)';
      pg.lineWidth = (0.5 + h2(i, 16) * 0.7) * PXR;
      pg.beginPath(); pg.moveTo(x, y); pg.quadraticCurveTo(x + Math.cos(a + 0.6) * l * 0.5, y + Math.sin(a + 0.6) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l); pg.stroke();
    }
    for (i = 0; i < n / 3; i++) { // 細かな粒
      pg.fillStyle = 'rgba(70,52,30,' + (0.05 + h2(i, 21) * 0.12) + ')';
      pg.fillRect(h2(i, 22) * W, h2(i, 23) * H, PXR * (0.6 + h2(i, 24)), PXR * (0.6 + h2(i, 25)));
    }
    // 紙のふちの焼け
    var vg = pg.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.25, W / 2, H / 2, Math.hypot(W, H) * 0.62);
    vg.addColorStop(0, 'rgba(120,80,40,0)'); vg.addColorStop(1, 'rgba(110,70,35,0.32)');
    pg.fillStyle = vg; pg.fillRect(0, 0, W, H);
  }

  var INK = '#16120f', VER = '#c3311d', VER2 = '#8e1d12', SKIN = '#efe5d6';

  // ---------- 糸 ----------
  // 糸 i：画面のふちから、絵の中心近くを通って反対側へ。ゆっくり張り、触るとふるえる
  var THR = [];
  (function () {
    for (var i = 0; i < 46; i++) {
      var a = h2(i, 31) * TAU, a2 = a + Math.PI + (h2(i, 32) - 0.5) * 1.3;
      var ta = i < 4 ? 0.6 + i * 1.1 : 13.5 + (i - 4) / 42 * 10.5;
      THR.push({ a: a, a2: a2, off: (h2(i, 33) - 0.5) * 170, ta: ta, sag: 18 + h2(i, 34) * 40, w: 0.7 + h2(i, 35) * 1.0, ph: h2(i, 36) * TAU, keep: i === 2 });
    }
  })();
  var twang = { t0: -9, x: 0, y: 0 };
  function threadPts(th, b, conv) {
    var rr = 900;
    var ox = Math.cos(th.a + 1.57) * th.off, oy = Math.sin(th.a + 1.57) * th.off * 0.7;
    var x1 = Math.cos(th.a) * rr + ox, y1 = Math.sin(th.a) * rr * 0.8 + oy;
    var x2 = Math.cos(th.a2) * rr + ox, y2 = Math.sin(th.a2) * rr * 0.8 + oy;
    if (conv > 0) { // 繭へ向かって、糸の片方が女性の胸元に集まる
      x2 = lerp(x2, Math.cos(th.ph) * 40, conv); y2 = lerp(y2, 150 + Math.sin(th.ph) * 30, conv);
    }
    return [x1, y1, x2, y2];
  }
  function drawThread(th, b, t, prog, alpha, conv, tight) {
    if (prog <= 0 || alpha <= 0) return;
    var p = threadPts(th, b, conv), x1 = p[0], y1 = p[1], x2 = p[2], y2 = p[3];
    var mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    var dx = x2 - x1, dy = y2 - y1, dl = Math.hypot(dx, dy) || 1, nx = -dy / dl, ny = dx / dl;
    var sag = th.sag * (1 - tight) + Math.sin(t * 0.7 + th.ph) * 4;
    var tw = wallT - twang.t0;
    if (tw < 2.2) {
      var dd = Math.abs((twang.x - mx) * nx + (twang.y - my) * ny);
      if (dd < 160) sag += Math.sin(tw * 38 + th.ph) * 14 * Math.exp(-tw * 2.2) * (1 - dd / 160);
    }
    var cx = mx + nx * sag + 0 * ny, cy = my + Math.abs(ny) * sag + 10;
    g.save();
    g.globalAlpha = alpha;
    g.lineCap = 'round';
    // 1回目：少し太く、にじむ赤
    g.strokeStyle = 'rgba(160,40,25,0.22)'; g.lineWidth = th.w * 3.2;
    seg(x1, y1, cx, cy, x2, y2, prog);
    g.strokeStyle = VER; g.lineWidth = th.w;
    seg(x1, y1, cx, cy, x2, y2, prog);
    // 毛羽立ち
    g.strokeStyle = 'rgba(230,90,60,0.35)'; g.lineWidth = 0.5;
    for (var k = 0; k < 5; k++) {
      var u = (k + 0.5 + 0.3 * h2(k, th.ph)) / 5 * prog, q = bez(x1, y1, cx, cy, x2, y2, u);
      g.beginPath(); g.moveTo(q[0], q[1]); g.lineTo(q[0] + (h2(k, th.ph + 1) - 0.5) * 6, q[1] + (h2(k, th.ph + 2) - 0.5) * 6); g.stroke();
    }
    g.restore();
  }
  function bez(x1, y1, cx, cy, x2, y2, u) { var a = (1 - u) * (1 - u), b2 = 2 * u * (1 - u), c = u * u; return [a * x1 + b2 * cx + c * x2, a * y1 + b2 * cy + c * y2]; }
  function seg(x1, y1, cx, cy, x2, y2, prog) {
    g.beginPath(); g.moveTo(x1, y1);
    var n = 18;
    for (var i = 1; i <= n; i++) { var q = bez(x1, y1, cx, cy, x2, y2, i / n * prog); g.lineTo(q[0], q[1]); }
    g.stroke();
  }

  // ---------- 日輪 ----------
  function sun(x, y, r, t, eye, lid, pupil) {
    g.save();
    // 光の線（ゆっくり回る）
    var rot = t * 0.035;
    g.strokeStyle = INK; g.lineCap = 'butt';
    for (var i = 0; i < 132; i++) {
      var a = rot + i / 132 * TAU, l = (i % 2 ? 26 : 44) + (i % 6 === 0 ? 14 : 0) + vn(i * 0.7 + t * 0.4) * 6 * eye;
      g.globalAlpha = 0.75; g.lineWidth = i % 2 ? 0.7 : 1.1;
      g.beginPath(); g.moveTo(x + Math.cos(a) * (r + 8), y + Math.sin(a) * (r + 8)); g.lineTo(x + Math.cos(a) * (r + 8 + l), y + Math.sin(a) * (r + 8 + l)); g.stroke();
    }
    g.globalAlpha = 1;
    // 朱の円（まだらに刷った色）
    var rg = g.createRadialGradient(x - r * 0.25, y - r * 0.3, r * 0.1, x, y, r);
    rg.addColorStop(0, '#d64a2c'); rg.addColorStop(0.7, VER); rg.addColorStop(1, '#a82614');
    g.fillStyle = rg; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    g.globalAlpha = 0.16; g.fillStyle = '#5a140a';
    for (i = 0; i < 40; i++) { var aa = h2(i, 41) * TAU, rd = Math.sqrt(h2(i, 42)) * r * 0.92; g.beginPath(); g.arc(x + Math.cos(aa) * rd, y + Math.sin(aa) * rd, 3 + h2(i, 43) * 12, 0, TAU); g.fill(); }
    g.globalAlpha = 1;
    // 日輪が目になる：虹彩の筋と瞳
    if (eye > 0) {
      g.save(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.clip();
      g.globalAlpha = eye * 0.55; g.strokeStyle = '#4a0d06'; g.lineWidth = 1;
      for (i = 0; i < 90; i++) { var a2 = i / 90 * TAU + 0.02 * Math.sin(i); g.beginPath(); g.moveTo(x + Math.cos(a2) * r * 0.28, y + Math.sin(a2) * r * 0.28); g.lineTo(x + Math.cos(a2) * r * (0.75 + 0.2 * h2(i, 44)), y + Math.sin(a2) * r * (0.75 + 0.2 * h2(i, 44))); g.stroke(); }
      g.globalAlpha = eye;
      var pr = r * (0.18 + 0.2 * pupil);
      var pg2 = g.createRadialGradient(x, y, 0, x, y, pr * 1.3);
      pg2.addColorStop(0, '#060404'); pg2.addColorStop(0.75, '#0c0806'); pg2.addColorStop(1, 'rgba(12,8,6,0)');
      g.fillStyle = pg2; g.beginPath(); g.ellipse(x, y, pr * 0.55, pr * 1.25, 0, 0, TAU); g.fill();
      g.fillStyle = 'rgba(255,240,220,0.75)'; g.beginPath(); g.arc(x - r * 0.3, y - r * 0.32, r * 0.06, 0, TAU); g.fill();
      g.restore();
    }
    // まぶた（上下から閉じる）
    if (lid > 0) {
      g.save(); g.beginPath(); g.arc(x, y, r + 1, 0, TAU); g.clip();
      g.fillStyle = '#2a1a12';
      var h = r * 1.05 * lid;
      g.beginPath(); g.moveTo(x - r - 2, y - r - 2); g.lineTo(x + r + 2, y - r - 2); g.lineTo(x + r + 2, y - r + h * 0.9); g.quadraticCurveTo(x, y - r + h * 1.35, x - r - 2, y - r + h * 0.9); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(x - r - 2, y + r + 2); g.lineTo(x + r + 2, y + r + 2); g.lineTo(x + r + 2, y + r - h * 0.9); g.quadraticCurveTo(x, y + r - h * 1.35, x - r - 2, y + r - h * 0.9); g.closePath(); g.fill();
      // まつ毛
      g.strokeStyle = INK; g.lineWidth = 1.2;
      for (i = 0; i < 26; i++) { var u = i / 25, ex = x - r + u * 2 * r, ey = y - r + h * 0.9 + (1 - Math.pow(2 * u - 1, 2)) * h * 0.45; g.beginPath(); g.moveTo(ex, ey); g.lineTo(ex + (u - 0.5) * 12, ey + 10 + 4 * h2(i, 45)); g.stroke(); }
      g.restore();
    }
    g.restore();
  }

  // ---------- 女性 ----------
  // 顔の左半分は髪で隠れ、見えるのは右の目ひとつ。口は糸で縫われていく
  var gaze = { x: 0, y: 0 };
  function woman(x, y, s, st) {
    g.save(); g.translate(x, y); g.scale(s, s);
    // 黒い外套（高い襟）
    var cg = g.createLinearGradient(-150, 120, 150, 330);
    cg.addColorStop(0, '#221c19'); cg.addColorStop(0.5, '#120e0c'); cg.addColorStop(1, '#2a221d');
    g.fillStyle = cg;
    g.beginPath(); g.moveTo(-36, 92); g.bezierCurveTo(-60, 120, -150, 150, -190, 340); g.lineTo(-215, 1100); g.lineTo(215, 1100); g.lineTo(190, 340); g.bezierCurveTo(150, 150, 60, 120, 36, 92); g.closePath(); g.fill();
    // 襟の折り目（明るい線で）
    g.strokeStyle = 'rgba(210,200,185,0.16)'; g.lineWidth = 1.2;
    for (var i = 0; i < 9; i++) { var xx = -120 + i * 30; g.beginPath(); g.moveTo(xx * 0.3, 110 + i * 2); g.quadraticCurveTo(xx * 0.8, 200, xx * 1.3, 340); g.stroke(); }
    g.strokeStyle = 'rgba(0,0,0,0.6)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(-40, 100); g.lineTo(0, 168); g.lineTo(40, 100); g.stroke();
    // 首
    g.fillStyle = '#e2d6c4'; g.beginPath(); g.moveTo(-22, 40); g.lineTo(-24, 104); g.quadraticCurveTo(0, 116, 24, 104); g.lineTo(22, 40); g.closePath(); g.fill();
    g.fillStyle = 'rgba(90,60,40,0.18)'; g.beginPath(); g.moveTo(-22, 60); g.quadraticCurveTo(0, 80, 22, 60); g.lineTo(22, 50); g.quadraticCurveTo(0, 68, -22, 50); g.fill();
    // 顔
    var fg = g.createLinearGradient(-50, -60, 60, 60);
    fg.addColorStop(0, '#f6eee2'); fg.addColorStop(1, '#dccdb7');
    g.fillStyle = fg;
    g.beginPath(); g.moveTo(-50, -40); g.bezierCurveTo(-54, 20, -30, 70, 0, 78); g.bezierCurveTo(30, 70, 54, 20, 50, -40); g.bezierCurveTo(40, -90, -40, -90, -50, -40); g.fill();
    // 髪の落とす影と、頬の赤み・あごの線（平らな塗りに見えないように）
    var sh = g.createLinearGradient(2, 0, 30, 0);
    sh.addColorStop(0, 'rgba(70,40,30,0.32)'); sh.addColorStop(1, 'rgba(70,40,30,0)');
    g.fillStyle = sh; g.beginPath(); g.moveTo(-50, -40); g.bezierCurveTo(-54, 20, -30, 70, 0, 78); g.bezierCurveTo(30, 70, 54, 20, 50, -40); g.bezierCurveTo(40, -90, -40, -90, -50, -40); g.fill();
    var bl = g.createRadialGradient(30, 24, 2, 30, 24, 22);
    bl.addColorStop(0, 'rgba(200,80,70,0.20)'); bl.addColorStop(1, 'rgba(200,80,70,0)');
    g.fillStyle = bl; g.beginPath(); g.arc(30, 24, 22, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(60,35,25,0.45)'; g.lineWidth = 0.9;
    g.beginPath(); g.moveTo(48, -10); g.bezierCurveTo(50, 30, 28, 70, 2, 78); g.stroke();
    g.strokeStyle = 'rgba(60,35,25,0.3)'; g.beginPath(); g.moveTo(26, 6); g.quadraticCurveTo(32, 22, 24, 28); g.stroke();
    // 外套の陰影（細い斜線をかさねる）
    g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 0.7;
    for (i = 0; i < 40; i++) { var hx = -180 + i * 9; g.beginPath(); g.moveTo(hx, 700); g.lineTo(hx + 70, 220 + 40 * h2(i, 91)); g.stroke(); }
    // 目（右）
    var ex = 20, ey = -6;
    g.save();
    g.beginPath(); g.moveTo(ex - 19, ey); g.quadraticCurveTo(ex, ey - 15 * (1 - st.blink), ex + 20, ey - 1); g.quadraticCurveTo(ex, ey + 12 * (1 - st.blink), ex - 19, ey); g.closePath();
    g.fillStyle = '#f4efe6'; g.fill(); g.clip();
    var ir = 10.5, px = ex + clamp(gaze.x, -1, 1) * 6, py = ey + clamp(gaze.y, -1, 1) * 3;
    var igr = g.createRadialGradient(px, py, 1, px, py, ir);
    igr.addColorStop(0, '#5e1208'); igr.addColorStop(0.6, '#b4301a'); igr.addColorStop(1, '#5c140a');
    g.fillStyle = igr; g.beginPath(); g.arc(px, py, ir, 0, TAU); g.fill();
    g.fillStyle = '#080505'; g.beginPath(); g.arc(px, py, ir * (0.32 + 0.5 * st.pupil), 0, TAU); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.8)'; g.beginPath(); g.arc(px - 3.5, py - 3.5, 1.8, 0, TAU); g.fill();
    g.restore();
    g.strokeStyle = INK; g.lineWidth = 1.6;
    g.beginPath(); g.moveTo(ex - 21, ey + 1); g.quadraticCurveTo(ex, ey - 16 * (1 - st.blink), ex + 22, ey - 2); g.stroke();
    g.lineWidth = 0.8; g.beginPath(); g.moveTo(ex - 16, ey + 5); g.quadraticCurveTo(ex, ey + 12 * (1 - st.blink), ex + 18, ey + 2); g.stroke();
    // 下まぶたの影
    g.strokeStyle = 'rgba(120,60,50,0.25)'; g.lineWidth = 3; g.beginPath(); g.moveTo(ex - 14, ey + 14); g.quadraticCurveTo(ex, ey + 19, ex + 14, ey + 13); g.stroke();
    // 唇と、縫い目
    g.fillStyle = '#9a2a1c';
    g.beginPath(); g.moveTo(-4, 44); g.quadraticCurveTo(8, 38, 22, 44); g.quadraticCurveTo(8, 52, -4, 44); g.fill();
    if (st.stitch > 0) {
      g.strokeStyle = VER; g.lineWidth = 1.3;
      var nst = Math.floor(st.stitch * 6 + 0.001);
      for (i = 0; i < nst; i++) { var sx = -2 + i * 4.4; g.beginPath(); g.moveTo(sx, 37); g.lineTo(sx + 3, 51); g.stroke(); g.beginPath(); g.moveTo(sx + 3, 37); g.lineTo(sx, 51); g.stroke(); }
      if (st.stitch > 0.98) { // 縫い終わりの糸が、下へ垂れる
        g.beginPath(); g.moveTo(24, 44); g.quadraticCurveTo(30, 90, 18 + Math.sin(wallT) * 3, 150); g.stroke();
      }
    }
    // 髪（ボブ。左半分の顔を隠す）
    var hg = g.createLinearGradient(-80, -100, 80, 90);
    hg.addColorStop(0, '#1c1716'); hg.addColorStop(0.5, '#0b0908'); hg.addColorStop(1, '#171211');
    g.fillStyle = hg;
    g.beginPath();
    g.moveTo(-6, -86); g.bezierCurveTo(-60, -96, -96, -50, -92, 10); g.bezierCurveTo(-90, 50, -80, 80, -64, 92);
    g.lineTo(-10, 92); g.bezierCurveTo(-4, 60, -2, 10, 2, -30); g.bezierCurveTo(14, -44, 40, -48, 56, -40);
    g.bezierCurveTo(62, 0, 64, 50, 70, 88); g.lineTo(84, 88); g.bezierCurveTo(98, 30, 92, -40, 70, -70); g.bezierCurveTo(50, -94, 20, -98, -6, -86); g.closePath(); g.fill();
    // 髪のつや（細い線を重ねて、平面に見えないように）
    g.strokeStyle = 'rgba(200,190,180,0.10)'; g.lineWidth = 0.8;
    for (i = 0; i < 22; i++) { var u2 = i / 21; g.beginPath(); g.moveTo(lerp(-70, 60, u2), -80 + Math.abs(u2 - 0.4) * 20); g.quadraticCurveTo(lerp(-95, 85, u2), -10, lerp(-70, 78, u2) + (u2 < 0.5 ? 0 : 6), 86); g.stroke(); }
    g.strokeStyle = 'rgba(255,245,235,0.20)'; g.lineWidth = 2.2;
    g.beginPath(); g.arc(-10, -10, 74, -2.5, -1.7); g.stroke();
    // 目の上の蛾（羽の模様が、もうひとつの目に見える）
    if (st.moth > 0) moth(ex + 2, ey - 2 - (1 - st.moth) * 120, 1.3, wallT * (st.moth < 1 ? 14 : 2.5), st.moth, true);
    g.restore();
  }

  // ---------- 蛾 ----------
  function moth(x, y, s, flap, a, eyed) {
    g.save(); g.translate(x, y); g.scale(s, s); g.globalAlpha *= a;
    var o = 0.35 + 0.65 * Math.abs(Math.sin(flap));
    for (var side = -1; side <= 1; side += 2) {
      g.save(); g.scale(side * o, 1);
      var wg = g.createLinearGradient(0, -10, 24, 10);
      wg.addColorStop(0, '#6a5a4a'); wg.addColorStop(1, '#a69480');
      g.fillStyle = wg;
      g.beginPath(); g.moveTo(1, -2); g.bezierCurveTo(10, -18, 26, -16, 24, -4); g.bezierCurveTo(22, 4, 10, 4, 1, 2); g.fill();
      g.beginPath(); g.moveTo(1, 2); g.bezierCurveTo(10, 6, 18, 16, 10, 18); g.bezierCurveTo(5, 18, 2, 10, 1, 4); g.fill();
      if (eyed) { // 目玉模様
        g.fillStyle = '#efe6d8'; g.beginPath(); g.ellipse(15, -7, 5, 3.6, -0.2, 0, TAU); g.fill();
        g.fillStyle = '#a32a18'; g.beginPath(); g.arc(15.5, -7, 2.6, 0, TAU); g.fill();
        g.fillStyle = '#080505'; g.beginPath(); g.arc(15.5, -7, 1.2, 0, TAU); g.fill();
      } else {
        g.fillStyle = 'rgba(40,30,25,0.55)'; g.beginPath(); g.arc(14, -6, 2.4, 0, TAU); g.fill();
      }
      g.restore();
    }
    g.fillStyle = '#2b221c'; g.beginPath(); g.ellipse(0, 2, 2.2, 7, 0, 0, TAU); g.fill();
    g.strokeStyle = '#2b221c'; g.lineWidth = 0.6;
    g.beginPath(); g.moveTo(-1, -4); g.quadraticCurveTo(-5, -12, -8, -13); g.moveTo(1, -4); g.quadraticCurveTo(5, -12, 8, -13); g.stroke();
    g.restore();
  }

  // ---------- 鳥かごのように曲がる、柔らかい格子 ----------
  function cage(b, t, a, loose, front) {
    if (a <= 0) return;
    var n = 16, top = -300, base = 300, rx = 230;
    g.save(); g.lineCap = 'round';
    for (var i = 0; i < n; i++) {
      var ph = i / n * TAU + t * 0.05, z = Math.cos(ph);
      if ((z > 0) !== front) continue;
      var xb = Math.sin(ph) * rx, sway = Math.sin(t * 0.8 + i) * (6 + loose * 40);
      var sag = loose * 120 * h2(i, 51);
      g.globalAlpha = a * (front ? 0.85 : 0.45);
      g.strokeStyle = front ? VER2 : 'rgba(120,35,20,0.8)'; g.lineWidth = front ? 2.2 : 1.4;
      g.beginPath(); g.moveTo(0, top);
      g.bezierCurveTo(xb * 0.9 + sway, top + 120, xb * 1.15 + sway, base - 160 + sag, xb, base + sag * 0.3); g.stroke();
    }
    // 横の輪（布のようにたわむ）
    if (front) {
      g.globalAlpha = a * 0.5; g.strokeStyle = VER2; g.lineWidth = 1.2;
      for (var k = 1; k <= 4; k++) {
        var yy = top + k / 5 * (base - top), rr = rx * Math.sin(k / 5 * Math.PI * 0.85 + 0.25);
        g.beginPath(); g.ellipse(0, yy + loose * 30 * k, rr, 16 + loose * 10, 0, 0.05, Math.PI - 0.05); g.stroke();
      }
    }
    g.restore();
  }

  // ---------- 繭 ----------
  // 首の下から画面の下まで、黒い外套を全部つつむ、縦長の繭。まっすぐな線で上がるのではなく、糸の束が一本ずつ、右から左から巻きついて、下から上へできていく
  var CO_TOP = 126, CO_N = 86, CO_CUT = 268; // 上のふち・束の数・裂け目のまん中
  function coW(y) { // 高さ y での繭の半分の幅（外套より、いつも外側）
    if (y < 460) { var v = (460 - y) / 344; return 256 * Math.pow(Math.max(0, 1 - v * v), 0.62); }
    return 256 - 24 * Math.pow((y - 460) / 660, 2);
  }
  function cocoon(b, t, wrap, breath, split) {
    if (wrap <= 0) return;
    var i, y, w, p, dir, silk = g.createLinearGradient(-256, 0, 256, 0), rnd = 'round';
    silk.addColorStop(0, 'rgba(82,60,50,0.98)'); silk.addColorStop(0.13, 'rgba(168,144,124,0.98)'); silk.addColorStop(0.42, 'rgba(242,232,218,0.98)'); silk.addColorStop(0.7, 'rgba(214,196,176,0.98)'); silk.addColorStop(0.9, 'rgba(158,132,114,0.98)'); silk.addColorStop(1, 'rgba(78,56,46,0.98)');
    // 束 i が、どこまで巻けたか（下の束から。束ごとに少しずつ早い・遅い）
    var P = []; for (i = 0; i < CO_N; i++) P.push(sm((wrap * 1.5 - (0.02 + 0.92 * clamp((540 - (1120 - i * (1120 - CO_TOP) / (CO_N - 1))) / (540 - CO_TOP), 0, 1) + 0.2 * h2(i, 161))) / 0.34));
    g.save(); g.lineCap = rnd; g.lineJoin = rnd;
    g.translate(0, 460); g.scale(1 + breath * 0.022, 1 + breath * 0.008); g.translate(0, -460);
    function arc(yy, ww, sag, tilt, q, d) { // 手前の半周を、片側から q まで
      var a0 = d > 0 ? 0 : Math.PI, a1 = d > 0 ? Math.PI * q : Math.PI * (1 - q); g.beginPath(); g.ellipse(0, yy, ww, sag, tilt, a0, a1, d < 0); g.stroke();
    }
    for (i = 0; i < CO_N; i++) { // 絹の地（太い束）
      p = P[i]; if (p <= 0.01) continue; y = 1120 - i * (1120 - CO_TOP) / (CO_N - 1); w = coW(y); dir = i % 2 ? 1 : -1;
      g.strokeStyle = silk; var full = p > 0.995, m = full ? 1 : 6, lw = Math.min(25, 8 + w * 0.12), tl = (h2(i, 162) - 0.5) * 0.12; // 巻いている途中は、細い糸の束。先は一本ずつ長さがちがう
      for (var z = 0; z < m; z++) { g.lineWidth = full ? lw : lw * (0.2 + 0.16 * h2(i * 7 + z, 168)); arc(y + (full ? 0 : (z / (m - 1) - 0.5) * lw * 0.95), Math.max(6, w - 9), 6 + w * 0.11, tl + (full ? 0 : (h2(i * 7 + z, 169) - 0.5) * 0.05 * (1 - p)), sm(clamp(p * 1.35 - 0.35 * h2(i * 7 + z, 170), 0, 1)), dir); }
    }
    for (i = 0; i < CO_N * 3; i++) { // 巻きついた糸（五本に一本は赤）
      var k = Math.floor(i / 3); p = P[k]; if (p <= 0.05) continue; y = 1120 - (i / 3 + h2(i, 163) - 0.5) * (1120 - CO_TOP) / (CO_N - 1); if (y < CO_TOP) continue; w = coW(y); dir = k % 2 ? 1 : -1;
      g.strokeStyle = i % 5 === 0 ? 'rgba(180,45,28,0.55)' : i % 2 ? 'rgba(110,86,70,0.3)' : 'rgba(255,250,240,0.4)'; g.lineWidth = i % 5 === 0 ? 1.1 : 0.8;
      arc(y + Math.sin(i * 1.7) * 3, w - 2 - 5 * h2(i, 164), 7 + w * (0.04 + 0.05 * h2(i, 165)), (h2(i, 166) - 0.5) * 0.24, p * (0.82 + 0.18 * h2(i, 167)), dir);
    }
    // ふちと上のほうの、ほつれた綿
    for (i = 0; i < 260; i++) {
      var top = i < 130, sd = i % 2 ? 1 : -1, u; y = top ? CO_TOP + 60 * Math.pow(h2(i, 171), 1.6) : CO_TOP + 40 + 620 * h2(i, 171); p = P[clamp(Math.round((1120 - y) / (1120 - CO_TOP) * (CO_N - 1)), 0, CO_N - 1)]; if (p < 0.6) continue;
      w = coW(y); u = top ? (h2(i, 172) * 2 - 1) * w : sd * (w - 3); var l = 7 + 13 * h2(i, 173), an = top ? -Math.PI / 2 + u / (w + 1) * 1.1 + (h2(i, 174) - 0.5) : (sd > 0 ? 0 : Math.PI) + (h2(i, 174) - 0.5) * 1.8, wv = Math.sin(t * 0.8 + i) * 0.12;
      var yy = top ? y + (5 + w * 0.05) * Math.sqrt(Math.max(0, 1 - Math.pow(u / (w + 1), 2))) * 0.4 : y;
      g.strokeStyle = 'rgba(' + (h2(i, 175) < 0.12 ? '190,60,44' : '236,226,212') + ',' + (0.55 * sm((p - 0.6) / 0.4)).toFixed(3) + ')'; g.lineWidth = 0.7 + 0.8 * h2(i, 176);
      g.beginPath(); g.moveTo(u, yy); g.quadraticCurveTo(u + Math.cos(an + wv) * l * 0.6, yy + Math.sin(an + wv) * l * 0.6, u + Math.cos(an + 0.7 * sd + wv) * l, yy + Math.sin(an + 0.7 * sd + wv) * l); g.stroke();
    }
    // 裂け目（蛾は、ここから出る。まわりに、切れた糸が残る）
    if (split > 0) {
      var sw = split * 36, sg = g.createLinearGradient(-sw, 0, sw, 0), y0 = CO_CUT - 112, y1 = CO_CUT + 126;
      sg.addColorStop(0, 'rgba(20,12,10,0)'); sg.addColorStop(0.5, 'rgba(14,8,6,0.95)'); sg.addColorStop(1, 'rgba(20,12,10,0)');
      g.fillStyle = sg; g.beginPath(); g.moveTo(0, y0); g.quadraticCurveTo(sw, CO_CUT, 0, y1); g.quadraticCurveTo(-sw, CO_CUT, 0, y0); g.fill();
      g.lineWidth = 0.9; for (i = 0; i < 34; i++) { var v2 = (h2(i, 181) * 2 - 1) * 0.9, e = sw * 0.62 * (1 - v2 * v2), s2 = i % 2 ? 1 : -1, yc = CO_CUT + v2 * 116; g.strokeStyle = i % 5 === 0 ? 'rgba(180,45,28,0.7)' : 'rgba(232,220,204,0.75)'; g.beginPath(); g.moveTo(s2 * (e + 5), yc); g.quadraticCurveTo(s2 * e * 0.7, yc + 3, s2 * e * (0.15 + 0.5 * h2(i, 182)), yc + 8 + 8 * h2(i, 183)); g.stroke(); }
    }
    g.restore();
  }

  // ---------- 縦書きの題 ----------
  // 題と作者名も、歌詞と同じ「仕上げの効果がかからない透明な画面」に描いて、ぼやけないようにする（見た目・色・位置は同じ。枠線は付けない。2026-12-17）
  function vtitle(x, y, a) {
    if (a <= 0) return;
    var m = g.getTransform(), c = lg;
    c.save(); c.setTransform(m.a, m.b, m.c, m.d, m.e, m.f);
    c.globalAlpha = a; c.fillStyle = '#0a0604'; c.textAlign = 'center'; c.textBaseline = 'middle'; // 墨の黒だけ（ふちも光も付けない）
    if (EN) {
      // 英語のページ：題と作者名を英語にし、縦書きと同じ位置に、文字を横に寝かせて縦に並べる（本の背表紙のように上から下へ読む）
      c.translate(x, y - 20); c.rotate(Math.PI / 2); c.textAlign = 'left';
      c.font = '700 38px "Iowan Old Style","Palatino Linotype","Book Antiqua",Georgia,serif';
      c.fillText('Soft Cage', 0, 0);
      c.font = '600 17px "Iowan Old Style","Palatino Linotype","Book Antiqua",Georgia,serif';
      c.fillText('Yutaka Yoshioka', 250, 0);
      c.restore();
      return;
    }
    c.font = '700 41px "Hiragino Mincho ProN","Yu Mincho","YuMincho","Noto Serif JP",serif';
    var s = '柔らかな檻';
    for (var i = 0; i < s.length; i++) c.fillText(s[i], x, y + i * 48);
    c.font = '600 17px "Hiragino Mincho ProN","Yu Mincho","YuMincho","Noto Serif JP",serif';
    var s2 = '吉岡有隆';
    for (i = 0; i < s2.length; i++) c.fillText(s2[i], x, y + 262 + i * 20);
    c.restore();
  }

  // ---------- 歌詞：縦書きの題と同じ見せ方で、紙の上に一行ずつ ----------
  var VMAP = { '「': '﹁', '」': '﹂', '『': '﹃', '』': '﹄', '（': '︵', '）': '︶' };
  var SMALLK = 'ぁぃぅぇぉっゃゅょゎァィゥェォッャュョヮ';
  function ctxDefault() { return art.getContext('2d'); }
  function vline(str, x, y, fs, pitch, a, cx) {
    var yy = y, g = cx || ctxDefault();
    for (var i = 0; i < str.length; i++) {
      var ch = str.charAt(i);
      if (ch === '　' || ch === ' ') { yy += pitch * 0.9; continue; }
      var dx = 0, dy = 0, rot = 0;
      if (VMAP[ch]) ch = VMAP[ch];
      else if (ch === '、' || ch === '。') { dx = fs * 0.34; dy = -fs * 0.34; }
      else if (SMALLK.indexOf(ch) >= 0) { dx = fs * 0.08; dy = -fs * 0.08; }
      else if (ch === 'ー' || ch === '〜' || ch === '…') rot = Math.PI / 2;
      g.save(); g.translate(x + dx, yy + dy); if (rot) g.rotate(rot);
      g.globalAlpha = a * 0.92; g.strokeText(ch, 0, 0);
      g.globalAlpha = a; g.fillText(ch, 0, 0);
      g.restore();
      yy += pitch;
    }
  }
  // 歌詞のぼかし用：縁取りの線だけを描く（位置の決め方は vline と同じ）
  function vhalo(str, x, y, fs, pitch, a, g) {
    var yy = y;
    g.globalAlpha = a;
    for (var i = 0; i < str.length; i++) {
      var ch = str.charAt(i);
      if (ch === '　' || ch === ' ') { yy += pitch * 0.9; continue; }
      var dx = 0, dy = 0, rot = 0;
      if (VMAP[ch]) ch = VMAP[ch];
      else if (ch === '、' || ch === '。') { dx = fs * 0.34; dy = -fs * 0.34; }
      else if (SMALLK.indexOf(ch) >= 0) { dx = fs * 0.08; dy = -fs * 0.08; }
      else if (ch === 'ー' || ch === '〜' || ch === '…') rot = Math.PI / 2;
      g.save(); g.translate(x + dx, yy + dy); if (rot) g.rotate(rot);
      g.strokeText(ch, 0, 0);
      g.restore();
      yy += pitch;
    }
  }
  // 歌詞は一行ずつ出して、読み終わるころに消す（一行につき 1文字0.15秒、最低2.5秒）。
  // 一行は「　」で区切った句ごとに縦の列にして、右から左へ並べる。後ろの紙は少しぼかして明るくし、文字を読みやすくする。
  var veilA = document.createElement('canvas'), veilB = document.createElement('canvas');
  var vgA = veilA.getContext('2d'), vgB = veilB.getContext('2d');
  function lyricVeil(x0, y0, x1, y1, a) {
    // 設計座標の四角（x0,y0)-(x1,y1) のまわりを、縮めて広げたぼかしと紙色の薄いもやでおおう
    var dx0 = Math.max(0, Math.floor(CX + K * x0)), dy0 = Math.max(0, Math.floor(CY + K * y0));
    var dx1 = Math.min(W, Math.ceil(CX + K * x1)), dy1 = Math.min(H, Math.ceil(CY + K * y1));
    var dw = dx1 - dx0, dh = dy1 - dy0;
    if (dw < 8 || dh < 8) return;
    var sw = Math.max(2, Math.round(dw / 12)), sh = Math.max(2, Math.round(dh / 12));
    var mw = Math.max(4, Math.round(dw / 3)), mh = Math.max(4, Math.round(dh / 3));
    if (veilA.width !== sw || veilA.height !== sh) { veilA.width = sw; veilA.height = sh; }
    if (veilB.width !== mw || veilB.height !== mh) { veilB.width = mw; veilB.height = mh; }
    vgA.globalCompositeOperation = 'copy'; vgA.imageSmoothingEnabled = true;
    vgA.drawImage(art, dx0, dy0, dw, dh, 0, 0, sw, sh);
    vgB.globalCompositeOperation = 'copy'; vgB.imageSmoothingEnabled = true;
    vgB.drawImage(veilA, 0, 0, sw, sh, 0, 0, mw, mh);
    vgB.globalCompositeOperation = 'source-over';
    vgB.fillStyle = 'rgba(246,240,226,0.4)'; vgB.fillRect(0, 0, mw, mh);
    vgB.globalCompositeOperation = 'destination-in';
    var rg = vgB.createRadialGradient(mw / 2, mw / 2, 0, mw / 2, mw / 2, mw / 2);
    rg.addColorStop(0, 'rgba(0,0,0,1)'); rg.addColorStop(0.55, 'rgba(0,0,0,0.92)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
    vgB.save(); vgB.translate(mw / 2, mh / 2); vgB.scale(1, mh / mw); vgB.translate(-mw / 2, -mw / 2);
    vgB.fillStyle = rg; vgB.fillRect(0, 0, mw, mw);
    vgB.restore();
    vgB.globalCompositeOperation = 'source-over';
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = a; g.imageSmoothingEnabled = true;
    g.drawImage(veilB, 0, 0, mw, mh, dx0, dy0, dw, dh);
    g.restore();
  }
  function drawLyrics(pos) {
    if (!lyOn || !LT.length || pos < LY0 || pos >= LY1 + 0.5) return;
    var li = -1, k;
    for (k = 0; k < LT.length; k++) if (pos >= LT[k].s && pos < LT[k].e) { li = k; break; }
    if (li < 0) return;
    var ln = LT[li];
    var a = sm((pos - ln.s) / 0.35) * (1 - sm((pos - (ln.e - 0.3)) / 0.3));
    if (a <= 0.003) return;
    var cols = ln.cols, n = cols.length, maxc = 1;
    for (k = 0; k < n; k++) maxc = Math.max(maxc, cols[k].length);
    var top = T + (portrait ? 128 : 92), bot = B - (portrait ? 118 : 100);
    var fs = portrait ? 28 : 30, pitch = fs * 1.14;
    if (maxc * pitch > bot - top) { pitch = (bot - top) / maxc; fs = pitch / 1.14; }
    var gap = fs * 1.6, x0 = R - (portrait ? 40 : 104);
    if (EN && ln.en) { drawLyricsEn(ln.en, a, top, bot, x0, portrait); return; }
    var bw = (n - 1) * gap, bh = maxc * pitch;
    lyricVeil(x0 - bw - fs * 1.6, top - fs * 1.2, x0 + fs * 1.6, top + bh + fs * 0.6, a);
    var m = g.getTransform();
    lg.save(); lg.setTransform(m.a, m.b, m.c, m.d, m.e, m.f); lg.textAlign = 'center'; lg.textBaseline = 'middle';
    lg.font = '700 ' + fs.toFixed(1) + 'px "Hiragino Mincho ProN","Yu Mincho","YuMincho","Noto Serif JP",serif';
    lyricInk(fs);
    // 文字のまわりに、紙の色の小さなぼかしだけを付ける（白い枠に見えないよう、縁取りは細く薄く。絵を隠さない。2026-12-19 見直し）
    lg.save(); lyricHalo(fs);
    for (k = 0; k < n; k++) vhalo(cols[k], x0 - k * gap, top + fs * 0.5, fs, pitch, a * 0.7, lg);
    lg.restore();
    for (k = 0; k < n; k++) vline(cols[k], x0 - k * gap, top + fs * 0.5, fs, pitch, a, lg);
    lg.restore();
  }
  // 歌詞の文字と縁取りの色・太さ（日本語・英語で共通）
  function lyricInk(fs) {
    lg.fillStyle = INK; lg.strokeStyle = 'rgba(248,243,232,0.6)'; lg.lineWidth = fs * 0.12; lg.lineJoin = 'round';
  }
  function lyricHalo(fs) {
    lg.strokeStyle = 'rgba(248,243,232,0.32)'; lg.lineWidth = fs * 0.32;
    lg.shadowColor = 'rgba(248,243,232,0.7)'; lg.shadowBlur = Math.max(3, fs * K * 0.4);
  }
  // 英語のページの歌詞：日本語の縦書きと同じ右側の位置に、文字を横に寝かせて縦の列にする（上から下へ読む）。
  // 長い行は、単語の切れ目で右から左へ列を分ける（日本語の縦書きの列の並びと同じ向き）
  var EN_FONT = '"Iowan Old Style","Palatino Linotype","Book Antiqua",Georgia,serif';
  function drawLyricsEn(str, a, top, bot, x0, portrait) {
    var fs = portrait ? 24 : 27, len = bot - top, m = g.getTransform();
    lg.save(); lg.setTransform(m.a, m.b, m.c, m.d, m.e, m.f);
    lg.font = 'italic 600 ' + fs + 'px ' + EN_FONT;
    // 列に分ける
    var words = str.split(' '), cols = [], cur = '';
    for (var i = 0; i < words.length; i++) {
      var t = cur ? cur + ' ' + words[i] : words[i];
      if (cur && lg.measureText(t).width > len) { cols.push(cur); cur = words[i]; } else cur = t;
    }
    if (cur) cols.push(cur);
    while (cols.length > 3 && fs > 16) { fs -= 2; lg.font = 'italic 600 ' + fs + 'px ' + EN_FONT; }
    var gap = fs * 1.55, w = 0;
    for (i = 0; i < cols.length; i++) w = Math.max(w, lg.measureText(cols[i]).width);
    lyricVeil(x0 - (cols.length - 1) * gap - fs * 1.4, top - fs * 0.9, x0 + fs * 1.4, top + w + fs * 0.6, a);
    lg.textAlign = 'left'; lg.textBaseline = 'middle';
    lyricInk(fs);
    for (var pass = 0; pass < 2; pass++) {
      lg.save(); if (pass === 0) lyricHalo(fs);
      for (i = 0; i < cols.length; i++) {
        lg.save(); lg.translate(x0 - i * gap, top); lg.rotate(Math.PI / 2);
        if (pass === 0) { lg.globalAlpha = a * 0.7; lg.strokeText(cols[i], 0, 0); }
        else { lg.globalAlpha = a * 0.92; lg.strokeText(cols[i], 0, 0); lg.globalAlpha = a; lg.fillText(cols[i], 0, 0); }
        lg.restore();
      }
      lg.restore();
    }
    lg.restore();
  }

  // ---------- 1コマ描く ----------
  var uni = { dk: 0, ab: 0 };
  // ---------- シュルレアリスムの不気味さ ----------
  // 紙そのものに開く目：切り込みのように開き、こちらを見る。触ると、みんなそちらを見る
  var PEYE = [[-330, -250, 26], [300, -300, 22], [-420, 60, 30], [380, 120, 26], [-250, 320, 20], [260, 330, 24], [-470, -120, 18], [450, -90, 20], [-150, -380, 16], [140, 420, 18], [470, 300, 16]];
  function paperEye(x, y, s, open, gx, gy, sd) {
    g.save(); g.translate(x, y);
    var oh = s * 0.6 * open;
    g.strokeStyle = 'rgba(40,22,14,0.8)'; g.lineWidth = Math.max(0.8, s * 0.06); g.lineCap = 'round';
    if (open < 0.04) { g.beginPath(); g.moveTo(-s, 0); g.quadraticCurveTo(0, s * 0.12, s, 0); g.stroke(); g.restore(); return; }
    g.beginPath(); g.moveTo(-s, 0); g.quadraticCurveTo(0, -oh * 1.6, s, 0); g.quadraticCurveTo(0, oh * 1.3, -s, 0); g.closePath();
    g.fillStyle = 'rgba(246,238,224,0.95)'; g.fill();
    g.save(); g.clip();
    var ix = gx * s * 0.42, iy = gy * s * 0.2;
    g.fillStyle = VER2; g.beginPath(); g.arc(ix, iy, s * 0.42, 0, TAU); g.fill();
    g.fillStyle = '#120806'; g.beginPath(); g.arc(ix, iy, s * 0.18, 0, TAU); g.fill();
    g.fillStyle = 'rgba(255,240,230,0.7)'; g.beginPath(); g.arc(ix - s * 0.12, iy - s * 0.12, s * 0.07, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(150,30,20,0.35)'; g.lineWidth = 0.6; g.beginPath();
    for (var k = 0; k < 4; k++) { var a0 = h2(sd, k) * TAU; g.moveTo(Math.cos(a0) * s, Math.sin(a0) * oh); g.lineTo(Math.cos(a0) * s * 0.55, Math.sin(a0) * oh * 0.5); }
    g.stroke();
    g.restore();
    g.beginPath(); g.moveTo(-s, 0); g.quadraticCurveTo(0, -oh * 1.6, s, 0); g.quadraticCurveTo(0, oh * 1.3, -s, 0); g.stroke();
    // まつげ
    g.lineWidth = Math.max(0.6, s * 0.04); g.beginPath();
    for (var m = 1; m < 6; m++) { var u = m / 6, lx = lerp(-s, s, u), ly = -oh * 1.6 * 2 * u * (1 - u); g.moveTo(lx, ly); g.lineTo(lx + (u - 0.5) * s * 0.3, ly - s * 0.22); }
    g.stroke();
    g.restore();
  }
  // 紙のふちから伸びてくる、長すぎる腕（関節が多い）
  function longArm(x0, y0, ang, len, reach, t, sd) {
    var pts = [[x0, y0]], a = ang, n = 6, segL = len * reach / n;
    for (var i = 1; i <= n; i++) { a += Math.sin(t * 0.6 + i * 1.3 + sd) * 0.22 + (i % 2 ? 0.18 : -0.2); var p0 = pts[i - 1]; pts.push([p0[0] + Math.cos(a) * segL, p0[1] + Math.sin(a) * segL]); }
    g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
    for (var pass = 0; pass < 2; pass++) {
      g.strokeStyle = pass ? SKIN : 'rgba(40,24,16,0.85)';
      for (i = 1; i < pts.length; i++) {
        var w = lerp(30, 12, i / n) * (pass ? 1 : 1.12);
        g.lineWidth = w; g.beginPath(); g.moveTo(pts[i - 1][0], pts[i - 1][1]); g.lineTo(pts[i][0], pts[i][1]); g.stroke();
      }
    }
    // 関節のしわ
    g.strokeStyle = 'rgba(90,60,44,0.5)'; g.lineWidth = 1;
    for (i = 1; i < pts.length - 1; i++) { g.beginPath(); g.arc(pts[i][0], pts[i][1], 6, 0, TAU * 0.6); g.stroke(); }
    // 手：細長い指が、ゆっくり握ったり開いたり
    var hp = pts[pts.length - 1], curl = 0.5 + 0.5 * Math.sin(t * 0.9 + sd);
    for (var f = 0; f < 5; f++) {
      var fa = a + (f - 2) * 0.32, fl = 46 + 10 * h2(sd, f);
      var mx = hp[0] + Math.cos(fa) * fl * 0.55, my = hp[1] + Math.sin(fa) * fl * 0.55;
      var ea = fa + curl * 1.1, ex = mx + Math.cos(ea) * fl * 0.55, ey = my + Math.sin(ea) * fl * 0.55;
      for (pass = 0; pass < 2; pass++) {
        g.strokeStyle = pass ? SKIN : 'rgba(40,24,16,0.85)'; g.lineWidth = pass ? 6.5 : 8.5;
        g.beginPath(); g.moveTo(hp[0], hp[1]); g.lineTo(mx, my); g.lineTo(ex, ey); g.stroke();
      }
      g.fillStyle = 'rgba(160,50,40,0.6)'; g.beginPath(); g.arc(ex, ey, 2.4, 0, TAU); g.fill();
    }
    g.restore();
  }
  // 宙を漂う、赤い糸で縫われた唇
  function lips(x, y, s, a, t, sd) {
    g.save(); g.translate(x, y); g.rotate(Math.sin(t * 0.4 + sd) * 0.3); g.scale(s, s); g.globalAlpha *= a;
    g.fillStyle = '#9a2416';
    g.beginPath(); g.moveTo(-30, 0); g.bezierCurveTo(-20, -14, -6, -10, 0, -6); g.bezierCurveTo(6, -10, 20, -14, 30, 0); g.bezierCurveTo(16, 16, -16, 16, -30, 0); g.fill();
    g.strokeStyle = 'rgba(40,10,6,0.9)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(-30, 0); g.quadraticCurveTo(0, 3, 30, 0); g.stroke();
    g.strokeStyle = INK; g.lineWidth = 1.6; g.beginPath();
    for (var k = -2; k <= 2; k++) { var xx = k * 10; g.moveTo(xx - 4, -8); g.lineTo(xx + 4, 8); g.moveTo(xx + 4, -8); g.lineTo(xx - 4, 8); }
    g.stroke();
    g.strokeStyle = VER; g.lineWidth = 1; g.beginPath(); g.moveTo(24, 6); g.quadraticCurveTo(40 + Math.sin(t + sd) * 10, 40, 30, 90); g.stroke();
    g.restore();
  }

  function render(t, loops) {
    var b = t / BAR, i;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    g.drawImage(paper, 0, 0);
    // 物語が進むほど紙が焼けて暗くなる
    var dk = 0.04 + 0.12 * sm((b - 6) / 8) + 0.22 * sm((b - 16) / 10) + 0.2 * sm((b - 30) / 8) - 0.46 * sm((b - 43) / 4);
    dk = clamp(dk, 0, 0.6);
    if (dk > 0) { g.fillStyle = 'rgba(60,32,18,' + (dk * 0.47) + ')'; g.fillRect(0, 0, W, H); }
    g.setTransform(K, 0, 0, K, CX, CY);
    var lay = portrait ? 0.86 : 1;
    // 女性と日輪の位置
    var sunY = lerp(380, -150, sm((b - 6) / 3.2)) + 520 * sm((b - 44) / 4);
    var sunA = sm((b - 6) / 2.2) * (1 - sm((b - 44.5) / 2.5));
    var eyeAmt = sm((b - 26) / 4) * (1 - sm((b - 43) / 2));
    var lid = win(b, 40.2, 41.2, 42.2, 43);
    var pupil = 0.3 + 0.5 * win(b, 21, 22, 23.5, 24.5) + 0.5 * win(b, 33, 34, 36, 37);
    // 糸（奥）
    var conv = sm((b - 24) / 6) * (1 - sm((b - 43) / 2));
    var tight = sm((b - 18) / 6);
    var fadeThreads = 1 - sm((b - 43.5) / 3);
    g.save(); g.scale(lay, lay);
    // 紙に開く目（糸が張りはじめるころから、ひとつずつ）
    var eyeOn = sm((b - 13) / 2) * (1 - sm((b - 43) / 1.5));
    if (eyeOn > 0) {
      var tp0 = wallT - tap.t0, lookTap = tp0 > 0.2 && tp0 < 3.4;
      for (i = 0; i < PEYE.length; i++) {
        var pe = PEYE[i], op = sm((b - 13.5 - i * 2.2) / 1.2) * eyeOn;
        if (op <= 0) continue;
        var bk = (t * 0.37 + h2(i, 91) * 7) % 5.3; if (bk < 0.25) op *= Math.abs(Math.cos(bk / 0.25 * Math.PI));
        var egx = lookTap ? clamp((tap.x - pe[0]) / 300, -1, 1) : clamp(-pe[0] / 600, -1, 1) + Math.sin(t * 0.3 + i) * 0.3;
        var egy = lookTap ? clamp((tap.y - pe[1]) / 300, -1, 1) : clamp(-pe[1] / 600, -1, 1);
        paperEye(pe[0] * (portrait ? 0.62 : 1), pe[1], pe[2] * 1.6, op, egx, egy, i);
      }
    }
    // 縫われた唇が、紙の下から浮かんでのぼる
    if (b > 17 && b < 42) {
      for (i = 0; i < 6; i++) {
        var la = win(b, 17 + i * 2.5, 19 + i * 2.5, 36 + i, 40 + i * 0.3);
        if (la <= 0) continue;
        var ly = lerp(B + 60, T - 60, ((b - 17 - i * 2.5) / 14) % 1), lx = (h2(i, 95) - 0.5) * (R - L) * 0.85;
        if (Math.abs(lx) < 160) lx += lx < 0 ? -180 : 180;
        lips(lx, ly, 1 + h2(i, 96), la * 0.85, t, i);
      }
    }
    for (i = 0; i < THR.length; i++) {
      var th = THR[i];
      if (i >= 4 && i % 2 === 1) continue; // 奥の半分
      var prog = sm((b - th.ta) / 1.6);
      drawThread(th, b, t, prog, th.keep ? 1 : (i < 4 ? 1 - 0.3 * sm((b - 6) / 3) : 1) * (th.keep ? 1 : fadeThreads), conv, tight);
    }
    if (sunA > 0) { g.globalAlpha = sunA; sun(0, sunY, 150, t, eyeAmt, lid, pupil); g.globalAlpha = 1; }
    cage(b, t, sm((b - 19) / 4) * (1 - sm((b - 41) / 2.5)), sm((b - 35) / 6), false);
    // 女性
    var wa = sm((b - 7.5) / 2.5) * (1 - sm((b - 44.5) / 2.5));
    if (wa > 0) {
      var blink = 0;
      var BL = [11.6, 17.2, 22.9, 29.5, 31.2, 38.3];
      for (i = 0; i < BL.length; i++) { var d = (b - BL[i]) * BAR; if (d > 0 && d < 0.32) blink = Math.sin(d / 0.32 * Math.PI); }
      // 視線：ふだんはゆっくり漂い、触った所をあとから見る
      var tx = Math.sin(t * 0.21) * 0.7 + (vn(t * 0.13) - 0.5), ty = Math.sin(t * 0.17 + 1) * 0.4;
      var tp = wallT - tap.t0;
      if (tp > 0.35 && tp < 3.2) { tx = clamp((tap.x - 20) / 220, -1, 1); ty = clamp((tap.y - 40) / 200, -1, 1); }
      gaze.x += (tx - gaze.x) * 0.06; gaze.y += (ty - gaze.y) * 0.06;
      var wst = { blink: blink, pupil: pupil, stitch: sm((b - 17) / 6) * (b < 44 ? 1 : 1), moth: sm((b - 37) / 2) * (1 - sm((b - 42) / 1.5)) };
      // 彼女が、ずれて二重・三重にかさなる（拍の頭で、ひくっと横へすべる）
      var gh = reduce ? 0 : win(b, 27, 29, 40, 42.5);
      if (gh > 0) {
        var bp = (t / BEAT) % 1, jerk = Math.pow(1 - bp, 6);
        for (var gi = -1; gi <= 1; gi += 2) {
          g.globalAlpha = wa * gh * 0.22;
          woman(gi * (26 + 40 * jerk + 14 * Math.sin(t * 0.7)), 40 + gi * 6, 1.02 + 0.02 * gi, wst);
        }
      }
      g.globalAlpha = wa;
      woman(0, 40, 1, wst);
      g.globalAlpha = 1;
    }
    cocoon(b, t, sm((b - 24.5) / 6) * (1 - sm((b - 42.5) / 2)), Math.sin(t * TAU / (BAR * 0.5)) * sm((b - 26) / 2), sm((b - 34) / 3));
    cage(b, t, sm((b - 19) / 4) * (1 - sm((b - 41) / 2.5)), sm((b - 35) / 6), true);
    // 紙のふちから、長すぎる腕が何本も伸びてくる（彼女の手前で止まる）
    var armOn = reduce ? 0 : win(b, 23, 27, 41, 43.5);
    if (armOn > 0) {
      var ARMS = [[L - 20, B - 120, -0.5, 1], [R + 20, B - 80, Math.PI + 0.45, 2], [L - 20, T + 140, 0.35, 3], [R + 20, T + 260, Math.PI - 0.3, 4], [-120, B + 30, -1.25, 5]];
      for (i = 0; i < ARMS.length; i++) {
        var ar = ARMS[i], rch = armOn * sm((b - 23 - i * 1.4) / 3) * (0.85 + 0.15 * Math.sin(t * 0.5 + i));
        if (rch > 0.02) longArm(ar[0] / lay, ar[1] / lay, ar[2], portrait ? 300 : 360, rch, t, ar[3]);
      }
    }
    // 糸（手前の半分）
    for (i = 5; i < THR.length; i += 2) {
      var th2 = THR[i];
      drawThread(th2, b, t, sm((b - th2.ta) / 1.6), fadeThreads, conv, tight);
    }
    // 蛾の群れ：繭の裂け目から出て、上へ渦を巻く
    if (b > 34 && b < 46) {
      var bm = b - 34;
      for (i = 0; i < 70; i++) {
        var born = h2(i, 71) * 7, age = (bm - born) * BAR;
        if (age < 0 || age > 18) continue;
        var ang = h2(i, 72) * TAU + age * (0.5 + h2(i, 73) * 0.6) * (i % 2 ? 1 : -1);
        var rad = 20 + age * (18 + h2(i, 74) * 16);
        var mx = Math.cos(ang) * rad * 0.9, my = CO_CUT - 20 - age * (22 + 10 * h2(i, 75)) + Math.sin(ang) * rad * 0.35;
        var fa = sm(age / 1.2) * (1 - sm((b - 43) / 2.5));
        moth(mx, my, 0.8 + h2(i, 76) * 0.9 + age * 0.03, t * (14 + h2(i, 77) * 8) + i, fa, h2(i, 78) > 0.78);
      }
    }
    g.restore();
    // 檻が見る人の前に来る：手前を横切る太い、ぼけた糸
    var fg = win(b, 38.5, 40.5, 42.5, 44);
    if (fg > 0) {
      g.save(); g.lineCap = 'round';
      for (i = 0; i < 7; i++) {
        var yy = lerp(T, B, (i + 0.5) / 7) + Math.sin(t * 0.5 + i) * 20, wv = 10 + 16 * h2(i, 81);
        for (var k = 0; k < 4; k++) {
          g.globalAlpha = fg * (0.13 - k * 0.025); g.strokeStyle = VER2; g.lineWidth = wv * (1 + k * 0.9);
          g.beginPath(); g.moveTo(L - 40, yy - 60 + i * 9); g.quadraticCurveTo(0, yy + 60 * Math.sin(t * 0.3 + i), R + 40, yy + 40 - i * 7); g.stroke();
        }
      }
      g.restore();
    }
    // 題
    var tA = sm((b - 0.8) / 2) * (1 - sm((b - 5) / 1.5)) + sm((b - 45.5) / 2) * (1 - sm((b - 49.6) / 0.4));
    // 題と歌詞（明朝・墨色の縦書き。文字は別の透明な画面に描く）
    lg.setTransform(1, 0, 0, 1, 0, 0); lg.clearRect(0, 0, lyc.width, lyc.height);
    // 縦長の画面では、左上の展示名の文字と重ならないよう少し下げる（2026-12-17）
    // 紙の暗いふちから離して、明るいところに置く（2026-12-25 運用者の依頼）
    vtitle(portrait ? L + 62 : L + 172, portrait ? T + 152 : -136, tA);
    drawLyrics(t);
    // 終わり：何もなくなった紙に、赤い目のしみがひとつ残り、一度だけまばたく
    var es = win(b, 46.2, 47.2, 49.3, 49.9);
    if (es > 0) {
      g.save(); g.globalAlpha = es * 0.85;
      var bl2 = 0, dd2 = (b - 48.4) * BAR; if (dd2 > 0 && dd2 < 0.4) bl2 = Math.sin(dd2 / 0.4 * Math.PI);
      g.fillStyle = 'rgba(160,40,25,0.25)'; g.beginPath(); g.ellipse(60, 30, 34, 12, -0.05, 0, TAU); g.fill();
      g.fillStyle = VER; g.beginPath(); g.ellipse(60, 30, 7, 7 * (1 - bl2) + 0.5, 0, 0, TAU); g.fill();
      g.strokeStyle = 'rgba(90,20,12,0.7)'; g.lineWidth = 1;
      g.beginPath(); g.moveTo(32, 30); g.quadraticCurveTo(60, 30 - 16 * (1 - bl2), 88, 29); g.moveTo(32, 30); g.quadraticCurveTo(60, 30 + 12 * (1 - bl2), 88, 29); g.stroke();
      g.restore();
    }
    uni.dk = dk; uni.ab = reduce ? 0 : 0.3 * win(b, 33, 35, 41, 43) + 0.15 * win(b, 21, 22, 23.5, 24.5);
  }

  // ---------- WebGL finishing pass ----------
  var prog = null, tex = null, U = {};
  function initGL() {
    if (!gl) return false;
    var vs = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
    var fs = [
      'precision mediump float;',
      'uniform sampler2D T;uniform vec2 R;uniform float t,fr,mo,dk,ab;varying vec2 v;',
      'float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}',
      'float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}',
      'void main(){',
      ' vec2 uv=v;vec2 c=uv-.5;float r2=dot(c,c);',
      ' uv=.5+c*(1.+.025*r2+.006*sin(t*.35)*mo);',
      ' uv+=vec2(n(vec2(uv.y*4.,t*.25))-.5,n(vec2(uv.x*4.,t*.21+5.))-.5)*.0018*mo*(.4+dk);',
      ' vec2 d=c*(.0014+.006*ab);',
      ' vec3 col=vec3(texture2D(T,uv+d).r,texture2D(T,uv).g,texture2D(T,uv-d).b);',
      ' vec2 px=1./R;vec3 bl=vec3(0.);',
      ' for(int i=0;i<6;i++){float a=float(i)*1.047+.4;bl+=texture2D(T,uv+vec2(cos(a),sin(a))*px*2.2).rgb;}',
      ' bl/=6.;col=min(col,mix(col,bl,.7));',
      ' float tooth=n(gl_FragCoord.xy*.55)*.5+n(gl_FragCoord.xy*.09+3.)*.5;',
      ' col*=.94+.09*tooth;',
      ' float m=dot(col,vec3(.299,.587,.114));',
      ' vec3 sep=vec3(m)*vec3(1.07,.96,.8);',
      ' col=mix(col,mix(col,sep,.45)*(1.-.24*dk),dk);',
      ' col*=1.-r2*(.62+.95*dk);',
      ' col=col*1.04+.012;',
      ' col*=1.-.02*n(vec2(t*1.3,2.))*mo;',
      ' col+=(h(gl_FragCoord.xy+fr*13.17)-.5)*.065;',
      ' if(uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.)col=vec3(0.);',
      ' gl_FragColor=vec4(clamp(col,0.,1.),1.);}'
    ].join('\n');
    function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { throw new Error(gl.getShaderInfoLog(s)); } return s; }
    try {
      prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error('link');
    } catch (e) { gl = null; prog = null; g2 = view.getContext('2d'); return false; }
    view.addEventListener('webglcontextlost', function (e) { // 途中で絵が出せなくなったら、止めて知らせる
      e.preventDefault(); pause();
      var p = document.createElement('p'); p.setAttribute('role', 'status'); p.className = 'gl-lost';
      p.textContent = TX('映像が途中で止まりました。再読み込みで、もう一度試せます。', 'The video stopped. Reload the page to try again.');
      document.body.appendChild(p);
    });
    gl.useProgram(prog);
    var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    ['T', 'R', 't', 'fr', 'mo', 'dk', 'ab'].forEach(function (k) { U[k] = gl.getUniformLocation(prog, k); });
    return true;
  }
  function present(t) {
    if (gl && prog) {
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, art);
      gl.uniform1i(U.T, 0); gl.uniform2f(U.R, W, H); gl.uniform1f(U.t, t % 1000);
      gl.uniform1f(U.fr, Math.floor(t * 12) % 997); gl.uniform1f(U.mo, reduce ? 0 : 1);
      gl.uniform1f(U.dk, uni.dk); gl.uniform1f(U.ab, uni.ab);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    } else if (g2) {
      g2.drawImage(art, 0, 0);
      var vg = g2.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.hypot(W, H) * 0.6);
      vg.addColorStop(0, 'rgba(30,15,8,0)'); vg.addColorStop(1, 'rgba(30,15,8,' + (0.29 + uni.dk * 0.42) + ')');
      g2.fillStyle = vg; g2.fillRect(0, 0, W, H);
    }
  }

  // ============================================================
  //  音（すべて合成。歌も言葉もない、不気味なBGM）
  // ============================================================
  var AC = null, quiet = null, master = null, mfilt = null, verb = null, noiseBuf = null, airG = null, sndOn = true;
  function mtof(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  function initAudio() {
    var Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return false;
    try { AC = new Ctx(); } catch (e) { AC = null; return false; }
    master = AC.createGain(); master.gain.value = 0;
    mfilt = AC.createBiquadFilter(); mfilt.type = 'lowpass'; mfilt.frequency.value = 16000; mfilt.Q.value = 0.4;
    var comp = AC.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 3.5; comp.attack.value = 0.01; comp.release.value = 0.3;
    master.connect(mfilt); mfilt.connect(comp); quiet = window.TomoshibiSound.exit(AC, { isOn: function () { return playing; } }); comp.connect(quiet.node);
    var len = AC.sampleRate * 2, i;
    noiseBuf = AC.createBuffer(1, len, AC.sampleRate);
    var nd = noiseBuf.getChannelData(0); for (i = 0; i < len; i++) nd[i] = Math.random() * 2 - 1;
    var ir = AC.createBuffer(2, AC.sampleRate * 4, AC.sampleRate);
    for (var ch = 0; ch < 2; ch++) { var d = ir.getChannelData(ch); for (i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3.2); }
    verb = AC.createConvolver(); verb.buffer = ir; var vg = AC.createGain(); vg.gain.value = 0.45; verb.connect(vg); vg.connect(master);
    // 部屋の空気（紙がこすれるような、低いざわめき）
    var rs = AC.createBufferSource(); rs.buffer = noiseBuf; rs.loop = true;
    var bp = AC.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 420; bp.Q.value = 0.6;
    airG = AC.createGain(); airG.gain.value = 0.0;
    rs.connect(bp); bp.connect(airG); airG.connect(master); rs.start();
    return true;
  }
  function env(gn, t, a, peak, d) { gn.gain.setValueAtTime(0.0001, t); gn.gain.linearRampToValueAtTime(peak, t + a); gn.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
  // 心臓の音（どくん、どくん）
  function heart(t, v) {
    for (var k = 0; k < 2; k++) {
      var tt = t + k * 0.24, o = AC.createOscillator(), gn = AC.createGain(), f = AC.createBiquadFilter();
      o.frequency.setValueAtTime(k ? 58 : 66, tt); o.frequency.exponentialRampToValueAtTime(34, tt + 0.16);
      f.type = 'lowpass'; f.frequency.value = 180;
      env(gn, tt, 0.006, (k ? 0.5 : 0.75) * v, 0.22); o.connect(f); f.connect(gn); gn.connect(master); o.start(tt); o.stop(tt + 0.3);
    }
  }
  // 低いうなり（チェロを何本も、少しずつずらして）
  function drone(t, ms, dur, v, det) {
    var f = AC.createBiquadFilter(), gn = AC.createGain(), lfo = AC.createOscillator(), lg = AC.createGain();
    f.type = 'lowpass'; f.frequency.value = 520; f.Q.value = 2.5;
    lfo.frequency.value = 0.09; lg.gain.value = 260; lfo.connect(lg); lg.connect(f.frequency);
    gn.gain.setValueAtTime(0.0001, t); gn.gain.linearRampToValueAtTime(0.06 * v, t + 1.6); gn.gain.setValueAtTime(0.06 * v, t + dur - 0.8); gn.gain.linearRampToValueAtTime(0.0001, t + dur + 1.4);
    f.connect(gn); gn.connect(master); gn.connect(verb);
    for (var i = 0; i < ms.length; i++) for (var dd = -1; dd <= 1; dd += 2) {
      var o = AC.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(ms[i]) * det; o.detune.value = dd * (6 + i * 3);
      o.connect(f); o.start(t); o.stop(t + dur + 1.6);
    }
    lfo.start(t); lfo.stop(t + dur + 1.6);
  }
  // オルゴール（少し音程がずれる）
  function box(t, m, v, det, cents) {
    var o = AC.createOscillator(), o2 = AC.createOscillator(), gn = AC.createGain(), g2n = AC.createGain();
    o.type = 'triangle'; o.frequency.value = mtof(m) * det; o.detune.value = cents || 0;
    o2.type = 'sine'; o2.frequency.value = mtof(m) * det * 5.4; o2.detune.value = cents || 0;
    env(gn, t, 0.004, 0.15 * v, 1.4); env(g2n, t, 0.002, 0.04 * v, 0.35);
    o.connect(gn); o2.connect(g2n); gn.connect(master); g2n.connect(master); gn.connect(verb); g2n.connect(verb);
    o.start(t); o2.start(t); o.stop(t + 1.5); o2.stop(t + 0.4);
  }
  // 逆回しのような、ふくらんで消える音
  function swell(t, m, dur, v) {
    var o = AC.createOscillator(), gn = AC.createGain(), f = AC.createBiquadFilter();
    o.type = 'triangle'; o.frequency.value = mtof(m); f.type = 'lowpass'; f.frequency.value = 2200;
    gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(0.09 * v, t + dur); gn.gain.linearRampToValueAtTime(0.0001, t + dur + 0.04);
    o.connect(f); f.connect(gn); gn.connect(verb); gn.connect(master); o.start(t); o.stop(t + dur + 0.1);
  }
  // 糸がきしむ・張る音
  function pull(t, v, up) {
    var s = AC.createBufferSource(); s.buffer = noiseBuf; var f = AC.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 22;
    var f0 = 180 + Math.random() * 200;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(up ? f0 * 3.2 : f0 * 0.6, t + 0.9);
    var gn = AC.createGain(); gn.gain.setValueAtTime(0.0001, t); gn.gain.linearRampToValueAtTime(0.55 * v, t + 0.3); gn.gain.exponentialRampToValueAtTime(0.0001, t + 1.0);
    s.connect(f); f.connect(gn); gn.connect(master); gn.connect(verb); s.start(t, Math.random()); s.stop(t + 1.05);
  }
  function pluck(t, m, v) {
    var o = AC.createOscillator(), gn = AC.createGain(), f = AC.createBiquadFilter();
    o.type = 'sawtooth'; o.frequency.value = mtof(m); f.type = 'lowpass'; f.frequency.setValueAtTime(2600, t); f.frequency.exponentialRampToValueAtTime(300, t + 0.4);
    env(gn, t, 0.002, 0.12 * v, 0.9); o.connect(f); f.connect(gn); gn.connect(master); gn.connect(verb); o.start(t); o.stop(t + 1);
  }
  // 息（ことばのない、布の中の呼吸）
  function breath(t, dur, v, inhale) {
    var s = AC.createBufferSource(); s.buffer = noiseBuf; s.loop = true; var f = AC.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.4;
    f.frequency.setValueAtTime(inhale ? 900 : 1500, t); f.frequency.linearRampToValueAtTime(inhale ? 1600 : 700, t + dur);
    var gn = AC.createGain(); gn.gain.setValueAtTime(0.0001, t); gn.gain.linearRampToValueAtTime(0.07 * v, t + dur * 0.45); gn.gain.linearRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(gn); gn.connect(master); s.start(t, Math.random()); s.stop(t + dur + 0.05);
  }
  // 羽音
  function flutter(t, dur, v) {
    var s = AC.createBufferSource(); s.buffer = noiseBuf; s.loop = true; var f = AC.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2400; f.Q.value = 0.8;
    var am = AC.createGain(), lfo = AC.createOscillator(), lg = AC.createGain(); lfo.type = 'square'; lfo.frequency.value = 22 + Math.random() * 14; lg.gain.value = 0.5; am.gain.value = 0.5;
    lfo.connect(lg); lg.connect(am.gain);
    var gn = AC.createGain(); gn.gain.setValueAtTime(0.0001, t); gn.gain.linearRampToValueAtTime(0.05 * v, t + 0.15); gn.gain.linearRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(am); am.connect(gn); gn.connect(master); gn.connect(verb); s.start(t, Math.random()); lfo.start(t); s.stop(t + dur + 0.05); lfo.stop(t + dur + 0.05);
  }
  function twangSnd() {
    if (!AC || !sndOn || !playing) return; // 一時停止中にためた音が、再開したときに一度に鳴らないように
    var t = AC.currentTime + 0.01; pluck(t, 40 + Math.floor(Math.random() * 3) * 5, 1.2); pull(t + 0.02, 0.5, Math.random() > 0.5);
  }

  // 旋律（イ短調のオルゴール。ときどき半音ずれる）
  var MEL = [[0, 81], [4, 79], [8, 76], [12, 77], [16, 76], [24, 72], [28, 71], [32, 69], [44, 68]];
  var DR = [[45, [57, 64]], [45, [57, 63]], [41, [57, 64]], [40, [56, 64]]];
  function schedStep(step, when) {
    var BAR = BAR0 / rate; // 倍速のときは音の長さも短く
    var s = ((step % TSTEPS) + TSTEPS) % TSTEPS, bar = Math.floor(s / 16), st = s % 16;
    var sec = secAt(bar)[0], i;
    var s32 = (bar % 4) * 16 + st;
    var det = 1;
    if (sec === 'end') det = Math.pow(2, -((bar - 43) * 16 + st) / (7 * 16) * 1.0 / 12);
    if (st === 0) {
      var ag = { paper: 0.05, sun: 0.04, thread: 0.05, cocoon: 0.07, moth: 0.06, end: 0.03 }[sec];
      airG.gain.setTargetAtTime(ag, when, 1.2);
      var mf = sec === 'moth' && bar >= 41 ? lerp(16000, 900, clamp((bar - 41) / 2, 0, 1)) : sec === 'end' ? 3200 : 16000;
      mfilt.frequency.setTargetAtTime(mf, when, 0.9);
    }
    // うなり
    if (st === 0 && bar % 2 === 0 && sec !== 'paper' && !(sec === 'moth' && bar >= 42)) {
      var dr = DR[(bar / 2) % 4];
      var add = sec === 'cocoon' || sec === 'moth' ? [dr[0] + 6] : [];
      drone(when, [dr[0] - 12, dr[0]].concat(dr[1].map(function (x) { return x - 12; })).concat(add), BAR * 2, sec === 'end' ? 0.6 : sec === 'sun' ? 0.7 : 1, det);
    }
    if (sec === 'paper' && st === 0 && bar === 1) drone(when, [33, 45], BAR * 5, 0.55, 1);
    // オルゴール
    var useMel = sec === 'paper' ? bar >= 2 : sec !== 'moth' || bar < 42;
    if (useMel) {
      for (i = 0; i < MEL.length; i++) if (MEL[i][0] === s32) {
        var m = MEL[i][1];
        var wrong = (sec === 'thread' || sec === 'cocoon' || sec === 'moth') && h2(bar, i) > 0.7 ? -1 : 0;
        var cents = (h2(bar * 3 + i, 5) - 0.5) * (sec === 'cocoon' || sec === 'moth' ? 55 : 18);
        box(when, m + wrong - (sec === 'end' ? 12 : 0), sec === 'paper' ? 0.7 : 0.9, det, cents);
        if (sec === 'cocoon' && h2(bar, i + 9) > 0.6) box(when + BEAT * 0.5, m + 6, 0.35, det, cents);
      }
    }
    // 心臓
    if (sec === 'sun' && bar >= 9 && st === 0) heart(when, 0.6);
    if (sec === 'thread' && (st === 0 || st === 8)) heart(when, 0.75);
    if (sec === 'cocoon' && (st === 0 || st === 6 || st === 12)) heart(when, 0.9);
    if (sec === 'moth' && bar < 42 && st % 4 === 0) heart(when, 0.95);
    if (sec === 'end' && bar < 46 && st === 0 && bar % 2 === 1) heart(when, 0.45);
    // 糸
    if (sec === 'paper' && st === 0 && bar < 5 && bar >= 0) pull(when + BEAT * 0.5, 0.6, true);
    if (sec === 'thread' && (st === 4 || st === 12) && h2(bar, st) > 0.35) pull(when, 0.8, h2(bar, st + 1) > 0.5);
    if (sec === 'thread' && st % 2 === 0 && h2(bar, st + 40) > 0.82) pluck(when, 28 + Math.floor(h2(bar, st + 41) * 4) * 6, 0.6);
    // 息（布が膨らむのに合わせて）
    if (sec === 'cocoon' && (st === 0 || st === 8)) breath(when, BEAT * 1.9, 1, true);
    if (sec === 'cocoon' && (st === 4 || st === 12)) breath(when, BEAT * 1.9, 0.8, false);
    // 羽音と、ふくらむ音
    if (sec === 'moth' && bar < 42 && st % 4 === 2) flutter(when, BEAT * (0.8 + h2(bar, st)), 0.6 + (bar - 34) * 0.08);
    if (sec === 'moth' && bar < 42 && st === 0) swell(when, 64 + ((bar * 5) % 7), BAR * 0.95, 0.9);
    if (sec === 'sun' && st === 0 && bar % 2 === 1) swell(when, 76, BAR * 0.9, 0.5);
    if (sec === 'moth' && bar === 41 && st === 0) { for (i = 0; i < 4; i++) swell(when, 60 + i * 1 + (i > 1 ? 12 : 0), BAR * 1.0, 0.7); }
  }

  // ============================================================
  //  時計・再生制御
  // ============================================================
  var playing = false, started = false, anchorSong = 0, anchorClock = 0, nextStep = 0, loops = 0, wallT = 0;
  var tap = { x: 0, y: 0, t0: -9 };
  function clock() { return AC ? AC.currentTime : performance.now() / 1000; }
  var rate = 1; // 倍速（ほかの展示と同じ：ふつう → ×1.25 → ×1.5 → ×2）
  function songPos() { return playing ? anchorSong + (clock() - anchorClock) * rate : anchorSong; }
  function reanchor(pos) { anchorSong = pos; anchorClock = clock(); nextStep = Math.ceil(pos / STEP - 1e-6); }
  function pump() {
    if (!AC || !playing || !sndOn) { return; }
    var now = AC.currentTime, ahead = now + 0.2, guard = 0;
    while (guard++ < 64) {
      var ts = anchorClock + (nextStep * STEP - anchorSong) / rate;
      if (ts > ahead) break;
      if (ts >= now - 0.03) { try { schedStep(nextStep, Math.max(ts, now)); } catch (e) { /* 一音の失敗で止めない */ } }
      nextStep++;
    }
  }
  function setSound(on) {
    sndOn = on;
    if (on && !AC) { var p0 = songPos(); if (initAudio()) reanchor(p0); }
    if (AC) {
      if (on && AC.state === 'suspended' && playing) quiet.free();
      master.gain.cancelScheduledValues(AC.currentTime);
      master.gain.setTargetAtTime(on ? 0.9 : 0, AC.currentTime, 0.08);
      if (on) nextStep = Math.ceil(songPos() / STEP);
    }
    ui.snd.textContent = on ? TX('音：あり', 'Sound: on') : TX('音：なし', 'Sound: off');
    ui.snd.setAttribute('aria-pressed', on ? 'true' : 'false');
  }
  function play() {
    if (playing) return;
    var p = anchorSong;
    playing = true;
    if (AC) { quiet.free().then(function () { reanchor(p); }); }
    reanchor(p);
    ui.play.textContent = TX('一時停止', 'Pause');
  }
  function pause() {
    if (!playing) return;
    var p = songPos(); playing = false; anchorSong = p;
    if (AC) quiet.hold(); // 音を下げてから止める（いきなり切ると雑音になる）
    ui.play.textContent = TX('再生', 'Play');
  }

  // ---------- UI ----------
  var ui = {
    gate: document.getElementById('gate'), goS: document.getElementById('goSnd'), goM: document.getElementById('goMute'),
    burger: document.getElementById('burger') || document.createElement('button'), menu: document.getElementById('menu') || document.createElement('div'), play: document.getElementById('bPlay'),
    snd: document.getElementById('bSnd'), re: document.getElementById('bRe'), top: document.getElementById('top') || document.createElement('div')
  };
  function start(withSound) {
    if (started) return;
    started = true;
    ui.gate.hidden = true;
    document.body.classList.remove('gated');
    document.body.classList.add('playing');
    if (withSound) { initAudio(); }
    setSound(!!withSound && !!AC);
    anchorSong = 0; play();
    poke();
  }
  ui.goS.addEventListener('click', function () { start(true); });
  // ほかの展示と同じ操作（文字で見る・鑑賞モード）
  (function () {
    var tb = document.getElementById('textBtn'), tx = document.getElementById('text');
    if (tb && tx) tb.addEventListener('click', function (e) { e.stopPropagation(); var on = !tx.classList.contains('on'); tx.classList.toggle('on', on); tb.setAttribute('aria-expanded', on ? 'true' : 'false'); });
    var im = document.getElementById('immerse'), rs = document.getElementById('restore');
    if (im) im.addEventListener('click', function (e) { e.stopPropagation(); document.body.classList.add('immersive'); });
    if (rs) rs.addEventListener('click', function (e) { e.stopPropagation(); document.body.classList.remove('immersive'); });
    window.addEventListener('keydown', function (e) { if (e.key === 'Escape') document.body.classList.remove('immersive'); });
  })();
  ui.goM.addEventListener('click', function () { start(false); });
  ui.burger.addEventListener('click', function (e) {
    e.stopPropagation();
    var open = ui.menu.classList.toggle('open');
    ui.burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    poke();
  });
  ui.play.addEventListener('click', function (e) { e.stopPropagation(); if (playing) pause(); else play(); });
  ui.snd.addEventListener('click', function (e) { e.stopPropagation(); setSound(!sndOn); });
  ui.re.addEventListener('click', function (e) { e.stopPropagation(); loops = 0; reanchor(0); if (!playing) anchorSong = 0; });
  ui.menu.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
  ui.top.addEventListener('pointerdown', function (e) { e.stopPropagation(); });

  var idleTimer = 0;
  function poke() { document.body.classList.remove('idle'); clearTimeout(idleTimer); idleTimer = setTimeout(function () { if (!ui.menu.classList.contains('open')) document.body.classList.add('idle'); }, 3200); }
  window.addEventListener('pointermove', poke, { passive: true });

  // 画面を触る：近くの糸がふるえて鳴り、少しあとで、目が触った所を見る
  function toDesign(e) { var x = e.clientX * PXR, y = e.clientY * PXR; var lay = portrait ? 0.86 : 1; return [(x - CX) / K / lay, (y - CY) / K / lay]; }
  view.addEventListener('pointerdown', function (e) {
    if (!started) return;
    poke();
    if (ui.menu.classList.contains('open')) { ui.menu.classList.remove('open'); ui.burger.setAttribute('aria-expanded', 'false'); }
    var d = toDesign(e);
    tap.x = d[0]; tap.y = d[1]; tap.t0 = wallT;
    twang.x = d[0]; twang.y = d[1]; twang.t0 = wallT;
    twangSnd();
  });
  view.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  window.addEventListener('keydown', function (e) {
    if (!started) return;
    if (e.key === ' ' || e.code === 'Space') { e.preventDefault(); if (playing) pause(); else play(); }
    else if (e.key === 'm' || e.key === 'M') setSound(!sndOn);
    else if (e.key === 'Escape' && ui.menu.classList.contains('open')) ui.burger.click();
  });
  document.addEventListener('visibilitychange', function () { if (document.hidden && playing) pause(); });

  // ---------- main loop ----------
  var lastWall = performance.now(), slow = 0, fast = 0;
  // ---------- 歌詞の時間割（連ごとに、一行ずつ。描くのは drawLyrics） ----------
  var LY = window.SC_LYRICS || [], LYE = window.SC_LYRICS_EN || [], lyBtn = document.getElementById('bLyr'), lyOn = true;
  var LY0 = 1.5 * BAR, LY1 = 48.3 * BAR;
  // 一行ごとの出る時刻と消える時刻：読むのに要る時間（1文字0.15秒、最低2.5秒）の比で、歌詞の区間に割り振る
  var LT = [];
  (function () {
    var k, j, need = [], sum = 0;
    for (k = 0; k < LY.length; k++) for (j = 0; j < LY[k].length; j++) {
      var str = LY[k][j], nc = str.replace(/[　 ]/g, '').length, nd = Math.max(2.5, 0.15 * nc);
      need.push({ str: str, nd: nd, en: (LYE[k] && LYE[k][j]) || '' }); sum += nd;
    }
    var sc = sum > 0 ? Math.max(1, (LY1 - LY0) / sum) : 1, at = LY0;
    for (k = 0; k < need.length; k++) {
      var d = need[k].nd * sc, cols = need[k].str.split(/[　 ]+/).filter(function (x) { return x.length > 0; });
      LT.push({ s: at, e: at + d, cols: cols, en: need[k].en }); // 出る時刻は日本語の長さで決める（英語のページでも曲と同じ時刻）
      at += d;
    }
  })();
  // 倍速ボタン
  var spBtn = document.getElementById('speed');
  if (spBtn) spBtn.addEventListener('click', function (e) {
    e.stopPropagation();
    var SP = [1, 1.25, 1.5, 2], p = songPos();
    rate = SP[(SP.indexOf(rate) + 1) % SP.length];
    if (playing) reanchor(p); else anchorSong = p;
    spBtn.textContent = rate === 1 ? TX('速さ：ふつう', 'Speed: normal') : TX('速さ：×', 'Speed: ×') + rate;
    spBtn.setAttribute('aria-pressed', String(rate !== 1));
  });

  // ---------- 最後に：相談先（暴力を受けている人へ／暴力をやめたい人へ） ----------
  // 曲の終わりに出て、次の回のはじめまで残る。「閉じる」で、その回は消える。
  var help = document.getElementById('help'), helpX = document.getElementById('helpClose'), helpShown = false, helpClosedLoop = -1;
  function endHelp(pos) {
    if (!help || !started) return;
    var b = pos / BAR0;
    var on = (b >= 47.6 || (loops > 0 && b < 7)) && helpClosedLoop !== (b >= 47.6 ? loops : loops - 1);
    if (on !== helpShown) { helpShown = on; help.hidden = !on; document.body.classList.toggle('help-on', on); }
  }
  if (helpX) helpX.addEventListener('click', function (e) {
    e.stopPropagation();
    var b = songPos() / BAR0; helpClosedLoop = b >= 47.6 ? loops : loops - 1;
    helpShown = false; help.hidden = true; document.body.classList.remove('help-on');
  });
  if (help) { help.addEventListener('pointerdown', function (e) { e.stopPropagation(); }); }

  if (lyBtn) lyBtn.addEventListener('click', function (e) { e.stopPropagation(); lyOn = !lyOn; lyBtn.textContent = lyOn ? TX('歌詞：あり', 'Lyrics: on') : TX('歌詞：なし', 'Lyrics: off'); lyBtn.setAttribute('aria-pressed', lyOn ? 'true' : 'false'); });
  window.addEventListener('keydown', function (e) { if ((e.key === 'l' || e.key === 'L') && lyBtn && started) lyBtn.click(); });

  function frame(now) {
    var dt = Math.min(0.1, (now - lastWall) / 1000); lastWall = now; wallT += dt;
    var pos = songPos();
    if (pos >= TOTAL) { loops++; pos -= TOTAL; reanchor(pos); }
    pump();
    endHelp(pos);
    var t0 = performance.now();
    render(pos, loops);
    present(pos);
    var cost = performance.now() - t0;
    if (cost > 38) { slow++; fast = 0; } else if (cost < 14) { fast++; slow = 0; }
    if (slow > 40 && qual > 0.45) { qual *= 0.8; slow = 0; resize(); }
    if (fast > 400 && qual < 1) { qual = Math.min(1, qual * 1.15); fast = 0; resize(); }
    requestAnimationFrame(frame);
  }
  setInterval(pump, 40);
  window.addEventListener('resize', resize);
  resize();
  initGL();
  requestAnimationFrame(frame);
})();
