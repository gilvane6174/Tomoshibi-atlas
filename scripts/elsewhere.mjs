#!/usr/bin/env node
// GitHub とは別の場所（自分で借りたサーバーなど）で、取得・検査・公開・見回り・リンク確認を動かす入口（docs/MOVING.md）。
// いまは切ってある。ops/ELSEWHERE を置くまでは、呼ばれても何もしない。GitHub Actions の上でも何もしない。
//   node scripts/elsewhere.mjs           … 1時間に1回呼ぶだけ。公開は毎回、見回りは1日1回、リンク確認と月のまとめは週1回、時期が来たものだけを動かす
//   node scripts/elsewhere.mjs publish   … 公開だけ（patrol・links・monthly も同じように1つずつ呼べる）
//   node scripts/elsewhere.mjs rehearse  … 練習。切ってあっても動く。通信せずに組み立てて、置き場所に置くところまで試す
// 決まり
//   ・中身は GitHub Actions で動かしているものと同じプログラム。検査が1つでも通らなければ公開しない（公開中のものは前回のまま）
//   ・外部の部品・秘密の情報は使わない。子のプログラムには、決めた名前の設定だけを渡す
//   ・公開は、新しいものを隣に全部書き終えてから入れ替える。前のものは1つだけ残す
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, realpathSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, isAbsolute, join, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import './lib/node-guard.mjs';
import { siteBase } from './check-live.mjs';
import { onGithub, switchedOn, SWITCH } from './lib/host.mjs';
import { CODE_ROOT } from './lib/safety.mjs';
import { readPublished } from './lib/fetch-plan.mjs';
import { shouldPublish } from './should-publish.mjs';

const HOUR = 3600000;
export const LOCK_HOURS = 3; // これより古い「動いている印」は、途中で止まったものとみなす
export const JOBS = ['publish', 'patrol', 'links', 'monthly'];
export const EVERY = { publish: 0, patrol: 20 * HOUR, links: 6.5 * 24 * HOUR, monthly: 6.5 * 24 * HOUR };

