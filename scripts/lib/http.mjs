// 取得処理の共通部分。リダイレクトは追わない（別ホストへ誘導されるのを防ぐ）。
// サイズ上限と時間制限を設け、超えたら失敗させる。認証情報は一切送らない。
// 取得先への負担を減らすため、同じホストへ続けて取りに行くときは間を空ける（HOST_GAP_MS）。
// 名乗り（User-Agent）には、問い合わせ先として公開サイトの「このサイトについて」のURLを付ける（SITE_URL が設定されているとき）。

const MAX_BYTES = 15 * 1024 * 1024;
const HOST_GAP_MS = 2000;
const lastByHost = new Map();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function userAgent(siteUrl = process.env.SITE_URL) {
  let about = '';
  try {
    const u = new URL(String(siteUrl || ''));
    if (u.protocol === 'https:' && !u.username && !u.password && !u.search && !u.hash) about = ` (+${new URL('about.en.html', u.href.endsWith('/') ? u.href : u.href + '/').href})`;
  } catch {
    // SITE_URL が無い・形が違うときは、名前だけで名乗る
  }
  return 'tomoshibi-atlas-build/2.1' + about;
}

async function waitForHost(url) {
  const host = new URL(url).hostname;
  const wait = (lastByHost.get(host) || 0) + HOST_GAP_MS - Date.now();
  if (wait > 0) await sleep(wait);
  lastByHost.set(host, Date.now());
}

export async function fetchText(url, opts = {}) {
  return new TextDecoder('utf-8', { fatal: true }).decode(await fetchBytes(url, opts));
}

// 前回から変わっていないときは中身をもらわない（条件つきの取得。ETag・If-Modified-Since）。
// 前回の公開で記録した値（validators）を渡したURLだけに使う。相手が「変わっていない（304）」と返したら NotModified を投げ、
// 呼び出し側は前回公開した項目をそのまま使う。値は相手が返した ETag・Last-Modified の写しで、秘密の情報ではない
const sent = new Map(); // url -> { etag, lastModified }（今回の取得で送る値）
const learned = new Map(); // url -> { etag, lastModified }（今回の取得で相手が返した値。次回のために公開データに残す）
export class NotModified extends Error {
  constructor(url) {
    super(`not modified ${url}`);
    this.notModified = true;
  }
}
const ETAG = /^(W\/)?"[\x21\x23-\x7e]{1,120}"$/;
const HTTP_DATE = /^[A-Z][a-z]{2}, \d{2} [A-Z][a-z]{2} \d{4} \d{2}:\d{2}:\d{2} GMT$/;
// 形の正しい値だけを取り出す（公開データから読んだ値をそのまま信じない）
export function cleanValidators(obj, allowedUrls) {
  const out = {};
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return out;
  for (const url of allowedUrls) {
    const v = obj[url];
    if (!v || typeof v !== 'object') continue;
    const rec = {};
    if (typeof v.etag === 'string' && ETAG.test(v.etag)) rec.etag = v.etag;
    if (typeof v.lastModified === 'string' && HTTP_DATE.test(v.lastModified)) rec.lastModified = v.lastModified;
    if (rec.etag || rec.lastModified) out[url] = rec;
  }
  return out;
}
export function useValidators(clean) {
  sent.clear();
  for (const [url, v] of Object.entries(clean || {})) sent.set(url, v);
}
export function forgetValidator(url) {
  sent.delete(url);
}
export function learnedValidators(allowedUrls) {
  return cleanValidators(Object.fromEntries(learned), allowedUrls);
}

// 本文をバイト列のまま受け取る（文字コードを呼び出し側で決める RSS などのため）
export async function fetchBytes(url, { timeoutMs = 30000 } = {}) {
  await waitForHost(url);
  const prev = sent.get(url);
  const headers = { Accept: 'application/json, application/xml, text/xml;q=0.9, */*;q=0.1', 'User-Agent': userAgent() };
  if (prev?.etag) headers['If-None-Match'] = prev.etag;
  if (prev?.lastModified) headers['If-Modified-Since'] = prev.lastModified;
  const res = await fetch(url, {
    redirect: 'error',
    signal: AbortSignal.timeout(timeoutMs),
    headers,
  });
  if (res.status === 304 && prev) {
    learned.set(url, prev);
    throw new NotModified(url);
  }
  if (!res.ok) throw new Error(`HTTP ${res.status} ${url}`);
  const declared = Number(res.headers.get('content-length') || 0);
  if (declared > MAX_BYTES) throw new Error(`too large (${declared} bytes) ${url}`);
  // 受信しながら大きさを数え、上限を超えた時点で打ち切る（Content-Length の無い応答にも対応）
  const reader = res.body.getReader();
  const chunks = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAX_BYTES) {
      await reader.cancel();
      throw new Error(`too large (> ${MAX_BYTES} bytes) ${url}`);
    }
    chunks.push(value);
  }
  const etag = res.headers.get('etag');
  const lastModified = res.headers.get('last-modified');
  if (etag || lastModified) learned.set(url, { etag: etag || undefined, lastModified: lastModified || undefined });
  return Buffer.concat(chunks);
}

export async function fetchJson(url, opts) {
  const text = await fetchText(url, opts);
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`invalid JSON ${url}`);
  }
}
