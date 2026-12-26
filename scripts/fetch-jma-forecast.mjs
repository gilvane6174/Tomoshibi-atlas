// 天気予報（日本）：気象庁の防災情報XMLの「府県天気予報（Ｒ１）」（VPFD51）と「府県週間天気予報」（VPFW50）を、気象庁の言葉のまま伝える。
// 独自の予報はしない（気象業務法の予報業務に当たらないよう、気象庁が発表した値と言葉だけを、発表の時刻と一緒に載せる）。
//   - 定時の長期フィード（regular_l.xml）から、府県予報区ごとに新しい電文の URL を選ぶ。1つの電文から、中の全部の区域（一次細分区域。例：神奈川県の東部・西部）を読む
//   - 1回の組み立てで取りに行く電文は上限まで。まだ読んでいない・古いものから順に取り、残りは前回公開した分を使う
//   - 気温の予報が無い所は空のまま出す（推計で埋めない）。1日半より古い予報は出さない
import { fetchBytes } from './lib/http.mjs';
import { decodeFeed } from './fetch-feeds.mjs';
import { readJson } from './lib/safety.mjs';
import { eachBody, firstBody, firstTag } from './lib/xml-read.mjs';
import { AREAS } from '../site/js/jma-areas.js';

const SOURCES = readJson('scripts/allowed-sources.json');

export const JMA_FORECAST_MAX_DETAIL = 60; // 17時の発表は一度に100件ほど出るので、2回の組み立てに分けて読む
const MAX_BYTES = 600000, KEEP_MS = 36 * 3600000;
const CODES = new Map(AREAS.map((a) => [a.code, a])), SPOTS = new Map(AREAS.map((a) => [a.amedas, a.code]));
const CODE = /^\d{6}$/, OFFICE = new Set(AREAS.map((a) => a.office.slice(0, 3)));
const PATTERN = new RegExp(SOURCES.fetchPatterns?.jmaForecastDetail || '(?!)');
export const isForecastUrl = (u) => typeof u === 'string' && PATTERN.test(u);

const decode = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&amp;/g, '&');
const block = (b, name) => firstBody(b, name, { flags: '' }) || '';
const blocks = (b, name) => [...eachBody(b, name, { flags: '' })];
const attrOf = (s, a) => new RegExp(`\\b${a}="([^"]*)"`).exec(s)?.[1] || '';
const guard = (xml, what) => {
  if (typeof xml !== 'string' || /<!DOCTYPE|<!ENTITY/i.test(xml)) throw new Error(`${what}: 形が違う`);
};

// フィードから、府県予報区と種類ごとに、いちばん新しい電文を選ぶ
export function readForecastEntries(xml, now = Date.now()) {
  guard(xml, 'JMA regular feed');
  if (!/<feed[\s>]/i.test(xml) || !/<\/feed>\s*$/i.test(xml)) throw new Error('JMA regular feed: 途中で切れている');
  const best = new Map();
  for (const { body } of eachBody(xml, 'entry')) {
    const href = /\bhref="([^"]+)"/i, url = decode(href.exec(firstTag(body, 'link', (t) => href.test(t)))?.[1] || '');
    if (!isForecastUrl(url)) continue;
    const [, kind, area] = /_(VPFD51|VPFW50)_(\d{6})\.xml$/.exec(url), at = Date.parse(block(body, 'updated'));
    if (!OFFICE.has(area.slice(0, 3)) || !Number.isFinite(at) || at > now + 3600000 || at < now - KEEP_MS) continue;
    const key = `${area}/${kind === 'VPFW50' ? 'week' : 'day'}`, cur = best.get(key);
    if (!cur || at > cur.at) best.set(key, { key, url, at });
  }
  return best;
}

