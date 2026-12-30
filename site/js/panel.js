// 詳細パネル・一覧パネル・使い方パネル。要素はすべて createElement と textContent で組み立てる。

import { t, pick, pickText, setRich, lang } from './i18n.js';
import { groupIcon } from './icons.js';
import { sourceName } from './source-name.js';
import { notListedLines } from './not-listed.js';
import { natureBadge } from './nature.js';
import { LAYERS, layerById, DIR_LAYERS, SAFETY_LAYERS, safeHttpsUrl, formatDate, countryName, ageDays, ageLabel } from './data.js';

const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};

function link(url, text) {
  const href = safeHttpsUrl(url);
  if (!href) return null;
  const a = el('a', null, text);
  a.href = href;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  a.referrerPolicy = 'no-referrer';
  return a;
}

const badge = (cls, text) => el('span', 'badge ' + cls, text);

export function entry(item, { countryMap, asButton = false, onClick, detail = false } = {}) {
  const layer = layerById(item.layer);
  const box = el('article', 'entry ' + layer.group + (item.superseded ? ' is-superseded' : ''));
  box.style.setProperty('--dot', layer.color);

  // 灯（支える情報）か警鐘（注意が必要な情報）かを、小さな印と文字で示す
  const kind = el('p', 'entry-kind ' + layer.group);
  kind.append(groupIcon(layer.group), el('span', null, t('badge.group.' + layer.group)));
  box.append(kind);

  const title = pickText(item.title);
  const head = el(asButton ? 'button' : 'h3', 'entry-title ' + item.importance, title.text);
  if (asButton) {
    head.type = 'button';
    head.addEventListener('click', onClick);
  }
  if (title.shownIn !== lang) head.lang = title.shownIn;
  box.append(head);

  // 状態の表示：以前の情報／古い公表／言語
  const flags = el('p', 'entry-flags');
  // 情報の性質（公式発表・統計・試算・速報値など。site/js/nature.js）
  flags.append(natureBadge(item, lang));
  if (item.superseded) flags.append(badge('superseded', t('badge.superseded')));
  else if (item.older) flags.append(badge('stale', t('badge.older')));
  else if (ageDays(item.publishedAt) > 30) flags.append(badge('stale', t('badge.stale')));
  if (title.shownIn === 'ja' && lang === 'en') flags.append(badge('lang', t('badge.jaOnly')));
  if (title.shownIn === 'en' && lang === 'ja') flags.append(badge('lang', t('badge.enOnly')));
  if (flags.childElementCount) box.append(flags);

  if (item.title.original && item.title.original !== title.text) {
    const o = el('p', 'entry-original', item.title.original);
    o.lang = 'en';
    box.append(o);
  }

  if (item.summary) {
    const s = el('p', 'entry-summary');
    if (item.attribution) s.append(el('span', 'entry-attr', pickText(item.attribution).text + (lang === 'en' ? ', ' : '、')));
    s.append(document.createTextNode(pickText(item.summary).text));
    box.append(s);
  }

  const meta = el('p', 'entry-meta');
  const places = (item.countries || []).map((id) => countryName(countryMap?.get(id))).filter(Boolean);
  // 今日の動物たち：公表日・場所の根拠ではなく、「今日の動物」と国名だけを出す
  if (item.layer === 'animals') {
    meta.append(el('span', null, t('meta.today', { date: formatDate(item.publishedAt) })));
    if (places.length) meta.append(el('span', null, places.join(lang === 'en' ? ', ' : '・')));
    box.append(meta);
    const src = link(item.source.url, `${t('link.source')}: ${sourceName(item.source.name, lang)}`);
    if (src) box.append(el('p', 'entry-links').appendChild(src).parentNode);
    return box;
  }
  const age = lang === 'en' ? ` (${ageLabel(item.publishedAt)})` : `（${ageLabel(item.publishedAt)}）`;
  meta.append(el('span', null, t('meta.published', { date: formatDate(item.publishedAt) }) + age));
  if (item.checkedAt) meta.append(el('span', null, t('meta.checked', { date: formatDate(item.checkedAt) })));
  const basis = t('basis.' + item.placeBasis);
  meta.append(el('span', null, places.length ? `${places.join(lang === 'en' ? ', ' : '・')} — ${basis}` : basis));
  // こころと福祉：もとの分類（こころ／福祉）を小さく示す
  if (item.sub) meta.append(el('span', 'tag sub-' + item.sub, t('sub.' + item.sub)));
  for (const tag of item.tags || []) meta.append(el('span', 'tag', t('tag.' + tag)));
  box.append(meta);

  const links = el('p', 'entry-links');
  const main = link(item.source.url, `${t('link.source')}: ${sourceName(item.source.name, lang)}`);
  if (main) links.append(main);
  for (const l of item.links || []) {
    const a = link(l.url, l.label);
    if (a) links.append(a);
  }
  box.append(links);
  // 詳細の表示では、各項目に「知った後にできること」を折りたたんで添える（分野ごとの一般的な行動。リンクは置かない）
  if (detail && NEXT_STEPS[item.layer]) {
    const d = el('details', 'next-steps');
    d.append(el('summary', null, t('next.title')), nextList(item.layer));
    box.append(d);
  }
  return box;
}

