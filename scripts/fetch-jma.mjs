// 防災：気象庁の防災情報XML（PULL型 Atom の長期フィード）から、命を守る行動が必要な発表だけを見出しとして取り込む。
//   ・気象の特別警報 ・大津波警報／津波警報 ・噴火警報（居住地域）＝噴火警戒レベル4・5
// 気象庁の防災情報XMLは「政府標準利用規約」に沿って利用でき、出典の記載を求めている
// （https://xml.kishou.go.jp/ と https://www.jma.go.jp/jma/kishou/info/coment.html）。
// 使うのは長期フィード（extra_l.xml・eqvol_l.xml。毎時更新・数日分の全入電）。1時間に1回の取得でも取りこぼさないため
// （高頻度フィードは直近10分ほどしか載らない）。このファイルでは個別の電文XMLは取りに行かない
// （地震の最大震度だけは個別の電文にしか無いため、scripts/fetch-jma-quake.mjs が決まった形の電文だけを取りに行く）。
// 2026-05-29 からの新しい防災気象情報（レベル付きの名称・気象警報・注意報（Ｒ０６）の電文）にも、従来の電文名にも対応する。
// 地域（府県・火山）ごとに「いちばん新しい発表」だけを見て、それが特別警報などのときだけ載せる。
// 解除・切り替え・引き下げの発表が後から来ていれば載せない（解除済みの警報を、いま出ているように見せない）。
// 表示は「発表時の記録」であることと発表日時を明記し、見出しは気象庁の言葉のまま。本文や地域の細かな内容は載せない。
// このサイトは緊急時の情報源ではない。避難などの判断は、気象庁・自治体の発表とテレビ・ラジオで確かめる（画面に明記）。
import { createHash } from 'node:crypto';
import { fetchBytes } from './lib/http.mjs';
import { readJson, cleanText, stripTags, isAllowedUrl } from './lib/safety.mjs';
import { parseFeedDate } from './lib/feed.mjs';
import { decodeFeed } from './fetch-feeds.mjs';
import { withinDays } from './importance-rules.mjs';

const { fetchEndpoints } = readJson('scripts/allowed-sources.json');
export const JMA_KEEP_DAYS = 3; // 古い警報が「今の警報」に見えないよう、短く保つ
export const JMA_MAX_SHOWN = 10;
const MAX_ENTRIES = 20000;

// 地震火山の長期フィードは、防災（このファイル）と地震（fetch-jma-quake.mjs）の両方で使う。1回の組み立てで1回だけ取りに行く
let eqvolOnce = null;
export const readEqvolOnce = () => (eqvolOnce ||= fetchBytes(fetchEndpoints.jmaEqvol));

// 種類ごとの決まり。title：電文の種類名（Atom の title）。need：本文の見出しに必要な語。skip：解除・引下げなど
export const JMA_KINDS = [
  {
    kind: 'weatherEmergency',
    feed: 'jmaExtra',
    // 「気象特別警報報知」は発表を知らせるだけで解除の知らせが来ないため使わない。府県ごとの全体の状態を表す電文だけを見る
    title: /^気象特別警報・警報・注意報$|^気象警報・注意報（[ＲR][０0][６6]）/,
    need: /特別警報/, // 見出し（【】の中）で判定する。本文の「特別警報に切り替える可能性」などは数えない
    skip: /解除|切り替え|切替/,
    // 見出しから地域（府県名など）を取り出す。例：「佐賀県気象特別警報・警報・注意報」→「佐賀県」
    area: (head) => head.replace(/(気象|大雨|土砂|暴風雪|暴風|大雪|波浪|高潮|洪水|レベル).*$/, ''),
    page: 'https://www.jma.go.jp/bosai/warning/',
    en: 'Japan Meteorological Agency: emergency warning',
  },
  {
    kind: 'tsunamiWarning',
    feed: 'jmaEqvol',
    title: /^津波警報・注意報・予報a?$/,
    need: /大津波警報|津波警報/,
    skip: /解除|切り替え|切替/,
    area: () => '全国',
    page: 'https://www.jma.go.jp/bosai/map.html',
    en: 'Japan Meteorological Agency: tsunami warning',
  },
  {
    kind: 'volcanoWarning',
    feed: 'jmaEqvol',
    title: /^噴火警報・予報$/,
    need: /噴火警報（居住地域）|噴火警戒レベル[45４５]/,
    skip: /解除|引下げ|引き下げ/,
    area: (head) => (/^火山名\s*(\S+)/.exec(head)?.[1] || head),
    page: 'https://www.jma.go.jp/bosai/volcano/',
    en: 'Japan Meteorological Agency: volcanic warning for residential areas',
  },
];

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
const decode = (s) => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
  if (e[0] === '#') {
    const n = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
    return Number.isFinite(n) && n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : '';
  }
  return ENT[e.toLowerCase()] ?? m;
});
const tag = (b, name) => decode(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, 'i').exec(b)?.[1] || '').trim();

