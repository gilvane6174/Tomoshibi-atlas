// 「国ごとの緊急の番号と相談先」：国を選ぶと、ページの表にある番号と、確認済みの公式リンク（data/directory.json）を1か所に出す。
// 番号はページの表だけを正とする（このプログラムには書かない）。選んだ国は送らない・残さない。文字はすべて textContent で入れる。
import { setupKanaSwitch } from './kana-switch.js';

const EN = document.documentElement.lang === 'en';
const $ = (id) => document.getElementById(id);
let kana = false, dir = null, names = new Map(), extraId = ''; // extraId：「今日の世界」などから来た、番号も相談先もまだ無い国
const say = (a) => (EN ? a[2] : kana ? a[1] : a[0]);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const rows = new Map([...document.querySelectorAll('tr[data-c]')].map((r) => [r.dataset.c, r]));
const cellText = (n) => { const h = n.cloneNode(true); h.querySelector('.ch-note')?.remove(); return (h.querySelector(kana ? '.kana-alt' : '.kana-std') || h).textContent.trim(); };
const GROUPS = [
  ['mental', ['こころの相談', 'こころの そうだん', 'Mental health']],
  ['welfare', ['福祉・暮らし', 'ふくし・くらし', 'Welfare and daily life']],
  ['safety', ['防災・防犯', 'ぼうさい・ぼうはん', 'Disasters and crime']],
  ['security', ['詐欺・サイバー被害', 'さぎ・サイバー ひがい', 'Scams and cyber threats']],
  ['outbreak', ['感染症', 'かんせんしょう', 'Infectious diseases']],
];
const linksOf = (id) => GROUPS.map(([k, name]) => [name, dir?.countries?.[id]?.[k] || []]).filter(([, l]) => l.length);
const safe = (u) => { try { const x = new URL(u); return x.protocol === 'https:' && !x.username && !x.password ? x.href : null; } catch { return null; } };
const nameOf = (id) => (rows.has(id) ? cellText(rows.get(id).cells[0]) : EN ? names.get(id)?.enName : names.get(id)?.ja) || id;

function draw() {
  const id = $('ch-sel').value, out = $('ch-out');
  out.replaceChildren();
  if (!id) return;
  const box = el('div', 'ch-card'), row = rows.get(id);
  box.append(el('h3', '', nameOf(id)));
  if (row) {
    const dl = el('dl', 'ch-nums'), head = row.closest('table').tHead.rows[0].cells;
    for (let i = 1; i < 4; i++) { const d = el('div'); d.append(el('dt', '', cellText(head[i])), ...row.cells[i].textContent.split(/ [・/] /).map((n) => el('dd', '', n))); dl.append(d); }
    box.append(dl);
    const note = row.querySelector('.ch-note');
    if (note) box.append(el('p', 'ch-say', (note.querySelector(kana ? '.kana-alt' : '.kana-std') || note).textContent));
  } else box.append(el('p', 'ch-say', say(['この国の緊急の番号は、まだ確かめていません。大使館や、その国の公式のページで確かめてください。', 'この くにの きんきゅうの ばんごうは、まだ たしかめて いません。たいしかんや、その くにの こうしきの ページで たしかめて ください。', 'We have not checked the emergency numbers for this country. Please check with an embassy or an official page of that country.'])));
  const src = row?.cells[0].querySelector('a[target]');
  if (src) { const p = el('p', 'item-meta'), a = el('a', '', say(['番号の出典と、大使館・総領事館の連絡先（外務省）', 'ばんごうの しゅってんと、たいしかん・そうりょうじかんの れんらくさき（がいむしょう）', 'Source (Ministry of Foreign Affairs of Japan, in Japanese)'])); a.href = src.href; a.target = '_blank'; a.rel = 'noopener noreferrer'; p.append(a); box.append(p); }
  const groups = id === 'JPN' ? [] : linksOf(id);
  for (const [name, list] of groups) {
    const ul = el('ul');
    for (const l of list.slice(0, 6)) {
      const href = safe(l.url); if (!href) continue;
      const li = el('li'), pick = (o) => (EN ? o?.en : kana ? o?.jaKana || o?.ja : o?.ja) || '', a = el('a', '', pick(l.name));
      a.href = href; a.target = '_blank'; a.rel = 'noopener noreferrer';
      li.append(a); if (l.desc) li.append(el('span', 'ch-desc', pick(l.desc)));
      ul.append(li);
    }
    box.append(el('h4', '', say(name)), ul);
  }
  if (id === 'JPN') { const p = el('p'), a = el('a', '', say(['日本の相談先は、こちらのページにまとめています', 'にほんの そうだんさきは、こちらの ページに まとめて います', 'Help in Japan is listed on this page'])); a.href = EN ? 'japan-guide.en.html' : 'troubles.html'; p.append(a); box.append(p); }
  else if (!groups.length && dir) box.append(el('p', 'item-meta', say(['この国の公式の相談先は、まだ載せていません。', 'この くにの こうしきの そうだんさきは、まだ のせて いません。', 'No official services are listed for this country yet.'])));
  out.append(box);
}
function list() {
  const s = $('ch-sel'), now = s.value, cmp = new Intl.Collator(EN ? 'en' : 'ja');
  const more = dir ? Object.keys(dir.countries).filter((id) => !rows.has(id) && names.has(id) && linksOf(id).length) : [];
  const group = (label, ids) => { const g = el('optgroup'); g.label = label; for (const [id, n] of ids.map((id) => [id, nameOf(id)]).sort((a, b) => cmp.compare(a[1], b[1]))) { const o = el('option', '', n); o.value = id; g.append(o); } return g; };
  const first = el('option', '', say(['選んでください', 'えらんで ください', 'Please choose'])); first.value = '';
  s.replaceChildren(first, group(say(['緊急の番号がある国・地域', 'きんきゅうの ばんごうが ある くに・ちいき', 'With emergency numbers']), [...rows.keys()]));
  if (extraId && names.has(extraId)) more.push(extraId);
  if (more.length) s.append(group(say(['相談先のリンクだけの国・地域', 'そうだんさきの リンクだけの くに・ちいき', 'Links only']), more));
  s.value = now;
}
const fromHash = () => { const id = /^#c-([A-Z]{3})$/.exec(location.hash)?.[1]; if (id && names.has(id) && ![...$('ch-sel').options].some((o) => o.value === id)) { extraId = id; list(); } if (!id || ![...$('ch-sel').options].some((o) => o.value === id)) return; $('ch-sel').value = id; draw(); $('ch-h').scrollIntoView(); };

setupKanaSwitch((on) => { kana = on; list(); draw(); });
$('ch-form').hidden = false;
list();
fromHash();
$('ch-sel').addEventListener('change', draw);
addEventListener('hashchange', fromHash);
const get = (u) => fetch(u, { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
Promise.all([get('data/directory.json'), get('data/geo/country-index.json')]).then(([d, c]) => {
  dir = d; if (c) names = new Map(c.map((x) => [x.id, x]));
  list(); fromHash(); draw();
});
