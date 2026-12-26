// この展示だけの動き。何も保存しない・外部と通信しない。点滅はしない（明るさは、数秒かけてゆっくり変える）
// 止める・速さ・画質・文字で見る・鑑賞モード・動きを減らす設定は、共通の道具（site/js/quiet-kit.js の room）が受け持つ
(function () {
  'use strict';
  const K = window.QuietKit; if (!K) return;
  const { mk, rng, lin, dots, gems, stars, put, hs } = K;
  let A = null;
  // 動かない絵は、画面の大きさごとに一度だけ描いて、光の粒に置きかえる
  function layout(S) {
    const cv = mk(S.W * S.bq, S.H * S.bq), c = cv.getContext('2d', { willReadFrequently: true }); c.setTransform(cv.width / S.W, 0, 0, cv.height / S.H, 0, 0);
    c.fillStyle = lin(c, 0, 0, 0, S.H, [[0, '#0a1240'], [1, '#3a4a80']]); c.fillRect(0, 0, S.W, S.H); stars(c, rng(1), S.W, S.H, 900, 1, 0.5);
    dots(cv, 1, { n: 0.3, loose: 0.6 }); A = { bg: cv, gem: gems(cv, S.eco, 0.8, 0.7) };
  }
  // 毎コマは、動く所だけを描く
  function draw(S, c) {
    c.drawImage(A.bg, 0, 0, S.W, S.H); c.save(); c.globalCompositeOperation = 'lighter'; A.gem.forEach((g, i) => { c.globalAlpha = 0.3 + 0.2 * Math.sin(S.T * 0.5 + i * Math.PI); c.drawImage(g, 0, 0, S.W, S.H); });
    for (const p of S.lights) put(c, '255,220,160', p.x, p.y, 30, Math.sin(Math.PI * Math.min(1, (S.T - p.t) / 5))); c.restore(); c.globalAlpha = 1;
  }
  K.room({ layout, init: (S) => { S.lights = []; }, update: (S) => { S.lights = S.lights.filter((p) => S.T - p.t < 5); }, draw, tap: (S, x, y) => { S.lights.push({ x, y, t: S.T }); }, add: (S) => { S.lights.push({ x: S.W * hs(S.lights.length, 1), y: S.H * 0.4, t: S.T }); } });
})();
