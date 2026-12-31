// 画面全体の組み立て。
// 言語の切り替えはページを読み直さずに行い、画面の文言・タブ・パネル・地球儀の見出しをすべて描き直す
// （プレビュー環境などでページ移動ができない場合でも確実に切り替わるように）。

import { sceneFor } from './season-days.js';
import { detectLanguage, loadLanguage, t, setRich, applyStatic, urlForLang, lang } from './i18n.js';
import { loadAll, LAYERS, layerById, resolveLayer, formatDateTime, formatDate, countryName } from './data.js';
import { Globe, sunPhase } from './globe.js';
import { Labels } from './labels.js';
import { renderCountry, renderList, renderGuide } from './panel.js';
import { groupIcon } from './icons.js';
import { setupSearch } from './search.js';
import { statusModel } from './status.js';
import { refreshQuakes } from './quake-live.js';
import { dropOver, nextUntil } from './until.js';
// 地震の分野で USGS から直接読み込むか（2026-12-18。?usgs=0 で最初からオフ。保存しない）
let usgsOn = new URLSearchParams(location.search).get('usgs') !== '0';

const $ = (id) => document.getElementById(id);
const d3 = window.d3;
const PANELS = ['detail-panel', 'list-panel', 'guide-panel'];
// スマホの画面か（縦向き、または横向きの大きいスマホ：幅1100px以下で高さ500px以下）。CSS の @media と同じ条件
// CSS（style.css の狭い画面の指定）と同じ条件を使う。片方だけ変えると、表示と操作がずれる
const NARROW = window.matchMedia('(max-width: 860px), (max-width: 1100px) and (max-height: 500px)');
const isNarrow = () => NARROW.matches;

// 読み込み中の表示を消す／読み込めなかったときの表示を出す（12秒後の案内は CSS だけで出す。style.css の .loading-slow）
function hideLoading() {
  const l = $('loading');
  if (l) l.hidden = true;
}
function showLoadError() {
  hideLoading();
  const e = $('load-error');
  if (!e) return;
  // 英語で開いた人には、英語の文とリンクを先に出す（見出し・一覧の中の順を入れ替えるだけ）
  if (detectLanguage() === 'en' && !e.classList.contains('en-first')) {
    e.classList.add('en-first');
    for (const x of e.querySelectorAll('p[lang="en"]')) if (x.previousElementSibling?.tagName === 'P') x.previousElementSibling.before(x);
    const h = e.querySelector('h2'), sp = h && h.querySelector('[lang="en"]');
    if (sp) { const ja = h.firstChild.textContent.trim(); sp.textContent = sp.textContent.replace(/^\s*\/\s*/, ''); h.replaceChildren(sp, document.createTextNode(` / ${ja}`)); }
    for (const li of e.querySelectorAll('li')) { const [ja, en] = li.querySelectorAll('a'); if (ja && en) { en.textContent = en.textContent === 'English' ? enName(en.getAttribute('href')) : en.textContent; ja.textContent = '日本語'; li.replaceChildren(en, document.createTextNode(' ('), ja, document.createTextNode(')')); } }
  }
  e.hidden = false;
}
// 読み込みに失敗したときの、英語のページの名前（言語ファイルが読めないときも出せるように、ここに書いておく）
const EN_PAGES = { start: 'Start by purpose (all pages)', safety: 'Staying safe: disasters and crime', 'emergency-care': 'Sudden illness or injury', 'bousai-pocket': 'Disaster pocket guide', 'welfare-guide': 'Finding public support', 'security-basics': 'Personal security basics' };
const enName = (href) => EN_PAGES[String(href).replace('.en.html', '')] || 'English';

