#!/usr/bin/env node
// 見直しの時期の知らせ（週1回。link-check.yml の中で動かす）。リポジトリの中の日付だけを見る。外部への通信も、書き込みもしない。
// 人が年に1回などで見直す決まりのものが、時期を過ぎていたら一覧で出す。月の最初の週（1〜7日）だけ失敗にして知らせる（毎週は鳴らさない）
import { appendFileSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const DAY = 86400000;
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const days = (from, today) => Math.round((Date.parse(today) - Date.parse(from)) / DAY);
// [名前, ファイル, 何日ごとに見直すか, 日付の取り出し方]
const top = (s) => { const d = JSON.parse(s); return d.checkedAt || d.reviewedAt; }, code = (s) => (s.match(/CHECKED_AT = '(\d{4}-\d{2}-\d{2})'/) || [])[1];
export const REVIEWS = [
  ['何の日の一覧', 'data/curated/days.json', 365, top],
  ['公式リンク集', 'data/directory/links.json', 365, top],
  ['都道府県の福祉ページ', 'data/directory/prefectures.json', 365, top],
  ['救急の電話相談の受付時間（45日たつと、公開の画面から消える）', 'data/curated/er-lines.json', 10, top], // 月に1回の知らせで間に合うように、早めに出す
  ['急な病気・けがの検索', 'data/curated/health-guide.json', 365, top],
  ['国のプロフィール', 'data/curated/country-profiles.json', 365, top],
  ['国ごとの緊急の番号（外務省のページと見比べる）', 'site/country-help.en.html', 183, (s) => { const m = s.match(/checked on (\d{1,2}) (\w+) (\d{4})/); return m ? new Date(`${m[1]} ${m[2]} ${m[3]} UTC`).toISOString().slice(0, 10) : ''; }],
  ['免責事項', 'site/about.html', 365, (s) => (s.match(/data-reviewed="(\d{4}-\d{2}-\d{2})"/) || [])[1]],
  ['「くらし」の期限・休みの決まり', 'site/js/today-life.js', 340, code],
];
export function upkeep(today, load = read) {
  const due = [];
  for (const [name, file, every, pick] of REVIEWS) {
    const at = pick(load(file));
    if (!/^\d{4}-\d{2}-\d{2}$/.test(at || '')) due.push(`${name}：確かめた日付を読めない（${file}）`);
    else if (days(at, today) >= every) due.push(`${name}：前に確かめたのは ${at}（${file}）`);
  }
  // 「停止中」と書いたお知らせ：7日たったら、再開していないかを確かめる
  for (const x of JSON.parse(load('data/curated/entries.json')).items) if (/停止中/.test(x.title?.ja || '') && days(x.checkedAt, today) >= 7) due.push(`「停止中」のお知らせ：再開していないか確かめる（${x.id}。前に確かめたのは ${x.checkedAt}）`);
  // 天文の予定：年つきの予定が残り少なくなったら、次の年の分を足す
  const sky = [...load('site/js/today-extra.js').matchAll(/^ {2}\['(\d{4}-\d{2}-\d{2})', '/gm)].map((m) => m[1]).sort().at(-1);
  if (!sky || days(today, sky) < 45) due.push('今夜の空：次の天文の予定を足す時期（site/js/today-extra.js の SKY）');
  // 季節の絵のうち、毎年の公的な発表で日付を足すもの：11月になっても次の年が無いとき
  if (['11', '12'].includes(today.slice(5, 7))) for (const [name, set] of [['断食月明けの祝い', 'CRESCENT_DAYS'], ['光の祭り（ディワリ）', 'DIYA_DAYS']]) if (!(load('site/js/season-days.js').match(new RegExp(`${set} = new Set\\((.*?)\\)`)) || [])[1]?.includes(`'${Number(today.slice(0, 4)) + 1}-`)) due.push(`季節の絵：${name}の、次の年の日付を足す（site/js/season-days.js の ${set}）`);
  // 年末年始の相談窓口：12月になっても今年の内容でないとき
  const [y, m] = today.split('-');
  if (m === '12') for (const f of ['site/kokoro-care.html', 'site/kokoro-care.en.html']) if ((load(f).match(/data-yearend="(\d{4})"/) || [])[1] !== y) due.push(`年末年始の相談窓口：今年の内容に入れ替える（${f}）`);
  // インフルエンザの週の数：流行の時期（11〜3月）に、新しい週が入っていないとき
  if (['11', '12', '01', '02', '03'].includes(m)) {
    const last = JSON.parse(load('data/curated/entries.json')).items.filter((x) => /-influenza-week\d+$/.test(x.id)).map((x) => x.publishedAt).sort().at(-1);
    if (last && days(last, today) >= 21) due.push(`インフルエンザの週の数：最後は ${last} の公表分`);
  }
  // Node.js 22系のサポート終了（公式の予定は2027年4月末）の前に、対象から外す
  if (today >= '2027-04-01' && /\^22\./.test(JSON.parse(load('package.json')).engines.node)) due.push('Node.js 22系のサポートが終わる時期（package.json の engines と scripts/lib/node-guard.mjs）');
  return due;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const today = new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10), due = upkeep(today);
  const text = due.length ? `見直しの時期になったもの ${due.length} 件\n${due.map((x) => `- ${x}`).join('\n')}` : '見直しの時期を過ぎたものはありません';
  console.log(text);
  for (const d of due) console.log(`::warning title=見直しの時期::${d}`);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## 見直しの時期\n${text}\n`);
  if (due.length && Number(today.slice(8)) <= 7) process.exitCode = 1;
}
