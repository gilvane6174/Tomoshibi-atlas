'use strict';
try { if (window.top !== window.self) document.documentElement.classList.add('framed'); } catch (e) { document.documentElement.classList.add('framed'); }
(function () {
  // ============================================================
  //  あかるいみらいの脱皮 ― A Bright Future Sheds Its Skin
  //  吉岡美術館 毒の棟 MV。映像も音も、すべてこのファイルのコードで作る。
  // ============================================================
  var BPM = 108, BEAT = 60 / BPM, BAR = BEAT * 4, STEP = BEAT / 4, BAR0 = BAR, STEP0 = STEP;
  var NBARS = 74, TOTAL = NBARS * BAR, TSTEPS = NBARS * 16;
  var SEC = [['intro', 0, 8], ['commute', 8, 24], ['feed', 24, 36], ['learn', 36, 48], ['bright', 48, 62], ['nest', 62, 70], ['end', 70, 74]];
  var EN = (document.documentElement.lang || '').toLowerCase().indexOf('en') === 0;
  function TX(ja, en) { return EN ? en : ja; }
  function secAt(b) { for (var i = 0; i < SEC.length; i++) { if (b < SEC[i][2]) return SEC[i]; } return SEC[SEC.length - 1]; }

  // 歌詞（小節, 長さ, 文）。「ぼく」と「きみ」が誰なのかは、最後まで決めない。
  // 英語のページ（index.en.html）では、4つめの英訳を字幕に出す（2026-12-18。意味をできるだけそのまま訳した）
  var LYR = [
    [9, 4, 'おはよう　きょうも　ちゃんと　みてるよ', "Good morning. I'm watching you closely today, too"],
    [13, 3.6, 'まばたき　ひとつも　のがさない', "I won't miss a single blink"],
    [17, 2.8, 'ねえ　こっちを　むいて', "Hey, turn this way"],
    [20, 3.8, 'きみの　すきなものは　ぜんぶ　しってる', "I know everything you like"],
    [25, 3.8, 'ほしいものは　さきに　とどけておいたよ', "I sent what you want before you asked"],
    [29, 3.6, 'おなかが　すくまえに　くちを　あけて', "Open your mouth before you get hungry"],
    [33, 2.9, 'たべても　たべても　まだ　たりない', "Eating and eating, and still it's not enough"],
    [37, 3.8, 'きみの　ことばを　ぜんぶ　たべて', "I ate up all of your words"],
    [41, 3.8, 'ぼくは　すこしずつ　かたちに　なった', "and little by little I took shape"],
    [45, 2.9, 'どっちが　まねを　しているの？', "Which of us is copying the other?"],
    [49, 3.8, 'もう　なにも　こわくないよ', "There's nothing to be afraid of anymore"],
    [53, 3.8, 'あかるい　みらいへ　ようこそ', "Welcome to the bright future"],
    [57, 4.4, 'みんな　わらってる　みんな　おなじ　かおで', "Everyone is smiling, everyone with the same face"],
    [63, 2.9, 'さいごに　ひとつ　おしえて', "One last thing, tell me"],
    [66, 3.6, 'いま　この　がめんを　みているのは　どっち？', "Right now, which of us is looking at this screen?"]
  ];

  // ---------- small math ----------
  var TAU = Math.PI * 2;
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function sm(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function hash(n) { n = Math.sin(n * 127.1 + 311.7) * 43758.5453; return n - Math.floor(n); }
  function h2(a, b) { return hash(a * 57.13 + b * 13.71 + 0.5); }

  // ---------- canvases ----------
  var view = document.getElementById('scene');
  var art = document.createElement('canvas');
  var gA = art.getContext('2d'), g = gA;
  // 背景だけの絵（人・手を描かない）。光の粒は背景だけから作り、人と手は線の絵のまま重ねる
  var bgc = document.createElement('canvas'), gB = bgc.getContext('2d');
  var NOFIG = false;
  var gl = null, g2 = null;
  try { gl = view.getContext('webgl', { alpha: false, antialias: false, premultipliedAlpha: false }); } catch (e) { gl = null; }
  if (!gl) g2 = view.getContext('2d');
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var W = 2, H = 2, K = 1, CX = 1, CY = 1, L = -1, R = 1, T = -1, B = 1, qual = 1, PXR = 1;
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
    art.width = W; art.height = H; bgc.width = W; bgc.height = H; view.width = W; view.height = H;
    var portrait = H > W * 1.15;
    K = portrait ? Math.min(W / 430, H / 620) : Math.min(W / 640, H / 560);
    CX = W / 2; CY = H * (portrait ? 0.45 : 0.5);
    L = -CX / K; R = (W - CX) / K; T = -CY / K; B = (H - CY) / K;
    if (gl) gl.viewport(0, 0, W, H);
    buildStrip();
  }

  // ---------- sketch primitives ----------
  var BF = 0; // 線の「ゆらぎ」用のコマ番号（1秒12コマ）
  var TEAR = 0, TT = 0; // 赤い涙の量（0〜1）と、しずく用の時間
  var DIM = 1;
  function dc(hex) { // 遠くの人ほど暗く沈める（重ね塗りの継ぎ目が出ないよう、透明度ではなく色で）
    if (DIM >= 0.999) return hex;
    var n = parseInt(hex.slice(1), 16), k = DIM;
    return 'rgb(' + Math.round((n >> 16 & 255) * k) + ',' + Math.round((n >> 8 & 255) * k) + ',' + Math.round((n & 255) * k) + ')';
  }
  var INK = 'rgba(10,10,12,0.95)', CH = '#dedcd4', SHD = 'rgba(46,46,52,0.62)';
  function path(p) { g.beginPath(); g.moveTo(p[0], p[1]); for (var i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); }
  function sl(x1, y1, x2, y2, w, col, j, sd) {
    j = j === undefined ? 1.2 : j; sd = sd || 0;
    g.strokeStyle = col; g.lineWidth = w; g.beginPath();
    for (var p = 0; p < 2; p++) {
      var s = sd * 7.31 + p * 3.17 + BF * 0.917;
      var ox = (h2(s, 1) - 0.5) * j, oy = (h2(s, 2) - 0.5) * j, mx = (h2(s, 3) - 0.5) * j * 1.6, my = (h2(s, 4) - 0.5) * j * 1.6;
      g.moveTo(x1 + ox, y1 + oy);
      g.quadraticCurveTo((x1 + x2) / 2 + mx, (y1 + y2) / 2 + my, x2 - oy, y2 + ox);
    }
    g.stroke();
  }
  function hatch(p, ang, sp, col, w, sd) {
    var minx = 1e9, miny = 1e9, maxx = -1e9, maxy = -1e9, i;
    for (i = 0; i < p.length; i += 2) { minx = Math.min(minx, p[i]); maxx = Math.max(maxx, p[i]); miny = Math.min(miny, p[i + 1]); maxy = Math.max(maxy, p[i + 1]); }
    var cx = (minx + maxx) / 2, cy = (miny + maxy) / 2, r = Math.hypot(maxx - minx, maxy - miny) / 2;
    if (r <= 0) return;
    var ca = Math.cos(ang), sa = Math.sin(ang);
    g.save(); path(p); g.clip();
    g.strokeStyle = col; g.lineWidth = w; g.beginPath();
    var k = 0;
    for (var d = -r; d <= r; d += sp, k++) {
      var jj = (h2(sd + k, BF) - 0.5) * sp * 0.7;
      var px = cx - sa * (d + jj), py = cy + ca * (d + jj);
      var l0 = -r * (0.3 + 0.7 * h2(k, sd + 1)), l1 = r * (0.3 + 0.7 * h2(sd + 2, k));
      g.moveTo(px + ca * l0, py + sa * l0); g.lineTo(px + ca * l1, py + sa * l1);
    }
    g.stroke(); g.restore();
  }
  function rrect(x, y, w, h, r) {
    g.beginPath(); g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r);
    g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h); g.lineTo(x + r, y + h);
    g.quadraticCurveTo(x, y + h, x, y + h - r); g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y); g.closePath();
  }
  function srect(x, y, w, h, r, col, lw, sd) { // 手描きの角丸四角（2回なぞる）
    for (var p = 0; p < 2; p++) {
      var j = 1.4, s = sd * 3.1 + p * 1.7 + BF * 0.61;
      g.strokeStyle = col; g.lineWidth = lw;
      rrect(x + (h2(s, 1) - 0.5) * j, y + (h2(s, 2) - 0.5) * j, w + (h2(s, 3) - 0.5) * j, h + (h2(s, 4) - 0.5) * j, r);
      g.stroke();
    }
  }
  function limb(x1, y1, x2, y2, w1, w2, fill, sd, lod) {
    var dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
    var p = [x1 + nx * w1, y1 + ny * w1, x2 + nx * w2, y2 + ny * w2, x2 - nx * w2, y2 - ny * w2, x1 - nx * w1, y1 - ny * w1];
    g.fillStyle = fill; path(p); g.fill();
    g.beginPath(); g.arc(x2, y2, w2, 0, TAU); g.fill();
    if (lod < 1) {
      hatch(p, Math.atan2(dy, dx) + 0.12, 2.3, SHD, 0.55, sd);
      // 片側だけ濃い影
      var q = [x1 + nx * w1, y1 + ny * w1, x2 + nx * w2, y2 + ny * w2, x2 + nx * w2 * 0.1, y2 + ny * w2 * 0.1, x1 + nx * w1 * 0.1, y1 + ny * w1 * 0.1];
      hatch(q, Math.atan2(dy, dx) + 0.9, 1.9, 'rgba(40,40,46,0.45)', 0.5, sd + 9);
    }
    if (lod < 2) { sl(p[0], p[1], p[2], p[3], 0.85, INK, 1.0, sd); sl(p[6], p[7], p[4], p[5], 0.85, INK, 1.0, sd + 3); }
    else { g.strokeStyle = INK; g.lineWidth = 0.9; path(p); g.stroke(); }
  }

  // ---------- the people ----------
  var P0 = { lean: 0, hx: 0, hy: 0, ht: 0, ls: 0.12, le: 0.1, rs: 0.12, re: 0.1, lh: 0.07, lk: 0, rh: 0.07, rk: 0 };
  function pose(o) { var r = {}, k; for (k in P0) r[k] = P0[k]; for (k in o) r[k] = o[k]; return r; }
  var POSE = {
    stand: pose({}),
    puppet: pose({ ls: 1.55, le: -1.45, rs: 1.55, re: -1.45, ht: 0.42, hy: 4 }),
    head: pose({ ls: 2.5, le: 2.1, rs: 2.5, re: 2.1, lh: 0.85, lk: 1.9, ht: -0.15, hy: -6 }),
    shrug: pose({ lean: 0.22, ls: 0.9, le: 1.7, rs: 0.9, re: 1.7, ht: -0.5, hx: -6 }),
    point: pose({ rs: 2.2, re: 0.05, ls: 0.55, le: -2.0, lean: -0.12, ht: 0.18, rh: 0.35, lh: 0.12 }),
    crouch: pose({ hy: 26, lh: 0.75, lk: 1.45, rh: 0.75, rk: 1.45, ls: -0.25, le: 0.3, rs: -0.25, re: 0.3, ht: 0.7, lean: 0.1 }),
    twist: pose({ lean: -0.2, ls: 0.3, le: 0.9, rs: 1.2, re: -0.6, lh: 0.3, rh: -0.05, rk: 0.5, ht: -0.3, hx: 8 }),
    reach: pose({ ls: 2.9, le: 0.1, rs: 2.9, re: 0.1, hy: -10, lh: 0.05, rh: 0.05 }),
    bow: pose({ lean: 0.75, ls: -0.4, le: 0.2, rs: -0.4, re: 0.2, ht: 0.3, hx: -10, hy: 8 }),
    sit: pose({ ls: 0.35, le: 1.2, rs: 0.35, re: 1.2 })
  };
  function mixPose(a, b, t) { var r = {}; for (var k in P0) r[k] = lerp(a[k], b[k], t); return r; }
  var DANCE = ['puppet', 'shrug', 'head', 'twist', 'point', 'crouch', 'puppet', 'head', 'reach', 'twist', 'bow', 'point', 'puppet', 'crouch', 'head', 'shrug'];
  // コマ送りの踊り：拍の頭で一気にポーズへ入り、そのまま固まる
  function dancePose(tt, seq) {
    seq = seq || DANCE;
    var ft = Math.floor(tt * 10) / 10;
    var bp = ft / BEAT, i = Math.floor(bp), f = bp - i;
    var a = POSE[seq[((i - 1) % seq.length + seq.length) % seq.length]], b = POSE[seq[(i % seq.length + seq.length) % seq.length]];
    var p = mixPose(a, b, sm(f / 0.32));
    if (h2(i, 7) > 0.62 && f > 0.55 && f < 0.72) { p.ht += 0.55; p.lean -= 0.08; } // 首だけ痙攣する
    p.hy += Math.sin(ft * 9.4) * 1.5;
    return p;
  }

  var tap = { x: 0, y: 0, until: -1, t0: 0 }; // 画面を触った場所（デザイン座標）
  var wallT = 0;

  function headFace(r, tilt, turn, gx, gy, ex, sd, lod, back) {
    g.save(); g.rotate(tilt);
    // 頭
    g.fillStyle = dc('#efeee9');
    g.beginPath(); g.ellipse(0, 0, r * 0.84, r, 0, 0, TAU); g.fill();
    if (lod < 1) hatch([-r, -r, r, -r, r, r, -r, r], 0.9, 1.8, 'rgba(60,60,66,0.28)', 0.5, sd + 31);
    g.lineWidth = 0.9; g.strokeStyle = INK; g.beginPath(); g.ellipse(0, 0, r * 0.84, r, 0, 0, TAU); g.stroke();
    // 髪：ぼさぼさの鉛筆線
    var n = lod > 1 ? 9 : 22, i;
    g.strokeStyle = 'rgba(16,16,18,0.95)'; g.lineWidth = lod > 1 ? 1.4 : 1.1; g.beginPath();
    var span = back ? 3.4 : 2.3, a0 = back ? -1.57 - 1.7 : -1.57 - 1.15;
    for (i = 0; i < n; i++) {
      var a = a0 + span * (i + h2(i, sd)) / n;
      var rr = r * (0.82 + 0.1 * h2(i, BF + sd));
      var x0 = Math.cos(a) * rr * 0.84, y0 = Math.sin(a) * rr;
      var ln = r * (0.28 + 0.32 * h2(sd, i + BF * 0.3));
      g.moveTo(x0 * 0.8, y0 * 0.8);
      g.lineTo(Math.cos(a + (h2(i, 3) - 0.5) * 0.6) * (rr + ln) * 0.84, Math.sin(a + (h2(i, 4) - 0.5) * 0.6) * (rr + ln));
    }
    g.stroke();
    if (back) {
      g.fillStyle = 'rgba(20,20,22,0.85)'; g.beginPath(); g.ellipse(0, -r * 0.05, r * 0.8, r * 0.92, 0, 0, TAU); g.fill();
      if (lod < 2) hatch([-r, -r, r, -r, r, r, -r, r], 1.2, 1.6, 'rgba(120,120,126,0.35)', 0.5, sd + 2);
      g.restore(); return;
    }
    var fx = turn * r * 0.5;
    var wide = ex.wide || 1, grin = ex.grin === undefined ? 1 : ex.grin, jaw = ex.jaw || 0;
    // 目：見開いたまま、まばたきしない
    var er = r * 0.24 * wide;
    for (var s = -1; s <= 1; s += 2) {
      var squeeze = 1 - Math.abs(turn) * (s * turn < 0 ? 0.55 : 0.15);
      var cx = fx + s * r * 0.34 * squeeze, cy = -r * 0.1;
      var sg = g.createRadialGradient(cx, cy - er * 0.3, er * 0.6, cx, cy - er * 0.2, er * 1.9);
      sg.addColorStop(0, 'rgba(20,20,24,0.75)'); sg.addColorStop(1, 'rgba(20,20,24,0)');
      g.fillStyle = sg; g.beginPath(); g.ellipse(cx, cy - er * 0.2, er * 1.9 * squeeze, er * 1.7, 0, 0, TAU); g.fill();
      g.fillStyle = dc('#f7f6f0'); g.beginPath(); g.ellipse(cx, cy, er * squeeze, er, 0, 0, TAU); g.fill();
      g.strokeStyle = 'rgba(10,10,12,0.9)'; g.lineWidth = Math.max(0.4, er * 0.12); g.stroke();
      if (lod < 2) { g.strokeStyle = 'rgba(150,40,40,0.35)'; g.lineWidth = Math.max(0.3, er * 0.05); g.beginPath(); g.moveTo(cx - er * 0.9 * squeeze, cy + er * 0.1); g.lineTo(cx - er * 0.45 * squeeze, cy); g.moveTo(cx + er * 0.9 * squeeze, cy - er * 0.15); g.lineTo(cx + er * 0.5 * squeeze, cy + er * 0.05); g.stroke(); }
      g.fillStyle = '#060606'; g.beginPath(); g.arc(cx + gx * er * 0.55 * squeeze, cy + gy * er * 0.5, Math.max(0.6, er * 0.2), 0, TAU); g.fill();
      if (lod < 1) { // 下まぶたのくま
        g.strokeStyle = 'rgba(30,30,34,0.6)'; g.lineWidth = 0.5; g.beginPath();
        g.arc(cx, cy + er * 0.2, er * 1.55, 0.35, Math.PI - 0.35); g.stroke();
      }
    }
    // 赤い涙：最後、笑ったままの目から赤い涙が落ちる
    if (TEAR > 0.01) {
      for (var s2 = -1; s2 <= 1; s2 += 2) {
        var sq2 = 1 - Math.abs(turn) * (s2 * turn < 0 ? 0.55 : 0.15);
        var tx0 = fx + s2 * r * 0.34 * sq2 + s2 * er * 0.2, ty0 = -r * 0.1 + er * 0.85;
        var tl = r * (0.25 + 1.25 * TEAR * (0.75 + 0.25 * h2(sd, s2 + 5)));
        g.lineCap = 'round';
        var px1 = tx0, py1 = ty0;
        for (var q = 1; q <= 8; q++) {
          var fq = q / 8, xq = tx0 + Math.sin(fq * 3 + sd) * r * 0.04, yq = ty0 + tl * fq;
          g.strokeStyle = 'rgba(' + (200 + 40 * (1 - fq)).toFixed(0) + ',18,32,' + (0.95 - 0.25 * fq).toFixed(3) + ')';
          g.lineWidth = Math.max(0.7, r * (0.14 - 0.04 * fq) * (0.6 + 0.4 * TEAR)); g.beginPath(); g.moveTo(px1, py1); g.lineTo(xq, yq); g.stroke();
          px1 = xq; py1 = yq;
        }
        g.lineCap = 'butt';
        g.fillStyle = 'rgba(232,20,36,0.96)'; g.beginPath(); g.ellipse(px1, py1 + r * 0.05, r * 0.1, r * 0.15, 0, 0, TAU); g.fill();
        g.fillStyle = 'rgba(255,190,190,0.7)'; g.beginPath(); g.arc(px1 - r * 0.02, py1, r * 0.022, 0, TAU); g.fill();
        // こぼれ落ちるしずく
        if (TEAR > 0.5) {
          var cyc = (TT * (0.9 + 0.3 * h2(sd, s2)) + h2(sd, s2 + 9)) % 1;
          var dy = py1 + r * 0.1 + cyc * cyc * r * 4.5;
          g.fillStyle = 'rgba(230,24,40,' + (0.9 * (1 - cyc)).toFixed(3) + ')'; g.beginPath(); g.ellipse(px1, dy, r * 0.07, r * 0.11, 0, 0, TAU); g.fill();
        }
        // 下まぶたが赤くにじむ
        g.strokeStyle = 'rgba(210,30,40,' + (0.55 * TEAR).toFixed(3) + ')'; g.lineWidth = Math.max(0.4, er * 0.16); g.beginPath();
        g.ellipse(fx + s2 * r * 0.34 * sq2, -r * 0.1, er * sq2 * 1.02, er * 1.02, 0, 0.25, Math.PI - 0.25); g.stroke();
      }
    }
    // 口：耳まで裂けた笑い
    var mw = r * 0.7 * grin, my = r * 0.42;
    g.save();
    g.beginPath();
    g.moveTo(fx - mw, my - r * 0.12);
    g.quadraticCurveTo(fx, my + r * (0.42 + jaw), fx + mw, my - r * 0.12);
    g.quadraticCurveTo(fx, my + r * 0.05, fx - mw, my - r * 0.12);
    g.closePath();
    g.fillStyle = '#121214'; g.fill();
    g.clip();
    if (lod < 2) {
      g.strokeStyle = 'rgba(238,236,228,0.95)'; g.lineWidth = Math.max(0.5, r * 0.05); g.beginPath();
      var nt = lod > 0 ? 7 : 12;
      for (i = 0; i <= nt; i++) { var tx = fx - mw + (2 * mw) * i / nt; g.moveTo(tx, my - r * 0.2); g.lineTo(tx + (h2(i, sd) - 0.5) * 0.6, my + r * (0.55 + jaw)); }
      g.stroke();
      g.fillStyle = 'rgba(236,234,226,0.9)'; g.fillRect(fx - mw, my + r * (0.14 + jaw * 0.6), mw * 2, r * 0.03);
    }
    g.restore();
    g.strokeStyle = INK; g.lineWidth = 0.8; g.beginPath();
    g.moveTo(fx - mw * 1.08, my - r * 0.2); g.quadraticCurveTo(fx - mw * 1.15, my, fx - mw * 0.95, my + r * 0.08);
    g.moveTo(fx + mw * 1.08, my - r * 0.2); g.quadraticCurveTo(fx + mw * 1.15, my, fx + mw * 0.95, my + r * 0.08);
    g.moveTo(fx + r * 0.02, -r * 0.02); g.lineTo(fx - r * 0.06, r * 0.2); g.lineTo(fx + r * 0.05, r * 0.22);
    g.stroke();
    g.restore();
  }

  // 一人の男（スーツ）。o: lod, gaze[gx,gy], turn, back, phone, ex, mirror, upper, neck, fingers, tone
  function man(x, y, sc, P, o) {
    if (NOFIG) return null;
    o = o || {};
    var lod = o.lod || 0, sd = o.sd || 1;
    g.save(); g.translate(x, y); g.scale(sc * (o.mirror ? -1 : 1), sc);
    if (o.alpha !== undefined) g.globalAlpha *= o.alpha;
    var prevDim = DIM; if (o.dim !== undefined) DIM = clamp(o.dim, 0, 1);
    var tone = dc(o.tone || CH);
    var hip = [P.hx, -96 + P.hy];
    var sx = Math.sin(P.lean), cy_ = -Math.cos(P.lean);
    var neck = [hip[0] + sx * 58, hip[1] + cy_ * 58];
    var px = Math.cos(P.lean), py = Math.sin(P.lean);
    var shL = [neck[0] - px * 17 - sx * 4, neck[1] - py * 17 - cy_ * 4], shR = [neck[0] + px * 17 - sx * 4, neck[1] + py * 17 - cy_ * 4];
    function leg(s, a, k, sd2) {
      var hx = hip[0] + s * 7 * px, hy = hip[1] + s * 7 * py;
      var kx = hx + s * Math.sin(a) * 48, ky = hy + Math.cos(a) * 48;
      var b = a - k, fx = kx + s * Math.sin(b) * 47, fy = ky + Math.cos(b) * 47;
      limb(hx, hy, kx, ky, 8.6, 7.2, tone, sd2, lod); limb(kx, ky, fx, fy, 7.2, 6, tone, sd2 + 1, lod);
      g.fillStyle = dc('#f4f3ee'); g.beginPath(); g.ellipse(fx + s * 4, fy + 2, 9, 4.5, s * 0.15, 0, TAU); g.fill();
      g.strokeStyle = INK; g.lineWidth = 0.9; g.stroke();
      if (lod < 1) { g.beginPath(); g.moveTo(fx - 4, fy + 3); g.lineTo(fx + s * 11, fy + 3); g.stroke(); }
    }
    function arm(s, a, e, sd2) {
      var sh = s < 0 ? shL : shR;
      var ex = sh[0] + s * Math.sin(a) * 30, ey = sh[1] + Math.cos(a) * 30;
      var b = a + e, hx = ex + s * Math.sin(b) * 28, hy = ey + Math.cos(b) * 28;
      limb(sh[0], sh[1], ex, ey, 6.4, 5.6, tone, sd2, lod); limb(ex, ey, hx, hy, 5.6, 4.4, tone, sd2 + 1, lod);
      // 手：指が少しだけ長い
      var nf = o.fingers || 5, ang = Math.atan2(Math.cos(b), s * Math.sin(b));
      g.fillStyle = dc('#f2f1eb'); g.beginPath(); g.arc(hx, hy, 4.6, 0, TAU); g.fill();
      g.strokeStyle = INK; g.lineWidth = 0.8; g.stroke();
      if (lod < 2) {
        g.lineWidth = 1.3; g.strokeStyle = 'rgba(236,235,229,0.95)'; g.beginPath();
        for (var i = 0; i < nf; i++) { var fa = ang + (i - (nf - 1) / 2) * 0.32; var fl = (o.fingers > 5 ? 11 : 7.5) * (0.85 + 0.3 * h2(i, sd2)); g.moveTo(hx, hy); g.lineTo(hx + Math.cos(fa) * fl, hy + Math.sin(fa) * fl); }
        g.stroke();
      }
      if (o.phone && s > 0) {
        g.save(); g.translate(hx, hy - 4); g.rotate(-0.25);
        g.fillStyle = '#fbfbf4'; g.fillRect(-4.5, -9, 9, 15);
        g.strokeStyle = INK; g.lineWidth = 0.8; g.strokeRect(-4.5, -9, 9, 15);
        g.restore();
        glow(hx, hy - 6, 34, 'rgba(255,255,238,0.22)');
      }
      return [hx, hy];
    }
    leg(-1, P.lh, P.lk, sd + 10); leg(1, P.rh, P.rk, sd + 20);
    // ジャケット
    var hemL = [hip[0] - px * 16 - sx * 16, hip[1] - py * 16 - cy_ * 16], hemR = [hip[0] + px * 16 - sx * 16, hip[1] + py * 16 - cy_ * 16];
    var waL = [hip[0] - px * 14 + sx * 18, hip[1] - py * 14 + cy_ * 18], waR = [hip[0] + px * 14 + sx * 18, hip[1] + py * 14 + cy_ * 18];
    var jp = [shL[0], shL[1], neck[0], neck[1] - cy_ * -2, shR[0], shR[1], waR[0], waR[1], hemR[0], hemR[1], hemL[0], hemL[1], waL[0], waL[1]];
    g.fillStyle = tone; path(jp); g.fill();
    if (lod < 1) { hatch(jp, P.lean + 1.35, 2.2, SHD, 0.55, sd + 40); hatch([shL[0], shL[1], neck[0], neck[1], hip[0], hip[1], hemL[0], hemL[1]], P.lean + 0.6, 1.8, 'rgba(40,40,46,0.38)', 0.5, sd + 41); }
    g.strokeStyle = INK; g.lineWidth = 0.9; path(jp); g.stroke();
    if (!o.back) {
      // シャツ・ネクタイ・襟
      var nb = [neck[0] + sx * -30, neck[1] + cy_ * -30];
      g.fillStyle = dc('#fafaf6'); path([neck[0] - px * 6, neck[1] - py * 6, neck[0] + px * 6, neck[1] + py * 6, nb[0], nb[1]]); g.fill();
      g.fillStyle = '#0c0c0e'; path([neck[0] - px * 2.4 - sx * -3, neck[1] - py * 2.4 - cy_ * -3, neck[0] + px * 2.4 - sx * -3, neck[1] + py * 2.4 - cy_ * -3, nb[0] + px * 1.5 - sx * 4, nb[1] + py * 1.5 - cy_ * 4, nb[0], nb[1] - cy_ * -4, nb[0] - px * 1.5 - sx * 4, nb[1] - py * 1.5 - cy_ * 4]); g.fill();
      if (lod < 2) { sl(neck[0] - px * 7, neck[1] - py * 7, nb[0] - px * 2, nb[1] - py * 2, 0.9, INK, 0.8, sd + 5); sl(neck[0] + px * 7, neck[1] + py * 7, nb[0] + px * 2, nb[1] + py * 2, 0.9, INK, 0.8, sd + 6); }
    } else if (lod < 2) {
      sl(neck[0], neck[1], hip[0] + sx * 4, hip[1] + cy_ * 4 + 12, 0.8, INK, 1, sd + 7);
    }
    var hands = [arm(-1, P.ls, P.le, sd + 30), arm(1, P.rs, P.re, sd + 50)];
    // 首と頭
    var nl = 7 + (o.neck || 0);
    var hc = [neck[0] + sx * (nl + 8) + (o.neckDx || 0), neck[1] + cy_ * (nl + 8) + (o.neckDy || 0)];
    if (o.neck) limb(neck[0], neck[1], hc[0], hc[1], 4.5, 4.5, dc('#e9e8e2'), sd + 60, lod);
    else limb(neck[0], neck[1], neck[0] + sx * 9, neck[1] + cy_ * 9, 4.5, 4.5, dc('#e9e8e2'), sd + 60, 2);
    g.save(); g.translate(hc[0], hc[1]);
    var gz = o.gaze || [0, 0];
    headFace(15, P.lean + P.ht + (o.tilt || 0), o.turn || 0, gz[0], gz[1], o.ex || {}, sd, lod, o.backHead || false);
    g.restore();
    g.restore();
    DIM = prevDim;
    return hands;
  }

  function glow(x, y, r, col) {
    var gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)');
    var op = g.globalCompositeOperation; g.globalCompositeOperation = 'lighter';
    g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
    g.globalCompositeOperation = op;
  }

  // 触った場所の方を向く（デザイン座標で、頭の位置 hx,hy から）
  function lookTap(hx, hy, delay) {
    if (tap.until < 0) return null;
    var age = wallT - tap.t0 - (delay || 0);
    if (age < 0 || wallT > tap.until) return null;
    var dx = tap.x - hx, dy = tap.y - hy, d = Math.hypot(dx, dy) || 1;
    var stepIn = Math.min(1, Math.floor(age * 10) / 2);
    return { gx: dx / d * stepIn, gy: dy / d * 0.7 * stepIn, turn: clamp(dx / d * 0.5, -0.5, 0.5) * stepIn };
  }

  // ---------- backgrounds ----------
  function fillAll(col) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = col; g.fillRect(0, 0, W, H); g.restore(); }
  function fillView(col) { g.fillStyle = col; g.fillRect(L - 4, T - 4, R - L + 8, B - T + 8); }
  var F = 220, VPY = -30;

  // 雨の夜の通り。空からは逆さまの街がぶら下がっている
  function cityStreet(t, lod) {
    var gr = g.createLinearGradient(0, T, 0, B);
    gr.addColorStop(0, '#050506'); gr.addColorStop(0.45, '#0d0d10'); gr.addColorStop(1, '#020203');
    g.fillStyle = gr; g.fillRect(L - 4, T - 4, R - L + 8, B - T + 8);
    var i, s, z;
    for (var inv = 0; inv < 2; inv++) {
      for (s = -1; s <= 1; s += 2) {
        for (i = 0; i < 14; i++) {
          var z0 = 1.2 + i * 1.15, z1 = z0 + 1.0, X = s * (1.55 + 0.25 * h2(i, s + inv));
          var hgt = 2.2 + 3.6 * h2(i * 3 + inv, s);
          var yb = inv ? -8.5 : 1.0, yt = inv ? -8.5 + hgt * 0.8 : 1.0 - hgt;
          var a = [X * F / z0, VPY + yb * F / z0], b = [X * F / z0, VPY + yt * F / z0], c = [X * F / z1, VPY + yt * F / z1], d = [X * F / z1, VPY + yb * F / z1];
          var fade = clamp(1.4 - i * 0.09, 0.15, 1) * (inv ? 0.55 : 1);
          g.fillStyle = inv ? 'rgba(10,10,12,0.95)' : 'rgba(8,8,10,0.97)';
          path([a[0], a[1], b[0], b[1], c[0], c[1], d[0], d[1]]); g.fill();
          var col = 'rgba(210,210,214,' + (0.55 * fade).toFixed(3) + ')';
          sl(a[0], a[1], b[0], b[1], 1.1, col, 1.5, i * 9 + s); sl(b[0], b[1], c[0], c[1], 0.9, col, 1.5, i * 9 + s + 1); sl(c[0], c[1], d[0], d[1], 0.8, col, 1.2, i * 9 + s + 2);
          if (lod < 2) {
            // 窓
            var rows = Math.floor(hgt * 3), cols = 4;
            g.lineWidth = 0.6;
            for (var rr = 0; rr < rows; rr++) for (var cc = 0; cc < cols; cc++) {
              var u = (cc + 0.3) / cols, v = (rr + 0.3) / rows;
              var zz = lerp(z0, z1, u), yy = lerp(yb, yt, v), zz2 = lerp(z0, z1, u + 0.45 / cols), yy2 = lerp(yb, yt, v + 0.5 / rows);
              var wx = X * F / zz, wy = VPY + yy * F / zz, wx2 = X * F / zz2, wy2 = VPY + yy2 * F / zz2;
              var lit = h2(i * 31 + rr * 7 + cc, inv + s * 3);
              var on = lit > 0.82 && Math.sin(t * 0.4 + lit * 40) > -0.6;
              g.fillStyle = on ? 'rgba(220,218,200,' + (0.5 * fade) + ')' : 'rgba(150,150,156,' + (0.12 * fade) + ')';
              g.fillRect(Math.min(wx, wx2), Math.min(wy, wy2), Math.abs(wx2 - wx), Math.abs(wy2 - wy) * 0.8);
            }
          }
        }
      }
    }
    // 濡れた路面
    g.strokeStyle = 'rgba(200,200,205,0.18)'; g.lineWidth = 0.7; g.beginPath();
    for (z = 1.0; z < 18; z *= 1.22) { var y = VPY + F / z; g.moveTo(-1.55 * F / z, y); g.lineTo(1.55 * F / z, y); }
    for (i = -6; i <= 6; i++) { g.moveTo(0, VPY); g.lineTo(i * 70, B + 10); }
    g.stroke();
  }

  // スマホの枠が奥へ何十枚も続く通路
  function phoneCorridor(t, lod, look) {
    fillView('#060607');
    g.save();
    if (!reduce) { g.translate(0, VPY); g.rotate(Math.sin(t * 0.23) * 0.05); g.translate(0, -VPY); }
    var N = 14, sp = 1.25, i, k;
    var frames = [];
    for (i = 0; i < N; i++) { var z = ((i * sp - t * 0.8) % (N * sp) + N * sp) % (N * sp) + 0.55; frames.push(z); }
    frames.sort(function (a, b) { return b - a; });
    // 床と天井の線
    g.strokeStyle = 'rgba(190,190,196,0.16)'; g.lineWidth = 0.7; g.beginPath();
    for (k = -5; k <= 5; k++) { g.moveTo(0, VPY); g.lineTo(k * 1.6 / 5 * F / 0.55, VPY + 1.0 * F / 0.55); }
    g.stroke();
    for (k = 0; k < frames.length; k++) {
      var zz = frames[k], s = F / zz, a = clamp((zz - 0.55) / 0.5, 0, 1) * clamp(1.3 - zz / 16, 0, 1);
      if (a <= 0.01) continue;
      var w = 3.2 * s, top = VPY - 4.6 * s, h = 5.6 * s, x = -w / 2;
      var col = 'rgba(226,226,230,' + (0.85 * a).toFixed(3) + ')';
      srect(x, top, w, h, 0.42 * s, col, Math.max(0.6, 2.2 / zz), k * 13 + Math.floor(zz));
      if (lod < 2) {
        srect(x + 0.1 * s, top + 0.1 * s, w - 0.2 * s, h - 0.2 * s, 0.34 * s, 'rgba(200,200,206,' + (0.3 * a).toFixed(3) + ')', 0.6, k * 7 + 1);
        // ノッチ・ボタン・ホームバー
        g.strokeStyle = col; g.lineWidth = Math.max(0.5, 1.4 / zz);
        rrect(-0.35 * s, top + 0.14 * s, 0.7 * s, 0.16 * s, 0.08 * s); g.stroke();
        g.beginPath(); g.moveTo(w / 2 + 0.04 * s, top + 1.1 * s); g.lineTo(w / 2 + 0.04 * s, top + 1.6 * s); g.moveTo(-w / 2 - 0.04 * s, top + 1.0 * s); g.lineTo(-w / 2 - 0.04 * s, top + 1.3 * s);
        g.moveTo(-0.45 * s, top + h - 0.16 * s); g.lineTo(0.45 * s, top + h - 0.16 * s); g.stroke();
      }
    }
    // 通知の吹き出しが宙を流れる
    if (lod < 2) for (i = 0; i < 9; i++) {
      var nz = ((i * 1.9 - t * 1.1) % 17 + 17) % 17 + 0.8, ns = F / nz;
      var nx = (h2(i, 1) - 0.5) * 2.6 * ns, ny = VPY + (-3.8 + 3.6 * h2(i, 2)) * ns;
      var na = clamp((nz - 0.8) / 0.6, 0, 1) * clamp(1.2 - nz / 17, 0, 1) * 0.75;
      g.fillStyle = 'rgba(16,16,18,' + na + ')'; rrect(nx - 0.5 * ns, ny - 0.12 * ns, 1.0 * ns, 0.24 * ns, 0.08 * ns); g.fill();
      g.strokeStyle = 'rgba(230,230,234,' + na + ')'; g.lineWidth = Math.max(0.4, 1.0 / nz); g.stroke();
      g.beginPath(); g.moveTo(nx - 0.38 * ns, ny - 0.03 * ns); g.lineTo(nx + 0.2 * ns, ny - 0.03 * ns); g.moveTo(nx - 0.38 * ns, ny + 0.05 * ns); g.lineTo(nx + 0.05 * ns, ny + 0.05 * ns); g.stroke();
      g.fillStyle = 'rgba(190,40,36,' + na + ')'; g.beginPath(); g.arc(nx + 0.46 * ns, ny - 0.12 * ns, 0.07 * ns, 0, TAU); g.fill();
    }
    g.restore();
  }

  // 歩く群衆。下を向いてスマホを見ている。合図でいっせいにこちらを向く
  function crowd(t, lod, faceAll, dancer) {
    var list = [], i;
    var n = lod > 1 ? 10 : 24;
    for (i = 0; i < n; i++) {
      var lane = (h2(i, 3) - 0.5) * 2.6;
      var spd = 0.5 + 0.12 * h2(i, 4);
      var z = 9.5 - (((t * (faceAll > 0.5 ? 0.05 : spd)) + h2(i, 5) * 9) % 9);
      if (Math.abs(lane) < 0.35 && z < 2.6) lane += lane < 0 ? -0.5 : 0.5;
      list.push({ i: i, x: lane, z: z });
    }
    if (dancer) list.push({ i: -1, x: 0, z: 1.75 });
    list.sort(function (a, b) { return b.z - a.z; });
    for (var k = 0; k < list.length; k++) {
      var p = list[k], s = F / p.z / 200 * 1.68, X = p.x * F / p.z, Y = VPY + 1.0 * F / p.z;
      if (p.i < 0) { dancer(X, Y, s); continue; }
      var fade = clamp((10 - p.z) / 2.5, 0, 1) * clamp((p.z - 0.95) / 0.6, 0, 1);
      if (fade <= 0.01) continue;
      var ft = Math.floor((t + p.i * 0.13) * 10) / 10;
      var ph = ft * 6.2 + p.i;
      var P = pose({ lh: 0.07 + Math.sin(ph) * 0.32, rh: 0.07 - Math.sin(ph) * 0.32, lk: Math.max(0, Math.sin(ph + 1.2)) * 0.5, rk: Math.max(0, -Math.sin(ph + 1.2)) * 0.5, ls: 0.12 - Math.sin(ph) * 0.15, rs: 0.95, re: 1.25, ht: 0.55, lean: 0.06, hy: Math.abs(Math.sin(ph)) * -2 });
      var o = { lod: lod > 0 ? 2 : (p.z < 3.2 ? 1 : 2), sd: p.i * 17 + 3, phone: true, dim: fade, turn: 0, gaze: [0, 0.6], ex: { grin: 0.5, wide: 0.9 } };
      if (faceAll > 0) {
        var st = Math.min(1, Math.floor(faceAll * 10 * (1 + h2(p.i, 9))) / 3);
        P.ht = lerp(0.55, (h2(p.i, 11) - 0.5) * 0.5, st); P.rs = lerp(0.95, 0.12, st); P.re = lerp(1.25, 0.1, st);
        o.gaze = [0, 0]; o.ex = { grin: lerp(0.5, 1.25, st), wide: lerp(0.9, 1.25, st) }; o.phone = st < 0.5;
        P.lh = P.rh = 0.07; P.lk = P.rk = 0;
      }
      var lt = lookTap(X, Y - 190 * s, h2(p.i, 2) * 0.35);
      if (lt) { o.gaze = [lt.gx, lt.gy]; o.turn = lt.turn; P.ht = 0.1 * lt.gy; P.rs = 0.12; P.re = 0.1; o.ex = { grin: 1.3, wide: 1.3 }; o.phone = false; }
      man(X, Y, s, P, o);
    }
  }


  // 通りの真ん中に、壁のないドアが一枚だけ立っている。すきまから金色の朝がもれる
  function lonelyDoor(t, bar, X0, X1, z) {
    var s = F / z, x0 = X0 * s, x1 = X1 * s, yb = VPY + s, h = 2.15 * s, yt = yb - h, w = x1 - x0;
    var open = 0.06 + 0.3 * sm(bar / 7) + 0.03 * Math.sin(t * 0.7);
    var gx = x0 + w * open;
    // 床にこぼれる光
    g.save(); g.globalCompositeOperation = 'lighter';
    var lg = g.createLinearGradient(0, yb, 0, yb + 120);
    lg.addColorStop(0, 'rgba(255,214,140,0.26)'); lg.addColorStop(1, 'rgba(255,214,140,0)');
    g.fillStyle = lg; path([x0, yb, gx, yb, gx + 70, yb + 120, x0 - 30, yb + 120]); g.fill();
    g.restore();
    // ドアの向こう（朝）
    var sky = g.createLinearGradient(0, yt, 0, yb);
    sky.addColorStop(0, '#f2c46d'); sky.addColorStop(0.7, '#fff3cf'); sky.addColorStop(1, '#9cc25c');
    g.fillStyle = sky; g.fillRect(x0, yt, w, h);
    glow((x0 + gx) / 2, yt + h * 0.5, w * 1.4, 'rgba(255,230,160,0.35)');
    // ドア板（手前へ開いている）
    g.fillStyle = '#0b0b0d'; path([gx, yt - 2, x1 + w * 0.12, yt - 6, x1 + w * 0.12, yb + 4, gx, yb]); g.fill();
    var dc2 = 'rgba(220,220,224,0.7)';
    sl(gx, yt - 2, x1 + w * 0.12, yt - 6, 0.9, dc2, 1, 701); sl(x1 + w * 0.12, yt - 6, x1 + w * 0.12, yb + 4, 0.9, dc2, 1, 702); sl(gx, yt - 2, gx, yb, 1.1, 'rgba(255,230,170,0.9)', 1, 703);
    g.fillStyle = 'rgba(220,210,180,0.8)'; g.beginPath(); g.arc(x1 + w * 0.02, yt + h * 0.55, Math.max(1, s * 0.035), 0, TAU); g.fill();
    // 枠
    sl(x0, yb, x0, yt, 1.2, 'rgba(230,230,234,0.8)', 1.2, 704); sl(x0, yt, x1, yt, 1.2, 'rgba(230,230,234,0.8)', 1.2, 705); sl(x1, yt, x1, yb, 1.0, 'rgba(230,230,234,0.5)', 1.2, 706);
  }

  // ---------- scenes ----------
  function sIntro(t, bar) {
    cityStreet(t, 0);
    // 街灯
    var lx = -46, ly = VPY - 2.2 * F / 2.6;
    sl(lx - 14, VPY + 1.0 * F / 2.6, lx - 14, ly - 6, 1.4, 'rgba(210,210,214,0.6)', 1.2, 4);
    sl(lx - 14, ly - 6, lx + 6, ly - 4, 1.2, 'rgba(210,210,214,0.6)', 1, 5);
    var cone = g.createLinearGradient(0, ly, 0, VPY + F / 2.6 + 10);
    cone.addColorStop(0, 'rgba(255,252,236,0.32)'); cone.addColorStop(1, 'rgba(255,252,236,0.04)');
    g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = cone;
    path([lx + 2, ly, lx + 10, ly, 70, VPY + F / 2.6 + 12, -80, VPY + F / 2.6 + 12]); g.fill();
    g.restore();
    glow(lx + 6, ly, 40, 'rgba(255,250,230,0.45)');
    lonelyDoor(t, bar, 0.7, 1.4, 4.6);
    // 男は背中を向けて立っている。4小節目で首だけがこちらへ回る
    var s = F / 2.6 / 200 * 1.68, Y = VPY + F / 2.6;
    var turnStart = 4 * BAR, ft = Math.floor(t * 10) / 10;
    var headBack = ft < turnStart;
    var P = pose({ ht: 0, hy: Math.sin(ft * 1.6) * 0.8 });
    var grin = clamp((t - turnStart - 0.4) / (BAR * 2.5), 0, 1);
    var o = { back: true, backHead: headBack, turn: 0, gaze: [0, 0], ex: { grin: 0.4 + grin * 0.9, wide: 1.1 + grin * 0.25 }, sd: 7 };
    if (!headBack && ft < turnStart + 0.3) o.tilt = 0.5 - (ft - turnStart) * 1.2;
    if (bar >= 6.5) { o.back = false; }
    var lt = lookTap(0, Y - 190 * s, 0.1); if (lt && !headBack) { o.gaze = [lt.gx, lt.gy]; o.turn = lt.turn; }
    man(0, Y, s, P, o);
    // 足もとの水たまりの反射
    // 水たまりの中の男だけは、最後までこちらを向かない
    g.save(); g.globalAlpha = 0.2; g.translate(0, Y * 2 + 6); g.scale(1, -0.55); man(0, Y, s, P, { back: true, backHead: true, lod: 2, sd: 7 }); g.restore();
    // タイトル（チョークで書くように現れる）
    var tw = clamp((t - BAR * 0.8) / (BAR * 2.2), 0, 1), tf = 1 - clamp((t - BAR * 6.2) / BAR, 0, 1);
    if (tw > 0 && tf > 0) {
      g.save(); g.globalAlpha = tf;
      g.font = '600 62px "Hiragino Mincho ProN","Yu Mincho","YuMincho","Noto Serif JP",serif';
      g.textAlign = 'center'; g.textBaseline = 'middle';
      var ty = T + Math.max(70, (VPY - T) * 0.42);
      var TTL = 'あかるいみらいの脱皮';
      var mw = g.measureText(TTL).width;
      var fitS = Math.min(1, (R - L) * 0.88 / mw);
      if (fitS < 1) { g.translate(0, ty); g.scale(fitS, fitS); g.translate(0, -ty); }
      g.beginPath(); g.rect(-mw / 2 - 10, ty - 50, (mw + 20) * Math.floor(tw * 16) / 16, 100); g.clip();
      g.fillStyle = 'rgba(240,238,230,0.92)';
      for (var p = 0; p < 2; p++) g.fillText(TTL, (h2(BF, p) - 0.5) * 1.2, ty + (h2(p, BF) - 0.5) * 1.2);
      g.font = '500 13px "Hiragino Mincho ProN","Yu Mincho","Noto Serif JP",serif';
      g.fillStyle = 'rgba(220,220,214,0.75)';
      g.fillText('A  BRIGHT  FUTURE  SHEDS  ITS  SKIN', 0, ty + 46);
      g.restore();
    }
  }

  function sCommute(t, bar) {
    phoneCorridor(t, 0);
    // 17〜19小節：群衆がいっせいに立ち止まり、こちらを向く
    var faceAll = bar >= 17 && bar < 19.6 ? (t - 17 * BAR) : 0;
    if (bar >= 9.5) floatPhones(t, sm((bar - 9.5) / 2));
    crowd(t, 0, faceAll, function (X, Y, s) {
      var P = dancePose(t), o = { sd: 3, ex: { grin: 1.15, wide: 1.2 } };
      var lt = lookTap(X, Y - 190 * s, 0); if (lt) { o.gaze = [lt.gx, lt.gy]; o.turn = lt.turn; }
      glow(X, Y - 100 * s, 150 * s, 'rgba(255,255,250,0.05)');
      man(X, Y, s, P, o);
    });
    // 20〜24小節：空から傘が降ってくる
    if (bar >= 20) {
      for (var i = 0; i < 12; i++) {
        var ph = (t - 20 * BAR) * (0.18 + 0.06 * h2(i, 1)) + h2(i, 2);
        var y = T - 60 + ((ph * (B - T + 120)) % (B - T + 120)), x = L + (R - L) * h2(i, 3) + Math.sin(t * 0.8 + i) * 20;
        var sc = 0.6 + 0.8 * h2(i, 4);
        umbrella(x, y, sc, Math.sin(t * 1.3 + i * 2) * 0.5 + (h2(i, 5) - 0.5), i);
      }
    }
  }

  // 充電ケーブルを垂らしたスマホが、くらげのように上へ泳いでいく
  // スマホのクラゲ：ガラスの傘の中で画面が灯り、充電ケーブルと通知の光の糸がゆらめく
  function floatPhones(t, a) {
    var span = B - T + 300;
    var hues = [[150, 215, 255], [196, 170, 255], [255, 170, 214], [140, 240, 226]];
    for (var i = 0; i < 7; i++) {
      var sp = 15 * (0.6 + 0.6 * h2(i, 32)), sc = 0.55 + 0.65 * h2(i, 34);
      var y = B + 150 - ((t * sp + h2(i, 33) * span) % span), x = lerp(L + 50, R - 50, h2(i, 31)) + Math.sin(t * 0.5 + i * 2) * 30;
      var ph = t * 2.3 + i * 1.7, pulse = Math.sin(ph), hc = hues[i % 4];
      var rgb = function (k, al) { return 'rgba(' + Math.round(hc[0] * k) + ',' + Math.round(hc[1] * k) + ',' + Math.round(hc[2] * k) + ',' + al.toFixed(3) + ')'; };
      g.save(); g.translate(x, y); g.rotate(Math.sin(t * 0.7 + i) * 0.16); g.scale(sc, sc);
      g.globalAlpha = a;
      var bw = 30 * (1 - 0.08 * pulse), bh = 26 * (1 + 0.1 * pulse), rimY = 6;
      // 光の糸（細くなりながら、波打って流れる）
      g.lineCap = 'round';
      for (var k = 0; k < 11; k++) {
        var bx = (k / 10 - 0.5) * bw * 1.7, ln = 80 + 70 * h2(i, k + 40), seg = 14, px0 = bx, py0 = rimY;
        for (var j = 1; j <= seg; j++) {
          var f = j / seg, yy = rimY + ln * f;
          var xx = bx * (1 - 0.35 * f) + Math.sin(t * 2.2 - j * 0.55 + k * 1.3 + i) * (1.5 + f * 9);
          g.strokeStyle = rgb(1, (0.5 * (1 - f) + 0.05) * (0.7 + 0.3 * h2(k, i)));
          g.lineWidth = 1.5 * (1 - f) + 0.25; g.beginPath(); g.moveTo(px0, py0); g.lineTo(xx, yy); g.stroke();
          if (j % 5 === 0 && h2(k * 7 + j, i) > 0.55) { g.fillStyle = rgb(1.1, 0.75 * (1 - f) + 0.15); g.beginPath(); g.arc(xx, yy, 1.4, 0, TAU); g.fill(); }
          px0 = xx; py0 = yy;
        }
      }
      // 充電ケーブル（口の腕）：少し太く、先に小さな端子
      for (k = 0; k < 2; k++) {
        var cx0 = (k - 0.5) * 8, cl = 110 + 40 * h2(i, k + 70), cxp = cx0, cyp = rimY;
        g.strokeStyle = 'rgba(236,236,242,0.6)';
        for (j = 1; j <= 12; j++) { var fj = j / 12, cy2 = rimY + cl * fj, cx2 = cx0 + Math.sin(t * 1.6 - j * 0.45 + k * 2 + i) * (2 + fj * 12); g.lineWidth = 2.2 - fj * 1.2; g.beginPath(); g.moveTo(cxp, cyp); g.lineTo(cx2, cy2); g.stroke(); cxp = cx2; cyp = cy2; }
        g.fillStyle = 'rgba(214,214,220,0.85)'; g.fillRect(cxp - 2, cyp, 4, 7);
      }
      g.lineCap = 'butt';
      // ガラスの傘
      var dome = g.createRadialGradient(0, -bh * 0.35, 2, 0, -bh * 0.1, bw * 1.2);
      dome.addColorStop(0, rgb(1.15, 0.5)); dome.addColorStop(0.55, rgb(0.8, 0.22)); dome.addColorStop(1, rgb(0.6, 0.05));
      g.fillStyle = dome; g.beginPath(); g.moveTo(-bw, rimY);
      g.bezierCurveTo(-bw, -bh * 1.25, bw, -bh * 1.25, bw, rimY);
      // 縁のひだ
      for (k = 8; k >= 0; k--) { var fx = -bw + 2 * bw * k / 8; g.quadraticCurveTo(fx + bw / 8, rimY + 4 + 2.5 * Math.sin(ph * 1.5 + k), fx, rimY); }
      g.closePath(); g.fill();
      g.strokeStyle = rgb(1.2, 0.55); g.lineWidth = 0.9; g.stroke();
      // 傘のすじ
      g.strokeStyle = rgb(1.2, 0.18); g.lineWidth = 0.6; g.beginPath();
      for (k = 1; k < 6; k++) { var sx = -bw + 2 * bw * k / 6; g.moveTo(sx * 0.2, -bh * 0.92); g.quadraticCurveTo(sx * 0.9, -bh * 0.5, sx, rimY); }
      g.stroke();
      // 中の画面（傘の中で灯る小さなスマホ）
      g.save(); g.rotate(0.05 * pulse);
      g.fillStyle = 'rgba(8,8,12,0.85)'; rrect(-9, -bh * 0.7, 18, 30, 4); g.fill();
      var scr = g.createLinearGradient(0, -bh * 0.7, 0, -bh * 0.7 + 30);
      scr.addColorStop(0, rgb(1.25, 0.95)); scr.addColorStop(1, rgb(0.9, 0.55));
      g.fillStyle = scr; rrect(-7.5, -bh * 0.7 + 1.5, 15, 27, 3); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.8)'; g.fillRect(-5, -bh * 0.7 + 5, 10, 1.3); g.fillRect(-5, -bh * 0.7 + 8, 7, 1.3);
      // 通知の赤い点
      if (pulse > 0.2) { g.fillStyle = 'rgba(255,70,90,0.95)'; g.beginPath(); g.arc(6.5, -bh * 0.7 + 1, 2.3, 0, TAU); g.fill(); }
      g.restore();
      // ガラスの照り
      g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 1.1; g.beginPath(); g.ellipse(-bw * 0.35, -bh * 0.55, bw * 0.28, bh * 0.22, -0.6, Math.PI * 1.1, Math.PI * 1.75); g.stroke();
      g.globalAlpha = 1;
      g.restore();
      glow(x, y - 8 * sc, 70 * sc, rgb(1, 0.1 * a * (0.8 + 0.2 * pulse)));
    }
  }
  function umbrella(x, y, sc, rot, sd) {
    g.save(); g.translate(x, y); g.rotate(rot); g.scale(sc, sc);
    g.fillStyle = 'rgba(18,18,20,0.95)';
    g.beginPath(); g.moveTo(-26, 0); g.quadraticCurveTo(0, -30, 26, 0);
    for (var i = 0; i < 4; i++) g.quadraticCurveTo(26 - 13 * i - 6.5, -5, 26 - 13 * (i + 1), 0);
    g.closePath(); g.fill();
    g.strokeStyle = 'rgba(225,225,230,0.75)'; g.lineWidth = 1; g.stroke();
    sl(0, -15, 0, 26, 1, 'rgba(225,225,230,0.75)', 1, sd);
    g.beginPath(); g.arc(-4, 26, 4, 0, Math.PI); g.stroke();
    g.restore();
  }

  // 赤く光る粒でできたハート。粒はゆっくり瞬くだけ（点滅はしない）
  var HP = null;
  function glowHeart(x, y, s, id, t) {
    if (!HP) {
      // 輪郭：ハートの線の上に、同じ間隔で粒をならべる（くぼみと、下のとがりが分かるように）。中：ひとまわり小さなハートの内側に、細かい粒
      var hc = function (a) { return [16 * Math.pow(Math.sin(a), 3) / 17, -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a) + 2.5) / 17]; };
      var ln = [0], pt = [], k, NO = 40;
      for (k = 0; k <= 400; k++) { pt.push(hc(k / 400 * TAU)); if (k) ln.push(ln[k - 1] + Math.hypot(pt[k][0] - pt[k - 1][0], pt[k][1] - pt[k - 1][1])); }
      HP = [];
      for (k = 0; k < NO; k++) { var want = ln[400] * k / NO, m = 0; while (ln[m] < want) m++; HP.push([pt[m][0], pt[m][1], h2(k, 33)]); }
      for (k = 0; k < 46; k++) { var c0 = hc(h2(k, 31) * TAU), r = 0.78 * Math.sqrt(h2(k, 32)); HP.push([c0[0] * r, c0[1] * r - 0.03, h2(k, 34)]); }
      HP.no = NO; HP.path = pt.filter(function (_, q0) { return q0 % 10 === 0; });
    }
    var sz = Math.max(0.75, s * 0.066), step = s < 11 ? 2 : 1;
    // やわらかな赤い光は背景の粒として、粒のハートそのものは線の絵の側でくっきり見せる
    glow(x, y, s * 1.9, 'rgba(255,40,48,0.26)');
    if (NOFIG) return;
    // 粒の下に、ハートの形をうすく敷く
    g.fillStyle = 'rgba(176,14,30,0.5)'; g.beginPath(); HP.path.forEach(function (p0, q0) { if (q0) g.lineTo(x + p0[0] * s * 0.98, y + p0[1] * s * 0.98); else g.moveTo(x + p0[0] * s * 0.98, y + p0[1] * s * 0.98); }); g.closePath(); g.fill();
    var op = g.globalCompositeOperation; g.globalCompositeOperation = 'lighter';
    g.fillStyle = 'rgba(240,34,46,0.95)'; g.beginPath();
    for (var k2 = 0; k2 < HP.length; k2 += step) {
      var q = HP[k2], edge = k2 < HP.no, tw = 0.8 + 0.2 * Math.sin(t * 1.3 + q[2] * 20 + id);
      var px = x + q[0] * s + (edge ? 0 : Math.sin(t * 0.9 + q[2] * 9) * s * 0.03), py = y + q[1] * s;
      var rr = sz * tw * (edge ? 1.12 : 0.66);
      g.moveTo(px + rr, py); g.arc(px, py, rr, 0, TAU);
    }
    g.fill();
    g.fillStyle = 'rgba(255,172,164,0.9)'; g.beginPath();
    for (k2 = 0; k2 < HP.no; k2 += step) { var q2 = HP[k2], rr2 = sz * 0.5; g.moveTo(x + q2[0] * s + rr2, y + q2[1] * s); g.arc(x + q2[0] * s, y + q2[1] * s, rr2, 0, TAU); }
    g.fill();
    // 左上に、小さなつや
    g.fillStyle = 'rgba(255,214,206,0.55)'; g.beginPath(); g.ellipse(x - s * 0.42, y - s * 0.4, s * 0.15, s * 0.09, -0.7, 0, TAU); g.fill();
    g.globalCompositeOperation = op;
  }
  function tooth(x, y, s, rot) {
    g.save(); g.translate(x, y); g.rotate(rot);
    g.beginPath(); g.moveTo(-s * 0.5, -s * 0.5); g.quadraticCurveTo(0, -s * 0.75, s * 0.5, -s * 0.5); g.lineTo(s * 0.38, s * 0.1);
    g.lineTo(s * 0.22, s * 0.75); g.lineTo(s * 0.05, s * 0.2); g.lineTo(-s * 0.12, s * 0.8); g.lineTo(-s * 0.36, s * 0.1); g.closePath();
    g.fillStyle = '#f1efe6'; g.fill(); g.strokeStyle = INK; g.lineWidth = Math.max(0.5, s * 0.07); g.stroke();
    g.restore();
  }

  // 終わらない食卓。皿の上には小さな画面。首を伸ばして「いいね」を食べる
  function sFeed(t, bar) {
    fillView('#060607');
    var vy = -70, ny = 175, nw = 330;
    // 奥の壁の線
    g.strokeStyle = 'rgba(200,200,206,0.12)'; g.lineWidth = 0.7; g.beginPath();
    for (var i = -8; i <= 8; i++) { g.moveTo(0, vy); g.lineTo(i * 120, T - 20); }
    g.stroke();
    var tc = g.createLinearGradient(0, vy, 0, ny);
    tc.addColorStop(0, '#2a2a2c'); tc.addColorStop(1, '#d6d5cf');
    var tp = [-14, vy, 14, vy, nw, ny, -nw, ny];
    g.fillStyle = tc; path(tp); g.fill();
    hatch(tp, -0.06, 3.4, 'rgba(60,60,66,0.25)', 0.6, 77);
    sl(-14, vy, -nw, ny, 1.2, 'rgba(235,235,230,0.8)', 1.5, 3); sl(14, vy, nw, ny, 1.2, 'rgba(235,235,230,0.8)', 1.5, 4);
    // テーブルクロスの垂れ
    var cb = Math.max(ny + 46, B + 4), cl = [-nw, ny, nw, ny, nw + 6, cb, -nw - 6, cb];
    var cg = g.createLinearGradient(0, ny, 0, cb); cg.addColorStop(0, '#cfcec8'); cg.addColorStop(Math.min(1, 60 / (cb - ny)), '#8d8c87'); cg.addColorStop(1, '#2a2a2c');
    g.fillStyle = cg; path(cl); g.fill();
    hatch(cl, 1.52, 2.6, 'rgba(40,40,46,0.4)', 0.6, 78);
    g.strokeStyle = 'rgba(30,30,34,0.35)'; g.lineWidth = 0.8; g.beginPath(); for (var fo = -nw + 30; fo < nw; fo += 42) { g.moveTo(fo, ny + 4); g.lineTo(fo * 1.01, cb); } g.stroke();
    function at(d) { return { y: lerp(vy, ny, d), hw: lerp(14, nw, d) }; } // d: 0 奥 → 1 手前
    floatChairs(t, vy);
    upDrops(t, vy, ny, nw);
    // 皿（中に小さな画面）
    for (i = 0; i < 9; i++) {
      var d = Math.pow(((i / 9 + t * 0.02) % 1), 1.6) * 0.92 + 0.05, q = at(d), ps = lerp(3, 44, d);
      // 皿の影（白いクロスの上でも皿の形が分かるように）
      g.fillStyle = 'rgba(18,18,22,0.55)'; g.beginPath(); g.ellipse(ps * 0.06, q.y + ps * 0.07, ps * 1.08, ps * 0.39, 0, 0, TAU); g.fill();
      var pg = g.createRadialGradient(0, q.y - ps * 0.05, ps * 0.1, 0, q.y, ps);
      pg.addColorStop(0, 'rgba(255,255,252,1)'); pg.addColorStop(0.62, 'rgba(232,232,228,1)'); pg.addColorStop(1, 'rgba(150,150,150,1)');
      g.fillStyle = pg; g.beginPath(); g.ellipse(0, q.y, ps, ps * 0.34, 0, 0, TAU); g.fill();
      if (!NOFIG) { g.strokeStyle = INK; g.lineWidth = Math.max(0.6, ps * 0.06); g.stroke(); }
      // 皿の内側のくぼみ
      g.strokeStyle = 'rgba(90,90,96,0.7)'; g.lineWidth = Math.max(0.4, ps * 0.025);
      g.beginPath(); g.ellipse(0, q.y + ps * 0.02, ps * 0.7, ps * 0.23, 0, 0, TAU); g.stroke();
      // 縁に当たる光（線の絵の側に描いて、粒にまぎれないようにする）
      if (!NOFIG) { g.strokeStyle = 'rgba(255,255,250,0.95)'; g.lineWidth = Math.max(0.6, ps * 0.06); g.beginPath(); g.ellipse(0, q.y, ps * 0.97, ps * 0.32, 0, Math.PI * 1.08, Math.PI * 1.92); g.stroke(); }
      g.fillStyle = 'rgba(250,250,244,1)'; g.fillRect(-ps * 0.28, q.y - ps * 0.32, ps * 0.56, ps * 0.32);
      g.strokeStyle = INK; g.lineWidth = Math.max(0.4, ps * 0.04); g.strokeRect(-ps * 0.28, q.y - ps * 0.32, ps * 0.56, ps * 0.32);
      glow(0, q.y - ps * 0.05, ps * 1.3, 'rgba(255,255,240,0.2)');
    }
    // 宙に浮かぶハート（いいね）
    var hearts = [];
    for (i = 0; i < 10; i++) {
      var hd = ((h2(i, 1) + t * 0.035) % 1) * 0.9 + 0.05, hq = at(hd);
      hearts.push({ d: hd, x: (h2(i, 2) - 0.5) * hq.hw * 0.8, y: hq.y - lerp(10, 120, hd) - Math.sin(t * 2 + i) * 4 * hd, s: lerp(5, 28, hd), i: i });
    }
    // 食べる人たち
    var beatI = Math.floor(t / BEAT), eaten = {};
    var diners = [];
    for (var side = -1; side <= 1; side += 2) for (var k = 0; k < 6; k++) diners.push({ side: side, k: k, d: 0.16 + k * 0.155 + (side > 0 ? 0.03 : 0) });
    diners.sort(function (a, b) { return a.d - b.d; });
    var hi = 0;
    hearts.sort(function (a, b) { return a.d - b.d; });
    function drawHeartsUpTo(dd) {
      while (hi < hearts.length && hearts[hi].d < dd) {
        var hh = hearts[hi++]; if (eaten[hh.i]) continue;
        glowHeart(hh.x, hh.y, hh.s, hh.i, t);
      }
    }
    for (var m = 0; m < diners.length; m++) {
      var dn = diners[m]; drawHeartsUpTo(dn.d);
      var qq = at(dn.d), sc = lerp(0.12, 0.95, dn.d), x = dn.side * (qq.hw + 26 * sc), y = qq.y + 70 * sc;
      var id = dn.side * 10 + dn.k;
      var ph = ((beatI + dn.k * 3 + (dn.side > 0 ? 5 : 0)) % 8 + 8) % 8, fb = (t / BEAT) - beatI;
      var lunge = ph === 0 ? Math.floor(Math.min(1, fb * 3) * 3) / 3 : ph === 1 ? Math.floor((1 - fb) * 3) / 3 : 0;
      var P = pose({ ls: 0.5, le: 1.5, rs: 0.5, re: 1.5, lean: -dn.side * 0.25 * lunge, ht: -dn.side * 0.3 * lunge });
      if (lunge > 0) { P.ls = P.rs = 1.4; P.le = P.re = -0.2; }
      var o = { lod: dn.d > 0.55 ? 0 : (dn.d > 0.3 ? 1 : 2), sd: id * 11 + 5, mirror: dn.side > 0, neck: lunge * 46, ex: { grin: 1.0 + lunge * 0.4, jaw: lunge * 0.9, wide: 1 + lunge * 0.3 }, gaze: [-1, 0.2], fingers: 6 };
      var lt = lookTap(x, y - 150 * sc, h2(id, 4) * 0.3);
      if (lt) { o.gaze = [lt.gx * (dn.side > 0 ? -1 : 1), lt.gy]; o.turn = lt.turn * (dn.side > 0 ? -1 : 1); o.ex = { grin: 1.3, wide: 1.35 }; o.neck = 10; }
      // テーブルより下は描かない。手前のテーブル面とクロスにも重ならない（足がテーブルの上に出ない）
      var cut = qq.y + 2 * sc, ct = clamp(dn.d + 0.004, 0, 1), cq = at(ct);
      g.save(); g.beginPath(); g.rect(L - 10, T - 10, R - L + 20, cut - (T - 10)); g.clip();
      g.beginPath(); g.rect(L - 20, T - 20, R - L + 40, B - T + 40);
      g.moveTo(-cq.hw - 1, cq.y); g.lineTo(cq.hw + 1, cq.y); g.lineTo(nw + 1, ny); g.lineTo(nw + 7, cb + 2); g.lineTo(-nw - 7, cb + 2); g.lineTo(-nw - 1, ny); g.closePath();
      g.clip('evenodd');
      man(x, y, sc, P, o);
      g.restore();
      // 通知の赤いバッジ
      if (h2(id, 8) > 0.35) {
        var bx = x + dn.side * -12 * sc, by = y - 230 * sc;
        g.fillStyle = 'rgba(176,26,26,0.92)'; g.beginPath(); g.arc(bx, by, 9 * sc, 0, TAU); g.fill();
        g.fillStyle = '#f4f0ea'; g.font = '700 ' + (8 * sc).toFixed(2) + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText('99+', bx, by + 0.5 * sc);
      }
      // 食べたあとに歯が一本落ちる
      if (ph === 1 || ph === 2) {
        var tf = ((ph - 1) + fb) / 2;
        tooth(x - dn.side * 40 * sc, y - 150 * sc + tf * 120 * sc, 7 * sc, tf * 5 + id);
        for (var e = 0; e < hearts.length; e++) if (Math.abs(hearts[e].d - dn.d) < 0.09 && hearts[e].x * dn.side > 0) eaten[hearts[e].i] = 1;
      }
    }
    drawHeartsUpTo(2);
    // 手前で給仕する男
    var mx = Math.min(R - 70, 250), my = B - 10 < 300 ? B - 10 : 300;
    var Pm = dancePose(t, ['point', 'bow', 'puppet', 'point', 'shrug', 'bow', 'twist', 'point']);
    var om = { sd: 9, ex: { grin: 1.2, wide: 1.2 } }, ltm = lookTap(mx, my - 210, 0); if (ltm) { om.gaze = [ltm.gx, ltm.gy]; om.turn = ltm.turn; }
    man(mx, my, 1.12, Pm, om);
    // 32〜36小節：下から、指の多すぎる手が何本も伸びてくる
    if (bar >= 32) {
      var rise = sm((t - 32 * BAR) / (BAR * 1.5));
      for (i = 0; i < 7; i++) {
        var hx = lerp(L + 40, R - 40, (i + 0.5) / 7) + Math.sin(t * 1.7 + i) * 10;
        var ft2 = Math.floor(t * 10) / 10;
        var reach = rise * (160 + 90 * h2(i, 1)) + Math.sin(ft2 * 3 + i) * 12;
        grabHand(hx, B + 30, hx + Math.sin(ft2 * 2.1 + i * 1.7) * 50, B + 30 - reach, i);
      }
    }
  }

  // 食卓の上には、逆さまの椅子が浮かんでいる
  function floatChairs(t, vy) {
    var top = T + 30, bot = vy - 40;
    if (bot - top < 30) return;
    for (var i = 0; i < 6; i++) {
      var x = lerp(L + 60, R - 60, (i + 0.5) / 6) + Math.sin(t * 0.3 + i) * 14, y = lerp(top, bot, h2(i, 81)) + Math.sin(t * 0.8 + i * 2) * 6;
      var sc = 0.8 + 0.6 * h2(i, 82), col = 'rgba(224,224,228,' + (0.55 + 0.3 * h2(i, 83)).toFixed(2) + ')';
      g.save(); g.translate(x, y); g.rotate(Math.PI + Math.sin(t * 0.25 + i) * 0.35); g.scale(sc, sc);
      sl(-16, 0, 16, 0, 1.3, col, 1, 820 + i); sl(-16, 0, -16, 26, 1.1, col, 1, 830 + i); sl(16, 0, 16, 26, 1.1, col, 1, 840 + i);
      sl(-16, 0, -18, -34, 1.1, col, 1, 850 + i); sl(-18, -34, -14, -34, 1, col, 1, 860 + i); sl(-17, -14, -2, -14, 0.8, col, 1, 870 + i);
      g.restore();
    }
  }
  // 雫は、下から上へ落ちる
  function upDrops(t, vy, ny, nw) {
    g.fillStyle = 'rgba(232,230,222,0.75)';
    for (var i = 0; i < 26; i++) {
      var d = 0.15 + 0.8 * h2(i, 91), y0 = lerp(vy, ny, d), hw = lerp(14, nw, d) * 0.85, x = (h2(i, 92) - 0.5) * 2 * hw;
      var span = y0 - T + 40, ph = (t * (40 + 30 * h2(i, 93)) + h2(i, 94) * span) % span;
      var y = y0 - ph, r = lerp(0.8, 2.6, d);
      g.beginPath(); g.moveTo(x, y + r * 4.5); g.quadraticCurveTo(x + r, y + r * 0.6, x, y - r); g.quadraticCurveTo(x - r, y + r * 0.6, x, y + r * 4.5); g.fill();
    }
  }
  function grabHand(x1, y1, x2, y2, sd) {
    if (NOFIG) return;
    limb(x1, y1, x2, y2, 13, 10, CH, sd + 300, 0);
    var a = Math.atan2(y2 - y1, x2 - x1), nf = 7;
    g.fillStyle = '#efeee8'; g.beginPath(); g.ellipse(x2, y2, 12, 10, a, 0, TAU); g.fill(); g.strokeStyle = INK; g.lineWidth = 1; g.stroke();
    for (var i = 0; i < nf; i++) {
      var fa = a + (i - (nf - 1) / 2) * 0.24 + Math.sin(BF * 0.7 + i) * 0.06;
      var l1 = 16 + 6 * h2(i, sd), l2 = 14 + 5 * h2(sd, i);
      var kx = x2 + Math.cos(fa) * (10 + l1), ky = y2 + Math.sin(fa) * (10 + l1);
      var fx = kx + Math.cos(fa + 0.5) * l2, fy = ky + Math.sin(fa + 0.5) * l2;
      limb(x2 + Math.cos(fa) * 8, y2 + Math.sin(fa) * 8, kx, ky, 2.6, 2.2, '#efeee8', sd * 10 + i, 1);
      limb(kx, ky, fx, fy, 2.2, 1.6, '#efeee8', sd * 10 + i + 50, 1);
    }
  }

  // 文字の流れる石板（AI）。男の踊りを鏡のように覚えていく
  var strip = null;
  function buildStrip() {
    strip = document.createElement('canvas'); strip.width = 192; strip.height = 1536;
    var c = strip.getContext('2d');
    c.fillStyle = '#000'; c.fillRect(0, 0, 192, 1536);
    var chars = 'ぼくきみみてるよおはようまばたきすきほしいたべてことばかたちわらってこわくないあかるいみらい01011001学習予測最適化同意';
    c.font = '15px monospace'; c.textAlign = 'center';
    for (var col = 0; col < 12; col++) for (var row = 0; row < 96; row++) {
      var r = h2(col * 97 + row, 3);
      c.fillStyle = 'rgba(235,235,228,' + (0.12 + 0.7 * r * r).toFixed(2) + ')';
      c.fillText(chars.charAt(Math.floor(h2(col, row) * chars.length)), 8 + col * 16, 16 + row * 16);
    }
  }
  function monolith(t, x0, x1, top, bot, inner) {
    var p = [x0 + 6, top, x1 - 6, top, x1, bot, x0, bot];
    g.fillStyle = '#030303'; path(p); g.fill();
    g.save(); path(p); g.clip();
    var sh = (bot - top) * 2.2, off = (t * 34) % sh;
    g.globalAlpha = 0.55;
    if (strip) { g.drawImage(strip, x0, top - off, x1 - x0, sh); g.drawImage(strip, x0, top - off + sh, x1 - x0, sh); }
    g.globalAlpha = 1;
    if (inner) inner();
    g.restore();
    sl(p[0], p[1], p[6], p[7], 1.3, 'rgba(236,236,232,0.85)', 1.5, 91); sl(p[2], p[3], p[4], p[5], 1.3, 'rgba(236,236,232,0.85)', 1.5, 92);
    sl(p[0], p[1], p[2], p[3], 1.1, 'rgba(236,236,232,0.85)', 1.2, 93);
  }

  // 空にはもう一枚の床。逆さまの行列が、反対へ歩いていく
  function ceilingWorld(t, hz) {
    var my = hz - (B + 20 - hz);
    g.strokeStyle = 'rgba(200,200,206,0.09)'; g.lineWidth = 0.6; g.beginPath();
    for (var i = -14; i <= 14; i++) { g.moveTo(0, hz); g.lineTo(i * 60, my); }
    for (var z = 1.3; z < 30; z *= 1.3) { var yy = hz - 220 / z; g.moveTo(L, yy); g.lineTo(R, yy); }
    g.stroke();
    var cy = lerp(T, hz, 0.34);
    for (i = 0; i < 8; i++) {
      var prog = ((t * 0.03 + h2(i, 61)) % 1), qx = lerp(R + 40, L - 40, prog);
      var ph = Math.floor((t + i) * 10) / 10 * 6;
      var Pq = pose({ lh: Math.sin(ph) * 0.3, rh: -Math.sin(ph) * 0.3, ht: 0.3, ls: 0.1, rs: 0.1 });
      g.save(); g.translate(qx, cy); g.scale(1, -1);
      man(0, 0, 0.4 + 0.12 * h2(i, 62), Pq, { lod: 2, sd: i * 7 + 400, dim: 0.7, ex: { grin: 0.9 }, turn: -0.6, gaze: [-1, 0] });
      g.restore();
    }
  }
  function sLearn(t, bar) {
    var hz = 120;
    var sky = g.createLinearGradient(0, T, 0, hz);
    sky.addColorStop(0, '#030304'); sky.addColorStop(1, '#141417');
    g.fillStyle = sky; g.fillRect(L - 4, T - 4, R - L + 8, hz - T + 4);
    g.fillStyle = '#050506'; g.fillRect(L - 4, hz, R - L + 8, B - hz + 4);
    g.strokeStyle = 'rgba(200,200,206,0.15)'; g.lineWidth = 0.6; g.beginPath();
    for (var i = -14; i <= 14; i++) { g.moveTo(0, hz); g.lineTo(i * 60, B + 20); }
    for (var z = 1; z < 30; z *= 1.3) { var yy = hz + 220 / z; g.moveTo(L, yy); g.lineTo(R, yy); }
    g.stroke();
    sl(L, hz, R, hz, 1, 'rgba(220,220,226,0.4)', 1, 5);
    ceilingWorld(t, hz);
    // 遠くの細い月
    g.fillStyle = 'rgba(236,234,224,0.8)'; g.beginPath(); g.arc(-200, T + 80, 13, 0, TAU); g.fill();
    g.fillStyle = sky; g.beginPath(); g.arc(-195, T + 77, 12, 0, TAU); g.fill();
    var mx0 = 60, mx1 = 200, mtop = Math.max(T + 20, -265), mbot = hz + 30;
    var lead = lerp(-BEAT, BEAT, sm((bar - 38) / 6));
    var mirrorT = t + lead;
    var swap = bar >= 46;
    // 行列が石板へ吸い込まれていく
    for (i = 0; i < 12; i++) {
      var prog = ((t * 0.045 + h2(i, 1)) % 1);
      var qx = lerp(L - 40, mx0 + 30, prog), qs = 0.32, qy = hz + 12;
      var fadeIn = clamp((mx0 + 20 - qx) / 60, 0, 1);
      var ph = Math.floor((t + i) * 10) / 10 * 6;
      var Pq = pose({ lh: Math.sin(ph) * 0.3, rh: -Math.sin(ph) * 0.3, ht: 0.35, ls: 0.1, rs: 0.1 });
      var oq = { lod: 2, sd: i * 5 + 100, dim: fadeIn, ex: { grin: 0.9 }, turn: 0.6, gaze: [1, 0] };
      var lt = lookTap(qx, qy - 60, 0.1 * i); if (lt) { oq.turn = lt.turn; oq.gaze = [lt.gx, lt.gy]; }
      man(qx, qy, qs, Pq, oq);
      if (fadeIn < 1) { // ほどけて文字の線になる
        g.strokeStyle = 'rgba(236,236,230,' + (0.5 * (1 - fadeIn)).toFixed(2) + ')'; g.lineWidth = 0.6; g.beginPath();
        for (var k = 0; k < 6; k++) { var ly = qy - 60 * qs * (k + 1) / 2; g.moveTo(qx, ly); g.lineTo(qx + (mx0 + 10 - qx) * (0.5 + h2(k, BF) * 0.5) + 20, ly - 8); }
        g.stroke();
      }
    }
    // 石板の中の「もう一人」
    monolith(t, mx0, mx1, mtop, mbot, function () {
      var P2 = swap ? pose({ ht: 0.15 }) : dancePose(mirrorT);
      var o2 = { lod: 1, sd: 3, mirror: true, alpha: 0.88, ex: { grin: swap ? 1.45 : 1.0, wide: swap ? 1.35 : 1.1 }, gaze: swap ? [0, 0] : [-0.8, 0] };
      var mt = clamp((bar - 37) / 3, 0, 1);
      g.globalAlpha = mt;
      man((mx0 + mx1) / 2, mbot - 20, 0.95, P2, o2);
      g.globalAlpha = 1;
    });
    // 男
    var P = swap ? pose({ ht: 0.05 }) : dancePose(t);
    var o = { sd: 3, ex: { grin: 1.1, wide: 1.2 }, gaze: [1, -0.1], turn: 0.25, back: swap, backHead: swap };
    var ltm = lookTap(-150, 210 - 200, 0); if (ltm && !swap) { o.gaze = [ltm.gx, ltm.gy]; o.turn = ltm.turn; }
    man(-150, Math.min(B - 12, 215), 1.0, P, o);
    // ときどき石板がノイズでずれる
  }

  // 明るい未来。金色の朝、花、同じ顔で笑う人たち
  function sBright(t, bar, lod) {
    lod = lod || 0;
    var hz = 70;
    var sky = g.createLinearGradient(0, T, 0, hz + 40);
    sky.addColorStop(0, '#f2c46d'); sky.addColorStop(0.55, '#fbe3a6'); sky.addColorStop(1, '#fff6dd');
    g.fillStyle = sky; g.fillRect(L - 4, T - 4, R - L + 8, B - T + 8);
    var sx = Math.min(R - 90, 230), sy = Math.max(T + 70, -200);
    glow(sx, sy, 260, 'rgba(255,236,170,0.55)');
    g.fillStyle = '#fffbe9'; g.beginPath(); g.arc(sx, sy, 40, 0, TAU); g.fill();
    loadingRing(sx, sy, 58, t);
    g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = 'rgba(255,240,190,0.16)'; g.lineWidth = 3; g.beginPath();
    for (var i = 0; i < 24; i++) { var a = i / 24 * TAU + t * 0.03; g.moveTo(sx + Math.cos(a) * 50, sy + Math.sin(a) * 50); g.lineTo(sx + Math.cos(a) * 420, sy + Math.sin(a) * 420); }
    g.stroke(); g.restore();
    // 雲。ひとつだけ、マウスの矢印の形をしている
    for (i = 0; i < 6; i++) {
      var cx = ((h2(i, 1) * (R - L + 300) + t * (6 + 4 * h2(i, 2))) % (R - L + 300)) + L - 150, cy = T + 40 + h2(i, 3) * Math.max(40, (hz - T) * 0.5);
      cloud(cx, cy, 0.6 + 0.6 * h2(i, 4), i);
    }
    var ax = ((t * 9) % (R - L + 300)) + L - 150, ay = T + Math.max(60, (hz - T) * 0.3);
    g.save(); g.translate(ax, ay); g.scale(1.3, 1.3);
    g.fillStyle = 'rgba(255,255,252,0.85)';
    for (var c2 = 0; c2 < 3; c2++) { path([0 + c2, 0, 0 + c2, 48, 12, 37, 21, 56, 29, 52, 20, 34, 36, 33]); g.fill(); }
    g.strokeStyle = 'rgba(200,170,120,0.35)'; g.lineWidth = 1; path([0, 0, 0, 48, 12, 37, 21, 56, 29, 52, 20, 34, 36, 33]); g.stroke();
    g.restore();
    // 丘
    var hills = [[hz - 10, '#b9d27f', 40, 0.004], [hz + 25, '#94c160', 55, 0.006], [hz + 70, '#72a646', 70, 0.008]];
    for (var hh = 0; hh < hills.length; hh++) {
      var hy = hills[hh][0];
      g.fillStyle = hills[hh][1]; g.beginPath(); g.moveTo(L - 10, B + 10);
      for (var xx = L - 10; xx <= R + 10; xx += 10) g.lineTo(xx, hy - Math.sin(xx * hills[hh][3] + hh * 2) * hills[hh][2] * 0.5 - Math.sin(xx * 0.013 + hh) * 8);
      g.lineTo(R + 10, B + 10); g.closePath(); g.fill();
      if (hh === 0) {
        // 遠くの家と、蔦に覆われた石板の塔
        for (i = 0; i < 7; i++) { var hxp = lerp(L + 30, R - 30, h2(i, 21)), hyp = hy - Math.sin(hxp * hills[0][3]) * 20 - Math.sin(hxp * 0.013) * 8; house(hxp, hyp, 0.5 + 0.3 * h2(i, 22)); }
        var tx = Math.max(L + 60, -230), ty = hy - Math.sin(tx * hills[0][3]) * 20 - Math.sin(tx * 0.013) * 8;
        g.fillStyle = '#3c5a2c'; path([tx - 12, ty, tx - 9, ty - 120, tx + 9, ty - 120, tx + 12, ty]); g.fill();
        for (i = 0; i < 40; i++) { g.fillStyle = h2(i, 5) > 0.7 ? '#f7d8e8' : (h2(i, 6) > 0.5 ? '#5d8a3d' : '#2f4a22'); g.beginPath(); g.arc(tx + (h2(i, 7) - 0.5) * 24, ty - h2(i, 8) * 125, 2 + h2(i, 9) * 3, 0, TAU); g.fill(); }
      }
      if (lod < 1) {
        g.strokeStyle = 'rgba(40,80,20,0.25)'; g.lineWidth = 0.8; g.beginPath();
        for (i = 0; i < 160; i++) { var gx = lerp(L, R, h2(i, hh + 30)), gy = lerp(hy + 6, B, h2(hh + 30, i)); g.moveTo(gx, gy); g.lineTo(gx + Math.sin(t * 1.5 + i) * 2, gy - 6 - 6 * h2(i, 2)); }
        g.stroke();
      }
    }
    // 遠くほど白く霞む
    var hzg = g.createLinearGradient(0, hz - 70, 0, hz + 110);
    hzg.addColorStop(0, 'rgba(255,244,214,0.55)'); hzg.addColorStop(0.55, 'rgba(255,240,205,0.22)'); hzg.addColorStop(1, 'rgba(255,240,205,0)');
    g.fillStyle = hzg; g.fillRect(L - 4, hz - 70, R - L + 8, 180);
    // 花
    var nfl = lod > 0 ? 40 : 120;
    for (i = 0; i < nfl; i++) {
      var fx = lerp(L, R, h2(i, 40)), fy = lerp(hz + 80, B, Math.sqrt(h2(40, i))), fs = lerp(1.5, 5, (fy - hz) / (B - hz));
      var colr = ['#fff7d6', '#f6b6c8', '#ffd84a', '#ffffff', '#e8a3d8'][i % 5];
      g.fillStyle = colr;
      for (var pp = 0; pp < 5; pp++) { var pa = pp / 5 * TAU + i; g.beginPath(); g.arc(fx + Math.cos(pa) * fs, fy + Math.sin(pa) * fs * 0.7, fs * 0.75, 0, TAU); g.fill(); }
      g.fillStyle = '#c88a1c'; g.beginPath(); g.arc(fx, fy, fs * 0.5, 0, TAU); g.fill();
    }
    // 鳥：4小節に一度、一コマだけ格子に並ぶ
    var gridSnap = (Math.floor(bar) % 4 === 3) && ((t / BEAT) % 4 > 2.0) && ((t / BEAT) % 4 < 2.18);
    g.strokeStyle = 'rgba(70,50,30,0.8)'; g.lineWidth = 1.3; g.beginPath();
    for (i = 0; i < 16; i++) {
      var bx, by;
      if (gridSnap) { bx = -120 + (i % 8) * 34; by = T + 60 + Math.floor(i / 8) * 30; }
      else { bx = ((t * 22 + h2(i, 50) * 300) % (R - L + 200)) + L - 100 + Math.sin(t + i) * 10; by = T + 50 + h2(i, 51) * 90 + Math.sin(t * 2 + i * 1.3) * 8; }
      var fl = Math.sin(t * 9 + i * 2) * 4;
      g.moveTo(bx - 7, by - fl); g.quadraticCurveTo(bx - 3, by - 3, bx, by); g.quadraticCurveTo(bx + 3, by - 3, bx + 7, by - fl);
    }
    g.stroke();
    // 同じ顔、同じ踊り
    var P = dancePose(t, ['reach', 'puppet', 'point', 'head', 'reach', 'twist', 'shrug', 'point']);
    var rows = [[hz + 62, 0.34, 11], [hz + 92, 0.48, 9], [hz + 128, 0.62, 7]];
    if (lod > 0) rows = [[hz + 92, 0.48, 7]];
    for (var r = 0; r < rows.length; r++) {
      for (i = 0; i < rows[r][2]; i++) {
        var px = lerp(L + 40, R - 40, (i + 0.5) / rows[r][2]) + (r % 2) * 18;
        if (Math.abs(px) < 60 && r === 2) continue;
        var kid = h2(i, r + 60) > 0.75, sc = rows[r][1] * (kid ? 0.62 : 1);
        var o = { lod: lod > 0 ? 2 : (r === 2 ? 1 : 2), sd: r * 40 + i, ex: { grin: 1.25, wide: 1.1 }, tone: '#f7f2e6' };
        var lt = lookTap(px, rows[r][0] - 190 * sc, 0.05 * i); if (lt) { o.gaze = [lt.gx, lt.gy]; o.turn = lt.turn; }
        man(px, rows[r][0], sc, P, o);
      }
    }
    var om = { sd: 3, ex: { grin: 1.3, wide: 1.15 }, tone: '#faf6ec', lod: lod > 0 ? 1 : 0 }, ltm = lookTap(0, Math.min(B - 12, 230) - 200, 0);
    if (ltm) { om.gaze = [ltm.gx, ltm.gy]; om.turn = ltm.turn; }
    var my = Math.min(B - 12, 235);
    // 男の影だけが、石板の形をしている
    g.save(); g.fillStyle = 'rgba(40,50,20,0.28)'; g.translate(0, my); g.transform(1, 0, -0.9, 0.22, 0, 0); g.fillRect(-26, -230, 52, 230); g.restore();
    man(0, my, 1.0, P, om);
    // 花びら
    for (i = 0; i < 26; i++) {
      var ptx = ((h2(i, 70) * (R - L) + t * (14 + 10 * h2(i, 71))) % (R - L)) + L, pty = ((h2(i, 72) * (B - T) + t * (18 + 8 * h2(i, 73))) % (B - T)) + T;
      g.fillStyle = 'rgba(248,190,210,0.85)'; g.beginPath(); g.ellipse(ptx, pty, 3, 1.6, t * 2 + i, 0, TAU); g.fill();
    }
    glow(sx, sy, 520, 'rgba(255,220,150,0.14)');
    if (lod === 0) peelSky(t, bar);
  }

  // 太陽のまわりを、読み込み中の輪が回りつづける。終わることはない
  function loadingRing(x, y, r, t) {
    g.save(); g.lineCap = 'round';
    g.strokeStyle = 'rgba(255,255,250,0.28)'; g.lineWidth = 4; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke();
    var a = t * 2.4;
    g.strokeStyle = 'rgba(255,255,252,0.95)'; g.lineWidth = 5; g.beginPath(); g.arc(x, y, r, a, a + 1.1 + 0.5 * Math.sin(t * 1.3)); g.stroke();
    g.restore();
  }
  // 金色の空は、壁紙だった。角がめくれて、雨の夜がのぞく
  function peelSky(t, bar) {
    var p = sm((bar - 56.5) / 3) * (1 - sm((bar - 61.2) / 0.6));
    if (p <= 0.001) return;
    var a = p * Math.min(R - L, B - T) * 0.55 * (1 + 0.02 * Math.sin(t * 5));
    var x0 = L - 2, y0 = T - 2;
    g.save(); path([x0, y0, x0 + a, y0, x0, y0 + a]); g.clip();
    g.fillStyle = '#060608'; g.fillRect(x0, y0, a, a);
    g.strokeStyle = 'rgba(200,205,215,0.35)'; g.lineWidth = 0.8; g.beginPath();
    for (var i = 0; i < 40; i++) { var rx = x0 + h2(i, 101) * a, ry = y0 + ((h2(i, 102) * a + t * 260) % a); g.moveTo(rx, ry); g.lineTo(rx - 2, ry + 12); }
    g.stroke();
    for (i = 0; i < 14; i++) { g.fillStyle = h2(i, 103) > 0.6 ? 'rgba(220,218,200,0.5)' : 'rgba(120,120,126,0.25)'; g.fillRect(x0 + 14 + h2(i, 104) * a * 0.6, y0 + 14 + h2(104, i) * a * 0.6, 4, 6); }
    g.restore();
    // めくれた壁紙の裏
    g.save();
    g.shadowColor = 'rgba(60,40,10,0.45)'; g.shadowBlur = 18; g.shadowOffsetX = 6; g.shadowOffsetY = 6;
    var bg = g.createLinearGradient(x0 + a, y0, x0 + a * 0.5, y0 + a * 0.5);
    bg.addColorStop(0, '#d9cfb4'); bg.addColorStop(1, '#f6efda');
    g.fillStyle = bg; path([x0 + a, y0, x0, y0 + a, x0 + a * 0.92, y0 + a * 0.92]); g.fill();
    g.restore();
    g.strokeStyle = 'rgba(150,120,80,0.45)'; g.lineWidth = 0.8; g.beginPath();
    for (i = 1; i < 6; i++) { var u = i / 6, fx = x0 + a * (1 - u), fy = y0 + a * u; g.moveTo(fx, fy); g.lineTo(lerp(fx, x0 + a * 0.92, 0.35), lerp(fy, y0 + a * 0.92, 0.35)); }
    g.stroke();
  }
  function cloud(x, y, s, sd) {
    g.save(); g.translate(x, y); g.scale(s, s);
    g.fillStyle = 'rgba(255,255,250,0.82)';
    for (var i = 0; i < 6; i++) { g.beginPath(); g.arc((i - 2.5) * 16, -Math.sin(i / 5 * Math.PI) * 14 + h2(i, sd) * 4, 16 + 6 * h2(sd, i), 0, TAU); g.fill(); }
    g.restore();
  }
  function house(x, y, s) {
    g.save(); g.translate(x, y); g.scale(s, s);
    g.fillStyle = '#fbf3e0'; g.fillRect(-10, -14, 20, 14); g.fillStyle = '#c96a4a'; path([-13, -14, 0, -25, 13, -14]); g.fill();
    g.fillStyle = '#7c5a3a'; g.fillRect(-2, -8, 4, 8); g.restore();
  }

  // 画面の中の画面。どちらが本物かは、最後まで分からない
  var PH = { x: -62, y: -150, w: 124, h: 250, r: 16 }; // ワールド座標でのスマホ画面
  function handCol(bright) { return bright ? { skin: '#e8cdb6', line: 'rgba(120,84,60,0.7)', sh: 'rgba(170,110,80,0.2)' } : { skin: '#d8d6ce', line: INK, sh: 'rgba(40,40,46,0.5)' }; }
  function finger(x1, y1, cx, cy, x2, y2, w, hc, sd, bright) {
    g.lineCap = 'round';
    g.strokeStyle = hc.line; g.lineWidth = w + 1.8; g.beginPath(); g.moveTo(x1, y1); g.quadraticCurveTo(cx, cy, x2, y2); g.stroke();
    g.strokeStyle = hc.skin; g.lineWidth = w; g.beginPath(); g.moveTo(x1, y1); g.quadraticCurveTo(cx, cy, x2, y2); g.stroke();
    // 関節のしわ（明るい世界の手には、しわがない）
    if (!bright) { g.strokeStyle = 'rgba(30,30,34,0.55)'; g.lineWidth = 0.6; g.beginPath(); var mx = (x1 + 2 * cx + x2) / 4, my = (y1 + 2 * cy + y2) / 4; g.moveTo(mx - w * 0.3, my - 1); g.lineTo(mx + w * 0.3, my + 1 + (h2(sd, 1) - 0.5)); g.stroke(); }
    else { g.strokeStyle = 'rgba(255,240,225,0.5)'; g.lineWidth = w * 0.25; g.beginPath(); g.moveTo(x1, y1 - w * 0.2); g.quadraticCurveTo(cx, cy - w * 0.2, x2, y2 - w * 0.2); g.stroke(); }
    g.lineCap = 'butt';
  }
  // スマホを持つ手：後ろ側（腕・手のひら・本体）
  function holdPhoneBack(bright, lod) {
    if (NOFIG) return;
    var hc = handCol(bright), rx = PH.x + PH.w, by = PH.y + PH.h;
    var arm = [rx + 18, by - 70, rx + 70, by - 40, R + 60, B + 120, R - 40, B + 160, rx - 30, by + 10];
    g.fillStyle = hc.skin; path(arm); g.fill();
    if (!bright) hatch(arm, 0.9, 2.6, hc.sh, 0.6, 600); else { var ag = g.createLinearGradient(rx, by - 60, R, B); ag.addColorStop(0, 'rgba(255,230,200,0)'); ag.addColorStop(1, 'rgba(170,100,70,0.25)'); g.fillStyle = ag; path(arm); g.fill(); }
    g.strokeStyle = hc.line; g.lineWidth = 1.1; g.beginPath(); g.moveTo(arm[0], arm[1]); g.quadraticCurveTo(arm[2] + 10, arm[3] + 20, arm[4], arm[5]); g.moveTo(arm[8], arm[9]); g.quadraticCurveTo(rx + 10, by + 60, arm[6], arm[7]); g.stroke();
    g.fillStyle = hc.skin; g.beginPath(); g.ellipse(rx - 6, by - 26, 46, 38, -0.4, 0, TAU); g.fill();
    g.strokeStyle = hc.line; g.lineWidth = 1; g.stroke();
    g.fillStyle = '#0b0b0d'; rrect(PH.x - 8, PH.y - 8, PH.w + 16, PH.h + 16, PH.r + 6); g.fill();
    g.strokeStyle = bright ? 'rgba(120,90,60,0.8)' : 'rgba(230,230,234,0.75)'; g.lineWidth = 1.3; g.stroke();
    g.fillStyle = '#18181b'; g.fillRect(PH.x + PH.w + 7, PH.y + 50, 3, 30); g.fillRect(PH.x - 10, PH.y + 40, 3, 18);
  }
  // 手前側（指）。暗い世界の手は指5本、明るい世界の手は6本
  function holdPhoneFront(bright, lod) {
    if (NOFIG) return;
    var hc = handCol(bright), rx = PH.x + PH.w, n = bright ? 5 : 4, i;
    for (i = 0; i < n; i++) {
      var fy = PH.y + PH.h * 0.42 + i * (bright ? 23 : 27), w = bright ? 11.5 : 12.5 - i * 0.6;
      finger(rx + 20, fy + 18, rx + 10, fy + 3, rx - 7, fy + (bright ? 2 : 4 + (h2(i, BF) - 0.5)), w, hc, 620 + i, bright);
      // 爪
      if (!bright) { g.fillStyle = 'rgba(245,244,238,0.9)'; g.beginPath(); g.ellipse(rx - 6, fy + 4, 3, 3.8, 0.2, 0, TAU); g.fill(); g.strokeStyle = INK; g.lineWidth = 0.5; g.stroke(); }
    }
    finger(PH.x - 20, PH.y + PH.h + 8, PH.x - 14, PH.y + PH.h - 26, PH.x + 5, PH.y + PH.h - 46, 14, hc, 690, bright);
  }
  function darkWorld(t, lod) {
    phoneCorridor(t, lod);
    crowd(t, lod >= 2 ? 2 : 0, 1.5, null);
  }
  function world(type, t, bar, lod, depth) {
    if (type === 0) sBright(t, bar, lod); else darkWorld(t, lod);
    holdPhoneBack(type === 0, lod);
    g.save(); rrect(PH.x, PH.y, PH.w, PH.h, PH.r); g.clip();
    if (depth < 2) {
      g.translate(PH.x + PH.w / 2, PH.y + PH.h / 2);
      var s0 = Math.max(PH.w / (R - L), PH.h / (B - T));
      g.scale(s0, s0); g.translate(-(L + R) / 2, -(T + B) / 2);
      world(1 - type, t, bar, 2, depth + 1);
    } else {
      g.fillStyle = type === 0 ? '#111114' : '#f6dc9a'; g.fillRect(PH.x, PH.y, PH.w, PH.h);
    }
    g.restore();
    // 画面のガラスの映り込み
    var gl2 = g.createLinearGradient(PH.x, PH.y, PH.x + PH.w, PH.y + PH.h);
    gl2.addColorStop(0, 'rgba(255,255,255,0.10)'); gl2.addColorStop(0.5, 'rgba(255,255,255,0)'); gl2.addColorStop(1, 'rgba(255,255,255,0.05)');
    g.fillStyle = gl2; rrect(PH.x, PH.y, PH.w, PH.h, PH.r); g.fill();
    holdPhoneFront(type === 0, lod);
  }
  var nestState = { warm: 1, rain: 0 };
  function sNest(t, bar) {
    var u = Math.pow(clamp((bar - 62) / 8, 0, 1), 1.35) * 3.4;
    var Lv = Math.floor(u), f = u - Lv;
    var inner = Lv % 2 === 0 ? 0 : 1, outer = 1 - inner; // 0=明るい 1=暗い
    var vcx = (L + R) / 2, vcy = (T + B) / 2;
    var scx = PH.x + PH.w / 2, scy = PH.y + PH.h / 2;
    var s0 = 1 / Math.max(PH.w / (R - L), PH.h / (B - T));
    var sOut = Math.pow(s0, 1 - f);
    var ax = lerp(vcx, scx, f), ay = lerp(vcy, scy, f);
    g.save();
    g.translate(ax, ay); g.scale(sOut, sOut); g.translate(-scx, -scy);
    world(outer, t, bar, sOut > 2.5 ? 2 : 1, 0);
    g.restore();
    var wInner = 1 - sm(f * 1.2);
    var warm = inner === 0 ? wInner : 1 - wInner;
    nestState.warm = warm; nestState.rain = (1 - warm) * 0.8;
  }

  // 終わり：黒地に、ことばだけ。「ぼく」と打ちかけて、「きみ」に直す
  var END1 = 'あしたの　きみは　もう　できてるよ';
  // 英語のページで字幕に出す英訳（小節, 長さ, 文）。「ぬいで」は「脱皮」の脱ぐ
  var END_EN = [[70, 0.95, "Tomorrow's you is already made"], [70.95, 3.05, "Tomorrow's you is already made. Take off the you of now, and leave it there"]];
  var END2 = [['t', 'いまの　ぼく', 0.12], ['p', 0.55], ['b', 2, 0.09], ['t', 'きみは　そこで　ぬいでいって', 0.12]];
  function typed(lt, seq) {
    var out = '', c = 0, i, j;
    for (i = 0; i < seq.length; i++) {
      var op = seq[i];
      if (op[0] === 't') { for (j = 0; j < op[1].length; j++) { if (lt < c + op[2]) return out; c += op[2]; out += op[1].charAt(j); } }
      else if (op[0] === 'p') { if (lt < c + op[1]) return out; c += op[1]; }
      else { for (j = 0; j < op[1]; j++) { if (lt < c + op[2]) return out; c += op[2]; out = out.slice(0, -1); } }
    }
    return out;
  }
  function sEnd(t, bar, loops) {
    fillView('#020202');
    var lt = t - 70 * BAR;
    var n1 = Math.floor(clamp(lt / 0.1, 0, END1.length));
    var s2 = typed(lt - BAR * 0.95, END2), FIN2 = 'いまの　きみは　そこで　ぬいでいって';
    var done2 = s2 === FIN2;
    var melt = clamp((lt - BAR * 2.55) / (BAR * 1.2), 0, 1);
    g.save(); g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '600 34px "Hiragino Mincho ProN","Yu Mincho","YuMincho","Noto Serif JP",serif';
    var narrow = g.measureText(FIN2).width > (R - L) * 0.9;
    // 狭い画面では、それぞれ2行に折る
    var br1 = narrow ? 8 : 99, br2 = narrow ? 7 : 99;
    var rows1 = narrow ? [END1.slice(0, br1), END1.slice(br1 + 1)] : [END1];
    var rows2 = narrow ? [s2.slice(0, br2), s2.slice(br2 + 1)] : [s2];
    var fw = 0, i;
    for (i = 0; i < rows1.length; i++) fw = Math.max(fw, g.measureText(rows1[i]).width);
    fw = Math.max(fw, g.measureText(narrow ? 'そこで　ぬいでいって' : FIN2).width);
    var fit = Math.min(1, (R - L) * 0.9 / fw), lh = 50;
    var total = (rows1.length + rows2.length) * lh + 26;
    var cy = (T + B) / 2 - 30;
    g.translate(0, cy); g.scale(fit, fit);
    var y0 = -total / 2 + lh / 2;
    var fade = 1 - clamp((lt - BAR * 3.55) / (BAR * 0.45), 0, 1);
    g.globalAlpha = fade;
    // 1行目：1文字ずつ、下へ溶けて垂れる
    var ci = 0;
    for (var r = 0; r < rows1.length; r++) {
      var row = rows1[r], x = -g.measureText(row).width / 2, yr = y0 + r * lh;
      for (var j = 0; j < row.length; j++, ci++) {
        var idx = ci + (r > 0 ? 1 : 0);
        var ch = row.charAt(j), cw = g.measureText(ch).width;
        if (idx < n1) {
          var m = melt * (0.4 + 0.9 * h2(idx, 7));
          g.save(); g.translate(x + cw / 2, yr + m * 22);
          g.scale(1 - m * 0.18, 1 + m * 1.3);
          g.fillStyle = 'rgba(236,234,226,0.94)'; g.fillText(ch, (h2(BF, idx) - 0.5) * 0.8, 0);
          g.restore();
          if (m > 0.05 && ch !== '　') {
            var dx = x + cw * (0.3 + 0.4 * h2(idx, 8)), dl = yr + 16 + m * (50 + 130 * h2(idx, 9));
            g.strokeStyle = 'rgba(236,234,226,0.7)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(dx, yr + 12 + m * 30); g.lineTo(dx, dl); g.stroke();
            g.fillStyle = 'rgba(236,234,226,0.8)'; g.beginPath(); g.arc(dx, dl, 2.2, 0, TAU); g.fill();
          }
        }
        x += cw;
      }
    }
    // 2行目：はっきりと、溶けずに残る
    g.fillStyle = 'rgba(248,246,238,0.98)';
    var cur = (Math.floor(lt * 2.5) % 2 === 0 && !done2) ? '｜' : '';
    var yb = y0 + rows1.length * lh + 26;
    for (r = 0; r < rows2.length; r++) {
      var txt = rows2[r] + (r === rows2.length - 1 || rows2[r + 1] === '' ? cur : '');
      if (r > 0 && rows2[r] === '' ) continue;
      if (r === 0 && rows2.length > 1 && rows2[1] !== '') txt = rows2[0];
      g.fillText(txt, (h2(BF, 2 + r) - 0.5) * 0.8, yb + r * lh);
    }
    g.restore();
    if (lt > BAR * 2.9) {
      g.save(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.globalAlpha = fade;
      g.font = '500 15px monospace'; g.fillStyle = 'rgba(200,200,196,0.75)';
      g.fillText((loops + 1) + ' / ∞', 0, cy + (total / 2 + 60) * fit);
      g.restore();
    }
  }

  // ---------- render one frame ----------
  var uni = { warm: 0, rain: 0.6, glitch: 0, rew: 0 };
  function render(t, loops) {
    var bar = t / BAR, sec = secAt(bar)[0];
    BF = Math.floor(t * 12);
    TT = t; TEAR = sec === 'bright' ? sm((bar - 57) / 3) : sec === 'nest' ? 1 : 0;
    g.setTransform(1, 0, 0, 1, 0, 0);
    fillAll('#000');
    g.setTransform(K, 0, 0, K, CX, CY);
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    var warm = 0, rain = 0.55, glitch = 0;
    if (sec === 'intro') { sIntro(t, bar); rain = 0.85; }
    else if (sec === 'commute') { sCommute(t, bar); rain = 0.6; }
    else if (sec === 'feed') { sFeed(t, bar); rain = 0.18; }
    else if (sec === 'learn') {
      sLearn(t, bar); rain = 0.35;
      var bb = (t / BEAT) % 8; glitch = (bb > 7.75 ? 0.6 : 0) + (bar > 44 ? 0.25 * h2(Math.floor(t * 8), 3) : 0);
    } else if (sec === 'bright') {
      if (bar < 50) {
        // 石板の光から、明るい世界が広がる
        sLearn(t, bar);
        var rad = sm((bar - 48) / 2) * Math.hypot(R - L, B - T) * 1.1;
        g.save(); g.beginPath();
        var cx0 = 130, cy0 = -60;
        for (var i = 0; i <= 40; i++) { var a = i / 40 * TAU, rr = rad * (0.9 + 0.1 * h2(i, BF)); if (i === 0) g.moveTo(cx0 + Math.cos(a) * rr, cy0 + Math.sin(a) * rr); else g.lineTo(cx0 + Math.cos(a) * rr, cy0 + Math.sin(a) * rr); }
        g.closePath(); g.clip(); sBright(t, bar, 0); g.restore();
        warm = sm((bar - 48) / 2); rain = 0.35 * (1 - warm);
      } else { sBright(t, bar, 0); warm = 1; rain = 0; }
    } else if (sec === 'nest') { sNest(t, bar); warm = nestState.warm; rain = nestState.rain; }
    else { sEnd(t, bar, loops); rain = 0.5; }
    uni.warm = warm; uni.rain = rain; uni.glitch = reduce ? glitch * 0.3 : glitch;
    // 光の粒・ぼかし・元の絵の混ぜ方（暗い世界は粒が主役、明るい世界は色の面を残す、最後の文字ははっきり）
    MIX.s = lerp(0.16, 0.4, warm); MIX.b = lerp(0.34, 0.5, warm); MIX.p = lerp(0.95, 0.26, warm); MIX.gain = 0.78;
    if (sec === 'end') { MIX.s = 0.8; MIX.b = 0.14; MIX.p = 0.6; }
  }

  // 2回描く：1回目は全部（人と手は線の絵のまま見せる）、2回目は背景だけ（光の粒のもと）
  function renderAll(t, loops) {
    g = gA; NOFIG = false; render(t, loops);
    if (gl && pprog) { g = gB; NOFIG = true; render(t, loops); g = gA; NOFIG = false; }
  }

  // ---------- WebGL：光の粒で描き直す仕上げ ----------
  // 絵（art）をそのまま見せず、無数の細かな光の粒に置き換えて描く。
  // 粒は明るいところ・輪郭に集まり、ゆっくり流れながら瞬く。下には、ぼかした絵をうすく敷く。
  var prog = null, pprog = null, tex = null, stex = null, btex = null, ptex = null, fbo = null, qbuf = null, pbuf = null, U = {}, PU = {};
  var small = document.createElement('canvas'), sg = small.getContext('2d');
  var NP = 0, pq = 1, fbW = 0, fbH = 0;
  var MIX = { s: 0.12, b: 0.32, p: 1, gain: 1 };
  function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { throw new Error(gl.getShaderInfoLog(s)); } return s; }
  function mkProg(vs, fs) { var p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('link'); return p; }
  function mkTex() {
    var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }
  function initGL() {
    if (!gl) return false;
    var vs = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
    var fs = [
      'precision mediump float;',
      'uniform sampler2D T,S,P,G;uniform vec2 R;uniform float t,warm,rain,glitch,rew,fr,mo,kS,kB,kP,usePart;varying vec2 v;',
      'float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}',
      'float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}',
      'vec3 soft(vec2 uv){vec2 q=1./R*9.;return (texture2D(S,uv).rgb*2.+texture2D(S,uv+vec2(q.x,0.)).rgb+texture2D(S,uv-vec2(q.x,0.)).rgb+texture2D(S,uv+vec2(0.,q.y)).rgb+texture2D(S,uv-vec2(0.,q.y)).rgb)/6.;}',
      'void main(){',
      ' vec2 uv=v;vec2 c=uv-.5;float r2=dot(c,c);',
      ' uv=.5+c*(1.+.03*r2);',
      ' uv.x+=sin(uv.y*34.+t*2.4)*.0017*warm*mo;uv.y+=sin(uv.x*21.-t*1.7)*.0011*warm*mo;',
      ' uv+=vec2(h(vec2(fr,1.))-.5,h(vec2(fr,2.))-.5)*.0008*mo;',
      ' float band=step(.9,fract(uv.y*2.5-t*1.9))*rew;',
      ' uv.x+=(n(vec2(uv.y*50.,t*24.))-.5)*.035*rew+band*.025;',
      ' float gs=step(1.-glitch*.3,h(vec2(floor(uv.y*22.),floor(t*9.))));',
      ' uv.x+=gs*(h(vec2(floor(uv.y*22.),floor(t*9.)+3.))-.5)*.07;',
      ' vec2 d=c*(.0018+.006*glitch+.004*rew)*2.;',
      ' vec3 sharp=vec3(texture2D(T,uv+d).r,texture2D(T,uv).g,texture2D(T,uv-d).b);',
      // 人と手：と同じ仕上げ（線の絵をそのまま、明るいところだけにじませ、紙の目をのせる）
      ' vec3 fig=sharp;{vec3 b=vec3(0.);vec2 px=1./R;',
      '  for(int i=0;i<8;i++){float a=float(i)*.785+.3;vec2 o=vec2(cos(a),sin(a))*px*7.;b+=max(texture2D(T,uv+o).rgb-.78,0.)+max(texture2D(T,uv+o*2.6).rgb-.78,0.);}',
      '  fig+=b*(.075+warm*.05);',
      '  float tooth=n(gl_FragCoord.xy*.6)*.55+n(gl_FragCoord.xy*.11+7.)*.45;',
      '  float lum=dot(fig,vec3(.299,.587,.114));',
      '  fig*=mix(1.,.7+.55*tooth,(1.-warm*.75)*smoothstep(.12,.9,lum)*.55);}',
      ' vec3 col;',
      ' if(usePart>.5){',
      // 背景：光の粒（人と手を抜いた絵から作る）
      '  vec3 sb=vec3(texture2D(G,uv+d).r,texture2D(G,uv).g,texture2D(G,uv-d).b);',
      '  vec3 bl=soft(uv);',
      '  vec3 pt=vec3(texture2D(P,uv+d*1.6).r,texture2D(P,uv).g,texture2D(P,uv-d*1.6).b);',
      '  col=sb*kS+bl*kB+pt*kP;',
      '  vec3 b=vec3(0.);vec2 px=1./R;',
      '  for(int i=0;i<8;i++){float a=float(i)*.785+.3;vec2 o=vec2(cos(a),sin(a))*px*9.;b+=texture2D(P,uv+o).rgb*.5+max(texture2D(S,uv+o*3.).rgb-.5,0.)+texture2D(P,uv+o*2.7).rgb*.35;}',
      '  col+=b*(.06+warm*.03);',
      '  float asp=R.x/R.y;vec3 orb=vec3(0.);',
      '  for(int k=0;k<6;k++){float fk=float(k);vec2 oc=vec2(fract(.17+fk*.37+t*.004*(1.+fk*.3)),fract(.11+fk*.61+t*(.006+fk*.0015)));',
      '   float rr=.05+.05*fract(fk*.73);vec2 dd=(v-oc)*vec2(asp,1.);orb+=exp(-dot(dd,dd)/(rr*rr))*(.5+.5*sin(t*.4+fk*2.));}',
      '  col+=orb*vec3(.05,.08,.11)*(1.-warm)*mo;',
      '  col+=vec3(.008,.02,.034)*(1.-warm)*(.4+.6*v.y);',
      // 人と手のあるところ（全部の絵と背景だけの絵が違うところ）は、線の絵を見せる
      '  vec2 q1=1./R;float df=0.;',
      '  for(int i=0;i<5;i++){float fi=float(i);vec2 o=fi<.5?vec2(0.):vec2(cos(fi*1.5708),sin(fi*1.5708))*q1*1.2;',
      '   vec3 e=abs(texture2D(T,uv+o).rgb-texture2D(G,uv+o).rgb);df=max(df,max(e.r,max(e.g,e.b)));}',
      '  col=mix(col,fig,smoothstep(.012,.06,df));',
      ' } else { col=fig; }',
      ' if(rain>0.){float rr=0.;for(int k=0;k<3;k++){float fl=float(k);',
      '  vec2 q=vec2(uv.x*R.x/R.y,uv.y)*vec2(70.+fl*55.,2.2+fl*1.4);q.x+=q.y*.1;q.y+=t*(7.+fl*4.);',
      '  vec2 id=floor(q);vec2 fq=fract(q);float hh=.2+.6*h(id+fl*17.);',
      '  rr+=smoothstep(.05,0.,abs(fq.x-hh))*smoothstep(0.,.25,fq.y)*smoothstep(1.,.55,fq.y)*step(.74,h(id.yx+3.+fl))*(.34-fl*.09)*(.55+.45*h(id+9.));}',
      '  col+=rr*rain*vec3(.82,.9,1.);}',
      ' float m=dot(col,vec3(.299,.587,.114));',
      ' vec3 cold=mix(vec3(m),col,.85)*vec3(.92,.98,1.08);',
      ' vec3 wc=col*vec3(1.05,1.,.9)+vec3(.035,.02,0.)*(1.-m);',
      ' col=mix(cold,wc,warm);',
      ' col+=vec3(.006,.012,.022)*(1.-warm)*(1.-smoothstep(0.,.5,length(c-vec2(0.,.25))));',
      ' col*=1.-r2*(1.05-warm*.5);',
      ' col+=(h(gl_FragCoord.xy+fr*13.17)-.5)*(.06-warm*.025);',
      ' if(uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.)col=vec3(0.);',
      ' gl_FragColor=vec4(clamp(col,0.,1.),1.);}'
    ].join('\n');
    try { prog = mkProg(vs, fs); } catch (e) { gl = null; return false; }
    view.addEventListener('webglcontextlost', function (e) { // 途中で絵が出せなくなったら、止めて知らせる
      e.preventDefault(); pause();
      var p = document.createElement('p'); p.setAttribute('role', 'status'); p.className = 'gl-lost';
      p.textContent = TX('映像が途中で止まりました。再読み込みで、もう一度試せます。', 'The video stopped. Reload the page to try again.');
      document.body.appendChild(p);
    });
    qbuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, qbuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    tex = mkTex(); stex = mkTex(); btex = mkTex();
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    ['T', 'S', 'P', 'G', 'R', 't', 'warm', 'rain', 'glitch', 'rew', 'fr', 'mo', 'kS', 'kB', 'kP', 'usePart'].forEach(function (k) { U[k] = gl.getUniformLocation(prog, k); });
    // 光の粒（頂点で絵を読むので、それができない端末では粒なしの仕上げに戻す）
    try {
      if ((gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS) || 0) < 1) throw new Error('no vtf');
      var pvs = [
        'precision highp float;',
        'attribute vec4 a;uniform sampler2D T;uniform vec2 R;uniform float t,px,gain,warm,mo;varying vec4 vc;',
        'float lm(vec3 c){return max(max(c.r,c.g),c.b)*.6+dot(c,vec3(.299,.587,.114))*.4;}',
        'void main(){',
        ' float big=step(.988,a.w);',
        ' vec2 vel=(a.zw-.5)*vec2(.010,.006)+vec2(0.,.0016)+big*vec2(.004,.003);',
        ' float tt=t*mo;',
        ' vec2 uv=fract(a.xy+vel*tt+vec2(sin(tt*.37+a.w*31.),cos(tt*.29+a.z*27.))*.0022);',
        ' vec2 p=1./R;float ang=a.z*6.2832,rad=1.+3.*fract(a.w*7.31);',
        ' vec2 best=uv;float lb=-1.,lmin=9.;',
        ' for(int i=0;i<4;i++){float fi=float(i);vec2 q=uv+(fi<.5?vec2(0.):vec2(cos(ang+fi*2.1),sin(ang+fi*2.1))*rad*p);',
        '  float l=lm(texture2D(T,q).rgb);if(l>lb){lb=l;best=q;}lmin=min(lmin,l);}',
        ' vec3 c=texture2D(T,best).rgb;float l=lm(c);float edge=clamp(lb-lmin,0.,1.);',
        ' float tw=.62+.38*sin(tt*(1.3+a.w*3.7)+a.z*41.);',
        ' float al=smoothstep(.02,.5,l)*tw*(1.+edge*1.1);',
        ' float sz=px*(.7+1.2*a.z*a.z)*(.7+.5*l);',
        ' if(big>.5){sz*=4.5+7.*a.z;al*=.09+.05*l;}',
        ' vec3 tint=mix(vec3(l)*vec3(.86,.96,1.12),c,.55+.45*warm);',
        ' vc=vec4(tint*gain*(1.+.25*edge),al);',
        ' gl_PointSize=sz;',
        ' gl_Position=al<.012?vec4(2.,2.,2.,1.):vec4(best*2.-1.,0.,1.);',
        '}'
      ].join('\n');
      var pfs = 'precision mediump float;varying vec4 vc;void main(){vec2 q=gl_PointCoord-.5;float d=dot(q,q)*4.;if(d>1.)discard;float k=exp(-d*2.6)-.074;gl_FragColor=vec4(vc.rgb*vc.a*k,1.);}';
      pprog = mkProg(pvs, pfs);
      ['T', 'R', 't', 'px', 'gain', 'warm', 'mo'].forEach(function (k) { PU[k] = gl.getUniformLocation(pprog, k); });
      var small1 = Math.min(window.innerWidth, window.innerHeight) < 700;
      NP = small1 ? 150000 : 240000;
      var seedA = new Float32Array(NP * 4), s = 20261216;
      for (var i = 0; i < NP * 4; i++) { s = (s * 1664525 + 1013904223) >>> 0; seedA[i] = s / 4294967296; }
      pbuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, pbuf); gl.bufferData(gl.ARRAY_BUFFER, seedA, gl.STATIC_DRAW);
      ptex = mkTex(); fbo = gl.createFramebuffer();
      sizeFBO();
    } catch (e2) { pprog = null; }
    return true;
  }
  function sizeFBO() {
    if (!pprog || !gl) return;
    if (fbW === W && fbH === H) return;
    fbW = W; fbH = H;
    gl.bindTexture(gl.TEXTURE_2D, ptex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, ptex, 0);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) pprog = null;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  function present(t) {
    if (gl && prog) {
      var mo = reduce ? 0 : 1;
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, art);
      var usePart = pprog ? 1 : 0;
      if (usePart) {
        sizeFBO();
        gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, btex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, bgc);
        var sw = Math.max(2, Math.round(W / 6)), shh = Math.max(2, Math.round(H / 6));
        if (small.width !== sw || small.height !== shh) { small.width = sw; small.height = shh; }
        sg.imageSmoothingEnabled = true; sg.imageSmoothingQuality = 'high'; sg.drawImage(bgc, 0, 0, sw, shh);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, stex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, small);
        // 粒を描く
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, W, H);
        gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
        gl.useProgram(pprog);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, btex);
        gl.uniform1i(PU.T, 0); gl.uniform2f(PU.R, W, H); gl.uniform1f(PU.t, t % 1000);
        gl.uniform1f(PU.px, Math.max(1, Math.sqrt(W * H / 1.0e6) * 1.35)); gl.uniform1f(PU.gain, MIX.gain); gl.uniform1f(PU.warm, uni.warm); gl.uniform1f(PU.mo, mo);
        gl.bindBuffer(gl.ARRAY_BUFFER, pbuf);
        var la = gl.getAttribLocation(pprog, 'a'); gl.enableVertexAttribArray(la); gl.vertexAttribPointer(la, 4, gl.FLOAT, false, 0, 0);
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
        gl.drawArrays(gl.POINTS, 0, Math.floor(NP * pq));
        gl.disable(gl.BLEND); gl.disableVertexAttribArray(la);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      }
      gl.viewport(0, 0, W, H);
      gl.useProgram(prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, qbuf);
      var loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(U.T, 0);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, stex); gl.uniform1i(U.S, 1);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, usePart ? ptex : tex); gl.uniform1i(U.P, 2);
      gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, usePart ? btex : tex); gl.uniform1i(U.G, 3);
      gl.uniform2f(U.R, W, H); gl.uniform1f(U.t, t % 1000);
      gl.uniform1f(U.warm, uni.warm); gl.uniform1f(U.rain, uni.rain); gl.uniform1f(U.glitch, uni.glitch); gl.uniform1f(U.rew, uni.rew);
      gl.uniform1f(U.fr, Math.floor(t * 12) % 997); gl.uniform1f(U.mo, mo);
      gl.uniform1f(U.kS, MIX.s); gl.uniform1f(U.kB, MIX.b); gl.uniform1f(U.kP, MIX.p); gl.uniform1f(U.usePart, usePart);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.activeTexture(gl.TEXTURE0);
    } else if (g2) {
      g2.drawImage(art, 0, 0);
      if (uni.warm < 0.5) { g2.fillStyle = 'rgba(0,0,0,0.08)'; g2.fillRect(0, 0, W, H); }
    }
  }
  // ============================================================
  //  音（すべて合成。外部の音ファイルは使わない）
  // ============================================================
  var AC = null, quiet = null, master = null, mfilt = null, verb = null, noiseBuf = null, rainG = null, sndOn = true;
  function mtof(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  function initAudio() {
    var Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return false;
    try { AC = new Ctx(); } catch (e) { AC = null; return false; }
    master = AC.createGain(); master.gain.value = 0;
    mfilt = AC.createBiquadFilter(); mfilt.type = 'lowpass'; mfilt.frequency.value = 18000; mfilt.Q.value = 0.4;
    var comp = AC.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4; comp.attack.value = 0.005; comp.release.value = 0.2;
    master.connect(mfilt); mfilt.connect(comp); quiet = window.TomoshibiSound.exit(AC, { isOn: function () { return playing; } }); comp.connect(quiet.node);
    var len = AC.sampleRate * 2, i;
    noiseBuf = AC.createBuffer(1, len, AC.sampleRate);
    var nd = noiseBuf.getChannelData(0); for (i = 0; i < len; i++) nd[i] = Math.random() * 2 - 1;
    var ir = AC.createBuffer(2, AC.sampleRate * 3, AC.sampleRate);
    for (var ch = 0; ch < 2; ch++) { var d = ir.getChannelData(ch); for (i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2.6); }
    verb = AC.createConvolver(); verb.buffer = ir; var vg = AC.createGain(); vg.gain.value = 0.32; verb.connect(vg); vg.connect(master);
    var rs = AC.createBufferSource(); rs.buffer = noiseBuf; rs.loop = true;
    var hp = AC.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 700;
    var lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3800;
    rainG = AC.createGain(); rainG.gain.value = 0.0;
    rs.connect(hp); hp.connect(lp); lp.connect(rainG); rainG.connect(master); rs.start();
    return true;
  }
  function env(gn, t, a, peak, d) { gn.gain.setValueAtTime(0.0001, t); gn.gain.linearRampToValueAtTime(peak, t + a); gn.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
  function kick(t, v) { var o = AC.createOscillator(), gn = AC.createGain(); o.frequency.setValueAtTime(155, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.13); env(gn, t, 0.002, 0.95 * v, 0.36); o.connect(gn); gn.connect(master); o.start(t); o.stop(t + 0.42); }
  function nz(t, type, f, q, peak, dec, wet) {
    var s = AC.createBufferSource(); s.buffer = noiseBuf; var fl = AC.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
    var gn = AC.createGain(); env(gn, t, 0.001, peak, dec); s.connect(fl); fl.connect(gn); gn.connect(master); if (wet) gn.connect(verb);
    s.start(t, Math.random() * 1.5); s.stop(t + dec + 0.05);
  }
  function clap(t, v) { nz(t - 0.012, 'bandpass', 1300, 1.1, 0.25 * v, 0.03); nz(t, 'bandpass', 1500, 1.0, 0.45 * v, 0.17, true); }
  function hat(t, v, open) { nz(t, 'highpass', 7800, 0.7, 0.13 * v, open ? 0.22 : 0.035); }
  function bite(t) { nz(t, 'lowpass', 500, 1, 0.5, 0.07); nz(t + 0.01, 'bandpass', 3000, 3, 0.18, 0.025); }
  function bass(t, m, dur, v, det) {
    var o = AC.createOscillator(), o2 = AC.createOscillator(), f = AC.createBiquadFilter(), gn = AC.createGain();
    o.type = 'sawtooth'; o2.type = 'square'; o.frequency.value = mtof(m) * det; o2.frequency.value = mtof(m - 12) * det;
    f.type = 'lowpass'; f.Q.value = 6; f.frequency.setValueAtTime(1300, t); f.frequency.exponentialRampToValueAtTime(170, t + dur * 0.9);
    env(gn, t, 0.005, 0.2 * v, dur); o.connect(f); o2.connect(f); f.connect(gn); gn.connect(master);
    o.start(t); o2.start(t); o.stop(t + dur + 0.05); o2.stop(t + dur + 0.05);
  }
  function pad(t, ms, dur, v, det) {
    var f = AC.createBiquadFilter(), gn = AC.createGain(); f.type = 'lowpass'; f.frequency.value = 1500; f.Q.value = 0.7;
    gn.gain.setValueAtTime(0.0001, t); gn.gain.linearRampToValueAtTime(0.05 * v, t + 0.35); gn.gain.setValueAtTime(0.05 * v, t + dur - 0.25); gn.gain.linearRampToValueAtTime(0.0001, t + dur + 0.4);
    f.connect(gn); gn.connect(master); gn.connect(verb);
    for (var i = 0; i < ms.length; i++) for (var dd = -1; dd <= 1; dd += 2) {
      var o = AC.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(ms[i]) * det; o.detune.value = dd * 8; o.connect(f); o.start(t); o.stop(t + dur + 0.5);
    }
  }
  function box(t, m, v, det, cents) {
    var o = AC.createOscillator(), o2 = AC.createOscillator(), gn = AC.createGain(), g2n = AC.createGain();
    o.type = 'triangle'; o.frequency.value = mtof(m) * det; o.detune.value = cents || 0;
    o2.type = 'sine'; o2.frequency.value = mtof(m) * det * 4.02; o2.detune.value = cents || 0;
    env(gn, t, 0.004, 0.17 * v, 0.75); env(g2n, t, 0.002, 0.05 * v, 0.25);
    o.connect(gn); o2.connect(g2n); gn.connect(master); g2n.connect(master); gn.connect(verb);
    o.start(t); o2.start(t); o.stop(t + 0.85); o2.stop(t + 0.3);
  }
  function voice(t, m, dur, v, det) {
    var o = AC.createOscillator(), lfo = AC.createOscillator(), lg = AC.createGain();
    o.type = 'sawtooth'; o.frequency.value = mtof(m) * det; lfo.frequency.value = 5.3; lg.gain.value = 9; lfo.connect(lg); lg.connect(o.detune);
    var f1 = AC.createBiquadFilter(), f2 = AC.createBiquadFilter(); f1.type = f2.type = 'bandpass'; f1.frequency.value = 760; f2.frequency.value = 1180; f1.Q.value = f2.Q.value = 9;
    var gn = AC.createGain(); gn.gain.setValueAtTime(0.0001, t); gn.gain.linearRampToValueAtTime(0.22 * v, t + 0.18); gn.gain.setValueAtTime(0.22 * v, t + dur - 0.1); gn.gain.linearRampToValueAtTime(0.0001, t + dur + 0.3);
    o.connect(f1); o.connect(f2); f1.connect(gn); f2.connect(gn); gn.connect(verb); gn.connect(master);
    o.start(t); lfo.start(t); o.stop(t + dur + 0.4); lfo.stop(t + dur + 0.4);
  }
  function blip(t, m) { var o = AC.createOscillator(), gn = AC.createGain(); o.type = 'square'; o.frequency.value = mtof(m); env(gn, t, 0.001, 0.035, 0.06); o.connect(gn); gn.connect(master); o.start(t); o.stop(t + 0.1); }
  function riser(t, dur) {
    var s = AC.createBufferSource(); s.buffer = noiseBuf; s.loop = true; var f = AC.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 3;
    f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(7000, t + dur);
    var gn = AC.createGain(); gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(0.18, t + dur); gn.gain.linearRampToValueAtTime(0.0001, t + dur + 0.05);
    s.connect(f); f.connect(gn); gn.connect(master); gn.connect(verb); s.start(t); s.stop(t + dur + 0.1);
  }
  function crash(t) { nz(t, 'highpass', 4000, 0.5, 0.2, 1.8, true); }
  function creak() { if (!AC || !sndOn || !playing) return; /* 一時停止中にためた音が、再開したときに一度に鳴らないように */ var t = AC.currentTime + 0.01; var s = AC.createBufferSource(); s.buffer = noiseBuf; var f = AC.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 14; f.frequency.setValueAtTime(240, t); f.frequency.linearRampToValueAtTime(620, t + 0.35); var gn = AC.createGain(); env(gn, t, 0.02, 0.5, 0.38); s.connect(f); f.connect(gn); gn.connect(master); s.start(t); s.stop(t + 0.45); }

  var MINOR = [[38, [62, 65, 69]], [34, [58, 62, 65]], [41, [60, 65, 69]], [36, [60, 64, 67]]];
  var LEARN = [[38, [62, 65, 69]], [36, [60, 65, 69]], [34, [58, 62, 65]], [33, [61, 64, 69]]];
  var MAJOR = [[38, [62, 66, 69]], [33, [61, 64, 69]], [35, [59, 62, 66]], [31, [59, 62, 67]]];
  var HA = [[0, 74, 2], [2, 77, 2], [4, 76, 2], [6, 74, 2], [8, 69, 4], [12, 72, 2], [14, 74, 2]];
  var HB = [[0, 70, 2], [2, 69, 2], [4, 67, 2], [6, 69, 6], [12, 65, 2], [14, 64, 2]];
  function toMajor(m) { var pc = ((m % 12) + 12) % 12; return (pc === 5 || pc === 0 || pc === 10) ? m + 1 : m; }

  function schedStep(step, when) {
    var BAR = BAR0 / rate, STEP = STEP0 / rate; // 倍速のときは音の長さも短く
    var s = ((step % TSTEPS) + TSTEPS) % TSTEPS, bar = Math.floor(s / 16), st = s % 16;
    var sec = secAt(bar)[0];
    var det = 1;
    if (sec === 'nest' && bar >= 66) det = Math.pow(2, -((bar - 66) * 16 + st) / 64 * 1.6 / 12);
    var prog = sec === 'learn' ? LEARN : (sec === 'bright' || sec === 'nest') ? MAJOR : MINOR;
    var ch = prog[bar % 4];
    if (sec === 'intro') ch = MINOR[Math.floor(bar / 2) % 2 === 0 ? 0 : 1];
    var hook = (bar % 2 === 0) ? HA : HB;
    var major = prog === MAJOR;
    var on16 = function (arr, fn) { for (var k = 0; k < arr.length; k++) if (arr[k][0] === st) fn(arr[k]); };
    if (st === 0) {
      // 区間ごとの雨音と、全体のこもり具合
      var rg = { intro: 0.12, commute: 0.08, feed: 0.03, learn: 0.06, bright: 0, nest: 0.03, end: 0.1 }[sec];
      rainG.gain.setTargetAtTime(rg, when, 0.6);
      var mf = sec === 'nest' ? lerp(16000, 700, clamp((bar - 65) / 5, 0, 1)) : sec === 'end' ? 2600 : 18000;
      mfilt.frequency.setTargetAtTime(mf, when, 0.8);
    }
    if (sec === 'intro') {
      if (st === 0 && bar % 2 === 0) pad(when, ch[1], BAR * 2, 0.9, 1);
      if (bar >= 2) on16(hook, function (h) { box(when, h[1], 0.55, 1, (h2(bar, st) - 0.5) * 18); });
      if (bar >= 5 && (st === 0 || st === 3)) kick(when, 0.45);
      if (bar === 7 && st === 0) riser(when, BAR);
      return;
    }
    if (sec === 'end') {
      if (st === 0 && bar === 70) pad(when, MINOR[0][1], BAR * 3.5, 0.7, 0.995);
      if (st % 4 === 0 && bar < 73) { var hn = (bar % 2 === 0 ? HA : HB)[Math.min(st / 4 * 2, 6) | 0]; if (hn) box(when, hn[1] - 12, 0.7, 1, (h2(bar, st) - 0.5) * 40); }
      return;
    }
    var full = !(sec === 'learn' && bar >= 46) && !(sec === 'nest' && bar >= 69);
    // ドラム
    if (full) {
      if (sec === 'feed') { if (st === 0 || st === 10) kick(when, 1); if (st === 8) clap(when, 1); if (st === 6 || st === 14) bite(when); }
      else { if (st % 4 === 0) kick(when, 1); if (st === 4 || st === 12) clap(when, 1); }
      if (st % 2 === 1) hat(when, sec === 'bright' ? 1 : 0.7, false); else if (st % 4 === 2) hat(when, 0.9, st === 14 && bar % 2 === 1);
    }
    // ベース
    if (full && [0, 3, 6, 8, 10, 12, 14].indexOf(st) >= 0) {
      var bm = ch[0] + ((st === 6 || st === 14) ? 12 : 0);
      bass(when, bm, STEP * (st === 0 ? 2.6 : 1.6), sec === 'feed' ? 1.25 : 1, det);
    }
    if (st === 0) pad(when, ch[1], BAR, sec === 'bright' ? 1.1 : 0.85, det);
    // オルゴールの旋律（中毒性のある 2小節）
    if (bar >= 10 || sec !== 'commute') {
      on16(hook, function (h) {
        var m = major ? toMajor(h[1]) : h[1];
        var cents = sec === 'learn' ? (h2(bar, st) - 0.5) * lerp(10, 70, (bar - 36) / 12) : (sec === 'feed' ? (h2(bar, st) - 0.5) * 22 : 0);
        box(when, m + (sec === 'bright' ? 12 : 0), sec === 'bright' ? 0.75 : 0.9, det, cents);
        if (sec === 'learn' || sec === 'bright' || sec === 'nest') voice(when, m - 12, STEP * h[2] * 0.95, sec === 'learn' ? 0.6 : 0.8, det);
      });
    }
    if (sec === 'learn' && full && h2(s, 13) > 0.72) blip(when, 84 + Math.floor(h2(s, 14) * 24));
    if (sec === 'learn' && bar === 46 && st === 0) riser(when, BAR * 2);
    if (sec === 'bright' && bar === 48 && st === 0) crash(when);
    if (sec === 'bright' && st === 0) voice(when, ch[1][0], BAR * 0.95, 0.5, det);
  }

  // ============================================================
  //  時計・再生制御
  // ============================================================
  var playing = false, started = false, anchorSong = 0, anchorClock = 0, nextStep = 0, rewinding = false, loops = 0, lastPos = 0;
  function clock() { return AC ? AC.currentTime : performance.now() / 1000; }
  var rate = 1; // 倍速（ほかの展示と同じ：ふつう → ×1.25 → ×1.5 → ×2）
  function songPos() { return playing ? anchorSong + (clock() - anchorClock) * rate : anchorSong; }
  function reanchor(pos) { anchorSong = pos; anchorClock = clock(); nextStep = Math.ceil(pos / STEP - 1e-6); }
  function pump() {
    if (!AC || !playing || rewinding || !sndOn) { return; }
    var now = AC.currentTime, ahead = now + 0.16, guard = 0;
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
      master.gain.setTargetAtTime(on ? 0.85 : 0, AC.currentTime, 0.08);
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
    burger: document.getElementById('burger'), menu: document.getElementById('menu'), play: document.getElementById('bPlay'),
    snd: document.getElementById('bSnd'), cap: document.getElementById('bCap'), re: document.getElementById('bRe'),
    sub: document.getElementById('sub'), top: document.getElementById('top'), speed: document.getElementById('speed'), ctrl: document.getElementById('ctrl')
  };
  var capsOn = true, lastSub = '';
  function start(withSound) {
    if (started) return;
    started = true;
    ui.gate.hidden = true;
    document.body.classList.add('playing');
    if (withSound) { initAudio(); }
    setSound(!!withSound && !!AC);
    anchorSong = 0; play();
    poke();
  }
  ui.goS.addEventListener('click', function () { start(true); });
  ui.goM.addEventListener('click', function () { start(false); });
  // 注意文のどこに触れても「音なし」で入る（ボタンとリンクはそのまま）
  ui.gate.addEventListener('click', function (e) {
    var t = e.target;
    if (ui.gate.hidden || (t && t.closest && t.closest('a, button'))) return;
    e.stopPropagation(); start(false);
  });
  ui.burger.addEventListener('click', function (e) {
    e.stopPropagation();
    var open = ui.menu.classList.toggle('open');
    ui.burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    poke();
  });
  document.getElementById('menuClose').addEventListener('click', function (e) { e.stopPropagation(); ui.burger.click(); ui.burger.focus(); });
  ui.play.addEventListener('click', function (e) { e.stopPropagation(); if (playing) pause(); else play(); });
  ui.snd.addEventListener('click', function (e) { e.stopPropagation(); setSound(!sndOn); });
  ui.cap.addEventListener('click', function (e) { e.stopPropagation(); capsOn = !capsOn; ui.cap.textContent = capsOn ? TX('字幕：あり', 'Subtitles: on') : TX('字幕：なし', 'Subtitles: off'); ui.cap.setAttribute('aria-pressed', capsOn ? 'true' : 'false'); if (!capsOn) { ui.sub.textContent = ''; lastSub = ''; } });
  ui.re.addEventListener('click', function (e) { e.stopPropagation(); loops = 0; reanchor(0); if (!playing) anchorSong = 0; });
  if (ui.speed) ui.speed.addEventListener('click', function (e) {
    e.stopPropagation();
    var SP = [1, 1.25, 1.5, 2], p = songPos();
    rate = SP[(SP.indexOf(rate) + 1) % SP.length];
    if (playing) reanchor(p); else anchorSong = p;
    ui.speed.textContent = rate === 1 ? TX('速さ：ふつう', 'Speed: normal') : TX('速さ：×', 'Speed: ×') + rate;
    ui.speed.setAttribute('aria-pressed', String(rate !== 1));
    poke();
  });
  if (ui.ctrl) ui.ctrl.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
  ui.menu.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
  ui.top.addEventListener('pointerdown', function (e) { e.stopPropagation(); });

  // 操作がないと、上のメニューは薄くなる
  var idleTimer = 0;
  function poke() { document.body.classList.remove('idle'); clearTimeout(idleTimer); idleTimer = setTimeout(function () { if (!ui.menu.classList.contains('open')) document.body.classList.add('idle'); }, 3200); }
  window.addEventListener('pointermove', poke, { passive: true });

  // 画面を触る：短く触ると群衆がこちらを向く。長押しで巻き戻し
  var downAt = -1, holdTimer = 0;
  function toDesign(e) { var x = e.clientX * PXR, y = e.clientY * PXR; return [(x - CX) / K, (y - CY) / K]; }
  view.addEventListener('pointerdown', function (e) {
    if (!started) return;
    poke();
    if (ui.menu.classList.contains('open')) { ui.menu.classList.remove('open'); ui.burger.setAttribute('aria-expanded', 'false'); }
    downAt = performance.now();
    var d = toDesign(e);
    clearTimeout(holdTimer);
    holdTimer = setTimeout(function () { if (downAt > 0) { rewinding = true; if (AC && sndOn) master.gain.setTargetAtTime(0.12, AC.currentTime, 0.05); } }, 380);
    view.setPointerCapture && view.setPointerCapture(e.pointerId);
    view.dataset.tx = d[0]; view.dataset.ty = d[1];
  });
  function release() {
    clearTimeout(holdTimer);
    if (downAt < 0) return;
    var dur = performance.now() - downAt; downAt = -1;
    if (rewinding) {
      rewinding = false; reanchor(lastPos);
      if (AC && sndOn) master.gain.setTargetAtTime(0.85, AC.currentTime, 0.05);
    } else if (dur < 380) {
      tap.x = parseFloat(view.dataset.tx); tap.y = parseFloat(view.dataset.ty); tap.t0 = wallT; tap.until = wallT + 2.6;
      creak();
    }
  }
  view.addEventListener('pointerup', release);
  view.addEventListener('pointercancel', release);
  view.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  window.addEventListener('keydown', function (e) {
    if (!started) return;
    if (e.key === ' ' || e.code === 'Space') { e.preventDefault(); if (playing) pause(); else play(); }
    else if (e.key === 'm' || e.key === 'M') setSound(!sndOn);
    else if (e.key === 'c' || e.key === 'C') ui.cap.click();
    else if (e.key === 'Escape' && ui.menu.classList.contains('open')) ui.burger.click();
  });
  document.addEventListener('visibilitychange', function () { if (document.hidden && playing) pause(); });

  // ---------- main loop ----------
  var lastWall = performance.now(), slow = 0, fast = 0, pdt = 1 / 60;
  function frame(now) {
    var dt = Math.min(0.1, (now - lastWall) / 1000); lastWall = now; wallT += dt;
    var pos;
    if (rewinding && playing) { pos = Math.max(0, songPos() - dt * 3.2); reanchor(pos); uni.rew = Math.min(1, uni.rew + dt * 6); }
    else { uni.rew = Math.max(0, uni.rew - dt * 5); }
    pos = songPos();
    if (pos >= TOTAL) { loops++; pos -= TOTAL; reanchor(pos); }
    lastPos = pos;
    pump();
    var t0 = performance.now();
    renderAll(pos, loops);
    present(pos + wallT * 0.0);
    // 字幕
    var b = pos / BAR, txt = '';
    if (capsOn && started) for (var i = 0; i < LYR.length; i++) if (b >= LYR[i][0] && b < LYR[i][0] + LYR[i][1]) { txt = EN ? LYR[i][3] : LYR[i][2]; break; }
    // 英語のページだけ：終わりに画面へ描かれる日本語の言葉の英訳を、字幕の位置に出す
    if (EN && capsOn && started && !txt) for (var j = 0; j < END_EN.length; j++) if (b >= END_EN[j][0] && b < END_EN[j][0] + END_EN[j][1]) { txt = END_EN[j][2]; break; }
    if (txt !== lastSub) { ui.sub.textContent = txt; lastSub = txt; ui.sub.classList.toggle('on', !!txt); }
    // 重いときは解像度を落とす
    var cost = performance.now() - t0;
    if (cost > 38) { slow++; fast = 0; } else if (cost < 14) { fast++; slow = 0; }
    if (slow > 40 && qual > 0.45) { qual *= 0.8; slow = 0; resize(); }
    if (fast > 400 && qual < 1) { qual = Math.min(1, qual * 1.15); fast = 0; resize(); }
    // 粒の数：コマの間隔が長いときは減らし、余裕があれば戻す
    pdt = pdt * 0.95 + dt * 0.05; if (pdt > 0.036 && pq > 0.35) { pq *= 0.985; } else if (pdt < 0.02 && pq < 1) { pq = Math.min(1, pq * 1.004); }
    requestAnimationFrame(frame);
  }
  setInterval(pump, 40);
  window.addEventListener('resize', resize);
  resize();
  initGL();
  requestAnimationFrame(frame);
})();