async function start() {
  try {
    await loadLanguage(detectLanguage());
  } catch {
    // 言語ファイルが読めない場合も、何が起きたかと再読み込みの方法を伝える
    $('status-text').textContent = '読み込みに失敗しました。ページを再読み込みしてください。/ Failed to load. Please reload the page.';
    showLoadError();
    return;
  }

  let data;
  try {
    data = await loadAll();
  } catch {
    applyStatic();
    $('status-text').textContent = t('status.error');
    showLoadError();
    return;
  }

  // 最初に開く分野は「今日の動物たち」（癒しを求めている方のため。2026-11 運用者の決定）
  const DEFAULT_LAYER = 'animals';
  const state = { current: DEFAULT_LAYER, country: null, sunNote: null, kana: false };

  // ── 地球儀 ──
  // 画面下の帯（データの時点・運営・免責）の高さに合わせて、回転・初期表示ボタンを上に逃がす
  const syncStatus = () => document.documentElement.style.setProperty('--status-h', `${document.querySelector('.statusbar').getBoundingClientRect().height}px`);
  new ResizeObserver(syncStatus).observe(document.querySelector('.statusbar'));
  const syncHeader = () => document.documentElement.style.setProperty('--header-h', `${document.querySelector('.topbar').getBoundingClientRect().height}px`);
  // 宇宙の画面では検索欄や下の帯をしまうので、そのまま計ると地球の大きさが変わり、行くときと帰ったときに急に飛ぶ。
  // 画面の大きさが同じあいだは、宇宙へ行く前の置き場所を使う
  let earthInsets = null;
  const getInsets = () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const cosmic = document.body.classList.contains('cosmic');
    if (cosmic && earthInsets?.w === w && earthInsets.h === h) return earthInsets.ins;
    const ins = {
      top: Math.max(document.querySelector('.topbar').getBoundingClientRect().bottom, $('mobile-bar').getBoundingClientRect().bottom),
      // 下のボタン（回転を止める・宇宙へ）の分の余白。横向きのスマホ（背が低い）は、ボタンが左右の端にあるので少しだけ
      bottom: isNarrow() && h <= 500 && w > h ? 14 : h - document.querySelector('.statusbar').getBoundingClientRect().top + (isNarrow() ? 56 : 40),
      left: 0,
      right: 0,
    };
    // テーマの線の説明は、上の帯のすぐ下に置き、地球儀をその下へずらす（重ならないように）。横向きのスマホは左の空いた所に置く
    const note = $('theme-note');
    if (note && !note.hidden && !cosmic) {
      note.style.setProperty('--note-top', `${Math.round(ins.top) + 8}px`);
      if (h > 500) ins.top = note.getBoundingClientRect().bottom + 6;
    }
    for (const id of PANELS) {
      const p = $(id);
      if (p.hidden) continue;
      const r = p.getBoundingClientRect();
      if (isNarrow()) ins.bottom = Math.max(ins.bottom, h - r.top);
      else if (id === 'list-panel') ins.left = r.right + 8;
      else ins.right = Math.max(ins.right, w - r.left + 8);
    }
    // 国名の札が、下のボタン（回転を止める・初期表示）・左下の文字・左右の案内の裏に入らないように、場所を渡す
    ins.avoid = [...document.querySelectorAll('.globe-controls button, .quick-panel, .purpose-card, .statusbar > *')].map((b) => b.getBoundingClientRect()).filter((r) => r.width).map((r) => [r.left - 4, r.top - 4, r.right + 4, r.bottom + 4]);
    if (!cosmic) earthInsets = { w, h, ins };
    return ins;
  };
  const globe = new Globe($('globe'), data.shapes, {
    onCountryClick: (id) => openCountry(id, { fly: false }),
    onFrame: () => labels.update(),
    getInsets,
  });
  const labels = new Labels($('labels'), globe, { onSelect: (id) => openCountry(id, { fly: true }) });
  const relayout = () => requestAnimationFrame(() => globe.relayout());
  // タブが1行に収まるかを判定し、収まらなければ2段にする（画面幅・言語が変わるたびに判定）
  const fitTabs = () => {
    const nav = $('layers-nav');
    document.body.classList.remove('tabs-wrap');
    if (!isNarrow() && nav.scrollWidth > nav.clientWidth + 1) document.body.classList.add('tabs-wrap');
  };
  new ResizeObserver(() => {
    syncHeader();
    relayout();
  }).observe(document.querySelector('.topbar'));
  window.addEventListener('resize', fitTabs);

  // ── 分野タブ（パソコン・タブレット）と、メニュー内の分野一覧（スマートフォン） ──
  const tabs = new Map();
  const drawerItems = new Map();
  for (const l of LAYERS) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'tab' + (l.group === 'caution' ? ' is-caution' : '');
    b.setAttribute('role', 'tab');
    b.style.setProperty('--dot', l.color);
    b.append(document.createElement('span'), Object.assign(document.createElement('span'), { className: 'count' }));
    b.addEventListener('click', () => setLayer(l.id));
    $('tabs-' + l.group).append(b);
    tabs.set(l.id, b);

    const d = document.createElement('button');
    d.type = 'button';
    d.className = 'drawer-layer' + (l.group === 'caution' ? ' is-caution' : '');
    d.style.setProperty('--dot', l.color);
    d.append(Object.assign(document.createElement('span'), { className: 'dl-name' }), Object.assign(document.createElement('span'), { className: 'dl-desc' }));
    d.addEventListener('click', () => {
      setLayer(l.id);
      closeSheet();
    });
    $('drawer-' + l.group).append(d);
    drawerItems.set(l.id, d);
  }

  // ── 言語に依存する表示をすべて描き直す ──
  function renderChrome() {
    applyStatic();
    // メニュー内の「灯／警鐘」見出しに印を付ける（applyStatic で文字が入れ替わるため毎回付け直す）
    markGroups();
    drawerKana(false);
    if (matchMedia('(display-mode: standalone)').matches) document.title = lang === 'en' ? 'Tomoshibi Atlas' : 'ともしびアトラス'; // アプリのように置いて開いたときは短く
    else document.title = lang === 'en' ? 'Tomoshibi Atlas | Welfare, prevention, volunteering, outbreaks, disasters, earthquakes and cyber threats on a globe — Yutaka Yoshioka' : 'Tomoshibi Atlas（ともしびアトラス）｜福祉・予防・助け合いと、感染症・防災・地震・サイバー脅威を地球儀で — Yutaka Yoshioka（吉岡有隆）';
    // ホーム画面に置くとき：英語で見ている人には、英語で開くアイコンと名前にする
    document.querySelector('link[rel="manifest"]')?.setAttribute('href', lang === 'en' ? 'manifest.en.webmanifest' : 'manifest.webmanifest');
    for (const n of ['application-name', 'apple-mobile-web-app-title']) document.querySelector(`meta[name="${n}"]`)?.setAttribute('content', lang === 'en' ? 'Tomoshibi Atlas' : 'ともしびアトラス');
    const aboutHref = lang === 'en' ? 'about.en.html' : 'about.html';
    for (const id of ['disclaimer-link']) $(id).href = aboutHref + '#disclaimer';
    $('operator-link').href = aboutHref;
    // 文字だけの案内は「あなたは今、何を必要としていますか」（目的から探す）へ（2026-12-18 運用者の決定）
    $('text-guide-link').href = lang === 'en' ? 'start.en.html' : 'start.html';
    if ($('mq-safety')) $('mq-safety').href = lang === 'en' ? 'bousai-pocket.en.html' : 'bousai-pocket.html';
    document.querySelector('meta[name="description"]')?.setAttribute('content', t('meta.description'));
    $('drawer-about').href = aboutHref;
    $('quick-about').href = aboutHref;
    $('quick-panel').setAttribute('aria-label', t('quick.nav'));
    // トップと（スマートフォンの）メニューから、福祉の相談先とセキュリティ対策の説明ページへ直接進める
    $('quick-welfare').href = lang === 'en' ? 'welfare-guide.en.html' : 'welfare-guide.html';
    $('quick-security').href = lang === 'en' ? 'security-basics.en.html' : 'security-basics.html';
    for (const id of ['quick-heritage', 'drawer-heritage']) $(id).href = lang === 'en' ? 'world-heritage.en.html' : 'world-heritage.html';
    for (const id of ['quick-harbor', 'drawer-harbor']) $(id).href = lang === 'en' ? 'midnight-harbor.en.html' : 'midnight-harbor.html';
    for (const id of ['quick-museum', 'drawer-museum']) $(id).href = lang === 'en' ? 'museum/index.en.html' : 'museum/index.html';
    $('drawer-start').href = lang === 'en' ? 'start.en.html' : 'start.html';
    $('drawer-life').href = lang === 'en' ? 'life-support.en.html' : 'life-support.html';
    $('drawer-safety').href = lang === 'en' ? 'safety.en.html' : 'safety.html';
    $('drawer-abroad').href = lang === 'en' ? 'country-help.en.html' : 'country-help.html';
    $('drawer-japan').href = lang === 'en' ? 'japan-guide.en.html' : 'japan-guide.html';
    for (const [k, page] of [['care', 'emergency-care'], ['pocket', 'bousai-pocket'], ['troubles', 'troubles'], ['toolkit', 'toolkit']]) $('drawer-' + k).href = page + (lang === 'en' ? '.en.html' : '.html');
    $('welcome-text1').href = lang === 'en' ? 'safety.en.html' : 'safety.html'; // 地球儀を使わずに読めるページ（読み込みが遅いときの案内と同じ先）
    $('welcome-text2').href = lang === 'en' ? 'emergency-care.en.html' : 'emergency-care.html';
    for (const id of ['welcome-today', 'quick-today', 'drawer-today', 'status-today']) $(id).href = lang === 'en' ? 'today.en.html' : 'today.html';
    if ($('welcome-text3')) $('welcome-text3').href = lang === 'en' ? 'start.en.html' : 'start.html'; // 2026-12-17：目的から探す（全ページの案内）
    // ボタンは短い名前、正式な名前は title に
    $('quick-security').title = t('quick.security');
    $('quick-compare').title = t('quick.compare');
    $('quick-connections').title = t('quick.connections');
    for (const id of ['quick-compare', 'drawer-compare']) $(id).href = lang === 'en' ? 'compare.en.html' : 'compare.html';
    for (const id of ['quick-connections', 'drawer-connections']) $(id).href = lang === 'en' ? 'connections.en.html' : 'connections.html';
    for (const id of ['quick-learning', 'drawer-learning']) $(id).href = lang === 'en' ? 'learning.en.html' : 'learning.html';
    $('quick-learning').title = t('quick.learning');
    setWelcomeMode(lang === 'en' ? 'en' : 'ja'); // 最初のお知らせの文（ひらがな・別の言語の表示はいったん戻す）
    document.querySelector('.cosmos-ja')?.setAttribute('lang', lang); // 英語版では、宇宙の文も英語
    // 宇宙・地球を切り替えるボタン：言語を変えたときも、今の状態に合った言葉に（宇宙の処理を読み込む前でも）
    if ($('btn-space')) $('btn-space').textContent = t(document.body.classList.contains('cosmic') ? 'cosmos.back' : 'cosmos.go');
    // サイトの中から地球儀へ戻るリンクには #return を付け、最初のお知らせを出さない（showWelcome の条件）
    // ロゴは、分野・国・テーマの指定を外した、いちばん最初の画面へ（言語だけは今のまま）
    $('brand-link').href = './' + location.pathname.split('/').pop() + (lang === 'en' ? '?lang=en' : '') + '#return';
    const other = lang === 'en' ? 'ja' : 'en';
    for (const id of ['btn-lang', 'drawer-lang']) {
      const a = $(id);
      a.href = urlForLang(other) + '#return';
      a.hreflang = other;
      a.lang = other;
      a.textContent = t('control.lang');
      a.setAttribute('aria-label', t('control.langLabel'));
    }
    $('layers-nav').setAttribute('aria-label', t('nav.layers'));
    $('tabs-light').setAttribute('aria-label', t('group.light'));
    $('tabs-caution').setAttribute('aria-label', t('group.caution'));
    $('tabs-calm').setAttribute('aria-label', t('group.calm'));
    for (const id of ['detail-close', 'list-close', 'guide-close', 'menu-close', 'layer-sheet-close']) $(id).setAttribute('aria-label', t('control.close'));
    // 最終更新（サイトを組み立てた時刻）。トップが動物の分野でも、いつの情報か分かるように画面の上に出す
    const updated = data.meta.mode === 'live' && data.meta.builtAt ? t('updated.at', { date: formatDateTime(data.meta.builtAt) }) : t('updated.local');
    for (const id of ['site-updated', 'site-updated-m']) if ($(id)) $(id).textContent = updated;
    // 確認版のとき、または自動の更新が3日以上止まっているときだけ出す帯
    const live = data.meta.mode === 'live';
    const stopped = live && Date.now() - Date.parse(data.meta.builtAt || '') > 3 * 864e5;
    $('sample-banner').hidden = live && !stopped;
    $('sample-banner').textContent = stopped ? t('status.stopped', { date: formatDate(data.meta.builtAt) }) : t(data.meta.mode === 'snapshot' ? 'status.snapshot' : 'status.offline');
    for (const l of LAYERS) {
      const doc = data.layers[l.id];
      const count = doc.status === 'preparing' ? t('status.preparing') : doc.status === 'notFetched' || doc.status === 'fetchFailed' ? '—' : String(data.meta.layers[l.id].count);
      const b = tabs.get(l.id);
      // タブは短い名前（あれば）を使い、横幅に収める
      b.children[0].textContent = t('tab.' + l.id) !== 'tab.' + l.id ? t('tab.' + l.id) : t('layer.' + l.id);
      b.title = t('layer.' + l.id);
      b.children[1].textContent = count;
      const d = drawerItems.get(l.id);
      d.children[0].textContent = lang === 'en' ? `${t('layer.' + l.id)} (${count})` : `${t('layer.' + l.id)}（${count}）`;
      d.children[1].textContent = t('short.' + l.id);
    }
    syncCurrent();
    fitTabs();
    syncRotateButton();
  }

  function syncCurrent() {
    for (const [k, b] of tabs) b.setAttribute('aria-selected', String(k === state.current));
    for (const [k, d] of drawerItems) d.setAttribute('aria-current', String(k === state.current));
    const l = layerById(state.current);
    $('current-layer').style.setProperty('--dot', l.color);
    $('current-layer-name').textContent = t('layer.' + state.current);
    setRich($('layer-caption'), 'caption.' + state.current);
    updateStatus();
  }

  function updateStatus() {
    const name = t('layer.' + state.current);
    // 文言の決め方は status.js（取得元の一部だけ失敗したときも知らせる。scripts/test.mjs で検査）
    const s = statusModel({ layer: name, doc: data.layers[state.current], meta: data.meta.layers[state.current], mode: data.meta.mode });
    let text;
    if (s.key === 'status.notFetchedShort') text = `${name}: ${t('status.notFetched')}`;
    else if (s.key === 'status.fetchFailedShort') text = `${name}: ${t('status.fetchFailed')}`;
    else if (s.key === 'status.loadFailedShort') text = `${name}: ${t('status.loadFailed')}`;
    else if (s.key === 'status.preparingShort') text = `${name}: ${t('status.preparing')}`;
    else {
      const p = s.params;
      text = t(s.key, {
        ...p,
        date: p.date ? (s.key === 'status.curated' ? formatDate(p.date) : formatDateTime(p.date)) : '',
        reviewed: p.reviewed ? formatDate(p.reviewed) : '',
      });
    }
    for (const n of s.notes)
      text +=
        ' ' +
        (n.key === 'status.feedsMissing'
          ? t(n.key, { sources: n.sources.map((k) => t('feed.' + k)).join(lang === 'ja' ? '・' : ', ') })
          : t(n.key));
    if (state.current === 'quake' && quakeLiveFailed) text += ' ' + t('status.liveFailed');
    if (state.current === 'quake' && data.meta.mode === 'live' && !usgsOn) text += ' ' + t('quake.usgsPaused');
    $('status-text').textContent = text;
    syncUsgsButton();
  }

  // 共有用のURL：?country=JPN&layer=care（国と分野だけ。個人に関わる情報は入れない）
  function syncUrl() {
    try {
      const u = new URL(location.href);
      u.searchParams.delete('country');
      u.searchParams.delete('layer');
      u.searchParams.delete('list');
      u.searchParams.delete('open');
      if (state.country && !$('detail-panel').hidden && !state.countryFromLocate) u.searchParams.set('country', state.country);
      if (state.current !== DEFAULT_LAYER) u.searchParams.set('layer', state.current);
      if (!usgsOn) u.searchParams.set('usgs', '0');
      else u.searchParams.delete('usgs');
      history.replaceState(null, '', './' + u.pathname.split('/').pop() + u.search);
    } catch {
      /* URL を変えられない環境では何もしない */
    }
  }

  // ── 地震：分野を開いているあいだだけ、USGS の公開データをブラウザから直接読み込む（公開版だけ。10分に1回まで） ──
  // 失敗しても組み立て時の一覧をそのまま表示する（quake-live.js）
  let quakeAt = 0;
  let quakeBusy = false;
  const quakeBase = { layer: data.layers.quake, meta: data.meta.layers.quake }; // 組み立て時の一覧（オフにしたら、ここへ戻す）
  let quakeLiveFailed = false; // 最新の読み込みに失敗して、組み立て時の一覧を出しているあいだ（画面下に知らせる）
  // USGS から直接読み込むかどうか（2026-12-18）。画面下のボタンで切り替える。ブラウザには保存しない。
  // ?usgs=0 で開くと、最初から読み込まない（ブックマークしておけば毎回オフで使える）。オフのあいだは、組み立て時の一覧だけを出す
  function syncUsgsButton() {
    const b = $('usgs-toggle');
    if (!b) return;
    b.hidden = !(data.meta.mode === 'live' && state.current === 'quake');
    b.textContent = t(usgsOn ? 'quake.usgsOn' : 'quake.usgsOff');
    b.title = t('quake.usgsTitle');
    b.setAttribute('aria-pressed', String(usgsOn));
  }
  $('usgs-toggle')?.addEventListener('click', () => {
    usgsOn = !usgsOn;
    if (usgsOn) quakeAt = 0; // オンに戻したら、すぐ最新を読みにいく
    else {
      quakeLiveFailed = false;
      data.layers.quake = quakeBase.layer;
      data.meta.layers.quake = quakeBase.meta;
      showQuakes();
    }
    syncUsgsButton();
    updateStatus();
    syncUrl();
    if (usgsOn) liveQuakes();
  });
  function showQuakes() {
    renderChrome();
    if (state.current !== 'quake') return;
    labels.setItems(data.layers.quake.items, data.countryMap, layerById('quake'));
    refreshPanels();
  }
  async function liveQuakes() {
    if (!usgsOn || data.meta.mode !== 'live' || state.current !== 'quake' || quakeBusy || document.hidden || Date.now() - quakeAt < 10 * 60000) return;
    quakeBusy = true;
    quakeAt = Date.now();
    try {
      // 読み込んでいるあいだにオフにされたら、届いた結果は使わない
      if (await refreshQuakes(data, Date.now(), () => usgsOn)) {
        quakeLiveFailed = false;
        showQuakes();
      }
    } catch {
      // 読み込めないときは、組み立て時の一覧のまま。古い一覧を最新と思われないよう、画面下に知らせる
      quakeLiveFailed = usgsOn;
      if (state.current === 'quake') updateStatus();
    } finally {
      quakeBusy = false;
    }
  }
  setInterval(liveQuakes, 60000);
  document.addEventListener('visibilitychange', liveQuakes);

  // 期限のある項目：開いたまま期限を過ぎたら、一覧と件数から外す（データは取りに行かない）
  let overTimer = 0;
  function sweepOver() {
    clearTimeout(overTimer);
    let changed = false, next = Infinity;
    for (const l of LAYERS) {
      const doc = data.layers[l.id], kept = dropOver(doc);
      if (kept !== doc) {
        const meta = data.meta.layers[l.id];
        if (meta && typeof meta.count === 'number') meta.count = Math.max(0, meta.count - (doc.items.length - kept.items.length));
        data.layers[l.id] = kept;
        changed = true;
      }
      next = Math.min(next, nextUntil(kept.items));
    }
    if (changed) {
      renderChrome();
      labels.setItems(data.layers[state.current].items, data.countryMap, layerById(state.current));
      refreshPanels();
    }
    if (next < Infinity) overTimer = setTimeout(sweepOver, Math.min(864e5, next - Date.now() + 500));
  }
  sweepOver();
  document.addEventListener('visibilitychange', () => { if (!document.hidden) sweepOver(); });

  function setLayer(id) {
    const changed = state.current !== id;
    state.current = id;
    if (id === 'quake') liveQuakes();
    syncCurrent();
    const tab = tabs.get(id);
    if (tab.offsetParent) tab.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    labels.setItems(data.layers[id].items, data.countryMap, layerById(id));
    refreshPanels();
    // 一覧を開いたまま分野を切り替えたら、一覧の一番上へゆっくり戻す（動きを減らす設定では一瞬で）
    if (changed && !$('list-panel').hidden) {
      const smooth = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
      for (const el of [$('list-body'), $('list-panel')]) if (el.scrollTop > 0) el.scrollTo({ top: 0, behavior: smooth });
    }
    syncUrl();
  }

  // 開いているパネルを、現在の言語・分野で描き直す
  function refreshPanels() {
    if (state.country && !$('detail-panel').hidden) renderDetail();
    if (!$('list-panel').hidden) renderListPanel();
    // 閉じている一覧の見出しも、言語・分野に合わせて直しておく（画面に残る隠れた文字を古いままにしない）
    else $('list-title').textContent = t('panel.list', { layer: t('layer.' + state.current) });
    if (!$('guide-panel').hidden) renderGuide($('guide-body'), guideOpts());
  }

  // ── パネルの開閉 ──
  function showPanel(id) {
    if (isNarrow()) for (const p of PANELS) if (p !== id) hidePanel(p, false);
    if (id === 'guide-panel' && !$('detail-panel').hidden) hidePanel('detail-panel', false);
    if (id === 'detail-panel' && !$('guide-panel').hidden) hidePanel('guide-panel', false);
    $(id).hidden = false;
    if (id === 'list-panel') {
      document.body.classList.add('list-open');
      $('btn-list').setAttribute('aria-expanded', 'true');
    }
    if (id === 'guide-panel') $('btn-guide').setAttribute('aria-expanded', 'true');
    $(id).querySelector('.panel-body').scrollTop = 0;
    relayout();
  }
  function hidePanel(id, layout = true) {
    if (id === 'detail-panel') queueMicrotask(syncUrl);
    $(id).hidden = true;
    if (id === 'detail-panel') {
      state.country = null;
      state.sunNote = null;
      globe.setSelected(null);
    }
    if (id === 'list-panel') {
      document.body.classList.remove('list-open');
      $('btn-list').setAttribute('aria-expanded', 'false');
    }
    if (id === 'guide-panel') $('btn-guide').setAttribute('aria-expanded', 'false');
    if (layout) relayout();
  }

  // ── 国の詳細 ──
  // 国の基本情報は、はじめて国を開いたときにだけ読み込む（トップを開いただけでは読み込まない）
  let profiles = null;
  let profilesLoading = false;
  // 「テーマで読む」の線を出しているときのテーマ（線の先の国を開くと、そのテーマのその国の情報を、国の欄の上に出す）
  let arcTheme = null;
  function loadProfiles() {
    if (profiles || profilesLoading) return;
    profilesLoading = true;
    fetch('data/country-profiles.json', { cache: 'no-cache' })
      .then((r) => (r.ok ? r.json() : null))
      .then((doc) => {
        profiles = doc && typeof doc === 'object' && doc.countries ? doc : { countries: {} };
        if (state.country && profiles.countries[state.country] && !$('detail-panel').hidden) {
          const body = $('detail-body');
          const top = body.scrollTop;
          renderDetail();
          body.scrollTop = top;
        }
      })
      .catch(() => {
        profiles = { countries: {} }; // 読めなくても、ほかの表示は続ける
      });
  }
  // 公式リンク集が後から読めたら、開いている国の欄を描き直す（読む位置は保つ）
  data.directoryReady?.then(() => {
    if (state.country && !$('detail-panel').hidden) {
      const body = $('detail-body');
      const top = body.scrollTop;
      renderDetail();
      body.scrollTop = top;
    }
  });
  function renderDetail() {
    const c = data.countryMap.get(state.country);
    loadProfiles();
    $('detail-title').textContent = countryName(c);
    renderCountry($('detail-body'), {
      country: c,
      layerId: state.current,
      data,
      profile: profiles?.countries?.[c.id] || null,
      themeInfo: arcTheme ? { id: arcTheme.id, title: arcTheme.title, items: arcTheme.items.filter((it) => (it.countries || []).includes(c.id)) } : null,
      kana: state.kana,
      onSwitchLayer: (lid) => setLayer(lid),
      onToggleKana: () => {
        // 表示を切り替えても、読んでいた位置とボタンのフォーカスを保つ
        const body = $('detail-body');
        const top = body.scrollTop;
        state.kana = !state.kana;
        renderDetail();
        body.scrollTop = top;
        body.querySelector('.kana-toggle')?.focus({ preventScroll: true });
      },
    });
    if (state.sunNote) {
      const p = document.createElement('p');
      p.className = 'note sun-note';
      p.textContent = lang === 'en' ? `${t('sun.' + state.sunNote)} (${t('sun.note')})` : `${t('sun.' + state.sunNote)}（${t('sun.note')}）`;
      $('detail-body').prepend(p);
    }
  }
  // 現在地ボタンを続けて押したときは、最後に押した分の結果だけを画面に反映する（古い結果で国の詳細が開き直らないように）
  let locateSeq = 0;
  function openCountry(id, { fly, keepRotation = false, sun = null, fromLocate = false }) {
    if (!fromLocate) locateSeq++; // 自分で国を選んだら、あとから届いた現在地の結果で開き直さない
    // 現在地から推定した国は、共有用の URL に書かない（閲覧者のおおよその場所が URL・履歴に残らないように）
    state.countryFromLocate = fromLocate;
    const c = data.countryMap.get(id);
    if (!c) return;
    state.country = id;
    state.sunNote = sun;
    globe.setSelected(id);
    if (fly) globe.flyTo(c.lon, c.lat);
    else if (!keepRotation) globe.pause(true);
    syncRotateButton();
    renderDetail();
    showPanel('detail-panel');
    syncUrl();
  }
  $('detail-close').addEventListener('click', () => hidePanel('detail-panel'));

  // ── 一覧 ──
  function renderListPanel() {
    $('list-title').textContent = t('panel.list', { layer: t('layer.' + state.current) });
    renderList($('list-body'), { layerId: state.current, data, onPick: (id) => openCountry(id, { fly: true }) });
  }
  const toggleList = () => {
    if ($('list-panel').hidden) {
      renderListPanel();
      showPanel('list-panel');
    } else hidePanel('list-panel');
  };
  $('btn-list').addEventListener('click', toggleList);
  // 「一覧へ移動」のスキップリンク：一覧を開いてからフォーカスを移す
  document.querySelector('.skip')?.addEventListener('click', (e) => {
    e.preventDefault();
    if ($('list-panel').hidden) toggleList();
    $('list-close').focus();
  });
  $('list-close').addEventListener('click', () => hidePanel('list-panel'));

  // ── 目的と使い方 ──
  // 「福祉一覧とセキュリティ対策など」の「福祉のタブで自分の国を探す」：福祉に切り替えて、検索欄にすぐ入力できるようにする
  const findWelfare = () => {
    hidePanel('guide-panel');
    setLayer('care');
    toast(t('add.findHint'));
    $('search-input').focus();
  };
  const guideOpts = () => ({
    aboutHref: lang === 'en' ? 'about.en.html' : 'about.html',
    onFindWelfare: findWelfare,
    onSpace: () => {
      hidePanel('guide-panel');
      goSpace();
    },
  });
  const toggleGuide = () => {
    if ($('guide-panel').hidden) {
      renderGuide($('guide-body'), guideOpts());
      showPanel('guide-panel');
    } else hidePanel('guide-panel');
  };
  for (const id of ['btn-guide', 'btn-purpose']) $(id).addEventListener('click', toggleGuide);
  $('guide-close').addEventListener('click', () => hidePanel('guide-panel'));

  // ── スマートフォンのメニュー ──
  // メニューの「ひらがなで よむ」：メニューの中の文だけを入れ替える（英語の表示のときは出さない。記録は残さない）
  function markGroups() {
    for (const p of document.querySelectorAll('.drawer-group:not(.plain)')) {
      for (const old of p.querySelectorAll('.gicon')) old.remove(); // 描き直すたびに増えないように、前の印を外してから1つ付ける
      p.prepend(groupIcon(['caution', 'calm'].find((g) => p.classList.contains(g)) || 'light'));
    }
  }
  function drawerKana(on) {
    const b = $('drawer-kana');
    for (const el of $('menu-drawer').querySelectorAll('[data-i18n]')) el.textContent = t(on ? el.dataset.i18n + '.kana' : el.dataset.i18n);
    markGroups();
    b.hidden = lang === 'en';
    b.setAttribute('aria-pressed', String(on));
    b.textContent = on ? 'かんじで よむ' : 'ひらがなで よむ';
    $('menu-drawer').classList.toggle('kana-on', on);
  }
  $('drawer-kana').addEventListener('click', () => drawerKana($('drawer-kana').getAttribute('aria-pressed') !== 'true'));
  // メニュー（ページの案内）と分野の切り替えは、別々の引き出しにする。どちらも開いている間は背後を操作の対象から外す
  function openDrawer(id, opener, focusEl) {
    closeDrawers(false);
    $(id).hidden = false;
    $('menu-backdrop').hidden = false;
    for (const e of document.body.children) if (e.id !== id && e.id !== 'menu-backdrop' && e.tagName !== 'SCRIPT') e.inert = true;
    $(opener).setAttribute('aria-expanded', 'true');
    // 最初のフォーカスは引き出しの見出しに置く（×に光る枠が出て、押す前から選ばれて見えないように。Tab で×や各項目へ進める。2026-12-19）
    const head = $(id).querySelector('h2');
    if (!focusEl && head) head.tabIndex = -1;
    (focusEl || head || $(id).querySelector('.close')).focus({ preventScroll: true });
    $(id).querySelector('.drawer-body').scrollTop = 0;
  }
  function closeDrawers(restore = true) {
    const open = ['menu-drawer', 'layer-sheet'].find((id) => !$(id).hidden);
    for (const e of document.body.children) e.inert = false;
    $('menu-drawer').hidden = true;
    $('layer-sheet').hidden = true;
    $('menu-backdrop').hidden = true;
    $('btn-menu').setAttribute('aria-expanded', 'false');
    $('current-layer').setAttribute('aria-expanded', 'false');
    if (restore && open && isNarrow()) $(open === 'menu-drawer' ? 'btn-menu' : 'current-layer').focus({ preventScroll: true }); // 閉じたら、開いたボタンへフォーカスを戻す
  }
  const openMenu = () => openDrawer('menu-drawer', 'btn-menu');
  const closeMenu = () => closeDrawers();
  const openSheet = () => openDrawer('layer-sheet', 'current-layer', drawerItems.get(state.current));
  const closeSheet = () => closeDrawers();
  $('btn-menu').addEventListener('click', () => ($('menu-drawer').hidden ? openMenu() : closeMenu()));
  $('current-layer').addEventListener('click', () => ($('layer-sheet').hidden ? openSheet() : closeSheet()));
  $('menu-close').addEventListener('click', closeMenu);
  $('layer-sheet-close').addEventListener('click', closeSheet);
  // ほかのページから「戻る」で帰ってきたとき、開いたままのメニューを閉じておく
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) closeDrawers(false);
  });
  $('menu-backdrop').addEventListener('click', closeDrawers);
  // 「宇宙へ」の演出（地球儀の外側へ引いていき、また戻る）
  // 宇宙へ画面の宇宙天気（米国 NOAA SWPC の尺度のいまの値）。公開時に取得できたときだけ出す。文字は textContent、リンクは作ったものだけ
  const renderSpaceWeather = (sw) => {
    const el = $('cosmos-sw');
    const lvl = (v) => (Number.isInteger(v) && v >= 0 && v <= 5 ? v : null);
    if (!el || !sw || [sw.r, sw.s, sw.g].some((v) => lvl(v) === null) || sw.url !== 'https://www.spaceweather.gov/noaa-scales-explanation') return;
    el.replaceChildren(document.createTextNode(t('cosmos.sw', { date: formatDateTime(sw.observedAt), r: sw.r, s: sw.s, g: sw.g }) + ' '));
    const a = document.createElement('a');
    a.href = sw.url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.textContent = t('cosmos.swLink');
    el.append(a);
    el.hidden = false;
  };
  // 宇宙の演出の処理（cosmos.js）は重いので、「宇宙へ」を初めて押したときに読み込む。押さなければ読み込まない
  let cosmosLoading = null;
  const loadCosmos = () =>
    (cosmosLoading ||= import('./cosmos.js')
      .then((m) => (renderSpaceWeather(data.meta.spaceWeather), m.setupCosmos(globe, t)))
      .catch(() => {
        cosmosLoading = null; // 読み込めなかったときは、次に押したときにもう一度
        toast(t('cosmos.loadError')); // 押しても何も起きないように見えないよう、理由を出す
        return null;
      }));
  // ロゴ：一覧や詳細を開いたあとでも、押せばトップ画面（最初の状態）に戻る
  // 同じアドレスのまま（#だけ違う）だとページが読み直されないため、そのときは読み直す
  $('brand-link')?.addEventListener('click', (e) => {
    const u = new URL($('brand-link').href, location.href);
    if (u.pathname === location.pathname && u.search === location.search) {
      e.preventDefault();
      history.replaceState(null, '', u.href);
      location.reload();
    }
  });
  // 「ほっとする」の中の「宇宙へ」（トップ・メニュー）
  const goSpace = () => {
    closeDrawers(false);
    // 光の明るさが変わる演出なので、やさしい注意を出してから始める（窓を出せない環境では、そのまま始める）
    const start = () =>
      loadCosmos().then((c) => {
        // 地球へ戻る途中（dir が -1）にもう一度押されたときも、宇宙へ向かい直す（戻りきるのを待つと、押しても何も起きないように見える）
        if (c && (!c.active || c.dir === -1)) c.go();
      });
    if (window.TomoshibiDialog) window.TomoshibiDialog.confirmSpace(start);
    else start();
  };
  for (const id of ['quick-space', 'drawer-space']) $(id)?.addEventListener('click', goSpace);
  // 現在の時刻（秒まで表示。外部への通信はしない）
  // ふだんは閲覧している端末の時刻。国を選んでいる間は、その国の時刻（複数の時間帯がある国は首都の時刻）を表示する。
  // 国ごとの時間帯（data/geo/country-tz.json）は、国を初めて選んだときに読み込む
  let tzMap = null; // 読み込めたら { 国ID: 時間帯 }。まだ／読み込み中／失敗のときは null
  let tzLoading = false;
  const loadTz = () => {
    if (tzMap || tzLoading) return;
    tzLoading = true;
    fetch('data/geo/country-tz.json')
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('tz'))))
      .then((j) => (tzMap = j && typeof j === 'object' ? j : null))
      .catch(() => {
        /* 読み込めなかったときは端末の時刻のまま。次に国を選んだときに、もう一度読み込む */
      })
      .finally(() => (tzLoading = false));
  };
  // 表示の書式は、言語と時間帯が変わったときだけ作り直す（毎秒作らない）
  const fmtCache = new Map();
  const clockFmt = (timeZone) => {
    const key = `${lang}|${timeZone || ''}`;
    if (!fmtCache.has(key))
      fmtCache.set(key, new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : 'ja-JP', { timeZone, year: 'numeric', month: lang === 'en' ? 'short' : 'long', day: 'numeric', weekday: 'short', hour: lang === 'en' ? 'numeric' : '2-digit', minute: '2-digit', second: '2-digit' }));
    return fmtCache.get(key);
  };
  let lastCountry = null;
  const tick = () => {
    const c = $('clock');
    if (!c || document.hidden) return; // 画面が隠れている間は書き換えない
    const cc = state.country && !$('detail-panel').hidden ? data.countryMap.get(state.country) : null;
    // 国を選び直したときに、まだ表が無ければ読み込む（失敗していたら、ここで再試行）
    if (cc && cc.id !== lastCountry) loadTz();
    lastCountry = cc ? cc.id : null;
    const z = cc && tzMap ? tzMap[cc.id] : null;
    if (z) {
      const [zone, multi] = Array.isArray(z) ? z : [z, 0];
      const name = lang === 'en' ? cc.enName : cc.ja;
      try {
        c.textContent = `${t(multi ? 'clock.countryCapital' : 'clock.country', { name })} ${clockFmt(zone).format(new Date())}`;
        return;
      } catch {
        /* 時間帯を扱えないブラウザでは、端末の時刻にもどす */
      }
    }
    c.textContent = `${t('clock.now')} ${clockFmt().format(new Date())}`;
  };
  document.addEventListener('visibilitychange', tick);
  tick();
  setInterval(tick, 1000);
  // 「ほっとする」：今日の動物たちへ切り替える（トップ・メニュー）
  for (const id of ['quick-animals', 'drawer-animals'])
    $(id).addEventListener('click', () => {
      closeDrawers(false);
      setLayer('animals');
    });
  // 「分野を切り替える・一覧で見る」（パソコン）：一覧を開く。分野の切り替えは上の分野のボタンで
  $('quick-switch').addEventListener('click', () => {
    if ($('list-panel').hidden) toggleList();
    (document.querySelector('#layers-nav [aria-pressed="true"], #layers-nav [aria-selected="true"]') || document.querySelector('#layers-nav button'))?.focus({ preventScroll: true });
  });
  // 同時に開く入口は1つだけ（パソコン）
  for (const d of document.querySelectorAll('.quick-panel details'))
    d.addEventListener('toggle', () => {
      if (d.open) for (const o of document.querySelectorAll('.quick-panel details')) if (o !== d) o.open = false;
    });
  $('drawer-list').addEventListener('click', () => {
    closeSheet();
    toggleList();
  });
  $('drawer-guide').addEventListener('click', () => {
    closeMenu();
    toggleGuide();
  });
  $('drawer-locate').addEventListener('click', () => {
    closeMenu();
    locate();
  });

  // ── 言語の切り替え（ページを読み直さない） ──
  // 切り替えの途中でもう一度押されたときは、待ってもらう（言語ファイルの読み込みが前後して、表示が混ざらないように）
  let switching = false;
  async function switchLanguage(e) {
    e.preventDefault();
    if (switching) return;
    switching = true;
    const next = lang === 'en' ? 'ja' : 'en';
    try {
      await loadLanguage(next);
    } catch {
      location.href = urlForLang(next) + '#return'; // 読み込めない場合だけページ移動で切り替える（最初のお知らせは出さない）
      return;
    } finally {
      switching = false;
    }
    try {
      history.replaceState(null, '', urlForLang(next) + '#return'); // 読み直しても、最初のお知らせをもう一度出さない
    } catch {
      /* プレビュー環境などで URL を変えられない場合は、表示だけ切り替える */
    }
    closeMenu();
    renderChrome();
    labels.setItems(data.layers[state.current].items, data.countryMap, layerById(state.current));
    refreshPanels();
    $('search-input').value = '';
  }
  $('btn-lang').addEventListener('click', switchLanguage);
  $('drawer-lang').addEventListener('click', switchLanguage);

  // ── 回転操作 ──
  // ボタンの表示は「いま回っているか」に合わせる。手で動かして止まっている間は「回す」になり、押せばすぐ回り出す
  const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const isPlaying = () => !globe.userPaused && (globe.autoRotate || calm);
  function syncRotateButton() {
    const playing = isPlaying();
    $('btn-rotate').textContent = playing ? t('control.pause') : t('control.play');
    $('btn-rotate').setAttribute('aria-pressed', String(playing));
  }
  globe.onRotateState = syncRotateButton;
  $('btn-rotate').addEventListener('click', () => {
    if (isPlaying()) globe.pause(true);
    else globe.play();
    syncRotateButton();
  });
  $('btn-reset').addEventListener('click', () => {
    locateSeq++;
    hidePanel('detail-panel');
    globe.setHere(null);
    globe.reset(() => syncRotateButton());
  });

  // ── 通知 ──
  let toastTimer;
  const toast = (msg) => {
    $('toast').textContent = msg;
    $('toast').hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => ($('toast').hidden = true), 6000);
  };

  // ── 現在地：端末内だけで使い、送信・保存しない ──
  // 点から、各国の形（外周）までのいちばん近い距離（km）を求め、maxKm 以内なら国コードを返す。
  // 近い範囲だけを見るので、経度方向は緯度に応じて縮めた平面で近似する
  function nearestShape(lon, lat, maxKm) {
    const kx = 111.32 * Math.cos((lat * Math.PI) / 180);
    const ky = 110.57;
    let best = null;
    for (const f of data.shapes.features) {
      const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
      for (const poly of polys) {
        const ring = poly[0];
        for (let i = 0; i < ring.length - 1; i++) {
          let [x1, y1] = ring[i];
          let [x2, y2] = ring[i + 1];
          // 経度の差は、近い方の回り（−180〜180度）で数える（日付変更線の近くでも、すぐ隣の島が見つかるように）
          x1 = ((x1 - lon + 540) % 360) - 180;
          x2 = ((x2 - lon + 540) % 360) - 180;
          if (Math.abs(x2 - x1) > 180) continue; // 地球の裏側をまたぐ辺は飛ばす
          if (Math.abs(y1 - lat) > 2 && Math.abs(y2 - lat) > 2) continue;
          x1 *= kx; x2 *= kx; y1 = (y1 - lat) * ky; y2 = (y2 - lat) * ky;
          const dx = x2 - x1, dy = y2 - y1;
          const len2 = dx * dx + dy * dy;
          const t = len2 ? Math.max(0, Math.min(1, -(x1 * dx + y1 * dy) / len2)) : 0;
          const d = Math.hypot(x1 + t * dx, y1 + t * dy);
          if (!best || d < best.d) best = { id: f.id, d };
        }
      }
    }
    return best && best.d <= maxKm ? best.id : null;
  }

  function locate() {
    if (!('geolocation' in navigator)) return toast(t('locate.unsupported'));
    const seq = ++locateSeq;
    toast(t('locate.working'));
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        if (seq !== locateSeq) return;
        // 精度を落とす（約10km単位に丸める。ここでは国が分かればよいので粗くする。今日の世界は、市や郡ごとの予報区域を選ぶため約2km）。この値は変数に置くだけで、どこにも送らない
        const lon = Math.round(pos.coords.longitude * 10) / 10;
        const lat = Math.round(pos.coords.latitude * 10) / 10;
        globe.setHere(lon, lat);
        // 形を簡略化しているため、海峡をはさむ国どうしなどで形が重なることがある。重なったときは小さいほうの国を選ぶ
        const hits = data.shapes.features.filter((ft) => d3.geoContains(ft, [lon, lat]));
        let id = hits.sort((x, y) => d3.geoArea(x) - d3.geoArea(y))[0]?.id;
        // 見つからないとき（海岸の近く・小さな島・地図の簡略化の誤差）：いちばん近い国境線・海岸線が約40km以内なら、その国と推定する
        if (!id) id = nearestShape(lon, lat, 40);
        // 地図に形を描いていないごく小さな国・地域：その国の代表点が約40km以内なら、その国と推定する
        if (!id) {
          let best = null;
          for (const c of data.countries) {
            const dd = d3.geoDistance([lon, lat], [c.lon, c.lat]) * 6371;
            if (!best || dd < best.dd) best = { c, dd };
          }
          if (best && best.dd < 40) id = best.c.id;
          // 地図に描いていない日本の離島（与那国・八丈・父島・南大東・南鳥島）
          else if ([[122.98, 24.46], [139.79, 33.11], [142.19, 27.09], [131.24, 25.85], [153.98, 24.29]].some((p) => d3.geoDistance([lon, lat], p) * 6371 < 40)) id = 'JPN';
        }
        const phase = sunPhase(lon, lat);
        $('toast').hidden = true;
        globe.flyTo(lon, lat);
        if (id && data.countryMap.has(id)) {
          openCountry(id, { fly: false, keepRotation: true, sun: phase, fromLocate: true });
          // 位置は丸めて推定しているため、国境や島の近くでは別の国になることがある
          toast(t('locate.estimated', { country: countryName(data.countryMap.get(id)) }));
        }
        else {
          // 海の上など国・地域を推定できないとき：前に開いていた国の詳細を閉じ、選択も外す（現在地の国と誤解されないように）
          state.country = null;
          state.countryFromLocate = false;
          globe.setSelected(null);
          if (!$('detail-panel').hidden) hidePanel('detail-panel');
          syncUrl();
          toast(`${t('locate.outside')} ${t('sun.' + phase)}`);
        }
        syncRotateButton();
      },
      (err) => {
        if (seq !== locateSeq) return;
        toast(err.code === 1 ? t('locate.denied') : t('locate.failed'));
      },
      // 端末に残っている位置は1分以内のものだけ使う（船や列車で移動中に古い位置が出ないように）
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 },
    );
  }
  $('btn-locate').addEventListener('click', locate);

  // ── 検索：その国へ移動して止める ──
  setupSearch($('search-input'), $('search-results'), data.countries, (c) => openCountry(c.id, { fly: true }));

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || document.querySelector('dialog[open]')) return;
    if (!$('menu-drawer').hidden || !$('layer-sheet').hidden) return closeDrawers();
    for (const id of PANELS) if (!$(id).hidden) hidePanel(id);
  });
  window.addEventListener('resize', () => {
    if (!isNarrow()) closeMenu();
    else if (!$('detail-panel').hidden && !$('list-panel').hidden) hidePanel('list-panel'); // 横から縦に回したとき、一覧と国の欄が重ならないように
  });

  renderChrome();
  syncHeader();
  // テーマの光の弧：テーマに含まれる情報の国を、近い国どうし順に1本の線でつなぐ（国の数が多いときは12か国まで）
  async function showThemeArcs(themeId) {
    try {
      const r = await fetch('data/connections.json', { cache: 'no-cache' });
      if (!r.ok) return;
      const theme = (await r.json()).themes.find((t) => t.id === themeId);
      if (!theme) return;
      const all = Object.values(data.layers).flatMap((d) => d.items || []);
      const ids = [...new Set(theme.items.flatMap((id) => all.find((it) => it.id === id)?.countries || []))].filter((c) => data.countryMap.has(c)).slice(0, 12);
      // つなぐ順番：西の端の国から始めて、まだつないでいない国のうち、いちばん近い国へ順に（線が交差しにくく、短い弧になる）
      const rest = ids.map((c) => data.countryMap.get(c)).map((c) => [c.lon, c.lat]);
      rest.sort((a, b) => a[0] - b[0]);
      const pts = rest.length ? [rest.shift()] : [];
      while (rest.length) {
        const last = pts[pts.length - 1];
        let bi = 0;
        rest.forEach((q, i) => {
          if (d3.geoDistance(last, q) < d3.geoDistance(last, rest[bi])) bi = i;
        });
        pts.push(rest.splice(bi, 1)[0]);
      }
      const arcs = pts.slice(1).map((p, i) => [pts[i], p]);
      arcTheme = { id: theme.id, title: theme.title, items: theme.items.map((id) => all.find((it) => it.id === id)).filter(Boolean) };
      if (state.country && !$('detail-panel').hidden) renderDetail();
      // 線のまとまりの真ん中へ地球儀を向けてから、線を順に描きはじめる（国を指定して開いたときは、その国を優先）
      if (pts.length && !params.get('country')) {
        const [clon, clat] = d3.geoCentroid({ type: 'MultiPoint', coordinates: pts });
        globe.flyTo(clon, clat, () => globe.setArcs(arcs));
      } else globe.setArcs(arcs);
      const note = $('theme-note');
      if (note) {
        note.hidden = false;
        $('theme-note-text').textContent = lang === 'en' ? `Theme: ${theme.title.en}` : `テーマ：${theme.title.ja}`;
        $('theme-note-sub').textContent = lang === 'en' ? 'Lines only mean “same theme”, not cause and effect.' : '線は「同じテーマ」のしるし。原因と結果ではありません。';
        relayout();
      }
    } catch {
      /* 読み込めないときは線を出さない */
    }
  }
  // 「線を消す」：ページを読み直さずに、その場で線とお知らせを消す（最初のお知らせは出さない）。アドレスからもテーマを外す
  function clearThemeArcs(e) {
    e?.preventDefault();
    globe.setArcs([]);
    $('theme-note').hidden = true;
    relayout();
    arcTheme = null;
    if (state.country && !$('detail-panel').hidden) renderDetail();
    try {
      const u = new URL(location.href);
      u.searchParams.delete('theme');
      history.replaceState(null, '', u.pathname + u.search);
    } catch {
      /* アドレスを変えられない環境では、表示だけ消す */
    }
  }
  $('theme-note-close')?.addEventListener('click', clearThemeArcs);


  // 共有されたURL（?layer=…&country=…）で開いたときは、その分野・国を表示する（値は一覧にあるものだけ受け付ける）
  const params = new URLSearchParams(location.search);
  const fromSite = location.hash === '#return';
  if (fromSite)
    try {
      history.replaceState(null, '', './' + location.pathname.split('/').pop() + location.search);
    } catch {
      /* URL を変えられない環境では何もしない */
    }
  const pl = params.get('layer');
  if (pl && LAYERS.some((l) => l.id === resolveLayer(pl))) state.current = resolveLayer(pl);
  setLayer(state.current);
  const pc = params.get('country');
  // 「テーマで読む」からのリンク（?theme=…）：同じテーマの国どうしを、地球儀の上に光の弧で結ぶ（線は「同じテーマ」という意味だけ）
  const pt = params.get('theme');
  if (pt && /^[a-z0-9-]{1,60}$/.test(pt)) showThemeArcs(pt);
  // ほかのページのメニューの「目的と使い方」（?open=guide）：地球儀の上で目的と使い方の案内を開く（値は guide と space だけ受け付ける）
  // 「今日の世界」などからの「宇宙へ」（?open=space）：地球儀の用意ができてから、いつもの注意の窓を出す
  const openGuide = params.get('open') === 'guide';
  const openSpace = params.get('open') === 'space';
  if (pc && data.countryMap.has(pc)) openCountry(pc, { fly: true });
  // 「このサイトについて」などからのリンク（?layer=animals&list=1）：その分野の一覧を開いた状態で表示する
  else if (params.get('list') === '1' && $('list-panel').hidden) toggleList();
  else if (openGuide && $('guide-panel').hidden) toggleGuide();
  // 地球儀が描かれてから、読み込み中の表示を消す
  requestAnimationFrame(() => requestAnimationFrame(() => {
    hideLoading();
    if (openSpace) goSpace();
    // 最初のお知らせは「新しく開いたとき」だけ出す（ブラウザに何も保存しない方式。2026-11-03 運用者の決定）
    //   出さない：再読み込み・戻る/進む・サイト内のページから地球儀へ戻ったとき（#return）・言語の切り替え・共有された分野や国の URL
    const topOnly = !pl && !pc && !pt && !openGuide && !openSpace && params.get('list') !== '1' && !fromSite;
    if (topOnly && !['reload', 'back_forward'].includes(navType())) showWelcome(globe);
    // 季節の演出は、その日のあいだ、トップを開くたびに出す。再読み込みではお知らせを出さないので、ここで直接出す。
    // サイト内のページから戻ったとき（#return・戻る）は、邪魔になるので出さない
    else if (topOnly && navType() === 'reload') {
      globe.settle(0); // すぐ演出が始まるので、地球は最初から元の大きさで出す
      playSeasonOfDay(globe, lang);
    }
  }));
}

