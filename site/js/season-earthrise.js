// 季節の絵「earthrise」：月の地平から、青い地球がのぼる。その日に、この1枚だけを読む（season.js）
import { stage, rng, dot, sin, cos, lerp, clamp, ease, sqrt, TAU, starField, bake, stamp, baked, melt } from './season-kit.js';
import { dust, noise, mix, spray } from './season-dust.js';

// 陸の形：2度ごとの升目。1なら陸（Natural Earth の公有の地図データ data/geo/countries-110m.json から作った）
const LAND = 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaahpiabppiaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaadpppppppppoaaaaaaaaaaaaaeaaaaaaaaaaaaaaaaaaadhpplppppppiaaapmaaaaaaaahmaaaaaaaaaaaaaaaadiaclobppppppiaaagaaaaaaaaaapaaaaaaaaaaaaaaaaapikpmaahppppiaaaaaaaadiaahppoaabmaaaaaaaaaabpmnphpaadpppoaaaaaaaaamaedpppppmamaaaaaadmaaabpmdhpoadpppoaaaaadaaambpppppppppppmaaabpppppppohnjpibpppmaaaadppaabppppppppppppppppappppppppppihobppiaaaaahppopppppppppppppppppdbppppppppppjpmapmadoaaaplpdpppppppppppppppppaapppppppppaidmahiaaaaahphpppppppppppppppppppabppppppppoaboaadiaaaaapohppppppppppppppppdpaaahiahppppoabpgaaaaaaaahohppppppppppppppicdaaaadeadpppppmapoaaaaaabicmhppppppppppppppaapaaaaaaabpppppplppiaaaaadmdippppppppppppppoaaoaaaaaaaahppppplppmaaaaagopppppppppppppppppmamaaaaaaaadppppppppmaaaaaappppppppppppppppppmaaaaaaaaaabpppppppmgaaaaaappppppppppppppppppeaaaaaaaaaaapppppppmcaaaaaahpppppppppppppppppeaaaaaaaaaaapppppppoaaaaaaahpppjhnppppppppppmaaaaaaaaaaaappppppoaaaaaaahpblpadmppppppppppioaaaaaaaaaaappppppmaaaaaaahocgpppopppppppppoaiaaaaaaaaaaappppppiaaaaaaahmcanppohpppppppimaiaaaaaaaaaaahpppppaaaaaaaadioafpppppppppppogdiaaaaaaaaaaadpppppaaaaaaaabppaaappppppppppmgpaaaaaaaaaaaabppppmaaaaaaaahppiabppppppppppobiaaaaaaaaaaaaappppiaaaaaaaahppoppppppppppppobaaaaaaaaaaaaaappoamaaaaaaaahppppppnppppppppoaaaaaaaaaaaaaaafpiaeaaaaaaabpppppopoppppppppmaaaaaaaaaaaaaaacpiaaaaaaaaadppppppppebppppppmaaaaaaaaaaaaaaaahiaeaaaaaaadpppppphppappppppcaaaaaaaaaaaaaaaahmgbaaaaaaadpppppplppahpmppeaaaaaaaaaaaaaaaaadmmahaaaaaadpppppplpoadpihoiaaaaaaaaaaaaaaaaaapmaaaaaaaadppppppnpiadoahpacaaaaaaaaaaaaaaaaaapaaaaaaaahppppppnpaabmabpicaaaaaaaaaaaaaaaaaadaaaaaaaadpppppppiaabmabpidaaaaaaaaaaaaaaaaaabapaaaaaadppppppphaaamabhabiaaaaaaaaaaaaaaaaaapppaaaaabpppppppoaaaoabaabiaaaaaaaaaaaaaaaaaabppiaaaaapppppppoaaacaaiaiiaaaaaaaaaaaaaaaaaabpppaaaaahmhppppmaaaaacmbiaaaaaaaaaaaaaaaaaaabpppiaaaaaabppppiaaaaadmdiaaaaaaaaaaaaaaaaaaadpppiaaaaaabppppaaaaaabmpiaaaaaaaaaaaaaaaaaaadpppoaaaaaadpppoaaaaaaamhkbiaaaaaaaaaaaaaaaaadppppmaaaaabpppmaaaaaaaghgapiaaaaaaaaaaaaaaaahpppppaaaaaapppmaaaaaaacababoeaaaaaaaaaaaaaaadpppppiaaaaapppmaaaaaaaboaabpaaaaaaaaaaaaaaaabpppppaaaaaahppmaaaaaaaaaeianiaaaaaaaaaaaaaaabpppppaaaaaahppmaaaaaaaaaaaaaaaaaaaaaaaaaaaaaappppoaaaaaapppmcaaaaaaaaabmeaaaaaaaaaaaaaaaaappppoaaaaaapppmgaaaaaaaaapmgaaaaaaaaaaaaaaaaadpppoaaaaaapppmoaaaaaaaabppoaaaaaaaaaaaaaaaaabpppmaaaaaapppaoaaaaaaaabpppaaaaaaaaaaaaaaaaabpppmaaaaaahppamaaaaaaaappppiaaaaaaaaaaaaaaaabpppiaaaaaahppamaaaaaaabppppmaaaaaaaaaaaaaaaabppmaaaaaaahpoaiaaaaaaabppppmaaaaaaaaaaaaaaaadppmaaaaaaadpoaaaaaaaaabppppoaaaaaaaaaaaaaaaadppiaaaaaaadpmaaaaaaaaabppppoaaaaaaaaaaaaaaaadppiaaaaaaabpiaaaaaaaaaappppoaaaaaaaaaaaaaaaadppaaaaaaaabpaaaaaaaaaaapahpmaaaaaaaaaaaaaaaadpoaaaaaaaaaaaaaaaaaaaaaiadpiaaaaaaaaaaaaaaaahpmaaaaaaaaaaaaaaaaaaaaaaaapiaaeaaaaaaaaaaaaahpaaaaaaaaaaaaaaaaaaaaaaaaaaaaagaaaaaaaaaaaaahoaaaaaaaaaaaaaaaaaaaaaaaaadaaamaaaaaaaaaaaaahmaaaaaaaaaaaaaaaaaaaaaaaaabaabiaaaaaaaaaaaaahiaaaaaaaaaaaaaaaaaaaaaaaaaaaadaaaaaaaaaaaaaapiaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaapiaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaapaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaahaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaadiaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaadaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaamaaaaaaaaaaaaadoaaapppppppmaaaaaaaaaaaaaaaaacoaaaaaaaaaaaadpppihpppppppppiaaaaaaaaaaaaaaadpaaaaaadlppppppppdpppppppppppmaaaaaaaaaaapmappaaaaadppppppppppppppppppppppoaaaaaapppohppppoaaaaahppppppppppppppppppppppaaaaabpppppppppmaaaahppppppppppppppppppppppppaaaaappppppppppaaahappppppppppppppppppppppppoaaaaadpppppppppppbmhppppppppppppppppppppppppoaaaabpppppppppppphpppppppppppppppppppppppppppoappppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppppp';
const PI = Math.PI, bit = (i, j) => { const k = clamp(j, 0, 89) * 180 + ((i % 180) + 180) % 180; return ((LAND.charCodeAt(k >> 2) - 97) >> (3 - (k & 3))) & 1; };
const landAt = (lon, lat) => { const x = (lon + 180) / 2 - 0.5, y = (90 - lat) / 2 - 0.5, i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j; return lerp(lerp(bit(i, j), bit(i + 1, j), u), lerp(bit(i, j + 1), bit(i + 1, j + 1), u), v); };

