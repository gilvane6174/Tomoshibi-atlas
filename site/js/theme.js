// 明るい表示（ライト）と暗い表示（ダーク）の切り替え。いつもはダーク。
// ブラウザには何も保存しない。選んだ表示は、アドレスの「?look=light」でサイト内のリンクに引き継ぐ
// （閉じて開き直せば、ダークにもどる）。地球儀のトップと宇宙の画面は、いつも暗いまま（印の引き継ぎだけをする）。
// 印の名前は look。「テーマで読む」の ?theme=…（地球儀で線を結ぶ）とは別の名前にして、ほかの印には触らない。
// head で読み込む普通のスクリプト（読み込みの途中で色が切り替わって見えないように）。外部通信なし。
(function () {
  'use strict';
  const root = document.documentElement;
  // 別のサイトの中（iframe）に埋め込まれて表示されたら、中身を出さない（なりすましや、見えないボタンを重ねるいたずらを防ぐため）
  try {
    if (window.top !== window.self) root.classList.add('framed');
  } catch {
    root.classList.add('framed');
  }
  const params = new URLSearchParams(location.search);
  const isDoc = () => document.body && document.body.classList.contains('doc');
  const KEY = 'look';
  let light = params.get(KEY) === 'light';
  // トップ（地球儀）は暗いまま。説明ページだけを明るくする（body が読み込まれる前に決めるので、トップの印で判断する）
  // 吉岡美術館の入口（museum/index.html）は説明ページと同じく明るい表示にできる（2026-12-13）
  const isMuseum = /\/museum\/(index(\.en)?\.html)?$/.test(location.pathname);
  const isTop = /(^|\/)(index\.html)?$/.test(location.pathname) && !isMuseum;
  // 「学び直し・仕事の準備」のページは、開いたときはいつも暗い表示（満月と星）から始める（2026-12 運用者の決定）。ボタンで明るい表示にできる
  if (light && /(^|\/)learning(\.en)?\.html$/.test(location.pathname)) {
    light = false;
    const u = new URL(location.href);
    u.searchParams.delete(KEY);
    history.replaceState(history.state, '', u.toString());
  }
  if (light && !isTop) root.classList.add('light');

  // サイト内のリンクかどうか（同じサイトの .html か、トップ）
  function internal(a) {
    if (!a || !a.href || a.target === '_blank' || a.hasAttribute('download')) return null;
    let u;
    try {
      u = new URL(a.href, location.href);
    } catch {
      return null;
    }
    if (u.origin !== location.origin) return null;
    if (!/(\.html|\/)$/.test(u.pathname)) return null;
    return u;
  }
  // 押されたリンクに、いまの表示の印をつける（押した瞬間に書きかえるので、あとから作られたリンクにも効く）
  function carry(e) {
    const a = e.target.closest && e.target.closest('a[href]');
    const u = internal(a);
    if (!u) return;
    if (light) u.searchParams.set(KEY, 'light');
    else if (u.searchParams.has(KEY)) u.searchParams.delete(KEY);
    else return; // 印が無ければ、リンクはそのまま
    a.href = u.toString();
  }
  document.addEventListener('click', carry, true);
  document.addEventListener('auxclick', carry, true);

  function setUrl() {
    const u = new URL(location.href);
    if (light) u.searchParams.set(KEY, 'light');
    else u.searchParams.delete(KEY);
    history.replaceState(history.state, '', u.toString());
  }

  // 説明ページの上の帯に、切り替えボタンを置く
  function addButton() {
    const museum = isMuseum && document.body.classList.contains('museum');
    if ((!isDoc() && !museum) || document.body.hasAttribute('data-no-theme')) return; // 世界遺産のページは、自然の景色の色で固定（切り替えなし）
    const top = document.querySelector(museum ? '.mu-top' : '.doc-top');
    if (!top || top.querySelector('.theme-btn')) return;
    const en = (root.lang || '').startsWith('en');
    const tools = document.createElement('div');
    tools.className = 'doc-tools';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'icon-btn theme-btn';
    // 幅の狭いスマホでは短い文字（あかるく／くらく）にして、言語のボタンが切れないようにする
    const part = (cls, text) => {
      const el = document.createElement('span');
      el.className = cls;
      el.textContent = text;
      return el;
    };
    const label = () => {
      btn.textContent = '';
      if (en) {
        btn.append(part('tb-long', light ? 'Dark mode' : 'Light mode'), part('tb-short', light ? 'Dark' : 'Light'));
        btn.setAttribute('aria-label', light ? 'Dark mode' : 'Light mode');
      } else {
        const std = part('kana-std', '');
        std.append(part('tb-long', light ? '暗い表示' : '明るい表示'), part('tb-short', light ? '暗く' : '明るく'));
        const alt = part('kana-alt', '');
        alt.append(part('tb-long', light ? 'くらい ひょうじ' : 'あかるい ひょうじ'), part('tb-short', light ? 'くらく' : 'あかるく'));
        btn.append(std, alt);
        btn.setAttribute('aria-label', light ? '暗い表示（くらい ひょうじ）' : '明るい表示（あかるい ひょうじ）');
      }
      btn.setAttribute('aria-pressed', String(light));
    };
    label();
    btn.addEventListener('click', () => {
      light = !light;
      root.classList.toggle('light', light);
      setUrl();
      label();
    });
    tools.append(btn);
    // ひらがな表示（本文の切り替え）に合わせて、このボタンの文字もひらがなにする
    const box = document.querySelector('[data-kana-box]');
    if (box && !en) {
      const sync = () => btn.classList.toggle('kana-on', box.classList.contains('kana-on'));
      sync();
      new MutationObserver(sync).observe(box, { attributes: true, attributeFilter: ['class'] });
    }
    const lang = top.querySelector(museum ? '.mu-lang' : '.lang');
    if (lang) tools.append(lang);
    top.append(tools);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addButton);
  else addButton();

  // 印刷するときは、たたんである説明（ことばの説明・補足など）も開いて紙に載せ、印刷が終わったら元に戻す（2026-12-19）
  {
    let opened = [];
    addEventListener('beforeprint', () => {
      if (opened.length) return; // 続けて呼ばれても、最初の状態を覚えておく
      opened = [...document.querySelectorAll('details:not([open]):not(.guide-region)')]; // 全国の都道府県の一覧だけは、開いてある地方だけを紙に載せる（全部だと80ページを超える）
      for (const d of opened) d.open = true;
    });
    addEventListener('afterprint', () => {
      for (const d of opened) d.open = false;
      opened = [];
    });
  }

  // ほかのページから「#power」などの節へのリンクで開いたとき、文字や部品の読み込みで縦の長さが変わり、
  // 着いた場所がずれることがある（スマホで多い）。読み込みが終わったら、その節の見出しへもう一度合わせる。
  // 読む人が自分で動かしたあとは何もしない（2026-12-19）
  (function keepHash() {
    // 節の名前は英数字とハイフンだけ（それ以外は何もしない）
    const id = location.hash.slice(1);
    if (!/^[A-Za-z][\w-]{0,60}$/.test(id)) return;
    if (isTop || !id || id === 'return' || id === 'main') return;
    let moved = false;
    const mark = () => (moved = true);
    for (const t of ['wheel', 'touchstart', 'keydown', 'pointerdown']) addEventListener(t, mark, { passive: true, once: true });
    const align = () => {
      if (moved) return;
      const el = document.getElementById(id);
      if (el) el.scrollIntoView({ block: 'start' });
    };
    addEventListener('load', () => {
      align();
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => setTimeout(align, 60));
      setTimeout(align, 400);
    });
  })();

  // 「このページの上へ」ボタン（パソコンの幅のときだけ、右下にやわらかく揺れて出る。2026-12 運用者の希望）。
  // トップ（地球儀）と、全画面の地球儀のページ（world3d）は、ページが縦に流れないので出さない
  function addToTop() {
    // 美術館の入口（museum/index.html）は縦に長いので出す
    if ((isTop && !/\/museum\//.test(location.pathname)) || /(^|\/)world3d(\.en)?\.html$/.test(location.pathname)) return;
    const en = document.documentElement.lang === 'en';
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'to-top';
    b.hidden = true;
    b.setAttribute('aria-label', en ? 'Back to the top of this page' : 'このページの上へ戻る');
    const arrow = document.createElement('span');
    arrow.className = 'to-top-arrow';
    arrow.setAttribute('aria-hidden', 'true');
    arrow.textContent = '↑';
    const text = document.createElement('span');
    text.className = 'to-top-text';
    text.textContent = en ? 'Top' : '上へ';
    b.append(arrow, text);
    b.addEventListener('click', () => {
      const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
      // 読み上げ・キーボードで使う人のために、ページの先頭（見出し）へ移る
      const h1 = document.querySelector('main h1, h1');
      if (h1) {
        if (!h1.hasAttribute('tabindex')) h1.setAttribute('tabindex', '-1');
        h1.focus({ preventScroll: true });
      }
    });
    document.body.append(b);
    let ticking = false;
    const update = () => {
      ticking = false;
      b.hidden = window.scrollY < 600;
    };
    window.addEventListener(
      'scroll',
      () => {
        if (!ticking) {
          ticking = true;
          requestAnimationFrame(update);
        }
      },
      { passive: true },
    );
    update();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addToTop);
  else addToTop();
})();