// 季節の演出（クリスマス・正月など。ふだんの日は鯨）：端末の日付でその日の絵を選び、本体を読み込んで出す。
// 「もう見た」の記録は残さないので、トップを開くたびに毎回日付を見て決まる。読めないときは何も出さない
function playSeasonOfDay(globe, mode) {
  const asked = performance.now(), id = sceneFor();
  import('./season.js')
    // お知らせをすぐ閉じたときは、地球が元の大きさになってから始める（演出のあいだ地球は休むので、小さいまま止まらないように）
    .then((m) => Promise.all([m, m.loadSeason(id), globe.settle(900)]).then(() => m))
    .then((m) => {
      // 読み込みが遅れたときや、もう別のこと（メニュー・国の欄・宇宙・窓）を始めているときは、邪魔をしない
      const busy = document.hidden || document.body.classList.contains('cosmic') || document.querySelector('dialog[open]') || !$('menu-drawer').hidden || !$('layer-sheet').hidden || PANELS.some((id) => !$(id).hidden);
      if (!busy && performance.now() - asked < 4000) m.playSeason(id, mode);
    })
    .catch(() => {});
}

// ページの開き方（navigate／reload／back_forward）。取得できないときは navigate とみなす
function navType() {
  try {
    return performance.getEntriesByType('navigation')[0]?.type || 'navigate';
  } catch {
    return 'navigate';
  }
}

