// 電気もネットもない日の知識：印刷のボタンだけを動かすプログラム（外部への通信・保存はしない）
// 「このページを印刷」はページ全体、「要点カードだけ印刷」は持ち出し用のカードの枠だけを印刷する（css/survival.css の印刷用の指定）
(function () {
  'use strict';
  const root = document.documentElement;
  // data-print="card"：カードの枠だけ。data-print="page"：ページ全体。それ以外（例："memo"）：その id の節だけを印刷する
  const done = () => {
    root.classList.remove('sv-print-card', 'sv-print-sec');
    for (const el of document.querySelectorAll('.sv-print-target')) el.classList.remove('sv-print-target');
  };
  window.addEventListener('afterprint', done);
  for (const btn of document.querySelectorAll('button[data-print]')) {
    btn.addEventListener('click', () => {
      const what = btn.getAttribute('data-print');
      done();
      if (what === 'card') root.classList.add('sv-print-card');
      else if (what !== 'page') {
        const sec = document.getElementById(what);
        if (sec) { sec.classList.add('sv-print-target'); root.classList.add('sv-print-sec'); }
      }
      window.print();
      // afterprint が来ないブラウザのために、印刷の画面を閉じたあとの次の操作で元に戻す
      // （印刷の準備中にカードだけの指定が外れて全ページが印刷されないよう、時間では戻さない）
      const once = () => { done(); window.removeEventListener('pointerdown', once); window.removeEventListener('keydown', once); };
      setTimeout(() => { window.addEventListener('pointerdown', once); window.addEventListener('keydown', once); }, 0);
    });
  }
})();