// 「知った後にできること」：分野ごとの一般的な行動（文だけ。公的な窓口へのリンクは、下のリンク集・案内にまとめる）
const NEXT_STEPS = { outbreak: 4, research: 4, care: 3, security: 3, crime: 3, disaster: 3, quake: 3, prevent: 3, programs: 3, observances: 3, volunteer: 3 };
function nextList(layerId) {
  const ul = el('ul', 'next-list');
  for (let i = 1; i <= NEXT_STEPS[layerId]; i++) ul.append(el('li', null, t(`next.${layerId}.${i}`)));
  return ul;
}
// 一覧の下に出す「知った後にできること」（感染症・研究と対策）。日本の場合の公式の窓口は、リンク集（確認の記録つき）から id で選ぶ
const NEXT_JAPAN = { outbreak: ['jp-o-mhlw', 'jp-o-forth'], research: ['jp-s-ipa', 'jp-r-jihs'] };
function nextSection(layerId, dir) {
  const wrap = el('section', 'note support next-section');
  wrap.append(el('h3', null, t('next.title')), nextList(layerId));
  const jp = dir?.countries?.JPN || {};
  const all = Object.values(jp).flat();
  const links = (NEXT_JAPAN[layerId] || []).map((id) => all.find((l) => l?.id === id)).filter(Boolean);
  if (links.length) {
    wrap.append(el('p', 'safety-japan-head', t('next.japanHead')));
    wrap.append(dirList(links, false));
  }
  return wrap;
}

const note = (kind) => el('p', 'note' + (kind === 'daily' ? ' calm-note' : ''), t(kind === 'auto' ? 'note.auto' : kind === 'daily' ? 'note.animals' : kind === 'mixed' ? 'note.mixed' : 'note.curated'));

// 防犯・防災：このサイトは緊急時の情報源ではないことと、日本の公式の相談先・防災情報への案内
// （リンク先は運用者・AIが公式であることを確認したもの。site/about.html にも同じリンクを載せ、毎週のリンク確認の対象にしている）
const SAFETY_LINKS = [
  ['https://www.jma.go.jp/bosai/', 'support.safety.jma'],
  ['https://www.jma.go.jp/jma/kishou/know/bosai/keiho-update2026/index.html', 'support.safety.levels'],
  ['https://disaportal.gsi.go.jp/', 'support.safety.hazard'],
  ['https://www.gov-online.go.jp/kurashinosodan/list/ct_bouhan.html', 'support.safety.police'],
  ['https://www.gov-online.go.jp/kurashinosodan/list/fu_caa.html', 'support.safety.consumer'],
];
// 防犯・防災の案内：その国・地域の公的機関の案内を出す（日本の窓口を、ほかの国の情報の下に出さない）
//   国を選んでいないとき（一覧）：一般の注意と、「日本の場合」の窓口
//   日本：日本の窓口
//   日本以外：その国のリンク集（data/directory/links.json の safety）。まだ確認できていない国は、現地の公式の情報に従うよう案内するだけ
function safetySupport(countryId = null, dir = null) {
  const wrap = el('div', 'note support safety-support');
  const ul = el('ul', 'support-links');
  const addJapan = () => {
    for (const [url, key] of SAFETY_LINKS) {
      const a = link(url, t(key));
      if (a) ul.append(el('li').appendChild(a).parentNode);
    }
  };
  if (countryId === 'JPN') {
    wrap.append(el('p', null, t('note.safety')));
    wrap.append(el('p', null, t('note.safety.levels')));
    addJapan();
    wrap.append(ul);
    // 日本の防災の公式リンク（リンク集の safety。確認の記録があるものだけが data/directory.json に入る。2026-11 追加）
    const own = dir?.countries?.JPN?.safety || [];
    if (own.length) wrap.append(dirList(own, false));
  } else if (countryId) {
    wrap.append(el('p', null, t('note.safety.abroad')));
    const own = dir?.countries?.[countryId]?.safety || [];
    if (own.length) wrap.append(dirList(own, false));
    else wrap.append(el('p', null, t('note.safety.abroadNone')));
  } else {
    wrap.append(el('p', null, t('note.safety.general')));
    wrap.append(el('p', 'safety-japan-head', t('note.safety.japanHead')));
    wrap.append(el('p', null, t('note.safety.levels')));
    addJapan();
    wrap.append(ul);
  }
  return wrap;
}

