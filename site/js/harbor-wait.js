// 夜の港：絵が描けるまでのあいだ、文書の形の文字を見せない（head で読む普通のスクリプト）。
// 絵が描けたら harbor.js が外す。部品が届かないときや、8秒たっても描けないときは、ふつうの文書として読めるように外す。通信・保存なし
(function () {
  'use strict';
  const root = document.documentElement;
  const done = () => root.classList.remove('mh-wait');
  root.classList.add('mh-wait');
  setTimeout(done, 8000);
  window.addEventListener('error', (e) => { if (!e.target || e.target === window || e.target.tagName === 'SCRIPT') done(); }, true);
})();
