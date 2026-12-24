// 長い一覧を100件ずつ見せる部品（このサイトの更新・セキュリティ対策の記録・過去の記録の一覧）。
// データは全部残したまま、画面に出す分だけを区切る。印刷は、いま出しているページだけになる（その案内も出す）。

const isEn = document.documentElement.lang === 'en';
export const PAGE_SIZE = 100;
// n件目から始まるページの範囲（全体が短くなっても、はみ出さない）
export const pageRange = (total, page, size = PAGE_SIZE) => {
  const last = Math.max(0, Math.ceil(total / size) - 1), p = Math.min(Math.max(0, page), last);
  return { page: p, last, from: p * size, to: Math.min(total, (p + 1) * size) };
};

// 一覧の先頭へ移る。長い一覧なので、なめらかに動かさずにすぐ移る。上に固定した帯に隠れないようにする
function toTop(target) {
  const bar = document.querySelector('.doc-top')?.getBoundingClientRect().height || 0;
  scrollTo({ top: scrollY + target.getBoundingClientRect().top - bar - 20, behavior: 'instant' });
  if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
  target.focus({ preventScroll: true });
}

// target の中身を items の1ページ分にする。draw(items) は、その分の要素を返す
export function showPaged(target, items, draw) {
  let page = 0;
  const bar = (r) => {
    const nav = document.createElement('nav');
    nav.className = 'pager';
    nav.setAttribute('aria-label', isEn ? 'Pages of this list' : 'この一覧のページ');
    const button = (label, to, on) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'text-btn';
      b.textContent = label;
      b.disabled = !on;
      b.addEventListener('click', () => { page = to; render(); toTop(target); });
      return b;
    };
    const now = document.createElement('span');
    now.className = 'pager-now';
    now.textContent = isEn ? `${r.from + 1}–${r.to} of ${items.length}` : `${items.length}件中 ${r.from + 1}〜${r.to}件目`;
    const note = document.createElement('small');
    note.className = 'pager-print';
    note.textContent = isEn ? 'Printing covers only the items shown now.' : '印刷されるのは、いま表示している分だけです。';
    nav.append(button(isEn ? `Newer ${PAGE_SIZE}` : `新しい${PAGE_SIZE}件へ`, r.page - 1, r.page > 0), now, button(isEn ? `Older ${PAGE_SIZE}` : `古い${PAGE_SIZE}件へ`, r.page + 1, r.page < r.last), note);
    return nav;
  };
  function render() {
    const r = pageRange(items.length, page);
    page = r.page;
    target.replaceChildren(...(r.last ? [bar(r)] : []), draw(items.slice(r.from, r.to)), ...(r.last ? [bar(r)] : []));
  }
  render();
}