function mentalSupport() {
  const wrap = el('div', 'note support');
  wrap.append(el('p', null, t('note.mental')));
  const a = link('https://www.mhlw.go.jp/mamorouyokokoro/', t('support.mental'));
  if (a) wrap.append(a);
  return wrap;
}

// 新しい情報を先、以前の情報（superseded）を後に並べる
const ordered = (items) => [...items.filter((x) => !x.superseded), ...items.filter((x) => x.superseded)];

// ── 国・分野別の公式リンク集（福祉の相談先・こころの相談先・専門機関など）──
// kana=true のとき、日本語表示の文をすべて「ひらがな（＋カタカナ）」で表示する
const DIR_TITLE = { welfare: 'dir.title.welfare', mental: 'dir.title.mental', security: 'dir.title.security', research: 'dir.title.research', outbreak: 'dir.title.outbreak' };

// ひらがな表示用の日付（例：2026ねん 10がつ 25にち）
const kanaDate = (iso) => {
  const [y, m, d] = String(iso).slice(0, 10).split('-').map(Number);
  return `${y}ねん ${m}がつ ${d}にち`;
};

function dirText(obj, kana) {
  if (lang === 'en') return obj.en;
  return kana ? obj.jaKana : obj.ja;
}

// 説明文：個別の説明があればそれを、なければ役割（保健省・福祉省など）ごとの共通の説明を使う
function dirDesc(l, kana) {
  if (l.desc) return dirText(l.desc, kana);
  const key = 'dir.role.' + l.role;
  return t(lang === 'ja' && kana ? key + '.kana' : key);
}

// リンク先ページの言語（日本語以外のとき、利用者が開く前に分かるように表示）
function pageLangNote(l, kana) {
  const codes = (l.pageLang || []).filter((c) => c !== lang);
  if (!codes.length || (l.pageLang || []).includes(lang)) return null;
  const sfx = lang === 'ja' && kana ? '.kana' : '';
  const names = codes.map((c) => (t('lang.' + c + sfx) !== 'lang.' + c + sfx ? t('lang.' + c + sfx) : c.toUpperCase()));
  return t('dir.pageLang' + sfx, { langs: names.join(lang === 'en' ? ', ' : '・') });
}

// サイトのトップページ（ホスト名だけで、パスが空か / のもの）へのリンクか。目的に合う個別のページが見つからず入口を載せているものに「トップページ」の印を付ける
// （2026-12-15 運用者の決定。判定は scripts/lib/top-links.mjs と同じ）
const TOP_PATHS = new Set(['', '/', '/index.html', '/index.htm', '/index.php', '/en', '/en/', '/en/index.html', '/ja', '/ja/', '/jp', '/jp/', '/home', '/home/']);
function isTopPage(href) {
  try { const u = new URL(href); return !u.search && TOP_PATHS.has(u.pathname.toLowerCase()); } catch { return false; }
}
function dirLink(l, kana) {
  const href = safeHttpsUrl(l.url);
  if (!href) return null;
  const li = el('li', 'dir-item');
  const a = link(href, dirText(l.name, kana));
  a.className = 'dir-name';
  const host = el('span', 'dir-host', new URL(href).hostname);
  host.lang = 'en';
  li.append(a, el('p', 'dir-desc', dirDesc(l, kana)));
  const note = pageLangNote(l, kana);
  if (note) li.append(el('span', 'dir-lang', note));
  if (isTopPage(href)) li.append(el('span', 'dir-top', t(kana && lang === 'ja' ? 'dir.top.kana' : 'dir.top')));
  li.append(host);
  if (l.checkedAt) li.append(el('span', 'dir-checked', t(kana && lang === 'ja' ? 'dir.checked.kana' : 'dir.checked', { date: kana && lang === 'ja' ? kanaDate(l.checkedAt) : formatDate(l.checkedAt) })));
  // 確認から半年（183日）以上たったリンクは、そのことを示す（リンク先の内容が変わっている可能性がある）
  if (l.checkedAt && Date.now() - Date.parse(l.checkedAt) > 183 * 86400000) li.append(el('span', 'dir-stale', t(kana && lang === 'ja' ? 'dir.stale.kana' : 'dir.stale')));
  return li;
}

function dirList(links, kana) {
  const ul = el('ul', 'dir-list');
  for (const l of links) {
    const li = dirLink(l, kana);
    if (li) ul.append(li);
  }
  return ul;
}

