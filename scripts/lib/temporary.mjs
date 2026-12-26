// 期間限定の表示：終わりの日時を一度書いておけば、過ぎたあとは自動で消える。外部への通信はしない。
//   一覧は data/curated/temporary.json（運用者だけが変える）。1件＝{ "id": entries.json の id, "until": "2026-12-25T22:00" }（日本時間）
//   1. 期間中          … ふつうに出す
//   2. 終わったあと     … トップ・今日の世界・今週のともしび・RSS から消える。「過去の記録」には「期間は終わりました」の印つきで残る
//   3. 終わって1年      … 「過去の記録」からも自動で消える。リポジトリに残った行は、週1回の点検が一覧で知らせる（自動では消さない。書き込みの権限を持たせないため）
// 組み立て（毎時）が止まっても古い案内が残らないように、画面の側でも同じ日時で消す（site/js/until.js）。
// ページの文章は、<!-- until:2026-12-25T22:00 --> と <!-- /until --> ではさむと、過ぎたあと公開するページから外れる。
export const PRUNE_DAYS = 365;
const DAY = 86400000;
const AT = /^(\d{4})-(\d{2})-(\d{2})T([01]\d|2[0-3]):([0-5]\d)$/;

// 日本時間の「2026-12-25T22:00」を、ミリ秒にする。ありえない日時は null
export function jstMs(s) {
  const m = AT.exec(String(s));
  if (!m) return null;
  const ms = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]) - 9 * 3600000;
  return new Date(ms + 9 * 3600000).toISOString().slice(0, 16) === s ? ms : null;
}

// 一覧の検査。entryIds … entries.json にある id、keepIds … ほかのページが使っていて消してはいけない id（つながりのテーマなど）
export function validateTemporary(doc, entryIds, keepIds = []) {
  const errors = [], ids = new Set(entryIds), keep = new Set(keepIds), seen = new Set(), p = 'data/curated/temporary.json';
  if (!doc || doc.schemaVersion !== 1 || !Array.isArray(doc.items) || Object.keys(doc).sort().join() !== 'items,schemaVersion') return [`${p}: { "schemaVersion": 1, "items": [...] } の形が必要`];
  doc.items.forEach((x, i) => {
    const at = `${p}.items[${i}]`;
    if (!x || typeof x !== 'object' || Object.keys(x).sort().join() !== 'id,until') return errors.push(`${at}: id と until だけを書く`);
    if (jstMs(x.until) === null) errors.push(`${at}: until は日本時間の「2026-12-25T22:00」の形`);
    if (seen.has(x.id)) errors.push(`${at}: 同じ id が2回ある`);
    seen.add(x.id);
    if (!ids.has(x.id)) errors.push(`${at}: ${String(x.id).slice(0, 80)} が entries.json に無い（項目を消したら、この行も消す）`);
    if (keep.has(x.id)) errors.push(`${at}: ${x.id} は「つながりを見る」が使っているので、期間限定にできない`);
  });
  return errors;
}

// 手動掲載の項目を、いまの時刻で分ける。live … 出してよいもの／ archive … 過去の記録に出すもの（終わって1年を過ぎたものは入れない）／ untilOf … 期限つきの項目の終わり
export function splitTemporary(items, doc, nowMs) {
  const end = new Map(doc.items.map((x) => [x.id, jstMs(x.until)]));
  const left = (it, days) => !end.has(it.id) || nowMs < end.get(it.id) + days * DAY;
  return { live: items.filter((it) => left(it, 0)), archive: items.filter((it) => left(it, PRUNE_DAYS)), untilOf: new Map([...end].map(([id, ms]) => [id, new Date(ms).toISOString()])) };
}

// リポジトリから片づけてよいもの（終わって1年を過ぎ、もうどこにも出ていないもの）
export const pruneList = (doc, nowMs) => doc.items.filter((x) => nowMs >= jstMs(x.until) + PRUNE_DAYS * DAY).map((x) => x.id);

// ページの中の、期限つきの段落。過ぎたものは中身ごと外し、まだのものは目印だけを外す。書き方がおかしいときは止める
const OPEN = /<!-- until:([^>]*?) -->/g;
export function applyUntilBlocks(html, nowMs) {
  const opens = (html.match(OPEN) || []).length, closes = html.split('<!-- /until -->').length - 1;
  let n = 0;
  const out = html.replace(/[ \t]*<!-- until:([^>]*?) -->([\s\S]*?)<!-- \/until -->\r?\n?/g, (all, at, body) => {
    const ms = jstMs(at);
    if (ms === null || /<!-- until:/.test(body)) throw new Error(`期限つきの段落の書き方がおかしい: ${at.slice(0, 40)}`);
    n++;
    return nowMs < ms ? body.replace(/^\r?\n/, '') : '';
  });
  if (n !== opens || n !== closes) throw new Error('期限つきの段落の、始まりと終わりの数が合わない');
  return out;
}
