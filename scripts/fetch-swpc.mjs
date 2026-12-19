// 宇宙へ画面：米国 NOAA 宇宙天気予報センター（SWPC）が公開している「宇宙天気の尺度」（NOAA Space Weather Scales）の
// いまの値（電波障害 R・太陽放射線 S・地磁気嵐 G。どれも0〜5の6段階）だけを取り込む。
// SWPC のデータは米国政府の公開情報で、自由に使える（出典の記載を求め、内容を変えて公式の情報として示すことと、
// NOAA の承認・関係を示唆することを禁じている）。数字は変えずにそのまま示し、出典と取得時刻を添える。
import { fetchJson } from './lib/http.mjs';
import { readJson, isAllowedUrl } from './lib/safety.mjs';

const { fetchEndpoints } = readJson('scripts/allowed-sources.json');
export const SWPC_PAGE = 'https://www.spaceweather.gov/noaa-scales-explanation';

const level = (v) => {
  if (typeof v === 'number') return Number.isInteger(v) && v >= 0 && v <= 5 ? v : null;
  return typeof v === 'string' && /^[0-5]$/.test(v.trim()) ? Number(v.trim()) : null;
};

// 応答の "0"（いまの値）だけを読む。形が違えば例外
export function inspectSwpc(doc, now = Date.now()) {
  const cur = doc?.['0'];
  if (!cur || typeof cur !== 'object') throw new Error('SWPC: unexpected response shape');
  const date = /^\d{4}-\d{2}-\d{2}$/.test(cur.DateStamp) ? cur.DateStamp : null;
  const time = /^\d{2}:\d{2}:\d{2}$/.test(cur.TimeStamp) ? cur.TimeStamp : null;
  if (!date || !time) throw new Error('SWPC: bad time stamp');
  const t = Date.parse(`${date}T${time}Z`);
  if (!Number.isFinite(t) || t > now + 86400000 || t < now - 10 * 86400000) throw new Error('SWPC: time out of range');
  const r = level(cur.R?.Scale);
  const s = level(cur.S?.Scale);
  const g = level(cur.G?.Scale);
  if (r === null || s === null || g === null) throw new Error('SWPC: bad scale value');
  if (!isAllowedUrl(SWPC_PAGE)) throw new Error('SWPC: page not allowed');
  return { observedAt: new Date(t).toISOString(), r, s, g, url: SWPC_PAGE };
}

// 公開中のデータから読んだ前回の値を、同じ決まりで調べ直す（形の正しくないものは使わない）
export function cleanSpaceWeather(v) {
  if (!v || typeof v !== 'object') return null;
  if (typeof v.observedAt !== 'string' || !Number.isFinite(Date.parse(v.observedAt))) return null;
  const r = level(v.r);
  const s = level(v.s);
  const g = level(v.g);
  if (r === null || s === null || g === null || v.url !== SWPC_PAGE) return null;
  return { observedAt: new Date(Date.parse(v.observedAt)).toISOString(), r, s, g, url: SWPC_PAGE };
}

export async function fetchSwpc(now = Date.now()) {
  return inspectSwpc(await fetchJson(fetchEndpoints.swpcScales), now);
}
