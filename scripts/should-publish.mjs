// 定時の回に、いま公開し直すかを決める（deploy.yml の gate）。
// GitHub の定時実行は、混雑で遅れたり抜けたりする。毎時43分と13分の2回を用意し、前回の公開から50分たっていない回は何もしない。
// こうすると、片方が抜けてももう片方で補え、公開の回数は1時間に1回ほどのまま変わらない。
// 読むのは自分のサイトの data/meta.json だけ。読めない・時刻がおかしいときは、公開へ進む（止まったままにしない）
import { appendFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { readPublished } from './lib/fetch-plan.mjs';
import { restingHere } from './lib/host.mjs';

export const MIN_GAP_MS = 50 * 60 * 1000;
const DAY = 24 * 60 * 60 * 1000;

// 自己テスト（検査プログラムそのものの試験。1分あまりかかる）を、この回で全部動かすか。
// 手動・main の更新は必ず動かす。定時の回は、同じコミットのまま、24時間以内に全部通っていれば省く（コードが変わっていないので、結果も変わらない）。
// 記録が読めない・形がおかしい・コミットが違う・未来の時刻のときは、必ず動かす。
// 個人情報・設定・データ・取得した中身・組み立てた結果の検査は、これに関係なく、毎回すべて動かす（deploy.yml）
export function needsFullTest(event, tested, sha, now = Date.now()) {
  if (event !== 'schedule' || !tested || !/^[0-9a-f]{40}$/.test(sha || '') || tested.commit !== sha) return true;
  const t = Date.parse(tested.at || '');
  return !Number.isFinite(t) || t > now || now - t >= DAY - 30 * 60 * 1000;
}
// 公開中のサイトに残す「最後に自己テストを全部通した記録」。省いた回は、前の記録をそのまま引き継ぐ（同じコミットのときだけ）
export function testedRecord(full, prev, sha, nowIso) {
  if (!/^[0-9a-f]{40}$/.test(sha || '')) return null;
  if (full === 'true') return { commit: sha, at: nowIso };
  return prev?.commit === sha && Number.isFinite(Date.parse(prev.at || '')) ? { commit: sha, at: new Date(prev.at).toISOString() } : null;
}

export function shouldPublish(event, builtAt, now = Date.now()) {
  if (event !== 'schedule') return true;
  const t = Date.parse(builtAt || '');
  if (!Number.isFinite(t) || t > now) return true;
  return now - t >= MIN_GAP_MS;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const event = process.env.GITHUB_EVENT_NAME || '';
  const meta = event === 'schedule' ? await readPublished('data/meta.json') : null;
  const moved = restingHere('公開'), run = !moved && shouldPublish(event, meta?.builtAt);
  if (!moved) console.log(run ? '公開へ進む' : `前回の公開（${meta.builtAt}）から50分たっていないので、今回は何もしない`);
  const full = needsFullTest(event, meta?.tested, process.env.GITHUB_SHA);
  if (run) console.log(full ? '自己テストも全部動かす' : '自己テストは、同じ中身のまま24時間以内に通っているので省く（ほかの検査は全部動かす）');
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `publish=${run}\nfull=${full}\n`);
}
