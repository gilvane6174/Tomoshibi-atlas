// 吉岡美術館 静寂の棟 S-03 誰にも届かない灯台：WebGL が使えない・途中で失われたときの、軽い 2D の絵
// 以前は WebGL が使えないと、紫のぼんやりした下地だけが映っていた。その代わりに、星のまたたく夜の海を 2D で描き、
// その上に、ふだんと同じ惑星と灯台の粒の絵（grain.js）を重ねる。灯台の中には入れない（外の景色だけ）。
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
      stars.push({ x: r() * W, y: r() * H * 0.52, s: big > 0.985 ? 2.2 + r() * 1.6 : big > 0.9 ? 1.1 + r() * 0.8 : 0.35 + r() * 0.6, h: r(), w: 0.7 + 1.1 * r(), ph: r() * TAU });
    }
    drawn = false;
  }
  const tint = (h) => (h < 0.33 ? [190, 210, 255] : h < 0.8 ? [255, 250, 242] : [255, 214, 160]);
  function draw() {
    const hz = H * 0.52, lhX = (a) => Math.min(0.48, a * 0.5 - 0.2);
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
    // 海と、空からの光の道（海の上の端は、灯台の絵（grain.js）と同じ高さ）
    const X = (q) => (q + W / H / 2) * H, mx = X(Math.max(-0.42, -W / H * 0.5 + 0.09));
    g = x.createLinearGradient(0, hz, 0, H); g.addColorStop(0, '#1a2648'); g.addColorStop(0.3, '#0d1731'); g.addColorStop(1, '#03060f');
    x.fillStyle = g; x.fillRect(0, hz, W, H - hz);
    for (let i = 0; i < 70; i++) {
      const u = i / 70, y = hz + 2 + (H - hz) * u * u, w = (0.3 + 0.7 * Math.abs(Math.sin(i * 12.9))) * (10 + 90 * u), wv = Math.sin(T * 0.5 + i * 1.7) * (4 + 14 * u) + Math.sin(i * 7.1) * (6 + 40 * u);
      x.fillStyle = `rgba(236,228,204,${((0.3 - 0.18 * u) * (0.55 + 0.45 * Math.sin(T * 0.7 + i * 2.3))).toFixed(3)})`;
      x.beginPath(); x.ellipse(mx + wv, y, w, 0.6 + 2.2 * u, 0, 0, TAU); x.fill();
    }
    for (let i = 0; i < 26; i++) { const u = i / 26, y = hz + (H - hz) * u * u + Math.sin(T * 0.3 + i) * 1.5; x.fillStyle = `rgba(150,176,226,${(0.05 + 0.03 * Math.sin(i * 3.7)).toFixed(3)})`; x.fillRect(0, y, W, 0.6 + 1.4 * u); }
    // 岬の影と、海に映る灯
    const lx = X(lhX(W / H)), ly = H * (0.5 - 0.1925);
    g = x.createLinearGradient(0, H * 0.68, 0, H * 0.8); g.addColorStop(0, 'rgba(3,5,14,.7)'); g.addColorStop(1, 'rgba(3,5,14,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(lx - H * 0.3, H * 0.685); x.quadraticCurveTo(lx - H * 0.1, H * 0.77, lx, H * 0.8); x.lineTo(W, H * 0.8); x.lineTo(W, H * 0.68); x.closePath(); x.fill();
    x.save(); x.globalCompositeOperation = 'lighter';
    for (const [q, w] of [[-0.116, 3], [-0.086, 3], [0, 6]]) { const px = lx + q * H + Math.sin(T * 0.8 + q * 40) * 1.4; g = x.createLinearGradient(0, H * 0.69, 0, H * 0.82); g.addColorStop(0, 'rgba(255,180,104,.26)'); g.addColorStop(1, 'rgba(255,175,100,0)'); x.fillStyle = g; x.fillRect(px - w / 2, H * 0.69, w, H * 0.13); }
    // 光の帯（二本。ゆっくり回る）
    let face = 0;
    for (let b = 0; b < 2; b++) {
      const an = T * 0.42 + b * Math.PI, k = Math.cos(an), dir = k >= 0 ? 1 : -1, len = W * 1.1 * Math.max(0.12, Math.abs(k));
      face += Math.exp(-Math.pow(Math.atan2(Math.sin(an + 1.5708), Math.cos(an + 1.5708)), 2) * 1.4);
      for (let j = 1; j < 5; j++) { const w = H * 0.03 * j; g = x.createLinearGradient(lx, 0, lx + dir * len, 0); g.addColorStop(0, 'rgba(255,230,180,.12)'); g.addColorStop(1, 'rgba(255,225,170,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(lx, ly - 2); x.lineTo(lx + dir * len, ly - w); x.lineTo(lx + dir * len, ly + w); x.lineTo(lx, ly + 2); x.closePath(); x.fill(); }
    }
    x.restore();
    // 地球・木星などの空と、岬・家・灯台：ふだんと同じ粒の絵（grain.js）を重ねる
    if (G.LhGrain) G.LhGrain.draw({ T, W, H, room: 0, lamp: 1, log: 0, lampAt: [0, 0], scale: 1, sw: 0, face: Math.min(1, face), fallback: true });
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
