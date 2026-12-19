// 吉岡美術館 静寂の棟 S-03 誰にも届かない灯台：WebGL が使えない・途中で失われたときの、軽い 2D の絵
// 以前は WebGL が使えないと、紫のぼんやりした下地だけが映っていた。その代わりに、星のまたたく夜の海と灯台を 2D で描く。
// ・ふだん（WebGL が動いているとき）は何もしない。body に no-gl がついたときだけ動く
// ・外部の読み込み・保存・通信はしない。点滅はしない（星は数秒かけてゆっくり明るさが揺れる）
// ・「動きを止める」と prefers-reduced-motion では、絵を止める
(function () {
  'use strict';
  const D = document, B = D.body, G = window;
  const box = D.getElementById('fallback');
  if (!box || !B) return;
  const reduce = !!(G.matchMedia && G.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const TAU = Math.PI * 2;
  let cv = null, x = null, W = 0, H = 0, dpr = 1, stars = [], T = 0, last = 0, drawn = false;
  function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  function setup() {
    cv = D.createElement('canvas'); cv.setAttribute('aria-hidden', 'true'); cv.className = 'lh-fb';
    box.appendChild(cv); x = cv.getContext('2d');
    resize(); G.addEventListener('resize', resize);
  }
  function resize() {
    if (!cv) return;
    W = Math.max(1, G.innerWidth); H = Math.max(1, G.innerHeight); dpr = Math.min(G.devicePixelRatio || 1, 2);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    const r = rng(7); stars = [];
    const n = Math.round(W * H / 2600);
    for (let i = 0; i < n; i++) {
      const big = r();
      stars.push({ x: r() * W, y: r() * H * 0.62, s: big > 0.985 ? 2.2 + r() * 1.6 : big > 0.9 ? 1.1 + r() * 0.8 : 0.35 + r() * 0.6, h: r(), w: 0.7 + 1.1 * r(), ph: r() * TAU });
    }
    drawn = false;
  }
  const tint = (h) => (h < 0.33 ? [190, 210, 255] : h < 0.8 ? [255, 250, 242] : [255, 214, 160]);
  function draw() {
    const hz = H * 0.6, lx = W * (W / H < 1 ? 0.7 : 0.78), ly = hz - H * 0.02, th = H * 0.27;
    x.setTransform(dpr, 0, 0, dpr, 0, 0);
    let g = x.createLinearGradient(0, 0, 0, hz); g.addColorStop(0, '#03061a'); g.addColorStop(0.7, '#0b1636'); g.addColorStop(1, '#1b2648');
    x.fillStyle = g; x.fillRect(0, 0, W, hz);
    // 天の川
    x.save(); x.translate(W * 0.55, hz * 0.4); x.rotate(-0.5);
    g = x.createLinearGradient(0, -H * 0.12, 0, H * 0.12); g.addColorStop(0, 'rgba(120,140,200,0)'); g.addColorStop(0.5, 'rgba(170,175,215,.10)'); g.addColorStop(1, 'rgba(120,140,200,0)');
    x.fillStyle = g; x.fillRect(-W, -H * 0.12, W * 2, H * 0.24); x.restore();
    // 星：大きさも色もさまざま。数秒かけて明るさがゆっくり揺れる
    for (const s of stars) {
      const tw = 0.62 + 0.3 * Math.sin(T * s.w + s.ph);
      const [r, gg, b] = tint(s.h);
      if (s.s > 2) {
        const gr = x.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.s * 5);
        gr.addColorStop(0, `rgba(${r},${gg},${b},${(0.55 * tw).toFixed(3)})`); gr.addColorStop(1, `rgba(${r},${gg},${b},0)`);
        x.fillStyle = gr; x.fillRect(s.x - s.s * 5, s.y - s.s * 5, s.s * 10, s.s * 10);
        x.strokeStyle = `rgba(${r},${gg},${b},${(0.28 * tw).toFixed(3)})`; x.lineWidth = 0.7;
        x.beginPath(); x.moveTo(s.x - s.s * 6, s.y); x.lineTo(s.x + s.s * 6, s.y); x.moveTo(s.x, s.y - s.s * 6); x.lineTo(s.x, s.y + s.s * 6); x.stroke();
      }
      x.fillStyle = `rgba(${r},${gg},${b},${(Math.min(1, 0.35 + s.s * 0.35) * tw).toFixed(3)})`;
      x.beginPath(); x.arc(s.x, s.y, s.s * 0.7, 0, TAU); x.fill();
    }
    // 月
    const mx = W * 0.25, my = hz * 0.32, mr = Math.min(W, H) * 0.035;
    g = x.createRadialGradient(mx, my, mr, mx, my, mr * 9); g.addColorStop(0, 'rgba(200,210,240,.22)'); g.addColorStop(1, 'rgba(200,210,240,0)');
    x.fillStyle = g; x.fillRect(mx - mr * 9, my - mr * 9, mr * 18, mr * 18);
    x.fillStyle = '#f3ecd8'; x.beginPath(); x.arc(mx, my, mr, 0, TAU); x.fill();
    // 海と、月の道
    g = x.createLinearGradient(0, hz, 0, H); g.addColorStop(0, '#16213f'); g.addColorStop(1, '#03060f');
    x.fillStyle = g; x.fillRect(0, hz, W, H - hz);
    for (let i = 0; i < 40; i++) {
      const u = i / 40, y = hz + (H - hz) * u * u, wv = Math.sin(T * 0.6 + i * 1.7) * 6 * (0.3 + u);
      x.fillStyle = `rgba(240,232,200,${(0.18 * (1 - u * 0.6)).toFixed(3)})`;
      x.fillRect(mx - (8 + 60 * u) + wv, y, 16 + 120 * u, 1 + 2 * u);
    }
    // 岬（月に向いた縁の青い光、岩の段、灯のあたたかい照り返し、海に映る暗い影）
    const ct = ly, cl = Math.min(W * 0.56, lx - th * 0.95), wl = hz + H * 0.075, cm = cl + (lx - cl) * 0.6;
    x.save(); x.globalAlpha = 0.55; x.fillStyle = '#04060c';
    x.beginPath(); x.moveTo(cl, wl); x.quadraticCurveTo(cl + (lx - cl) * 0.4, wl + (wl - ct) * 0.9, lx, wl + (wl - ct) * 1.1); x.lineTo(W, wl + (wl - ct) * 1.05); x.lineTo(W, wl); x.closePath(); x.fill(); x.restore();
    const capePath = () => { x.beginPath(); x.moveTo(cl, wl); x.bezierCurveTo(cl + (lx - cl) * 0.22, wl - H * 0.01, cl + (lx - cl) * 0.36, ct + H * 0.012, cm, ct + H * 0.004); x.quadraticCurveTo(lx, ct - H * 0.004, lx + th * 0.3, ct); x.quadraticCurveTo(W * 0.92, ct - H * 0.004, W, ct + H * 0.01); x.lineTo(W, wl + H * 0.004); x.closePath(); };
    g = x.createLinearGradient(0, ct, 0, wl); g.addColorStop(0, '#1c2233'); g.addColorStop(0.35, '#121725'); g.addColorStop(1, '#070a12');
    x.fillStyle = g; capePath(); x.fill();
    x.save(); capePath(); x.clip();
    for (let i = 0; i < 7; i++) { const yy = ct + (wl - ct) * (0.18 + i * 0.12); x.fillStyle = `rgba(0,0,0,${0.16 + 0.03 * (i % 3)})`; x.beginPath(); x.ellipse(cl + (W - cl) * (0.4 + 0.1 * Math.sin(i * 2.1)), yy, W * 0.28, H * 0.006, 0.02 * Math.sin(i), 0, TAU); x.fill(); }
    g = x.createRadialGradient(lx - th * 0.3, ct, 0, lx - th * 0.3, ct, th * 0.6); g.addColorStop(0, 'rgba(255,170,90,.16)'); g.addColorStop(1, 'rgba(255,150,80,0)');
    x.fillStyle = g; x.fillRect(lx - th, ct - th * 0.2, th * 1.6, th);
    x.restore();
    x.strokeStyle = 'rgba(120,140,190,.2)'; x.lineWidth = 2; x.beginPath(); x.moveTo(cl + W * 0.01, wl - H * 0.004); x.bezierCurveTo(cl + (lx - cl) * 0.22, wl - H * 0.013, cl + (lx - cl) * 0.36, ct + H * 0.01, cm, ct + H * 0.003); x.stroke();
    // 波打ち際の泡（ゆっくり）
    x.fillStyle = 'rgba(150,165,200,.09)';
    for (let i = 0; i < 18; i++) { const u = i / 17, xx = cl + (W - cl) * u; x.beginPath(); x.ellipse(xx + Math.sin(T * 0.3 + i) * 3, wl + 1, W * (0.012 + 0.012 * ((i * 7) % 5) / 5), 1.2 + ((i * 3) % 4) * 0.5, 0, 0, TAU); x.fill(); }
    // 灯台守の家（あたたかい窓）
    const hx = cm + (lx - cm) * 0.25, hw = th * 0.19, hh = th * 0.12, hy = ct + H * 0.004;
    x.fillStyle = '#20232c'; x.fillRect(hx - hw / 2, hy - hh, hw, hh);
    x.fillStyle = '#12141b'; x.beginPath(); x.moveTo(hx - hw * 0.62, hy - hh); x.lineTo(hx, hy - hh * 1.75); x.lineTo(hx + hw * 0.62, hy - hh); x.closePath(); x.fill();
    x.fillStyle = '#ffbf6e'; x.fillRect(hx - hw * 0.32, hy - hh * 0.72, hw * 0.18, hh * 0.32); x.fillRect(hx + hw * 0.14, hy - hh * 0.72, hw * 0.18, hh * 0.32);
    x.save(); x.globalCompositeOperation = 'lighter';
    g = x.createRadialGradient(hx, hy - hh * 0.5, 0, hx, hy - hh * 0.5, hw * 1.4); g.addColorStop(0, 'rgba(255,170,90,.22)'); g.addColorStop(1, 'rgba(255,150,80,0)');
    x.fillStyle = g; x.fillRect(hx - hw * 1.4, hy - hh * 2, hw * 2.8, hh * 3);
    // 海に映る窓のあかり
    for (const wx of [hx - hw * 0.23, hx + hw * 0.23, lx]) { g = x.createLinearGradient(0, wl, 0, wl + H * 0.08); g.addColorStop(0, 'rgba(255,175,100,.22)'); g.addColorStop(1, 'rgba(255,175,100,0)'); x.fillStyle = g; x.fillRect(wx - 1.5 + Math.sin(T * 0.8 + wx) * 1.2, wl, 3, H * 0.08); }
    // 小道の三つの灯
    for (let i = 0; i < 3; i++) { const u = 0.2 + i * 0.2, px = cm - (cm - cl) * u, py = ct + (wl - ct) * u * u * 0.9 - 2; g = x.createRadialGradient(px, py - 3, 0, px, py - 3, 9); g.addColorStop(0, 'rgba(255,210,150,.75)'); g.addColorStop(1, 'rgba(255,160,80,0)'); x.fillStyle = g; x.fillRect(px - 9, py - 12, 18, 18); }
    x.restore();
    // 遠くの船（ゆっくり横切る。丸窓のあかり）
    const sp = ((T / 70) % 1.6) - 0.3;
    if (sp > -0.1 && sp < 1.1) {
      const sx = W * sp, sy = hz - 1, sw = Math.min(W, H) * 0.06;
      x.fillStyle = '#0b0e18'; x.beginPath(); x.moveTo(sx - sw / 2, sy - sw * 0.1); x.lineTo(sx + sw / 2, sy - sw * 0.1); x.lineTo(sx + sw * 0.44, sy); x.lineTo(sx - sw * 0.44, sy); x.closePath(); x.fill();
      x.fillRect(sx - sw * 0.22, sy - sw * 0.2, sw * 0.44, sw * 0.1); x.fillRect(sx - sw * 0.05, sy - sw * 0.3, sw * 0.08, sw * 0.1);
      x.fillStyle = '#ffbe73'; for (let i = -5; i <= 5; i++) if ((i * 7 + 3) % 4) x.fillRect(sx + i * sw * 0.07 - 0.8, sy - sw * 0.065, 1.6, 1.6);
      x.save(); x.globalCompositeOperation = 'lighter'; g = x.createRadialGradient(sx, sy - sw * 0.1, 0, sx, sy - sw * 0.1, sw * 0.7); g.addColorStop(0, 'rgba(255,170,90,.18)'); g.addColorStop(1, 'rgba(255,150,80,0)'); x.fillStyle = g; x.fillRect(sx - sw, sy - sw, sw * 2, sw * 2); x.restore();
    }
    // 光の帯（ゆっくり回る）
    const ang = T * 0.42, k = Math.cos(ang), bw = th * 0.05;
    x.save(); x.globalCompositeOperation = 'lighter';
    const len = W * 0.9 * Math.abs(k), dir = k >= 0 ? -1 : 1;
    g = x.createLinearGradient(lx, 0, lx + dir * len, 0); g.addColorStop(0, 'rgba(255,225,170,.32)'); g.addColorStop(1, 'rgba(255,225,170,0)');
    x.fillStyle = g; x.beginPath(); x.moveTo(lx, ly - th - bw * 0.3); x.lineTo(lx + dir * len, ly - th - bw * 3); x.lineTo(lx + dir * len, ly - th + bw * 3); x.lineTo(lx, ly - th + bw * 0.3); x.closePath(); x.fill();
    const gl = 0.6 + 0.4 * Math.exp(-Math.pow(Math.atan2(Math.sin(ang), Math.cos(ang)) - Math.PI / 2, 2) * 1.4);
    g = x.createRadialGradient(lx, ly - th, 0, lx, ly - th, th * 0.5); g.addColorStop(0, `rgba(255,220,160,${(0.55 * gl).toFixed(3)})`); g.addColorStop(1, 'rgba(255,200,140,0)');
    x.fillStyle = g; x.fillRect(lx - th * 0.5, ly - th * 1.5, th, th);
    x.restore();
    // 塔：月の側は青白く、影の側は夜にとける。上ほど灯のあたたかい色を受ける
    const bwid = th * 0.09, twid = th * 0.065;
    const tower = () => { x.beginPath(); x.moveTo(lx - bwid, ly); x.lineTo(lx - twid, ly - th * 0.9); x.lineTo(lx + twid, ly - th * 0.9); x.lineTo(lx + bwid, ly); x.closePath(); };
    g = x.createLinearGradient(lx - bwid, 0, lx + bwid, 0); g.addColorStop(0, '#c9cfe0'); g.addColorStop(0.35, '#d8d6d2'); g.addColorStop(0.7, '#7d8194'); g.addColorStop(1, '#262a3a');
    x.fillStyle = g; tower(); x.fill();
    x.save(); tower(); x.clip();
    g = x.createLinearGradient(0, ly - th * 0.9, 0, ly); g.addColorStop(0, 'rgba(255,190,120,.28)'); g.addColorStop(0.35, 'rgba(255,190,120,0)'); g.addColorStop(0.85, 'rgba(10,14,28,0)'); g.addColorStop(1, 'rgba(10,14,28,.45)');
    x.fillStyle = g; x.fillRect(lx - bwid, ly - th, bwid * 2, th);
    x.fillStyle = 'rgba(0,0,0,.06)'; for (let i = 1; i < 24; i++) x.fillRect(lx - bwid, ly - th * 0.9 * i / 24, bwid * 2, 1);
    x.restore();
    x.fillStyle = 'rgba(128,28,26,.88)'; x.beginPath(); const y1 = ly - th * 0.63, y2 = ly - th * 0.76, w1 = bwid + (twid - bwid) * 0.7, w2 = bwid + (twid - bwid) * 0.84;
    x.moveTo(lx - w1, y1); x.lineTo(lx - w2, y2); x.lineTo(lx + w2, y2); x.lineTo(lx + w1, y1); x.closePath(); x.fill();
    x.fillStyle = '#ffc47e'; x.fillRect(lx - twid * 0.18, ly - th * 0.5, twid * 0.36, th * 0.04);
    x.fillStyle = '#5a3420'; x.fillRect(lx - twid * 0.25, ly - th * 0.06, twid * 0.5, th * 0.06);
    x.fillStyle = '#16181f'; x.fillRect(lx - twid * 1.25, ly - th * 0.92, twid * 2.5, th * 0.025);
    x.fillStyle = '#ffd59a'; x.fillRect(lx - twid * 0.8, ly - th * 1.02, twid * 1.6, th * 0.1);
    x.fillStyle = '#2b3a3a'; x.beginPath(); x.arc(lx, ly - th * 1.02, twid * 0.9, Math.PI, TAU); x.fill();
  }
  function frame(now) {
    G.requestAnimationFrame(frame);
    if (!B.classList.contains('no-gl')) return;
    if (!cv) setup();
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0; last = now;
    const pb = D.getElementById('pause');
    const still = reduce || (pb && pb.getAttribute('aria-pressed') === 'true') || D.hidden;
    if (still && drawn) return;
    if (!still) T += dt;
    draw(); drawn = true;
  }
  G.requestAnimationFrame(frame);
})();