// 最初のお知らせの「ひらがなで よむ」「English／日本語」：お知らせの中の文だけを入れ替える（ページの言語・表示は変えない。記録は残さない）。
// mode は 'ja'（漢字）・'kana'（ひらがな）・'en'（英語）。ページと違う言語の文は、同じサイトの言語ファイルを押したときだけ読む（外部通信なし）
let welcomeOther = null;
async function welcomeOtherDict() {
  if (welcomeOther) return welcomeOther;
  const res = await fetch(`i18n/${lang === 'en' ? 'ja' : 'en'}.json`, { cache: 'no-cache' });
  if (!res.ok) throw new Error('i18n load failed');
  welcomeOther = await res.json();
  return welcomeOther;
}
const WELCOME_PAGES = { 'welcome-today': ['today.html', 'today.en.html'], 'welcome-text1': ['safety.html', 'safety.en.html'], 'welcome-text2': ['emergency-care.html', 'emergency-care.en.html'], 'welcome-text3': ['start.html', 'start.en.html'] };
function setWelcomeMode(mode) {
  const d = document.getElementById('welcome');
  const b = document.getElementById('welcome-kana');
  const l = document.getElementById('welcome-lang');
  if (!d || !b) return;
  const en = mode === 'en';
  const own = en === (lang === 'en'); // ページと同じ言語なら、読み込み済みの文を使う
  const src = own ? null : welcomeOther;
  if (!own && !src) return;
  const get = (key) => {
    const k = mode === 'kana' ? key + '.kana' : key;
    return own ? t(k) : (src[k] ?? src[key] ?? t(key));
  };
  for (const el of d.querySelectorAll('[data-i18n]')) el.textContent = get(el.dataset.i18n);
  document.getElementById('welcome-x').setAttribute('aria-label', get('welcome.closeX'));
  for (const [id, [ja, enHref]] of Object.entries(WELCOME_PAGES)) if (document.getElementById(id)) document.getElementById(id).href = en ? enHref : ja;
  for (const e of d.querySelectorAll('.dlg-head, .dlg-body')) e.setAttribute('lang', en ? 'en' : 'ja');
  b.hidden = en;
  b.setAttribute('aria-pressed', String(mode === 'kana'));
  b.textContent = mode === 'kana' ? 'かんじで よむ' : 'ひらがなで よむ';
  if (l) {
    l.textContent = en ? '日本語' : 'English';
    l.lang = en ? 'ja' : 'en';
    l.setAttribute('aria-pressed', String(lang === 'en' ? !en : en));
  }
  d.classList.toggle('dlg-kn', mode === 'kana'); // ひらがなは、ことばの途中で折り返さない（CSS。ほかのお知らせの窓と同じ）
  d.dataset.mode = mode; // ページ全体の「ひらがな表示」（.kana-on）とは別に持つ
}
async function toggleWelcomeLang() {
  const d = document.getElementById('welcome');
  const next = d?.dataset.mode === 'en' ? 'ja' : 'en';
  if ((next === 'en') !== (lang === 'en')) {
    try {
      await welcomeOtherDict();
    } catch {
      return; // 読めないときは、今の言語のまま
    }
  }
  setWelcomeMode(next);
}

