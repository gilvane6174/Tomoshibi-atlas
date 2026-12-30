// 季節の絵：粒でできた動物・人の形（骨と面に粒をのせて動かす）
import { rng, hypot, clamp, lerp, tone, TAU, abs, sqrt, sin, ease } from './season-kit.js';

// 3点をなめらかに通る線（翼のふち）
const arc3 = (a, b, c, u) => {
  const [p, q, r] = [(1 - u) * (1 - 2 * u), 4 * u * (1 - u), u * (2 * u - 1)];
  return [a[0] * p + b[0] * q + c[0] * r, a[1] * p + b[1] * q + c[1] * r];
};
const FEATHERS = 15;
export class Figure {
  constructor(parts, pose, density, seed) {
    this.parts = parts;
    const rand = rng(seed);
    const D = 4300 * density;
    const len = (g) => hypot(g[2] - g[0], g[3] - g[1]);
    const inside = (g, x, y) => { // 部品の中へどれだけ入っているか（1 が芯、0 がふち、負は外）
      const [dx, dy] = [g[2] - g[0], g[3] - g[1]];
      const h = clamp(((x - g[0]) * dx + (y - g[1]) * dy) / (dx * dx + dy * dy || 1e-9));
      return 1 - hypot(x - g[0] - dx * h, y - g[1] - dy * h) / lerp(g[4], g[5], h);
    };
    this.inside = inside;
    parts.forEach((p, at) => {
      const g = pose[p.id];
      p.dots = [];
      p.near = [];
      p.tone = tone(p.base || p.colors, (p.alpha ?? 1) * (p.lum ?? (p.glow ? 2.2 : 1)));
      if (!g) return;
      const add = (o) => p.dots.push({ j: rand() * TAU, z: rand() ** 1.6, c: p.colors[(rand() * p.colors.length) | 0], hi: rand() < 0.05 ? 0.38 : 0, ...o });
      const size = p.wing ? 0.62 : p.quad ? abs((g[4] - g[0]) * (g[7] - g[3]) - (g[6] - g[2]) * (g[5] - g[1])) / 2 : (len(g) + g[4] + g[5]) * 2 * Math.max(g[4], g[5]);
      const n = Math.max(10, Math.round(size * D));
      if (!p.wing && !p.quad) p.near = parts.filter((q, k) => { const b = pose[q.id]; return k !== at && b && !q.quad && !q.wing && q.colors === p.colors && (q.alpha ?? 1) === (p.alpha ?? 1) && [0, 0.25, 0.5, 0.75, 1].some((h) => [0, 0.5, 1].some((m) => hypot(lerp(g[0], g[2], h) - lerp(b[0], b[2], m), lerp(g[1], g[3], h) - lerp(b[1], b[3], m)) < (lerp(g[4], g[5], h) + lerp(b[4], b[5], m)) * 0.8)); });
      for (let i = 0; i < n; i++) {
        const u = (0.5 + i * 0.7548776662 + rand() * 0.09) % 1;
        const v = (0.5 + i * 0.5698402910 + rand() * 0.22) % 1;
        if (p.quad || p.wing) { add({ u, v }); continue; }
        // 細い所・丸い端では粒を減らし、どこも同じ濃さにする
        const d = len(g);
        const m = u * (d + g[4] + g[5]) - g[4];
        const cap = m < 0 ? sqrt(clamp(1 - (m / g[4]) ** 2)) : m > d ? sqrt(clamp(1 - ((m - d) / g[5]) ** 2)) : 1;
        if (rand() > (cap * lerp(g[4], g[5], clamp(m / (d || 1e-6)))) / Math.max(g[4], g[5]) + 0.06) continue;
        add({ u, v: v * 2 - 1 });
      }
    });
  }
  draw(E, pose, X, Y, S, t, alpha) {
    const { ctx } = E;
    const spr = E.fine;
    const px = (x) => X + x * S;
    const py = (y) => Y - y * S;
    const unit = clamp(S * 0.0128 * E.k, 0.72, 1.6);
    const put = (q, x, y, al) => {
      const r = unit * (0.74 + q.z * 0.95);
      const k = alpha * al * (0.92 + 0.08 * sin(t * 1.2 + q.j));
      ctx.globalAlpha = k < 1 ? k : 1;
      ctx.drawImage(spr[q.c], px(x) - r, py(y) - r, r * 2, r * 2);
    };
    const lay = (p) => { ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = alpha * (p.solid ? 1 : 0.96); ctx.fillStyle = p.tone; ctx.beginPath(); };
    for (const p of this.parts) {
      const g = pose[p.id];
      if (!g) continue;
      const k = p.alpha ?? 1;
      if (p.wing) { this.wing(ctx, p, g, k, lay, put, px, py); continue; }
      if (p.eye) {
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = alpha;
        for (const [c, r, o] of [['#05070d', 1.25, 0], [p.eye, 0.95, 0], ['#fff', 0.36, 0.35]]) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(px(g[0] - g[4] * o), py(g[1] + g[4] * o), g[4] * S * r, 0, TAU); ctx.fill(); }
        continue;
      }
      if (p.quad) {
        lay(p);
        ctx.moveTo(px(g[0]), py(g[1]));
        for (let i = 2; i < 8; i += 2) ctx.lineTo(px(g[i]), py(g[i + 1]));
        ctx.fill();
        ctx.globalCompositeOperation = 'lighter';
        for (const q of p.dots) put(q, lerp(lerp(g[0], g[2], q.u), lerp(g[6], g[4], q.u), q.v), lerp(lerp(g[1], g[3], q.u), lerp(g[7], g[5], q.u), q.v), k * (0.2 + 0.4 * abs(q.v * 2 - 1) ** 3 + q.hi));
        continue;
      }
      const [ax, ay, bx, by, ra, rb] = g;
      const d = hypot(bx - ax, by - ay) || 1e-6;
      const [ex, ey] = [(bx - ax) / d, (by - ay) / d];
      const an = Math.atan2(-ey, ex);
      const to = Math.acos(clamp((ra - rb) / d, -1, 1)); // 2つの円に接する線で、くびれのない輪郭にする
      lay(p);
      if (d > abs(ra - rb)) {
        ctx.arc(px(ax), py(ay), ra * S, an + to, an - to + TAU);
        ctx.arc(px(bx), py(by), rb * S, an - to, an + to);
      } else ctx.arc(px(ra > rb ? ax : bx), py(ra > rb ? ay : by), Math.max(ra, rb) * S, 0, TAU);
      ctx.fill();
      ctx.globalCompositeOperation = 'lighter';
      const near = p.near.map((q) => pose[q.id]).filter(Boolean);
      const L = d + ra + rb;
      for (const q of p.dots) {
        const m = q.u * L - ra;
        const r = lerp(ra, rb, clamp(m / d));
        const e = m < 0 ? m / ra : m > d ? (m - d) / rb : 0;
        const w = sqrt(1 - e * e) * q.v;
        const x = ax + ex * m - ey * w * r;
        const y = ay + ey * m + ex * w * r;
        let J = 0;
        for (const b of near) { const o = this.inside(b, x, y) * 2.4; if (o > J) J = o; }
        const f = 1 - ease(J);
        const nx = (ex * e - ey * w) * f;
        const ny = (ey * e + ex * w) * f;
        const rim = Math.max(0, nx * nx + ny * ny - 0.72) / 0.28;
        const lit = 0.17 + 1.45 * clamp(-0.34 * nx + 0.84 * ny + 0.15) ** 1.4 + 0.5 * rim * (0.35 + 0.65 * clamp(ny + 0.4)) + q.hi + 0.09 * (1 - f) + (p.glow ? 0.5 : 0);
        put(q, x, y, k * lit);
      }
    }
  }
  // 翼：前のふちと後ろのふちをなめらかな線でつなぎ、羽を1枚ずつ並べて見せる
  wing(ctx, p, g, k, lay, put, px, py) {
    const [l0, l1, l2, t0, t1, t2] = g;
    const at = (u, v) => {
      const a = arc3(l0, l1, l2, u);
      const b = arc3(t0, t1, t2, u);
      const fr = (u * FEATHERS) % 1;
      const w = v * (1 - (0.05 + 0.13 * u) * (2 * fr - 1) ** 2) * (u > 0.86 ? sqrt(clamp(1 - ((u - 0.86) / 0.14) ** 2)) : 1);
      return [lerp(a[0], b[0], w), lerp(a[1], b[1], w)];
    };
    lay(p);
    for (let i = 0; i <= 30; i++) { const [x, y] = at(i / 30, 0); ctx.lineTo(px(x), py(y)); }
    for (let i = FEATHERS * 6; i >= 0; i--) { const [x, y] = at(Math.min(0.9999, i / (FEATHERS * 6)), 1); ctx.lineTo(px(x), py(y)); }
    ctx.fill();
    // 横から見て細くなったときに、粒が重なって光りすぎないようにする
    const [c1, c2] = [at(0.5, 0), at(0.5, 0.98)];
    const thin = clamp(0.3 + hypot(c1[0] - c2[0], c1[1] - c2[1]) * hypot(l2[0] - l0[0], l2[1] - l0[1]) * 1.5);
    ctx.globalCompositeOperation = 'lighter';
    for (const q of p.dots) {
      const [x, y] = at(q.u, q.v);
      const fr = (q.u * FEATHERS) % 1;
      const quill = q.v > 0.3 ? 1 - 0.72 * abs(2 * fr - 1) ** 1.6 : 0.8; // 羽と羽のあいだは暗い
      const dark = p.dark && q.v > 0.42 - q.u * 0.2;
      const c = q.c;
      if (dark) q.c = q.z < 0.6 ? 'ink' : 'violet';
      put(q, x, y, k * thin * (dark ? 0.32 : 1) * ((0.27 + 1.2 * (1 - q.v) ** 2.6) * quill + 0.2 * q.v ** 6 + q.hi * 0.8));
      q.c = c;
    }
  }
}
