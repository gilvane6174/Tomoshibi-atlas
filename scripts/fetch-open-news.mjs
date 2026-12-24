// 「今日の世界」のニュースのうち、公的機関ではない非営利の情報源（自由に使える利用条件を、公式のページで確かめたものだけ）。
// 使うのは見出し・公表日・原典へのリンクだけ。本文・写真・図は取得しない・載せない。見出しは原文のまま（翻訳・書き換えをしない）。
//  - Our World in Data：CC BY 4.0（https://ourworldindata.org/faqs。2026-12-23 確認）
//  - SciDev.Net：CC BY 2.0（https://www.scidev.net/global/content/media.html。2026-12-23 確認）
// 地球儀の分野（data/layers）には入れない。取得できなくても公開は止めない。
import { createHash } from 'node:crypto';
import { fetchBytes } from './lib/http.mjs';
import { readJson, cleanText, stripTags } from './lib/safety.mjs';
import { parseFeed } from './lib/feed.mjs';
import { decodeFeed } from './fetch-feeds.mjs';

const { fetchEndpoints, enabledFetchers } = readJson('scripts/allowed-sources.json');
export const OPEN_NEWS_KEEP_DAYS = 45;
const MAX = 20;
export const OPEN_SOURCES = [
  { key: 'owidArticles', name: 'Our World in Data', host: 'ourworldindata.org', path: /^\/[a-z0-9-]{3,200}$/ },
  { key: 'owidInsights', name: 'Our World in Data', host: 'ourworldindata.org', path: /^\/data-insights\/[a-z0-9-]{3,200}$/ },
  // 意見・自社の成果の紹介は入れず、ニュースの記事だけ
  { key: 'scidevNews', name: 'SciDev.Net', host: 'www.scidev.net', path: /^\/global\/news\/[a-z0-9-]{3,200}\/?$/ },
];
// つらい話題（自死・自傷・性暴力など）と、求人・寄付のお願いは載せない
const SKIP = /suicid|self-harm|\brape|sexual (?:abuse|violence|assault)|femicide|\bhiring\b|\bvacanc|\bdonat|fundrais|podcast/i;

function cleanItem(o, now) {
  const s = OPEN_SOURCES.find((x) => x.name === o?.source && (() => { try { const u = new URL(o.url); return u.protocol === 'https:' && u.hostname === x.host && x.path.test(u.pathname) && !u.search && !u.hash && !u.username && !u.port; } catch { return false; } })());
  if (!s || typeof o.title !== 'string') return null;
  const title = cleanText(stripTags(o.title), 240), t = Date.parse(o.publishedAt);
  if (!title || SKIP.test(title) || !(t <= now + 86400000 && t >= now - OPEN_NEWS_KEEP_DAYS * 86400000)) return null;
  return { id: 'open-' + createHash('sha256').update(o.url).digest('hex').slice(0, 16), title, url: o.url, source: s.name, publishedAt: new Date(t).toISOString() };
}
// 公開中のデータから読んだ前回の分も、同じ決まりで調べ直す
export function cleanOpenNews(list, now = Date.now()) {
  const seen = new Map();
  for (const o of Array.isArray(list) ? list.slice(0, 200) : []) { const c = cleanItem(o, now); if (c && !seen.has(c.id)) seen.set(c.id, c); }
  return [...seen.values()].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)).slice(0, MAX);
}
export function inspectOpenNews(source, xml, now = Date.now()) {
  return cleanOpenNews(parseFeed(xml).filter((r) => Number.isFinite(r.date)).map((r) => ({ title: r.title, url: r.link, source: source.name, publishedAt: new Date(r.date).toISOString() })), now);
}
// shouldFetch：取りに行く情報源だけ true。結果は情報源ごと（失敗は error）
export async function fetchOpenNews(shouldFetch = () => true, now = Date.now()) {
  const out = {};
  for (const s of OPEN_SOURCES) {
    if (!enabledFetchers[s.key] || !shouldFetch(s.key)) continue;
    try {
      out[s.key] = { items: inspectOpenNews(s, decodeFeed(await fetchBytes(fetchEndpoints[s.key])), now) };
    } catch (e) {
      out[s.key] = { error: e.message };
    }
  }
  return out;
}