export function directorySection(country, layerId, dir, { kana = false, onToggleKana } = {}) {
  const k = lang === 'ja' && kana;
  const tk = (key, vars) => t(k ? key + '.kana' : key, vars);
  const wrap = el('section', 'directory' + (k ? ' is-kana' : ''));
  wrap.style.setProperty('--dot', (layerById(layerId) || layerById('care')).color);
  const head = el('div', 'dir-head');
  head.append(el('h3', null, tk(DIR_TITLE[layerId])));
  if (lang === 'ja' && onToggleKana) {
    const b = el('button', 'kana-toggle', k ? t('dir.kanaOff') : t('dir.kanaOn'));
    b.type = 'button';
    b.setAttribute('aria-pressed', String(k));
    b.addEventListener('click', onToggleKana);
    head.append(b);
  }
  wrap.append(head);

  if (!dir) {
    wrap.append(el('p', 'empty', t('dir.unavailable')));
    return wrap;
  }
  const own = dir.countries?.[country.id]?.[layerId] || [];
  const intl = dir.international?.[layerId] || [];

  // 日本の福祉：困りごと別・都道府県別のまとめページへの案内を先頭に出す
  if (country.id === 'JPN' && layerId === 'welfare') {
    const g = el('a', 'text-link guide-link', tk('dir.jpGuide'));
    g.href = lang === 'en' ? 'welfare-guide.en.html' : 'welfare-guide.html';
    wrap.append(el('p', 'dir-guide').appendChild(g).parentNode);
  }
  if (country.id !== 'JPN' && ['welfare', 'mental', 'safety'].includes(layerId)) {
    const g = el('a', 'text-link guide-link', tk('drawer.abroad'));
    g.href = `country-help${lang === 'en' ? '.en' : ''}.html#c-${country.id}`;
    wrap.append(el('p', 'dir-guide').appendChild(g).parentNode);
  }
  if (own.length && layerId === 'welfare') {
    wrap.append(el('p', 'dir-lead', tk('dir.lead.welfare')), el('h4', 'dir-sub', tk('dir.forPeople')));
    for (const c of dir.categories) {
      const links = own.filter((l) => l.cat === c.id);
      if (!links.length) continue;
      const g = el('div', 'dir-group');
      g.append(el('h5', 'dir-cat', dirText(c, k)), dirList(links, k));
      wrap.append(g);
    }
  } else if (own.length) {
    wrap.append(dirList(own, k));
  } else {
    wrap.append(el('p', 'empty', tk(intl.length ? 'dir.none' : 'dir.noneNoIntl')));
  }

  if (intl.length) {
    wrap.append(el('h4', 'dir-intl', tk('dir.international')), dirList(intl, k));
  }
  // 全体の見直しの日と、各リンクの確認日を分けて書く（2026-12-18。どちらの日付か分かるように）
  if (dir.reviewedAt) wrap.append(el('p', 'note dir-dates', tk('dir.dates', { date: k ? kanaDate(dir.reviewedAt) : formatDate(dir.reviewedAt) })));
  wrap.append(el('p', 'note', tk('dir.note')));
  if (k) wrap.append(el('p', 'note', t('dir.kanaNote')));
  return wrap;
}

// ── X（旧Twitter）：投稿は取得・表示せず、公的機関の公式アカウントへのリンクだけを出す ──
// 一般の検索へのリンクは出さない（未確認の投稿や危険なサイトへ誘導しうるため。ops/LINK-SAFETY.md）
export function snsSection(country, layerId, dir, { kana = false } = {}) {
  const ids = DIR_LAYERS[layerId] || [layerId];
  const k = lang === 'ja' && kana;
  const tk = (key, vars) => t(k ? key + '.kana' : key, vars);
  const wrap = el('section', 'sns' + (k ? ' is-kana' : ''));
  wrap.append(el('h3', null, tk('sns.title')));
  wrap.append(el('p', 'note', tk('sns.note')));
  wrap.append(el('p', 'note', tk('sns.checked', { date: k ? kanaDate(dir?.reviewedAt) : formatDate(dir?.reviewedAt) })));
  const accounts = [...(dir?.social?.[country.id] || []), ...(dir?.social?.INTL || [])].filter((a) => a.layers.some((l) => ids.includes(l)));
  if (!accounts.length) return null;
  {
    wrap.append(el('h4', 'dir-sub', tk('sns.official')));
    const ul = el('ul', 'dir-list');
    for (const a of accounts) {
      const li = el('li', 'dir-item');
      const ln = link(a.url, dirText(a.org, k));
      if (!ln) continue;
      ln.className = 'dir-name';
      li.append(ln, el('span', 'dir-host', 'x.com'));
      ul.append(li);
    }
    wrap.append(ul);
  }
  wrap.append(el('p', 'note', tk('sns.searchNote')));
  return wrap;
}

