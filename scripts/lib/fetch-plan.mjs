// 1時間ごとの組み立てで、取得先に負担をかけないための「取りに行く間隔」の決まり。
// - 情報源ごとに間隔（時間）を決め、前回の取得からその時間が過ぎたものだけ取りに行く
// - 取りに行かない回は、いま公開中のサイトのデータ（前回の内容）をそのまま使う（自分のサイトを1回読むだけ）
// - 失敗が続いた情報源は、しばらく取りに行かない（相手が混んでいる・止まっているときに繰り返し叩かない）
// 前回の取得時刻・失敗回数は、公開中の data/meta.json の fetchLog に残す（リポジトリには書き込まない）。
// 公開中のサイトを読めない（初回・SITE_URL 未設定・障害）ときは、すべて取りに行く（何も消えないように）。
import { fetchJson } from './http.mjs';

// 間隔（時間）。相手が実際に更新する頻度に合わせ、更新の少ないものほど間を空ける（2026-12-06 運用者の決定）
export const FETCH_EVERY_HOURS = {
  // 1時間ごと：毎分更新され、機械が取りに来る前提で配信されているもの
  usgsQuakes: 1,
  jmaWarnings: 1, // 気象庁の長期フィード（毎時更新・数日分）
  jmaQuakes: 1, // 気象庁の地震（最大震度５弱以上）。新しく出た電文だけを取りに行く（2026-12-10）
  metar: 1, // 空港の気象観測（30分〜1時間ごとに更新。決めた空港を2回の通信でまとめて取る。2026-12-23）
  jmaRegular: 1, // 気象庁の天気予報（定時の長期フィードと、府県予報区ごとの新しい電文だけ。1回60件まで。2026-12-25）
  metarMore: 1, // 同じ観測の2回目の通信（そのほかの国）。失敗したら、こちらだけ間隔を空ける
  // 2時間ごと：災害のあいだは1日に何度も更新されるもの
  gdacsAlerts: 2,
  fdmaDisaster: 2,
  // 3時間ごと：急ぎの注意喚起があるが、出るのは週に数回
  jpcertRss: 3,
  ipaAlert: 3,
  // 6時間ごと：発表は1日に数回まで（CISA は1回の応答が約1.5MBと大きい）
  whoDon: 6,
  cisaKev: 6,
  metNorway: 6, // 世界の都市の予報（48都市。まだ使っていない。2026-12-25）
  // 12時間ごと：報道発表・宇宙天気の概況
  fsaNews: 12,
  ftcConsumer: 12, // 止めている（2026-12-28。NASA・NIH・SciDev.Net・ILO も同じ。allowed-sources.json の enabledFetchers）
  scamwatchNews: 12,
  ncscNews: 12,
  nasaNews: 12,
  nihNews: 12,
  cdcMmwr: 12,
  whoNewsPrevent: 12, // WHO のニュース（予防・国際デー。同じ一覧を1回だけ取りに行く。2026-12-12）
  whoNewsDays: 12,
  swpcScales: 12,
  owidArticles: 12, // 非営利の情報源（更新は週に数回。2026-12-23）
  owidInsights: 12,
  scidevNews: 12,
  futurityNews: 12,
  bodikEvents: 12, // 自治体が公開しているイベントの一覧（BODIK API。1日1〜2回で足りる。2026-12-25）
  // 24時間ごと：年単位の統計（世界銀行・ILO・Eurostat の指標を1回ずつ読む）
  worldBank: 24,
};
// 続けて失敗したら、次に取りに行くまで待つ時間（時間）。3回で3時間、6回以上で12時間、12回以上で3日（ずっと失敗している相手を叩き続けない。1回成功すればもとの間隔に戻る）
export const backoffHours = (fails) => (fails >= 12 ? 72 : fails >= 6 ? 12 : fails >= 3 ? 3 : 0);
// 間隔のちょうど手前で動いたときに1回分飛ばさないよう、10分の余裕をみる
const SLACK_MS = 10 * 60 * 1000;

export function isDue(key, log, now = Date.now(), { force = false } = {}) {
  if (force) return true;
  const rec = log?.[key];
  if (!rec) return true;
  const every = (FETCH_EVERY_HOURS[key] || 1) * 3600000;
  const attempted = Date.parse(rec.attemptedAt || '') || 0;
  if (attempted > now + SLACK_MS) return true; // 未来の時刻（記録の異常）は信じず、取りに行く
  const wait = Math.max(every, backoffHours(rec.fails || 0) * 3600000);
  return now - attempted >= wait - SLACK_MS;
}

