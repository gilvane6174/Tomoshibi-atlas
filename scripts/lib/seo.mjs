// 検索エンジン向けの付帯ファイル（robots.txt / sitemap.xml）と、脆弱性の連絡先（security.txt）を作る。
// 公開URLは GitHub のリポジトリ変数 SITE_URL（例: https://<ユーザー名>.github.io/Tomoshibi-atlas/）から読む。
// 未設定・不正な値のときは、絶対URLが必要なもの（canonical・sitemap）を作らない（推測でURLを書かない）。
import { readdirSync, readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

export function parseSiteUrl(raw) {
  if (!raw) return null;
  let u;
  try {
    u = new URL(raw);
  } catch {
    return null;
  }
  if (u.protocol !== 'https:' || u.username || u.password || u.port || u.search || u.hash) return null;
  if (!/^[a-z0-9.-]+$/.test(u.hostname)) return null;
  return u.href.endsWith('/') ? u.href : u.href + '/';
}

const VERIFY = /^[A-Za-z0-9_-]{10,100}$/;
const PAIR_EXTRA = {};
// 日本語だけのページ（日本の制度・窓口の案内）。canonical と og:url を自分自身に付ける
// 2026-12-17：英語版ができたページを外し、日本語だけのページ（都道府県別）だけにした（日英の組があるページは組の扱いが先に効く）
const JA_ONLY = new Set(['welfare-pref.html']);
const PAGES = [
  ['index.html', '', 'ja'],
  ['index.html', '?lang=en', 'en'],
  ['about.html', 'about.html', 'ja'],
  ['about.en.html', 'about.en.html', 'en'],
  ['security-basics.html', 'security-basics.html', 'ja'],
  ['security-basics.en.html', 'security-basics.en.html', 'en'],
  ['archive.html', 'archive.html', 'ja'],
  ['archive.en.html', 'archive.en.html', 'en'],
  ['welfare-guide.html', 'welfare-guide.html', 'ja'],
  ['welfare-guide.en.html', 'welfare-guide.en.html', 'en'],
  ['compare.html', 'compare.html', 'ja'],
  ['compare.en.html', 'compare.en.html', 'en'],
  ['today.html', 'today.html', 'ja'], // 2026-12-23：今日の世界
  ['today.en.html', 'today.en.html', 'en'],
  ['weekly.html', 'weekly.html', 'ja'],
  ['weekly.en.html', 'weekly.en.html', 'en'],
  ['updates.html', 'updates.html', 'ja'],
  ['updates.en.html', 'updates.en.html', 'en'],
  ['site-security.html', 'site-security.html', 'ja'],
  ['site-security.en.html', 'site-security.en.html', 'en'],
  ['welfare-pref.html', 'welfare-pref.html', 'ja'],
  ['welfare-pref.en.html', 'welfare-pref.en.html', 'en'],
  ['crime-prevention.html', 'crime-prevention.html', 'ja'],
  ['crime-prevention.en.html', 'crime-prevention.en.html', 'en'],
  ['data-leak.html', 'data-leak.html', 'ja'],
  ['data-leak.en.html', 'data-leak.en.html', 'en'],
  ['disability-services.html', 'disability-services.html', 'ja'],
  ['disability-services.en.html', 'disability-services.en.html', 'en'],
  ['family-support.html', 'family-support.html', 'ja'],
  ['family-support.en.html', 'family-support.en.html', 'en'],
  ['emergency-care.html', 'emergency-care.html', 'ja'],
  ['emergency-care.en.html', 'emergency-care.en.html', 'en'],
  ['life-support.html', 'life-support.html', 'ja'],
  ['life-support.en.html', 'life-support.en.html', 'en'],
  ['troubles.html', 'troubles.html', 'ja'],
  ['troubles.en.html', 'troubles.en.html', 'en'],
  ['safety.html', 'safety.html', 'ja'],
  ['safety.en.html', 'safety.en.html', 'en'],
  ['world-heritage.html', 'world-heritage.html', 'ja'],
  ['world-heritage.en.html', 'world-heritage.en.html', 'en'],
  ['learning.html', 'learning.html', 'ja'],
  ['learning.en.html', 'learning.en.html', 'en'],
  ['english-words.html', 'english-words.html', 'ja'],
  ['english-words.en.html', 'english-words.en.html', 'en'],
  ['it-words.html', 'it-words.html', 'ja'],
  ['it-words.en.html', 'it-words.en.html', 'en'],
  ['psychology-words.html', 'psychology-words.html', 'ja'],
  ['psychology-words.en.html', 'psychology-words.en.html', 'en'],
  ['not-listed.html', 'not-listed.html', 'ja'],
  ['not-listed.en.html', 'not-listed.en.html', 'en'],
  ['sources.html', 'sources.html', 'ja'], // 出典と利用条件・使うときの注意事項
  ['sources.en.html', 'sources.en.html', 'en'],
  ['notes.html', 'notes.html', 'ja'],
  ['notes.en.html', 'notes.en.html', 'en'],
  ['seasons.html', 'seasons.html', 'ja'], // 季節の絵を全部見る（2026-12-30）
  ['seasons.en.html', 'seasons.en.html', 'en'],
  ['connections.html', 'connections.html', 'ja'],
  ['connections.en.html', 'connections.en.html', 'en'],
  // 2026-12-17：電気もネットもない日の知識（オフライン・サバイバル）
  ['offline-survival.html', 'offline-survival.html', 'ja'],
  ['offline-survival.en.html', 'offline-survival.en.html', 'en'],
  // 2026-12-17：文明リスタート・ノート（もしも文明が止まったら）
  ['restart-notes.html', 'restart-notes.html', 'ja'],
  ['restart-notes.en.html', 'restart-notes.en.html', 'en'],
  ['bousai-pocket.html', 'bousai-pocket.html', 'ja'],
  ['bousai-pocket.en.html', 'bousai-pocket.en.html', 'en'],
  // 2026-12-17：目的から探す・人生の再建ノート・知らないと受けられない支援・ともしび道具箱・食の安全・こころの応急手当
  ['start.html', 'start.html', 'ja'],
  ['start.en.html', 'start.en.html', 'en'],
  ['life-restart.html', 'life-restart.html', 'ja'],
  ['life-restart.en.html', 'life-restart.en.html', 'en'],
  ['hidden-support.html', 'hidden-support.html', 'ja'],
  ['hidden-support.en.html', 'hidden-support.en.html', 'en'],
  ['toolkit.html', 'toolkit.html', 'ja'],
  ['toolkit.en.html', 'toolkit.en.html', 'en'],
  ['food-safety.html', 'food-safety.html', 'ja'],
  ['food-safety.en.html', 'food-safety.en.html', 'en'],
  ['kokoro-care.html', 'kokoro-care.html', 'ja'],
  ['kokoro-care.en.html', 'kokoro-care.en.html', 'en'],
  // 2026-12-17：災害と多様な人々・情報の真偽・人を操る仕組み・社会との距離・支える人を支える・大切なものを失ったあと・人類の知識保管庫・文明の裏側
  ['disaster-diversity.html', 'disaster-diversity.html', 'ja'],
  ['disaster-diversity.en.html', 'disaster-diversity.en.html', 'en'],
  ['info-check.html', 'info-check.html', 'ja'],
  ['info-check.en.html', 'info-check.en.html', 'en'],
  ['manipulation.html', 'manipulation.html', 'ja'],
  ['manipulation.en.html', 'manipulation.en.html', 'en'],
  ['own-pace.html', 'own-pace.html', 'ja'],
  ['own-pace.en.html', 'own-pace.en.html', 'en'],
  ['caregivers.html', 'caregivers.html', 'ja'],
  ['caregivers.en.html', 'caregivers.en.html', 'en'],
  ['after-loss.html', 'after-loss.html', 'ja'],
  ['after-loss.en.html', 'after-loss.en.html', 'en'],
  ['knowledge-archive.html', 'knowledge-archive.html', 'ja'],
  ['knowledge-archive.en.html', 'knowledge-archive.en.html', 'en'],
  ['behind-civilization.html', 'behind-civilization.html', 'ja'],
  ['behind-civilization.en.html', 'behind-civilization.en.html', 'en'],
  // 2026-12-17：新ページ9つ
  ['if-world-stopped.html', 'if-world-stopped.html', 'ja'],
  ['if-world-stopped.en.html', 'if-world-stopped.en.html', 'en'],
  ['earth-history.html', 'earth-history.html', 'ja'],
  ['earth-history.en.html', 'earth-history.en.html', 'en'],
  ['why-mistakes.html', 'why-mistakes.html', 'ja'],
  ['why-mistakes.en.html', 'why-mistakes.en.html', 'en'],
  ['ai-and-life.html', 'ai-and-life.html', 'ja'],
  ['ai-and-life.en.html', 'ai-and-life.en.html', 'en'],
  ['cycles-of-harm.html', 'cycles-of-harm.html', 'ja'],
  ['cycles-of-harm.en.html', 'cycles-of-harm.en.html', 'en'],
  ['invisible-inequalities.html', 'invisible-inequalities.html', 'ja'],
  ['invisible-inequalities.en.html', 'invisible-inequalities.en.html', 'en'],
  ['human-rights-history.html', 'human-rights-history.html', 'ja'],
  ['human-rights-history.en.html', 'human-rights-history.en.html', 'en'],
  ['unfinished-problems.html', 'unfinished-problems.html', 'ja'],
  ['unfinished-problems.en.html', 'unfinished-problems.en.html', 'en'],
  ['everyday-life-world.html', 'everyday-life-world.html', 'ja'],
  ['everyday-life-world.en.html', 'everyday-life-world.en.html', 'en'],
  // 2026-12-26：国ごとの緊急の番号・日本に来た人へ
  ['country-help.html', 'country-help.html', 'ja'],
  ['country-help.en.html', 'country-help.en.html', 'en'],
  ['japan-guide.html', 'japan-guide.html', 'ja'],
  ['japan-guide.en.html', 'japan-guide.en.html', 'en'],
  ['midnight-harbor.html', 'midnight-harbor.html', 'ja'], // 夜の港
  ['midnight-harbor.en.html', 'midnight-harbor.en.html', 'en'],
];
// 英語版と日本語版の組（canonical・hreflang 用）。2026-11 に追加したページも同じ形
// world3d は検索に出さない（noindex）ので、サイトマップ（PAGES）には入れず、組だけ作る
// 2026-12-11：急な病気・けが（emergency-care）と安全に暮らす（safety）に英語版を追加
// 2026-12-16：情報・セキュリティのことば（it-words）と心理学のことば（psychology-words）を追加
// 2026-12-12：防犯・情報漏えい・障がい福祉・ひとり親・暮らしの相談の5ページに英語版を追加
for (const n of ['today', 'weekly', 'updates', 'site-security', 'world3d', 'world-heritage', 'learning', 'english-words', 'it-words', 'psychology-words', 'connections', 'not-listed', 'sources', 'notes', 'seasons', 'troubles', 'emergency-care', 'safety', 'crime-prevention', 'data-leak', 'disability-services', 'family-support', 'life-support', 'offline-survival', 'restart-notes', 'start', 'life-restart', 'hidden-support', 'toolkit', 'food-safety', 'kokoro-care', 'disaster-diversity', 'info-check', 'manipulation', 'own-pace', 'caregivers', 'after-loss', 'knowledge-archive', 'behind-civilization', 'if-world-stopped', 'earth-history', 'why-mistakes', 'ai-and-life', 'cycles-of-harm', 'invisible-inequalities', 'human-rights-history', 'unfinished-problems', 'everyday-life-world', 'bousai-pocket', 'country-help', 'japan-guide', 'midnight-harbor']) {
  PAIR_EXTRA[`${n}.html`] = [`${n}.html`, `${n}.en.html`];
  PAIR_EXTRA[`${n}.en.html`] = [`${n}.html`, `${n}.en.html`];
}
const PAIRS_BASE = { 'index.html': ['', '?lang=en'], 'about.html': ['about.html', 'about.en.html'], 'about.en.html': ['about.html', 'about.en.html'], 'security-basics.html': ['security-basics.html', 'security-basics.en.html'], 'security-basics.en.html': ['security-basics.html', 'security-basics.en.html'], 'welfare-guide.html': ['welfare-guide.html', 'welfare-guide.en.html'], 'welfare-guide.en.html': ['welfare-guide.html', 'welfare-guide.en.html'], 'compare.html': ['compare.html', 'compare.en.html'], 'compare.en.html': ['compare.html', 'compare.en.html'], 'archive.html': ['archive.html', 'archive.en.html'], 'archive.en.html': ['archive.html', 'archive.en.html'] };
const PAIRS = { ...PAIRS_BASE, ...PAIR_EXTRA };
// 入れ子のフォルダにあるページ（吉岡美術館。2026-12-12 運用者の決定で検索に出す）。日英の組で、サイトマップにも入れる
const NESTED = [
  ['museum/index.html', 'museum/index.en.html'],
  ['museum/breathing-room/index.html', 'museum/breathing-room/index.en.html'],
  // 2026-12-14 K1：展示を戻した（運用者の第6版）
  ['museum/snow-keeping-room/index.html', 'museum/snow-keeping-room/index.en.html'],
  ['museum/unseen-lighthouse/index.html', 'museum/unseen-lighthouse/index.en.html'],
  ['museum/nameless-garden/index.html', 'museum/nameless-garden/index.en.html'],
  ['museum/while-the-world-sleeps/index.html', 'museum/while-the-world-sleeps/index.en.html'],
  ['museum/your-sound/index.html', 'museum/your-sound/index.en.html'],
  ['museum/uncatalogued-constellations/index.html', 'museum/uncatalogued-constellations/index.en.html'],
  ['museum/forest-without-time/index.html', 'museum/forest-without-time/index.en.html'],
  ['museum/sea-of-rescued-words/index.html', 'museum/sea-of-rescued-words/index.en.html'],
  ['museum/window-to-nowhere/index.html', 'museum/window-to-nowhere/index.en.html'],
  ['museum/garden-of-lamps/index.html', 'museum/garden-of-lamps/index.en.html'],
  ['museum/breathing-painting/index.html', 'museum/breathing-painting/index.en.html'],
  ['museum/surface-of-sound/index.html', 'museum/surface-of-sound/index.en.html'],
  ['museum/town-that-isnt/index.html', 'museum/town-that-isnt/index.en.html'],
  ['museum/hollow-dancer/index.html', 'museum/hollow-dancer/index.en.html'],
  ['museum/four-seasons-diorama/index.html', 'museum/four-seasons-diorama/index.en.html'],
  ['museum/word-specimens/index.html', 'museum/word-specimens/index.en.html'],
  ['museum/loom-of-light/index.html', 'museum/loom-of-light/index.en.html'],
  ['museum/little-planet/index.html', 'museum/little-planet/index.en.html'],
  ['museum/station-without-passengers/index.html', 'museum/station-without-passengers/index.en.html'],
  ['museum/night-companions/index.html', 'museum/night-companions/index.en.html'],
  ['museum/starlit-walk/index.html', 'museum/starlit-walk/index.en.html'],
  ['museum/soft-cage/index.html', 'museum/soft-cage/index.en.html'],
  ['museum/bright-future/index.html', 'museum/bright-future/index.en.html'],
];
// SNS で共有したときの画像（どちらも 1200×630）。吉岡美術館のページは美術館の絵、ほかのページはすべてサイト共通の地球儀の絵
const IMAGES = {
  site: { file: 'og-image.png', ja: 'ともしびアトラス：小さな灯のともる夜の地球儀', en: 'Tomoshibi Atlas — a dark globe with small lights' },
  museum: { file: 'og-museum.png', ja: '吉岡美術館：光の粒でできた水の立方体の中を泳ぐ鯨', en: 'Yoshioka Museum — a whale swimming inside a cube of water made of light' },
};
function imageTags(base, kind, lang) {
  const { file, [lang]: alt } = IMAGES[kind];
  const url = esc(base + file);
  return [`<meta property="og:image" content="${url}">`, '<meta property="og:image:width" content="1200">', '<meta property="og:image:height" content="630">', `<meta property="og:image:alt" content="${esc(alt)}">`, `<meta name="twitter:image" content="${url}">`];
}
// 決めた目印（seo:abs）の場所に入れる。目印の無いページは </head> の直前に入れる（目印が抜けても、共有画像や canonical が消えないように）
const MARK = /<!-- seo:abs[^>]*-->/;
const putTags = (html, tags) => {
  if (MARK.test(html)) return html.replace(MARK, () => tags.join('\n  '));
  return tags.length ? html.replace('</head>', () => `  ${tags.join('\n  ')}\n</head>`) : html;
};
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// 検索結果で途中から切れないように、長すぎる題名だけ、うしろのサイト名と運営者名を短くする（説明や共有用の題名は変えない）
//   目安は半角で数えて60（全角30文字ほど）。ページの名前そのものは短くしない。運営者を示す「このサイトについて」とトップは変えない
const wide = (s) => [...s.replace(/&(?:amp|lt|gt|quot|#39);/g, '&')].reduce((n, c) => n + (c.codePointAt(0) < 0x2000 ? 1 : 2), 0);
const JA_TAIL = /｜Tomoshibi Atlas（ともしびアトラス）(?:— Yutaka Yoshioka(?:（吉岡有隆）)?)?$/, EN_TAIL = / \| Tomoshibi Atlas(?: — Yutaka Yoshioka(?:（吉岡有隆）)?)?$/;
export function fitTitle(html) {
  return html.replace(/<title>([^<]*)<\/title>/, (all, t) => {
    if (wide(t) <= 60) return all;
    const s = JA_TAIL.test(t) ? t.replace(JA_TAIL, '｜ともしびアトラス') : t.replace(EN_TAIL, ' | Tomoshibi Atlas');
    return `<title>${s}</title>`;
  });
}
const KEEP_TITLE = new Set(['index.html', 'about.html', 'about.en.html']);

// extraPaths：組み立て時に作ったページ（都道府県別のページなど）を sitemap に足す
export function writeSeo(out, { siteUrl, repo, google, bing, now = new Date(), extraPaths = [] }) {
  const base = parseSiteUrl(siteUrl);
  // 組み立て結果に実際にあるページだけで組を作る（英語版がまだ無い段階でも、無いページへのリンクを書かない）
  const files = new Set(readdirSync(out));
  // 美術館の絵がまだ置かれていない段階では、サイト共通の絵を使う（無い画像を指さない）
  const museumArt = files.has(IMAGES.museum.file) ? 'museum' : 'site';
  const have = (p) => p === '' || p.startsWith('?') || files.has(p);
  // 都道府県別のページは、番号が同じ日英のページを組にする
  const prefPair = (name) => {
    const m = name.match(/^(welfare-pref(?:-\d{2})?)(?:\.en)?\.html$/);
    return m ? [`${m[1]}.html`, `${m[1]}.en.html`] : null;
  };
  const pairOf = (name) => {
    const pair = PAIRS[name] || prefPair(name);
    return pair && pair.every(have) ? pair : null;
  };
  for (const name of readdirSync(out).filter((n) => n.endsWith('.html'))) {
    const file = resolve(out, name);
    let html = readFileSync(file, 'utf8');
    const tags = [];
    // 日本語だけのページ（都道府県別など）は、自分自身への canonical と og:url だけを付ける
    if (base && !pairOf(name) && (JA_ONLY.has(name) || extraPaths.includes(name))) {
      tags.push(`<link rel="canonical" href="${esc(base + name)}">`, `<meta property="og:url" content="${esc(base + name)}">`);
    }
    if (base && pairOf(name)) {
      // 相対パスの hreflang は、絶対URL版に置き換える（重複させない）
      html = html.replace(/[ \t]*<link rel="alternate" hreflang="(?:ja|en)" href="(?!https:)[^"]*">\n/g, '');
      const [ja, en] = pairOf(name);
      const self = name.endsWith('.en.html') ? en : ja;
      // 地球儀のページは ?lang=en で英語版になるため、canonical は付けない（英語版が重複扱いで除外されるのを防ぐ）
      if (name !== 'index.html') tags.push(`<link rel="canonical" href="${esc(base + self)}">`);
      tags.push(`<meta property="og:url" content="${esc(base + self)}">`);
      tags.push(`<link rel="alternate" hreflang="ja" href="${esc(base + ja)}">`, `<link rel="alternate" hreflang="en" href="${esc(base + en)}">`, `<link rel="alternate" hreflang="x-default" href="${esc(base + ja)}">`);
    }
    if (base) tags.push(...imageTags(base, 'site', /<html[^>]*\blang="en"/.test(html) ? 'en' : 'ja'));
    if (name === 'index.html') {
      if (google && VERIFY.test(google)) tags.push(`<meta name="google-site-verification" content="${google}">`);
      if (bing && VERIFY.test(bing)) tags.push(`<meta name="msvalidate.01" content="${bing}">`);
    }
    html = putTags(html, tags);
    if (!KEEP_TITLE.has(name)) html = fitTitle(html);
    writeFileSync(file, html);
  }
  // 入れ子のページ（相対の hreflang を絶対URLに置き換え、canonical などを付ける）
  const nestedHave = [];
  for (const [ja, en] of NESTED) {
    if (!existsSync(resolve(out, ja)) || !existsSync(resolve(out, en))) continue;
    nestedHave.push(ja, en);
    for (const self of [ja, en]) {
      const file = resolve(out, self);
      let html = readFileSync(file, 'utf8');
      const tags = [];
      if (base) {
        html = html.replace(/[ \t]*<link rel="alternate" hreflang="(?:ja|en)" href="(?!https:)[^"]*">\n/g, '');
        tags.push(`<link rel="canonical" href="${esc(base + self)}">`, `<meta property="og:url" content="${esc(base + self)}">`);
        tags.push(...imageTags(base, museumArt, self.endsWith('.en.html') ? 'en' : 'ja'));
        tags.push(`<link rel="alternate" hreflang="ja" href="${esc(base + ja)}">`, `<link rel="alternate" hreflang="en" href="${esc(base + en)}">`, `<link rel="alternate" hreflang="x-default" href="${esc(base + ja)}">`);
      }
      html = fitTitle(putTags(html, tags));
      writeFileSync(file, html);
    }
  }
  const robots = ['User-agent: *', 'Allow: /'];
  if (base) {
    robots.push(`Sitemap: ${base}sitemap.xml`);
    // lastmod は書かない（組み立てのたびに全ページの日付が変わり、本当の更新日と合わなくなるため。検索エンジンの案内に沿う）
    const urls = [...PAGES.map(([, path]) => path).filter(have), ...extraPaths, ...nestedHave].map((path) => `  <url><loc>${esc(base + path)}</loc></url>`);
    writeFileSync(resolve(out, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`);
  }
  writeFileSync(resolve(out, 'robots.txt'), robots.join('\n') + '\n');

  // 脆弱性の連絡先（RFC 9116）。連絡は GitHub の非公開の脆弱性報告フォームで受け、個人の連絡先は載せない
  if (repo && /^[A-Za-z0-9-]+\/[A-Za-z0-9._-]+$/.test(repo)) {
    const expires = new Date(now.getTime() + 180 * 86400000).toISOString().replace(/\.\d+Z$/, 'Z');
    const lines = [`Contact: https://github.com/${repo}/security/advisories/new`, `Expires: ${expires}`, `Policy: https://github.com/${repo}/blob/main/SECURITY.md`, 'Preferred-Languages: ja, en'];
    if (base) lines.push(`Canonical: ${base}.well-known/security.txt`);
    mkdirSync(resolve(out, '.well-known'), { recursive: true });
    writeFileSync(resolve(out, '.well-known/security.txt'), lines.join('\n') + '\n');
  }
}
