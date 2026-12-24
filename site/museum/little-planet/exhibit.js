// 吉岡美術館 毒の棟 P-15 小さな惑星
// 宇宙に浮かぶ小さな星を、上寄りに大きく描く。海と陸・雲・夜の街明かり・大気のにじみ・球の陰影で、写真寄りの星にする。
// 星は北極の上から見下ろす向きで、ゆっくり回る。ふちには小さな人たちが歩き、触れると家や木が建つ。
// やがて人々は地面に光る線（境目）を引き、色で分かれ、ふちに壁を立て、小さな煙が上がる。星にひびが走り、かけらになって離れ、
// かけらはまた集まって新しい星になる。そこではまた、だれかが一輪の花を植えている。
// 2D の canvas だけで描く。外部の読み込み・保存・通信はない。HTML の文字列は差しこまない。点滅はしない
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
  function rng(seed) { let s = (seed * 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  const emit = (t, v) => { try { G.dispatchEvent(new CustomEvent('mu-demo', { detail: { t, v: v || 0 } })); } catch (e) { } };
  // 読み上げ用（#notice は画面には出ない）。仕掛けの案内は出さず、物語の区切りだけを短く伝える
  let noticeT = 0;
  function say(ja, en, ms) { const n = $('notice'); if (!n) return; n.textContent = L(ja, en); n.classList.add('on'); clearTimeout(noticeT); noticeT = setTimeout(() => n.classList.remove('on'), ms || 7000); }
  const FONT = '"Hiragino Mincho ProN","Yu Mincho","Noto Serif JP",serif';
  const mk = (w, h) => { const c = D.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  const S = { W: 1, H: 1, M: 100, T: 0, idle: 0, dpr: 1, pointer: null };

  // 太陽は左上の奥。光の向き（画面上の向き）
  const SUN = (() => { const x = -0.64, y = -0.58, l = Math.hypot(x, y); return { x: x / l, y: y / l }; })();

  // ---------------- 3次元のなめらかな雑音（星の地形・雲） ----------------
  function makeNoise(seed) {
    const r = rng(seed + 11);
    const perm = []; for (let i = 0; i < 256; i++) perm.push(i);
    for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = perm[i]; perm[i] = perm[j]; perm[j] = t; }
    const p = new Uint8Array(512); for (let i = 0; i < 512; i++) p[i] = perm[i & 255];
    const v = new Float32Array(256); for (let i = 0; i < 256; i++) v[i] = r();
    const h = (x, y, z) => v[p[p[p[x & 255] + (y & 255)] + (z & 255)]];
    function n3(x, y, z) {
      const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
      let fx = x - xi, fy = y - yi, fz = z - zi;
      fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz);
      const a = lerp(lerp(h(xi, yi, zi), h(xi + 1, yi, zi), fx), lerp(h(xi, yi + 1, zi), h(xi + 1, yi + 1, zi), fx), fy);
      const b = lerp(lerp(h(xi, yi, zi + 1), h(xi + 1, yi, zi + 1), fx), lerp(h(xi, yi + 1, zi + 1), h(xi + 1, yi + 1, zi + 1), fx), fy);
      return lerp(a, b, fz);
    }
    return function fbm(x, y, z, oct) { let s = 0, a = 0.5, n = 0; for (let i = 0; i < oct; i++) { s += a * n3(x, y, z); n += a; x = x * 2.03 + 17.3; y = y * 2.03 + 5.1; z = z * 2.03 + 9.7; a *= 0.5; } return s / n; };
  }

  // ---------------- 星の模様を作る（少しずつ作れるように、行ごとに進める） ----------------
  function PlanetGen(seed, T) {
    this.T = T; this.row = 0; this.done = false; this.seed = seed;
    this.f1 = makeNoise(seed); this.f2 = makeNoise(seed * 7 + 3); this.f3 = makeNoise(seed * 13 + 5);
    this.e = new Float32Array(T * T); this.m = new Float32Array(T * T); this.cl = new Float32Array(T * T);
    const r = rng(seed + 99); this.o = [r() * 50, r() * 50, r() * 50, r() * 50];
    this.hue = r(); // 星ごとに少しだけ色合いを変える
  }
  PlanetGen.prototype.step = function (rows) {
    const T = this.T, f1 = this.f1, f2 = this.f2, f3 = this.f3, o = this.o;
    const end = Math.min(T, this.row + rows);
    for (let j = this.row; j < end; j++) {
      const dy = (j + 0.5) / T * 2 - 1;
      for (let i = 0; i < T; i++) {
        const dx = (i + 0.5) / T * 2 - 1, d2 = dx * dx + dy * dy, k = j * T + i;
        if (d2 > 1.02) { this.e[k] = -1; continue; }
        const dz = Math.sqrt(Math.max(0, 1 - d2));
        const q = f1(dx * 1.3 + o[0], dy * 1.3, dz * 1.3, 3);
        this.e[k] = f1(dx * 1.9 + q * 1.4, dy * 1.9 + o[1], dz * 1.9 - q, 5);
        this.m[k] = f2(dx * 2.2, dy * 2.2 + o[2], dz * 2.2, 3);
        const w = f3(dx * 1.4, dy * 1.4, dz * 1.4 + o[3], 2);
        this.cl[k] = f3(dx * 3.1 + w * 2.2, dy * 2.4 - w * 1.6, dz * 3.1, 4);
      }
    }
    this.row = end;
    if (this.row >= T) this.finish();
    return this.done;
  };
  PlanetGen.prototype.finish = function () {
    const T = this.T, e = this.e, m = this.m, cl = this.cl;
    // 海と陸の境：おおよそ4割が陸になる高さ
    const samp = []; for (let k = 0; k < e.length; k += 7) if (e[k] >= 0) samp.push(e[k]);
    samp.sort((a, b) => a - b);
    const sea = samp[Math.floor(samp.length * 0.6)] || 0.5, top = samp[samp.length - 1] || 1;
    const cls = []; for (let k = 0; k < cl.length; k += 7) if (e[k] >= 0) cls.push(cl[k]);
    cls.sort((a, b) => a - b); const c0 = cls[Math.floor(cls.length * 0.55)] || 0.5, c1 = cls[Math.floor(cls.length * 0.93)] || 0.7;
    const oc = mk(T, T), ld = mk(T, T), cd = mk(T, T);
    const ox = oc.getContext('2d'), lx = ld.getContext('2d'), kx = cd.getContext('2d');
    const OI = ox.createImageData(T, T), LI = lx.createImageData(T, T), CI = kx.createImageData(T, T);
    const hs = this.hue;
    const lights = [];
    const rr = rng(this.seed + 7);
    for (let j = 0; j < T; j++) {
      for (let i = 0; i < T; i++) {
        const k = j * T + i, ev = e[k];
        if (ev < 0) continue;
        const dx = (i + 0.5) / T * 2 - 1, dy = (j + 0.5) / T * 2 - 1;
        const rad = Math.sqrt(dx * dx + dy * dy);
        const edge = clamp((1 - rad) * T * 0.5, 0, 1); // ふちをなめらかに
        const p = k * 4;
        // 海：深いほど濃い藍、浅い所は青緑
        const depth = clamp((sea - ev) / 0.1, 0, 1);
        const sh = 1 - depth;
        const nz = (m[k] - 0.5) * 18;
        OI.data[p] = clamp(lerp(6, 30 + sh * 36, sh) + nz * 0.3 + hs * 6, 0, 255);
        OI.data[p + 1] = clamp(lerp(24, 92 + sh * 70, Math.pow(sh, 1.4)) + nz * 0.5, 0, 255);
        OI.data[p + 2] = clamp(lerp(64, 150 + sh * 22, Math.pow(sh, 1.1)) + nz, 0, 255);
        OI.data[p + 3] = 255 * edge;
        // 陸
        if (ev >= sea) {
          const h = (ev - sea) / Math.max(0.01, top - sea);
          const mo = m[k];
          let r0, g0, b0;
          if (h < 0.035) { r0 = 198; g0 = 184; b0 = 140; }
          else {
            const dry = clamp((0.47 - mo) * 3, 0, 1), wet = clamp((mo - 0.5) * 3.5, 0, 1);
            r0 = lerp(lerp(80, 168, dry), 40, wet); g0 = lerp(lerp(124, 144, dry), 92, wet); b0 = lerp(lerp(64, 98, dry), 54, wet);
            if (h > 0.42) { const t = clamp((h - 0.42) / 0.3, 0, 1); r0 = lerp(r0, 126, t); g0 = lerp(g0, 110, t); b0 = lerp(b0, 92, t); }
            if (h > 0.74) { const t = clamp((h - 0.74) / 0.12, 0, 1); r0 = lerp(r0, 236, t); g0 = lerp(g0, 240, t); b0 = lerp(b0, 246, t); }
          }
          // 山のかげ（左上からの光で、斜面を明るく・暗く）
          const k1 = k - T - 1 >= 0 ? k - T - 1 : k, k2 = k + T + 1 < e.length ? k + T + 1 : k;
          const sl = ((e[k2] >= 0 ? e[k2] : ev) - (e[k1] >= 0 ? e[k1] : ev)) * 60;
          const shade = clamp(1 + sl, 0.72, 1.3);
          const grain = 1 + (cl[k] - 0.5) * 0.18;
          LI.data[p] = clamp(r0 * shade * grain, 0, 255); LI.data[p + 1] = clamp(g0 * shade * grain, 0, 255); LI.data[p + 2] = clamp(b0 * shade * grain, 0, 255);
          LI.data[p + 3] = 255 * edge * clamp((ev - sea) * 400, 0, 1);
          // 街明かりの候補：海辺に近い低地
          if (h > 0.02 && h < 0.34 && rr() < 0.012 && m[k] > 0.36) lights.push([dx, dy, h]);
        }
        // 雲
        const ca = clamp((cl[k] - c0) / (c1 - c0), 0, 1);
        const cA = ca * ca * (3 - 2 * ca);
        CI.data[p] = 246; CI.data[p + 1] = 249; CI.data[p + 2] = 255; CI.data[p + 3] = 235 * cA * edge;
      }
    }
    ox.putImageData(OI, 0, 0); lx.putImageData(LI, 0, 0); kx.putImageData(CI, 0, 0);
    // 雲の影（暗い写し）
    const cshd = mk(T, T), sx = cshd.getContext('2d');
    sx.drawImage(cd, 0, 0); sx.globalCompositeOperation = 'source-in'; sx.fillStyle = 'rgb(2,8,22)'; sx.fillRect(0, 0, T, T);
    // 夜の街明かり：小さな灯の粒をにじませて並べる
    const lt = mk(T, T), tx = lt.getContext('2d');
    tx.globalCompositeOperation = 'lighter';
    lights.slice(0, 420).forEach(([dx, dy, h], i) => {
      const x = (dx + 1) * T / 2, y = (dy + 1) * T / 2, s = T / 400;
      const g = tx.createRadialGradient(x, y, 0, x, y, (2.6 + (i % 5) * 0.7) * s);
      g.addColorStop(0, 'rgba(255,226,160,0.95)'); g.addColorStop(0.35, 'rgba(255,170,90,0.4)'); g.addColorStop(1, 'rgba(255,140,60,0)');
      tx.fillStyle = g; tx.beginPath(); tx.arc(x, y, (2.6 + (i % 5) * 0.7) * s, 0, TAU); tx.fill();
      if (h < 0.12 && i % 3 === 0) { tx.fillStyle = 'rgba(255,240,200,0.9)'; tx.fillRect(x - 0.5 * s, y - 0.5 * s, 1.1 * s, 1.1 * s); }
    });
    this.tex = { ocean: oc, land: ld, cloud: cd, cshd, lights: lt, T };
    this.e = this.m = this.cl = null;
    this.done = true;
  };

  // ---------------- 星のかけら（ひびの道すじ） ----------------
  function makeShards(seed) {
    const r = rng(seed + 31), K = 9, bs = [], c0 = [(r() - 0.5) * 0.3, (r() - 0.5) * 0.3];
    for (let i = 0; i < K; i++) {
      const b = (i + 0.2 + r() * 0.6) / K * TAU, pts = [[c0[0], c0[1]]];
      let a = b;
      for (let s = 1; s <= 6; s++) { a += (r() - 0.5) * 0.5 / (s * 0.5 + 0.5); const rad = s < 6 ? s / 6 * (0.9 + r() * 0.1) : 1.04, t = s / 6; pts.push([lerp(c0[0], 0, t) + Math.cos(a) * rad, lerp(c0[1], 0, t) + Math.sin(a) * rad]); }
      bs.push({ pts, end: Math.atan2(pts[6][1], pts[6][0]) });
    }
    const pieces = [];
    for (let i = 0; i < K; i++) {
      const b0 = bs[i], b1 = bs[(i + 1) % K];
      let a0 = b0.end, a1 = b1.end; while (a1 <= a0) a1 += TAU;
      const mid = (a0 + a1) / 2;
      pieces.push({ b0, b1, a0, a1, mid, d: 0.28 + r() * 0.42, spin: (r() - 0.5) * 0.7, lift: r() });
    }
    return { bs, pieces };
  }

  // ===================== 星の物語 =====================
  const TC = ['#ff8f7e', '#7fb6ff', '#ffd27e', '#c39cff', '#86e3b6'];
  const CLOTH = ['#f3efe6', '#ffd9a8', '#b9dcff', '#f7c6d8', '#c8efc2', '#fff2b0'];
  const SC = {
    C(S) {
      const mob = S.W < S.H * 0.8;
      const r = mob ? Math.min(S.W * 0.40, S.H * 0.22) : Math.min(S.H * 0.31, S.W * 0.27);
      return { x: S.W / 2, y: mob ? S.H * 0.40 : S.H * 0.43, r };
    },
    texSize(S) { return (S.W * S.H < 500000 || quality === 'eco') ? 320 : 400; },
    init(S, first) {
      S.n = (S.n || 0) + 1; S.age = 0; S.rot = S.rot || 0; S.people = []; S.things = []; S.lines = []; S.puffs = []; S.crack = 0;
      S.ph = 'live'; S.sh = 0; S.next = null; S.auto = 3; S.war = 0;
      if (first || !S.gen) { S.gen = new PlanetGen(S.n * 977 + 13, this.texSize(S)); S.gen.step(1e9); }
      S.shards = makeShards(S.n * 131 + 7);
      S.things.push({ a: -Math.PI / 2 - S.rot - 0.25, k: 'flower', t: 0 });
      S.people.push({ a: -Math.PI / 2 - S.rot - 0.17, v: 0, team: -1, cl: CLOTH[0], t: 0, kneel: 1, ph: 0 });
      for (let i = 0; i < 5; i++) S.people.push({ a: R(0, TAU), v: (Math.random() < 0.5 ? -1 : 1) * R(0.08, 0.16), team: -1, cl: pick(CLOTH), t: -1.5 - i * 1.2, ph: R(0, 9) });
    },
    build(S, a, k) {
      if (S.things.length > 30) { const i = S.things.findIndex((t) => t.k !== 'flower'); if (i >= 0) S.things.splice(i, 1); }
      S.things.push({ a, k: k || (Math.random() < 0.5 ? 'house' : (Math.random() < 0.55 ? 'tree' : 'pine')), t: 0, roof: pick(['#b45a44', '#5d7896', '#7a8a52', '#9c6a8a']), h: R(0.85, 1.2) });
    },
    tap(S, U, x, y) {
      const c = this.C(S); const d = Math.hypot(x - c.x, y - c.y);
      if (S.ph !== 'live' || S.crack) { return; }
      if (d < c.r * 1.3) {
        const a = Math.atan2(y - c.y, x - c.x) - S.rot;
        this.build(S, a);
        if (S.people.length < 36) S.people.push({ a: a + 0.05, v: (Math.random() < 0.5 ? -1 : 1) * R(0.08, 0.16), team: -1, cl: pick(CLOTH), t: 0, ph: R(0, 9) });
        U.emit('tap');
      } else if (S.stars.length < 3) {
        // 星のない所に触れると、流れ星がひとつ
        S.stars.push({ x, y, t: 0, a: R(2.3, 2.8) }); U.emit('tick');
      }
    },
    act(S, U) {
      if (S.lines.length && !S.crack) {
        for (const l of S.lines) l.fade = 1;
        S.age = Math.max(14, S.age - 10); U.emit('heal');
        say('線が消えた。', 'The lines are gone.', 3000);
      }
    },
    update(S, U, dt) {
      S.rot += dt * 0.07; S.age += dt; S.T2 = (S.T2 || 0) + dt;
      for (const f of S.stars) f.t += dt; S.stars = S.stars.filter((f) => f.t < 1.8);
      // 次の星の模様は、ひびが入ったころから少しずつ作っておく
      if (S.next && !S.next.done) S.next.step(Math.ceil(S.next.T / 26));
      if (S.ph === 'live') {
        for (const p of S.people) { p.t += dt; if (p.t > 0 && !p.kneel) { p.a += p.v * dt * (S.crack ? 0.3 : 1); p.ph += dt * 6; } if (p.kneel && S.age > 9) p.kneel = 0, p.v = 0.1; }
        for (const t of S.things) t.t += dt;
        // しばらくは、人々が自分で家や木を建てていく
        S.auto -= dt;
        if (S.auto < 0 && S.age < 40 && S.things.length < 16) { S.auto = R(3.5, 6.5); const p = pick(S.people); if (p.t > 0) { this.build(S, p.a + R(-0.05, 0.05)); U.emit('tick'); } }
        if (S.age > 20 && S.lines.filter((l) => !l.fade).length < 5 && Math.random() < dt * 0.22) { S.lines.push({ a: Math.random() * TAU, h: 0 }); U.emit('tick'); }
        for (const l of S.lines) { if (l.fade) l.fade += dt * 0.6; else l.h = Math.min(1, l.h + dt * (S.age > 42 ? 0.14 : 0.05)); }
        S.lines = S.lines.filter((l) => !l.fade || l.fade < 2);
        const live = S.lines.filter((l) => !l.fade);
        if (live.length >= 2) { const sorted = live.map((l) => ((l.a % TAU) + TAU) % TAU).sort((a, b) => a - b); for (const p of S.people) { const a = ((p.a % TAU) + TAU) % TAU; const t = sorted.findIndex((x) => x > a); p.team = t < 0 ? 0 : t; } }
        else for (const p of S.people) p.team = -1;
        S.war = clamp((S.age - 42) / 18, 0, 1);
        if (S.age > 42 && !S.crack && Math.random() < dt * (S.age - 40) * 0.06 && S.puffs.length < 40) { const p = pick(S.people); if (p.t > 0) { S.puffs.push({ a: p.a, t: 0, s: R(0.8, 1.3) }); p.gray = 1; U.emit('bad'); } }
        for (const f of S.puffs) f.t += dt; S.puffs = S.puffs.filter((f) => f.t < 5);
        if (S.age > 64 && !S.crack) { S.crack = 0.01; S.next = new PlanetGen((S.n + 1) * 977 + 13, this.texSize(S)); say('星に、ひびが走る。', 'Cracks run across the planet.', 4000); }
        if (S.crack) { S.crack += dt * 0.11; if (S.crack > 1) { S.ph = 'apart'; S.sh = 0; U.emit('crash'); } }
      } else if (S.ph === 'apart') {
        S.sh = Math.min(1, S.sh + dt * 0.22);
        for (const f of S.puffs) f.t += dt;
        if (S.sh >= 1) { S.hold = (S.hold || 0) + dt; if (S.hold > 1.6 && (!S.next || S.next.done)) { S.hold = 0; if (S.next) S.gen = S.next; S.next = null; S.ph = 'gather'; S.people = []; S.things = []; S.lines = []; S.puffs = []; } }
      } else if (S.ph === 'gather') {
        S.sh = Math.max(0, S.sh - dt * 0.24);
        if (S.sh <= 0) { this.init(S, false); U.emit('loop'); say(`${S.n}つ目の星。だれかが、花を植えている。`, `Planet no. ${S.n}. Someone is planting a flower.`, 7000); }
      }
    },

    // ---------- 描く ----------
    resize(S) { S.bg = null; S.body = null; },
    makeBg(S) {
      const W = S.W, H = S.H, dp = S.dpr, c0 = mk(W * dp, H * dp), c = c0.getContext('2d');
      c.setTransform(dp, 0, 0, dp, 0, 0);
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#02030a'); g.addColorStop(0.6, '#050817'); g.addColorStop(1, '#090a1c');
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      const r = rng(4242);
      // 遠い星雲（ごく淡い）
      [[0.18, 0.78, 0.5, '88,60,150', 0.16], [0.86, 0.22, 0.45, '40,110,150', 0.12], [0.7, 0.85, 0.4, '150,70,120', 0.08]].forEach(([x, y, s, col, a]) => {
        const R0 = Math.max(W, H) * s, gg = c.createRadialGradient(x * W, y * H, 0, x * W, y * H, R0);
        gg.addColorStop(0, `rgba(${col},${a})`); gg.addColorStop(1, `rgba(${col},0)`); c.fillStyle = gg; c.fillRect(0, 0, W, H);
      });
      // 天の川：斜めの淡い帯と、細かな星の粒
      c.save(); c.translate(W * 0.5, H * 0.5); c.rotate(-0.5);
      const band = c.createLinearGradient(0, -H * 0.28, 0, H * 0.28);
      band.addColorStop(0, 'rgba(170,180,230,0)'); band.addColorStop(0.5, 'rgba(170,180,230,0.06)'); band.addColorStop(1, 'rgba(170,180,230,0)');
      c.fillStyle = band; c.fillRect(-W, -H * 0.3, W * 2, H * 0.6);
      for (let i = 0; i < 900; i++) { const x = (r() - 0.5) * W * 2, y = (r() + r() + r() - 1.5) * H * 0.18; c.fillStyle = `rgba(220,225,255,${(0.08 + r() * 0.3).toFixed(2)})`; c.fillRect(x, y, 0.8, 0.8); }
      c.restore();
      // 星（大きさと色をばらばらに）
      for (let i = 0; i < 380; i++) {
        const x = r() * W, y = r() * H, s = Math.pow(r(), 3) * 1.6 + 0.4, a = 0.25 + r() * 0.65;
        const col = r() < 0.15 ? '255,214,170' : r() < 0.2 ? '170,200,255' : '240,240,255';
        if (s > 1.3) { const gg = c.createRadialGradient(x, y, 0, x, y, s * 4); gg.addColorStop(0, `rgba(${col},${a * 0.5})`); gg.addColorStop(1, `rgba(${col},0)`); c.fillStyle = gg; c.fillRect(x - s * 4, y - s * 4, s * 8, s * 8); }
        c.fillStyle = `rgba(${col},${a.toFixed(2)})`; c.beginPath(); c.arc(x, y, s * 0.6, 0, TAU); c.fill();
      }
      // 左上の画面の外に、太陽のあたたかな気配
      const sg = c.createRadialGradient(-W * 0.05, -H * 0.1, 0, -W * 0.05, -H * 0.1, Math.max(W, H) * 0.65);
      sg.addColorStop(0, 'rgba(255,226,180,0.16)'); sg.addColorStop(0.4, 'rgba(255,200,150,0.05)'); sg.addColorStop(1, 'rgba(255,200,150,0)');
      c.fillStyle = sg; c.fillRect(0, 0, W, H);
      S.bg = c0;
      S.tw = []; for (let i = 0; i < 26; i++) S.tw.push({ x: r() * W, y: r() * H, p: r() * 9, s: 0.6 + r() * 0.9, f: 0.25 + r() * 0.35 });
    },
    // 星の本体（海・陸・雲・昼夜・街明かり・大気）を、別の画布に描く
    drawBody(S, C) {
      const r = C.r, dp = S.dpr, pad = Math.ceil(r * 0.06), size = Math.ceil((r + pad) * 2 * dp);
      if (!S.body || S.body.width !== size) { S.body = mk(size, size); S.night = mk(size, size); }
      const c = S.body.getContext('2d'), tex = S.gen.tex, o = (r + pad);
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, size, size);
      c.setTransform(dp, 0, 0, dp, o * dp, o * dp);
      const rot = S.rot;
      const layer = (img, ang, a) => { c.save(); c.globalAlpha = a == null ? 1 : a; c.rotate(ang); c.drawImage(img, -r, -r, r * 2, r * 2); c.restore(); };
      layer(tex.ocean, rot);
      // 海の照り返し（太陽と見る人の間）
      const gx = SUN.x * r * 0.4, gy = SUN.y * r * 0.4;
      const gl = c.createRadialGradient(gx, gy, 0, gx, gy, r * 0.5);
      gl.addColorStop(0, 'rgba(240,250,255,0.42)'); gl.addColorStop(0.2, 'rgba(200,228,252,0.2)'); gl.addColorStop(0.55, 'rgba(150,200,245,0.06)'); gl.addColorStop(1, 'rgba(120,180,240,0)');
      c.fillStyle = gl; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill();
      layer(tex.land, rot);
      // 境の線が引かれた後：区切られた土地を、人々の色でうっすら塗る
      c.save(); c.rotate(rot);
      const live = S.lines.filter((l) => !l.fade && l.h > 0.3);
      if (live.length >= 2) {
        const as = live.map((l) => ((l.a % TAU) + TAU) % TAU).sort((a, b) => a - b);
        for (let i = 0; i < as.length; i++) {
          const a0 = as[i], a1 = i + 1 < as.length ? as[i + 1] : as[0] + TAU;
          c.fillStyle = TC[(i + 1) % as.length % 5]; c.globalAlpha = 0.3 * Math.min(1, (S.age - 20) / 16);
          c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, r, a0, a1); c.closePath(); c.fill();
        }
        c.globalAlpha = 1;
      }
      // 境の線：地面に引かれた、細く光る線（ふちから内側へ伸びる）
      c.lineCap = 'round';
      for (const l of S.lines) {
        const fa = l.fade ? Math.max(0, 1 - l.fade) : 1; if (fa <= 0) continue;
        const ca = Math.cos(l.a), sa = Math.sin(l.a), r0 = r * (1 - 0.98 * l.h);
        const seg = 14;
        c.beginPath();
        for (let s = 0; s <= seg; s++) { const t = s / seg, rr = lerp(r, r0, t), w = Math.sin(t * 9 + l.a * 3) * r * 0.012; const x = ca * rr - sa * w, y = sa * rr + ca * w; if (s) c.lineTo(x, y); else c.moveTo(x, y); }
        c.strokeStyle = `rgba(255,90,90,${(0.3 * fa).toFixed(3)})`; c.lineWidth = r * 0.06; c.stroke();
        c.strokeStyle = `rgba(255,150,140,${(0.55 * fa).toFixed(3)})`; c.lineWidth = r * 0.022; c.stroke();
        c.strokeStyle = `rgba(255,240,232,${(0.95 * fa).toFixed(3)})`; c.lineWidth = Math.max(1, r * 0.01); c.setLineDash([r * 0.05, r * 0.022]); c.stroke(); c.setLineDash([]);
      }
      c.restore();
      // 雲の影と雲（地面より少し速く流れる）
      const crot = rot * 1.3 + (S.T2 || 0) * 0.012;
      c.save(); c.translate(-SUN.x * r * 0.022, -SUN.y * r * 0.022); layer(tex.cshd, crot, 0.32); c.restore();
      layer(tex.cloud, crot, 0.92);
      // 昼と夜：左上から光が当たり、右下が夜になる。境目に淡い夕焼け色
      const lx = SUN.x * r * 0.5, ly = SUN.y * r * 0.5, RR = r * 1.6;
      const ng = c.createRadialGradient(lx, ly, 0, lx, ly, RR);
      ng.addColorStop(0, 'rgba(255,248,232,0.10)'); ng.addColorStop(0.28, 'rgba(255,248,232,0)'); ng.addColorStop(0.47, 'rgba(0,0,0,0)');
      ng.addColorStop(0.545, 'rgba(255,150,90,0.13)'); ng.addColorStop(0.62, 'rgba(14,16,44,0.52)'); ng.addColorStop(0.74, 'rgba(4,7,20,0.84)'); ng.addColorStop(1, 'rgba(2,4,12,0.94)');
      c.fillStyle = ng; c.beginPath(); c.arc(0, 0, r + 1, 0, TAU); c.fill();
      // 夜の街明かり（家が増えるほど灯り、争いが始まると消えていく）
      const civ = clamp(S.things.filter((t) => t.k === 'house').length / 8, 0, 1);
      const la = (0.3 + 0.7 * civ) * (1 - 0.75 * S.war) * (1 - S.crack * 0.8);
      if (la > 0.02) {
        const n = S.night, nx = n.getContext('2d');
        nx.setTransform(1, 0, 0, 1, 0, 0); nx.clearRect(0, 0, size, size);
        nx.setTransform(dp, 0, 0, dp, o * dp, o * dp);
        nx.save(); nx.rotate(rot); nx.drawImage(tex.lights, -r, -r, r * 2, r * 2); nx.restore();
        nx.globalCompositeOperation = 'destination-in';
        const mg = nx.createRadialGradient(lx, ly, 0, lx, ly, RR);
        mg.addColorStop(0, 'rgba(0,0,0,0)'); mg.addColorStop(0.53, 'rgba(0,0,0,0)'); mg.addColorStop(0.68, 'rgba(0,0,0,1)'); mg.addColorStop(1, 'rgba(0,0,0,1)');
        nx.fillStyle = mg; nx.fillRect(-o, -o, o * 2, o * 2);
        nx.globalCompositeOperation = 'source-over';
        c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'lighter'; c.globalAlpha = la; c.drawImage(n, 0, 0); c.restore();
      }
      // ふちの青いかすみ（大気）
      const hz = c.createRadialGradient(0, 0, r * 0.7, 0, 0, r);
      hz.addColorStop(0, 'rgba(120,175,255,0)'); hz.addColorStop(0.8, 'rgba(120,175,255,0.08)'); hz.addColorStop(0.95, 'rgba(140,195,255,0.26)'); hz.addColorStop(1, 'rgba(175,215,255,0.42)');
      c.fillStyle = hz; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill();
      // ひび：かけらの境目にそって、内側から光るひびが伸びる
      if (S.crack > 0 && S.ph === 'live') {
        c.save(); c.rotate(rot); c.lineJoin = 'round'; c.lineCap = 'round';
        S.shards.bs.forEach((b, i) => {
          const f = clamp(S.crack * 1.35 - (i % 4) * 0.08, 0, 1) * 6; if (f <= 0) return;
          c.beginPath(); c.moveTo(b.pts[0][0] * r, b.pts[0][1] * r);
          for (let s = 1; s <= Math.ceil(f) && s < b.pts.length; s++) { const t = Math.min(1, f - (s - 1)); const p0 = b.pts[s - 1], p1 = b.pts[s]; c.lineTo(lerp(p0[0], p1[0], t) * r, lerp(p0[1], p1[1], t) * r); }
          c.strokeStyle = 'rgba(255,120,50,0.18)'; c.lineWidth = r * 0.06; c.stroke();
          c.strokeStyle = 'rgba(255,170,90,0.45)'; c.lineWidth = r * 0.022; c.stroke();
          c.strokeStyle = 'rgba(255,240,210,0.9)'; c.lineWidth = Math.max(0.8, r * 0.006); c.stroke();
        });
        c.restore();
      }
      return { img: S.body, o };
    },
    rimLight(c, C) {
      const r = C.r;
      // 外の大気のにじみ（太陽の側がやや明るい）
      const hx = C.x + SUN.x * r * 0.08, hy = C.y + SUN.y * r * 0.08;
      const halo = c.createRadialGradient(hx, hy, r * 0.92, hx, hy, r * 1.32);
      halo.addColorStop(0, 'rgba(120,175,255,0.3)'); halo.addColorStop(0.35, 'rgba(110,160,240,0.1)'); halo.addColorStop(1, 'rgba(110,160,240,0)');
      c.fillStyle = halo; c.beginPath(); c.arc(hx, hy, r * 1.32, 0, TAU); c.fill();
      const lit = c.createLinearGradient(C.x + SUN.x * r, C.y + SUN.y * r, C.x - SUN.x * r, C.y - SUN.y * r);
      lit.addColorStop(0, 'rgba(200,232,255,1)'); lit.addColorStop(0.38, 'rgba(160,205,255,0.6)'); lit.addColorStop(0.55, 'rgba(255,160,100,0.35)'); lit.addColorStop(0.66, 'rgba(255,150,80,0)'); lit.addColorStop(1, 'rgba(255,150,80,0)');
      c.save(); c.strokeStyle = lit;
      for (let i = 1; i <= 5; i++) { c.globalAlpha = 0.11 / (1 + i * 0.4); c.lineWidth = Math.max(1, r * 0.014 * i); c.beginPath(); c.arc(C.x, C.y, r * (1 - 0.002 * i), 0, TAU); c.stroke(); }
      c.globalAlpha = 0.55; c.lineWidth = Math.max(0.8, r * 0.004); c.beginPath(); c.arc(C.x, C.y, r * 0.998, 0, TAU); c.stroke();
      c.restore();
    },
    // ふちに立つもの（星の中心を原点にした座標で描く）
    drawRim(c, S, r, filter, alpha) {
      const rot = S.rot, sz = r * 0.1;
      const litAt = (A) => clamp(0.5 + 0.6 * (Math.cos(A) * SUN.x + Math.sin(A) * SUN.y), 0, 1);
      const place = (a, fn) => { const A = a + rot; c.save(); c.translate(Math.cos(A) * r * 0.995, Math.sin(A) * r * 0.995); c.rotate(A + Math.PI / 2); fn(litAt(A)); c.restore(); };
      c.save(); c.globalAlpha = alpha;
      // 壁（境の線がふちで立ち上がる）
      for (const l of S.lines) {
        if (filter && !filter(l.a)) continue;
        const fa = l.fade ? Math.max(0, 1 - l.fade) : 1; if (fa <= 0 || l.h < 0.15) continue;
        place(l.a, (lt) => {
          const h = sz * 2.3 * ease((l.h - 0.15) / 0.85), w = sz * 0.34;
          c.globalAlpha = alpha * fa;
          const g = c.createLinearGradient(-w, 0, w, 0); g.addColorStop(0, `rgba(${110 + lt * 90},${108 + lt * 86},${118 + lt * 80},0.95)`); g.addColorStop(1, `rgba(${50 + lt * 40},${50 + lt * 40},${62 + lt * 40},0.95)`);
          c.fillStyle = g; c.fillRect(-w / 2, -h, w, h + 1);
          c.fillStyle = `rgba(255,200,190,${(0.5 * fa).toFixed(2)})`; c.fillRect(-w / 2, -h, w, Math.max(0.8, sz * 0.06));
          for (let i = 0; i < 3; i++) { c.fillStyle = 'rgba(255,120,110,0.35)'; c.fillRect(-w * 1.6, -h * (0.3 + i * 0.25), w * 3.2, Math.max(0.6, sz * 0.03)); }
          c.globalAlpha = alpha;
        });
      }
      // 家・木・花
      for (const t of S.things) {
        if (filter && !filter(t.a)) continue;
        const gr = ease(Math.min(1, (t.t || 0) / 1.2)); if (gr <= 0) continue;
        place(t.a, (lt) => {
          c.scale(gr, gr);
          const dark = 1 - lt;
          if (t.k === 'house') {
            const w = sz * 1.05 * t.h, h = sz * 0.85 * t.h;
            const wg = c.createLinearGradient(-w / 2, 0, w / 2, 0); wg.addColorStop(0, `rgb(${Math.round(238 - dark * 150)},${Math.round(222 - dark * 150)},${Math.round(196 - dark * 120)})`); wg.addColorStop(1, `rgb(${Math.round(190 - dark * 130)},${Math.round(170 - dark * 125)},${Math.round(150 - dark * 100)})`);
            c.fillStyle = wg; c.fillRect(-w / 2, -h, w, h + 0.5);
            c.fillStyle = t.roof; c.globalAlpha = alpha * (0.55 + 0.45 * lt);
            c.beginPath(); c.moveTo(-w * 0.62, -h); c.lineTo(0, -h - w * 0.55); c.lineTo(w * 0.62, -h); c.closePath(); c.fill(); c.globalAlpha = alpha;
            // 窓（夜の側ほど、あたたかく灯る）
            const wa = 0.35 + 0.65 * dark;
            const wgl = c.createRadialGradient(0, -h * 0.5, 0, 0, -h * 0.5, w * 0.9); wgl.addColorStop(0, `rgba(255,200,120,${(0.45 * wa).toFixed(2)})`); wgl.addColorStop(1, 'rgba(255,200,120,0)');
            c.fillStyle = wgl; c.fillRect(-w, -h * 1.3, w * 2, h * 1.6);
            c.fillStyle = `rgba(255,214,140,${(0.55 + 0.45 * wa).toFixed(2)})`; c.fillRect(-w * 0.28, -h * 0.68, w * 0.22, h * 0.3); c.fillRect(w * 0.08, -h * 0.68, w * 0.22, h * 0.3);
          } else if (t.k === 'tree' || t.k === 'pine') {
            const h = sz * 1.5 * (t.h || 1);
            c.fillStyle = `rgb(${Math.round(110 - dark * 60)},${Math.round(76 - dark * 40)},${Math.round(50 - dark * 26)})`; c.fillRect(-sz * 0.07, -h * 0.5, sz * 0.14, h * 0.5 + 0.5);
            const g0 = [Math.round(88 - dark * 50), Math.round(150 - dark * 90), Math.round(82 - dark * 40)];
            if (t.k === 'pine') {
              for (let i = 0; i < 3; i++) { const y0 = -h * (0.32 + i * 0.22), w = sz * (0.62 - i * 0.14); const g = c.createLinearGradient(-w, 0, w, 0); g.addColorStop(0, `rgb(${g0[0] - 20},${g0[1] - 26},${g0[2] - 8})`); g.addColorStop(1, `rgb(${g0[0] - 50},${g0[1] - 70},${g0[2] - 30})`); c.fillStyle = g; c.beginPath(); c.moveTo(-w, y0); c.lineTo(0, y0 - h * 0.38); c.lineTo(w, y0); c.closePath(); c.fill(); }
            } else {
              [[-0.26, -0.62, 0.36], [0.24, -0.66, 0.34], [0, -0.86, 0.42]].forEach(([x, y, s]) => {
                const R0 = sz * s * 1.2, g = c.createRadialGradient(x * sz - R0 * 0.3, y * h - R0 * 0.35, R0 * 0.1, x * sz, y * h, R0);
                g.addColorStop(0, `rgb(${g0[0] + 50},${g0[1] + 40},${g0[2] + 20})`); g.addColorStop(0.7, `rgb(${g0[0]},${g0[1]},${g0[2]})`); g.addColorStop(1, `rgba(${g0[0] - 30},${g0[1] - 50},${g0[2] - 20},0.9)`);
                c.fillStyle = g; c.beginPath(); c.arc(x * sz, y * h, R0, 0, TAU); c.fill();
              });
            }
          } else if (t.k === 'flower') {
            const h = sz * 0.95, gl = c.createRadialGradient(0, -h, 0, 0, -h, sz * 0.9);
            gl.addColorStop(0, 'rgba(255,170,210,0.5)'); gl.addColorStop(1, 'rgba(255,170,210,0)'); c.fillStyle = gl; c.fillRect(-sz, -h - sz, sz * 2, sz * 2);
            c.strokeStyle = '#6fbf7a'; c.lineWidth = Math.max(0.7, sz * 0.07); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(sz * 0.12, -h * 0.5, 0, -h); c.stroke();
            c.fillStyle = '#7fcf86'; c.beginPath(); c.ellipse(sz * 0.14, -h * 0.4, sz * 0.18, sz * 0.07, -0.6, 0, TAU); c.fill();
            for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + (S.T2 || 0) * 0.2; c.fillStyle = i % 2 ? '#ffb3cf' : '#ff9cc0'; c.beginPath(); c.ellipse(Math.cos(a) * sz * 0.16, -h + Math.sin(a) * sz * 0.16, sz * 0.16, sz * 0.09, a, 0, TAU); c.fill(); }
            c.fillStyle = '#ffe6a0'; c.beginPath(); c.arc(0, -h, sz * 0.08, 0, TAU); c.fill();
          }
        });
      }
      // 人
      for (const p of S.people) {
        if (filter && !filter(p.a)) continue;
        const ap = clamp((p.t + 0.01) / 1.2, 0, 1); if (ap <= 0) continue;
        place(p.a, (lt) => {
          c.globalAlpha = alpha * ap;
          const dark = 1 - lt, s = sz;
          let col = p.gray ? '#8a8a90' : p.team >= 0 ? TC[p.team % 5] : p.cl;
          if (p.team >= 0 && !p.gray) { const g = c.createRadialGradient(0, -s * 0.6, 0, 0, -s * 0.6, s * 0.9); g.addColorStop(0, col + '55'); g.addColorStop(1, col + '00'); c.fillStyle = g; c.fillRect(-s, -s * 1.6, s * 2, s * 2); }
          const sw = p.kneel ? 0 : Math.sin(p.ph) * 0.35, bob = p.kneel ? s * 0.25 : Math.abs(Math.cos(p.ph)) * s * 0.04;
          c.translate(0, bob);
          c.strokeStyle = `rgba(${Math.round(60 - dark * 30)},${Math.round(56 - dark * 30)},${Math.round(70 - dark * 30)},1)`; c.lineWidth = Math.max(0.7, s * 0.11); c.lineCap = 'round';
          c.beginPath(); c.moveTo(0, -s * 0.38); c.lineTo(Math.sin(sw) * s * 0.3, 0); c.moveTo(0, -s * 0.38); c.lineTo(-Math.sin(sw) * s * 0.3, 0); c.stroke();
          const bg = c.createLinearGradient(-s * 0.2, 0, s * 0.2, 0); bg.addColorStop(0, col); bg.addColorStop(1, `rgba(20,24,40,${(0.25 + dark * 0.5).toFixed(2)})`);
          c.fillStyle = col; c.beginPath(); c.ellipse(0, -s * 0.6, s * 0.2, s * 0.3, 0, 0, TAU); c.fill();
          c.fillStyle = bg; c.beginPath(); c.ellipse(0, -s * 0.6, s * 0.2, s * 0.3, 0, 0, TAU); c.fill();
          c.fillStyle = p.gray ? '#a3a3a8' : `rgb(${Math.round(250 - dark * 120)},${Math.round(222 - dark * 120)},${Math.round(196 - dark * 100)})`;
          c.beginPath(); c.arc(0, -s * 1.02, s * 0.17, 0, TAU); c.fill();
          c.fillStyle = 'rgba(70,50,40,0.85)'; c.beginPath(); c.arc(0, -s * 1.06, s * 0.17, Math.PI * 1.05, Math.PI * 1.95); c.fill();
          c.globalAlpha = alpha;
        });
      }
      // 煙：灰色のやわらかなもやが、ふちから外へ立ちのぼる
      for (const f of S.puffs) {
        if (filter && !filter(f.a)) continue;
        place(f.a, () => {
          for (let i = 0; i < 3; i++) {
            const t = f.t - i * 0.5; if (t <= 0) continue;
            const y = -sz * (1.1 + t * 1.2), R0 = sz * (0.5 + t * 0.4) * f.s, a = 0.75 * Math.max(0, 1 - t / 4.5);
            const g = c.createRadialGradient(Math.sin(t + i) * sz * 0.3, y, 0, Math.sin(t + i) * sz * 0.3, y, R0);
            g.addColorStop(0, `rgba(196,192,196,${a.toFixed(3)})`); g.addColorStop(0.6, `rgba(150,146,152,${(a * 0.5).toFixed(3)})`); g.addColorStop(1, 'rgba(120,118,124,0)');
            c.fillStyle = g; c.fillRect(-R0 * 2, y - R0, R0 * 4, R0 * 2);
          }
        });
      }
      c.restore();
    },
    drawMoon(c, S, C, front) {
      const ph = (S.T2 || 0) * 0.09 + 1.2, s = Math.sin(ph);
      if ((s > 0) !== front) return;
      const x = C.x + Math.cos(ph) * C.r * 1.75, y = C.y + s * C.r * 1.08 - Math.cos(ph) * C.r * 0.22, mr = C.r * (0.095 + 0.012 * s);
      const g = c.createRadialGradient(x + SUN.x * mr * 0.5, y + SUN.y * mr * 0.5, mr * 0.1, x, y, mr * 1.05);
      g.addColorStop(0, '#eae4d8'); g.addColorStop(0.55, '#9d988f'); g.addColorStop(1, '#25242a');
      c.fillStyle = g; c.beginPath(); c.arc(x, y, mr, 0, TAU); c.fill();
      c.fillStyle = 'rgba(60,56,60,0.25)'; [[0.3, -0.2, 0.22], [-0.25, 0.25, 0.16], [0.1, 0.4, 0.12]].forEach(([a, b, k]) => { c.beginPath(); c.arc(x + a * mr, y + b * mr, k * mr, 0, TAU); c.fill(); });
      const hg = c.createRadialGradient(x, y, mr, x, y, mr * 1.8); hg.addColorStop(0, 'rgba(220,220,240,0.12)'); hg.addColorStop(1, 'rgba(220,220,240,0)');
      c.fillStyle = hg; c.beginPath(); c.arc(x, y, mr * 1.8, 0, TAU); c.fill();
    },
    draw(c, S) {
      const { W, H } = S, C = this.C(S), r = C.r;
      if (!S.bg) this.makeBg(S);
      c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(S.bg, 0, 0); c.restore();
      // ゆっくりまたたく星（明るさの変化はゆるやかに）
      for (const t of S.tw) { const a = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin((S.T2 || 0) * t.f + t.p)); c.fillStyle = `rgba(235,240,255,${a.toFixed(2)})`; c.beginPath(); c.arc(t.x, t.y, t.s, 0, TAU); c.fill(); }
      for (const f of S.stars) {
        const k = f.t / 1.8, len = Math.min(W, H) * 0.25, x = f.x + Math.cos(f.a) * len * k * 1.2, y = f.y + Math.sin(f.a) * len * k * 1.2;
        const g = c.createLinearGradient(x, y, x - Math.cos(f.a) * len * 0.5, y - Math.sin(f.a) * len * 0.5);
        const a = Math.sin(k * Math.PI) * 0.8; g.addColorStop(0, `rgba(255,250,235,${a.toFixed(2)})`); g.addColorStop(1, 'rgba(255,250,235,0)');
        c.strokeStyle = g; c.lineWidth = 1.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.lineTo(x - Math.cos(f.a) * len * 0.5, y - Math.sin(f.a) * len * 0.5); c.stroke();
      }
      this.drawMoon(c, S, C, false);
      const body = this.drawBody(S, C);
      const bs = body.img.width / S.dpr;
      if (S.ph === 'live') {
        this.rimLight(c, C);
        c.drawImage(body.img, C.x - body.o, C.y - body.o, bs, bs);
        this.rimLight2(c, C);
        c.save(); c.translate(C.x, C.y); this.drawRim(c, S, r, null, 1); c.restore();
      } else {
        // かけら：境目にそって割れ、外へ離れ、また集まる
        const k = ease(S.sh), sp = S.shards;
        const glow = c.createRadialGradient(C.x, C.y, 0, C.x, C.y, r * (0.5 + k * 0.9));
        glow.addColorStop(0, `rgba(255,236,200,${(0.75 * k).toFixed(3)})`); glow.addColorStop(0.18, `rgba(255,180,110,${(0.45 * k).toFixed(3)})`); glow.addColorStop(0.5, `rgba(220,110,90,${(0.14 * k).toFixed(3)})`); glow.addColorStop(1, 'rgba(160,90,140,0)');
        c.fillStyle = glow; c.beginPath(); c.arc(C.x, C.y, r * (0.5 + k * 0.9), 0, TAU); c.fill();
        for (const p of sp.pieces) {
          const ang = p.mid + S.rot, off = r * p.d * k;
          c.save();
          c.translate(C.x + Math.cos(ang) * off, C.y + Math.sin(ang) * off);
          c.rotate(p.spin * k);
          c.save(); c.rotate(S.rot);
          c.beginPath();
          const P0 = p.b0.pts, P1 = p.b1.pts;
          c.moveTo(P0[0][0] * r, P0[0][1] * r); for (let i = 1; i < P0.length; i++) c.lineTo(P0[i][0] * r, P0[i][1] * r);
          c.arc(0, 0, r * 1.04, p.a0, p.a1);
          for (let i = P1.length - 1; i >= 0; i--) c.lineTo(P1[i][0] * r, P1[i][1] * r);
          c.closePath();
          c.save(); c.clip(); c.rotate(-S.rot); c.drawImage(body.img, -body.o, -body.o, bs, bs); c.restore();
          c.strokeStyle = `rgba(255,170,90,${(0.6 * (1 - k * 0.5)).toFixed(2)})`; c.lineWidth = Math.max(0.8, r * 0.008); c.lineJoin = 'round'; c.stroke();
          c.restore();
          if (S.people.length) { const a0 = p.a0, a1 = p.a1; this.drawRim(c, S, r, (a) => { const x = (((a - a0) % TAU) + TAU) % TAU; return x < a1 - a0; }, clamp(1 - k * 1.8, 0, 1)); }
          c.restore();
        }
        // 小さな光のかけら
        const rr = rng(S.n * 17 + 3);
        for (let i = 0; i < 70; i++) {
          const a = rr() * TAU + S.rot * 0.5, d = r * (0.5 + rr() * 1.4) * k, x = C.x + Math.cos(a) * d, y = C.y + Math.sin(a) * d, s = 0.6 + rr() * 1.6;
          c.fillStyle = `rgba(255,${200 + Math.floor(rr() * 50)},${150 + Math.floor(rr() * 80)},${(0.7 * k).toFixed(2)})`; c.beginPath(); c.arc(x, y, s, 0, TAU); c.fill();
        }
      }
      this.drawMoon(c, S, C, true);
      // 何つ目の星か
      const fs = Math.max(12, Math.min(16, S.M * 0.02));
      c.font = `${fs}px ${FONT}`; c.textAlign = 'center';
      const ly = C.y + r * 1.32 + fs * 1.4;
      c.fillStyle = 'rgba(0,0,0,0.5)'; c.fillText(L(`${S.n}つ目の星`, `Planet no. ${S.n}`), W / 2 + 1, ly + 1);
      c.fillStyle = 'rgba(232,230,255,0.82)'; c.fillText(L(`${S.n}つ目の星`, `Planet no. ${S.n}`), W / 2, ly);
    },
    rimLight2(c, C) {
      const r = C.r;
      const lit = c.createLinearGradient(C.x + SUN.x * r, C.y + SUN.y * r, C.x - SUN.x * r, C.y - SUN.y * r);
      lit.addColorStop(0, 'rgba(210,236,255,0.9)'); lit.addColorStop(0.45, 'rgba(160,205,255,0.25)'); lit.addColorStop(0.62, 'rgba(255,160,100,0.18)'); lit.addColorStop(0.75, 'rgba(255,150,80,0)'); lit.addColorStop(1, 'rgba(255,150,80,0)');
      c.save(); c.strokeStyle = lit;
      for (let i = 1; i <= 4; i++) { c.globalAlpha = 0.12 / (1 + i * 0.5); c.lineWidth = Math.max(1, r * 0.012 * i); c.beginPath(); c.arc(C.x, C.y, r * 1.002, 0, TAU); c.stroke(); }
      c.restore();
    },
  };
  // ==============================================================

  let quality = 'auto', last = 0, paused = true, speed = 1, dirty = true;
  S.stars = [];
  cv.addEventListener('pointermove', (e) => { S.pointer = [e.clientX, e.clientY]; });
  cv.addEventListener('pointerleave', () => { S.pointer = null; });
  const U = { emit };
  cv.addEventListener('pointerdown', (e) => { if (e.button && e.button !== 0) return; S.idle = 0; S.pointer = [e.clientX, e.clientY]; SC.tap(S, U, e.clientX, e.clientY); dirty = true; });
  ['keydown', 'wheel'].forEach((t) => D.addEventListener(t, () => { S.idle = 0; }, { passive: true }));
  const pauseBtn = $('pause');
  const setPaused = (v) => { paused = v; if (pauseBtn) { pauseBtn.setAttribute('aria-pressed', String(v)); pauseBtn.textContent = v ? L('動きを再開する', 'Resume') : L('動きを止める', 'Pause'); } last = 0; dirty = true; };
  if (pauseBtn) pauseBtn.addEventListener('click', () => setPaused(!paused));
  const addBtn = $('add'); if (addBtn) addBtn.addEventListener('click', () => { S.idle = 0; SC.act(S, U); dirty = true; });
  const speedBtn = $('speed');
  if (speedBtn) speedBtn.addEventListener('click', () => { const SP = [1, 1.25, 1.5, 2]; speed = SP[(SP.indexOf(speed) + 1) % SP.length]; speedBtn.textContent = speed === 1 ? L('速さ：ふつう', 'Speed: normal') : L(`速さ：×${speed}`, `Speed: ×${speed}`); speedBtn.setAttribute('aria-pressed', String(speed !== 1)); });
  const restart = $('restart'); if (restart) restart.addEventListener('click', () => { S.T = 0; S.idle = 0; S.n = 0; S.gen = null; SC.init(S, true); emit('loop'); dirty = true; });
  const textBtn = $('textBtn'), textSec = $('text');
  if (textBtn && textSec) textBtn.addEventListener('click', () => { const open = !textSec.classList.contains('on'); textSec.classList.toggle('on', open); textBtn.setAttribute('aria-expanded', String(open)); });
  const qSel = $('quality'); if (qSel) qSel.addEventListener('change', (e) => { quality = e.target.value; resize(); });
  const imm = $('immerse'); if (imm) imm.addEventListener('click', () => B.classList.add('immersive'));
  const rest = $('restore'); if (rest) rest.addEventListener('click', () => B.classList.remove('immersive'));
  D.addEventListener('keydown', (e) => { if (e.key === 'Escape') B.classList.remove('immersive'); });

  function resize() {
    S.W = Math.max(1, G.innerWidth); S.H = Math.max(1, G.innerHeight);
    const dev = G.devicePixelRatio || 1;
    S.dpr = quality === 'eco' ? 1 : quality === 'high' ? Math.min(dev, 2.5) : Math.min(dev, 1.6);
    cv.width = Math.round(S.W * S.dpr); cv.height = Math.round(S.H * S.dpr);
    S.M = Math.min(S.W, S.H) * 0.8 + Math.max(S.W, S.H) * 0.2;
    SC.resize(S);
    dirty = true;
  }
  function render() { cx.setTransform(S.dpr, 0, 0, S.dpr, 0, 0); SC.draw(cx, S); dirty = false; }
  function frame(now) {
    requestAnimationFrame(frame);
    if (D.hidden) { last = 0; return; }
    let dt = last ? (now - last) / 1000 : 0; last = now; dt = Math.min(dt, 0.05) * speed;
    if (paused) { if (dirty) render(); return; }
    S.T += dt; S.idle += dt; SC.update(S, U, dt); render();
  }
  G.addEventListener('resize', resize);
  resize(); SC.init(S, true);
  function begin() {
    if (reduce) { for (let i = 0; i < 160; i++) SC.update(S, U, 0.05); S.T += 8; setPaused(true); render(); say('動きを減らす設定に合わせて、止めた状態で表示しています。', 'Shown paused to match your reduced-motion setting.', 12000); }
    else setPaused(false);
  }
  const gate = $('gate');
  if (gate && B.dataset.wing === 'poison') {
    B.classList.add('gated'); gate.hidden = false; render();
    $('gateEnter').addEventListener('click', () => { gate.hidden = true; B.classList.remove('gated'); begin(); if (pauseBtn) pauseBtn.focus(); });
    $('gateEnter').focus();
  } else begin();
  requestAnimationFrame(frame);
})();
