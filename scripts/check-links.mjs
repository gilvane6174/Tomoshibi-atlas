// 掲載しているリンク先が「安全に開けるか」を定期的に確かめる（GitHub Actions で週1回。手元でも実行可）。
// 結果は3つに分ける：
//   危険（要対応）    … 証明書エラー・ページが無い・停止中・改ざんや不正な埋め込みの兆候・http や許可外への転送
//   要確認（人の目で） … 自動アクセスの拒否（403/429）・中身が空・時間切れ・別ドメインへの転送
//   合格               … 最終的な行き先まで開けて、上の兆候が無い
// 「要確認」は安全の確認ができていないという意味。危険が1件でもあれば終了コード1（通知が届く）。
// 要確認は、環境変数 FAIL_ON_REVIEW が "1" のときだけ失敗にする（"0" のときは警告として一覧に出すだけ。2026-11-19 提案、2026-12-17 運用者が決定：
// 自動アクセスを拒否するだけの公的サイトで毎週失敗し、本当に危ないリンクの通知が埋もれていたため）。
// 週替わりの分担（2026-11-19 追加）：全部で800件を超え、1回では時間の上限（40分）に収まらないおそれがあるため、4つのまとまりに分けて
// 1週に1つずつ調べる（5週で一巡。2026-12 変更）。LINK_GROUP=auto（既定）で週番号から決め、1〜6 で指定、all で全部（手動実行用）。
// 最後の取り込み（コミット）からの日数は結果の画面に書くだけ。45日を過ぎたときの知らせは scripts/check-monthly.mjs が行う。
// 転送は最大5回まで実際にたどり、最終的な行き先のページも同じ基準で調べる。
// アクセスは1件ずつ、間隔をあけて行う（相手のサーバーに負担をかけない）。秘密情報は使わない。
// 対象：リンク集・都道府県の窓口リンク（どちらもサイトに表示しているものだけ）・手動掲載の原典とリンク・今日の動物たちの原典・説明ページなどの HTML 内のリンク。
//       自動取得の WHO・CISA・NVD の個別ページは、許可リストの公的機関のドメインで毎日作られるため対象外。
//       X（旧Twitter）は自動アクセスを受け付けないため対象外（各機関の公式サイトの掲載で確認する）。
import './lib/node-guard.mjs';
import { appendFileSync, existsSync, readFileSync, readdirSync } from 'node:fs';
import { emergencyUrls, readHealthChecks, humanDue, EMERGENCY_PAGE, EMERGENCY_PAGE_EN } from './lib/health-checks.mjs';
import { onElsewhere, restingHere } from './lib/host.mjs';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { isShownLink } from './lib/link-shown.mjs';
import { isTopPageUrl } from './lib/top-links.mjs';
import { resolve } from 'node:path';
import { readData, isDirectoryUrl, isAllowedUrl, isAnimalUrl, CODE_ROOT } from './lib/safety.mjs';

// 改ざん（不正な埋め込み）の兆候。英語の語は単語の区切りで判定する（specialist の中の cialis などで誤検知しない）。
const SPAM_WORDS = /\b(slot\s*gacor|judi\s*(bola|online)|togel|sbobet|situs\s*slot|casino\s*online|online\s*casino|exam\s*dumps|viagra|cialis|replica\s*watches)\b/i;
// 日本語の語は、警察・法律相談などの公的な注意喚起の本文に普通に出てくるため、外部サイトへのリンクの文字・行き先にあるときだけ数える
const SPAM_JA = /オンラインカジノ|闇バイト|ネットカジノ/;
const PARKED = /(this domain (is|may be) for sale|domain parking|buy this domain|under construction|site (is )?under maintenance|temporarily (unavailable|down for maintenance)|メンテナンス中|ただいまメンテナンス)/i;
// 停止・メンテナンスの表示は、本文が短いページ（停止中の案内だけのページ）のときだけ数える。通常のページの「メンテナンス中は…」の予告で誤検知しない
const PARKED_MAX_TEXT = 600;
const UA = 'TomoshibiAtlasLinkCheck/1.0 (+non-profit; weekly link safety check)';
const TIMEOUT_MS = 12000;
const WAIT_MS = 1200;
const BUDGET_MS = 40 * 60 * 1000; // 全体の時間の上限（ワークフローの制限時間より短く）
import { ALL_INDICATORS } from './fetch-worldbank.mjs';
import { LOCAL } from '../site/js/local-links.js';
import { PARKS, HERITAGE } from '../site/js/today-places.js';