// Atom の entry から、種類名・見出し本文・更新日時・発表した気象台だけを取り出す。
// 全体の形を先に調べる：DOCTYPE・ENTITY は拒否、<feed> で始まり </feed> で閉じていること（途中で切れた応答を使わない）
export function readJmaAtom(xml) {
  if (typeof xml !== 'string') throw new Error('JMA feed: not text');
  if (/<!DOCTYPE|<!ENTITY/i.test(xml)) throw new Error('JMA feed: DOCTYPE/ENTITY is not allowed');
  if (!/<feed[\s>]/i.test(xml) || !/<\/feed>\s*$/i.test(xml)) throw new Error('JMA feed: malformed');
  const out = [];
  for (const m of xml.matchAll(/<entry(?:\s[^>]*)?>([\s\S]*?)<\/entry>/gi)) {
    if (out.length >= MAX_ENTRIES) break;
    const b = m[1];
    const title = tag(b, 'title');
    if (!JMA_KINDS.some((k) => k.title.test(title))) continue; // 対象外の電文は読み飛ばす（数が多いため）
    out.push({
      title,
      content: cleanText(stripTags(tag(b, 'content')), 400),
      office: cleanText(stripTags(tag(/<author[\s>][\s\S]*?<\/author>/i.exec(b)?.[0] || '', 'name')), 40),
      date: parseFeedDate(tag(b, 'updated')),
    });
  }
  return out;
}

const headOf = (raw) => cleanText(/【([^【】]{1,60})】/.exec(raw.content || '')?.[1] || raw.title, 60);

export function normalizeJma(feedKey, raw, now = Date.now()) {
  const kind = JMA_KINDS.find((k) => k.feed === feedKey && k.title.test(raw.title));
  if (!kind) return null;
  const head = headOf(raw);
  if (!kind.need.test(head) || kind.skip.test(raw.content || '')) return null;
  const t = raw.date;
  if (!Number.isFinite(t) || t < Date.UTC(2000, 0, 1) || t > now + 2 * 86400000) throw new Error('JMA item malformed: date');
  const publishedAt = new Date(t).toISOString();
  if (!withinDays(publishedAt, JMA_KEEP_DAYS, now)) return null;
  if (!isAllowedUrl(kind.page)) throw new Error('JMA page not allowed');
  const shown = head.replace(/^火山名\s*/, '');
  const office = raw.office && raw.office !== '気象庁' ? '・' + raw.office : '';
  return {
    id: `jmawarnings-${createHash('sha256').update(`${kind.kind}|${head}|${publishedAt}`).digest('hex').slice(0, 16)}`,
    topic: `jmawarnings-${createHash('sha256').update(`${kind.kind}|${kind.area(head)}`).digest('hex').slice(0, 12)}`,
    layer: 'disaster',
    title: {
      ja: `${shown}（気象庁${office}の発表時の記録。今の状況は気象庁で確認）`,
      en: `${kind.en}: ${shown} (record at the time of issue in Japanese; check the JMA website for the current status)`,
    },
    tags: [],
    countries: ['JPN'],
    placeBasis: 'publisher_country',
    importance: 'major',
    publishedAt,
    source: { name: '気象庁（防災情報XML）', url: kind.page },
  };
}

// 電文の種類・地域ごとに、いちばん新しい発表だけを見る（後から解除・切り替えが来ていれば、前の特別警報などは載せない）
export function inspectJma(feedKey, xml, now = Date.now()) {
  const list = readJmaAtom(xml);
  const latest = new Map(); // kind|area -> raw
  let errors = 0;
  for (const raw of list) {
    const kind = JMA_KINDS.find((k) => k.feed === feedKey && k.title.test(raw.title));
    if (!kind) continue;
    if (!Number.isFinite(raw.date)) {
      errors++;
      continue;
    }
    // 電文の種類（title）ごと・地域ごとに分ける（大雨の電文の後に波浪の電文が来ても、大雨の状態を上書きしない）
    const key = `${kind.kind}|${raw.title}|${kind.area(headOf(raw))}`;
    const cur = latest.get(key);
    if (!cur || raw.date > cur.date) latest.set(key, raw);
  }
  const items = [];
  for (const raw of latest.values()) {
    try {
      const it = normalizeJma(feedKey, raw, now);
      if (it) items.push(it);
    } catch {
      errors++;
    }
  }
  items.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  return { items, raw: list.length, errors };
}

// 2つのフィード（気象・地震火山）を順に取得する。片方が失敗したら全体を失敗にする（前回の表示を引き継ぐため）
export async function fetchJma(now = Date.now()) {
  const items = [];
  let raw = 0;
  let errors = 0;
  for (const key of ['jmaExtra', 'jmaEqvol']) {
    const r = inspectJma(key, decodeFeed(await (key === 'jmaEqvol' ? readEqvolOnce() : fetchBytes(fetchEndpoints[key]))), now);
    items.push(...r.items);
    raw += r.raw;
    errors += r.errors;
  }
  // 同じ見出しの続報は新しい1件だけ
  const byTopic = new Map();
  for (const it of items.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))) if (!byTopic.has(it.topic)) byTopic.set(it.topic, it);
  return { items: [...byTopic.values()].slice(0, JMA_MAX_SHOWN), raw, errors };
}
