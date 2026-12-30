// 季節の絵：鯨（welcome と whales で使う）
import { sqrt, rng, curve, TAU, sin, clamp, abs, cos, lerp } from './season-kit.js';

// ---- 鯨 ----
// 体は、頭から尾まで一続きのなめらかな形。背骨の波が頭から尾へ伝わり、粒はその曲がりにそって動く（節で折れない）。
// 位置：s は頭 0 〜 尾の付け根 1、v は背 +1 〜 腹 -1。背と腹のふくらみは、下の表を曲線でつなぐ
const WHALE_S = [0, 0.03, 0.1, 0.22, 0.36, 0.5, 0.66, 0.82, 1];
const WHALE_TOP = [0.24, 0.25, 0.276, 0.318, 0.342, 0.314, 0.228, 0.132, 0.056];
const WHALE_BOT = [0.24, 0.256, 0.294, 0.342, 0.36, 0.304, 0.198, 0.104, 0.05];
const WHALE_N = 96; // 背骨を分ける細かさ（あいだは直線でつなぐが、細かいので折れて見えない）
const snout = (s) => sqrt(1 - (1 - Math.min(1, s / 0.12)) ** 2); // 頭を大きく丸くとじる
export class Whale {
  constructor(n, seed) {
    const r = rng(seed);
    this.bx = new Float32Array(WHALE_N + 1);
    this.by = new Float32Array(WHALE_N + 1);
    this.nx = new Float32Array(WHALE_N + 1);
    this.ny = new Float32Array(WHALE_N + 1);
    this.top = Float32Array.from({ length: WHALE_N + 1 }, (_, i) => curve(WHALE_S, WHALE_TOP, i / WHALE_N) * snout(i / WHALE_N));
    this.bot = Float32Array.from({ length: WHALE_N + 1 }, (_, i) => curve(WHALE_S, WHALE_BOT, i / WHALE_N) * snout(i / WHALE_N));
    const put = (o) => ({ j: r() * TAU, z: r(), ...o });
    this.body = [];
    // むらなく散る並び（2つの無理数で少しずつずらす）に、わずかな乱れを足す。太い所ほど多く置く
    for (let i = 0, k = 0; k < n && i < n * 6; i++) {
      const s = (0.5 + i * 0.7548776662 + r() * 0.022) % 1;
      const w = (0.5 + i * 0.5698402910 + r() * 0.05) % 1;
      const v = sin((w * 2 - 1) * 1.45) / sin(1.45);
      if (r() > (this.top[(s * WHALE_N) | 0] + this.bot[(s * WHALE_N) | 0]) / 0.7 + 0.08) continue;
      k++;
      // 体の丸み：左上の手前から光が当たる。背は深い青、腹は白っぽく、のどには畝の筋
      const d = sqrt(Math.max(0, 1 - v * v));
      let lit = 0.16 + 0.62 * clamp(v * 0.95 + 0.12) ** 1.5 + 0.24 * Math.max(0, abs(v) - 0.88) / 0.12 + (r() < 0.05 ? 0.3 : 0);
      let c;
      const belly = v < -0.3 - 0.35 * clamp((s - 0.34) / 0.3);
      if (belly && s < 0.62) {
        const g = 0.5 + 0.5 * cos((v + s * 0.12) * 40);
        lit = (0.1 + 0.72 * g * g) * (0.62 + 0.38 * d);
        c = r() < 0.55 ? 'white' : r() < 0.6 ? 'cream' : 'sky';
      } else {
        const q = r();
        c = v > 0.45 ? (q < 0.55 ? 'blue' : q < 0.85 ? 'sky' : 'white') : q < 0.6 ? 'blue' : q < 0.82 ? 'teal' : 'sky';
      }
      // 口の線は、暗くあけておく
      if (s < 0.24 && abs(v - (-0.2 + s * 0.5)) < 0.05) continue;
      this.body.push(put({ s: s * WHALE_N, v: v + (r() - 0.5) * 0.03, lit, c }));
    }
    const fin = (count) => Array.from({ length: count }, (_, i) => put({ u: ((0.5 + i * 0.7548776662 + r() * 0.05) % 1) ** 0.86, w: ((0.5 + i * 0.5698402910 + r() * 0.12) % 1) * 2 - 1, c: ['sky', 'white', 'blue', 'sky'][(r() * 4) | 0] }));
    this.fluN = fin((n * 0.085) | 0);
    this.fluF = fin((n * 0.06) | 0);
    this.dor = fin((n * 0.02) | 0);
    this.join = Array.from({ length: (n * 0.009) | 0 }, () => put({ s: 1.8 * (r() + r() - 1), w: 1.5 * (r() + r() + r() - 1.5) / 1.5, c: ['sky', 'blue', 'white', 'sky'][(r() * 4) | 0] })); // 体と尾びれのつなぎ目にちらす粒
    this.pecN = fin((n * 0.03) | 0);
    this.pecF = fin((n * 0.015) | 0);
  }
  spine(t) {
    const w = 1.28;
    for (let i = 0; i <= WHALE_N; i++) {
      const s = i / WHALE_N;
      const amp = 0.012 + 0.115 * s * s;
      const ph = t * w - s * 2.5;
      const dy = amp * sin(ph);
      this.bx[i] = 1.1 - 2.42 * s;
      this.by[i] = dy + 0.05 * sin(s * 2.6) - 0.03;
      const sl = (0.23 * s * sin(ph) - amp * 2.5 * cos(ph) + 0.13 * cos(s * 2.6)) / -2.42;
      const q = sqrt(1 + sl * sl);
      this.nx[i] = -sl / q;
      this.ny[i] = 1 / q;
    }
  }
  draw(E, X, Y, S, t, a) {
    this.spine(t);
    const { ctx } = E;
    const { bx, by, nx, ny, top, bot } = this;
    const unit = S * 0.0119 * E.k;
    const spr = E.fine;
    const put = (x, y, r, al, c) => { ctx.globalAlpha = al < 1 ? al : 1; ctx.drawImage(spr[c], X + x * S - r, Y - y * S - r, r * 2, r * 2); };
    const base = '#081022';
    // いま描いた形に、うすい光をのせる（粒のすき間が黒く抜けて見えないように）
    const glow = (al, st = 'rgb(116, 170, 232)') => { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a * al; ctx.fillStyle = st; ctx.fill(); };
    // 尾びれ：左右に広がる面を、少し上から見た形。付け根の動きより遅れてあおぐ
    const n = WHALE_N, pitch = cos(t * 1.28 - 3.15) * 0.42;
    const fluke = (side, u, w) => {
      // 前のふちは後ろへ流れ、先へ行くほど細くとがる
      const c = 0.05 - 0.46 * u ** 1.5 - w * 0.34 * (1 - u) ** 0.7 * (1 + 0.5 * u);
      return [bx[n] + c + u * side * 0.07 + 0.05, by[n] + pitch * c * 0.8 + side * u * 0.36 + sin(t * 1.28 - 3.5) * 0.09 * u * u];
    };
    // 左右をひと続きの面にして、まん中にも、体との境目にも、線が出ないようにする
    const p2 = (side, u, w) => { const [x, y] = fluke(side, u, w); ctx.lineTo(X + x * S, Y - y * S); };
    ctx.beginPath();
    for (let q = 16; q > 0; q--) p2(1, q / 16, 0);
    for (let q = 0; q <= 16; q++) p2(-1, q / 16, 0);
    for (let q = 16; q > 0; q--) p2(-1, q / 16, 1);
    for (let q = 0; q <= 16; q++) p2(1, q / 16, 1);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = a * 0.62; ctx.fillStyle = base; ctx.fill();
    const [, yf] = fluke(1, 1, 0.5), [, yn] = fluke(-1, 1, 0.5), fg = ctx.createLinearGradient(0, Y - yf * S, 0, Y - yn * S);
    fg.addColorStop(0, 'rgba(116, 170, 232, 0.4)'); fg.addColorStop(0.5, 'rgba(96, 150, 214, 0.9)'); fg.addColorStop(1, 'rgba(116, 170, 232, 1)');
    glow(0.22, fg);
    ctx.globalCompositeOperation = 'lighter';
    for (const [pts, side, k] of [[this.fluF, 1, 0.5], [this.fluN, -1, 0.85]]) for (const p of pts) {
      const w = p.w * 0.5 + 0.5, [x, y] = fluke(side, p.u, w);
      put(x, y, unit * (0.7 + p.z * 0.65), a * lerp(0.78, k, clamp(p.u * 2.4)) * (0.4 + 0.5 * abs(p.w) ** 4 * clamp(p.u * 2.6 - 0.45)) * (1 - 0.6 * p.u ** 4), p.c);
    }
    // 胸びれ：小さくて丸い手。付け根から後ろ下へ流れ、ゆっくり水をなでる
    const pec = (pts, k) => {
      const i = (WHALE_N * (k ? 0.33 : 0.25)) | 0;
      const h = k ? -0.66 : -0.9;
      const x0 = bx[i] + nx[i] * bot[i] * h;
      const y0 = by[i] + ny[i] * bot[i] * h;
      const g = (k ? 0.95 : 1.05) + 0.2 * sin(t * 0.9 - (k ? 0 : 0.5));
      const at = (u, w) => {
        const f = g - 0.3 * u; // 先へ行くほど、うしろへ反る
        const l = (k ? 0.26 : 0.2) * u;
        const m = (w - 0.5) * 0.125 * sqrt(Math.max(0, 1 - (2 * u - 0.86) ** 2 * (u > 0.43 ? 0.77 : 0.62)));
        return [x0 - cos(f) * l + sin(f) * m, y0 - sin(f) * l - cos(f) * m];
      };
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = a * (k ? 0.8 : 0.45);
      ctx.fillStyle = base;
      ctx.beginPath();
      for (let q = 0; q <= 16; q++) { const [x, y] = at(q / 16, 0); ctx.lineTo(X + x * S, Y - y * S); }
      for (let q = 16; q >= 0; q--) { const [x, y] = at(q / 16, 1); ctx.lineTo(X + x * S, Y - y * S); }
      ctx.fill();
      glow(k ? 0.3 : 0.08);
      ctx.globalCompositeOperation = 'lighter';
      for (const p of pts) {
        const [x, y] = at(p.u, p.w * 0.5 + 0.5);
        put(x, y, unit * (0.62 + p.z * 0.5), a * (k ? 1 : 0.42) * (0.36 + 0.6 * abs(p.w) ** 3 + 0.2 * p.u), p.c);
      }
    };
    pec(this.pecF, 0);
    // 体の下地（うしろの粒が透けて形がにごらないように）
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = a * 0.86;
    const fade = (c) => { const g = ctx.createLinearGradient(X + bx[n] * S, 0, X + bx[(n * 0.86) | 0] * S, 0); g.addColorStop(0, `rgba(${c}, 0)`); g.addColorStop(1, `rgba(${c}, 1)`); return g; }; // 尾の付け根へ向かって、うすれて尾びれにとける
    ctx.fillStyle = fade('8, 16, 34');
    ctx.beginPath();
    for (let i = 0; i <= WHALE_N; i += 2) ctx.lineTo(X + (bx[i] + nx[i] * top[i]) * S, Y - (by[i] + ny[i] * top[i]) * S);
    for (let i = WHALE_N; i >= 0; i -= 2) ctx.lineTo(X + (bx[i] - nx[i] * bot[i]) * S, Y - (by[i] - ny[i] * bot[i]) * S);
    ctx.fill();
    const lg = ctx.createLinearGradient(X + 0.1 * S, Y - 0.3 * S, X, Y + 0.38 * S);
    for (const [o, c] of [[0, '#86bdf0'], [0.22, '#3f76ba'], [0.5, '#142f60'], [0.64, '#22406e'], [0.84, '#7d93b0'], [1, '#263a5c']]) lg.addColorStop(o, c);
    ctx.save(); ctx.clip(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a * 0.42; ctx.fillStyle = lg; ctx.fillRect(X + bx[(n * 0.9) | 0] * S, Y - S, S * 3, S * 2); ctx.restore();
    for (let i = 0; i < 10; i++) { const q = 0.9 + i * 0.01, k = (n * q) | 0, k2 = Math.min(n, (n * (q + 0.01)) | 0), al = 0.42 * (1 - i / 10); if (k2 <= k) continue; ctx.globalAlpha = a * al; ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = lg; ctx.beginPath(); for (const m of [k, k2]) ctx.lineTo(X + (bx[m] + nx[m] * top[m]) * S, Y - (by[m] + ny[m] * top[m]) * S); for (const m of [k2, k]) ctx.lineTo(X + (bx[m] - nx[m] * bot[m]) * S, Y - (by[m] - ny[m] * bot[m]) * S); ctx.fill(); }
    ctx.globalCompositeOperation = 'lighter';
    for (const p of this.dor) {
      // 背びれ：小さな三角。前はなだらか、後ろは少しえぐれる
      const h = (p.w * 0.5 + 0.5) * p.u;
      const q = (0.665 - 0.085 * p.u + 0.055 * h) * WHALE_N;
      const i = q | 0;
      const f = q - i;
      const y = lerp(top[i], top[i + 1], f) - 0.012 + 0.066 * h;
      put(lerp(bx[i], bx[i + 1], f) + nx[i] * y, lerp(by[i], by[i + 1], f) + ny[i] * y, unit * 0.85, a * 0.42, 'sky');
    }
    for (const p of this.join) put(bx[n] + p.s * 0.1, by[n] + p.w * 0.062 + p.s * 0.02, unit * (0.66 + p.z * 0.6), a * (0.42 + 0.3 * p.z) * (1 - abs(p.s) / 1.8), p.c);
    for (const p of this.body) {
      const i = p.s | 0;
      const f = p.s - i;
      const h = p.v > 0 ? lerp(top[i], top[i + 1], f) * p.v : lerp(bot[i], bot[i + 1], f) * p.v;
      const x = lerp(bx[i], bx[i + 1], f) + lerp(nx[i], nx[i + 1], f) * h;
      const y = lerp(by[i], by[i + 1], f) + lerp(ny[i], ny[i + 1], f) * h;
      // 水面からさす光のゆらめきが、背をゆっくり流れる
      const cau = p.v > -0.2 ? 0.2 * sin(p.s * 0.16 + t * 0.9 + 2 * sin(p.v * 3 + t * 0.35)) ** 2 * (0.4 + p.v * 0.6) : 0;
      put(x, y, unit * (0.66 + p.z * p.z * 1.05), a * lerp(p.lit + cau, 0.36, clamp((p.s / n - 0.84) * 7)) * (0.92 + 0.08 * sin(t * 1.1 + p.j)), p.c);
    }
    pec(this.pecN, 1);
    // 目：小さな光を1つ
    const e = (WHALE_N * 0.17) | 0;
    const ex = bx[e] - nx[e] * 0.052;
    const ey = by[e] - ny[e] * 0.052;
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = a * 0.95;
    ctx.fillStyle = '#04070f';
    ctx.beginPath();
    ctx.arc(X + ex * S, Y - ey * S, S * 0.021, 0, TAU);
    ctx.fill();
    ctx.globalCompositeOperation = 'lighter';
    put(ex + 0.004, ey + 0.006, S * 0.014, a, 'white');
  }
}
