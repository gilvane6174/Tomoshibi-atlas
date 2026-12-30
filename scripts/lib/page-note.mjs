// 説明ページの下に、日付の時点の情報であることと、免責事項・修正依頼への入口を1行で入れる（組み立てのときだけ。元のページには書かない）。
// 新しいページを作ったときも自動で入るので、書き忘れが起きない。トップ・このサイトについて・見つからないページ・改装中の表示には入れない
const SKIP = /^(index|about|404|maintenance)(\.en)?\.html$/;
const NOTE = {
  ja: '<p class="page-note"><span class="kana-std">載せている内容は、確かめた日の時点のものです。手続きや大事な判断の前に、公式の最新の情報を確かめてください。</span><span class="kana-alt">のせて いる ないようは、たしかめた ひの じてんの もの です。てつづきや だいじな はんだんの まえに、こうしきの さいしんの じょうほうを たしかめて ください。</span><span class="page-note-links"><a href="notes.html"><span class="kana-std">使うときの注意</span><span class="kana-alt">つかう ときの ちゅうい</span></a><a href="sources.html"><span class="kana-std">出典と利用条件</span><span class="kana-alt">しゅってんと りよう じょうけん</span></a><a href="about.html#disclaimer"><span class="kana-std">免責事項</span><span class="kana-alt">めんせき じこう</span></a><a href="about.html#feedback"><span class="kana-std">誤りを知らせる</span><span class="kana-alt">あやまりを しらせる</span></a></span></p>',
  en: '<p class="page-note">Information is as of the date it was checked. Before you apply for anything or make an important decision, check the latest official information. <span class="page-note-links"><a href="notes.en.html">Notes on use</a><a href="sources.en.html">Sources and terms</a><a href="about.en.html#disclaimer">Disclaimer</a><a href="about.en.html#feedback">Report an error</a></span></p>',
};
export function addPageNote(name, html) {
  if (SKIP.test(name) || html.includes('class="page-note"')) return html;
  const at = html.lastIndexOf('</main>');
  if (at < 0) return html;
  return `${html.slice(0, at)}${NOTE[/<html[^>]*\blang="en"/.test(html) ? 'en' : 'ja']}\n  ${html.slice(at)}`;
}
