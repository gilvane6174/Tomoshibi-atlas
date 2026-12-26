// 地震（日本）：気象庁の防災情報XMLの「震源・震度に関する情報」から、最大震度５弱以上の地震だけを見出しとして取り込む。
// 世界の地震（米国地質調査所 USGS、マグニチュード5.5以上）と二本立てにする（2026-12-10 運用者の決定）。
//
// 長期フィード（eqvol_l.xml）の項目には「地震がありました」としか書かれず、最大震度は個別の電文XMLにしか無い。
// そのため、前回の取得より後に出た「震源・震度に関する情報」の電文だけを、1回あたり上限の件数まで取りに行く。
//   - 取りに行くのは、許可リスト（allowed-sources.json の fetchPatterns.jmaQuakeDetail）の形に合う URL だけ
//   - 震度速報（震度３以上で出る）と時刻が合う電文を先に取りに行く（上限で取りこぼさないため）
//   - 電文は DOCTYPE・ENTITY を拒否し、大きさの上限を超えたら読まない
//   - 「通常」の電文だけ使う（訓練・試験は使わない）。同じ地震は新しい電文を優先し、取消が来たら載せない
// 表示は気象庁の言葉のまま（震央地名・マグニチュード・最大震度）。「発表時の記録」と発表日時を明記する。
// 気象庁の防災情報XMLは「政府標準利用規約」に沿って利用でき、出典の記載を求めている（docs/SOURCES.md）。
// このサイトは緊急時の情報源ではない。避難などの判断は、気象庁・自治体の発表とテレビ・ラジオで確かめる（画面に明記）。
import { fetchBytes } from './lib/http.mjs';
import { readJson, cleanText, stripTags, isAllowedUrl } from './lib/safety.mjs';
import { parseFeedDate } from './lib/feed.mjs';
import { eachBody, firstBody, firstTag, openCdata } from './lib/xml-read.mjs';
import { decodeFeed } from './fetch-feeds.mjs';
import { RULES, withinDays } from './importance-rules.mjs';

const { fetchPatterns } = readJson('scripts/allowed-sources.json');
export const JMA_QUAKE_MIN_INT = ['5-', '5+', '6-', '6+', '7'];
export const JMA_QUAKE_MAX_DETAIL = 10; // 1回の取得で取りに行く電文の上限（気象庁に負担をかけない）
export const JMA_QUAKE_MAX_SHOWN = 30;
export const JMA_QUAKE_PAGE = 'https://www.jma.go.jp/bosai/map.html';
const MAX_DETAIL_BYTES = 2_000_000;
const LOOKBACK_MS = 15 * 60000; // 前回の取得時刻より少し前から見る（フィードの更新の遅れで取りこぼさないため）
const FIRST_LOOKBACK_MS = 3 * 3600000; // 前回の記録が無いとき（初回）に見る範囲

const INT_JA = { '5-': '５弱', '5+': '５強', '6-': '６弱', '6+': '６強', 7: '７' };
const INT_EN = { '5-': '5 Lower', '5+': '5 Upper', '6-': '6 Lower', '6+': '6 Upper', 7: '7' };

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
const decode = (s) => openCdata(s).replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
  if (e[0] === '#') {
    const n = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
    return Number.isFinite(n) && n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : '';
  }
  return ENT[e.toLowerCase()] ?? m;
});
// 名前空間の接頭辞（jmx_eb: など）は付いていてもいなくてもよい
const block = (b, name) => { const body = firstBody(b, name, { prefix: true }); return body === null ? null : [body, body]; };
const tag = (b, name) => decode(block(b, name)?.[1] || '').trim();
const attr = (b, name, a) => { const find = new RegExp(`\\b${a}="([^"]*)"`, 'i'); return decode(find.exec(firstTag(b, name, (t) => find.test(t), { prefix: true }))?.[1] || '').trim(); };

// 個別の電文の URL が許可した形か（https・決まったホスト・決まったパス・? や # なし）
export function isQuakeDetailUrl(url) {
  const re = fetchPatterns?.jmaQuakeDetail;
  if (typeof re !== 'string' || typeof url !== 'string') return false;
  try {
    const u = new URL(url);
    if (u.protocol !== 'https:' || u.username || u.password || u.port || u.search || u.hash) return false;
    return new RegExp(re).test(u.href);
  } catch {
    return false;
  }
}

// 「１０日１０時００分ころ」「　９日２３時１２分ころ」を、比べられる形（10-10:00）にする
const zen = (s) => s.replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0));
export function timeKey(text) {
  const m = /(\d{1,2})日(\d{1,2})時(\d{1,2})分ころ/.exec(zen(String(text || '')).replace(/[\s　]/g, ''));
  return m ? `${+m[1]}-${+m[2]}:${m[3].padStart(2, '0')}` : null;
}

