// 「今日の1つ」を、全部が一巡するまで重ならない順番で選ぶ（今日の英単語・今日の動物）。
// 順番は中身から計算で決まり、記録は残さない。同じ日なら何度組み立てても同じ結果になる。
import { createHash } from 'node:crypto';

const START = Date.parse('2026-12-23T00:00:00Z') / 86400000; // 1番目を出す日（日本時間の日付）
const hash = (s) => createHash('sha256').update(s).digest('hex');

// nameOf：その1つの名前。同じ名前のものは、間隔をあけて出す（同じ動物の別の話など）
// block：一覧の先頭からこの数までを先に混ぜる。あとで一覧の末尾に足した分は、その後ろに並ぶので、足しても順番がずれない
export function dailyOrder(list, { salt, nameOf, block = Infinity }) {
  const total = new Map();
  const rows = list.map((x, i) => {
    const group = block === Infinity ? 0 : Math.floor(i / block), name = `${group}|${nameOf(x)}`, nth = total.get(name) || 0;
    total.set(name, nth + 1);
    return { x, group, name, nth };
  });
  // 一巡を輪と見て、0〜1の場所を割り当てる。名前が同じものは、輪の上で等しくあける（2つなら半周ずつ）。次の一巡とも近くならない
  for (const r of rows) r.at = (parseInt(hash(`${salt}|${r.name}`).slice(0, 12), 16) / 2 ** 48 + r.nth / total.get(r.name)) % 1;
  return rows.sort((a, b) => a.group - b.group || a.at - b.at).map((r) => r.x);
}

export function pickOfDay(order, date) {
  const n = Date.parse(`${date}T00:00:00Z`) / 86400000 - START;
  return order[((n % order.length) + order.length) % order.length];
}
