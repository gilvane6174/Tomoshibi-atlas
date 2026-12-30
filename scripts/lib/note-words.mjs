// 管理人のひとことに、人を傷つける言葉や危ない言葉が入っていないかを確かめる（外部への通信なし。どの置き場所でも同じに動く）。
// 使う所：scripts/validate-data.mjs（PR と公開のときに必ず走る）と、手元で試す scripts/note.mjs。
// 言葉の一覧は、読む人が嫌な思いをしないように、そのままでは見えない形（Base64）で置く。見るとき・直すときは node scripts/note.mjs --words
// 機械の検査なので、すべての悪い言い回しは見つけられない。最後は、運用者が声に出して読んで決める。
const LIST = 'eyLlt67liKXnmoTjgaroqIDokYkiOiBbIuOBjeOBoeOBjOOBhCIsICLmsJfpgZXjgYQiLCAi44KB44GP44KJKD8h44GqfOOBm3zjgox844GafOOCkykiLCAi44Gk44KT44G8IiwgIuOBs+OBo+OBkyIsICLjgYvjgZ/jgo8oPyHjgokpIiwgIuOBoeOCk+OBsCIsICLouoQiLCAi5ZCD44KKIiwgIueZveeXtCIsICLnn6XmgbXpgYXjgowiLCAi5rGg5rK8IiwgIuOCrOOCpOOCuCIsICIoPzwh6YO3KeWcn+S6uig/IeW9oikiLCAi5pSv6YKj5Lq6IiwgIuODgeODp+ODsyIsICLkuInlm73kuroiLCAi6YOo6JC95rCRIiwgIuepouWkmiIsICIoPzwhW+a1t+S7peahiOaEj+WGhV0p5aSW5Lq6KD8h5rCXKSIsICLmr5vllJAiLCAi6buS44KT44G8IiwgIuODi+OCrOODvCIsICLjgrjjg6Pjg4Pjg5ciLCAi44Kq44Kr44OeIiwgIuODrOOCuiIsICLjg5vjg6IiLCAi44GC44GE44Gu44GTIiwgIuS5numjnyIsICLmta7mtarogIUiLCAi57K+56We5YiG6KOCIiwgIuOCreODgSIsICLjg5bjgrkiLCAi44OH44OWIiwgIuODj+OCsiIsICLpnZ7kurooPyHpgZMpIiwgIm5pZ2dlciIsICJuaWdnYSIsICJmYWdnb3QiLCAicmV0YXJkIiwgImNoaW5rIiwgImdvb2siLCAiamFwIiwgInNwaWMiLCAidHJhbm55IiwgImNyaXBwbGUiLCAia2lrZSIsICJwYWtpIl0sICLkurrjgpLjgYrjganjgZnjg7vlgrfjgaTjgZHjgovoqIDokYkiOiBbIuauuuOBmSIsICLmrrrjgZciLCAi44G244Gj44GT44KNIiwgIuatu+OBrSIsICLjgY/jgZ/jgbDjgowiLCAi5raI44GI44KNIiwgIuOBjeOBiOOCjSIsICLmrrTjgosiLCAi54iG56C0IiwgIueahuauuuOBlyIsICLjgq/jgroiLCAi44Kr44K5IiwgIuOCtOODn+S6uumWkyIsICLjg5DjgqsiLCAi6aas6bm/IiwgIuOCouODmyIsICLpmL/lkYYiLCAi44GG44GW44GEIiwgIuOBjeOCguOBhCIsICJraWxsIHlvdSIsICJraWxsIHlvdXJzZWxmIiwgImt5cyIsICJkaWUgYml0Y2giLCAiYml0Y2giLCAiZnVjayIsICJzaGl0IiwgImJhc3RhcmQiXSwgIuiHquWIhuOCkuWCt+OBpOOBkeOCi+OBk+OBqOOBq+OBteOCjOOCi+iogOiRiSI6IFsi6Ieq5q66IiwgIuiHquatuyIsICLpppblkIoiLCAi6aaW44Gk44KKIiwgIumjm+OBs+mZjeOCiiIsICLjg6rjgrnjg4jjgqvjg4Pjg4giLCAi5q2744Gr44Gf44GEIiwgIuOBl+OBq+OBn+OBhCIsICLmtojjgYjjgZ/jgYQiLCAi44GN44GI44Gf44GEIiwgIuiWrOOCkuWkp+mHjyIsICJzdWljaWRlIiwgImtpbGwgbXlzZWxmIiwgInNlbGYgaGFybSJdfQ==';
export const NOTE_MAX = { ja: 120, en: 300, lines: 5 }; // 日本語は1行30字くらい・5行まで
export const words = () => JSON.parse(Buffer.from(LIST, 'base64').toString('utf8'));
// 一覧の書き方：日本語は正規表現（まちがえて止めないための「前後にこの字があれば除く」を書ける）。カタカナだけの言葉は、前後がカタカナでないときだけ当てる。英語は単語ごと
// 全角半角・大文字小文字・間に入れた記号や空白の違いで、すり抜けないようにそろえる
export const flat = (s) => String(s).normalize('NFKC').toLowerCase().replace(/[\s\p{P}\p{S}\u200b-\u200f\u2060-\u206f\ufeff]/gu, '');
const kataOnly = /^[\u30a1-\u30faー]+$/, test = (w, text) => {
  if (/^[a-z ]+$/.test(w)) return new RegExp(`(^|[^a-z])${w.replaceAll(' ', '[^a-z]*')}(s|ing|ed)?($|[^a-z])`).test(String(text).normalize('NFKC').toLowerCase());
  return new RegExp(kataOnly.test(w) ? `(?<![\\u30a1-\\u30faー])${w}(?![\\u30a1-\\u30faー])` : w, 'u').test(flat(text));
};
export const plainWord = (w) => w.replace(/\(\?[^)]*\)/g, '');
export function noteProblems(text, lang = 'ja') {
  const out = [], s = String(text ?? ''), lines = s.split('\n').length;
  for (const [kind, list] of Object.entries(words())) for (const w of list) if (test(w, s)) out.push(`${kind}が入っています：「${plainWord(w)}」。別の言い方にして、もう一度書いてください`);
  if (s.length > NOTE_MAX[lang]) out.push(`長すぎます：${s.length}字（${NOTE_MAX[lang]}字まで）`);
  if (lines > NOTE_MAX.lines) out.push(`行が多すぎます：${lines}行（${NOTE_MAX.lines}行まで）`);
  return out;
}