// 長期フィードから「震源・震度に関する情報」の項目（電文の URL・更新日時）と、震度速報の時刻を取り出す
export function readQuakeEntries(xml) {
  if (typeof xml !== 'string') throw new Error('JMA feed: not text');
  if (/<!DOCTYPE|<!ENTITY/i.test(xml)) throw new Error('JMA feed: DOCTYPE/ENTITY is not allowed');
  if (!/<feed[\s>]/i.test(xml) || !/<\/feed>\s*$/i.test(xml)) throw new Error('JMA feed: malformed');
  const entries = [];
  const flash = new Set();
  for (const { body: b } of eachBody(xml, 'entry')) {
    const title = tag(b, 'title');
    const content = cleanText(stripTags(tag(b, 'content')), 200);
    if (title === '震度速報') {
      const k = timeKey(content);
      if (k) flash.add(k);
      continue;
    }
    if (title !== '震源・震度に関する情報') continue;
    const href = attr(b, 'link', 'href');
    entries.push({ url: href, date: parseFeedDate(tag(b, 'updated')), time: timeKey(content) });
  }
  return { entries, flash };
}

// 今回取りに行く電文を選ぶ：前回の取得より後に出たもの・許可した形の URL だけ。震度速報と時刻が合うものを先に、新しい順に
export function pickDetails({ entries, flash }, { since, now = Date.now(), max = JMA_QUAKE_MAX_DETAIL } = {}) {
  const from = Number.isFinite(since) ? since - LOOKBACK_MS : now - FIRST_LOOKBACK_MS;
  const seen = new Set();
  const list = entries.filter((e) => {
    if (!Number.isFinite(e.date) || e.date < from || e.date > now + 3600000 || !isQuakeDetailUrl(e.url) || seen.has(e.url)) return false;
    seen.add(e.url);
    return true;
  });
  list.sort((a, b) => Number(flash.has(b.time)) - Number(flash.has(a.time)) || b.date - a.date);
  return { picked: list.slice(0, max), skipped: Math.max(0, list.length - max) };
}

// 個別の電文（震源・震度に関する情報）を読む。形が想定と違えば例外を投げる
export function readQuakeDetail(xml) {
  if (typeof xml !== 'string') throw new Error('JMA quake: not text');
  if (xml.length > MAX_DETAIL_BYTES) throw new Error('JMA quake: too large');
  if (/<!DOCTYPE|<!ENTITY/i.test(xml)) throw new Error('JMA quake: DOCTYPE/ENTITY is not allowed');
  if (!/<Report[\s>]/.test(xml) || !/<\/Report>\s*$/.test(xml)) throw new Error('JMA quake: malformed');
  const control = block(xml, 'Control')?.[1] || '';
  const head = block(xml, 'Head')?.[1] || '';
  const body = block(xml, 'Body')?.[1] || '';
  const eventId = tag(head, 'EventID');
  if (!/^\d{14}$/.test(eventId)) throw new Error('JMA quake: EventID');
  const report = Date.parse(tag(head, 'ReportDateTime'));
  if (!Number.isFinite(report)) throw new Error('JMA quake: ReportDateTime');
  const quake = block(body, 'Earthquake')?.[1] || '';
  const hypo = block(quake, 'Hypocenter')?.[1] || '';
  const obs = block(block(body, 'Intensity')?.[1] || '', 'Observation')?.[1] || '';
  return {
    title: tag(control, 'Title'),
    status: tag(control, 'Status'),
    infoType: tag(head, 'InfoType'),
    eventId,
    reportAt: report,
    originAt: Date.parse(tag(quake, 'OriginTime')),
    area: cleanText(stripTags(tag(hypo, 'Name')), 40),
    magText: cleanText(attr(quake, 'Magnitude', 'description'), 20),
    maxInt: tag(obs, 'MaxInt'), // Observation の最初の MaxInt が全体の最大震度（その後ろは府県・地域ごと）
  };
}

// 読んだ電文を、表示用の1件にする。対象外（取消・訓練・最大震度５弱未満・震度の無い遠地の地震）は null
export function normalizeJmaQuake(d, now = Date.now()) {
  if (d.title !== '震源・震度に関する情報' || d.status !== '通常') return null;
  if (d.infoType === '取消') return null;
  if (!JMA_QUAKE_MIN_INT.includes(d.maxInt)) return null;
  const t = d.originAt;
  if (!Number.isFinite(t) || t < Date.UTC(2000, 0, 1) || t > now + 3600000) throw new Error('JMA quake: OriginTime');
  const publishedAt = new Date(t).toISOString();
  if (!withinDays(publishedAt, RULES.quake.keepDays, now)) return null;
  if (!isAllowedUrl(JMA_QUAKE_PAGE)) throw new Error('JMA page not allowed');
  const area = d.area || '震央地名なし';
  const mag = /^Ｍ[０-９．]+$|^Ｍ不明$/.test(d.magText) ? d.magText : '';
  const magEn = mag ? zen(mag.replace('Ｍ', 'M ').replace('．', '.')).replace('不明', 'unknown') : '';
  const fix = d.infoType === '訂正' ? '（訂正後）' : '';
  return {
    id: 'jmaquakes-' + d.eventId,
    layer: 'quake',
    title: {
      ja: `地震（最大震度${INT_JA[d.maxInt]}）｜震央：${area}${mag ? '・' + mag : ''}${fix}（気象庁の発表時の記録。今の状況は気象庁で確認）`,
      en: `Earthquake in Japan, maximum JMA seismic intensity ${INT_EN[d.maxInt]}${magEn ? ', ' + magEn : ''} (record at the time of issue; epicenter name in Japanese: ${area}; check the JMA website for the current status)`,
    },
    tags: ['disaster'],
    topic: 'jmaquakes-' + d.eventId,
    countries: ['JPN'],
    placeBasis: 'reported_country',
    importance: withinDays(publishedAt, RULES.quake.majorWithinDays, now) ? 'major' : 'minor',
    publishedAt,
    source: { name: '気象庁（防災情報XML・震源・震度に関する情報）', url: JMA_QUAKE_PAGE },
  };
}

