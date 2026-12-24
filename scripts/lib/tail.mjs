// 見出し・段落・一覧の項目・リンクの最後の4文字をひとまとまりにして、1〜2文字だけが次の行に残る改行を防ぐ。
// iPhone などの Safari は日本語の改行の調整が合わず、ふつうの折り返しにしているため、組み立てのときに付ける。
// 文字は変えない。中に英数字やタグがある終わり方と、短い文には付けない。
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const JA = '\\u3041-\\u3096\\u30a1-\\u30fc\\u3005\\u4e00-\\u9fff、。（）「」！？';
const END = '\\s*(?:</(?:b|strong|span)>\\s*)*</(?:h[1-4]|p|li|dd|a|summary)>';
const TAIL = new RegExp(`([^<>&]{5}[${JA}])([${JA}0-9]{4})(?=${END}|</span>\\s*<span class="kana-alt")`, 'g');
// 電話番号のボタンと目次（ページの中へのリンク）は、部品を横に並べる作りなので付けない
const isParts = (html, at) => {
  const a = html.lastIndexOf('<a ', at);
  return a > html.lastIndexOf('</a>', at) && /^<a [^>]*href="(?:tel:|#)/.test(html.slice(a, at + 1));
};
export const keepTail = (html) => html.replace(TAIL, (all, before, end, at) => (isParts(html, at) ? all : `${before}<span class="nb">${end}</span>`));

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