export function renderCountry(body, { country, layerId, data, onSwitchLayer, kana = false, onToggleKana, profile = null, themeInfo = null }) {
  body.replaceChildren();
  // 「テーマで読む」の線から開いたとき：そのテーマの、この国の情報をいちばん上に出す
  if (themeInfo) body.append(themeSection(themeInfo, data));
  const doc = data.layers[layerId];
  const items = ordered(doc.items.filter((it) => (it.countries || []).includes(country.id)));
  const h = el('h3', 'layer-head ' + layerById(layerId).group, t('panel.inLayer', { layer: t('layer.' + layerId) }));
  h.prepend(groupIcon(layerById(layerId).group));
  h.style.setProperty('--dot', layerById(layerId).color);
  body.append(h);
  // 下部の案内（相談先の一覧・公式X・防犯防災の案内）は先に作り、見出しのすぐ下に、そこへ一気に移動するボタンを置く
  const safety = SAFETY_LAYERS.has(layerId) ? safetySupport(country.id, data.directory) : null;
  const dirs = (DIR_LAYERS[layerId] || []).map((dl, i) => directorySection(country, dl, data.directory, { kana, onToggleKana: i === 0 ? onToggleKana : null }));
  const sns = DIR_LAYERS[layerId] ? snsSection(country, layerId, data.directory, { kana }) : null;
  const targets = [
    ...dirs.map((s) => [s, s.querySelector('h3')?.textContent]),
    ...(sns ? [[sns, sns.querySelector('h3')?.textContent]] : []),
    ...(safety ? [[safety, t('panel.jump.safety')]] : []),
  ].filter(([, label]) => label);
  if (targets.length) body.append(jumpRow(targets, layerById(layerId).color));
  if (doc.status === 'preparing') body.append(el('p', 'empty', t('status.preparingLong')));
  else if (doc.status === 'notFetched') body.append(el('p', 'empty', t('status.notFetchedLong')));
  else if (doc.status === 'fetchFailed') body.append(el('p', 'empty', t('status.fetchFailedLong')));
  else if (!items.length) body.append(el('p', 'empty', t('panel.none')));
  for (const it of items) body.append(entry(it, { countryMap: data.countryMap, detail: true }));
  if (items.length) body.append(note(doc.kind));
  if (layerId === 'security') body.append(el('p', 'note caution-note', t('note.security')));
  if (safety) body.append(safety);
  // ほかの分野へ、この地域のまま切り替えるボタン
  const others = LAYERS.filter((l) => l.id !== layerId)
    .map((l) => [l, data.layers[l.id].items.filter((it) => !it.superseded && (it.countries || []).includes(country.id)).length])
    .filter(([, n]) => n > 0);
  if (others.length) {
    body.append(el('h3', null, t('panel.otherLayers')));
    const row = el('div', 'switch-row');
    for (const [l, n] of others) {
      const b = el('button', 'link-chip', `${t('layer.' + l.id)} ${n}${lang === 'en' ? '' : '件'}`);
      b.type = 'button';
      b.style.setProperty('--dot', l.color);
      b.addEventListener('click', () => onSwitchLayer(l.id));
      row.append(b);
    }
    body.append(row, el('p', 'hint', t('panel.otherHint')));
  }

  // こころと福祉の分野では、詳細の中にも、つらいとき・緊急時の連絡先の案内を出す
  if (layerId === 'care') body.append(el('p', 'note crisis-note', t('note.crisis')));
  // 下部：この国の公式リンク集（分野ごと）。今日の動物たち・防犯防災には出さない（防犯防災は上の案内で代える）
  // 「ひらがなで よむ」の切り替えボタンは、最初のリンク集にだけ出す（切り替えは両方に効く）
  for (const s of dirs) body.append(s);
  if (sns) body.append(sns);
  // 探したが、いまは載せていないこの国のページ（リンク集のある分野だけ。理由は決まった文だけ。2026-12 追加）
  if (dirs.length) {
    const nl = notListedLines((data.directory?.notListed || []).filter((x) => x.scope === 'country' && x.target === country.id), lang === 'en' ? 'en' : kana ? 'kana' : 'ja');
    if (nl.length) {
      const sec = el('section', 'directory not-listed');
      sec.append(el('h3', null, t('panel.notListed')));
      const ul = el('ul');
      for (const x of nl) ul.append(el('li', null, `${x.name} — ${x.reason}`));
      sec.append(ul);
      body.append(sec);
    }
  }
  // いちばん下：この国の基本情報（首都・言語・通貨・政体・議会）と、政府観光局・世界遺産・福祉の公式の案内
  if (profile) body.append(profileSection(country, profile, { layerId, hasWelfare: !!data.directory?.countries?.[country.id]?.welfare?.length, onSwitchLayer }));
}

