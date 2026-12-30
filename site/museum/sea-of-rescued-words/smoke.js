// 言葉を救う海：舟が消えるときの煙。海から立ちのぼり、舟を包み、空まで満ちて、全体を静かに暗くする。
// 光の絵筆の層より上に、煙だけの板（canvas）を1枚重ねて描く。ぼけた絵なので、小さく描いて広げる。
// 使い方：SeaSmoke.draw(濃さ0〜1, 時刻, 舟の横位置0〜1, 水平線の高さ0〜1, [灯りの横, 灯りの縦])。濃さが0のあいだは、何も描かない
(function (G) {
  'use strict';
  const D = document, TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const PUFFS = 34, SHAPES = 4, SIZE = 200;
  let cv = null, c = null, shapes = null, puffs = null, shown = false;
  const rng = (s) => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

  // 煙のかたまり1つ：重ねた雲の模様を、右上（月のほう）から照らして、ひだに厚みを出す
  function shape(seed) {
    const r = rng(seed), P = 32, grid = new Float32Array(P * P).map(() => r());
    const at = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), g = (a, b) => grid[(a & (P - 1)) + (b & (P - 1)) * P];
      return (g(xi, yi) * (1 - u) + g(xi + 1, yi) * u) * (1 - v) + (g(xi, yi + 1) * (1 - u) + g(xi + 1, yi + 1) * u) * v; };
    const cloud = (x, y) => { let s = 0, a = 0.5; for (let o = 0; o < 4; o++) { s += a * at(x, y); x = x * 2.03 + 7.1; y = y * 2.03 + 3.7; a *= 0.42; } return s; };
    const h = new Float32Array(SIZE * SIZE);
    for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
      const u = x / SIZE * 3.2, v = y / SIZE * 3.2, wx = cloud(u + 1.3, v + 5.1), wy = cloud(u + 8.7, v + 2.4), d = Math.hypot(x / SIZE - 0.5, y / SIZE - 0.5) * 2;
      h[x + y * SIZE] = ease(0.20, 0.74, cloud(u + wx * 1.7, v + wy * 1.7)) * (1 - ease(0.05, 0.98, d));
    }
    const o = D.createElement('canvas'); o.width = o.height = SIZE; const x2 = o.getContext('2d'), im = x2.createImageData(SIZE, SIZE);
    for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
      const i = x + y * SIZE, a = h[i], L = h[Math.max(0, y - 9) * SIZE + Math.min(SIZE - 1, x + 7)], light = clamp(0.20 + (a - L) * 1.15 + a * 0.62, 0, 1), j = i * 4;
      im.data[j] = 14 + 138 * light * light; im.data[j + 1] = 14 + 136 * light * light; im.data[j + 2] = 30 + 158 * light * light; im.data[j + 3] = 255 * Math.pow(a, 1.15);
    }
    x2.putImageData(im, 0, 0); return o;
  }
  function init() {
    const boats = D.getElementById('boats'); if (!boats) return false;
    cv = D.createElement('canvas'); cv.id = 'smoke'; cv.setAttribute('aria-hidden', 'true'); boats.before(cv); c = cv.getContext('2d'); if (!c) return false;
    shapes = []; for (let i = 0; i < SHAPES; i++) shapes.push(shape(11 + i * 97));
    const r = rng(5);
    puffs = Array.from({ length: PUFFS }, (_, i) => { const u = i / (PUFFS - 1); // 低い所から順に、空の上まで
      return { s: i % SHAPES, near: i < 5, x: r(), up: u, at: 0.02 + 0.52 * u + 0.06 * r(), size: 0.62 + 0.5 * r(), a: r() * TAU, spin: (r() - 0.5) * 0.05, drift: 0.012 + 0.02 * r(), ph: r() * TAU }; });
    return true;
  }
  function draw(k, t, bx, hz, lamp0) {
    if (k <= 0.002) { if (shown) { c.clearRect(0, 0, cv.width, cv.height); cv.style.visibility = 'hidden'; shown = false; } return; }
    if (!cv && !init()) return;
    const w = Math.max(160, Math.round(innerWidth / 2.5)), h = Math.max(120, Math.round(innerHeight / 2.5)); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    if (!shown) { cv.style.visibility = 'visible'; shown = true; }
    c.globalAlpha = 1; c.clearRect(0, 0, w, h);
    const big = Math.max(w * 0.62, h * 0.52), span = Math.max(1, w / big);
    c.fillStyle = `rgba(5, 4, 12, ${(0.50 * ease(0.15, 1, k)).toFixed(3)})`; c.fillRect(0, 0, w, h); // 景色そのものを、先に少し沈める
    for (let i = 0; i < puffs.length; i++) {
      const p = puffs[i], g = ease(p.at, p.at + 0.42, k); if (g <= 0) continue;
      const home = p.near ? bx + (p.x - 0.5) * 0.36 : p.x, col = ((i * 0.618) % 1) * span / Math.max(1, span) , x = (p.near ? home : (home * 0.35 + col * 0.65)) * w + Math.sin(t * p.drift * 6 + p.ph) * w * 0.05;
      const y = h * (hz + 0.10 - (p.up * (hz + 0.16) * (0.35 + 0.65 * g)) + (i % 3 === 2 ? 0.42 * (1 - p.up) : 0)) - Math.sin(t * 0.11 + p.ph) * h * 0.012, s = big * p.size * (0.55 + 0.6 * g);
      c.save(); c.translate(x, y); c.rotate(p.a + t * p.spin); c.globalAlpha = 0.84 * g * (1 - 0.30 * ease(0.75, 1, k)); c.drawImage(shapes[p.s], -s / 2, -s / 2, s, s); c.restore();
    }
    c.globalAlpha = 1;
    const lamp = ease(0.02, 0.2, k) * (1 - ease(0.45, 0.95, k)); // 舟の灯りが、煙の中でにじんで、やがて消える
    if (lamp > 0.01) { const lx = lamp0[0] * w, ly = lamp0[1] * h, R = h * 0.26, l = c.createRadialGradient(lx, ly, 0, lx, ly, R); l.addColorStop(0, `rgba(255, 186, 112, ${(0.50 * lamp).toFixed(3)})`); l.addColorStop(0.28, `rgba(226, 130, 82, ${(0.20 * lamp).toFixed(3)})`); l.addColorStop(1, 'rgba(120, 70, 90, 0)'); c.globalCompositeOperation = 'lighter'; c.fillStyle = l; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'source-over'; }
    // 最後に、上と隅から夜が下りてくる
    const v = c.createRadialGradient(bx * w, hz * h, h * 0.05, bx * w, hz * h, Math.hypot(w, h) * 0.72), e = ease(0.45, 1, k);
    v.addColorStop(0, `rgba(4, 3, 10, ${(0.34 * e).toFixed(3)})`); v.addColorStop(1, `rgba(2, 2, 6, ${(0.86 * e).toFixed(3)})`); c.fillStyle = v; c.fillRect(0, 0, w, h);
  }
  G.SeaSmoke = { draw };
})(window);
