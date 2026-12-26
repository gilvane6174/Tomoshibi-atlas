// RSS 2.0・RSS 1.0（RDF）・Atom の「見出し・リンク・日付」だけを取り出す小さな読み取り器。
// 汎用XMLパーサは使わず、必要な要素だけを厳格な正規表現で抜く。DOCTYPE/ENTITY を含む応答は拒否する
// （外部実体の読み込みや展開による攻撃を避けるため）。本文（description など）は読まない。

import { countTags, eachBody, firstBody, firstTag, openCdata } from './xml-read.mjs';

const MAX_ITEMS = 100;

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
function decode(s) {
  return openCdata(s)
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
      if (e[0] === '#') {
        const n = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
        return Number.isFinite(n) && n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : '';
      }
      return ENT[e.toLowerCase()] ?? m;
    });
}

const tag = (block, name) => {
  const body = firstBody(block, name);
  return body === null ? '' : decode(body).trim();
};

// 日付：RFC 822（RSS 2.0）・ISO 8601（RSS 1.0 / Atom）。「JST」の文字表記は +0900 として読む
export function parseFeedDate(s) {
  if (typeof s !== 'string' || !s.trim()) return null;
  // NIH の RSS は「Fri, 10/23/2026 - 13:00」（月/日/年。時間帯の表記なし）の形。日付だけを使い、日付がずれないよう UTC の正午とする
  const us = /^(?:[A-Za-z]{3},\s*)?(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s*-\s*\d{1,2}:\d{2})?$/.exec(s.trim());
  if (us) {
    const [mo, d, y] = [Number(us[1]), Number(us[2]), Number(us[3])];
    const t = Date.UTC(y, mo - 1, d, 12);
    return mo >= 1 && mo <= 12 && new Date(t).getUTCDate() === d ? t : null;
  }
  const t = Date.parse(s.trim().replace(/\bJST$/i, '+0900'));
  return Number.isFinite(t) ? t : null;
}

// リンクの代わりになる guid（isPermaLink="true" のものだけ）
function guidLink(b) {
  for (const g of eachBody(b, 'guid')) if (/\bisPermaLink=["']true["']/i.test(g.attrs)) return decode(g.body);
  return '';
}

export function parseFeed(xml) {
  if (typeof xml !== 'string') throw new Error('feed: not text');
  if (/<!DOCTYPE|<!ENTITY/i.test(xml)) throw new Error('feed: DOCTYPE/ENTITY is not allowed');
  const out = [];
  const isAtom = /<feed[\s>]/i.test(xml) && /<entry[\s>]/i.test(xml);
  if (!isAtom && !/<(rss|rdf:RDF)[\s>]/i.test(xml)) throw new Error('feed: not RSS or Atom');
  // 途中で切れた応答・閉じタグの欠けた項目を、正常な0件や少ない件数に見せない（壊れた応答として取得失敗にする）
  if (!/<\/(rss|rdf:RDF|feed)>\s*$/i.test(xml)) throw new Error('feed: truncated (no closing root tag)');
  const name = isAtom ? 'entry' : 'item';
  const { opens, closes, nested } = countTags(xml, name);
  if (opens !== closes) throw new Error(`feed: broken ${name} structure (${opens} opening / ${closes} closing tags)`);
  if (nested) throw new Error(`feed: nested or unclosed ${name}`);
  for (const { body: b } of eachBody(xml, name)) {
    if (out.length >= MAX_ITEMS) break;
    let link = '';
    if (isAtom) {
      const l = firstTag(b, 'link', (t) => /\brel=["']alternate["']/i.test(t)) || firstTag(b, 'link');
      link = decode(/\bhref=["']([^"']+)["']/i.exec(l)?.[1] || '');
    } else link = tag(b, 'link') || guidLink(b);
    const date = isAtom ? tag(b, 'published') || tag(b, 'updated') : tag(b, 'pubDate') || tag(b, 'dc:date');
    out.push({ title: tag(b, 'title'), link: link.trim(), date: parseFeedDate(date) });
  }
  return out;
}
