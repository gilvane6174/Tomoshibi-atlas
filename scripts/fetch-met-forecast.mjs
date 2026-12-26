// 世界の都市の天気予報：ノルウェー気象研究所（MET Norway）の Locationforecast（CC BY 4.0）。
// 【まだ使っていない】使うかどうかは運用者が決める。使うときは、利用条件を確かめてから
// scripts/allowed-sources.json の enabledFetchers.metNorway を true にする（docs/SOURCES.md）。
//   - 名乗り（サイト名と連絡先のページ）を付ける・緯度経度は小数2桁・1都市につき6時間に1回だけ・同じホストへは2秒あける
//   - 載せるのは、これからの5日の天気の種類（昼の12時間）・最高と最低の気温（配られた時刻ごとの値のうち、いちばん高い値と低い値）だけ
import { fetchJson } from './lib/http.mjs';
import { readJson } from './lib/safety.mjs';

const SOURCES = readJson('scripts/allowed-sources.json');
const PLACES = `KOR|ソウル|Seoul|Asia/Seoul|37.57|126.98
CHN|ペキン|Beijing|Asia/Shanghai|39.90|116.41
TWN|タイペイ|Taipei|Asia/Taipei|25.03|121.56
HKG|ホンコン|Hong Kong|Asia/Hong_Kong|22.32|114.17
THA|バンコク|Bangkok|Asia/Bangkok|13.75|100.50
VNM|ハノイ|Hanoi|Asia/Ho_Chi_Minh|21.03|105.85
SGP|シンガポール|Singapore|Asia/Singapore|1.35|103.82
MYS|クアラルンプール|Kuala Lumpur|Asia/Kuala_Lumpur|3.14|101.69
IDN|ジャカルタ|Jakarta|Asia/Jakarta|-6.21|106.85
PHL|マニラ|Manila|Asia/Manila|14.60|120.98
IND|ニューデリー|New Delhi|Asia/Kolkata|28.61|77.21
LKA|コロンボ|Colombo|Asia/Colombo|6.93|79.85
NPL|カトマンズ|Kathmandu|Asia/Kathmandu|27.72|85.32
MNG|ウランバートル|Ulaanbaatar|Asia/Ulaanbaatar|47.92|106.92
ARE|アブダビ|Abu Dhabi|Asia/Dubai|24.45|54.38
TUR|アンカラ|Ankara|Europe/Istanbul|39.93|32.86
EGY|カイロ|Cairo|Africa/Cairo|30.04|31.24
KEN|ナイロビ|Nairobi|Africa/Nairobi|-1.29|36.82
MAR|カサブランカ|Casablanca|Africa/Casablanca|33.57|-7.59
ZAF|ケープタウン|Cape Town|Africa/Johannesburg|-33.92|18.42
GBR|ロンドン|London|Europe/London|51.51|-0.13
IRL|ダブリン|Dublin|Europe/Dublin|53.35|-6.26
FRA|パリ|Paris|Europe/Paris|48.86|2.35
DEU|ベルリン|Berlin|Europe/Berlin|52.52|13.40
ITA|ローマ|Rome|Europe/Rome|41.90|12.50
ESP|マドリード|Madrid|Europe/Madrid|40.42|-3.70
PRT|リスボン|Lisbon|Europe/Lisbon|38.72|-9.14
CHE|ジュネーブ|Geneva|Europe/Zurich|46.20|6.14
AUT|ウィーン|Vienna|Europe/Vienna|48.21|16.37
NLD|アムステルダム|Amsterdam|Europe/Amsterdam|52.37|4.90
BEL|ブリュッセル|Brussels|Europe/Brussels|50.85|4.35
POL|ワルシャワ|Warsaw|Europe/Warsaw|52.23|21.01
CZE|プラハ|Prague|Europe/Prague|50.08|14.44
HUN|ブダペスト|Budapest|Europe/Budapest|47.50|19.04
GRC|アテネ|Athens|Europe/Athens|37.98|23.73
NOR|オスロ|Oslo|Europe/Oslo|59.91|10.75
SWE|ストックホルム|Stockholm|Europe/Stockholm|59.33|18.07
FIN|ヘルシンキ|Helsinki|Europe/Helsinki|60.17|24.94
DNK|コペンハーゲン|Copenhagen|Europe/Copenhagen|55.68|12.57
ISL|レイキャビク|Reykjavik|Atlantic/Reykjavik|64.15|-21.94
USA|ニューヨーク|New York|America/New_York|40.71|-74.01
CAN|バンクーバー|Vancouver|America/Vancouver|49.28|-123.12
MEX|メキシコシティ|Mexico City|America/Mexico_City|19.43|-99.13
BRA|サンパウロ|São Paulo|America/Sao_Paulo|-23.55|-46.63
ARG|ブエノスアイレス|Buenos Aires|America/Argentina/Buenos_Aires|-34.60|-58.38
PER|リマ|Lima|America/Lima|-12.05|-77.04
AUS|シドニー|Sydney|Australia/Sydney|-33.87|151.21
NZL|オークランド|Auckland|Pacific/Auckland|-36.85|174.76`.split('\n').map((l) => { const [id, ja, en, tz, lat, lon] = l.split('|'); return { id, ja, en, tz, lat, lon }; });
export const MET_PLACES = PLACES;
const KEEP_MS = 18 * 3600000, DAY = /^\d{4}-\d{2}-\d{2}$/;

