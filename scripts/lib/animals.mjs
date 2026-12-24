// 「今日の動物たち」：豆知識の一覧から、その日の分を日付だけで決めて選ぶ（同じ日なら何度組み立てても同じ結果）。
// 毎時の公開でも、日本時間の日付が同じなら同じ動物が出る。外部への通信はしない。
import { createHash } from 'node:crypto';
import { dailyOrder, pickOfDay } from './daily-order.mjs';

export const DAILY_COUNT = 20; // 各分野の表示件数（20〜30件）の下限にそろえる

const score = (date, id) => createHash('sha256').update(`${date}|${id}`).digest('hex');

// 先頭の1件（「今日の世界」に出す今日の動物）の順番。全部の話が一巡するまで、同じ話は出ない。
// 新しい話は一覧（animals.json）の末尾に足す。途中に足すと順番がずれて、同じ話が近い日に出ることがある
export const leadOrder = (facts) => dailyOrder(facts, { salt: 'animal', nameOf: (f) => f.animal.ja, block: 270 });

// 日付（YYYY-MM-DD、日本時間）から、国が重ならないように最大 DAILY_COUNT 件を選ぶ。1件目は上の順番、残りは日付ごとに混ぜる
export function pickDaily(facts, date, count = DAILY_COUNT) {
  const sorted = [...facts].sort((a, b) => (score(date, a.id) < score(date, b.id) ? -1 : 1));
  const lead = pickOfDay(leadOrder(facts), date);
  const used = new Set([lead.country]);
  const out = [lead];
  for (const f of sorted) {
    if (out.length >= count) break;
    if (used.has(f.country)) continue;
    used.add(f.country);
    out.push(f);
  }
  return out;
}

// 地球儀・一覧で表示する項目の形にする
export function toItems(facts, date) {
  return facts.map((f) => ({
    id: f.id,
    layer: 'animals',
    title: { ja: f.animal.ja, en: f.animal.en },
    summary: { ja: f.text.ja, en: f.text.en },
    tags: [],
    countries: [f.country],
    placeBasis: 'reported_country',
    importance: 'major',
    publishedAt: date,
    checkedAt: f.checkedAt,
    source: { name: f.source.name, url: f.source.url },
  }));
}