// 取得できなかった理由を、決まった短い言葉だけにする（エラー文や URL は、公開する記録に残さない）
export const WHY = /^(HTTP [45]\d\d|timeout|network|format)$/;
export function whyOf(err) {
  const s = `${err?.name || ''} ${err?.message ?? err ?? ''} ${err?.cause?.code || ''}`;
  const code = (s.match(/\bHTTP ([45]\d\d)\b/) || [])[1];
  if (code) return `HTTP ${code}`;
  if (/timeout|timed out|abort/i.test(s)) return 'timeout';
  if (/fetch failed|network|socket|ECONN|ENOTFOUND|EAI_|UND_ERR/i.test(s)) return 'network';
  return 'format';
}
// 月のまとめに出す言葉
export const whyText = (why) => (/^HTTP 5/.test(why) ? `相手のサーバーの不調。${why}` : /^HTTP 4(03|29)$/.test(why) ? `相手が自動の取得を断っている。${why}` : /^HTTP 4/.test(why) ? `取得先のアドレスが変わった可能性。${why}` : { timeout: '時間切れ', network: '接続できない', format: '届いた内容の形が変わった可能性' }[why] || '');

// 取得の記録を更新する（成功：fails を0に、失敗：fails を1増やす。取りに行かなかった回は前回の記録のまま）
export function nextLog(prev, key, outcome, now = Date.now(), err = null) {
  const rec = { ...(prev?.[key] || {}) };
  if (outcome === 'skipped') return rec;
  rec.attemptedAt = new Date(now).toISOString();
  if (outcome === 'ok') {
    rec.fetchedAt = rec.attemptedAt;
    rec.fails = 0;
    delete rec.why;
  } else {
    rec.fails = Math.min((rec.fails || 0) + 1, 99);
    rec.why = whyOf(err);
  }
  return rec;
}

// 主な取得元が取れないときに、前回公開した内容で続けてよいか（最後に取れてから72時間以内で、前回の内容があるときだけ）
export const CARRY_HOURS = 72;
export function canCarry(rec, count, now = Date.now()) {
  const t = Date.parse(rec?.fetchedAt || '');
  return count > 0 && Number.isFinite(t) && t <= now && now - t <= CARRY_HOURS * 3600000;
}

// 公開中の meta.json から読んだ記録を、決まった情報源・決まった形のものだけに絞る（読んだ値をそのまま信じない）
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/;
export function cleanLog(log) {
  if (!log || typeof log !== 'object' || Array.isArray(log)) return null;
  const out = {};
  for (const key of Object.keys(FETCH_EVERY_HOURS)) {
    const r = log[key];
    if (!r || typeof r !== 'object') continue;
    const rec = {};
    if (ISO.test(r.attemptedAt)) rec.attemptedAt = r.attemptedAt;
    if (ISO.test(r.fetchedAt)) rec.fetchedAt = r.fetchedAt;
    if (Number.isInteger(r.fails) && r.fails >= 0 && r.fails < 100) rec.fails = r.fails;
    if (rec.fails && WHY.test(r.why)) rec.why = r.why;
    if (rec.attemptedAt) out[key] = rec;
  }
  return Object.keys(out).length ? out : null;
}

// 公開中のサイトのデータを読む（SITE_URL のサイトだけ。読めなければ null）
export async function readPublished(rel, siteUrl = process.env.SITE_URL) {
  let base;
  try {
    base = new URL(String(siteUrl || ''));
  } catch {
    return null;
  }
  if (base.protocol !== 'https:' || base.username || base.password || base.search || base.hash) return null;
  if (!/^[a-z0-9/_.-]+\.json$/.test(rel) || rel.includes('..')) return null;
  try {
    return await fetchJson(new URL(rel, base.href.endsWith('/') ? base.href : base.href + '/').href, { timeoutMs: 15000 });
  } catch {
    return null;
  }
}

// 項目の id の頭（情報源ごと）。見出しの情報源は「キーの小文字-」
const ID_PREFIX = { cisaKev: 'kev-', whoDon: 'who-', jpcertRss: 'jpcert-' };
// 公開するときに表示用に付ける印。前回の項目を使い回すときは外し、今回の組み立てで付け直す（残っていると、項目名の検査で止まる）
const DISPLAY_KEYS = ['older', 'superseded', 'supersededBy'];
const withoutDisplayKeys = (it) => Object.fromEntries(Object.entries(it).filter(([k]) => !DISPLAY_KEYS.includes(k)));
// 前回公開した分野のデータから、その情報源の項目だけを取り出す
export function carriedItems(layerDoc, key) {
  const prefix = ID_PREFIX[key] || key.toLowerCase() + '-';
  return Array.isArray(layerDoc?.items) ? layerDoc.items.filter((it) => typeof it?.id === 'string' && it.id.startsWith(prefix)).map(withoutDisplayKeys) : [];
}
