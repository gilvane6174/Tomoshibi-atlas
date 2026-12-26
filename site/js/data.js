// 表示データの読み込みと、分野（レイヤー）の定義。
// 読み込むのは同じサイト内の JSON だけ（CSP で外部通信は禁止している）。

import { dropOver } from './until.js';
import { lang, t } from './i18n.js';

// 2026-12-12：感染症を「警鐘」へ移し、「灯」に4分野（予防と医療の備え・新しい支援の制度・国際デーと啓発・助け合いとボランティア）を追加
export const LAYERS = [
  { id: 'research', group: 'light', color: '#f2c27a' },
  // こころと福祉：以前の「こころ」と「福祉」を一つにした分野（項目の sub に元の分類が入る）
  { id: 'care', group: 'light', color: '#b3a6ec' },
  { id: 'prevent', group: 'light', color: '#6cc9b8' },
  { id: 'programs', group: 'light', color: '#8fd18a' },
  { id: 'observances', group: 'light', color: '#9cc8f0' },
  { id: 'volunteer', group: 'light', color: '#f5a98a' },
  { id: 'outbreak', group: 'caution', color: '#e5604f' },
  { id: 'security', group: 'caution', color: '#ee8593' },
  // 防犯：詐欺・闇バイトなど犯罪の注意喚起（手動掲載＋公的機関の新着の見出し）
  { id: 'crime', group: 'caution', color: '#e58fcf' },
  // 防災：災害の被害状況（手動掲載＋公的機関の新着の見出し）
  { id: 'disaster', group: 'caution', color: '#86b6ea' },
  // 地震：米国地質調査所（USGS）の大きな地震（自動取得だけ。ほかの分野を押し流さないよう専用の分野）
  { id: 'quake', group: 'caution', color: '#c9a77c' },
  { id: 'animals', group: 'calm', color: '#f4c6dc' },
];
export const layerById = (id) => LAYERS.find((l) => l.id === id);
// 以前の分野名で共有されたURL（?layer=mental など）は、統合後の分野で開く
export const LAYER_ALIAS = { mental: 'care', welfare: 'care', safety: 'crime' };
// 緊急時の情報源ではないことの案内を出す分野
export const SAFETY_LAYERS = new Set(['crime', 'disaster', 'quake']);
export const resolveLayer = (id) => LAYER_ALIAS[id] || id;
// 分野の中の、相談先リンク集の種類（こころと福祉は、福祉とこころの両方のリンク集を出す）
export const DIR_LAYERS = { care: ['welfare', 'mental'], outbreak: ['outbreak'], research: ['research'], security: ['security'] };

// 応答が返ってこないまま待ち続けないよう、待つ時間に上限を設ける（上限を過ぎたら失敗として扱い、エラーの案内へ進む）
const LOAD_TIMEOUT_MS = 25000;
async function getJson(path, opt = {}) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), LOAD_TIMEOUT_MS);
  try {
    const res = await fetch(path, { cache: 'no-cache', signal: ctl.signal, ...opt });
    if (!res.ok) throw new Error(`load failed: ${path}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

export async function loadAll() {
  const [meta, countries, shapes, ...layerDocs] = await Promise.all([
    getJson('data/meta.json'),
    getJson('data/geo/country-index.json'),
    getJson('data/geo/countries-110m.json'),
    // 今日の動物たちは補助的な分野。読めなくても、ほかの分野は表示する
    // 分野のデータは1つ読めなくても、ほかの分野と地球儀は表示する（読めなかった分野は、その分野を開いたときに案内する）
    ...LAYERS.map((l) => getJson(`data/layers/${l.id}.json`).then((d) => dropOver(d)).catch(() => ({ layer: l.id, status: 'loadFailed', kind: l.id === 'animals' ? 'daily' : 'auto', items: [] }))),
  ]);
  const layers = {};
  LAYERS.forEach((l, i) => (layers[l.id] = layerDocs[i]));
  const countryMap = new Map(countries.map((c) => [c.id, c]));
  // 公式リンク集は待たずに地球儀を出し、読めたら後から使う（国の欄を開いたときに参照する）
  const data = { meta, countries, countryMap, shapes, layers, directory: null };
  // 公式リンク集は補助情報で大きいため、地球儀に要るデータを読み終えてから読み始める（2026-12-11。回線が遅いときにトップの表示を先にする）。
  // 読めなくても地球儀は表示し、読めたら開いている国の欄を描き直す（main.js）
  data.directoryReady = getJson('data/directory.json', { priority: 'low' })
    .catch(() => null)
    .then((d) => (data.directory = d));
  return data;
}

export const countryName = (c) => (c ? (lang === 'en' ? c.enName || c.en[0] : c.ja) : '');

// 外部リンクは https のみ許可（ビルド時にも許可リスト検査済み。ここは二重の安全策）
export function safeHttpsUrl(url) {
  try {
    const u = new URL(url);
    return u.protocol === 'https:' && !u.username && !u.password ? u.href : null;
  } catch {
    return null;
  }
}

const locale = () => (lang === 'en' ? 'en-US' : 'ja-JP');
export const formatDate = (iso) =>
  iso ? new Intl.DateTimeFormat(locale(), { timeZone: 'Asia/Tokyo', year: 'numeric', month: 'short', day: 'numeric' }).format(new Date(iso)) : '—';
export const formatDateTime = (iso) =>
  iso
    ? new Intl.DateTimeFormat(locale(), { timeZone: 'Asia/Tokyo', year: 'numeric', month: 'short', day: 'numeric', hour: lang === 'en' ? 'numeric' : '2-digit', minute: '2-digit' }).format(new Date(iso)) +
      (lang === 'en' ? ' (JST)' : '（日本時間）')
    : '—';

// 公表からの経過日数（日本時間の日付で数える）
export function ageDays(iso) {
  const day = (d) => Math.floor((new Date(d).getTime() + 9 * 3600000) / 86400000);
  return Math.max(0, day(Date.now()) - day(iso));
}
export const ageLabel = (iso) => {
  const n = ageDays(iso);
  return n < 1 ? t('age.today') : t('age.days', { n });
};