// 時期が来た仕事を選ぶ。記録が無い・読めない・未来の時刻のときは、動かす
export function dueJobs(state, now) {
  return JOBS.filter((j) => { const t = Date.parse(state?.[j] || ''); return !Number.isFinite(t) || t > now || now - t >= EVERY[j]; });
}
// 子のプログラムへ渡す設定（ここに無い名前は渡さない）
export const PASS = ['PATH', 'Path', 'HOME', 'USERPROFILE', 'SystemRoot', 'TEMP', 'TMP', 'TMPDIR', 'LANG', 'LC_ALL', 'SITE_URL', 'GOOGLE_SITE_VERIFICATION', 'BING_SITE_VERIFICATION', 'MAINTAINER_LOGIN', 'AI_ACCOUNT_LOGINS', 'GITHUB_REPOSITORY'];
export function childEnv(env) {
  const out = Object.fromEntries(PASS.filter((k) => env[k] !== undefined).map((k) => [k, env[k]]));
  return { ...out, TA_ELSEWHERE: '1', GITHUB_EVENT_NAME: 'schedule', FAIL_ON_REVIEW: '0' };
}
// 置き場所を確かめる。関係のない場所を消さないように、空か、前にこのサイトを置いた場所だけを使う
export function checkTarget(dir, root = CODE_ROOT, home = homedir()) {
  if (!dir || !isAbsolute(dir)) return '置き場所（TA_PUBLISH_DIR）は、先頭からの完全なパスで書く';
  const real = (p) => { try { return realpathSync(p); } catch { return resolve(p); } };
  const t = join(real(dirname(resolve(dir))), basename(resolve(dir))), r = real(root), h = real(home);
  const inside = (a, b) => a === b || a.startsWith(b.endsWith(sep) ? b : b + sep); // a が b の中か
  if (dirname(t) === t || inside(h, t)) return '置き場所に、いちばん上の場所やホームの場所は使えない';
  if (inside(t, r) || inside(r, t)) return '置き場所は、このプログラムの置き場所と分ける';
  if (existsSync(t)) {
    if (!statSync(t).isDirectory()) return '置き場所が、フォルダではない';
    if (real(t) !== t) return '置き場所に、別の場所への近道（リンク）は使えない';
    if (readdirSync(t).length && !isOurs(t)) return '置き場所に、このサイトではないものが入っている。空の場所を使う';
  }
  return '';
}
// このサイトを置いた場所か：2つのファイルがあるだけでなく、中身もこのサイトのものか
export function isOurs(dir) {
  try { const m = JSON.parse(readFileSync(join(dir, 'data/meta.json'), 'utf8')); return typeof m.builtAt === 'string' && !!m.layers?.disaster && !!m.layers?.care && readFileSync(join(dir, 'index.html'), 'utf8').includes('Tomoshibi Atlas'); } catch { return false; }
}
// 公開中（自動で取る情報が入った版）のものが置いてある場所か。練習では、ここを上書きしない
export function isLive(dir) {
  try { return JSON.parse(readFileSync(join(dir, 'data/meta.json'), 'utf8')).mode === 'live'; } catch { return false; }
}
const WORKING = '.tomoshibi-working';
// 組み立てたものを置く。隣に書き終えてから名前を入れ替える。入れ替えに失敗したら前のものへ戻す
export function place(from, dir) {
  const next = dir + '.next', prev = dir + '.prev';
  if (!existsSync(join(from, 'index.html')) || !existsSync(join(from, 'data/meta.json'))) throw new Error('組み立てたものがそろっていない');
  // 隣の作業用フォルダは、このサイトのもの（か空）のときだけ片づける
  for (const p of [next, prev]) if (lstatSync(p, { throwIfNoEntry: false })?.isSymbolicLink() || (existsSync(p) && readdirSync(p).length && !existsSync(join(p, WORKING)) && !(existsSync(join(p, 'data/meta.json')) && existsSync(join(p, 'index.html'))))) throw new Error('隣の作業用フォルダに、このサイトではないものが入っている');
  rmSync(next, { recursive: true, force: true });
  mkdirSync(next, { recursive: true });
  writeFileSync(join(next, WORKING), ''); // 写している途中の印。途中で止まっても、次の回に片づけられる
  cpSync(from, next, { recursive: true });
  rmSync(join(next, WORKING), { force: true });
  if (!existsSync(dir) && existsSync(prev)) renameSync(prev, dir); // 前の回が、入れ替えの途中で止まっていたとき
  rmSync(prev, { recursive: true, force: true });
  const had = existsSync(dir);
  if (had) renameSync(dir, prev);
  try { renameSync(next, dir); } catch (e) { if (had) renameSync(prev, dir); throw e; }
}
// 同時に2つ動かさない。取れたら、印を外す関数を返す
export function lock(file, now = Date.now()) {
  for (let i = 0; i < 2; i++) {
    try { writeFileSync(file, String(now), { flag: 'wx' }); return () => rmSync(file, { force: true }); } catch (e) { if (e.code !== 'EEXIST') throw e; }
    const t = Number(readFileSync(file, 'utf8'));
    if (Number.isFinite(t) && t > 0 && t <= now && now - t < LOCK_HOURS * HOUR) return null;
    rmSync(file, { force: true });
  }
  return null;
}

const CHECKS = ['check-privacy.mjs', 'check-history.mjs', 'check-repo.mjs', 'test.mjs', 'validate-data.mjs'];
// 1つの仕事。step(プログラム名, 引数) は成功なら true。戻り値：成功なら true
export function runJob(job, step, { hasGit = true, put = () => {} } = {}) {
  if (job === 'publish') {
    for (const c of CHECKS) if ((hasGit || c !== 'check-history.mjs') && !step(c)) return false;
    if (!step('build.mjs') || !step('check-output.mjs')) return false;
    put();
    return true;
  }
  if (job === 'patrol') return step('build.mjs', ['--offline']) && step('check-live.mjs');
  return step(job === 'links' ? 'check-links.mjs' : 'check-monthly.mjs');
}

