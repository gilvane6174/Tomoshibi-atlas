// 防災：GDACS（国連と欧州委員会の世界災害警報・調整システム）の警報のうち、オレンジ・赤（被害が大きいおそれ）だけを取得する。
// GDACS のデータは API で無料公開され、出典を「Global Disaster Alert and Coordination System, GDACS」と示すよう求めている
// （GDACS API quick start）。利用条件（GDACS Terms of use, 2025-03）では、データに誤りが無いことは保証せず、
// GDACS が承認したものでもないとしている。このサイトも緊急時の情報源ではない（画面と説明ページに明記）。
// 表示するのは、災害の種類・国・発表日・警報の色・GDACS の報告ページへのリンクだけ。本文は載せない。
import { createHash } from 'node:crypto';
import { fetchJson } from './lib/http.mjs';
import { readJson, readCode, isAllowedUrl } from './lib/safety.mjs';
import { withinDays } from './importance-rules.mjs';

const { fetchEndpoints } = readJson('scripts/allowed-sources.json');
export const GDACS_KEEP_DAYS = 30;
export const GDACS_MAX_SHOWN = 12;
const TYPES = {
  EQ: { ja: '地震', en: 'Earthquake' },
  TC: { ja: '熱帯低気圧（台風など）', en: 'Tropical cyclone' },
  FL: { ja: '洪水', en: 'Flood' },
  VO: { ja: '火山', en: 'Volcano' },
  DR: { ja: '干ばつ', en: 'Drought' },
  WF: { ja: '森林火災', en: 'Forest fire' },
};
const LEVELS = { Orange: { ja: 'オレンジ', en: 'Orange' }, Red: { ja: '赤', en: 'Red' } };
const COUNTRY_INDEX = new Map(readCode('site/data/geo/country-index.json').map((c) => [c.id, c]));
const COUNTRY_IDS = new Set(COUNTRY_INDEX.keys());

const malformed = (why) => {
  throw new Error('GDACS item malformed: ' + why);
};

// GDACS の報告ページの URL だけを認める（応答の url.report を、決まった形と id の一致で調べる。組み立てない）
export function gdacsReportUrl(p) {
  let u;
  try {
    u = new URL(String(p?.url?.report || ''));
  } catch {
    return null;
  }
  if (u.protocol !== 'https:' || u.hostname !== 'www.gdacs.org' || u.username || u.password || u.port || u.hash) return null;
  if (!/^\/report\.aspx$/i.test(u.pathname)) return null;
  const q = [...u.searchParams.keys()].map((k) => k.toLowerCase()).sort();
  if (!q.every((k) => ['eventid', 'eventtype', 'episodeid'].includes(k))) return null;
  const id = u.searchParams.get('eventid') || u.searchParams.get('eventId');
  const type = u.searchParams.get('eventtype') || u.searchParams.get('eventType');
  if (id !== String(p.eventid) || type !== p.eventtype) return null;
  return isAllowedUrl(u.href) ? u.href : null;
}

// 1件を表示用の項目にする。対象外（緑の警報・古い・種類外）は null、形の異常は例外
export function normalizeGdacs(f, now = Date.now()) {
  const p = f?.properties;
  if (!p || typeof p !== 'object') malformed('properties');
  if (!LEVELS[p.alertlevel]) return null; // 緑は載せない
  const type = TYPES[p.eventtype];
  if (!type) return null;
  if (!Number.isInteger(p.eventid) || p.eventid <= 0) malformed('eventid');
  const t = Date.parse(String(p.fromdate || '').replace(/(T\d{2}:\d{2}:\d{2})$/, '$1Z'));
  if (!Number.isFinite(t) || t < Date.UTC(2000, 0, 1) || t > now + 2 * 86400000) malformed('date');
  const publishedAt = new Date(t).toISOString();
  if (!withinDays(publishedAt, GDACS_KEEP_DAYS, now)) return null;
  const isoList = [p.iso3, ...(Array.isArray(p.affectedcountries) ? p.affectedcountries.map((c) => c?.iso3) : [])].filter((c) => typeof c === 'string' && COUNTRY_IDS.has(c));
  const countries = [...new Set(isoList)].slice(0, 6);
  const url = gdacsReportUrl(p);
  if (!url) malformed('report url');
  const level = LEVELS[p.alertlevel];
  // 国名は、国の索引にある国だけを、このサイトの国名で示す（応答の国名の文字列は使わない。海上などで国が無いときは種類だけ）
  const names = (key) => countries.slice(0, 3).map((c) => COUNTRY_INDEX.get(c)[key]).join(key === 'ja' ? '・' : ', ') + (countries.length > 3 ? (key === 'ja' ? 'など' : ', etc.') : '');
  const title = {
    ja: `${type.ja}の警報（${level.ja}）${countries.length ? '：' + names('ja') : ''}`,
    en: `${type.en} alert (${level.en})${countries.length ? ': ' + names('enName') : ''}`,
  };
  return {
    id: `gdacsalerts-${createHash('sha256').update(`${p.eventtype}-${p.eventid}`).digest('hex').slice(0, 16)}`,
    layer: 'disaster',
    title,
    tags: [],
    countries,
    placeBasis: countries.length ? 'reported_country' : 'unknown',
    importance: p.alertlevel === 'Red' || withinDays(publishedAt, 7, now) ? 'major' : 'minor',
    publishedAt,
    source: { name: 'Global Disaster Alert and Coordination System, GDACS', url },
  };
}

export function inspectGdacs(doc, now = Date.now()) {
  if (!doc || doc.type !== 'FeatureCollection' || !Array.isArray(doc.features)) throw new Error('GDACS: unexpected response shape');
  const items = [];
  const seen = new Set();
  let errors = 0;
  for (const f of doc.features.slice(0, 500)) {
    try {
      const it = normalizeGdacs(f, now);
      if (it && !seen.has(it.id)) {
        seen.add(it.id);
        items.push(it);
      }
    } catch {
      errors++;
    }
  }
  items.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  return { items, raw: doc.features.length, errors };
}

export async function fetchGdacs(now = Date.now()) {
  return inspectGdacs(await fetchJson(fetchEndpoints.gdacsAlerts), now);
}
