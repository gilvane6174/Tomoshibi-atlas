// 君の音：最初に選ぶ「君」（犬・猫・うさぎ・ハムスター、種類と毛の色）と、その絵。
// 細く細かい毛の筆を、何本も重ねて描く（太い線・黒い輪郭は使わない）。
//   やわらかな下塗り → 光の当たり方 → 毛の流れにそった細い筆（中くらい・細い・光の筆の三層）→ ふちの柔らかな毛 → 光のふち。
//   色は、影の側に澄んだ青やばら色、光の側にクリーム色を、明るさをそろえて置く（にごらせない）。
//   目は大きく、うるんだ光を二つ三つ。鼻と口は小さく、上品に。
// 体と顔の毛並みは、一度描いたものを取っておき（重くしない）、目・鼻・口・呼吸・首のかしげ・まばたきだけを毎回描く。
// 選んだものは、このページを開いているあいだだけ覚えておく（保存しない・送らない）。
// window.YS_PETS = { LIST, draw(ctx, cx, cy, s, t, o), setMaker(fn) }。o = { sp, br, col, look(0〜1 顔を上げてこちらを見る), alpha, detail }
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

  // ---- 種類と色 ----
  // ears：up（立ち耳）big（大きな立ち耳）small（小さな立ち耳）flop（垂れ耳）long（長い垂れ耳）curl（くるくるの垂れ耳）fold（折れ耳）
  //       bunny（長い立ち耳）bshort（短い立ち耳）lop（垂れたうさぎの耳）round（丸い小さな耳）
  // iris：目の色（ひとみのまわり）
  const LIST = {
    dog: { ja: '犬', en: 'Dog', br: [
      { id: 'shiba', ja: '柴犬', en: 'Shiba Inu', ears: 'up', muzzle: 0.22, tail: 'curl', pat: 'urajiro', def: 0 },
      { id: 'poodle', ja: 'トイプードル', en: 'Toy Poodle', ears: 'curl', muzzle: 0.18, fluff: 1, tail: 'pom', def: 4 },
      { id: 'chihuahua', ja: 'チワワ', en: 'Chihuahua', ears: 'big', muzzle: 0.1, small: 1, bigeye: 1, def: 3 },
      { id: 'golden', ja: 'ゴールデン・レトリーバー', en: 'Golden Retriever', ears: 'flop', muzzle: 0.26, fluff: 0.5, def: 5 },
      { id: 'dachs', ja: 'ミニチュア・ダックスフンド', en: 'Miniature Dachshund', ears: 'long', muzzle: 0.26, long: 1, def: 6 },
      { id: 'pome', ja: 'ポメラニアン', en: 'Pomeranian', ears: 'small', muzzle: 0.08, fluff: 1.2, small: 1, def: 4 },
    ], cols: [
      { ja: '赤茶', en: 'Red', c: [204, 122, 64] }, { ja: '黒', en: 'Black', c: [50, 44, 50], tan: 1 }, { ja: '白', en: 'White', c: [246, 242, 234] },
      { ja: 'クリーム', en: 'Cream', c: [240, 214, 172] }, { ja: 'アプリコット', en: 'Apricot', c: [232, 168, 108] }, { ja: 'ゴールド', en: 'Gold', c: [222, 170, 90] },
      { ja: 'チョコ', en: 'Chocolate', c: [118, 74, 52] },
    ] },
    cat: { ja: '猫', en: 'Cat', br: [
      { id: 'mix', ja: 'ミックス（日本猫）', en: 'Mixed (Japanese cat)', ears: 'up', def: 0 },
      { id: 'scottish', ja: 'スコティッシュフォールド', en: 'Scottish Fold', ears: 'fold', round: 1, def: 3 },
      { id: 'amesho', ja: 'アメリカンショートヘア', en: 'American Shorthair', ears: 'up', def: 6 },
      { id: 'munchkin', ja: 'マンチカン', en: 'Munchkin', ears: 'up', short: 1, def: 1 },
      { id: 'persian', ja: 'ペルシャ', en: 'Persian', ears: 'small', fluff: 1.2, round: 1, def: 4 },
      { id: 'russian', ja: 'ロシアンブルー', en: 'Russian Blue', ears: 'big', iris: [96, 168, 92], def: 5 },
    ], cols: [
      { ja: '茶トラ', en: 'Orange tabby', c: [232, 156, 86], tabby: 1 }, { ja: 'キジトラ', en: 'Brown tabby', c: [172, 132, 92], tabby: 1 }, { ja: '黒', en: 'Black', c: [44, 40, 48] },
      { ja: '白', en: 'White', c: [248, 244, 238], iris: [96, 150, 214] }, { ja: '三毛', en: 'Calico', c: [248, 242, 232], calico: 1 }, { ja: 'グレー', en: 'Grey', c: [154, 162, 176] },
      { ja: 'サバトラ', en: 'Silver tabby', c: [186, 186, 190], tabby: 1 },
    ] },
    rabbit: { ja: 'うさぎ', en: 'Rabbit', br: [
      { id: 'nd', ja: 'ネザーランドドワーフ', en: 'Netherland Dwarf', ears: 'bshort', round: 1, def: 2 },
      { id: 'hl', ja: 'ホーランドロップ', en: 'Holland Lop', ears: 'lop', round: 1, def: 4 },
      { id: 'lion', ja: 'ライオンラビット', en: 'Lionhead', ears: 'bshort', mane: 1, def: 0 },
      { id: 'rex', ja: 'ミニレッキス', en: 'Mini Rex', ears: 'bunny', def: 3 },
      { id: 'hotot', ja: 'ドワーフホト', en: 'Dwarf Hotot', ears: 'bshort', eyering: 1, def: 0 },
    ], cols: [
      { ja: '白', en: 'White', c: [248, 246, 240] }, { ja: '黒', en: 'Black', c: [50, 46, 52] }, { ja: '茶', en: 'Brown', c: [178, 126, 84] },
      { ja: 'グレー', en: 'Grey', c: [158, 156, 162] }, { ja: '白黒', en: 'Black and white', c: [248, 246, 240], patch: [50, 46, 52] }, { ja: 'オレンジ', en: 'Orange', c: [230, 158, 96] },
    ] },
    hamster: { ja: 'ハムスター', en: 'Hamster', br: [
      { id: 'golden', ja: 'ゴールデンハムスター', en: 'Golden hamster', ears: 'round', def: 0 },
      { id: 'jangarian', ja: 'ジャンガリアン', en: 'Djungarian', ears: 'round', stripe: 1, def: 3 },
      { id: 'robo', ja: 'ロボロフスキー', en: 'Roborovski', ears: 'round', small: 1, brow: 1, def: 4 },
      { id: 'kinkuma', ja: 'キンクマ', en: 'Kinkuma (long-haired golden)', ears: 'round', fluff: 1, def: 4 },
    ], cols: [
      { ja: 'ゴールデン', en: 'Golden', c: [230, 164, 96], belly: 1 }, { ja: 'パールホワイト', en: 'Pearl white', c: [248, 244, 236] }, { ja: 'ブルーサファイア', en: 'Blue sapphire', c: [166, 176, 194], belly: 1 },
      { ja: 'ノーマル', en: 'Normal (grey-brown)', c: [156, 134, 114], belly: 1 }, { ja: 'クリーム', en: 'Cream', c: [242, 216, 176], belly: 1 },
    ] },
  };

  // ---- 取っておく絵のための、まっさらな画布 ----
  let MK = null;
  function mkCanvas(w, h) {
    if (MK) return MK(w, h);
    if (typeof document === 'undefined') return null;
    const c = document.createElement('canvas'); c.width = w; c.height = h; return c;
  }

  // =====================================================================
  // 形（楕円か多角形）
  // =====================================================================
  function ell(cx, cy, rx, ry, rot) { return { e: 1, cx, cy, rx, ry, rot: rot || 0 }; }
  function polyS(pts) {
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const p of pts) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
    return { e: 0, pts, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, rx: (x1 - x0) / 2, ry: (y1 - y0) / 2, rot: 0 };
  }
  // 先のとがった耳：根元の二点と先端を、ふくらんだ曲線でつなぐ
  function earPoly(b1, tip, b2, bulge, bend) {
    const pts = [], N = 10;
    const q = (a, b, c, t) => [mix(mix(a[0], c[0], t), mix(c[0], b[0], t), t), mix(mix(a[1], c[1], t), mix(c[1], b[1], t), t)];
    const side = (a, b, k) => { const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = b[0] - a[0], dy = b[1] - a[1]; return [mx - dy * k, my + dx * k]; };
    const c1 = side(b1, tip, -bulge + (bend || 0)), c2 = side(tip, b2, -bulge - (bend || 0));
    for (let i = 0; i <= N; i++) pts.push(q(b1, tip, c1, i / N));
    for (let i = 1; i <= N; i++) pts.push(q(tip, b2, c2, i / N));
    // 根元はまるく
    pts.push([(b1[0] + b2[0]) / 2, (b1[1] + b2[1]) / 2 + Math.hypot(b2[0] - b1[0], b2[1] - b1[1]) * 0.18]);
    const S = polyS(pts); S.tip = tip; S.base = [(b1[0] + b2[0]) / 2, (b1[1] + b2[1]) / 2]; return S;
  }
  function local(S, x, y) {
    const c = Math.cos(-S.rot), s = Math.sin(-S.rot), dx = x - S.cx, dy = y - S.cy;
    return [(dx * c - dy * s) / S.rx, (dx * s + dy * c) / S.ry];
  }
  function inside(S, x, y) {
    if (S.e) { const l = local(S, x, y); return l[0] * l[0] + l[1] * l[1] <= 1; }
    let ins = false; const P = S.pts;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
      if (((P[i][1] > y) !== (P[j][1] > y)) && x < ((P[j][0] - P[i][0]) * (y - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) ins = !ins;
    }
    return ins;
  }
  function path(x, S, k) {
    k = k || 1;
    x.beginPath();
    if (S.e) x.ellipse(S.cx, S.cy, S.rx * k, S.ry * k, S.rot, 0, TAU);
    else { S.pts.forEach((p, i) => { const px = S.cx + (p[0] - S.cx) * k, py = S.cy + (p[1] - S.cy) * k; if (i) x.lineTo(px, py); else x.moveTo(px, py); }); x.closePath(); }
  }
  // 外向きの向きと、真ん中からの深さ（0 まんなか 〜 1 ふち）
  function normalAt(S, x, y) {
    const l = local(S, x, y), d = Math.hypot(l[0], l[1]) || 1e-6;
    const c = Math.cos(S.rot), s = Math.sin(S.rot);
    let nx = l[0] / S.rx, ny = l[1] / S.ry; const k = Math.hypot(nx, ny) || 1; nx /= k; ny /= k;
    return [nx * c - ny * s, nx * s + ny * c, Math.min(1, d)];
  }
  // 形の集まり（いくつかの形を合わせた体）：いちばん内側にある形で、向きと深さを決める
  function partAt(parts, x, y) {
    let best = null, bd = 9;
    for (const S of parts) {
      if (!inside(S, x, y)) continue;
      const l = local(S, x, y), d = S.e ? Math.hypot(l[0], l[1]) : Math.min(0.98, Math.hypot(l[0], l[1]) * 0.85);
      if (d < bd) { bd = d; best = S; }
    }
    return best;
  }

  // =====================================================================
  // 色（澄んだ色のまま、明るさで塗り分ける）
  // =====================================================================
  const LITE = [255, 244, 224];
  function palette(base) {
    const L = lum(base), h = toHsl(base);
    let shade, lit, sheen;
    if (L > 210) { // 白・クリーム：影は澄んだ青むらさき、光はあたたかなクリーム
      shade = fromHsl(0.66, 0.42, 0.72); lit = [255, 250, 240]; sheen = [255, 236, 206];
    } else if (L < 80) { // 黒：影は深い藍、光は青みのつや
      shade = fromHsl(0.7, 0.36, 0.08); lit = fromHsl(0.64, 0.22, 0.5); sheen = fromHsl(0.6, 0.35, 0.62);
    } else { // 茶・橙・灰：影は色相を赤むらさきの側へ少しずらして暗く、光はクリームへ
      const lowSat = h[1] < 0.16;
      shade = lowSat ? fromHsl(0.64, 0.28, h[2] * 0.52) : fromHsl(h[0] - 0.045, Math.min(1, h[1] * 1.08 + 0.08), h[2] * 0.5);
      lit = mixc(base, LITE, 0.62); sheen = lowSat ? [236, 240, 250] : [255, 232, 190];
    }
    return { base, shade, lit, sheen, dark: L < 80, light: L > 210 };
  }
  // 色のアクセント（明るさはそろえたまま、色味だけ借りる）。影：青・すみれ、なかほど：ばら色・橙、光：金・水色
  const ACC = { lo: [[0.6, 0.62], [0.72, 0.45]], mid: [[0.98, 0.6], [0.06, 0.7]], hi: [[0.12, 0.75], [0.53, 0.45]] };
  function hairColor(P, lam, r1, r2, acc) {
    let c = lam < 0.5 ? mixc(P.shade, P.base, ss(0, 1, lam / 0.5)) : mixc(P.base, P.lit, ss(0, 1, (lam - 0.5) / 0.5));
    const hs = toHsl(c);
    if (r1 < acc && !P.dark) {
      const g = lam < 0.38 ? ACC.lo : lam < 0.7 ? ACC.mid : ACC.hi, a = g[r2 < 0.5 ? 0 : 1];
      return fromHsl(a[0], Math.min(a[1], 0.25 + hs[1] * 0.6 + 0.2), clamp(hs[2] + (lam < 0.38 ? 0.04 : 0), 0.06, 0.96));
    }
    if (r1 < acc && P.dark) return fromHsl(r2 < 0.5 ? 0.62 : 0.76, 0.3, clamp(hs[2] + 0.05, 0.05, 0.5));
    return fromHsl(hs[0] + (r2 - 0.5) * 0.03, hs[1], clamp(hs[2] + (r2 - 0.5) * 0.05, 0, 1));
  }
  // 光の向き（左上の手前から）
  const LX = -0.5, LY = -0.62, LZ = 0.6;
  function lambert(nx, ny, d, y, yBot) {
    const nz = Math.sqrt(Math.max(0, 1 - d * d)), k = d;
    const vx = nx * k, vy = ny * k;
    let l = vx * LX + vy * LY + nz * LZ;
    l = 0.18 + 0.82 * clamp(l, 0, 1);
    if (yBot != null) l *= 1 - 0.28 * ss(yBot - 0.35, yBot, y); // 床に近いところは少し暗く
    return clamp(l, 0, 1);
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

  // 形の集まりを、下塗りと毛の筆で塗る
  // o: { coat(x,y)→色, flow(x,y,S)→向き, n(毛の数), len, w, seed, fluff(ふちの毛 0〜), yBot, acc, rim }
  function paintFur(x, parts, o) {
    const r = rng(o.seed), det = o.detail == null ? 1 : o.detail;
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const S of parts) { const R = Math.max(S.rx, S.ry); x0 = Math.min(x0, S.cx - R); x1 = Math.max(x1, S.cx + R); y0 = Math.min(y0, S.cy - R); y1 = Math.max(y1, S.cy + R); }
    const yBot = o.yBot == null ? y1 : o.yBot;
    // 1) 下塗り：ふちをやわらかく（大きさを少しずつ変えて、薄く重ねる）
    for (const S of parts) {
      const c0 = o.coat(S.cx, S.cy);
      for (const [k, a] of [[1.0, 0.35], [0.96, 0.5], [0.9, 1]]) { x.globalAlpha = a; x.fillStyle = rgb(c0); path(x, S, k); x.fill(); }
    }
    // 模様の下塗り（ぶち・お腹の色・しま）：小さなやわらかい点を、毛の色で敷きつめる
    const sp0 = o.dab || 0.045;
    for (let gy = y0; gy <= y1; gy += sp0) for (let gx = x0 + ((Math.round(gy / sp0) & 1) ? sp0 / 2 : 0); gx <= x1; gx += sp0) {
      const S = partAt(parts, gx, gy); if (!S || normalAt(S, gx, gy)[2] > 0.9) continue;
      x.globalAlpha = 1; x.fillStyle = rgb(o.coat(gx, gy)); x.beginPath(); x.arc(gx, gy, sp0 * 0.74, 0, TAU); x.fill(); // 不透明で敷きつめる（重なりが網目に見えないように）
    }
    if (o.under) o.under(x);
    // 2) 光の当たり方（下塗りの上だけに）
    x.save();
    x.beginPath();
    for (const S of parts) { if (S.e) { x.moveTo(S.cx + S.rx, S.cy); x.ellipse(S.cx, S.cy, S.rx * 1.02, S.ry * 1.02, S.rot, 0, TAU); } else { S.pts.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.closePath(); } }
    x.clip();
    x.globalCompositeOperation = 'source-atop';
    const P0 = palette(o.coat((x0 + x1) / 2, (y0 + y1) / 2));
    const cx0 = (x0 + x1) / 2, cy0 = (y0 + y1) / 2, R0 = Math.max(x1 - x0, y1 - y0) * 0.75;
    let g = x.createRadialGradient(cx0 + LX * R0 * 0.55, cy0 + LY * R0 * 0.55, 0, cx0, cy0, R0 * 1.15);
    g.addColorStop(0, rgba(P0.lit, 0.5)); g.addColorStop(0.45, rgba(P0.lit, 0)); g.addColorStop(0.75, rgba(P0.shade, 0.18)); g.addColorStop(1, rgba(P0.shade, 0.55));
    x.globalAlpha = 1; x.fillStyle = g; x.fillRect(x0 - 0.1, y0 - 0.1, x1 - x0 + 0.2, y1 - y0 + 0.2);
    g = x.createLinearGradient(0, yBot - 0.45, 0, yBot);
    g.addColorStop(0, rgba(P0.shade, 0)); g.addColorStop(1, rgba(P0.shade, 0.45));
    x.fillStyle = g; x.fillRect(x0 - 0.1, y0 - 0.1, x1 - x0 + 0.2, y1 - y0 + 0.2);
    x.restore();
    // 3) 毛の筆（中くらい → 細い → 光の筆）
    const passes = [
      { n: 0.38, len: 1.25, w: 1.55, a: [0.4, 0.25], jit: 0.5 },
      { n: 0.82, len: 1.0, w: 0.95, a: [0.62, 0.3], jit: 0.32 },
      { n: 0.3, len: 0.85, w: 0.6, a: [0.55, 0.35], jit: 0.25, hi: 1 },
    ];
    for (const ps of passes) {
      const n = Math.round(o.n * ps.n * det);
      let made = 0, tries = 0;
      while (made < n && tries < n * 8) {
        tries++;
        const px = mix(x0, x1, r()), py = mix(y0, y1, r());
        const k1 = r(), k2 = r(), k3 = r(), k4 = r();
        const S = partAt(parts, px, py); if (!S) continue;
        const nm = normalAt(S, px, py), d = nm[2];
        const lam = lambert(nm[0], nm[1], d, py, yBot);
        if (ps.hi && lam < 0.62) continue;
        made++;
        const P = palette(o.coat(px, py));
        let col = hairColor(P, ps.hi ? Math.min(1, lam + 0.18) : clamp(lam + (k3 - 0.5) * 0.22, 0, 1), k1, k2, o.acc == null ? 0.1 : o.acc);
        if (ps.hi) col = mixc(col, P.sheen, 0.35);
        const ang = o.flow(px, py, S, nm) + (k4 - 0.5) * ps.jit;
        const len = o.len * ps.len * (0.65 + k2 * 0.7);
        hair(x, px, py, ang, len, o.w * ps.w * (0.6 + k3 * 0.6), (k1 - 0.5) * 0.25, col, ps.a[0] + k4 * ps.a[1]);
      }
    }
    // 4) ふちの柔らかな毛（外へ少しだけはみ出す）と、光のふち
    const fl = o.fluff == null ? 0.5 : o.fluff;
    for (const S of parts) {
      const per = S.e ? Math.PI * (S.rx + S.ry) : Math.PI * (S.rx + S.ry) * 1.1;
      const n = Math.round(per * 120 * det * (0.6 + fl * 0.6));
      for (let i = 0; i < n; i++) {
        const th = r() * TAU, k2 = r(), k3 = r(), k4 = r();
        let px, py;
        if (S.e) { const c = Math.cos(S.rot), s = Math.sin(S.rot), ex = Math.cos(th) * S.rx * 0.99, ey = Math.sin(th) * S.ry * 0.99; px = S.cx + ex * c - ey * s; py = S.cy + ex * s + ey * c; }
        else { const P2 = S.pts, j = (r() * P2.length) | 0, q = P2[j], q2 = P2[(j + 1) % P2.length], tt = r(); px = mix(q[0], q2[0], tt); py = mix(q[1], q2[1], tt); }
        // ほかの形の内側に隠れるふちは描かない
        let hid = false; for (const T of parts) if (T !== S && inside(T, px, py)) { hid = true; break; }
        if (hid) continue;
        const nm = normalAt(S, px, py);
        if (o.noFringe && o.noFringe(px, py, nm)) continue;
        const lam = lambert(nm[0], nm[1], 0.96, py, yBot);
        const P = palette(o.coat(px, py));
        const col = hairColor(P, lam, k3, k2, (o.acc == null ? 0.1 : o.acc) * 0.6);
        const out = Math.atan2(nm[1], nm[0]), fa = o.flow(px, py, S, nm);
        let dA = fa - out; while (dA > Math.PI) dA -= TAU; while (dA < -Math.PI) dA += TAU;
        const ang = out + dA * 0.7 + (k4 - 0.5) * 0.35;
        const len = o.len * (0.45 + fl * 0.4) * (0.55 + k2 * 0.7);
        hair(x, px + Math.cos(ang) * len * 0.12, py + Math.sin(ang) * len * 0.12, ang, len, o.w * (0.45 + k3 * 0.4), (k4 - 0.5) * 0.7, col, 0.34 + k4 * 0.36);
        // 光の側のふち：細いクリーム色の毛
        if (lam > 0.62 && k3 < 0.55) hair(x, px + Math.cos(ang) * len * 0.12, py + Math.sin(ang) * len * 0.12, ang + (k2 - 0.5) * 0.2, len * 0.8, o.w * 0.38, 0.1, mixc(P.sheen, [255, 252, 244], 0.5), 0.38 + k4 * 0.3);
      }
    }
    x.globalAlpha = 1;
  }

  // =====================================================================
  // 1匹ぶんの絵（体の層・顔の層）を作って、取っておく
  // =====================================================================
  function spec(o) {
    const sp = LIST[o.sp] || LIST.dog, br = sp.br.find((b) => b.id === o.br) || sp.br[0], cc = sp.cols[o.col == null ? br.def : o.col] || sp.cols[0];
    return { sp, br, cc, key: o.sp + '|' + br.id + '|' + (o.col == null ? br.def : o.col) };
  }
  // しま模様の色：同じ色味のまま、少しだけ深く（灰色やにごった茶色にしない）
  function stripeCol(c) { const h = toHsl(c); return fromHsl(h[0] - 0.015, Math.min(0.8, h[1] * 1.2 + 0.08), h[2] * 0.66); }
  const BODY_BOX = [-1.15, -0.95, 1.85, 0.72]; // x0, y0, x1, y1（体の座標）
  const HEAD_BOX = [-0.9, -1.32, 0.9, 0.85];

  function geometry(o, Sx) {
    const { br, cc } = Sx, ham = o.sp === 'hamster', bun = o.sp === 'rabbit', cat = o.sp === 'cat';
    const fluff = br.fluff || 0;
    const col = cc.c, white = [252, 249, 242], cream = [252, 242, 224];
    const hr = (ham ? 0.44 : bun ? 0.41 : cat ? 0.41 : 0.42) * (br.round ? 1.06 : 1) * (1 + fluff * 0.07);
    // 体の形
    let body;
    if (ham) body = [ell(0.12, 0.02, 0.74 + fluff * 0.04, 0.52 + fluff * 0.04, 0), ell(0.55, 0.02, 0.4, 0.46, 0)];
    else if (bun) body = [ell(0.18, 0.08, 0.82, 0.4, 0), ell(0.72, -0.04, 0.46, 0.48, 0), ell(-0.3, 0.14, 0.34, 0.3, 0)];
    else {
      const L = br.long ? 1.22 : 1.0, F = 1 + fluff * 0.06;
      body = [ell(0.22, 0.06, 0.95 * L * F, 0.41 * F, 0), ell(0.22 + 0.68 * L, -0.0, 0.42 * F, 0.44 * F, 0), ell(-0.32, 0.12, 0.36 * F, 0.31 * F, 0)];
    }
    const bodyBot = Math.max(...body.map((S) => S.cy + S.ry));
    function bodyCoat(px, py) {
      let c = col;
      if (cc.tabby) { const k = Math.sin((px - 0.25) * 22 + Math.sin(py * 6 + px * 3) * 1.4); if (k > 0.5) c = mixc(c, stripeCol(c), 0.78 * ss(0.5, 0.85, k)); }
      if (cc.calico) { c = mixc(c, [232, 146, 72], ss(1.08, 0.9, Math.hypot((px - 0.62) / 0.42, (py + 0.12) / 0.32))); c = mixc(c, [52, 46, 50], ss(1.08, 0.88, Math.hypot((px + 0.02) / 0.3, (py + 0.24) / 0.2))); }
      if (cc.patch) c = mixc(c, cc.patch, ss(1.08, 0.88, Math.hypot((px - 0.66) / 0.46, (py + 0.1) / 0.34)));
      if (br.stripe && Math.abs(py - (-0.44 + (px - 0.3) * 0.1 + Math.pow(px - 0.3, 2) * 0.2)) < 0.05) c = [84, 78, 86];
      if (cc.belly || cc.tan || br.pat === 'urajiro') c = mixc(c, cc.tan ? [228, 178, 122] : cream, (cc.tan ? 0.75 : 1) * ss(cc.tan ? 0.24 : 0.14, cc.tan ? 0.4 : 0.34, py + Math.sin(px * 9) * 0.03));
      return c;
    }
    const muzzle = br.muzzle || 0;
    const mS = { cx: 0, cy: hr * 0.4, rx: hr * (0.4 + muzzle), ry: hr * (0.32 + muzzle * 0.55) };
    function headCoat(px, py) {
      let c = col;
      if (cc.tabby && py < -hr * 0.3) c = mixc(c, stripeCol(c), 0.7 * ss(0.62, 0.9, Math.abs(Math.sin(px * 34))) * ss(-hr * 0.3, -hr * 0.6, py));
      if (cc.calico) { c = mixc(c, [232, 146, 72], ss(1.1, 0.85, Math.hypot((px + 0.17) / 0.22, (py + 0.2) / 0.18))); c = mixc(c, [52, 46, 50], ss(1.1, 0.85, Math.hypot((px - 0.2) / 0.16, (py + 0.26) / 0.12))); }
      // 白黒：頭は黒く、まんなかに白い筋（鼻すじ）
      if (cc.patch) c = mixc(cc.patch, c, ss(hr * 0.2, hr * 0.1, Math.abs(px) - Math.max(0, py + hr * 0.1) * 0.35) * ss(-hr * 0.75, -hr * 0.45, py));
      const inM = Math.hypot((px - mS.cx) / mS.rx, (py - mS.cy) / mS.ry);
      const tanM = br.pat === 'urajiro' ? cream : [214, 150, 88];
      if (inM < 1.1 && (muzzle || cc.tan || br.pat === 'urajiro' || ham || cc.belly)) c = mixc(c, cc.tan ? tanM : mixc(white, col, 0.1), ss(1.1, 0.75, inM));
      if ((br.pat === 'urajiro' || cc.tan) && Math.hypot((Math.abs(px) - hr * 0.36) / (hr * 0.11), (py + hr * 0.36) / (hr * 0.08)) < 1) c = cc.tan ? tanM : cream; // 眉のような点
      if (ham && Math.hypot((Math.abs(px) - hr * 0.66) / (hr * 0.36), (py - hr * 0.32) / (hr * 0.3)) < 1) c = mixc(c, cream, 0.55);
      return c;
    }
    return { hr, body, bodyBot, bodyCoat, headCoat, mS, col, cream, white, ham, bun, cat, fluff };
  }

  function earShape(br, hr) {
    const k = hr / 0.42;
    const sc = (S) => S; // 頭の大きさに合わせる（下で k をかける）
    let S;
    switch (br.ears) {
      case 'up': S = earPoly([0.08, -0.22], [0.3, -0.66], [0.4, -0.12], 0.16, 0.05); break;
      case 'big': S = earPoly([0.05, -0.22], [0.42, -0.78], [0.44, -0.04], 0.18, 0.06); break;
      case 'small': S = earPoly([0.13, -0.3], [0.28, -0.54], [0.37, -0.2], 0.2, 0.03); break;
      case 'fold': S = earPoly([0.1, -0.3], [0.34, -0.42], [0.36, -0.22], 0.25, -0.05); break;
      case 'flop': S = ell(0.39, -0.02, 0.15, 0.3, -0.28); break;
      case 'long': S = ell(0.41, 0.1, 0.15, 0.38, -0.16); break;
      case 'curl': S = ell(0.41, 0.04, 0.2, 0.33, -0.2); break;
      case 'bunny': S = ell(0.16, -0.76, 0.11, 0.42, 0.14); break;
      case 'bshort': S = ell(0.15, -0.58, 0.105, 0.27, 0.16); break;
      case 'lop': S = ell(0.43, 0.1, 0.135, 0.42, -0.14); break;
      default: S = ell(0.27, -0.36, 0.14, 0.13, 0);
    }
    sc(S);
    if (k !== 1) {
      if (S.e) { S.cx *= k; S.cy *= k; S.rx *= k; S.ry *= k; }
      else { S.pts = S.pts.map((p) => [p[0] * k, p[1] * k]); S.cx *= k; S.cy *= k; S.rx *= k; S.ry *= k; if (S.tip) { S.tip = [S.tip[0] * k, S.tip[1] * k]; S.base = [S.base[0] * k, S.base[1] * k]; } }
    }
    return S;
  }
  function mirror(S) {
    if (S.e) return ell(-S.cx, S.cy, S.rx, S.ry, -S.rot);
    const M = polyS(S.pts.map((p) => [-p[0], p[1]])); if (S.tip) { M.tip = [-S.tip[0], S.tip[1]]; M.base = [-S.base[0], S.base[1]]; } return M;
  }

  // ---- 体の層 ----
  function paintBody(x, o, Sx, Gm, det, seed) {
    const { br, cc } = Sx, { col, cream, white, ham, bun, cat, fluff } = Gm;
    // しっぽ（体のうしろ）
    if (!ham) {
      if (bun) {
        const tc = (px, py) => mixc(Gm.bodyCoat(px, py), cream, 0.12);
        const B = Gm.body[1];
        paintFur(x, [ell(B.cx + B.rx * 0.86, B.cy + 0.14, 0.15, 0.13, 0)], { coat: tc, n: 160, len: 0.06, w: 0.012, seed: seed + 5, fluff: 1.2, detail: det, flow: (px, py, S, nm) => Math.atan2(nm[1], nm[0]) });
      } else if (br.tail === 'curl') {
        const B = Gm.body[1], cx = B.cx + B.rx * 0.45, cy = B.cy - B.ry * 0.78;
        const ring = []; for (let i = 0; i <= 14; i++) { const a = -0.4 + (i / 14) * 4.2, rr = 0.2 - i * 0.004; ring.push([cx + Math.cos(a) * rr * 1.1, cy + Math.sin(a) * rr * 0.8]); }
        tube(x, ring, (u) => 0.1 * (1 - u * 0.4), (px, py) => mixc(col, cc.tan ? col : cream, 0.08 + 0.3 * ss(0.5, 0.9, (py - cy + 0.2) / 0.4)), seed + 6, det, 0.07);
      } else if (br.tail === 'pom') {
        const B = Gm.body[1];
        paintFur(x, [ell(B.cx + B.rx * 0.9, B.cy - B.ry * 0.5, 0.17, 0.16, 0)], { coat: () => col, n: 200, len: 0.06, w: 0.012, seed: seed + 7, fluff: 1.3, detail: det, flow: (px, py, S, nm) => Math.atan2(nm[1], nm[0]) + 0.6 });
      } else {
        // 長いしっぽ：うしろから、体の前へ回りこむ
        const B = Gm.body[1], ex = B.cx + B.rx * 0.9, ey = B.cy + B.ry * 0.55;
        const pts = []; for (let i = 0; i <= 16; i++) { const u = i / 16; pts.push([mix(ex, -0.05, u) + Math.sin(u * 3) * 0.04, mix(ey, 0.46, u) + Math.sin(u * Math.PI) * 0.1]); }
        const tcoat = (px, py) => { let c = col; if (cc.tabby) c = mixc(c, stripeCol(c), 0.5 * ss(0.4, 0.8, Math.sin(px * 26))); if (cc.tan) c = col; return c; };
        tube(x, pts, (u) => (cat ? 0.075 : 0.085) * (1 - u * 0.35) * (1 + fluff * 0.3), tcoat, seed + 8, det, 0.075);
      }
    }
    // 体
    const under = (cx) => {
      // 模様をやわらかく下塗りしておく
      cx.globalAlpha = 0.85;
      if (cc.calico) { cx.fillStyle = rgb([232, 146, 72]); cx.beginPath(); cx.ellipse(0.62, -0.12, 0.38, 0.28, 0, 0, TAU); cx.fill(); cx.fillStyle = rgb([52, 46, 50]); cx.beginPath(); cx.ellipse(-0.02, -0.24, 0.26, 0.17, 0, 0, TAU); cx.fill(); }
      if (cc.patch) { cx.fillStyle = rgb(cc.patch); cx.beginPath(); cx.ellipse(0.66, -0.1, 0.42, 0.3, 0, 0, TAU); cx.fill(); }
      cx.globalAlpha = 1;
    };
    const flow = (px, py, S) => { const v = clamp((py - S.cy) / S.ry, -1, 1); return 0.12 + v * 0.55 + (px < -0.2 ? 0.5 * clamp((-0.2 - px) / 0.4, 0, 1) : 0); };
    paintFur(x, Gm.body, { coat: Gm.bodyCoat, n: 1500 + fluff * 300, len: 0.085 + fluff * 0.025, w: 0.0105, seed: seed + 11, fluff: 0.45 + fluff * 0.5, detail: det, yBot: Gm.bodyBot, flow, under, acc: 0.085 });
    // 前足（小さく、まるく）
    const shortLeg = br.short ? 0.75 : 1;
    const pawCol = cc.tan || br.pat === 'urajiro' ? white : cc.belly ? cream : col;
    const paws = ham ? [[-0.36, 0.46], [-0.08, 0.5]] : bun ? [[-0.44, 0.42], [-0.16, 0.45]] : [[-0.5, 0.41], [-0.17, 0.44]];
    paws.forEach((p, i) => {
      const S = ell(p[0], p[1], ham ? 0.1 : 0.14, (ham ? 0.07 : 0.085) * shortLeg + 0.02, 0);
      paintFur(x, [S], { coat: () => pawCol, n: 150, len: 0.045, w: 0.009, seed: seed + 20 + i, fluff: 0.3, detail: det, yBot: S.cy + S.ry, flow: () => 0.2 });
      // 指のあいだの、ごく細い影
      const P = palette(pawCol);
      for (let k = 0; k < 2; k++) hair(x, S.cx - S.rx * 0.25 + k * S.rx * 0.42, S.cy + S.ry * 0.25, 1.35, S.ry * 0.9, 0.004, 0.1, P.shade, 0.35);
    });
  }
  // 筒のような形（しっぽ）を、毛の筆で描く
  function tube(x, pts, rad, coat, seed, det, len) {
    const r = rng(seed);
    // 下塗り
    x.lineCap = 'round'; x.lineJoin = 'round';
    for (let i = 1; i < pts.length; i++) {
      const u = i / (pts.length - 1), c = coat(pts[i][0], pts[i][1]);
      x.globalAlpha = 0.9; x.strokeStyle = rgb(c); x.lineWidth = rad(u) * 1.6;
      x.beginPath(); x.moveTo(pts[i - 1][0], pts[i - 1][1]); x.lineTo(pts[i][0], pts[i][1]); x.stroke();
    }
    const N = Math.round(300 * det);
    for (let i = 0; i < N; i++) {
      const u = r(), f = u * (pts.length - 1), j = Math.min(pts.length - 2, f | 0), tt = f - j;
      const p = [mix(pts[j][0], pts[j + 1][0], tt), mix(pts[j][1], pts[j + 1][1], tt)];
      const ta = Math.atan2(pts[j + 1][1] - pts[j][1], pts[j + 1][0] - pts[j][0]);
      const off = (r() * 2 - 1) * rad(u);
      const px = p[0] - Math.sin(ta) * off, py = p[1] + Math.cos(ta) * off;
      const side = off / rad(u);
      const lam = clamp(0.62 - side * 0.35 + (r() - 0.5) * 0.15, 0, 1);
      const P = palette(coat(px, py));
      hair(x, px, py, ta + side * 0.35 + (r() - 0.5) * 0.3, len * (0.6 + r() * 0.8), 0.009 * (0.6 + r() * 0.6), (r() - 0.5) * 0.3, hairColor(P, lam, r(), r(), 0.1), 0.55 + r() * 0.4);
    }
    x.globalAlpha = 1;
  }

  // ---- 顔の層（目・鼻・口は、あとで毎回描く）----
  function paintHead(x, o, Sx, Gm, det, seed) {
    const { br, cc } = Sx, { hr, col, ham, cat, fluff } = Gm;
    const droop = /flop|long|curl|lop/.test(br.ears);
    const earR = earShape(br, hr), earL = mirror(earR);
    const earCol = cc.patch ? cc.patch : col;
    const earFur = (S, sd, s2) => {
      const tip = S.tip, base = S.base;
      const flow = droop ? () => 1.5 + sd * 0.25 : (px, py) => (tip ? Math.atan2(tip[1] - py, tip[0] - px) : -1.6);
      paintFur(x, [S], { coat: () => earCol, n: br.ears === 'bunny' ? 420 : br.ears === 'bshort' ? 280 : droop ? 380 : 200, len: droop ? 0.07 : 0.05, w: 0.0095, seed: s2, fluff: br.ears === 'curl' ? 1.3 : droop ? 0.6 : 0.3, detail: det, flow, acc: 0.08 });
      if (!droop) {
        // 耳の内側：やわらかな桃色と、細い白い毛
        const ic = lum(earCol) < 80 ? [196, 128, 150] : [250, 176, 184];
        x.save(); path(x, S); x.clip();
        const ix = S.e ? S.cx : mix(base[0], tip[0], 0.42), iy = S.e ? S.cy : mix(base[1], tip[1], 0.42);
        const ir = (S.e ? Math.min(S.rx, S.ry) * 1.6 : Math.hypot(tip[0] - base[0], tip[1] - base[1]) * 0.55);
        const g = x.createRadialGradient(ix + sd * 0.015, iy, 0, ix, iy, ir);
        g.addColorStop(0, rgba(ic, 0.85)); g.addColorStop(0.55, rgba(ic, 0.45)); g.addColorStop(1, rgba(ic, 0));
        x.globalAlpha = 1; x.fillStyle = g;
        x.beginPath(); if (S.e) x.ellipse(S.cx - sd * S.rx * 0.12, S.cy + S.ry * 0.08, S.rx * 0.55, S.ry * 0.78, S.rot, 0, TAU); else x.ellipse(ix, iy, ir * 0.5, ir, Math.atan2(tip[1] - base[1], tip[0] - base[0]) + Math.PI / 2, 0, TAU);
        x.fill();
        const r = rng(s2 + 9);
        for (let i = 0; i < Math.round(30 * det); i++) {
          const u = 0.15 + r() * 0.6, px = S.e ? S.cx + (r() - 0.5) * S.rx * 0.8 : mix(base[0], tip[0], u) + (r() - 0.5) * 0.06, py = S.e ? S.cy + (r() - 0.3) * S.ry * 1.2 : mix(base[1], tip[1], u);
          hair(x, px, py, (tip ? Math.atan2(tip[1] - base[1], tip[0] - base[0]) : -1.6) + (r() - 0.5) * 0.5, 0.05 + r() * 0.04, 0.0045, (r() - 0.5) * 0.3, [255, 246, 240], 0.35 + r() * 0.3);
        }
        x.restore();
      }
    };
    if (!droop) { earFur(earL, -1, seed + 40); earFur(earR, 1, seed + 41); }
    // ライオンラビットのたてがみ
    if (br.mane) paintFur(x, [ell(0, 0.04, hr * 1.36, hr * 1.24, 0)], { coat: () => mixc(col, Gm.cream, 0.18), n: 700, len: 0.11, w: 0.01, seed: seed + 60, fluff: 1.4, detail: det, flow: (px, py, S, nm) => Math.atan2(nm[1], nm[0]) + 0.3 * Math.sin(px * 9) });
    // 顔：頭と、ほっぺ（猫・ハムスター・ふわふわの子は少し横に広く）
    const parts = [ell(0, 0, hr * (ham ? 1.12 : 1), hr * (ham ? 0.94 : 0.92), 0)];
    if (cat || ham || fluff) { parts.push(ell(-hr * 0.5, hr * 0.32, hr * 0.5, hr * 0.42, 0.3)); parts.push(ell(hr * 0.5, hr * 0.32, hr * 0.5, hr * 0.42, -0.3)); }
    if (Gm.mS.rx > hr * 0.5) parts.push(ell(0, Gm.mS.cy + hr * 0.02, Gm.mS.rx, Gm.mS.ry, 0)); // 犬の鼻すじ
    const noseY = hr * (0.2 + (br.muzzle || 0) * 0.6);
    const headFlow = (px, py, S, nm) => {
      // 鼻のまわりから外へ、ひたいは上へ
      const a = Math.atan2(py - (noseY - hr * 0.08), px);
      return a + (py < 0 ? 0.25 * Math.sign(px || 1) : 0);
    };
    const under = (cx) => {
      // 鼻すじ・お腹側の明るい色、ぶち
      const mS = Gm.mS;
      if (br.muzzle || cc.tan || br.pat === 'urajiro' || ham || cc.belly) {
        const mc = Gm.headCoat(mS.cx, mS.cy);
        const g = cx.createRadialGradient(mS.cx, mS.cy, 0, mS.cx, mS.cy, mS.rx * 1.1);
        g.addColorStop(0, rgba(mc, 0.95)); g.addColorStop(0.7, rgba(mc, 0.7)); g.addColorStop(1, rgba(mc, 0));
        cx.fillStyle = g; cx.save(); cx.translate(mS.cx, mS.cy); cx.scale(1, mS.ry / mS.rx); cx.beginPath(); cx.arc(0, 0, mS.rx * 1.1, 0, TAU); cx.fill(); cx.restore();
      }
      if (cc.calico) { cx.fillStyle = rgba([232, 146, 72], 0.9); cx.beginPath(); cx.ellipse(-0.17, -0.2, 0.2, 0.16, 0, 0, TAU); cx.fill(); }
    };
    paintFur(x, parts, { coat: Gm.headCoat, n: 1250 + fluff * 200, len: 0.05 + fluff * 0.012, w: 0.0085, seed: seed + 61, fluff: 0.35 + fluff * 0.45, detail: det, flow: headFlow, under, acc: 0.07, yBot: hr * 0.95 });
    // 目のくぼみ（ごくやわらかな影）と、ドワーフホトの目のまわり・ロボの白い眉
    const E = eyeGeom(o, Sx, Gm);
    for (const sd of [-1, 1]) {
      const ex = sd * E.dx, ey = E.y, P = palette(Gm.headCoat(ex, ey));
      let g = x.createRadialGradient(ex, ey + E.r * 0.1, E.r * 0.6, ex, ey, E.r * 2.1);
      g.addColorStop(0, rgba(P.shade, P.dark ? 0.2 : 0.3)); g.addColorStop(1, rgba(P.shade, 0));
      x.globalAlpha = 1; x.fillStyle = g; x.beginPath(); x.arc(ex, ey, E.r * 2.1, 0, TAU); x.fill();
      if (br.eyering) {
        g = x.createRadialGradient(ex, ey, E.r * 0.95, ex, ey, E.r * 1.5);
        g.addColorStop(0, 'rgba(34,28,40,0.9)'); g.addColorStop(0.4, 'rgba(40,32,48,0.45)'); g.addColorStop(1, 'rgba(40,32,48,0)');
        x.fillStyle = g; x.beginPath(); x.ellipse(ex, ey, E.r * 1.5, E.r * 1.4, 0, 0, TAU); x.fill();
      }
      if (br.brow) {
        g = x.createRadialGradient(ex, ey - E.r * 1.7, 0, ex, ey - E.r * 1.7, E.r * 1.1);
        g.addColorStop(0, 'rgba(255,252,244,0.9)'); g.addColorStop(1, 'rgba(255,252,244,0)');
        x.fillStyle = g; x.beginPath(); x.ellipse(ex, ey - E.r * 1.7, E.r * 1.2, E.r * 0.7, 0, 0, TAU); x.fill();
      }
    }
    if (droop) { earFur(earL, -1, seed + 40); earFur(earR, 1, seed + 41); }
  }

  function eyeGeom(o, Sx, Gm) {
    const { br } = Sx, { hr, ham, bun, cat } = Gm;
    const r = hr * (bun ? 0.16 : ham ? 0.155 : cat ? 0.175 : 0.165) * (br.bigeye ? 1.12 : 1) * (br.round ? 1.05 : 1);
    return { dx: hr * (bun ? 0.4 : ham ? 0.38 : 0.35), y: -hr * (bun ? 0.06 : 0.04), r };
  }

  const cache = [];
  function layers(o, ps, det) {
    const Sx = spec(o), q = Math.pow(2, Math.round(Math.log2(Math.max(8, ps)) * 4) / 4), dq = det > 0.8 ? 1 : 0.7;
    const key = Sx.key + '|' + q.toFixed(1) + '|' + dq;
    for (const c of cache) if (c.key === key) return c;
    const Gm = geometry(o, Sx);
    const seed = (o.sp.length * 131 + Sx.br.id.length * 17 + (o.col || 0) * 7) | 0;
    const mk = (box, fn) => {
      const w = Math.max(2, Math.ceil((box[2] - box[0]) * q)), h = Math.max(2, Math.ceil((box[3] - box[1]) * q));
      const c = mkCanvas(w, h); if (!c) return null;
      const x = c.getContext('2d');
      x.setTransform(q, 0, 0, q, -box[0] * q, -box[1] * q); x.lineJoin = 'round'; x.lineCap = 'round';
      fn(x);
      return c;
    };
    const L = { key, Sx, Gm, q,
      body: mk(BODY_BOX, (x) => paintBody(x, o, Sx, Gm, dq, seed)),
      head: mk(HEAD_BOX, (x) => paintHead(x, o, Sx, Gm, dq, seed)),
    };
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
    const { br, cc } = Sx, { hr, ham, bun, cat, col } = Gm;
    const dog = o.sp === 'dog';
    const E = eyeGeom(o, Sx, Gm);
    // 目：眠っている → 顔を上げて、ぱちっと見る → うれしそうに目を細める。ときどき、まばたき
    let open = ss(0.22, 0.48, look);
    const happy = ss(0.74, 0.96, look) * 0.62;
    const bp = ((t % 5.3) + 5.3) % 5.3;
    if (open > 0.5 && bp < 0.24) open *= 0.12 + 0.88 * Math.abs(bp / 0.12 - 1);
    const iris = cc.iris || br.iris || (cat ? (lum(col) < 80 ? [196, 160, 64] : [164, 156, 70]) : bun ? (lum(col) > 210 && !cc.patch ? [120, 40, 60] : [74, 40, 34]) : ham ? [40, 24, 30] : [104, 60, 34]);
    const ink = [46, 26, 34];
    FA = A; x.globalAlpha = A;
    for (const sd of [-1, 1]) eye(x, sd * E.dx, E.y, E.r, open, happy, iris, ink, sd);
    x.globalAlpha = FA;
    // ほっぺ：やわらかな桃色（筆の跡を残さない）
    for (const sd of [-1, 1]) {
      const bx = sd * hr * 0.56, by = hr * 0.26;
      const g = x.createRadialGradient(bx, by, 0, bx, by, hr * 0.2);
      const pa = (lum(col) < 80 ? 0.16 : 0.22) + 0.2 * happy;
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
    const mc = lum(col) < 80 ? [150, 120, 140] : mixc(palette(col).shade, [70, 36, 44], 0.6);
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
  function draw(x, cx, cy, s, t, o) {
    const Sx = spec(o), A = o.alpha == null ? 1 : o.alpha, look = clamp(o.look == null ? 1 : o.look, 0, 1);
    if (A <= 0.004 && !o.warm) return;
    const small = Sx.br.small ? 0.88 : 1, sc = s * small;
    const m = x.getTransform ? x.getTransform() : null;
    const ps = sc * (m ? Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)) : 1);
    const L = layers(o, ps, o.detail == null ? 1 : o.detail);
    if (o.warm || A <= 0.004) return; // 絵を用意するだけ
    if (!L.body || !L.head) return;
    const Gm = L.Gm;
    x.save(); x.translate(cx, cy); x.scale(sc, sc);
    if ('imageSmoothingQuality' in x) x.imageSmoothingQuality = 'high';
    const breathe = Math.sin(t * 1.25);
    // 影（床に落ちる、色のある、やわらかな影）
    let g = x.createRadialGradient(0.2, 0.5, 0, 0.2, 0.5, 1.5);
    g.addColorStop(0, rgba([60, 34, 70], 0.32 * A)); g.addColorStop(0.55, rgba([110, 60, 70], 0.12 * A)); g.addColorStop(1, rgba([110, 60, 70], 0));
    x.save(); x.translate(0, 0.5); x.scale(1, 0.15); x.translate(0, -0.5); x.fillStyle = g; x.beginPath(); x.arc(0.2, 0.5, 1.5, 0, TAU); x.fill(); x.restore();
    // 体（呼吸で、ほんの少しふくらむ）
    const by = 1 + 0.018 * breathe, bot = Gm.bodyBot;
    x.globalAlpha = A;
    x.drawImage(L.body, BODY_BOX[0], bot - (bot - BODY_BOX[1]) * by, BODY_BOX[2] - BODY_BOX[0], (BODY_BOX[3] - BODY_BOX[1]) * by);
    // 頭：look が上がるほど持ちあがり、こちらを向いて、ゆっくり首をかしげる
    const hr = Gm.hr, ham = Gm.ham;
    const hx = -0.36 + (ham ? 0.04 : 0), hy = 0.06 - look * 0.34 + (ham ? 0.05 : 0) - 0.012 * breathe;
    const tilt = (1 - look) * 0.42 + Math.sin(t * 0.55) * 0.07 * ss(0.5, 1, look);
    x.save(); x.translate(hx, hy); x.rotate(tilt);
    // 頭の下の、やわらかな影（体との重なり）
    g = x.createRadialGradient(0.05, hr * 0.85, 0, 0.05, hr * 0.85, hr * 1.1);
    g.addColorStop(0, rgba([50, 26, 50], 0.22 * A)); g.addColorStop(1, rgba([50, 26, 50], 0));
    x.globalAlpha = 1; x.fillStyle = g; x.beginPath(); x.ellipse(0.05, hr * 0.85, hr * 1.1, hr * 0.5, 0, 0, TAU); x.fill();
    x.globalAlpha = A;
    x.drawImage(L.head, HEAD_BOX[0], HEAD_BOX[1], HEAD_BOX[2] - HEAD_BOX[0], HEAD_BOX[3] - HEAD_BOX[1]);
    face(x, L.Sx, Gm, o, look, t, A);
    x.restore();
    x.restore();
    x.globalAlpha = 1;
  }

  G.YS_PETS = { LIST, draw, setMaker: (f) => { MK = f; cache.length = 0; } };
})();