// 時刻の番号 → 日付（日本時間の年-月-日）
const timesOf = (series) => new Map(blocks(block(series, 'TimeDefines'), 'TimeDefine').map((t) => [attrOf(t.attrs, 'timeId'), { day: block(t.body, 'DateTime').slice(0, 10), name: block(t.body, 'Name') }]));
// 値の要素（<jmx_eb:Weather refID="1">…）。中が空の要素（値なし）は数えない
const values = (part, el) => [...part.matchAll(new RegExp(`<jmx_eb:${el}(\\s[^>]*[^/])?>([^<]*)</jmx_eb:${el}>`, 'g'))].map((m) => ({ ref: attrOf(m[1] || '', 'refID'), type: attrOf(m[1] || '', 'type'), v: decode(m[2]).trim() })).filter((x) => x.v);
const DAY = /^\d{4}-\d{2}-\d{2}$/, WEATHER = /^[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}ー、・]{1,30}$/u;
const num = (v, lo, hi) => { const n = Number(v); return v !== '' && Number.isInteger(n) && n >= lo && n <= hi ? n : null; };

// 1つの電文を読む → { at: 発表時刻, areas: { 区域の番号: { spot, days: [{ d, w, pop, lo, hi, r }] } } }
// 日ごとの予報は、区域と地点（アメダスの番号）を対応表（site/js/jma-areas.js）で結ぶ。週間の予報は、区域と地点が同じ順に並んでいるので、順番で結ぶ
export function readForecast(xml) {
  guard(xml, 'JMA forecast');
  if (xml.length > MAX_BYTES || !/<Report[\s>]/.test(xml) || !/<\/Report>\s*$/.test(xml)) throw new Error('JMA forecast: 形が違う');
  const control = block(xml, 'Control'), head = block(xml, 'Head');
  if (block(control, 'Status') !== '通常' || block(head, 'InfoType') === '取消') return null;
  const at = Date.parse(block(head, 'ReportDateTime'));
  if (!Number.isFinite(at)) throw new Error('JMA forecast: 発表時刻');
  const areas = new Map(), spots = new Map(), order = [];
  const get = (m, k, d) => { if (!m.has(k)) m.set(k, { name: '', days: new Map() }); const o = m.get(k); if (d && !o.days.has(d)) o.days.set(d, { d }); return d ? o.days.get(d) : o; };
  for (const info of blocks(xml, 'MeteorologicalInfos')) {
    const kind = attrOf(info.attrs, 'type');
    if (kind !== '区域予報' && kind !== '地点予報') continue;
    for (const ts of blocks(info.body, 'TimeSeriesInfo')) {
      const times = timesOf(ts.body), dayOf = (ref) => { const t = times.get(ref); return t && DAY.test(t.day) ? t.day : null; };
      for (const { body } of blocks(ts.body, 'Item').slice(0, 20)) {
        const place = block(body, kind === '区域予報' ? 'Area' : 'Station') || block(body, 'Area'), code = block(place, 'Code').trim(), name = block(place, 'Name').trim();
        if (!/^\d{5,6}$/.test(code)) continue;
        if (kind === '区域予報') {
          for (const x of blocks(body, 'WeatherPart').flatMap((p) => values(p.body, 'Weather'))) { const d = dayOf(x.ref); if (d && WEATHER.test(x.v) && (x.type === '基本天気' || (x.type === '天気' && /^(今|明)/.test(times.get(x.ref).name)))) { // 3時間ごとの天気（時刻に名前が無い）は使わない
             get(areas, code, d).w = x.v; if (!order.includes(code)) order.push(code); } }
          for (const x of values(body, 'ProbabilityOfPrecipitation')) { const d = dayOf(x.ref), n = num(x.v, 0, 100); if (d && n !== null) { const y = get(areas, code, d); y.pop = Math.max(n, y.pop ?? 0); } } // 6時間ごとの値は、その日のいちばん高い値にする
          for (const x of values(body, 'ReliabilityClass')) { const d = dayOf(x.ref); if (d && /^[ABC]$/.test(x.v)) get(areas, code, d).r = x.v; }
        } else {
          for (const x of values(body, 'Temperature')) {
            const d = dayOf(x.ref), n = num(x.v, -60, 60), k = /^(朝の)?最低気温$/.test(x.type) ? 'lo' : /^(日中の)?最高気温$/.test(x.type) ? 'hi' : ''; if (!d || n === null || !k) continue;
            const y = get(spots, code, d), main = x.type.length > 4; // 「日中の最高」「朝の最低」があれば、そちらを使う（気象庁の画面と同じ）
            if (main || y[k] == null) y[k] = n;
            get(spots, code).name = name;
          }
        }
      }
    }
  }
  const points = [...spots], out = {};
  order.forEach((code, i) => {
    const mine = points.find(([c]) => SPOTS.get(c) === code) || (CODES.has(code) && points.length !== order.length ? null : points.length === order.length ? points[i] : points[0]);
    const days = [...areas.get(code).days.values()].filter((x) => x.w).map((x) => { const t = mine?.[1].days.get(x.d); return { ...x, ...(t?.lo != null && { lo: t.lo }), ...(t?.hi != null && { hi: t.hi }) }; }).sort((a, b) => (a.d < b.d ? -1 : 1)).slice(0, 8);
    if (days.length) out[code] = { spot: (mine?.[1].name || '').slice(0, 20), days };
  });
  if (!Object.keys(out).length) throw new Error('JMA forecast: 天気が読めない');
  return { at: new Date(at).toISOString(), areas: out };
}

