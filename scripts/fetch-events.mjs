// 日本の各地のイベント：自治体が「自治体標準オープンデータセット（イベント一覧）」で公開しているものを、BODIK API から読む。
// BODIK API が取り込むのは CC BY・CC BY-SA・CC0 で公開されたデータだけ（https://www.bodik.jp/project/bodik-api/bodik-api-info/）。
//   - 載せるのは、事実だけ（名前・日付・場所・公開元の自治体の番号・自治体の公式ページ）。紹介文・連絡先（電話・担当者）・画像は使わない
//   - リンクは lg.jp（自治体だけが使えるドメイン）の https だけ。ほかのアドレスはリンクにしない
//   - 今日から先の開始日ごとに1回ずつ（多くて21回）問い合わせる。都道府県ごとに枠を分け、公開が多い地域だけで埋まらないようにする
import { fetchJson } from './lib/http.mjs';
import { readJson, stripTags } from './lib/safety.mjs';

const SOURCES = readJson('scripts/allowed-sources.json');

export const EVENTS_MAX = 160, EVENTS_DAYS = 21, PER_ORG = 6, PER_PREF = 15, PER_DAY = 3; // PER_DAY は、1つの都道府県の1日分
const dayMs = 864e5;
// 実在する日付だけ（2月30日や13月のような書きまちがいを通さない）
export const isDay = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && Number.isFinite(Date.parse(s + 'T00:00:00Z')) && new Date(s + 'T00:00:00Z').toISOString().slice(0, 10) === s;
const PREFS = '北海道 青森県 岩手県 宮城県 秋田県 山形県 福島県 茨城県 栃木県 群馬県 埼玉県 千葉県 東京都 神奈川県 新潟県 富山県 石川県 福井県 山梨県 長野県 岐阜県 静岡県 愛知県 三重県 滋賀県 京都府 大阪府 兵庫県 奈良県 和歌山県 鳥取県 島根県 岡山県 広島県 山口県 徳島県 香川県 愛媛県 高知県 福岡県 佐賀県 長崎県 熊本県 大分県 宮崎県 鹿児島県 沖縄県'.split(' ');
// 文字は、制御文字と記号タグを落として短くする。電話番号・メール・URL が混じる文は使わない
export const plain = (s, max) => { const t = stripTags(String(s ?? '').slice(0, 5000)).normalize('NFKC').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]/g, ' ').replace(/\s+/g, ' ').trim(); return t.length > max ? t.slice(0, max - 1) + '…' : t; };
const PRIVATE = /https?:|www\.|@|\d{2,4}[-‐－(（ ]\d{2,4}[-‐－)） ]\d{3,4}|\d{10,}/i;
// 人を選ぶ内容・相談や健診・手続きなど、お出かけの一覧に合わないものは除く
const SKIP = /相談|健診|検診|接種|献血|説明会|入札|審議会|委員会|議会|受験|試験|選挙|納税|申告|面接|募集|中止|延期|求人|婚活|政治|宗教/;
export function safeUrl(u) {
  let s = String(u ?? '').trim();
  if (/^https%3a/i.test(s)) { try { s = decodeURIComponent(s); } catch { return ''; } }
  try {
    const x = new URL(s);
    if (x.protocol !== 'https:' || x.username || x.password || x.port || !/^([a-z0-9-]+\.)+lg\.jp$/.test(x.hostname) || x.search || x.hash || s.length > 200) return '';
    return x.href;
  } catch { return ''; }
}
// データを公開している自治体の名前（標準の「市区町村名」は、情報を管理する自治体の名前）。都道府県が公開したもの（番号の3〜5けた目が 000）と、名前が空のものは、都道府県の名前にする
const orgName = (s, pref, code) => { const t = plain(s, 20); return /^\d{2}000\d$/.test(code) ? PREFS[+code.slice(0, 2) - 1] || '' : /^[^\s]{1,12}[市区町村]$/.test(t) ? t : t ? '' : pref; };
export function readEvent(p, today) {
  if (!p || typeof p !== 'object') return null;
  const name = plain(p.name, 60), from = String(p.startDate || ''), code = String(p.municipalityCode || p.resource_organ_code || ''), rawEnd = String(p.endDate || ''), end = rawEnd || from;
  if (name.length < 3 || !isDay(from) || !isDay(end) || end < from || end < today || !/^\d{6}$/.test(code) || SKIP.test(name) || PRIVATE.test(name)) return null;
  const pref = PREFS[+code.slice(0, 2) - 1];
  if (!pref) return null;
  const place = plain(p.placeName, 40), city = plain(p.cityName || p.municipalityName, 20);
  const ok = (s) => (s && !PRIVATE.test(s) ? s : '');
  return { name, from, to: end, pref: +code.slice(0, 2), place: [pref, ok(city).replace(pref, ''), ok(place)].filter(Boolean).join(' '), org: orgName(p.municipalityName, pref, code), code, url: safeUrl(p.url) || safeUrl(p.contentURL) };
}
// 都道府県ごとに1件ずつ順番に取り、枠（EVENTS_MAX）を分け合う。公開の多い地域や早い日付だけで埋まらないようにするため。最後に日付の順へ並べ直す
const byDate = (a, b) => (a.from < b.from ? -1 : a.from > b.from ? 1 : a.name < b.name ? -1 : a.name > b.name ? 1 : 0);
export function pickEvents(list, max = EVENTS_MAX) {
  const seen = new Set(), org = {}, day = {}, queues = new Map(), out = [];
  for (const e of [...list].sort(byDate)) {
    const key = e.name.replace(/[\s\d０-９「」『』（）()!！?？]/g, '') + e.code, q = queues.get(e.pref) || []; // 同じ催しが毎週くり返されるときは、最初の1回だけ
    if (seen.has(key) || (org[e.code] || 0) >= PER_ORG || q.length >= PER_PREF || (day[e.pref + e.from] || 0) >= PER_DAY) continue;
    seen.add(key); org[e.code] = (org[e.code] || 0) + 1; day[e.pref + e.from] = (day[e.pref + e.from] || 0) + 1; q.push(e); queues.set(e.pref, q);
  }
  const turn = [...queues.keys()].sort((x, y) => x - y);
  for (let i = 0; i < PER_PREF && out.length < max; i++) for (const p of turn) { const e = queues.get(p)[i]; if (e && out.length < max) out.push(e); }
  return out.sort(byDate);
}
export function cleanEvents(list, today) {
  if (!Array.isArray(list)) return [];
  return list.filter((e) => e && typeof e.name === 'string' && e.name.length <= 60 && isDay(e.from) && isDay(e.to) && e.to >= e.from && e.to >= today && Number.isInteger(e.pref) && e.pref >= 1 && e.pref <= 47 && typeof e.place === 'string' && e.place.length <= 90 && /^\d{6}$/.test(e.code) && !PRIVATE.test(e.name) && !PRIVATE.test(e.place) && (e.url === '' || safeUrl(e.url) === e.url))
    .map(({ name, from, to, pref, place, org, code, url }) => ({ name: plain(name, 60), from, to, pref, place: plain(place, 90), org: orgName(org, '', code) || (PREFS.includes(org) ? org : ''), code, url })).slice(0, EVENTS_MAX);
}
export async function fetchEvents({ today, get = (u) => fetchJson(u) } = {}) {
  const t0 = Date.parse(today + 'T00:00:00Z'), all = [];
  for (let k = 0; k < EVENTS_DAYS; k++) {
    const d = new Date(t0 + k * dayMs).toISOString().slice(0, 10), j = await get(`${SOURCES.fetchEndpoints.bodikEvents}&startDate=${d}`);
    if (j === null || j?.metadata?.totalCount === 0) continue; // その日の催しが無い（0件の日は、一覧の無い短い応答が返る）
    const rows = j?.resultsets?.features;
    if (!Array.isArray(rows)) throw new Error('events: 形が違う');
    for (const f of rows.slice(0, 100)) { const e = readEvent(f?.properties, today); if (e) all.push(e); }
  }
  return pickEvents(all);
}
