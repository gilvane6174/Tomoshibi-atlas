// サイト共通のお知らせの窓（ポップアップ）。すべてのページで読み込む普通のスクリプト（defer）。外部通信なし。
//
// 1. 外のサイトへのリンクを押したとき：すぐには開かず、リンク先のアドレス（URL）を省略せずに見せて、
//    「開く」「アドレスをコピー」「やめる」を選んでもらう（2026-12 運用者の決定）。
//    リンク先は載せる前と定期的に最低限の確認をしているが、ほかのサイトの中身までは約束できないため。
// 2. 「宇宙へ」を押したとき：光の明るさが変わる演出なので、やさしい注意を出してから始める（window.TomoshibiDialog.confirmSpace）。
//
// 3. 学習ページ（英単語・情報・心理学）を開いたとき：BGMを流すかどうかを選んでもらう（window.TomoshibiDialog.askStudyMusic）。
//
// 見た目は、トップの最初のお知らせ（.welcome。地球の緑と青）と同じにする。どの窓も右上の×・Esc・外側を押すと閉じる。
// 文字はすべて textContent で入れる（HTML として解釈しない。trusted-types 'none' のため innerHTML は使わない）。
// ブラウザには何も保存しない。押したリンクも記録しない。
// どの窓にも「ひらがなで よむ」と「English／日本語」のボタンを付け、窓の中の文だけをその場で切り替えられる
// （ページの表示は変えない。ページがひらがな表示のときは、最初から ひらがなで出す。2026-12-18 英語ボタンを追加）。
// 窓が長くなったときは、窓の中だけをスクロールする。横向きの画面では窓を横に広げる（CSS）。
(function () {
  'use strict';
  if (window.TomoshibiDialog) return;
  // このサイトのフォルダ（このファイルは js/ の中にあるので、その1つ上）
  const HOME = new URL('../', document.currentScript ? document.currentScript.src : location.href).pathname;
  const isEn = () => (document.documentElement.lang || '').toLowerCase().startsWith('en');
  const isKana = () => !isEn() && !!document.querySelector('.kana-on');

  const make = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };

  // 窓を1つ作る。閉じたら、開く前にフォーカスがあった場所へ戻す
  function openDialog(build, opt = {}) {
    if (typeof HTMLDialogElement === 'undefined') return false;
    const d = make('dialog', 'welcome site-dialog');
    d.setAttribute('aria-modal', 'true');
    const back = document.activeElement;
    const close = () => d.open && d.close();
    // この窓の中だけの表示の切り替え（ページの表示は変えない）
    let mode = isEn() ? 'en' : isKana() ? 'kana' : 'ja';
    const now = (ja, kn, en) => (mode === 'en' ? en : mode === 'kana' ? kn : ja);
    const texts = [];
    // 文を入れて、切り替えたときに入れ直せるように覚えておく（attr を渡すと、その属性に入れる）
    const say = (el, ja, kn, en, attr) => {
      texts.push([el, ja, kn, en, attr]);
      const v = now(ja, kn, en);
      if (attr) el.setAttribute(attr, v);
      else el.textContent = v;
      return el;
    };
    const x = make('button', 'welcome-x', '×');
    x.type = 'button';
    say(x, '閉じる', 'とじる', 'Close', 'aria-label');
    x.addEventListener('click', close);
    // ×は窓の右上に固定し、中身（body）だけをスクロールさせる（長い文でも×が見えなくならないように）
    const body = make('div', 'dlg-body');
    // 題名と切り替えのボタンは head に置いて動かさず、その下の中身だけを動かす（動いた中身が×の下にもぐって重ならないように）
    const head = make('div', 'dlg-head');
    d.append(x, head, body);
    build(body, close, say);
    {
      const tools = make('div', 'dlg-tools');
      const kb = make('button', 'kana-toggle dlg-kana');
      kb.type = 'button';
      kb.lang = 'ja';
      const lb = make('button', 'kana-toggle dlg-kana dlg-lang');
      lb.type = 'button';
      const label = () => {
        kb.hidden = mode === 'en';
        kb.textContent = mode === 'kana' ? 'かんじで よむ' : 'ひらがなで よむ';
        kb.setAttribute('aria-pressed', String(mode === 'kana'));
        // 英語のページでは「日本語」、日本語のページでは「English」。押すと窓の中だけ切り替わる
        const toEn = mode !== 'en';
        lb.textContent = toEn ? 'English' : '日本語';
        lb.lang = toEn ? 'en' : 'ja';
        lb.hidden = !!opt.oneLang; // 2つの言葉がそろっていない窓では出さない
        lb.setAttribute('aria-pressed', String(isEn() ? mode !== 'en' : mode === 'en'));
        head.lang = body.lang = mode === 'en' ? 'en' : 'ja';
      };
      const redo = () => {
        for (const [el, ja, kn, en, attr] of texts) {
          const v = now(ja, kn, en);
          if (attr) el.setAttribute(attr, v);
          else el.textContent = v;
        }
        label();
      };
      kb.addEventListener('click', () => {
        mode = mode === 'kana' ? 'ja' : 'kana';
        redo();
      });
      lb.addEventListener('click', () => {
        mode = mode === 'en' ? 'ja' : 'en';
        redo();
      });
      label();
      tools.append(kb, lb);
      const h = body.querySelector('h2');
      if (h) head.append(h);
      head.append(tools);
    }
    // 外側（背景）を押したら閉じる。押した場所と離した場所の両方が外側のときだけ（文字を選ぶ操作で閉じないように）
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
    d.addEventListener('close', () => {
      d.remove();
      if (back && typeof back.focus === 'function' && document.contains(back)) back.focus({ preventScroll: true });
    });
    document.body.append(d);
    try {
      d.showModal();
    } catch {
      d.remove();
      return false;
    }
    // 読み上げで窓の目的が伝わるよう、見出しと窓をむすびつける
    const h2 = d.querySelector('h2');
    if (h2) {
      h2.id = 'dlg-h-' + Math.random().toString(36).slice(2, 8);
      d.setAttribute('aria-labelledby', h2.id);
    }
    // 最初のフォーカスは、取り消し側のボタン（やめる）。Enter を続けて押しても、確かめないまま先へ進まないように
    // 取り消し側のボタンがない窓（メニューなど）は、見出しにフォーカスを置く（×に光る枠が出て、押す前から選ばれて見えないように）
    const first = d.querySelector('.dlg-safe') || d.querySelector('.site-dialog-main');
    if (first) first.focus();
    else if (h2) {
      h2.tabIndex = -1;
      h2.focus({ preventScroll: true });
    } else x.focus();
    return true;
  }

  // アドレスをコピーする（使えないブラウザでは、アドレスの文字を選んだ状態にして、自分でコピーしてもらう）
  function copyText(text, box, status, say) {
    const done = () => say(status, 'コピーしました。', 'コピー しました。', 'Copied.');
    const selectOnly = () => {
      try {
        const r = document.createRange();
        r.selectNodeContents(box);
        const s = window.getSelection();
        s.removeAllRanges();
        s.addRange(r);
      } catch {
        /* 選べないときは何もしない */
      }
      say(status, 'アドレスを選びました。コピーしてお使いください。', 'アドレスを えらびました。コピーして つかって ください。', 'The address is selected. Please copy it.');
    };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(done, selectOnly);
    else selectOnly();
  }

  // 1. 外のサイトへのリンク
  const CHECKER = 'https://transparencyreport.google.com/safe-browsing/search';
  function confirmLink(href) {
    let url;
    try {
      url = new URL(href, location.href);
    } catch {
      return false;
    }
    if (!/^https?:$/.test(url.protocol)) return false;
    const full = url.href;
    return openDialog((d, close, say) => {
      d.append(say(make('h2'), '外のサイトを開きます', 'そとの サイトを ひらきます', 'Opening an external site'));
      d.append(
        say(
          make('p', 'welcome-lead'),
            'リンク先は、載せる前と定期的に最低限の確認をしていますが、ほかのサイトの中身や安全までお約束することはできません。下のアドレス（URL）を確かめてから開いてください。',
            'リンクさきは、のせる まえと ていきてきに さいていげんの かくにんを して いますが、ほかの サイトの なかみや あんぜんまで おやくそく する ことは できません。したの アドレスを たしかめてから ひらいて ください。',
            'We do basic checks before adding a link and regularly afterwards, but we cannot promise what another site contains or that it is safe. Please check the address (URL) below before opening it.'
        )
      );
      d.append(say(make('p', 'site-dialog-label'), 'リンク先のアドレス（省略していません）', 'リンクさきの アドレス（はぶいて いません）', 'Full address of the link'));
      const box = make('p', 'site-dialog-url', full);
      box.setAttribute('translate', 'no');
      box.setAttribute('dir', 'ltr');
      d.append(box);
      const status = make('p', 'site-dialog-status');
      status.setAttribute('role', 'status');
      const row = make('div', 'site-dialog-row');
      const open = say(make('button', 'welcome-close site-dialog-main'), '開く（新しいタブ）', 'ひらく（あたらしい タブ）', 'Open (new tab)');
      open.type = 'button';
      open.addEventListener('click', () => {
        const w = window.open(full, '_blank', 'noopener,noreferrer');
        if (w) w.opener = null;
        close();
      });
      const copy = say(make('button', 'site-dialog-sub'), 'アドレスをコピー', 'アドレスを コピー', 'Copy address');
      copy.type = 'button';
      copy.addEventListener('click', () => copyText(full, box, status, say));
      const cancel = say(make('button', 'site-dialog-sub dlg-safe'), 'やめる', 'やめる', 'Cancel');
      cancel.type = 'button';
      cancel.addEventListener('click', close);
      row.append(open, copy, cancel);
      d.append(row, status);
      // 自分で調べたい人向け（任意）。調べたいアドレスは自分で貼り付ける（このサイトからアドレスを送らない）
      const note = make('p', 'welcome-sub');
      note.append(
        say(
          make('span'),
          '気になるときは、アドレスをコピーして、Google の「セーフ ブラウジング（サイトのステータス）」などで調べることもできます（結果も目安です）。 ',
          'きに なるときは、アドレスを コピーして、Google の「セーフ ブラウジング」などで しらべる ことも できます（けっかも めやす です）。 ',
          'If you are unsure, you can copy the address and look it up yourself, for example on Google Safe Browsing site status (results are only a guide). '
        )
      );
      const a = say(make('a'), 'サイトのステータスを調べるページ', 'しらべる ページ', 'Site status lookup');
      a.href = CHECKER;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.dataset.direct = '1';
      note.append(a);
      d.append(note);
    });
  }

  // 2. 宇宙へ（やさしい注意と、やめるボタン）
  function confirmSpace(onGo) {
    const shown = openDialog((d, close, say) => {
      d.append(say(make('h2'), '宇宙へ行く前に', 'うちゅうへ いく まえに', 'Before you go to space'));
      d.append(
        say(
          make('p', 'welcome-lead'),
            '星や太陽の光がゆっくり動く演出です。光の明るさが変わる場面があり、まぶしく感じる方もいるかもしれません。途中でも「地球へもどる」ボタンやEscキーで、いつでも地球に戻れます。',
            'ほしや たいようの ひかりが ゆっくり うごく えんしゅつ です。ひかりの あかるさが かわる ばめんが あり、まぶしく かんじる かたも いるかも しれません。とちゅうでも「ちきゅうへ もどる」ボタンや、キーボードの Esc（エスケープ）キーで、いつでも もどれます。',
            'This is a slow animation of stars and sunlight. Some scenes change in brightness and may feel bright to some people. You can return to Earth at any time with the “Back to Earth” button or the Esc key.'
        )
      );
      const row = make('div', 'site-dialog-row');
      const go = say(make('button', 'welcome-close site-dialog-main'), '宇宙へ行く', 'うちゅうへ いく', 'Go to space');
      go.type = 'button';
      go.addEventListener('click', () => {
        close();
        onGo();
      });
      const stay = say(make('button', 'site-dialog-sub dlg-safe'), 'やめて、地球のまま', 'やめて、ちきゅうの まま', 'Stay on Earth');
      stay.type = 'button';
      stay.addEventListener('click', close);
      row.append(go, stay);
      d.append(row);
    });
    // 窓を出せない環境では、そのまま始める（画面にある注意書きは残っている）
    if (!shown) onGo();
  }

  // 3. 学習ページ（英単語・情報・心理学）を開いたとき：BGMを流すかどうかを選んでもらう。流すほうを押したときだけ鳴る（×・Esc・外側で閉じると音なし）
  function askStudyMusic(onYes) {
    openDialog((d, close, say) => {
      d.append(say(make('h2'), '学習中のBGM', 'がくしゅう ちゅうの BGM', 'Music while you study'));
      d.append(
        say(
          make('p', 'welcome-lead'),
          '静かなBGM（歌詞なし）を流しながら学べます。あとから「BGM」のボタンで、いつでも切り替えられます。',
          'しずかな BGM（かしなし）を ながしながら まなべます。あとから「BGM」の ボタンで、いつでも きりかえられます。',
          'You can study with quiet music (no lyrics). You can switch it on or off at any time with the “Music” button.'
        )
      );
      const row = make('div', 'site-dialog-row');
      const yes = say(make('button', 'welcome-close site-dialog-main'), 'BGMを流して始める', 'BGMを ながして はじめる', 'Start with music');
      yes.type = 'button';
      yes.addEventListener('click', () => {
        close();
        onYes();
      });
      const no = say(make('button', 'site-dialog-sub dlg-safe'), '音なしで始める', 'おとなしで はじめる', 'Start without music');
      no.type = 'button';
      no.addEventListener('click', close);
      row.append(yes, no);
      d.append(row);
      d.append(
        say(
          make('p', 'welcome-sub'),
          '「速さ」を変えると、BGMの速さも変わります。',
          '「はやさ」を かえると、BGMの はやさも かわります。',
          'The music follows the “Speed” setting.'
        )
      );
    });
  }

  // 外のサイトへのリンクを押したら、まず確認の窓を出す（キーボードの Enter、中クリック・Ctrl＋クリックでも）
  const external = (a) => {
    if (!a || a.dataset.direct === '1' || a.hasAttribute('download')) return null;
    const raw = a.getAttribute('href');
    if (!raw || raw.startsWith('#')) return null;
    let u;
    try {
      u = new URL(raw, location.href);
    } catch {
      return null;
    }
    if (!/^https?:$/.test(u.protocol)) return null; // tel: mailto: などは対象にしない
    // 同じサイトの中。同じドメインでも、このサイトのフォルダの外（運営者の個人サイトなど）は、外のサイトとして確認を出す
    if (location.protocol !== 'file:' && u.origin === location.origin && u.pathname.startsWith(HOME)) return null;
    return u.href;
  };
  const onClick = (e) => {
    if (e.defaultPrevented || (e.type === 'click' && e.button !== 0) || (e.type === 'auxclick' && e.button !== 1)) return;
    const a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    const href = external(a);
    if (!href) return;
    if (confirmLink(href)) {
      e.preventDefault();
      // ほかの仕組み（埋め込み先の枠など）がリンクを先に開かないよう、ここで止める
      e.stopImmediatePropagation();
    }
  };
  // window の捕捉段階で受ける（document より先に動くので、確認の窓がいちばん先に出る）
  window.addEventListener('click', onClick, true);
  window.addEventListener('auxclick', onClick, true);

  // 4. スマホの画面では、どのページでも上の帯の右上に「メニュー」（≡）を出し、トップの地球儀と同じ並びの案内を開く（2026-12-19 運用者の依頼）。
  //    広い画面では CSS で隠す。吉岡美術館の展示のように上の帯がないページには付けない。リンクはこのサイトの中だけ。
  const MENU = [
    { ja: 'いま必要なものから探す（全ページ）', kn: 'いま ひつような ものから さがす（ぜん ページ）', en: 'What do you need now? (all pages)', page: 'start', main: true },
    { ja: '今日の世界（できごと・天気・時刻）', kn: 'きょうの せかい（できごと・てんき・じこく）', en: 'Today in the world (events, weather, time)', page: 'today', main: true, gold: true },
    { ja: '今週のともしび（新着まとめ）', kn: 'こんしゅうの ともしび（しんちゃく まとめ）', en: "This week's lights (new items)", page: 'weekly', main: true },
    { group: ['困ったとき', 'こまった とき', 'When you need help'] },
    { ja: '暮らしの困りごとの案内', kn: 'くらしの こまりごとの あんない', en: 'Daily-life troubles guide', page: 'life-support' },
    { ja: '安全・防犯・災害の案内', kn: 'あんぜん・ぼうはん・さいがいの あんない', en: 'Safety & disasters guide', page: 'safety' },
    { ja: '防災・携帯版（文字だけ・すぐ見る）', kn: 'ぼうさい・けいたいばん（もじだけ・すぐ みる）', en: 'Disaster quick guide (text only)', page: 'bousai-pocket' },
    { group: ['世界を知る', 'せかいを しる', 'Learn about the world'] },
    { ja: '地球儀へ戻る', kn: 'ちきゅうぎへ もどる', en: 'Back to the globe', href: './#return' },
    { ja: '世界をくらべる（表・3D）', kn: 'せかいを くらべる（ひょう・3D）', en: 'Compare the world (table / 3D)', page: 'compare' },
    { ja: 'テーマで読む', kn: 'テーマで よむ', en: 'Read by theme', page: 'connections' },
    { group: ['学ぶ・はたらく', 'まなぶ・はたらく', 'Learning & work'] },
    { ja: '学び直し・仕事の準備', kn: 'まなびなおし・しごとの じゅんび', en: 'Learning & getting ready for work', page: 'learning' },
    { group: ['ほっとする', 'ほっと する', 'Take a breather'] },
    { ja: '世界遺産を旅する', kn: 'せかい いさんを たびする', en: 'World Heritage', page: 'world-heritage' },
    { ja: '吉岡美術館', kn: 'よしおか びじゅつかん', en: 'Yoshioka Museum', href: 'museum/index' },
    { note: ['吉岡美術館には、心が休まる展示のほかに、少し毒のある展示もあります。お気をつけてどうぞ。', 'よしおか びじゅつかんには、こころが やすまる てんじの ほかに、すこし どくの ある てんじも あります。おきを つけて どうぞ。', 'The Yoshioka Museum has calming works, and also some with a little poison in them. Please take care.'] },
    { group: ['サイトについて', 'サイトに ついて', 'About & settings'] },
    { ja: '目的と使い方', kn: 'もくてきと つかいかた', en: 'Purpose & how to use', href: './?open=guide#return' },
    { ja: 'このサイトについて', kn: 'この サイトに ついて', en: 'About this site', page: 'about' },
  ];
  function openMenu(base) {
    const en = isEn();
    return openDialog((d, close, say) => {
      d.parentNode && d.parentNode.classList.add('site-menu');
      d.append(say(make('h2'), 'メニュー', 'メニュー', 'Menu'));
      const nav = make('nav', 'site-menu-list');
      say(nav, 'サイトのメニュー', 'サイトの メニュー', 'Site menu', 'aria-label');
      for (const m of MENU) {
        if (m.group) {
          nav.append(say(make('p', 'site-menu-group'), ...m.group));
          continue;
        }
        if (m.note) {
          nav.append(say(make('p', 'site-menu-note'), ...m.note));
          continue;
        }
        let path;
        if (m.page) path = m.page + (en ? '.en.html' : '.html');
        else if (m.href.startsWith('museum/')) path = m.href + (en ? '.en.html' : '.html');
        else {
          // 地球儀のページ（トップ）：英語のページからは英語で開く。#return で最初のお知らせを出さない
          const q = new URLSearchParams(m.href.split('#')[0].split('?')[1] || '');
          if (en) q.set('lang', 'en');
          const s = q.toString();
          path = './' + (s ? '?' + s : '') + '#return';
        }
        let url;
        try {
          url = new URL(path, base);
        } catch {
          continue;
        }
        const a = say(make('a', 'site-menu-item' + (m.main ? ' main' : '') + (m.gold ? ' gold' : '')), m.ja, m.kn, m.en);
        a.href = url.href;
        if (url.pathname === location.pathname && !url.search) a.setAttribute('aria-current', 'page');
        a.addEventListener('click', () => setTimeout(close, 0)); // 「戻る」で帰ってきたとき、メニューが開いたままにならないように
        nav.append(a);
      }
      d.append(nav);
    });
  }
  function addMenuButton() {
    // 説明ページの上の帯。吉岡美術館は入口（museum/index）の上の帯だけ（展示のページには付けない）
    const entrance = /\/museum\/(index(\.en)?\.html)?$/.test(location.pathname);
    const top = document.querySelector('.doc-top') || (entrance ? document.querySelector('.mu-top') : null);
    if (!top || top.querySelector('.doc-menu-btn') || document.body.classList.contains('no-site-menu')) return;
    const brand = top.querySelector('a.brand[href], a.mu-brand[href]');
    let base;
    try {
      // 上の帯の「地球儀へ戻る」リンクから、サイトのいちばん上の場所を知る（サブフォルダのページでも正しく案内するため）
      base = new URL(brand ? brand.getAttribute('href').split('#')[0] || './' : './', location.href);
    } catch {
      return;
    }
    const b = make('button', 'doc-menu-btn');
    b.type = 'button';
    b.setAttribute('aria-haspopup', 'dialog');
    const ic = make('span', 'doc-menu-ic');
    ic.setAttribute('aria-hidden', 'true');
    const tx = make('span', 'doc-menu-tx', isEn() ? 'Menu' : 'メニュー');
    b.append(ic, tx);
    b.setAttribute('aria-label', isEn() ? 'Menu' : 'メニュー');
    b.addEventListener('click', () => openMenu(base));
    top.append(b);
    // 「明るい表示」と言語のボタン（theme.js）があとから帯に入っても、メニューがいちばん右に来るように置き直す
    const last = () => top.append(b);
    if (document.readyState !== 'complete') document.addEventListener('DOMContentLoaded', () => setTimeout(last, 0));
  }
  // 窓が開いているあいだ、後ろのページを動かさない。ページの overflow は変えない
  // （変えると、巻き棒が消えて横へずれたり、読んでいた場所が先頭へ飛んだりするため。2026-12-23）
  const hold = (e) => {
    const d = document.querySelector('dialog[open]');
    if (!d || (e.touches && e.touches.length > 1)) return; // 2本指の拡大はじゃましない
    const b = e.target && e.target.closest ? e.target.closest('.dlg-body') : null;
    if (!b || !d.contains(b) || b.scrollHeight <= b.clientHeight + 1) e.preventDefault();
  };
  window.addEventListener('wheel', hold, { passive: false });
  window.addEventListener('touchmove', hold, { passive: false });

  // 5. 本文のことば（下に点線のある語）を押したとき：その場で小さな窓に短い説明を出す（2026-12-23）。
  //    説明の文は、同じページの「このページのことばの説明」から読む。JavaScript が動かないときは、その一覧へ移るだけのリンクになる
  document.addEventListener('click', (e) => {
    const a = e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && e.target.closest ? e.target.closest('a.term-link') : null;
    const dt = a && document.getElementById(a.getAttribute('href').slice(1));
    const dd = dt && dt.nextElementSibling;
    if (!dd) return;
    const text = (el, cls) => (el.querySelector('.' + cls) || el).textContent;
    const opened = openDialog((d, close, say) => {
      d.append(say(make('h2'), text(dt, 'kana-std'), text(dt, 'kana-alt'), dt.textContent), say(make('p'), text(dd, 'kana-std'), text(dd, 'kana-alt'), dd.textContent));
      const b = make('button', 'welcome-close');
      b.type = 'button';
      say(b, '閉じる', 'とじる', 'Close');
      b.addEventListener('click', close);
      d.append(b);
    }, { oneLang: true });
    if (opened !== false) e.preventDefault();
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addMenuButton);
  else addMenuButton();

  window.TomoshibiDialog = Object.freeze({ confirmLink, confirmSpace, askStudyMusic });
})();
