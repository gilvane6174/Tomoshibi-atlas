// 管理人のひとこと：書く前に試す・確かめる・記録に足すための道具（運用者用。AI がいなくても使える。通信なし・外部の部品なし）
//   ひな形を見る      node scripts/note.mjs
//   確かめるだけ      node scripts/note.mjs --ja "静かな夜に、少しずつ直しています。" --en "Fixing things little by little, on a quiet night."
//   確かめて足す      上の最後に --write を付ける（今日の日付で末尾に足す。過去の分は変えない）
//   言葉の一覧を見る  node scripts/note.mjs --words
// 改行は \\n と書く。公開されるのは、PR を取り込んだあと。
import { readFileSync, writeFileSync } from 'node:fs';
import { noteProblems, NOTE_MAX, words } from './lib/note-words.mjs';
import { validateOperatorNotesDoc } from './validate-data.mjs';
const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? String(process.argv[i + 1] ?? '').replaceAll('\\n', '\n') : null; };
const FILE = new URL('../data/curated/operator-notes.json', import.meta.url);
if (process.argv.includes('--words')) for (const [k, l] of Object.entries(words())) console.log(`${k}：${l.join('、')}`);
else if (arg('--ja') === null) console.log(`【管理人のひとこと】5行まで・日本語は${NOTE_MAX.ja}字まで（書きたいときだけ。無くてもよい）
1行目（30字まで）：
2行目（30字まで）：
3行目（30字まで）：
4行目（30字まで）：
5行目（なくてよい）：
英語（${NOTE_MAX.en}字まで。直訳でなくてよい）：
書かないもの：人を傷つける言葉、住所や連絡先、だれかの名前、リンク、約束（いつまでに必ず、など）`);
else {
  const ja = arg('--ja'), en = arg('--en') ?? '', doc = JSON.parse(readFileSync(FILE, 'utf8'));
  const entry = { date: new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10), text: { ja, en } }, next = { ...doc, entries: [...doc.entries, entry] };
  const bad = [...noteProblems(ja, 'ja'), ...noteProblems(en, 'en'), ...validateOperatorNotesDoc(next)];
  console.log(`日本語 ${ja.length}字・${ja.split('\n').length}行／英語 ${en.length}字`);
  if (bad.length) { console.log([...new Set(bad)].map((x) => `- ${x}`).join('\n')); process.exitCode = 1; }
  else if (process.argv.includes('--write')) { writeFileSync(FILE, JSON.stringify(next, null, 2) + '\n'); console.log('足しました。声に出して読み、よければ PR にしてください。'); }
  else console.log('使えます。足すときは、最後に --write を付けてください。');
}
