// XML の応答から、決めた名前の要素だけを取り出す共通の部品。どんな応答でも、長さに比例した時間で終わる
// （閉じていない要素が大量に並ぶ壊れた応答で、読み取りが終わらなくなるのを防ぐ）。
// 取り出し方は「最初の開始の印から、そのあとの最初の終わりの印まで」。入れ子は扱わない。
// prefix: true のときは、名前空間の接頭辞（jmx_eb: など）が付いていてもよい
const cache = new Map();
function marks(name, prefix) {
  const key = `${prefix ? '*' : ''}${name}`;
  if (!cache.has(key)) {
    const n = (prefix ? '(?:[A-Za-z_][\\w.-]{0,40}:)?' : '') + name;
    cache.set(key, [`<${n}(?=[\\s>])`, `</${n}>`]);
  }
  return cache.get(key);
}
// from より後の最初の開始の印。{ at, body, attrs }。無ければ null
function open(xml, name, from, { prefix = false, flags = 'i' } = {}) {
  const re = new RegExp(marks(name, prefix)[0], `g${flags}`);
  re.lastIndex = from;
  const m = re.exec(xml);
  if (!m) return null;
  const gt = xml.indexOf('>', re.lastIndex);
  return gt < 0 ? null : { at: m.index, body: gt + 1, attrs: xml.slice(re.lastIndex, gt) };
}
function close(xml, name, from, { prefix = false, flags = 'i' } = {}) {
  const re = new RegExp(marks(name, prefix)[1], `g${flags}`);
  re.lastIndex = from;
  const m = re.exec(xml);
  return m ? { at: m.index, end: re.lastIndex } : null;
}
// 最初の要素の中身。無ければ null
export function firstBody(xml, name, opt) {
  const a = open(xml, name, 0, opt), b = a && close(xml, name, a.body, opt);
  return b ? xml.slice(a.body, b.at) : null;
}
// 要素を順番に全部（max 件まで）。{ attrs, body }
export function* eachBody(xml, name, opt) {
  for (let at = 0; ; ) {
    const a = open(xml, name, at, opt), b = a && close(xml, name, a.body, opt);
    if (!b) return;
    yield { attrs: a.attrs, body: xml.slice(a.body, b.at) };
    at = b.end;
  }
}
// 最初の開始の印の文字（<link href="…"> など）。test に合うものを探す。無ければ ''
export function firstTag(xml, name, test = () => true, opt) {
  for (let at = 0; ; ) {
    const a = open(xml, name, at, opt);
    if (!a) return '';
    const s = xml.slice(a.at, a.body);
    if (test(s)) return s;
    at = a.body;
  }
}
// 開始と終わりの印の数。nested は、閉じる前に次が始まっているとき true
export function countTags(xml, name, opt) {
  let opens = 0, closes = 0;
  const at = [];
  for (let p = 0, a; (a = open(xml, name, p, opt)); p = a.body) { opens++; at.push([a.at, 1]); }
  for (let p = 0, b; (b = close(xml, name, p, opt)); p = b.end) { closes++; at.push([b.at, -1]); }
  let depth = 0, nested = false;
  for (const [, d] of at.sort((x, y) => x[0] - y[0])) { depth += d; if (depth > 1 || depth < 0) nested = true; }
  return { opens, closes, nested };
}
// <![CDATA[ … ]]> の印を外して中身だけにする。閉じていないものは、そのまま残す
export function openCdata(s) {
  let out = '';
  for (let at = 0; ; ) {
    const a = s.indexOf('<![CDATA[', at), b = a < 0 ? -1 : s.indexOf(']]>', a + 9);
    if (b < 0) return out + s.slice(at);
    out += s.slice(at, a) + s.slice(a + 9, b);
    at = b + 3;
  }
}
