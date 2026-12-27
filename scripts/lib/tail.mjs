// 日本語の改行を、言葉の途中で折れないようにする（文字は変えない）。文節の分け方は site/js/tail.js と同じものを使う。
// ・見出しと、開く部分の題名：文節の切れ目だけで折り返す（<span class="ph"> の中に <wbr> を入れる）
// ・段落・一覧の項目・リンク：文の終わりのひとまとまり（4・5文字）を分けない（<span class="nb">）
// ・短い言葉だけのリンク：途中で折り返さない（<span class="nb">）
// Safari は日本語の改行の調整が合わず、ふつうの折り返しにしているため、組み立てのときに付ける。
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { phrases, stick, tailOf } from '../../site/js/tail.js';

const HEAD = /<(h[1-4]|summary)\b[^>]*>.*?<\/\1>/gs;
const JA = '\\u3041-\\u3096\\u30a1-\\u30fc\\u3005\\u4e00-\\u9fff、。（）「」！？';
const END = '\\s*(?:</(?:b|strong|span)>\\s*)*</(?:p|li|dd|td|a)>';
const TAIL = new RegExp(`(?<=>)([^<>&]{4,}[${JA}])(?=${END}|</span>\\s*<span class="kana-alt")`, 'g');

// 見出しの中の文字を文節に分ける。部品を横に並べる作りでも分かれないように、文字の続きごとに1つの span で包む
const breakHead = (html) => html.replace(/(<span class="kana-alt"[^>]*>[^<]*<\/span>)|(?<=>)([^<>]+)(?=<)/g, (all, kana, text) => {
  if (kana || !text || /&/.test(text) || !/[\u3041-\u9fff]/.test(text) || /[ぁ-ゖ] [ぁ-ゖ]/.test(text)) return all;
  const list = phrases(text);
  return list.length < 2 ? all : `<span class="ph">${list.map((p) => (stick(p) ? `<span class="nb">${p}</span>` : p)).join('<wbr>')}</span>`;
});
// 電話番号のボタンと目次（ページの中へのリンク）は、部品を横に並べる作りなので付けない
const isParts = (html, at) => {
  const a = html.lastIndexOf('<a ', at);
  return a > html.lastIndexOf('</a>', at) && /^<a [^>]*href="(?:tel:|#)/.test(html.slice(a, at + 1));
};
const isKana = (html, at) => /<span class="kana-alt"[^>]*>$/.test(html.slice(Math.max(0, at - 60), at));
// 短い言葉だけのリンク（「介護保険」「社会福祉協議会」など。7文字まで。長いものは、前の行が大きく余るので付けない）は、途中で折り返さない
const SHORT = new RegExp(`(<a (?![^>]*href="(?:tel:|#(?!term-)))[^>]*>)([${JA}A-Za-z0-9・ー]{2,7})(?=</a>)`, 'g');
// 外のサイトへの矢印（↗）だけが次の行に残らないように、名前の終わりとまとめる
const ARROW = /(?<=>)([^<>&]{4,})(\u2060<span class="lp-arrow"[^>]*>[^<]*<\/span>)(?=<\/a>)/g;
const breakTail = (html) => html.replace(ARROW, (all, text, arrow) => {
  const t = tailOf(text);
  return t ? `${text.slice(0, -t.length)}<span class="nb">${t}${arrow}</span>` : all;
}).replace(SHORT, '$1<span class="nb">$2</span>').replace(TAIL, (all, text, at) => {
  const t = isParts(html, at) || isKana(html, at) ? '' : tailOf(text);
  return t && text.trimStart().length >= t.length + 3 ? `${text.slice(0, -t.length)}<span class="nb">${t}</span>` : all;
});
export const keepTail = (html) => {
  let out = '', at = 0;
  for (const m of html.matchAll(HEAD)) {
    out += breakTail(html.slice(at, m.index)) + breakHead(m[0]);
    at = m.index + m[0].length;
  }
  return out + breakTail(html.slice(at));
};

// 美術館の入口は、横に並べる作りの部品が多いので、説明の段落だけに付ける
const keepMuseum = (html) => html.replace(/<p class="mu-(?:dose-main|dose-sub|lead)[^>]*>.*?<\/p>/gs, keepTail);

export function keepTails(out) {
  const pages = readdirSync(out).filter((f) => f.endsWith('.html') && !f.endsWith('.en.html'));
  for (const f of [...pages, 'museum/index.html']) {
    const html = readFileSync(join(out, f), 'utf8');
    const next = f === 'museum/index.html' ? keepMuseum(html) : html.includes('css/style.css') ? keepTail(html) : html;
    if (next !== html) writeFileSync(join(out, f), next);
  }
}