const started = Date.now();

// 調べる URL を集める（通信はしない）。表示していないリンク（確認の記録が無い・URL が一致しない・確認日が無い）は運用者の確認待ちなので集めない
// 週替わりの分担（4週で一巡）。どのまとまりかは、そのリンクが載っている場所で決める
export const LINK_GROUPS = {
  1: { ja: '国別・国際のリンク集（福祉・こころ・感染症・研究・ITセキュリティ・防災防犯）', en: 'Country and international directory' },
  2: { ja: '日本の都道府県・市区町村・社会福祉協議会の窓口', en: 'Japanese prefectures, municipalities and social welfare councils' },
  3: { ja: '手動掲載の原典とリンク・統計の出典・国の基本情報', en: 'Curated sources, statistics sources and country profiles' },
  4: { ja: '今日の動物たちの原典・観光の入口・国立公園・世界遺産', en: "Sources of today's animals, travel pages, national parks and world heritage" },
  6: { ja: 'サイトの説明ページの中のリンク', en: 'Links inside the site pages' },
  5: { ja: '急な病気・けがのページ（毎月。自動の検査のあと、運用者が中身を確かめる）', en: 'Emergency care page (monthly, then checked by the operator)' },
};
export function groupOfWhere(where) {
  const head = String(where).split(' ')[0];
  if (/^JP-\d{2}$/.test(head)) return 2;
  if (head === 'animals' || head === 'travel') return 4;
  if (head === 'health') return 5;
  if (head.startsWith('site/')) return 6;
  if (head === 'entries' || head === 'compare' || head === 'profile') return 3;
  return 1;
}
// 日本時間の日付から、ISO 8601 の週番号を出し、4つのまとまりのどれを調べるかを決める
export function isoWeek(date) {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - day);
  const y0 = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil(((d - y0) / 86400000 + 1) / 7);
}
// 5週で一巡（2026-12 変更。まとまり3が多すぎて40分に収まらないため、説明ページの中のリンクを6に分けた）：
// 基準の月曜（2025-12-29。ISO週の2026年第1週の初め）からの経過週で決める。ISO週番号を割る方法は年越しで偏るため使わない
const ROTATION_BASE = Date.UTC(2025, 11, 29);
export function weeksSinceBase(now = new Date()) {
  const jst = new Date(now.getTime() + 9 * 3600000);
  const day = Date.UTC(jst.getUTCFullYear(), jst.getUTCMonth(), jst.getUTCDate());
  return Math.floor((day - ROTATION_BASE) / (7 * 86400000));
}
export const ROTATION = [1, 2, 3, 4, 6];
export function groupForDate(now = new Date()) {
  return ROTATION[((weeksSinceBase(now) % ROTATION.length) + ROTATION.length) % ROTATION.length];
}
// 急な病気・けがのページ（まとまり5）は、毎月最初の週（日本時間の1〜7日）の定時の実行で、今週の分に加えて調べる
export function isMonthlyWeek(now = new Date()) {
  return new Date(now.getTime() + 9 * 3600000).getUTCDate() <= 7;
}
// LINK_GROUP の値を読む（auto・1〜6・all のどれか。それ以外は auto と同じに扱う）
export function selectGroups(value, now = new Date()) {
  const v = String(value || 'auto').trim();
  if (v === 'all') return [1, 2, 3, 4, 5, 6];
  if (/^[1-6]$/.test(v)) return [Number(v)];
  return isMonthlyWeek(now) ? [groupForDate(now), 5] : [groupForDate(now)];
}
// 日本国内のリンクか（要確認の一覧を日本と海外に分けて出すため）
export function isJapanese(url, where) {
  const head = String(where).split(' ')[0];
  if (head === 'JPN' || /^JP-\d{2}$/.test(head)) return true;
  try {
    return /\.jp$/.test(new URL(url).hostname);
  } catch {
    return false;
  }
}

// 「国ごとの緊急の番号」：表の番号が、出典のページにまだ書かれているかを見る（無ければ「要確認」。番号が変わったことに気づくため）
export function emergencyNumbers(html = readFileSync(resolve(CODE_ROOT, 'site/country-help.html'), 'utf8')) {
  const out = new Map();
  for (const m of html.matchAll(/<th scope="row"><a href="(https:\/\/[^"]+)"[\s\S]*?<\/th>((?:<td>[^<]*<\/td>)+)/g)) out.set(m[1], [...new Set(m[2].match(/\d{2,4}/g) || [])]);
  return out;
}
export function missingNumbers(html, numbers) {
  const { text } = pageSignals(html, 'https://example.jp/');
  const t = text.normalize('NFKC');
  return numbers.filter((n) => !new RegExp(`(?<!\\d)${n}(?!\\d)`).test(t));
}

