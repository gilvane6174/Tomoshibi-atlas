#!/usr/bin/env node
// 公開中のサイトの見回り（1日1回。patrol.yml）。読むだけで、どこにも書き込まない。開くのは SITE_URL のサイトだけ。
//   1. 更新が続いているか（data/meta.json の時刻）
//   2. 部品（JS・CSS・言語ファイル）の中身が、main から組み立てたものと同じか（SHA-256）
//   3. ページの骨組み（読み込む部品・CSP・埋め込みやフォームの有無）が、main から組み立てたものと同じか。外へのリンクが許可した相手だけか
//   4. 自動取得が、続けて失敗したままになっていないか（ここでは記録に出すだけ。知らせるのは月に1回のまとめ。check-monthly.mjs）
// 使い方: node scripts/build.mjs --offline のあとに SITE_URL=… node scripts/check-live.mjs
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { appendFileSync, readdirSync, readFileSync } from 'node:fs';
import { extname, join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { fetchBytes } from './lib/http.mjs';
import { cleanLog, WHY, whyText } from './lib/fetch-plan.mjs';
import { restingHere } from './lib/host.mjs';
import { readJson } from './lib/safety.mjs';

export const STALE_HOURS = 12; // 毎時の公開。GitHub の混雑による遅れ（数時間）は見込んでおく
export const DEPLOY_WAIT_HOURS = 6; // main を更新した直後は、公開が追いつくまで待つ
const HOUR = 3600000;
const sha = (b) => createHash('sha256').update(b).digest('hex');

export function staleHours(builtAt, now = Date.now()) {
  const t = Date.parse(builtAt || '');
  return Number.isFinite(t) && t <= now + HOUR ? (now - t) / HOUR : null;
}
const attr = (tag, name) => (tag.match(new RegExp(`\\s${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i')) || []).slice(2).find((x) => x !== undefined) ?? null;
// ページの骨組みだけを取り出す（毎時かわる文字は見ない）。コメントの中のタグも取り除かずに数える（公開中と main の両方を同じように読むので、違いだけが残る）
export function pageShape(html) {
  const tags = [...html.matchAll(/<([a-zA-Z][\w-]*)((?:"[^"]*"|'[^']*'|[^"'>])*)>/g)].map((m) => [m[1].toLowerCase(), m[0], m[2]]);
  const load = [], risky = [], hosts = new Set();
  let csp = null;
  for (const [name, tag, rest] of tags) {
    if (name === 'script') { if (attr(tag, 'src') !== null) load.push(`script ${attr(tag, 'src')}`); else if (attr(tag, 'type') !== 'application/ld+json') risky.push('ページの中に直接書かれたプログラム'); }
    if (name === 'link' && !/^(canonical|alternate|icon|apple-touch-icon|me|author|license)$/i.test(attr(tag, 'rel') || '')) load.push(`link ${attr(tag, 'rel')} ${attr(tag, 'href')}`);
    if (['iframe', 'frame', 'form', 'object', 'embed', 'base', 'applet'].includes(name)) risky.push(`<${name}>`);
    if (name === 'meta' && /^refresh$/i.test(attr(tag, 'http-equiv') || '')) risky.push('自動の転送');
    if (name === 'meta' && /^content-security-policy$/i.test(attr(tag, 'http-equiv') || '')) csp = (csp === null ? '' : csp + ' || ') + attr(tag, 'content');
    if (/\son[a-z]+\s*=/i.test(rest.replace(/"[^"]*"|'[^']*'/g, '""'))) risky.push('on で始まる属性');
    if (name === 'a' || name === 'area') {
      const h = (attr(tag, 'href') || '').trim();
      if (/^(https?:)?\/\//i.test(h)) { try { const u = new URL(h, 'https://x.invalid'); hosts.add(`${u.protocol}//${u.host}`); } catch { risky.push('形のおかしいリンク'); } }
      else if (/^[a-z][a-z0-9+.-]*:/i.test(h) && !/^(tel|mailto):/i.test(h)) risky.push('https 以外のリンク');
    }
  }
  return { load, csp, risky, hosts };
}
// 骨組みを比べる。allowed(host) は、許可リストの相手かどうか
export function comparePage(live, want, allowed) {
  const out = [], a = pageShape(live), b = pageShape(want);
  if (a.csp !== b.csp) out.push('CSP が違う');
  if (a.load.join('\n') !== b.load.join('\n')) out.push('読み込む部品が違う');
  if ([...a.risky].sort().join('\n') !== [...b.risky].sort().join('\n')) out.push('埋め込み・フォームなどの有無が違う');
  const extra = [...a.hosts].filter((h) => !b.hosts.has(h) && !(h.startsWith('https://') && allowed(h.slice(8))));
  if (extra.length) out.push(`許可リストに無い相手へのリンクが ${extra.length} 件`);
  return out;
}
export const versionOf = (html) => (html.match(/\?v=([0-9a-f]{10})\b/) || [])[1] || null;
// 続けて失敗したままの情報源（止めているものは除く）
export function failingFeeds(log, enabled, now = Date.now()) {
  return Object.entries(cleanLog(log) || {}).filter(([k, r]) => enabled[k] !== false && (r.fails || 0) >= 6 && !(now - Date.parse(r.fetchedAt || '') < 3 * 24 * HOUR)).map(([k]) => k);
}
// 世界をくらべるの指標は、指標ごとの結果（failed）も見る
export const failingSources = (meta, enabled, now = Date.now()) => [...failingFeeds(meta?.fetchLog, enabled, now), ...Object.keys(enabled).filter((k) => enabled[k] && meta?.compare?.[k]?.status === 'failed')];
// 名前のうしろに、取れない理由を短く付ける（決まった言葉だけ）
export function feedText(key, meta) {
  const why = cleanLog(meta?.fetchLog)?.[key]?.why || meta?.compare?.[key]?.why;
  return WHY.test(why || '') ? `${key}（${whyText(why)}）` : key;
}
export function siteBase(s) {
  try { const u = new URL(String(s || '')); return u.protocol === 'https:' && !u.username && !u.password && !u.search && !u.hash ? (u.href.endsWith('/') ? u.href : u.href + '/') : null; } catch { return null; }
}

// 1回の見回り。get(相対パス) は公開中のファイルを Buffer で返す。戻り値：{ problems, notes }
export async function patrol({ root, get, now, commitAt, enabled, allowed }) {
  const problems = [], notes = [], missing = [];
  const list = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? list(join(d, e.name)) : e.isFile() ? [join(d, e.name)] : []));
  const files = list(root).map((f) => relative(root, f).split('\\').join('/')).sort(), want = (f) => readFileSync(join(root, f));
  let meta = null;
  try { meta = JSON.parse((await get('data/meta.json')).toString('utf8')); } catch { /* 下で知らせる */ }
  const h = staleHours(meta?.builtAt, now);
  if (h === null) problems.push('公開中のサイトの更新の時刻を読めない');
  else if (h > STALE_HOURS) problems.push(`最後の公開から ${Math.floor(h)} 時間たっている（ふだんは1時間ごと）`);
  const feeds = failingSources(meta, enabled, now).map((k) => feedText(k, meta));
  if (feeds.length) notes.push(`続けて取得できていない情報源：${feeds.join('、')}`);

  const top = await get('index.html').catch(() => null);
  if (!top) return { problems: [...problems, 'トップページを読めない'], notes };
  const [lv, wv] = [versionOf(top.toString('utf8')), versionOf(want('index.html').toString('utf8'))];
  if (lv !== wv) {
    // main を取り込んだ直後は、公開がまだのことがある。時間がたっても違うときだけ知らせる
    if (commitAt !== null && now - commitAt < DEPLOY_WAIT_HOURS * HOUR) notes.push('main の更新が、まだ公開に届いていない（次の回で確かめる）');
    else problems.push('公開中のサイトの部品の版が、main と違う');
    return { problems, notes };
  }
  // 部品と主なページは毎日、都道府県のページは7日で一巡
  const day = Math.floor(now / (24 * HOUR));
  const parts = files.filter((f) => ['.js', '.css'].includes(extname(f)) || f.startsWith('i18n/'));
  const pages = files.filter((f) => extname(f) === '.html' && (!/^welfare-pref-(\d\d)/.test(f) || Number(f.match(/^welfare-pref-(\d\d)/)[1]) % 7 === day % 7));
  const bad = { parts: [], pages: [] };
  for (const f of parts) { const b = await get(f).catch(() => null); if (!b) missing.push(f); else if (sha(b) !== sha(want(f))) bad.parts.push(f); }
  for (const f of pages) { const b = f === 'index.html' ? top : await get(f).catch(() => null); if (!b) { missing.push(f); continue; } const d = comparePage(b.toString('utf8'), want(f).toString('utf8'), allowed); if (d.length) bad.pages.push(`${f}（${d.join('・')}）`); }
  // 見回りのあいだに新しい版が公開されたら、比べ方が合わないので、今回は判定しない
  if (bad.parts.length || bad.pages.length || missing.length) {
    const again = await get('index.html').catch(() => null);
    if (again && versionOf(again.toString('utf8')) !== wv) return { problems, notes: [...notes, '見回りのあいだに新しい版が公開された（次の回で確かめる）'] };
  }
  const few = (l) => l.slice(0, 20).join('、') + (l.length > 20 ? ` ほか${l.length - 20}件` : '');
  if (bad.parts.length) problems.push(`main と中身が違う部品 ${bad.parts.length} 件：${few(bad.parts)}`);
  if (bad.pages.length) problems.push(`main と骨組みが違うページ ${bad.pages.length} 件：${few(bad.pages)}`);
  if (missing.length) problems.push(`読めなかったファイル ${missing.length} 件：${few(missing)}`);
  notes.push(`部品 ${parts.length} 件・ページ ${pages.length} 件を照らし合わせた`);
  return { problems, notes };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href && !restingHere('公開サイトの見回り')) {
  const base = siteBase(process.env.SITE_URL);
  let r;
  if (!base) r = { problems: ['リポジトリの変数 SITE_URL（https:// のアドレス）を確かめてください'], notes: [] };
  else {
    const src = readJson('scripts/allowed-sources.json');
    const pageHosts = new Set(src.pageLinks.map((x) => new URL(x.url).host)), lists = [src.linkHosts, src.directoryHosts, src.animalHosts].flat();
    const allowed = (h) => pageHosts.has(h) || lists.some((x) => h === x.host || (x.subdomains && h.endsWith('.' + x.host)));
    const get = async (f) => {
      const url = base + f.split('/').map(encodeURIComponent).join('/');
      try { return await fetchBytes(url, { timeoutMs: 20000 }); } catch { await new Promise((ok) => setTimeout(ok, 5000)); return fetchBytes(url, { timeoutMs: 20000 }); } // 一時的な不調のために、1回だけやり直す
    };
    let commitAt = null;
    try { commitAt = Number(execFileSync('git', ['log', '-1', '--format=%ct'], { encoding: 'utf8' }).trim()) * 1000 || null; } catch { /* 分からないときは待たない */ }
    const once = () => patrol({ root: resolve('_site'), get, now: Date.now(), commitAt, enabled: src.enabledFetchers, allowed });
    r = await once();
    // 一時的な不調で知らせないように、10分おいてもう一度確かめ、2回とも同じことが起きたときだけ知らせる
    if (r.problems.length) { console.log(`1回目：${r.problems.join('／')}（10分おいて、もう一度確かめる）`); await new Promise((ok) => setTimeout(ok, 600000)); r = await once(); }
  }
  const text = [...r.problems.map((x) => `【確認が必要】${x}`), ...r.notes].join('\n');
  console.log(text);
  for (const p of r.problems) console.log(`::error title=公開サイトの見回り::${p}`);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## 公開サイトの見回り\n${text.split('\n').map((x) => `- ${x}`).join('\n')}\n`);
  if (r.problems.length) { console.log('対応の手順：docs/OPERATIONS.md「公開サイトの見回り」'); process.exitCode = 1; }
}
