// 期間限定の表示：終わりの日時を一度書いておけば、過ぎたあとは自動で消える。外部への通信はしない。
//   一覧は data/curated/temporary.json（運用者だけが変える）。1件＝{ "id": entries.json の id, "until": "2026-12-25T22:00" }（日本時間）
//   1. 期間中          … ふつうに出す
//   2. 終わったあと     … トップ・今日の世界・今週のともしび・RSS から消える。「過去の記録」には「期間は終わりました」の印つきで残る
//   3. 終わって1年      … 「過去の記録」からも自動で消える。リポジトリに残った行は、週1回の点検が一覧で知らせる（自動では消さない。書き込みの権限を持たせないため）
// 季節もの（毎年くり返すもの）は、until の代わりに { "id": …, "season": "04-20/10-31" }（日本時間。始めの日から終わりの日まで。年をまたいでもよい）。
//   季節の外では、トップ・今日の世界・今週のともしび・RSS に出ない。「過去の記録」にはいつも残り、次の季節になればまた自動で出る
// 始まってから出すもの（制度の開始など）は、{ "id": …, "from": "2027-01-01T00:00" }（日本時間）。until と両方でもよい。始まるまでは、過去の記録も含めてどこにも出ない。
//   ページの文章は <!-- from:2027-01-01T00:00 --> と <!-- /from --> ではさむ。始まる前は公開するページから外れ、始まったあとの組み立て（毎時）で自動で載る。
//   前の文を until、新しい文を from にして同じ日時を書くと、その日に自動で入れ替わる
// 組み立て（毎時）が止まっても古い案内が残らないように、画面の側でも同じ日時で消す（site/js/until.js）。
// ページの文章は、<!-- until:2026-12-25T22:00 --> と <!-- /until --> ではさむと、過ぎたあと公開するページから外れる。
// 季節の文章は、<!-- until:season 04-20/10-31 --> と <!-- /until --> ではさむ。どちらも、画面の側の時計でも消える（site/js/site-dialog.js が data-until を見る）。
// 時期で出し入れするものは、すべてこの書き方（一覧の1行か、はさむ印）だけにする。ページや部品ごとに別の仕組みを作らない。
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

// 季節「04-20/10-31」の、いまの季節の終わり（日本時間の、終わりの日の24時）をミリ秒で返す。季節の外なら 0、書き方がおかしければ null
export function seasonEnd(s, nowMs) {
  const m = /^(\d\d-\d\d)\/(\d\d-\d\d)$/.exec(String(s));
  if (!m || m[1] === m[2] || jstMs(`2027-${m[1]}T00:00`) === null || jstMs(`2027-${m[2]}T00:00`) === null) return null; // 2月29日は使わない
  const jst = new Date(nowMs + 9 * 3600000).toISOString(), y = +jst.slice(0, 4), d = jst.slice(5, 10), [, a, b] = m;
  const inside = a < b ? d >= a && d <= b : d >= a || d <= b;
  return inside ? jstMs(`${a > b && d >= a ? y + 1 : y}-${b}T00:00`) + DAY : 0;
}

// 一覧の検査。entryIds … entries.json にある id、keepIds … ほかのページが使っていて消してはいけない id（つながりのテーマなど）
export function validateTemporary(doc, entryIds, keepIds = []) {
  const errors = [], ids = new Set(entryIds), keep = new Set(keepIds), seen = new Set(), p = 'data/curated/temporary.json';
  if (!doc || doc.schemaVersion !== 1 || !Array.isArray(doc.items) || Object.keys(doc).sort().join() !== 'items,schemaVersion') return [`${p}: { "schemaVersion": 1, "items": [...] } の形が必要`];
  doc.items.forEach((x, i) => {
    const at = `${p}.items[${i}]`;
    const keys = x && typeof x === 'object' ? Object.keys(x).sort().join() : '';
    if (!['id,until', 'id,season', 'from,id', 'from,id,until'].includes(keys)) return errors.push(`${at}: id と、until・season・from（from と until は両方でもよい）だけを書く`);
    if ('from' in x) { if (jstMs(x.from) === null) errors.push(`${at}: from は日本時間の「2027-01-01T00:00」の形`); else if ('until' in x && !(jstMs(x.until) > jstMs(x.from))) errors.push(`${at}: until は from より後にする`); }
    if ('season' in x) { if (seasonEnd(x.season, 0) === null) errors.push(`${at}: season は「04-20/10-31」の形（始めの日/終わりの日）`); }
    else if ('until' in x && jstMs(x.until) === null) errors.push(`${at}: until は日本時間の「2026-12-25T22:00」の形`);
    if (seen.has(x.id)) errors.push(`${at}: 同じ id が2回ある`);
    seen.add(x.id);
    if (!ids.has(x.id)) errors.push(`${at}: ${String(x.id).slice(0, 80)} が entries.json に無い（項目を消したら、この行も消す）`);
    if (!x.season && keep.has(x.id)) errors.push(`${at}: ${x.id} は「つながりを見る」が使っているので、期間限定にできない`);
  });
  return errors;
}

