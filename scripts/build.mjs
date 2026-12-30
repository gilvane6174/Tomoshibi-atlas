// サイトを組み立てる。GitHub Actions でもローカルでも同じ処理。
//   node scripts/build.mjs           … 公的機関から取得して _site/ を作る（本番）
//   node scripts/build.mjs --offline … ネットに接続せず組み立てる（手動掲載の実データのみ。自動取得の分野は「未取得」と表示）
// 取得・検査のどこかで失敗したら終了コード1で止まり、_site/ は公開されない。
// その場合、公開中のサイトは前回の内容のまま残る（壊れたデータで上書きしない設計）。

import './lib/node-guard.mjs';
import { cpSync, rmSync, mkdirSync, writeFileSync, existsSync, readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { ROOT, readData, readCode, isAllowedUrl, isDirectoryUrl } from './lib/safety.mjs';
import { buildCompare, keepLast } from './fetch-worldbank.mjs';
const { enabledFetchers, fetchEndpoints } = readCode('scripts/allowed-sources.json');
import { quakeStatusOf } from './fetch-usgs.mjs';
import { dropJapanDuplicates } from '../site/js/quake-core.js';
import { testedRecord } from './should-publish.mjs';
import { validateItems, validateCuratedPair, validateDirectory, validateEvidence, validateAnimals, validatePrefectures, validateConnections } from './validate-data.mjs';
import { pickDaily, toItems } from './lib/animals.mjs';
import { applySupersede } from './lib/supersede.mjs';
import { publicChangelog } from './lib/history.mjs';
import { fitCount, RULES, MAX_BY_LAYER } from './importance-rules.mjs';
import { isShownLink } from './lib/link-shown.mjs';
import { writeSeo, parseSiteUrl } from './lib/seo.mjs';
import { makeIcons } from './lib/app-icon.mjs';
import { applyYearEnd } from './lib/yearend.mjs';
import { splitTemporary, validateTemporary, applyUntilBlocks, applyFromBlocks } from './lib/temporary.mjs';
import { prefFileEn, prefNameEn, renderPrefHeadEn, renderPrefIndexEn, renderPrefPageEn } from './lib/pref-en.mjs';
import { pickWeekly, renderWeekly, renderRss, renderPrefIndex, renderPrefPage, renderErTable, renderErTableEn, unlinkUnchecked, kanaPair, prefKanaOf, prefFile, replaceBlock, linkTerms, stripCssComments, renderTerms, unwrapBlock, replaceHead, verifyGenerated, keepHashNumbers } from './lib/static-pages.mjs';
import { validateSecurityLog, validateOperatorNotes, validateHealthGuide, validateCountryProfiles, validateNotListed, validateDays } from './validate-data.mjs';
import { readHealthChecks, isEverChecked as isHumanChecked, emergencyUrls, strictPublish, HUMAN_CHECK_DAYS, EMERGENCY_PAGE_EN } from './lib/health-checks.mjs';
import { stampAssets } from './lib/stamp.mjs';
import { keepTails } from './lib/tail.mjs';
import { canCarry, isDue, nextLog, readPublished, carriedItems, cleanLog } from './lib/fetch-plan.mjs';
import { addPageNote } from './lib/page-note.mjs';
import { withinDays } from './importance-rules.mjs';
import { dailyWord, dailyTerms } from './lib/daily-word.mjs';
import { cleanValidators, useValidators, forgetValidator, learnedValidators } from './lib/http.mjs';
const STRICT = strictPublish();

// 公開しない古いファイル（下の組み立ての最初で使う）
const UNUSED_MUSEUM = ['stillness.js', 'your-sound/song-audio-1.js', 'your-sound/song-audio-2.js', 'your-sound/song-audio-3.js', 'breathing-painting/dark-breath.js', 'breathing-painting/dark-breath.css', 'forest-without-time/forest.js', 'forest-without-time/forest.css', 'uncatalogued-constellations/constellations.js', 'uncatalogued-constellations/constellations.css'];
const escHtml = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// 確認・改装中（運用者が main に ops/MAINTENANCE を置いたとき）：公的機関からの取得をせずに組み立て、トップを「確認・改装中」にする。
// 主な取得元（WHO・CISA）の障害で公開が止まっているときでも、この表示に切り替えられるようにするため（取得の失敗で止まらない）
const MAINTENANCE = existsSync(resolve(ROOT, 'ops/MAINTENANCE'));
const OFFLINE = process.argv.includes('--offline') || MAINTENANCE;
// ローカル確認用：運用者・AI が公式ページで確認した取得結果（API と同じ形の JSON）を使って組み立てる。
//   TA_SNAPSHOT_DIR=<フォルダ> TA_SNAPSHOT_AT=<確認日時ISO> node scripts/build.mjs --snapshot
// 公開（GitHub Actions）では使わない。
const SNAPSHOT = !OFFLINE && process.argv.includes('--snapshot');
const OUT = resolve(ROOT, '_site');
const now = new Date();

async function loadAuto(layer) {
  if (OFFLINE) return [];
  if (SNAPSHOT) {
    const dir = process.env.TA_SNAPSHOT_DIR;
    if (!dir) throw new Error('--snapshot には TA_SNAPSHOT_DIR が必要');
    const file = resolve(dir, { outbreak: 'who-don.json', security: 'cisa-kev.json', quake: 'usgs-quakes.json' }[layer]);
    const list = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : [];
    if (layer === 'quake') return existsSync(file) ? (await import('./fetch-usgs.mjs')).inspectQuakes(list, now.getTime()) : null;
    if (layer === 'outbreak') return (await import('./fetch-who-don.mjs')).processDonList(list, now.getTime());
    const { normalizeKev } = await import('./fetch-security.mjs');
    return list.map((v) => normalizeKev(v, now.getTime())).filter(Boolean);
  }
  if (layer === 'outbreak') return (await import('./fetch-who-don.mjs')).fetchOutbreaks();
  if (layer === 'security') return (await import('./fetch-security.mjs')).fetchSecurity();
  if (layer === 'quake') return (await import('./fetch-usgs.mjs')).fetchQuakes();
  throw new Error('unknown auto layer ' + layer);
}


async function main() {
  const errors = [];
  const base = 'data/curated/entries.json';
  const logRel = 'data/curated/changelog.json';
  errors.push(...validateCuratedPair(base, logRel));
  errors.push(...validateDirectory('data/directory/links.json'));
  errors.push(...validateEvidence());
  errors.push(...validateAnimals());
  errors.push(...validatePrefectures());
  errors.push(...validateConnections());
  errors.push(...validateSecurityLog(), ...validateOperatorNotes());
  errors.push(...validateHealthGuide());
  errors.push(...validateNotListed());
  errors.push(...validateDays());
  const { schemaVersion, reviewedAt, categories, countries, international, social } = readData('data/directory/links.json');
  // リンク集は「確認の記録」がある（AIが公式ページを開いて確認した fetched、または運用者が確認した operator）ものだけを公開する。
  // 記録のないもの・確認できなかったものは、確認できるまで表示しない（ops/LINK-SAFETY.md「迷ったら載せない」）
  const evidence = readData('data/directory/evidence.json').links;
  let hidden = 0;
  const shown = (block) =>
    Object.fromEntries(
      Object.entries(block).map(([layer, links]) => [
        layer,
        links.flatMap((l) => {
          if (!isShownLink(l, evidence)) return (hidden++, []);
          return [{ ...l, checkedAt: evidence[l.id].checkedAt }];
        }),
      ]),
    );
  const directory = {
    schemaVersion,
    reviewedAt,
    categories,
    countries: Object.fromEntries(Object.entries(countries).map(([id, b]) => [id, shown(b)])),
    international: shown(international),
    social: shown(social), // 公式Xアカウントも、確認の記録があるものだけ
    // 日本の都道府県の福祉ページ（福祉の探し方ページで使う）。確認の記録があるものだけ
    prefectures: readData('data/directory/prefectures.json').prefectures.map((p) => ({ ...p, links: shown({ l: p.links }).l, local: shown({ l: p.local || [] }).l })),
    // 探したが、いまは載せていないもの（名前と理由の種類だけ。理由の文は画面側の決まった文）
    notListed: readData('data/directory/not-listed.json').items.map(({ id, scope, target, name, reason }) => ({ id, scope, target, name, reason })),
  };
  if (hidden) console.log(`リンク集：確認の記録がない ${hidden} 件は表示しない（data/directory/evidence.json）`);
  const curated = readData(base);
  // 出典の書き出し（attribution）があるのに、要約もまた「〜によれば、」「According to 〜,」で始まると、画面で
  // 「〜によれば、〜によれば、」と二重になる。組み立てのときに要約の頭の分だけを外す（データ本体は変えない。2026-12-19）
  for (const it of curated.items) {
    if (!it.attribution || !it.summary) continue;
    const s = { ...it.summary };
    if (typeof s.ja === 'string') s.ja = s.ja.replace(/^[^、。]{1,40}によれば、/, '');
    // 「厚生労働省の案内によれば、厚生労働省が、〜」のように同じ機関の名前が続くときは、2つ目を外す（2026-12-25）
    const org = /^([^の（）]{2,20})(?:の|によれば)/.exec(it.attribution.ja || '')?.[1];
    for (const head of org ? [`${org}が`, `${org}は`] : []) if (s.ja?.startsWith(head)) s.ja = s.ja.slice(head.length).replace(/^、/, '');
    if (typeof s.en === 'string') s.en = s.en.replace(/^According to [^,]{1,80},\s*/, '');
    it.summary = s;
  }
  const changelog = readData(logRel);

  const snapAt = SNAPSHOT && process.env.TA_SNAPSHOT_AT && !Number.isNaN(Date.parse(process.env.TA_SNAPSHOT_AT)) ? new Date(process.env.TA_SNAPSHOT_AT).toISOString() : now.toISOString();
  // 取りに行く間隔の決まり（scripts/lib/fetch-plan.mjs）。公開版の定時実行だけで使い、手動実行・main の更新のときは全部取りに行く
  const LIVE = !OFFLINE && !SNAPSHOT;
  const prevMeta = LIVE ? await readPublished('data/meta.json') : null;
  const prevLog = cleanLog(prevMeta?.fetchLog);
  const force = !prevLog || process.env.GITHUB_EVENT_NAME !== 'schedule';
  const fetchLog = {};
  const prevLayers = {};
  const prevLayer = async (layer) => (layer in prevLayers ? prevLayers[layer] : (prevLayers[layer] = await readPublished(`data/layers/${layer}.json`)));
  // 取りに行かない回は、前回公開した項目を使う。前回の項目が無いときは取りに行く（何も消えないように）
  // 前回から変わっていないときは中身をもらわない（条件つきの取得）。URL が1つだけの情報源に限る（定時実行のときだけ使う）
  const CONDITIONAL_URLS = ['cisaKev', 'jpcertRss', 'ipaAlert', 'fdmaDisaster', 'fsaNews', 'ftcConsumer', 'scamwatchNews', 'ncscNews', 'nasaNews', 'nihNews', 'cdcMmwr', 'gdacsAlerts', 'swpcScales']
    .map((k) => fetchEndpoints[k])
    .filter(Boolean);
  if (LIVE && !force) useValidators(cleanValidators(prevMeta?.httpCache, CONDITIONAL_URLS));
  // 取りに行くかどうかは、前回の取得の記録と時刻だけで決める（前回の項目が0件でも、間隔が来るまでは取りに行かない）。
  // 前回公開したデータそのものを読めないとき（初回・障害）だけは、間隔に関係なく取りに行く（何も消えないように）
  const planned = async (key, layer, fetcher) => {
    if (!LIVE) return fetcher();
    const prevDoc = await prevLayer(layer);
    if (!isDue(key, prevLog, now.getTime(), { force })) {
      if (prevDoc) {
        fetchLog[key] = nextLog(prevLog, key, 'skipped');
        return { items: carriedItems(prevDoc, key), raw: 0, errors: 0, carried: true };
      }
      console.log(`::notice::${key}：前回公開したデータを読めないため、間隔に関係なく取りに行く`);
    }
    try {
      const got = await fetcher();
      fetchLog[key] = nextLog(prevLog, key, got && !got.error ? 'ok' : 'fail', now.getTime(), got?.error);
      return got;
    } catch (e) {
      if (e?.notModified) {
        // 相手が「前回から変わっていない」と返した：前回公開した項目を使う（前回のデータが無ければ、条件なしで取り直す）
        fetchLog[key] = nextLog(prevLog, key, 'ok', now.getTime());
        if (prevDoc) return { items: carriedItems(prevDoc, key), raw: 0, errors: 0, carried: true };
        forgetValidator(fetchEndpoints[key]);
        return fetcher();
      }
      fetchLog[key] = nextLog(prevLog, key, 'fail', now.getTime(), e);
      throw e;
    }
  };
  const auto = {};
  for (const layer of ['outbreak', 'security']) {
    const key = layer === 'outbreak' ? 'whoDon' : 'cisaKev';
    let got;
    try {
      got = await planned(key, layer, async () => ({ items: await loadAuto(layer) }));
    } catch (e) {
      // 取得できないとき：最後に取れてから3日以内なら、前回公開した内容で公開を続ける（ほかの分野の更新まで止めない。画面の取得時刻は、最後に取れた時刻のまま）。
      // 3日を過ぎたら、いままでどおり公開を止める。前回の内容も、下の検査をもう一度通す
      const items = carriedItems(LIVE ? await prevLayer(layer) : null, key);
      if (!canCarry(prevLog?.[key], items.length, now.getTime())) throw e;
      console.log(`::warning::${key} を取得できなかった（${e.message}）。前回の内容で公開を続ける`);
      got = { items };
    }
    auto[layer] = got.items;
    errors.push(...validateItems(auto[layer], { layer, curated: false }));
    if (!OFFLINE && !SNAPSHOT && auto[layer].length === 0) errors.push(`${layer}: 取得結果が0件 — 異常とみなして公開を中止`);
  }
  // 補助の自動取得（USGS の地震、公的機関の RSS の見出し）。取れなくても公開は止めない（その情報源の項目が無いだけ）。
  // 状態は、最後の検査が終わってから情報源ごとに決める：
  //   ok      … 取得でき、正しい項目が1件以上ある
  //   empty   … 取得できたが、対象の項目が0件（正常な0件）
  //   invalid … 応答に項目はあるが、検査を通った項目が0件で、異常な項目があった（壊れた応答の疑い）
  //   failed  … 通信・応答の形の異常で取得できなかった
  //   notFetched … ネットなしの確認版（スナップショットにその情報源のファイルが無いときも）
  // 取得時刻は ok と empty のときだけ付ける（失敗や全件異常を「取得成功」に見せない）
  const feeds = {}; // key -> { layer, status, raw, dropped }
  const extra = { quake: [], crime: [], disaster: [], research: [], security: [], prevent: [], programs: [], observances: [], volunteer: [] };
  const accept = (key, layer, got, maxShown) => {
    if (!got) return (feeds[key] = { layer, status: 'notFetched', raw: 0, dropped: 0 });
    if (got.error) {
      console.log(`::warning::${key} を取得できなかった（${got.error}）`);
      return (feeds[key] = { layer, status: 'failed', raw: 0, dropped: 0 });
    }
    // 形の正しくない項目は、その項目だけ除く（1件の異常で一覧全体や公開を止めない）
    const valid = got.items.filter((it) => {
      const bad = validateItems([it], { layer, curated: false });
      if (bad.length) console.log(`::warning::${key} の項目を除外：${bad[0]}`);
      return bad.length === 0;
    });
    const dropped = got.errors + (got.items.length - valid.length);
    if (dropped) console.log(`::warning::${key} の項目のうち ${dropped} 件を異常として除外`);
    // 1つの情報源だけで分野が埋まらないよう、情報源ごとの上限（新しい順）を設ける
    extra[layer].push(...(maxShown ? valid.slice(0, maxShown) : valid));
    feeds[key] = { layer, status: quakeStatusOf({ raw: got.raw, normalized: got.items.length, errors: got.errors, valid: valid.length }), raw: got.raw, dropped };
    // 取りに行かなかった回でも、前の回の取得が失敗のままなら「取れていない」を知らせ続ける（0件を「何も無い」に見せない）
    if (got.carried && fetchLog[key]?.fails) feeds[key].status = 'failed';
  };
  if (enabledFetchers.usgsQuakes) {
    if (OFFLINE) accept('usgsQuakes', 'quake', null);
    else {
      let got;
      try {
        got = await planned('usgsQuakes', 'quake', () => loadAuto('quake'));
      } catch (e) {
        got = { error: e.message };
      }
      accept('usgsQuakes', 'quake', got);
    }
  }
  {
    const { FEEDS, inspectFeed, fetchFeeds } = await import('./fetch-feeds.mjs');
    const on = FEEDS.filter((f) => enabledFetchers[f.key]);
    let results = {};
    if (SNAPSHOT) {
      // 確認版：TA_SNAPSHOT_DIR に <key>.xml があれば、それを本番と同じ処理で読む
      for (const f of on) {
        const file = resolve(process.env.TA_SNAPSHOT_DIR, `${f.key}.xml`);
        if (!existsSync(file)) continue;
        try {
          results[f.key] = inspectFeed(f, readFileSync(file, 'utf8'), now.getTime());
        } catch (e) {
          results[f.key] = { error: e.message };
        }
      }
    } else if (!OFFLINE) {
      // 間隔が来ていない情報源は取りに行かず、前回公開した項目を使う（公表から7日以内は大きく表示、の判定だけやり直す）
      const due = new Set();
      for (const f of on) {
        const got = await planned(f.key, f.layer, async () => (due.add(f.key), null));
        if (got?.carried) results[f.key] = { ...got, items: got.items.map((it) => ({ ...it, importance: withinDays(it.publishedAt, 7, now.getTime()) ? 'major' : 'minor' })) };
      }
      const fresh = await fetchFeeds((key) => due.has(key));
      for (const [k, r] of Object.entries(fresh)) {
        if (r?.notModified) {
          // 前回から変わっていない：前回公開した項目を使う（前回のデータが無ければ、条件なしで取り直す）
          const f = on.find((x) => x.key === k);
          const prevDoc = await prevLayer(f.layer);
          if (prevDoc) results[k] = { items: carriedItems(prevDoc, k).map((it) => ({ ...it, importance: withinDays(it.publishedAt, 7, now.getTime()) ? 'major' : 'minor' })), raw: 0, errors: 0, carried: true };
          else {
            forgetValidator(fetchEndpoints[k]);
            results[k] = (await fetchFeeds((key) => key === k))[k];
          }
          fetchLog[k] = nextLog(prevLog, k, results[k] && !results[k].error ? 'ok' : 'fail', now.getTime(), results[k]?.error);
          continue;
        }
        results[k] = r;
        fetchLog[k] = nextLog(prevLog, k, r && !r.error ? 'ok' : 'fail', now.getTime(), r?.error);
      }
    }
    for (const f of on) accept(f.key, f.layer, results[f.key] || null, f.maxShown);
  }
  // JPCERT/CC の注意喚起（ITセキュリティの補助の取得元）。失敗しても CISA の情報は残し、取得元ごとの状態を meta に残す
  if (enabledFetchers.jpcertRss) {
    const { inspectJpcertRdf, fetchJpcert } = await import('./fetch-security.mjs');
    let got = null;
    if (SNAPSHOT) {
      const file = resolve(process.env.TA_SNAPSHOT_DIR, 'jpcertRss.xml');
      if (existsSync(file))
        try {
          got = inspectJpcertRdf(readFileSync(file, 'utf8'), now.getTime());
        } catch (e) {
          got = { error: e.message };
        }
    } else if (!OFFLINE)
      try {
        got = await planned('jpcertRss', 'security', () => fetchJpcert(now.getTime()));
      } catch (e) {
        got = { error: e.message };
      }
    accept('jpcertRss', 'security', got);
  }
  // 防災の補助の取得元：GDACS（国連・欧州委員会の世界災害警報。オレンジ・赤だけ）と、気象庁の防災情報XML（特別警報・津波警報・噴火警報）。
  // 失敗しても公開は止めない。前回の項目を引き継ぐときも、保持日数を過ぎたものは外す（古い警報を今の警報に見せない）
  for (const [key, mod] of [
    ['gdacsAlerts', './fetch-gdacs.mjs'],
    ['jmaWarnings', './fetch-jma.mjs'],
  ]) {
    if (!enabledFetchers[key]) continue;
    const m = await import(mod);
    const keepDays = key === 'gdacsAlerts' ? m.GDACS_KEEP_DAYS : m.JMA_KEEP_DAYS;
    const maxShown = key === 'gdacsAlerts' ? m.GDACS_MAX_SHOWN : m.JMA_MAX_SHOWN;
    let got = null;
    try {
      if (SNAPSHOT) {
        if (key === 'gdacsAlerts') {
          const file = resolve(process.env.TA_SNAPSHOT_DIR, 'gdacsAlerts.json');
          if (existsSync(file)) got = m.inspectGdacs(JSON.parse(readFileSync(file, 'utf8')), now.getTime());
        } else {
          const files = ['jmaExtra', 'jmaEqvol'].map((k) => resolve(process.env.TA_SNAPSHOT_DIR, `${k}.xml`));
          if (files.every(existsSync)) {
            const rs = ['jmaExtra', 'jmaEqvol'].map((k, i) => m.inspectJma(k, readFileSync(files[i], 'utf8'), now.getTime()));
            got = { items: rs.flatMap((r) => r.items), raw: rs.reduce((n, r) => n + r.raw, 0), errors: rs.reduce((n, r) => n + r.errors, 0) };
          }
        }
      } else if (!OFFLINE) {
        got = await planned(key, 'disaster', () => (key === 'gdacsAlerts' ? m.fetchGdacs(now.getTime()) : m.fetchJma(now.getTime())));
        if (got?.carried) got = { ...got, items: got.items.filter((it) => withinDays(it.publishedAt, keepDays, now.getTime())) };
      }
    } catch (e) {
      got = { error: e.message };
    }
    accept(key, 'disaster', got, maxShown);
    // 取れなかった回も、前回公開した項目は残す（消えると、警報が無くなったように見えるため）。保持日数を過ぎたものは外す。状態は failed のまま
    if (LIVE && got?.error) {
      const keep = carriedItems(await prevLayer('disaster'), key).filter((it) => withinDays(it.publishedAt, keepDays, now.getTime()) && validateItems([it], { layer: 'disaster', curated: false }).length === 0);
      extra.disaster.push(...keep.slice(0, maxShown));
    }
  }
  // 地震（日本）：気象庁の「震源・震度に関する情報」から、最大震度５弱以上の地震だけ（2026-12-10 運用者の決定）。
  // 新しく出た電文だけを取りに行くため、前回公開した項目（jmaquakes-）に足していく。失敗しても公開は止めない（前回の項目を引き継ぐ）
  let quakesPart = false; // 一部の電文が読めなかった回
  let quakeDetails = []; // 今回読んだ電文（「今日の世界」の、この2日の地震に使う）
  if (enabledFetchers.jmaQuakes) {
    const q = await import('./fetch-jma-quake.mjs');
    let got = null;
    let previous = [];
    try {
      if (SNAPSHOT) {
        // 確認版：TA_SNAPSHOT_DIR に jmaEqvol.xml と、jmaQuake/ に電文（ファイル名は電文の URL の最後と同じ）があれば読む
        const feed = resolve(process.env.TA_SNAPSHOT_DIR, 'jmaEqvol.xml');
        if (existsSync(feed)) {
          const at = Date.parse(snapAt);
          const { picked } = q.pickDetails(q.readQuakeEntries(readFileSync(feed, 'utf8')), { now: at, since: at - 3 * 86400000 });
          const details = [];
          let errors = 0;
          for (const e of picked) {
            const file = resolve(process.env.TA_SNAPSHOT_DIR, 'jmaQuake', e.url.split('/').pop());
            try {
              if (existsSync(file)) details.push(q.readQuakeDetail(readFileSync(file, 'utf8')));
            } catch {
              errors++;
            }
          }
          const r = q.mergeJmaQuakes(details, [], at);
          got = { items: r.items, raw: picked.length, errors: errors + r.errors };
        }
      } else if (!OFFLINE) {
        const { readEqvolOnce } = await import('./fetch-jma.mjs');
        previous = LIVE ? carriedItems(await prevLayer('quake'), 'jmaQuakes') : [];
        const since = Date.parse(prevLog?.jmaQuakes?.fetchedAt || '');
        got = await planned('jmaQuakes', 'quake', () => q.fetchJmaQuakes({ now: now.getTime(), since, previous, readFeed: readEqvolOnce }));
        if (got?.carried) got = { ...got, items: got.items.filter((it) => withinDays(it.publishedAt, RULES.quake.keepDays, now.getTime())) };
        quakeDetails = got?.details || [];
        quakesPart = !got?.error && (got?.errors || 0) > 0;
      }
    } catch (e) {
      got = { error: e.message };
    }
    accept('jmaQuakes', 'quake', got, q.JMA_QUAKE_MAX_SHOWN);
    // 取得に失敗した回も、前回公開した項目は残す（新しく出た電文だけを足していく仕組みのため、消すと戻らない）。状態は failed のまま
    if (got?.error && previous.length) {
      const keep = previous.filter((it) => withinDays(it.publishedAt, RULES.quake.keepDays, now.getTime()) && validateItems([it], { layer: 'quake', curated: false }).length === 0);
      extra.quake.push(...keep.slice(0, q.JMA_QUAKE_MAX_SHOWN));
    }
  }
  // 画面に出す「取得時刻」は、組み立てた時刻ではなく、情報源から実際に取得できた時刻にする（2026-12 レビューでの指摘）。
  // 取りに行かなかった回（間隔の前・前回の項目を使った回）は、前回に取得できた時刻のまま。情報源が複数ある分野は、いちばん古いものを示す
  // （「少なくともこの時刻までの情報」と読めるように、新しく見せない）。記録が無いとき（初回・手動実行で全部取った回）は今の時刻
  const logNow = { ...(prevLog || {}), ...fetchLog };
  const actualAt = (keys) => {
    if (!LIVE) return SNAPSHOT ? snapAt : now.toISOString();
    const times = keys.map((k) => Date.parse(logNow[k]?.fetchedAt || '')).filter((t) => Number.isFinite(t) && t <= now.getTime());
    return times.length ? new Date(Math.min(...times)).toISOString() : now.toISOString();
  };
  const fetchedAt = (layer) => {
    const okKeys = Object.entries(feeds)
      .filter(([, f]) => f.layer === layer && (f.status === 'ok' || f.status === 'empty'))
      .map(([k]) => k);
    return okKeys.length ? actualAt(okKeys) : null;
  };
  if (errors.length) {
    console.error(`検査失敗のため公開を中止: ${errors.length}件`);
    for (const e of errors.slice(0, 50)) console.error(' - ' + e);
    process.exit(1);
  }

  const layers = {
    outbreak: { kind: 'auto', retrievedAt: OFFLINE ? null : SNAPSHOT ? snapAt : actualAt(['whoDon']), items: fitCount(applySupersede(auto.outbreak, now), RULES.outbreak.keepDays, now) },
    security: { kind: 'auto', retrievedAt: OFFLINE ? null : SNAPSHOT ? (auto.security.length ? snapAt : null) : actualAt(['cisaKev', ...Object.entries(feeds).filter(([, f]) => f.layer === 'security' && (f.status === 'ok' || f.status === 'empty')).map(([k]) => k)]), items: fitCount(applySupersede([...auto.security, ...extra.security], now), RULES.securityKev.keepDays, now) },
  };
  // 手動掲載の分野も、新しい順に最大100件（新しい情報が入ると、古いものから表示を外れる）
  // 期間限定の情報は、終わりの日時を過ぎたら出さない（data/curated/temporary.json。scripts/lib/temporary.mjs）
  const temporary = readData('data/curated/temporary.json');
  {
    const errs = validateTemporary(temporary, curated.items.map((x) => x.id), readData('data/curated/connections.json').themes.flatMap((th) => th.items));
    if (errs.length) {
      console.error(`検査失敗のため公開を中止: ${errs.join('／')}`);
      process.exit(1);
    }
  }
  const { live, archive: kept, untilOf } = splitTemporary(curated.items, temporary, now.getTime());
  const withUntil = (it) => (untilOf.has(it.id) ? { ...it, until: untilOf.get(it.id) } : it);
  const curatedOf = (...ls) => live.filter((it) => ls.includes(it.layer));
  // 研究と対策：手動掲載＋CDC などの自動の見出し（自動の分は情報源ごとの上限つき）
  layers.research = { kind: Object.values(feeds).some((f) => f.layer === 'research') ? 'mixed' : 'curated', retrievedAt: fetchedAt('research'), reviewedAt: curated.reviewedAt, items: fitCount(applySupersede([...curatedOf('research'), ...extra.research], now), null, now, MAX_BY_LAYER.research ?? undefined) };
  // こころと福祉：手動掲載の「こころ」と「福祉」を一つの分野で表示する（元の分類は sub に残し、画面で小さく示す）
  layers.care = {
    kind: 'curated',
    reviewedAt: curated.reviewedAt,
    items: fitCount(applySupersede(curatedOf('mental', 'welfare'), now), null, now, MAX_BY_LAYER.care ?? undefined).map((it) => ({ ...it, layer: 'care', sub: it.layer })),
  };
  // 灯（ともしび）の分野（2026-12-12 追加）：予防と医療の備え・新しい支援の制度・国際デーと啓発・助け合いとボランティア。
  // 手動掲載に、WHO のニュースの見出し（予防・国際デー。2026-12-12）を足す（自動の分は情報源ごとの上限つき）
  for (const layer of ['prevent', 'programs', 'observances', 'volunteer']) {
    const hasFeed = Object.values(feeds).some((f) => f.layer === layer);
    layers[layer] = { kind: hasFeed ? 'mixed' : 'curated', ...(hasFeed ? { retrievedAt: fetchedAt(layer) } : {}), reviewedAt: curated.reviewedAt, items: fitCount(applySupersede([...curatedOf(layer), ...extra[layer]], now), null, now, MAX_BY_LAYER[layer] ?? undefined) };
  }
  // 防犯（詐欺・闇バイトなどの注意喚起）と防災（災害の被害状況）：手動掲載＋公的機関の自動の見出し
  for (const layer of ['crime', 'disaster']) {
    const hasFeed = Object.values(feeds).some((f) => f.layer === layer);
    layers[layer] = {
      kind: hasFeed ? 'mixed' : 'curated',
      retrievedAt: fetchedAt(layer),
      reviewedAt: curated.reviewedAt,
      items: fitCount(applySupersede([...extra[layer], ...curatedOf(layer)], now), RULES[layer].keepDays, now, undefined, RULES[layer].fillDays),
    };
  }
  // 地震：自動取得だけ（専用の分野。ほかの分野の情報を押し流さない）。世界は USGS（M5.5以上）、日本は気象庁（最大震度５弱以上）。
  // 同じ地震が両方にあるときは気象庁の方を出す（site/js/quake-core.js の dropJapanDuplicates。ブラウザでの直接取得と同じ決まり）
  layers.quake = { kind: 'auto', retrievedAt: fetchedAt('quake'), items: fitCount(applySupersede(dropJapanDuplicates(extra.quake), now), RULES.quake.keepDays, now) };
  // 今日の動物たち：日本時間の日付で、豆知識の一覧から自動で選ぶ（毎時の公開でも、同じ日なら同じ動物）
  const animals = readData('data/curated/animals.json');
  const todayJ = new Date(now.getTime() + 9 * 3600000).toISOString().slice(0, 10);
  layers.animals = { kind: 'daily', reviewedAt: animals.reviewedAt, items: toItems(pickDaily(animals.facts, todayJ), todayJ) };

  rmSync(OUT, { recursive: true, force: true });
  cpSync(resolve(ROOT, 'site'), OUT, { recursive: true });
  // 見た目の指定（CSS）は、公開するものから説明の文（コメント）と空行を外して軽くする（2026-12-23。中身は変えない）
  for (const f of readdirSync(resolve(OUT, 'css')).filter((n) => n.endsWith('.css'))) {
    const p = resolve(OUT, 'css', f);
    writeFileSync(p, stripCssComments(readFileSync(p, 'utf8')));
  }
  // どのページからも読まれていない美術館の古いファイル（以前の版の絵と音源、約5MB）は、公開するものに入れない。
  // リポジトリから消したあとは、この一覧も消してよい。どこかのページが読み込むようになったら、ここで止める
  for (const f of UNUSED_MUSEUM) {
    const name = f.split('/').pop();
    const dir = resolve(ROOT, 'site/museum', f.split('/').slice(0, -1).join('/'));
    for (const page of ['index.html', 'index.en.html']) if (existsSync(resolve(dir, page)) && readFileSync(resolve(dir, page), 'utf8').includes(`"${name}"`)) throw new Error(`公開から外すファイルをページが読み込んでいる: ${f}`);
    rmSync(resolve(OUT, 'museum', f), { force: true });
  }
  // 「このサイトの更新」：JavaScript が使えないとき・データを読めないときのために、新しい20件を文字で入れておく（使えるときは updates.js が全部の一覧に置き換える）
  {
    const log = readData('data/curated/changelog.json').entries.slice(-20).reverse();
    for (const [page, lang] of [['updates.html', 'ja'], ['updates.en.html', 'en']]) {
      const f = resolve(OUT, page);
      const li = log.map((e) => `<li><time datetime="${escHtml(e.date)}">${escHtml(e.date)}</time> ${escHtml(e.summary[lang])}</li>`).join('');
      writeFileSync(f, readFileSync(f, 'utf8').replace(/<div id="changelog">[^<]*<\/div>/, () => `<div id="changelog"><ul>${li}</ul></div>`));
    }
  }
  mkdirSync(resolve(OUT, 'data/layers'), { recursive: true });
  // 年末年始の相談窓口の案内：12月20日〜1月3日（日本時間）だけ出す。その年の内容に入れ替えていなければ、公式の一覧への短い案内にする
  for (const [f, lang] of [['kokoro-care.html', 'ja'], ['kokoro-care.en.html', 'en']]) {
    const p = resolve(OUT, f);
    let page;
    try {
      page = readFileSync(p, 'utf8'); // 有無を先に調べず、読めたときだけ直す
    } catch {
      continue;
    }
    const r = applyYearEnd(page, lang, now.getTime());
    if (r.state === 'generic') console.warn(`${f}：年末年始の相談窓口の案内が、まだ今年の内容ではない。公式の一覧への案内だけを出す（docs/OPERATIONS.md）`);
    writeFileSync(p, r.html);
  }
  // 期限つきの段落（<!-- until:日時 --> … <!-- /until -->）：過ぎたものは、公開するページから外す
  for (const f of readdirSync(OUT).filter((n) => n.endsWith('.html'))) {
    const p = resolve(OUT, f), page = readFileSync(p, 'utf8');
    if (/<!-- \/?(until|from)\b/.test(page)) writeFileSync(p, applyUntilBlocks(applyFromBlocks(page, now.getTime()), now.getTime()));
  }
  // 福祉・住まい・支援制度のことばの説明（2026-12-18）：<!-- gen:terms --> のあるページに、本文に出てくることばの説明を入れる。
  // ほかの差し替えより先に行う（あとの処理が、このページを元のページとして読むため）
  for (const f of readdirSync(OUT).filter((n) => n.endsWith('.html'))) {
    const p = resolve(OUT, f);
    const src = readFileSync(p, 'utf8');
    if (!src.includes('<!-- gen:terms -->')) continue;
    const lang = f.endsWith('.en.html') ? 'en' : 'ja';
    const html = replaceBlock(linkTerms(src, lang), 'terms', renderTerms(src, lang));
    const errs = verifyGenerated(html, src, () => true);
    if (errs.length) throw new Error(`${f}：${errs.join('／')}`);
    writeFileSync(p, html);
  }

  // 宇宙へ画面の宇宙天気（米国 NOAA SWPC の尺度 R・S・G のいまの値）。取れなくても公開は止めない（その表示が出ないだけ）
  let spaceWeather = null;
  let prevSw = null;
  if (enabledFetchers.swpcScales) {
    const m = await import('./fetch-swpc.mjs');
    try {
      if (SNAPSHOT) {
        const file = resolve(process.env.TA_SNAPSHOT_DIR, 'swpcScales.json');
        if (existsSync(file)) spaceWeather = m.inspectSwpc(JSON.parse(readFileSync(file, 'utf8')), now.getTime());
      } else if (LIVE) {
        prevSw = m.cleanSpaceWeather(prevMeta?.spaceWeather);
        if (!isDue('swpcScales', prevLog, now.getTime(), { force })) {
          spaceWeather = prevSw;
          fetchLog.swpcScales = nextLog(prevLog, 'swpcScales', 'skipped');
        } else {
          try {
            spaceWeather = await m.fetchSwpc(now.getTime());
            fetchLog.swpcScales = nextLog(prevLog, 'swpcScales', 'ok', now.getTime());
          } catch (e) {
            if (e?.notModified && prevSw) {
              spaceWeather = prevSw;
              fetchLog.swpcScales = nextLog(prevLog, 'swpcScales', 'ok', now.getTime());
            } else {
              fetchLog.swpcScales = nextLog(prevLog, 'swpcScales', 'fail', now.getTime(), e);
              throw e;
            }
          }
        }
      }
    } catch (e) {
      console.log(`::warning::swpcScales を取得できなかった（${e.message}）`);
      spaceWeather = prevSw; // 取れない回は、前回の値を残す（観測の時刻は画面に出る）
    }
  }
  // 「今日の世界」のデータ：天気（空港の観測）・何の日・今日の英単語。天気が取れなくても公開は止めない（天気の欄に、公式ページの案内だけが出る）
  let weather = null;
  if (enabledFetchers.metar) {
    const m = await import('./fetch-metar.mjs');
    try {
      if (SNAPSHOT) {
        const file = resolve(process.env.TA_SNAPSHOT_DIR, 'metar.json');
        if (existsSync(file)) weather = m.inspectMetar(JSON.parse(readFileSync(file, 'utf8')), Date.parse(snapAt));
      } else if (LIVE) {
        const prev = m.cleanWeather((await readPublished('data/today.json'))?.weather, now.getTime());
        // 前回の観測が残っていなくても、決めた間隔（続けて失敗したあとの待ち時間）は守る
        fetchLog.metarMore = nextLog(prevLog, 'metarMore', 'skipped');
        if (!isDue('metar', prevLog, now.getTime(), { force })) {
          weather = prev;
          fetchLog.metar = nextLog(prevLog, 'metar', 'skipped');
        } else {
          try {
            const wantMore = isDue('metarMore', prevLog, now.getTime(), { force });
            const got = await m.fetchMetar(now.getTime(), { wantMore, prev });
            weather = got.weather;
            if (wantMore) fetchLog.metarMore = nextLog(prevLog, 'metarMore', got.moreError ? 'fail' : 'ok', now.getTime(), got.moreError);
            if (got.moreError) console.log(`::warning::metarMore を取得できなかった（${got.moreError}）`);
            fetchLog.metar = nextLog(prevLog, 'metar', 'ok', now.getTime());
          } catch (e) {
            weather = prev; // 前回の観測が6時間以内なら、それを使う（観測の時刻は画面に出る）
            fetchLog.metar = nextLog(prevLog, 'metar', 'fail', now.getTime(), e);
            console.log(`::warning::metar を取得できなかった（${e.message}）`);
          }
        }
      }
    } catch (e) {
      console.log(`::warning::metar の処理に失敗した（${e.message}）`);
    }
  }
  {
    // 非営利の情報源の見出し（自由に使える利用条件のものだけ）。取りに行かない回・取れない回は、公開中の分を使う
    let open = [];
    if (LIVE) {
      const o = await import('./fetch-open-news.mjs');
      const prev = o.cleanOpenNews((await readPublished('data/today.json'))?.open, now.getTime());
      const res = await o.fetchOpenNews((key) => isDue(key, prevLog, now.getTime(), { force }), now.getTime());
      for (const s of o.OPEN_SOURCES) {
        const r = res[s.key];
        fetchLog[s.key] = nextLog(prevLog, s.key, !r ? 'skipped' : r.error ? 'fail' : 'ok', now.getTime(), r?.error);
        if (r?.error) console.log(`::warning::${s.key} を取得できなかった（${r.error}）`);
      }
      open = o.cleanOpenNews([...Object.values(res).flatMap((r) => r.items || []), ...prev], now.getTime());
    }
    // 予報・この2日の地震・各地のイベント（日本）。取りに行かない回・取れない回は、公開中の分を使う（古いものは中で落ちる）。どれが失敗しても公開は止めない
    let partAt = quakesPart ? now.toISOString() : null, forecast = {}, quakes = [], events = [], eventsAt = null, abroad = {}; // eventsAt：イベントを最後に読めた時刻（読めていないときと、0件のときを、画面で言い分けるため）
    if (LIVE) {
      const last = await readPublished('data/today.json'), pub = last || {};
      const step = async (key, use, run) => {
        const go = enabledFetchers[key] && (!last || isDue(key, prevLog, now.getTime(), { force })); // 前回の分を読めないときは、間隔に関係なく取りに行く（空のまま公開しない）
        fetchLog[key] = nextLog(prevLog, key, 'skipped');
        if (go) {
          try {
            use(await run());
            fetchLog[key] = nextLog(prevLog, key, 'ok', now.getTime());
          } catch (e) {
            fetchLog[key] = nextLog(prevLog, key, 'fail', now.getTime(), e);
            console.log(`::warning::${key} を取得できなかった（${e.message}）`);
          }
        }
      };
      const fc = await import('./fetch-jma-forecast.mjs');
      forecast = fc.cleanForecast(pub.forecast, now.getTime());
      await step('jmaRegular', (r) => { forecast = r.forecast; if (r.left || r.errors) console.log(`予報：残り ${r.left} 件は次の回に読む・形の違うもの ${r.errors} 件`); }, () => fc.fetchForecast({ now: now.getTime(), prev: forecast }));
      quakes = (await import('./fetch-jma-quake.mjs')).recentQuakes(quakeDetails, pub.quakes, now.getTime());
      const ev = await import('./fetch-events.mjs');
      events = ev.cleanEvents(pub.events, todayJ);
      if (!partAt && now.getTime() - Date.parse(pub.quakesPartAt || '') < 2 * 86400000) partAt = pub.quakesPartAt;
      eventsAt = Number.isFinite(Date.parse(pub.eventsAt)) ? new Date(pub.eventsAt).toISOString() : null;
      const met = await import('./fetch-met-forecast.mjs');
      if (enabledFetchers.metNorway) {
        abroad = met.cleanMet(pub.abroad, now.getTime());
        await step('metNorway', (r) => { abroad = r; }, () => met.fetchMet({ now: now.getTime(), prev: abroad }));
      }
      await step('bodikEvents', (r) => { events = ev.cleanEvents(r, todayJ); eventsAt = now.toISOString(); }, () => ev.fetchEvents({ today: todayJ }));
    }
    const { days } = readData('data/curated/days.json');
    writeFileSync(resolve(OUT, 'data/today.json'), JSON.stringify({ builtAt: now.toISOString(), quakesAt: (fetchLog.jmaQuakes || prevLog?.jmaQuakes)?.fetchedAt || null, ...(partAt ? { quakesPart: true, quakesPartAt: partAt } : {}), weather, days, word: dailyWord(todayJ), terms: dailyTerms(todayJ), forecast, abroad, quakes, events, eventsAt, open }));
  }
  const meta = { builtAt: now.toISOString(), mode: OFFLINE ? 'offline' : SNAPSHOT ? 'snapshot' : 'live', layers: {} };
  for (const [layer, v] of Object.entries(layers)) {
    // 自動取得の分野が確認版で空のときは「未取得」（準備中ではない）
    // 地震のように自動取得だけの分野：取得できた（0件を含む）なら ok、公開版で取得に失敗したら fetchFailed
    const lf = Object.values(feeds).filter((f) => f.layer === layer).map((f) => f.status);
    const status = v.items.length
      ? 'ok'
      : v.kind === 'auto' && lf.includes('notFetched')
        ? 'notFetched'
        : v.kind === 'auto' && lf.some((x) => x === 'ok' || x === 'empty')
          ? 'ok'
          : (v.kind === 'auto' || v.kind === 'mixed') && lf.some((x) => x === 'failed' || x === 'invalid')
            ? 'fetchFailed' // 手動掲載も0件で、自動取得も失敗した混合分野は「準備中」ではなく「取得できなかった」と示す
            : v.kind === 'auto' && (SNAPSHOT || OFFLINE)
              ? 'notFetched'
              : 'preparing';
    writeFileSync(resolve(OUT, `data/layers/${layer}.json`), JSON.stringify({ layer, status, ...v, items: v.items.map(withUntil) }));
    meta.layers[layer] = { kind: v.kind, status, count: v.items.filter((x) => !x.superseded).length, retrievedAt: v.retrievedAt ?? null, reviewedAt: v.reviewedAt ?? null };
    const fs = Object.entries(feeds).filter(([, f]) => f.layer === layer);
    if (fs.length) meta.layers[layer].feeds = Object.fromEntries(fs.map(([k, f]) => [k, { status: f.status, raw: f.raw, dropped: f.dropped }]));
  }
  // 更新履歴（全件。古い記録も消さない）
  const log = publicChangelog(changelog.entries);
  writeFileSync(resolve(OUT, 'data/changelog.json'), JSON.stringify({ mode: meta.mode, entries: log }));
  // 過去の記録の一覧（データベース）：手動で掲載した情報（entries.json）を、表示から外れたものも含めてすべて出す。
  // 自動取得の情報は保存しない（Actions に書き込み権限を持たせないため。2026-10-27 運用者の決定）
  const ARCHIVE_LAYER = { mental: 'care', welfare: 'care' };
  const archive = kept
    .map(withUntil)
    .map(({ until, id, layer, title, summary, attribution, tags, countries, publishedAt, checkedAt, source, sourceType, nature }) => ({
      id,
      layer: ARCHIVE_LAYER[layer] || layer,
      ...(ARCHIVE_LAYER[layer] ? { sub: layer } : {}),
      title,
      summary,
      ...(attribution ? { attribution } : {}),
      tags: tags || [],
      countries: countries || [],
      publishedAt,
      checkedAt,
      source,
      sourceType,
      ...(nature ? { nature } : {}),
      ...(until ? { until } : {}),
    }))
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt) || a.id.localeCompare(b.id));
  writeFileSync(resolve(OUT, 'data/archive.json'), JSON.stringify({ reviewedAt: curated.reviewedAt, count: archive.length, items: archive }));
  // 「つながりを見る」：運用者が選んだテーマごとに、手動掲載の項目を並べる（data/curated/connections.json。検査は validateConnections）
  // 画面がこのファイルだけで描けるように、項目の見出し・分野・公表日・国・出典・性質を写す（要約は過去の記録の一覧と同じもの）
  {
    const conn = readData('data/curated/connections.json');
    const byId = new Map(archive.map((x) => [x.id, x]));
    const used = new Set(conn.themes.flatMap((th) => th.items));
    writeFileSync(
      resolve(OUT, 'data/connections.json'),
      JSON.stringify({
        reviewedAt: conn.reviewedAt,
        themes: conn.themes.map(({ id, title, summary, note, items }) => ({ id, title, summary, ...(note ? { note } : {}), items })),
        items: Object.fromEntries([...used].map((id) => [id, byId.get(id)])),
      }),
    );
  }
  // 「世界をくらべる」：世界銀行の指標（補助の情報。取得できなくても公開は止めない。確認版では取得しない）
  {
    const countryIds = new Set(readCode('site/data/geo/country-index.json').map((c) => c.id));
    // 年単位の統計なので、24時間に1回だけ取りに行く。それ以外の回は、前回公開した内容（指標の並びが同じときだけ）を使う。
    // 続けて失敗しているときも、決めた間隔（待ち時間）を守る
    let compare = null;
    if (LIVE) {
      const prev = await readPublished('data/compare.json');
      const keys = (doc) => (Array.isArray(doc?.indicators) ? doc.indicators.map((i) => i.key).join(',') : '');
      const same = prev && keys(prev) === keys(await buildCompare({ countryIds, offline: true, now }));
      if (same && !isDue('worldBank', prevLog, now.getTime(), { force })) {
        compare = { retrievedAt: prev.retrievedAt ?? null, indicators: prev.indicators };
        fetchLog.worldBank = nextLog(prevLog, 'worldBank', 'skipped');
      } else {
        const fresh = await buildCompare({ countryIds, offline: false, now });
        fetchLog.worldBank = nextLog(prevLog, 'worldBank', fresh.indicators.some((i) => i.status === 'ok') ? 'ok' : 'fail', now.getTime(), new Error(fresh.indicators.find((i) => i.why)?.why || 'format'));
        compare = keepLast(fresh, same ? prev : null);
      }
    }
    if (!compare) compare = await buildCompare({ countryIds, offline: true, now });
    for (const ind of compare.indicators)
      if (!isAllowedUrl(ind.source.url)) {
        console.error(`検査失敗のため公開を中止: ${ind.key} の出典のURLが許可リストに無い`);
        process.exit(1);
      }
    writeFileSync(resolve(OUT, 'data/compare.json'), JSON.stringify({ mode: meta.mode, ...compare }));
    meta.compare = Object.fromEntries(compare.indicators.map((i) => [i.key, { status: i.status, count: i.count, ...(i.why ? { why: i.why } : {}) }]));
  }
  // 取りに行った時刻・失敗の回数（次の回が「取りに行くか」を決めるのに使う。公開ページには表示しない）
  if (spaceWeather) meta.spaceWeather = spaceWeather;
  if (LIVE) {
    // 最後に自己テストを全部通した時刻とコミット（should-publish.mjs が、次の回で省けるかを決めるのに使う）
    const tested = testedRecord(process.env.SELF_TEST_FULL, prevMeta?.tested, process.env.GITHUB_SHA, now.toISOString());
    if (tested) meta.tested = tested;
    meta.fetchLog = { ...(prevLog || {}), ...fetchLog };
    meta.httpCache = { ...cleanValidators(prevMeta?.httpCache, CONDITIONAL_URLS), ...learnedValidators(CONDITIONAL_URLS) };
  }
  writeFileSync(resolve(OUT, 'data/meta.json'), JSON.stringify(meta));
  writeFileSync(resolve(OUT, 'data/directory.json'), JSON.stringify(directory));
  {
    // 日本の外から見たときに出す、その国の公式サイト（公開するリンク集から4件まで。今日の世界だけで使う小さなファイル）
    const links = {};
    for (const [id, v] of Object.entries(directory.countries)) {
      const urls = new Set();
      links[id] = ['safety', 'outbreak', 'security', 'welfare', 'research', 'mental'].flatMap((k) => (v[k] || []).slice(0, 2)).filter((l) => !urls.has(l.url) && urls.add(l.url)).slice(0, 4).map((l) => ({ name: l.name, url: l.url }));
    }
    writeFileSync(resolve(OUT, 'data/today-places.json'), JSON.stringify(links));
  }
  // このサイトの安全対策の記録（更新一覧のページ・安全対策のページで表示。新しい順）
  {
    const sec = readData('data/curated/security-log.json');
    writeFileSync(resolve(OUT, 'data/security-log.json'), JSON.stringify({ entries: [...sec.entries].reverse() }));
    // 管理人のひとこと（更新一覧のページの、説明の中のリンクから開く。新しい順。0件ならリンクは出ない）
    writeFileSync(resolve(OUT, 'data/operator-notes.json'), JSON.stringify({ entries: [...readData('data/curated/operator-notes.json').entries].reverse() }));
    // 急な病気・けがの検索：運用者が一度でも確かめたリンクだけを出す（期限切れでも消さない）（項目そのものは残し、リンクが無い項目は「確認待ち」と表示）
    const hg = readData('data/curated/health-guide.json');
    const hc = readHealthChecks();
    // 手元の確認版では全部出す。本番の公開（STRICT）では、運用者が一度でも確かめたリンクだけ
    const okLink = (u) => !STRICT || isHumanChecked(u, hc, now);
    // 表示するリンクには、運用者（人）が最後に確かめた日を付ける（画面で「確認日」と、確認の時期を過ぎていればその旨を出す）
    const hgItems = hg.items.map((it) => ({ ...it, links: it.links.filter((l) => okLink(l.url)).map((l) => (hc[l.url] ? { ...l, checked: hc[l.url] } : l)), pendingLinks: it.links.filter((l) => !okLink(l.url)).length }));
    const unchecked = hg.items.reduce((a, it) => a + it.links.filter((l) => !isHumanChecked(l.url, hc, now)).length, 0);
    if (unchecked) console.warn(`急な病気・けがの検索：運用者がまだ一度も確認していないリンク ${unchecked} 件（${STRICT ? '本番のため表示しない' : '確認版のため表示する'}。node scripts/mark-health-checked.mjs --list）`);
    writeFileSync(resolve(OUT, 'data/health-guide.json'), JSON.stringify({ reviewedAt: hg.reviewedAt, items: hgItems }));
  }
  // 国の基本情報と政府観光局（国を選んだときに、その国の欄の下に出す。検査に通ったものだけ）
  {
    const errs = validateCountryProfiles();
    if (errs.length) throw new Error('国の基本情報（data/curated/country-profiles.json）に問題がある:\n' + errs.join('\n'));
    const cp = readData('data/curated/country-profiles.json');
    writeFileSync(resolve(OUT, 'data/country-profiles.json'), JSON.stringify({ reviewedAt: cp.reviewedAt, countries: cp.countries }));
  }
  // 検索エンジンでも読める静的なページ（今週のともしび・RSS・都道府県別の福祉の相談先）。文字は無害化して入れ、出来上がりを検査する
  const extraPaths = [];
  {
    const base = parseSiteUrl(process.env.SITE_URL);
    const okCurated = (u) => isAllowedUrl(u);
    // ? の付いた URL は、allowed-sources.json の exactQueryUrls に完全一致で書いたものだけ（ホストの判定は ? より前で行う）
    const exactQ = new Set(readCode('scripts/allowed-sources.json').exactQueryUrls || []);
    const okDir = (u) => { try { const b = exactQ.has(u) ? u.split('?')[0] : u; return new URL(u).protocol === 'https:' && (isDirectoryUrl(b) || isAllowedUrl(b)); } catch { return false; } };
    const fail = (name, errs) => {
      console.error(`検査失敗のため公開を中止: 組み立てたページ ${name}：${errs.join('／')}`);
      process.exit(1);
    };
    const week = pickWeekly(applySupersede(live, now.getTime()), now.getTime());
    writeFileSync(resolve(OUT, 'data/weekly.json'), JSON.stringify({ from: week.from, to: week.to, filled: week.filled, ids: week.items.map((x) => x.id) }));
    for (const [name, lang, feed] of [['weekly.html', 'ja', 'feed.xml'], ['weekly.en.html', 'en', 'feed.en.xml']]) {
      const tpl = readFileSync(resolve(OUT, name), 'utf8');
      let html = replaceBlock(tpl, 'weekly', renderWeekly(week, lang, okCurated));
      const rss = renderRss(live, lang, base, now.getTime(), okCurated);
      if (rss) {
        writeFileSync(resolve(OUT, feed), rss);
        html = unwrapBlock(unwrapBlock(html, 'feed'), 'feedlink');
      } else html = replaceBlock(replaceBlock(html, 'feed', ''), 'feedlink', '');
      const errs = verifyGenerated(html, tpl, okDir);
      if (errs.length) fail(name, errs);
      writeFileSync(resolve(OUT, name), html);
    }
    const prefs = directory.prefectures;
    const tpl = readFileSync(resolve(OUT, 'welfare-pref.html'), 'utf8');
    const index = replaceBlock(replaceBlock(tpl, 'pref', renderPrefIndex(prefs)), 'prefhead', tpl.match(/<!-- gen:prefhead -->([\s\S]*?)<!-- \/gen:prefhead -->/)[1]);
    {
      const errs = verifyGenerated(index, tpl, okDir);
      if (errs.length) fail('welfare-pref.html', errs);
      writeFileSync(resolve(OUT, 'welfare-pref.html'), index);
    }
    // 救急の電話相談の受付時間・番号：本番では、運用者が消防庁の一覧と照合し（operatorVerified）、その日（verifiedAt）から
    // HUMAN_CHECK_DAYS 日以内のときだけ出す。照合前・期限切れのときは出さず、消防庁の一覧へ案内する（手元の確認版では全部出す）
    const erDoc = readData('data/curated/er-lines.json');
    const erFresh = erDoc.operatorVerified === true && typeof erDoc.verifiedAt === 'string' && now.getTime() - Date.parse(`${erDoc.verifiedAt}T00:00:00+09:00`) <= HUMAN_CHECK_DAYS * 86400000;
    const erLines = { ...erDoc, show: !STRICT || erFresh, expired: erDoc.operatorVerified === true && !erFresh };
    if (erLines.expired) console.warn(`救急の電話相談の受付時間・番号：照合から ${HUMAN_CHECK_DAYS} 日を過ぎた（${STRICT ? '本番のため表示しない' : '確認版のため表示する'}）。運用者がもう一度照合する`);
    if (!erDoc.operatorVerified) console.warn(`救急の電話相談の受付時間・番号：運用者の照合（operatorVerified）がまだ（${STRICT ? '本番のため表示しない' : '確認版のため表示する'}）。公開前に運用者が消防庁の一覧と照合する`);
    {
      const etpl = readFileSync(resolve(OUT, 'emergency-care.html'), 'utf8');
      const hc = readHealthChecks();
      const eUrls = emergencyUrls();
      const ehtml = unlinkUnchecked(replaceBlock(etpl, 'erlines', renderErTable(prefs, erLines)), (u) => STRICT && eUrls.has(u) && !isHumanChecked(u, hc, now));
      const errs = verifyGenerated(ehtml, etpl, okDir);
      if (errs.length) fail('emergency-care.html', errs);
      writeFileSync(resolve(OUT, 'emergency-care.html'), ehtml);
    }
    // 英語版（2026-12-11 追加）：日本語版と同じく、本番では運用者が一度も確かめていないリンクを外す
    if (existsSync(resolve(OUT, EMERGENCY_PAGE_EN))) {
      const etplEn = readFileSync(resolve(OUT, EMERGENCY_PAGE_EN), 'utf8');
      const hc = readHealthChecks();
      const eUrls = emergencyUrls();
      const enHtml = unlinkUnchecked(replaceBlock(etplEn, 'erlines', renderErTableEn(prefs, erLines)), (u) => STRICT && eUrls.has(u) && !isHumanChecked(u, hc, now), ' (link waiting for the operator\'s check)');
      const errs = verifyGenerated(enHtml, etplEn, okDir);
      if (errs.length) fail(EMERGENCY_PAGE_EN, errs);
      writeFileSync(resolve(OUT, EMERGENCY_PAGE_EN), enHtml);
    }
    for (const p of prefs) {
      const name = prefFile(p);
      const title = `${p.ja}の福祉・暮らしの相談先と災害情報（生活の困りごと・こころの健康・防災）｜Tomoshibi Atlas（ともしびアトラス）`;
      const desc = `${p.ja}の、生活の困りごと・こころの健康の公式の相談先と、災害・防災の公式情報、主な市区町村・社会福祉協議会の相談ページへのリンク。公式サイトだけを載せています。運営：Yutaka Yoshioka（吉岡有隆）。`;
      let html = replaceHead(tpl, { title, desc }).replaceAll('"welfare-pref.en.html"', `"${prefFileEn(p)}"`);
      html = replaceBlock(html, 'prefhead', `    <h1>${kanaPair(`${p.ja}の福祉・暮らしの相談先と災害情報`, `${prefKanaOf(p)}の ふくし・くらしの そうだんさきと さいがい じょうほう`)}</h1>\n    <p><button class="kana-toggle" data-kana-switch aria-pressed="false" hidden>ひらがなで よむ</button></p>\n    <p class="kana-alt item-meta">せつめいを ひらがなで しめして います。こうしき ページの なまえや、まどぐちの じかんの いちぶは、かんじの まま です。</p>\n    <p class="lead"><a href="welfare-pref.html">${kanaPair('都道府県別の一覧', 'とどうふけん べつの いちらん')}</a>${kanaPair('へ戻る', 'へ もどる')}</p>`);
      {
        const body = renderPrefPage(p, prefs, okDir, erLines);
        const terms = renderTerms(`<main>${body}</main>`, 'ja'); // ことばの説明（2026-12-18）
        html = replaceBlock(html, 'pref', terms ? `${body}\n${terms}` : body);
      }
      {
        const hc = readHealthChecks();
        const eUrls = emergencyUrls();
        html = unlinkUnchecked(html, (u) => STRICT && eUrls.has(u) && !isHumanChecked(u, hc, now));
      }
      const errs = verifyGenerated(html, tpl, okDir);
      if (errs.length) fail(name, errs);
      writeFileSync(resolve(OUT, name), html);
      extraPaths.push(name);
    }
    // 英語版（ひな形があるときだけ作る）
    if (existsSync(resolve(OUT, 'welfare-pref.en.html'))) {
      const tplEn = readFileSync(resolve(OUT, 'welfare-pref.en.html'), 'utf8');
      const hc = readHealthChecks();
      const eUrls = emergencyUrls();
      const put = (name, html) => {
        const done = unlinkUnchecked(html, (u) => STRICT && eUrls.has(u) && !isHumanChecked(u, hc, now), ' (link waiting for the operator\'s check)');
        const errs = verifyGenerated(done, tplEn, okDir);
        if (errs.length) fail(name, errs);
        writeFileSync(resolve(OUT, name), done);
      };
      for (const p of prefs) {
        const name = prefFileEn(p);
        const title = `${prefNameEn(p)}: where to get help and disaster information | Tomoshibi Atlas — Yutaka Yoshioka`;
        const desc = `Official help pages for daily life and mental health, disaster information, and the help pages of main cities and social welfare councils in ${prefNameEn(p)}, Japan.`;
        const body = renderPrefPageEn(p, prefs, okDir, erLines);
        const terms = renderTerms(`<main>${body}</main>`, 'en');
        // 言語の切り替えは、同じ都道府県の日本語のページへ
        let html = replaceHead(tplEn, { title, desc }).replaceAll('"welfare-pref.html"', `"${prefFile(p)}"`);
        html = replaceBlock(html, 'prefhead', renderPrefHeadEn(p));
        put(name, replaceBlock(html, 'pref', terms ? `${body}\n${terms}` : body));
        extraPaths.push(name);
      }
      put('welfare-pref.en.html', replaceBlock(replaceBlock(tplEn, 'pref', renderPrefIndexEn(prefs)), 'prefhead', tplEn.match(/<!-- gen:prefhead -->([\s\S]*?)<!-- \/gen:prefhead -->/)[1]));
    }
  }
  for (const f of readdirSync(OUT)) {
    if (!f.endsWith('.html')) continue;
    const page = readFileSync(resolve(OUT, f), 'utf8');
    const kept = keepHashNumbers(addPageNote(f, page));
    if (kept !== page) writeFileSync(resolve(OUT, f), kept);
  }
  writeSeo(OUT, { siteUrl: process.env.SITE_URL, repo: process.env.GITHUB_REPOSITORY, google: process.env.GOOGLE_SITE_VERIFICATION, bing: process.env.BING_SITE_VERIFICATION, now, extraPaths });
  keepTails(OUT);
  // 組み立てた時刻を各ページに入れる（何日も更新が止まったときに、site-dialog.js がページの上で知らせる）。公開用だけ
  if (LIVE) for (const f of readdirSync(OUT)) {
    if (!f.endsWith('.html')) continue;
    const html = readFileSync(resolve(OUT, f), 'utf8');
    writeFileSync(resolve(OUT, f), html.replace('<meta charset="utf-8">', () => `<meta charset="utf-8">\n  <meta name="built-at" content="${now.toISOString()}">`));
  }
  // ホーム画面に置いたときのアイコンと名前（絵は scripts/lib/app-icon.mjs で描く。リポジトリに画像は置かない）
  // トップは manifest も付け、どこから置いてもトップが開く。ほかのページは、置いたページがそのまま開く
  for (const [name, buf] of Object.entries(makeIcons(JSON.parse(readFileSync(resolve(OUT, 'data/geo/countries-110m.json'), 'utf8'))))) writeFileSync(resolve(OUT, name), buf);
  for (const [f, name, lang, start] of [['manifest.webmanifest', 'ともしびアトラス', 'ja', './'], ['manifest.en.webmanifest', 'Tomoshibi Atlas', 'en', './?lang=en']]) writeFileSync(resolve(OUT, f), JSON.stringify({
    name, short_name: name, lang, id: start, start_url: start, scope: './', display: 'standalone', background_color: '#04060f', theme_color: '#0a0f16',
    icons: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' }, { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' }, { src: 'icon-mask-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }],
  }) + '\n');
  const addIcons = (dir, up) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      if (e.isDirectory()) { addIcons(resolve(dir, e.name), up + '../'); continue; }
      if (!e.name.endsWith('.html') || e.name === '404.html') continue;
      const file = resolve(dir, e.name), html = readFileSync(file, 'utf8'), top = !up && e.name === 'index.html';
      // アプリのように置いたときの名前は、どのページも「ともしびアトラス」だけ（2026-12-26 運用者の依頼。英語のページは Tomoshibi Atlas）
      const short = /<html lang="en/.test(html) ? 'Tomoshibi Atlas' : 'ともしびアトラス';
      const next = html.replace(/<link rel="icon" [^>]*>/, (m) => `${m}\n  <link rel="apple-touch-icon" sizes="180x180" href="${up}icon-180.png">${top ? '\n  <link rel="manifest" href="manifest.webmanifest">' : ''}\n  <meta name="application-name" content="${short}">\n  <meta name="apple-mobile-web-app-title" content="${short}">`);
      if (next !== html) writeFileSync(file, next);
    }
  };
  addIcons(OUT, '');
  stampAssets(OUT); // 部品の読み込み先に版の印を付ける（更新の直後に、古い部品と混ざらないように）
  // 見つからないページ（404.html）：GitHub Pages は、どの深さの存在しない URL にもこのページを返すため、
  // 公開 URL が分かるときは、相対のリンク（css/… など）をサイトの先頭からの絶対パスに直す
  {
    const { parseSiteUrl } = await import('./lib/seo.mjs');
    const site = parseSiteUrl(process.env.SITE_URL);
    const f = resolve(OUT, '404.html');
    // 有無を先に調べてから読む書き方は、そのあいだにファイルが変わる余地がある（CodeQL の指摘）ため、読めたときだけ直す
    let raw404 = null;
    if (site)
      try {
        raw404 = readFileSync(f, 'utf8');
      } catch {
        raw404 = null;
      }
    if (raw404 !== null) {
      const basePath = new URL(site).pathname; // 例：/Tomoshibi-atlas/
      const html = raw404.replace(/\b(href|src)="(?!https:|#|\/)([^"]*)"/g, (_, attr, rel) => `${attr}="${basePath}${rel === './' ? '' : rel.replace(/^\.\//, '')}"`);
      writeFileSync(f, html);
    }
  }
  // 確認・改装中の表示：運用者が main に ops/MAINTENANCE を置いたときだけ、トップ（地球儀）を「ただいま確認・改装中です」に差し替える。
  // 説明ページ（福祉の相談先・セキュリティ対策・このサイトについて）はそのまま見られる。戻すときは ops/MAINTENANCE を消す
  if (MAINTENANCE) {
    cpSync(resolve(OUT, 'maintenance.html'), resolve(OUT, 'index.html'));
    console.log('::warning::ops/MAINTENANCE があるため、トップを「確認・改装中」の表示にしました');
  }
  if (!existsSync(resolve(OUT, 'index.html'))) throw new Error('index.html missing');
  console.log(`build OK (${meta.mode}):`, Object.entries(meta.layers).map(([k, v]) => `${k}=${v.count}`).join(' '));
}

main().catch((e) => {
  console.error('build failed:', e.message);
  process.exit(1);
});
