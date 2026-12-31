// WHO 疾病発生ニュース（Disease Outbreak News）を取得し、表示用の項目に変換する。
// AIは一切関与しない決まった処理。本文は転載せず、タイトル・公表日・国・原典リンクのみ扱う。

import './lib/node-guard.mjs';
import { fetchJson } from './lib/http.mjs';
import { cleanText, stripTags, isValidDate, toIsoDate, isAllowedUrl, readJson } from './lib/safety.mjs';
import { matchCountryList, GLOBAL_WORDS } from './lib/countries.mjs';
import { outbreakImportance, withinDays, RULES } from './importance-rules.mjs';

const { fetchEndpoints } = readJson('scripts/allowed-sources.json');
const DICT = readJson('scripts/disease-names-ja.json').terms.sort((a, b) => b[0].length - a[0].length);
const ITEM_BASE = 'https://www.who.int/emergencies/disease-outbreak-news/item/';
const SLUG = /^[A-Za-z0-9-]{3,120}$/;

// 「病名 – 国名」形式のタイトルを分解する（区切りは前後に空白のあるダッシュ）
// 区切りがダッシュでなくカンマの見出し（例：「…, Democratic Republic of the Congo & Uganda」）は、
// カンマの後ろが国名として読める場合だけ分ける
function splitTitle(title) {
  const m = title.match(/^(.*\S)\s+[–—-]\s+(.+)$/);
  if (m) return { disease: m[1].trim(), place: m[2].trim() };
  const isPlace = (t) => matchCountryList(t.replace(/\s*&\s*/g, ' and ')) || GLOBAL_WORDS.test(t);
  // ダッシュの前後に空白が無い見出し（例：「Nipah virus infection-India」）も、後ろが国名として読める場合だけ分ける
  const d = title.match(/^(.*\S)\s*[–—-]\s*([^–—-]+)$/);
  if (d && isPlace(d[2].trim())) return { disease: d[1].trim(), place: d[2].trim() };
  const c = title.match(/^(.*\S),\s+([^,]+)$/);
  if (c && isPlace(c[2].trim())) return { disease: c[1].trim(), place: c[2].trim() };
  return { disease: title, place: '' };
}

function diseaseJa(disease) {
  for (const [en, ja] of DICT) {
    if (disease.includes(en)) return disease === en ? ja : `${ja}（原文：${disease}）`;
  }
  return null;
}

export function normalizeDon(raw, now = Date.now()) {
  const title = cleanText(stripTags(raw.UseOverrideTitle && raw.OverrideTitle ? raw.OverrideTitle : raw.Title || ''), 300);
  const published = raw.PublicationDate || raw.PublicationDateAndTime;
  const slug = typeof raw.UrlName === 'string' ? raw.UrlName.trim() : '';
  if (!title || !isValidDate(published) || !SLUG.test(slug)) return null;
  const url = ITEM_BASE + encodeURIComponent(slug);
  if (!isAllowedUrl(url)) return null;
  const publishedAt = toIsoDate(published);
  if (!withinDays(publishedAt, RULES.outbreak.fillDays, now)) return null;

  const { disease, place } = splitTitle(title);
  let countries = [];
  let placeBasis = 'unknown';
  if (place && GLOBAL_WORDS.test(place)) placeBasis = 'global';
  else if (place) {
    const ids = matchCountryList(place.replace(/\s*&\s*/g, ' and '));
    if (ids) {
      countries = ids;
      placeBasis = 'reported_country';
    }
  }
  const ja = diseaseJa(disease);
  return {
    id: 'who-' + slug.toLowerCase(),
    layer: 'outbreak',
    // 英語表示では原文タイトルをそのまま使う（機械翻訳しない）
    title: { ja: ja ? `${ja}${place ? '｜' + place : ''}` : title, en: title, original: title },
    topic: disease.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'unknown',
    countries,
    placeBasis,
    importance: outbreakImportance(publishedAt, now),
    publishedAt,
    source: { name: 'WHO Disease Outbreak News', url },
  };
}

// 取得済みの一覧（API の応答と同じ形）を表示用の項目に変換する。スナップショット確認でも同じ処理を通す
export function processDonList(list, now = Date.now()) {
  const items = list.map((r) => normalizeDon(r, now)).filter(Boolean);
  items.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  return items;
}

// 応答の形と並びを確かめる。並べ替えの効いていない一覧（古い記事が混ざったもの）は、新しい発表がほとんど抜けるので使わない
export function checkDonList(data) {
  const list = Array.isArray(data) ? data : Array.isArray(data?.value) ? data.value : null;
  if (!list) throw new Error('WHO DON: unexpected response shape');
  if (list.length < 5) throw new Error(`WHO DON: too few items (${list.length}) — 異常とみなして使わない`);
  const times = list.map((r) => Date.parse(r?.PublicationDate)).filter(Number.isFinite);
  if (times.some((t, i) => i > 0 && t > times[i - 1])) throw new Error('WHO DON: not sorted by date — 新しい順でないため使わない');
  return list;
}

// 使う項目だけを、新しい順に100件もらう（本文は受け取らない）。取れないときは少し待って1回だけやり直し、それでも
// だめなら失敗にする（build.mjs が前回の内容で公開を続ける）。並べ替えなしの一覧での代用はしない（2026-12-31）
const QUERY = '?$orderby=PublicationDate%20desc&$top=100&$select=Title,OverrideTitle,UseOverrideTitle,PublicationDate,UrlName';
export async function fetchOutbreaks({ get = fetchJson, waitMs = 5000, now = Date.now() } = {}) {
  const url = fetchEndpoints.whoDon + QUERY;
  let list;
  try {
    list = checkDonList(await get(url));
  } catch {
    await new Promise((r) => setTimeout(r, waitMs));
    list = checkDonList(await get(url));
  }
  return processDonList(list, now);
}
