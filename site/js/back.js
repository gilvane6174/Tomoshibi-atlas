// 「←」（前のページへ戻る）：トップ以外の全ページで、左上に1つだけ置く。ページごとに別のボタンを作らない。
// 目次（#）で動いた分は飛ばして、ひとつ前の「ページ」へ戻る。前のページがこのサイトに無いとき（アイコンや共有のリンク、ほかのサイトから開いたとき）は、地球儀のページへ。
// 何も保存しない・送らない。JavaScript が使えないときは、もとからある「地球儀に戻る」「吉岡美術館」のリンクを使う
(function () {
  'use strict';
  const D = document, HOME = new URL('../', D.currentScript.src).pathname, EN = /^en/i.test(D.documentElement.lang || '');
  if (D.querySelector('.app-back')) return;
  const spots = [['.doc-top', 'icon-btn'], ['.mu-top', 'icon-btn'], ['.st-nav, .br-nav, #nv', 'on-art'], ['.mh-title', 'on-art']];
  const found = spots.map(([s, c]) => [D.querySelector(s), c]).find(([e]) => e);
  if (!found) return;
  const b = D.createElement('button');
  b.type = 'button';
  b.className = `app-back ${found[1]}`;
  b.textContent = '←';
  b.title = EN ? 'Back to the previous page' : '前のページへ戻る';
  b.setAttribute('aria-label', b.title);
  const home = () => location.assign(HOME + (EN ? '?lang=en' : '') + '#return');
  const page = (u) => { if (u === null) return ''; try { const x = new URL(u); return x.origin + x.pathname + x.search; } catch { return ''; } };
  // このサイトは参照元を送らない設定なので、ブラウザはほかのページの住所を伏せて（null）返す。一覧に入るのは同じ置き場所のページだけなので、伏せてあるものは戻ってよいページとして扱う
  const ours = (u) => { if (u === null) return true; try { const x = new URL(u); return x.origin === location.origin && x.pathname.startsWith(HOME); } catch { return false; } };
  let busy = false; // 続けて押しても、戻るのは1つだけ
  addEventListener('pageshow', () => { busy = false; });
  b.addEventListener('click', (e) => {
    e.stopPropagation(); // 後ろの絵には渡さない
    if (busy) return;
    busy = true;
    let moved = false;
    const mark = () => { moved = true; busy = false; };
    addEventListener('pagehide', mark, { once: true });
    const giveUp = () => { if (!moved && !D.hidden) home(); busy = false; };
    // 新しいブラウザは履歴の中身（このサイトの分だけ）が分かるので、同じページの中の移動を飛ばす。このサイトのページが前に無ければ、ほかのサイトへは戻さず、地球儀のページへ
    const nav = window.navigation, now = nav && nav.currentEntry;
    if (now) {
      const prev = nav.entries().slice(0, Math.max(0, now.index)).reverse().find((x) => ours(x.url) && page(x.url) !== page(location.href));
      if (!prev) return giveUp();
      // ページを移る途中でも「取り消し」の知らせが来ることがあるので、ここでは決めず、下の時間切れで決める
      try { nav.traverseTo(prev.key).committed.catch(() => {}); } catch { return giveUp(); }
    } else {
      // 履歴の中身が分からない古いブラウザ：ほかのサイトから来たと分かるときだけ地球儀のページへ。あとは、ひとつ前へ戻る
      if (history.length < 2 || (D.referrer && !ours(D.referrer))) return giveUp();
      addEventListener('popstate', mark, { once: true });
      history.back();
    }
    setTimeout(giveUp, 6000); // 遅い通信（災害のときなど）で、戻るとちゅうにトップへ飛ばさない
  });
  found[0].prepend(b);
  D.documentElement.classList.add('has-back');
})();