// 手動掲載の項目を、いまの時刻で分ける。live … 出してよいもの／ archive … 過去の記録に出すもの（終わって1年を過ぎたものは入れない）／ untilOf … 期限つきの項目の終わり
export function splitTemporary(items, doc, nowMs) {
  const end = new Map(), old = new Set(), yet = new Set();
  for (const x of doc.items) {
    if (x.from && nowMs < jstMs(x.from)) yet.add(x.id); // まだ始まっていない
    if (!x.season && !x.until) continue;
    end.set(x.id, x.season ? seasonEnd(x.season, nowMs) : jstMs(x.until));
    if (!x.season && nowMs >= jstMs(x.until) + PRUNE_DAYS * DAY) old.add(x.id);
  }
  return {
    live: items.filter((it) => !yet.has(it.id) && (!end.has(it.id) || nowMs < end.get(it.id))),
    archive: items.filter((it) => !old.has(it.id) && !yet.has(it.id)),
    untilOf: new Map([...end].filter(([, ms]) => ms).map(([id, ms]) => [id, new Date(ms).toISOString()])),
  };
}

// リポジトリから片づけてよいもの（終わって1年を過ぎ、もうどこにも出ていないもの）
export const pruneList = (doc, nowMs) => doc.items.filter((x) => x.until && nowMs >= jstMs(x.until) + PRUNE_DAYS * DAY).map((x) => x.id);

// ページの中の、始まってから出す文章。始まる前は中身ごと外し、始まったら目印だけを外す。書き方がおかしいときは止める
export function applyFromBlocks(html, nowMs) {
  const opens = html.split('<!-- from:').length - 1, closes = html.split('<!-- /from -->').length - 1;
  let n = 0;
  const out = html.replace(/[ \t]*<!-- from:([^>]*?) -->([\s\S]*?)<!-- \/from -->\r?\n?/g, (all, at, body) => {
    const ms = jstMs(at);
    if (ms === null || body.includes('<!-- from:')) throw new Error(`始まってから出す文章の書き方がおかしい: ${at.slice(0, 40)}`);
    n++;
    return nowMs < ms ? '' : body.replace(/^\r?\n/, '');
  });
  if (n !== opens || n !== closes) throw new Error('始まってから出す文章の、始まりと終わりの数が合わない');
  return out;
}

// ページの中の、期限つきの段落。過ぎたものは中身ごと外し、まだのものは目印だけを外す。書き方がおかしいときは止める
const OPEN = /<!-- until:([^>]*?) -->/g;
export function applyUntilBlocks(html, nowMs) {
  const opens = (html.match(OPEN) || []).length, closes = html.split('<!-- /until -->').length - 1;
  let n = 0;
  const out = html.replace(/[ \t]*<!-- until:([^>]*?) -->([\s\S]*?)<!-- \/until -->\r?\n?/g, (all, at, body) => {
    const ms = at.startsWith('season ') ? seasonEnd(at.slice(7), nowMs) : jstMs(at);
    if (ms === null || /<!-- until:/.test(body)) throw new Error(`期限つきの段落の書き方がおかしい: ${at.slice(0, 40)}`);
    n++;
    if (nowMs >= ms) return '';
    // 画面の側でも同じ時刻に消えるように、いちばん外の要素に終わりの時刻を書く（文の途中のときは span で包む）
    const text = body.replace(/^\r?\n/, ''), stamp = ` data-until="${new Date(ms).toISOString()}"`, one = /^(\s*<([a-z][a-z0-9]*))((?:\s[^>]*)?>[\s\S]*<\/\2>\s*)$/.exec(text);
    if (one && !new RegExp(`</${one[2]}>\\s*<${one[2]}[\\s>]`).test(text)) return one[1] + stamp + one[3];
    if (/<(li|p|div|section|ul|ol|table|tr|h[1-6])[\s>]/.test(text)) throw new Error('期限つきの段落は、1つの要素ごとにはさむ');
    return `<span${stamp}>${text}</span>`;
  });
  if (n !== opens || n !== closes) throw new Error('期限つきの段落の、始まりと終わりの数が合わない');
  return out;
}
