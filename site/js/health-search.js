// 「急な病気・けがのとき」のページの検索：症状名・病名を、ひらがな・カタカナ・漢字のどれで入れても探せるようにする。
// データは同じサイトの data/health-guide.json だけ（外部への通信はしない）。文字はすべて textContent で入れる。
// 結果のリンクは、検査（scripts/validate-data.mjs）を通った公的機関の公式ページだけ。

import { setupKanaSwitch } from './kana-switch.js';
import { safeHttpsUrl } from './data.js';
import { revealResults } from './reveal.js';

// 全角・半角をそろえ、カタカナをひらがなにし、空白や区切りを除く
export function normalizeHealth(s) {
  return String(s || '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60))
    .replace(/[\s・･、,（）()「」]/g, '');
}

// 1件の検索用の文字（名前・読み・別名）
export function keysOf(item) {
  return [item.name, item.kana, ...(item.aliases || [])].map(normalizeHealth).filter(Boolean);
}

// 自然な言い方から、近い項目を出す（データの別名とは別。ひらがなにそろえた文字で比べる）
const SAY = [
  [/(息|いき|呼吸|こきゅう)(が|も|を)?(でき|出来|しづら|しにく|くるし|苦し|つら|困難|こんなん|すえ|吸え|とま|止ま|し(て|とら|な))|(呼吸|こきゅう)(困難|こんなん)/, ['asthma', 'anaphylaxis', 'choking', 'collapse']],
  [/(意識|いしき)(が|も)?(不明|ふめい|もうろう|朦朧|ない|無い|なくな|うすれ)|(よびかけ|呼びかけ|反応|はんのう|返事|へんじ).*(ない|無い|しな)/, ['collapse', 'stroke', 'fainting']],
  [/(急に|きゅうに|とつぜん|突然)?(倒れ|たおれ)/, ['collapse', 'fainting', 'stroke']],
  [/(手|て|足|あし|手足|てあし|半身|はんしん|片側|かたがわ|からだ|体).*(動か|うごか|力が|ちからが|しびれ)|(言葉|ことば)が?(出な|でな)|(しゃべ|話|はな)せ?れ?な(い|く)|(顔|かお)の?.*(ゆが|さが|下が)/, ['stroke']],
  [/(胸|むね).*(締|しめ|圧迫|あっぱく|痛|いた|苦|くる)/, ['heart-attack']],
  [/(血|ち|出血|しゅっけつ)が?(止ま|とま)ら/, ['bleeding']],
  [/(もち|餅|のど|喉|たべもの|食べ物).*(つま|詰ま|つかえ|ひっかか)|(のど|喉)に(もち|餅)/, ['choking', 'collapse']],
  [/(あわ|泡)を?(ふ|吹|噴)/, ['seizure']],
  [/(急|きゅう|突然|とつぜん|激し|はげし|今まで|いままで|経験).*(頭|あたま).*(痛|いた|頭痛)|(急|突然|激し|はげし).*(頭痛|ずつう)|(バット|ハンマー)で/, ['stroke']],
];
// すぐ119番を考える言い方。病名は決めつけず、案内だけをいちばん上に出す。「倒れていない」のような打ち消しは数えない
const URGENT = [SAY[0][0], SAY[1][0], /(倒れ|たおれ)/, SAY[3][0], SAY[4][0], /(血|出血|しゅっけつ)が?.*(止ま|とま)ら/, SAY[6][0], SAY[7][0], SAY[8][0], /(大量|たいりょう).*(血|ち|出血)|(血|ち)を(吐|は)|吐血|とけつ/];
const NOT = /(倒れ|たおれ)(て|ては)?(い)?(ない|ません)|(痛|いた)(く)?(ない|ありません)|(しびれ|つまって|詰まって)(て)?(い)?(ない|ません)/;
export const isUrgentSaying = (query) => { const q = normalizeHealth(query); return !!q && !NOT.test(q) && URGENT.some((r) => r.test(q)); };
export const idsBySaying = (query) => { const q = normalizeHealth(query); return new Set(SAY.filter(([r]) => r.test(q)).flatMap(([, ids]) => ids)); };

// 一致の強さ：見出しの症状名と同じ 4・別名と同じ 3・前方一致 2・部分一致 1・なし 0
// （「めまい」で、別名にめまいを持つほかの病気より「めまい・ふらつき」を先に出す）
export function scoreHealth(item, query) {
  const q = normalizeHealth(query);
  if (!q) return 0;
  if ([item.name, item.kana].some((s) => String(s || '').split(/[・（）()、]/).some((p) => normalizeHealth(p) === q))) return 4;
  let best = 0;
  for (const k of keysOf(item)) {
    if (k === q) return 3;
    if (k.startsWith(q)) best = Math.max(best, 2);
    else if (k.includes(q)) best = Math.max(best, 1);
  }
  return best;
}

// audience: 'all' | 'general' | 'care'
export function searchHealth(items, query, audience = 'all') {
  const pool = items.filter((it) => audience === 'all' || it.audience.includes(audience));
  if (!normalizeHealth(query)) return pool;
  const near = idsBySaying(query);
  return pool
    .map((it, i) => ({ it, i, s: scoreHealth(it, query) || (near.has(it.id) ? 1 : 0) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s || Number(b.it.urgent) - Number(a.it.urgent) || a.i - b.i)
    .map((x) => x.it);
}

const KIND_LABEL = { symptom: ['症状', 'しょうじょう'], disease: ['病気', 'びょうき'], firstaid: ['応急手当', 'おうきゅう てあて'], search: ['探す', 'さがす'] };

// 「ひらがなで よむ」用：漢字の文と、ひらがなの文を並べて入れる（表示の切り替えは CSS）。文字は textContent だけで入れる
function pair(el, std, alt) {
  const a = document.createElement('span');
  a.className = 'kana-std';
  a.textContent = std;
  const b = document.createElement('span');
  b.className = 'kana-alt';
  b.textContent = alt || std;
  el.replaceChildren(a, b);
  return el;
}

// 運用者の確認の期限（scripts/lib/health-checks.mjs の HUMAN_CHECK_DAYS と同じ）
const CHECK_DAYS = 45;

function card(item) {
  const li = document.createElement('li');
  li.className = 'hs-item' + (item.urgent ? ' hs-urgent' : '');
  const h = document.createElement('h3');
  pair(h, item.name, item.kana);
  const meta = document.createElement('p');
  meta.className = 'item-meta';
  const tags = [KIND_LABEL[item.kind] || ['', '']];
  if (item.audience.includes('care')) tags.push(['介護の現場でも', 'かいごの げんばでも']);
  if (item.urgent) tags.push(['急ぐことが多い', 'いそぐ ことが おおい']);
  const used = tags.filter((x) => x[0]);
  pair(meta, used.map((x) => x[0]).join('・'), used.map((x) => x[1]).join('・'));
  // 症状ごとの対応の説明文は載せない（公式ページへの案内だけ。2026-11-24 運用者の判断）
  const ul = document.createElement('ul');
  if (!item.links.length) {
    const li = document.createElement('li');
    pair(li, '公式ページへのリンクは確認待ちです（毎月、AIが公式の情報と照らし合わせ、運用者がその記録を見てから表示します）。', 'こうしき ページへの リンクは かくにん まち です（まいつき、AIが こうしきの じょうほうと てらしあわせ、うんようしゃが その きろくを みてから ひょうじ します）。');
    ul.append(li);
  }
  for (const l of item.links) {
    const href = safeHttpsUrl(l.url);
    if (!href) continue;
    const a = document.createElement('a');
    a.href = href;
    a.rel = 'noopener noreferrer';
    a.target = '_blank';
    a.textContent = l.name;
    const lli = document.createElement('li');
    lli.append(a);
    // 最後に確認の記録を付けた日（AIの照合を運用者が見て判断した日）。45日を過ぎていたら、その旨も出す（リンク先でご確認を）
    if (/^\d{4}-\d{2}-\d{2}$/.test(l.checked || '')) {
      const old = Date.now() - Date.parse(`${l.checked}T00:00:00+09:00`) > CHECK_DAYS * 86400000;
      const d = l.checked.replace(/-/g, '/');
      const note = document.createElement('span');
      note.className = 'hs-checked' + (old ? ' is-old' : '');
      pair(note, old ? `（確認日 ${d}。確認の時期を過ぎています。リンク先の内容をご確認ください）` : `（確認日 ${d}）`, old ? `（かくにんび ${d}。かくにんの じきを すぎて います。リンクさきの ないようを ごかくにん ください）` : `（かくにんび ${d}）`);
      lli.append(' ', note);
    }
    ul.append(lli);
  }
  li.append(h, meta, ul);
  return li;
}

async function setup() {
  const input = document.getElementById('hs-input');
  const list = document.getElementById('hs-results');
  const count = document.getElementById('hs-count');
  const aud = document.getElementById('hs-audience');
  if (!input || !list) return;
  let items = [];
  try {
    const r = await fetch('data/health-guide.json', { cache: 'no-cache' });
    if (!r.ok) throw new Error('load');
    items = (await r.json()).items;
    if (!Array.isArray(items)) throw new Error('broken');
  } catch {
    pair(list, '検索のデータを読み込めませんでした。下の各項目から公式の情報をご覧ください。', 'けんさくの データを よみこめません でした。したの かく こうもくから こうしきの じょうほうを ごらん ください。');
    return;
  }
  const render = () => {
    const found = searchHealth(items, input.value, aud ? aud.value : 'all');
    list.replaceChildren(...found.map(card));
    if (isUrgentSaying(input.value)) {
      const li = document.createElement('li');
      li.className = 'hs-item hs-urgent hs-now';
      pair(li, 'いま起きているなら、すぐ119番へ。息が苦しい、意識がおかしい、急に手足が動かない、突然の激しい頭痛や胸の痛み、止まらない出血などは、ためらわず救急車を呼んでください。', 'いま おきて いるなら、すぐ 119ばんへ。いきが くるしい、いしきが おかしい、きゅうに てあしが うごかない、とつぜんの はげしい ずつうや むねの いたみ、とまらない しゅっけつ などは、ためらわず きゅうきゅうしゃを よんで ください。');
      list.prepend(li);
    }
    if (count)
      input.value.trim()
        ? pair(count, `${found.length}件見つかりました`, `${found.length}けん みつかりました`)
        : pair(count, `全${found.length}件（例：「てんかん」「ねっちゅうしょう」「窒息」「ろれつ」などと入力すると絞り込みます）`, `ぜんぶで ${found.length}けん（れい：「てんかん」「ねっちゅうしょう」「ちっそく」「ろれつ」など と にゅうりょく すると しぼりこみます）`);
    if (!found.length) {
      const li = document.createElement('li');
      li.className = 'hs-item';
      pair(li, '命の危険を感じるときは、すぐ119番へ。見つからなくても、軽いという意味ではありません。別の言い方（ひらがな・漢字）でも試してください。救急車を呼ぶか迷うときは、実施地域なら＃7119へ。受診できる医療機関を探すときは、医療情報ネット（ナビイ）を使えます。', 'いのちの きけんを かんじる ときは、すぐ 119ばんへ。みつからなくても、かるいと いう いみでは ありません。べつの いいかた（ひらがな・かんじ）でも ためして ください。きゅうきゅうしゃを よぶか まよう ときは、じっし ちいき なら ＃7119へ。じゅしん できる いりょう きかんを さがす ときは、いりょう じょうほう ネット（ナビイ）を つかえます。');
      list.append(li);
    }
  };
  input.addEventListener('input', render);
  if (aud) aud.addEventListener('change', render);
  for (const b of document.querySelectorAll('[data-hs-word]')) {
    // 0件になる言葉は出さない（データを直したときに、空振りのボタンが残らないように）
    if (!searchHealth(items, b.getAttribute('data-hs-word')).length) continue;
    b.hidden = false;
    b.addEventListener('click', () => {
      input.value = b.getAttribute('data-hs-word');
      render();
      // 結果の一覧が画面の外にあるときは、そこまで動かす（入力欄には戻らない。スマホでキーボードが開かないように）
      revealResults(count || list, { focus: false });
    });
  }
  render();
}

if (typeof document !== 'undefined') {
  setupKanaSwitch();
  setup();
}
