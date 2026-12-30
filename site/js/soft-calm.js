// 文字のまわりを、なめらかに静かにする（英単語・情報・心理学のページの背景で使う）。
// 文字のある場所を四角く切り抜くと、背景に空洞があるように見える。そこで、文字の上はほとんど消し、
// 外へ向かって少しずつ元の明るさに戻す。文字の大きさが変わったときも、ゆっくり形を変える
(function () {
  'use strict';
  const CELL = 10; // 画面を 10px のます目に分けて、ます目ごとに「どのくらい見せるか」（0〜1）を持つ
  function create() {
    let W = 0, H = 0, nx = 0, ny = 0, cur = null, to = null, key = '', moving = false, cv = null, stale = true;
    // 形が変わったときだけ true を返す
    // spots：[左, 上, 右, 下, ぼかす幅]　角は丸く（短いほうの半分まで）、外側ほどゆっくり戻す
    function set(w, h, spots) {
      const k = w + '/' + h + '/' + spots.map((s) => s.map(Math.round).join()).join(';');
      if (k === key) return false;
      key = k;
      const fresh = w !== W || h !== H || !cur;
      W = w; H = h; nx = Math.ceil(w / CELL) + 1; ny = Math.ceil(h / CELL) + 1;
      if (fresh) { cur = new Float32Array(nx * ny); to = new Float32Array(nx * ny); }
      to.fill(1);
      for (const [l, t, r, b, soft] of spots) {
        const hw = (r - l) / 2, hh = (b - t) / 2, cx = l + hw, cy = t + hh, rad = Math.min(hw, hh);
        const x0 = Math.max(0, Math.floor((l - soft) / CELL)), x1 = Math.min(nx - 1, Math.ceil((r + soft) / CELL));
        const y0 = Math.max(0, Math.floor((t - soft) / CELL)), y1 = Math.min(ny - 1, Math.ceil((b + soft) / CELL));
        for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
          const dx = Math.max(0, Math.abs(i * CELL - cx) - (hw - rad)), dy = Math.max(0, Math.abs(j * CELL - cy) - (hh - rad));
          const u = Math.min(1, Math.max(0, (Math.hypot(dx, dy) - rad) / soft)), v = u * u * (3 - 2 * u), n = j * nx + i;
          to[n] *= v;
        }
      }
      if (fresh) cur.set(to); else moving = true;
      stale = true;
      return true;
    }
    // 1コマごとに、少しずつ次の形へ。jump のときは、すぐに次の形にする（動きを止めているとき）
    function step(jump) {
      if (!moving) return;
      let far = 0;
      stale = true;
      for (let i = 0; i < cur.length; i++) { const d = to[i] - cur[i]; if (d) { cur[i] = jump ? to[i] : cur[i] + d * 0.07; far = Math.max(far, Math.abs(d)); } }
      if (jump || far < 0.004) { cur.set(to); moving = false; }
    }
    // その場所で、どのくらい見せるか（となりのます目となめらかにつなぐ）
    function at(px, py) {
      if (!cur) return 1;
      const fx = Math.min(nx - 1.001, Math.max(0, px / CELL)), fy = Math.min(ny - 1.001, Math.max(0, py / CELL)), i = fx | 0, j = fy | 0, a = fx - i, b = fy - j, n = j * nx + i;
      return (cur[n] * (1 - a) + cur[n + 1] * a) * (1 - b) + (cur[n + nx] * (1 - a) + cur[n + nx + 1] * a) * b;
    }
    // 線で描いた輪などを、同じ形でぼかす：別の紙に描いた絵 x から、文字の所をなめらかに消す
    function fade(x) {
      if (!cur) return;
      if (!cv) cv = document.createElement('canvas');
      if (stale) {
        stale = false;
        cv.width = nx; cv.height = ny;
        const c = cv.getContext('2d'), im = c.createImageData(nx, ny);
        for (let i = 0; i < cur.length; i++) im.data[i * 4 + 3] = 255 * (1 - cur[i]);
        c.putImageData(im, 0, 0);
      }
      x.save(); x.globalCompositeOperation = 'destination-out'; x.imageSmoothingEnabled = true;
      x.drawImage(cv, -CELL / 2, -CELL / 2, nx * CELL, ny * CELL);
      x.restore();
    }
    return { set, step, at, fade };
  }
  window.TomoshibiCalm = { create };
})();