// テーマの情報（この国の分）。線は「同じテーマ」という意味だけ（原因と結果ではない）
function themeSection(info, data) {
  const box = el('section', 'theme-box');
  box.append(el('h3', null, t('theme.inCountry', { title: pick(info.title) })));
  if (info.items.length) for (const it of info.items) box.append(entry(it, { countryMap: data.countryMap, detail: true }));
  else box.append(el('p', 'empty', t('theme.noneHere')));
  const more = el('a', 'text-link', t('theme.readMore'));
  more.href = `${lang === 'en' ? 'connections.en.html' : 'connections.html'}?theme=${encodeURIComponent(info.id)}`;
  box.append(el('p', 'hint').appendChild(more).parentNode);
  return box;
}

// 国の基本情報：外務省「国・地域」の基礎データに沿った事実だけ（評価や印象は書かない）
function profileSection(country, p, { layerId, hasWelfare, onSwitchLayer }) {
  const box = el('section', 'profile');
  box.append(el('h3', null, t('profile.title')));
  const dl = el('dl', 'profile-list');
  const row = (key, text) => {
    if (!text) return;
    dl.append(el('dt', null, t('profile.' + key)), el('dd', null, text));
  };
  row('capital', pick(p.capital));
  row('language', pick(p.language));
  row('currency', p.currency ? (lang === 'en' ? `${pick(p.currency)} (${p.currency.code})` : `${pick(p.currency)}（${p.currency.code}）`) : '');
  row('government', pick(p.government));
  row('legislature', pick(p.legislature));
  box.append(dl);
  // 出典と公式の案内は、1つの短い一覧にまとめて、すき間なく並べる
  const list = el('ul', 'profile-links');
  const item = (node) => {
    if (!node) return;
    const li = el('li');
    li.append(node);
    list.append(li);
  };
  const mofa = link(p.mofa?.url, t('profile.mofa'));
  if (mofa) {
    const span = el('span', 'profile-src');
    span.append(t('profile.source'), mofa, t('profile.updated', { date: formatDate(p.mofa.updated) }));
    item(span);
  }
  if (p.tourism && !p.tourism.hold) item(link(p.tourism.url, pick(p.tourism.name)));
  if (p.whc) item(link(`https://whc.unesco.org/en/statesparties/${p.whc}`, t('profile.heritage')));
  if (hasWelfare && layerId !== 'care') {
    const b = el('button', 'profile-btn', t('profile.welfare'));
    b.type = 'button';
    b.addEventListener('click', () => onSwitchLayer('care'));
    item(b);
  }
  if (list.childElementCount) box.append(list);
  box.append(el('p', 'hint', t('profile.note')));
  return box;
}

// 下部の案内へ一気に移動するボタン（ページのURLは変えない。移動先の見出しにフォーカスを移す）
function jumpRow(targets, color) {
  const nav = el('nav', 'jump-row');
  nav.setAttribute('aria-label', t('panel.jump.label'));
  for (const [section, label] of targets) {
    const b = el('button', 'link-chip jump-chip', t('panel.jump.to', { title: label }));
    b.type = 'button';
    b.style.setProperty('--dot', color);
    b.addEventListener('click', () => {
      const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      section.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
      const target = section.querySelector('h3') || section;
      target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
    });
    nav.append(b);
  }
  return nav;
}

