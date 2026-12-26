// 定時の回に、いま公開し直すかを決める（deploy.yml の gate）。
// GitHub の定時実行は、混雑で遅れたり抜けたりする。毎時43分と13分の2回を用意し、前回の公開から50分たっていない回は何もしない。
// こうすると、片方が抜けてももう片方で補え、公開の回数は1時間に1回ほどのまま変わらない。
// 読むのは自分のサイトの data/meta.json だけ。読めない・時刻がおかしいときは、公開へ進む（止まったままにしない）
import { appendFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { readPublished } from './lib/fetch-plan.mjs';
import { restingHere } from './lib/host.mjs';

export const MIN_GAP_MS = 50 * 60 * 1000;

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
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `publish=${run}\n`);
}
