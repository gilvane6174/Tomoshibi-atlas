// サイトのトップページ（https://例/ だけのアドレス）へのリンクを見分ける（2026-12 運用者の希望）。
// リンクをたどった人が、そのサイトの中でまた探さなくて済むよう、できるだけ特定のページへのリンクに置き換えていく。
// 検索の入口になっているサービス（医療情報ネットなど）も例外にせず、該当するページがあればそちらへ置き換える（2026-12-09 運用者の決定）。
// 置き換え先が見つからないものもあるため、ここでは「候補」として数えるだけで、検査の失敗にはしない
// 置き換え先が見つからないときは、載せてよいサイトならトップページのまま載せ、画面に「トップページ」の印と注意書きを出す（2026-12-15 運用者の決定。
// リンク集は site/js/panel.js が自動で印を付ける。説明ページは .lp-top などの印を手で付ける。決まりは docs/OPERATIONS.md「リンク先の監視」）
const TOP_PATHS = new Set(['', '/', '/index.html', '/index.htm', '/index.php', '/en', '/en/', '/en/index.html', '/ja', '/ja/', '/jp', '/jp/', '/home', '/home/']);
export function isTopPageUrl(url) {
  let u;
  try {
    u = new URL(String(url));
  } catch {
    return false;
  }
  return /^https?:$/.test(u.protocol) && !u.search && TOP_PATHS.has(u.pathname.toLowerCase());
}
