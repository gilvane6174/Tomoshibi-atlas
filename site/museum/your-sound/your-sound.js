// 吉岡美術館 静寂の棟 S-06「君の音」— 音楽に合わせて流れる映像（MV）。音楽は歌声なしの楽器だけ。
// 絵はすべてコードで描く（画像・動画・書体ファイルなし、外部の読み込みなし）。
// 何も送らず、何も保存しない。HTML 文字列は組み立てない。
// 歌詞と時刻は song-tl.js（window.YS_TL）。音楽は orchestra.js（window.YS_ORCH）が、song-melody.js（window.YS_MELODY）の旋律をその場で弦・ピアノ・ハープ・木管で鳴らす。
(function () {
  'use strict';
  const G = typeof window !== 'undefined' ? window : globalThis;
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const mix = (a, b, t) => a + (b - a) * t;
  const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const mixc = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
  const rgba = (c, a) => 'rgba(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ',' + (a < 0 ? 0 : a > 1 ? 1 : +a.toFixed(4)) + ')';
  const scl = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
  const wrap = (v, lo, hi) => { const r = hi - lo; return ((((v - lo) % r) + r) % r) + lo; };
  function rng(seed) { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

  // =====================================================================
  // 描画（DOM に依存しない。テストでは Node の canvas でも呼べる）
  // =====================================================================
  function createRenderer(mk, opt) {
    opt = opt || {};
    const reduce = !!opt.reduce;
    const MS = reduce ? 0.35 : 1;      // 動きの速さ
    const CAM = reduce ? 0 : 1;        // カメラのゆれ
    const XF = reduce ? 4 : 4.6;       // 場面の切り替え（秒）。大きな筆で次の景色を塗り重ねる
    const R = { scale: 0.5, bloom: 1 };
    // 最初に選んだ「君」（犬・猫・うさぎ・ハムスター）。選ばれていなければ、これまでどおり丸まった光だけ
    let PET = null, petDraw = null, petWarm = null, sceneW = 1;
    const PET_UP = 30; // 座布団の上にちょこんとのって見える高さ（大きくすると上へ）
    R.setPet = (p) => { PET = p || null; };
    let TL = { dur: 1, sections: [{ id: 'intro', t: 0 }], lines: [] };
    let lastSing = 0;
    R.setTimeline = (tl) => {
      TL = tl; lastSing = 0;
      for (const l of tl.lines || []) if (l.t1 > lastSing) lastSing = l.t1;
    };

    // ---- 作業用キャンバス ----
    const pool = {};
    function buf(name, w, h) {
      w = Math.max(2, Math.round(w)); h = Math.max(2, Math.round(h));
      let c = pool[name];
      if (!c) { c = mk(w, h); pool[name] = c; }
      if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
      return c;
    }
    function reset(x) { x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; }
    function setM(x, m, f) { x.setTransform(m[0] * f, m[1] * f, m[2] * f, m[3] * f, m[4] * f, m[5] * f); }

    // ---- 小さな素材（光の粒・ぼけ・雨粒）----
    function sprite(size, draw) { const c = mk(size, size); draw(c.getContext('2d'), size); return c; }
    function softDot(col) {
      return sprite(96, (x, s) => {
        const g = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
        g.addColorStop(0, rgba(col, 1)); g.addColorStop(0.16, rgba(col, 0.78)); g.addColorStop(0.38, rgba(col, 0.32));
        g.addColorStop(0.62, rgba(col, 0.1)); g.addColorStop(0.82, rgba(col, 0.025)); g.addColorStop(1, rgba(col, 0));
        x.fillStyle = g; x.fillRect(0, 0, s, s);
      });
    }
    function bokehDisc(col) {
      return sprite(96, (x, s) => {
        const g = x.createRadialGradient(s * 0.5, s * 0.5, 0, s / 2, s / 2, s / 2);
        g.addColorStop(0, rgba(col, 0.46)); g.addColorStop(0.6, rgba(col, 0.5)); g.addColorStop(0.82, rgba(col, 0.56));
        g.addColorStop(0.9, rgba(col, 0.3)); g.addColorStop(0.97, rgba(col, 0.06)); g.addColorStop(1, rgba(col, 0));
        x.fillStyle = g; x.fillRect(0, 0, s, s);
      });
    }
    const DISC = sprite(64, (x, s) => {
      const g = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
      g.addColorStop(0, '#fff'); g.addColorStop(0.8, '#fff'); g.addColorStop(0.93, 'rgba(255,255,255,0.5)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.fillRect(0, 0, s, s);
    });
    // 雨粒の縁と、つや（中身は背景を逆さにしたものを別に描く）
    const DSHADE = sprite(64, (x, s) => {
      const c = s / 2;
      let g = x.createRadialGradient(c, c * 0.92, c * 0.35, c, c, c * 0.98);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.62, 'rgba(0,0,0,0.05)'); g.addColorStop(0.86, 'rgba(0,0,0,0.42)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = g; x.fillRect(0, 0, s, s);
      g = x.createRadialGradient(c * 0.68, c * 0.6, 0, c * 0.68, c * 0.6, c * 0.24);
      g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.fillRect(0, 0, s, s);
      g = x.createRadialGradient(c * 1.1, c * 1.55, 0, c * 1.1, c * 1.55, c * 0.3);
      g.addColorStop(0, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.fillRect(0, 0, s, s);
    });
    function dropSprite(inner, rim) {
      return sprite(64, (x, s) => {
        const c = s / 2;
        let g = x.createRadialGradient(c, c * 1.12, 0, c, c, c * 0.92);
        g.addColorStop(0, rgba(inner, 0.62)); g.addColorStop(0.55, rgba(inner, 0.28)); g.addColorStop(0.82, rgba(rim, 0.5)); g.addColorStop(1, rgba(rim, 0));
        x.fillStyle = g; x.beginPath(); x.arc(c, c, c * 0.94, 0, TAU); x.fill();
        g = x.createRadialGradient(c * 0.7, c * 0.62, 0, c * 0.7, c * 0.62, c * 0.26);
        g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(1, 'rgba(255,255,255,0)');
        x.fillStyle = g; x.fillRect(0, 0, s, s);
      });
    }
    const SP = {
      white: softDot([255, 255, 255]), warm: softDot([255, 192, 128]), gold: softDot([255, 214, 150]), amber: softDot([255, 160, 80]),
      cool: softDot([150, 180, 255]), lilac: softDot([196, 170, 255]), mint: softDot([180, 240, 225]), rose: softDot([255, 160, 170]),
      teal: softDot([110, 200, 210]), red: softDot([255, 70, 60]), dark: softDot([24, 30, 30]),
    };
    const BK = {
      amber: bokehDisc([255, 168, 80]), warm: bokehDisc([255, 222, 180]), teal: bokehDisc([90, 200, 215]), red: bokehDisc([255, 86, 70]),
      blue: bokehDisc([120, 150, 255]), green: bokehDisc([120, 235, 160]), white: bokehDisc([235, 240, 255]), gold: bokehDisc([255, 205, 130]),
      rose: bokehDisc([255, 150, 175]), lilac: bokehDisc([190, 170, 255]), pale: bokehDisc([210, 225, 245]),
    };
    const DROP = { cool: dropSprite([190, 215, 255], [16, 22, 36]), pale: dropSprite([235, 240, 248], [40, 50, 64]), warm: dropSprite([255, 200, 150], [16, 12, 20]) };
    function spr(x, img, cx, cy, r, a) { if (a <= 0.004 || r <= 0.2) return; x.globalAlpha = a > 1 ? 1 : a; x.drawImage(img, cx - r, cy - r, r * 2, r * 2); }
    function sprE(x, img, cx, cy, rx, ry, a) { if (a <= 0.004 || rx <= 0.2 || ry <= 0.2) return; x.globalAlpha = a > 1 ? 1 : a; x.drawImage(img, cx - rx, cy - ry, rx * 2, ry * 2); }
    function glow(x, cx, cy, r, col, a, sq) {
      if (a <= 0.004 || r <= 0) return;
      x.globalAlpha = 1;
      const g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
      g.addColorStop(0, rgba(col, a)); g.addColorStop(0.15, rgba(col, a * 0.7)); g.addColorStop(0.35, rgba(col, a * 0.32));
      g.addColorStop(0.6, rgba(col, a * 0.1)); g.addColorStop(0.82, rgba(col, a * 0.025)); g.addColorStop(1, rgba(col, 0));
      x.fillStyle = g;
      if (sq && sq !== 1) { x.save(); x.translate(cx, cy); x.scale(1, sq); x.translate(-cx, -cy); x.fillRect(cx - r, cy - r, r * 2, r * 2); x.restore(); }
      else x.fillRect(cx - r, cy - r, r * 2, r * 2);
    }
    function poly(x, pts) { x.beginPath(); pts.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.closePath(); }

    // ---- 絵の具のむら（継ぎ目のない小さな面）・フィルムの粒 ----
    const PAINT = (() => {
      const s = 512, c = mk(s, s), x = c.getContext('2d'), r = rng(11);
      x.fillStyle = 'rgb(128,128,128)'; x.fillRect(0, 0, s, s);
      const nine = (fn) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) fn(i * s, j * s); };
      for (let i = 0; i < 120; i++) {
        const cx = r() * s, cy = r() * s, rr = 20 + r() * 110, v = r() < 0.5 ? 70 : 200, al = 0.04 + r() * 0.06;
        nine((ox, oy) => {
          const g = x.createRadialGradient(cx + ox, cy + oy, 0, cx + ox, cy + oy, rr);
          g.addColorStop(0, rgba([v, v, v], al)); g.addColorStop(1, rgba([v, v, v], 0));
          x.fillStyle = g; x.fillRect(cx + ox - rr, cy + oy - rr, rr * 2, rr * 2);
        });
      }
      x.lineCap = 'round';
      for (let i = 0; i < 1500; i++) {
        const cx = r() * s, cy = r() * s, ang = -0.55 + (r() - 0.5) * 1.3, len = 5 + r() * 18, v = r() < 0.5 ? 60 : 210;
        x.strokeStyle = rgba([v, v, v], 0.035 + r() * 0.05); x.lineWidth = 1 + r() * 2.6;
        const bx = Math.cos(ang + 0.4) * len * 0.5, by = Math.sin(ang + 0.4) * len * 0.5, ex = Math.cos(ang) * len, ey = Math.sin(ang) * len;
        nine((ox, oy) => { x.beginPath(); x.moveTo(cx + ox, cy + oy); x.quadraticCurveTo(cx + ox + bx, cy + oy + by, cx + ox + ex, cy + oy + ey); x.stroke(); });
      }
      return c;
    })();
    function texture(x, w, h, al, ts) {
      reset(x); x.globalCompositeOperation = 'soft-light'; x.globalAlpha = al;
      ts = Math.round(ts || Math.max(160, w * 0.42));
      for (let y = 0; y < h; y += ts) for (let xx = 0; xx < w; xx += ts) x.drawImage(PAINT, xx, y, ts, ts);
      reset(x);
    }
    const GRAIN = (() => {
      const s = 256, c = mk(s, s), x = c.getContext('2d'), r = rng(5);
      const id = x.createImageData(s, s), d = id.data;
      for (let i = 0; i < d.length; i += 4) { const v = 128 + (r() + r() + r() - 1.5) * 92; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; }
      x.putImageData(id, 0, 0); return c;
    })();

    // ---- 配置（縦長の画面でも主役が真ん中に来るように）----
    function layout(W, H) {
      const portrait = H > W * 1.05;
      let u = portrait ? Math.max(W / 560, H / 1120) : Math.max(W / 1250, H / 1000);
      let hy = H * (portrait ? 0.6 : 0.64);
      // 横に広くて縦が短い画面（ノートパソコンなど）：部屋を少し小さく・上に置き、最後にあらわれる「君」と座布団が
      // 下の操作ボタンに隠れないようにする（2026-12-19 運用者の依頼。縦長・ふつうの画面の見え方は変えない）
      if (!portrait) {
        u = Math.min(u, H / 760);
        const lift = Math.min(1, Math.max(0, (860 - H) / 260)) * 0.07; // 縦の短い画面だけ、部屋と「君」を少し上へ
        hy = Math.max(H * (0.46 - lift), Math.min(hy, H * (0.67 - lift) - 116 * u));
      }
      return { W, H, u, cx: W / 2, hy, portrait };
    }
    function camM(L, a, amt) {
      amt = (amt == null ? 1 : amt) * CAM;
      const s = 1.04 + 0.014 * Math.sin(a * 0.029) * amt;
      const dx = Math.sin(a * 0.021 + 0.7) * 12 * L.u * amt, dy = Math.cos(a * 0.017) * 6 * L.u * amt;
      return [s, 0, 0, s, L.cx * (1 - s) + dx, L.H * 0.52 * (1 - s) + dy];
    }
    function cam(x, L, a, amt) { const m = camM(L, a, amt); setM(x, m, 1); return m; }

    // ---- 固定の乱数表 ----
    const RN = rng(77);
    const MOTES = Array.from({ length: 170 }, () => ({ x: RN() * 1500 - 750, y: RN() * 950 - 700, ph: RN() * TAU, vx: (RN() - 0.5) * 3, vy: (RN() - 0.62) * 4.2, s: RN(), z: RN() }));
    const pickCol = (k) => (k < 0.34 ? 'amber' : k < 0.56 ? 'warm' : k < 0.64 ? 'gold' : k < 0.72 ? 'teal' : k < 0.8 ? 'red' : k < 0.9 ? 'blue' : k < 0.95 ? 'green' : 'white');
    const FAR = Array.from({ length: 170 }, () => ({ nx: RN() * 1.2 - 0.1, ny: 0.56 + Math.pow(RN(), 1.4) * 0.2, r: 1.4 + RN() * 3.4, col: pickCol(RN()), a: 0.35 + RN() * 0.6, ph: RN() * TAU }));
    const MID = Array.from({ length: 46 }, () => ({ nx: RN() * 1.3 - 0.15, ny: 0.42 + Math.pow(RN(), 0.9) * 0.5, r: 16 + Math.pow(RN(), 1.4) * 50, col: pickCol(RN()), a: 0.22 + RN() * 0.4, ph: RN() * TAU }));
    const NEAR = Array.from({ length: 8 }, () => ({ nx: RN(), ny: 0.25 + RN() * 0.7, r: 90 + RN() * 90, col: RN() < 0.6 ? 'amber' : 'teal', a: 0.05 + RN() * 0.05, ph: RN() * TAU }));
    const CARS = Array.from({ length: 16 }, () => ({ nx: RN(), ny: 0.71 + RN() * 0.07, r: 6 + RN() * 7, col: RN() < 0.5 ? 'red' : 'white', vx: (RN() < 0.5 ? -1 : 1) * (14 + RN() * 26), ph: RN() * TAU }));
    const STATIC_DROPS = Array.from({ length: 900 }, () => ({ nx: RN(), ny: RN(), r: 1.8 + Math.pow(RN(), 2.4) * 11, ph: RN() * TAU, per: 26 + RN() * 50, k: RN() }));
    const SLIDERS = Array.from({ length: 26 }, () => ({ nx: RN(), per: 10 + RN() * 18, off: RN(), r: 4.5 + RN() * 4, steps: 3 + ((RN() * 4) | 0), wob: RN() * TAU, k: RN() }));
    const STREAKS = Array.from({ length: 70 }, () => ({ nx: RN() * 1.2 - 0.1, off: RN(), len: 30 + RN() * 70, sp: 0.7 + RN() * 0.6, a: 0.03 + RN() * 0.06 }));
    const STARS = Array.from({ length: 260 }, () => ({ nx: RN(), ny: Math.pow(RN(), 1.25), r: 0.6 + Math.pow(RN(), 3) * 2.6, a: 0.25 + RN() * 0.7, ph: RN() * TAU, per: 5 + RN() * 7 }));
    const FLOAT = Array.from({ length: 90 }, () => ({ nx: RN() * 1.2 - 0.1, ny: RN() * 1.2, r: 2.5 + Math.pow(RN(), 2) * 9, a: 0.18 + RN() * 0.45, ph: RN() * TAU, vy: 4 + RN() * 9, z: RN(), c: RN() }));
    const TREES = Array.from({ length: 40 }, () => ({ nx: RN() * 1.2 - 0.1, ny: 0.45 + RN() * 0.5, r: 40 + RN() * 120, k: RN() }));
    const PLANK = Array.from({ length: 40 }, () => ({ v: RN(), seam: RN() * 400 }));

    // =================================================================
    // 雨の硝子
    // =================================================================
    function city(x, L, a, o) {
      const { W, H, u } = L;
      const sky = x.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, rgba(o.sky[0], 1)); sky.addColorStop(0.55, rgba(o.sky[1], 1)); sky.addColorStop(1, rgba(o.sky[2], 1));
      x.fillStyle = sky; x.fillRect(-W * 0.3, -H * 0.3, W * 1.6, H * 1.6);
      if (o.trees) { for (const t of TREES) sprE(x, o.treeSpr || SP.dark, t.nx * W, (t.ny - 0.12) * H, t.r * u * 1.4, t.r * u * 1.1, o.trees * (0.3 + t.k * 0.4)); }
      x.globalCompositeOperation = 'lighter';
      const hz = o.haze || [70, 50, 70];
      glow(x, W * 0.25, H * 0.68, 560 * u, hz, 0.3 * o.lights, 0.5);
      glow(x, W * 0.75, H * 0.7, 640 * u, scl(hz, 0.9), 0.26 * o.lights, 0.45);
      const tw = (b) => 0.85 + 0.15 * Math.sin(a * 0.22 * MS + b.ph);
      const pal = o.palette;
      if (!o.noFar) for (const b of FAR) spr(x, pal ? SP[pal === 'pale' ? 'white' : pal] : (SP[b.col] || SP.warm), b.nx * W, b.ny * H, b.r * u * 2.2 * (o.bsize || 1), b.a * o.lights * 0.55 * tw(b));
      for (const b of CARS) {
        if (o.noCars) break;
        const bx = wrap(b.nx * W + b.vx * a * MS * u, -0.1 * W, 1.1 * W);
        spr(x, b.col === 'red' ? BK.red : BK.warm, bx, b.ny * H, b.r * u * 1.6, 0.35 * o.lights);
        sprE(x, b.col === 'red' ? SP.red : SP.warm, bx, b.ny * H + b.r * u * 5, b.r * u * 0.8, b.r * u * 4, 0.18 * o.lights);
      }
      for (const b of MID) {
        const bx = b.nx * W, by = b.ny * H, r = b.r * u * (o.bsize || 1), al = b.a * o.lights * tw(b);
        spr(x, pal ? BK[pal] : BK[b.col], bx, by, r, al);
        if (b.ny > 0.62 && !pal) sprE(x, b.col === 'teal' || b.col === 'blue' || b.col === 'green' ? SP.cool : SP.amber, bx, by + r * 2.4, r * 0.32, r * 2.2, al * 0.3);
      }
      for (const b of NEAR) spr(x, pal ? BK[pal] : BK[b.col], b.nx * W, b.ny * H, b.r * u, b.a * o.lights);
      x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1;
    }
    function streaks(x, X0, Y0, w, h, a, u, amt, col) {
      if (amt <= 0) return;
      x.save(); x.globalCompositeOperation = 'lighter'; x.lineCap = 'round'; x.strokeStyle = rgba(col || [200, 215, 255], 1);
      x.lineWidth = Math.max(0.6, 1.1 * u);
      for (const s of STREAKS) {
        const y = Y0 + wrap(s.off * (h + 200 * u) + a * 620 * u * s.sp * MS, -100 * u, h + 100 * u);
        const xx = X0 + s.nx * w - (y - Y0) * 0.08;
        x.globalAlpha = s.a * amt;
        x.beginPath(); x.moveTo(xx, y); x.lineTo(xx - s.len * u * 0.08, y + s.len * u); x.stroke();
      }
      x.restore();
    }
    // 雨粒の位置（時間だけで決まる。止めれば止まる）
    function dropList(X0, Y0, w, h, a, u, o) {
      const out = [], trails = [];
      const dens = o.density == null ? 1 : o.density;
      const n = Math.min(STATIC_DROPS.length, Math.round((w * h) / (u * u) / 2000 * dens));
      for (let i = 0; i < n; i++) {
        const d = STATIC_DROPS[i];
        const life = 0.55 + 0.45 * Math.sin(a * MS * TAU / d.per + d.ph);
        if (life < 0.12) continue;
        out.push([X0 + d.nx * w, Y0 + d.ny * h, d.r * u * (o.size || 1) * (0.75 + 0.25 * life), Math.min(1, life * 1.5), 1]);
      }
      const ns = Math.min(SLIDERS.length, Math.max(3, Math.round(w / (u * 1600) * 26 * (o.slide == null ? 1 : o.slide))));
      for (let i = 0; i < ns; i++) {
        const s = SLIDERS[i];
        const f = wrap((a * MS) / s.per + s.off, 0, 1) * s.steps;
        const fl = Math.floor(f), fr = f - fl;
        const prog = (fl + ss(0.25, 1, fr)) / s.steps;
        const y = Y0 - 0.1 * h + prog * h * 1.2;
        const xx = X0 + s.nx * w + Math.sin(prog * 9 + s.wob) * 4 * u;
        const r = s.r * u * (o.size || 1);
        const trail = Math.min(h * 0.32, prog * h * 1.2);
        if (trail > 4) {
          trails.push([xx, y, trail, r, s.wob]);
          for (let b = 1; b < 8; b++) {
            const by = y - b * 24 * u - s.k * 10 * u;
            if (by < y - trail) break;
            out.push([xx + Math.sin(b * 2.1 + s.wob) * 2 * u, by, r * (0.4 - b * 0.03), 0.9, 1]);
          }
        }
        out.push([xx, y, r, 1, 1.15]);
      }
      return { out, trails };
    }
    // 背景を逆さに映しこむ雨粒（本物の雨粒のように、向こうの明かりが粒の中に入る）
    function refractDrops(x, L, a, X0, Y0, w, h, o) {
      const { W, H, u } = L;
      const { out, trails } = dropList(X0, Y0, w, h, a, u, o);
      const q = buf('rq', W / 5, H / 5), qx = q.getContext('2d');
      reset(qx); qx.save(); qx.translate(0, q.height); qx.scale(1, -1); qx.drawImage(o.canvas, 0, 0, q.width, q.height); qx.restore();
      if (o.boost) { qx.globalCompositeOperation = 'lighter'; qx.globalAlpha = o.boost; qx.drawImage(q, 0, 0); qx.globalAlpha = 1; }
      qx.globalCompositeOperation = 'screen'; qx.fillStyle = rgba(o.lift || [40, 34, 50], 1); qx.fillRect(0, 0, q.width, q.height);
      qx.globalCompositeOperation = 'source-over';
      const dm = buf('dm', W, H), dx = dm.getContext('2d');
      reset(dx); dx.clearRect(0, 0, W, H);
      setM(dx, o.m, 1);
      for (const d of out) { dx.globalAlpha = d[3] * 0.85; dx.drawImage(DISC, d[0] - d[2], d[1] - d[2] * d[4], d[2] * 2, d[2] * 2 * d[4]); }
      dx.globalAlpha = 0.5; dx.lineCap = 'round'; dx.strokeStyle = '#fff';
      for (const t of trails) { dx.lineWidth = t[3] * 0.5; dx.beginPath(); dx.moveTo(t[0] + Math.sin(t[4]) * 2 * u, t[1] - t[2]); dx.quadraticCurveTo(t[0] - 3 * u, t[1] - t[2] * 0.5, t[0], t[1] - t[3] * 0.4); dx.stroke(); }
      reset(dx); dx.globalCompositeOperation = 'source-in'; dx.drawImage(q, 0, 0, W, H); reset(dx);
      reset(x); x.drawImage(dm, 0, 0);
      setM(x, o.m, 1);
      for (const d of out) { x.globalAlpha = d[3] * 0.9; x.drawImage(DSHADE, d[0] - d[2], d[1] - d[2] * d[4], d[2] * 2, d[2] * 2 * d[4]); }
      x.globalAlpha = 1;
    }
    // 小さな窓用の、軽い雨粒
    function simpleDrops(x, X0, Y0, w, h, a, u, o) {
      const img = DROP[o.tint || 'cool'];
      const { out, trails } = dropList(X0, Y0, w, h, a, u, o);
      x.globalCompositeOperation = 'source-over';
      x.strokeStyle = 'rgba(220,226,240,0.16)'; x.lineCap = 'round';
      for (const t of trails) { x.globalAlpha = 1; x.lineWidth = t[3] * 0.5; x.beginPath(); x.moveTo(t[0], t[1] - t[2]); x.lineTo(t[0], t[1]); x.stroke(); }
      for (const d of out) spr(x, img, d[0], d[1], d[2], d[3]);
      x.globalAlpha = 1;
    }

    // =================================================================
    // 部屋（多くの場面で共通の、窓のある部屋の隅）
    // =================================================================
    const WIN = { x0: -300, x1: -56, y0: -450, y1: -130 };
    WIN.mx = (WIN.x0 + WIN.x1) / 2; WIN.my = -300;
    const PANES = [[WIN.x0 + 13, WIN.y0 + 13, WIN.mx - 6, WIN.my - 6], [WIN.mx + 6, WIN.y0 + 13, WIN.x1 - 13, WIN.my - 6], [WIN.x0 + 13, WIN.my + 6, WIN.mx - 6, WIN.y1 - 13], [WIN.mx + 6, WIN.my + 6, WIN.x1 - 13, WIN.y1 - 13]];
    const CUSH = { x: 8, y: 132, rx: 150, ry: 52, h: 20 };
    const LAMP = { x: 252, top: -262, bot: -180, tw: 44, bw: 72, table: -62 };
    const SECOND = { x: 214, y: 186 };

    function beamGeom(P) { return { dx: P.beamDX == null ? 0.55 : P.beamDX, dd: P.beamDrop == null ? 0.42 : P.beamDrop }; }
    function projPt(px, py, bg) { const h = -py; return [px + bg.dx * h, bg.dd * h]; }
    function inBeam(x, y, bg) {
      const ky = 1 + bg.dd;
      let s0 = Math.max(0, y > 0 ? y / bg.dd : 0), s1 = 1e9;
      s0 = Math.max(s0, (y - WIN.y1 + 14) / ky); s1 = Math.min(s1, (y - WIN.y0 - 14) / ky);
      const b0 = (x - (WIN.x1 - 14)) / bg.dx, b1 = (x - (WIN.x0 + 14)) / bg.dx;
      s0 = Math.max(s0, Math.min(b0, b1)); s1 = Math.min(s1, Math.max(b0, b1));
      return clamp((s1 - s0) / 60, 0, 1);
    }

    function albedo(x, L, a, P) {
      const { u } = L, X = (v) => L.cx + v * u, Y = (v) => L.hy + v * u;
      const BIG = 4000;
      // 壁（漆喰の、むらのある白）
      let g = x.createLinearGradient(0, Y(-800), 0, Y(0));
      g.addColorStop(0, 'rgb(150,144,142)'); g.addColorStop(0.5, 'rgb(186,176,166)'); g.addColorStop(1, 'rgb(180,168,156)');
      x.fillStyle = g; x.fillRect(X(-BIG), Y(-BIG), BIG * 2 * u, BIG * u);
      for (let i = 0; i < 9; i++) glow(x, X(-560 + i * 150), Y(-420 + ((i * 97) % 300)), (160 + (i * 53) % 140) * u, i % 2 ? [120, 108, 104] : [214, 204, 192], 0.14, 0.8);
      // 左の壁（角の向こう）と角の陰
      x.fillStyle = 'rgba(60,52,64,0.28)'; poly(x, [[X(-470), Y(0)], [X(-470), Y(-BIG)], [X(-BIG), Y(-BIG)], [X(-BIG), Y(260)]]); x.fill();
      g = x.createLinearGradient(X(-520), 0, X(-400), 0); g.addColorStop(0, 'rgba(30,22,30,0)'); g.addColorStop(0.55, 'rgba(30,22,30,0.3)'); g.addColorStop(1, 'rgba(30,22,30,0)');
      x.fillStyle = g; x.fillRect(X(-520), Y(-BIG), 120 * u, BIG * u);
      // 天井ぎわの暗がり
      g = x.createLinearGradient(0, Y(-760), 0, Y(-360)); g.addColorStop(0, 'rgba(20,16,22,0.55)'); g.addColorStop(1, 'rgba(20,16,22,0)');
      x.fillStyle = g; x.fillRect(X(-BIG), Y(-BIG), BIG * 2 * u, (BIG - 360) * u);
      // 床（板張り。奥へ向かって細くなる）
      const vp = [X(-40), Y(-300)];
      g = x.createLinearGradient(0, Y(0), 0, Y(460));
      g.addColorStop(0, 'rgb(120,90,70)'); g.addColorStop(0.45, 'rgb(104,76,58)'); g.addColorStop(1, 'rgb(80,58,44)');
      x.fillStyle = g; poly(x, [[X(-470), Y(0)], [X(BIG), Y(0)], [X(BIG), Y(BIG)], [X(-BIG), Y(BIG)], [X(-BIG), Y(260)]]); x.fill();
      const bottom = 900, k = (bottom + 300) / 300;
      for (let i = -12; i <= 12; i++) {
        const xa = X(i * 64 - 40), xb = X((i + 1) * 64 - 40);
        const pa = [vp[0] + (xa - vp[0]) * k, Y(bottom)], pb = [vp[0] + (xb - vp[0]) * k, Y(bottom)];
        const pk = PLANK[i + 12];
        x.fillStyle = pk.v < 0.5 ? rgba([60, 36, 24], 0.06 + pk.v * 0.1) : rgba([200, 160, 120], (pk.v - 0.5) * 0.12);
        poly(x, [[xa, Y(0)], [xb, Y(0)], pb, pa]); x.fill();
        x.strokeStyle = 'rgba(40,24,16,0.22)'; x.lineWidth = 1.2 * u;
        x.beginPath(); x.moveTo(xa, Y(0)); x.lineTo(pa[0], pa[1]); x.stroke();
        // 板の継ぎ目
        const sy = 30 + pk.seam * 0.9, t = (sy + 300) / 300;
        x.beginPath(); x.moveTo(vp[0] + (xa - vp[0]) * t, Y(sy)); x.lineTo(vp[0] + (xb - vp[0]) * t, Y(sy)); x.stroke();
      }
      g = x.createLinearGradient(0, Y(0), 0, Y(60)); g.addColorStop(0, 'rgba(20,12,10,0.45)'); g.addColorStop(1, 'rgba(20,12,10,0)');
      x.fillStyle = g; x.fillRect(X(-470), Y(0), BIG * u, 60 * u);
      // 幅木
      x.fillStyle = 'rgb(168,158,148)'; x.fillRect(X(-470), Y(-18), BIG * u, 18 * u);
      x.fillStyle = 'rgba(255,250,240,0.2)'; x.fillRect(X(-470), Y(-18), BIG * u, 2.5 * u);
      g = x.createLinearGradient(0, Y(-80), 0, Y(-18)); g.addColorStop(0, 'rgba(30,20,20,0)'); g.addColorStop(1, 'rgba(30,20,20,0.22)');
      x.fillStyle = g; x.fillRect(X(-470), Y(-80), BIG * u, 62 * u);
      // 窓（深い窓枠）
      x.fillStyle = 'rgb(214,206,196)'; x.fillRect(X(WIN.x0 - 18), Y(WIN.y0 - 18), (WIN.x1 - WIN.x0 + 36) * u, (WIN.y1 - WIN.y0 + 18) * u);
      x.fillStyle = 'rgb(150,142,136)'; x.fillRect(X(WIN.x0), Y(WIN.y0), (WIN.x1 - WIN.x0) * u, (WIN.y1 - WIN.y0) * u);
      g = x.createLinearGradient(X(WIN.x0), 0, X(WIN.x0 + 26), 0); g.addColorStop(0, 'rgba(60,50,56,0.45)'); g.addColorStop(1, 'rgba(60,50,56,0)');
      x.fillStyle = g; x.fillRect(X(WIN.x0), Y(WIN.y0), 26 * u, (WIN.y1 - WIN.y0) * u);
      x.fillStyle = 'rgb(222,214,204)'; x.fillRect(X(WIN.x0 - 30), Y(WIN.y1), (WIN.x1 - WIN.x0 + 60) * u, 12 * u);
      g = x.createLinearGradient(0, Y(WIN.y1 + 12), 0, Y(WIN.y1 + 40)); g.addColorStop(0, 'rgba(30,20,20,0.35)'); g.addColorStop(1, 'rgba(30,20,20,0)');
      x.fillStyle = g; x.fillRect(X(WIN.x0 - 30), Y(WIN.y1 + 12), (WIN.x1 - WIN.x0 + 60) * u, 28 * u);
      if (P.calendar) calendar(x, L, a);
      if (P.shelf) shelf(x, L);
      if (!P.noLamp) lampTable(x, L);
      cushion(x, L);
    }

    function lampTable(x, L) {
      const u = L.u, X = (v) => L.cx + v * u, Y = (v) => L.hy + v * u, tx = LAMP.x;
      glow(x, X(tx), Y(50), 120 * u, [20, 12, 10], 0.55, 0.22);
      let g = x.createLinearGradient(X(tx - 9), 0, X(tx + 9), 0); g.addColorStop(0, 'rgb(70,50,40)'); g.addColorStop(0.5, 'rgb(104,76,58)'); g.addColorStop(1, 'rgb(60,42,34)');
      x.fillStyle = g; x.fillRect(X(tx - 8), Y(LAMP.table), 16 * u, (48 - LAMP.table) * u);
      x.fillStyle = 'rgb(76,54,42)'; x.beginPath(); x.ellipse(X(tx), Y(48), 50 * u, 9 * u, 0, 0, TAU); x.fill();
      x.fillStyle = 'rgb(92,66,50)'; x.beginPath(); x.ellipse(X(tx), Y(LAMP.table + 6), 88 * u, 15 * u, 0, 0, TAU); x.fill();
      g = x.createRadialGradient(X(tx - 20), Y(LAMP.table - 6), 0, X(tx), Y(LAMP.table), 90 * u);
      g.addColorStop(0, 'rgb(150,112,86)'); g.addColorStop(1, 'rgb(118,86,66)');
      x.fillStyle = g; x.beginPath(); x.ellipse(X(tx), Y(LAMP.table), 86 * u, 13 * u, 0, 0, TAU); x.fill();
      x.fillStyle = 'rgb(176,166,154)'; x.beginPath(); x.ellipse(X(tx), Y(LAMP.table - 6), 24 * u, 7 * u, 0, 0, TAU); x.fill();
      x.fillRect(X(tx - 3.5), Y(LAMP.bot), 7 * u, (LAMP.table - 8 - LAMP.bot) * u);
      x.fillStyle = 'rgb(226,212,190)'; poly(x, [[X(tx - LAMP.tw), Y(LAMP.top)], [X(tx + LAMP.tw), Y(LAMP.top)], [X(tx + LAMP.bw), Y(LAMP.bot)], [X(tx - LAMP.bw), Y(LAMP.bot)]]); x.fill();
      x.fillStyle = 'rgb(118,74,66)'; x.fillRect(X(tx + 24), Y(LAMP.table - 16), 46 * u, 10 * u);
      x.fillStyle = 'rgb(212,202,184)'; x.fillRect(X(tx + 26), Y(LAMP.table - 14), 42 * u, 3 * u);
    }

    function pillowPath(x, X, Y, cx, cy, hf, hn, hd, bul) {
      const P = [[cx - hf, cy - hd], [cx + hf, cy - hd], [cx + hn, cy + hd], [cx - hn, cy + hd]];
      x.beginPath(); x.moveTo(X(P[0][0]), Y(P[0][1]));
      for (let i = 0; i < 4; i++) {
        const A = P[i], B = P[(i + 1) % 4], dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy), nx = dy / l, ny = -dx / l;
        const k = i % 2 ? bul * 0.55 : bul;
        x.bezierCurveTo(X(A[0] + dx * 0.28 + nx * k), Y(A[1] + dy * 0.28 + ny * k), X(A[0] + dx * 0.72 + nx * k), Y(A[1] + dy * 0.72 + ny * k), X(B[0]), Y(B[1]));
      }
      x.closePath();
    }
    function cushion(x, L) {
      const u = L.u, X = (v) => L.cx + v * u, Y = (v) => L.hy + v * u, c = CUSH;
      glow(x, X(c.x), Y(c.y + c.h + 10), 240 * u, [14, 8, 8], 0.8, 0.26);
      // 側面
      let g = x.createLinearGradient(X(c.x - 170), 0, X(c.x + 170), 0);
      g.addColorStop(0, 'rgb(70,64,78)'); g.addColorStop(0.4, 'rgb(108,102,118)'); g.addColorStop(0.7, 'rgb(100,94,110)'); g.addColorStop(1, 'rgb(64,58,72)');
      x.fillStyle = g; pillowPath(x, X, Y, c.x, c.y + c.h, 130, 160, 50, 22); x.fill();
      // 上面（ふっくらした四角い座布団）
      g = x.createRadialGradient(X(c.x - 30), Y(c.y - 14), 8 * u, X(c.x), Y(c.y), 190 * u);
      g.addColorStop(0, 'rgb(184,178,186)'); g.addColorStop(0.5, 'rgb(160,154,166)'); g.addColorStop(0.85, 'rgb(128,122,136)'); g.addColorStop(1, 'rgb(104,98,112)');
      x.fillStyle = g; pillowPath(x, X, Y, c.x, c.y, 126, 156, 48, 14); x.fill();
      // ふちのふくらみ（光る側）
      x.save(); pillowPath(x, X, Y, c.x, c.y, 126, 156, 48, 14); x.clip();
      x.strokeStyle = 'rgba(214,208,220,0.35)'; x.lineWidth = 10 * u; pillowPath(x, X, Y, c.x, c.y - 3, 118, 146, 42, 10); x.stroke();
      x.restore();
      x.strokeStyle = 'rgba(70,52,48,0.35)'; x.lineWidth = 2.2 * u; pillowPath(x, X, Y, c.x, c.y, 126, 156, 48, 14); x.stroke();
      // くぼみ（まだ残っている形）と、真ん中のとじ糸
      glow(x, X(c.x + 4), Y(c.y + 2), 112 * u, [76, 70, 86], 0.6, 0.34);
      x.strokeStyle = 'rgba(226,220,232,0.24)'; x.lineWidth = 5 * u;
      x.beginPath(); x.ellipse(X(c.x + 4), Y(c.y + 4), 92 * u, 27 * u, 0, 0.35, Math.PI - 0.35); x.stroke();
      // たたんだ毛布（奥の右の角にかけてある）
      g = x.createLinearGradient(0, Y(c.y - 64), 0, Y(c.y + 12));
      g.addColorStop(0, 'rgb(168,132,138)'); g.addColorStop(1, 'rgb(118,88,98)');
      x.fillStyle = g;
      x.beginPath(); x.moveTo(X(70), Y(c.y - 54)); x.bezierCurveTo(X(120), Y(c.y - 76), X(184), Y(c.y - 64), X(176), Y(c.y - 24));
      x.bezierCurveTo(X(172), Y(c.y + 4), X(144), Y(c.y + 14), X(118), Y(c.y + 2)); x.bezierCurveTo(X(96), Y(c.y - 8), X(72), Y(c.y - 22), X(64), Y(c.y - 36)); x.closePath(); x.fill();
      x.lineCap = 'round';
      x.strokeStyle = 'rgba(70,44,54,0.35)'; x.lineWidth = 3 * u;
      x.beginPath(); x.moveTo(X(88), Y(c.y - 42)); x.bezierCurveTo(X(124), Y(c.y - 48), X(156), Y(c.y - 34), X(166), Y(c.y - 12)); x.stroke();
      x.strokeStyle = 'rgba(240,210,214,0.3)'; x.lineWidth = 4 * u;
      x.beginPath(); x.moveTo(X(82), Y(c.y - 52)); x.bezierCurveTo(X(124), Y(c.y - 66), X(164), Y(c.y - 56), X(174), Y(c.y - 32)); x.stroke();
    }

    function calendar(x, L, a) {
      const u = L.u, X = (v) => L.cx + v * u, Y = (v) => L.hy + v * u;
      const x0 = -20, x1 = 96, y0 = -420, y1 = -268;
      const page = (back) => {
        x.fillStyle = back ? 'rgb(196,190,180)' : 'rgb(230,224,214)';
        x.fillRect(X(x0), Y(y0), (x1 - x0) * u, (y1 - y0) * u);
        if (back) return;
        x.fillStyle = 'rgb(170,104,92)'; x.fillRect(X(x0), Y(y0), (x1 - x0) * u, 22 * u);
        x.strokeStyle = 'rgba(90,80,80,0.3)'; x.lineWidth = 1 * u;
        for (let r = 0; r < 6; r++) { x.beginPath(); x.moveTo(X(x0 + 8), Y(y0 + 34 + r * 20)); x.lineTo(X(x1 - 8), Y(y0 + 34 + r * 20)); x.stroke(); }
        for (let cc = 1; cc < 7; cc++) { x.beginPath(); x.moveTo(X(x0 + 8 + cc * 14.3), Y(y0 + 34)); x.lineTo(X(x0 + 8 + cc * 14.3), Y(y0 + 134)); x.stroke(); }
      };
      glow(x, X((x0 + x1) / 2 + 6), Y((y0 + y1) / 2 + 8), 110 * u, [30, 24, 30], 0.5, 1.3);
      page(false);
      // めくれる一枚（10 秒ごとに、4 秒かけてゆっくり）
      const e = wrap(a * MS, 0, 10), q = ss(0.5, 4.5, e);
      if (q > 0 && q < 1) {
        const sc = Math.cos(q * Math.PI);
        x.save(); x.translate(0, Y(y0)); x.scale(1, Math.abs(sc) < 0.01 ? 0.01 : sc); x.translate(0, -Y(y0));
        x.globalAlpha = 1 - q * 0.6; page(sc < 0); x.restore(); x.globalAlpha = 1;
      }
      x.fillStyle = 'rgb(70,64,64)';
      for (let i = 0; i < 6; i++) x.fillRect(X(x0 + 12 + i * 19), Y(y0 - 5), 3 * u, 10 * u);
    }

    function shelf(x, L) {
      const u = L.u, X = (v) => L.cx + v * u, Y = (v) => L.hy + v * u;
      const board = (y) => {
        glow(x, X(220), Y(y + 18), 120 * u, [30, 22, 22], 0.5, 0.18);
        x.fillStyle = 'rgb(150,118,94)'; x.fillRect(X(120), Y(y), 200 * u, 10 * u);
        x.fillStyle = 'rgba(255,240,220,0.22)'; x.fillRect(X(120), Y(y), 200 * u, 2 * u);
      };
      const bottle = (bx, h, col) => {
        x.fillStyle = rgba(col, 1); x.fillRect(X(bx), Y(-300 - h), 24 * u, h * u);
        x.fillStyle = 'rgba(255,255,255,0.28)'; x.fillRect(X(bx + 4), Y(-300 - h + 6), 4 * u, (h - 12) * u);
        x.fillStyle = 'rgb(226,222,214)'; x.fillRect(X(bx + 3), Y(-300 - h - 9), 18 * u, 10 * u);
        x.fillStyle = 'rgb(232,226,214)'; x.fillRect(X(bx + 2), Y(-300 - h * 0.62), 20 * u, h * 0.3 * u);
      };
      bottle(140, 44, [150, 96, 58]); bottle(172, 52, [132, 84, 54]); bottle(204, 38, [170, 120, 70]);
      x.fillStyle = 'rgb(222,218,208)'; x.fillRect(X(240), Y(-334), 60 * u, 34 * u);
      x.fillStyle = 'rgba(120,150,160,0.6)'; x.fillRect(X(240), Y(-322), 60 * u, 6 * u);
      board(-300);
      x.fillStyle = 'rgb(196,186,170)'; x.fillRect(X(140), Y(-222), 70 * u, 32 * u);
      x.fillStyle = 'rgb(170,150,140)'; x.fillRect(X(222), Y(-212), 82 * u, 22 * u);
      x.fillStyle = 'rgb(150,170,170)'; x.fillRect(X(226), Y(-232), 74 * u, 20 * u);
      board(-190);
    }

    function lights(lx, L, a, P, bg) {
      const u = L.u, X = (v) => L.cx + v * u, Y = (v) => L.hy + v * u;
      lx.globalCompositeOperation = 'lighter';
      const wc = [(WIN.x0 + WIN.x1) / 2, (WIN.y0 + WIN.y1) / 2];
      if (P.win > 0) {
        glow(lx, X(wc[0]), Y(wc[1]), 720 * u, P.winCol, 0.42 * P.win);
        glow(lx, X(wc[0] + 60), Y(70), 420 * u, P.winCol, 0.3 * P.win, 0.4);
      }
      if (P.lamp > 0) {
        const lc = P.lampCol || [255, 176, 108], lp = [LAMP.x, (LAMP.top + LAMP.bot) / 2];
        glow(lx, X(lp[0]), Y(lp[1]), 300 * u, lc, 0.95 * P.lamp);
        glow(lx, X(lp[0]), Y(lp[1]), 820 * u, lc, 0.55 * P.lamp);
        glow(lx, X(lp[0]), Y(-90), 260 * u, lc, 0.6 * P.lamp, 1.1);
        glow(lx, X(lp[0]), Y(-340), 200 * u, lc, 0.4 * P.lamp, 1.3);
        glow(lx, X(lp[0] - 60), Y(60), 380 * u, lc, 0.45 * P.lamp, 0.35);
      }
      const beamCol = beamColor(P);
      if (beamCol) {
        for (const pn of PANES) {
          const q = [projPt(pn[0], pn[1], bg), projPt(pn[2], pn[1], bg), projPt(pn[2], pn[3], bg), projPt(pn[0], pn[3], bg)];
          const ccx = (q[0][0] + q[2][0]) / 2, ccy = (q[0][1] + q[2][1]) / 2;
          for (const [sc, al] of [[1.34, 0.06], [1.22, 0.1], [1.12, 0.14], [1.04, 0.2], [0.96, 0.28]]) {
            lx.fillStyle = rgba(beamCol, al);
            poly(lx, q.map((p) => [X(ccx + (p[0] - ccx) * sc), Y(ccy + (p[1] - ccy) * sc)])); lx.fill();
          }
        }
        const c0 = projPt(wc[0], wc[1], bg);
        glow(lx, X(c0[0]), Y(c0[1]), 560 * u, beamCol, 0.3, 0.55);
      }
      if (P.presence > 0) glow(lx, X(CUSH.x), Y(CUSH.y - 20), 440 * u, P.presCol || [255, 186, 116], 0.3 * P.presence);
      if (P.second > 0) glow(lx, X(SECOND.x), Y(SECOND.y), 260 * u, [150, 220, 230], 0.42 * P.second);
      if (P.dent > 0) glow(lx, X(CUSH.x), Y(CUSH.y - 10), 230 * u, [255, 200, 140], 0.35 * P.dent, 0.6);
      // 上へいくほど暗く
      lx.globalCompositeOperation = 'multiply';
      const g = lx.createLinearGradient(0, Y(-700), 0, Y(-200));
      g.addColorStop(0, 'rgb(90,90,100)'); g.addColorStop(1, 'rgb(255,255,255)');
      lx.fillStyle = g; lx.fillRect(X(-4000), Y(-4000), 8000 * u, 3800 * u);
      lx.globalCompositeOperation = 'source-over';
    }
    function beamColor(P) { return P.sun > 0 ? scl(P.sunCol, P.sun) : P.moon > 0 ? scl(P.moonCol, P.moon * 0.8) : null; }

    function windowView(x, L, a, P) {
      const u = L.u, X = (v) => L.cx + v * u, Y = (v) => L.hy + v * u;
      const gx = X(WIN.x0 + 13), gy = Y(WIN.y0 + 13), gw = (WIN.x1 - WIN.x0 - 26) * u, gh = (WIN.y1 - WIN.y0 - 26) * u;
      x.save(); x.beginPath(); x.rect(gx, gy, gw, gh); x.clip();
      const sky = P.sky;
      let g = x.createLinearGradient(0, gy, 0, gy + gh);
      g.addColorStop(0, rgba(sky[0], 1)); g.addColorStop(0.6, rgba(sky[1], 1)); g.addColorStop(1, rgba(sky[2], 1));
      x.fillStyle = g; x.fillRect(gx, gy, gw, gh);
      if (P.trees) for (let i = 0; i < 16; i++) { const t = TREES[i]; sprE(x, SP.dark, gx + t.nx * gw, gy + (0.45 + t.ny * 0.6) * gh, t.r * u * 0.6, t.r * u * 0.45, P.trees * 0.5); }
      x.globalCompositeOperation = 'lighter';
      if (P.skyGlow) glow(x, gx + gw * (P.sunX == null ? 0.3 : P.sunX), gy + gh * 0.7, gw * 1.1, P.skyGlow, 0.6 * (P.sun || 0.6));
      if (P.view === 'night') {
        for (let i = 0; i < 60; i++) { const b = FAR[i]; spr(x, SP[b.col] || SP.warm, gx + ((b.nx + 0.1) / 1.2) * gw, gy + (0.55 + (b.ny - 0.56) * 1.6) * gh, b.r * u * 1.4, b.a * 0.7); }
        for (let i = 0; i < 14; i++) { const b = MID[i]; spr(x, BK[b.col], gx + ((b.nx + 0.15) / 1.3) * gw, gy + (0.4 + b.ny * 0.5) * gh, b.r * u * 0.45, b.a * 0.8); }
      }
      x.globalCompositeOperation = 'source-over';
      if (P.rain > 0) {
        streaks(x, gx, gy, gw, gh, a, u * 0.6, P.rain * 0.8);
        simpleDrops(x, gx, gy, gw, gh, a, u * 0.6, { tint: P.view === 'night' ? 'cool' : 'pale', density: 1.4 * P.rain, slide: 4, size: 0.9 });
      }
      x.restore();
      // 窓の桟（逆光で暗い）
      const fc = rgba(P.frameCol || mixc([26, 22, 30], P.amb, 0.45), 1);
      x.fillStyle = fc;
      x.fillRect(X(WIN.mx - 6), Y(WIN.y0), 12 * u, (WIN.y1 - WIN.y0) * u);
      x.fillRect(X(WIN.x0), Y(WIN.my - 6), (WIN.x1 - WIN.x0) * u, 12 * u);
      x.lineWidth = 13 * u; x.strokeStyle = fc; x.strokeRect(X(WIN.x0 + 6.5), Y(WIN.y0 + 6.5), (WIN.x1 - WIN.x0 - 13) * u, (WIN.y1 - WIN.y0 - 13) * u);
      // 桟のふちに回りこむ光
      x.globalCompositeOperation = 'lighter';
      x.fillStyle = rgba(sky[1], 0.25);
      x.fillRect(X(WIN.mx - 6), Y(WIN.y0), 1.6 * u, (WIN.y1 - WIN.y0) * u); x.fillRect(X(WIN.mx + 4.4), Y(WIN.y0), 1.6 * u, (WIN.y1 - WIN.y0) * u);
      x.fillRect(X(WIN.x0), Y(WIN.my + 4.4), (WIN.x1 - WIN.x0) * u, 1.6 * u);
      glow(x, X(WIN.mx), Y(WIN.my), 260 * u, sky[2], 0.12 * (P.win || 0.5));
      x.globalCompositeOperation = 'source-over';
    }
    // 窓の左にかかる薄いカーテン（向こうの光を透かす）
    function curtain(x, L, a, P) {
      const u = L.u, X = (v) => L.cx + v * u, Y = (v) => L.hy + v * u;
      const x0 = WIN.x0 - 64, x1 = WIN.x0 + 44, y0 = WIN.y0 - 40, y1 = -40;
      const sway = Math.sin(a * 0.12 * MS) * 3;
      const lit = clamp((P.win || 0) * (P.sun > 0 ? 1.2 : 0.7), 0, 1);
      const base = mixc(mixc([40, 36, 44], P.amb, 0.6), [255, 246, 230], lit * 0.75);
      for (let i = 0; i < 7; i++) {
        const fx = x0 + (i + 0.5) * (x1 - x0) / 7 + Math.sin(i * 1.7) * 4;
        const w = (x1 - x0) / 7 * 1.3;
        const g = x.createLinearGradient(X(fx - w / 2), 0, X(fx + w / 2), 0);
        const c1 = scl(base, 0.72), c2 = base;
        g.addColorStop(0, rgba(c1, 0)); g.addColorStop(0.5, rgba(c2, 0.32 + 0.12 * (i % 2))); g.addColorStop(1, rgba(c1, 0));
        x.fillStyle = g;
        x.beginPath(); x.moveTo(X(fx - w / 2), Y(y0)); x.lineTo(X(fx + w / 2), Y(y0));
        x.lineTo(X(fx + w / 2 + sway * (1 + i * 0.2)), Y(y1)); x.lineTo(X(fx - w / 2 + sway * (1 + i * 0.2)), Y(y1)); x.closePath(); x.fill();
      }
      x.fillStyle = rgba(mixc([30, 26, 30], P.amb, 0.5), 1); x.fillRect(X(WIN.x0 - 90), Y(WIN.y0 - 48), (WIN.x1 - WIN.x0 + 180) * u, 6 * u);
    }
    function lampGlow(x, L, P) {
      const u = L.u, X = (v) => L.cx + v * u, Y = (v) => L.hy + v * u, tx = LAMP.x;
      const g = x.createLinearGradient(0, Y(LAMP.top), 0, Y(LAMP.bot));
      g.addColorStop(0, rgba([255, 226, 186], 0.8 * P.lamp)); g.addColorStop(1, rgba([255, 200, 130], 0.96 * P.lamp));
      x.fillStyle = g; poly(x, [[X(tx - LAMP.tw), Y(LAMP.top)], [X(tx + LAMP.tw), Y(LAMP.top)], [X(tx + LAMP.bw), Y(LAMP.bot)], [X(tx - LAMP.bw), Y(LAMP.bot)]]); x.fill();
      x.globalCompositeOperation = 'lighter';
      glow(x, X(tx), Y(LAMP.bot), 80 * u, [255, 236, 190], 0.6 * P.lamp, 0.2);
      x.globalCompositeOperation = 'source-over';
    }

    // 「君」：顔も耳もしっぽもない、丸まった光。ゆっくり息をしている。
    function presence(x, cx, cy, u, a, amt, turn, leave) {
      // 最後に、光が選んだ「君」の姿になる（ふりかえる turn に合わせて）
      // leave（0〜1）：最後に、光の粒になって、ゆっくりほどけていく
      leave = leave || 0;
      const PETS = G.YS_PETS, petAmt = PET && PETS ? ss(0.0, 0.5, turn) : 0;
      if (petAmt > 0) amt *= 1 - 0.78 * petAmt;
      presenceLight(x, cx, cy, u, a, amt * (1 - leave), turn);
      if (leave > 0 && leave < 1) {
        // ほどけていく光の粒（体のあたりから、ゆっくり上へ）
        const k = Math.sin(leave * Math.PI);
        x.save(); x.globalCompositeOperation = 'lighter';
        glow(x, cx - 10 * u, cy - 14 * u, 240 * u, [255, 214, 160], 0.22 * k * sceneW, 0.55);
        for (let i = 0; i < 34; i++) {
          const f = FLOAT[i], st = f.c * 0.45, e = clamp((leave - st) / 0.55, 0, 1);
          if (e <= 0 || e >= 1) continue;
          const px = cx + (f.nx - 0.5) * 300 * u + Math.sin(e * 3 + f.ph) * 14 * u, py = cy + (f.ny - 0.6) * 60 * u - e * (120 + f.vy * 18) * u;
          spr(x, f.z > 0.5 ? SP.gold : SP.white, px, py, (2.4 + f.r * 0.5) * u, Math.min(1, Math.sin(e * Math.PI) * (0.7 + f.a)) * sceneW);
        }
        x.restore();
      }
      if (petAmt > 0) {
        const pa = petAmt * clamp(amt / Math.max(0.05, 1 - 0.78 * petAmt), 0, 1) * sceneW * (1 - ss(0, 0.8, leave));
        x.save(); x.globalCompositeOperation = 'screen';
        glow(x, cx - 20 * u, cy - 10 * u, 300 * u, [255, 190, 130], 0.32 * pa, 0.5);
        x.restore();
        // 姿そのものは、光のにじみをかけたあとで、くっきり描く（R.render の最後）
        const m = x.getTransform();
        const spec = { m, cx: cx - 14 * u, cy: cy - PET_UP * u, s: 166 * u, t: a * MS, o: { sp: PET.sp, br: PET.br, col: PET.col, pat: PET.pat, pc: PET.pc, look: ss(0.3, 1, turn), alpha: pa, tint: [255, 196, 140] } };
        if (pa > 0.004 && (!petDraw || pa > petDraw.o.alpha)) petDraw = spec;
        else if (!petWarm) { spec.o.warm = true; petWarm = spec; }
      } else if (PET && PETS && amt > 0 && !petWarm) {
        // まだ姿は見せないが、絵だけ先に用意しておく（あらわれるときに、つかえないように）
        const m = x.getTransform();
        petWarm = { m, cx: cx - 14 * u, cy: cy - PET_UP * u, s: 166 * u, t: a * MS, o: { sp: PET.sp, br: PET.br, col: PET.col, pat: PET.pat, pc: PET.pc, look: 0, alpha: 0, warm: true } };
      }
    }
    // 光の足あと：座布団から、窓の光のほうへ、ひとつずつ（k 0〜1）
    function pawTrail(x, X, Y, u, a, k) {
      if (k <= 0) return;
      // クッションから、左へまわりこんで、朝の窓の下へ（ゆるい曲線）
      const N = 8, P0 = [CUSH.x - 112, CUSH.y + 14], P1 = [-330, 104], P2 = [WIN.mx + 10, 26];
      const bz = (v, i) => (1 - v) * (1 - v) * P0[i] + 2 * (1 - v) * v * P1[i] + v * v * P2[i];
      x.save();
      for (let i = 0; i < N; i++) {
        const e = k * (N + 3) - i;
        if (e <= 0) continue;
        const al = ss(0, 0.6, e) * (1 - 0.55 * ss(3, 7, e));
        if (al <= 0.01) continue;
        const v = (i + 0.5) / N, px = bz(v, 0), py = bz(v, 1);
        const dx = bz(Math.min(1, v + 0.02), 0) - bz(Math.max(0, v - 0.02), 0), dy = bz(Math.min(1, v + 0.02), 1) - bz(Math.max(0, v - 0.02), 1);
        const ang = Math.atan2(dy, dx), side = i % 2 ? 1 : -1;
        const sc = 0.7 + 0.3 * clamp((py - P2[1]) / (P0[1] - P2[1]), 0, 1);
        const qx = px + Math.cos(ang + Math.PI / 2) * side * 11 * sc, qy = py + Math.sin(ang + Math.PI / 2) * side * 5 * sc;
        const s = 18 * sc * u, cxp = X(qx), cyp = Y(qy), fl = 0.55; // 床の上なので、たてにつぶす
        x.globalCompositeOperation = 'lighter';
        glow(x, cxp, cyp, 64 * sc * u, [255, 214, 160], 0.4 * al, 0.45);
        x.globalCompositeOperation = 'source-over';
        // 肉球（大きいひとつ＋指の4つ）。やわらかい金色
        const fx = Math.cos(ang), fy = Math.sin(ang) * fl;
        x.globalAlpha = 0.85 * al; x.fillStyle = 'rgb(255,232,186)';
        x.beginPath(); x.ellipse(cxp - fx * s * 0.25, cyp - fy * s * 0.25, s * 0.62, s * 0.62 * fl * 0.95, 0, 0, TAU); x.fill();
        for (let t2 = 0; t2 < 4; t2++) {
          const ta = -0.95 + t2 * 0.633, ca = Math.cos(ta), sa = Math.sin(ta);
          const ox = (fx * ca - Math.sin(ang) * sa) * s * 0.92, oy = (Math.sin(ang) * ca + Math.cos(ang) * sa) * s * 0.92 * fl;
          x.beginPath(); x.ellipse(cxp + ox, cyp + oy, s * 0.24, s * 0.24 * fl * 1.1, 0, 0, TAU); x.fill();
        }
        x.globalAlpha = 1;
        x.globalCompositeOperation = 'lighter';
        sprE(x, SP.white, cxp - fx * s * 0.25, cyp - fy * s * 0.25, s * 0.42, s * 0.42 * fl, 0.45 * al);
      }
      // 足あとの先で、ひとつの光が、窓の光にとけていく
      const fe = ss(0.78, 1, k) * (1 - ss(0.96, 1, k) * 0.6);
      x.globalCompositeOperation = 'lighter';
      if (fe > 0) { glow(x, X(P2[0]), Y(P2[1] - 8), 90 * u, [255, 236, 200], 0.3 * fe, 0.5); sprE(x, SP.white, X(P2[0]), Y(P2[1] - 6), 10 * u, 8 * u, 0.6 * fe); }
      x.restore();
    }
    function presenceLight(x, cx, cy, u, a, amt, turn) {
      const br = Math.sin(a * MS * TAU / 4.8);
      const sy = 1 + 0.05 * br, sx = 1 + 0.012 * br;
      const PW = 160, PH = 88, k = PW / 400; // 1 px = 2.5u
      const P = buf('pres', PW, PH), px = P.getContext('2d');
      reset(px); px.clearRect(0, 0, PW, PH);
      const ox = PW / 2, oy = PH * 0.56;
      // 体（丸まったかたまり）
      let g = px.createRadialGradient(ox + 10 * k, oy - 8 * k, 0, ox, oy, 125 * k);
      g.addColorStop(0, 'rgba(255,214,150,0.9)'); g.addColorStop(0.5, 'rgba(255,176,100,0.75)'); g.addColorStop(0.85, 'rgba(236,124,64,0.45)'); g.addColorStop(1, 'rgba(220,100,56,0.25)');
      px.fillStyle = g;
      px.beginPath(); px.ellipse(ox + 12 * k, oy, 112 * k, 44 * k, -0.03, 0, TAU); px.fill();
      // 先のほう（内側にしまわれて、ふりかえると持ちあがる）
      const hx = ox - (72 + turn * 14) * k, hy = oy + (8 - turn * 26) * k, hr = (36 + turn * 5) * k;
      g = px.createRadialGradient(hx + 6 * k, hy - 6 * k, 0, hx, hy, hr * 1.3);
      g.addColorStop(0, 'rgba(255,222,164,0.95)'); g.addColorStop(0.6, 'rgba(255,184,110,0.8)'); g.addColorStop(1, 'rgba(236,132,70,0.35)');
      px.fillStyle = g; px.beginPath(); px.ellipse(hx, hy, hr * 1.15, hr * 0.95, -0.2 * turn, 0, TAU); px.fill();
      // 丸まりの内側の溝（光が少しやわらぐところ）
      px.globalCompositeOperation = 'destination-out'; px.lineCap = 'round';
      px.strokeStyle = 'rgba(0,0,0,0.55)'; px.lineWidth = 9 * k;
      px.beginPath(); px.moveTo(hx + 34 * k, hy - 30 * k); px.quadraticCurveTo(hx + 50 * k, hy + 4 * k, hx + 26 * k, hy + 34 * k); px.stroke();
      px.strokeStyle = 'rgba(0,0,0,0.25)'; px.lineWidth = 7 * k;
      px.beginPath(); px.moveTo(ox + 20 * k, oy + 30 * k); px.quadraticCurveTo(ox + 70 * k, oy + 26 * k, ox + 104 * k, oy + 6 * k); px.stroke();
      px.globalCompositeOperation = 'source-over';
      // 背中のふちの光
      px.globalCompositeOperation = 'lighter'; px.strokeStyle = 'rgba(255,240,210,0.5)'; px.lineWidth = 3 * k;
      px.beginPath(); px.ellipse(ox + 12 * k, oy + 2 * k, 106 * k, 40 * k, -0.03, Math.PI * 1.08, Math.PI * 1.9); px.stroke();
      px.globalCompositeOperation = 'source-over';
      // ぼかす（小さく縮めてから戻す）
      const P3 = buf('pres3', PW / 5, PH / 5), p3 = P3.getContext('2d');
      reset(p3); p3.clearRect(0, 0, P3.width, P3.height); p3.drawImage(P, 0, 0, P3.width, P3.height);
      const P2 = buf('pres2', PW / 2, PH / 2), p2 = P2.getContext('2d');
      reset(p2); p2.clearRect(0, 0, P2.width, P2.height); p2.drawImage(P3, 0, 0, P2.width, P2.height);
      const P1 = buf('pres1', PW / 2, PH / 2), p1 = P1.getContext('2d');
      reset(p1); p1.clearRect(0, 0, P1.width, P1.height); p1.drawImage(P, 0, 0, P1.width, P1.height);
      x.save(); x.globalCompositeOperation = 'screen';
      glow(x, cx, cy, 340 * u, [255, 150, 70], 0.2 * amt * (0.92 + 0.08 * br), 0.45);
      const w = 400 * u * sx, h = PH / k * u * sy, left = cx - w / 2, top = cy - (oy / k) * u * sy;
      x.globalAlpha = clamp(0.7 * amt, 0, 1); x.drawImage(P2, left - 10 * u, top - 6 * u, w + 20 * u, h + 12 * u);
      x.globalAlpha = clamp(0.55 * amt, 0, 1); x.drawImage(P1, left, top, w, h);
      x.globalCompositeOperation = 'lighter';
      sprE(x, SP.gold, cx + 10 * u, cy - 2 * u, 120 * u * sx, 40 * u * sy, amt * 0.12 * (0.9 + 0.1 * br));
      const hxs = cx - (72 + turn * 14) * u, hys = cy + (8 - turn * 26) * u;
      sprE(x, SP.warm, hxs, hys, 54 * u, 46 * u * sy, amt * (0.08 + 0.22 * turn));
      if (turn > 0) sprE(x, SP.white, hxs + 4 * u, hys - 4 * u, 26 * u, 22 * u, amt * 0.3 * turn);
      x.restore();
    }
    function second(x, L, a, amt) {
      const u = L.u, X = (v) => L.cx + v * u, Y = (v) => L.hy + v * u;
      const br = 1 + 0.06 * Math.sin(a * MS * TAU / 2.6);
      const cx = X(SECOND.x + Math.sin(a * 0.11 * MS) * 6), cy = Y(SECOND.y + Math.sin(a * 0.7 * MS) * 2.5);
      glow(x, cx, cy, 260 * u * br, [110, 190, 215], 0.14 * amt, 0.55);
      glow(x, cx, cy + 26 * u, 130 * u, [140, 220, 215], 0.1 * amt, 0.22);
      sprE(x, SP.teal, cx, cy, 96 * u * br, 56 * u * br, 0.26 * amt);
      sprE(x, SP.mint, cx - 4 * u, cy - 3 * u, 52 * u * br, 32 * u * br, 0.2 * amt);
    }

    function motes(x, L, a, P, bg) {
      const u = L.u, X = (v) => L.cx + v * u, Y = (v) => L.hy + v * u;
      const amt = P.motes == null ? 1 : P.motes;
      if (amt <= 0) return;
      x.globalCompositeOperation = 'lighter';
      const col = P.sun > 0 ? SP.gold : P.lamp > 0.3 ? SP.warm : SP.cool;
      for (const m of MOTES) {
        const mx = wrap(m.x + m.vx * a * MS + Math.sin(a * 0.13 * MS + m.ph) * 16, -750, 750);
        const my = wrap(m.y + m.vy * a * MS + Math.cos(a * 0.11 * MS + m.ph) * 10, -700, 250);
        let li = 0.04;
        if (P.sun > 0) li += P.sun * inBeam(mx, my, bg);
        if (P.moon > 0) li += P.moon * 0.6 * inBeam(mx, my, bg);
        if (P.lamp > 0) { const dx = mx - LAMP.x, dy = my + 220; li += P.lamp * 0.9 * Math.exp(-(dx * dx + dy * dy) / (280 * 280)); }
        if (P.presence > 0) { const dx = mx - CUSH.x, dy = my - CUSH.y; li += P.presence * 0.6 * Math.exp(-(dx * dx + dy * dy) / (200 * 200)); }
        if (li < 0.06) continue;
        const tw = 0.6 + 0.4 * Math.sin(a * 0.9 * MS + m.ph * 3);
        if (m.z > 0.93) spr(x, col, X(mx), Y(my), (16 + m.s * 18) * u, 0.07 * li * amt);
        else spr(x, col, X(mx), Y(my), (1.5 + m.s * 2.4) * u, Math.min(1, 0.9 * li * tw * amt));
      }
      x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1;
    }

    function room(x, L, a, P) {
      const { W, H, u } = L;
      const X = (v) => L.cx + v * u, Y = (v) => L.hy + v * u;
      const m = camM(L, a, P.camAmt);
      const bg = beamGeom(P);
      // ---- 地の色と光（やわらかく、少しぼけた層）----
      const A = buf('alb', W * 0.44, H * 0.44), ax = A.getContext('2d'), f = A.width / W;
      reset(ax); setM(ax, m, f);
      albedo(ax, L, a, P);
      texture(ax, A.width, A.height, 0.75, Math.max(150, A.width * 0.5));
      const lm = buf('lm', A.width / 2, A.height / 2), lx = lm.getContext('2d');
      reset(lx); lx.fillStyle = rgba(P.amb, 1); lx.fillRect(0, 0, lm.width, lm.height);
      setM(lx, m, lm.width / W);
      lights(lx, L, a, P, bg);
      reset(lx);
      reset(ax);
      ax.globalCompositeOperation = 'multiply'; ax.drawImage(lm, 0, 0, A.width, A.height);
      ax.globalCompositeOperation = 'screen'; ax.globalAlpha = 0.22; ax.drawImage(lm, 0, 0, A.width, A.height);
      reset(ax); setM(ax, m, f);
      windowView(ax, L, a, P);
      curtain(ax, L, a, P);
      if (!P.noLamp && P.lamp > 0) lampGlow(ax, L, P);
      reset(ax);
      reset(x); x.drawImage(A, 0, 0, W, H);
      setM(x, m, 1);
      // ---- 床の映りこみ（つやのある板）----
      x.globalCompositeOperation = 'lighter';
      const gl = P.gloss == null ? 1 : P.gloss;
      const winA = (P.win || 0) * gl;
      if (winA > 0) for (const pn of PANES) {
        const cxp = (pn[0] + pn[2]) / 2, cyp = (pn[1] + pn[3]) / 2, hw = (pn[2] - pn[0]) / 2, hh = (pn[3] - pn[1]) / 2;
        glow(x, X(cxp + 10), Y(-cyp * 0.36 + 6), hw * 1.4 * u, P.sky[2], 0.2 * winA, (hh * 0.5) / hw);
      }
      if (!P.noLamp && P.lamp > 0) glow(x, X(LAMP.x), Y(70), 120 * u, [255, 190, 120], 0.25 * P.lamp * gl, 1.3);
      // ---- 光の筋 ----
      const beamCol = beamColor(P);
      if (beamCol) {
        const ba = (P.sun > 0 ? 0.17 * P.sun : 0.1 * P.moon) * (P.shaft == null ? 1 : P.shaft);
        for (const pn of PANES) {
          const pts = [[pn[0], pn[1]], [pn[2], pn[1]], projPt(pn[2], pn[1], bg), projPt(pn[2], pn[3], bg), projPt(pn[0], pn[3], bg), [pn[0], pn[3]]];
          const e = projPt(pn[0], pn[3], bg);
          const gg = x.createLinearGradient(X(pn[0]), Y(pn[1]), X(e[0]), Y(e[1]));
          gg.addColorStop(0, rgba(beamCol, ba)); gg.addColorStop(0.55, rgba(beamCol, ba * 0.5)); gg.addColorStop(1, rgba(beamCol, ba * 0.12));
          x.fillStyle = gg; x.globalAlpha = 1; poly(x, pts.map((p) => [X(p[0]), Y(p[1])])); x.fill();
        }
      }
      // ---- 光るもの ----
      if (P.dent > 0) glow(x, X(CUSH.x + 4), Y(CUSH.y - 6), 130 * u, [255, 205, 150], 0.3 * P.dent, 0.32);
      if (P.presence > 0) presence(x, X(CUSH.x + 8), Y(CUSH.y - 16), u, a, P.presence, P.turn || 0, P.leave || 0);
      if (P.trail > 0) pawTrail(x, X, Y, u, a, P.trail);
      if (P.second > 0) second(x, L, a, P.second);
      if (P.haze) {
        for (let i = 0; i < 5; i++) {
          const hx = X(-520 + i * 260 + Math.sin(a * 0.02 * MS + i) * 60), hy2 = Y(-240 + Math.cos(a * 0.017 * MS + i * 2) * 60 + (i % 2) * 120);
          glow(x, hx, hy2, 520 * u, P.haze, 0.07, 0.6);
        }
      }
      x.globalCompositeOperation = 'source-over';
      motes(x, L, a, P, bg);
      reset(x);
    }

    // =================================================================
    // 場面
    // =================================================================
    const SKY = {
      night: [[8, 12, 30], [20, 24, 48], [46, 36, 62]],
      after: [[255, 238, 206], [255, 222, 170], [246, 204, 150]],
      dusk: [[70, 58, 112], [214, 118, 98], [255, 172, 108]],
      dawn: [[96, 104, 156], [236, 162, 156], [255, 206, 156]],
      morn: [[150, 186, 222], [214, 222, 226], [250, 232, 200]],
      eve: [[22, 28, 62], [54, 56, 100], [92, 78, 112]],
    };
    function pNight(o) {
      return Object.assign({ amb: [22, 26, 48], lamp: 0, win: 0.5, winCol: [80, 110, 190], moon: 0.75, moonCol: [130, 160, 230], sun: 0, sky: SKY.night, view: 'night', rain: 0.8, presence: 0, motes: 0.7, beamDX: 0.45, beamDrop: 0.42 }, o || {});
    }
    function pGold(o) {
      return Object.assign({ amb: [108, 86, 76], lamp: 0, win: 0.75, winCol: [255, 214, 160], sun: 1, sunCol: [255, 196, 118], sky: SKY.after, view: 'day', trees: 0.35, presence: 1, motes: 1, haze: [255, 200, 130], beamDX: -0.28, beamDrop: 0.4, skyGlow: [255, 240, 200] }, o || {});
    }

    const SCN = {};
    function glassScene(x, L, a, o) {
      const { W, H, u } = L;
      reset(x); cam(x, L, a, 0.5);
      city(x, L, a, o);
      const m = camM(L, a, 0.8); setM(x, m, 1);
      streaks(x, -W * 0.05, 0, W * 1.1, H, a, u, o.streak == null ? 0.5 : o.streak, o.streakCol);
      // 硝子のくもり
      reset(x); x.globalCompositeOperation = 'screen';
      const fg = x.createLinearGradient(0, 0, 0, H); fg.addColorStop(0, rgba(o.fog || [30, 30, 46], 0.25)); fg.addColorStop(1, rgba(o.fog || [30, 30, 46], 0.05));
      x.fillStyle = fg; x.fillRect(0, 0, W, H); reset(x);
      refractDrops(x, L, a, -W * 0.06, -H * 0.06, W * 1.12, H * 1.12, { m, density: o.density || 1, slide: o.slide || 1, lift: o.lift, boost: o.boost, canvas: L.c });
      reset(x);
    }
    SCN.intro = (x, L, a) => {
      const { W, H, u } = L;
      glassScene(x, L, a, { sky: [[5, 7, 18], [16, 16, 36], [40, 26, 42]], lights: 1, haze: [96, 56, 66], density: 1, lift: [20, 14, 24], boost: 0.45 });
      // 部屋の暗がり（窓台と窓枠のかげ）
      let g = x.createLinearGradient(0, H * 0.84, 0, H);
      g.addColorStop(0, 'rgba(5,4,8,0)'); g.addColorStop(0.3, 'rgba(5,4,8,0.92)'); g.addColorStop(1, 'rgba(3,2,5,1)');
      x.fillStyle = g; x.fillRect(0, H * 0.84, W, H * 0.16);
      x.globalCompositeOperation = 'lighter';
      glow(x, W * 0.5, H * 0.895, W * 0.45, [120, 80, 70], 0.1, 0.05);
      x.globalCompositeOperation = 'source-over';
      for (const side of [0, 1]) {
        g = x.createLinearGradient(side ? W : 0, 0, side ? W - 110 * u : 110 * u, 0);
        g.addColorStop(0, 'rgba(4,3,6,0.96)'); g.addColorStop(1, 'rgba(4,3,6,0)');
        x.fillStyle = g; x.fillRect(side ? W - 110 * u : 0, 0, 110 * u, H);
      }
      return { tint: [60, 90, 170], ta: 0.2, lift: [8, 10, 22], la: 0.5, hi: [255, 236, 220], bloom: 1.15, contrast: 0.3 };
    };
    SCN.v1 = (x, L, a, p, lt) => {
      room(x, L, a, pNight({ lamp: 0.25 + 0.75 * ss(1, 8, lt), lampCol: [255, 168, 98], amb: [18, 20, 38], moon: 0.12, win: 0.4, rain: 1, haze: [255, 160, 96], motes: 1 }));
      return { tint: [255, 160, 100], ta: 0.12, lift: [12, 12, 26], la: 0.5, hi: [255, 238, 214], bloom: 1.05, contrast: 0.3 };
    };
    SCN.c1 = (x, L, a) => {
      room(x, L, a, pGold());
      return { tint: [255, 180, 110], ta: 0.2, lift: [36, 22, 14], la: 0.35, hi: [255, 236, 208], bloom: 1.15, contrast: 0.32 };
    };
    let reflCache = null;
    SCN.v2 = (x, L, a) => {
      const { W, H, u } = L;
      const key = W + 'x' + H;
      if (!reflCache || reflCache.key !== key) {
        const rc = buf('refl', W / 2, H / 2), rx = rc.getContext('2d');
        room(rx, layout(rc.width, rc.height), 0, pNight({ lamp: 0.15, moon: 0.2, win: 0.15, rain: 0, motes: 0, camAmt: 0 }));
        reflCache = { key, c: rc };
      }
      glassScene(x, L, a, { sky: [[30, 42, 66], [60, 76, 102], [84, 96, 118]], lights: 0.4, palette: 'pale', noFar: true, haze: [110, 130, 160], trees: 1, treeSpr: SP.dark, bsize: 0.9, noCars: true, streak: 1, streakCol: [210, 225, 245], density: 1.2, slide: 1.3, lift: [8, 10, 16], fog: [60, 70, 90] });
      reset(x); x.globalCompositeOperation = 'screen'; x.globalAlpha = 0.18;
      x.save(); x.translate(W, 0); x.scale(-1, 1); x.drawImage(reflCache.c, 0, 0, W, H); x.restore();
      reset(x);
      // 窓の桟（同じ窓）
      const fc = 'rgb(16,20,30)';
      const mx = L.cx + (L.portrait ? 70 : 150) * u, my = H * 0.38;
      x.fillStyle = fc; x.fillRect(mx - 9 * u, -10, 18 * u, H + 20); x.fillRect(-10, my - 9 * u, W + 20, 18 * u);
      x.globalCompositeOperation = 'lighter'; x.fillStyle = 'rgba(160,180,220,0.14)';
      x.fillRect(mx - 9 * u, -10, 2 * u, H + 20); x.fillRect(-10, my - 9 * u, W + 20, 2 * u);
      x.globalCompositeOperation = 'source-over';
      const g = x.createLinearGradient(0, H * 0.86, 0, H);
      g.addColorStop(0, 'rgba(12,14,22,0)'); g.addColorStop(0.3, 'rgba(12,14,22,0.94)'); g.addColorStop(1, 'rgba(6,7,12,1)');
      x.fillStyle = g; x.fillRect(0, H * 0.86, W, H * 0.14);
      return { tint: [110, 140, 200], ta: 0.24, lift: [12, 16, 28], la: 0.5, hi: [230, 240, 255], bloom: 0.85, contrast: 0.3 };
    };
    SCN.c2 = (x, L, a) => {
      const { W, H, u } = L;
      const A = buf('splitA', W, H), Bc = buf('splitB', W, H), ax = A.getContext('2d'), bx = Bc.getContext('2d');
      room(ax, L, a, pGold());
      grade(A, { tint: [255, 180, 110], ta: 0.22, lift: [36, 22, 14], la: 0.3, hi: [255, 236, 208], contrast: 0.3 });
      room(bx, L, a, pNight({ moon: 0.5, rain: 0.9, beamDX: -0.28, beamDrop: 0.4 }));
      grade(Bc, { tint: [110, 140, 220], ta: 0.25, lift: [10, 14, 30], la: 0.5, hi: [230, 240, 255], contrast: 0.3 });
      reset(x); x.drawImage(A, 0, 0);
      const seam = L.cx + (40 + Math.sin(a * 0.05 * MS) * 8) * u;
      reset(bx); bx.globalCompositeOperation = 'destination-in';
      let g = bx.createLinearGradient(seam - 22 * u, 0, seam + 22 * u, 0);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,1)');
      bx.fillStyle = g; bx.fillRect(0, 0, W, H); reset(bx);
      x.drawImage(Bc, 0, 0);
      const br = 0.75 + 0.25 * Math.sin(a * MS * TAU / 7);
      x.globalCompositeOperation = 'lighter';
      g = x.createLinearGradient(seam - 80 * u, 0, seam + 80 * u, 0);
      g.addColorStop(0, 'rgba(255,240,220,0)'); g.addColorStop(0.5, rgba([255, 236, 214], 0.2 * br)); g.addColorStop(1, 'rgba(200,220,255,0)');
      x.fillStyle = g; x.fillRect(seam - 80 * u, 0, 160 * u, H);
      g = x.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, rgba([255, 244, 230], 0.1 * br)); g.addColorStop(0.55, rgba([255, 244, 230], 0.7 * br)); g.addColorStop(1, rgba([255, 244, 230], 0.15 * br));
      x.fillStyle = g; x.fillRect(seam - 1.1 * u, 0, 2.2 * u, H);
      for (let i = 0; i < 26; i++) {
        const f = FLOAT[i], yy = wrap(f.ny * H - a * f.vy * u * MS, -20, H + 20);
        spr(x, f.c < 0.5 ? SP.gold : SP.cool, seam + Math.sin(a * 0.3 * MS + f.ph) * 12 * u, yy, f.r * u * 0.8, f.a * 0.7 * br);
      }
      reset(x);
      return { tint: [200, 180, 190], ta: 0.04, lift: [12, 10, 18], la: 0.3, bloom: 1.05, contrast: 0.05 };
    };
    SCN.v3 = (x, L, a) => {
      const { W, H, u, cx } = L;
      cam(x, L, a, 0.8);
      const hz = H * (L.portrait ? 0.44 : 0.42);
      let g = x.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, 'rgb(8,7,20)'); g.addColorStop(hz / H * 0.7, 'rgb(26,22,52)'); g.addColorStop(hz / H, 'rgb(38,32,68)');
      g.addColorStop(Math.min(0.99, hz / H + 0.25), 'rgb(20,18,40)'); g.addColorStop(1, 'rgb(6,6,14)');
      x.fillStyle = g; x.fillRect(-W * 0.3, -H * 0.3, W * 1.6, H * 1.6);
      x.globalCompositeOperation = 'lighter';
      // 遠くの、やわらかい光のたまり（夢の入り口）
      const dx = cx + 30 * u, dy = hz - 40 * u;
      glow(x, dx, dy, 560 * u, [150, 120, 210], 0.2, 1);
      glow(x, dx, dy, 200 * u, [255, 220, 200], 0.2, 1.2);
      sprE(x, SP.lilac, dx, hz + 120 * u, 120 * u, 180 * u, 0.12);
      // 上から差す、細い光の柱と、床のつや
      const sg = x.createLinearGradient(0, 0, 0, hz + 40 * u);
      sg.addColorStop(0, 'rgba(200,190,255,0)'); sg.addColorStop(1, 'rgba(200,190,255,0.09)');
      x.fillStyle = sg; poly(x, [[dx - 30 * u, 0], [dx + 30 * u, 0], [dx + 120 * u, hz + 40 * u], [dx - 120 * u, hz + 40 * u]]); x.fill();
      glow(x, cx, H * 0.8, 520 * u, [120, 100, 190], 0.12, 0.22);
      // ゆっくり流れるもや
      for (let i = 0; i < 7; i++) {
        const yy = hz + (i - 2) * 90 * u + Math.sin(a * 0.04 * MS + i) * 26 * u;
        const xx = cx + Math.sin(a * 0.025 * MS + i * 1.7) * 240 * u;
        sprE(x, i % 2 ? SP.lilac : SP.cool, xx, yy, 760 * u, 260 * u, 0.04);
      }
      // 光の足あと（ひとつずつ近づいてきて、消える）
      const N = 18, Tc = 30, step = 1.35;
      for (let k = 0; k < N; k++) {
        const e = wrap(a * (reduce ? 0.6 : 0.9) - k * step, 0, Tc);
        if (e > 15) continue;
        const al = ss(0, 1.8, e) * (1 - ss(7, 15, e));
        const s = 0.18 + 0.82 * k / (N - 1);
        const yy = hz + 20 * u + (H * 0.95 - hz - 20 * u) * Math.pow(s, 1.7);
        const sc = 0.5 + 1.8 * Math.pow(s, 1.4);
        const side = k % 2 ? 1 : -1;
        const xx = cx + Math.sin(s * 2.3 + 0.4) * 110 * u * (0.3 + s) + side * 14 * u * sc + 30 * u * (1 - s);
        glow(x, xx, yy + 3 * u * sc, 130 * u * sc, [190, 170, 255], 0.26 * al, 0.42);
        sprE(x, SP.lilac, xx, yy, 36 * u * sc, 18 * u * sc, 0.7 * al);
        sprE(x, SP.gold, xx, yy, 16 * u * sc, 8 * u * sc, 0.55 * al);
      }
      for (let i = 0; i < 44; i++) {
        const f = FLOAT[i];
        const yy = wrap(f.ny * H - a * f.vy * 0.4 * u * MS, -40, H + 40), xx = f.nx * W + Math.sin(a * 0.07 * MS + f.ph) * 30 * u;
        const big = f.z > 0.82;
        spr(x, big ? BK.lilac : (f.c < 0.5 ? SP.lilac : SP.rose), xx, yy, (big ? 30 + f.r * 4 : f.r * 0.7) * u, f.a * (big ? 0.12 : 0.5));
      }
      reset(x);
      texture(x, W, H, 0.25);
      return { tint: [150, 120, 220], ta: 0.18, lift: [16, 12, 30], la: 0.45, hi: [240, 230, 255], bloom: 1.25, contrast: 0.2 };
    };
    SCN.br = (x, L, a, p, lt, dur) => {
      room(x, L, a, pNight({ noLamp: true, shelf: true, calendar: true, amb: [40, 44, 74], moon: 0.6, beamDX: -0.2, beamDrop: 0.5, win: 0.6, rain: 0.5, motes: 0.8, haze: [110, 130, 200] }));
      const tear = ss(dur - 22, dur - 2, lt);
      return { tint: [120, 150, 220], ta: 0.2, lift: [10, 14, 28], la: 0.5, hi: [230, 240, 255], bloom: 0.95, contrast: 0.3, tear };
    };
    SCN.v4 = (x, L, a) => {
      room(x, L, a, pNight({ lamp: 0.75, lampCol: [255, 180, 118], amb: [30, 30, 52], moon: 0, win: 0.4, winCol: [100, 100, 170], rain: 0, sky: SKY.eve, second: 1, dent: 0.14, motes: 0.9, haze: [190, 160, 210] }));
      return { tint: [210, 170, 200], ta: 0.1, lift: [14, 12, 24], la: 0.45, hi: [255, 240, 225], bloom: 1.05, contrast: 0.3 };
    };
    SCN.spoken = (x, L, a) => {
      const { W, H, u } = L;
      cam(x, L, a, 0.4);
      let g = x.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, 'rgb(3,4,13)'); g.addColorStop(0.6, 'rgb(12,14,36)'); g.addColorStop(1, 'rgb(32,22,50)');
      x.fillStyle = g; x.fillRect(-W * 0.3, -H * 0.3, W * 1.6, H * 1.6);
      x.globalCompositeOperation = 'lighter';
      const neb = [[0.2, 0.28, SP.lilac], [0.8, 0.2, SP.teal], [0.62, 0.66, SP.rose], [0.28, 0.78, SP.cool], [0.92, 0.82, SP.lilac]];
      neb.forEach((n, i) => sprE(x, n[2], (n[0] + Math.sin(a * 0.01 * MS + i) * 0.04) * W, (n[1] + Math.cos(a * 0.012 * MS + i) * 0.03) * H, 600 * u, 420 * u, 0.26));
      sprE(x, SP.gold, W * 0.5, H * 0.62, 700 * u, 260 * u, 0.1);
      // 語りの文字が出るまんなかには、光の丸をかけない（近づくほど、静かに薄くなる）
      const hw = (W > H ? 0.33 : 0.47) * W, hh = (W > H ? 0.075 : 0.085) * H;
      const open = (px, py, r) => ss(1, 1.45, Math.max(Math.abs(px - W / 2) / (hw + r), Math.abs(py - H / 2) / (hh + r)));
      for (const s of STARS) {
        const tw = 0.75 + 0.25 * Math.sin(a * MS * TAU / s.per + s.ph), sx = s.nx * W, sy = s.ny * H * 0.95;
        spr(x, SP.white, sx, sy, s.r * u * 2.6, Math.min(1, s.a * tw * 1.1) * mix(0.15, 1, open(sx, sy, 0)));
        if (s.r > 2.2) spr(x, BK.gold, sx, sy, s.r * u * 9, 0.28 * tw * open(sx, sy, s.r * u * 9));
      }
      for (const f of FLOAT) {
        const yy = wrap(f.ny * H - a * f.vy * u * MS, -40, H + 40), xx = f.nx * W + Math.sin(a * 0.09 * MS + f.ph) * 24 * u;
        const big = f.z > 0.9;
        spr(x, big ? BK.gold : (f.c < 0.6 ? SP.gold : SP.warm), xx, yy, (big ? 36 + f.r * 4 : f.r) * u, f.a * (big ? 0.1 : 0.55) * open(xx, yy, (big ? 36 + f.r * 4 : f.r) * u));
      }
      glow(x, W * 0.5, H * 1.06, 760 * u, [120, 70, 90], 0.22, 0.4);
      reset(x);
      texture(x, W, H, 0.2);
      return { tint: [130, 120, 210], ta: 0.14, lift: [6, 6, 18], la: 0.5, bloom: 1.3, contrast: 0.15 };
    };
    SCN.c3 = (x, L, a, p) => {
      const k = ss(0, 1, p);
      const sky = [mixc(SKY.dusk[0], SKY.night[0], k), mixc(SKY.dusk[1], SKY.night[1], k), mixc(SKY.dusk[2], SKY.night[2], k)];
      room(x, L, a, {
        amb: mixc([70, 50, 62], [20, 24, 46], k), lamp: 0, win: mix(0.7, 0.35, k), winCol: mixc([255, 150, 110], [80, 100, 180], k),
        sun: 0.9 * (1 - ss(0, 0.75, p)), sunCol: [255, 132, 78], moon: 0.45 * ss(0.6, 1, p), moonCol: [120, 150, 220], sunX: 0.4,
        sky, view: k > 0.6 ? 'night' : 'day', skyGlow: mixc([255, 150, 90], [60, 60, 110], k), presence: 0.4, motes: 0.9, beamDX: 0.95, beamDrop: 0.26, haze: mixc([255, 140, 100], [100, 120, 200], k),
      });
      return { tint: mixc([255, 140, 100], [110, 130, 210], k), ta: 0.16, lift: [16, 12, 24], la: 0.45, hi: [255, 236, 220], bloom: 1.1, contrast: 0.3 };
    };
    SCN.c4 = (x, L, a, p) => {
      const k = ss(0, 1, p);
      room(x, L, a, {
        amb: mixc([44, 40, 66], [118, 100, 96], k), lamp: 0, win: mix(0.45, 0.9, k), winCol: [255, 196, 170],
        sun: mix(0.25, 1, k), sunCol: [255, 190, 150], sky: SKY.dawn, view: 'day', skyGlow: [255, 210, 170], sunX: 0.6,
        presence: mix(0.6, 1.0, k), turn: ss(0.12, 0.7, p), motes: 1, beamDX: -0.3, beamDrop: 0.36, haze: [255, 190, 170],
      });
      return { tint: [255, 176, 156], ta: 0.16, lift: [26, 18, 24], la: 0.38, hi: [255, 238, 220], bloom: 1.2, contrast: 0.3 };
    };
    SCN.end = (x, L, a, p, lt) => {
      // 「またどうか、会いにきて」「大好きだよ」のあいだは、まだそばにいる。歌い終わると、光の粒になってほどけ、
      // 光の足あとが、朝の窓の光のほうへ、ひとつずつ続いていく。最後は、空いた座布団に残るぬくもり
      const t0 = TL.sections[TL.sections.length - 1].t, ls = (lastSing || TL.dur) - t0;
      const leave = ss(ls - 0.5, ls + 7.5, lt), trail = clamp((lt - ls - 2) / 14, 0, 1);
      room(x, L, a, {
        amb: [100, 92, 92], lamp: 0, win: 0.75, winCol: [255, 232, 196], sun: 0.62, sunCol: [255, 220, 170], sky: SKY.morn, view: 'day', trees: 0.45, sunX: 0.7,
        skyGlow: [255, 226, 180], presence: leave < 1 ? 1 : 0, turn: 1, leave, trail, dent: mix(0.2, 0.45, leave) * mix(1, 0.5, ss(ls + 10, ls + 24, lt)), motes: 1, beamDX: 0.42, beamDrop: 0.36, haze: [255, 236, 200],
      });
      return { tint: [255, 222, 186], ta: 0.14, lift: [30, 26, 24], la: 0.3, hi: [255, 246, 232], bloom: 1.1, contrast: 0.28 };
    };

    // =================================================================
    // 仕上げ（色調・涙のにじみ・光のにじみ・粒・周辺の暗さ）
    // =================================================================
    function grade(c, g) {
      const x = c.getContext('2d'), W = c.width, H = c.height;
      reset(x);
      if (g.contrast) { x.globalCompositeOperation = 'soft-light'; x.globalAlpha = g.contrast; x.drawImage(c, 0, 0); x.globalAlpha = 1; }
      if (g.hi) { x.globalCompositeOperation = 'multiply'; x.fillStyle = rgba(g.hi, 1); x.fillRect(0, 0, W, H); }
      if (g.lift) { x.globalCompositeOperation = 'screen'; x.fillStyle = rgba(g.lift, g.la || 0.5); x.fillRect(0, 0, W, H); }
      if (g.tint) { x.globalCompositeOperation = 'soft-light'; x.fillStyle = rgba(g.tint, g.ta || 0.15); x.fillRect(0, 0, W, H); }
      reset(x);
    }
    function tearFx(c, k, a, L) {
      const W = c.width, H = c.height, x = c.getContext('2d'), u = L.u;
      const cp = buf('tcopy', W, H), cx = cp.getContext('2d');
      reset(cx); cx.globalCompositeOperation = 'copy'; cx.drawImage(c, 0, 0); reset(cx);
      const s1 = buf('ts1', W / 10, H / 10), s2 = buf('ts2', W / 3, H / 3);
      const x1 = s1.getContext('2d'), x2 = s2.getContext('2d');
      reset(x1); x1.drawImage(c, 0, 0, s1.width, s1.height);
      reset(x2); x2.drawImage(s1, 0, 0, s2.width, s2.height);
      reset(x);
      x.drawImage(s2, 0, 0, W, H);
      const n = Math.min(160, Math.round(H / 4)), bh = H / n;
      x.globalAlpha = 1 - 0.8 * k;
      for (let i = 0; i < n; i++) {
        const y = i * bh;
        const d = (Math.sin(i * 0.21 + a * 0.45 * MS) * 9 + Math.sin(i * 0.073 - a * 0.23 * MS) * 6) * u * k;
        x.drawImage(cp, 0, y, W, bh + 1, d, y, W, bh + 1);
      }
      x.globalAlpha = 1;
      for (let i = 0; i < 6; i++) {
        const f = FLOAT[i + 50];
        const lx = (0.12 + 0.76 * f.nx / 1.2) * W, ly = H * (0.3 + 0.65 * wrap(f.ny + a * 0.004 * MS * (i + 1), 0, 1));
        const r = (60 + f.r * 12) * u * k;
        if (r < 4) continue;
        x.save(); x.beginPath(); x.arc(lx, ly, r, 0, TAU); x.clip();
        x.globalAlpha = 0.6 * k; x.drawImage(cp, lx - r * 0.75, ly - r * 0.75, r * 1.5, r * 1.5, lx - r, ly - r, r * 2, r * 2); x.restore();
        x.globalCompositeOperation = 'lighter';
        sprE(x, SP.white, lx - r * 0.35, ly - r * 0.45, r * 0.22, r * 0.16, 0.22 * k);
        x.globalCompositeOperation = 'source-over';
      }
      x.globalAlpha = 1;
      x.globalCompositeOperation = 'screen';
      const g = x.createLinearGradient(0, H * 0.78, 0, H);
      g.addColorStop(0, 'rgba(180,200,240,0)'); g.addColorStop(1, rgba([180, 200, 240], 0.24 * k));
      x.fillStyle = g; x.fillRect(0, H * 0.78, W, H * 0.22);
      x.fillStyle = rgba([190, 205, 240], 0.07 * k); x.fillRect(0, 0, W, H);
      reset(x);
    }

    function sectionAt(t) {
      const S = TL.sections; let i = 0;
      for (let j = 0; j < S.length; j++) if (t >= S[j].t) i = j;
      return i;
    }
    function runScene(i, t, a, w, h, name) {
      const S = TL.sections, s = S[i];
      const end = i + 1 < S.length ? S[i + 1].t : Math.max(TL.dur, s.t + 1);
      const dur = Math.max(1, end - s.t), lt = Math.max(0, t - s.t), p = clamp(lt / dur, 0, 1);
      const c = buf(name, w, h), x = c.getContext('2d'), L = layout(c.width, c.height);
      L.c = c;
      reset(x);
      const fn = SCN[s.id] || SCN.intro;
      const fx = fn(x, L, a, p, lt, dur) || {};
      grade(c, fx);
      if (fx.tear > 0.01) tearFx(c, fx.tear, a, L);
      return { c, fx };
    }

    // =================================================================
    // 筆致の層：景色の上に、細く細かい筆の線を重ねる
    // ・景色そのもの（下絵）は見えたまま。その上に、色とりどりの細い線を、形の流れにそって何本も重ねる
    // ・線は両はしがすっと細くなる形（太い丸い筆・黒い走り書きは使わない）
    // ・色は景色の色を読み、明るさをそろえたまま、影に青・すみれ、なかほどにばら色・橙、光にクリーム・金を少しだけ
    // =================================================================
    // 筆の層は2枚。見えていない1枚に少しずつ描きため、できあがったら、ゆっくり溶けるように入れかえる
    // （一本ずつ現れたり消えたりしないので、ざらつかない）
    const BRS = { cur: null, nxt: null, W: 0, H: 0, mid: [], fine: [], im: 0, ifn: 0, ph: 0, p: 0, lastT: -9, lastA: 0, n: 0, fresh: true, D: null, sk: 0 };
    R.brush = 1;   // 筆の量（重い端末では自動で下げる）
    R.reset = () => { BRS.fresh = true; };
    function brushSlots(W, H) {
      const q = Math.sqrt(W * H) / 1100, r = rng(4242), area = (W * H) / (q * q);
      const nm = Math.round((area * 0.75) / (24 * 2.6)), nf = Math.round((area * 0.8) / (15 * 1.1));
      const mkS = (m) => ({ x: r() * W, y: r() * H, len: (m ? 15 + r() * 20 : 8 + r() * 15) * q, w: (m ? 1.7 + r() * 1.5 : 0.55 + r() * 0.75) * q, bend: (r() - 0.5) * 0.5, j1: r(), j2: r(), j3: r(), aj: (r() - 0.5), br: r() });
      BRS.mid = Array.from({ length: nm }, () => mkS(true));
      BRS.fine = Array.from({ length: nf }, () => mkS(false));
      BRS.q = q;
    }
    const smpC = mk(8, 8);
    function hsl2(c) {
      const r = c[0] / 255, g = c[1] / 255, b = c[2] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
      let h = 0, s = 0;
      if (mx !== mn) {
        const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
        h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h /= 6;
      }
      return [h, s, l];
    }
    function rgb2(h, s, l) {
      h = ((h % 1) + 1) % 1; s = clamp(s, 0, 1); l = clamp(l, 0, 1);
      const f = (n) => { const k = (n + h * 12) % 12, a2 = s * Math.min(l, 1 - l); return 255 * (l - a2 * Math.max(-1, Math.min(k - 3, 9 - k, 1))); };
      return [f(0), f(8), f(4)];
    }
    // 筆にのせる色（明るさはほぼそのまま、色味を少しだけ澄ませる）
    function brushCol(c, sl, t, x, y, fine) {
      const hs = hsl2(c), q = BRS.q;
      const h = hs[0] + (sl.j3 - 0.5) * 0.035 + Math.sin(x / (q * 310) + y / (q * 420) + t * 0.02) * 0.015;
      let l = hs[2] * 1.04 + 0.01 + (sl.j2 - 0.5) * (fine ? 0.13 : 0.07);
      const s = Math.min(hs[2] < 0.18 ? 0.6 : 0.95, hs[1] * 1.2 + 0.04);
      const acc = ((sl.j1 + t * 0.004) % 1) < (fine ? 0.24 : 0.12);
      if (acc && l > 0.05) {
        let th, ts;
        if (l < 0.26) { th = sl.j2 < 0.5 ? 0.62 : 0.74; ts = 0.5; l += 0.04; }
        else if (l < 0.62) { th = sl.j2 < 0.5 ? 0.98 : 0.06; ts = 0.62; }
        else { th = sl.j2 < 0.6 ? 0.11 : 0.55; ts = 0.55; l = Math.min(0.95, l + 0.03); }
        return mixc(rgb2(h, s, l), rgb2(th, ts, l), 0.62);
      }
      return rgb2(h, s, l);
    }
    const css = (c) => 'rgb(' + (clamp(c[0], 0, 255) | 0) + ',' + (clamp(c[1], 0, 255) | 0) + ',' + (clamp(c[2], 0, 255) | 0) + ')';
    // 両はしが細くなる筆の線
    function bstroke(x, px, py, ang, len, w, bend, col, a) {
      const c = Math.cos(ang), s = Math.sin(ang), hx = c * len * 0.5, hy = s * len * 0.5;
      const mx = px - s * len * bend * 0.5, my = py + c * len * bend * 0.5, nx = -s * w * 0.62, ny = c * w * 0.62;
      x.globalAlpha = a; x.fillStyle = css(col);
      x.beginPath(); x.moveTo(px - hx, py - hy);
      x.quadraticCurveTo(mx + nx, my + ny, px + hx, py + hy);
      x.quadraticCurveTo(mx - nx, my - ny, px - hx, py - hy);
      x.fill();
    }
    const FLOW = {
      intro: { ang: 1.38 }, v1: { ang: -0.62 }, c1: { ang: 1.15 }, v2: { ang: 1.42 }, c2: { ang: -0.62 }, v3: { ang: 0.08, sw: [[0.53, 0.33, 0.3]] }, br: { ang: 1.0 },
      v4: { ang: -0.5 }, spoken: { ang: 0.2, sw: [[0.2, 0.28, 0.2], [0.68, 0.2, 0.24], [0.46, 0.62, 0.3], [0.88, 0.68, 0.2]] }, c3: { ang: -0.3 }, c4: { ang: 1.1 }, end: { ang: -0.62 },
    };
    // calm：場面の移り変わりのあいだ（0〜1）。仮の境目を「形」と見まちがえないように
    function brushPaint(base, W, H, t, a, fl, calm) {
      fl = fl || FLOW.v1; calm = calm || 0;
      if (!BRS.cur || BRS.W !== W || BRS.H !== H) {
        BRS.cur = mk(W, H); BRS.nxt = mk(W, H); BRS.W = W; BRS.H = H; brushSlots(W, H); BRS.fresh = true;
      }
      const jump = BRS.fresh || Math.abs(t - BRS.lastT) > 2.5, da = clamp(a - BRS.lastA, 0, 0.12);
      BRS.lastT = t; BRS.lastA = a;
      // 0：次の1枚を描きためる　1：溶けるように入れかえる
      const PAINT = 1.5, FADE = 1.9;
      const painting = jump || BRS.ph === 0;
      // 色を読む小さな見本（景色を縮めたもの）。描いているあいだだけ、何こまかに1回読む
      const sw = 240, sh = Math.max(2, Math.round((240 * H) / W));
      if (painting && (jump || !BRS.D || BRS.sk-- <= 0)) {
        BRS.sk = 3;
        if (smpC.width !== sw || smpC.height !== sh) { smpC.width = sw; smpC.height = sh; }
        const sx = smpC.getContext('2d', { willReadFrequently: true });
        reset(sx); sx.drawImage(base, 0, 0, sw, sh);
        BRS.D = sx.getImageData(0, 0, sw, sh).data;
      }
      const D = BRS.D;
      const at = (ix, iy) => { ix = ix < 0 ? 0 : ix >= sw ? sw - 1 : ix | 0; iy = iy < 0 ? 0 : iy >= sh ? sh - 1 : iy | 0; return (iy * sw + ix) * 4; };
      const lumAt = (i) => D[i] * 0.3 + D[i + 1] * 0.55 + D[i + 2] * 0.15;
      let part = 0; // この回に描く割合
      if (jump) { BRS.fresh = false; BRS.ph = 0; BRS.p = 0; BRS.im = BRS.ifn = 0; const c = BRS.cur.getContext('2d'); reset(c); c.clearRect(0, 0, W, H); part = reduce ? 1 : 0.5; }
      else if (!reduce && BRS.ph === 0) {
        if (BRS.p === 0) { const c = BRS.nxt.getContext('2d'); reset(c); c.clearRect(0, 0, W, H); BRS.im = BRS.ifn = 0; BRS.n++; }
        part = Math.min(1 - BRS.p, Math.max(da, 0.004) / PAINT); BRS.p += part;
      } else if (!reduce) BRS.p += da / FADE;
      const x = (jump ? BRS.cur : BRS.nxt).getContext('2d'); reset(x);
      const kx = sw / W, ky = sh / H, q = BRS.q;
      const flow0 = fl.ang, sws = fl.sw || [];
      function angAt(px, py, ix, iy, sl) {
        const gx = lumAt(at(ix + 1, iy)) - lumAt(at(ix - 1, iy)), gy = lumAt(at(ix, iy + 1)) - lumAt(at(ix, iy - 1));
        const g = Math.hypot(gx, gy);
        const f = flow0 + 0.32 * Math.sin(px / (q * 260) + py / (q * 380)) + 0.16 * Math.sin(py / (q * 150) - a * 0.03);
        const e = clamp(g / 18, 0, 1) * (1 - 0.75 * calm), eb = Math.atan2(gy, gx) + Math.PI / 2;
        let vx = (1 - e) * Math.cos(2 * f) + e * Math.cos(2 * eb), vy = (1 - e) * Math.sin(2 * f) + e * Math.sin(2 * eb);
        for (const c of sws) {
          const dx = px - c[0] * W, dy = py - c[1] * H, rr = c[2] * H, wgt = 1.6 * Math.exp(-(dx * dx + dy * dy) / (rr * rr)) * (1 - e * 0.6);
          if (wgt < 0.02) continue;
          const ta = Math.atan2(dy, dx) + Math.PI / 2 + 0.25; vx += wgt * Math.cos(2 * ta); vy += wgt * Math.sin(2 * ta);
        }
        return [Math.atan2(vy, vx) / 2 + sl.aj * 0.35, g];
      }
      // 筆の席は、1枚ごとに流れの向きへ少しだけずらす（絵の具が、ゆっくり流れていくように見える）
      const drift = (sl, ang, k) => { const d = ((((BRS.n * 0.21 + sl.j1) % 1) - 0.5) * k) * q; return [sl.x + Math.cos(ang) * d, sl.y + Math.sin(ang) * d]; };
      const lay = (list, idx, fine) => {
        const use = Math.round(list.length * clamp(R.brush, 0.4, 1)), end = Math.min(use, idx + Math.ceil(use * part));
        for (; idx < end; idx++) {
          const sl = list[idx], ix = sl.x * kx, iy = sl.y * ky, ag = angAt(sl.x, sl.y, ix, iy, sl), p = drift(sl, ag[0], fine ? 11 : 16);
          const i = at(p[0] * kx, p[1] * ky), c = [D[i], D[i + 1], D[i + 2]];
          // 縁の近くでは短く（形をくずさない）
          const sh2 = fine ? 1 - 0.5 * clamp(ag[1] / 40, 0, 1) : 1 - 0.65 * (1 - 0.7 * calm) * clamp(ag[1] / 30, 0, 1);
          if (fine) bstroke(x, p[0], p[1], ag[0], sl.len * sh2, sl.w, sl.bend * 1.4, brushCol(c, sl, a, sl.x, sl.y, true), 0.5 + sl.j3 * 0.3);
          else bstroke(x, p[0], p[1], ag[0], sl.len * sh2, sl.w * (0.75 + 0.25 * sh2), sl.bend, brushCol(c, sl, a, sl.x, sl.y, false), 0.5 + sl.j2 * 0.3);
        }
        return idx;
      };
      if (part > 0) { BRS.im = lay(BRS.mid, BRS.im, false); BRS.ifn = lay(BRS.fine, BRS.ifn, true); reset(x); }
      if (jump) { BRS.im = BRS.ifn = 0; }
      // 下絵の上に、筆の線を重ねる。場面が変わるあいだは筆を薄くして、下絵の新しい色を先に見せる
      const P = buf('bp', W, H), px2 = P.getContext('2d');
      reset(px2); px2.globalCompositeOperation = 'copy';
      if ('imageSmoothingQuality' in px2) px2.imageSmoothingQuality = 'high';
      px2.drawImage(base, 0, 0, W, H);
      const A0 = 0.92 * (1 - 0.5 * calm), wf = BRS.ph === 1 ? ss(0, 1, BRS.p) : 0;
      px2.globalCompositeOperation = 'source-over';
      px2.globalAlpha = (A0 * (1 - wf)) / Math.max(0.05, 1 - A0 * wf); if (wf < 1) px2.drawImage(BRS.cur, 0, 0);
      if (wf > 0) { px2.globalAlpha = A0 * wf; px2.drawImage(BRS.nxt, 0, 0); }
      reset(px2);
      if (!reduce && !jump && BRS.p >= 0.999) {
        if (BRS.ph === 1) { const c = BRS.cur; BRS.cur = BRS.nxt; BRS.nxt = c; }
        BRS.ph = 1 - BRS.ph; BRS.p = 0;
      }
      return P;
    }
    // ---- 場面の移り変わり：大きな筆で、次の景色を塗り重ねていく ----
    const RX = rng(909);
    const XST = Array.from({ length: 64 }, () => ({ u: RX() * 1.1 - 0.05, v: RX() * 1.1 - 0.05, len: 0.22 + RX() * 0.34, w: 0.07 + RX() * 0.11, aj: (RX() - 0.5) * 0.7, k: RX(), b: (RX() - 0.5) * 0.6 }));
    const XWAY = {
      v1: { d: 0 }, c1: { r: [0.52, 0.78] }, v2: { d: Math.PI / 2 }, c2: { d: Math.PI }, v3: { r: [0.5, 0.42] }, br: { d: Math.PI / 2 },
      v4: { d: 0.25 }, spoken: { r: [0.5, 0.5] }, c3: { d: -Math.PI / 2 }, c4: { r: [0.3, 0.32] }, end: { d: -0.2 },
    };
    // にじんだ大きな面で、やわらかく入れかわる（筆の形の境目や、白い光の筋は出さない）
    function xMask(id, p, w, h) {
      const m = buf('xm', w, h), x = m.getContext('2d'), way = XWAY[id] || { d: 0 };
      reset(x); x.clearRect(0, 0, w, h);
      const fronts = [];
      // 進む向きにそった、やわらかいグラデーション（境目の幅を広くとる）
      const pe = p * 1.5 - 0.25, fw = 0.45;
      let g;
      if (way.r) {
        const cx = way.r[0] * w, cy = way.r[1] * h, R0 = Math.hypot(w, h) * 0.75;
        g = x.createRadialGradient(cx, cy, 0, cx, cy, R0);
        for (let k = 0; k <= 10; k++) { const v = k / 10; g.addColorStop(v, 'rgba(255,255,255,' + clamp((pe - v) / fw + 0.5, 0, 1).toFixed(3) + ')'); }
      } else {
        const cx = Math.cos(way.d), cy = Math.sin(way.d), L = (Math.abs(cx) * w + Math.abs(cy) * h) / 2;
        g = x.createLinearGradient(w / 2 - cx * L, h / 2 - cy * L, w / 2 + cx * L, h / 2 + cy * L);
        for (let k = 0; k <= 10; k++) { const v = k / 10; g.addColorStop(v, 'rgba(255,255,255,' + clamp((pe - v) / fw + 0.5, 0, 1).toFixed(3) + ')'); }
      }
      x.fillStyle = g; x.fillRect(0, 0, w, h);
      // ところどころ、にじみが先に広がる（小さな画で描いて、拡大したときに柔らかくなる）
      x.globalCompositeOperation = 'lighter';
      for (const s of XST) {
        let key;
        if (way.r) { const dx = s.u - way.r[0], dy = (s.v - way.r[1]) * (h / w); key = Math.min(1, Math.hypot(dx, dy) / 0.62); }
        else { const cx = Math.cos(way.d), cy = Math.sin(way.d); key = clamp(((s.u - 0.5) * cx + (s.v - 0.5) * cy) / 1.1 + 0.5, 0, 1); }
        key = key * 0.7 + s.k * 0.3;
        const loc = Math.sin(clamp((p * 1.3 - key) / 0.5, 0, 1) * Math.PI) * 0.35;
        if (loc <= 0.01) continue;
        const r = (s.w * 1.6 + 0.08) * h * 2.2, px = s.u * w, py = s.v * h;
        const rg = x.createRadialGradient(px, py, 0, px, py, r);
        rg.addColorStop(0, 'rgba(255,255,255,' + loc.toFixed(3) + ')'); rg.addColorStop(1, 'rgba(255,255,255,0)');
        x.fillStyle = rg; x.fillRect(px - r, py - r, r * 2, r * 2);
      }
      reset(x);
      const fin = ss(0.8, 1, p);
      if (fin > 0) { x.globalAlpha = fin; x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); reset(x); }
      return { m, fronts };
    }

    R.render = function (out, t, a) {
      const OW = out.width, OH = out.height, o = out.getContext('2d');
      const sw = Math.max(16, Math.round(OW * R.scale)), sh = Math.max(16, Math.round(OH * R.scale));
      const i = sectionAt(t), S = TL.sections;
      petDraw = null; petWarm = null;
      const lt = t - S[i].t;
      const xf = i > 0 ? clamp(lt / XF, 0, 1) : 1;
      sceneW = xf < 1 ? ss(0.1, 0.9, xf) : 1; // 場面の移り変わりのあいだは、「君」の濃さも、景色といっしょに入れかわる
      const cur = runScene(i, t, a, sw, sh, 'sA');
      sceneW = 1;
      const base = buf('base', sw, sh), bx = base.getContext('2d');
      reset(bx);
      let bloom = cur.fx.bloom || 1;
      if (xf < 1) {
        sceneW = 1 - ss(0.1, 0.9, xf);
        const prev = runScene(i - 1, t, a, sw, sh, 'sB');
        sceneW = 1;
        bx.drawImage(prev.c, 0, 0);
        if (reduce) { bx.globalAlpha = ss(0, 1, xf); bx.drawImage(cur.c, 0, 0); bx.globalAlpha = 1; }
        else {
          const mw = Math.max(8, Math.round(sw / 10)), mh = Math.max(8, Math.round(sh / 10));
          const X = xMask(S[i].id, xf, mw, mh);
          const tmp = buf('xtmp', sw, sh), tx = tmp.getContext('2d');
          reset(tx); tx.globalCompositeOperation = 'copy'; tx.drawImage(cur.c, 0, 0);
          tx.globalCompositeOperation = 'destination-in'; tx.drawImage(X.m, 0, 0, sw, sh); reset(tx);
          bx.drawImage(tmp, 0, 0);
          // 筆の先の、やわらかな光
          bx.globalCompositeOperation = 'lighter'; bx.lineCap = 'round';
          const fk = sw / mw;
          for (const f of X.fronts) {
            const al = 0.16 * Math.sin(f[5] * Math.PI);
            if (al < 0.01) continue;
            // 太い一本ではなく、細い光の筋を何本か
            bx.strokeStyle = 'rgb(255,230,204)';
            const hx = Math.cos(f[2]) * f[3] * fk * 0.5, hy = Math.sin(f[2]) * f[3] * fk * 0.5, px0 = f[0] * fk, py0 = f[1] * fk;
            const nx = -Math.sin(f[2]) * f[4] * fk * 0.22, ny = Math.cos(f[2]) * f[4] * fk * 0.22;
            for (let j = -1; j <= 1; j++) {
              const px = px0 + nx * j, py = py0 + ny * j;
              bx.globalAlpha = al * (j ? 0.6 : 1); bx.lineWidth = Math.max(0.6, f[4] * fk * 0.045);
              bx.beginPath(); bx.moveTo(px - hx * (1 - 0.15 * Math.abs(j)), py - hy * (1 - 0.15 * Math.abs(j))); bx.quadraticCurveTo(px - hy * f[6], py + hx * f[6], px + hx, py + hy); bx.stroke();
            }
          }
          reset(bx);
        }
        bloom = mix(prev.fx.bloom || 1, bloom, xf);
      } else bx.drawImage(cur.c, 0, 0);
      // 色を少しあざやかに
      bx.globalCompositeOperation = 'saturation'; bx.globalAlpha = 0.16; bx.fillStyle = 'hsl(20,100%,50%)'; bx.fillRect(0, 0, sw, sh); reset(bx);
      // 筆で描き直す
      const P = brushPaint(base, OW, OH, t, a, FLOW[S[i].id], reduce || xf >= 1 ? 0 : Math.sin(xf * Math.PI));
      reset(o);
      if ('imageSmoothingQuality' in o) o.imageSmoothingQuality = 'high';
      o.globalCompositeOperation = 'copy'; o.drawImage(P, 0, 0); reset(o);
      // 光のにじみ（明るいところだけを強めて、ぼかして足す）
      const b1 = buf('b1', sw / 4, sh / 4), b2 = buf('b2', sw / 12, sh / 12), b3 = buf('b3', sw / 12, sh / 12), b4 = buf('b4', sw / 4, sh / 4);
      const x1 = b1.getContext('2d'), x2 = b2.getContext('2d'), x3 = b3.getContext('2d'), x4 = b4.getContext('2d');
      reset(x1); x1.drawImage(base, 0, 0, b1.width, b1.height);
      reset(x2); x2.drawImage(b1, 0, 0, b2.width, b2.height);
      reset(x3); x3.globalCompositeOperation = 'copy'; x3.drawImage(b2, 0, 0); x3.globalCompositeOperation = 'multiply'; x3.drawImage(b2, 0, 0); x3.drawImage(b2, 0, 0); reset(x3);
      reset(x4); x4.globalCompositeOperation = 'copy'; x4.drawImage(b1, 0, 0); x4.globalCompositeOperation = 'multiply'; x4.drawImage(b1, 0, 0); x4.drawImage(b1, 0, 0); reset(x4);
      o.globalCompositeOperation = 'screen';
      o.globalAlpha = clamp(0.7 * bloom * R.bloom, 0, 1); o.drawImage(b3, 0, 0, OW, OH);
      o.globalAlpha = clamp(0.24 * bloom * R.bloom, 0, 1); o.drawImage(b4, 0, 0, OW, OH);
      reset(o);
      // 明かりそのもの（窓・ランプ・街の灯・光の粒）は、筆の上にもう一度、光として重ねる
      const hl = buf('hl', sw, sh), hx = hl.getContext('2d');
      reset(hx); hx.globalCompositeOperation = 'copy'; hx.drawImage(base, 0, 0);
      hx.globalCompositeOperation = 'multiply'; hx.drawImage(base, 0, 0); reset(hx);
      o.globalCompositeOperation = 'screen'; o.globalAlpha = clamp(0.5 * R.bloom, 0, 1); o.drawImage(hl, 0, 0, OW, OH);
      reset(o);
      if (petDraw && petDraw.o.alpha > 0.004) {
        const m = petDraw.m, k = OW / sw;
        o.save(); o.setTransform(m.a * k, m.b * k, m.c * k, m.d * k, m.e * k, m.f * k);
        petDraw.o.detail = clamp(R.brush, 0.4, 1);
        G.YS_PETS.draw(o, petDraw.cx, petDraw.cy, petDraw.s, petDraw.t, petDraw.o);
        o.restore(); reset(o);
      } else if (petWarm && G.YS_PETS) {
        const m = petWarm.m, k = OW / sw;
        o.save(); o.setTransform(m.a * k, m.b * k, m.c * k, m.d * k, m.e * k, m.f * k);
        petWarm.o.detail = clamp(R.brush, 0.4, 1);
        G.YS_PETS.draw(o, petWarm.cx, petWarm.cy, petWarm.s, petWarm.t, petWarm.o);
        o.restore(); reset(o);
      }
      const dim = R.endDim(t);
      if (dim > 0) { o.fillStyle = rgba([24, 14, 16], 0.24 * dim); o.fillRect(0, 0, OW, OH); }
      const rr = Math.hypot(OW, OH) / 2;
      const vg = o.createRadialGradient(OW / 2, OH * 0.5, rr * 0.34, OW / 2, OH * 0.5, rr * 1.02);
      vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(0.6, 'rgba(0,0,0,0.12)'); vg.addColorStop(1, 'rgba(0,0,0,0.55)');
      o.fillStyle = vg; o.fillRect(0, 0, OW, OH);
      // 画布の目（ごく薄く。動かさない）
      o.globalCompositeOperation = 'overlay'; o.globalAlpha = 0.07;
      const gs = Math.max(1, Math.round(OW / 1400)) * 256;
      for (let y = 0; y < OH; y += gs) for (let xx = 0; xx < OW; xx += gs) o.drawImage(GRAIN, xx, y, gs, gs);
      reset(o);
    };
    R.endDim = (t) => (lastSing ? ss(lastSing + 1.5, lastSing + 11, t) : 0);
    R.titleAmt = (t) => (lastSing ? ss(lastSing + 4, lastSing + 12, t) : 0);
    R.sectionAt = sectionAt;
    return R;
  }

  G.YS_RENDER = { create: createRenderer };
  if (typeof document === 'undefined' || !document.body) return;

  // =====================================================================
  // ページ（再生・字幕・操作）
  // =====================================================================
  const D = document, B = D.body;
  const $ = (id) => D.getElementById(id);
  const EN = (D.documentElement.lang || '').toLowerCase().startsWith('en');
  const T = (ja, en) => (EN ? en : ja);
  const TLd = G.YS_TL;
  const cv = $('scene');
  if (!cv || !TLd || !TLd.lines) { B.classList.add('ys-broken'); return; }
  const mqReduce = G.matchMedia ? G.matchMedia('(prefers-reduced-motion: reduce)') : null;
  const reduce = !!(mqReduce && mqReduce.matches);
  const R = createRenderer((w, h) => { const c = D.createElement('canvas'); c.width = w; c.height = h; return c; }, { reduce });
  R.setTimeline(TLd);
  const DUR = TLd.dur;

  // ---- 大きさ（画面の細かさに合わせて、くっきり描く）----
  const coarse = !!(G.matchMedia && G.matchMedia('(pointer: coarse)').matches);
  const qSel = $('quality'), QCAP = { eco: 0.8e6, auto: coarse ? 2.2e6 : 2.9e6, high: 4.6e6 }; // 画質（../museum-quality.js）
  let pxCap = QCAP.auto, dirty = true;
  if (qSel) qSel.addEventListener('change', () => { pxCap = QCAP[qSel.value] || QCAP.auto; resize(); });
  function resize() {
    const dpr = Math.min(coarse ? 2.5 : 2, G.devicePixelRatio || 1);
    let w = Math.max(1, G.innerWidth) * dpr, h = Math.max(1, G.innerHeight) * dpr;
    const f = Math.min(1, Math.sqrt(pxCap / (w * h)));
    w = Math.round(w * f); h = Math.round(h * f);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; R.reset(); }
    dirty = true;
    if (!S.running) drawNow();
  }

  // ---- 時計（速さを変えられる。曲の時間 = 基準の曲の時間 + 経過 × 速さ）----
  const S = { mode: '', running: false, paused: false, ended: false, started: false };
  let actx = null, quiet = null, orch = null, pausedT = 0, endedAt = 0, endExtra = 0, speed = 1;
  let song0 = 0, real0 = 0, respeed = false;
  const perf = () => (G.performance && performance.now ? performance.now() : Date.now());
  const realNow = () => (S.mode === 'sound' && actx ? actx.currentTime : perf() / 1000);
  function clockT() {
    if (!S.started) return 0;
    if (S.paused) return pausedT;
    return Math.max(0, song0 + (realNow() - real0) * speed);
  }
  function anchor(t) { song0 = t; real0 = realNow(); }
  // 曲の時間 → AudioContext の時刻（オーケストラの予定に使う）
  function audioMap() {
    const s0 = song0, r0 = real0, sp = speed;
    const m = (t) => r0 + (t - s0) / sp;
    m.inv = (at) => s0 + (at - r0) * sp; m.speed = sp;
    return m;
  }
  let idleA0 = perf();
  function animT(t) {
    if (!S.started) return (perf() - idleA0) / 1000; // 始める前も雨だけは静かに動く
    if (S.ended) return DUR + endExtra + (S.paused ? 0 : (perf() - endedAt) / 1000);
    return t;
  }

  // ---- 音（オーケストラ風の BGM。この場で合成する。録音は使わない）----
  const MASTER = 0.37; // 全体の音量
  function musicStart() {
    if (!actx || !G.YS_ORCH || !G.YS_MELODY) return false;
    try {
      if (!orch) { orch = G.YS_ORCH.create(actx, { tl: TLd, chords: G.YS_CHORDS || [], melody: G.YS_MELODY, out: quiet.node }); orch.setMaster(MASTER); }
      orch.start(audioMap());
      return true;
    } catch (e) { orch = null; return false; }
  }
  function musicStop(fade) { if (orch) { try { orch.stop(fade); } catch (e) { } } }

  // ---- 字幕 ----
  const lyr = $('lyric'), spk = $('spoken'), sr = $('lineSr'), endTitle = $('endTitle');
  let curLine = -1, curEl = null;
  function lineAt(t) {
    const Ls = TLd.lines;
    for (let i = 0; i < Ls.length; i++) { const l = Ls[i]; if (t >= l.t0 && t < l.t1) return i; if (l.t0 > t) break; }
    return -1;
  }
  function showLine(i) {
    if (i === curLine) return;
    curLine = i;
    if (curEl) { const old = curEl; old.classList.remove('on'); setTimeout(() => { if (old.parentNode) old.parentNode.removeChild(old); }, 2400); curEl = null; }
    if (i < 0) return;
    const l = TLd.lines[i], box = l.kind === 'spoken' ? spk : lyr;
    // 英語のページでは英訳を出す（見た目は同じ。2026-12-18）。英訳のない行は日本語のまま
    const txt = EN && l.en ? l.en : l.ja;
    const p = D.createElement('p'); p.className = 'ys-line'; p.textContent = txt; p.lang = EN && l.en ? 'en' : 'ja';
    box.appendChild(p); curEl = p;
    requestAnimationFrame(() => requestAnimationFrame(() => { if (curEl === p) p.classList.add('on'); }));
    if (sr) sr.textContent = txt;
  }
  function clearLines() {
    curLine = -1; curEl = null;
    for (const box of [lyr, spk]) while (box && box.firstChild) box.removeChild(box.firstChild);
  }

  // ---- 描画ループ ----
  let rafId = 0, lastFrame = 0, gap = 33, slow = 0, frames = 0, holdUntil = 0;
  function drawNow() {
    const t = Math.min(clockT(), DUR), a = animT(t);
    const t0 = perf();
    R.render(cv, t, a);
    const dt = perf() - t0;
    // 重い端末では、自動で少しずつ軽くする（筆の数 → 景色の下絵の細かさ → 画面の細かさ の順）
    frames++; slow = slow * 0.95 + dt * 0.05;
    if (frames > 40 && (slow > 24 || gap > 46)) {
      if (R.brush > 0.55) R.brush = Math.max(0.5, R.brush - 0.15);
      else if (R.scale > 0.36) R.scale = Math.max(0.34, R.scale - 0.06);
      else if (pxCap > 1.2e6) { pxCap *= 0.75; resize(); }
      frames = 0; slow = 16; gap = 33;
    }
    if (S.started) {
      if (!S.ended) showLine(lineAt(t));
      const ta = R.titleAmt(t);
      if (endTitle) { endTitle.style.opacity = ta.toFixed(3); endTitle.hidden = ta <= 0.001; }
    }
    return t;
  }
  function loop(now) {
    rafId = 0;
    if (!S.running) return;
    rafId = requestAnimationFrame(loop);
    // 始める前は軽く（ボタンがすぐ反応するように、1秒に12枚まで。押している最中は描かない）
    const minGap = !S.started ? 1000 / 12 : S.ended ? 1000 / 24 : 1000 / 36;
    if (!S.started && now < holdUntil) return;
    if (now - lastFrame < minGap && !dirty) return;
    if (S.started && !S.ended && lastFrame) gap = gap * 0.95 + Math.min(200, now - lastFrame) * 0.05; // 画面に出るまでの間隔も見る（絵を出す側が重いとき）
    lastFrame = now; dirty = false;
    const t = drawNow();
    if (S.started && !S.ended && clockT() >= DUR) finish();
    return t;
  }
  function run() { S.running = true; if (!rafId) rafId = requestAnimationFrame(loop); }
  function halt() { S.running = false; if (rafId) cancelAnimationFrame(rafId); rafId = 0; }

  // ---- 操作 ----
  const startBox = $('start'), btnSound = $('playSound'), btnSilent = $('playSilent'), notice = $('notice');
  const pauseBtn = $('pause'), restartBtn = $('restart'), textBtn = $('textBtn'), textSec = $('text'), endBox = $('endBox'), againBtn = $('again');
  const speedBtn = $('speed');
  function say(msg, ms) {
    if (!notice) return;
    notice.textContent = msg; notice.classList.add('on', 'err'); // 音を出せないときの知らせなので、目でも読めるように出す（museum-ui.css）
    clearTimeout(say.t); say.t = setTimeout(() => { notice.classList.remove('on', 'err'); }, ms || 8000);
  }
  function setPausedUI() {
    if (!pauseBtn) return;
    pauseBtn.textContent = S.paused ? T('再開', 'Resume') : T('一時停止', 'Pause');
    pauseBtn.setAttribute('aria-pressed', S.paused ? 'true' : 'false');
    B.classList.toggle('ys-paused', S.paused);
  }
  function begin(mode) {
    S.mode = mode; S.started = true; S.ended = false; S.paused = false; respeed = false;
    clearLines();
    R.reset();
    anchor(0);
    if (mode === 'sound') { musicStop(false); anchor(0); if (!musicStart()) { S.mode = 'silent'; anchor(0); say(T('音を用意できなかったため、音なしで再生しています。', 'Sound could not be prepared, so this is playing without sound.'), 9000); } }
    B.classList.add('ys-started'); B.classList.remove('ys-ended');
    if (startBox) startBox.hidden = true;
    if (endBox) endBox.hidden = true;
    setPausedUI();
    run();
    const f = pauseBtn; if (f && D.activeElement && startBox && startBox.contains(D.activeElement)) f.focus({ preventScroll: true });
  }
  function startSilent() {
    if (actx) { try { actx.close(); } catch (e) { } actx = null; orch = null; }
    begin('silent');
  }
  function startSound() {
    // 音は、このボタンを押したあとにだけ鳴らす
    let AC = G.AudioContext || G.webkitAudioContext;
    try { actx = AC ? new AC() : null; } catch (e) { actx = null; }
    if (!actx) { startSilent(); say(T('この端末では音を出せないため、音なしで再生しています。', 'Sound is not available here, so this is playing without sound.'), 9000); return; }
    quiet = G.TomoshibiSound.exit(actx, { isOn: () => S.mode === 'sound' && S.started && !S.paused });
    try { const r = actx.resume && actx.resume(); if (r && r.catch) r.catch(() => {}); } catch (e) { }
    begin('sound');
  }
  function finish() {
    S.ended = true; endedAt = perf(); endExtra = 0;
    if (S.mode === 'sound') musicStop(true);
    showLine(-1);
    B.classList.add('ys-ended');
    if (endBox) { endBox.hidden = false; if (againBtn) setTimeout(() => { try { againBtn.focus({ preventScroll: true }); } catch (e) { } }, 600); }
  }
  function togglePause() {
    if (!S.started) return;
    if (!S.paused) {
      pausedT = clockT();
      if (S.ended) endExtra += (perf() - endedAt) / 1000;
      S.paused = true;
      if (S.mode === 'sound' && actx) quiet.hold(); // 音を下げてから止める（いきなり切ると雑音になる）
      halt(); drawNow();
    } else {
      S.paused = false;
      if (S.ended) endedAt = perf();
      if (S.mode === 'sound' && actx) {
        // 止めているあいだに速さを変えたときは、いまの位置から音を組みなおす
        if (respeed) { anchor(pausedT); if (orch && !S.ended) { try { orch.resync(audioMap()); } catch (e) { } } }
        quiet.free();
      } else anchor(pausedT);
      respeed = false;
      run();
    }
    setPausedUI();
  }
  function restart() {
    if (!S.started) return;
    const wasPaused = S.paused;
    S.paused = false;
    if (S.mode === 'sound' && actx) {
      const go = () => begin('sound');
      if (wasPaused) quiet.free().then(go, go); else go();
    } else begin('silent');
  }
  // 速さ（ほかの展示と同じ：ふつう → ×1.25 → ×1.5 → ふつう）。景色・歌詞・音楽がいっしょに速くなる（音の高さは変わらない）
  function setSpeed(v) {
    const t = clockT();
    speed = v;
    if (!S.paused) anchor(t); else respeed = true;
    if (S.mode === 'sound' && orch && S.started && !S.ended && !S.paused) { try { orch.resync(audioMap()); } catch (e) { } }
    if (speedBtn) {
      speedBtn.textContent = speed === 1 ? T('速さ：ふつう', 'Speed: normal') : T('速さ：×' + speed, 'Speed: ×' + speed);
      speedBtn.setAttribute('aria-pressed', String(speed !== 1));
    }
  }
  if (speedBtn) speedBtn.addEventListener('click', () => { const SPD = [1, 1.25, 1.5, 2]; setSpeed(SPD[(SPD.indexOf(speed) + 1) % SPD.length]); });
  if (btnSound) btnSound.addEventListener('click', startSound);
  if (btnSilent) btnSilent.addEventListener('click', () => startSilent());
  if (pauseBtn) pauseBtn.addEventListener('click', togglePause);
  // 画面（絵）を軽く触っても、一時停止・再開できる（スマホで、ボタンを探さなくても遊べるように。2026-12-19 。見た目と仕掛けは同じ）
  if (cv) {
    let tapAt = -1, tapX = 0, tapY = 0;
    cv.addEventListener('pointerdown', (e) => { if (e.button && e.button !== 0) return; tapAt = perf(); tapX = e.clientX; tapY = e.clientY; }, { passive: true });
    cv.addEventListener('pointerup', (e) => {
      const short = tapAt >= 0 && perf() - tapAt < 450 && Math.hypot(e.clientX - tapX, e.clientY - tapY) < 12;
      tapAt = -1;
      if (short && S.started && !S.ended) togglePause();
    });
    cv.addEventListener('pointercancel', () => { tapAt = -1; });
  }
  if (restartBtn) restartBtn.addEventListener('click', restart);
  if (againBtn) againBtn.addEventListener('click', restart);
  if (textBtn && textSec) textBtn.addEventListener('click', () => {
    const open = !textSec.classList.contains('on');
    textSec.classList.toggle('on', open); textBtn.setAttribute('aria-expanded', String(open));
    B.classList.toggle('ys-text-open', open);
  });
  D.addEventListener('keydown', (e) => {
    if (e.key !== ' ' && e.key !== 'k') return;
    const tg = e.target;
    if (tg && tg !== B && tg !== D.documentElement) return;
    if (!S.started) return;
    e.preventDefault(); togglePause();
  });
  G.addEventListener('resize', resize, { passive: true });
  // 始める前の画面を触っているあいだは、景色を描くのを少し待つ（ボタンの反応を最優先に）
  if (startBox) startBox.addEventListener('pointerdown', () => { holdUntil = perf() + 450; }, { passive: true });

  // ---- 「君」をえらぶ（犬・猫・うさぎ・ハムスター → 種類 → 全身の毛の色 → 模様）----
  // 選んだものはこのページを開いているあいだだけ使う（保存しない）。「えらばない」なら、これまでどおり丸まった光のまま
  // ボタンは一度だけ作り、押したときは表示だけを切りかえる（作り直さないので、1回で確実に反応する）
  const PETS = G.YS_PETS, pickBox = $('petPick');
  if (PETS && pickBox) {
    const sel = { sp: '', br: '', col: 0, pat: 'none', pc: 0 };
    const mkEl = (tag, cls, txt) => { const e = D.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
    const spRow = mkEl('div', 'ys-pp-row'); spRow.setAttribute('role', 'group'); spRow.setAttribute('aria-label', T('どの子ですか', 'Who were they?'));
    const brWrap = mkEl('label', 'ys-pp-br'); const brTxt = mkEl('span', null, T('種類', 'Breed')); const brSel = mkEl('select'); brSel.id = 'petBreed';
    brWrap.appendChild(brTxt); brWrap.appendChild(brSel);
    const colH = mkEl('p', 'ys-pp-lab', T('毛の色（全身）', 'Coat color (all over)')), colRow = mkEl('div', 'ys-pp-cols'); colRow.setAttribute('role', 'group'); colRow.setAttribute('aria-label', T('毛の色（全身）', 'Coat color (all over)'));
    const patWrap = mkEl('label', 'ys-pp-br'), patSel = mkEl('select'); patSel.id = 'petPattern'; patWrap.appendChild(mkEl('span', null, T('模様', 'Pattern'))); patWrap.appendChild(patSel);
    const pcH = mkEl('p', 'ys-pp-lab', T('模様の色', 'Pattern color')), pcRow = mkEl('div', 'ys-pp-cols ys-pp-cols2'); pcRow.setAttribute('role', 'group'); pcRow.setAttribute('aria-label', T('模様の色', 'Pattern color'));
    const prev = mkEl('canvas', 'ys-pp-prev'); prev.setAttribute('aria-hidden', 'true');
    const status = mkEl('p', 'ys-pp-status'); status.setAttribute('aria-live', 'polite');
    const spBtns = {};
    const noneBtn = mkEl('button', 'ys-pp-sp', T('えらばない', 'Skip')); noneBtn.type = 'button';
    for (const k of Object.keys(PETS.LIST)) {
      const b = mkEl('button', 'ys-pp-sp', T(PETS.LIST[k].ja, PETS.LIST[k].en)); b.type = 'button';
      b.addEventListener('click', () => choose(k)); spRow.appendChild(b); spBtns[k] = b;
    }
    noneBtn.addEventListener('click', () => choose('')); spRow.appendChild(noneBtn);
    let colBtns = [], pcBtns = [];
    const css3 = (c) => 'rgb(' + c.join(',') + ')';
    function fillBreeds() {
      while (brSel.firstChild) brSel.removeChild(brSel.firstChild);
      while (patSel.firstChild) patSel.removeChild(patSel.firstChild);
      const L = PETS.LIST[sel.sp];
      for (const b of L.br) { const o = mkEl('option', null, T(b.ja, b.en)); o.value = b.id; brSel.appendChild(o); }
      for (const b of L.pats) { const o = mkEl('option', null, T(b.ja, b.en)); o.value = b.id; patSel.appendChild(o); }
      brSel.value = sel.br; patSel.value = sel.pat;
    }
    // 色見本のボタン（毛の色・模様の色）。一度だけ作る
    function swatches(row, list, set) {
      return list.map((c, i) => {
        const b = mkEl('button', 'ys-pp-col' + (c.c ? '' : ' ys-pp-auto'), c.c ? null : T('自動', 'Auto')); b.type = 'button';
        if (c.c) b.style.backgroundColor = css3(c.c);
        b.title = T(c.ja, c.en); b.setAttribute('aria-label', T(c.ja, c.en));
        b.addEventListener('click', () => { set(i); apply(); });
        row.appendChild(b); return b;
      });
    }
    function apply() {
      for (const k in spBtns) spBtns[k].setAttribute('aria-pressed', k === sel.sp ? 'true' : 'false');
      noneBtn.setAttribute('aria-pressed', sel.sp ? 'false' : 'true');
      brWrap.hidden = colH.hidden = colRow.hidden = patWrap.hidden = prev.hidden = !sel.sp;
      if (!sel.sp) { pcH.hidden = pcRow.hidden = true; R.setPet(null); status.textContent = T('最後まで、丸まった光のままです。', '“You” stays a soft, curled light to the end.'); return; }
      const L = PETS.LIST[sel.sp], b = L.br.find((v) => v.id === sel.br) || L.br[0], c = PETS.COLS[sel.col], p = L.pats.find((v) => v.id === sel.pat) || L.pats[0];
      const has = p.id !== 'none';
      pcH.hidden = pcRow.hidden = !has || p.auto; // 模様を選んだときだけ、模様の色も選べる
      colBtns.forEach((q, i) => q.setAttribute('aria-pressed', i === sel.col ? 'true' : 'false'));
      pcBtns.forEach((q, i) => q.setAttribute('aria-pressed', i === sel.pc ? 'true' : 'false'));
      R.setPet({ sp: sel.sp, br: b.id, col: sel.col, pat: p.id, pc: sel.pc });
      status.textContent = T('最後に、' + c.ja + 'の' + b.ja + (has ? '（' + p.ja + '）' : '') + 'があらわれます。', 'At the end, ' + (/^[aeiou]/i.test(c.en) ? 'an ' : 'a ') + c.en.toLowerCase() + ' ' + b.en + (has ? ' (' + p.en.toLowerCase() + ')' : '') + ' appears.');
      drawPrev();
    }
    function choose(k) {
      sel.sp = k;
      if (k) { const L = PETS.LIST[k]; sel.br = L.br[0].id; sel.col = L.br[0].def || 0; sel.pat = 'none'; sel.pc = 0; fillBreeds(); }
      apply();
    }
    brSel.addEventListener('change', () => { sel.br = brSel.value; const b = PETS.LIST[sel.sp].br.find((v) => v.id === sel.br); if (b) sel.col = b.def || 0; apply(); });
    pickBox.appendChild(spRow); pickBox.appendChild(brWrap); pickBox.appendChild(colH); pickBox.appendChild(colRow); pickBox.appendChild(patWrap); pickBox.appendChild(pcH); pickBox.appendChild(pcRow); pickBox.appendChild(prev); pickBox.appendChild(status);
    patSel.addEventListener('change', () => { sel.pat = patSel.value; sel.pc = 0; apply(); });
    colBtns = swatches(colRow, PETS.COLS, (i) => { sel.col = i; });
    pcBtns = swatches(pcRow, PETS.PATC, (i) => { sel.pc = i; });
    // 見本（画面の細かさに合わせて、くっきり。始める前だけ、ゆっくり息をする）
    const pc = prev.getContext('2d'), p0 = perf();
    const pdpr = Math.min(2.5, G.devicePixelRatio || 1), PW = 260, PH = 150;
    prev.width = Math.round(PW * pdpr); prev.height = Math.round(PH * pdpr);
    // 見本の下地：午後の日だまりのような、やわらかな光の筆あと（一度だけ描いておく）
    const bgC = D.createElement('canvas'); bgC.width = prev.width; bgC.height = prev.height;
    (function paintBg() {
      const x = bgC.getContext('2d'); x.setTransform(pdpr, 0, 0, pdpr, 0, 0);
      const r = (() => { let q = 77; return () => { q = (q * 16807) % 2147483647; return q / 2147483647; }; })();
      const g = x.createRadialGradient(140, 104, 6, 140, 100, 128);
      g.addColorStop(0, 'rgba(255,206,150,0.62)'); g.addColorStop(0.5, 'rgba(196,112,84,0.3)'); g.addColorStop(1, 'rgba(60,30,50,0)');
      x.fillStyle = g; x.fillRect(0, 0, PW, PH);
      x.lineCap = 'round';
      const pal = [[255, 214, 158], [248, 186, 120], [236, 150, 104], [252, 232, 196], [150, 186, 214], [196, 120, 140], [120, 170, 170]];
      for (let i = 0; i < 2600; i++) { // 細い筆あと
        const u = r(), v = r(), dx = (u - 0.5) * 2, dy = (v - 0.62) * 2.3, d = Math.hypot(dx, dy);
        if (d > 1 || r() < d * 0.7) continue;
        const px = u * PW, py = v * PH, fall = 1 - d;
        const ang = -0.5 + Math.sin(px / 38 + py / 52) * 0.45 + (r() - 0.5) * 0.5;
        const len = 5 + r() * 8 * (0.6 + fall), w = 0.45 + r() * 0.95 * (0.5 + fall);
        // 冷たい色は外側にだけ、少し
        let c = pal[(d > 0.55 && r() < 0.16) ? 4 + ((r() * 3) | 0) : (r() * 4) | 0];
        const k = (0.92 + 0.14 * fall) * (0.94 + r() * 0.12); c = [c[0] * k, c[1] * k, c[2] * k]; // 暗い茶色の筋にしない（明るい光の筆あとだけ）
        x.globalAlpha = (0.14 + r() * 0.26) * (0.25 + 0.75 * fall);
        x.strokeStyle = 'rgb(' + (Math.min(255, c[0]) | 0) + ',' + (Math.min(255, c[1]) | 0) + ',' + (Math.min(255, c[2]) | 0) + ')'; x.lineWidth = w;
        const hx = Math.cos(ang) * len * 0.5, hy = Math.sin(ang) * len * 0.5, bd = (r() - 0.5) * 0.5;
        x.beginPath(); x.moveTo(px - hx, py - hy); x.quadraticCurveTo(px - hy * bd, py + hx * bd, px + hx, py + hy); x.stroke();
      }
      // 座布団の影（その子が座る場所）
      x.globalAlpha = 1;
      const s2 = x.createRadialGradient(140, 118, 4, 140, 118, 70);
      s2.addColorStop(0, 'rgba(70,30,30,0.28)'); s2.addColorStop(1, 'rgba(70,30,30,0)');
      x.fillStyle = s2; x.save(); x.translate(140, 118); x.scale(1, 0.32); x.translate(-140, -118); x.fillRect(40, 60, 200, 120); x.restore();
    })();
    function drawPrev() {
      if (S.started || !sel.sp) return;
      const tt = reduce ? 0 : (perf() - p0) / 1000;
      pc.setTransform(1, 0, 0, 1, 0, 0); pc.clearRect(0, 0, prev.width, prev.height); pc.globalAlpha = 1;
      pc.drawImage(bgC, 0, 0);
      pc.setTransform(pdpr, 0, 0, pdpr, 0, 0);
      PETS.draw(pc, 112, 100, 66, tt, { sp: sel.sp, br: sel.br, col: sel.col, pat: sel.pat, pc: sel.pc, look: 0.62, alpha: 1, detail: 0.8 }); // 見本は、目をあけてこちらを見ている顔
    }
    const prevTimer = setInterval(() => { if (S.started) { clearInterval(prevTimer); return; } if ((!startBox || !startBox.hidden) && !reduce && perf() >= holdUntil) drawPrev(); }, 1000 / 8);
    choose('dog');
  }

  // 長さの表示
  const lenEl = $('ysLen');
  if (lenEl) lenEl.textContent = EN ? 'About ' + Math.max(1, Math.round(DUR / 60)) + ' min' : '約' + Math.max(1, Math.round(DUR / 60)) + '分';

  resize();
  drawNow();
  if (!reduce) run(); // 動きを減らす設定なら、始めるまでは止まった絵
  // 選ぶ所と画質のボタンがそろい、共通の部品も動き終わってから、始まりの画面を出す（your-sound.css）
  const showStart = () => startBox.classList.add('ready');
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', showStart, { once: true }); else showStart();
})();
