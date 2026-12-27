// 「探したが、いまは載せていないもの」のページ（not-listed.html）。data/directory.json の notListed を一覧にする。
// 理由は種類ごとに決まった文だけを出す（not-listed.js。相手のサイトや団体を悪く書かない）。文字はすべて textContent で入れる
import { notListedLines } from './not-listed.js';
import { keepTail } from './tail.js';

const isEn = document.documentElement.lang === 'en';
const el = (tag, text) => {
  const e = document.createElement(tag);
  if (text != null) e.textContent = text;
  return e;
};
const GROUP = isEn
  ? { site: 'Whole site', country: 'Countries and regions (globe)', prefecture: 'Japan (prefectures and cities)' }
  : { site: 'サイト全体', country: '国・地域（地球儀）', prefecture: '日本（都道府県・市区町村）' };

async function show() {
  const target = document.getElementById('not-listed');
  if (!target) return;
  try {
    const dir = await (await fetch('data/directory.json', { cache: 'no-cache' })).json();
    const items = Array.isArray(dir.notListed) ? dir.notListed : [];
    const frag = document.createDocumentFragment();
    for (const scope of ['site', 'country', 'prefecture']) {
      const lines = notListedLines(items.filter((x) => x.scope === scope), isEn ? 'en' : 'ja');
      if (!lines.length) continue;
      frag.append(el('h3', GROUP[scope]));
      const ul = el('ul');
      for (const x of lines) {
        const li = el('li');
        li.append(el('strong', x.name), keepTail(el('span', ' — ' + x.reason)));
        ul.append(li);
      }
      frag.append(ul);
    }
    if (!frag.childNodes.length) frag.append(el('p', isEn ? 'Nothing at the moment.' : 'いまはありません。'));
    target.replaceChildren(frag);
  } catch {
    target.replaceChildren(el('p', isEn ? 'The list could not be loaded.' : '一覧を読み込めませんでした。'));
  }
}
show();