async function main() {
  const mode = process.argv[2] || 'auto', rehearse = mode === 'rehearse', dir = process.env.TA_PUBLISH_DIR ? resolve(process.env.TA_PUBLISH_DIR) : '';
  if (!['auto', 'rehearse', ...JOBS].includes(mode)) { console.error(`使い方：node scripts/elsewhere.mjs [${JOBS.join('|')}|rehearse]`); return 2; }
  if (onGithub()) { console.log('GitHub Actions の上では、何もしない'); return 0; }
  if (!rehearse && !switchedOn()) { console.log(`切ってあるので、何もしない（使うときは ${SWITCH} を置く。docs/MOVING.md）`); return 0; }
  if (!rehearse && !siteBase(process.env.SITE_URL)) { console.error('公開する場所のアドレス（SITE_URL。https:// で始まる）を設定してください'); return 2; }
  if (dir || mode === 'auto' || rehearse) { const bad = checkTarget(process.env.TA_PUBLISH_DIR); if (bad) { console.error(bad); return 2; } if (rehearse && isLive(dir)) { console.error('練習は、公開中の場所には置けない。別の空の場所を TA_PUBLISH_DIR に書く'); return 2; } mkdirSync(dirname(dir), { recursive: true }); }
  const free = lock(dir ? dir + '.lock' : resolve(CODE_ROOT, '.elsewhere.lock'));
  if (!free) { console.log('前の回がまだ動いているので、今回は何もしない'); return 0; }
  try {
    const step = (file, args = []) => { const r = spawnSync(process.execPath, [resolve(CODE_ROOT, 'scripts', file), ...args], { cwd: CODE_ROOT, stdio: 'inherit', env: childEnv(process.env) }); return r.status === 0 && !r.error && !r.signal; };
    const opt = { hasGit: existsSync(resolve(CODE_ROOT, '.git')), put: () => { if (dir) place(resolve(CODE_ROOT, '_site'), dir); } };
    if (rehearse) {
      const ok = runJob('publish', (f) => step(f, f === 'build.mjs' ? ['--offline'] : []), opt);
      console.log(ok ? `練習：できた（${dir}）。自動で取る情報は空のまま。本番では使わない` : '練習：うまくいかなかった。上の記録を見る');
      return ok ? 0 : 1;
    }
    const file = dir + '.state.json';
    let state = {};
    if (mode === 'auto') try { state = JSON.parse(readFileSync(file, 'utf8')) || {}; } catch { /* 初めて・読めないときは、全部を動かす */ }
    let bad = 0;
    for (const job of mode === 'auto' ? dueJobs(state, Date.now()) : [mode]) {
      if (mode === 'auto' && job === 'publish' && !shouldPublish('schedule', (await readPublished('data/meta.json'))?.builtAt)) { console.log('前回の公開から50分たっていないので、公開は次の回にする'); continue; }
      let ok = false;
      try { ok = runJob(job, step, opt); } catch (e) { console.error(`${job}：${e.message}`); }
      if (mode === 'auto') { state[job] = new Date().toISOString(); writeFileSync(file + '.tmp', JSON.stringify(state) + '\n'); renameSync(file + '.tmp', file); }
      if (ok) continue;
      // 毎時の公開の失敗は、見送りにするだけ（止まり続けたら見回りが知らせる）。ほかは失敗として終わり、呼び出した側の仕組みで知らせる
      if (mode === 'auto' && job === 'publish') console.log('今回の公開は見送り。公開中のサイトは前回のまま');
      else { bad = 1; console.error(`【確認が必要】${job}。理由は上の記録にある`); }
    }
    return bad;
  } finally {
    free();
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) process.exitCode = await main();
