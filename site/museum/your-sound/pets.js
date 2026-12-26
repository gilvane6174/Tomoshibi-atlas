// 君の音：最初に選ぶ「君」（犬・猫・うさぎ・ハムスター。種類・毛の色・模様）と、その絵。
//   からだ・うしろ足・しっぽ・前足・頭を、それぞれ透けない一枚として塗り、奥から順に重ねる。
//   毛の色は、はじめは全身ひとつの色。ぶち・しま・はちわれなどの模様は、別に選んだときだけのせる。
//   下塗りも、その上の細い毛も、同じ「毛の色 × 光の当たり方」から色を決めるので、部分ごとに色がずれない。
//   できあがった一匹を一枚の絵にまとめてから、濃さを変えて画面に置く（あらわれるとき・消えるときも、重なりが透けない）。
// からだと顔の毛並みは、一度描いたものを取っておき、目・鼻・口・呼吸・首のかしげ・まばたきだけを毎回描く。
// 選んだものは、このページを開いているあいだだけ覚えておく（保存しない・送らない）。
// window.YS_PETS = { LIST, COLS, PATC, draw(ctx, cx, cy, s, t, o), setMaker(fn) }
// o = { sp, br, col, pat, pc, look(0〜1 顔を上げてこちらを見る), alpha, detail }
(function () {
  'use strict';
  const G = typeof window !== 'undefined' ? window : globalThis;
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const mix = (a, b, t) => a + (b - a) * t;
  const mixc = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
  const rgba = (c, a) => 'rgba(' + (clamp(c[0], 0, 255) | 0) + ',' + (clamp(c[1], 0, 255) | 0) + ',' + (clamp(c[2], 0, 255) | 0) + ',' + clamp(a, 0, 1).toFixed(3) + ')';
  const rgb = (c) => 'rgb(' + (clamp(c[0], 0, 255) | 0) + ',' + (clamp(c[1], 0, 255) | 0) + ',' + (clamp(c[2], 0, 255) | 0) + ')';
  const lum = (c) => c[0] * 0.3 + c[1] * 0.55 + c[2] * 0.15;
  function rng(seed) { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  function toHsl(c) {
    const r = c[0] / 255, g = c[1] / 255, b = c[2] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
    let h = 0, s = 0;
    if (mx !== mn) { const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h /= 6; }
    return [h, s, l];
  }
  function fromHsl(h, s, l) {
    h = ((h % 1) + 1) % 1; s = clamp(s, 0, 1); l = clamp(l, 0, 1);
    const f = (n) => { const k = (n + h * 12) % 12, a2 = s * Math.min(l, 1 - l); return 255 * (l - a2 * Math.max(-1, Math.min(k - 3, 9 - k, 1))); };
    return [f(0), f(8), f(4)];
  }

  // ---- 種類・色・模様 ----
  // ears：up（立ち耳）big（大きな立ち耳）small（小さな立ち耳）flop（垂れ耳）long（長い垂れ耳）curl（くるくるの垂れ耳）fold（折れ耳）
  //       bunny（長い立ち耳）bshort（短い立ち耳）lop（垂れたうさぎの耳）round（丸い小さな耳）
  const COLS = [
    { ja: '白', en: 'White', c: [248, 244, 236] }, { ja: 'クリーム', en: 'Cream', c: [240, 217, 178] }, { ja: 'アプリコット', en: 'Apricot', c: [230, 172, 116] },
    { ja: '赤茶', en: 'Red-brown', c: [200, 124, 70] }, { ja: 'ゴールド', en: 'Gold', c: [220, 172, 98] }, { ja: '茶', en: 'Brown', c: [160, 112, 78] },
    { ja: 'こげ茶', en: 'Dark brown', c: [106, 70, 52] }, { ja: 'グレー', en: 'Grey', c: [156, 160, 170] }, { ja: '黒', en: 'Black', c: [54, 49, 56] },
  ];
  // 模様の色（0 は「おまかせ」：毛の色に合わせて決める）
  const PATC = [
    { ja: 'おまかせ', en: 'Automatic', c: null }, { ja: '白', en: 'White', c: [250, 247, 240] }, { ja: '黒', en: 'Black', c: [54, 49, 56] }, { ja: '茶', en: 'Brown', c: [150, 100, 66] },
    { ja: 'オレンジ', en: 'Orange', c: [226, 146, 78] }, { ja: 'グレー', en: 'Grey', c: [140, 144, 154] }, { ja: 'クリーム', en: 'Cream', c: [242, 222, 188] },
  ];
  const P = (id, ja, en, auto) => ({ id, ja, en, auto: !!auto });
  const NONE = P('none', 'なし（全身ひとつの色）', 'None (one color all over)');
  const LIST = {
    dog: { ja: '犬', en: 'Dog', br: [
      { id: 'shiba', ja: '柴犬', en: 'Shiba Inu', ears: 'shiba', muzzle: 0.2, tail: 'curl', def: 3 },
      { id: 'poodle', ja: 'トイプードル', en: 'Toy Poodle', ears: 'curl', muzzle: 0.16, fluff: 1, tail: 'pom', curly: 1, def: 2 },
      { id: 'chihuahua', ja: 'チワワ', en: 'Chihuahua', ears: 'big', muzzle: 0.1, small: 1, bigeye: 1, tail: 'thin', def: 1 },
      { id: 'golden', ja: 'ゴールデン・レトリーバー', en: 'Golden Retriever', ears: 'flop', muzzle: 0.24, fluff: 0.6, tail: 'plume', def: 4 },
      { id: 'dachs', ja: 'ミニチュア・ダックスフンド', en: 'Miniature Dachshund', ears: 'long', muzzle: 0.24, long: 1, tail: 'thin', def: 6 },
      { id: 'pome', ja: 'ポメラニアン', en: 'Pomeranian', ears: 'small', muzzle: 0.08, fluff: 1.3, small: 1, tail: 'plume', def: 2 },
      { id: 'mixdog', ja: 'ミックス', en: 'Mixed breed', ears: 'flop', muzzle: 0.18, fluff: 0.2, tail: 'plume', def: 5 },
    ], pats: [NONE, P('ura', '口もと・おなかが白', 'Pale muzzle and belly'), P('buchi', 'ぶち', 'Patches'), P('hachi', 'はちわれ', 'Split face'), P('socks', 'くつした', 'Socks'), P('tan', 'まゆと口もと', 'Eyebrow marks')] },
    cat: { ja: '猫', en: 'Cat', br: [
      { id: 'mix', ja: 'ミックス（日本猫）', en: 'Mixed (Japanese cat)', ears: 'up', def: 0 },
      { id: 'scottish', ja: 'スコティッシュフォールド', en: 'Scottish Fold', ears: 'fold', round: 1, def: 1 },
      { id: 'amesho', ja: 'アメリカンショートヘア', en: 'American Shorthair', ears: 'up', def: 7 },
      { id: 'munchkin', ja: 'マンチカン', en: 'Munchkin', ears: 'up', short: 1, def: 2 },
      { id: 'persian', ja: 'ペルシャ', en: 'Persian', ears: 'small', fluff: 1.2, round: 1, def: 0 },
      { id: 'russian', ja: 'ロシアンブルー', en: 'Russian Blue', ears: 'big', iris: [96, 168, 92], def: 7 },
    ], pats: [NONE, P('tabby', 'しま（トラ）', 'Tabby stripes'), P('buchi', 'ぶち', 'Patches'), P('hachi', 'はちわれ', 'Split face'), P('calico', '三毛', 'Calico', 1), P('socks', 'くつした', 'Socks'), P('point', '顔・耳・足先が濃い', 'Dark points')] },
    rabbit: { ja: 'うさぎ', en: 'Rabbit', br: [
      { id: 'nd', ja: 'ネザーランドドワーフ', en: 'Netherland Dwarf', ears: 'bshort', round: 1, def: 5 },
      { id: 'hl', ja: 'ホーランドロップ', en: 'Holland Lop', ears: 'lop', round: 1, def: 1 },
      { id: 'lion', ja: 'ライオンラビット', en: 'Lionhead', ears: 'bshort', mane: 1, def: 2 },
      { id: 'rex', ja: 'ミニレッキス', en: 'Mini Rex', ears: 'bunny', def: 7 },
      { id: 'hotot', ja: 'ドワーフホト', en: 'Dwarf Hotot', ears: 'bshort', def: 0 },
    ], pats: [NONE, P('buchi', 'ぶち', 'Patches'), P('hachi', 'パンダ（顔とおしり）', 'Dutch markings'), P('ring', '目のまわり', 'Eye rings'), P('ura', '口もと・おなかが白', 'Pale muzzle and belly')] },
    hamster: { ja: 'ハムスター', en: 'Hamster', br: [
      { id: 'golden', ja: 'ゴールデンハムスター', en: 'Golden hamster', ears: 'round', def: 2 },
      { id: 'jangarian', ja: 'ジャンガリアン', en: 'Djungarian', ears: 'round', small: 1, def: 7 },
      { id: 'robo', ja: 'ロボロフスキー', en: 'Roborovski', ears: 'round', small: 1, def: 4 },
      { id: 'kinkuma', ja: 'キンクマ', en: 'Kinkuma (long-haired golden)', ears: 'round', fluff: 0.7, def: 1 },
    ], pats: [NONE, P('ura', '口もと・おなかが白', 'Pale muzzle and belly'), P('line', '背中の線', 'Line along the back'), P('buchi', 'ぶち', 'Patches')] },
  };

  // ---- 取っておく絵のための、まっさらな画布 ----
  let MK = null;
  function mkCanvas(w, h) {
    if (MK) return MK(w, h);
    if (typeof document === 'undefined') return null;
    const c = document.createElement('canvas'); c.width = w; c.height = h; return c;
  }

  // =====================================================================
  // 形：なめらかな一本の線で囲んだ面
  // =====================================================================
  function shape(ctrl, per) {
    const n = ctrl.length, pts = []; per = per || 10;
    for (let i = 0; i < n; i++) {
      const a = ctrl[(i + n - 1) % n], b = ctrl[i], c = ctrl[(i + 1) % n], d = ctrl[(i + 2) % n];
      for (let k = 0; k < per; k++) {
        const t = k / per, t2 = t * t, t3 = t2 * t, f = (j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3);
        pts.push([f(0), f(1)]);
      }
    }
    return poly(pts);
  }
  function poly(pts) {
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, A = 0;
    pts.forEach((p, i) => { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); const q = pts[(i + 1) % pts.length]; A += p[0] * q[1] - q[0] * p[1]; });
    if (A < 0) pts.reverse(); // 外向きの向きをそろえる
    return { pts, x0, x1, y0, y1, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, rx: (x1 - x0) / 2, ry: (y1 - y0) / 2, area: Math.abs(A) / 2 };
  }
  function oval(cx, cy, rx, ry, rot) {
    const pts = [], c = Math.cos(rot || 0), s = Math.sin(rot || 0);
    for (let i = 0; i < 48; i++) { const a = (i / 48) * TAU, x = Math.cos(a) * rx, y = Math.sin(a) * ry; pts.push([cx + x * c - y * s, cy + x * s + y * c]); }
    return poly(pts);
  }
  // 太さの変わる筒（しっぽ・腕）
  function limb(line, rad) {
    const n = 20, up = [], dn = [], L = line.length - 1;
    const at = (u) => { const f = u * L, i = Math.min(L - 1, f | 0), t = f - i, a = line[Math.max(0, i - 1)], b = line[i], c = line[i + 1], d = line[Math.min(L, i + 2)]; const g = (j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t); return [g(0), g(1)]; };
    for (let i = 0; i <= n; i++) {
      const u = i / n, p = at(u), q = at(Math.min(1, u + 0.02)), o = at(Math.max(0, u - 0.02)), a = Math.atan2(q[1] - o[1], q[0] - o[0]), r = rad(u);
      up.push([p[0] - Math.sin(a) * r, p[1] + Math.cos(a) * r]); dn.push([p[0] + Math.sin(a) * r, p[1] - Math.cos(a) * r]);
      if (i === n) for (let k = 1; k < 8; k++) { const b = a + Math.PI / 2 - (k / 8) * Math.PI; up.push([p[0] + Math.cos(b) * r, p[1] + Math.sin(b) * r]); }
    }
    // 根元もまるく
    const p0 = at(0), q0 = at(0.03), a0 = Math.atan2(q0[1] - p0[1], q0[0] - p0[0]), r0 = rad(0);
    for (let k = 1; k < 8; k++) { const b = a0 - Math.PI / 2 - (k / 8) * Math.PI; dn.unshift([p0[0] + Math.cos(b) * r0, p0[1] + Math.sin(b) * r0]); }
    const S = poly(up.concat(dn.reverse())); S.at = at; S.line = line; S.rad = rad; return S;
  }
  const flip = (S) => poly(S.pts.map((p) => [-p[0], p[1]]));
  function inside(S, x, y) {
    if (x < S.x0 || x > S.x1 || y < S.y0 || y > S.y1) return false;
    let ins = false; const Q = S.pts;
    for (let i = 0, j = Q.length - 1; i < Q.length; j = i++) if (((Q[i][1] > y) !== (Q[j][1] > y)) && x < ((Q[j][0] - Q[i][0]) * (y - Q[i][1])) / (Q[j][1] - Q[i][1]) + Q[i][0]) ins = !ins;
    return ins;
  }
  function trace(x, S) { x.beginPath(); S.pts.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.closePath(); }

  // =====================================================================
  // 色：毛の色 × 光の当たり方（左上からの、午後のやわらかな光）
  // =====================================================================
  function tones(c) {
    const L = lum(c), h = toHsl(c);
    if (L > 205) return { lo: mixc(c, [176, 164, 190], 0.62), hi: mixc(c, [255, 253, 246], 0.8) };
    if (L < 90) return { lo: mixc(c, [16, 12, 24], 0.6), hi: mixc(c, [150, 142, 160], 0.36) };
    return { lo: fromHsl(h[0] - 0.02, Math.min(0.75, h[1] * 1.02), h[2] * 0.6), hi: mixc(c, [255, 240, 212], 0.42) };
  }
  // l：0 影 〜 0.6 そのままの色 〜 1 光
  const TK = new Map();
  function lit(c, l) {
    const k = (c[0] | 0) * 65536 + (c[1] | 0) * 256 + (c[2] | 0); let T = TK.get(k);
    if (!T) { if (TK.size > 4000) TK.clear(); T = tones(c); TK.set(k, T); }
    return l < 0.6 ? mixc(T.lo, c, ss(-0.1, 0.6, l)) : mixc(c, T.hi, ss(0.6, 1.1, l));
  }

  let FA = 1; // 目・鼻・口を描くときの、全体の濃さ（消えていくとき）
  // 細い毛の筆：両はしがすっと細くなる、葉のような形
  function hair(x, px, py, ang, len, w, bend, col, a) {
    if (a <= 0.01) return;
    const c = Math.cos(ang), s = Math.sin(ang), hx = c * len * 0.5, hy = s * len * 0.5;
    const ax = px - hx, ay = py - hy, bx = px + hx, by = py + hy;
    const mx = px - s * len * bend, my = py + c * len * bend, nx = -s * w, ny = c * w;
    x.globalAlpha = (a > 1 ? 1 : a) * FA; x.fillStyle = rgb(col);
    x.beginPath(); x.moveTo(ax, ay);
    x.quadraticCurveTo(mx + nx, my + ny, bx, by);
    x.quadraticCurveTo(mx - nx, my - ny, ax, ay);
    x.fill();
  }

  // 透けない一枚として、毛のある面を塗る
  // o: { coat(x,y)→色, light(x,y,nx,ny,d)→明るさ, flow(x,y)→毛の向き, len, w, den(毛の密度), fringe(ふちの毛の長さ), seed, curly, noFringe(x,y) }
  function paint(x, S, o) {
    const r = rng(o.seed), det = o.detail || 1;
    const norm = (px, py) => { const a = (px - S.cx) / S.rx, b = (py - S.cy) / S.ry, d = Math.hypot(a, b) || 1e-6; return [a / d, b / d, Math.min(1, d)]; };
    const colAt = (px, py, dl) => { const n = norm(px, py); return lit(o.coat(px, py), o.light(px, py, n[0], n[1], n[2]) + (dl || 0)); };
    // 1) すき間のない下塗り（形の内側だけ）。小さなます目ごとに、毛の色と光から色を決める
    x.save(); x.globalAlpha = 1;
    trace(x, S); x.fillStyle = rgb(colAt(S.cx, S.cy)); x.fill();
    x.clip();
    const g = o.cell || 0.02;
    for (let y = S.y0 - g; y < S.y1 + g; y += g) for (let q = S.x0 - g; q < S.x1 + g; q += g) { x.fillStyle = rgb(colAt(q + g / 2, y + g / 2)); x.fillRect(q, y, g * 1.25, g * 1.25); }
    x.restore();
    // 2) ふちの毛（根元は面の中。外へ少しだけ出る）
    const N = S.pts.length; let per = 0; for (let i = 0; i < N; i++) { const a = S.pts[i], b = S.pts[(i + 1) % N]; per += Math.hypot(b[0] - a[0], b[1] - a[1]); }
    const fr = o.fringe == null ? 0.04 : o.fringe, nf = fr > 0 ? Math.round(per * 210 * det) : 0;
    for (let i = 0; i < nf; i++) {
      const j = (r() * N) | 0, a = S.pts[j], b = S.pts[(j + 1) % N], t = r(), px = mix(a[0], b[0], t), py = mix(a[1], b[1], t), k1 = r(), k2 = r(), k3 = r();
      if (o.noFringe && o.noFringe(px, py)) continue;
      const oa = Math.atan2(-(b[0] - a[0]), b[1] - a[1]), fa = o.flow(px, py); // 外向き
      let dA = fa - oa; while (dA > Math.PI) dA -= TAU; while (dA < -Math.PI) dA += TAU;
      const ang = oa + clamp(dA, -1.25, 1.25) * 0.82 + (k1 - 0.5) * 0.4, L = fr * (0.55 + k2 * 0.8);
      const ix = px - Math.cos(oa) * 0.02, iy = py - Math.sin(oa) * 0.02;
      hair(x, px + Math.cos(ang) * L * 0.16, py + Math.sin(ang) * L * 0.16, ang, L, o.w * (0.8 + k3 * 0.5), (k1 - 0.5) * 0.4, colAt(ix, iy, (k3 - 0.5) * 0.14), 0.95);
    }
    // 3) 内側の細い毛（形からはみ出さない場所にだけ置く）
    const n = Math.round(S.area * (o.den || 5200) * det);
    for (let i = 0, tr = 0; i < n && tr < n * 5; tr++) {
      const px = mix(S.x0, S.x1, r()), py = mix(S.y0, S.y1, r()), k1 = r(), k2 = r(), k3 = r();
      if (!inside(S, px, py)) continue;
      const fa = o.flow(px, py) + (k1 - 0.5) * (o.curly ? 2.2 : 0.42), L = o.len * (0.6 + k2 * 0.75);
      const ex = Math.cos(fa) * L * 0.5, ey = Math.sin(fa) * L * 0.5;
      if (!inside(S, px + ex, py + ey) || !inside(S, px - ex, py - ey)) { if (k3 > 0.25) continue; }
      i++;
      hair(x, px, py, fa, L, o.w * (0.6 + k3 * 0.7), o.curly ? (k2 < 0.5 ? 0.9 : -0.9) : (k1 - 0.5) * 0.35, colAt(px, py, (k3 - 0.5) * 0.3), 0.5 + k2 * 0.4);
    }
    x.globalAlpha = 1;
  }
  // 足など：根元のほうを、下の毛になじませながら重ねる（別の紙に描いてから、根元だけをやわらかく消す）
  function blendIn(x, S, root, fn) {
    const m = x.getTransform(), k = Math.abs(m.a), pad = 0.12, w = Math.ceil((S.rx * 2 + pad * 2) * k), h = Math.ceil((S.ry * 2 + pad * 2) * k), c = mkCanvas(w, h), y = c.getContext('2d');
    y.setTransform(k, 0, 0, k, -(S.x0 - pad) * k, -(S.y0 - pad) * k);
    fn(y);
    y.setTransform(k, 0, 0, k, -(S.x0 - pad) * k, -(S.y0 - pad) * k); y.globalCompositeOperation = 'destination-out'; y.globalAlpha = 1;
    const g = y.createRadialGradient(root[0], root[1], 0, root[0], root[1], root[2]);
    g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.42, 'rgba(0,0,0,0.92)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    y.fillStyle = g; y.fillRect(S.x0 - pad, S.y0 - pad, w / k, h / k);
    x.globalAlpha = 1; x.drawImage(c, S.x0 - pad, S.y0 - pad, w / k, h / k);
  }
  // 重なりの下にできる、やわらかな影（すでに描いた絵の上だけに落とす）
  function drop(x, cx, cy, rx, ry, a, c) {
    x.save(); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = 1; x.translate(cx, cy); x.scale(1, ry / rx);
    const g = x.createRadialGradient(0, 0, 0, 0, 0, rx); c = c || [54, 30, 50];
    g.addColorStop(0, rgba(c, a)); g.addColorStop(0.55, rgba(c, a * 0.62)); g.addColorStop(1, rgba(c, 0));
    x.fillStyle = g; x.beginPath(); x.arc(0, 0, rx, 0, TAU); x.fill(); x.restore();
  }

  // =====================================================================
  // 1匹ぶんの形と模様
  // =====================================================================
  function spec(o) {
    const sp = LIST[o.sp] || LIST.dog, br = sp.br.find((b) => b.id === o.br) || sp.br[0], ci = o.col == null || !COLS[o.col] ? br.def : o.col;
    const pat = sp.pats.find((p) => p.id === o.pat) || NONE, pc = (PATC[o.pc || 0] || PATC[0]).c;
    return { sp, br, cc: COLS[ci], pat: pat.id, pc, key: [o.sp, br.id, ci, pat.id, o.pc || 0].join('|') };
  }
  function deeper(c) { const h = toHsl(c), L = lum(c); return L < 90 ? mixc(c, [168, 158, 166], 0.4) : L > 215 ? [206, 184, 158] : fromHsl(h[0] - 0.015, Math.min(0.72, h[1] * 1.15 + 0.03), h[2] * 0.6); }
  // ゆがんだ丸（ぶちの形）。1 が内側、0 が外側
  function blob(px, py, cx, cy, rx, ry, w) {
    const a = Math.atan2(py - cy, px - cx), k = 1 + 0.13 * Math.sin(a * 3 + w) + 0.08 * Math.sin(a * 5 + w * 2.3);
    return ss(1.05, 0.93, Math.hypot((px - cx) / rx, (py - cy) / ry) / k);
  }

  function geometry(o, Sx) {
    const { br, cc, pat } = Sx, ham = o.sp === 'hamster', bun = o.sp === 'rabbit', cat = o.sp === 'cat', dog = o.sp === 'dog', fl = br.fluff || 0;
    const col = cc.c, L = lum(col), WH = [250, 247, 240], BK = [54, 49, 56];
    const hr = (ham ? 0.44 : bun ? 0.41 : cat ? 0.43 : 0.42) * (br.round ? 1.05 : 1) * (1 + fl * 0.07);
    // 模様の色
    let pc = Sx.pc;
    if (!pc) pc = pat === 'tabby' || pat === 'line' ? deeper(col) : pat === 'ring' ? BK : pat === 'point' ? (L < 90 ? deeper(col) : [92, 68, 60]) : pat === 'tan' ? (L < 130 ? [206, 146, 88] : WH) : pat === 'buchi' ? (L > 150 ? BK : WH) : L > 236 ? [226, 178, 126] : WH;
    // はちわれ・パンダは、明るいほうを顔のまんなかとおなかに
    let main = col, pale = pc;
    if (pat === 'hachi') { if (L > 200 && !Sx.pc) { main = BK; pale = col; } else if (lum(pc) < L) { main = pc; pale = col; } }
    const OR = [226, 146, 78];
    const G2 = { hr, ham, bun, cat, dog, fl, col, pc, main, pale };

    // --- からだの形（左を向いて伏せる。床は y = 0.5 のあたり）---
    const lg = br.long ? 0.3 : 0, F = fl * 0.045;
    if (ham) {
      G2.torso = shape([[-0.6, 0.3], [-0.6, -0.02], [-0.32, -0.36 - F], [0.1, -0.5 - F], [0.52, -0.44 - F], [0.84 + F, -0.12], [0.9 + F, 0.22], [0.68, 0.48], [0.1, 0.53], [-0.4, 0.5]]);
      G2.hip = null; G2.hind = oval(0.5, 0.5, 0.13, 0.05, 0);
      G2.arms = [limb([[-0.42, 0.28], [-0.5, 0.36], [-0.53, 0.43]], (u) => 0.07 - u * 0.012), limb([[-0.14, 0.32], [-0.18, 0.4], [-0.2, 0.46]], (u) => 0.072 - u * 0.012)];
    } else if (bun) {
      G2.torso = shape([[-0.6, 0.36], [-0.64, 0.08], [-0.46, -0.16], [-0.1, -0.3], [0.34, -0.48], [0.78, -0.44], [1.08, -0.14], [1.12, 0.2], [0.92, 0.47], [0.3, 0.52], [-0.4, 0.5]]);
      G2.hip = shape([[0.36, 0.16], [0.52, -0.12], [0.8, -0.18], [1.04, 0.02], [1.06, 0.28], [0.86, 0.47], [0.5, 0.46]]);
      G2.hind = limb([[0.82, 0.45], [0.55, 0.47], [0.3, 0.475]], (u) => 0.065 + u * 0.008);
      G2.arms = [limb([[-0.3, 0.3], [-0.5, 0.42], [-0.6, 0.455]], (u) => 0.1 - u * 0.018), limb([[-0.02, 0.32], [-0.2, 0.44], [-0.31, 0.475]], (u) => 0.105 - u * 0.018)];
    } else {
      const sh = br.short ? 0.06 : 0;
      G2.torso = shape([[-0.7, 0.36], [-0.72 - F, 0.06], [-0.55, -0.18 - F], [-0.16, -0.3 - F], [0.34 + lg * 0.5, -0.3 - F], [0.82 + lg, -0.34 - F], [1.16 + lg + F, -0.12], [1.22 + lg + F, 0.2], [1.04 + lg, 0.46], [0.4, 0.51 + F * 0.3], [-0.45, 0.5]]);
      G2.hip = shape([[0.52 + lg, 0.2], [0.64 + lg, -0.08], [0.9 + lg, -0.18], [1.12 + lg, 0], [1.16 + lg, 0.26], [0.98 + lg, 0.45], [0.66 + lg, 0.45]]);
      G2.hind = limb([[0.94 + lg, 0.44], [0.7 + lg, 0.465], [0.46 + lg + sh, 0.47]], (u) => 0.07 + u * 0.012);
      G2.arms = [limb([[-0.3, 0.26], [-0.55, 0.4], [-0.8 + sh * 1.6, 0.445]], (u) => 0.12 - u * 0.03 + F * 0.4), limb([[0.06, 0.3], [-0.2, 0.44], [-0.48 + sh * 1.6, 0.475]], (u) => 0.125 - u * 0.03 + F * 0.4)];
    }
    // しっぽ
    const tk = br.tail || (cat ? 'cat' : bun ? 'puff' : ham ? '' : 'thin');
    G2.tailBack = tk === 'curl' || tk === 'pom' || tk === 'plume' || tk === 'puff' || tk === 'thin';
    G2.tail = tk === 'cat' ? limb([[1.1, 0.34], [1.16, 0.5], [0.8, 0.56], [0.42, 0.53], [0.16, 0.5]], (u) => (0.09 + fl * 0.035) * (1 - u * 0.18))
      : tk === 'curl' ? limb([[1.02, -0.12], [1.18, -0.32], [1.1, -0.5], [0.92, -0.5], [0.88, -0.38]], (u) => 0.135 * (1 - u * 0.25))
        : tk === 'pom' ? oval(1.2, -0.34, 0.17, 0.17, 0)
          : tk === 'plume' ? limb([[1.02, 0.1], [1.3, 0.24], [1.5, 0.42], [1.68, 0.44]], (u) => (0.07 + fl * 0.06) * Math.sin(0.5 + u * 2.2) + 0.03)
            : tk === 'thin' ? limb([[1.08 + lg, 0.16], [1.3 + lg, 0.34], [1.5 + lg, 0.45], [1.66 + lg, 0.42]], (u) => 0.055 * (1 - u * 0.5))
              : tk === 'puff' ? oval(1.12, 0.2, 0.14, 0.13, 0) : null;

    // --- 頭の形（頭のまんなかが原点）---
    const H = cat ? [[0, -0.8], [0.44, -0.75], [0.8, -0.44], [0.98, 0.06], [0.88, 0.5], [0.48, 0.8], [0, 0.87]]
      : dog ? [[0, -0.84], [0.46, -0.76], [0.8, -0.42], [0.9, 0.08], [0.78, 0.5], [0.46, 0.84], [0, 0.94]]
        : bun ? [[0, -0.84], [0.42, -0.76], [0.74, -0.42], [0.88, 0.1], [0.82, 0.54], [0.44, 0.84], [0, 0.9]]
          : [[0, -0.74], [0.48, -0.68], [0.88, -0.38], [1.1, 0.12], [1.02, 0.56], [0.54, 0.82], [0, 0.86]];
    const wide = 1 + fl * 0.05, all = H.concat(H.slice(1, -1).reverse().map((p) => [-p[0], p[1]]));
    G2.head = shape(all.map((p) => [p[0] * hr * wide, p[1] * hr * (1 + fl * 0.03)]));
    const mz = br.muzzle || 0;
    G2.mS = { cx: 0, cy: hr * (dog ? 0.44 : 0.42), rx: hr * (0.38 + mz * 0.9), ry: hr * (0.28 + mz * 0.7) };

    // --- 模様 ---
    // 部分：'torso' 'hip' 'hind' 'arm' 'tail' 'ear' 'head'
    G2.bodyCoat = (part, tip) => (px, py) => {
      const paw = part === 'arm' ? (tip ? Math.hypot(px - tip[0], py - tip[1]) < (bun ? 0.2 : 0.3) + Math.sin(px * 40 + py * 60) * 0.02 : true) : part === 'hind';
      switch (pat) {
        case 'tabby': {
          if (part === 'arm' || part === 'hind') return mixc(col, pc, 0.62 * ss(0.35, 0.75, Math.sin(px * 34 + 1)));
          if (part === 'tail') return mixc(col, pc, 0.8 * ss(0.1, 0.6, Math.sin((px + py) * 26)));
          const k = Math.sin(px * 19 + Math.sin(py * 5 + px * 2.4) * 1.5 + (part === 'hip' ? 1.2 : 0));
          return mixc(col, pc, 0.8 * ss(0.25, 0.7, k) * ss(0.46, 0.2, py));
        }
        case 'ura': return paw || (part !== 'tail' && part !== 'hip' && py + Math.sin(px * 7) * 0.025 > 0.22) ? mixc(col, pc, part === 'arm' || part === 'hind' ? 1 : Math.max(part === 'torso' ? ss(-0.34, -0.46, px) : 0, ss(0.2, 0.36, py + Math.sin(px * 7) * 0.025))) : part === 'torso' && px < -0.5 ? mixc(col, pc, ss(-0.34, -0.46, px)) : col;
        case 'socks': return paw ? pc : col;
        case 'tan': return paw ? pc : part === 'torso' ? mixc(col, pc, 0.9 * blob(px, py, -0.62, 0.2, 0.14, 0.16, 2)) : col;
        case 'point': return part === 'tail' ? pc : part === 'arm' ? mixc(col, pc, tip ? ss(0.62, 0.2, Math.hypot(px - tip[0], py - tip[1])) : 1) : part === 'hind' ? pc : col;
        case 'line': return part === 'torso' ? mixc(col, pc, 0.85 * ss(0.075, 0.035, Math.abs(py - backY(px) - 0.07))) : col;
        case 'hachi':
          if (bun) return part === 'arm' || part === 'hind' ? pale : part === 'tail' ? main : mixc(pale, main, ss(0.22, 0.3, px + Math.sin(py * 9) * 0.03));
          return paw ? pale : part === 'torso' ? mixc(main, pale, Math.max(ss(0.24, 0.36, py + Math.sin(px * 6) * 0.03), ss(-0.42, -0.56, px))) : main;
        case 'buchi': {
          if (part === 'arm' || part === 'hind') return col;
          if (part === 'tail') return bun || ham ? col : pc;
          return mixc(col, pc, Math.max(blob(px, py, ham ? 0.42 : 0.86 + lg, ham ? -0.22 : -0.12, 0.34, 0.26, 1), blob(px, py, ham ? -0.1 : 0.12, ham ? -0.4 : -0.24, 0.24, 0.19, 3)));
        }
        case 'calico': {
          if (part === 'arm' || part === 'hind') return col; if (part === 'tail') return mixc(OR, BK, ss(-0.2, 0.5, Math.sin(px * 9)));
          const c = mixc(col, OR, blob(px, py, 0.78, -0.14, 0.4, 0.28, 1)); return mixc(c, BK, blob(px, py, 0.12, -0.24, 0.27, 0.2, 3));
        }
        default: return col;
      }
    };
    const T = G2.torso.pts;
    function backY(px) { let y = 9; for (const p of T) if (Math.abs(p[0] - px) < 0.06 && p[1] < y) y = p[1]; return y; }
    G2.headCoat = (px, py) => {
      const m = G2.mS, inM = Math.hypot((px - m.cx) / (m.rx * 1.12), (py - m.cy) / (m.ry * 1.15)), ax = Math.abs(px);
      switch (pat) {
        case 'tabby': {
          const top = ss(-hr * 0.28, -hr * 0.42, py) * ss(0.3, 0.75, Math.cos(px / hr * 15)) * ss(hr * 0.62, hr * 0.4, ax);
          const chk = ss(hr * 0.56, hr * 0.68, ax) * ss(0.2, 0.7, Math.sin(py / hr * 13 + ax / hr * 3)) * ss(-hr * 0.25, -hr * 0.1, py);
          return mixc(col, pc, 0.82 * Math.max(top, chk));
        }
        case 'ura': return mixc(col, pc, Math.max(ss(1.12, 0.86, inM), ss(hr * 0.42, hr * 0.62, py + ax * 0.1)));
        case 'tan': { const eb = Math.hypot((ax - hr * 0.34) / (hr * 0.13), (py + hr * 0.42) / (hr * 0.09)); return mixc(col, pc, Math.max(ss(1.08, 0.82, inM), ss(1.1, 0.7, eb))); }
        case 'point': return mixc(col, pc, 0.9 * ss(1.5, 0.55, Math.hypot(px / (hr * 0.62), (py - hr * 0.2) / (hr * 0.62))));
        case 'hachi': { const k = ax - Math.max(0, py + hr * 0.42) * (bun ? 0.42 : 0.62) - hr * 0.045; return mixc(pale, main, ss(-hr * 0.03, hr * 0.05, k)); }
        case 'buchi': return mixc(col, pc, blob(px, py, hr * 0.46, -hr * 0.26, hr * 0.46, hr * 0.46, 2));
        case 'calico': { const c = mixc(col, OR, blob(px, py, -hr * 0.52, -hr * 0.44, hr * 0.5, hr * 0.44, 2)); return mixc(c, BK, blob(px, py, hr * 0.5, -hr * 0.52, hr * 0.42, hr * 0.36, 4)); }
        default: return col;
      }
    };
    G2.earCol = (sd) => (pat === 'hachi' ? main : pat === 'point' ? pc : pat === 'buchi' ? (sd > 0 ? pc : col) : pat === 'calico' ? (sd > 0 ? BK : OR) : col);
    G2.faceCol = G2.headCoat(0, hr * 0.42);
    return G2;
  }

  // ---- からだの層 ----
  const BODY_BOX = [-1.2, -0.95, 2.1, 0.8];
  const HEAD_BOX = [-0.95, -1.4, 0.95, 0.85];
  function paintBody(x, Sx, G2, det, seed) {
    const { br } = Sx, { fl, ham, bun } = G2, T = G2.torso;
    // からだ全体で、光の向きをそろえる
    const gl = (py) => 0.74 - 0.42 * ss(-0.2, 0.56, py);
    const light = (k) => (px, py, nx, ny, d) => gl(py) + (k == null ? 0.2 : k) * (-(nx * 0.5 + ny * 0.8)) * d;
    const len = 0.075 + fl * 0.03, w = 0.0085, base = { detail: det, len, w, curly: br.curly };
    const P1 = (S, part, q) => paint(x, S, Object.assign({}, base, { coat: G2.bodyCoat(part), light: light(), fringe: 0.045 + fl * 0.035 }, q));
    const P2 = (y, S, part, q) => paint(y, S, Object.assign({}, base, { coat: G2.bodyCoat(part, S.at && S.at(1)), light: light(), fringe: 0.045 + fl * 0.035 }, q));
    const sideF = (px, py) => 0.1 + clamp((py - 0.05) / 0.45, -0.6, 1) * 0.5;
    if (G2.tail && G2.tailBack) P1(G2.tail, 'tail', { seed: seed + 5, fringe: 0.06 + fl * 0.03, flow: G2.tail.at ? tailFlow(G2.tail) : (px, py) => Math.atan2(py - G2.tail.cy, px - G2.tail.cx) });
    P1(T, 'torso', { seed: seed + 11, flow: sideF });
    if (G2.hip) {
      drop(x, G2.hip.cx - 0.06, G2.hip.cy + 0.02, G2.hip.rx * 1.2, G2.hip.ry * 1.15, 0.2);
      P1(G2.hip, 'hip', { seed: seed + 12, fringe: 0.05, light: light(0.22), flow: (px, py) => 0.35 + (py - 0.1) * 1.2 });
    } else drop(x, 0.5, 0.52, 0.24, 0.1, 0.26);
    drop(x, G2.hind.cx, G2.hind.y0 + 0.02, G2.hind.rx * 1.05, 0.08, 0.28);
    if (ham) skinPaw(x, G2.hind); else blendIn(x, G2.hind, G2.hind.at(0).concat(G2.hind.rx * 0.95), (y) => P2(y, G2.hind, 'hind', { seed: seed + 13, len: 0.045, fringe: 0.02, light: (px, py, nx, ny, d) => 0.62 - ny * d * 0.24, flow: () => Math.PI - 0.05 }));
    if (!ham) toes(x, G2.hind, G2.bodyCoat('hind'), 1);
    if (G2.tail && !G2.tailBack) {
      drop(x, 0.66, 0.5, 0.6, 0.1, 0.24);
      P1(G2.tail, 'tail', { seed: seed + 8, fringe: 0.04 + fl * 0.05, light: (px, py, nx, ny) => 0.66 - clamp((py - 0.52) / 0.09, -1, 1) * 0.26, flow: tailFlow(G2.tail) });
    }
    // 前足（奥・手前）
    G2.arms.forEach((A, i) => {
      drop(x, A.cx + 0.04, A.cy + 0.02, A.rx * 1.25, A.ry * 1.2, 0.2);
      blendIn(x, A, A.at(0).concat(A.rx * (ham ? 1.1 : 1.15)), (y) => P2(y, A, 'arm', { seed: seed + 20 + i, len: 0.05, fringe: ham ? 0.02 : 0.022 + fl * 0.02, light: (px, py, nx, ny, d) => (i ? 0.7 : 0.6) - ny * d * 0.24 - 0.06 * nx * d, flow: () => (ham ? 1.9 : 2.75) }));
      if (ham) { const e = A.at(1); skinPaw(x, oval(e[0] - 0.012, e[1] + 0.03, 0.062, 0.036, 0)); }
      if (!ham) toes(x, A, G2.bodyCoat('arm'), 1);
    });
    // 胸もとの毛（ふわふわの子は多め）
    if (!ham && !bun) for (let i = 0, r = rng(seed + 30); i < 90 * det * (1 + fl); i++) {
      const px = -0.62 + r() * 0.26, py = 0 + r() * 0.24, c = G2.bodyCoat('torso')(px, py);
      hair(x, px, py, 1.75 + (r() - 0.5) * 0.6, len * (0.9 + r() * 0.5), w, (r() - 0.5) * 0.4, lit(c, 0.5 + r() * 0.35), 0.8);
    }
    x.globalAlpha = 1;
  }
  function tailFlow(S) {
    const q = []; for (let i = 0; i <= 16; i++) { const a = S.at(Math.max(0, i / 16 - 0.03)), b = S.at(Math.min(1, i / 16 + 0.03)), p = S.at(i / 16); q.push([p[0], p[1], Math.atan2(b[1] - a[1], b[0] - a[0])]); }
    return (px, py) => { let m = 9, a = 0; for (const p of q) { const d = Math.hypot(p[0] - px, p[1] - py); if (d < m) { m = d; a = p[2]; } } return a; };
  }
  // ハムスターの、うすい桃色の小さな足
  function skinPaw(x, S) { x.globalAlpha = 1; const g = x.createLinearGradient(0, S.y0, 0, S.y1); g.addColorStop(0, 'rgb(244,198,190)'); g.addColorStop(1, 'rgb(212,146,146)'); x.fillStyle = g; trace(x, S); x.fill(); }
  // 指のあいだの、ごく細い影
  function toes(x, S, coat, k) {
    const tx = S.at ? S.at(1) : [S.cx - S.rx * 0.6, S.cy], r = S.rad ? S.rad(1) : S.ry, c = lit(coat(tx[0], tx[1]), -0.1);
    for (let i = 0; i < 2; i++) hair(x, tx[0] - r * 0.55 + i * r * 0.62, tx[1] + r * 0.28, 1.35 + i * 0.12, r * 0.85, 0.006, 0.12, mixc(c, [60, 36, 50], 0.35), 0.75 * (k || 0.6));
  }

  // ---- 顔の層（目・鼻・口は、あとで毎回描く）----
  function earShape(br, hr) {
    const k = (p) => p.map((q) => [q[0] * hr, q[1] * hr]);
    switch (br.ears) {
      case 'up': return shape(k([[0.2, -0.6], [0.4, -1.02], [0.66, -1.36], [0.78, -1.32], [0.9, -0.92], [0.92, -0.3], [0.55, -0.35]]));
      case 'shiba': return shape(k([[0.24, -0.62], [0.42, -0.98], [0.62, -1.24], [0.74, -1.2], [0.88, -0.86], [0.9, -0.32], [0.55, -0.38]]));
      case 'big': return shape(k([[0.2, -0.58], [0.5, -1.1], [0.88, -1.5], [1.0, -1.44], [1.06, -0.92], [0.94, -0.22], [0.55, -0.3]]));
      case 'small': return shape(k([[0.32, -0.66], [0.46, -0.96], [0.64, -1.16], [0.74, -1.12], [0.84, -0.84], [0.82, -0.36], [0.55, -0.4]]));
      case 'fold': return shape(k([[0.26, -0.72], [0.48, -0.9], [0.74, -0.84], [0.92, -0.62], [0.9, -0.44], [0.68, -0.5], [0.44, -0.56]]));
      case 'flop': return shape(k([[0.5, -0.66], [0.78, -0.66], [1.06, -0.34], [1.18, 0.16], [1.06, 0.54], [0.86, 0.5], [0.76, 0.1], [0.62, -0.3]]));
      case 'long': return shape(k([[0.48, -0.62], [0.78, -0.64], [1.1, -0.24], [1.28, 0.36], [1.18, 0.9], [0.92, 0.92], [0.78, 0.4], [0.64, -0.2]]));
      case 'curl': return shape(k([[0.46, -0.66], [0.82, -0.7], [1.18, -0.3], [1.34, 0.24], [1.2, 0.7], [0.88, 0.74], [0.72, 0.3], [0.6, -0.22]]));
      case 'bunny': return shape(k([[0.14, -0.6], [0.12, -1.3], [0.3, -2.1], [0.5, -2.24], [0.66, -2.04], [0.68, -1.3], [0.54, -0.55], [0.34, -0.45]]));
      case 'bshort': return shape(k([[0.12, -0.6], [0.12, -1.1], [0.3, -1.66], [0.48, -1.76], [0.64, -1.58], [0.66, -1.05], [0.54, -0.5], [0.34, -0.42]]));
      case 'lop': return shape(k([[0.42, -0.7], [0.8, -0.72], [1.12, -0.3], [1.28, 0.36], [1.2, 0.98], [0.94, 1.04], [0.8, 0.5], [0.66, -0.16]]));
      default: return oval(hr * 0.72, -hr * 0.72, hr * 0.27, hr * 0.27, 0);
    }
  }
  function paintHead(x, Sx, G2, det, seed) {
    const { br } = Sx, { hr, fl, ham, bun, cat, dog } = G2, droop = /flop|long|curl|lop/.test(br.ears);
    const E1 = earShape(br, hr), w = 0.0072;
    const ear = (sd) => {
      const S = sd > 0 ? E1 : flip(E1), c = G2.earCol(sd), curly = br.ears === 'curl';
      const tip = S.pts.reduce((a, p) => ((droop ? p[1] > a[1] : p[1] < a[1]) ? p : a));
      paint(x, S, { detail: det, seed: seed + 40 + sd, coat: () => c, len: droop ? 0.075 : 0.045, w, curly, fringe: curly ? 0.06 : droop ? 0.045 + fl * 0.02 : 0.022 + fl * 0.02, den: 5600,
        light: droop ? (px, py, nx, ny, d) => 0.6 - 0.32 * ss(-hr * 0.3, hr * 1.0, py) - 0.12 * nx * d : (px, py, nx, ny, d) => 0.56 - 0.1 * nx * d + 0.1 * ss(-hr * 0.5, -hr * 1.3, py),
        flow: droop ? (px) => Math.PI / 2 - sd * 0.12 : (px, py) => Math.atan2(tip[1] - py - 0.02, tip[0] - px) });
      if (droop || br.ears === 'fold') return;
      // 耳の内側：ふちを残して、やわらかな桃色。根元から白い毛
      const dark = lum(c) < 90, ic = dark ? [150, 104, 116] : mixc([240, 178, 172], c, 0.18), k = ham ? 0.66 : bun ? 0.6 : 0.62;
      const bx = S.cx, by = S.cy + S.ry * (ham ? 0.08 : 0.16), I = poly(S.pts.map((p) => [bx + (p[0] - bx) * k, by + (p[1] - by) * (ham ? k : bun ? 0.82 : 0.74)]));
      x.save(); trace(x, I); x.clip();
      const g = x.createLinearGradient(0, I.y0, 0, I.y1); g.addColorStop(0, rgb(mixc(ic, c, 0.35))); g.addColorStop(0.5, rgb(ic)); g.addColorStop(1, rgb(mixc(ic, [150, 84, 92], 0.4)));
      x.globalAlpha = 1; x.fillStyle = g; x.fillRect(I.x0, I.y0, I.rx * 2, I.ry * 2); x.restore();
      // 内側のふちをなじませる毛
      const r = rng(seed + 50 + sd);
      for (let i = 0; i < 150 * det; i++) { const p = I.pts[(r() * I.pts.length) | 0], a = Math.atan2(by - p[1], bx - p[0]); hair(x, p[0], p[1], a + (r() - 0.5) * 0.8, 0.045 + r() * 0.03, 0.006, (r() - 0.5) * 0.4, lit(c, 0.45 + r() * 0.3), 0.75); }
      if (!ham) for (let i = 0; i < 46 * det; i++) { const px = mix(I.x0 + I.rx * 0.4, I.x1 - I.rx * 0.4, r()), py = I.y1 - r() * I.ry * 0.7; hair(x, px, py, Math.atan2(tip[1] - py, tip[0] - px) + (r() - 0.5) * 0.7, 0.08 + r() * 0.05, 0.0055, (r() - 0.5) * 0.5, lit(mixc(c, [255, 248, 240], 0.6), 0.75), 0.7); }
      x.globalAlpha = 1;
    };
    if (!droop) { ear(-1); ear(1); }
    if (br.mane) { // ライオンラビットのたてがみ
      const M = oval(0, hr * 0.12, hr * 1.22, hr * 1.12, 0);
      paint(x, M, { detail: det, seed: seed + 60, coat: (px, py) => G2.headCoat(clamp(px, -hr * 0.8, hr * 0.8), Math.min(py, hr * 0.3)), len: 0.12, w: 0.009, fringe: 0.13, light: (px, py) => 0.62 - 0.36 * ss(-hr * 0.6, hr * 1.2, py), flow: (px, py) => Math.atan2(py - hr * 0.1, px) + 0.2 * Math.sin(px * 14) });
      drop(x, 0, hr * 0.1, hr * 1.14, hr * 1.06, 0.2);
    }
    const ny0 = hr * 0.12;
    const flow = (px, py) => { const a = Math.atan2(py - ny0, px); return py < -hr * 0.1 && Math.abs(px) < hr * 0.5 ? -Math.PI / 2 + px / hr * 1.2 : a + (py > 0 ? 0.25 * Math.sign(px || 1) : 0); };
    const light = (px, py, nx, ny, d) => 0.72 - 0.3 * ss(-hr * 0.4, hr * 1.0, py) - 0.17 * d * d * (nx * 0.55 + ny * 0.7) - 0.1 * ss(0.8, 1, d);
    if (droop) drop(x, 0, 0, hr, hr, 0);
    paint(x, G2.head, { detail: det, seed: seed + 61, coat: G2.headCoat, light, len: 0.046 + fl * 0.016, w, den: 8600, curly: br.curly, cell: 0.013, fringe: 0.035 + fl * 0.04, flow });
    // 犬の口もと：少し前に出た、まるみ
    if (dog) {
      const m = G2.mS, S = oval(0, m.cy, m.rx, m.ry, 0);
      drop(x, 0, m.cy + m.ry * 0.25, m.rx * 1.25, m.ry * 1.25, 0.13);
      paint(x, S, { detail: det, seed: seed + 62, coat: G2.headCoat, light: (px, py, nx, ny, d) => light(px, py, 0, 0, 0) + 0.12 - 0.2 * d * ny * ss(0.2, 1, d), len: 0.034, w: 0.006, den: 8000, cell: 0.013, curly: br.curly, fringe: 0.026, flow: (px, py) => Math.atan2(py - m.cy + m.ry * 0.5, px * 1.4) });
    } else { // 猫・うさぎ・ハムスター：ひげのつけ根の、小さなふくらみ
      const fy = hr * 0.36; x.save(); x.globalCompositeOperation = 'source-atop';
      for (const sd of [-1, 1]) { const c = lit(G2.headCoat(sd * hr * 0.14, fy), 1), g = x.createRadialGradient(sd * hr * 0.16, fy - hr * 0.02, 0, sd * hr * 0.16, fy, hr * 0.26); g.addColorStop(0, rgba(c, 0.6)); g.addColorStop(1, rgba(c, 0)); x.fillStyle = g; x.beginPath(); x.arc(sd * hr * 0.16, fy, hr * 0.26, 0, TAU); x.fill(); }
      x.restore();
    }
    // 目のまわり
    const E = eyeGeom(Sx, G2);
    x.save(); x.globalCompositeOperation = 'source-atop';
    for (const sd of [-1, 1]) {
      const ex = sd * E.dx, c0 = G2.headCoat(ex, E.y), sh = lit(c0, -0.1);
      const g = x.createRadialGradient(ex, E.y, E.r * 0.7, ex, E.y, E.r * 1.7); g.addColorStop(0, rgba(sh, lum(c0) > 200 ? 0.26 : 0.5)); g.addColorStop(1, rgba(sh, 0)); x.fillStyle = g; x.beginPath(); x.arc(ex, E.y, E.r * 1.7, 0, TAU); x.fill();
      if (Sx.pat === 'ring') { const q = x.createRadialGradient(ex, E.y, E.r * 0.9, ex, E.y, E.r * 1.55); q.addColorStop(0, rgba(G2.pc, 1)); q.addColorStop(0.55, rgba(G2.pc, 0.92)); q.addColorStop(1, rgba(G2.pc, 0)); x.fillStyle = q; x.beginPath(); x.arc(ex, E.y, E.r * 1.55, 0, TAU); x.fill(); }
    }
    x.restore();
    if (droop) {
      for (const sd of [-1, 1]) { drop(x, sd * hr * 0.82, hr * 0.1, hr * 0.42, hr * 0.8, 0.26); ear(sd); }
      // 耳のつけ根を、頭の毛でなじませる
      const r = rng(seed + 70);
      for (let i = 0; i < 260 * det; i++) { const sd = r() < 0.5 ? -1 : 1, px = sd * hr * (0.4 + r() * 0.34), py = -hr * (0.74 - r() * 0.24); hair(x, px, py, sd > 0 ? 0.5 + r() * 0.5 : Math.PI - 0.5 - r() * 0.5, 0.07, w, (r() - 0.5) * (br.curly ? 1.8 : 0.4), lit(G2.headCoat(px * 0.9, py), 0.6 + r() * 0.25), 0.85); }
    }
    if (br.curly) { // トイプードルの、頭のてっぺんのふくらみ
      const S = shape([[-0.66, -0.4], [-0.62, -0.86], [-0.3, -1.12], [0.1, -1.14], [0.48, -1.0], [0.7, -0.62], [0.6, -0.36], [0.2, -0.46], [-0.2, -0.46]].map((p) => [p[0] * hr, p[1] * hr]));
      paint(x, S, { detail: det, seed: seed + 80, coat: (px, py) => G2.headCoat(px, py), light: (px, py, nx, ny, d) => 0.7 - 0.2 * d * (nx * 0.4 + ny * 0.7), len: 0.06, w, curly: 1, fringe: 0.06, flow: (px, py) => Math.atan2(py + hr * 0.5, px) });
    }
    x.globalAlpha = 1;
  }

  function eyeGeom(Sx, G2) {
    const { br } = Sx, { hr, ham, bun, cat } = G2;
    const r = hr * (bun ? 0.175 : ham ? 0.165 : cat ? 0.205 : 0.175) * (br.bigeye ? 1.16 : 1) * (br.round ? 1.05 : 1);
    return { dx: hr * (bun ? 0.46 : ham ? 0.46 : cat ? 0.42 : 0.38), y: -hr * (bun ? 0.06 : ham ? 0.08 : 0.06), r };
  }

  const cache = [];
  function layers(o, ps, det) {
    const Sx = spec(o), q = Math.pow(2, Math.round(Math.log2(Math.max(8, Math.min(520, ps * 1.08))) * 4) / 4), dq = det > 0.7 ? 1 : 0.75;
    const key = Sx.key + '|' + q.toFixed(1) + '|' + dq;
    for (const c of cache) if (c.key === key) return c;
    const Gm = geometry(o, Sx), seed = (o.sp.length * 131 + Sx.br.id.length * 17 + 5) | 0;
    const mk = (box, fn) => {
      const c = mkCanvas(Math.max(2, Math.ceil((box[2] - box[0]) * q)), Math.max(2, Math.ceil((box[3] - box[1]) * q))); if (!c) return null;
      const x = c.getContext('2d'); x.setTransform(q, 0, 0, q, -box[0] * q, -box[1] * q); x.lineJoin = 'round'; x.lineCap = 'round';
      fn(x); return c;
    };
    const L = { key, Sx, Gm, q, body: mk(BODY_BOX, (x) => paintBody(x, Sx, Gm, dq, seed)), head: mk(HEAD_BOX, (x) => paintHead(x, Sx, Gm, dq, seed)), one: mk([-1.45, -1.6, 2.15, 0.85], () => {}) };
    cache.unshift(L); if (cache.length > 3) cache.pop();
    return L;
  }

  // =====================================================================
  // 毎回描くもの：目・鼻・口・ほっぺ・ひげ
  // =====================================================================
  function eye(x, ex, ey, er, open, happy, iris, ink, sd) {
    if (open < 0.08) {
      // 眠っている目：細い、下向きの弧と、短いまつげ
      x.globalAlpha = FA; x.fillStyle = rgba(ink, 0.82);
      const w = er * 1.05, a0 = ex - w, a1 = ex + w;
      x.beginPath(); x.moveTo(a0, ey);
      x.quadraticCurveTo(ex, ey + er * 0.62, a1, ey - er * 0.05);
      x.quadraticCurveTo(ex, ey + er * 0.44, a0, ey); x.fill();
      for (let i = 0; i < 3; i++) { const u = 0.62 + i * 0.16, px = mix(a0, a1, u), py = ey + er * 0.42 * Math.sin(u * Math.PI) - er * 0.02; hair(x, px + sd * er * 0.06, py + er * 0.12, Math.PI / 2 - sd * (0.5 + i * 0.25), er * 0.3, er * 0.035, 0.1, ink, 0.6); }
      return;
    }
    const h = er * 1.02 * open, hb = h * (1 - 1.55 * happy);
    const k = 1.33;
    const shape = () => {
      x.beginPath(); x.moveTo(ex - er, ey);
      x.bezierCurveTo(ex - er, ey - k * h, ex + er, ey - k * h, ex + er, ey);
      x.bezierCurveTo(ex + er, ey + k * hb, ex - er, ey + k * hb, ex - er, ey);
      x.closePath();
    };
    // 目そのもの（ひとみ・虹彩・ふちの深い色）
    const cy = ey - h * 0.1;
    let g = x.createRadialGradient(ex, cy, 0, ex, cy, er * 1.05);
    g.addColorStop(0, 'rgb(10,7,12)'); g.addColorStop(0.42, 'rgb(14,9,15)');
    g.addColorStop(0.56, rgb(mixc(iris, [12, 8, 14], 0.35))); g.addColorStop(0.8, rgb(iris)); g.addColorStop(0.94, rgb(mixc(iris, [20, 12, 18], 0.55))); g.addColorStop(1, 'rgb(16,10,16)');
    x.globalAlpha = FA; x.fillStyle = g; shape(); x.fill();
    x.save(); shape(); x.clip();
    // 上まぶたの落とす影
    g = x.createLinearGradient(0, ey - h * 1.1, 0, ey + h * 0.2);
    g.addColorStop(0, 'rgba(6,4,8,0.7)'); g.addColorStop(0.55, 'rgba(6,4,8,0.12)'); g.addColorStop(1, 'rgba(6,4,8,0)');
    x.fillStyle = g; x.fillRect(ex - er * 1.2, ey - h * 1.4, er * 2.4, h * 2.4);
    // うるんだ光：大きなやわらかい光、小さな光、下のふちにうつる、あたたかい光
    const hx = ex - er * 0.3, hy = ey - h * 0.36;
    g = x.createRadialGradient(hx, hy, 0, hx, hy, er * 0.42);
    g.addColorStop(0, 'rgba(255,255,255,0.98)'); g.addColorStop(0.55, 'rgba(255,255,255,0.9)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.beginPath(); x.ellipse(hx, hy, er * 0.42, er * 0.36, -0.3, 0, TAU); x.fill();
    x.fillStyle = 'rgba(255,255,255,0.9)'; x.beginPath(); x.arc(ex + er * 0.34, ey + h * 0.12, er * 0.1, 0, TAU); x.fill();
    g = x.createRadialGradient(ex + er * 0.1, ey + h * 0.95, er * 0.1, ex + er * 0.1, ey + h * 0.95, er * 0.95);
    g.addColorStop(0, 'rgba(255,214,176,0.5)'); g.addColorStop(1, 'rgba(255,214,176,0)');
    x.fillStyle = g; x.fillRect(ex - er * 1.2, ey - h, er * 2.4, h * 2.6);
    x.restore();
    x.globalAlpha = FA;
    // まぶたのふち：細く、外へすっと抜ける線（上）と、ぬれたような光の線（下）
    x.fillStyle = rgba(ink, 0.9);
    const t0 = [ex - er * 1.04, ey + er * 0.02], t1 = [ex + er * 1.12, ey - er * 0.1 - h * 0.05];
    x.beginPath(); x.moveTo(t0[0], t0[1]);
    x.bezierCurveTo(ex - er, ey - k * h - er * 0.09, ex + er, ey - k * h - er * 0.09, t1[0], t1[1]);
    x.bezierCurveTo(ex + er * 0.95, ey - k * h + er * 0.02, ex - er * 0.95, ey - k * h + er * 0.04, t0[0], t0[1]);
    x.fill();
    x.globalAlpha = 0.45 * FA; x.strokeStyle = 'rgba(255,240,232,1)'; x.lineWidth = er * 0.06;
    x.beginPath(); x.moveTo(ex - er * 0.8, ey + hb * 0.55); x.bezierCurveTo(ex - er * 0.4, ey + k * hb * 0.95, ex + er * 0.4, ey + k * hb * 0.95, ex + er * 0.85, ey + hb * 0.45); x.stroke();
    x.globalAlpha = FA;
  }

  function face(x, Sx, Gm, o, look, t, A) {
    const { br } = Sx, { hr, ham, bun, cat } = Gm, col = Gm.faceCol;
    const dog = o.sp === 'dog';
    const E = eyeGeom(Sx, Gm);
    // 目：眠っている → 顔を上げて、ぱちっと見る → うれしそうに目を細める。ときどき、まばたき
    let open = ss(0.22, 0.48, look);
    const happy = ss(0.74, 0.96, look) * 0.3;
    const bp = ((t % 5.3) + 5.3) % 5.3;
    if (open > 0.5 && bp < 0.24) open *= 0.12 + 0.88 * Math.abs(bp / 0.12 - 1);
    const iris = br.iris || (cat ? (lum(Gm.col) < 80 ? [206, 168, 66] : lum(Gm.col) > 225 ? [96, 150, 214] : [158, 160, 76]) : bun ? [78, 44, 38] : ham ? [40, 24, 30] : [112, 66, 38]);
    const ink = [46, 26, 34];
    FA = A; x.globalAlpha = A;
    for (const sd of [-1, 1]) eye(x, sd * E.dx, E.y, E.r, open, happy, iris, ink, sd);
    x.globalAlpha = FA;
    // ほっぺ：やわらかな桃色（筆の跡を残さない）
    for (const sd of [-1, 1]) {
      const bx = sd * hr * 0.56, by = hr * 0.26;
      const g = x.createRadialGradient(bx, by, 0, bx, by, hr * 0.2);
      const pa = (lum(col) < 80 ? 0.1 : 0.18) + 0.2 * happy;
      g.addColorStop(0, rgba([255, 140, 150], pa)); g.addColorStop(1, rgba([255, 140, 150], 0));
      x.fillStyle = g; x.beginPath(); x.ellipse(bx, by, hr * 0.22, hr * 0.15, 0, 0, TAU); x.fill();
    }
    x.globalAlpha = FA;
    // 鼻
    const ny = hr * (0.2 + (br.muzzle || 0) * 0.6);
    if (dog) {
      const nw = hr * (0.12 + (br.muzzle || 0) * 0.12), nh = nw * 0.72;
      let g = x.createLinearGradient(0, ny - nh, 0, ny + nh);
      g.addColorStop(0, 'rgb(74,58,62)'); g.addColorStop(0.5, 'rgb(36,26,30)'); g.addColorStop(1, 'rgb(22,16,20)');
      x.fillStyle = g; x.beginPath();
      x.moveTo(-nw, ny - nh * 0.35); x.bezierCurveTo(-nw, ny - nh * 1.05, nw, ny - nh * 1.05, nw, ny - nh * 0.35);
      x.bezierCurveTo(nw, ny + nh * 0.35, nw * 0.25, ny + nh * 0.75, 0, ny + nh * 0.8);
      x.bezierCurveTo(-nw * 0.25, ny + nh * 0.75, -nw, ny + nh * 0.35, -nw, ny - nh * 0.35); x.fill();
      g = x.createRadialGradient(-nw * 0.3, ny - nh * 0.55, 0, -nw * 0.3, ny - nh * 0.55, nw * 0.5);
      g.addColorStop(0, 'rgba(255,255,255,0.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.beginPath(); x.ellipse(-nw * 0.3, ny - nh * 0.55, nw * 0.5, nh * 0.3, -0.2, 0, TAU); x.fill();
    } else {
      const nw = hr * (ham ? 0.065 : 0.085), nh = nw * 0.8;
      const pc = lum(col) < 80 ? [170, 110, 126] : [236, 140, 152];
      let g = x.createLinearGradient(0, ny - nh, 0, ny + nh);
      g.addColorStop(0, rgb(mixc(pc, [255, 220, 226], 0.4))); g.addColorStop(1, rgb(mixc(pc, [150, 60, 84], 0.25)));
      x.fillStyle = g; x.beginPath();
      x.moveTo(-nw, ny - nh * 0.6); x.quadraticCurveTo(0, ny - nh * 1.0, nw, ny - nh * 0.6);
      x.quadraticCurveTo(nw * 0.6, ny + nh * 0.5, 0, ny + nh * 0.75); x.quadraticCurveTo(-nw * 0.6, ny + nh * 0.5, -nw, ny - nh * 0.6); x.fill();
      x.fillStyle = 'rgba(255,255,255,0.55)'; x.beginPath(); x.ellipse(-nw * 0.25, ny - nh * 0.45, nw * 0.3, nh * 0.18, -0.2, 0, TAU); x.fill();
    }
    // 口：細く、小さく、ほほえむ線
    const mc = lum(col) < 80 ? [150, 120, 140] : mixc(lit(col, 0), [70, 36, 44], 0.6);
    const m0 = ny + hr * (dog ? 0.09 : 0.06), mw = hr * (bun ? 0.09 : dog ? 0.14 : 0.11), up = hr * (0.03 + 0.05 * happy);
    hair(x, 0, m0 + hr * 0.02, Math.PI / 2, hr * 0.07, hr * 0.012, 0, mc, 0.7);
    x.globalAlpha = FA;
    for (const sd of [-1, 1]) {
      x.fillStyle = rgba(mc, 0.72); x.beginPath();
      const ax = 0, ay = m0 + hr * 0.05, bx = sd * mw, by = ay - up + hr * 0.01;
      x.moveTo(ax, ay); x.quadraticCurveTo(sd * mw * 0.5, ay + hr * 0.06, bx, by);
      x.quadraticCurveTo(sd * mw * 0.5, ay + hr * 0.04, ax, ay - hr * 0.012); x.fill();
    }
    // ひげ（ごく細く、光をうけて）
    if (cat || ham || bun || br.id === 'chihuahua') {
      const wc = lum(col) < 80 ? [236, 228, 240] : [255, 250, 244];
      for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) {
        const ang = sd > 0 ? -0.18 + i * 0.16 : Math.PI + 0.18 - i * 0.16, L2 = hr * (0.55 + i * 0.05);
        hair(x, sd * hr * 0.22 + Math.cos(ang) * L2 * 0.5, ny + hr * 0.06 + Math.sin(ang) * L2 * 0.5, ang, L2, hr * 0.006, sd * 0.06, wc, 0.42);
      }
    }
    FA = 1; x.globalAlpha = 1;
  }

  // ---- 1匹を描く ----
  // 横になって、こちらを向いている姿。look が上がると、顔を上げてこちらを見て、うれしそうに目を細める
  const ONE = [-1.45, -1.6, 2.15, 0.85];
  function draw(out, cx, cy, s, t, o) {
    const Sx = spec(o), A = o.alpha == null ? 1 : clamp(o.alpha, 0, 1), look = clamp(o.look == null ? 1 : o.look, 0, 1);
    if (A <= 0.004 && !o.warm) return;
    const sc = s * (Sx.br.small ? 0.88 : 1), m = out.getTransform ? out.getTransform() : null;
    const L = layers(o, sc * (m ? Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)) : 1), o.detail == null ? 1 : o.detail);
    if (o.warm || A <= 0.004) return; // 絵を用意するだけ
    if (!L.body || !L.head || !L.one) return;
    const Gm = L.Gm, hr = Gm.hr, ham = Gm.ham, q = L.q, breathe = Math.sin(t * 1.25);
    // まず一匹を、一枚の絵にまとめる（ここでは濃さを変えない）
    const x = L.one.getContext('2d');
    x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, L.one.width, L.one.height);
    x.setTransform(q, 0, 0, q, -ONE[0] * q, -ONE[1] * q);
    if ('imageSmoothingQuality' in x) x.imageSmoothingQuality = 'high';
    const by = 1 + 0.018 * breathe, bot = 0.52;
    x.drawImage(L.body, BODY_BOX[0], bot - (bot - BODY_BOX[1]) * by, BODY_BOX[2] - BODY_BOX[0], (BODY_BOX[3] - BODY_BOX[1]) * by);
    const hx = ham ? -0.34 : -0.4, hy = (ham ? 0.06 : 0.04) - look * (ham ? 0.2 : 0.32) - 0.012 * breathe;
    const tilt = (1 - look) * 0.3 + Math.sin(t * 0.55) * 0.07 * ss(0.5, 1, look);
    x.save(); x.translate(hx, hy); x.rotate(tilt);
    drop(x, hr * 0.12, hr * 0.5, hr * 1.35, hr * 0.95, 0.42);
    x.drawImage(L.head, HEAD_BOX[0], HEAD_BOX[1], HEAD_BOX[2] - HEAD_BOX[0], HEAD_BOX[3] - HEAD_BOX[1]);
    face(x, L.Sx, Gm, o, look, t, 1);
    x.restore();
    if (o.tint) { // 部屋の光の色を、毛にも少しだけうつす
      x.save(); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = 1;
      const w = x.createLinearGradient(-0.9, -0.9, 0.9, 0.6); w.addColorStop(0, rgba(o.tint, 0.1)); w.addColorStop(1, rgba(mixc(o.tint, [120, 60, 60], 0.55), 0.2));
      x.fillStyle = w; x.fillRect(ONE[0], ONE[1], ONE[2] - ONE[0], ONE[3] - ONE[1]); x.restore();
    }
    // 床の影と、まとめた一枚を置く
    out.save(); out.translate(cx, cy); out.scale(sc, sc);
    const g = out.createRadialGradient(0.2, 0, 0, 0.2, 0, 1.5);
    g.addColorStop(0, rgba([48, 24, 48], 0.5 * A)); g.addColorStop(0.6, rgba([70, 34, 50], 0.24 * A)); g.addColorStop(1, rgba([90, 44, 56], 0));
    out.save(); out.translate(0, 0.5); out.scale(1, 0.13); out.fillStyle = g; out.beginPath(); out.arc(0.2, 0, 1.5, 0, TAU); out.fill(); out.restore();
    if ('imageSmoothingQuality' in out) out.imageSmoothingQuality = 'high';
    out.globalAlpha = A;
    out.drawImage(L.one, ONE[0], ONE[1], L.one.width / q, L.one.height / q);
    out.restore(); out.globalAlpha = 1;
  }

  G.YS_PETS = { LIST, COLS, PATC, draw, setMaker: (f) => { MK = f; cache.length = 0; } };
})();