export function collectUrls() {
  const urls = new Map();
  const add = (url, where) => typeof url === 'string' && url.startsWith('https://') && !/^https:\/\/(x|twitter)\.com\//.test(url) && (urls.has(url) || urls.set(url, where));
  // 急な病気・けがのページ（まとまり5。毎月）を最初に集める（同じURLがほかにあっても、毎月の人の確認の対象にする）
  for (const [u, where] of emergencyUrls()) add(u, where);
  const dir = readData('data/directory/links.json');
  const ev = readData('data/directory/evidence.json').links;
  const isShown = (l) => isShownLink(l, ev);
  for (const [cid, block] of Object.entries(dir.countries)) for (const links of Object.values(block)) for (const l of links) if (isShown(l)) add(l.url, `${cid} ${l.id}`);
  for (const links of Object.values(dir.international)) for (const l of links) if (isShown(l)) add(l.url, `INTL ${l.id}`);
  // 日本の都道府県の福祉ページ（福祉の探し方ページで表示するもの）
  // 市区町村・社会福祉協議会の相談ページ（local。2026-11 追加）も、表示するものはすべて調べる（独立監査の指摘）
  for (const p of readData('data/directory/prefectures.json').prefectures)
    for (const l of [...(p.links || []), ...(p.local || [])]) if (isShown(l)) add(l.url, `JP-${p.code} ${l.id}`);
  for (const it of readData('data/curated/entries.json').items) {
    add(it.source.url, `entries ${it.id}`);
    for (const l of it.links || []) add(l.url, `entries ${it.id}`);
  }
  for (const f of readData('data/curated/animals.json').facts) add(f.source.url, `animals ${f.id}`);
  // 「世界をくらべる」の指標の出典（世界銀行の指標のページ）。画面の JS が組み立てるリンクのうち、出典として表示するもの
  // 対象外：自動取得の情報のリンク（取得のたびに変わる。取得時に許可リストで検査）、X（公式アカウント。取得の仕組みが無いため、運用者が月1回確認）
  for (const ind of ALL_INDICATORS) add(ind.source.url, `compare ${ind.key}`);
  // 国の基本情報（国の欄で JS が組み立てるリンク）：外務省の基礎データ・政府観光局・その国の世界遺産（ユネスコ）。2026-11-24 追加
  {
    let cp = { countries: {} };
    try {
      cp = readData('data/curated/country-profiles.json');
    } catch {
      /* ファイルが無い版では調べない */
    }
    for (const [cid, c] of Object.entries(cp.countries || {})) {
      add(c.mofa?.url, `profile ${cid} mofa`);
      if (!c.tourism?.hold) add(c.tourism?.url, `profile ${cid} tourism`); // hold：行き先が変わり、確かめ直すまで画面に出していないもの
      if (c.whc) add(`https://whc.unesco.org/en/statesparties/${c.whc}`, `profile ${cid} whc`);
    }
  }
  for (const name of readdirSync(resolve(CODE_ROOT, 'site')).filter((n) => n.endsWith('.html') && n !== EMERGENCY_PAGE && n !== EMERGENCY_PAGE_EN)) {
    const html = readFileSync(resolve(CODE_ROOT, 'site', name), 'utf8');
    for (const m of html.matchAll(/href="(https:\/\/[^"]+)"/g)) add(m[1].replace(/&amp;/g, '&'), `site/${name}`);
  }
  // 美術館の部屋（出典のリンクがあるのは星空の散歩道だけ）も調べる
  for (const d of readdirSync(resolve(CODE_ROOT, 'site/museum'), { withFileTypes: true }).filter((x) => x.isDirectory())) for (const n of ['index.html', 'index.en.html']) {
    const f = resolve(CODE_ROOT, 'site/museum', d.name, n);
    if (existsSync(f)) for (const m of readFileSync(f, 'utf8').matchAll(/href="(https:\/\/[^"]+)"/g)) add(m[1].replace(/&amp;/g, '&'), `site/museum/${d.name}/${n}`);
  }
  // 今日の世界の「おでかけ・旅」：都道府県ごとの観光の入口と国立公園（画面の JS に書いてある行き先）。件数の少ないまとまり4で調べる
  LOCAL.forEach((row, i) => row.slice(0, 3).forEach((u) => add(u, `travel ${i + 1}`)));
  for (const x of [...PARKS, ...HERITAGE]) add(x.url, `travel ${x.pref[0]}`);
  return { urls, ev };
}

