// 「今日の世界」の天気：米国 国立気象局（NWS）の航空気象センター（aviationweather.gov）が公開している、空港の気象観測（METAR）だけを取り込む。
// 決めた空港の分を2回の通信（主な都市・そのほかの国）でまとめて取り、気温・気圧・天気のおおまかな種類・観測時刻だけを使う（本文・予報・飛行の判断に関わる値は使わない）。
// NWS の情報は、特に断りがない限りパブリックドメイン（https://www.weather.gov/disclaimer）。NWS の作成物に見せないよう、このサイトがまとめたものと書く。
import { fetchJson } from './lib/http.mjs';
import { readJson } from './lib/safety.mjs';

const { fetchEndpoints } = readJson('scripts/allowed-sources.json');
const idsOf = (key) => new URL(fetchEndpoints[key]).searchParams.get('ids').split(',');
export const STATIONS = [...idsOf('metar'), ...idsOf('metarMore')];
export const METAR_KEEP_HOURS = 6; // これより古い観測は出さない（古い天気を「今の天気」に見せない）
const MIN_STATIONS = 8; // これより少ないときは、応答の異常とみなす

// 観測の電文（METAR）の語から、天気のおおまかな種類を1つ決める。強いもの・見通しに関わるものを先に見る
const WX = [
  [/^[-+]?(?:VC)?TS(?:RA|DZ|SN|GR|GS|PL|UP)*$/, 'thunder'],
  [/^[-+]?(?:VC|SH|FZ|BL|DR)?(?:SN|SG|PL|RASN|SNRA)/, 'snow'],
  [/^\+(?:SH)?(?:RA|DZ)/, 'heavyRain'],
  [/^-(?:SH|FZ)?(?:RA|DZ)/, 'lightRain'],
  [/^(?:SH|FZ)?(?:RA|DZ)/, 'rain'],
  [/^(?:VC)?(?:MI|BC|PR|FZ)?FG$/, 'fog'],
  [/^(?:BR|HZ|FU|DU|SA|VA|BLDU|BLSA)$/, 'haze'],
];
export function weatherKind(raw) {
  // 予報の部分（TEMPO・BECMG）と注記（RMK）は、いまの天気ではないので読まない
  const words = String(raw).split(/\s(?:RMK|TEMPO|BECMG|NOSIG)\b/)[0].split(/\s+/).slice(3);
  for (const [re, kind] of WX) if (words.some((w) => re.test(w))) return kind;
  const cover = words.map((w) => /^(FEW|SCT|BKN|OVC|VV)(?:\d{3}|\/\/\/)/.exec(w)?.[1]).filter(Boolean);
  if (cover.some((c) => c === 'OVC' || c === 'VV')) return 'cloudy';
  if (cover.includes('BKN')) return 'mostlyCloudy';
  if (cover.includes('SCT')) return 'partlyCloudy';
  return 'clear';
}
const KINDS = new Set(['thunder', 'snow', 'heavyRain', 'lightRain', 'rain', 'fog', 'haze', 'cloudy', 'mostlyCloudy', 'partlyCloudy', 'clear']);

const okValues = (s, now) =>
  s && typeof s === 'object' && Number.isFinite(s.temp) && s.temp > -90 && s.temp < 65 && Number.isFinite(s.hpa) && s.hpa > 850 && s.hpa < 1100 && KINDS.has(s.wx) && Number.isFinite(s.at) && s.at <= now + 3600000 && s.at >= now - METAR_KEEP_HOURS * 3600000;

// 公開中のデータから読んだ前回の値も、同じ決まりで調べ直す
export function cleanWeather(doc, now = Date.now()) {
  if (!doc || typeof doc !== 'object' || !doc.stations || typeof doc.stations !== 'object') return null;
  const stations = {};
  for (const id of STATIONS) {
    const s = doc.stations[id];
    const v = s && { temp: s.temp, hpa: s.hpa, wx: s.wx, at: s.at };
    if (okValues(v, now)) stations[id] = v;
  }
  if (!Object.keys(stations).length) return null;
  return { observedTo: new Date(Math.max(...Object.values(stations).map((s) => s.at))).toISOString(), stations };
}

export function inspectMetar(list, now = Date.now(), min = MIN_STATIONS) {
  if (!Array.isArray(list)) throw new Error('METAR: unexpected response shape');
  const stations = {};
  for (const o of list.slice(0, 200)) {
    if (!STATIONS.includes(o?.icaoId) || typeof o.rawOb !== 'string') continue;
    const v = { temp: Math.round(o.temp), hpa: Math.round(o.altim), wx: weatherKind(o.rawOb), at: o.obsTime * 1000 };
    if (typeof o.temp === 'number' && typeof o.altim === 'number' && okValues(v, now) && !(stations[o.icaoId]?.at >= v.at)) stations[o.icaoId] = v;
  }
  if (Object.keys(stations).length < min) throw new Error(`METAR: too few stations (${Object.keys(stations).length})`);
  return cleanWeather({ stations }, now);
}

// main：主な都市（取れなければ例外）、more：そのほかの国（取れなくても、前回の6時間以内の観測と主な都市の分で続ける）。
// 2回の通信の成否を別々に返し、続けて失敗したほうだけ間隔を空けられるようにする
export async function fetchMetar(now = Date.now(), { wantMore = true, prev = null } = {}) {
  const main = inspectMetar(await fetchJson(fetchEndpoints.metar), now);
  let more = null, moreError = null;
  if (wantMore) {
    try {
      more = inspectMetar(await fetchJson(fetchEndpoints.metarMore), now, 1);
    } catch (e) {
      moreError = e.message;
    }
  }
  return { weather: cleanWeather({ stations: { ...prev?.stations, ...more?.stations, ...main.stations } }, now) || main, moreError };
}