// 公開中のデータから読んだ予報を、形の正しいもの・古くないものだけにする（読んだ値をそのまま信じない）。
// 形：{ day: { 区域の番号: { at, by, spot, days } }, week: { 同じ } }（by は電文の府県予報区の番号）
export function cleanForecast(obj, now = Date.now()) {
  const out = { day: {}, week: {} };
  const name = (s) => (typeof s === 'string' && /^[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}ー・]{1,20}$/u.test(s) ? s : '');
  for (const kind of ['day', 'week']) {
    const all = obj?.[kind];
    if (!all || typeof all !== 'object' || Array.isArray(all)) continue;
    for (const [code, o] of Object.entries(all).slice(0, 400)) {
      const at = Date.parse(o?.at || '');
      if (!CODE.test(code) || !OFFICE.has(code.slice(0, 3)) || !CODE.test(o?.by) || !Array.isArray(o.days) || !Number.isFinite(at) || at > now + 3600000 || at < now - KEEP_MS) continue;
      if (kind === 'day' && !CODES.has(code)) continue;
      const days = o.days.slice(0, 8).filter((x) => DAY.test(x?.d) && typeof x.w === 'string' && WEATHER.test(x.w)).map((x) => {
        const y = { d: x.d, w: x.w };
        if (Number.isInteger(x.pop) && x.pop >= 0 && x.pop <= 100) y.pop = x.pop;
        for (const k of ['lo', 'hi']) if (Number.isInteger(x[k]) && Math.abs(x[k]) <= 60) y[k] = x[k];
        if (/^[ABC]$/.test(x.r)) y.r = x.r;
        return y;
      });
      if (days.length) out[kind][code] = { at: new Date(at).toISOString(), by: o.by, spot: name(o.spot), days };
    }
  }
  return out;
}

export async function fetchForecast({ now = Date.now(), prev = {}, max = JMA_FORECAST_MAX_DETAIL, get = async (u) => decodeFeed(await fetchBytes(u)) } = {}) {
  const best = readForecastEntries(await get(SOURCES.fetchEndpoints.jmaRegular), now), out = cleanForecast(prev, now);
  // 前に読んだものより新しい電文だけを取りに行く。まだ無い所を先に、次に古いものから
  const have = (e) => { const [by, k] = e.key.split('/'); return Math.max(0, ...Object.values(out[k]).filter((o) => o.by === by).map((o) => Date.parse(o.at))); };
  const todo = [...best.values()].map((e) => ({ ...e, had: have(e) })).filter((e) => !e.had || e.at > e.had + 3 * 3600000).sort((a, b) => a.had - b.had || (a.key < b.key ? -1 : 1));
  let errors = 0, lost = 0, got = 0;
  for (const e of todo.slice(0, max)) {
    const [by, k] = e.key.split('/');
    let text;
    try { text = await get(e.url); } catch (err) { errors++; if (++lost >= 3) { if (!got) throw err; break; } continue; } // 3件取れないときは、相手の不調とみてやめる。それまでに読めた分は使う
    try { const r = readForecast(text); if (r) for (const [code, o] of Object.entries(r.areas)) out[k][code] = { at: r.at, by, ...o }; if (r) got++; } catch { errors++; } // 形の違う1件は飛ばす
  }
  return { forecast: cleanForecast(out, now), read: Math.min(todo.length, max), left: Math.max(0, todo.length - max), errors };
}
