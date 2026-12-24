// 部品（JS・CSS・言語ファイル）の読み込み先に「版の印」（?v=…）を付ける。
// GitHub Pages は、ファイルを10分ほど使い回してよいと伝えて配る。印が無いと、更新の直後に、
// ブラウザに残った古い部品と新しい部品が混ざって、表示が崩れることがある。
// 印は部品の中身から決めるので、部品が変わらない公開では印も変わらない（毎回読み直させない）。
// 全部の部品に同じ印を付ける（同じ部品を違うアドレスで2回読むと、言語などの状態が分かれてしまうため）。
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, extname } from 'node:path';

const listFiles = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? listFiles(join(dir, e.name)) : e.isFile() ? [join(dir, e.name)] : []));

// HTML：<script src> と <link rel="stylesheet／modulepreload"> の、同じサイトの .js・.css だけに付ける
export const stampHtml = (html, v) =>
  html.replace(/<(?:script|link)\b[^>]*>/gi, (tag) => tag.replace(/\b(src|href)="(?!https?:|\/\/|data:)([^"?#]+\.(?:js|css))"/, `$1="$2?v=${v}"`));

// JS：import の相手と、言語ファイルの読み込み先に付ける
export const stampJs = (js, v) =>
  js
    .replace(/(\bfrom |\bimport\()'(\.\.?\/[\w./-]+\.js)'/g, `$1'$2?v=${v}'`)
    .replace(/(`i18n\/\$\{[^`]+\}\.json)`/g, `$1?v=${v}\``);

export function stampAssets(out) {
  const files = listFiles(out).sort();
  const name = (f) => relative(out, f).split('\\').join('/');
  const isPart = (f) => ['.js', '.css'].includes(extname(f)) || name(f).startsWith('i18n/');
  const hash = createHash('sha256');
  for (const f of files.filter(isPart)) hash.update(name(f) + '\0').update(readFileSync(f)).update('\0');
  const v = hash.digest('hex').slice(0, 10);
  for (const f of files) {
    const stamp = extname(f) === '.html' ? stampHtml : extname(f) === '.js' && !name(f).startsWith('vendor/') ? stampJs : null;
    if (!stamp) continue;
    const text = readFileSync(f, 'utf8');
    const next = stamp(text, v);
    if (next !== text) writeFileSync(f, next);
  }
  return v;
}