// 最初のお知らせ：閉じやすさを優先（大きな「閉じる」ボタン・右上の×・Esc・外側を押す、のどれでも閉じる）。
// <dialog> の showModal を使い、開いているあいだは後ろを操作できないようにし、閉じたら元の場所へフォーカスを戻す
function showWelcome(globe) {
  const d = document.getElementById('welcome');
  if (!d || typeof d.showModal !== 'function' || d.open) return;
  const close = () => d.open && d.close();
  // 閉じた後は、いま表示している分野のボタンへフォーカスを移す（キーボードで続けて操作できるように）
  d.addEventListener(
    'close',
    () => {
      const target = [document.getElementById('current-layer'), document.querySelector('.layers [aria-selected="true"]')].find((e) => e && e.offsetParent !== null);
      target?.focus({ preventScroll: true });
      playSeasonOfDay(globe, d.dataset.mode || lang);
    },
    { once: true },
  );
  document.getElementById('welcome-close').addEventListener('click', close, { once: true });
  document.getElementById('welcome-x').addEventListener('click', close, { once: true });
  document.getElementById('welcome-kana')?.addEventListener('click', () => {
    const m = d.dataset.mode;
    if (m !== 'en') setWelcomeMode(m === 'kana' ? 'ja' : 'kana');
  });
  document.getElementById('welcome-lang')?.addEventListener('click', toggleWelcomeLang);
  // 外側（背景）を押したときも閉じる。文字を選ぶ操作で閉じないよう、押した場所と離した場所の両方が外側のときだけ
  let downOutside = false;
  const outside = (e) => {
    const r = d.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };
  d.addEventListener('pointerdown', (e) => (downOutside = e.target === d && outside(e)));
  d.addEventListener('pointerup', (e) => {
    if (downOutside && e.target === d && outside(e)) close();
    downOutside = false;
  });
  import('./season.js').then((m) => m.loadSeason(sceneFor())).catch(() => {}); // お知らせを読んでいるあいだに、その日の1枚を用意しておく
  try {
    d.showModal();
    // 最初は見出しにフォーカスを置く（閉じるボタンに光る枠が出て、押す前から選ばれて見えるのを防ぐ。Tab で各ボタンへ進める。2026-12-19）
    document.getElementById('welcome-title').focus({ preventScroll: true });
  } catch {
    /* 表示できない環境では出さない（地球儀はそのまま使える） */
  }
}

// 想定外のエラーで止まったときも、利用者に「確認中です」と案内を出す
const run = () =>
  start().catch(() => {
    showLoadError();
  });
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
else run();