const LIST_PAGE = 30;
let aiFilter = { layer: null, on: false };
export function renderList(body, { layerId, data, onPick }) {
  body.replaceChildren();
  const doc = data.layers[layerId];
  if (doc.status === 'preparing' || doc.status === 'notFetched' || doc.status === 'fetchFailed') {
    body.append(el('p', 'empty', t({ preparing: 'status.preparingLong', notFetched: 'status.notFetchedLong', fetchFailed: 'status.fetchFailedLong' }[doc.status])));
    if (layerId === 'care') body.append(mentalSupport());
    if (SAFETY_LAYERS.has(layerId)) body.append(safetySupport());
    return;
  }
  // 今日の動物たちの一覧の上部に、やさしい一言を添える
  if (doc.kind === 'daily') body.append(el('p', 'note calm-note list-lead', t('list.animalsLead')));
  // ほかの分野：一覧で見ると何に役立つかを、短く添える
  else if (t('list.lead.' + layerId) !== 'list.lead.' + layerId) body.append(el('p', 'list-lead list-merit', t('list.lead.' + layerId)));
  // AI 関連の印が付いた情報があるときは「AI関連だけ表示」で絞り込める（分野を変えると解除）
  if (aiFilter.layer !== layerId) aiFilter = { layer: layerId, on: false };
  const aiCount = doc.items.filter((it) => (it.tags || []).includes('ai') && !it.superseded).length;
  if (aiCount) {
    const b = el('button', 'filter-btn', aiFilter.on ? t('list.aiAll') : t('list.aiOnly', { n: aiCount }));
    b.type = 'button';
    b.setAttribute('aria-pressed', String(aiFilter.on));
    b.addEventListener('click', () => {
      aiFilter.on = !aiFilter.on;
      renderList(body, { layerId, data, onPick });
    });
    body.append(b);
  } else aiFilter.on = false;
  const items = aiFilter.on ? doc.items.filter((it) => (it.tags || []).includes('ai')) : doc.items;
  const placed = ordered(items.filter((it) => it.countries?.length));
  const unplaced = ordered(items.filter((it) => !it.countries?.length));
  // 件数が多いとき（最大100件）は、30件ずつ表示し、「さらに表示」で続きを出す（スマートフォンで長くなりすぎないように）
  const pageIn = (list, make) => {
    const box = el('div', 'list-page');
    let shown = 0;
    const more = el('button', 'more-btn');
    more.type = 'button';
    const next = () => {
      for (const it of list.slice(shown, shown + LIST_PAGE)) box.append(make(it));
      shown = Math.min(list.length, shown + LIST_PAGE);
      more.hidden = shown >= list.length;
      more.textContent = t('list.more', { n: list.length - shown });
    };
    more.addEventListener('click', next);
    next();
    return [box, more];
  };
  body.append(...pageIn(placed, (it) => entry(it, { countryMap: data.countryMap, asButton: true, onClick: () => onPick(it.countries[0]) })));
  if (unplaced.length) {
    body.append(el('h3', null, t('panel.unplaced')));
    body.append(...pageIn(unplaced, (it) => entry(it, { countryMap: data.countryMap })));
  }
  body.append(note(doc.kind));
  if (layerId === 'security') body.append(el('p', 'note caution-note', t('note.security')));
  if (layerId === 'outbreak' || layerId === 'research') body.append(nextSection(layerId, data.directory));
  if (layerId === 'care') body.append(mentalSupport());
  if (SAFETY_LAYERS.has(layerId)) body.append(safetySupport());
}

