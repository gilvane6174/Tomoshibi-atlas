// 記録（更新履歴・セキュリティ対策の記録）を消さないための部品。

// 更新履歴（公開用：日付・作業者の種別・要約・対象idのみ）を新しい順にする。
// 件数では切らない（以前は新しい100件だけを出していて、最初の頃の記録がサイトから見えなくなっていた）
export function publicChangelog(entries) {
  return entries
    .map(({ date, by, summary, ids }, i) => ({ i, e: { date, by, summary, ids } }))
    .sort((a, b) => b.e.date.localeCompare(a.e.date) || b.i - a.i)
    .map(({ e }) => e);
}

// 2つの文がどのくらい同じか（0〜1。続いた2文字の重なりで数える）
function alike(a, b) {
  const pairs = (s) => {
    const m = new Map();
    for (let i = 0; i < s.length - 1; i++) m.set(s.slice(i, i + 2), (m.get(s.slice(i, i + 2)) || 0) + 1);
    return m;
  };
  if (a === b) return 1;
  const x = pairs(a), y = pairs(b);
  let same = 0;
  for (const [k, n] of x) same += Math.min(n, y.get(k) || 0);
  return (2 * same) / Math.max(1, a.length + b.length - 2);
}
const wording = (e) => (e.title?.ja || '') + (e.summary?.ja || '');
const KEEP = 0.3; // これより違う文は、直したのではなく別の記録とみなす

// 変更前（main）にあった記録のうち、変更後に見当たらないものの日付を返す。
// 同じ日付の中で、文がいちばん近いものどうしを1対1で組にする。文の直しと、抜けていた記録の追加は通し、
// 消したもの・別の内容に置きかえたものを見つける
export function lostRecords(before, after) {
  const byDate = (list) => {
    const m = new Map();
    for (const e of list || []) m.set(e.date, [...(m.get(e.date) || []), e]);
    return m;
  };
  const now = byDate(after);
  const lost = [];
  for (const [date, olds] of byDate(before)) {
    const news = now.get(date) || [];
    const scored = [];
    olds.forEach((o, i) => news.forEach((n, j) => scored.push([alike(wording(o), wording(n)), i, j])));
    scored.sort((p, q) => q[0] - p[0]);
    const kept = new Set(), used = new Set();
    for (const [s, i, j] of scored) {
      if (s < KEEP) break;
      if (!kept.has(i) && !used.has(j)) { kept.add(i); used.add(j); }
    }
    olds.forEach((_, i) => { if (!kept.has(i)) lost.push(date); });
  }
  return lost;
}

// 管理人のひとこと：前にあった文は、一字も変えずに同じ順番で残し、新しいものは末尾にだけ足す。
// 変わったもの・消えたもの・間に入ったもの・片方の言葉だけ変わったものの日付を返す（運用者が自分で直したいときは、PR の本文で分かるように、検査が止まる）
export function changedNotes(before, after) {
  const key = (e) => JSON.stringify([e?.date, e?.text?.ja, e?.text?.en]), a = after || [];
  return (before || []).filter((e, i) => key(e) !== key(a[i])).map((e) => e.date);
}
