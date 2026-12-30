// 吉岡美術館の展示を紙に刷るとき、いまの絵を1枚だけ写して、題名と説明の上に置く（見た目は print.css）。
// ・立体の絵（WebGL）は、描いた直後でないと写せないので、刷る直前に1コマ描いてもらう（museum-quality.js の frameNow）
// ・写せなかったとき・絵を出せない端末では、絵の場所をあけず、文章だけを刷る
// ・入る前の注意が出ている間は、写さない（print.css が、注意だけを刷る）
// 写した絵は、このページの中だけで使い、刷り終わったら消す。何も送らず、何も保存しない。
(function () {
  'use strict';
  const D = document, G = window, B = D.body;
  const EN = (D.documentElement.lang || '').toLowerCase().startsWith('en');
  let made = [];
  const frame = D.createElement('div'), pic = D.createElement('canvas'); // 刷るときの絵と、その枠（ふだんは隠れている。大きさは print.css）
  frame.id = 'printPic'; frame.className = 'print-only'; frame.style.display = 'none'; frame.setAttribute('aria-hidden', 'true'); frame.append(pic);
  D.querySelector('main.mu-room')?.prepend(frame);
  const clear = () => { for (const e of made) e.remove(); made = []; frame.classList.remove('ready'); pic.width = pic.height = 1; };

  // ほとんどまっ黒（まだ描けていない・写せない）なら、使わない
  function empty(cv) {
    const s = D.createElement('canvas'); s.width = s.height = 24;
    const c = s.getContext('2d', { willReadFrequently: true });
    c.drawImage(cv, 0, 0, 24, 24);
    const px = c.getImageData(0, 0, 24, 24).data;
    let lit = 0;
    for (let i = 0; i < px.length; i += 4) if (Math.max(px[i], px[i + 1], px[i + 2]) > 20) lit++;
    return lit < 8;
  }
  function picture(main) {
    const base = D.getElementById('scene');
    if (!base || !base.width || B.classList.contains('no-gl') || B.classList.contains('fallback')) return null;
    if (G.MuQ && G.MuQ.frameNow) G.MuQ.frameNow();
    const cv = pic, k = Math.min(1, 2000 / Math.max(base.width, base.height));
    cv.width = Math.round(base.width * k); cv.height = Math.round(base.height * k);
    const c = cv.getContext('2d');
    if (!c) return null;
    for (const e of main.children) { // 重ねている絵も、画面と同じ順と濃さで
      if (e.tagName !== 'CANVAS' || !e.width) continue;
      const s = getComputedStyle(e);
      if (s.display === 'none' || s.visibility === 'hidden') continue;
      c.globalAlpha = Number(s.opacity);
      c.globalCompositeOperation = s.mixBlendMode === 'normal' ? 'source-over' : s.mixBlendMode;
      c.drawImage(e, 0, 0, cv.width, cv.height);
    }
    return empty(cv) ? null : cv;
  }
  G.addEventListener('beforeprint', () => {
    clear();
    const main = D.querySelector('main.mu-room'), gate = D.getElementById('gate');
    if (!main || (gate && !gate.hidden)) return;
    let cv = null;
    try { cv = picture(main); } catch (e) { cv = null; } // 絵が無くても、文章は刷る
    frame.classList.toggle('ready', !!cv);
    // 文字の版が無い・まだ空の部屋では、絵の説明（読み上げ用と同じ文）を刷る
    const text = D.getElementById('text'), body = D.getElementById('textBody'), said = D.getElementById('scene')?.getAttribute('aria-label');
    if (said && (!text || (body && !body.textContent.trim()))) {
      const p = D.createElement('p');
      p.className = 'print-only'; p.id = 'printText';
      p.textContent = said.replace(EN ? /\s*A text version is available[^.]*\.\s*$/ : /文字の版は「文字で見る」から読めます。$/, '');
      const how = D.getElementById('how') || D.querySelector('#menu h2');
      if (how) { how.before(p); made.push(p); }
    }
  });
  G.addEventListener('afterprint', clear);
})();