// 読んだ電文の一覧と前回の項目から、今の一覧を作る。同じ地震は新しい電文を優先し、取消・５弱未満への訂正が来たら外す
export function mergeJmaQuakes(details, previous, now = Date.now()) {
  const latest = new Map(); // EventID -> 電文
  for (const d of details) {
    if (d.status !== '通常' || d.title !== '震源・震度に関する情報') continue;
    const cur = latest.get(d.eventId);
    if (!cur || d.reportAt >= cur.reportAt) latest.set(d.eventId, d);
  }
  const byId = new Map();
  for (const it of previous || []) if (typeof it?.id === 'string' && /^jmaquakes-\d{14}$/.test(it.id)) byId.set(it.id, it);
  let errors = 0;
  for (const d of latest.values()) {
    const id = 'jmaquakes-' + d.eventId;
    byId.delete(id); // 新しい電文で決め直す（取消・震度の訂正で外れることがある）
    try {
      const it = normalizeJmaQuake(d, now);
      if (it) byId.set(id, it);
    } catch {
      errors++;
    }
  }
  const items = [...byId.values()]
    .filter((it) => withinDays(it.publishedAt, RULES.quake.keepDays, now))
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
    .slice(0, JMA_QUAKE_MAX_SHOWN);
  return { items, errors };
}

// 「今日の世界」の「この2日の地震」：同じ電文から、最大震度３以上のものを短い記録にする（取りに行く電文は増やさない）
export const RECENT_INT = ['3', '4', ...JMA_QUAKE_MIN_INT];
const RECENT_MS = 48 * 3600000;
export function cleanRecentQuakes(list, now = Date.now()) {
  if (!Array.isArray(list)) return [];
  return list.filter((q) => q && /^\d{14}$/.test(q.id) && Number.isFinite(Date.parse(q.at)) && Date.parse(q.at) <= now + 3600000 && Date.parse(q.at) >= now - RECENT_MS && RECENT_INT.includes(q.int) && typeof q.area === 'string' && /^[\p{L}\p{N}ー・、（）() 　]{1,40}$/u.test(q.area) && typeof q.mag === 'string' && /^(\d\.\d)?$/.test(q.mag))
    .map(({ id, at, int, area, mag }) => ({ id, at: new Date(Date.parse(at)).toISOString(), int, area, mag })).sort((a, b) => (a.at < b.at ? 1 : -1)).slice(0, 20);
}
export function recentQuakes(details, prev = [], now = Date.now()) {
  const byId = new Map(cleanRecentQuakes(prev, now).map((q) => [q.id, q]));
  for (const d of [...details].sort((a, b) => a.reportAt - b.reportAt)) {
    if (d.status !== '通常' || d.title !== '震源・震度に関する情報') continue;
    byId.delete(d.eventId); // 新しい電文で決め直す（取消・震度の訂正）
    if (d.infoType === '取消' || !Number.isFinite(d.originAt)) continue;
    byId.set(d.eventId, { id: d.eventId, at: new Date(d.originAt).toISOString(), int: d.maxInt, area: d.area, mag: /(\d\.\d)/.exec(zen(d.magText).replace('．', '.'))?.[1] || '' });
  }
  return cleanRecentQuakes([...byId.values()], now);
}

// 本番の取得。eqvol_l.xml は防災（特別警報など）の取得と同じものを1回だけ読む（fetch-jma.mjs の readEqvolOnce）
export async function fetchJmaQuakes({ now = Date.now(), since, previous = [], readFeed } = {}) {
  const parsed = readQuakeEntries(decodeFeed(await readFeed()));
  const { picked, skipped } = pickDetails(parsed, { since, now });
  if (skipped) console.log(`::warning::jmaQuakes：新しい電文が多く、${skipped} 件は今回取りに行かなかった（上限 ${JMA_QUAKE_MAX_DETAIL} 件）`);
  const details = [];
  let errors = 0;
  for (const e of picked) {
    // 通信の失敗は全体を失敗にする（取得の記録を進めず、次の回に同じ電文を取り直す。前回の項目はそのまま出す）
    const bytes = await fetchBytes(e.url);
    // 電文の形の異常は、その1件だけ除く（同じ電文で毎回止まらないように）
    try {
      details.push(readQuakeDetail(decodeFeed(bytes)));
    } catch {
      errors++;
    }
  }
  const r = mergeJmaQuakes(details, previous, now);
  return { items: r.items, raw: picked.length, errors: errors + r.errors, details };
}