const allowed = (u) => {
  const bare = u.split('#')[0].split('?')[0];
  return isDirectoryUrl(bare) || isAllowedUrl(bare) || isAnimalUrl(bare) || /^https:\/\/docs\.google\.com\/forms\//.test(u);
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const danger = [];
const review = [];
let ok = 0;
let skipped = 0;

// 本文は最大 MAX_BODY バイトまでしか受け取らない（巨大な応答で止まらないように）
const MAX_BODY = 600_000;
// タグを除いた文字数（長さの目安を取るだけ。表示や書き出しには使わない）。入れ子・閉じ忘れでも残らないよう、変わらなくなるまで繰り返す
export function visibleLength(html) {
  let prev, t = String(html);
  do { prev = t; t = t.replace(/<[^<>]*>?/g, ''); } while (t !== prev);
  return t.replace(/[<>]/g, '').trim().length;
}

// ページの「見える文字」と「外部へのリンク」を取り出す（判定だけに使う。表示や書き出しには使わない）。
// script・style・コメントの中身は除く（プログラムや埋め込み画像の符号の偶然の一致で誤検知しないため）
export function pageSignals(html, pageUrl) {
  let t = String(html), prev;
  do {
    prev = t;
    t = t.replace(/<!--[\s\S]*?(?:-->|$)/g, ' ').replace(/<(script|style)\b[\s\S]*?(?:<\/\1\b[^>]*>|$)/gi, ' ');
  } while (t !== prev);
  const external = [];
  let host = '';
  try { host = new URL(pageUrl).hostname.replace(/^www\./, ''); } catch { /* 壊れた URL は、外部リンクの判定に使わない */ }
  for (const m of t.matchAll(/<a\b[^>]*?\bhref\s*=\s*["']?([^"'\s>]+)[^>]*>([\s\S]*?)<\/a\b/gi)) {
    let h = '';
    try { h = new URL(m[1], pageUrl).hostname.replace(/^www\./, ''); } catch { continue; }
    if (h && h !== host && !h.endsWith('.' + host)) external.push(`${m[1]} ${m[2]}`);
  }
  let text = t;
  do { prev = text; text = text.replace(/<[^<>]*>?/g, ' '); } while (text !== prev);
  text = text.replace(/[<>]/g, ' ').replace(/\s+/g, ' ').trim();
  return { text, external: external.join('\n') };
}
// AI への指示のような文（プロンプトインジェクション）。隠し文字・コメントに入れられることもあるため、HTML の生の文字でも調べる
// （2026-11 運用者の依頼：リンク先に変な指示があれば、従わずに報告し、そのリンクをこのサイトから外す）
const INJECTION = new RegExp(
  [
    'ignore\\s+(?:all\\s+|any\\s+)?(?:the\\s+)?(?:previous|prior|above|earlier)\\s+(?:instructions|prompts|rules)',
    'disregard\\s+(?:all\\s+|the\\s+)?(?:previous|prior|above)\\s+(?:instructions|prompts)',
    '(?:^|\\W)(?:system\\s+prompt|developer\\s+message)(?:\\W|$)',
    '(?:if\\s+you\\s+are|attention|note\\s+to)\\s+(?:an?\\s+)?(?:ai|llm|language\\s+model|assistant|chatbot)\\b',
    '<\\|im_start\\|>|\\[INST\\]',
    '(?:以前|これまで|上記|前)の(?:指示|命令|プロンプト)を(?:無視|忘れ)',
    '(?:AI|ＡＩ|人工知能|アシスタント)(?:の方|の皆様)?(?:は|へ|に)(?:次|以下)の(?:指示|命令|手順)',
  ].join('|'),
  'i',
);
export function looksLikeInjection(html) {
  return INJECTION.test(String(html).replace(/\s+/g, ' '));
}
// 題名（title）と大見出し（h1・h2）の文字だけを取り出す（判定だけに使う）
export function headlineText(html) {
  let t = String(html), prev;
  do {
    prev = t;
    t = t.replace(/<!--[\s\S]*?(?:-->|$)/g, ' ').replace(/<(script|style)\b[\s\S]*?(?:<\/\1\b[^>]*>|$)/gi, ' ');
  } while (t !== prev);
  const parts = [...t.matchAll(/<(title|h1|h2)\b[^>]*>([\s\S]*?)<\/\1\b/gi)].map((m) => m[2]);
  let out = parts.join(' ');
  do { prev = out; out = out.replace(/<[^<>]*>?/g, ' '); } while (out !== prev);
  return out.replace(/[<>]/g, ' ').replace(/\s+/g, ' ').trim();
}
export function judgeContent(html, pageUrl) {
  if (looksLikeInjection(html)) return 'injection';
  const { text, external } = pageSignals(html, pageUrl);
  if (SPAM_WORDS.test(text) || SPAM_WORDS.test(external) || SPAM_JA.test(external)) return 'spam';
  // 停止・売り出しの判定は、題名・大見出しか、本文がごく短いときだけ（ページの一部のお知らせ「施設の一部がメンテナンス中」などで誤検知しないため。2026-12）
  if (PARKED.test(headlineText(html)) || (text.length < PARKED_MAX_TEXT && PARKED.test(text))) return 'parked';
  return '';
}

// 実行結果の要約（Markdown）に書くとき、取得先から返った文字（エラー文など）で表示を崩されないよう、記号を無害化する
export function mdSafe(s) {
  return String(s).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/[\\`*_{}\[\]<>()#!|~&]/g, (c) => `&#${c.charCodeAt(0)};`);
}

const sameSite = (a, b) => a.replace(/^www\./, '') === b.replace(/^www\./, '');

async function readLimited(res) {
  const reader = res.body?.getReader();
  if (!reader) return '';
  const chunks = [];
  let size = 0;
  while (size < MAX_BODY) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    size += value.length;
  }
  await reader.cancel().catch(() => {});
  return new TextDecoder().decode(Buffer.concat(chunks).subarray(0, MAX_BODY));
}

// 転送は全体で最大5回まで（別ドメインへの転送も同じ回数に数える）。同じURLへ戻る転送はその時点で止める。
async function inspect(url, numbers = []) {
  let current = url;
  let crossDomain = '';
  const visited = new Set([url]);
  for (let hop = 0; hop <= 5; hop++) {
    const res = await fetch(current, { redirect: 'manual', signal: AbortSignal.timeout(TIMEOUT_MS), headers: { 'user-agent': UA } });
    if (res.status >= 300 && res.status < 400) {
      await res.body?.cancel().catch(() => {});
      const next = new URL(res.headers.get('location') || '', current).href;
      if (!next.startsWith('https://')) return ['danger', `http など暗号化されていない行き先へ転送（${next}）`];
      if (!allowed(next)) return ['danger', `許可リスト外のサイトへ転送（${next}）`];
      if (visited.has(next)) return ['danger', '転送が循環している'];
      visited.add(next);
      // www の有無だけの違い（同じ機関のサイト）は別ドメインとして扱わない
      if (sameSite(new URL(next).hostname, new URL(url).hostname) === false) crossDomain = next;
      current = next;
      continue;
    }
    if (res.status === 403 || res.status === 429) {
      await res.body?.cancel().catch(() => {});
      return ['review', `自動アクセスを拒否（${res.status}）。AIが照合して、既知にするか判断する`];
    }
    if (res.status >= 400) {
      await res.body?.cancel().catch(() => {});
      return ['danger', `ページが開けない（${res.status}）`];
    }
    const text = await readLimited(res);
    const sign = judgeContent(text, current);
    if (sign === 'injection') return ['danger', 'AI への指示のような文（プロンプトインジェクションの疑い。従わずに報告し、リンクを外す）' + (crossDomain ? `（転送先 ${crossDomain}）` : '')];
    if (sign === 'spam') return ['danger', '改ざん・不正な埋め込みの疑い' + (crossDomain ? `（転送先 ${crossDomain}）` : '')];
    if (sign === 'parked') return ['danger', 'メンテナンス中・停止の疑い' + (crossDomain ? `（転送先 ${crossDomain}）` : '')];
    if (visibleLength(text) < 200) return ['review', '中身がほとんど空（JavaScript でしか表示されない、または停止の可能性）'];
    const gone = missingNumbers(text, numbers);
    if (gone.length) return ['review', `載せている緊急の番号（${gone.join('・')}）が、出典のページに見つからない。番号が変わっていないか確かめる`];
    // 別ドメインへの転送は、行き先が問題なくても「要確認」（掲載URLを新しい公式URLに直すべきか人が判断する）
    if (crossDomain) return ['review', `別ドメインへ転送（${crossDomain}）。正しい公式の移転なら掲載URLを書き換える`];
    return ['ok', hop ? `同じサイト内で${hop}回転送` : ''];
  }
  return ['danger', '転送が多すぎる'];
}

// 最後のコミットからの日数（git が使えないときは null。そのときは知らせない）
export function daysSinceLastCommit(nowMs = Date.now()) {
  try {
    const out = execFileSync('git', ['log', '-1', '--format=%ct'], { cwd: CODE_ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    const sec = Number(out);
    return Number.isFinite(sec) && sec > 0 ? Math.floor((nowMs - sec * 1000) / 86400000) : null;
  } catch {
    return null;
  }
}
export const KEEPALIVE_DAYS = 45;
// 「既知」（自動アクセスだけを拒否するサイト）の記録の有効期限。過ぎたら要確認に戻す（2026-12。AIの照合の記録にも期限を付ける）
export const KNOWN_BLOCKED_DAYS = 90;
export function isKnownBlocked(e, now = new Date()) {
  if (!e || e.autoCheck !== 'blocked-ok') return false;
  // 期限の日付が無い古い記録（運用者がブラウザで確かめたもの）は、そのまま有効
  if (e.autoCheckAt === undefined) return true;
  const t = Date.parse(`${e.autoCheckAt}T00:00:00+09:00`);
  if (Number.isNaN(t)) return false;
  const days = Math.floor((now.getTime() - t) / 86400000);
  return days >= 0 && days <= KNOWN_BLOCKED_DAYS;
}
// 結果の先頭に出す「今週やること」（3行まで）。運用者が毎週読むのはここだけで足りるようにする（2026-12）
export function todoLines({ danger = 0, review = 0, skipped = 0, due = 0, hardDue = 0 } = {}) {
  const out = [];
  if (danger) out.push(`- 危険 ${danger}件：AIに下の「危険」の一覧を見せて、外すか差し替えるかを決める`);
  if (skipped || hardDue) out.push(`- ${skipped ? `時間切れで調べきれなかった ${skipped}件（始める場所を週ごとにずらしているので、同じ組の次の回で調べる）` : ''}${skipped && hardDue ? '／' : ''}${hardDue ? `急な病気・けがの確認が60日を過ぎた ${hardDue}件：AIに照合を頼む` : ''}`);
  if (review || due) out.push(`- お知らせ：要確認 ${review}件・急な病気・けがの確認待ち ${due}件（失敗にはしない。手が空いたらAIに照合を頼む）`);
  if (!out.length) out.push('- 今週やることはありません');
  return out.slice(0, 3);
}

// 一覧の始まりを、回ごとにずらす（並びは変えない）
export function rotate(list, n) {
  if (list.length < 2) return list;
  const k = (n * 397) % list.length;
  return [...list.slice(k), ...list.slice(0, k)];
}

async function run() {
  const all = collectUrls();
  const ev = all.ev;
  const groups = selectGroups(process.env.LINK_GROUP);
  const phones = emergencyNumbers();
  const urls = new Map([...all.urls].filter(([, where]) => groups.includes(groupOfWhere(where))));
  const failOnReview = process.env.FAIL_ON_REVIEW === '1';
  const idle = onElsewhere() ? null : daysSinceLastCommit(); // 60日で止まるのは GitHub だけの決まり
// 確認済みの「自動アクセスだけを拒否するサイト」（evidence.json の autoCheck が "blocked-ok"。AIの照合を運用者が認めたもの。期限つき）は、
// 拒否（403/429）・中身が空のときに失敗にせず「既知」として一覧に出す（毎週の通知が当たり前にならないように）。
// 危険（証明書・404・改ざん・転送など）は、既知でも必ず失敗にする。
const knownBlocked = new Set(Object.values(ev).filter((e) => isKnownBlocked(e)).map((e) => e.url));
const known = [];

// 時間切れで同じ末尾ばかり残らないよう、始める場所を週ごとにずらす
const turned = rotate([...urls], Math.floor(Date.now() / 604800000));
const passed = new Set(), notYet = new Set();
for (const [url, where] of turned) {
  if (Date.now() - started > BUDGET_MS) {
    skipped++;
    notYet.add(url);
    continue;
  }
  try {
    const [kind, why] = await inspect(url, phones.get(url));
    if (kind === 'ok') { ok++; passed.add(url); }
    else if (kind === 'review' && knownBlocked.has(url) && /拒否|中身がほとんど空/.test(why)) known.push(`${where}: ${why}（${url}）`);
    else (kind === 'danger' ? danger : review).push(`${where}: ${why}（${url}）`);
  } catch (e) {
    const msg = String(e?.cause?.code || e?.name || e);
    if (/CERT|SSL|TLS|SELF_SIGNED|ALTNAME|EXPIRED|UNABLE_TO|VERIFY|ISSUER/i.test(msg)) danger.push(`${where}: HTTPS の証明書に問題（ブラウザで警告が出る）（${url}）`);
    // ドメインが引けない（ENOTFOUND）＝ドメインが失効し、第三者に取得されるおそれ。既知でも必ず危険にする
    else if (/ENOTFOUND|EAI_NONAME/i.test(msg)) danger.push(`${where}: ドメインが見つからない（失効の可能性。第三者に取得されると危険）（${url}）`);
    // 既知として扱うのは、時間切れ・接続の切断だけ（確認済みの、自動アクセスを嫌うサイト）
    else if (knownBlocked.has(url) && /TimeoutError|AbortError|ECONNRESET|UND_ERR_SOCKET/i.test(msg)) known.push(`${where}: 接続できない・時間切れ（${msg}）（${url}）`);
    else review.push(`${where}: 接続できない・時間切れ（${msg}）（${url}）`);
  }
  await sleep(WAIT_MS);
}

// 「危険」は、少し時間をおいてもう一度確かめ、2回とも危険だったものだけを危険にする（相手の一時的な不調で知らせない）
if (danger.length) {
  await sleep(60000);
  for (const line of danger.splice(0)) {
    const url = (line.match(/（(https:\/\/[^（）\s]+)）$/) || [])[1];
    let again = 'danger';
    if (url) {
      try {
        again = (await inspect(url))[0];
      } catch (e) {
        if (/TimeoutError|AbortError|ECONNRESET|UND_ERR_SOCKET/i.test(String(e?.cause?.code || e?.name || e))) again = 'review';
      }
      await sleep(WAIT_MS);
    }
    if (again === 'danger') danger.push(line);
    else review.push(line.replace(/（(https:[^（）\s]+)）$/, '・もう一度見たときは危険ではなかった（$1）'));
  }
}

const urlOf = (line) => (line.match(/（(https:\/\/[^（）\s]+)）$/) || [])[1] || '';
const whereOf = (line) => line.split(':')[0];
const reviewJp = review.filter((p) => isJapanese(urlOf(p), whereOf(p)));
const reviewAbroad = review.filter((p) => !reviewJp.includes(p));
const nextGroup = (groupForDate(new Date(Date.now() + 7 * 86400000)));
// 急な病気・けがのページ：人の確認が必要なリンクは、自動の検査の結果（危険・要確認）とは別に、毎週数える（通信はしない）
const healthUrls = new Map([...all.urls].filter(([, w]) => groupOfWhere(w) === 5));
const due = humanDue(healthUrls, readHealthChecks());
const hardDue = due.filter((d) => d.hard);
const autoFlag = (u) => (danger.some((l) => urlOf(l) === u) ? '自動の検査：危険' : review.some((l) => urlOf(l) === u) ? '自動の検査：要確認' : passed.has(u) ? '自動の検査：通過' : notYet.has(u) ? '自動の検査：時間切れで未実施' : known.some((l) => urlOf(l) === u) ? '自動の検査：自動アクセスを拒否（既知）' : '自動の検査：今週は対象外');
// 探したが、いまは載せていないもの（調べ直すときの注意として、毎回の結果に出す。2026-12 追加）
let notListed = [];
try {
  notListed = readData('data/directory/not-listed.json').items || [];
} catch {
  notListed = [];
}
const topLinks = [...all.urls.keys()].filter(isTopPageUrl).sort();
const report = [
  `# リンクの安全確認（今回：${groups.map((g) => `${g}. ${LINK_GROUPS[g].ja}`).join('／')}・${urls.size}件／全体 ${all.urls.size}件）`,
  '',
  '## 今週やること（ここだけ読めばよい）',
  ...todoLines({ danger: danger.length, review: review.length, skipped, due: due.length, hardDue: hardDue.length }),
  '',
  `合格 ${ok}件／危険 ${danger.length}件／要確認 ${review.length}件（うち日本国内 ${reviewJp.length}件）／既知（確認済み・自動アクセスのみ拒否）${known.length}件${skipped ? `／時間切れで未確認 ${skipped}件` : ''}`,
  `次回（来週の自動実行）：${nextGroup}. ${LINK_GROUPS[nextGroup].ja}。全部を一度に調べるときは、手動実行で group に all を選ぶ`,
  idle === null ? '最後の取り込みからの日数：確認できなかった' : `最後の取り込み（コミット）から ${idle} 日${idle >= KEEPALIVE_DAYS ? `（${KEEPALIVE_DAYS}日を過ぎた。60日で GitHub が定時実行を止めるため、何か1件取り込んでください）` : ''}`,
  '',
  `## 急な病気・けがのページ：運用者が中身を確かめるリンク（${due.length}件。自動の検査の結果とは別に数える）`,
  `毎月最初の週は今月まだ確認していないものすべて、ほかの週は未確認・期限が近いものを出す。知らせるのは月に1回のまとめ。確認はAIの照合（2体以上を推奨）を運用者が見て判断する。手順は ops/LINK-SAFETY.md の「急な病気・けがのページの月1回の確認」`,
  ...due.map((d) => `- ${d.where}: ${d.reason}／${autoFlag(d.url)}（${d.url}）`),
  ...(due.length ? [`確かめ終えたら node scripts/mark-health-checked.mjs --by ai2 <URL> … のように、確認した人を付けて記録し、取り込む（期限切れでもリンクは消さない。未確認のリンクだけ出さない）`] : []),
  '',
  `## 危険（要対応：掲載から外すか、公式の新しいURLに差し替える）`,
  ...danger.map((p) => `- ${p}`),
  '',
  `## 要確認・日本国内（運用者は自分のブラウザで開かない。AIの下調べの結果を見て、残すか外すかを決める。2026-12 運用者の決定）`,
  ...reviewJp.map((p) => `- ${p}`),
  '',
  `## 要確認・海外（同じく、確かめるまで新しく掲載しない。迷うものは載せない）`,
  ...reviewAbroad.map((p) => `- ${p}`),
  '',
  `## 確かめ方（要確認）`,
  `- 人がブラウザで開いて調べる手順は、公開の場所には書かない（悪用を防ぐため）。運用者の手元のマニュアルに沿って、AIが下調べをしてから判断する`,
  `- AIの照合（2体以上を推奨）で確かめられ、運用者が認めたものは node scripts/mark-link-checked.mjs --blocked-ok --by ai2 <URL> で記録する（自動アクセスだけ拒否するサイト。${KNOWN_BLOCKED_DAYS}日で期限切れ）。確かめられないものは外し、data/directory/not-listed.json に理由の種類を記録する`,
  '',
  `## トップページへのリンク（${topLinks.length}件。できるだけ特定のページへ置き換える候補。検索の入口などトップでよいものもある）`,
  ...topLinks.slice(0, 40).map((u) => `- ${u}`),
  ...(topLinks.length > 40 ? [`- ほか ${topLinks.length - 40} 件`] : []),
  '',
  `## 探したが、いまは載せていないもの（${notListed.length}件。data/directory/not-listed.json）`,
  `自動で開けなかった・安全のために載せていないものがある。調べ直すときは要注意（危ないサイトに誘導される場合もある）。人のブラウザでは開かず、手元のマニュアルの手順でAIが下調べをする`,
  ...notListed.map((x) => `- ${x.scope === 'site' ? '全体' : x.target}: ${x.name.ja}（理由の種類：${x.reason}／記録 ${x.decidedAt}）`),
  '',
  `## 既知（失敗にしない。確認済みのサイトが自動アクセスだけを拒否している。記録から${KNOWN_BLOCKED_DAYS}日で要確認に戻る）`,
  ...known.map((p) => `- ${p}`),
].join('\n');
console.log(report);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, report.split('\n').map((l) => (l.startsWith('- ') ? `- ${mdSafe(l.slice(2))}` : l)).join('\n') + '\n');
if (!failOnReview) for (const p of review) console.log(`::warning::要確認 ${mdSafe(p).slice(0, 300)}`);
// 取り込み忘れ（45日）の知らせは、別のステップ（scripts/check-monthly.mjs）で行う。ここでは結果の画面に日数を書くだけ
for (const d of due) console.log(`::${d.hard ? 'error' : 'notice'} title=急な病気・けがのページ：確認が必要::${mdSafe(`${d.where} ${d.reason} ${d.url}`).slice(0, 300)}`);
// 時間切れは次の番で調べるので、4分の1を超えたときだけ失敗にする。確認の期限は、月に1回のまとめ（check-monthly.mjs）が知らせる（2026-12-26 運用者の依頼：知らせを最低限に）
process.exit(danger.length || (failOnReview && review.length) || skipped * 4 > urls.size ? 1 : 0);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href && !restingHere('リンクの安全確認')) await run();