export default (E, d) => {
  const { cx, cy, R, wide } = stage(E);
  if (!E.calm) E.T = 9.5;
  const r = rng(720), X = R * (wide ? 2.15 : 1.05), stars = starField(E, d, 721, 0.9), D = R * (wide ? 0.46 : 0.4), nz = noise(722), f = (p, q, n) => nz(p + 40, q + 40, n);
  // 地球：1点ずつ、球の上の緯度と経度を出して塗る。左上から日が当たり、右下は夜
  const earth = bake(E, D * 3.2, D * 3.2, (B) => {
    const c = B.ctx; c.globalCompositeOperation = 'lighter'; for (const [k, a] of [[1.5, 0.3], [1.24, 0.4]]) dot(B, 'blue', -D * 0.07, -D * 0.07, D * k, a);
    const s = B.dpr, N = Math.ceil((D * 2 + 6) * s), m = document.createElement('canvas'); m.width = m.height = N; const q = m.getContext('2d'), im = q.createImageData(N, N), A = im.data, L = [-0.55, 0.5, 0.67], lat0 = 0.34, lon0 = 2.42, ca = cos(lat0), sa = sin(lat0), h = N / 2, Rp = D * s;
    for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k += 4) {
      const x = (i + 0.5 - h) / Rp, y = -(j + 0.5 - h) / Rp, q2 = x * x + y * y; if (q2 > 1.012) continue;
      const z = sqrt(Math.max(0, 1 - q2)), y1 = y * ca + z * sa, z1 = z * ca - y * sa, lat = Math.asin(clamp(y1, -1, 1)), lon = lon0 + Math.atan2(x, z1), la = lat * 180 / PI, lo = lon * 180 / PI, g = r();
      const px = cos(lat) * cos(lon) * 2.2, py = cos(lat) * sin(lon) * 2.2, pz = sin(lat) * 2.2; // 球の上でつながる、むら
      const n1 = f(px * 3 + pz * 1.7, py * 3 - pz * 2.3, 4), n2 = f(px * 9 - pz * 4, py * 9 + pz * 7, 3), ld = clamp((landAt(lo + (n2 - 0.5) * 3.4, la + (n1 - 0.5) * 3.2) - 0.46) * 7 + 0.5), al = Math.abs(la);
      // 海：浅い所は明るい。陸：緑・乾いた土色・雪
      const shore = clamp(landAt(lo + 3, la) + landAt(lo - 3, la) + landAt(lo, la + 3) + landAt(lo, la - 3)), sea = mix(mix([8, 36, 96], [18, 78, 150], n1), [54, 158, 186], shore * 0.42 * clamp(1.2 - al / 60)), dry = clamp(1 - Math.abs(al - 25) / 15) * clamp(1.6 - Math.abs(((lo + 540) % 360) - 180 - 50) / 60 + (la < 0 ? 0.6 : 0)) * 0.9, green = mix([38, 86, 44], [104, 128, 66], n2), soil = mix([170, 132, 82], [214, 182, 124], n2), cold = clamp((al - 52 + n1 * 14) / 16);
      let C = mix(sea, mix(mix(green, soil, dry), [226, 234, 240], cold), ld); C = mix(C, [236, 242, 248], clamp((al - 72 + n1 * 12) / 7));
      // 雲：帯とうずをまいて流れる
      const wx = f(px * 1.6 + 3, py * 1.6 + pz, 3) - 0.5, wy = f(px * 1.6 - 7, py * 1.6 - pz, 3) - 0.5, cl = f(px * 2.4 + wx * 5 + pz * 0.6, pz * 4.6 + py * 1.4 + wy * 5, 5), band = 0.1 * cos(lat * 6) + 0.05 * clamp(al / 60), ck = clamp((cl + band - 0.535) * 6.2);
      const lit = x * L[0] + y * L[1] + z * L[2], day = clamp(lit * 1.5 + 0.16), sh = clamp((f(px * 2.4 + wx * 5 + pz * 0.6 + 0.05, pz * 4.6 + py * 1.4 + wy * 5 + 0.05, 4) + band - 0.535) * 6) * 0.25;
      C = mix(C, [C[0] * 0.55, C[1] * 0.6, C[2] * 0.68], sh); C = mix(C, [250, 252, 255], ck * 0.93);
      const rx = 2 * lit * x - L[0], ry = 2 * lit * y - L[1], rz = 2 * lit * z - L[2], sp = clamp(rz) ** 22 * (1 - ld) * (1 - ck * 0.8) * 0.75 + 0 * (rx + ry), rim = (1 - z) ** 2.6, tw = clamp(1 - Math.abs(lit + 0.02) * 7);
      let l = day * 1.14; const gr = 0.86 + 0.28 * g * g + (g > 0.985 ? 0.22 : 0); // 細かい粒のきらめき
      let R0 = C[0] * l + 255 * sp, G0 = C[1] * l + 244 * sp, B0 = C[2] * l + 214 * sp;
      R0 += tw * 40 * (0.4 + ck); G0 += tw * 14 * (0.4 + ck); // 夜との境は、ほんのり夕やけ
      const air = rim * (0.12 + 1.05 * day); R0 += 92 * air; G0 += 168 * air; B0 += 255 * air;
      if (day < 0.1 && ld > 0.6 && ck < 0.35 && al < 62 && g > 0.93 && n2 > 0.5) { R0 += 210 * (n2 - 0.35) * 2; G0 += 160 * (n2 - 0.35) * 2; B0 += 84 * (n2 - 0.35) * 2; } // 街の灯り
      A[k] = R0 * gr + 3; A[k + 1] = G0 * gr + 5; A[k + 2] = B0 * gr + 13; A[k + 3] = 255 * clamp((1.006 - sqrt(q2)) * Rp * 0.8);
    }
    // 塗った面はうすく沈め、その上に、球の上へ均等にまいた細かい光の粒を重ねる。粒は、その場所の色を持つ
    q.putImageData(im, 0, 0); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; const paint = q.getImageData(0, 0, N, N).data;
    c.fillStyle = '#02040b'; c.beginPath(); c.arc(0, 0, D * 1.002, 0, TAU); c.fill(); c.globalAlpha = 0.42; c.drawImage(m, -N / 2 / s, -N / 2 / s, N / s, N / s); c.globalAlpha = 1;
    const M = Math.round(clamp(D * D * s * s * 1.5, 40000, 260000)), at = (x, y) => (Math.min(N - 1, Math.max(0, (y * s + h) | 0)) * N + Math.min(N - 1, Math.max(0, (x * s + h) | 0))) * 4;
    spray(B, [-D * 1.25, -D * 1.25, D * 1.25, D * 1.25], M, (i) => {
      const z = 1 - (i + 0.5) / M, a = i * 2.399963, k = sqrt(1 - z * z), out = r() < 0.045 ? 1 + 0.12 * r() ** 2.2 : 1, x = cos(a) * k * D, y = sin(a) * k * D, o = at(x * 0.985, y * 0.985), g = r(), l = 0.55 + 1.15 * g * g + (g > 0.975 ? 0.8 : 0); // ふちでは、粒が少しだけ宇宙へこぼれる
      return [x * out, y * out, Math.min(255, paint[o] * l + 6 * g), Math.min(255, paint[o + 1] * l + 9 * g), Math.min(255, paint[o + 2] * l + 20 * g), out > 1 ? 0.55 * (1.13 - out) * 7 : 0.92, g > 0.93 ? 2.4 : 1.5];
    });
    c.globalCompositeOperation = 'lighter'; const S2 = B.more().map((x) => { x.setTransform(c.getTransform()); x.globalCompositeOperation = 'lighter'; return { ...B, ctx: x }; });
    for (let i = 0; i < 2600 * d; i++) { const a = r() * TAU, k = sqrt(r()) * D * 0.99, x = cos(a) * k, y = sin(a) * k, o = at(x, y), b = Math.max(paint[o], paint[o + 1], paint[o + 2]) / 255; if (r() > b * 1.1) continue; dot(S2[i % 2], paint[o] > 150 ? 'white' : paint[o + 1] > paint[o + 2] ? 'green' : 'sky', x, y, 0.7 + 1.1 * r() ** 3, 0.25 + 0.6 * b * r()); } // またたく粒
    c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 2600; i++) { const a = -2.4 + (r() + r() - 1) * 1.75, k = D * (1 + 0.05 * r() ** 2.4); dot(B, r() < 0.7 ? 'sky' : 'white', cos(a) * k, sin(a) * k, 0.7 + 0.5 * r(), 0.24 * r() * clamp(cos((a + 2.4) * 0.95))); } // 空気の、うすい青い光
  });
  // 月の大地：くぼみのふちに、低い日ざし
  const top = (x) => -R * 0.3 - R * 0.05 * cos(x / R * 1.2) - R * 0.05 * (nz(x / R * 2.2 + 9, 4, 4) - 0.5) * 2, pits = [];
  for (let i = 0; i < 600 && pits.length < (wide ? 74 : 46); i++) { const v = r() ** 0.8, x = (r() * 2 - 1) * X, y = top(x) + R * (0.04 + 0.74 * v), s = R * (0.018 + 0.23 * v * r() ** 1.9 + 0.022 * v); if (pits.every((q) => Math.hypot(q[0] - x, (q[1] - y) * 2.4) > (q[2] + s) * 1.02)) pits.push([x, y, s]); }
  const moon = bake(E, X * 2.04, R * 1.3, (B) => {
    const p = new Path2D(); p.moveTo(-X, R * 0.65); for (let i = 0; i <= 200; i++) { const x = lerp(-X, X, i / 200); p.lineTo(x, top(x)); } p.lineTo(X, R * 0.65); p.closePath();
    const lit = (x, y) => { let l = 1; for (const [a, b, s] of pits) { const u = (x - a) / s, v = (y - b) / (s * 0.42); if (u > 1.7 || u < -1.7 || v > 1.7 || v < -1.7) continue; const q = Math.hypot(u, v) + (nz(x / R * 22, y / R * 44, 2) - 0.5) * 0.16, k = (u * 0.74 + v * 0.67) / (q + 0.01); if (q < 0.94) l *= lerp(1, 0.1 + 1.5 * clamp(0.46 + k * 0.66 * q), clamp((0.94 - q) * 5)); else if (q < 1.5) l *= 1 + (0.9 * clamp(-k) - 0.4 * clamp(k)) * clamp((1.5 - q) * 1.9) * clamp((q - 0.9) * 12); } return l; };
    dust(B, p, [-X, -R * 0.46, X, R * 0.65], (x, y) => { const v = (y - top(x)) / R, a = nz(x / R * 8, y / R * 20, 5), b = nz(x / R * 8 + 0.12, y / R * 20 + 0.16, 5), l = lit(x, y) * (0.62 + (a - b) * 1.5 + a * 0.22) * (1.12 - v * 0.75) + 0.5 * clamp(1 - v * 60), k = mix([92, 96, 120], [236, 230, 218], clamp(l * 0.9)); return [k[0] * l, k[1] * l, k[2] * l]; }, { soft: 0.8, step: 1.6, seed: 91, fill: 0.78, gap: 0.62, glint: 0.8, spark: ['white', 'cream', 'sky'] });
    melt(B, X, R * 0.65, 0.16, 0, 0.3);
  });
  return baked((t, a) => {
    const { ctx } = E, u = ease((E.calm ? 7 : t) / 9), ex = cx + R * (wide ? 0.24 : 0.08), ey = cy + lerp(R * 0.42, -R * 0.44, u);
    // 地球と星は、月の地平より上だけに描く（絵があらわれる途中で、月ごしに地球が透けて見えないように）
    ctx.save(); const sky = new Path2D(), my = cy + R * 0.62, side = X * 0.9; sky.moveTo(-9, -9); sky.lineTo(-9, my + top(-side) + 2); for (let i = 0; i <= 80; i++) { const x = lerp(-side, side, i / 80); sky.lineTo(cx + x, my + top(x) + 1.5); } sky.lineTo(E.W + 9, my + top(side) + 2); sky.lineTo(E.W + 9, -9); sky.closePath(); ctx.clip(sky);
    stars(t, a); ctx.globalCompositeOperation = 'lighter'; dot(E, 'blue', ex, ey, D * 3.4, a * 0.24); ctx.globalCompositeOperation = 'source-over'; stamp(E, earth, ex, ey, a, -0.1 + u * 0.05); ctx.restore();
    ctx.globalCompositeOperation = 'source-over'; stamp(E, moon, cx, cy + R * 0.62, a);
  });
};