// 天気の記号 → 気象庁の予報と同じ言い方（画面の絵と、ひらがな・英語の言いかえを共通にするため）
export function metWord(code) {
  const c = String(code || '').replace(/_(day|night|polartwilight)$/, '');
  if (!/^[a-z]{3,40}$/.test(c)) return '';
  if (c === 'clearsky') return '晴れ';
  if (c === 'fair') return '晴れ';
  if (c === 'partlycloudy') return '晴れ時々くもり';
  if (c === 'cloudy') return 'くもり';
  if (c === 'fog') return '霧';
  const what = /sleet/.test(c) ? '雨か雪' : /snow/.test(c) ? '雪' : /rain/.test(c) ? '雨' : '';
  if (!what) return '';
  return /showers/.test(c) ? `くもり時々${what}` : what;
}
export function readMet(json, tz) {
  const list = json?.properties?.timeseries;
  if (!Array.isArray(list) || !list.length) throw new Error('MET Norway: 形が違う');
  const day = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }), hour = new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', hourCycle: 'h23' });
  const days = new Map();
  for (const e of list.slice(0, 400)) {
    const t = Date.parse(e?.time), v = e?.data?.instant?.details?.air_temperature;
    if (!Number.isFinite(t) || typeof v !== 'number' || Math.abs(v) > 70) continue;
    const d = day.format(t), h = Number(hour.format(t)), o = days.get(d) || { d, lo: v, hi: v, first: h, gap: 99, w: '' };
    o.lo = Math.min(o.lo, v); o.hi = Math.max(o.hi, v); days.set(d, o);
    const w = metWord(e.data.next_12_hours?.summary?.symbol_code || e.data.next_6_hours?.summary?.symbol_code), gap = Math.abs(h - 7);
    if (w && gap < o.gap) { o.gap = gap; o.w = w; } // 朝7時にいちばん近い時刻から12時間（昼）の天気
  }
  return [...days.values()].filter((o) => o.first <= 7 && o.w && o.gap <= 5).slice(0, 5).map((o) => ({ d: o.d, w: o.w, lo: Math.round(o.lo), hi: Math.round(o.hi) }));
}
export function cleanMet(obj, now = Date.now()) {
  const out = {};
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return out;
  for (const p of PLACES) {
    const o = obj[p.id], at = Date.parse(o?.at || '');
    if (!Array.isArray(o?.days) || !Number.isFinite(at) || at > now + 3600000 || at < now - KEEP_MS) continue;
    const days = o.days.slice(0, 5).filter((x) => DAY.test(x?.d) && /^[ぁ-んァ-ヶー一-龠]{1,12}$/.test(x.w) && [x.lo, x.hi].every((n) => Number.isInteger(n) && Math.abs(n) <= 70)).map(({ d, w, lo, hi }) => ({ d, w, lo, hi }));
    if (days.length) out[p.id] = { at: new Date(at).toISOString(), ja: p.ja, en: p.en, days };
  }
  return out;
}
export async function fetchMet({ now = Date.now(), prev = {}, get = (u) => fetchJson(u) } = {}) {
  const out = cleanMet(prev, now);
  let fails = 0;
  for (const p of PLACES) {
    try { out[p.id] = { at: new Date(now).toISOString(), days: readMet(await get(`${SOURCES.fetchEndpoints.metNorway}?lat=${p.lat}&lon=${p.lon}`), p.tz) }; } catch (e) { fails++; if (/HTTP (403|429)/.test(e.message) || fails > 3) throw e; } // 断られたら、すぐにやめる
  }
  return cleanMet(out, now);
}
