// 吉岡美術館の展示に共通の「画質」：軽い・ふつう・きれい。
// ・入る前の画面（音の有無を選ぶところ）と、展示の中の操作（#quality）の両方で選べる。どちらで変えても同じになる
// ・軽い：細かさを下げ、1秒あたりのコマ数を半分（約30コマ）にする。電池の減りと熱もおさえる。絵の内容と仕掛けは同じ
// ・きれい：端末の画面の細かさに合わせて描く。新しい端末向け
// ・細かさの変え方は、それぞれの展示が #quality の値（eco / auto / high）を見て決める
// 選んだものは保存しない（展示ごとに選ぶ）。何も送らない。外部の読み込みはない。innerHTML は使わない。
(function () {
  'use strict';
  const D = document, G = window;
  if (!D.body || G.MuQ) return;
  const EN = (D.documentElement.lang || '').toLowerCase().startsWith('en');
  const NAMES = EN ? { eco: 'Light', auto: 'Normal', high: 'Fine' } : { eco: '軽い', auto: 'ふつう', high: 'きれい' };
  const ORDER = ['eco', 'auto', 'high'];
  let sel = D.getElementById('quality');
  if (!sel) {
    const ctrl = D.getElementById('ctrl');
    sel = D.createElement('select'); sel.id = 'quality';
    if (ctrl) ctrl.insertBefore(sel, D.getElementById('immerse'));
  }
  sel.setAttribute('aria-label', EN ? 'Picture quality' : '画質');
  const now = 'auto'; // ブラウザが選択欄だけを前の値に戻すことがあるので、いつも「ふつう」から始める（選んだものは保存しない）
  sel.replaceChildren(...ORDER.map((v) => { const o = D.createElement('option'); o.value = v; o.textContent = (EN ? 'Quality: ' : '画質：') + NAMES[v]; return o; }));
  sel.value = now;

  // ---- 軽い：コマ数を約半分に ----
  const raf0 = G.requestAnimationFrame.bind(G), caf0 = G.cancelAnimationFrame.bind(G), ids = new Map(), ran = new WeakMap(), due = new Map(); // due … 予約したまま、まだ描いていないコマ
  G.requestAnimationFrame = (cb) => {
    if (typeof cb !== 'function') return raf0(cb);
    const step = (t) => {
      if (sel.value === 'eco' && t - (ran.get(cb) || -99) < 30) { ids.set(first, raf0(step)); return; }
      ids.delete(first); due.delete(first); ran.set(cb, t); cb(t);
    };
    const first = raf0(step);
    due.set(first, cb);
    return first;
  };
  G.cancelAnimationFrame = (id) => { caf0(ids.has(id) ? ids.get(id) : id); ids.delete(id); due.delete(id); };
  // 予約してあるコマを、いますぐ描く（紙に刷る直前に、絵を写すため。museum-print.js）
  const frameNow = () => { for (const [id, cb] of [...due]) { G.cancelAnimationFrame(id); cb(performance.now()); } };

  // ---- 選ぶボタン（入る前の画面用） ----
  const groups = [];
  const sync = () => groups.forEach((g) => g.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.q === sel.value))));
  sel.addEventListener('change', sync);
  function picker() {
    const box = D.createElement('div'); box.className = 'mu-q'; box.setAttribute('role', 'group'); box.setAttribute('aria-label', EN ? 'Picture quality' : '画質');
    const h = D.createElement('p'); h.className = 'mu-q-h'; h.textContent = EN ? 'Picture quality' : '画質';
    const row = D.createElement('div'); row.className = 'mu-q-row';
    const btns = ORDER.map((v) => {
      const b = D.createElement('button'); b.type = 'button'; b.dataset.q = v; b.textContent = NAMES[v];
      b.addEventListener('click', () => { if (sel.value === v) return; sel.value = v; sel.dispatchEvent(new Event('change', { bubbles: true })); });
      row.appendChild(b); return b;
    });
    const note = D.createElement('p'); note.className = 'mu-q-n'; note.textContent = EN ? 'Slow? Choose Light. You can change this later.' : '重いときは「軽い」。あとから変えられます。';
    box.append(h, row, note);
    box.addEventListener('click', (e) => e.stopPropagation()); // まわりに触れたときに、そのまま入ってしまわないように
    groups.push(btns); sync();
    return box;
  }
  G.MuQ = { picker, frameNow };
  const row = D.querySelector('#gate .gate-btns') || D.querySelector('#start .ys-btns');
  if (row) row.parentNode.insertBefore(picker(), row);
})();
