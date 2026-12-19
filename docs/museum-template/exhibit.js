// この展示だけの動き。何も保存しない・外部と通信しない。
// 「動きを止める」ボタン：押すと body に ex-paused を付け外しする。動きを減らす設定では最初から止める。
(() => {
  const btn = document.getElementById('ex-pause');
  if (!btn) return;
  const set = (on) => { document.body.classList.toggle('ex-paused', on); btn.setAttribute('aria-pressed', String(on)); };
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) set(true);
  btn.addEventListener('click', () => set(btn.getAttribute('aria-pressed') !== 'true'));
})();
