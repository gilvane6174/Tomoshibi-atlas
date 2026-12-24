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

export function keepTails(out) {
  for (const f of readdirSync(out)) {
    if (!f.endsWith('.html') || f.endsWith('.en.html')) continue;
    const html = readFileSync(join(out, f), 'utf8');
    if (!html.includes('css/style.css')) continue;
    const next = keepTail(html);
    if (next !== html) writeFileSync(join(out, f), next);
  }
}
