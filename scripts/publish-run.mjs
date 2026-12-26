// 公開用の組み立てを動かす（deploy.yml）。取得と組み立ての中身は build.mjs。ここは「失敗したときの知らせ方」だけを決める。
//   定時の回（毎時）… 失敗しても、この回の公開を見送るだけにする（公開中のサイトは前回のまま）。毎時の失敗の知らせで、大事な知らせが埋もれないようにするため。
//                    見送りが続いて更新が止まれば、1日1回の見回り（check-live.mjs）が知らせる
//   手動・main の更新 … いままでどおり、失敗したら失敗にする
// 公開へ進むのは、組み立てが最後まで成功したときだけ（ready=true を書くのは成功のときだけ）
import { spawnSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

export function verdict(event, ok) {
  if (ok === true) return { ready: true, exit: 0 };
  return { ready: false, exit: event === 'schedule' ? 0 : 1 };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const r = spawnSync(process.execPath, [fileURLToPath(new URL('./build.mjs', import.meta.url))], { stdio: 'inherit' });
  const v = verdict(process.env.GITHUB_EVENT_NAME || '', r.status === 0 && !r.error && !r.signal);
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `ready=${v.ready}\n`);
  if (!v.ready) console.log('::warning title=今回の公開は見送り::取得か検査に失敗したので、公開中のサイトは前回のままにした。理由は上の記録にある');
  process.exitCode = v.exit;
}
