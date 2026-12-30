// 吉岡美術館 毒の棟 P-12「四季の箱庭」
// ガラスの箱の中の小さな庭。春夏秋冬がめぐり、季節の区切りごとに空から灰色の建物が下りてきて木を押しつぶす。
// 三年たつと箱は暗闇に沈み、右上から伸びてくる手がサイコロを振る。合計が偶数なら「箱を作る／作らない」を選べる。
// 作る：画面がやわらかく輝き、真ん中から新しい箱が現れて最初から。作らない：サイコロが腐ってはじけ、腐りが画面を覆い「自然を大切に」。
// 合計が奇数なら、選ぶことはできない：手がサイコロを持ち去り、新しい箱が勝手に作られる。
// 2D の canvas だけで描く（光の粒・にじみ・グラデーション・奥行き）。外部の読み込み・保存・通信はない。HTML を文字列で差し込まない。点滅はしない。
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
  const ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const easeO = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
  const easeIO = (t) => { t = clamp(t, 0, 1); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  function rng(seed) { let s = (seed * 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  const emit = (t, v) => { try { G.dispatchEvent(new CustomEvent('mu-demo', { detail: { t, v: v || 0 } })); } catch (e) { } };
  // 画面には出さない（読み上げのためだけ）。サイコロの目のように、絵でしか分からないことだけを知らせる
  function say(ja, en) { const n = $('notice'); if (n) n.textContent = L(ja, en); }
  const FONT = '"Hiragino Mincho ProN","Yu Mincho","Noto Serif JP",serif';

  // ---------- 色 ----------
  const hx = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const rgba = (c, a) => 'rgba(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ',' + (a == null ? 1 : clamp(a, 0, 1).toFixed(3)) + ')';
  const lit = (c, k) => mix(c, [255, 255, 255], k);
  const shade = (c, k) => mix(c, [0, 0, 0], k);
  // やわらかな光の粒（色ごとに一度だけ作る）
  const glowCache = new Map();
  function glow(col) {
    const q = [col[0] & 0xf8, col[1] & 0xf8, col[2] & 0xf8];
    const key = q.join(',');
    let s = glowCache.get(key);
    if (s) return s;
    s = D.createElement('canvas'); s.width = s.height = 64;
    const g = s.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, rgba(q, 1)); gr.addColorStop(0.28, rgba(q, 0.5)); gr.addColorStop(0.6, rgba(q, 0.12)); gr.addColorStop(1, rgba(q, 0));
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    glowCache.set(key, s);
    return s;
  }
  function dot(c, col, x, y, r, a) { if (a <= 0.002 || r <= 0.2) return; c.globalAlpha = Math.min(1, a); c.drawImage(glow(col), x - r, y - r, r * 2, r * 2); c.globalAlpha = 1; }
  function rrect(c, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    c.beginPath(); c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r); c.lineTo(x + w, y + h - r);
    c.quadraticCurveTo(x + w, y + h, x + w - r, y + h); c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r); c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y); c.closePath();
  }

  // ---------- 季節の色 ----------
  const P4 = [
    { skyT: '#8ea6dc', skyB: '#f9dbe4', sun: '#fff0e2', hillF: '#b4c1d8', hillN: '#86ab86', grass: '#86b765', grassD: '#41703c', leaf: ['#ffc0d6', '#ffdbe8', '#f49cc0'], light: '#fff2ea' },
    { skyT: '#3c8bd6', skyB: '#d6f1ff', sun: '#fffbe4', hillF: '#7da4c4', hillN: '#2f7c4c', grass: '#4f9c40', grassD: '#1f512b', leaf: ['#2f8a40', '#4ea048', '#1f6c38'], light: '#fffbea' },
    { skyT: '#b86a52', skyB: '#ffd8a2', sun: '#ffd8a0', hillF: '#b28a7a', hillN: '#8a5c30', grass: '#a8793c', grassD: '#5a3a1e', leaf: ['#e8742c', '#d2482e', '#f0b04a'], light: '#ffdcb0' },
    { skyT: '#5e6d8e', skyB: '#e0e7f2', sun: '#e8eeff', hillF: '#a8b5c8', hillN: '#c8d2e0', grass: '#e6ecf4', grassD: '#98a4b8', leaf: ['#f4f7ff', '#dfe6f4', '#ffffff'], light: '#e4ebff' },
  ].map((p) => { const o = {}; for (const k in p) o[k] = Array.isArray(p[k]) ? p[k].map(hx) : hx(p[k]); return o; });
  function palMix(a, b, t) { const o = {}; for (const k in a) o[k] = Array.isArray(a[k][0]) ? a[k].map((c, i) => mix(c, b[k][i], t)) : mix(a[k], b[k], t); return o; }

  const YEARS = 3, SEA = 8; // 三年（十二季節）で箱の交換
  const S = { diceN: 0, W: 1, H: 1, M: 100, T: 0, dpr: 1, phase: 'garden', pt: 0, boxK: 1, year: 1, season: 0, st: 0 };
  const pickBox = $('dicePick'), pickBuild = $('pickBuild'), pickNo = $('pickNo'), endMsg = $('endMsg'), addBtn = $('add');

  // ===================== 箱庭 =====================
  function newTree(u, z, h, grow) {
    const r = rng(Math.floor(Math.random() * 1e9));
    const blobs = [];
    const n = 10 + Math.floor(r() * 4);
    for (let i = 0; i < n; i++) { const an = r() * TAU, rr = Math.sqrt(r()); blobs.push({ dx: Math.cos(an) * rr * 0.95, dy: Math.sin(an) * rr * 0.8 - 0.1, r: 0.42 + r() * 0.42, ci: Math.floor(r() * 3) }); }
    const sp = [];
    for (let i = 0; i < 26; i++) { const an = r() * TAU, rr = Math.sqrt(r()); sp.push({ dx: Math.cos(an) * rr * 1.15, dy: Math.sin(an) * rr * 0.95 - 0.1, ci: Math.floor(r() * 3), k: r() }); }
    blobs.sort((a, b) => a.dy - b.dy);
    const br = [];
    for (let i = 0; i < 4; i++) br.push({ at: 0.38 + r() * 0.34, a: (i % 2 ? 1 : -1) * (0.5 + r() * 0.6), l: 0.22 + r() * 0.2 });
    return { u, z, h, grow: grow ? 1 : 0, g: 1, size: 0.8 + r() * 0.4, bend: (r() - 0.5) * 0.16, blobs, sp, br, hue: r(), sw: r() * TAU, wide: 0.85 + r() * 0.4 };
  }
  function initGarden() {
    S.year = 1; S.season = 0; S.st = 0; S.trees = []; S.blds = []; S.fall = null; S.sprouts = []; S.parts = []; S.rest = false;
    S.yearStartT = S.T; S.yearTouched = false;
    for (let i = 0; i < 9; i++) S.trees.push(newTree(0.07 + (i / 8) * 0.86 + R(-0.03, 0.03), R(0.12, 0.9), R(0.55, 0.85), false));
    const r = rng(77);
    S.tufts = [];
    for (let i = 0; i < 150; i++) S.tufts.push({ u: r(), z: r(), k: r(), a: (r() - 0.5) * 0.6 });
    S.clouds = [];
    for (let i = 0; i < 5; i++) S.clouds.push({ u: r(), v: 0.1 + r() * 0.3, s: 0.6 + r() * 0.6, ph: r() * TAU });
    S.motes = [];
    for (let i = 0; i < 46; i++) S.motes.push({ u: r(), v: r(), ph: r() * TAU, s: 0.5 + r() });
  }
  function heat() { return clamp((S.year - 1 + (S.season % 4) / 4) / (YEARS - 0.25), 0, 1); }
  let NAVB = 0, NAVT = -1; // 左上のボタンの下の端（ときどき測る）
  function navBottom() { if (NAVT < 0 || S.T - NAVT > 2 || S.T < NAVT) { const n = D.querySelector('.st-nav'); if (n) { const q = n.getBoundingClientRect(); if (q.height) NAVB = q.bottom; } NAVT = S.T; } return NAVB; }
  function geo(k0) {
    const W = S.W, H = S.H, port = H > W * 1.15;
    const k = k0 || Math.pow(0.94, S.year - 1) * S.boxK;
    const w = (port ? Math.min(W * 0.9, H * 0.6) : Math.min(W * 0.56, H * 0.96)) * k;
    const h = w * (port ? 1.12 : 0.6);
    const cxm = W / 2; let cy = H * (port ? 0.46 : 0.48);
    if (port && !k0) cy += clamp(navBottom() + 9 - (cy - h / 2), 0, Math.max(0, H - 78 - w * 0.13 - (cy + h / 2))); // 縦の画面では、箱の金の枠が、題名やボタンに重ならない高さまで下げる
    const x0 = cxm - w / 2, y0 = cy - h / 2, x1 = cxm + w / 2, y1 = cy + h / 2;
    const bs = 0.8, bw = w * bs, bh = h * bs, bcy = cy - h * 0.22;
    const bx0 = cxm - bw / 2, bx1 = cxm + bw / 2, by0 = bcy - bh / 2, by1 = bcy + bh / 2;
    const soil = h * 0.15, yF = y1 - soil, yB = by1 - soil * bs;
    return { w, h, cx: cxm, cy, x0, y0, x1, y1, bx0, bx1, by0, by1, soil, yF, yB, k, port };
  }
  function Pz(g, u, z) { const s = 0.8 + 0.2 * z; return { x: g.cx + (u - 0.5) * g.w * s * 0.94, y: g.yB + (g.yF - g.yB) * z, s: (s * g.w) / 600 }; }
  function palette() {
    const sea = S.season % 4, f = S.phase === 'garden' ? ease((S.st - (SEA - 1.8)) / 1.8) : 0;
    const p = palMix(P4[sea], P4[(sea + 1) % 4], f);
    const hot = heat();
    const wS = sea === 1 ? 1 - f : sea === 0 ? f : sea === 2 ? (1 - f) * 0.35 : 0;
    const wW = sea === 3 ? 1 - f : sea === 2 ? f : 0;
    p.skyT = mix(p.skyT, [176, 52, 40], hot * 0.78 * wS); p.skyB = mix(p.skyB, [255, 150, 96], hot * 0.62 * wS);
    p.sun = mix(p.sun, [255, 120, 70], hot * 0.6 * wS); p.grass = mix(p.grass, [150, 126, 62], hot * 0.55 * wS);
    p.grass = mix(p.grass, [150, 136, 112], hot * 0.75 * wW); p.grassD = mix(p.grassD, [92, 80, 64], hot * 0.6 * wW);
    p.hillN = mix(p.hillN, [128, 116, 98], hot * 0.6 * wW);
    p.leaf = p.leaf.map((c) => mix(c, [120, 104, 70], hot * 0.45 * wS));
    p.wS = wS; p.wW = wW; p.hot = hot; p.sea = sea; p.f = f;
    p.leafAmt = [1, 1, 0.82, 0][sea] * (1 - f) + [1, 0.82, 0, 1][sea] * f;
    p.snowAmt = wW * (1 - hot * 0.9);
    return p;
  }

  function touch() { S.lastTouch = S.T; S.yearTouched = true; S.touched = true; }
  function tapGarden(x, y, next) {
    const g = geo();
    // 指で触れたときは、どこに触れても次の季節へ（続けて触れても、一季節ずつ）
    if (next && S.T - (S.nextT || -9) > 1.1) { S.nextT = S.T; touch(); S.st = Math.max(S.st, SEA - 1.0); emit('tap'); }
    if (x < g.x0 || x > g.x1 || y < g.y0 || y > g.y1) return;
    touch();
    const z = clamp((y - g.yB) / (g.yF - g.yB), 0.05, 0.95);
    const s = 0.8 + 0.2 * z;
    const u = clamp((x - g.cx) / (g.w * s * 0.94) + 0.5, 0.04, 0.96);
    if (S.trees.filter((t) => t.g).length < 26 && !S.trees.some((t) => t.g && Math.hypot(t.u - u, (t.z - z) * 0.4) < 0.035)) S.trees.push(newTree(u, z, 0.06, true));
    emit('tap');
  }
  function dropBuilding() {
    if (S.fall) landFall(geo(), palette());
    // 落ちる場所：もう建っているビルから、いちばん遠い所のうちのどれか（同じ所を何度さわって木を植えても、同じ位置に落ち続けない）
    const bw0 = R(0.09, 0.14), room = (u) => S.blds.reduce((m, b) => Math.min(m, Math.abs(b.u - u)), 1);
    const far = Array.from({ length: 9 }, (_, i) => clamp(0.12 + i * 0.095 + R(-0.03, 0.03), 0.06 + bw0 / 2, 0.92 - bw0 / 2)).sort((a, b) => room(b) - room(a)), u0 = S.blds.length ? pick(far.slice(0, 2)) : pick(far);
    const near = S.trees.filter((t) => t.g && !t.doomed && Math.abs(t.u - u0) < 0.09), t = near.length ? pick(near) : null; // その場所に木があれば、その木の上に落ちる
    if (t) t.doomed = true;
    S.fall = { u: clamp(t ? t.u : u0, 0.06 + bw0 / 2, 0.92 - bw0 / 2), z: t ? t.z : R(0.2, 0.8), t, p: 0, b: { w: bw0, h: R(0.6, 1.0), seed: Math.floor(Math.random() * 1e6), roof: Math.random() } };
    emit('bad');
  }
  function seasonEnd() {
    const prev = S.season % 4;
    if (prev === 3 && S.year >= YEARS) { startFade(); return; }
    S.season++;
    const sea = S.season % 4;
    emit('tick', sea);
    const restful = S.touched && !S.yearTouched;
    if (prev === 1 || prev === 3) {
      if (restful) { S.rest = true; S.sprouts.push({ u: R(0.12, 0.88), z: R(0.3, 0.9), t: 0 }); emit('heal'); }
      else { S.rest = false; dropBuilding(); }
    }
    if (sea === 0) { S.year++; S.yearStartT = S.T; S.yearTouched = false; }
  }
  function spawnPart(k, g) {
    if (S.parts.length > 150) return;
    const p = { k, u: Math.random(), v: 0, vu: 0, vv: 0, r: Math.random() * TAU, s: R(0.6, 1.3), life: 0 };
    if (k === 'petal' || k === 'leaf') { p.v = R(0.18, 0.4); p.vv = R(0.05, 0.1); }
    else if (k === 'snow') { p.v = R(0.0, 0.1); p.vv = R(0.04, 0.09); }
    else if (k === 'fly') { p.v = R(0.55, 0.95); p.vv = 0; p.ph = R(0, TAU); }
    S.parts.push(p);
  }
  function landFall(g, pal) {
    const f = S.fall; S.fall = null;
    if (f.t) { f.t.g = 0; for (let i = 0; i < 14; i++) S.parts.length < 170 && S.parts.push({ k: 'deb', u: (Pz(g, f.u, f.z).x - g.x0) / g.w, v: 0.86, vu: R(-0.12, 0.12), vv: R(-0.25, -0.05), r: R(0, TAU), s: R(0.6, 1.2), life: 0, col: pick(pal.leaf) }); }
    for (let i = 0; i < 12; i++) S.parts.length < 170 && S.parts.push({ k: 'dust', u: (Pz(g, f.u, f.z).x - g.x0) / g.w + R(-0.04, 0.04), v: R(0.8, 0.95), vu: R(-0.05, 0.05), vv: R(-0.05, -0.01), r: 0, s: R(1, 2.2), life: 0 });
    S.blds.push({ u: f.u, z: f.z, ...f.b });
    emit('thud');
    }
  function updateGarden(dt) {
    S.st += dt;
    if (S.st > 1) prewarm();
    if (S.st > SEA) { S.st = 0; seasonEnd(); if (S.phase !== 'garden') return; }
    const g = geo(), pal = palette();
    if (S.fall) {
      S.fall.p += dt / 2.6;
      if (S.fall.p >= 1) landFall(g, pal);
    }
    for (const t of S.trees) if (t.grow && t.h < 0.82) t.h = Math.min(0.82, t.h + dt * 0.05);
    for (const s of S.sprouts) s.t = Math.min(1, s.t + dt * 0.25);
    const sea = pal.sea;
    if (sea === 0 && Math.random() < dt * 9) spawnPart('petal', g);
    if (sea === 2 && Math.random() < dt * 7) spawnPart('leaf', g);
    if (pal.snowAmt > 0.05 && Math.random() < dt * 28 * pal.snowAmt) spawnPart('snow', g);
    if (sea === 1 && Math.random() < dt * 2.5 && S.parts.filter((p) => p.k === 'fly').length < 14) spawnPart('fly', g);
    for (const p of S.parts) {
      p.life += dt;
      if (p.k === 'petal' || p.k === 'leaf') { p.v += p.vv * dt; p.u += Math.sin(S.T * 1.3 + p.r * 3) * 0.02 * dt; p.r += dt * 1.6; }
      else if (p.k === 'snow') { p.v += p.vv * dt; p.u += Math.sin(S.T * 0.8 + p.r * 5) * 0.008 * dt; }
      else if (p.k === 'fly') { p.u += Math.sin(S.T * 0.7 + p.ph) * 0.02 * dt; p.v += Math.cos(S.T * 0.9 + p.ph * 2) * 0.015 * dt; }
      else { p.u += p.vu * dt; p.v += p.vv * dt; if (p.k === 'deb') p.vv += 0.5 * dt; p.r += dt * 4; }
    }
    S.parts = S.parts.filter((p) => p.v < 1.02 && p.u > -0.05 && p.u < 1.05 && !(p.k === 'fly' && p.life > 9) && !(p.k === 'dust' && p.life > 2.4) && !(p.k === 'deb' && p.life > 3));
  }

  // ---------- 箱庭を描く（細い筆を重ねた絵を、季節ごとに一度だけ描いて取っておく。毎回は、それを重ねるだけ） ----------
  const mkc = (w, h, k) => { const c = D.createElement('canvas'); c.width = Math.max(2, Math.ceil(w * k)); c.height = Math.max(2, Math.ceil(h * k)); const x = c.getContext('2d'); x.setTransform(k, 0, 0, k, 0, 0); x.lineCap = 'round'; return { c, x, w, h }; };
  const MG = G.MuGrain, ART = new Map(); // 描き終えた絵は、こまかな光の粒の集まりに置きかえる
  function art(key, make) { let a = ART.get(key); if (a) { ART.delete(key); ART.set(key, a); return a; } a = make(); if (MG && a.c) MG.bake(a.c, key.startsWith('room') ? { n: 0.5, base: 0.74 } : key.startsWith('t:') ? { n: 0.85, base: 0.7, spill: 0.05, amp: 1.05 } : { n: 0.75, base: 0.7 }); ART.set(key, a); while (ART.size > 150) ART.delete(ART.keys().next().value); return a; }
  function stroke(x, px, py, a, l, w, col, al) { x.globalAlpha = al; x.strokeStyle = col; x.lineWidth = w; x.beginPath(); x.moveTo(px - Math.cos(a) * l / 2, py - Math.sin(a) * l / 2); x.quadraticCurveTo(px + Math.sin(a) * l * 0.12, py - Math.cos(a) * l * 0.12, px + Math.cos(a) * l / 2, py + Math.sin(a) * l / 2); x.stroke(); }
  // その季節・その暑さの色（まざる前の、はっきりした四季）
  function seasonPal(sea, hs) {
    const hot = hs / 6, p = {}; for (const k in P4[sea]) p[k] = P4[sea][k];
    const wS = sea === 1 ? 1 : sea === 2 ? 0.3 : 0, wW = sea === 3 ? 1 : 0;
    p.skyT = mix(p.skyT, [168, 48, 38], hot * 0.75 * wS); p.skyB = mix(p.skyB, [255, 150, 96], hot * 0.6 * wS); p.sun = mix(p.sun, [255, 120, 70], hot * 0.6 * wS);
    p.grass = mix(mix(p.grass, [150, 126, 62], hot * 0.55 * wS), [150, 136, 112], hot * 0.8 * wW); p.grassD = mix(p.grassD, [92, 80, 64], hot * 0.65 * wW); p.hillN = mix(p.hillN, [128, 116, 98], hot * 0.65 * wW);
    p.leaf = p.leaf.map((c) => mix(c, [124, 104, 62], hot * 0.45 * wS)); p.snow = wW * (1 - hot * 0.9);
    return p;
  }
  // 部屋：深い色の壁布、額縁のような腰板、磨かれた床、上からのやわらかな明かり
  function roomArt() {
    const W = S.W, H = S.H, o = mkc(W, H, Math.min(1.25, S.dpr)), x = o.x, r = rng(31), q = Math.sqrt(W * H) / 1000, g0 = geo(1), fy = Math.min(H * 0.93, g0.y1 + g0.h * 0.2);
    let gr = x.createRadialGradient(W / 2, H * 0.36, 0, W / 2, H * 0.4, Math.max(W, H) * 0.72); gr.addColorStop(0, '#4a3048'); gr.addColorStop(0.45, '#2a1b30'); gr.addColorStop(1, '#0b0810'); x.fillStyle = gr; x.fillRect(0, 0, W, H);
    // 壁布の、うすい唐草
    const st = 92 * q + 26;
    for (let j = 0, yy = st * 0.4; yy < fy; j++, yy += st * 0.86) for (let xx = (j % 2) * st / 2; xx < W + st; xx += st) {
      const d = Math.hypot((xx - W / 2) / W, (yy - H * 0.38) / H), a = clamp(0.2 - d * 0.24, 0.02, 0.2);
      x.strokeStyle = `rgba(226,178,150,${a.toFixed(3)})`; x.lineWidth = 1; x.globalAlpha = 1;
      for (const sd of [-1, 1]) { x.beginPath(); x.moveTo(xx, yy + st * 0.3); x.bezierCurveTo(xx + sd * st * 0.34, yy + st * 0.16, xx + sd * st * 0.24, yy - st * 0.14, xx, yy - st * 0.3); x.stroke(); x.beginPath(); x.moveTo(xx, yy + st * 0.14); x.quadraticCurveTo(xx + sd * st * 0.17, yy + st * 0.03, xx + sd * st * 0.06, yy - st * 0.1); x.stroke(); }
      x.fillStyle = `rgba(226,178,150,${(a * 1.2).toFixed(3)})`; x.beginPath(); x.ellipse(xx, yy - st * 0.02, st * 0.025, st * 0.055, 0, 0, TAU); x.fill();
    }
    for (let i = 0; i < 1500; i++) { const px = r() * W, py = r() * fy, d = Math.hypot((px - W / 2) / W, (py - H * 0.36) / H); stroke(x, px, py, 1.3 + Math.sin(px / (200 * q)) * 0.5 + r() * 0.3, (8 + r() * 24) * q, (0.6 + r() * 1.6) * q, r() < 0.45 ? '#c98a78' : r() < 0.6 ? '#6a4a86' : '#120a16', Math.max(0.02, 0.13 - d * 0.14)); }
    x.globalAlpha = 1;
    // 腰板と床
    gr = x.createLinearGradient(0, fy - 60 * q, 0, fy); gr.addColorStop(0, '#2b1a1c'); gr.addColorStop(1, '#150c0f'); x.fillStyle = gr; x.fillRect(0, fy - 60 * q, W, 60 * q); x.fillStyle = 'rgba(216,160,112,.26)'; x.fillRect(0, fy - 60 * q, W, 1.4); x.fillStyle = 'rgba(0,0,0,.5)'; x.fillRect(0, fy - 58 * q, W, 2);
    gr = x.createLinearGradient(0, fy, 0, H); gr.addColorStop(0, '#5a3728'); gr.addColorStop(0.4, '#331e18'); gr.addColorStop(1, '#0e080a'); x.fillStyle = gr; x.fillRect(0, fy, W, H - fy);
    for (let i = 0; i < 520; i++) { const v = r(), px = r() * W, py = fy + (H - fy) * v; stroke(x, px, py, (px - W / 2) / W * 0.5, (30 + 60 * v) * q, (0.7 + r() * 1.3) * q, r() < 0.45 ? '#c08058' : '#0c0607', 0.13 * (1 - Math.abs(px - W / 2) / W)); }
    x.globalAlpha = 1; x.globalCompositeOperation = 'lighter';
    // 明かり：ふちのない、やわらかな光の柱と、床の照り返し
    x.save(); x.translate(W / 2, -H * 0.05); x.scale(g0.w * 0.95, (g0.y1 + H * 0.05) * 1.05); gr = x.createRadialGradient(0, 0, 0, 0, 0, 1); gr.addColorStop(0, 'rgba(255,220,176,.3)'); gr.addColorStop(0.4, 'rgba(255,206,160,.12)'); gr.addColorStop(1, 'rgba(255,200,150,0)'); x.fillStyle = gr; x.beginPath(); x.arc(0, 0, 1, 0, TAU); x.fill(); x.restore();
    x.save(); x.translate(W / 2, fy + (H - fy) * 0.16); x.scale(g0.w * 0.8, (H - fy) * 0.5 + 12); gr = x.createRadialGradient(0, 0, 0, 0, 0, 1); gr.addColorStop(0, 'rgba(255,196,130,.3)'); gr.addColorStop(1, 'rgba(255,190,120,0)'); x.fillStyle = gr; x.beginPath(); x.arc(0, 0, 1, 0, TAU); x.fill(); x.restore();
    x.globalCompositeOperation = 'source-over';
    return o;
  }
  function drawRoom(c, g, a) {
    c.fillStyle = '#060509'; c.fillRect(0, 0, S.W, S.H);
    if (a <= 0) return;
    const rk = `room:${S.W}x${S.H}`; if (!ART.has(rk)) for (const k of [...ART.keys()]) if (k.startsWith('room:')) ART.delete(k); // 前の大きさの部屋の絵は片づける
    const o = art(rk, roomArt);
    c.globalAlpha = a; c.drawImage(o.c, 0, 0, S.W, S.H);
    c.globalCompositeOperation = 'lighter';
    for (const m of S.motes) { // 光のちり
      const v = (m.v + S.T * 0.006 * m.s) % 1, yy = v * S.H * 0.9, xx = S.W / 2 + (m.u - 0.5) * g.w * 1.7 + Math.sin(S.T * 0.4 + m.ph) * 8;
      if (xx > g.x0 && xx < g.x1 && yy > g.by0 && yy < g.y1) continue;
      dot(c, [255, 226, 190], xx, yy, 2.4 * m.s, 0.34 * a * (0.6 + 0.4 * Math.sin(S.T * 0.8 + m.ph)));
    }
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
  }
  function hull(c, g) { c.beginPath(); c.moveTo(g.x0, g.y1); c.lineTo(g.x0, g.y0); c.lineTo(g.bx0, g.by0); c.lineTo(g.bx1, g.by0); c.lineTo(g.x1, g.y0); c.lineTo(g.x1, g.y1); c.closePath(); }
  const HILL = (u, k) => (k === 0 ? 0.5 + 0.3 * Math.sin(u * 4.6 + 1.2) + 0.16 * Math.sin(u * 10.4 + 3) + 0.05 * Math.sin(u * 27) : k === 1 ? 0.46 + 0.22 * Math.sin(u * 5.6 + 4.4) + 0.14 * Math.sin(u * 13 + 1) + 0.04 * Math.sin(u * 31) : 0.4 + 0.2 * Math.sin(u * 7.3 + 2.2) + 0.08 * Math.sin(u * 19 + 2));
  // 空・山・野・池。1000 × 640 の下絵（上 0〜yb：空、yb〜：地面）
  const AW = 1000, AH = 640, YB = 372;
  function sceneArt(sea, hs) {
    return art(`sc:${sea}:${hs}`, () => {
      const o = mkc(AW, AH, 1.15), x = o.x, r = rng(100 + sea * 7), p = seasonPal(sea, hs), jc = (c, k) => { const v = (r() - 0.5) * k; return rgba(v > 0 ? lit(c, v) : shade(c, -v)); };
      const sx = AW * 0.72, sy = YB * 0.36;
      // 空：太陽のまわりをめぐる、細い筆
      let gr = x.createLinearGradient(0, 0, 0, YB); gr.addColorStop(0, rgba(p.skyT)); gr.addColorStop(0.55, rgba(mix(p.skyT, p.skyB, 0.6))); gr.addColorStop(1, rgba(p.skyB)); x.fillStyle = gr; x.fillRect(0, 0, AW, YB + 20);
      gr = x.createRadialGradient(sx, sy, 0, sx, sy, 330); gr.addColorStop(0, rgba(lit(p.sun, 0.4), 0.95)); gr.addColorStop(0.14, rgba(p.sun, 0.75)); gr.addColorStop(0.45, rgba(p.sun, 0.24)); gr.addColorStop(1, rgba(p.sun, 0)); x.fillStyle = gr; x.fillRect(0, 0, AW, YB + 20);
      for (let i = 0; i < 2600; i++) { const px = r() * AW, py = r() * YB, dx = px - sx, dy = py - sy, d = Math.hypot(dx, dy), t = py / YB, sw = clamp(1 - d / 380, 0, 1), a = Math.atan2(dy, dx) + Math.PI / 2, ang = lerp(0.05 + 0.18 * Math.sin(px / 130 + py / 60), a, sw > 0.25 ? 1 : 0);
        const c0 = mix(mix(p.skyT, p.skyB, clamp(t * 1.1, 0, 1)), p.sun, sw * 0.7); stroke(x, px, py, ang, 10 + r() * 26, 1 + r() * 2.4, jc(c0, 0.34), 0.3 + r() * 0.3); }
      // 雲：下が影、上が光の、短い筆の重なり
      for (let k = 0; k < 5; k++) { const cx0 = AW * (0.1 + 0.2 * k + r() * 0.1), cy0 = YB * (0.16 + r() * 0.36), cw = 70 + r() * 90; for (let i = 0; i < 190; i++) { const u = r() * 2 - 1, v = r() * 2 - 1; if (u * u + v * v > 1) continue; const px = cx0 + u * cw, py = cy0 + v * cw * 0.24 * (1 - 0.3 * Math.abs(u)) - Math.cos(u * 4 + k) * 7; stroke(x, px, py, u * 0.5, 9 + r() * 18, 2 + r() * 4, rgba(mix(lit(p.skyB, 0.55), shade(mix(p.skyT, p.skyB, 0.5), 0.05), clamp(0.45 + v * 0.7, 0, 1))), 0.4); } }
      // 遠い山なみ、丘、林の影
      const ridge = (k, base, amp, c1, c2, n) => { x.save(); x.globalAlpha = 1; x.beginPath(); x.moveTo(0, YB + 14); for (let i = 0; i <= 100; i++) x.lineTo(AW * i / 100, base - amp * HILL(i / 100, k)); x.lineTo(AW, YB + 14); x.closePath(); const g2 = x.createLinearGradient(0, base - amp, 0, YB + 6); g2.addColorStop(0, rgba(c1)); g2.addColorStop(1, rgba(c2)); x.fillStyle = g2; x.fill(); x.clip();
        for (let i = 0; i < n; i++) { const u = r(), top = base - amp * HILL(u, k), py = lerp(top, YB + 10, Math.pow(r(), 1.3)), t = clamp((py - top) / (YB - top + 1), 0, 1), sl = (HILL(u + 0.01, k) - HILL(u - 0.01, k)) * -amp / (AW * 0.02); stroke(x, u * AW, py, Math.atan(sl) * (1 - t) + (r() - 0.5) * 0.5 + (sl < 0 ? -0.25 : 0.35), 8 + r() * 20, 1 + r() * 2.2, jc(mix(mix(c1, c2, t), sl > 0 ? p.sun : p.skyT, 0.16), 0.3), 0.42); } x.restore(); };
      ridge(0, YB, 205, mix(p.hillF, p.skyT, 0.22), mix(p.hillF, p.skyB, 0.7), 900);
      if (p.snow > 0.05 || sea === 0) { x.globalAlpha = 1; for (let i = 0; i < 260; i++) { const u = r(), h = HILL(u, 0); if (h < 0.62) continue; stroke(x, u * AW, YB - 205 * h + r() * 26, 1.1 + (r() - 0.5), 5 + r() * 12, 1.4 + r() * 2, 'rgb(252,252,255)', 0.5); } }
      ridge(1, YB + 4, 118, mix(p.hillN, p.skyB, 0.32), mix(p.hillN, p.skyB, 0.55), 700);
      for (let i = 0; i < 90; i++) { const px = r() * AW, h = 9 + r() * 17, py = YB + 5 - 40 * HILL(px / AW, 2), c0 = mix(sea === 0 && r() < 0.35 ? [226, 164, 186] : sea === 2 ? mix([176, 86, 44], [204, 150, 66], r()) : p.hillN, p.skyB, 0.2); for (let k = 0; k < 9; k++) stroke(x, px + (r() - 0.5) * h * 0.9, py - r() * h, -1.4 + (r() - 0.5), 4 + r() * 6, 1.6 + r() * 2, jc(c0, 0.4), 0.7); }
      gr = x.createLinearGradient(0, YB - 60, 0, YB + 12); gr.addColorStop(0, rgba(p.skyB, 0)); gr.addColorStop(1, rgba(lit(p.skyB, 0.25), 0.55)); x.globalAlpha = 1; x.fillStyle = gr; x.fillRect(0, YB - 60, AW, 74); // 山すそのもや
      // 地面
      gr = x.createLinearGradient(0, YB, 0, AH); gr.addColorStop(0, rgba(mix(p.grass, p.skyB, 0.35))); gr.addColorStop(0.3, rgba(p.grass)); gr.addColorStop(1, rgba(mix(p.grass, p.grassD, 0.5))); x.fillStyle = gr; x.fillRect(0, YB, AW, AH - YB);
      for (let i = 0; i < 4200; i++) { const v = Math.pow(r(), 0.72), px = r() * AW, py = YB + (AH - YB) * v, s = 0.4 + 0.9 * v, sunny = clamp(1 - Math.abs(px - sx + (py - YB) * 0.5) / 420, 0, 1), c0 = mix(mix(p.grass, p.skyB, 0.3 * (1 - v)), r() < 0.42 ? p.grassD : lit(p.sun, 0.1), r() < 0.42 ? 0.55 : 0.16 + 0.3 * sunny); stroke(x, px, py, v < 0.25 ? 0.05 : -1.57 + (r() - 0.5) * 0.9, (5 + r() * 11) * s, (0.8 + r() * 1.5) * s, jc(c0, 0.26), 0.55); }
      // 小川と池：空の色がうつる
      const pond = () => { x.beginPath(); x.moveTo(AW * 0.41, YB + 2); x.bezierCurveTo(AW * 0.46, YB + 30, AW * 0.3, YB + 52, AW * 0.33, YB + 84); x.bezierCurveTo(AW * 0.2, YB + 96, AW * 0.17, YB + 150, AW * 0.3, YB + 164); x.bezierCurveTo(AW * 0.42, YB + 178, AW * 0.58, YB + 164, AW * 0.57, YB + 128); x.bezierCurveTo(AW * 0.56, YB + 94, AW * 0.42, YB + 100, AW * 0.39, YB + 80); x.bezierCurveTo(AW * 0.37, YB + 54, AW * 0.5, YB + 32, AW * 0.432, YB + 2); x.closePath(); };
      x.globalAlpha = 1; x.save(); x.translate(0, 3); pond(); x.strokeStyle = rgba(shade(p.grassD, 0.35), 0.75); x.lineWidth = 9; x.stroke(); x.restore();
      const ice = p.snow > 0.3; pond(); gr = x.createLinearGradient(0, YB, 0, YB + 170); gr.addColorStop(0, rgba(mix(p.skyB, [255, 255, 255], 0.2))); gr.addColorStop(0.5, rgba(mix(p.skyT, p.skyB, ice ? 0.75 : 0.45))); gr.addColorStop(1, rgba(shade(p.skyT, ice ? 0 : 0.3))); x.fillStyle = gr; x.fill(); x.save(); pond(); x.clip();
      for (let i = 0; i < 420; i++) { const py = YB + r() * 172, px = AW * (0.16 + r() * 0.44); stroke(x, px, py, (r() - 0.5) * 0.12, 8 + r() * 30, 0.8 + r() * 1.8, r() < 0.4 ? rgba(lit(p.sun, 0.35)) : jc(mix(p.skyT, p.skyB, r()), 0.3), 0.3); } if (sea === 0 || sea === 2) for (let i = 0; i < 90; i++) stroke(x, AW * (0.17 + r() * 0.4), YB + 60 + r() * 110, r() * 3, 3 + r() * 3, 2, rgba(p.leaf[Math.floor(r() * 3)]), 0.9); x.restore();
      // 飛び石と、岸の草・石
      for (let i = 0; i < 9; i++) { const u = i / 8, px = AW * lerp(0.93, 0.62, u) + Math.sin(i * 2) * 14, py = YB + lerp(232, 92, u), s = lerp(1.2, 0.55, u); x.globalAlpha = 0.35; x.fillStyle = '#1c1812'; x.beginPath(); x.ellipse(px + 3, py + 5 * s, 23 * s, 9 * s, 0, 0, TAU); x.fill(); x.globalAlpha = 1; gr = x.createLinearGradient(px, py - 9 * s, px, py + 9 * s); gr.addColorStop(0, rgba(mix([214, 208, 196], p.sun, 0.25))); gr.addColorStop(1, 'rgb(112,106,100)'); x.fillStyle = gr; x.beginPath(); x.ellipse(px, py, 22 * s, 8.5 * s, 0.05, 0, TAU); x.fill(); }
      for (let i = 0; i < 170; i++) { const a = r() * TAU, px = AW * 0.37 + Math.cos(a) * AW * 0.2, py = YB + 131 + Math.sin(a) * 40; stroke(x, px, py - 4, -1.57 + (r() - 0.5) * 0.7, 8 + r() * 12, 1.1 + r() * 1.2, jc(mix(p.grassD, p.grass, r()), 0.3), 0.85); }
      // 季節の花・落ち葉・雪
      const fl = [[[255, 236, 244], [255, 176, 206], [255, 232, 130], [196, 170, 240]], [[255, 214, 90], [240, 246, 255], [236, 110, 80], [120, 130, 230]], p.leaf, [[255, 255, 255], [232, 240, 255], [255, 255, 255]]][sea], n = [900, 420, 1200, Math.round(2600 * p.snow)][sea];
      for (let i = 0; i < n; i++) { const v = Math.pow(r(), 0.8), px = r() * AW, py = YB + 10 + (AH - YB - 14) * v, s = 0.4 + 0.9 * v; if (sea !== 2) { const cl = Math.sin(px / 47) * Math.sin(py / 23 + 1); if (sea < 2 && cl < 0.05 && r() < 0.8) continue; } if (sea === 3) stroke(x, px, py, (r() - 0.5) * 0.3, (8 + r() * 24) * s, (2 + r() * 4) * s, 'rgb(250,252,255)', 0.42); else { x.globalAlpha = 0.92; x.fillStyle = rgba(fl[Math.floor(r() * fl.length)]); x.beginPath(); x.ellipse(px, py, (1.6 + r() * 1.8) * s, (1.1 + r()) * s, r() * 3, 0, TAU); x.fill(); } }
      x.globalAlpha = 1; return o;
    });
  }
  const heatStep = (n) => Math.round(clamp(n / 4 / (YEARS - 0.25), 0, 1) * 6);
  function seasonN() { return (S.year - 1) * 4 + (S.season % 4); }
  // 次の季節の絵を、変わり目より前に、一こまに一枚ずつ用意しておく（変わり目でつかえないように）
  function prewarm() {
    const n = seasonN() + 1, sea = n % 4, hs = heatStep(n);
    if (!ART.has(`sc:${sea}:${hs}`)) { sceneArt(sea, hs); return; }
    for (const t of S.trees) if (t.g) { if (!t.id || !ART.has(`t:${t.id}:${sea}:${sea === 0 ? 0 : hs}`)) { treeArt(t, sea, hs); return; } }
    for (const b of S.blds) if (b.lastH && !ART.has(`b:${b.seed}:${b.lastH}:${sea}:${sea === 0 ? 0 : hs}`)) { bldArt(b, b.lastH, sea, hs); trodArt(b, sea, hs); return; }
  }
  function blend(c, fn) { // いまの季節の絵に、次の季節の絵を、少しずつ重ねる
    const sea = S.season % 4, f = S.phase === 'garden' ? ease((S.st - (SEA - 1.8)) / 1.8) : 0, n = seasonN();
    c.globalAlpha = 1; fn(sea, heatStep(n));
    if (f > 0.01) { c.globalAlpha = f; fn((sea + 1) % 4, heatStep(n + 1)); c.globalAlpha = 1; }
  }
  function drawBackdrop(c, g, pal) {
    blend(c, (sea, hs) => { const o = sceneArt(sea, hs), k = o.c.width / AW, yb = g.yB; c.drawImage(o.c, 0, 0, o.c.width, YB * k, g.x0, g.by0, g.w, yb - g.by0 + 0.6); c.drawImage(o.c, 0, YB * k, o.c.width, (AH - YB) * k, g.x0, yb, g.w, g.yF - yb + 1); });
    // 日の光と、水面のきらめき（ゆっくり）
    c.globalCompositeOperation = 'lighter';
    dot(c, pal.sun, lerp(g.x0, g.x1, 0.72), lerp(g.by0, g.yB, 0.36), g.w * (0.3 + 0.012 * Math.sin(S.T * 0.5)), 0.26);
    for (let i = 0; i < 16; i++) { const u = 0.22 + 0.33 * hash3(i, 3, 5), v = 0.36 + 0.24 * hash3(i, 7, 2); dot(c, lit(pal.sun, 0.5), lerp(g.x0, g.x1, u), lerp(g.yB, g.yF, v), g.w * 0.007, 0.5 * Math.max(0, Math.sin(S.T * (0.5 + hash3(i, 1, 9)) + i * 1.7)) * (1 - pal.snowAmt)); }
    c.globalCompositeOperation = 'source-over';
  }
  // 木：枝ぶりを一本ずつちがえ、葉は細い筆あとを奥（影）から手前（光）へ重ねる。200 × 220 の下絵
  const TW = 220, TH = 220;
  function treeArt(t, sea, hs) {
    if (!t.id) t.id = ++TREEID;
    return art(`t:${t.id}:${sea}:${sea === 0 ? 0 : hs}`, () => {
      const o = mkc(TW, TH, S.dpr > 1.2 ? 1.7 : 1.35), x = o.x, r = rng(t.id * 977 + 13), p = seasonPal(sea, hs), tips = [], segs = [];
      const grow = (px, py, a, l, w, d) => { const n = 5; let ang = a, qx = px, qy = py; const pts = [[px, py]]; for (let i = 0; i < n; i++) { ang += (r() - 0.5) * 0.26 + (-Math.PI / 2 - ang) * 0.05; qx += Math.cos(ang) * l / n; qy += Math.sin(ang) * l / n; pts.push([qx, qy]); } segs.push({ pts, w, w2: w * 0.62 }); if (d <= 0) { tips.push([qx, qy]); return; } const m = d > 2 ? 3 : 2 + (r() < 0.4 ? 1 : 0); for (let i = 0; i < m; i++) grow(qx, qy, ang + (i - (m - 1) / 2) * (0.62 + r() * 0.3) + (r() - 0.5) * 0.2, l * (0.62 + r() * 0.16), w * 0.6, d - 1); if (d === 2) tips.push([qx, qy]); };
      grow(TW / 2, TH - 4, -Math.PI / 2 + t.bend * 1.4, 62, 9.5, 3);
      const canopy = [];
      for (const [qx, qy] of tips) canopy.push([qx, qy, 15 + r() * 10]);
      let bx = 0, by = 0; for (const q of canopy) { bx += q[0]; by += q[1]; } bx /= canopy.length; by /= canopy.length;
      const inC = (sea2) => { const q = canopy[Math.floor(r() * canopy.length)], a = r() * TAU, d = Math.sqrt(r()) * q[2] * (sea2 === 2 ? 0.95 : 1.08); return [q[0] + Math.cos(a) * d * 1.12, q[1] + Math.sin(a) * d * 0.86]; };
      const wood = (al) => { for (const s of segs) for (let k = 0; k < 3; k++) { x.globalAlpha = al; x.strokeStyle = ['#2a1a14', '#5c4030', '#a47c5c'][k]; for (let i = 1; i < s.pts.length; i++) { const w = lerp(s.w, s.w2, i / s.pts.length) * [1, 0.62, 0.2][k], ox = [0, w * 0.1, w * 0.9][k]; x.lineWidth = Math.max(0.6, w); x.beginPath(); x.moveTo(s.pts[i - 1][0] + ox, s.pts[i - 1][1]); x.lineTo(s.pts[i][0] + ox, s.pts[i][1]); x.stroke(); } } };
      const leafC = () => { let c0 = p.leaf[Math.floor(r() * 3)]; if (sea === 2) c0 = mix(c0, [244, 196, 74], t.hue * 0.55); return c0; };
      const bare = sea === 3, layer = (n, k0, k1, sz) => { for (let i = 0; i < n; i++) { const [px, py] = inC(sea), side = clamp(0.5 + (px - bx) / 130 - (py - by) / 95 + (r() - 0.5) * 0.35, 0, 1); if (side < k0 - 0.35 || (k0 > 0.4 && side < k0)) continue; const c0 = leafC(), c1 = k1 < 0 ? mix(shade(c0, 0.5), sea === 0 ? [150, 84, 128] : [40, 48, 86], 0.3) : mix(mix(c0, shade(c0, 0.35), 1 - side), mix(p.sun, [255, 255, 255], 0.3), k1 * side); x.globalAlpha = 0.78 + r() * 0.2; x.fillStyle = rgba(c1); x.beginPath(); x.ellipse(px, py, sz * (0.7 + r() * 0.8), sz * (0.4 + r() * 0.35), r() * 3.1, 0, TAU); x.fill(); } };
      if (!bare) layer(520, 0, -1, 5.2);
      wood(1);
      if (!bare) { layer(1150, 0, 0.1, 4); layer(760, 0.42, 0.36, 3.2); layer(420, 0.6, 0.66, 2.4); }
      else if (p.snow > 0.05) { for (const s of segs) for (let i = 1; i < s.pts.length; i++) { if (r() < 0.25) continue; const a = s.pts[i - 1], b = s.pts[i]; if (Math.abs(b[0] - a[0]) < 0.4 * Math.abs(b[1] - a[1])) continue; x.globalAlpha = p.snow; x.strokeStyle = '#fbfcff'; x.lineWidth = Math.max(1.4, s.w * 0.45); x.beginPath(); x.moveTo(a[0], a[1] - s.w * 0.32 - 0.6); x.lineTo(b[0], b[1] - s.w * 0.32 - 0.6); x.stroke(); } for (let i = 0; i < 260 * p.snow; i++) { const q = tips[Math.floor(r() * tips.length)]; x.globalAlpha = 0.8 * p.snow; x.fillStyle = r() < 0.3 ? '#dfe8fa' : '#ffffff'; x.beginPath(); x.ellipse(q[0] + (r() - 0.5) * 15, q[1] + (r() - 0.6) * 9, 2.4 + r() * 2, 1.3 + r(), 0, 0, TAU); x.fill(); } }
      x.globalAlpha = 1; return o;
    });
  }
  let TREEID = 0;
  function drawTree(c, g, t, pal) {
    const p = Pz(g, t.u, t.z), s = p.s, Ht = t.h * 215 * s * t.size; if (Ht < 2) return;
    const w = Ht * (TW / TH) * t.wide * 1.02, sway = Math.sin(S.T * 0.7 + t.sw) * 0.014;
    // 影：太陽と反対の、手前の左へのびる
    c.save(); c.translate(p.x, p.y); c.fillStyle = 'rgba(24,18,44,0.24)'; c.beginPath(); c.ellipse(-Ht * 0.16, Ht * 0.02, Ht * 0.36, Ht * 0.055, -0.06, 0, TAU); c.fill();
    c.transform(1, 0, -sway, 1, 0, 0); // 根元はそのまま、上ほどゆれる
    blend(c, (sea, hs) => c.drawImage(treeArt(t, sea, hs).c, -w / 2, -Ht * (TH - 4) / TH, w, Ht));
    c.restore();
  }
  function hash3(a, b, cc) { let h = (a * 374761393 + b * 668265263 + cc * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
  // ビル：いかつい、汚れたコンクリートの塊。4種類（段々の塔・分厚い板・鉄骨をかついだ塔・煙突のある塊）。木と同じように季節の光で描き、同じ細かな粒に置きかえる
  // 下絵の幅は 100（正面 78＋右の側面 15）、高さは h。足もとは下から 6 の所
  function bldArt(b, h, sea, hs) {
    return art(`b:${b.seed}:${h}:${sea}:${sea === 0 ? 0 : hs}`, () => {
      const TOP = 74, o = mkc(110, h + TOP + 8, 1.35), x = o.x, r = rng(b.seed * 3 + 11), p = seasonPal(sea, hs), kind = Math.floor(b.roof * 4) % 4, base = h + TOP;
      const con = mix(mix([112, 104, 98], [96, 100, 108], r()), p.sun, 0.07), sky = mix(p.skyB, [120, 124, 140], 0.5);
      const face = (x0, y0, w, hh, k) => { const q = x.createLinearGradient(x0, 0, x0 + w, 0), v = x.createLinearGradient(0, y0, 0, y0 + hh); q.addColorStop(0, rgba(shade(con, 0.5 + k))); q.addColorStop(0.5, rgba(shade(con, 0.3 + k))); q.addColorStop(1, rgba(shade(mix(con, p.sun, 0.1), 0.16 + k))); x.fillStyle = q; x.fillRect(x0, y0, w, hh); v.addColorStop(0, rgba(sky, 0.14)); v.addColorStop(0.35, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(14,10,14,.42)'); x.fillStyle = v; x.fillRect(x0, y0, w, hh); };
      const side = (x0, y0, d, hh) => { const q = x.createLinearGradient(0, y0, 0, y0 + hh); q.addColorStop(0, rgba(mix(con, p.sun, 0.4))); q.addColorStop(1, rgba(shade(mix(con, p.sun, 0.2), 0.42))); x.fillStyle = q; x.beginPath(); x.moveTo(x0, y0); x.lineTo(x0 + d, y0 - d * 0.5); x.lineTo(x0 + d, y0 + hh - d * 0.32); x.lineTo(x0, y0 + hh); x.fill(); };
      const roof = (x0, y0, w, d) => { x.fillStyle = rgba(p.snow > 0.05 ? mix(shade(con, 0.2), [250, 252, 255], 0.9 * p.snow) : shade(con, 0.34)); x.beginPath(); x.moveTo(x0, y0); x.lineTo(x0 + d, y0 - d * 0.5); x.lineTo(x0 + w + d, y0 - d * 0.5); x.lineTo(x0 + w, y0); x.fill(); };
      const ledge = (x0, y0, w, d, t) => { x.fillStyle = 'rgba(8,6,12,.5)'; x.fillRect(x0 - 2, y0 + t, w + 3, t * 0.9); x.fillStyle = rgba(shade(con, 0.24)); x.fillRect(x0 - 3, y0, w + 4, t); x.fillStyle = rgba(mix(con, p.sun, 0.34), 0.8); x.fillRect(x0 - 3, y0, w + 4, 0.9); x.fillStyle = rgba(mix(con, p.sun, 0.3)); x.beginPath(); x.moveTo(x0 + w + 1, y0); x.lineTo(x0 + w + d + 2, y0 - d * 0.5 - 0.5); x.lineTo(x0 + w + d + 2, y0 - d * 0.5 + t - 0.5); x.lineTo(x0 + w + 1, y0 + t); x.fill(); if (p.snow > 0.05) { x.fillStyle = `rgba(250,252,255,${0.85 * p.snow})`; x.fillRect(x0 - 3, y0 - 1.4, w + 4, 1.9); } };
      // 一つの塊：角の太い柱、階ごとの出っ張り、小さく深い窓、まばらな灯り
      const block = (x0, y0, w, hh, d, fl, k) => {
        side(x0 + w, y0, d, hh); face(x0, y0, w, hh, k); roof(x0, y0, w, d);
        const col = Math.max(5, w * 0.13), n = Math.max(1, Math.floor((hh - 6) / fl)), wn = Math.max(2, Math.floor((w - col * 2) / 9.5)), gx = (w - col * 2) / wn;
        for (let f = 0; f < n; f++) {
          const yy = y0 + 5 + f * fl; for (let m = 0; m < wn; m++) { const wx = x0 + col + gx * (m + 0.24), ww = gx * 0.52, wh = fl * 0.42; if (r() < 0.07) continue; x.fillStyle = 'rgba(10,8,14,.92)'; x.fillRect(wx, yy + fl * 0.2, ww, wh); x.fillStyle = 'rgba(0,0,0,.5)'; x.fillRect(wx - 0.8, yy + fl * 0.2 - 1.2, ww + 1.6, 1.4); if (r() < 0.1) { x.fillStyle = r() < 0.7 ? 'rgba(255,190,104,.95)' : 'rgba(228,214,170,.8)'; x.fillRect(wx + 0.5, yy + fl * 0.2 + 0.6, ww - 1, wh - 1); } else { x.fillStyle = rgba(sky, 0.2); x.fillRect(wx + 0.5, yy + fl * 0.2 + wh * 0.55, ww * 0.4, wh * 0.35); } x.fillStyle = rgba(mix(con, p.sun, 0.2), 0.7); x.fillRect(wx - 0.8, yy + fl * 0.2 + wh, ww + 1.6, 1.1); if (r() < 0.07) { x.fillStyle = 'rgba(0,0,0,.4)'; x.fillRect(wx, yy + fl * 0.2 + wh + 1.4, ww, 5); x.fillStyle = rgba(shade([150, 148, 142], 0.25)); x.fillRect(wx - 0.4, yy + fl * 0.2 + wh + 0.6, ww, 4.2); } }
          for (let m = 0; m < 2; m++) { x.fillStyle = 'rgba(8,8,12,.6)'; x.beginPath(); x.moveTo(x0 + w + d * (0.2 + m * 0.4), yy + fl * 0.2 - d * (0.1 + m * 0.2)); x.lineTo(x0 + w + d * (0.42 + m * 0.4), yy + fl * 0.2 - d * (0.21 + m * 0.2)); x.lineTo(x0 + w + d * (0.42 + m * 0.4), yy + fl * 0.6 - d * (0.21 + m * 0.2)); x.lineTo(x0 + w + d * (0.2 + m * 0.4), yy + fl * 0.6 - d * (0.1 + m * 0.2)); x.fill(); }
          if (f % 4 === 3) ledge(x0, yy + fl - 2.4, w, d, 3.2);
        }
        for (const cx of [x0, x0 + w - col]) { const q = x.createLinearGradient(cx, 0, cx + col, 0); q.addColorStop(0, rgba(shade(con, 0.42 + k))); q.addColorStop(0.72, rgba(mix(con, p.sun, 0.12))); q.addColorStop(1, rgba(shade(con, 0.5))); x.fillStyle = q; x.fillRect(cx, y0, col, hh); for (let f = 0; f < hh; f += 13) { x.fillStyle = 'rgba(8,6,10,.3)'; x.fillRect(cx, y0 + f, col, 0.8); } }
        ledge(x0 - 1, y0, w + 2, d, 4.5);
      };
      const X0 = 9, W0 = 74, D = 15, fl = 15; let top = TOP, tx = X0 + 40;
      if (kind === 0) { const a = Math.min(h * 0.24, 110), q = Math.min(h * 0.56, 300); block(X0 + 13, TOP, W0 - 26, h, D * 0.7, fl, 0.02); block(X0 + 6, TOP + a, W0 - 12, h - a, D * 0.85, fl, 0); block(X0, TOP + q, W0, h - q, D, fl, 0); }
      else if (kind === 1) { block(X0, TOP, W0, h, D, fl * 0.86, 0.03); for (let f = 1; f < h / 70; f++) ledge(X0 - 1, TOP + f * 70, W0 + 2, D, 7); }
      else if (kind === 2) { block(X0 + 8, TOP + 10, W0 - 16, h - 10, D, fl, 0.03); for (const q of [X0 + 4, X0 + W0 - 9]) { x.fillStyle = rgba(shade(con, 0.6)); x.fillRect(q, TOP - 2, 5, h + 2); x.fillStyle = rgba(mix(con, p.sun, 0.3), 0.7); x.fillRect(q + 4, TOP - 2, 1, h + 2); } x.strokeStyle = 'rgba(26,18,18,.85)'; x.lineWidth = 2.2; for (let y = TOP; y < base - 50; y += 52) { x.beginPath(); x.moveTo(X0 + 7, y); x.lineTo(X0 + W0 - 7, y + 48); x.moveTo(X0 + W0 - 7, y); x.lineTo(X0 + 7, y + 48); x.stroke(); } }
      else { const q = Math.min(h * 0.2, 90); block(X0, TOP + q, W0, h - q, D, fl, 0); for (const [cx, hh, w] of [[X0 + 14, q + 24, 13], [X0 + 36, q + 8, 11]]) { const g2 = x.createLinearGradient(cx, 0, cx + w, 0); g2.addColorStop(0, rgba(shade(con, 0.6))); g2.addColorStop(0.7, rgba(mix(con, p.sun, 0.2))); g2.addColorStop(1, rgba(shade(con, 0.4))); x.fillStyle = g2; x.fillRect(cx, TOP + q - hh, w, hh); x.fillStyle = 'rgba(120,44,30,.8)'; x.fillRect(cx, TOP + q - hh + 6, w, 4); x.fillRect(cx, TOP + q - hh + 14, w, 4); x.fillStyle = 'rgba(10,8,10,.9)'; x.fillRect(cx - 1, TOP + q - hh - 1, w + 2, 2.6); } top = TOP + q; tx = X0 + 60; }
      // 屋上：給水塔・鉄骨・室外機
      { const t0 = top, k = kind === 0 ? X0 + 28 : tx, dk = rgba(shade(con, 0.68)); x.strokeStyle = 'rgba(22,16,18,.95)'; x.lineWidth = 1.6; if (kind !== 2) { x.beginPath(); for (const v of [-8, 0, 8]) { x.moveTo(k + v, t0 - 3); x.lineTo(k + v * 0.9, t0 - 17); } x.moveTo(k - 8, t0 - 4); x.lineTo(k + 8, t0 - 15); x.stroke(); const g2 = x.createLinearGradient(k - 10, 0, k + 10, 0); g2.addColorStop(0, dk); g2.addColorStop(0.7, rgba(mix([134, 92, 66], p.sun, 0.25))); g2.addColorStop(1, dk); x.fillStyle = g2; x.fillRect(k - 10, t0 - 36, 20, 20); x.beginPath(); x.moveTo(k - 11, t0 - 36); x.lineTo(k, t0 - 43); x.lineTo(k + 11, t0 - 36); x.fill(); if (p.snow > 0.05) { x.strokeStyle = `rgba(250,252,255,${0.9 * p.snow})`; x.lineWidth = 2; x.beginPath(); x.moveTo(k - 10, t0 - 37); x.lineTo(k, t0 - 43); x.lineTo(k + 10, t0 - 37); x.stroke(); } }
        else { x.lineWidth = 1.9; const a0 = X0 + 22, a1 = X0 + 52; x.beginPath(); x.moveTo(a0, t0 + 6); x.lineTo(a0 + 9, t0 - 62); x.moveTo(a1, t0 + 6); x.lineTo(a1 - 9, t0 - 62); x.stroke(); x.lineWidth = 1.1; x.beginPath(); for (let v = 0; v < 6; v++) { const y = t0 + 4 - v * 11, e = 9 * v / 6; x.moveTo(a0 + e, y); x.lineTo(a1 - e - 1.5, y - 11); x.moveTo(a1 - e, y); x.lineTo(a0 + e + 1.5, y - 11); x.moveTo(a0 + e, y); x.lineTo(a1 - e, y); } x.stroke(); x.fillStyle = dk; x.fillRect(a0 + 7, t0 - 66, 16, 5); }
        for (let m = 0; m < 3; m++) { const ux = X0 + 18 + m * 9 + (kind === 0 ? 14 : 0); if (kind === 3 || Math.abs(ux - k) < 14) continue; x.fillStyle = rgba(shade([140, 138, 132], 0.3)); x.fillRect(ux, t0 - 10, 7, 7); x.fillStyle = 'rgba(10,8,10,.8)'; x.beginPath(); x.arc(ux + 3.5, t0 - 6.5, 2.2, 0, TAU); x.fill(); } }
      // 汚れ：雨だれ・さび・ひび。描いた所の上だけに
      x.globalCompositeOperation = 'source-atop'; const G2 = 28 + h / 9;
      for (let i = 0; i < G2; i++) { const px = X0 + W0 * r(), py = TOP + (h * 0.92) * r(), l = 14 + 60 * r(), q = x.createLinearGradient(0, py, 0, py + l), rust = r() < 0.24; q.addColorStop(0, rust ? 'rgba(124,56,28,.5)' : 'rgba(14,10,14,.42)'); q.addColorStop(1, 'rgba(14,10,14,0)'); x.fillStyle = q; x.fillRect(px, py, 0.8 + 2.6 * r(), l); }
      for (let i = 0; i < 5 + h / 90; i++) { let px = X0 + W0 * r(), py = TOP + h * r(); x.strokeStyle = 'rgba(8,6,10,.62)'; x.lineWidth = 0.9; x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 5; k++) { px += (r() - 0.5) * 9; py += 5 + 8 * r(); x.lineTo(px, py); } x.stroke(); }
      for (let i = 0; i < 40; i++) { const px = X0 + W0 * r(), py = TOP + h * r(), rr = 6 + 16 * r(), q = x.createRadialGradient(px, py, 0, px, py, rr); q.addColorStop(0, r() < 0.6 ? 'rgba(10,8,14,.2)' : rgba(mix(con, p.sun, 0.3), 0.14)); q.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = q; x.fillRect(px - rr, py - rr, rr * 2, rr * 2); }
      { const q = x.createLinearGradient(0, base - 34, 0, base); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(1, rgba(mix([20, 14, 16], p.grassD, 0.35), 0.7)); x.fillStyle = q; x.fillRect(0, base - 34, 110, 36); }
      x.globalCompositeOperation = 'source-over'; x.fillStyle = rgba(shade(con, 0.52)); x.fillRect(X0 - 5, base - 15, W0 + 8, 15); x.fillStyle = rgba(mix(shade(con, 0.2), p.sun, 0.2)); x.fillRect(X0 - 5, base - 15, W0 + 8, 1.4); x.fillStyle = rgba(shade(mix(con, p.sun, 0.2), 0.3)); x.beginPath(); x.moveTo(X0 + W0 + 3, base - 15); x.lineTo(X0 + W0 + D + 5, base - 23); x.lineTo(X0 + W0 + D + 5, base - 7); x.lineTo(X0 + W0 + 3, base); x.fill(); // 下の太い土台
      o.top = TOP; o.kind = kind; return o;
    });
  }
  // 足もとの、つぶれた草（冬は、踏まれた雪）
  function trodArt(b, sea, hs) {
    return art(`bg:${b.seed}:${sea}:${sea === 0 ? 0 : hs}`, () => { const o = mkc(150, 40, 1.35), x = o.x, r = rng(b.seed + 5), p = seasonPal(sea, hs); for (let i = 0; i < 420; i++) { const px = 8 + 134 * r(), edge = Math.abs(px - 75) / 67, py = 14 + 16 * r() * (1 - edge * 0.6), out = (px - 75) / 67, a = -Math.PI / 2 + out * 1.25 + (r() - 0.5) * 0.7; const c0 = p.snow > 0.05 ? mix(mix(p.grass, [250, 252, 255], p.snow), [150, 160, 190], 0.45 * r()) : mix(r() < 0.5 ? shade(p.grassD, 0.3) : p.grass, p.sun, 0.12 * r()); stroke(x, px, py, a, 6 + 8 * r(), 1 + r(), rgba(c0), 0.9); } x.globalAlpha = 1; return o; });
  }
  function drawBld(c, g, b, yOff, a, pal) {
    const p = Pz(g, b.u, b.z), s = 0.8 + 0.2 * b.z;
    const bw = b.w * g.w * s, bh = b.h * (g.yF - g.y0) * 0.78 * s, k = bw / 78, h = Math.round(clamp(bh / k, 150, 900) / 10) * 10, ky = bh / h, y = p.y + yOff;
    if (!yOff) { // 影：木と同じ向き（太陽と反対の、手前の左）へ
      c.save(); c.translate(p.x, p.y); const q = c.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, 'rgba(20,14,36,.55)'); q.addColorStop(0.55, 'rgba(20,14,36,.34)'); q.addColorStop(1, 'rgba(20,14,36,0)'); c.fillStyle = q; c.save(); c.translate(-bw * 0.5, bw * 0.05); c.rotate(-0.05); c.scale(bw * 1.25, bw * 0.17); c.beginPath(); c.arc(0, 0, 1, 0, TAU); c.fill(); c.restore(); c.restore();
    }
    b.lastH = h;
    blend(c, (sea, hs) => { const o = bldArt(b, h, sea, hs); c.drawImage(o.c, p.x - (46 * k), y - (h + o.top) * ky, o.w * k, o.h * ky); });
    if (!yOff) blend(c, (sea, hs) => { const o = trodArt(b, sea, hs); c.drawImage(o.c, p.x - bw * 0.86, p.y - bw * 0.27, bw * 1.72, bw * 0.4); });
    (S.bldR = S.bldR || []).push([p.x - bw * 0.52, y - bh, bw * 1.2, bh]);
    return { top: y - bh - 40 * ky, x: p.x };
  }
  function drawSprout(c, g, sp) {
    const p = Pz(g, sp.u, sp.z), s = p.s, k = ease(sp.t);
    const h = 16 * s * k;
    c.globalCompositeOperation = 'lighter';
    dot(c, [190, 255, 170], p.x, p.y - h * 0.6, 22 * s * k, 0.35);
    c.globalCompositeOperation = 'source-over';
    c.strokeStyle = 'rgba(120,200,96,0.95)'; c.lineWidth = Math.max(1, 1.6 * s); c.beginPath(); c.moveTo(p.x, p.y); c.quadraticCurveTo(p.x - 2 * s, p.y - h * 0.5, p.x, p.y - h); c.stroke();
    c.fillStyle = 'rgba(150,230,120,0.95)';
    c.beginPath(); c.ellipse(p.x - 4 * s * k, p.y - h, 4.5 * s * k, 2 * s * k, -0.5, 0, TAU); c.fill();
    c.beginPath(); c.ellipse(p.x + 4 * s * k, p.y - h - 1, 4.5 * s * k, 2 * s * k, 0.5, 0, TAU); c.fill();
  }
  function drawParts(c, g, pal) {
    const H2 = g.yF - g.by0;
    for (const p of S.parts) {
      const x = g.x0 + p.u * g.w, y = g.by0 + p.v * H2, s = (g.w / 600) * p.s;
      if (p.k === 'petal') { c.fillStyle = 'rgba(255,200,220,0.9)'; c.beginPath(); c.ellipse(x, y, 3.4 * s, 1.7 * s, p.r, 0, TAU); c.fill(); dot(c, [255, 220, 236], x, y, 6 * s, 0.25); }
      else if (p.k === 'leaf') { c.fillStyle = rgba(mix([230, 110, 40], [246, 180, 60], (p.r % 1 + 1) % 1), 0.9); c.beginPath(); c.ellipse(x, y, 3.8 * s, 1.8 * s, p.r, 0, TAU); c.fill(); }
      else if (p.k === 'snow') dot(c, [255, 255, 255], x, y, 3.2 * s, 0.85);
      else if (p.k === 'fly') { c.globalCompositeOperation = 'lighter'; dot(c, mix([220, 255, 150], [255, 140, 80], pal.hot), x, y, 7 * s, 0.5 + 0.3 * Math.sin(S.T * 2 + p.ph)); c.globalCompositeOperation = 'source-over'; }
      else if (p.k === 'dust') dot(c, [170, 168, 160], x, y, 14 * s * (0.6 + p.life * 0.6), 0.4 * (1 - p.life / 2.4));
      else if (p.k === 'deb') { c.fillStyle = rgba(p.col || [90, 120, 60], 0.85 * (1 - p.life / 3)); c.beginPath(); c.ellipse(x, y, 3 * s, 1.5 * s, p.r, 0, TAU); c.fill(); }
    }
  }
  function drawSoil(c, g, pal) {
    const y = g.yF, h = g.y1 - g.yF;
    let gr = c.createLinearGradient(0, y, 0, g.y1);
    gr.addColorStop(0, '#5a3d26'); gr.addColorStop(0.35, '#3f2a1a'); gr.addColorStop(0.7, '#2c1d13'); gr.addColorStop(1, '#1d130c');
    c.fillStyle = gr; c.fillRect(g.x0, y, g.w, h);
    // 地層のゆらぎ
    for (let k = 1; k < 4; k++) {
      c.strokeStyle = `rgba(${k % 2 ? '120,88,56' : '20,12,8'},0.28)`; c.lineWidth = Math.max(0.8, h * 0.03);
      c.beginPath();
      for (let i = 0; i <= 30; i++) { const u = i / 30, xx = lerp(g.x0, g.x1, u), yy = y + h * (k / 4) + Math.sin(u * 9 + k * 2) * h * 0.06; if (i) c.lineTo(xx, yy); else c.moveTo(xx, yy); }
      c.stroke();
    }
    // 小石
    const r = rng(9);
    for (let i = 0; i < 26; i++) { const xx = lerp(g.x0, g.x1, r()), yy = y + h * (0.2 + r() * 0.75), rr = h * (0.03 + r() * 0.05); c.fillStyle = `rgba(${150 + r() * 40 | 0},${130 + r() * 30 | 0},${110 + r() * 20 | 0},0.5)`; c.beginPath(); c.ellipse(xx, yy, rr * 1.4, rr, r() * 3, 0, TAU); c.fill(); }
    // 根
    c.strokeStyle = 'rgba(150,110,70,0.35)'; c.lineWidth = Math.max(0.6, h * 0.018);
    for (const t of S.trees) {
      if (!t.g || t.z < 0.7) continue;
      const p = Pz(g, t.u, t.z);
      c.beginPath(); c.moveTo(p.x, y); c.quadraticCurveTo(p.x + h * 0.3, y + h * 0.3, p.x + h * 0.15, y + h * 0.6 * t.h); c.moveTo(p.x, y); c.quadraticCurveTo(p.x - h * 0.3, y + h * 0.4, p.x - h * 0.4, y + h * 0.5 * t.h); c.stroke();
    }
    // 断面の上の草のふち
    gr = c.createLinearGradient(0, y - 2, 0, y + h * 0.18);
    gr.addColorStop(0, rgba(lit(pal.grass, 0.1))); gr.addColorStop(1, rgba(pal.grassD, 0));
    c.fillStyle = gr; c.fillRect(g.x0, y - 1, g.w, h * 0.18);
  }
  function edge(c, xa, ya, xb, yb, a, wd) {
    const gr = c.createLinearGradient(xa, ya, xb, yb);
    gr.addColorStop(0, `rgba(220,236,255,${(a * 0.3).toFixed(3)})`); gr.addColorStop(0.5, `rgba(240,248,255,${a.toFixed(3)})`); gr.addColorStop(1, `rgba(220,236,255,${(a * 0.4).toFixed(3)})`);
    c.strokeStyle = gr; c.lineWidth = wd; c.beginPath(); c.moveTo(xa, ya); c.lineTo(xb, yb); c.stroke();
  }
  function drawGlass(c, g) {
    // ふた
    c.fillStyle = 'rgba(200,225,255,0.05)';
    c.beginPath(); c.moveTo(g.x0, g.y0); c.lineTo(g.x1, g.y0); c.lineTo(g.bx1, g.by0); c.lineTo(g.bx0, g.by0); c.closePath(); c.fill();
    // 前のガラスの映りこみ
    c.save(); c.beginPath(); c.rect(g.x0, g.y0, g.w, g.h); c.clip();
    c.globalCompositeOperation = 'lighter';
    const band = (x, w, a) => {
      const gr = c.createLinearGradient(x, g.y0, x + w, g.y0);
      gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, `rgba(235,245,255,${a})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = gr; c.beginPath(); c.moveTo(x, g.y0); c.lineTo(x + w, g.y0); c.lineTo(x + w - g.h * 0.55, g.y1); c.lineTo(x - g.h * 0.55, g.y1); c.closePath(); c.fill();
    };
    band(g.x0 + g.w * 0.12, g.w * 0.14, 0.07); band(g.x0 + g.w * 0.31, g.w * 0.04, 0.06); band(g.x0 + g.w * 0.82, g.w * 0.1, 0.04);
    c.restore();
    c.globalCompositeOperation = 'lighter';
    edge(c, g.bx0, g.by0, g.bx0, g.yB, 0.16, 1); edge(c, g.bx1, g.by0, g.bx1, g.yB, 0.16, 1);
    edge(c, g.bx0, g.by0, g.bx1, g.by0, 0.3, 1);
    edge(c, g.x0, g.y0, g.bx0, g.by0, 0.36, 1.2); edge(c, g.x1, g.y0, g.bx1, g.by0, 0.36, 1.2);
    edge(c, g.x0, g.y1, g.x0, g.y0, 0.55, 1.4); edge(c, g.x1, g.y0, g.x1, g.y1, 0.5, 1.4); edge(c, g.x0, g.y0, g.x1, g.y0, 0.6, 1.4);
    edge(c, g.x0 + 2, g.y0 + 2, g.x0 + 2, g.y1, 0.12, 3);
    for (const [px, py, k] of [[g.x0, g.y0, 1], [g.x1, g.y0, 0.8], [g.bx0, g.by0, 0.5], [g.bx1, g.by0, 0.5], [g.x0, g.y1, 0.5]]) dot(c, [240, 248, 255], px, py, g.w * 0.03, 0.5 * k);
    c.globalCompositeOperation = 'source-over';
  }
  // 真鍮の細い枠（ガラスの箱のふち）
  function brass(c, xa, ya, xb, yb, wd) {
    const l = Math.hypot(xb - xa, yb - ya) || 1, nx = -(yb - ya) / l * wd, ny = (xb - xa) / l * wd, gr = c.createLinearGradient(xa, ya, xb, yb);
    gr.addColorStop(0, '#8a6430'); gr.addColorStop(0.3, '#f0d08c'); gr.addColorStop(0.55, '#b8904c'); gr.addColorStop(0.8, '#e6c27c'); gr.addColorStop(1, '#7a5628');
    c.lineCap = 'round'; c.strokeStyle = 'rgba(20,10,8,.55)'; c.lineWidth = wd * 1.7; c.beginPath(); c.moveTo(xa, ya); c.lineTo(xb, yb); c.stroke(); c.strokeStyle = gr; c.lineWidth = wd; c.beginPath(); c.moveTo(xa, ya); c.lineTo(xb, yb); c.stroke();
    c.strokeStyle = 'rgba(255,246,216,.6)'; c.lineWidth = Math.max(0.5, wd * 0.22); c.beginPath(); c.moveTo(xa + nx * 0.22, ya + ny * 0.22); c.lineTo(xb + nx * 0.22, yb + ny * 0.22); c.stroke(); c.lineCap = 'butt';
  }
  function drawPlinth(c, g, pal) {
    const fw = Math.max(1.6, g.w * 0.0065);
    brass(c, g.bx0, g.by0, g.bx1, g.by0, fw * 0.7); brass(c, g.x0, g.y0, g.bx0, g.by0, fw * 0.85); brass(c, g.x1, g.y0, g.bx1, g.by0, fw * 0.85); brass(c, g.x0, g.y0, g.x1, g.y0, fw); brass(c, g.x0, g.y1, g.x0, g.y0, fw); brass(c, g.x1, g.y1, g.x1, g.y0, fw);
    for (const [px, py] of [[g.x0, g.y0], [g.x1, g.y0]]) { const gb = c.createRadialGradient(px - fw * 0.6, py - fw * 0.6, 0, px, py, fw * 2.1); gb.addColorStop(0, '#fff0c4'); gb.addColorStop(0.5, '#c89c54'); gb.addColorStop(1, '#5e4220'); c.fillStyle = gb; c.beginPath(); c.arc(px, py, fw * 1.9, 0, TAU); c.fill(); }
    const pad = g.w * 0.045, ph = g.w * (g.port ? 0.12 : 0.085), x = g.x0 - pad, y = g.y1, w = g.w + pad * 2;
    let gr = c.createRadialGradient(g.cx, y + ph, 0, g.cx, y + ph, w * 0.7);
    gr.addColorStop(0, 'rgba(0,0,0,0.7)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = gr; c.save(); c.translate(g.cx, y + ph); c.scale(1, 0.16); c.translate(-g.cx, -(y + ph)); c.beginPath(); c.arc(g.cx, y + ph, w * 0.7, 0, TAU); c.fill(); c.restore();
    // くるみ材の台：上の段・本体・下の段（面取りの光と、木目）
    const slab = (x0, y0, w0, h0, k) => { const q = c.createLinearGradient(0, y0, 0, y0 + h0); q.addColorStop(0, rgba(mix([150, 98, 62], [70, 42, 28], k))); q.addColorStop(0.18, rgba(mix([98, 60, 38], [48, 28, 20], k))); q.addColorStop(1, rgba(mix([44, 26, 18], [22, 13, 10], k))); c.fillStyle = q; rrect(c, x0, y0, w0, h0, h0 * 0.16); c.fill(); const hl = c.createLinearGradient(x0, 0, x0 + w0, 0); hl.addColorStop(0, 'rgba(255,214,160,0)'); hl.addColorStop(0.5, 'rgba(255,214,160,.5)'); hl.addColorStop(1, 'rgba(255,214,160,0)'); c.fillStyle = hl; c.fillRect(x0 + 2, y0, w0 - 4, Math.max(1, h0 * 0.06)); };
    slab(x + pad * 0.4, y + ph * 0.14, w - pad * 0.8, ph * 0.74, 0.35); slab(x, y, w, ph * 0.2, 0); slab(x - pad * 0.3, y + ph * 0.84, w + pad * 0.6, ph * 0.2, 0.15);
    c.save(); c.beginPath(); c.rect(x + pad * 0.4, y + ph * 0.2, w - pad * 0.8, ph * 0.64); c.clip(); c.lineWidth = 1; const rk = rng(5); for (let i = 0; i < 26; i++) { const yy = y + ph * (0.2 + 0.64 * rk()), x0 = x + w * rk(), l = w * (0.1 + 0.3 * rk()); c.strokeStyle = rk() < 0.5 ? 'rgba(12,6,4,.3)' : 'rgba(214,150,100,.12)'; c.beginPath(); c.moveTo(x0, yy); c.quadraticCurveTo(x0 + l / 2, yy + ph * 0.05 * (rk() - 0.5), x0 + l, yy); c.stroke(); } c.restore();
    // 真鍮の札
    const sn = EN ? ['Spring', 'Summer', 'Autumn', 'Winter'][pal.sea] : ['春', '夏', '秋', '冬'][pal.sea];
    const tmp = (pal.hot * 2.4).toFixed(1);
    const txt = L(`${S.year}年目 ・ ${sn} ・ 平年より +${tmp}℃${S.rest ? ' ・ 休めた年' : ''}`, `Year ${S.year} · ${sn} · +${tmp}°C above normal${S.rest ? ' · a year of rest' : ''}`);
    let fs = Math.max(10, Math.min(16, ph * 0.3));
    c.font = `${fs}px ${FONT}`;
    let tw = c.measureText(txt).width;
    const maxW = w * 0.8;
    if (tw > maxW) { fs *= maxW / tw; c.font = `${fs}px ${FONT}`; tw = c.measureText(txt).width; }
    const pw = tw + fs * 2.2, phh = fs * 2, px = g.cx - pw / 2, py = y + ph * 0.52 - phh / 2;
    gr = c.createLinearGradient(px, py, px + pw, py + phh);
    gr.addColorStop(0, '#6e5428'); gr.addColorStop(0.45, '#c8a660'); gr.addColorStop(0.55, '#d8b872'); gr.addColorStop(1, '#634a22');
    c.fillStyle = gr; rrect(c, px, py, pw, phh, fs * 0.25); c.fill();
    c.fillStyle = 'rgba(40,26,10,0.9)'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, g.cx, py + phh / 2 + 0.5); S.plate = [txt, `${fs}px ${FONT}`, g.cx, py + phh / 2 + 0.5];
    c.textAlign = 'start'; c.textBaseline = 'alphabetic';
  }
  function drawGarden(c, roomA) {
    const g = geo(), pal = palette();
    drawRoom(c, g, roomA);
    if (g.w < 2) return;
    c.save(); hull(c, g); c.clip();
    drawBackdrop(c, g, pal); S.bldR = [];
    // 夏の熱の光は、ビルと木のうしろに（前に重ねると、ビルが透けて見える）
    if (pal.hot > 0 && pal.wS > 0) { c.globalCompositeOperation = 'lighter'; dot(c, [255, 90, 40], g.cx, g.yB, g.w * 0.7, 0.22 * pal.hot * pal.wS); c.globalCompositeOperation = 'source-over'; }
    const items = [];
    for (const t of S.trees) if (t.g) items.push({ z: t.z, f: () => drawTree(c, g, t, pal) });
    for (const b of S.blds) items.push({ z: b.z + 0.001, f: () => drawBld(c, g, b, 0, 1, pal) });
    for (const sp of S.sprouts) items.push({ z: sp.z, f: () => drawSprout(c, g, sp) });
    items.sort((a, b) => a.z - b.z);
    for (const it of items) it.f();
    drawParts(c, g, pal);
    // 夏の熱
    if (pal.hot > 0 && pal.wS > 0) {
      c.fillStyle = `rgba(150,30,10,${(0.16 * pal.hot * pal.wS).toFixed(3)})`; c.fillRect(g.x0, g.by0, g.w, g.y1 - g.by0);
    }
    c.restore();
    drawSoil(c, g, pal);
    // 下りてくる建物（ふたを抜けて）
    if (S.fall) {
      const f = S.fall, p = Pz(g, f.u, f.z), yOff = -(1 - easeIO(f.p)) * (p.y + g.h * 0.2) * 1.1;
      const r = drawBld(c, g, { u: f.u, z: f.z, ...f.b }, yOff, 1, pal);
      c.strokeStyle = 'rgba(24,24,30,0.85)'; c.lineWidth = 1.1; c.beginPath(); c.moveTo(r.x, r.top); c.lineTo(r.x, -10); c.stroke();
      c.strokeStyle = 'rgba(200,210,220,0.18)'; c.beginPath(); c.moveTo(r.x + 1, r.top); c.lineTo(r.x + 1, -10); c.stroke();
    }
    drawGlass(c, g);
    drawPlinth(c, g, pal);
  }

  // ===================== 箱の交換：暗闇・手・サイコロ =====================
  const PIPS = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
  function startFade() { S.phase = 'fade'; S.pt = 0; if (addBtn) addBtn.disabled = true; emit('dark'); }
  function startDice() {
    S.phase = 'dice'; S.pt = 0; S.ht = 0; S.dim = 0; S.sum = 0;
    const W = S.W, H = S.H, M = S.M, port = H > W * 1.15;
    const T = port ? [[0.6, 0.34], [0.8, 0.5], [0.42, 0.22]] : [[0.63, 0.3], [0.8, 0.5], [0.48, 0.15]];
    const A = [[W + M * 0.06, -M * 0.12], [W + M * 0.16, H * 0.2], [W * 0.86, -M * 0.18]];
    const SZ = [0.24, 0.18, 0.17];
    S.hands = T.map((t, i) => ({ ax: A[i][0], ay: A[i][1], tx: t[0] * W, ty: t[1] * H, s: SZ[i] * M, delay: [0, 0.45, 0.85][i], seed: R(0, TAU), skin: mix([186, 176, 164], [170, 172, 182], i / 2), released: false }));
    const n = pick([3, 3, 4]);
    const sizes = [1.0, 0.72, 0.84, 0.56];
    S.dice = [];
    for (let i = 0; i < n; i++) {
      const sz = sizes[i] * M * (port ? 0.1 : 0.085) * R(0.94, 1.06);
      const spots = [];
      for (let k = 0; k < 8; k++) spots.push({ x: R(-0.4, 0.4), y: R(-0.4, 0.4), r: R(0.1, 0.24), t0: R(0, 0.55) });
      S.dice.push({ i, sz, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, rot: R(-0.4, 0.4), vr: 0, face: 1 + Math.floor(Math.random() * 6), final: 1 + Math.floor(Math.random() * 6), p: 0, next: 0, way: 1, done: false, hand: i === 3 ? 1 : i, held: true, settled: false, spots, rk: 0, gone: false });
    }
    // このページを開いて最初の1回は、合計が必ず偶数になり、「箱を作る・作らない」を選べる。2回目からは、出た目しだい
    if (S.diceN === 0 && S.dice.reduce((a, d) => a + d.final, 0) % 2) { const d = S.dice[0]; d.final = d.final === 6 ? 5 : d.final + 1; }
    S.diceN++;
    emit('hands');
  }
  function handPose(h) {
    let reach, grip, shake = 0, flick = 0;
    if (S.phase === 'odd') {
      const t = S.pt - h.delay * 0.4;
      reach = t < 1.0 ? 0 : t < 3.0 ? easeIO((t - 1.0) / 2.0) : t < 3.8 ? 1 : 1 - easeIO((t - 3.8) / 2.4);
      grip = t < 2.6 ? 0.1 : clamp((t - 2.6) / 0.6, 0.1, 1);
    } else {
      const t = S.ht - h.delay, rel = 3.3;
      reach = t < 0 ? 0 : t < 2.2 ? easeIO(t / 2.2) : t < 5.0 ? 1 : 1 - easeIO((t - 5.0) / 2.6);
      grip = t < rel ? 1 : t < rel + 0.25 ? 1 - (t - rel) / 0.25 : 0.12 + 0.12 * Math.sin(S.T * 3.1 + h.seed) * Math.sin(S.T * 1.7);
      if (t > 2.3 && t < rel && !reduce) shake = Math.sin(t * 17 + h.seed) * (1 - Math.abs(t - 2.8) * 1.2);
      if (t > rel - 0.05 && t < rel + 0.4) flick = Math.sin(((t - rel + 0.05) / 0.45) * Math.PI);
    }
    let tx = h.tx, ty = h.ty;
    if (h.grab) { const d = h.grab[0]; tx = d.x; ty = d.y - d.z; }
    const dx0 = tx - h.ax, dy0 = ty - h.ay, L0 = Math.hypot(dx0, dy0) || 1;
    const dir = Math.atan2(dy0, dx0), ux = dx0 / L0, uy = dy0 / L0;
    // 手のひらの先がつかむ位置に来るように、手首は少し手前
    const wtx = tx - ux * h.s * 0.62, wty = ty - uy * h.s * 0.62;
    let wx = lerp(h.ax, wtx, reach), wy = lerp(h.ay, wty, reach);
    const sway = Math.sin(S.T * 0.7 + h.seed) * h.s * 0.04;
    wx += -uy * (shake * h.s * 0.07 + sway) + ux * flick * h.s * 0.22; wy += ux * (shake * h.s * 0.07 + sway) + uy * flick * h.s * 0.22;
    return { wx, wy, dir, ux, uy, grip, reach };
  }
  function heldPos(h, pose, k) {
    const px = pose.wx + pose.ux * h.s * 0.6, py = pose.wy + pose.uy * h.s * 0.6;
    return [px - pose.uy * h.s * 0.2 * k, py + pose.ux * h.s * 0.2 * k];
  }
  function releaseDice(h, pose) {
    h.released = true;
    const W = S.W, H = S.H, M = S.M, n = S.dice.length;
    S.dice.forEach((d, idx) => {
      if (d.hand !== S.hands.indexOf(h) || !d.held) return;
      const [hx, hy] = heldPos(h, pose, idx === 3 ? 1 : 0);
      const gy = H * (H > W * 1.15 ? 0.64 : 0.66) + R(-0.025, 0.04) * H;
      const tx = W / 2 + (idx - (n - 1) / 2) * M * 0.15 * (idx === 0 ? 0.6 : 1) + R(-1, 1) * M * 0.02;
      d.held = false; d.done = false; d.p = 0; d.next = turnTo(d, false); d.x = hx; d.y = gy; d.z = Math.max(6, gy - hy);
      d.vx = (tx - hx) * R(1.25, 1.45); d.vy = R(-1, 1) * M * 0.04; d.vz = M * R(0.3, 0.7); d.vr = R(-1, 1) * 11;
    });
    emit('throw');
  }
  // 転がったあとに上へ来る目。となりの面だけ（裏の面へは、いちどに変わらない）。toFinal：止まる目へ向かう
  function turnTo(d, toFinal) {
    if (toFinal && d.final !== d.face && d.final !== 7 - d.face) return d.final;
    let f; do f = 1 + Math.floor(Math.random() * 6); while (f === d.face || f === 7 - d.face || (!toFinal && f === d.final));
    return f;
  }
  function updateDice(dt) {
    const M = S.M, gr = M * 5.2;
    for (const d of S.dice) {
      if (d.held || d.gone) continue;
      d.vz -= gr * dt; d.z += d.vz * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.rot += d.vr * dt;
      if (d.z <= 0) {
        d.z = 0;
        if (d.vz < -M * 0.35) { emit('roll', Math.min(1, -d.vz / (M * 2))); d.vz = -d.vz * 0.36; d.vx *= 0.7; d.vy *= 0.7; d.vr *= 0.6; }
        else d.vz = 0;
      }
      if (d.z === 0) { const fr = Math.exp(-3.4 * dt); d.vx *= fr; d.vy *= fr; d.vr *= Math.exp(-4.5 * dt); }
      d.x = clamp(d.x, Math.max(d.sz, S.W * 0.1), Math.min(S.W - d.sz, S.W * 0.9)); d.y = clamp(d.y, S.H * 0.52, S.H * 0.84);
      // ころがり：体ごと1面ずつ倒れて、となりの目が上に来る。遅くなってきたら、止まる目へ向けて倒れ、倒れきった所で止まる（止まってから目が変わることはない）
      const v = Math.hypot(d.vx, d.vy), slow = d.z === 0 && v < M * 0.42;
      if (!d.done) {
        d.settled = false;
        if (d.p === 0) d.way = d.vx * Math.cos(d.rot) + d.vy * Math.sin(d.rot) < 0 ? -1 : 1;
        d.p += dt * clamp(v / d.sz * 1.05 + (d.z > 0.5 ? 3 : 0), 2.3, 9);
        if (d.p >= 1) { d.face = d.next; d.p = 0; if (slow && d.face === d.final) { d.done = true; d.vx *= 0.35; d.vy *= 0.35; d.vr *= 0.35; emit('settle'); } else d.next = turnTo(d, slow); }
        else if (d.z === 0 && v < d.sz * 1.7) { const w = v || 1, g = d.sz * 1.7 / w; d.vx = v ? d.vx * g : d.sz * 1.7 * d.way; d.vy *= g; } // 倒れているあいだは、そのぶん前へ進む
      } else if (!d.settled && v < M * 0.02 && Math.abs(d.vr) < 0.25) { d.settled = true; d.vx = d.vy = d.vr = 0; }
    }
    // 重ならないように
    for (let i = 0; i < S.dice.length; i++) for (let j = i + 1; j < S.dice.length; j++) {
      const a = S.dice[i], b = S.dice[j];
      if (a.held || b.held || a.gone || b.gone) continue;
      const dx = b.x - a.x, dy = (b.y - a.y) * 1.6, dd = Math.hypot(dx, dy) || 1, need = (a.sz + b.sz) * 0.62;
      if (dd < need) { const k = (need - dd) / dd * 0.5; a.x -= dx * k; a.y -= dy * k / 1.6; b.x += dx * k; b.y += dy * k / 1.6; }
    }
  }
  function startChoose() {
    S.phase = 'choose'; S.pt = 0;
    const faces = S.dice.map((d) => d.final);
    say(`サイコロの目は ${faces.join('、')}。合計 ${S.sum}。`, `The dice show ${faces.join(', ')}. Total ${S.sum}.`);
    emit('choice');
  }
  function showPick() {
    if (!pickBox || !pickBox.hidden) return;
    pickBox.hidden = false;
    requestAnimationFrame(() => pickBox.classList.add('on'));
    if (pickBuild) { try { pickBuild.focus({ preventScroll: true }); } catch (e) { pickBuild.focus(); } }
  }
  function hidePick() { if (!pickBox) return; pickBox.classList.remove('on'); pickBox.hidden = true; }
  function startOdd() {
    S.phase = 'odd'; S.pt = 0;
    const faces = S.dice.map((d) => d.final);
    say(`サイコロの目は ${faces.join('、')}。合計 ${S.sum}。`, `The dice show ${faces.join(', ')}. Total ${S.sum}.`);
    for (const h of S.hands) { h.grab = null; h.carry = []; }
    S.dice.forEach((d, i) => { const h = S.hands[i % S.hands.length]; if (!h.grab) h.grab = [d]; h.carry.push(d); });
    emit('odd');
  }
  function updateOdd(dt) {
    for (const h of S.hands) {
      if (!h.grab) continue;
      const t = S.pt - h.delay * 0.4;
      if (t > 3.0 && !h.took) { h.took = true; h.carry.forEach((d) => { d.held = true; d.hand = S.hands.indexOf(h); }); emit('grab'); }
    }
    if (S.pt > 6.8) startBuild(true);
  }

  // ---------- 手を描く（陰影とにじみ） ----------
  // 筒の陰影：同じ中心線に、太い影色 → 中間 → 光の側へずらした明るい色 → 細い照り、を重ねて丸みを出す（輪郭の線は引かない）
  function tube(c, pts, ws, col, hi, fade, a) {
    // 層ごとに一本の線で引く（つなぎ目の輪が出ないように）。fade があれば根元を闇に溶かす
    const n = pts.length - 1;
    c.lineCap = 'round'; c.lineJoin = 'round';
    const layers = [[1.0, 0, shade(col, 0.62), 1], [0.8, -0.12, shade(col, 0.32), 1], [0.5, -0.24, col, 0.95], [0.18, -0.34, hi, 0.45]];
    const nrm = [];
    for (let i = 0; i <= n; i++) {
      const p0 = pts[Math.max(0, i - 1)], p1 = pts[Math.min(n, i + 1)];
      let nx = -(p1[1] - p0[1]), ny = p1[0] - p0[0]; const nl = Math.hypot(nx, ny) || 1; nx /= nl; ny /= nl;
      if (ny > 0) { nx = -nx; ny = -ny; } // 光は上から
      nrm.push([nx, ny]);
    }
    // 根元から先へ、二つに分けて太さを変える
    const halves = n >= 4 ? [[0, Math.ceil(n / 2)], [Math.ceil(n / 2), n]] : [[0, n]];
    for (const [wk, ok, cc, al] of layers) {
      for (const [i0, i1] of halves) {
        const w = (ws[i0] + ws[i1]) / 2;
        let style = rgba(cc, al * a);
        if (fade) { const gr = c.createLinearGradient(pts[0][0], pts[0][1], pts[n][0], pts[n][1]); gr.addColorStop(0, rgba(cc, 0)); gr.addColorStop(fade, rgba(cc, al * a * 0.85)); gr.addColorStop(1, rgba(cc, al * a)); style = gr; }
        c.strokeStyle = style; c.lineWidth = w * 2 * wk;
        c.beginPath();
        for (let i = i0; i <= i1; i++) { const o = -ok * ws[i] * 2, x = pts[i][0] + nrm[i][0] * o, y = pts[i][1] + nrm[i][1] * o; if (i === i0) c.moveTo(x, y); else c.lineTo(x, y); }
        c.stroke();
      }
    }
    c.lineCap = 'butt'; c.lineJoin = 'miter';
  }
  function drawHand(c, h, pose, a) {
    if (pose.reach <= 0.001 || a <= 0) return null;
    const s = h.s, col = h.skin, hi = lit(col, 0.55), dk = shade(col, 0.7);
    const { wx, wy, ux, uy, dir, grip } = pose;
    const px = -uy, py = ux; // 横方向
    // 腕：暗闇から伸びてくる（根元は闇に溶ける）。骨ばって細く、手首で締まる
    const mx = (h.ax + wx) / 2 + px * s * 0.35, my = (h.ay + wy) / 2 + py * s * 0.35;
    const N = 16, Cp = [], Ws = [], As = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N, it = 1 - t;
      Cp.push([it * it * h.ax + 2 * it * t * mx + t * t * wx, it * it * h.ay + 2 * it * t * my + t * t * wy]);
      Ws.push(s * (0.15 - 0.055 * t + 0.03 * Math.sin(Math.min(1, t * 1.25) * Math.PI)));
      As.push(ease((t - 0.08) / 0.8));
    }
    c.save();
    c.shadowColor = rgba(lit(col, 0.1), 0.2 * a); c.shadowBlur = s * 0.25;
    tube(c, Cp, Ws, col, hi, 0.75, a);
    c.restore();
    // 手の甲：手首は細く、指の付け根で広がる
    const k0x = wx + ux * s * 0.02, k0y = wy + uy * s * 0.02, k1x = wx + ux * s * 0.4, k1y = wy + uy * s * 0.4;
    const handPath = () => {
      c.beginPath();
      c.moveTo(k0x + px * s * 0.11, k0y + py * s * 0.11);
      c.quadraticCurveTo(k1x + px * s * 0.24 - ux * s * 0.2, k1y + py * s * 0.24 - uy * s * 0.2, k1x + px * s * 0.2, k1y + py * s * 0.2);
      c.quadraticCurveTo(k1x + ux * s * 0.07, k1y + uy * s * 0.07, k1x - px * s * 0.21, k1y - py * s * 0.21);
      c.quadraticCurveTo(k1x - px * s * 0.25 - ux * s * 0.2, k1y - py * s * 0.25 - uy * s * 0.2, k0x - px * s * 0.11, k0y - py * s * 0.11);
      c.closePath();
    };
    c.save();
    c.shadowColor = rgba(lit(col, 0.1), 0.24 * a); c.shadowBlur = s * 0.2;
    const pcx = (k0x + k1x) / 2, pcy = (k0y + k1y) / 2;
    const gr = c.createLinearGradient(pcx - px * s * 0.25, pcy - py * s * 0.25, pcx + px * s * 0.25, pcy + py * s * 0.25);
    gr.addColorStop(0, rgba(lit(col, 0.2), a)); gr.addColorStop(0.45, rgba(col, a)); gr.addColorStop(1, rgba(shade(col, 0.55), a));
    c.fillStyle = gr; handPath(); c.fill();
    c.shadowBlur = 0;
    handPath(); c.clip();
    // 甲の骨の筋と、青白い血管
    for (let i = 0; i < 4; i++) {
      const off = (i - 1.5) * s * 0.11;
      c.strokeStyle = rgba(hi, 0.14 * a); c.lineWidth = s * 0.022;
      c.beginPath(); c.moveTo(k0x + px * off * 0.45, k0y + py * off * 0.45); c.lineTo(k1x + px * off, k1y + py * off); c.stroke();
    }
    c.strokeStyle = rgba([98, 112, 140], 0.22 * a); c.lineWidth = s * 0.012;
    c.beginPath(); c.moveTo(k0x - px * s * 0.04, k0y - py * s * 0.04); c.quadraticCurveTo(pcx + px * s * 0.08, pcy + py * s * 0.08, k1x + px * s * 0.05, k1y + py * s * 0.05); c.stroke();
    c.restore();
    c.globalCompositeOperation = 'lighter'; dot(c, lit(col, 0.2), pcx + ux * s * 0.3, pcy + uy * s * 0.3, s * 0.9, 0.06 * a); c.globalCompositeOperation = 'source-over';
    // 持っているサイコロ（指の下）
    const held = S.dice.filter((d) => d.held && d.hand === S.hands.indexOf(h));
    held.forEach((d, k) => { const [hx, hy] = heldPos(h, pose, k); drawDie(c, d, hx, hy, a, false, dir + 0.3 * k); });
    // 指：長く、節が目立つ
    const lens = [0.56, 0.7, 0.66, 0.5];
    for (let i = 0; i < 4; i++) {
      const off = (i - 1.5) * s * 0.125;
      let x = k1x + px * off, y = k1y + py * off;
      let ang = dir + (i - 1.5) * (0.08 + (1 - grip) * 0.12) + Math.sin(S.T * 2.3 + i + h.seed) * 0.03;
      const pts = [[x, y]], segs = [0.43, 0.32, 0.25];
      for (let j = 0; j < 3; j++) {
        ang -= (0.1 + grip * 0.36) * [0.6, 1, 1.2][j] + (j === 2 ? Math.sin(S.T * 4 + i * 2 + h.seed) * 0.05 * (1 - grip) : 0);
        x += Math.cos(ang) * s * lens[i] * segs[j]; y += Math.sin(ang) * s * lens[i] * segs[j];
        pts.push([x, y]);
      }
      c.save(); c.shadowColor = rgba(dk, 0.5 * a); c.shadowBlur = s * 0.05; tube(c, pts, [s * 0.052, s * 0.044, s * 0.034, s * 0.024], shade(col, i * 0.04), hi, null, a); c.restore();
      dot(c, hi, pts[0][0], pts[0][1], s * 0.06, 0.2 * a);
      for (let j = 1; j < 3; j++) { dot(c, hi, pts[j][0], pts[j][1], s * 0.04, 0.18 * a); dot(c, dk, pts[j][0] + Math.cos(ang + 1.6) * s * 0.02, pts[j][1] + Math.sin(ang + 1.6) * s * 0.02, s * 0.035, 0.25 * a); }
      // 長い爪（先が少し黒ずむ）
      const nx = x + Math.cos(ang) * s * 0.02, ny = y + Math.sin(ang) * s * 0.02;
      c.fillStyle = rgba([58, 46, 50], 0.9 * a); c.beginPath(); c.ellipse(nx, ny, s * 0.036, s * 0.019, ang, 0, TAU); c.fill();
      c.fillStyle = rgba([200, 190, 186], 0.2 * a); c.beginPath(); c.ellipse(nx - Math.sin(ang) * s * 0.006, ny + Math.cos(ang) * s * 0.006, s * 0.02, s * 0.006, ang, 0, TAU); c.fill();
    }
    // 親指
    {
      let x = k0x - px * s * 0.17 + ux * s * 0.14, y = k0y - py * s * 0.17 + uy * s * 0.14, ang = dir - 0.55 + grip * 0.15;
      const pts = [[x, y]];
      for (let j = 0; j < 2; j++) { ang += 0.12 + grip * 0.22; x += Math.cos(ang) * s * 0.2; y += Math.sin(ang) * s * 0.21; pts.push([x, y]); }
      tube(c, pts, [s * 0.058, s * 0.048, s * 0.036], shade(col, 0.08), hi, null, a);
      c.fillStyle = rgba([58, 46, 50], 0.9 * a); c.beginPath(); c.ellipse(x, y, s * 0.032, s * 0.02, ang, 0, TAU); c.fill();
    }
    return pose;
  }

  // ---------- サイコロを描く ----------
  function drawDie(c, d, x, y, a, ground, rotOverride) {
    const sz = d.sz, rk = d.rk || 0, rot = rotOverride == null ? d.rot : rotOverride;
    if (ground) {
      const sh = 1 / (1 + d.z / (sz * 1.6));
      c.fillStyle = `rgba(0,0,0,${(0.55 * sh * a).toFixed(3)})`;
      c.beginPath(); c.ellipse(d.x + sz * 0.1, d.y + sz * 0.46, sz * 0.66 * (1.25 - sh * 0.25), sz * 0.2, 0, 0, TAU); c.fill();
      if (rk > 0.4) { c.fillStyle = rgba([52, 40, 20], (rk - 0.4) * 0.9 * a); c.beginPath(); c.ellipse(d.x, d.y + sz * 0.46, sz * (0.5 + rk * 0.5), sz * 0.2 * (0.6 + rk), 0, 0, TAU); c.fill(); }
    }
    const yy = y;
    c.globalCompositeOperation = 'lighter';
    dot(c, [190, 200, 230], x, yy, sz * 1.5, 0.08 * a * (1 - rk));
    c.globalCompositeOperation = 'source-over';
    c.save(); c.translate(x, yy + sz * rk * 0.1); c.scale(1 + rk * 0.14, 1 - rk * 0.2);
    // 転がりのとちゅう：真上から見た立方体。倒れていく面（ww1）と、上がってくる面（ww2）の幅
    const tip = ground && !d.held && d.p > 0 ? d.p * Math.PI / 2 : 0, ww1 = Math.cos(tip), ww2 = Math.sin(tip), wide = ww1 + ww2;
    const dep = sz * 0.26, ox = 0, oy = dep;
    const ivory = mix(mix([244, 236, 218], [196, 170, 92], ease(rk * 1.6)), [78, 66, 34], ease((rk - 0.45) * 1.8));
    // 側面（立体の厚み）
    for (const k of [1, 0.84, 0.68, 0.52, 0.36]) {
      c.save(); c.translate(ox * k, oy * k); c.rotate(rot);
      rrect(c, -sz * wide / 2, -sz / 2, sz * wide, sz, sz * (0.2 + rk * 0.15));
      c.fillStyle = rgba(shade(ivory, 0.42 - k * 0.12), a); c.fill(); c.restore();
    }
    // 上の面
    c.rotate(rot);
    const top = (face, dim) => {
      rrect(c, -sz / 2, -sz / 2, sz, sz, sz * (0.2 + rk * 0.15));
      const gr = c.createRadialGradient(-sz * 0.22, -sz * 0.25, sz * 0.05, 0, 0, sz * 0.78);
      gr.addColorStop(0, rgba(lit(ivory, 0.25), a)); gr.addColorStop(0.6, rgba(ivory, a)); gr.addColorStop(1, rgba(shade(ivory, 0.25), a));
      c.fillStyle = gr; c.fill();
      c.strokeStyle = rgba(lit(ivory, 0.4), 0.35 * a); c.lineWidth = Math.max(0.6, sz * 0.025); c.stroke();
      // 目（くぼみ）
      for (const p of PIPS[face]) {
        const r = sz * (face === 1 ? 0.15 : 0.085) * (1 + rk * 0.45), qx = p[0] * sz * 0.27, qy = p[1] * sz * 0.27;
        const red = face === 1;
        const g2 = c.createRadialGradient(qx - r * 0.2, qy - r * 0.2, r * 0.1, qx, qy, r);
        const c0 = red ? mix([150, 14, 26], [70, 50, 20], rk) : mix([16, 8, 10], [44, 34, 14], rk), c1 = red ? mix([80, 6, 14], [50, 36, 14], rk) : mix([46, 30, 30], [60, 48, 22], rk);
        g2.addColorStop(0, rgba(c0, a)); g2.addColorStop(0.75, rgba(c1, a)); g2.addColorStop(1, rgba(c1, 0.2 * a));
        c.fillStyle = g2; c.beginPath(); c.arc(qx, qy, r * (1 + rk * 0.3), 0, TAU); c.fill();
        c.strokeStyle = rgba([255, 250, 240], 0.3 * a * (1 - rk)); c.lineWidth = Math.max(0.5, r * 0.18);
        c.beginPath(); c.arc(qx, qy, r * 0.82, 0.2, 1.4); c.stroke();
      }
      if (dim > 0) { rrect(c, -sz / 2, -sz / 2, sz, sz, sz * (0.2 + rk * 0.15)); c.fillStyle = `rgba(40,28,18,${(dim * a).toFixed(3)})`; c.fill(); }
    };
    if (!tip) top(d.face, 0);
    else for (const [face, w, at, dim] of [[d.next, ww2, -ww1 / 2, 0.42 * ww1], [d.face, ww1, ww2 / 2, 0.42 * ww2]]) { if (w < 0.03) continue; c.save(); c.translate(at * sz * d.way, 0); c.scale(w, 1); top(face, dim); c.restore(); }
    // 腐り：かびの斑点
    if (rk > 0) {
      for (const sp of d.spots) {
        if (rk < sp.t0) continue;
        const k = ease((rk - sp.t0) / (1 - sp.t0)), r = sp.r * sz * k * 1.4, qx = sp.x * sz, qy = sp.y * sz;
        const g3 = c.createRadialGradient(qx, qy, 0, qx, qy, r);
        g3.addColorStop(0, rgba([58, 66, 30], 0.9 * a)); g3.addColorStop(0.6, rgba([96, 104, 52], 0.6 * a)); g3.addColorStop(1, rgba([130, 140, 90], 0));
        c.fillStyle = g3; c.beginPath(); c.arc(qx, qy, r, 0, TAU); c.fill();
        dot(c, [214, 224, 190], qx + r * 0.5, qy - r * 0.3, r * 0.35, 0.35 * a * k);
      }
    }
    c.restore();
    // 腐った汁のしずく
    if (rk > 0.5) {
      c.fillStyle = rgba([66, 52, 24], 0.85 * a);
      for (let k = 0; k < 2; k++) {
        const dx = x + (k ? sz * 0.22 : -sz * 0.3), l = sz * 0.55 * (rk - 0.5) * 2 * (k ? 0.7 : 1);
        c.beginPath(); c.moveTo(dx - sz * 0.05, yy + sz * 0.4); c.quadraticCurveTo(dx, yy + sz * 0.4 + l, dx + sz * 0.05, yy + sz * 0.4); c.fill();
        c.beginPath(); c.arc(dx, yy + sz * 0.4 + l, sz * 0.055, 0, TAU); c.fill();
      }
    }
  }
  function drawPool(c, a) {
    const x = S.W / 2, y = S.H * (S.H > S.W * 1.15 ? 0.66 : 0.68);
    c.save(); c.translate(x, y); c.scale(1, 0.4);
    const r = S.M * 0.75, gr = c.createRadialGradient(0, 0, 0, 0, 0, r);
    gr.addColorStop(0, `rgba(120,128,150,${(0.2 * a).toFixed(3)})`); gr.addColorStop(0.45, `rgba(70,74,96,${(0.09 * a).toFixed(3)})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = gr; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); c.restore();
    c.globalCompositeOperation = 'lighter';
    for (const m of S.motes) { const yy = ((m.v + S.T * 0.01 * m.s) % 1) * y, xx = x + (m.u - 0.5) * lerp(S.M * 0.12, S.M * 0.8, yy / y) + Math.sin(S.T * 0.3 + m.ph) * 6; dot(c, [170, 180, 210], xx, yy, 1.6 * m.s, 0.25 * a); }
    c.globalCompositeOperation = 'source-over';
  }
  function drawDiceScene(c, dimK) {
    c.fillStyle = '#030204'; c.fillRect(0, 0, S.W, S.H);
    drawPool(c, 1 - dimK * 0.75);
    const order = S.dice.filter((d) => !d.held && !d.gone).sort((a, b) => a.y - b.y);
    for (const d of order) drawDie(c, d, d.x, d.y - d.z, 1 - dimK * 0.25, true);
    if (S.hands) for (const h of S.hands) drawHand(c, h, handPose(h), 1);
    if (dimK > 0) {
      const gr = c.createRadialGradient(S.W / 2, S.H * 0.62, S.M * 0.2, S.W / 2, S.H * 0.6, Math.max(S.W, S.H) * 0.75);
      gr.addColorStop(0, `rgba(0,0,0,${(0.1 * dimK).toFixed(3)})`); gr.addColorStop(1, `rgba(0,0,0,${(0.7 * dimK).toFixed(3)})`);
      c.fillStyle = gr; c.fillRect(0, 0, S.W, S.H);
    }
  }

  // ===================== 箱を作る（輝き） =====================
  function startBuild(fromOdd) {
    hidePick(); hideEnd();
    S.phase = 'build'; S.pt = 0; S.fromOdd = !!fromOdd;
    S.oldDice = fromOdd ? [] : S.dice.slice();
    S.dice = [];
    initGarden(); S.boxK = 0.02;
    S.sparks = [];
    for (let i = 0; i < 80; i++) S.sparks.push({ a: R(0, TAU), r0: R(0, 0.05), v: R(0.05, 0.3), t0: R(0.2, 3.5), s: R(0.6, 1.6), col: pick([[255, 244, 220], [255, 214, 160], [255, 200, 226], [220, 236, 255]]) });
    for (const d of S.oldDice) for (let i = 0; i < 10; i++) S.sparks.push({ x: d.x + R(-1, 1) * d.sz * 0.5, y: d.y - R(0, d.sz), vy: -R(20, 70), t0: R(0, 1.0), s: R(0.5, 1.2), col: [255, 236, 200], die: true });
    emit('build');
  }
  function updateBuild() {
    S.boxK = 0.02 + 0.98 * easeIO((S.pt - 1.3) / 4.6);
    if (S.pt > 7.8) { S.boxK = 1; S.phase = 'garden'; S.hands = null; S.oldDice = []; S.sparks = []; if (addBtn) addBtn.disabled = false; emit('loop'); }
  }
  function drawBuild(c) {
    const t = S.pt;
    const roomA = ease((t - 3.2) / 3.4);
    drawGarden(c, roomA);
    for (const d of S.oldDice) drawDie(c, d, d.x, d.y - d.z, 1 - ease(t / 1.3), true);
    // やわらかな輝き（一度だけ高まって、ゆっくり引く）
    const gk = ease(t / 2.4) * (1 - ease((t - 3.4) / 4.0)) * (reduce ? 0.55 : 1);
    c.globalCompositeOperation = 'lighter';
    if (gk > 0) {
      const cxm = S.W / 2, cym = geo().cy, r = S.M * 1.05;
      const gr = c.createRadialGradient(cxm, cym, 0, cxm, cym, r);
      gr.addColorStop(0, `rgba(255,246,228,${(0.62 * gk).toFixed(3)})`); gr.addColorStop(0.22, `rgba(255,226,182,${(0.34 * gk).toFixed(3)})`); gr.addColorStop(0.55, `rgba(236,176,206,${(0.12 * gk).toFixed(3)})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = gr; c.fillRect(0, 0, S.W, S.H);
      c.fillStyle = `rgba(255,240,224,${(0.07 * gk).toFixed(3)})`; c.fillRect(0, 0, S.W, S.H);
    }
    for (const sp of S.sparks) {
      const lt = t - sp.t0; if (lt < 0 || lt > 3.2) continue;
      const fa = Math.sin((lt / 3.2) * Math.PI);
      if (sp.die) dot(c, sp.col, sp.x + Math.sin(lt * 3 + sp.s) * 6, sp.y + sp.vy * lt, 5 * sp.s, 0.7 * fa);
      else { const rr = (sp.r0 + sp.v * lt) * S.M, an = sp.a + lt * 0.35; dot(c, sp.col, S.W / 2 + Math.cos(an) * rr, geo().cy + Math.sin(an) * rr * 0.7, 4.5 * sp.s, 0.75 * fa); }
    }
    c.globalCompositeOperation = 'source-over';
  }

  // ===================== 作らない：腐って、はじけて、覆う =====================
  function startRot() {
    hidePick();
    S.phase = 'rot'; S.pt = 0; S.splat = false; S.stains = []; S.drops = []; S.endShown = false; S.shake = 0;
    S.flies = [];
    for (let i = 0; i < 7; i++) S.flies.push({ ph: R(0, TAU), f1: R(1.0, 2.2), f2: R(1.3, 2.6), rx: R(0.12, 0.32), ry: R(0.06, 0.18) }); // 7ひき。まわりを少し広く飛ぶ
    S.mold = [];
    for (let i = 0; i < 140; i++) S.mold.push({ x: Math.random(), y: Math.random(), th: Math.random(), s: R(0.5, 1.6) });
    emit('rot');
  }
  function newStain(x, y, r0, R1, t0, col, ang, el) {
    const ph = [R(0, TAU), R(0, TAU), R(0, TAU)], am = [R(0.08, 0.16), R(0.05, 0.1), R(0.03, 0.06)];
    const specks = []; for (let i = 0; i < 9; i++) specks.push([R(0, TAU), R(0.55, 1.12), R(0.5, 1.3)]);
    const veins = [];
    for (let v = 0; v < 3; v++) { let a = R(0, TAU), rr = 0.9; const pts = [[Math.cos(a) * rr, Math.sin(a) * rr]]; for (let k = 0; k < 5; k++) { a += R(-0.5, 0.5); rr += R(0.12, 0.25); pts.push([Math.cos(a) * rr, Math.sin(a) * rr]); } veins.push(pts); }
    S.stains.push({ x, y, r0, R: R1, t0, dur: R(5, 9), ph, am, specks, veins, col, ang: ang || 0, el: el || 1 });
  }
  function doSplat() {
    S.splat = true; S.shake = reduce ? 0 : 0.4;
    const M = S.M, cols = [[58, 44, 22], [72, 70, 30], [92, 66, 30], [62, 40, 50], [48, 56, 26]];
    for (const d of S.dice) {
      d.gone = true;
      newStain(d.x, d.y, d.sz * 0.6, d.sz * R(2.6, 3.6), S.pt, [52, 40, 20], R(-0.3, 0.3), 1.25);
      const n = Math.min(15, Math.max(0, 60 - S.drops.length));
      for (let i = 0; i < n; i++) {
        const a = R(0, TAU), dist = M * Math.pow(Math.random(), 0.7) * R(0.25, 1.05);
        S.drops.push({ x0: d.x, y0: d.y - d.sz * 0.3, x1: d.x + Math.cos(a) * dist * 1.3, y1: d.y + Math.sin(a) * dist * 0.85, t0: S.pt, dur: reduce ? 0.01 : R(0.16, 0.42), r: d.sz * R(0.06, 0.3), col: pick(cols), landed: false });
      }
    }
    // 画面のふちから、腐りが入りこむ
    for (let i = 0; i < 8; i++) {
      const side = i % 4, u = Math.random();
      const x = side === 0 ? u * S.W : side === 1 ? S.W : side === 2 ? u * S.W : 0, y = side === 0 ? 0 : side === 1 ? u * S.H : side === 2 ? S.H : u * S.H;
      newStain(x, y, M * 0.02, M * R(0.22, 0.42), S.pt + R(1.2, 4.2), pick(cols));
    }
    emit('splat');
  }
  function updateRot(dt) {
    const t = S.pt;
    const rk = ease((t - 0.9) / 3.7);
    for (const d of S.dice) d.rk = rk;
    if (!S.splat && t > 4.7) doSplat();
    if (S.shake > 0) S.shake = Math.max(0, S.shake - dt);
    for (const dr of S.drops) {
      if (!dr.landed && t - dr.t0 >= dr.dur) { dr.landed = true; if (S.stains.length < 72) newStain(dr.x1, dr.y1, dr.r, dr.r * R(1.8, 4.5), t, dr.col, Math.atan2(dr.y1 - dr.y0, dr.x1 - dr.x0), R(1.3, 2.1)); }
    }
    if (t > 10.6 && !S.endShown) { S.endShown = true; showEnd(); }
  }
  function stainPath(c, st, r, ph2) {
    const n = r < 14 ? 12 : r < 60 ? 26 : 44;
    c.beginPath();
    for (let i = 0; i <= n; i++) {
      const an = (i / n) * TAU;
      const k = 1 + st.am[0] * Math.sin(3 * an + st.ph[0] + ph2) + st.am[1] * Math.sin(5 * an + st.ph[1]) + st.am[2] * Math.sin(9 * an + st.ph[2] + ph2 * 0.5);
      const x = Math.cos(an) * r * k, y = Math.sin(an) * r * k;
      if (i) c.lineTo(x, y); else c.moveTo(x, y);
    }
    c.closePath();
  }
  // しみは小さな画面に描いてから拡大する（拡大でふちが自然ににじむ）
  let rotLayer = null;
  function rotCanvas() {
    const w = Math.max(8, Math.ceil(S.W / 5)), h = Math.max(8, Math.ceil(S.H / 5));
    if (!rotLayer) rotLayer = D.createElement('canvas');
    if (rotLayer.width !== w || rotLayer.height !== h) { rotLayer.width = w; rotLayer.height = h; }
    return rotLayer;
  }
  function drawRot(c) {
    const t = S.pt;
    const cover = S.splat ? ease((t - 5.2) / 7.5) : 0;
    const lift = S.splat ? 0 : clamp(1 - t / 0.9, 0, 1) * 0.45;
    c.save();
    if (S.shake > 0) c.translate(Math.sin(t * 61) * S.M * 0.008 * S.shake / 0.4, Math.cos(t * 47) * S.M * 0.006 * S.shake / 0.4);
    c.fillStyle = '#030204'; c.fillRect(-20, -20, S.W + 40, S.H + 40);
    drawPool(c, (1 - lift * 0.75) * (1 - cover * 0.6));
    if (cover > 0) { c.fillStyle = `rgba(30,24,10,${(0.5 * cover).toFixed(3)})`; c.fillRect(-20, -20, S.W + 40, S.H + 40); }
    // しみ（外のにじみ → 本体 → 芯）を小さく描いて拡大し、その上に細かなかび・すじ・つやを描く
    const rc = rotCanvas(), r2 = rc.getContext('2d');
    r2.setTransform(1, 0, 0, 1, 0, 0); r2.clearRect(0, 0, rc.width, rc.height);
    r2.setTransform(rc.width / S.W, 0, 0, rc.height / S.H, 0, 0);
    const live = [];
    for (const st of S.stains) {
      const lt = t - st.t0; if (lt < 0) continue;
      const r = lerp(st.r0, st.R, easeO(lt / st.dur)) * (1 + 0.02 * Math.sin(S.T * 0.6 + st.ph[0]));
      live.push([st, r, lt]);
      r2.save(); r2.translate(st.x, st.y); r2.rotate(st.ang); r2.scale(st.el, 1);
      r2.fillStyle = rgba(mix(st.col, [150, 120, 50], 0.45), 0.22); stainPath(r2, st, r * 1.35, 0.7); r2.fill();
      const g3 = r2.createRadialGradient(-r * 0.15, -r * 0.1, 0, 0, 0, r * 1.1);
      g3.addColorStop(0, rgba(shade(st.col, 0.55), 0.92)); g3.addColorStop(0.55, rgba(st.col, 0.82)); g3.addColorStop(1, rgba(lit(st.col, 0.08), 0.6));
      r2.fillStyle = g3; stainPath(r2, st, r, 0); r2.fill();
      r2.fillStyle = rgba(shade(st.col, 0.7), 0.4); stainPath(r2, st, r * 0.45, 2.1); r2.fill();
      r2.restore();
    }
    c.drawImage(rc, 0, 0, S.W, S.H);
    for (const [st, r, lt] of live) {
      if (r < 10) continue;
      c.save(); c.translate(st.x, st.y); c.rotate(st.ang); c.scale(st.el, 1);
      c.strokeStyle = rgba(shade(st.col, 0.5), 0.3);
      for (const v of st.veins) {
        const grow = clamp(lt / (st.dur * 1.3), 0, 1), nn = Math.max(1, Math.floor(grow * (v.length - 1)));
        for (let k = 0; k < nn; k++) { c.lineWidth = Math.max(0.5, r * 0.045 * (1 - k / v.length)); c.beginPath(); c.moveTo(v[k][0] * r, v[k][1] * r); c.lineTo(v[k + 1][0] * r, v[k + 1][1] * r); c.stroke(); }
      }
      const mk = clamp(lt / 2.5, 0, 1);
      for (const sp of st.specks) dot(c, [206, 220, 176], Math.cos(sp[0]) * r * sp[1], Math.sin(sp[0]) * r * sp[1], r * 0.06 * sp[2] + 1, 0.28 * mk);
      dot(c, [255, 246, 214], -r * 0.32, -r * 0.36, r * 0.22, 0.07 * (1 - clamp(lt / (st.dur * 1.5), 0, 0.7)));
      c.restore();
    }
    // 飛んでいく汁
    for (const dr of S.drops) {
      if (dr.landed) continue;
      const k = clamp((t - dr.t0) / dr.dur, 0, 1), x = lerp(dr.x0, dr.x1, easeO(k)), y = lerp(dr.y0, dr.y1, easeO(k)) - Math.sin(k * Math.PI) * S.M * 0.05;
      const an = Math.atan2(dr.y1 - dr.y0, dr.x1 - dr.x0);
      const tx = lerp(dr.x0, dr.x1, easeO(k * 0.6)), ty = lerp(dr.y0, dr.y1, easeO(k * 0.6));
      c.strokeStyle = rgba(dr.col, 0.35); c.lineWidth = dr.r * 0.7; c.lineCap = 'round'; c.beginPath(); c.moveTo(tx, ty); c.lineTo(x, y); c.stroke(); c.lineCap = 'butt';
      c.fillStyle = rgba(dr.col, 0.9); c.beginPath(); c.ellipse(x, y, dr.r * (1.6 + (1 - k)), dr.r * 0.8, an, 0, TAU); c.fill();
    }
    // 腐っていくサイコロ
    if (!S.splat) for (const d of S.dice) drawDie(c, d, d.x, d.y, 1, true);
    // ふちから寄せてくる暗い腐り
    if (cover > 0) {
      const gr = c.createRadialGradient(S.W / 2, S.H / 2, Math.min(S.W, S.H) * 0.15, S.W / 2, S.H / 2, Math.hypot(S.W, S.H) * 0.6);
      gr.addColorStop(0, 'rgba(20,16,6,0)'); gr.addColorStop(0.6, `rgba(28,26,10,${(0.45 * cover).toFixed(3)})`); gr.addColorStop(1, `rgba(12,10,4,${(0.92 * cover).toFixed(3)})`);
      c.fillStyle = gr; c.fillRect(-20, -20, S.W + 40, S.H + 40);
      for (const m of S.mold) { if (m.th > cover * 1.1) continue; const edgeK = Math.max(Math.abs(m.x - 0.5), Math.abs(m.y - 0.5)) * 2; dot(c, [196, 210, 160], m.x * S.W, m.y * S.H, S.M * 0.012 * m.s, 0.22 * clamp(cover * 1.4 - m.th, 0, 1) * (0.4 + edgeK)); }
    }
    // はえ
    if (t > 2) {
      const fx = S.W / 2, fy = S.H * 0.62;
      for (const f of S.flies) {
        const x = fx + Math.sin(S.T * f.f1 + f.ph) * S.M * f.rx + Math.sin(S.T * 7 + f.ph) * 3, y = fy + Math.sin(S.T * f.f2 + f.ph * 2) * S.M * f.ry - S.M * 0.06;
        c.fillStyle = 'rgba(200,210,220,0.18)'; c.beginPath(); c.ellipse(x - 1.5, y - 2, 2.6, 1.3, -0.4, 0, TAU); c.ellipse(x + 1.5, y - 2, 2.6, 1.3, 0.4, 0, TAU); c.fill();
        c.fillStyle = 'rgba(8,8,6,0.9)'; c.beginPath(); c.ellipse(x, y, 2.2, 1.5, 0, 0, TAU); c.fill();
      }
    }
    c.restore();
  }
  function showEnd() {
    if (!endMsg) return;
    endMsg.hidden = false;
    requestAnimationFrame(() => endMsg.classList.add('on'));
    emit('end');
  }
  function hideEnd() { if (!endMsg) return; endMsg.classList.remove('on'); endMsg.hidden = true; }

  // ===================== 全体 =====================
  function update(dt) {
    S.pt += dt;
    if (S.phase === 'garden') updateGarden(dt);
    else if (S.phase === 'fade') { if (S.pt > 2.6) startDice(); }
    else if (S.phase === 'dice' || S.phase === 'choose' || S.phase === 'odd') {
      S.ht += dt;
      if (S.hands) for (const h of S.hands) if (!h.released && S.phase === 'dice' && S.ht - h.delay >= 3.3) releaseDice(h, handPose(h));
      updateDice(dt);
      if (S.phase === 'dice' && S.ht > 7.0 && S.dice.every((d) => d.settled)) {
        S.sum = S.dice.reduce((a, d) => a + d.final, 0);
        if (S.sum % 2 === 0) startChoose();
        else if (S.ht > 8.6) startOdd();
      }
      if (S.phase === 'choose') { S.dim = Math.min(1, S.dim + dt / 1.2); if (S.pt > 1.0) showPick(); }
      if (S.phase === 'odd') updateOdd(dt);
    }
    else if (S.phase === 'build') updateBuild();
    else if (S.phase === 'rot') updateRot(dt);
    B.dataset.dphase = S.phase; B.dataset.dsea = String(S.season % 4); B.dataset.dheat = heat().toFixed(2);
  }
  function draw(c) {
    if (S.phase === 'garden') drawGarden(c, 1);
    else if (S.phase === 'fade') {
      drawGarden(c, 1);
      c.fillStyle = `rgba(3,2,4,${ease(S.pt / 2.4).toFixed(3)})`; c.fillRect(0, 0, S.W, S.H);
    }
    else if (S.phase === 'dice' || S.phase === 'odd') drawDiceScene(c, 0);
    else if (S.phase === 'choose') drawDiceScene(c, ease(S.dim) * 0.6);
    else if (S.phase === 'build') drawBuild(c);
    else if (S.phase === 'rot') drawRot(c);
    grainLayer(c);
  }
  // 画面ぜんたいを、光の粒の層で仕上げる。庭と部屋には、ゆっくり明るさの移ろうきらめき
  function grainLayer(c) {
    if (!MG) return; const eco = quality === 'eco', rot = S.phase === 'rot', dice = S.phase === 'dice' || S.phase === 'choose' || S.phase === 'odd';
    MG.pass(c, S.T, { dark: rot ? 0.2 : dice ? 0.1 : 0.1, gain: rot ? 0.42 : dice ? 0.4 : 0.26, eco, dpr: S.dpr });
    if (S.phase === 'garden' && S.plate) { c.font = S.plate[1]; c.fillStyle = 'rgba(30,16,4,.95)'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(S.plate[0], S.plate[2], S.plate[3]); c.textAlign = 'start'; c.textBaseline = 'alphabetic'; } // 札の文字は、粒の上からもう一度
    if (S.phase === 'garden' || S.phase === 'build') { const g = geo(); c.save(); if (S.bldR && S.bldR.length) { for (const q of S.bldR) { c.beginPath(); c.rect(0, 0, S.W, S.H); c.rect(q[0], q[1], q[2], q[3]); c.clip('evenodd'); } } MG.twinkle(c, S.T, [g.x0, g.by0, g.w, g.y1 - g.by0], eco ? 50 : 190, { size: g.w / 900 + 0.3, a: 0.85 }); c.restore(); /* きらめきは、ビルの上には重ねない */ MG.twinkle(c, S.T + 40, [0, 0, S.W, S.H], eco ? 24 : 80, { a: 0.3 }); }
    else if (dice) MG.twinkle(c, S.T, [0, 0, S.W, S.H], eco ? 24 : 90, { a: 0.4 });
  }

  function restartAll() {
    hidePick(); hideEnd(); say('', '');
    S.T = 0; S.phase = 'garden'; S.pt = 0; S.boxK = 1; S.hands = null; S.dice = []; S.touched = false; S.lastTouch = -99; S.nextT = -9;
    initGarden();
    if (addBtn) addBtn.disabled = false;
  }

  // ---------- 操作 ----------
  let quality = 'auto', last = 0, paused = true, speed = 1, dirty = true;
  cv.addEventListener('pointerdown', (e) => { if (e.button && e.button !== 0) return; if (S.phase === 'garden') tapGarden(e.clientX, e.clientY, e.pointerType === 'touch' || e.pointerType === 'pen'); dirty = true; });
  const pauseBtn = $('pause');
  const setPaused = (v) => { paused = v; if (pauseBtn) { pauseBtn.setAttribute('aria-pressed', String(v)); pauseBtn.textContent = v ? L('動きを再開する', 'Resume') : L('動きを止める', 'Pause'); } last = 0; dirty = true; };
  if (pauseBtn) pauseBtn.addEventListener('click', () => setPaused(!paused));
  if (addBtn) addBtn.addEventListener('click', () => { if (S.phase !== 'garden') return; touch(); S.st = SEA + 0.01; dirty = true; });
  const speedBtn = $('speed');
  if (speedBtn) speedBtn.addEventListener('click', () => { const SP = [1, 1.25, 1.5, 2]; speed = SP[(SP.indexOf(speed) + 1) % SP.length]; speedBtn.textContent = speed === 1 ? L('速さ：ふつう', 'Speed: normal') : L(`速さ：×${speed}`, `Speed: ×${speed}`); speedBtn.setAttribute('aria-pressed', String(speed !== 1)); });
  const restart = $('restart'); if (restart) restart.addEventListener('click', () => { restartAll(); emit('loop'); dirty = true; });
  if (pickBuild) pickBuild.addEventListener('click', () => { if (S.phase === 'choose') { startBuild(false); dirty = true; } });
  if (pickNo) pickNo.addEventListener('click', () => { if (S.phase === 'choose') { startRot(); dirty = true; } });
  const textBtn = $('textBtn'), textSec = $('text');
  if (textBtn && textSec) textBtn.addEventListener('click', () => { const open = !textSec.classList.contains('on'); textSec.classList.toggle('on', open); textBtn.setAttribute('aria-expanded', String(open)); });
  const qSel = $('quality'); if (qSel) qSel.addEventListener('change', (e) => { quality = e.target.value; resize(); });
  const imm = $('immerse'); if (imm) imm.addEventListener('click', () => B.classList.add('immersive'));
  const rest = $('restore'); if (rest) rest.addEventListener('click', () => B.classList.remove('immersive'));
  D.addEventListener('keydown', (e) => { if (e.key === 'Escape') B.classList.remove('immersive'); });

  function resize() {
    const oW = S.W, oH = S.H;
    S.W = Math.max(1, G.innerWidth); S.H = Math.max(1, G.innerHeight);
    const dev = G.devicePixelRatio || 1;
    S.dpr = quality === 'eco' ? 1 : quality === 'high' ? Math.min(dev, 2.5) : Math.min(dev, 1.6);
    cv.width = Math.round(S.W * S.dpr); cv.height = Math.round(S.H * S.dpr);
    S.M = Math.min(S.W, S.H) * 0.8 + Math.max(S.W, S.H) * 0.2;
    // 交換の場面の途中で画面の大きさが変わったら、位置を合わせる
    if (oW > 1 && (oW !== S.W || oH !== S.H)) {
      const kx = S.W / oW, ky = S.H / oH;
      for (const d of S.dice || []) { d.x *= kx; d.y *= ky; }
      for (const h of S.hands || []) { h.ax *= kx; h.ay *= ky; h.tx *= kx; h.ty *= ky; }
      for (const st of S.stains || []) { st.x *= kx; st.y *= ky; }
      for (const dr of S.drops || []) { dr.x0 *= kx; dr.y0 *= ky; dr.x1 *= kx; dr.y1 *= ky; }
    }
    dirty = true;
  }
  function render() { cx.setTransform(S.dpr, 0, 0, S.dpr, 0, 0); cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over'; draw(cx); dirty = false; }
  function frame(now) {
    requestAnimationFrame(frame);
    if (D.hidden) { last = 0; return; }
    let dt = last ? (now - last) / 1000 : 0; last = now; dt = Math.min(dt, 0.05) * speed;
    if (paused) { if (dirty) render(); return; }
    S.T += dt; update(dt); render();
  }
  G.addEventListener('resize', resize);
  resize(); restartAll();
  function begin() {
    if (reduce) { for (let i = 0; i < 40; i++) update(0.05); S.T += 2; setPaused(true); render(); say('動きを減らす設定に合わせて、止めた状態で表示しています。「動きを再開する」で動きます。', 'Shown paused to match your reduced-motion setting. Press “Resume” to start.'); }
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