export function renderGuide(body, { aboutHref, onFindWelfare, onSpace }) {
  body.replaceChildren();
  body.append(el('p', 'guide-lead', t('purpose.body')));
  // 上のほうに、使い方のおすすめ（困ったとき・毎日・調べもの・支える仕事・ひと休み）
  {
    const tp = el('section', 'guide-tips'), ul = el('ul', 'guide-list plain');
    tp.append(el('h3', null, t('guide.tips')));
    for (let i = 1; i <= 5; i++) ul.append(el('li', null, t('guide.tips.' + i)));
    tp.append(ul);
    body.append(tp);
  }
  body.append(el('p', null, t('purpose.relation')));

  body.append(el('h3', null, t('guide.tabs')));
  const tabs = el('ul', 'guide-list');
  for (const l of LAYERS) {
    const li = el('li');
    li.style.setProperty('--dot', l.color);
    setRich(li, 'caption.' + l.id);
    tabs.append(li);
  }
  body.append(tabs);

  body.append(el('h3', null, t('guide.howto')));
  const how = el('ul', 'guide-list plain');
  for (const k of ['guide.howto.1', 'guide.howto.2', 'guide.howto.3', 'guide.howto.4', 'guide.howto.5']) how.append(el('li', null, t(k)));
  body.append(how);

  body.append(el('h3', null, t('guide.legend')));
  const leg = el('ul', 'guide-list plain');
  for (const k of ['guide.legend.1', 'guide.legend.2', 'guide.legend.4', 'guide.legend.3']) leg.append(el('li', null, t(k)));
  // 過去の記録の一覧（データベース）へのリンク
  const arch = el('li', null, t('guide.legend.archive') + ' ');
  const al = el('a', 'text-link', t('guide.archiveLink'));
  al.href = lang === 'en' ? 'archive.en.html' : 'archive.html';
  arch.append(al);
  leg.append(arch);
  body.append(leg);

  // 福祉一覧とセキュリティ対策など：福祉の相談窓口・今日の動物たち・個人でできるセキュリティ対策・研究とのつながり
  const add = el('section', 'addendum');
  add.append(el('h3', null, t('add.title')));
  const w = el('p', null, t('add.welfare'));
  add.append(w);
  if (onFindWelfare) {
    const b = el('button', 'text-btn', t('add.welfareBtn'));
    b.type = 'button';
    b.addEventListener('click', onFindWelfare);
    add.append(el('p', null).appendChild(b).parentNode);
  }
  const wg = el('a', 'text-link', t('add.welfareGuide'));
  wg.href = lang === 'en' ? 'welfare-guide.en.html' : 'welfare-guide.html';
  add.append(el('p', null).appendChild(wg).parentNode);
  // 今日の動物たちの一覧を開く（分野を切り替えて一覧を開いた状態で読み込み直す）。上の福祉の案内とは別の話だと分かるよう、ひと言を添える
  add.append(el('p', 'guide-animals-lead', t('add.animalsLead')));
  const an = el('a', 'text-link', t('add.animals'));
  an.href = './?layer=animals&list=1' + (lang === 'en' ? '&lang=en' : '');
  add.append(el('p', null).appendChild(an).parentNode);
  add.append(el('p', null, t('add.security')));
  const sec = el('a', 'text-link', t('add.securityBtn'));
  sec.href = lang === 'en' ? 'security-basics.en.html' : 'security-basics.html';
  add.append(el('p', null).appendChild(sec).parentNode);
  add.append(el('p', null, t('add.research')), el('p', 'note', t('add.sources')));
  body.append(add);

  // 今日の世界：できごと・天気・時刻などを1ページにまとめたページ
  {
    const td = el('section', 'addendum');
    td.append(el('h3', null, t('guide.today')), el('p', null, t('guide.todayBody')));
    const a = el('a', 'text-btn', t('guide.todayBtn'));
    a.href = lang === 'en' ? 'today.en.html' : 'today.html';
    td.append(el('p', null).appendChild(a).parentNode);
    body.append(td);
  }
  // 宇宙へ：なぜあるのかを短く添えて、ここからも行けるようにする
  if (onSpace) {
    const sp = el('section', 'addendum');
    sp.append(el('h3', null, t('guide.space')), el('p', null, t('guide.spaceBody')));
    const sb = el('button', 'text-btn', t('guide.spaceBtn'));
    sb.type = 'button';
    sb.addEventListener('click', onSpace);
    sp.append(el('p', null).appendChild(sb).parentNode);
    body.append(sp);
  }
  // 世界遺産を旅する：日本の世界遺産と、各国のユネスコ公式ページへの案内（別のページ。開いたときだけ読み込む）
  {
    const wh = el('section', 'addendum');
    wh.append(el('h3', null, t('guide.heritage')), el('p', null, t('guide.heritageBody')));
    const a = el('a', 'text-btn', t('guide.heritageBtn'));
    a.href = lang === 'en' ? 'world-heritage.en.html' : 'world-heritage.html';
    wh.append(el('p', null).appendChild(a).parentNode);
    body.append(wh);
  }
  // ホーム画面に置く：iPhone・Android・パソコンでの置き方
  {
    const hs = el('section', 'addendum'), ol = el('ul');
    hs.append(el('h3', null, t('guide.home')), el('p', null, t('guide.homeBody')));
    for (const k of ['guide.homeIos', 'guide.homeAndroid', 'guide.homePc']) ol.append(el('li', null, t(k)));
    hs.append(ol, el('p', null, t('guide.homeNote')));
    body.append(hs);
  }
  // 吉岡美術館：静寂の棟と毒の棟があること、毒の棟は入る前に確認があることを短く添える
  {
    const mu = el('section', 'addendum');
    mu.append(el('h3', null, t('guide.museum')), el('p', null, t('guide.museumBody')));
    const a = el('a', 'text-btn', t('guide.museumBtn'));
    a.href = lang === 'en' ? 'museum/index.en.html' : 'museum/index.html';
    mu.append(el('p', null).appendChild(a).parentNode);
    body.append(mu);
  }

  body.append(el('p', 'note', t('locate.privacy')));
  body.append(el('p', 'note', t('notice.impersonation')));
  const more = el('a', 'text-link', t('guide.more'));
  more.href = aboutHref;
  body.append(el('p', null).appendChild(more).parentNode);
  // 開発応援チップ（任意）：目立たせず、説明ページの案内へ（決済サービスへの直接のリンクはこの画面に置かない）
  const sup = el('a', 'text-link small-link', t('guide.support'));
  sup.href = aboutHref + '#support';
  body.append(el('p', 'note', null).appendChild(sup).parentNode);
}
