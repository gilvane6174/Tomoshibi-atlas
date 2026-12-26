// 吉岡美術館 共通：夜空の星のきらめきの移ろい・流れ星と、灯火のそばで海からはねる小さな魚（誰にも届かない灯台・誰もいない駅で使う）
// どれも、こまかい光の粒だけで描く。grain.js から毎コマ呼ばれる
// ・外部の読み込み・保存・通信はしない。点滅はしない（星は数秒かけて、ゆっくり明るさと色が移ろう）
(function () {
  'use strict';
  const D = document, G = window, TAU = Math.PI * 2;
  let sd = 4711; const rnd = () => { sd = (Math.imul(sd, 1664525) + 1013904223) >>> 0; return sd / 4294967296; };
  const R = (a, b) => a + (b - a) * Math.random(), clamp = (v, a, b) => (v < a ? a : v > b ? b : v), ss = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const INK = ['206,224,255', '255,232,190', '255,204,222', '184,244,240', '222,206,255'], TEX = [];
  function dot(i) { if (TEX[i]) return TEX[i]; const o = D.createElement('canvas'); o.width = o.height = 48; const c = o.getContext('2d'), g = c.createRadialGradient(24, 24, 0, 24, 24, 24); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.12, `rgba(${INK[i]},.92)`); g.addColorStop(0.34, `rgba(${INK[i]},.22)`); g.addColorStop(1, `rgba(${INK[i]},0)`); c.fillStyle = g; c.fillRect(0, 0, 48, 48); TEX[i] = o; return o; }
  const put = (c, i, x, y, r, a) => { if (a < 0.012) return; c.globalAlpha = a > 1 ? 1 : a; c.drawImage(dot(i), x - r, y - r, r * 2, r * 2); };
  const STARS = []; for (let i = 0; i < 260; i++) STARS.push({ x: rnd(), y: Math.pow(rnd(), 1.25), s: 1.5 + 3.4 * Math.pow(rnd(), 4), w: 0.42 + 0.7 * rnd(), p: rnd() * TAU, q: rnd() * TAU, c: i % 5 });

  // ---- 星：それぞれの速さで明るさと色が移ろい、空をわたる風のような、きらめきの波も通る ----
  function stars(c, W, HY, T, out, eco, k) {
    c.save(); c.globalCompositeOperation = 'lighter';
    const wave = (T * 0.035) % 1.7 - 0.35;
    for (let i = 0, n = eco ? 90 : STARS.length; i < n; i++) {
      const s = STARS[i], x = s.x * W, y = s.y * HY, b = 0.5 + 0.5 * Math.sin(T * s.w + s.p), d = s.x * 0.8 + s.y * 0.35 - wave, v = Math.exp(-d * d * 70), a = (0.1 + 0.62 * b * b * b + 0.5 * v) * out * (1 - 0.5 * ss(0.75, 1, s.y)), t = 0.5 + 0.5 * Math.sin(T * 0.21 + s.q), r = s.s * k * (0.82 + 0.4 * b + 0.35 * v);
      put(c, s.c, x, y, r, a * t); put(c, (s.c + 2) % 5, x, y, r, a * (1 - t));
      if (s.s > 3.6) { c.globalAlpha = Math.min(1, a * 0.5); c.fillStyle = '#eef4ff'; const l = r * 1.9; for (let j = 1; j < 7; j++) { const q = l * j / 7, z = 0.9 * (1 - j / 8); c.fillRect(x - q, y - z / 2, z, z); c.fillRect(x + q, y - z / 2, z, z); c.fillRect(x - z / 2, y - q, z, z); c.fillRect(x - z / 2, y + q, z, z); } }
    }
    c.restore(); c.globalAlpha = 1;
  }

  // ---- 流れ星：先は白く、尾は水色・ばら色・金色の粒になってほどける。ときどき、いくつか続けて流れる ----
  const M = { list: [], next: 5, shower: 46, last: 0 };
  function meteor(x, y, T, o) { const an = 2.62 + R(-0.16, 0.16); M.list.push(Object.assign({ x, y, t0: T, an, len: R(0.26, 0.46), life: R(1.5, 2.2), c: Math.floor(R(0, 5)), sz: R(0.8, 1.25), s: Math.floor(R(0, 9999)) }, o || {})); if (M.list.length > 14) M.list.shift(); }
  function meteors(c, W, H, HY, T, out, eco) {
    if (T < M.last - 0.01 || T - M.last > 5) { M.list = []; M.next = T + 3; M.shower = T + 46; } M.last = T; const a = W / H;
    if (T > M.next) { meteor(R(0.12, 0.98) * a, R(0.0, 0.2), T); M.next = T + R(6, 14); }
    if (T > M.shower) { for (let i = 0; i < 6; i++) meteor(R(0.2, 1.02) * a, R(0.0, 0.18), T + i * R(0.5, 0.9)); M.shower = T + R(60, 90); }
    c.save(); c.globalCompositeOperation = 'lighter'; c.beginPath(); c.rect(0, 0, W, HY); c.clip();
    for (let i = M.list.length - 1; i >= 0; i--) {
      const m = M.list[i], e = T - m.t0; if (e < 0) continue; if (e > m.life + 2.4) { M.list.splice(i, 1); continue; }
      const u = clamp(e / m.life, 0, 1), go = 1 - Math.pow(1 - u, 1.7), cx = Math.cos(m.an), cy = -Math.sin(m.an) * -1, n = eco ? 90 : 260, L = m.len * H;
      const X = (g) => m.x * H + cx * L * g * 1.5, Y = (g) => m.y * H + Math.abs(cy) * L * g * 1.5 + 0.02 * H * g * g;
      for (let j = 0; j < n; j++) { // 通ったあとに残る粒。少しずつ広がって、うすれる
        const g = j / n, at = 1 - Math.pow(1 - g, 1 / 1.7), ag = e - at * m.life; if (g > go || ag < 0) continue;
        const h1 = Math.abs(Math.sin(j * 12.9898 + m.s) * 43758.5) % 1, h2 = Math.abs(Math.sin(j * 78.233 + m.s) * 12543.1) % 1, f = Math.exp(-ag * (1.1 + 1.6 * h1)) * ss(0, 0.12, g) * (1 - 0.35 * g), w = (h2 - 0.5) * (1.2 + 9 * ag) * m.sz;
        put(c, (m.c + (j % 3)) % 5, X(g) + w * 0.5, Y(g) + w + ag * 5 * h1, (2.4 + 4.2 * h1 * h1) * m.sz * (H / 900 * 0.5 + 0.5), f * 1.25 * out);
      }
      const hd = Math.sin(Math.min(1, u * 1.02) * Math.PI) * out; put(c, m.c, X(go), Y(go), 20 * m.sz * (H / 900 * 0.5 + 0.5), hd * 0.9); put(c, 0, X(go), Y(go), 8 * m.sz, hd);
    }
    c.restore(); c.globalAlpha = 1;
  }

  // ---- 魚：頭を右に向けた姿を、粒の集まりで用意しておく（長さ 1） ----
  const BODY = []; {
    const half = (x) => { const t = clamp((x + 0.36) / 0.86, 0, 1); return t < 0.62 ? 0.024 + 0.121 * ss(0, 0.62, t) : 0.145 * Math.sqrt(Math.max(0, 1 - Math.pow((t - 0.62) / 0.38, 2.2))); }, col = (x, v, z) => { const t = clamp((x + 0.62) / 1.1, 0, 1), A = [176, 150, 255], B = [64, 178, 255], C = [120, 246, 240], q = t < 0.45 ? t / 0.45 : (t - 0.45) / 0.55, P = t < 0.45 ? A : B, Q = t < 0.45 ? B : C, w = ss(0.15, 0.95, v) * 0.7; return [0, 1, 2].map((i) => Math.round(clamp((P[i] + (Q[i] - P[i]) * q) * (1 - w) + 246 * w + (z > 0.93 ? 60 : (z - 0.5) * 34), 0, 255))).join(','); };
    for (let i = 0; i < 1500; i++) { const x = -0.34 + 0.84 * rnd(), v = (rnd() + rnd()) - 1, z = rnd(); BODY.push([x, v * half(x), `rgb(${col(x, v * (Math.abs(v) > 0.5 ? 1.2 : 1), z)})`, z > 0.93 ? 1.9 : 0.8 + 0.6 * rnd(), 0.5 + 0.5 * rnd()]); }
    for (let i = 0; i < 420; i++) { const u = rnd(), sg = rnd() < 0.5 ? -1 : 1, w = rnd(); BODY.push([-0.33 - 0.27 * u, sg * u * (0.05 + 0.17 * w), `rgb(${col(-0.6, 0.2 * w, rnd())})`, 0.7 + 0.5 * rnd(), 0.4 + 0.5 * (1 - u * 0.6)]); } // 尾びれ
    for (let i = 0; i < 120; i++) { const u = rnd(), w = rnd(); BODY.push([0.12 - 0.26 * u - 0.07 * w, -(half(0.12 - 0.26 * u) + 0.075 * w * Math.sin(Math.PI * (0.15 + 0.7 * u))), `rgb(${col(-0.3 + 0.3 * w, 0, rnd())})`, 0.7 + 0.4 * rnd(), 0.6 - 0.3 * w]); } // 背びれ
    for (let i = 0; i < 70; i++) { const u = rnd(); BODY.push([0.12 - 0.17 * u, 0.05 + 0.13 * u + 0.04 * (rnd() - 0.5), `rgb(${col(0.1, 0.5, rnd())})`, 0.8, 0.7]); } // 胸びれ
  }
  const HT = []; for (let i = 0; i < 512; i++) HT.push(rnd());
  const FISH = [];
  function leap(x, y, T) { const d = clamp((-0.02 - y) / 0.46, 0.04, 1), len = 0.034 + 0.076 * d, dir = Math.random() < 0.5 ? 1 : -1; FISH.push({ x: x + dir * -len * 0.5, y, t0: T, len, dir, up: len * R(2.1, 2.6), go: len * R(1.7, 2.2), life: 1.0 + 0.35 * d, s: Math.random() * 99 }); if (Math.random() < 0.4) FISH.push({ x: x + dir * len * 0.4, y: y - 0.004, t0: T + 0.42, len: len * 0.72, dir, up: len * 1.5, go: len * 1.5, life: 0.95 + 0.25 * d, s: Math.random() * 99 }); if (FISH.length > 10) FISH.splice(0, FISH.length - 10); }
  function splash(c, x, y, len, e, n, s, out) { // 水しぶきと、ひろがる波紋（どちらも粒）
    if (e < 0 || e > 2.2) return; for (let i = 0; i < n; i++) { const o = Math.floor(s * 31), h1 = HT[(i * 7 + o) & 511], h2 = HT[(i * 13 + o + 91) & 511], h3 = HT[(i * 5 + o + 200) & 511], vx = (h3 - 0.5) * 2.6 * len, vy = (1.1 + 2.1 * h2) * len, g = 5.4 * len, py = vy * e - g * e * e; if (py < 0) continue; put(c, [3, 0, 4][i % 3], x + vx * e, y - py, (0.022 + 0.03 * h1) * len + 0.7, (0.9 - 0.6 * e) * out); }
    for (let k = 0; k < 3; k++) { const q = e - k * 0.22; if (q < 0) continue; const r = len * (0.2 + 1.15 * Math.pow(q, 0.7)), a = 0.62 * Math.exp(-q * 1.9) * ss(0, 0.1, q) * out, m = 58; for (let i = 0; i < m; i++) { const an = i / m * TAU + k, j = 1 + 0.07 * Math.sin(i * 7.7 + s); put(c, i % 4 ? 3 : 0, x + Math.cos(an) * r * j, y + Math.sin(an) * r * 0.2 * j, 1 + 0.016 * len, a * (0.55 + 0.45 * Math.sin(i * 3.1 + s))); } }
  }
  function fish(c, X, Y, H, T, out, eco) {
    if (!FISH.length) return; c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = FISH.length - 1; i >= 0; i--) {
      const f = FISH[i], e = T - f.t0; if (e > f.life + 2.4 || e < -3) { FISH.splice(i, 1); continue; }
      const L = f.len * H, x0 = X(f.x), y0 = Y(f.y), x1 = x0 + f.dir * f.go * H, u = e / f.life, at = (v) => [x0 + (x1 - x0) * v, y0 - 4 * f.up * H * v * (1 - v) + L * 0.3];
      if (e < 0) { if (e > -0.6) put(c, 3, x0, y0, L * 0.9, 0.4 * (1 + e / 0.6) * out); continue; }
      put(c, 3, x0, y0, L * 1.3, 0.35 * Math.exp(-e * 2.4) * out); splash(c, x0, y0, L, e, 34, f.s, out); splash(c, x1, y0, L * 1.1, e - f.life * 0.93, 46, f.s + 5, out);
      if (u >= 1.02) continue;
      const [px, py] = at(u), vx = (x1 - x0), vy = -4 * f.up * H * (1 - 2 * u), an = Math.atan2(vy, Math.abs(vx) * 1.15), ca = Math.cos(an), sa = Math.sin(an), z = Math.max(1, L / 62);
      c.save(); c.beginPath(); c.rect(px - L * 4, y0 - H, L * 8, H + 1); c.clip(); // 水の上に出ている所だけ
      put(c, 3, px, py, L * 0.95, 0.3 * out); put(c, 4, px - f.dir * ca * L * 0.3, py - sa * L * 0.3, L * 0.6, 0.2 * out);
      for (let j = 0, n = eco ? 14 : 42; j < n; j++) { const q = u - 0.02 - 0.3 * (j / n); if (q < 0) break; const [tx, ty] = at(q), h = Math.abs(Math.sin(j * 9.1 + f.s) * 999) % 1; put(c, j % 3 ? 3 : 4, tx + (h - 0.5) * L * 0.25, ty + (Math.abs(Math.sin(j * 5.3) * 77) % 1 - 0.3) * L * 0.3 + j * 0.02 * L, 1 + 1.6 * h * z, 0.65 * (1 - j / n) * out); } // こぼれるしずく
      c.globalCompositeOperation = 'source-over'; for (let j = 0, st = eco ? 2 : 1; j < BODY.length; j += st) {
        const [bx, by0, col, s, a] = BODY[j], by = by0 + 0.13 * Math.sin(bx * 5.2 + e * 15) * Math.pow(0.5 - bx, 1.4) , rx = bx * ca - by * sa, ry = bx * sa + by * ca, r = s * z * 0.92 * (st === 2 ? 1.4 : 1);
        c.globalAlpha = Math.min(1, a * (0.78 + 0.22 * Math.sin(e * 5 + j))) * out; c.fillStyle = col; c.fillRect(px + f.dir * rx * L - r / 2, py + ry * L - r / 2, r, r);
      }
      { for (let j = 0; j < 9; j++) { const q = BODY[(j * 131) % 1400], tw = Math.pow(0.5 + 0.5 * Math.sin(e * 6 + j * 2), 2), by = q[1] + 0.13 * Math.sin(q[0] * 5.2 + e * 15) * Math.pow(0.5 - q[0], 1.4); c.globalCompositeOperation = 'lighter'; put(c, j % 2 ? 0 : 3, px + f.dir * (q[0] * ca - by * sa) * L, py + (q[0] * sa + by * ca) * L, 0.09 * L, 0.7 * tw * out); } const ex = 0.33, ey = -0.03, qx = px + f.dir * (ex * ca - ey * sa) * L, qy = py + (ex * sa + ey * ca) * L; c.globalCompositeOperation = 'source-over'; c.globalAlpha = 0.9 * out; c.fillStyle = '#0c1a3a'; c.beginPath(); c.arc(qx, qy, 0.03 * L, 0, TAU); c.fill(); c.globalCompositeOperation = 'lighter'; put(c, 0, qx + 0.008 * L, qy - 0.009 * L, 0.022 * L, 0.9 * out); }
      c.restore();
    }
    c.restore(); c.globalAlpha = 1;
  }
  function clear() { FISH.length = 0; M.list = []; M.last = 0; M.next = 5; M.shower = 46; }
  G.LhNight = { stars, meteors, meteor, leap, fish, clear, put };
})();
