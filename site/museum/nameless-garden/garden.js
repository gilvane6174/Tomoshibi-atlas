// 吉岡美術館 静寂の棟 S-04 名前のない庭
// 夜の森の奥、洞のような窪地。名前のない花が、内側から光って咲いている。
// ・触れた所に芽が出て、光る花が咲く（釣り鐘・杯・星・穂・光の綿毛の5つの形。何が咲くかは咲いてのお楽しみ）
// ・咲いた花に触れると、光の胞子がふわりと舞い、落ちた所からまた芽が出ることがある
// ・ときどき、光の雨・くらげ・光の幕・魚の群れ・綿毛・大輪・光の輪・光の木のどれかが、ふいに訪れる（GIFT）
// ・ときどき、庭じゅうの花が、左から右へ、ひと息ずつ順に明るくなる。光る蛾が花をたずねてくる
// 2D の canvas だけで描く。外部の読み込み・保存・通信はない。HTML 文字列の差し込みは使わない。点滅はしない（明るさはゆっくり変わる）
// 奥の森の幹をやめ、洞の口の向こうに夜空（大きさも色も違う星が、数秒かけてまたたく）と遠い山並みを開いた。
//   奥から手前へ、光の粒が流れる川（粒子の川）を足した。粒は奥では細く、手前ほど大きく速く、ゆるやかに蛇行しながら流れる
// 夜空をやめて洞窟の中に（岩の天井と壁、鍾乳石、霧の広間）。星の代わりに、岩肌の結晶と鉱石がゆっくり光る（点滅しない）。
//   光る蛾を、前翅・後翅・尾・翅脈・目玉模様・透ける窓・鱗粉の光をもつ蝶に。花がひとりでに、前より頻繁に芽吹く（数の上限は守る）。
//   音楽はこのフォルダの bgm.js（preset garden を癒しに寄せた写し）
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
  const emit = (t, v) => { try { G.dispatchEvent(new CustomEvent('mu-garden', { detail: { t, v: v || 0 } })); } catch (e) { } };
  function rng(seed) { let s = (seed * 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  const hsl = (h, s, l, a) => `hsla(${h.toFixed(1)},${s}%,${l}%,${a.toFixed(3)})`;

  let W = 1, H = 1, dpr = 1, quality = 'auto', U = 100, HZ = 0;
  let T = 0, last = 0, paused = false, speed = 1, dirty = true;
  const FL = [], SPORE = [], FIRE = [], MOTES = [];
  let waveT = -99, waveNext = 30, autoNext = 4;

  // ---- 花の種類と色 ----
  const KINDS = ['bell', 'cup', 'star', 'spike', 'orb'];
  const HUES = [182, 196, 212, 268, 286, 318, 334, 48];
  // 奥行き z（0：奥の地平、1：手前）から、画面の位置と大きさ
  const zy = (z) => HZ + (H - HZ) * (0.04 + 0.96 * z);
  const zs = (z) => 0.28 + 0.92 * z;
  function newFlower(x, z, kind, grown) {
    const f = { x, z, kind: kind || pick(KINDS), hue: pick(HUES) + R(-6, 6), h: R(0.9, 1.35), ph: R(0, TAU), sp: R(0.7, 1.2), lean: R(-0.12, 0.12),
      g: grown ? 1 : 0, b: grown ? 1 : 0, t0: grown ? -R(10, 60) : T, boost: 0, fade: 1, dying: false, seed: Math.floor(R(1, 1e6)) };
    if (f.kind === 'orb') f.hue = pick([48, 182, 196, 286]);
    return f;
  }
  function addFlower(x, z, grown, kind) {
    const f = newFlower(x, z, kind, grown);
    FL.push(f); FL.sort((a, b) => a.z - b.z);
    // 多くなりすぎたら、いちばん古い花から、ゆっくり眠らせる
    const alive = FL.filter((q) => !q.dying);
    if (alive.length > 46) { let old = null; for (const q of alive) if (!old || q.t0 < old.t0) old = q; if (old) old.dying = true; }
    if (!grown) emit('sprout', f.hue);
    return f;
  }

  // =====================================================================
  // 背景（一度だけ描いて取っておく）
  // =====================================================================
  let BG = null, BG0 = null, FRONT = null;
  // 光の川の道すじ（z：0 奥の地平 → 1 手前）。画面の横位置と幅
  const riverX = (z) => W * (0.56 + 0.15 * Math.sin(4.4 * z + 0.2) * Math.sqrt(z) - 0.22 * Math.pow(z, 1.5)) + (W / H < 0.9 ? W * 0.06 * z : 0);
  const riverW = (z) => U * (0.1 + 2.3 * z * z) * (W / H < 0.9 ? 0.8 : 1);
  // 洞窟の中。天井と左右の岩壁が手前で大きなアーチをつくり、その奥に、霧の沈む洞の広間が続く。
  // ARCH：アーチの内側のふち（左下→天井→右下）。nx, ny は内側（ひらけた方）を向く
  let ARCH = [], AYB = 0, OPEN_L = null, OPEN_R = null;
  function archShape() {
    const port = W / H < 0.9, r = rng(31);
    const cA = W * 0.5, yb = H * (port ? 0.8 : 0.83), top = H * (port ? 0.075 : 0.085), ax = W * (port ? 0.45 : 0.445), ay = yb - top;
    const ph = [r() * 6, r() * 6, r() * 6, r() * 6];
    ARCH = []; AYB = yb;
    const n = 160;
    for (let i = 0; i <= n; i++) {
      const u = i / n, a = Math.PI * (1 - u);
      // 岩のでこぼこ：大きなうねりと、細かな欠け
      const k = 1 + 0.05 * Math.sin(u * 9 + ph[0]) + 0.035 * Math.sin(u * 23 + ph[1]) + 0.016 * Math.sin(u * 57 + ph[2]) + 0.008 * Math.sin(u * 131 + ph[3]);
      ARCH.push({ x: cA + Math.cos(a) * ax * k, y: yb - Math.pow(Math.sin(a), 0.85) * ay * k, u });
    }
    for (let i = 0; i <= n; i++) { const a = ARCH[Math.max(0, i - 1)], b = ARCH[Math.min(n, i + 1)], dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1; ARCH[i].nx = -dy / l; ARCH[i].ny = dx / l; }
    // 行ごとの、ひらけている横の範囲（花を岩の裏に咲かせないため）
    const rows = Math.ceil(H / 4) + 1; OPEN_L = new Float32Array(rows).fill(W); OPEN_R = new Float32Array(rows).fill(0);
    for (let i = 0; i < n; i++) {
      const p = ARCH[i], q = ARCH[i + 1], y0 = Math.min(p.y, q.y), y1 = Math.max(p.y, q.y);
      for (let rI = Math.ceil(y0 / 4); rI <= Math.floor(y1 / 4) + 1 && rI < rows; rI++) { const t = clamp((rI * 4 - p.y) / ((q.y - p.y) || 1), 0, 1), x = lerp(p.x, q.x, t); if (p.u < 0.5) OPEN_L[rI] = Math.min(OPEN_L[rI], x); else OPEN_R[rI] = Math.max(OPEN_R[rI], x); }
    }
    const a0 = ARCH[0], a1 = ARCH[n];
    for (let rI = 0; rI < rows; rI++) {
      const y = rI * 4; if (y < yb) continue;
      const t = clamp((y - yb) / (H - yb), 0, 1); OPEN_L[rI] = a0.x - W * 0.07 * t * t; OPEN_R[rI] = a1.x + W * 0.07 * t * t;
    }
  }
  // その場所が、岩に隠れていない（ひらけている）か
  function inOpen(x, y, pad) {
    if (!OPEN_L) return true;
    const rI = clamp(Math.round(y / 4), 0, OPEN_L.length - 1), p = pad || 0;
    return x > OPEN_L[rI] + p && x < OPEN_R[rI] - p;
  }
  function rockPath(c) {
    const a0 = ARCH[0], a1 = ARCH[ARCH.length - 1];
    c.beginPath(); c.moveTo(-20, H + 20); c.lineTo(a0.x - W * 0.07, H + 20); c.quadraticCurveTo(a0.x - W * 0.012, AYB + (H - AYB) * 0.45, a0.x, a0.y);
    for (const p of ARCH) c.lineTo(p.x, p.y);
    c.quadraticCurveTo(a1.x + W * 0.012, AYB + (H - AYB) * 0.45, a1.x + W * 0.07, H + 20); c.lineTo(W + 20, H + 20); c.lineTo(W + 20, -20); c.lineTo(-20, -20); c.closePath();
  }
  // 奥の鍾乳石の列（空中に垂れる、または地面から伸びる、とがった岩の並び）
  function spikeRow(c, r, y0, dir, hMin, hMax, wMin, wMax, col, x0, x1) {
    c.fillStyle = col; c.beginPath();
    let x = x0;
    c.moveTo(x0, y0 - dir * H * 0.02);
    while (x < x1) {
      const w = wMin + r() * (wMax - wMin), h = (hMin + r() * (hMax - hMin)) * (r() < 0.25 ? 0.35 : 1), lean = (r() - 0.5) * w * 0.5;
      c.lineTo(x, y0); c.bezierCurveTo(x + w * 0.32, y0 + dir * h * 0.55, x + w * 0.45 + lean, y0 + dir * h * 0.92, x + w * 0.5 + lean, y0 + dir * h);
      c.bezierCurveTo(x + w * 0.55 + lean, y0 + dir * h * 0.92, x + w * 0.68, y0 + dir * h * 0.55, x + w, y0);
      x += w * (0.7 + r() * 0.5);
    }
    c.lineTo(x1, y0 - dir * H * 0.02); c.closePath(); c.fill();
  }
  function buildBG() {
    if (!BG) { BG = D.createElement('canvas'); BG0 = D.createElement('canvas'); FRONT = D.createElement('canvas'); }
    BG.width = BG0.width = FRONT.width = cv.width; BG.height = BG0.height = FRONT.height = cv.height;
    archShape();
    const port = W / H < 0.9;
    // ---- 奥の洞の広間（いちばん奥の層） ----
    const c0 = BG0.getContext('2d'); c0.setTransform(dpr, 0, 0, dpr, 0, 0);
    let g = c0.createLinearGradient(0, 0, 0, HZ + H * 0.05); g.addColorStop(0, '#020309'); g.addColorStop(0.35, '#050a18'); g.addColorStop(0.75, '#0a1c2c'); g.addColorStop(1, '#123444');
    c0.fillStyle = g; c0.fillRect(0, 0, W, H);
    const neb = (x, y, rx, ry, col) => { c0.save(); c0.translate(x, y); c0.scale(1, ry / rx); const ng = c0.createRadialGradient(0, 0, 0, 0, 0, rx); ng.addColorStop(0, col); ng.addColorStop(1, 'rgba(0,0,0,0)'); c0.fillStyle = ng; c0.fillRect(-rx, -rx, rx * 2, rx * 2); c0.restore(); };
    // 川の生まれる、奥の広間のほのかな光（青緑と、淡いすみれ色）
    const sx0 = riverX(0);
    neb(sx0, HZ - H * 0.02, W * 0.34, H * 0.2, 'rgba(70,170,175,.20)');
    neb(sx0 - W * 0.18, HZ - H * 0.1, W * 0.22, H * 0.14, 'rgba(120,90,190,.10)');
    neb(sx0 + W * 0.2, HZ - H * 0.12, W * 0.2, H * 0.12, 'rgba(60,120,190,.10)');
    // 奥の天井と、垂れる鍾乳石（霧にかすんで、青く沈む）
    const rf = rng(12);
    c0.fillStyle = '#04070f'; c0.fillRect(0, 0, W, H * 0.12);
    spikeRow(c0, rf, H * 0.12, 1, H * 0.04, H * 0.16, W * 0.012, W * 0.04, 'rgba(7,12,24,1)', -10, W + 10);
    spikeRow(c0, rf, H * 0.08, 1, H * 0.06, H * 0.22, W * 0.02, W * 0.05, 'rgba(14,26,44,.85)', -10, W + 10);
    // 奥の柱（天井と床がつながった石の柱）。下ほど霧で明るく
    for (let i = 0; i < 7; i++) {
      const x = W * (0.12 + rf() * 0.76), w = W * (0.012 + rf() * 0.03), cg = c0.createLinearGradient(0, H * 0.1, 0, HZ);
      cg.addColorStop(0, 'rgba(10,18,32,.9)'); cg.addColorStop(0.7, 'rgba(22,44,62,.8)'); cg.addColorStop(1, 'rgba(40,80,96,.55)');
      c0.fillStyle = cg; c0.beginPath(); c0.moveTo(x - w * 1.6, H * 0.1); c0.bezierCurveTo(x - w * 0.4, H * 0.18, x - w * 0.6, HZ - H * 0.12, x - w * 1.3, HZ); c0.lineTo(x + w * 1.4, HZ); c0.bezierCurveTo(x + w * 0.6, HZ - H * 0.12, x + w * 0.5, H * 0.18, x + w * 1.5, H * 0.1); c0.closePath(); c0.fill();
    }
    // 霧の層
    g = c0.createLinearGradient(0, HZ - H * 0.2, 0, HZ); g.addColorStop(0, 'rgba(60,130,150,0)'); g.addColorStop(1, 'rgba(70,140,160,.16)');
    c0.fillStyle = g; c0.fillRect(0, HZ - H * 0.2, W, H * 0.2);
    // ---- 奥の床（石筍の並び・地面・川床・草） ----
    const c = BG.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
    const r = rng(9);
    // 遠い石筍の並び（2段。奥ほど淡く、霧に沈む）
    spikeRow(c, rng(3), HZ + H * 0.004, -1, H * 0.02, H * 0.12, W * 0.015, W * 0.045, 'rgba(26,52,70,.8)', -10, W + 10);
    g = c.createLinearGradient(0, HZ - H * 0.1, 0, HZ + H * 0.01); g.addColorStop(0, 'rgba(70,140,160,0)'); g.addColorStop(1, 'rgba(70,140,160,.18)'); c.fillStyle = g; c.fillRect(0, HZ - H * 0.12, W, H * 0.14);
    spikeRow(c, rng(5), HZ + H * 0.014, -1, H * 0.015, H * 0.07, W * 0.02, W * 0.05, 'rgba(14,32,44,.95)', -10, W + 10);
    // 奥の霧の帯（地平のあたり）
    g = c.createLinearGradient(0, HZ - H * 0.06, 0, HZ + H * 0.08); g.addColorStop(0, 'rgba(70,130,160,0)'); g.addColorStop(0.6, 'rgba(80,140,170,.16)'); g.addColorStop(1, 'rgba(40,80,100,0)');
    c.fillStyle = g; c.fillRect(0, HZ - H * 0.06, W, H * 0.14);
    // 地面（苔の窪地）
    g = c.createLinearGradient(0, HZ, 0, H); g.addColorStop(0, '#0b1c22'); g.addColorStop(0.4, '#0a1a1a'); g.addColorStop(1, '#040a0a');
    c.fillStyle = g; c.beginPath(); c.moveTo(0, HZ + H * 0.02); for (let x = 0; x <= W; x += W / 24) c.lineTo(x, HZ + Math.sin(x / W * 5.2 + 1) * H * 0.012); c.lineTo(W, H); c.lineTo(0, H); c.closePath(); c.fill();
    for (let i = 0; i < 260; i++) {
      const z = Math.pow(r(), 0.8), x = r() * W, y = zy(z), s = zs(z) * U;
      c.fillStyle = `rgba(${30 + r() * 30 | 0},${70 + r() * 50 | 0},${60 + r() * 40 | 0},${(0.06 + r() * 0.08).toFixed(3)})`;
      c.beginPath(); c.ellipse(x, y, s * (0.3 + r() * 0.8), s * (0.06 + r() * 0.14), 0, 0, TAU); c.fill();
    }
    // 光の川の、ぼんやり光る川床（粒はこの上を流れる）
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 2; k++) {
      c.beginPath();
      const n = 60, Lp = [], Rr = [];
      for (let i = 0; i <= n; i++) { const z = 0.02 + 0.98 * (i / n) * 1.08, y = zy(Math.min(z, 1.06)), x = riverX(z), w = riverW(z) * (k ? 0.28 : 0.62); Lp.push([x - w, y]); Rr.push([x + w, y]); }
      Lp.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); for (let i = Rr.length - 1; i >= 0; i--) c.lineTo(Rr[i][0], Rr[i][1]); c.closePath();
      const rg = c.createLinearGradient(0, HZ, 0, H); rg.addColorStop(0, `rgba(90,200,220,${k ? 0.1 : 0.05})`); rg.addColorStop(1, `rgba(70,150,210,${k ? 0.07 : 0.035})`);
      c.fillStyle = rg; c.fill();
    }
    c.restore();
    // 草と羊歯の影
    c.lineCap = 'round';
    for (let i = 0; i < 150; i++) {
      const z = Math.pow(r(), 0.7), x = r() * W, y = zy(z), s = zs(z) * U;
      c.strokeStyle = `rgba(${12 + r() * 20 | 0},${40 + r() * 40 | 0},${40 + r() * 30 | 0},${(0.35 + r() * 0.4).toFixed(3)})`; c.lineWidth = Math.max(0.6, s * 0.02);
      for (let j = 0; j < 4; j++) { const a = -Math.PI / 2 + (r() - 0.5) * 1.2, l = s * (0.18 + r() * 0.35); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * l * 0.4, y + Math.sin(a) * l * 0.6, x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); }
    }
    // ---- 手前の岩（天井と左右の壁）：花より手前に重ねる層 ----
    const f = FRONT.getContext('2d'); f.setTransform(dpr, 0, 0, dpr, 0, 0); f.clearRect(0, 0, W, H);
    const rr = rng(57);
    f.save(); rockPath(f);
    g = f.createRadialGradient(W * 0.5, H * 0.55, Math.min(W, H) * 0.35, W * 0.5, H * 0.5, Math.hypot(W, H) * 0.62);
    g.addColorStop(0, '#16222e'); g.addColorStop(0.4, '#0d1520'); g.addColorStop(1, '#04070b');
    f.fillStyle = g; f.fill(); f.clip();
    // 岩肌のむら（やわらかな明暗を重ねる。輪郭の線は描かない）
    for (let i = 0; i < 420; i++) {
      const x = rr() * W, y = rr() * H, rad = U * (0.08 + rr() * 0.55), lt = rr() < 0.5, hue = pick([200, 210, 230, 260, 180]);
      const bg2 = f.createRadialGradient(x, y, 0, x, y, rad);
      bg2.addColorStop(0, lt ? `hsla(${hue},22%,${20 + rr() * 14 | 0}%,${(0.1 + rr() * 0.16).toFixed(3)})` : `rgba(0,0,0,${(0.16 + rr() * 0.22).toFixed(3)})`); bg2.addColorStop(1, 'rgba(0,0,0,0)');
      f.fillStyle = bg2; f.beginPath(); f.ellipse(x, y, rad * (1 + rr()), rad * (0.5 + rr() * 0.5), rr() * 3, 0, TAU); f.fill();
    }
    // ふち近くの岩の面（角ばった面ごとに、明るさをわずかに変える。輪郭線は描かない）
    for (let k = 0; k < 140; k++) {
      const p = ARCH[Math.floor(rr() * ARCH.length)], o = U * Math.pow(rr(), 1.3) * 2.6, x = p.x - p.nx * (o + U * 0.1), y = p.y - p.ny * (o + U * 0.1), sz = U * (0.15 + rr() * 0.45), a0 = rr() * TAU;
      f.beginPath(); for (let j = 0; j < 5; j++) { const a = a0 + j * TAU / 5 + (rr() - 0.5) * 0.6, rd = sz * (0.6 + rr() * 0.5); (j ? f.lineTo : f.moveTo).call(f, x + Math.cos(a) * rd, y + Math.sin(a) * rd * 0.8); } f.closePath();
      const lit = rr() < 0.6, pg = f.createLinearGradient(x - p.nx * sz, y - p.ny * sz, x + p.nx * sz, y + p.ny * sz);
      pg.addColorStop(0, lit ? 'rgba(120,150,180,0)' : 'rgba(0,0,0,0)'); pg.addColorStop(1, lit ? `rgba(130,160,190,${(0.05 + rr() * 0.07).toFixed(3)})` : `rgba(0,0,0,${(0.15 + rr() * 0.15).toFixed(3)})`);
      f.fillStyle = pg; f.fill();
    }
    // 地層：アーチにそった、細く途切れがちな筋（太さと明るさに強弱）
    for (let k = 0; k < 26; k++) {
      const off = U * (0.15 + Math.pow(rr(), 1.4) * 3.2), i0 = Math.floor(rr() * ARCH.length * 0.8), len = Math.floor(10 + rr() * 50), al = 0.04 + rr() * 0.1, wob = rr() * 6;
      f.beginPath();
      for (let i = i0; i < Math.min(ARCH.length, i0 + len); i++) { const p = ARCH[i], o = off + Math.sin(i * 0.3 + wob) * U * 0.06; const x = p.x - p.nx * o, y = p.y - p.ny * o; if (i === i0) f.moveTo(x, y); else f.lineTo(x, y); }
      f.strokeStyle = `rgba(150,190,210,${al.toFixed(3)})`; f.lineWidth = 0.5 + rr() * 1.3; f.stroke();
      f.strokeStyle = `rgba(0,0,0,${(al * 2.2).toFixed(3)})`; f.lineWidth = 1 + rr() * 2; f.translate(0, 1.5); f.stroke(); f.translate(0, -1.5);
    }
    // 内側のふちに、鉱石の光が回りこんだ、やわらかな照り返し（線ではなく、にじみで）
    const edge = () => { f.beginPath(); ARCH.forEach((p, i) => (i ? f.lineTo(p.x, p.y) : f.moveTo(p.x, p.y))); };
    const eg = f.createLinearGradient(0, 0, W, 0); eg.addColorStop(0, 'rgba(120,90,210,1)'); eg.addColorStop(0.35, 'rgba(70,190,200,1)'); eg.addColorStop(0.65, 'rgba(90,150,230,1)'); eg.addColorStop(1, 'rgba(200,110,190,1)');
    f.globalCompositeOperation = 'lighter'; f.strokeStyle = eg; f.lineJoin = 'round';
    for (const [lw, al] of [[U * 0.5, 0.035], [U * 0.22, 0.05], [U * 0.08, 0.07], [1.2, 0.16]]) { f.globalAlpha = al; f.lineWidth = lw; edge(); f.stroke(); }
    f.globalAlpha = 1; f.globalCompositeOperation = 'source-over';
    f.restore();
    // 天井から垂れる鍾乳石（先に、しずくがやどる）
    DROPS = [];
    const nst = port ? 16 : 24;
    for (let k = 0; k < nst; k++) {
      const i = Math.floor((0.1 + 0.8 * (k + rr() * 0.8) / nst) * ARCH.length), p = ARCH[Math.min(ARCH.length - 1, i)];
      if (p.ny < 0.35) continue;
      const len = U * (0.25 + Math.pow(rr(), 1.6) * 1.5) * (port ? 0.8 : 1), w = U * (0.05 + rr() * 0.13), lean = (rr() - 0.5) * w * 1.2;
      const x0 = p.x - p.nx * U * 0.05, y0 = p.y - p.ny * U * 0.05, tx = x0 + lean, ty = y0 + len;
      const sg = f.createLinearGradient(0, y0, 0, ty); sg.addColorStop(0, '#060b12'); sg.addColorStop(0.7, '#0c1824'); sg.addColorStop(1, '#1d3440');
      f.fillStyle = sg; f.beginPath(); f.moveTo(x0 - w, y0); f.bezierCurveTo(x0 - w * 0.6, y0 + len * 0.4, tx - w * 0.15, ty - len * 0.2, tx, ty); f.bezierCurveTo(tx + w * 0.15, ty - len * 0.2, x0 + w * 0.6, y0 + len * 0.4, x0 + w, y0); f.closePath(); f.fill();
      // 片側だけ、鉱石の光をうける（線ではなく細いグラデーション）
      const hg = f.createLinearGradient(x0 - w, 0, x0 + w, 0); hg.addColorStop(0, 'rgba(110,190,220,0)'); hg.addColorStop(0.72, 'rgba(110,190,220,0)'); hg.addColorStop(0.86, 'rgba(120,200,230,.16)'); hg.addColorStop(1, 'rgba(110,190,220,0)');
      f.fillStyle = hg; f.fill();
      if (rr() < 0.7) DROPS.push({ x: tx, y: ty, ph: rr() * TAU, hue: pick([182, 196, 210, 286]), next: 4 + rr() * 22, fall: -1, fy: 0 });
    }
    // 床から伸びる石筍（壁ぎわ）
    for (const side of [-1, 1]) {
      for (let k = 0; k < 3; k++) {
        const y = AYB + (H - AYB) * (0.05 + rr() * 0.6), rI = Math.round(y / 4), xe = side < 0 ? OPEN_L[rI] : OPEN_R[rI], x = xe - side * U * (0.05 + rr() * 0.25);
        const h = U * (0.4 + rr() * 0.9), w = U * (0.1 + rr() * 0.12);
        const sg = f.createLinearGradient(0, y - h, 0, y); sg.addColorStop(0, '#1a2c36'); sg.addColorStop(1, '#05090e');
        f.fillStyle = sg; f.beginPath(); f.moveTo(x - w, y); f.bezierCurveTo(x - w * 0.5, y - h * 0.5, x - w * 0.1, y - h * 0.9, x, y - h); f.bezierCurveTo(x + w * 0.1, y - h * 0.9, x + w * 0.5, y - h * 0.5, x + w, y); f.closePath(); f.fill();
      }
    }
    // 端を少し暗く
    g = f.createRadialGradient(W / 2, H * 0.62, Math.min(W, H) * 0.36, W / 2, H * 0.6, Math.hypot(W, H) * 0.75); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.4)');
    f.fillStyle = g; f.fillRect(0, 0, W, H);
  }
  // 鍾乳石の先の、小さな光のしずく（ときどき、ゆっくり落ちる）
  let DROPS = [];
  function seedDrops() { /* しずくは鍾乳石といっしょに buildBG で作る */ }
  let MUSH = [];
  function seedMush() {
    const r = rng(77); MUSH = [];
    for (let i = 0; i < 6; i++) {
      const z = 0.35 + r() * 0.55, y = zy(z), rI = clamp(Math.round(y / 4), 0, OPEN_L.length - 1);
      const x = i % 2 ? OPEN_R[rI] - W * (0.02 + r() * 0.1) : OPEN_L[rI] + W * (0.02 + r() * 0.1);
      MUSH.push({ x, z, n: 2 + (r() * 3 | 0), hue: pick([168, 182, 196]), ph: r() * TAU });
    }
  }

  // =====================================================================
  // 花を描く
  // =====================================================================
  function petal(c, len, wid, hue, a, lit) {
    const g = c.createLinearGradient(0, 0, 0, -len);
    g.addColorStop(0, hsl(hue, 90, 82, a * (0.9 + 0.1 * lit))); g.addColorStop(0.45, hsl(hue, 85, 62, a * 0.75)); g.addColorStop(1, hsl(hue + 12, 90, 55, a * 0.28));
    c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-wid, -len * 0.25, -wid * 0.8, -len * 0.85, 0, -len); c.bezierCurveTo(wid * 0.8, -len * 0.85, wid, -len * 0.25, 0, 0); c.fill();
    c.strokeStyle = hsl(hue, 100, 88, a * 0.45); c.lineWidth = Math.max(0.6, wid * 0.06); c.stroke();
    c.strokeStyle = hsl(hue, 100, 92, a * 0.25); c.beginPath(); c.moveTo(0, -len * 0.08); c.lineTo(0, -len * 0.8); c.stroke();
  }
  function glow(c, x, y, r, hue, a, l) {
    if (a <= 0.003 || r <= 0) return;
    const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, hsl(hue, 100, l || 80, a)); g.addColorStop(0.3, hsl(hue, 100, 65, a * 0.35)); g.addColorStop(1, hsl(hue, 100, 55, 0));
    c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  function lightOf(f) {
    const breathe = 0.78 + 0.22 * Math.sin(T * 0.9 * f.sp + f.ph);
    const wv = Math.exp(-Math.pow((T - waveT) - (f.x / W) * 4, 2) * 1.6);
    return clamp(f.b * breathe * f.fade + f.boost * 0.8 + wv * 0.6 * f.b, 0, 1.8);
  }
  function headPos(f) {
    const s = zs(f.z) * U, x = f.x, y = zy(f.z), hh = f.h * s * 1.25 * ease(f.g);
    const sw = Math.sin(T * 0.55 + f.ph) * 0.05 + f.lean;
    return { x: x + Math.sin(sw) * hh, y: y - Math.cos(sw) * hh, s, sw, hh };
  }
  function drawFlower(c, f) {
    const s = zs(f.z) * U, x0 = f.x, y0 = zy(f.z), { x: hx, y: hy, sw, hh } = headPos(f);
    const li = lightOf(f), a = f.fade, hue = f.hue;
    if (hh < 1) return;
    // 茎と葉
    c.strokeStyle = `rgba(20,60,55,${(0.95 * a).toFixed(3)})`; c.lineWidth = Math.max(1, s * 0.03); c.lineCap = 'round';
    const mx = x0 + Math.sin(sw) * hh * 0.4 - (f.kind === 'bell' ? s * 0.2 : 0), my = y0 - hh * 0.55;
    let tipX = hx, tipY = hy;
    if (f.kind === 'bell') { tipX = hx + s * 0.25; tipY = hy - s * 0.05; }
    c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(mx, my, tipX, tipY); c.stroke();
    c.strokeStyle = hsl(hue, 80, 70, 0.18 * li * a); c.lineWidth = Math.max(0.6, s * 0.012); c.stroke();
    const leaf = (u, side) => { const lx = lerp(x0, mx, u), ly = lerp(y0, my, u), len = s * 0.32 * ease(f.g); c.save(); c.translate(lx, ly); c.rotate(side * (0.9 + 0.1 * Math.sin(T * 0.7 + f.ph)) - Math.PI / 2 + sw); const g = c.createLinearGradient(0, 0, len, 0); g.addColorStop(0, `rgba(18,58,48,${a})`); g.addColorStop(1, hsl(hue, 60, 40, 0.5 * a)); c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(len * 0.5, -len * 0.25, len, 0); c.quadraticCurveTo(len * 0.5, len * 0.22, 0, 0); c.fill(); c.restore(); };
    leaf(0.25, -1); leaf(0.45, 1);
    if (f.g < 0.6) { // つぼみ
      const bud = s * 0.08 * (0.4 + f.g);
      c.fillStyle = hsl(hue, 70, 55, 0.8 * a); c.beginPath(); c.ellipse(hx, hy, bud * 0.6, bud, sw, 0, TAU); c.fill();
      return;
    }
    const b = f.b, op = ease(b);
    c.save(); c.translate(hx, hy); c.rotate(sw * 0.6);
    if (f.kind === 'cup') {
      const n = 6, len = s * 0.34 * (0.5 + 0.5 * op);
      for (let i = 0; i < n; i++) { const ang = (i - (n - 1) / 2) * (0.22 + 0.2 * op); c.save(); c.rotate(ang); petal(c, len, len * 0.36, hue + (i % 2) * 8, (0.75 + 0.25 * li) * a, li); c.restore(); }
      c.fillStyle = hsl(hue + 30, 100, 90, 0.9 * a); for (let i = 0; i < 5; i++) { c.beginPath(); c.arc((i - 2) * len * 0.07, -len * (0.45 + 0.06 * Math.abs(i - 2)), Math.max(0.8, s * 0.012), 0, TAU); c.fill(); }
    } else if (f.kind === 'star') {
      c.scale(1, 0.62);
      for (let i = 0; i < 5; i++) { c.save(); c.rotate(i * TAU / 5 + T * 0.03); petal(c, s * 0.24 * (0.4 + 0.6 * op), s * 0.11, hue + i * 4, (0.7 + 0.3 * li) * a, li); c.restore(); }
      c.fillStyle = hsl(hue + 40, 100, 92, a); c.beginPath(); c.arc(0, 0, s * 0.035, 0, TAU); c.fill();
    } else if (f.kind === 'bell') {
      const bells = 3;
      for (let i = 0; i < bells; i++) {
        const bx = s * 0.25 + (i - 1) * s * 0.17, by = -s * 0.05 + Math.abs(i - 1) * s * 0.06 + s * 0.06, sz = s * 0.1 * (0.5 + 0.5 * op) * (i === 1 ? 1.15 : 0.9), swing = Math.sin(T * 1.1 + f.ph + i) * 0.12;
        c.save(); c.translate(bx, by); c.rotate(swing);
        c.strokeStyle = 'rgba(20,60,55,.9)'; c.lineWidth = Math.max(0.6, s * 0.01); c.beginPath(); c.moveTo(0, -s * 0.06); c.lineTo(0, 0); c.stroke();
        const g = c.createRadialGradient(0, sz * 0.9, 0, 0, sz * 0.5, sz * 1.3); g.addColorStop(0, hsl(hue, 100, 92, a)); g.addColorStop(0.5, hsl(hue, 90, 65, 0.8 * a)); g.addColorStop(1, hsl(hue + 15, 90, 45, 0.5 * a));
        c.fillStyle = g; c.beginPath(); c.moveTo(-sz * 0.45, sz * 0.1); c.quadraticCurveTo(-sz * 0.55, -sz * 0.7, 0, -sz * 0.7); c.quadraticCurveTo(sz * 0.55, -sz * 0.7, sz * 0.45, sz * 0.1);
        c.quadraticCurveTo(sz * 0.75, sz * 0.75, sz * 0.62, sz * 0.82); c.quadraticCurveTo(0, sz * 0.62, -sz * 0.62, sz * 0.82); c.quadraticCurveTo(-sz * 0.75, sz * 0.75, -sz * 0.45, sz * 0.1); c.fill();
        c.restore();
      }
    } else if (f.kind === 'spike') {
      const n = 13, len = s * 0.55;
      for (let i = 0; i < n; i++) { const u = i / (n - 1); if (u > op * 1.05) break; const y = -u * len, w = s * 0.045 * (1 - u * 0.65); for (const sd of [-1, 1]) { c.fillStyle = hsl(hue + u * 20, 90, 60 + u * 20, (0.7 + 0.3 * li) * a); c.beginPath(); c.ellipse(sd * w * 0.9, y, w, w * 0.7, sd * 0.5, 0, TAU); c.fill(); } }
    } else if (f.kind === 'orb') {
      const rr = s * 0.17 * (0.4 + 0.6 * op), rn = rng(f.seed);
      c.strokeStyle = hsl(hue, 70, 88, 0.45 * a); c.lineWidth = Math.max(0.4, s * 0.006);
      for (let i = 0; i < 48; i++) { const an = rn() * TAU, l = rr * (0.75 + rn() * 0.25), ex = Math.cos(an) * l, ey = Math.sin(an) * l * 0.92; c.beginPath(); c.moveTo(0, 0); c.lineTo(ex, ey); c.stroke(); c.fillStyle = hsl(hue, 100, 90, (0.6 + 0.4 * li) * a); c.beginPath(); c.arc(ex, ey, Math.max(0.6, s * 0.01), 0, TAU); c.fill(); }
    }
    c.restore();
  }
  function drawGlows(c) {
    // 花の光（地面の照り返しと、花のまわりのにじみ）
    c.save(); c.globalCompositeOperation = 'lighter';
    for (const f of FL) {
      if (f.g < 0.5) continue;
      const li = lightOf(f), { x, y, s } = headPos(f), gy = zy(f.z);
      c.save(); c.translate(f.x, gy); c.scale(1, 0.32); glow(c, 0, 0, s * 1.25, f.hue, 0.22 * li, 60); c.restore();
      glow(c, x + (f.kind === 'bell' ? s * 0.25 : 0), y + (f.kind === 'spike' ? -s * 0.25 : 0), s * (0.55 + 0.25 * li), f.hue, 0.32 * li, 82);
      glow(c, x + (f.kind === 'bell' ? s * 0.25 : 0), y + (f.kind === 'spike' ? -s * 0.25 : 0), s * 0.18, f.hue + 20, 0.5 * li, 95);
    }
    // きのこ
    for (const m of MUSH) {
      const y = zy(m.z), s = zs(m.z) * U * 0.5, br = 0.6 + 0.4 * Math.sin(T * 0.7 + m.ph);
      for (let i = 0; i < m.n; i++) { const x = m.x + (i - m.n / 2) * s * 0.35, h = s * (0.3 + (i % 2) * 0.15); glow(c, x, y - h, s * 0.5, m.hue, 0.25 * br, 70); }
    }
    // しずく
    for (const d of DROPS) { const a = 0.25 + 0.25 * Math.sin(T * 0.6 + d.ph); glow(c, d.x, d.y + Math.sin(T * 0.8 + d.ph) * 2, U * 0.12, d.hue, a, 90); }
    c.restore();
  }
  function drawMush(c) {
    for (const m of MUSH) {
      const y = zy(m.z), s = zs(m.z) * U * 0.5;
      for (let i = 0; i < m.n; i++) {
        const x = m.x + (i - m.n / 2) * s * 0.35, h = s * (0.3 + (i % 2) * 0.15), cw = s * (0.22 + (i % 2) * 0.08);
        c.strokeStyle = 'rgba(190,230,220,.55)'; c.lineWidth = Math.max(1, s * 0.05); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + s * 0.03, y - h * 0.5, x, y - h); c.stroke();
        const g = c.createRadialGradient(x, y - h - cw * 0.2, 0, x, y - h, cw); g.addColorStop(0, hsl(m.hue, 90, 85, 0.95)); g.addColorStop(1, hsl(m.hue, 80, 45, 0.7));
        c.fillStyle = g; c.beginPath(); c.ellipse(x, y - h, cw, cw * 0.55, 0, Math.PI, TAU); c.fill();
      }
    }
  }
  function drawAir(c) {
    c.save(); c.globalCompositeOperation = 'lighter';
    // 洞の霧（ゆっくり横へ流れる）
    for (let i = 0; i < 3; i++) {
      const mx = ((T * (6 + i * 3) + i * W * 0.4) % (W * 1.6)) - W * 0.3, my = HZ + H * (0.06 + i * 0.12), mr = W * (0.35 + i * 0.1);
      c.save(); c.translate(mx, my); c.scale(1, 0.18); const mg = c.createRadialGradient(0, 0, 0, 0, 0, mr); mg.addColorStop(0, `rgba(120,170,190,${(0.06 - i * 0.012).toFixed(3)})`); mg.addColorStop(1, 'rgba(120,170,190,0)'); c.fillStyle = mg; c.fillRect(-mr, -mr, mr * 2, mr * 2); c.restore();
    }
    // 光の粒と、ただよう鉱石の粉
    for (const p of FIRE) { const a = 0.35 + 0.35 * Math.sin(T * p.sp + p.ph); glow(c, p.x, p.y, U * 0.09 * p.r, p.hue, a, 85); }
    for (const p of MOTES) if (inOpen(p.x, p.y)) glow(c, p.x, p.y, U * 0.03 * p.r, p.hue || 200, 0.25 + 0.15 * Math.sin(T + p.ph), 90);
    for (const p of SPORE) { const a = clamp(1 - p.age / p.life, 0, 1) * 0.8; glow(c, p.x, p.y, U * 0.06 * p.r, p.hue, a, 88); }
    c.restore();
  }
  function drawDrops(c) {
    c.save(); c.globalCompositeOperation = 'lighter';
    for (const d of DROPS) {
      if (d.fall >= 0) { const e = d.fall / 1.1; glow(c, d.x, d.y + d.fy, U * 0.05, d.hue, 0.5 * (1 - e), 92); continue; }
      const grow = clamp((T - (d.next - 9)) / 9, 0.25, 1), a = (0.18 + 0.16 * Math.sin(T * 0.6 + d.ph)) * grow;
      glow(c, d.x, d.y + U * 0.02 * grow, U * 0.1 * (0.6 + 0.4 * grow), d.hue, a, 90);
    }
    c.restore();
  }
  function stepDrops(dt) {
    for (const d of DROPS) {
      if (d.fall >= 0) { d.fall += dt; d.fy += dt * (d.fall * 520 + 40) * (U / 100); if (d.fall > 1.1) { d.fall = -1; d.fy = 0; d.next = T + R(12, 30); } }
      else if (T > d.next) { d.fall = 0; d.fy = 0; }
    }
  }

  // =====================================================================
  // 光る蝶（前翅・後翅・尾状突起・翅脈・縁の斑・目玉模様・透ける窓・鱗粉の光）
  // =====================================================================
  const BUT = [], DUST = [];
  let butNext = 10;
  const BSTY = [
    { h1: 196, h2: 286, eye: 48 }, // 青から紫へ
    { h1: 176, h2: 210, eye: 330 }, // 青緑と水色
    { h1: 286, h2: 330, eye: 182 }, // すみれと薔薇
    { h1: 44, h2: 18, eye: 196 }, // 琥珀と夕焼け色
  ];
  const WSPR = new Map();
  function wingPaths(c, fore) {
    c.beginPath();
    if (fore) {
      c.moveTo(0.02, -0.05);
      c.bezierCurveTo(0.22, -0.52, 0.58, -0.86, 0.98, -0.82);
      c.bezierCurveTo(1.04, -0.7, 1.0, -0.5, 0.93, -0.38);
      c.quadraticCurveTo(0.9, -0.3, 0.84, -0.24);
      c.quadraticCurveTo(0.8, -0.16, 0.74, -0.1);
      c.bezierCurveTo(0.52, -0.03, 0.26, 0.04, 0.03, 0.03);
    } else {
      c.moveTo(0.03, 0.0);
      c.bezierCurveTo(0.36, -0.12, 0.74, -0.02, 0.78, 0.22);
      c.quadraticCurveTo(0.78, 0.32, 0.7, 0.38);
      c.quadraticCurveTo(0.68, 0.46, 0.6, 0.49);
      c.quadraticCurveTo(0.56, 0.55, 0.5, 0.56);
      c.bezierCurveTo(0.52, 0.7, 0.52, 0.86, 0.48, 0.98);
      c.quadraticCurveTo(0.44, 1.04, 0.4, 0.97);
      c.bezierCurveTo(0.41, 0.86, 0.42, 0.72, 0.39, 0.6);
      c.quadraticCurveTo(0.24, 0.54, 0.06, 0.16);
    }
    c.closePath();
  }
  // 翅の絵は一度だけ作って使い回す（右の翅。左は鏡に映して描く）
  function wingSprite(sty, fore, px) {
    const key = sty.h1 + '|' + fore + '|' + px; let sp = WSPR.get(key); if (sp) return sp;
    const S = px; sp = D.createElement('canvas'); sp.width = Math.ceil(S * 1.15); sp.height = Math.ceil(S * 2.1);
    const c = sp.getContext('2d'); c.setTransform(S, 0, 0, S, 0, S); c.lineCap = 'round'; c.lineJoin = 'round';
    const { h1, h2, eye } = sty;
    // 翅の膜：根もとは濃く、外へ向かって透けていく
    wingPaths(c, fore);
    let g = c.createRadialGradient(0.02, 0, 0, 0.1, 0, fore ? 1.05 : 0.95);
    g.addColorStop(0, hsl(h1, 70, 18, 0.95)); g.addColorStop(0.3, hsl(h1, 85, 42, 0.8)); g.addColorStop(0.7, hsl(h2, 90, 62, 0.52)); g.addColorStop(1, hsl(h2, 95, 76, 0.38));
    c.fillStyle = g; c.fill();
    c.save(); c.clip();
    // 構造色の光沢（見る角度で色が変わるような、斜めの光）
    c.globalCompositeOperation = 'lighter';
    g = c.createLinearGradient(0, -0.7, 0.8, 0.2); g.addColorStop(0, hsl(h2, 100, 70, 0)); g.addColorStop(0.45, hsl(h2 + 20, 100, 72, 0.28)); g.addColorStop(0.6, hsl(h1 - 10, 100, 78, 0.18)); g.addColorStop(1, hsl(h1, 100, 60, 0));
    c.fillStyle = g; c.fillRect(-0.1, -1, 1.3, 2.1);
    c.globalCompositeOperation = 'source-over';
    // 外縁の暗い帯（縁は濃く、内側へやわらかくぼける）
    wingPaths(c, fore);
    for (const [lw, al] of [[0.22, 0.18], [0.14, 0.3], [0.07, 0.5]]) { c.strokeStyle = hsl(h1 + 30, 60, 8, al); c.lineWidth = lw; c.stroke(); }
    // 翅脈：根もとから外へ。細く、先へいくほど淡く
    const veins = fore ? [[0.98, -0.8], [0.96, -0.6], [0.92, -0.42], [0.86, -0.27], [0.76, -0.13], [0.5, -0.03]] : [[0.76, 0.2], [0.7, 0.37], [0.6, 0.48], [0.46, 0.9], [0.36, 0.55], [0.2, 0.3]];
    veins.forEach(([vx, vy], i) => {
      const vg = c.createLinearGradient(0.04, 0, vx, vy); vg.addColorStop(0, hsl(h1, 60, 12, 0.75)); vg.addColorStop(0.7, hsl(h1, 50, 18, 0.4)); vg.addColorStop(1, hsl(h1, 50, 20, 0.1));
      c.strokeStyle = vg; c.lineWidth = 0.014 - i * 0.0012; c.beginPath(); c.moveTo(0.04, fore ? -0.02 : 0.03); c.quadraticCurveTo(vx * 0.45 + (fore ? 0.05 : 0.08), vy * 0.4 + (fore ? -0.08 : 0.02), vx * 0.95, vy * 0.95); c.stroke();
      // 翅脈にそって、ほのかな光
      c.globalCompositeOperation = 'lighter'; c.strokeStyle = hsl(h2, 100, 80, 0.08); c.lineWidth = 0.03; c.stroke(); c.globalCompositeOperation = 'source-over';
    });
    // 中室を横切る、細い脈
    c.strokeStyle = hsl(h1, 60, 14, 0.35); c.lineWidth = 0.01; c.beginPath();
    if (fore) { c.moveTo(0.3, -0.36); c.quadraticCurveTo(0.42, -0.26, 0.44, -0.12); } else { c.moveTo(0.3, 0.06); c.quadraticCurveTo(0.42, 0.18, 0.36, 0.3); } c.stroke();
    // 縁にならぶ、小さな光の斑（外へいくほど小さく）
    c.globalCompositeOperation = 'lighter';
    const spots = fore ? [[0.9, -0.7, 0.04], [0.9, -0.55, 0.034], [0.86, -0.42, 0.03], [0.8, -0.3, 0.026], [0.72, -0.18, 0.022]] : [[0.68, 0.22, 0.034], [0.63, 0.33, 0.03], [0.55, 0.42, 0.026], [0.45, 0.47, 0.022]];
    for (const [sx, sy, sr] of spots) { const sg = c.createRadialGradient(sx, sy, 0, sx, sy, sr * 1.8); sg.addColorStop(0, hsl(h2 + 20, 100, 92, 0.9)); sg.addColorStop(0.45, hsl(h2, 100, 75, 0.45)); sg.addColorStop(1, hsl(h2, 100, 60, 0)); c.fillStyle = sg; c.fillRect(sx - sr * 2, sy - sr * 2, sr * 4, sr * 4); }
    c.globalCompositeOperation = 'source-over';
    if (fore) {
      // 翅の先の、透ける小さな窓
      for (const [wx, wy, ww, wh, wa] of [[0.66, -0.66, 0.08, 0.04, -0.5], [0.76, -0.58, 0.06, 0.035, -0.6], [0.58, -0.54, 0.05, 0.03, -0.4]]) {
        c.save(); c.globalCompositeOperation = 'destination-out'; c.fillStyle = 'rgba(0,0,0,.55)'; c.beginPath(); c.ellipse(wx, wy, ww, wh, wa, 0, TAU); c.fill(); c.restore();
        c.strokeStyle = hsl(h2, 100, 90, 0.35); c.lineWidth = 0.008; c.beginPath(); c.ellipse(wx, wy, ww, wh, wa, 0, TAU); c.stroke();
      }
    } else {
      // 後翅の目玉模様（尾の付け根の近く）
      const ex = 0.5, ey = 0.36;
      c.fillStyle = hsl(h1 + 30, 70, 10, 0.85); c.beginPath(); c.arc(ex, ey, 0.085, 0, TAU); c.fill();
      c.globalCompositeOperation = 'lighter';
      const eg = c.createRadialGradient(ex, ey, 0, ex, ey, 0.075); eg.addColorStop(0, hsl(eye, 100, 92, 0.95)); eg.addColorStop(0.35, hsl(eye, 100, 70, 0.75)); eg.addColorStop(0.7, hsl(eye, 90, 50, 0.4)); eg.addColorStop(1, hsl(eye, 90, 50, 0));
      c.fillStyle = eg; c.beginPath(); c.arc(ex, ey, 0.075, 0, TAU); c.fill();
      c.strokeStyle = hsl(h2, 100, 85, 0.5); c.lineWidth = 0.008; c.beginPath(); c.arc(ex, ey, 0.09, 0, TAU); c.stroke();
      c.globalCompositeOperation = 'source-over';
      // 尾の先の光
      c.globalCompositeOperation = 'lighter'; const tg = c.createRadialGradient(0.44, 0.96, 0, 0.44, 0.96, 0.08); tg.addColorStop(0, hsl(h2, 100, 88, 0.8)); tg.addColorStop(1, hsl(h2, 100, 60, 0)); c.fillStyle = tg; c.fillRect(0.34, 0.86, 0.2, 0.2); c.globalCompositeOperation = 'source-over';
    }
    c.restore();
    // 前のふちに、根もとから先へ、細く光る線（太さと明るさに強弱）
    c.globalCompositeOperation = 'lighter';
    wingPaths(c, fore);
    g = c.createLinearGradient(0, 0, fore ? 0.9 : 0.7, fore ? -0.8 : 0.3); g.addColorStop(0, hsl(h2, 100, 90, 0.55)); g.addColorStop(0.5, hsl(h2, 100, 85, 0.25)); g.addColorStop(1, hsl(h2, 100, 80, 0.06));
    c.strokeStyle = g; c.lineWidth = 0.012; c.stroke();
    c.globalCompositeOperation = 'source-over';
    WSPR.set(key, sp); return sp;
  }
  function drawButterflies(c) {
    // 鱗粉の光
    c.save(); c.globalCompositeOperation = 'lighter';
    for (const p of DUST) { const a = clamp(1 - p.age / p.life, 0, 1); c.globalAlpha = 0.7 * a; const R0 = p.r * (1 + 0.6 * a); c.drawImage(sprite(p.h, 90, 76), p.x - R0, p.y - R0, R0 * 2, R0 * 2); }
    c.restore();
    for (const m of BUT) {
      const s = U * 0.3 * m.s, sty = BSTY[m.sty], px = Math.max(24, Math.round(s * dpr * 2.2 / 8) * 8);
      // 羽ばたき：翅を体の軸のまわりに起こす（上から見た幅＝cos）。後翅は少し遅れる。止まると、ゆっくり開閉する
      const th = (q) => (0.5 + 0.5 * Math.sin(q)) * (m.rest > 0.5 ? 0.9 : 1.32);
      const fw = Math.max(0.12, Math.cos(th(m.fl))), hw = Math.max(0.12, Math.cos(th(m.fl - 0.45)));
      c.save(); c.translate(m.x, m.y); c.rotate(clamp(m.vx * 0.0025, -0.5, 0.5) + Math.sin(T * 1.3 + m.ph) * 0.06); c.scale(1, 0.9);
      c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.22 + 0.1 * fw; const R0 = s * 2.2; c.drawImage(sprite(sty.h2, 90, 60), -R0, -R0, R0 * 2, R0 * 2); c.restore();
      for (const sd of [-1, 1]) {
        const hs = wingSprite(sty, false, px), fs = wingSprite(sty, true, px), k = s / px;
        c.save(); c.scale(sd * hw, 1); c.drawImage(hs, 0, -px * k, hs.width * k, hs.height * k); c.restore();
        c.save(); c.scale(sd * fw, 1); c.drawImage(fs, 0, -px * k, fs.width * k, fs.height * k); c.restore();
      }
      // 体：胸と、節のある腹（細く、やわらかな光）
      let g = c.createLinearGradient(0, -s * 0.2, 0, s * 0.6); g.addColorStop(0, hsl(sty.h1, 40, 30, 0.95)); g.addColorStop(1, hsl(sty.h1, 50, 14, 0.9));
      c.fillStyle = g; c.beginPath(); c.ellipse(0, -s * 0.02, s * 0.055, s * 0.13, 0, 0, TAU); c.fill();
      c.beginPath(); c.moveTo(-s * 0.04, s * 0.08); c.quadraticCurveTo(-s * 0.05, s * 0.38, 0, s * 0.58); c.quadraticCurveTo(s * 0.05, s * 0.38, s * 0.04, s * 0.08); c.closePath(); c.fill();
      c.strokeStyle = hsl(sty.h2, 80, 70, 0.3); c.lineWidth = 0.5; for (let i = 1; i < 5; i++) { const yy = s * (0.1 + i * 0.09), ww = s * 0.04 * (1 - i * 0.15); c.beginPath(); c.moveTo(-ww, yy); c.quadraticCurveTo(0, yy + s * 0.015, ww, yy); c.stroke(); }
      c.fillStyle = hsl(sty.h1, 40, 26, 1); c.beginPath(); c.arc(0, -s * 0.17, s * 0.05, 0, TAU); c.fill();
      // 触角：細く、先がふくらんで光る
      c.strokeStyle = hsl(sty.h2, 60, 75, 0.7); c.lineWidth = 0.7;
      for (const sd of [-1, 1]) {
        const ax = sd * s * (0.2 + 0.02 * Math.sin(T * 2 + m.ph)), ay = -s * 0.55;
        c.beginPath(); c.moveTo(sd * s * 0.02, -s * 0.2); c.quadraticCurveTo(sd * s * 0.06, -s * 0.42, ax, ay); c.stroke();
        c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.8; const R1 = s * 0.08; c.drawImage(sprite(sty.h2, 90, 80), ax - R1, ay - R1, R1 * 2, R1 * 2); c.restore();
      }
      c.restore();
    }
  }
  function spawnButterfly() {
    const open = FL.filter((f) => f.b > 0.8 && !f.dying); if (!open.length) return;
    const tg = pick(open), side = Math.random() < 0.5 ? -1 : 1;
    BUT.push({ x: side < 0 ? -50 : W + 50, y: R(HZ - H * 0.12, HZ + H * 0.25), vx: 0, vy: 0, tg, stay: 0, s: R(0.85, 1.2), sty: Math.floor(R(0, BSTY.length)), leave: false, t0: T, fl: R(0, TAU), ph: R(0, TAU), rest: 0, visits: 0 });
    emit('butterfly');
  }
  function stepButterflies(dt) {
    if (T > butNext) {
      butNext = T + R(14, 26);
      if (BUT.length < 2) spawnButterfly();
    }
    for (let i = BUT.length - 1; i >= 0; i--) {
      const m = BUT[i]; let tx, ty, landed = false;
      if (!m.leave && m.tg && FL.includes(m.tg) && !m.tg.dying) {
        const h = headPos(m.tg), hx = h.x + (m.tg.kind === 'bell' ? h.s * 0.25 : 0);
        const near = Math.hypot(hx - m.x, h.y - h.s * 0.18 - m.y) < U * 0.35;
        tx = hx + (near ? 0 : Math.sin(T * 1.7 + m.ph) * U * 0.25); ty = h.y - h.s * 0.18 + (near ? 0 : Math.cos(T * 2.3 + m.ph) * U * 0.12);
        if (near) { m.stay += dt; landed = m.stay > 0.8; if (m.stay > R(6, 9)) { m.tg.boost = 0.7; m.visits++; m.stay = 0; const others = FL.filter((f) => f.b > 0.8 && !f.dying && f !== m.tg); if (m.visits < 3 && others.length) m.tg = pick(others); else m.leave = true; } }
      } else { m.leave = true; tx = m.x < W / 2 ? -120 : W + 120; ty = HZ - H * 0.35; }
      m.rest += ((landed ? 1 : 0) - m.rest) * Math.min(1, dt * 1.5);
      const k = landed ? 3 : 1.1;
      m.vx += ((tx - m.x) * 0.8 - m.vx) * Math.min(1, dt * k); m.vy += ((ty - m.y) * 0.8 - m.vy) * Math.min(1, dt * k);
      // ひらひら：上下に小さく揺れながら飛ぶ
      m.x += m.vx * dt; m.y += m.vy * dt + (landed ? 0 : Math.sin(T * 3.1 + m.ph) * U * 0.25 * dt);
      m.fl += dt * (m.rest > 0.5 ? 1.6 : 11);
      if (!landed && DUST.length < 90 && Math.random() < dt * 9) { const sty = BSTY[m.sty]; DUST.push({ x: m.x + R(-1, 1) * U * 0.15, y: m.y + R(-0.5, 0.8) * U * 0.1, vx: R(-6, 6), vy: R(4, 14), age: 0, life: R(1.4, 2.6), r: R(1.2, 2.6), h: Math.random() < 0.5 ? sty.h2 : sty.h1 }); }
      if (m.leave && (m.x < -90 || m.x > W + 90 || m.y < -90 || T - m.t0 > 70)) BUT.splice(i, 1);
    }
    for (const p of DUST) { p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.98; }
    for (let i = DUST.length - 1; i >= 0; i--) if (DUST[i].age > DUST[i].life) DUST.splice(i, 1);
  }
  // =====================================================================
  // 光の粒の絵と、光の粒の川
  // =====================================================================
  const SPR = new Map();
  function sprite(hue, sat, li) { // 光の粒の絵（一度だけ作って使い回す）
    const key = hue + '|' + sat + '|' + li; let sp = SPR.get(key); if (sp) return sp;
    sp = D.createElement('canvas'); sp.width = sp.height = 64; const c = sp.getContext('2d');
    const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, `hsla(${hue},${sat}%,97%,1)`); g.addColorStop(0.1, `hsla(${hue},${sat}%,${li + 12}%,.9)`); g.addColorStop(0.32, `hsla(${hue},${sat}%,${li}%,.28)`); g.addColorStop(1, `hsla(${hue},${sat}%,${li}%,0)`);
    c.fillStyle = g; c.fillRect(0, 0, 64, 64); SPR.set(key, sp); return sp;
  }
  // 星の代わりに、岩肌の鉱石・結晶が、内側から光る。明るさは数秒〜十数秒かけてゆっくり変わる（点滅はしない）
  const GEM_H = [276, 182, 212, 330, 44, 156, 196, 300];
  let CRYS = [], GLIT = [];
  function shard(c, l, w, hue, dim) {
    // 結晶ひとつ（根もとを原点に、上＝-y へ伸びる。面を二つに分けて、片方を明るく）
    const sl = -l * 0.78, sr = -l * 0.72, tip = -l, cxl = w * 0.06;
    let g = c.createLinearGradient(0, 0, 0, -l);
    g.addColorStop(0, hsl(hue, 55, 12 * dim + 4, 0.92)); g.addColorStop(0.45, hsl(hue, 65, 36 * dim + 4, 0.55)); g.addColorStop(0.9, hsl(hue, 75, 66 * dim + 8, 0.6)); g.addColorStop(1, hsl(hue, 70, 88, 0.85));
    c.fillStyle = g; c.beginPath(); c.moveTo(-w / 2, 0); c.lineTo(-w / 2, sl); c.lineTo(w * 0.08, tip); c.lineTo(cxl, sr); c.lineTo(cxl, 0); c.closePath(); c.fill();
    g = c.createLinearGradient(0, 0, 0, -l);
    g.addColorStop(0, hsl(hue + 12, 50, 8 * dim + 3, 0.92)); g.addColorStop(0.55, hsl(hue + 12, 60, 24 * dim + 4, 0.5)); g.addColorStop(1, hsl(hue, 70, 52 * dim + 10, 0.7));
    c.fillStyle = g; c.beginPath(); c.moveTo(cxl, 0); c.lineTo(cxl, sr); c.lineTo(w * 0.08, tip); c.lineTo(w / 2, -l * 0.74); c.lineTo(w / 2, 0); c.closePath(); c.fill();
    // 中の光（芯がぼんやり光る）
    c.save(); c.globalCompositeOperation = 'lighter';
    g = c.createRadialGradient(0, -l * 0.62, 0, 0, -l * 0.62, l * 0.5); g.addColorStop(0, hsl(hue, 90, 78, 0.22 * dim)); g.addColorStop(1, hsl(hue, 100, 60, 0));
    c.fillStyle = g; c.fillRect(-w, -l * 1.1, w * 2, l);
    // ふちの光：根もとでは消え、先へいくほど明るい細い光（均一な線にしない）
    g = c.createLinearGradient(0, 0, 0, sl); g.addColorStop(0, hsl(hue, 100, 92, 0)); g.addColorStop(0.6, hsl(hue, 100, 90, 0.28)); g.addColorStop(1, hsl(hue, 100, 96, 0.75 * dim));
    c.strokeStyle = g; c.lineWidth = Math.max(0.5, w * 0.05); c.beginPath(); c.moveTo(-w / 2, -l * 0.05); c.lineTo(-w / 2, sl); c.lineTo(w * 0.08, tip); c.stroke();
    c.strokeStyle = hsl(hue, 100, 90, 0.22 * dim); c.lineWidth = Math.max(0.4, w * 0.025); c.beginPath(); c.moveTo(cxl, -l * 0.1); c.lineTo(cxl, sr); c.lineTo(w * 0.08, tip); c.stroke();
    c.restore();
  }
  function makeCluster(x, y, nx, ny, size, hue, far, seedv) {
    const r = rng(seedv), S = Math.ceil(size * 2.8), sc = dpr * 1.25;
    const cvs = D.createElement('canvas'); cvs.width = cvs.height = Math.max(4, Math.ceil(S * 2 * sc));
    const c = cvs.getContext('2d'); c.setTransform(sc, 0, 0, sc, S * sc, S * sc);
    const rot = Math.atan2(nx, -ny), n = 4 + Math.floor(r() * 5), tips = [];
    const list = [];
    for (let i = 0; i < n; i++) {
      const main = i === Math.floor(n / 2), a = rot + (r() - 0.5) * (main ? 0.25 : 1.25), l = size * (main ? 1.05 : 0.35 + r() * 0.6), w = l * (0.2 + r() * 0.1), off = (r() - 0.5) * size * 0.7;
      list.push({ a, l, w, off, h: hue + (r() - 0.5) * 18, main });
    }
    list.sort((p, q) => p.l - q.l);
    // 根もとの岩の影
    const bg = c.createRadialGradient(0, 0, 0, 0, 0, size * 0.7); bg.addColorStop(0, 'rgba(0,0,0,.55)'); bg.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = bg; c.fillRect(-size, -size, size * 2, size * 2);
    for (const s of list) {
      const bx = Math.cos(rot) * s.off, by = Math.sin(rot) * s.off;
      c.save(); c.translate(bx, by); c.rotate(s.a); shard(c, s.l, s.w, s.h, far ? 0.7 : 1); c.restore();
      tips.push([bx + Math.sin(s.a) * s.l, by - Math.cos(s.a) * s.l]);
    }
    const tip = tips[tips.length - 1];
    return { x, y, nx, ny, size, hue, far, cv: cvs, S, w: TAU / R(7, 14), ph: R(0, TAU), tip, gl: R(4, 16), glT: -99 };
  }
  function seedCrystals() {
    CRYS = []; GLIT = [];
    const r = rng(63), port = W / H < 0.9;
    // 手前の岩のふち（天井と左右の壁）
    const nC = port ? 10 : 14;
    for (let k = 0; k < nC; k++) {
      const i = clamp(Math.floor((0.04 + 0.92 * (k + 0.2 + r() * 0.6) / nC) * ARCH.length), 0, ARCH.length - 1), p = ARCH[i];
      const low = p.y > HZ, size = U * (k % 3 === 1 ? 0.34 + r() * 0.16 : 0.16 + r() * 0.16) * (low ? 1.2 : 1) * (port ? 0.9 : 1);
      // 天井では下へ垂れ、壁では岩棚から斜め上へ伸びる
      let dx = p.nx, dy = p.ny; if (p.ny < 0.55) { dx = p.nx * 0.7; dy = p.ny * 0.7 - 0.8; } const dl = Math.hypot(dx, dy) || 1;
      CRYS.push(makeCluster(p.x - p.nx * size * 0.1, p.y - p.ny * size * 0.1, dx / dl, dy / dl, size, GEM_H[k % GEM_H.length] + r() * 10, false, 100 + k));
    }
    // 壁ぎわの床から生える、大きな結晶
    for (const side of [-1, 1]) {
      const y = AYB + (H - AYB) * (0.25 + r() * 0.4), rI = clamp(Math.round(y / 4), 0, OPEN_L.length - 1), x = side < 0 ? OPEN_L[rI] + U * 0.05 : OPEN_R[rI] - U * 0.05;
      CRYS.push(makeCluster(x, y, side * -0.4, -0.92, U * (port ? 0.45 : 0.55), side < 0 ? 276 : 182, false, 200 + side));
    }
    // 奥の広間の、遠い結晶（霧にかすんで小さく）
    const nF = port ? 5 : 8;
    for (let k = 0; k < nF; k++) {
      const x = W * (0.16 + 0.68 * (k + r()) / nF), y = HZ + H * (0.0 + r() * 0.012);
      if (Math.abs(x - riverX(0)) < W * 0.05) continue;
      CRYS.push(makeCluster(x, y, (r() - 0.5) * 0.6, -1, U * (0.12 + r() * 0.12), GEM_H[(k * 3) % GEM_H.length], true, 300 + k));
    }
    // 結晶のまわりの岩肌に散る、細かな鉱石のきらめき（岩の中だけ。星のように空に散らさない）
    for (const C of CRYS) {
      const m = C.far ? 3 : 7;
      for (let j = 0; j < m; j++) {
        const d = C.size * (0.1 + r() * 0.8), t = (r() - 0.5) * C.size * 2;
        GLIT.push({ x: C.x - C.nx * d * 0.6 + -C.ny * t, y: C.y - C.ny * d * 0.6 + C.nx * t, s: (C.far ? 0.5 : 0.8) + r() * 1.4, h: C.hue + (r() - 0.5) * 30, w: 0.5 + r() * 0.8, ph: r() * TAU });
      }
    }
    // 岩の中を走る、鉱石の筋
    for (let k = 0; k < (port ? 5 : 8); k++) {
      const i0 = Math.floor(r() * ARCH.length * 0.85), off = U * (0.15 + r() * 0.7), len = 14 + Math.floor(r() * 26), h = pick(GEM_H);
      for (let i = i0; i < Math.min(ARCH.length, i0 + len); i += 1) {
        if (r() < 0.45) continue;
        const p = ARCH[i], o = off + Math.sin(i * 0.4 + k) * U * 0.12;
        GLIT.push({ x: p.x - p.nx * o, y: p.y - p.ny * o, s: 0.6 + r() * 1.1, h: h + (r() - 0.5) * 20, w: 0.4 + r() * 0.7, ph: r() * TAU });
      }
    }
  }
  function crystalBreath(C) { return 0.62 + 0.38 * Math.sin(T * C.w + C.ph); }
  function drawCrystals(c, far) {
    c.save();
    for (const C of CRYS) {
      if (C.far !== far) continue;
      const br = crystalBreath(C), s = C.size, gx = C.x + C.nx * s * 0.45, gy = C.y + C.ny * s * 0.45, fa = far ? 0.6 : 1;
      // 岩肌にこぼれる色の光
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha = (0.07 + 0.09 * br) * fa; const R1 = s * 3.4; c.drawImage(sprite(Math.round(C.hue), 80, 46), gx - R1, gy - R1, R1 * 2, R1 * 2);
      // 結晶そのもの
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = fa;
      c.drawImage(C.cv, C.x - C.S, C.y - C.S, C.S * 2, C.S * 2);
      // 内側からの光（ゆっくり強くなったり弱くなったり）
      c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.2 * br * fa; c.drawImage(C.cv, C.x - C.S, C.y - C.S, C.S * 2, C.S * 2);
      c.globalAlpha = (0.14 + 0.18 * br) * fa; const R2 = s * 1.1; c.drawImage(sprite(Math.round(C.hue), 90, 70), gx - R2, gy - R2, R2 * 2, R2 * 2);
      // ときどき、結晶の先に、やわらかな光がともって消える（数秒かけて）
      const e = (T - C.glT) / 3.2;
      if (e >= 0 && e < 1) {
        const a = Math.sin(Math.PI * e) * 0.8 * fa, tx = C.x + C.tip[0], ty = C.y + C.tip[1], L2 = s * (0.35 + 0.25 * Math.sin(Math.PI * e));
        c.globalAlpha = a; const R3 = s * 0.4; c.drawImage(sprite(Math.round(C.hue), 60, 86), tx - R3, ty - R3, R3 * 2, R3 * 2);
        c.globalAlpha = a * 0.7; c.strokeStyle = hsl(C.hue, 80, 92, 1); c.lineWidth = 0.7;
        const gh = c.createLinearGradient(tx - L2, ty, tx + L2, ty); gh.addColorStop(0, hsl(C.hue, 80, 92, 0)); gh.addColorStop(0.5, hsl(C.hue, 80, 96, 1)); gh.addColorStop(1, hsl(C.hue, 80, 92, 0));
        c.strokeStyle = gh; c.beginPath(); c.moveTo(tx - L2, ty); c.lineTo(tx + L2, ty); c.stroke();
        const gv = c.createLinearGradient(tx, ty - L2, tx, ty + L2); gv.addColorStop(0, hsl(C.hue, 80, 92, 0)); gv.addColorStop(0.5, hsl(C.hue, 80, 96, 1)); gv.addColorStop(1, hsl(C.hue, 80, 92, 0));
        c.strokeStyle = gv; c.beginPath(); c.moveTo(tx, ty - L2 * 0.7); c.lineTo(tx, ty + L2 * 0.7); c.stroke();
      }
    }
    if (!far && quality !== 'eco') {
      for (const g of GLIT) {
        const tw = 0.5 + 0.5 * Math.sin(T * g.w + g.ph);
        c.globalAlpha = 0.18 + 0.5 * tw; const R0 = g.s * 2.6; c.drawImage(sprite(Math.round(g.h / 6) * 6, 85, 72), g.x - R0, g.y - R0, R0 * 2, R0 * 2);
      }
    }
    c.restore();
  }
  function stepCrystals() {
    for (const C of CRYS) if (T > C.gl) { C.glT = T; C.gl = T + R(10, 22); }
  }
  const RIV = [];
  const RIV_H = [176, 184, 190, 198, 206, 214, 268, 290, 52];
  function newRiv(z) {
    // 粒は、より合わさるように揺れる数本の流れ（筋）に分かれて流れる。筋から少しはみ出す粒もある
    const lane = Math.floor(R(0, 4)), v = R(-0.16, 0.16) * (Math.random() < 0.2 ? 3 : 1);
    return { z: z == null ? R(0, 1) : z, v, lane, sp: R(0.8, 1.2), ph: R(0, TAU), hue: RIV_H[Math.random() < 0.9 ? Math.floor(R(0, 6)) : Math.floor(R(6, 9))], s: R(0.5, 1.4), lt: R(0.6, 1) };
  }
  function seedRiver() { RIV.length = 0; const n = quality === 'eco' ? 420 : (W * H > 600000 ? 900 : 640); for (let i = 0; i < n; i++) RIV.push(newRiv()); }
  const LANES = [-0.62, -0.2, 0.22, 0.6];
  function rivPos(p, dz) {
    const z = Math.max(0, p.z - (dz || 0)), w = riverW(z);
    const li = p.lane, braid = 0.3 * Math.sin(z * 7.5 - T * 0.35 + li * 1.9) + 0.12 * Math.sin(z * 17 + T * 0.5 + li * 4.1);
    const v = LANES[li] + braid + p.v + 0.04 * Math.sin(T * 0.9 * p.sp + p.ph);
    return [riverX(z) + v * w * 0.5, zy(z) + Math.sin(T * 1.1 + p.ph + z * 4) * zs(z) * U * 0.01];
  }
  function stepRiver(dt) {
    for (const p of RIV) {
      p.z += dt * 0.028 * p.sp * (0.35 + 1.6 * p.z); // 奥ではゆっくり、手前ほど速く流れて見える
      p.v += Math.sin(T * 0.4 + p.ph + p.z * 6) * dt * 0.03;
      if (p.z > 1.08) Object.assign(p, newRiv(R(0, 0.03)));
    }
  }
  function drawRiver(c) {
    c.save(); c.globalCompositeOperation = 'lighter';
    // 川面のゆっくりした光のうねり（数本の帯が奥から手前へ流れる）
    for (let k = 0; k < 5; k++) {
      const zc = ((T * 0.022 + k / 5) % 1), y = zy(zc), w = riverW(zc), x = riverX(zc);
      const a = 0.05 * Math.sin(Math.PI * zc);
      c.save(); c.translate(x, y); c.scale(1, 0.16 + 0.1 * zc);
      const g = c.createRadialGradient(0, 0, 0, 0, 0, w * 0.7); g.addColorStop(0, `rgba(140,235,240,${a.toFixed(3)})`); g.addColorStop(1, 'rgba(120,200,230,0)');
      c.fillStyle = g; c.fillRect(-w * 0.7, -w * 0.7, w * 1.4, w * 1.4); c.restore();
    }
    c.lineCap = 'round';
    const ks = (W / H < 0.9 ? 0.85 : 1) * (U / 120 + 0.4);
    for (const p of RIV) {
      const [x, y] = rivPos(p);
      const fin = clamp(p.z / 0.08, 0, 1) * clamp((1.08 - p.z) / 0.12, 0, 1);
      const tw = 0.72 + 0.28 * Math.sin(T * 1.3 * p.sp + p.ph);
      const sz = (0.5 + 3.2 * p.z * p.z) * p.s * ks;
      const a = clamp(0.9 * fin * tw * p.lt, 0, 1);
      // 流れてきた道すじに残る、細い光の尾（手前ほど長い）
      const [x0, y0] = rivPos(p, 0.012 + 0.03 * p.z);
      c.globalAlpha = a * 0.45; c.strokeStyle = `hsl(${p.hue},90%,72%)`; c.lineWidth = Math.max(0.6, sz * 0.7);
      c.beginPath(); c.moveTo(x0, y0); c.lineTo(x, y); c.stroke();
      c.globalAlpha = a; const R0 = sz * 3; c.drawImage(sprite(p.hue, 95, 66), x - R0, y - R0, R0 * 2, R0 * 2);
    }
    c.restore();
  }
  // =====================================================================
  // ときどき訪れる、癒しの出来事。どれも光の粒だけで描き、ゆっくり現れて、ゆっくり消える
  //   rain 光の雨／jelly 宙をただようくらげ／aurora 洞の奥の光の幕／fish 光の魚の群れ／fluff 風にのる綿毛／lotus 光の大輪／ring 足もとにひろがる光の輪／tree 光の木
  // ひととおり現れるまで、同じものは続けて出ない。ひとつが終わってから、しばらく間をおいて次へ
  // =====================================================================
  const GIFT = { rain: 26, jelly: 46, aurora: 40, fish: 34, fluff: 30, lotus: 34, ring: 26, tree: 40 };
  let gift = null, giftBag = [], giftNext = 14, giftLast = '';
  const hh = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
  function giftStart(k) {
    if (!k) { if (!giftBag.length) { giftBag = Object.keys(GIFT).sort(() => Math.random() - 0.5); if (giftBag[giftBag.length - 1] === giftLast) giftBag.unshift(giftBag.pop()); } k = giftBag.pop(); }
    giftLast = k; const side = Math.random() < 0.5 ? -1 : 1, g = gift = { k, t0: T, dur: GIFT[k], side, sd: Math.floor(R(0, 900)), hue: pick([182, 196, 268, 318]) };
    if (k === 'tree') { // 枝ぶりは毎回ちがう。o：現れる順番
      const pts = []; const br = (x, y, a, l, d, o) => { const n = Math.max(5, Math.round(l * 34)); for (let i = 0; i < n; i++) { const u = i / n, aa = a + 0.12 * Math.sin(u * 3 + d); x += Math.cos(aa) * l / n; y += Math.sin(aa) * l / n; for (let q = 0, m = d > 3 ? 4 : d > 1 ? 2 : 1; q < m; q++) pts.push({ x: x + R(-1, 1) * 0.014 * d, y: y + R(-1, 1) * 0.008, o: o + u * 0.16, s: 0.35 + 0.14 * d, leaf: 0 }); } if (d <= 0) { for (let i = 0; i < 15; i++) { const an = R(0, TAU), q = Math.sqrt(Math.random()) * 0.2; pts.push({ x: x + Math.cos(an) * q, y: y + Math.sin(an) * q * 0.75, o: o + 0.16 + Math.random() * 0.12, s: R(0.5, 1.1), leaf: 1, h: Math.random(), ph: R(0, TAU) }); } return; } const m = d > 3 ? 3 : Math.random() < 0.45 ? 3 : 2; for (let i = 0; i < m; i++) br(x, y, a + (i - (m - 1) / 2) * R(0.5, 0.75) + R(-0.12, 0.12), l * R(0.62, 0.8), d - 1, o + 0.16); };
      br(0, 0, -Math.PI / 2 + R(-0.08, 0.08), 0.62, 4, 0); g.pts = pts; g.z = 0.3; const y = zy(g.z), rI = clamp(Math.round(y / 4), 0, OPEN_L.length - 1), rx = riverX(g.z); g.x = (rx - OPEN_L[rI] > OPEN_R[rI] - rx) ? lerp(OPEN_L[rI], rx, 0.5) : lerp(rx, OPEN_R[rI], 0.5);
    }
    emit('heal'); return g;
  }
  function drawGift(c, front) {
    const g = gift; if (!g) return; const e = T - g.t0, a = ease(e / 4) * ease((g.dur - e) / 5), eco = quality === 'eco' ? 0.45 : 1; if (a < 0.004) return;
    const isFront = g.k === 'fluff'; if (front !== isFront) return;
    c.save(); c.globalCompositeOperation = 'lighter';
    const dot = (x, y, r, h, al, li) => { if (al < 0.012) return; const v = al * 1.75 * clamp(U / 150, 0.5, 1); c.globalAlpha = v > 1 ? 1 : v; const q = r < 9 ? r * 4 : r * 2.4; c.drawImage(sprite(Math.round(h / 6) * 6, 88, li || 74), x - q, y - q, q * 2, q * 2); }, px = U / 120;
    if (g.k === 'rain') { // 天井から、細い光がゆっくり降る。落ちた所に、小さな輪がひろがる
      const n = Math.round(120 * eco); for (let i = 0; i < n; i++) { const z = 0.08 + 0.92 * hh(i, 1), x = W * (0.04 + 0.92 * hh(i, 2)), y1 = zy(z), sp = 0.085 + 0.05 * hh(i, 3), v = (e * sp + hh(i, 4)) % 1, h = [182, 196, 212, 268, 48][i % 5], f = v / 0.8; if (v < 0.8) { const y = lerp(-20, y1, f * f * 0.35 + f * 0.65); for (let k = 0; k < 7; k++) dot(x, y - k * 5 * px * zs(z), (1.7 - k * 0.17) * zs(z) * px, h, a * (0.75 - k * 0.1) * ease(f * 4)); } else { const q = (v - 0.8) / 0.2; if (inOpen(x, y1 - 4)) for (let k = 0; k < 18; k++) { const an = k / 18 * TAU; dot(x + Math.cos(an) * q * 30 * zs(z) * px, y1 + Math.sin(an) * q * 9 * zs(z) * px, 1.3 * zs(z) * px, h, a * 0.7 * (1 - q)); } } }
    } else if (g.k === 'jelly') { // かさは、きゅっと縮んで、ふわっとひらく
      for (let j = 0; j < 4; j++) {
        const s = U * (0.42 - 0.075 * j), v = e / g.dur, x = W * (0.5 + g.side * (0.24 - 0.17 * j)) + Math.sin(e * 0.13 + j * 2) * U * 0.35, y = lerp(HZ + H * (0.24 - 0.03 * j), HZ - H * (0.12 + 0.03 * (j % 2)), ease(v)) - Math.sin(e * 0.75 - 0.6 + j * 1.9) * U * 0.035, h = [196, 286, 182, 330][(j + g.sd) % 4], f = e * 0.75 + j * 1.9, pl = (q) => { const t = f - q; return 0.5 - 0.5 * Math.cos(t + 0.55 * Math.sin(t)); }, tilt = 0.15 * Math.sin(e * 0.2 + j), ct = Math.cos(tilt), st = Math.sin(tilt), G2 = (u, w) => [x + u * ct - w * st, y + u * st + w * ct];
        const prof = (k) => { const p = pl(k * 0.9); return [s * Math.sin(k * 1.62) * (1 - 0.24 * p * k), -s * (0.62 + 0.18 * pl(0.2)) * Math.cos(k * 1.5) + s * 0.1 * p * k * k]; };
        dot(x, y - s * 0.25, s * 0.55, h, a * 0.3, 60);
        for (let i = 0, n = Math.round(420 * eco); i < n; i++) { const rib = i % 5 < 2, th = rib ? Math.floor(hh(i, 5) * 16) / 16 * TAU : hh(i, 5) * TAU, k = i % 5 === 4 ? 0.97 : Math.sqrt(hh(i, 6)), [r0, y0] = prof(k), q = G2(Math.cos(th) * r0, y0 + Math.sin(th) * r0 * 0.2); dot(q[0], q[1], (0.75 + 0.5 * hh(i, 7)) * px, h, a * (0.34 + 0.16 * Math.sin(th) + (rib ? 0.14 : 0) + (k > 0.95 ? 0.2 : 0)) * clamp(s / U * 1.7, 0.4, 0.75), 74); }
        for (let q = 0; q < 13; q++) { const an = q / 13 * TAU, [r1, y1] = prof(1), ln = s * (1.6 + hh(q, 8 + j)), n = Math.round(34 * eco); for (let k = 0; k < n; k++) { const d = k / n, w = (Math.sin(e * 0.8 - d * 3 + q * 1.7) * 0.13 + Math.sin(e * 0.45 - d * 1.5 + q) * 0.1) * s * d * 1.7, p = G2(Math.cos(an) * r1 * (1 - 0.3 * d) + w, y1 + Math.sin(an) * r1 * 0.2 + d * ln); dot(p[0], p[1], (1 - 0.45 * d) * px, h, a * 0.42 * (1 - d), 80); } }
      }
    } else if (g.k === 'aurora') { // 奥の広間に、すその明るい光の幕
      const n = Math.round(150 * eco); for (let k = 0; k < 3; k++) for (let i = 0; i < n; i++) { const u = i / n, x = W * (0.14 + 0.72 * u) + Math.sin(u * 7 + e * 0.14 + k * 2) * W * 0.03, y = HZ + H * (0.02 - 0.05 * k) + Math.sin(u * 5.5 + e * 0.11 + k * 1.9) * H * 0.035, b = (0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(u * 9 - e * 0.25 + k * 2.4), 1.5)) * Math.sin(Math.PI * u) * a, l = H * (0.19 + 0.05 * Math.sin(u * 11 + e * 0.2 + k)), h = [160, 192, 276][k]; c.globalAlpha = Math.min(1, 0.17 * b); const w = W * 0.72 / n * 2.6; c.drawImage(sprite(h, 85, 62), x - w, y - l, w * 2, l * 1.25); for (let j = 0; j < 3; j++) { const v = (hh(i * 3 + j, k) + e * 0.025) % 1; dot(x + (hh(i, j + 9) - 0.5) * W * 0.012, y - l * 0.9 * v, (0.8 + 0.7 * hh(i + j, 11)) * px, h, b * (1 - v) * 0.75, 80); } }
    } else if (g.k === 'fish') { // 川をさかのぼるように、宙を泳ぐ光の魚
      const n = Math.round(15 * (eco < 1 ? 0.6 : 1)); for (let j = 0; j < n; j++) {
        const P0 = (tt) => { const v = clamp((tt - 1.1 * hh(j, 1) * 6) / 24, 0, 1), q = v * 1.3 - 0.15; return [W * (g.side > 0 ? q : 1 - q), HZ + H * (0.2 - 0.3 * q + 0.09 * Math.sin(q * 7 + g.sd) + 0.2 * (hh(j, 2) - 0.5) + 0.02 * Math.sin(tt * 0.8 + j))]; };
        const [x, y] = P0(e), [x2, y2] = P0(e + 0.4), an = Math.atan2(y2 - y, x2 - x || g.side), L0 = U * (0.17 + 0.13 * hh(j, 3)), h = [30, 48, 196, 330, 182][(j + g.sd) % 5], ct = Math.cos(an), st = Math.sin(an);
        dot(x, y, L0 * 0.3, h, a * 0.3, 62);
        for (let i = 0, m = Math.round(74 * eco); i < m; i++) { const u = hh(i, 12), v = hh(i, 13) * 2 - 1, tail = i % 4 === 0, bend = Math.sin(e * 2.1 - u * 3 + j) * L0 * 0.13 * u * u; let bx, by; if (!tail) { bx = (0.5 - u) * L0; by = v * L0 * 0.15 * Math.sin(Math.PI * Math.pow(Math.min(1, u * 0.93 + 0.05), 0.7)) + bend; } else { const q = hh(i, 14); bx = -(0.48 + 0.42 * q) * L0; by = v * L0 * 0.2 * q + Math.sin(e * 2.1 - 3 - q * 1.4 + j) * L0 * 0.17 * (0.7 + q); } dot(x + bx * ct - by * st, y + bx * st + by * ct, (tail ? 0.7 : 1) * px, h, a * (tail ? 0.26 : 0.32), 70); }
      }
    } else if (g.k === 'fluff') { // 風にのって、横へ流れていく綿毛
      const n = Math.round(46 * eco); for (let j = 0; j < n; j++) { const v = (e * (0.028 + 0.02 * hh(j, 1)) + hh(j, 2)) % 1, x = W * (g.side > 0 ? v * 1.2 - 0.1 : 1.1 - v * 1.2), y = H * (0.18 + 0.68 * hh(j, 3)) + Math.sin(e * 0.5 + j * 1.7) * U * 0.18 - v * U * 0.4, s = U * (0.05 + 0.07 * hh(j, 4) * hh(j, 4)), al = a * Math.sin(Math.PI * v), tl = 0.3 * Math.sin(e * 0.6 + j), h = [48, 196, 182, 318][j % 4]; for (let k = 0; k < 13; k++) { const an = -Math.PI * (0.08 + 0.84 * k / 12) + tl; for (let i = 1; i < 5; i++) dot(x + Math.cos(an) * s * i / 4, y + Math.sin(an) * s * i / 4, (i === 4 ? 0.95 : 0.55) * px, h, al * (i === 4 ? 0.75 : 0.3), 86); } for (let i = 0; i < 5; i++) dot(x - Math.sin(tl) * s * i * 0.2, y + s * i * 0.2, 0.7 * px, h, al * 0.5, 80); }
    } else if (g.k === 'lotus') { // 光の川の上に、大きな花がひらき、粒になってのぼっていく
      const z = 0.42, x = riverX(z), y0 = zy(z), op = ease((e - 2) / 11), up = ease((e - 20) / 12), R0 = U * (W / H < 0.9 ? 1.2 : 1); dot(x, y0 - R0 * 0.1, R0 * 0.75, g.hue, a * 0.3, 60);
      for (let q = 0; q < 3; q++) for (let p = 0; p < 9; p++) { const an = (p + q * 0.5) / 9 * TAU + e * 0.012, rise = lerp(1.35, 0.22 + 0.36 * q, op), ln = R0 * (1 - 0.2 * q); for (let i = 0, m = Math.round(64 * eco); i < m; i++) { const id = i + p * 70 + q * 700, t = Math.sqrt(hh(id, 1)), w = (hh(id, 2) * 2 - 1), rim = i % 3 === 0, ww = (rim ? Math.sign(w) : w) * 0.24 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 0.86 + 0.08)), 0.8), el = rise * (0.7 + 0.5 * t), fr = Math.cos(el) * t * ln, hg = Math.sin(el) * t * ln * 0.8, u = up * (0.4 + 1.2 * hh(id, 3)); dot(x + Math.cos(an) * fr - Math.sin(an) * ww * ln + Math.sin(e * 0.5 + id) * u * U * 0.2, y0 + (Math.sin(an) * fr + Math.cos(an) * ww * ln) * 0.36 - hg - u * U * 1.1, (0.8 + 0.5 * hh(id, 4)) * px, g.hue + 30 * t - 12 * q, a * (0.05 + 0.6 * t * t * t) * (rim ? 0.8 : 0.4) * (0.75 + 0.25 * Math.sin(an)) * (1 - 0.75 * clamp(u, 0, 1)), 80); } }
      for (let i = 0; i < 60 * eco; i++) { const an = hh(i, 20) * TAU, r0 = R0 * 0.16 * Math.sqrt(hh(i, 21)); dot(x + Math.cos(an) * r0, y0 - R0 * 0.16 + Math.sin(an) * r0 * 0.4 - (0.3 + 0.3 * hh(i, 22)) * R0 * 0.2 - up * U * hh(i, 23), 0.9 * px, 48, a * op * 0.35 * (1 - up), 76); }
    } else if (g.k === 'ring') { // 足もとから、光の輪がゆっくり、いくつもひろがる。通った所の花が、ひと息ずつ明るくなる
      const x0 = riverX(0.45), y0 = zy(0.45); for (let k = 0; k < 5; k++) { const q = (e - 1 - k * 3.4) / 11; if (q < 0 || q > 1) continue; const rr = W * 0.62 * (q * 0.6 + q * q * 0.4), n = Math.round(260 * eco), al = a * Math.sin(Math.PI * Math.min(1, q * 1.1 + 0.06)); for (let i = 0; i < n; i++) { const an = i / n * TAU, w = 1 + 0.012 * Math.sin(an * 3 + e * 0.6), x = x0 + Math.cos(an) * rr * w, y = y0 + Math.sin(an) * rr * 0.3 * w; if (y < HZ || y > H + 5 || !inOpen(x, y - 3)) continue; dot(x, y + Math.sin(e * 1.3 + i) * 1.5, (0.8 + 0.6 * hh(i, k)) * px * zs(clamp((y - HZ) / (H - HZ), 0, 1)), g.hue + k * 14, al * (0.42 + 0.3 * hh(i, k + 5)), 78); } for (const f of FL) { const d = Math.hypot(f.x - x0, (zy(f.z) - y0) / 0.3); if (Math.abs(d - rr) < U * 0.25) f.boost = Math.max(f.boost, 0.55 * a); } }
    } else { // 光の木：根もとから枝がのび、葉がともり、やがて葉は蛍のように舞い上がる
      const y0 = zy(g.z), s = U * (W / H < 0.9 ? 0.85 : 0.98), gr = e / 13, fl2 = ease((e - 24) / 13); dot(g.x, y0 - s * 1.5, s * 0.8, 170, a * 0.24 * ease(gr), 60);
      for (let i = 0; i < g.pts.length; i++) { if (eco < 1 && i % 2) continue; const p = g.pts[i], b = ease((gr - p.o) / 0.12); if (b <= 0) continue; const sw = Math.sin(e * 0.5 + p.y * 1.2) * 0.022 * p.y * p.y, u = p.leaf ? fl2 * (0.3 + 1.2 * p.h) : 0; dot(g.x + (p.x + sw) * s + (p.leaf ? Math.sin(e * 0.6 + p.ph) * u * U * 0.5 : 0), y0 + p.y * s - u * U * 0.9, p.s * (p.leaf ? 1.25 : 1.05) * px, p.leaf ? 150 + 60 * p.h : 48, a * b * (p.leaf ? (0.5 + 0.22 * Math.sin(e * 0.9 + p.ph)) * (1 - 0.6 * clamp(u, 0, 1)) : 0.42 * (1 - 0.5 * fl2)), p.leaf ? 78 : 70); }
    }
    c.restore();
  }
  function stepGift() { if (gift) { if (T - gift.t0 > gift.dur) { gift = null; giftNext = T + R(9, 20); } } else if (T > giftNext) giftStart(); }

  function render() {
    dirty = false;
    cx.setTransform(1, 0, 0, 1, 0, 0); cx.drawImage(BG0, 0, 0); cx.drawImage(BG, 0, 0);
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawCrystals(cx, true); // 奥の広間の、遠い結晶
    if (gift && gift.k === 'aurora') drawGift(cx, false);
    drawRiver(cx);
    drawGlows(cx);
    drawMush(cx);
    if (gift && (gift.k === 'tree' || gift.k === 'lotus' || gift.k === 'ring')) drawGift(cx, false);
    for (const f of FL) drawFlower(cx, f);
    if (gift && (gift.k === 'rain' || gift.k === 'jelly' || gift.k === 'fish')) drawGift(cx, false);
    // 手前の岩（天井と壁）と、そこに光る鉱石
    cx.setTransform(1, 0, 0, 1, 0, 0); cx.drawImage(FRONT, 0, 0); cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawCrystals(cx, false);
    drawDrops(cx);
    drawAir(cx);
    drawButterflies(cx);
    drawGift(cx, true);
  }

  // =====================================================================
  // 動き
  // =====================================================================
  function update(dt) {
    for (const f of FL) {
      const age = T - f.t0;
      if (f.g < 1) f.g = clamp(age / 3.2, 0, 1);
      if (f.g >= 1 && f.b < 1) { const was = f.b; f.b = clamp(f.b + dt / 2.6, 0, 1); if (was < 0.5 && f.b >= 0.5) emit('bloom', f.hue); }
      f.boost *= Math.exp(-dt / 1.8);
      if (f.dying) f.fade = Math.max(0, f.fade - dt / 6);
    }
    for (let i = FL.length - 1; i >= 0; i--) if (FL[i].fade <= 0) FL.splice(i, 1);
    // 胞子：舞い上がって、ゆっくり落ち、ときどき芽を出す
    for (const p of SPORE) {
      p.age += dt; p.vy += (p.age < 1.2 ? -12 : 14) * dt; p.vx += Math.sin(T * 1.3 + p.ph) * 6 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.seed && p.age > 2 && p.y >= p.gy) { p.age = p.life; const z = clamp((p.gy - HZ) / (H - HZ), 0.05, 1); if (FL.length < 60) addFlower(p.x, z, false); }
    }
    for (let i = SPORE.length - 1; i >= 0; i--) if (SPORE[i].age >= SPORE[i].life) SPORE.splice(i, 1);
    for (const p of FIRE) { p.a += p.turn * dt; p.x += Math.cos(p.a) * p.v * dt; p.y += Math.sin(p.a) * p.v * dt * 0.6; if (p.x < -20) p.x = W + 20; if (p.x > W + 20) p.x = -20; if (p.y < HZ - H * 0.1) p.a = Math.abs(p.a); if (p.y > H - 20) p.a = -Math.abs(p.a); if (Math.random() < dt * 0.4) p.turn = R(-1, 1); }
    stepRiver(dt);
    for (const p of MOTES) { p.y -= p.v * dt; p.x += Math.sin(T * 0.3 + p.ph) * 4 * dt; if (p.y < -10) { p.y = H + 10; p.x = R(0, W); } }
    // 庭じゅうの花が、左から右へ順に明るくなる
    if (T > waveNext) { waveT = T; waveNext = T + R(34, 55); emit('wave'); }
    // 光る蝶
    stepButterflies(dt);
    stepCrystals(); stepDrops(dt); stepGift();
    // 花は、ひとりでに、前より頻繁に芽吹く（数が多すぎると、いちばん古い花から眠る）
    if (T > autoNext) {
      const alive = FL.filter((q) => !q.dying).length;
      autoNext = T + (alive < 22 ? R(2.2, 3.8) : R(3.6, 6.2));
      autoSprout();
    }
  }
  // ひらけた地面の、花の咲ける場所（岩の裏と、光の川のまん中はさける）
  function openSpot() {
    for (let k = 0; k < 14; k++) {
      const z = Math.pow(Math.random(), 0.75) * 0.9 + 0.08, y = zy(z), rI = clamp(Math.round(y / 4), 0, OPEN_L.length - 1), x = R(OPEN_L[rI] + U * 0.25, OPEN_R[rI] - U * 0.25);
      if (Math.abs(x - riverX(z)) < riverW(z) * 0.45) continue;
      if (inOpen(x, y - zs(z) * U * 1.4, U * 0.1)) return [x, z];
    }
    return null;
  }
  function autoSprout() { const sp = openSpot(); if (sp) addFlower(sp[0], sp[1], false); }
  function puff(f, n) {
    const { x, y } = headPos(f);
    for (let i = 0; i < n; i++) SPORE.push({ x, y, vx: R(-30, 30), vy: R(-50, -10), age: 0, life: R(3, 6), r: R(0.6, 1.3), hue: f.hue + R(-10, 10), ph: R(0, TAU), seed: i < 2 && Math.random() < 0.45, gy: zy(clamp(f.z + R(-0.15, 0.15), 0.05, 1)) });
    if (SPORE.length > 300) SPORE.splice(0, SPORE.length - 300);
  }

  // =====================================================================
  // 触れる
  // =====================================================================
  function hitFlower(px, py) {
    let best = null, bd = 1e9;
    for (const f of FL) { if (f.b < 0.6 || f.dying) continue; const { x, y, s } = headPos(f), hx = x + (f.kind === 'bell' ? s * 0.25 : 0), d = Math.hypot(px - hx, py - y); if (d < s * 0.42 && d < bd) { bd = d; best = f; } }
    return best;
  }
  function touch(px, py) {
    const f = hitFlower(px, py);
    if (f) { f.boost = 1; puff(f, 18); emit('touch', f.hue); dirty = true; return; }
    // 結晶に触れると、その先に、やわらかな光がともる
    for (const C of CRYS) { if (C.far) continue; const gx = C.x + C.nx * C.size * 0.4, gy = C.y + C.ny * C.size * 0.4; if (Math.hypot(px - gx, py - gy) < C.size * 0.9) { if (T - C.glT > 3.2) C.glT = T; emit('crystal', C.hue); dirty = true; return; } }
    if (py < HZ + H * 0.01 || !inOpen(px, py)) { // 奥の暗がりや岩肌：光の粒が少し寄ってくる
      for (let i = 0; i < 6; i++) SPORE.push({ x: px + R(-20, 20), y: py + R(-20, 20), vx: R(-15, 15), vy: R(-10, 10), age: 0, life: R(2, 3.5), r: R(0.5, 1), hue: 196, ph: R(0, TAU), seed: false, gy: H });
      return;
    }
    const z = clamp((py - HZ) / (H - HZ), 0.05, 1);
    addFlower(px, z, paused); dirty = true;
  }
  cv.addEventListener('pointerdown', (e) => { if (e.button && e.button !== 0) return; touch(e.clientX, e.clientY); });

  // =====================================================================
  // ボタン
  // =====================================================================
  let notice = null;
  function showNotice(msg, ms) { const n = $('notice'); if (!n) return; n.textContent = msg; n.classList.add('on'); clearTimeout(notice); notice = setTimeout(() => n.classList.remove('on'), ms || 8000); }
  const pauseBtn = $('pause');
  const setPaused = (v) => { paused = v; if (pauseBtn) { pauseBtn.setAttribute('aria-pressed', String(v)); pauseBtn.textContent = v ? L('動きを再開する', 'Resume') : L('動きを止める', 'Pause'); } last = 0; dirty = true; };
  if (pauseBtn) pauseBtn.addEventListener('click', () => setPaused(!paused));
  const addBtn = $('add'); if (addBtn) addBtn.addEventListener('click', () => { const sp = openSpot() || [W * 0.5, 0.6]; const f = addFlower(sp[0], sp[1], paused); if (paused) { f.g = f.b = 1; } dirty = true; });
  const speedBtn = $('speed');
  if (speedBtn) speedBtn.addEventListener('click', () => { const SP = [1, 1.25, 1.5, 2]; speed = SP[(SP.indexOf(speed) + 1) % SP.length]; speedBtn.textContent = speed === 1 ? L('速さ：ふつう', 'Speed: normal') : L(`速さ：×${speed}`, `Speed: ×${speed}`); speedBtn.setAttribute('aria-pressed', String(speed !== 1)); });
  const restart = $('restart'); if (restart) restart.addEventListener('click', () => { seed(); dirty = true; });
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
    U = W / H < 0.9 ? W / 4.2 : Math.min(W, H * 1.2) / 6.2; HZ = H * (W / H < 0.9 ? 0.44 : 0.4);
    if (ow > 1) for (const f of FL) f.x = f.x / ow * W;
    void oh;
    buildBG(); seedDrops(); seedMush(); seedCrystals(); if (!RIV.length) seedRiver(); dirty = true;
  }
  function seed() {
    FL.length = 0; SPORE.length = 0; FIRE.length = 0; MOTES.length = 0; BUT.length = 0; DUST.length = 0; T = 0; waveT = -99; waveNext = 22; butNext = 9; autoNext = 3; gift = null; giftBag = []; giftNext = R(8, 14);
    const spots = [[0.18, 0.55, 'cup'], [0.3, 0.8, 'bell'], [0.46, 0.35, 'star'], [0.6, 0.7, 'spike'], [0.74, 0.5, 'orb'], [0.86, 0.85, 'cup'], [0.1, 0.9, 'star'], [0.55, 0.95, 'bell'], [0.38, 0.62, 'orb'], [0.7, 0.25, 'cup'], [0.25, 0.3, 'spike']];
    for (const [x, z, kd] of spots) { const zz = clamp(z + R(-0.05, 0.05), 0.05, 1), rI = clamp(Math.round(zy(zz) / 4), 0, OPEN_L.length - 1); addFlower(clamp(W * (x + R(-0.03, 0.03)), OPEN_L[rI] + U * 0.3, OPEN_R[rI] - U * 0.3), zz, true, kd); }
    for (let i = 0; i < 16; i++) FIRE.push({ x: R(0, W), y: R(HZ - H * 0.05, H * 0.9), a: R(0, TAU), v: R(8, 22), turn: R(-1, 1), sp: R(0.6, 1.4), ph: R(0, TAU), r: R(0.7, 1.3), hue: pick([96, 150, 182]) });
    seedRiver();
    for (let i = 0; i < 50; i++) MOTES.push({ x: R(0, W), y: R(0, H), v: R(3, 10), ph: R(0, TAU), r: R(0.6, 1.4), hue: pick([196, 196, 182, 276, 44]) });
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
    setPaused(true); T = 8; render();
    showNotice(L('動きを減らす設定に合わせて、止めた状態で表示しています。触れると花は咲きます。「動きを再開する」で動きます。', 'Shown paused to match your reduced-motion setting. Touching still makes flowers bloom. Press “Resume” to start.'), 12000);
  } else {
    setPaused(false);
    showNotice(L('結晶の光る洞窟の奥の、光る花の庭です。何も記録しません。', 'A garden of glowing flowers deep in a cave of crystals. Nothing is recorded.'), 9000);
  }
  requestAnimationFrame(frame);
})();
