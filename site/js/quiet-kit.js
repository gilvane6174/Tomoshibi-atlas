// 静かな部屋のための、共通の道具（夜更かしの相棒・星空の散歩道・夜の港）。
// ・粒の描き方：一枚の絵を、まるい小さな光の粒の集まりに置きかえる（dots）。毛並みは、一本ずつ向きと明るさを変えて生やす（fur）
// ・部屋の土台：画面の大きさ・止める・速さ・画質・文字で見る・鑑賞モード（room）。画面の中に開く説明の板（panel）
// ・外部の読み込み・保存・通信はしない。点滅はしない（明るさは、数秒かけてゆっくり変わる）
(function () {
  'use strict';
  const D = document, G = window, TAU = Math.PI * 2;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const mk = (w, h) => { const o = D.createElement('canvas'); o.width = Math.max(2, Math.round(w)); o.height = Math.max(2, Math.round(h)); return o; };
  function rng(s) { let q = s >>> 0; return () => { q = (Math.imul(q, 1664525) + 1013904223) >>> 0; return q / 4294967296; }; }
  const HT = []; { const r = rng(77); for (let i = 0; i < 1024; i++) HT.push(r()); } const hs = (i, k) => HT[(i * 7 + k * 131) & 1023];
  const TEX = new Map();
  function tex(col) { let o = TEX.get(col); if (o) return o; o = mk(48, 48); const c = o.getContext('2d'), g = c.createRadialGradient(24, 24, 0, 24, 24, 24); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.13, `rgba(${col},.92)`); g.addColorStop(0.36, `rgba(${col},.24)`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(0, 0, 48, 48); TEX.set(col, o); return o; }
  // 光の玉をひとつ
  const put = (c, col, x, y, r, a) => { if (a < 0.012) return; r *= 1.65; c.globalAlpha = a > 1 ? 1 : a; c.drawImage(tex(col), x - r, y - r, r * 2, r * 2); };
  const glow = (c, x, y, r, col, a) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(0.4, `rgba(${col},${(a * 0.36).toFixed(3)})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };
  const lin = (c, x0, y0, x1, y1, st) => { const g = c.createLinearGradient(x0, y0, x1, y1); st.forEach(([o, k]) => g.addColorStop(o, k)); return g; };
  function dots(cv, seed, o) {
    o = o || {}; const w = cv.width, h = cv.height, c = cv.getContext('2d', { willReadFrequently: true }), I = c.getImageData(0, 0, w, h), P = I.data, A = new Uint8ClampedArray(P), r = rng(seed * 611 + 17), n0 = o.n || 0.26, sp = Math.max(1.1, Math.min(w, h) / 420 * (o.loose || 1)), amp = o.amp || 0.24;
    const K = [[0, 0, 1], [1, 0, 0.62], [-1, 0, 0.62], [0, 1, 0.62], [0, -1, 0.62], [1, 1, 0.26], [-1, 1, 0.26], [1, -1, 0.26], [-1, -1, 0.26]];
    for (let i = 0; i < P.length; i += 4) { P[i] *= 0.9; P[i + 1] *= 0.9; P[i + 2] *= 0.9; }
    for (let k = 0, n = Math.round(w * h * n0); k < n; k++) {
      const x = r() * w | 0, y = r() * h | 0, e = (y * w + x) * 4; if (A[e + 3] < 20) continue; const q = r(), d = sp * 2.6 * Math.pow(r(), 2.6), an = r() * TAU, X = Math.round(x + Math.cos(an) * d), Y = Math.round(y + Math.sin(an) * d); if (X < 1 || Y < 1 || X > w - 2 || Y > h - 2) continue;
      const m0 = (A[e] + A[e + 1] + A[e + 2]) / 3, g = q > 0.97 ? 1.5 : 1 - amp / 2 + amp * r(), add = q > 0.97 ? 18 : 2, R0 = (m0 + (A[e] - m0) * 1.14) * g + add, G0 = (m0 + (A[e + 1] - m0) * 1.14) * g + add, B0 = (m0 + (A[e + 2] - m0) * 1.14) * g + add, a = 0.5 + 0.5 * r(), m = q < 0.45 ? 1 : q < 0.86 ? 5 : 9;
      for (let j = 0; j < m; j++) { const i = ((Y + K[j][1]) * w + X + K[j][0]) * 4, t = a * K[j][2]; P[i] += (R0 - P[i]) * t; P[i + 1] += (G0 - P[i + 1]) * t; P[i + 2] += (B0 - P[i + 2]) * t; if (P[i + 3] < A[e + 3]) P[i + 3] += (A[e + 3] - P[i + 3]) * t; }
    }
    c.putImageData(I, 0, 0); return cv;
  }
  // 毛並み。path の中に、n 本の短い毛を生やす。look(x, y) → [赤, 緑, 青]、dir(x, y) → 向き、len 長さ
  function fur(c, path, box, n, o) {
    const r = o.r, t = c.getTransform(), pts = []; for (let i = 0; i < n; i++) { const x = mix(box[0], box[2], r()), y = mix(box[1], box[3], r()); if (c.isPointInPath(path, t.a * x + t.c * y + t.e, t.b * x + t.d * y + t.f)) pts.push([x, y]); }
    if (o.sort) pts.sort(o.sort); c.lineCap = 'round';
    for (const [x, y] of pts) { const a = o.dir(x, y) + (r() - 0.5) * (o.mess || 0.6), l = o.len * (0.5 + 0.8 * r()), k = 0.74 + 0.5 * r() + (r() > 0.965 ? 0.45 : 0), q = o.look(x, y); if (!q) continue; c.strokeStyle = `rgba(${q.map((v) => Math.round(clamp(v * k, 0, 255))).join(',')},${(0.55 + 0.4 * r()).toFixed(2)})`; c.lineWidth = o.w * (0.6 + 0.8 * r()); c.beginPath(); c.moveTo(x, y); const b = (r() - 0.5) * 0.7; c.quadraticCurveTo(x + Math.cos(a) * l * 0.5, y + Math.sin(a) * l * 0.5, x + Math.cos(a + b) * l, y + Math.sin(a + b) * l); c.stroke(); }
  }
  function stars(c, r, W, y1, n, h, dim) { const C = ['232,238,255', '255,236,208', '214,206,255', '190,220,255']; for (let i = 0; i < n; i++) { const y = r() * y1, z = r(), e = (0.5 + 0.7 * r() * r() + 1.5 * Math.pow(z, 26)) * h; c.fillStyle = `rgba(${C[(r() * 4) | 0]},${((0.18 + 0.8 * r() * r()) * (1 - (dim || 0.5) * y / y1)).toFixed(2)})`; c.beginPath(); c.arc(r() * W, y, e * 0.75, 0, TAU); c.fill(); } }
  // 天の川。f(u) → [x, y, 幅]。中心ほど明るく、暗い帯がまじる
  function milky(c, r, f, n, h, a) {
    const C = ['255,226,200', '236,214,255', '196,216,255', '255,244,226', '255,190,196']; c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 70; i++) { const u = r(), [x, y, w] = f(u), k = Math.exp(-Math.pow((u - 0.52) / 0.26, 2)); glow(c, x + (r() - 0.5) * w * 0.7, y + (r() - 0.5) * w * 0.7, w * (0.5 + 0.6 * r()), ['150,110,190', '90,110,200', '220,150,140', '255,205,150'][i % 4], a * (0.035 + 0.075 * k)); }
    for (let i = 0; i < n; i++) { const u = r(), g = (r() + r() + r() - 1.5) / 1.5, [x, y, w, nx, ny] = f(u), k = 0.35 + 0.65 * Math.exp(-Math.pow((u - 0.52) / 0.24, 2)), dk = Math.exp(-Math.pow((g - 0.12 * Math.sin(u * 17) - 0.05 * Math.sin(u * 43)) / (0.1 + 0.07 * Math.sin(u * 29 + 1)), 2)) * (0.5 + 0.5 * Math.sin(u * 23 + g * 3)); if (r() < dk * 0.93) continue; const z = r(); c.fillStyle = `rgba(${C[(r() * 5) | 0]},${(a * k * (0.14 + 0.8 * z * z * z) * (1 - Math.abs(g) * 0.8)).toFixed(3)})`; const e = (0.45 + 0.9 * Math.pow(r(), 6) * 1.6) * h; c.beginPath(); c.arc(x + nx * g * w + (r() - 0.5) * w * 0.2, y + ny * g * w + (r() - 0.5) * w * 0.2, e, 0, TAU); c.fill(); }
    c.restore();
  }
  // 水ぎわより上の絵を、さかさに映して、ゆらす
  function mirror(c, W, H, hy, a, tint) { const cv = c.canvas, k = cv.width / W, o = mk(cv.width, hy * k), q = o.getContext('2d'); q.drawImage(cv, 0, 0, cv.width, hy * k, 0, 0, o.width, o.height); c.save(); c.beginPath(); c.rect(0, hy, W, H - hy); c.clip(); c.fillStyle = lin(c, 0, hy, 0, H, tint); c.fillRect(0, hy, W, H - hy); c.translate(0, hy); c.scale(1, -1); for (let i = 0; i < 5; i++) { c.globalAlpha = a / 5 * 1.25; c.drawImage(o, (i - 2) * 1.8, -hy * 1.05 - i * 3, W, hy * 1.05 + i * 3); } c.restore(); c.globalAlpha = 1; }
  // 二枚の光の粒を、かわるがわる明るくする
  function gems(cv, eco, amt, fine) { const w = cv.width, h = cv.height, S = cv.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data, k = Math.max(0.8, Math.min(w, h) / 900) * (fine || 1), r = rng(4141); return [0, 1].map(() => { const o = mk(w, h), c = o.getContext('2d'); for (let i = 0, n = Math.round(w * h / (eco ? 260 : 120) / Math.sqrt(k) * (amt || 1)); i < n; i++) { const x = r() * w, y = r() * h, e = ((y | 0) * w + (x | 0)) * 4, l = (S[e] * 0.35 + S[e + 1] * 0.5 + S[e + 2] * 0.15) / 255, z = r(); if (r() > 0.2 + 0.9 * l) continue; const g = Math.min(1.5 + 0.8 * r(), 250 / Math.max(S[e], S[e + 1], S[e + 2], 1)), q = (z > 0.992 ? 1.6 : 0.5 + 0.6 * z * z) * k; c.fillStyle = `rgba(${(S[e] * g + 12) | 0},${(S[e + 1] * g + 10) | 0},${(S[e + 2] * g + 14) | 0},${(0.45 + 0.35 * z).toFixed(2)})`; c.beginPath(); c.arc(x, y, q, 0, TAU); c.fill(); } return o; }); }

  // ---- 部屋の土台 ----
  // o：size() → [幅, 高さ]、layout(S)、init(S)、update(S, dt)、draw(S, c)、tap(S, x, y)、add(S)、hello [日, 英]
  function room(o) {
    const B = D.body, $ = (id) => D.getElementById(id), EN = (D.documentElement.lang || '').toLowerCase().startsWith('en'), L = (ja, en) => (EN ? en : ja), cv = $('scene'), c = cv && cv.getContext && cv.getContext('2d'); if (!c) return null;
    const reduce = !!(G.matchMedia && G.matchMedia('(prefers-reduced-motion: reduce)').matches), S = { T: 0, W: 1, H: 1, dpr: 1, eco: false, reduce, EN, L, paused: false }; let last = 0, speed = 1, dirty = true, quality = 'auto', nt = 0;
    S.emit = (n, d) => { try { G.dispatchEvent(new CustomEvent(n, { detail: d })); } catch (e) { } }; S.dirty = () => { dirty = true; };
    S.say = (ja, en, ms) => { const n = $('notice'); if (!n) return; n.textContent = L(ja, en); n.classList.add('on'); clearTimeout(nt); nt = setTimeout(() => n.classList.remove('on'), ms || 8000); };
    const render = () => { c.setTransform(S.dpr, 0, 0, S.dpr, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; o.draw(S, c); dirty = false; };
    const resize = () => { const [w, h] = o.size ? o.size() : [G.innerWidth, G.innerHeight]; S.W = Math.max(1, w); S.H = Math.max(1, h); const dev = G.devicePixelRatio || 1; S.eco = quality === 'eco'; S.dpr = S.eco ? 1 : quality === 'high' ? Math.min(dev, 2.5) : Math.min(dev, 1.6); S.bq = Math.min(S.dpr, Math.sqrt((S.eco ? 0.8e6 : 2.6e6) / (S.W * S.H))); cv.width = Math.round(S.W * S.dpr); cv.height = Math.round(S.H * S.dpr); o.layout(S); dirty = true; };
    const pb = $('pause'), setPaused = (v) => { S.paused = v; if (pb) { pb.setAttribute('aria-pressed', String(v)); pb.textContent = v ? L('動きを再開する', 'Resume') : L('動きを止める', 'Pause'); } last = 0; dirty = true; };
    if (pb) pb.addEventListener('click', () => setPaused(!S.paused));
    const on = (id, f) => { const e = $(id); if (e) e.addEventListener('click', f); return e; };
    on('add', () => { if (o.add) o.add(S); dirty = true; });
    const sb = on('speed', () => { const SP = [1, 1.25, 1.5, 2]; speed = SP[(SP.indexOf(speed) + 1) % SP.length]; sb.textContent = speed === 1 ? L('速さ：ふつう', 'Speed: normal') : L(`速さ：×${speed}`, `Speed: ×${speed}`); sb.setAttribute('aria-pressed', String(speed !== 1)); });
    on('restart', () => { S.T = 0; o.init(S); dirty = true; });
    const tb = on('textBtn', () => { const t = $('text'), v = !t.classList.contains('on'); t.classList.toggle('on', v); tb.setAttribute('aria-expanded', String(v)); });
    const q = $('quality'); if (q) q.addEventListener('change', (e) => { quality = e.target.value; resize(); });
    on('immerse', () => B.classList.add('immersive')); on('restore', () => B.classList.remove('immersive')); D.addEventListener('keydown', (e) => { if (e.key === 'Escape') B.classList.remove('immersive'); });
    let dn = null; const pos = (e) => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
    cv.addEventListener('pointerdown', (e) => { if (e.button) return; const [x, y] = pos(e); dn = { x, y, mv: 0, lx: x }; }); cv.addEventListener('pointermove', (e) => { if (!dn) return; const [x, y] = pos(e); dn.mv = Math.max(dn.mv, Math.hypot(x - dn.x, y - dn.y)); if (o.drag && dn.mv > 6) o.drag(S, x - dn.lx); dn.lx = x; dirty = true; }); G.addEventListener('pointerup', (e) => { if (!dn) return; const d = dn; dn = null; if (d.mv < 8 && e.target === cv) { o.tap && o.tap(S, d.x, d.y); dirty = true; } }); G.addEventListener('pointercancel', () => { dn = null; });
    G.addEventListener('resize', resize); resize(); o.init(S);
    if (reduce) { for (let i = 0; i < 120; i++) { S.T += 0.05; o.update(S, 0.05); } setPaused(true); render(); S.say('動きを減らす設定に合わせて、止めた状態で表示しています。', 'Shown paused to match your reduced-motion setting.', 12000); } else if (o.hello) S.say(o.hello[0], o.hello[1], 9000);
    const frame = (now) => { requestAnimationFrame(frame); if (D.hidden || S.off) { last = 0; return; } let dt = last ? (now - last) / 1000 : 0; last = now; dt = Math.min(dt, 0.05) * speed; if (S.paused) { if (dirty) render(); return; } S.T += dt; o.update(S, dt); render(); };
    requestAnimationFrame(frame); S.render = render; return S;
  }
  // 画面の中に開く説明の板。els：id → 要素（どれもページの中にはじめから書いてあるもの）。閉じると、押した所へ戻る
  function panel(els, o) {
    o = o || {}; const EN = (D.documentElement.lang || '').toLowerCase().startsWith('en'); let cur = '', from = null;
    for (const id of Object.keys(els)) { const e = els[id]; e.setAttribute('tabindex', '-1'); e.setAttribute('role', 'dialog'); const b = D.createElement('button'); b.type = 'button'; b.className = 'qp-x'; b.setAttribute('aria-label', EN ? 'Close' : '閉じる'); b.textContent = '×'; b.addEventListener('click', () => close()); e.prepend(b); }
    function close() { if (!cur) return; els[cur].classList.remove('on'); D.body.classList.remove('qp-open'); const id = cur; cur = ''; const back = from && from.getClientRects().length ? from : D.getElementById('menuBtn') || D.getElementById('textBtn') || D.getElementById('harbor'); if (back && back.focus) back.focus({ preventScroll: true }); if (o.onClose) o.onClose(id); }
    function open(id, by) { if (!els[id]) return; if (cur && cur !== id) els[cur].classList.remove('on'); from = by || from; cur = id; const e = els[id]; e.classList.add('on'); e.scrollTop = 0; D.body.classList.add('qp-open'); e.focus({ preventScroll: true }); if (o.onOpen) o.onOpen(id); }
    D.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); }); return { open, close, now: () => cur };
  }
  G.QuietKit = { clamp, mix, ss, mk, rng, hs, tex, put, glow, lin, dots, fur, stars, milky, mirror, gems, room, panel, TAU };
})();
