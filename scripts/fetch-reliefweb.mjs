// 防災（下準備・まだ使っていない）：ReliefWeb（国連人道問題調整事務所 OCHA が運営）の「災害」の一覧を読むための部品。
//
// ReliefWeb API は、事前に承認された appname（アプリの名前）を、すべての呼び出しの URL に付けることを求めている
// （ReliefWeb API の説明ページ apidoc.reliefweb.int。申し込みはそのページの短い申込フォームから。審査の結果はメールで届く）。
// 運用者が appname を申し込んで承認されるまでは、この部品を公開の処理から呼ばない
// （scripts/allowed-sources.json の enabledFetchers.reliefwebDisasters は false のまま。build.mjs にもつないでいない）。
//
// 使い始めるときの手順は docs/SOURCES.md「ReliefWeb（下準備）」に書いてある。要点：
//   1. appname は秘密の値ではないが、リポジトリに直接書かず、GitHub の Actions の「変数」（Variables）RELIEFWEB_APPNAME に入れる
//   2. この部品は、appname が決まった形（英数字とハイフン、3〜63文字）でなければ取りに行かない
//   3. 表示するのは、災害の名前・国・発表日・ReliefWeb のその災害のページへのリンクだけ。本文や報告書は載せない
//      （ReliefWeb の利用条件は、各資料の権利が元の発行者にあることを求めている）
import { createHash } from 'node:crypto';
import { fetchJson } from './lib/http.mjs';
import { readJson, readCode } from './lib/safety.mjs';
import { withinDays } from './importance-rules.mjs';

const { fetchEndpoints } = readJson('scripts/allowed-sources.json');
export const RELIEFWEB_KEEP_DAYS = 30;
const COUNTRY_INDEX = new Map(readCode('site/data/geo/country-index.json').map((c) => [c.id, c]));

// appname の形を調べる（決まった形のものだけを使う。空・長すぎ・記号入りは使わない）
export const isValidAppname = (v) => typeof v === 'string' && /^[A-Za-z0-9][A-Za-z0-9-]{2,62}$/.test(v);

// 取りに行く URL を組み立てる（appname は形を調べたものだけ。ほかの値は固定）
export function reliefwebUrl(appname) {
  if (!isValidAppname(appname)) return null;
  const base = fetchEndpoints?.reliefwebDisasters;
  if (typeof base !== 'string' || !base.startsWith('https://api.reliefweb.int/v2/disasters')) return null;
  const u = new URL(base);
  u.searchParams.set('appname', appname);
  u.searchParams.set('preset', 'latest');
  u.searchParams.set('limit', '20');
  for (const f of ['name', 'status', 'date.created', 'country.iso3', 'url']) u.searchParams.append('fields[include][]', f);
  return u.href;
}

// ReliefWeb のその災害のページの URL だけを認める（https://reliefweb.int/disaster/<英小文字・数字・ハイフン>）
export function reliefwebPageUrl(v) {
  let u;
  try {
    u = new URL(String(v || ''));
  } catch {
    return null;
  }
  if (u.protocol !== 'https:' || u.hostname !== 'reliefweb.int' || u.username || u.password || u.port || u.search || u.hash) return null;
  return /^\/disaster\/[a-z0-9-]{3,80}$/.test(u.pathname) ? u.href : null;
}

const malformed = (why) => {
  throw new Error('ReliefWeb item malformed: ' + why);
};

export function normalizeReliefweb(d, now = Date.now()) {
  const f = d?.fields;
  if (!f || typeof f !== 'object') malformed('fields');
  if (!['alert', 'current', 'ongoing'].includes(f.status)) return null; // 終わった災害（past）は載せない
  const id = Number(d.id);
  if (!Number.isInteger(id) || id <= 0) malformed('id');
  const t = Date.parse(String(f.date?.created || ''));
  if (!Number.isFinite(t) || t < Date.UTC(2000, 0, 1) || t > now + 2 * 86400000) malformed('date');
  const publishedAt = new Date(t).toISOString();
  if (!withinDays(publishedAt, RELIEFWEB_KEEP_DAYS, now)) return null;
  const url = reliefwebPageUrl(f.url);
  if (!url) malformed('url');
  const name = String(f.name || '');
  // 名前は英語のまま、見えない文字・HTML の印・長すぎるものは使わない
  if (!name || name.length > 140 || /[<>]|[\u0000-\u001f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/.test(name)) malformed('name');
  const countries = [...new Set((Array.isArray(f.country) ? f.country : []).map((c) => c?.iso3?.toUpperCase?.()).filter((c) => COUNTRY_INDEX.has(c)))].slice(0, 6);
  return {
    id: `reliefweb-${createHash('sha256').update(String(id)).digest('hex').slice(0, 16)}`,
    layer: 'disaster',
    title: { ja: `ReliefWeb の災害の記録：${name}`, en: `ReliefWeb disaster record: ${name}` },
    tags: [],
    countries,
    placeBasis: countries.length ? 'reported_country' : 'unknown',
    importance: 'minor',
    publishedAt,
    source: { name: 'ReliefWeb (UN OCHA)', url },
  };
}

export function inspectReliefweb(doc, now = Date.now()) {
  if (!doc || !Array.isArray(doc.data)) throw new Error('ReliefWeb: unexpected response shape');
  const items = [];
  const seen = new Set();
  let errors = 0;
  for (const d of doc.data.slice(0, 100)) {
    try {
      const it = normalizeReliefweb(d, now);
      if (it && !seen.has(it.id)) {
        seen.add(it.id);
        items.push(it);
      }
    } catch {
      errors++;
    }
  }
  items.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  return { items, raw: doc.data.length, errors };
}

// まだ公開の処理から呼ばない。appname が無い・形が違うときは、取りに行かずに「未設定」を返す
export async function fetchReliefweb(now = Date.now(), appname = process.env.RELIEFWEB_APPNAME) {
  const url = reliefwebUrl(appname);
  if (!url) return { items: [], raw: 0, errors: 0, notConfigured: true };
  return inspectReliefweb(await fetchJson(url), now);
}
