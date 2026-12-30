// 吉岡美術館の展示に共通の操作まわり。
// ・スマホ・タブレット（幅 1024px 以下、または指で触る端末）では、下の操作ボタンを「メニュー」（三本線のボタン）にしまう。
// ・パソコンでは、しばらくマウスを動かさないと、操作ボタンと説明の文字が薄く消えて、景色を隠さない。動かすと戻る。
// ・各ページの「やってみてね」ボタンで、その展示の仕掛けの説明（#how）を開く。説明のどこに触れても、外側に触れても閉じる。右上の×でも閉じる。
// ・毒の棟の入口の注意（#gate）は、どこに触れても入れる（リンクとボタンはそのまま）。「音ありで入る」「音なしで入る」を選べる。
//   独自の音の選び方を持つMV（#goSnd / #playSound があるページ）では、触れると「音なし」で入る。
// ・注意のない展示では、入ったときに「音を出して見ますか？」と小さくたずねる（外側に触れる・Esc は「音なし」）。
// ・その画面で、画質（軽い・ふつう・きれい）も選べる（museum-quality.js）。
// ・仕掛けごとの説明の吹き出し（#notice）は画面に出さない（読み上げ用には残す。見た目は museum-ui.css）。
// 音は、見る人がボタンを押したときだけ鳴る。何も送らず、何も保存しない。外部の読み込みはない。innerHTML は使わない。
(function () {
  'use strict';
  const D = document, B = D.body;
  // ほかのサイトの枠の中に埋め込まれたときは、中身を隠す
  try { if (window.top !== window.self) D.documentElement.classList.add('framed'); } catch (e) { D.documentElement.classList.add('framed'); }
  // 絵（WebGL）を出せない端末では、「文字で見る」の先頭に理由を書く
  const textBox = D.getElementById('text');
  const tellNoGl = () => {
    if (!B.classList.contains('no-gl') || !textBox || D.querySelector('.mu-nogl')) return;
    const p = D.createElement('p');
    p.className = 'mu-nogl';
    p.textContent = D.documentElement.lang === 'en' ? 'The moving picture (WebGL) cannot be shown, or it stopped. You can read the scene in the text below. Reload the page to try again.' : '動く絵（WebGL）を表示できない、または途中で止まりました。下の文章で、景色を読めます。再読み込みで、もう一度試せます。';
    const h = textBox.querySelector('h2');
    if (h) h.after(p); else textBox.prepend(p);
  };
  tellNoGl();
  new MutationObserver(tellNoGl).observe(B, { attributes: true, attributeFilter: ['class'] });
  if (!B) return;
  const EN = (D.documentElement.lang || '').toLowerCase().startsWith('en');
  const $ = (id) => D.getElementById(id);
  const ctrl = $('ctrl');
  // 音のボタン（#bgmBtn）は、音楽の部品があとから作ることもあるので、押すときに毎回探す
  const bgmBtn = () => $('bgmBtn');
  const bgmIsOn = (b) => !!b && b.getAttribute('aria-pressed') === 'true';
  const soundOn = () => { const b = bgmBtn(); if (b && !b.disabled && !bgmIsOn(b)) b.click(); };
  const hasOwnSoundGate = !!($('goSnd') || $('playSound'));

  // ---- 注意ゲート（毒の棟） ----
  const gate = $('gate');
  const gateEnter = $('gateEnter');
  const gateVisible = () => !!gate && !gate.hidden && (B.classList.contains('gated') || getComputedStyle(gate).display !== 'none');
  let gateUsed = gateVisible();
  let gateSnd = null;
  if (gate) {
    const enterLabel = gateEnter ? gateEnter.textContent : '';
    if (!hasOwnSoundGate) {
      gate.classList.add('mu-gate'); // 背景を少し薄く（museum-ui.css）
      if (gateEnter) {
        gateSnd = D.createElement('button');
        gateSnd.type = 'button'; gateSnd.id = 'gateSound'; gateSnd.className = 'gate-snd';
        gateSnd.textContent = EN ? 'Enter with sound' : '音ありで入る';
        gateEnter.textContent = EN ? 'Enter without sound' : '音なしで入る';
        gateEnter.parentNode.insertBefore(gateSnd, gateEnter);
        gateSnd.addEventListener('click', (e) => {
          e.stopPropagation();
          gateUsed = true;
          soundOn(); // 見る人が押した、この一回の操作の中でだけ音を始める
          gateEnter.click();
        });
        // この展示に音楽の部品がないときは、選ぶボタンを出さない
        const check = () => { if (!bgmBtn() && gateSnd && gateSnd.parentNode) { gateSnd.remove(); gateSnd = null; gateEnter.textContent = enterLabel; } };
        if (D.readyState === 'complete') setTimeout(check, 0); else window.addEventListener('load', check);
      }
    }
    // 入るか迷ったときのために、相談先への小さなリンクを、選ぶボタンの下に置く
    const box = gate.querySelector('.gate-box');
    if (box && !box.querySelector('.gate-help')) {
      const p = D.createElement('p'), a = D.createElement('a');
      p.className = 'gate-help'; a.href = EN ? '../../safety.en.html' : '../../safety.html';
      a.textContent = EN ? 'If things feel hard: places to talk (Tomoshibi Atlas)' : 'つらいときに話せる窓口（ともしびアトラス）';
      p.append(a); box.append(p);
    }
    // ゲートのどこに触れても入れる（音なしで）。中のリンク・ボタンはそのまま動く
    const quietEnter = () => gateEnter || $('goMute') || $('playSilent');
    gate.addEventListener('click', (e) => {
      if (gate.hidden) return;
      const t = e.target;
      if (t && t.closest && t.closest('a, button, input, select, textarea, label, summary')) return;
      const q = quietEnter();
      if (!q) return;
      e.preventDefault(); e.stopPropagation(); // 入った瞬間に、同じ一回の操作で後ろの絵が反応しないように
      gateUsed = true;
      q.click();
    });
    if (gateEnter) gateEnter.addEventListener('click', () => { gateUsed = true; });
  }

  // ---- 注意のない展示：入ったときに、音を出すかを小さくたずねる ----
  let askOpen = false;
  function askSound() {
    if (hasOwnSoundGate || askOpen || $('soundAsk')) return;
    if (B.classList.contains('no-gl')) return; // 絵を出せない端末では、文章に窓が重なるので、たずねない（音は、メニューの「音」から出せる）
    if (gateUsed || gateVisible() || B.classList.contains('gated')) return;
    const b = bgmBtn();
    if (!b || b.disabled || bgmIsOn(b)) return;
    askOpen = true;
    const prev = D.activeElement;
    const wrap = D.createElement('div');
    wrap.id = 'soundAsk'; wrap.className = 'mu-ask';
    const card = D.createElement('div');
    card.className = 'mu-ask-card';
    card.setAttribute('role', 'dialog'); card.setAttribute('aria-modal', 'true'); card.setAttribute('aria-labelledby', 'soundAskH');
    const h = D.createElement('p');
    h.id = 'soundAskH'; h.className = 'mu-ask-q';
    h.textContent = EN ? 'Watch with sound?' : '音を出して見ますか？';
    const row = D.createElement('div');
    row.className = 'mu-ask-btns';
    const yes = D.createElement('button');
    yes.type = 'button'; yes.className = 'mu-ask-yes'; yes.textContent = EN ? 'With sound' : '音ありで見る';
    const no = D.createElement('button');
    no.type = 'button'; no.className = 'mu-ask-no'; no.textContent = EN ? 'Without sound' : '音なしで見る';
    row.appendChild(yes); row.appendChild(no);
    if (window.MuQ) card.appendChild(window.MuQ.picker()); // 画質（軽い・ふつう・きれい）
    card.appendChild(h);
    if (B.dataset.note) { const n = D.createElement('p'); n.className = 'mu-ask-n'; n.textContent = B.dataset.note; card.appendChild(n); } // その部屋だけの、短い注意
    card.appendChild(row); wrap.appendChild(card);
    B.appendChild(wrap);
    B.classList.add('ask-open');
    const done = (withSound) => {
      if (!askOpen) return;
      askOpen = false;
      D.removeEventListener('keydown', onKey, true);
      wrap.remove();
      B.classList.remove('ask-open');
      if (withSound) soundOn();
      if (prev && prev !== B && prev.focus && D.contains(prev)) { try { prev.focus(); } catch (e) { } }
    };
    const onKey = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); done(false); return; }
      if (e.key === 'Tab') { // この小さな画面のボタンの中だけを行き来する
        e.preventDefault();
        const all = [...card.querySelectorAll('button')], i = all.indexOf(D.activeElement);
        all[(i + (e.shiftKey ? all.length - 1 : 1)) % all.length].focus();
      }
    };
    yes.addEventListener('click', (e) => { e.stopPropagation(); done(true); });
    no.addEventListener('click', (e) => { e.stopPropagation(); done(false); });
    // 外側に触れたら「音なし」。その一回の操作は後ろの絵に渡さない
    wrap.addEventListener('pointerdown', (e) => e.stopPropagation());
    wrap.addEventListener('click', (e) => { if (!card.contains(e.target)) { e.stopPropagation(); done(false); } });
    D.addEventListener('keydown', onKey, true);
    yes.focus();
  }
  if (!hasOwnSoundGate) {
    const later = () => setTimeout(askSound, 120);
    if (D.readyState === 'complete') later(); else window.addEventListener('load', later);
  }

  if (!ctrl) return;
  B.classList.add('mui');

  // ---- 「やってみてね」 ----
  const how = $('how');
  if (how) {
    how.hidden = true;
    const hb = D.createElement('button');
    hb.type = 'button'; hb.id = 'howBtn';
    hb.textContent = EN ? 'Try this' : 'やってみてね';
    hb.setAttribute('aria-expanded', 'false'); hb.setAttribute('aria-controls', 'how');
    ctrl.insertBefore(hb, ctrl.firstChild);
    const close = D.createElement('button');
    close.type = 'button'; close.className = 'how-close';
    close.setAttribute('aria-label', EN ? 'Close' : '閉じる');
    const x = D.createElement('span'); x.setAttribute('aria-hidden', 'true'); x.textContent = '×';
    close.appendChild(x);
    how.insertBefore(close, how.firstChild);
    how.classList.add('how-tap');
    const setHow = (on) => { how.hidden = !on; hb.setAttribute('aria-expanded', on ? 'true' : 'false'); B.classList.toggle('how-open', on); if (on) { setMenu(false, true); close.focus(); } };
    // 閉じたあと：ボタンがメニューの中に隠れているときは、メニューのボタンへ戻す
    const back = () => { const m = $('menuBtn') || D.querySelector('.mu-menu-btn'), to = hb.getClientRects().length ? hb : m; try { if (to) to.focus({ preventScroll: true }); } catch (er) { } };
    hb.addEventListener('click', () => setHow(how.hidden));
    close.addEventListener('click', (e) => { e.stopPropagation(); setHow(false); back(); });
    // 説明のどこに触れても閉じる（中のリンクはそのまま開く）
    how.addEventListener('click', (e) => {
      if (how.hidden) return;
      const t = e.target;
      setHow(false);
      if (!(t && t.closest && t.closest('a'))) { back(); }
    });
    // 外側に触れても閉じる
    D.addEventListener('pointerdown', (e) => {
      if (how.hidden) return;
      if (how.contains(e.target) || hb.contains(e.target)) return;
      setHow(false);
    }, true);
    D.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !how.hidden) { setHow(false); back(); } });
    // 文字で見るを開いたら、仕掛けの説明は閉じる（重ならないように）
    const tb = $('textBtn'); if (tb) tb.addEventListener('click', () => setHow(false));
  }

  // ---- 「文字で見る」の閉じ方：右上の×・外側に触れる・Esc（どの部屋でも同じ。開け閉めの本体は、各部屋の「文字で見る」ボタン） ----
  const textOpen = $('textBtn');
  if (textBox && textOpen) {
    const x = D.createElement('button'), s = D.createElement('span');
    x.type = 'button'; x.className = 'text-close';
    x.setAttribute('aria-label', EN ? 'Close' : '閉じる');
    s.setAttribute('aria-hidden', 'true'); s.textContent = '×'; x.append(s);
    textBox.prepend(x);
    const isOpen = () => textOpen.getAttribute('aria-expanded') === 'true';
    const shut = (focus) => {
      if (!isOpen()) return;
      textOpen.click();
      if (focus) { const to = textOpen.getClientRects().length ? textOpen : $('menuBtn'); if (to) to.focus({ preventScroll: true }); }
    };
    x.addEventListener('click', (e) => { e.stopPropagation(); shut(true); });
    D.addEventListener('keydown', (e) => { if (e.key === 'Escape') shut(true); });
    D.addEventListener('pointerdown', (e) => { const t = e.target; if (t && t.tagName === 'CANVAS') shut(false); }, true);
    textOpen.addEventListener('click', () => { textBox.scrollTop = 0; });
  }

  // ---- メニュー（スマホ・タブレット） ----
  const mb = D.createElement('button');
  mb.type = 'button'; mb.id = 'menuBtn'; mb.className = 'ui';
  mb.setAttribute('aria-controls', 'ctrl'); mb.setAttribute('aria-expanded', 'false');
  mb.setAttribute('aria-label', EN ? 'Menu' : 'メニュー');
  for (let i = 0; i < 3; i++) { const s = D.createElement('span'); s.setAttribute('aria-hidden', 'true'); mb.appendChild(s); }
  ctrl.parentNode.insertBefore(mb, ctrl);
  const mq = window.matchMedia('(max-width: 1024px), (pointer: coarse)');
  function setMenu(on, keepFocus) {
    B.classList.toggle('menu-open', !!on);
    mb.setAttribute('aria-expanded', on ? 'true' : 'false');
    if (on && !keepFocus) { const f = ctrl.querySelector('button, select'); if (f) f.focus(); }
  }
  function applyMode() { B.classList.toggle('compact', mq.matches); if (!mq.matches) setMenu(false, true); }
  applyMode();
  if (mq.addEventListener) mq.addEventListener('change', applyMode); else if (mq.addListener) mq.addListener(applyMode);
  mb.addEventListener('click', (e) => { e.stopPropagation(); setMenu(!B.classList.contains('menu-open')); });
  // メニューの中のボタンを押したら閉じる（品質の選択と、開け閉めするボタンは開いたまま）
  ctrl.addEventListener('click', (e) => {
    const t = e.target;
    if (!B.classList.contains('compact') || !t || t.tagName !== 'BUTTON') return;
    if (t.id === 'speed' || t.id === 'bolt' || t.id === 'bright') return;
    setTimeout(() => setMenu(false, true), 120);
  });
  D.addEventListener('keydown', (e) => { if (e.key === 'Escape' && B.classList.contains('menu-open')) { setMenu(false, true); mb.focus(); } });
  D.addEventListener('pointerdown', (e) => {
    if (!B.classList.contains('menu-open')) return;
    if (ctrl.contains(e.target) || mb.contains(e.target)) return;
    setMenu(false, true);
  }, true);

  // ---- パソコン：しばらく動かないと操作を薄く消す ----
  let idleT = 0;
  const wake = () => {
    B.classList.remove('ui-idle');
    clearTimeout(idleT);
    idleT = setTimeout(() => {
      if (B.classList.contains('compact')) return;
      const a = D.activeElement;
      if (a && a !== B && ctrl.contains(a)) return; // キーボードで操作中は消さない
      if (how && !how.hidden) return;
      const tx = $('text'); if (tx && (tx.classList.contains('on') || tx.classList.contains('show'))) return;
      B.classList.add('ui-idle');
    }, 9000);
  };
  ['pointermove', 'pointerdown', 'keydown', 'focusin', 'wheel'].forEach((t) => D.addEventListener(t, wake, { passive: true }));
  wake();
  // はじめの説明（右上・左下の小さな文字）は、ゆっくり読んでから薄くする
  setTimeout(() => B.classList.add('hint-done'), 24000);
  // 題名をなるべく1行に収め、下の「← 吉岡美術館」などのリンクと重ならないようにする（2026-12-17 運用者の依頼）
  // 題名の右にある画面の部品（音や天気のボタンなど）にかからない幅に、文字の大きさだけを小さくして合わせる。
  // 小さくしすぎると読めないので 13px より小さくはしない（そのときは折り返し、下のリンクを題名の下へずらす）
  const title = D.querySelector('.st-title, .ui.title'), th = title && title.querySelector('h1'), nav = D.querySelector('.st-nav, .br-nav');
  function fitTitle() {
    if (!th) return;
    th.style.fontSize = ''; th.style.whiteSpace = 'nowrap'; title.style.maxWidth = 'none';
    const tr = title.getBoundingClientRect();
    let right = window.innerWidth - 14;
    for (const el of D.querySelectorAll('body > :not(main), body > main > *')) {
      if (el === title || el === nav || el.contains(title) || el.tagName === 'CANVAS' || el.tagName === 'SCRIPT') continue;
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden' || !/fixed|absolute/.test(cs.position)) continue;
      const r = el.getBoundingClientRect();
      if (r.width && r.height && r.top < tr.bottom + 8 && r.bottom > tr.top && r.left > tr.left + 40 && r.width < window.innerWidth * 0.8) right = Math.min(right, r.left - 12);
    }
    const avail = right - tr.left;
    const w = th.scrollWidth, fs = parseFloat(getComputedStyle(th).fontSize) || 19;
    if (w > avail && avail > 0) {
      const nf = Math.max(13, Math.floor(fs * avail / w * 10) / 10);
      th.style.fontSize = nf + 'px';
      if (th.scrollWidth > avail) th.style.whiteSpace = 'normal';
    }
    title.style.maxWidth = Math.max(120, avail) + 'px';
    if (nav) {
      nav.style.top = Math.ceil(title.getBoundingClientRect().bottom + 8) + 'px'; // どの部屋でも、題名のすぐ下に同じ間をあけて置く
      B.style.setProperty('--nav-b', Math.ceil(nav.getBoundingClientRect().bottom) + 'px'); // 左上のボタンの下に置くもの（窓辺の時刻など）の目安
    }
  }
  fitTitle();
  window.addEventListener('resize', fitTitle);
  if (D.fonts && D.fonts.ready) D.fonts.ready.then(fitTitle);
  setTimeout(fitTitle, 400);
  { const gt = D.getElementById('gate'); if (gt && window.MutationObserver) new MutationObserver(() => requestAnimationFrame(fitTitle)).observe(gt, { attributes: true, attributeFilter: ['hidden'] }); } // 確認の画面が閉じると、左上のボタンの位置が変わるので、測り直す

  // 左下のボタン（.mu-corner）がある部屋：パソコンでは、下の操作の帯が1段でも2段でも、そのすぐ上に置く
  if (D.querySelector('.mu-corner') && window.ResizeObserver) new ResizeObserver(() => { if (!B.classList.contains('compact')) B.style.setProperty('--ctrl-h', `${ctrl.offsetHeight}px`); }).observe(ctrl);
})();
