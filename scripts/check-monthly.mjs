#!/usr/bin/env node
// 月に1回のまとめ（link-check.yml の中で毎週動くが、失敗として知らせるのは月の最初の週だけ）。
// ばらばらに届いていた知らせを1つにまとめ、「何を・どうすればよいか」だけを短く出す。
// 急ぐもの（あと少しで GitHub が自動の更新を止める）だけは、どの週でも知らせる。
// 読むのは、リポジトリの中の日付と、自分のサイトの data/meta.json だけ。どこにも書き込まない。
import { appendFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { KEEPALIVE_DAYS, STOP_DAYS, lastCommitDays } from './check-keepalive.mjs';
import { upkeep } from './check-upkeep.mjs';
import { failingSources, feedText } from './check-live.mjs';
import { emergencyUrls, humanDue, readHealthChecks } from './lib/health-checks.mjs';
import { readPublished } from './lib/fetch-plan.mjs';
import { onElsewhere, restingHere } from './lib/host.mjs';
import { readData, readJson } from './lib/safety.mjs';
import { pruneList } from './lib/temporary.mjs';

// 60日で止まらないように、keepalive.yml が月に2回、自動の更新を続ける。ここの知らせは、それが効かなかったときの保険。
// 60日を大きく過ぎても定時の実行でこのプログラムが動いているなら、効いている証拠なので、知らせを止める
export const PROVEN_DAYS = 75;
export function digest({ days, health = 0, reviews = [], feeds = [], prune = [], firstWeek }) {
  const urgent = [], month = [];
  if (days === null) urgent.push('最後の取り込みの日付を確かめられない。GitHub の画面で、最後のコミットの日付を見る');
  else if (days >= KEEPALIVE_DAYS && days < PROVEN_DAYS) urgent.push(`最後の取り込みから${days}日。自動で続ける処理（keepalive.yml）が効いていれば何もしなくてよい。念のため、60日の前に docs/KEEPALIVE.md の日付を今日に直して取り込むと確実（あと${Math.max(STOP_DAYS - days, 0)}日）`);
  if (health) month.push(`急な病気・けがのページ：リンク${health}件の今月の照合`);
  for (const r of reviews) month.push(r);
  if (feeds.length) month.push(`続けて取得できていない情報源：${feeds.join('、')}`);
  if (prune.length) month.push(`期間が終わって1年を過ぎた情報の片づけ：${prune.join('、')}`);
  return { urgent, month, fail: urgent.length > 0 || (firstWeek === true && month.length > 0) };
}
export function digestText({ urgent, month }) {
  if (!urgent.length && !month.length) return '今月やることはありません';
  return [...(urgent.length ? ['【急ぎ】', ...urgent.map((x) => `- ${x}`)] : []), ...(month.length ? ['【今月のうちに。急がない】', ...month.map((x) => `- ${x}`)] : []), '', 'この一覧をそのまま担当のAIに渡せば、確かめる作業と直したファイルの用意を頼めます。運用者がするのは、結果を見て取り込むことだけです。'].join('\n');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href && !restingHere('月に1回のまとめ')) {
  const now = new Date(), today = new Date(now.getTime() + 9 * 3600000).toISOString().slice(0, 10);
  const meta = await readPublished('data/meta.json');
  const d = digest({
    days: onElsewhere() ? undefined : lastCommitDays(), // 60日で止まるのは GitHub だけの決まり
    health: humanDue(emergencyUrls(), readHealthChecks(), now).length,
    reviews: upkeep(today),
    feeds: failingSources(meta, readJson('scripts/allowed-sources.json').enabledFetchers).map((k) => feedText(k, meta)),
    prune: pruneList(readData('data/curated/temporary.json'), now.getTime()),
    firstWeek: Number(today.slice(8)) <= 7,
  });
  const text = digestText(d);
  console.log(text);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## 月に1回のまとめ\n${text}\n`);
  for (const x of d.urgent) console.log(`::error title=急ぎ::${x}`);
  for (const x of d.month) console.log(`::notice title=今月のうちに::${x}`);
  if (d.fail) process.exitCode = 1;
}
