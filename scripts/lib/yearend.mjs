// 年末年始の相談窓口の案内（こころの応急手当のページ）を、毎年その時期だけ出す。外部への通信はしない。
//   出す期間：日本時間の 12月20日〜1月3日。それ以外の時期は、案内の段落ごと外す
//   ページの段落には data-yearend="（年末の側の年）" を付ける。その年の内容に入れ替えてあれば、そのまま出す。
//   入れ替えていないときは、前の年の日付や窓口を出さず、公式の一覧で確かめる短い案内に替える
const LIST = 'https://www.mhlw.go.jp/mamorouyokokoro/soudan/tel/index.html';
const RE = /[ \t]*<p class="note" data-yearend="(\d{4})">[\s\S]*?<\/p>\r?\n?/;

// いま案内を出す時期なら、年末の側の年（1月は前の年）を返す。時期でなければ null
export function yearEndSeason(nowMs) {
  const d = new Date(nowMs + 9 * 3600000);
  const [y, m, day] = [d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()];
  if (m === 12 && day >= 20) return y;
  if (m === 1 && day <= 3) return y - 1;
  return null;
}

const link = (text) => `<a href="${LIST}" target="_blank" rel="noopener noreferrer">${text}</a>`;
const GENERIC = {
  ja: `      <p class="note"><span class="kana-std"><strong>年末年始</strong>：お休みになる窓口があります。電話やSNSで相談する前に、${link('厚生労働省の電話相談の一覧')}と、その窓口のページで、いまの受付日と時間を確かめてください。役所の窓口も休む所が多いので、お金や住まいのことは、早めに市区町村へ相談してください。</span><span class="kana-alt"><strong>ねんまつ ねんし</strong>：おやすみに なる まどぐちが あります。でんわや SNSで そうだん する まえに、${link('こうせい ろうどうしょうの でんわ そうだんの いちらん')}と、その まどぐちの ページで、いまの うけつけの ひと じかんを たしかめて ください。やくしょの まどぐちも やすむ ところが おおいので、おかねや すまいの ことは、はやめに しくちょうそんへ そうだん して ください。</span></p>\n`,
  en: `      <p class="note"><strong>Year-end and New Year</strong>: some services close. Before you call or message, check the current days and hours on the ${link('MHLW list of phone lines (Japanese)')} and on the service’s own page. City offices are usually closed too, so if money or housing worries you, contact your city early if you can.</p>\n`,
};

// ページの HTML を受け取り、時期に合わせた HTML を返す。状態：none … 段落がない／ hidden … 時期の外／ current … 今年の内容／ generic … 入れ替え前
export function applyYearEnd(html, lang, nowMs) {
  const m = html.match(RE);
  if (!m) return { html, state: 'none' };
  const y = yearEndSeason(nowMs);
  if (y === null) return { html: html.replace(RE, ''), state: 'hidden' };
  if (Number(m[1]) === y) return { html, state: 'current' };
  return { html: html.replace(RE, () => GENERIC[lang]), state: 'generic' };
}
