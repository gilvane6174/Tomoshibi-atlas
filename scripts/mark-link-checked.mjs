// リンク集のリンクを確認したことを記録する（data/directory/evidence.json）。
// 2026-12 運用者の決定：運用者は自分のブラウザで開かない。AIが照合し（2体以上を推奨）、運用者がその結果で判断してから記録する。
// 記録したリンクは、次の組み立てからサイトに表示される。確認の基準は ops/LINK-SAFETY.md の「載せてよいリンクの条件」。
// 使い方: node scripts/mark-link-checked.mjs <URL> [<URL> ...]      … 確認できたURLを記録する
//         node scripts/mark-link-checked.mjs --list                   … まだ表示されていない（確認が必要な）URLを一覧にする
//         node scripts/mark-link-checked.mjs --blocked-ok [--by ai2] <URL> ... … 自動アクセスだけを拒否するサイトとして記録する
//                                                                        （週1回のリンク確認で、拒否・空のときに失敗にせず「既知」として出す。90日で期限切れ）
//           --by は operator・ai・ai2 のどれか（省くと operator）。AIの照合（ai・ai2）のときは、表示の方法（method）は変えず「既知」の印だけ付ける
// AIがこのスクリプトを使うのは、運用者がその回に許可したときだけ。
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { DATA_ROOT } from './lib/safety.mjs';

const path = resolve(DATA_ROOT, 'data/directory/evidence.json');
const doc = JSON.parse(readFileSync(path, 'utf8'));
const blockedOk = process.argv.includes('--blocked-ok');
const raw = process.argv.slice(2).filter((a) => a !== '--blocked-ok');
const byAt = raw.indexOf('--by');
const by = byAt >= 0 ? raw[byAt + 1] : 'operator';
if (!['operator', 'ai', 'ai2'].includes(by)) {
  console.error('--by は operator・ai・ai2 のどれかを指定してください');
  process.exit(1);
}
if (by !== 'operator' && !blockedOk) {
  console.error('AIの照合（--by ai・ai2）で記録できるのは --blocked-ok（既知）だけです。表示の確認は運用者の判断で行う');
  process.exit(1);
}
const args = raw.filter((a, i) => !(byAt >= 0 && (i === byAt || i === byAt + 1)));
const SHOW = new Set(['fetched', 'operator']);

if (!args.length || args[0] === '--list') {
  if (blockedOk) {
    console.error('--blocked-ok にはURLを指定してください');
    process.exit(1);
  }
  const pending = new Map();
  for (const [id, e] of Object.entries(doc.links)) if (!SHOW.has(e.method)) pending.set(e.url, [...(pending.get(e.url) || []), id]);
  console.log(`確認が必要なURL：${pending.size}件（確認できるまでサイトには表示されません）`);
  for (const [url, ids] of pending) console.log(`- ${url}  （${ids.join(', ')}）`);
  process.exit(0);
}

const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Tokyo' }).format(new Date());
let changed = 0;
for (const url of args) {
  const hits = Object.values(doc.links).filter((e) => e.url === url);
  if (!hits.length) {
    console.error(`見つかりません（リンク集にないURL）: ${url}`);
    process.exitCode = 1;
    continue;
  }
  for (const e of hits) {
    if (by === 'operator') Object.assign(e, { checkedAt: today, method: 'operator', how: '運用者が確認', evidence: '' });
    if (blockedOk) Object.assign(e, { autoCheck: 'blocked-ok', autoCheckAt: today, autoCheckBy: by });
    changed++;
  }
}
if (changed) writeFileSync(path, JSON.stringify(doc, null, 2) + '\n');
console.log(`${changed}件を記録しました（${today}・確認した人：${by}${blockedOk ? '・既知（90日で期限切れ）' : ''}）`);
