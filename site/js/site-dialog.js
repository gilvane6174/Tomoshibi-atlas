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
  // アプリのように置いて開いたときは、窓の題名を短い名前にする（トップは main.js が同じことをする）
  if (window.matchMedia && matchMedia('(display-mode: standalone)').matches) {
    const short = document.querySelector('meta[name="application-name"]');
    if (short && short.content) document.title = short.content;
  }
  // このサイトのフォルダ（このファイルは js/ の中にあるので、その1つ上）
  const HOME = new URL('../', document.currentScript ? document.currentScript.src : location.href).pathname;
  // 期限や季節のある文（組み立てが data-until を書く）は、開いているあいだに過ぎたときも、自動の更新が止まったときも、ここで消す
  // 開いたままのときは、次の期限に合わせて1回だけ見直す（長い先の期限は、1日ごとに数え直す）
  let sweepTimer = 0;
  const sweep = () => {
    let next = Infinity;
    for (const e of document.querySelectorAll('[data-until]')) { const u = Date.parse(e.dataset.until); if (Date.now() >= u) e.remove(); else if (u < next) next = u; }
    clearTimeout(sweepTimer);
    if (next < Infinity) sweepTimer = setTimeout(sweep, Math.min(864e5, next - Date.now() + 500));
  };
  sweep();
  addEventListener('pageshow', sweep);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) sweep(); });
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
        d.classList.toggle('dlg-kn', mode === 'kana'); // ひらがなは、ことばの途中で折り返さない（CSS）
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

  // 4. スマホの画面では、どのページでも上の帯の右上に「メニュー」（≡）を出す（広い画面では CSS で隠す）。
  //    中身の順は、どのページも同じ：ひらがな・English → 地球儀に戻る → いま必要なもの → 急ぐとき（どのページでも同じ）→ そのページに関係するリンク → 目的と使い方・このサイトについて（2026-12-26 運用者の依頼）。
  //    吉岡美術館の展示のように上の帯がないページには付けない。リンクはこのサイトの中だけ。
  // ページの短い名前（日本語・ひらがな・英語）
  const NAMES = {
    'troubles': ['困りごとの逆引き', 'こまりごとの ぎゃくびき', 'Where to get help, by situation'],
    'life-support': ['暮らしの相談', 'くらしの そうだん', 'Everyday life support'],
    'welfare-guide': ['福祉・暮らしの相談先をさがす', 'ふくし・くらしの そうだんさきを さがす', 'Finding welfare support in Japan'],
    'welfare-pref': ['都道府県ごとの相談先', 'とどうふけん ごとの そうだんさき', 'Help by prefecture'],
    'country-help': ['国ごとの緊急の番号', 'くにごとの きんきゅうの ばんごう', 'Emergency numbers by country'],
    'japan-guide': ['日本に来た人・暮らし始めた人へ', 'にほんに きた ひと・くらしはじめた ひとへ', 'Visiting or new to Japan'],
    'emergency-care': ['急な病気・けがのとき', 'きゅうな びょうき・けがの とき', 'Sudden illness or injury'],
    'kokoro-care': ['こころの応急手当', 'こころの おうきゅう てあて', 'Emotional first aid'],
    'disability-services': ['障がいのある人の福祉サービス', 'しょうがいの ある ひとの ふくし サービス', 'Disability services'],
    'family-support': ['ひとり親家庭の支援', 'ひとりおや かていの しえん', 'Single-parent families'],
    'own-pace': ['社会との距離を取りながら生きる', 'しゃかいとの きょりを とりながら いきる', 'Living at your own pace'],
    'caregivers': ['支える人を支える', 'ささえる ひとを ささえる', 'Supporting the caregivers'],
    'after-loss': ['大切なものを失ったあと', 'たいせつな ものを うしなった あと', 'Living after loss'],
    'bousai-pocket': ['防災・携帯版（すぐ見る）', 'ぼうさい・けいたいばん', 'Disaster pocket guide'],
    'safety': ['安全に暮らす（防災・防犯）', 'あんぜんに くらす', 'Staying safe'],
    'offline-survival': ['電気もネットもない日の知識', 'でんきも ネットも ない ひの ちしき', 'A day without power or internet'],
    'crime-prevention': ['防犯対策', 'ぼうはん たいさく', 'Crime prevention'],
    'data-leak': ['情報漏えいのとき', 'じょうほう ろうえいの とき', 'If your data was leaked'],
    'security-basics': ['個人でできるセキュリティ対策', 'こじんで できる セキュリティ たいさく', 'Security steps you can take'],
    'disaster-diversity': ['災害と多様な人々', 'さいがいと たような ひとびと', 'Disaster preparedness for everyone'],
    'manipulation': ['人を操る仕組みを知る', 'ひとを あやつる しくみを しる', 'Understanding manipulation'],
    'info-check': ['情報の真偽を見分ける', 'じょうほうの しんぎを みわける', 'Telling true from false'],
    'life-restart': ['人生の再建ノート', 'じんせいの さいけん ノート', 'Life Restart Notes'],
    'hidden-support': ['知らないと受けられない支援', 'しらないと うけられない しえん', 'Support you may not know about'],
    'learning': ['学び直し・仕事の準備', 'まなびなおし・しごとの じゅんび', 'Learning, and getting ready for work'],
    'food-safety': ['食の安全（日常編）', 'しょくの あんぜん', 'Food safety at home'],
    'restart-notes': ['文明リスタート・ノート', 'ぶんめい リスタート・ノート', 'Restart Notebook'],
    'behind-civilization': ['文明の裏側', 'ぶんめいの うらがわ', 'Behind civilization'],
    'knowledge-archive': ['人類の知識保管庫', 'じんるいの ちしき ほかんこ', 'Human Knowledge Archive'],
    'if-world-stopped': ['もしも世界が止まったら', 'もしも せかいが とまったら', 'If the world stopped'],
    'why-mistakes': ['人はなぜ間違えるのか', 'ひとは なぜ まちがえるのか', 'Why humans make mistakes'],
    'ai-and-life': ['AIと人間の暮らし', 'AIと にんげんの くらし', 'Humans and AI'],
    'cycles-of-harm': ['加害と被害の連鎖を考える', 'かがいと ひがいの れんさを かんがえる', 'Understanding cycles of harm'],
    'psychology-words': ['心理学のことば', 'しんりがくの ことば', 'Words of psychology'],
    'it-words': ['情報・セキュリティのことば', 'じょうほう・セキュリティの ことば', 'Words of IT and security'],
    'english-words': ['ことばの深呼吸（英単語）', 'ことばの しんこきゅう（えいたんご）', 'Breathing Words (English vocabulary)'],
    'connections': ['テーマで読む', 'テーマで よむ', 'Read by theme'],
    'compare': ['世界をくらべる', 'せかいを くらべる', 'Compare the world'],
    'today': ['今日の世界', 'きょうの せかい', 'Today in the World'],
    'weekly': ['今週のともしび', 'こんしゅうの ともしび', 'This week\'s lights'],
    'archive': ['過去の記録の一覧', 'かこの きろくの いちらん', 'Archive of past items'],
    'invisible-inequalities': ['世界の見えない格差', 'せかいの みえない かくさ', 'The invisible inequalities'],
    'human-rights-history': ['人権の歴史', 'じんけんの れきし', 'History of human rights'],
    'unfinished-problems': ['人類が残した課題', 'じんるいが のこした かだい', 'Unfinished problems of humanity'],
    'everyday-life-world': ['世界の普通の暮らし', 'せかいの ふつうの くらし', 'Everyday life around the world'],
    'midnight-harbor': ['夜の港', 'よるの みなと', 'Midnight Harbor'],
    'world-heritage': ['世界遺産を旅する', 'せかい いさんを たびする', 'Journey through World Heritage'],
    'earth-history': ['地球46億年の記録', 'ちきゅう 46おくねんの きろく', 'Memory of the Earth'],
    'updates': ['このサイトの更新', 'この サイトの こうしん', 'Site updates'],
    'site-security': ['このサイトの安全対策', 'この サイトの あんぜん たいさく', 'How this site stays safe'],
    'sources': ['出典と利用条件', 'しゅってんと りよう じょうけん', 'Sources and terms'],
    'notes': ['使うときの注意事項', 'つかう ときの ちゅうい', 'Notes on use'],
    'seasons': ['季節の絵を全部見る', 'きせつの えを ぜんぶ みる', 'All the seasonal pictures'],
    'not-listed': ['探したが載せていないもの', 'さがしたが のせて いない もの', 'Pages we have not listed'],
    'toolkit': ['ともしび道具箱', 'ともしび どうぐばこ', 'Tomoshibi Toolkit'],
    'world3d': ['3Dで見る世界（統計）', '3Dで みる せかい（とうけい）', 'The world in 3D (statistics)'],
    'museum': ['吉岡美術館', 'よしおか びじゅつかん', 'Yoshioka Museum'],
    'space': ['宇宙へ', 'うちゅうへ', 'To space'],
  };
  // それぞれのページに関係するページ（表にないページは other。都道府県ごとのページは welfare-pref）
  const RELATED = {
    'after-loss': 'kokoro-care midnight-harbor life-restart hidden-support own-pace troubles',
    'ai-and-life': 'info-check it-words security-basics why-mistakes learning',
    'archive': 'weekly today updates connections',
    'behind-civilization': 'restart-notes if-world-stopped offline-survival knowledge-archive earth-history',
    'bousai-pocket': 'emergency-care safety offline-survival welfare-pref disaster-diversity toolkit today',
    'caregivers': 'disability-services hidden-support family-support welfare-guide kokoro-care emergency-care',
    'compare': 'world3d connections everyday-life-world invisible-inequalities unfinished-problems world-heritage',
    'world3d': 'compare connections everyday-life-world invisible-inequalities world-heritage',
    'connections': 'compare weekly invisible-inequalities unfinished-problems human-rights-history learning',
    'country-help': 'japan-guide emergency-care safety troubles bousai-pocket kokoro-care',
    'crime-prevention': 'safety data-leak security-basics manipulation info-check troubles',
    'cycles-of-harm': 'kokoro-care troubles manipulation human-rights-history psychology-words life-support',
    'data-leak': 'security-basics crime-prevention it-words info-check troubles',
    'disability-services': 'welfare-guide welfare-pref family-support caregivers hidden-support emergency-care own-pace',
    'disaster-diversity': 'bousai-pocket offline-survival safety disability-services japan-guide toolkit',
    'earth-history': 'world-heritage behind-civilization knowledge-archive space unfinished-problems',
    'emergency-care': 'bousai-pocket kokoro-care food-safety country-help japan-guide disability-services welfare-pref',
    'english-words': 'learning it-words psychology-words knowledge-archive toolkit',
    'everyday-life-world': 'compare world-heritage invisible-inequalities country-help human-rights-history',
    'family-support': 'welfare-guide welfare-pref hidden-support disability-services life-support troubles',
    'food-safety': 'emergency-care offline-survival bousai-pocket restart-notes toolkit',
    'hidden-support': 'welfare-guide life-restart family-support disability-services troubles welfare-pref',
    'human-rights-history': 'invisible-inequalities cycles-of-harm disability-services unfinished-problems troubles',
    'if-world-stopped': 'behind-civilization offline-survival restart-notes bousai-pocket toolkit',
    'info-check': 'manipulation why-mistakes ai-and-life crime-prevention security-basics it-words',
    'invisible-inequalities': 'compare unfinished-problems human-rights-history everyday-life-world connections',
    'it-words': 'security-basics learning english-words psychology-words ai-and-life',
    'japan-guide': 'country-help emergency-care bousai-pocket troubles welfare-guide today',
    'knowledge-archive': 'learning restart-notes info-check world-heritage english-words',
    'kokoro-care': 'midnight-harbor own-pace life-support after-loss welfare-guide emergency-care museum',
    'learning': 'toolkit english-words it-words psychology-words knowledge-archive own-pace',
    'life-restart': 'hidden-support troubles life-support kokoro-care welfare-guide toolkit',
    'life-support': 'troubles welfare-guide welfare-pref hidden-support family-support disability-services emergency-care kokoro-care',
    'manipulation': 'crime-prevention info-check why-mistakes psychology-words troubles cycles-of-harm',
    'not-listed': 'updates site-security archive',
    'sources': 'notes updates not-listed site-security',
    'notes': 'sources today toolkit english-words kokoro-care',
    'seasons': 'museum midnight-harbor world-heritage own-pace today',
    'offline-survival': 'bousai-pocket emergency-care safety food-safety if-world-stopped restart-notes toolkit',
    'own-pace': 'midnight-harbor kokoro-care learning disability-services life-restart museum',
    'psychology-words': 'learning kokoro-care why-mistakes manipulation english-words it-words',
    'restart-notes': 'offline-survival if-world-stopped behind-civilization emergency-care knowledge-archive',
    'safety': 'bousai-pocket crime-prevention data-leak security-basics offline-survival disaster-diversity country-help',
    'security-basics': 'data-leak crime-prevention info-check it-words ai-and-life safety',
    'site-security': 'updates not-listed security-basics',
    'start': 'today bousai-pocket emergency-care life-support safety learning midnight-harbor',
    'today': 'weekly bousai-pocket learning midnight-harbor world-heritage space museum',
    'toolkit': 'learning life-restart caregivers offline-survival bousai-pocket security-basics',
    'troubles': 'life-support welfare-guide hidden-support crime-prevention japan-guide family-support country-help',
    'unfinished-problems': 'invisible-inequalities food-safety compare earth-history human-rights-history',
    'updates': 'weekly archive site-security not-listed',
    'weekly': 'today archive connections compare learning',
    'welfare-guide': 'welfare-pref disability-services family-support hidden-support caregivers troubles life-support',
    'welfare-pref': 'welfare-guide disability-services family-support emergency-care bousai-pocket troubles',
    'why-mistakes': 'psychology-words info-check manipulation offline-survival ai-and-life',
    'world-heritage': 'earth-history compare everyday-life-world museum knowledge-archive space',
    'about': 'updates site-security not-listed weekly',
    'museum': 'midnight-harbor space world-heritage today kokoro-care',
    'other': 'today bousai-pocket emergency-care life-support learning midnight-harbor',
  };
  // どのページのメニューにも出す（関係するページの表と重なるときは、こちらだけに出す）
  const URGENT = ['emergency-care', 'bousai-pocket', 'troubles'];
  const PATHS = { museum: 'museum/index', space: './?open=space' };
  function menuItems() {
    const file = location.pathname.split('/').pop().replace(/(\.en)?\.html$/, '').replace(/^welfare-pref-.*/, 'welfare-pref');
    const here = /\/museum\//.test(location.pathname) ? 'museum' : file;
    const rel = (Object.hasOwn(RELATED, here) ? RELATED[here] : RELATED.other).split(' ').filter((k) => !URGENT.includes(k));
    const urgent = URGENT.filter((k) => k !== here);
    return [
      { ja: '地球儀に戻る', kn: 'ちきゅうぎに もどる', en: 'Back to the globe', href: './', main: true },
      { ja: 'いま必要なものから探す（全ページ）', kn: 'いま ひつような ものから さがす（ぜん ページ）', en: 'What do you need now? (all pages)', page: 'start', main: true },
      { group: ['急ぐとき・困ったとき', 'いそぐ とき・こまった とき', 'Urgent help'] },
      ...urgent.map((k) => ({ ja: NAMES[k][0], kn: NAMES[k][1], en: NAMES[k][2], page: k })),
      { group: ['このページに関係するもの', 'この ページに かんけい する もの', 'Related to this page'] },
      ...rel.flatMap((k) => {
        const [ja, kn, en] = NAMES[k];
        const item = PATHS[k] ? { ja, kn, en, href: PATHS[k] } : { ja, kn, en, page: k };
        return k === 'museum' ? [item, { note: ['吉岡美術館には、心が休まる展示のほかに、少し毒のある展示もあります。お気をつけてどうぞ。', 'よしおか びじゅつかんには、こころが やすまる てんじの ほかに、すこし どくの ある てんじも あります。おきを つけて どうぞ。', 'The Yoshioka Museum has calming works, and also some with a little poison in them. Please take care.'] }] : [item];
      }),
      { group: ['サイトについて', 'サイトに ついて', 'About'] },
      { ja: '目的と使い方', kn: 'もくてきと つかいかた', en: 'Purpose & how to use', href: './?open=guide' },
      { ja: 'このサイトについて', kn: 'この サイトに ついて', en: 'About this site', page: 'about' },
      ...['notes', 'sources'].map((k) => ({ ja: NAMES[k][0], kn: NAMES[k][1], en: NAMES[k][2], page: k })),
    ];
  }
  function openMenu(base) {
    const en = isEn();
    return openDialog((d, close, say) => {
      d.parentNode && d.parentNode.classList.add('site-menu');
      d.append(say(make('h2'), 'メニュー', 'メニュー', 'Menu'));
      const nav = make('nav', 'site-menu-list');
      say(nav, 'サイトのメニュー', 'サイトの メニュー', 'Site menu', 'aria-label');
      for (const m of menuItems()) {
        if (m.group) {
          nav.append(say(make('p', 'site-menu-group'), ...m.group));
          continue;
        }
        if (m.note) {
          nav.append(say(make('p', 'site-menu-note'), ...m.note));
          continue;
        }
        // 行き先は、窓の中で選んだ言葉のページにする（日本語・英語を切り替えると、行き先も入れ替わる）
        const to = (e) => {
          if (m.page || m.href.startsWith('museum/')) return new URL((m.page || m.href) + (e ? '.en.html' : '.html'), base).href;
          // 地球儀のページ（トップ）：#return で最初のお知らせを出さない
          const q = new URLSearchParams(m.href.split('?')[1] || '');
          if (e) q.set('lang', 'en');
          const s = q.toString();
          return new URL('./' + (s ? '?' + s : '') + '#return', base).href;
        };
        let url;
        try {
          url = new URL(to(en));
        } catch {
          continue;
        }
        const a = say(make('a', 'site-menu-item' + (m.main ? ' main' : '')), m.ja, m.kn, m.en);
        say(a, to(false), to(false), to(true), 'href');
        if (url.pathname === location.pathname && !url.search) a.setAttribute('aria-current', 'page');
        a.addEventListener('click', () => setTimeout(close, 0)); // 「戻る」で帰ってきたとき、メニューが開いたままにならないように
        nav.append(a);
      }
      d.append(nav);
      // 下に続きがあるあいだだけ、下の端をうすくして、送れることを見せる（端まで送ると消える）
      requestAnimationFrame(() => {
        const box = nav.closest('.dlg-body');
        if (!box) return;
        const more = () => box.classList.toggle('has-more', box.scrollHeight - box.scrollTop - box.clientHeight > 8);
        box.addEventListener('scroll', more, { passive: true });
        new ResizeObserver(more).observe(box);
        more();
      });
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
  // 自動の更新が何日も止まっているとき、ページの上に静かに知らせる（組み立てた時刻は、公開のときに build.mjs が <meta name="built-at"> に入れる。通信はしない）
  const STOP_DAYS = 3;
  function showStopped() {
    const at = Date.parse(document.querySelector('meta[name="built-at"]')?.content || '');
    const main = document.querySelector('main');
    if (!main || !document.querySelector('.doc-top') || !(Date.now() - at > STOP_DAYS * 864e5)) return;
    const date = (o) => new Intl.DateTimeFormat(isEn() ? 'en-US' : 'ja-JP', { timeZone: 'Asia/Tokyo', year: 'numeric', month: 'long', day: 'numeric', ...o }).format(at);
    const box = make('aside', 'stopped-note');
    box.setAttribute('role', 'note');
    if (isEn()) box.append(make('p', '', `Automatic updates to this site have been stopped since ${date()}. Phone lines, opening hours and programs may have changed. Please check the official pages.`));
    else {
      const [y, m, d] = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Tokyo' }).format(at).split('-').map(Number);
      const p = make('p');
      p.append(
        make('span', 'kana-std', `このサイトの自動の更新は、${date()}から止まっています。電話番号・受付時間・制度は、変わっているかもしれません。公式のページで確かめてください。`),
        make('span', 'kana-alt', `この サイトの じどうの こうしんは、${y}ねん ${m}がつ ${d}にちから とまって います。でんわ ばんごう・うけつけの じかん・せいどは、かわって いるかも しれません。こうしきの ページで たしかめて ください。`),
      );
      box.append(p);
    }
    main.prepend(box); // トップは main.js が上の帯で知らせる
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', showStopped);
  else showStopped();
  // 端末の言語に日本語がなく、日本語のページを開いたとき：英語版があることを1行だけ出す（勝手に切り替えない。保存も通信もしない）
  function langHint() {
    const langs = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ''];
    if (isEn() || new URLSearchParams(location.search).get('lang') === 'en' || !langs[0] || langs.some((l) => /^ja\b/i.test(l))) return;
    const top = document.getElementById('lang-hint'); // トップは、最初のお知らせの中に置いてある
    if (top) { top.hidden = false; return; }
    const to = document.querySelector('.doc-top a[hreflang="en"]'), main = document.querySelector('main');
    if (!to || !main) return;
    const p = make('p', 'lang-hint', 'This page is in Japanese. '), a = make('a', '', 'Read it in English');
    a.href = to.getAttribute('href');
    p.lang = 'en';
    p.append(a);
    main.prepend(p);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', langHint);
  else langHint();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addMenuButton);
  else addMenuButton();

  window.TomoshibiDialog = Object.freeze({ confirmLink, confirmSpace, askStudyMusic });
})();
