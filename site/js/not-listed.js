// 探したが、いまは載せていないもの（data/directory.json の notListed）の理由の文。
// 理由の種類ごとに決まった文だけを出す（相手のサイトや団体を悪く書かない。2026-12 運用者の決定）
export const NOT_LISTED_TEXT = Object.freeze({
  "ja": {
    "contact": "相手のサイトの案内に合わせ、連絡や許可の手続きがすむまで、リンクをせずに名前だけを書いています。",
    "autofetch": "自動で受け取る仕組みでは受け取れなかったため、いまは見出しや数字を載せていません。公式のサイトでは見られます。",
    "safety": "このサイトの安全対策のため、いまは載せていません。",
    "unverified": "公式のページを探しましたが、確認のしくみでページを開いて確かめられなかったため、いまは載せていません。",
    "policy": "載せることを検討しましたが、このサイトの掲載の決まり（免責事項との関係など）から、いまは載せていません。",
    "notfound": "探しましたが、このサイトの決まりに合う形の公式ページが見つからなかったため、いまは載せていません。"
  },
  "kana": {
    "contact": "あいての サイトの あんないに あわせ、れんらくや きょかの てつづきが すむまで、リンクを せずに なまえだけを かいて います。",
    "autofetch": "じどうで うけとる しくみでは うけとれなかった ため、いまは みだしや すうじを のせて いません。こうしきの サイトでは みられます。",
    "safety": "この サイトの あんぜん たいさくの ため、いまは のせて いません。",
    "unverified": "こうしきの ページを さがしましたが、ひらいて たしかめられなかった ため、いまは のせて いません。",
    "policy": "のせる ことを かんがえましたが、この サイトの きまりから、いまは のせて いません。",
    "notfound": "さがしましたが、きまりに あう こうしきの ページが みつからなかった ため、いまは のせて いません。"
  },
  "en": {
    "contact": "Following that site’s guidance, we give only its name, without a link, until we have contacted them or received permission.",
    "autofetch": "Our automatic updates could not receive it, so headlines or figures are not shown for now. They can be seen on the official site.",
    "safety": "Not listed for now, as part of this site's safety measures.",
    "unverified": "We looked for the official page but could not open and confirm it with our checks, so it is not listed for now.",
    "policy": "We considered it, but under this site's listing rules (including our disclaimer) it is not listed for now.",
    "notfound": "We looked but could not find an official page that fits this site's rules, so it is not listed for now."
  }
});
// 項目の配列から、名前と理由の文の組を作る（文字は textContent で入れる前提）
export function notListedLines(items, mode) {
  const T = NOT_LISTED_TEXT[mode] || NOT_LISTED_TEXT.ja;
  return (Array.isArray(items) ? items : [])
    .filter((it) => it && Object.prototype.hasOwnProperty.call(T, it.reason))
    .map((it) => ({ name: mode === 'en' ? it.name?.en : it.name?.ja, reason: T[it.reason] }))
    .filter((x) => typeof x.name === 'string');
}
