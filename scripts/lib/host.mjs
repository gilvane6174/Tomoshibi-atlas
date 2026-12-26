// どこで動いているか・引っ越しが済んだかの判定（docs/MOVING.md）。
// ops/ELSEWHERE が main にあるとき＝「公開は、GitHub とは別の場所で行う」。無いとき（いまの状態）は、別の場所用のプログラムは何もしない。
//   ・別の場所では、scripts/elsewhere.mjs が動く
//   ・GitHub Actions では、公開・見回り・リンク確認が、何もせずに終わる（同じ相手へ二重に取りに行かないため）。PR の検査とコード検査は、そのまま動く
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { CODE_ROOT } from './safety.mjs';

export const SWITCH = 'ops/ELSEWHERE';
export const switchedOn = (root = CODE_ROOT) => existsSync(resolve(root, SWITCH));
export const onGithub = (env = process.env) => env.GITHUB_ACTIONS === 'true';
// scripts/elsewhere.mjs から呼ばれているとき
export const onElsewhere = (env = process.env) => env.TA_ELSEWHERE === '1' && !onGithub(env);
// GitHub Actions の上で、引っ越しが済んでいるとき。呼び出し側は何もせずに終える
export function restingHere(name, env = process.env, on = switchedOn()) {
  if (!onGithub(env) || !on) return false;
  console.log(`${name}：公開は別の場所へ引っ越したので、ここでは何もしない（${SWITCH}。docs/MOVING.md）`);
  return true;
}
