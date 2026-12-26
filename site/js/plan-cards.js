// ともしび道具箱：予定・手順・気持ちを伝えるカード（大きさ・色・枚数を選んで印刷、またはファイルに保存して手元で直す）
// 安全のため：外部への通信も、ブラウザへの保存もしない。選んだ画像は、この端末の中で小さくして絵に描くだけ。
// 画面は createElement と textContent だけで作る。保存するファイルにはプログラムを入れない（文字は必ず記号を置きかえてから入れる）
(function () {
  'use strict';
  const D = document, root = D.getElementById('pc-app'), T = window.TK; if (!root || !T) return;
  const { EN, el, two, btn, clamp, hex } = T;
  const TYPES = {
    day: { n: 6, max: 40, list: true, time: true, check: true, ja: ['きょうの予定', 'きょうの よてい'], en: 'Today’s plan', ex: [['9:00', 'あさの あいさつ', 'Say good morning'], ['9:15', 'きがえる', 'Change clothes'], ['9:30', 'さぎょうを する', 'Work time'], ['10:30', 'きゅうけい', 'Take a break'], ['12:00', 'おひるごはん', 'Lunch'], ['15:00', 'かえりの したく', 'Get ready to go home']] },
    next: { n: 2, max: 6, big: true, cap: true, ja: ['いま・つぎ', 'いま・つぎ'], en: 'Now and next', caps: [['いま', 'Now'], ['つぎ', 'Next'], ['そのあと', 'After that']], ex: [['', 'てを あらう', 'Wash your hands'], ['', 'おやつを たべる', 'Have a snack'], ['', 'すきな ことを する', 'Do something you like']] },
    step: { n: 5, max: 40, list: true, num: true, check: true, ja: ['手順', 'てじゅん'], en: 'Step by step', ex: [['', 'みずを だす', 'Turn on the water'], ['', 'せっけんを つける', 'Use soap'], ['', 'てを こする', 'Rub your hands'], ['', 'あわを ながす', 'Rinse'], ['', 'タオルで ふく', 'Dry with a towel']] },
    pick: { n: 4, max: 40, big: true, check: true, ja: ['えらぶ', 'えらぶ'], en: 'Choose', ex: [['', 'さんぽに いく', 'Go for a walk'], ['', 'おんがくを きく', 'Listen to music'], ['', 'えを かく', 'Draw'], ['', 'やすむ', 'Rest'], ['', 'てつだいを する', 'Help out'], ['', 'ほかの こと', 'Something else']] },
    tell: { n: 8, max: 40, ja: ['伝える', 'つたえる'], en: 'Tell someone', pre: true, ex: [['', 'てつだって ください', 'Please help me'], ['', 'やすみたい', 'I want to rest'], ['', 'トイレに いきたい', 'I need the toilet'], ['', 'もういちど おしえて', 'Please tell me again'], ['', 'ゆっくり おねがいします', 'Slowly, please'], ['', 'うるさくて つらい', 'It is too loud for me'], ['', 'ひとりに なりたい', 'I want to be alone'], ['', 'だいじょうぶ です', 'I am OK'], ['', 'いやです', 'I do not want to'], ['', 'おわりました', 'I have finished'], ['', 'のどが かわいた', 'I am thirsty'], ['', 'ありがとう', 'Thank you']] },
    feel: { n: 6, max: 24, face: true, ja: ['気持ち・体の調子', 'きもち・からだの ちょうし'], en: 'How I feel', pre: true, ex: [['', 'うれしい', 'Happy'], ['', 'ふつう', 'OK'], ['', 'つかれた', 'Tired'], ['', 'かなしい', 'Sad'], ['', 'いらいらする', 'Irritated'], ['', 'いたい', 'It hurts']] },
    item: { n: 8, max: 40, check: true, ja: ['持ち物・準備', 'もちもの・じゅんび'], en: 'Things to bring', ex: [['', 'さいふ', 'Wallet'], ['', 'かぎ', 'Keys'], ['', 'スマホ', 'Phone'], ['', 'くすり', 'Medicine'], ['', 'のみもの', 'Drink'], ['', 'ハンカチ', 'Handkerchief'], ['', 'ほけんの カード', 'Health insurance card'], ['', 'メモと ペン', 'Notes and pen']] },
    label: { n: 8, max: 40, nopic: true, ja: ['名札・ラベル', 'なふだ・ラベル'], en: 'Labels', ex: [['', 'タオル', 'Towels'], ['', 'ぶんぼうぐ', 'Stationery'], ['', 'くすり', 'Medicine'], ['', 'しょるい', 'Papers'], ['', 'おもちゃ', 'Toys'], ['', 'くつした', 'Socks'], ['', 'そうじ どうぐ', 'Cleaning things'], ['', 'でんち', 'Batteries']] },
    duty: { n: 5, max: 40, list: true, time: true, tl: ['だれが', 'Who'], check: true, ja: ['当番・役割', 'とうばん・やくわり'], en: 'Who does what', ex: [['', 'ごみを だす', 'Take out the rubbish'], ['', 'しょっきを あらう', 'Wash the dishes'], ['', 'せんたく', 'Laundry'], ['', 'かいもの', 'Shopping'], ['', 'そうじ', 'Cleaning']] },
    stamp: { n: 10, max: 40, num: true, nopic: true, ja: ['できたねシート', 'できたね シート'], en: 'Well-done sheet', ex: [] },
  };
  const PX = 300, PAPER = { a4: [210, 297], a5: [148, 210], b5: [182, 257], card: [100, 148] }, M = 10;
  let type = 'day', items = [], sel = 0, scope = 'all', base, sheetSet;
  const head = { title: '', name: '', date: '' };
  const NEWSHEET = () => ({ paper: 'a4', land: false, gap: 3, cols: 0, head: true, cut: false });
  // 見た目：w・h は mm（0は自動）、fs は文字の大きさ、pic は絵の場所、ps は絵の大きさ（mm。0は自動）
  const NEWLOOK = () => { const t = TYPES[type]; return { w: 0, h: 0, bg: '#ffffff', fg: '#222222', ln: '#555555', lw: 2, ls: 'solid', rad: 12, fs: t.big ? 20 : 17, ff: 'maru', b: false, al: t.list ? 'left' : 'center', pic: t.nopic ? 'none' : t.list ? 'left' : 'top', ps: 0, chk: !!t.check, copies: 1 }; };
  const look = (it) => ({ ...base, ...it.s });
  const FONT = { maru: '"BIZ UDPGothic","Hiragino Maru Gothic ProN","Yu Gothic UI",Meiryo,sans-serif', gothic: '"BIZ UDPGothic","Hiragino Sans","Yu Gothic",Meiryo,sans-serif', kyoka: '"UD Digi Kyokasho N-R","UD デジタル 教科書体 NK-R","YuKyokasho",Klee,"BIZ UDPGothic",sans-serif', mincho: '"BIZ UDPMincho","Hiragino Mincho ProN","Yu Mincho",serif' };
  // 気持ちの顔：まるい顔に、眉・目・口だけの、かんたんな絵（自作）
  function face(cv, i) {
    cv.width = cv.height = PX; const c = cv.getContext('2d'), m = PX / 2;
    c.fillStyle = '#fff'; c.fillRect(0, 0, PX, PX); c.fillStyle = ['#ffe7a3', '#f4efdc', '#dfe6ee', '#cfe0f5', '#f8d2c4', '#e6dcf2'][i % 6]; c.strokeStyle = '#33302a'; c.lineWidth = 7; c.lineCap = 'round';
    c.beginPath(); c.arc(m, m, 118, 0, 7); c.fill(); c.stroke();
    const ln = (...p) => { c.beginPath(); c.moveTo(p[0], p[1]); if (p.length > 4) c.quadraticCurveTo(p[2], p[3], p[4], p[5]); else c.lineTo(p[2], p[3]); c.stroke(); };
    const eye = (x, y) => { c.fillStyle = '#33302a'; c.beginPath(); c.ellipse(x, y, 9, 12, 0, 0, 7); c.fill(); };
    if (i === 0) { ln(90, 138, 108, 112, 126, 138); ln(174, 138, 192, 112, 210, 138); ln(98, 178, 150, 236, 202, 178); }
    else if (i === 1) { eye(108, 130); eye(192, 130); ln(112, 196, 188, 196); }
    else if (i === 2) { ln(90, 132, 108, 144, 126, 132); ln(174, 132, 192, 144, 210, 132); ln(120, 202, 150, 190, 180, 202); }
    else if (i === 3) { ln(88, 110, 124, 98); ln(212, 110, 176, 98); eye(108, 136); eye(192, 136); ln(106, 212, 150, 166, 194, 212); c.fillStyle = '#6fa3d8'; c.beginPath(); c.ellipse(88, 170, 8, 13, 0, 0, 7); c.fill(); }
    else if (i === 4) { ln(86, 98, 126, 116); ln(214, 98, 174, 116); eye(108, 138); eye(192, 138); ln(104, 200, 126, 188, 150, 200); ln(150, 200, 174, 212, 196, 200); }
    else { ln(90, 122, 120, 138); ln(90, 154, 120, 138); ln(210, 122, 180, 138); ln(210, 154, 180, 138); ln(108, 206, 150, 176, 192, 206); }
  }
  function blank(cv) { cv.width = cv.height = PX; const c = cv.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, PX, PX); }
  function put(cv, src, w, h) { const k = Math.min(PX / w, PX / h); blank(cv); cv.getContext('2d').drawImage(src, (PX - w * k) / 2, (PX - h * k) / 2, w * k, h * k); }
  async function load(file, it, frame) {
    if (!file || !/^image\//.test(file.type) || file.size > 25e6) return;
    try { const b = await createImageBitmap(file); put(it.cv, b, b.width, b.height); if (b.close) b.close(); it.has = true; frame.classList.add('has'); }
    catch { msg(EN ? 'This picture could not be opened. Please try a PNG or JPEG file.' : 'この画像は開けませんでした。PNGかJPEGの画像でためしてください。'); }
  }
  const say = el('p', 'item-meta pc-say'); say.setAttribute('role', 'status');
  const msg = (t) => { say.textContent = t; };
  const field = (cls, val, label, on, ph) => { const f = el('input', cls); f.type = 'text'; f.value = val; f.maxLength = 80; f.autocomplete = 'off'; f.spellcheck = false; f.setAttribute('aria-label', label); if (ph) f.placeholder = ph; f.addEventListener('input', () => on(f.value)); return f; };
  const sheet = el('div', 'pc-sheet'), view = el('div', 'pc-view', sheet), info = el('p', 'item-meta pc-info'), warn = el('p', 'item-meta pc-warn');
  const make = (i) => { const t = TYPES[type], e = t.ex[i] || ['', '', '']; const it = { cap: t.caps ? (t.caps[i] || ['', ''])[EN ? 1 : 0] : '', time: '', text: t.pre ? e[EN ? 2 : 1] : '', s: {}, cv: D.createElement('canvas'), has: false }; if (t.face && i < 6) { face(it.cv, i); it.has = true; } else blank(it.cv); return it; };
  // 1枚の見た目を、CSS の変数にして付ける
  function paint(li, s) {
    const v = { '--pc-bg': s.bg, '--pc-fg': s.fg, '--pc-ln': s.ln, '--pc-lw': `${s.lw}px`, '--pc-ls': s.ls, '--pc-rad': `${s.rad}px`, '--pc-fs': `${s.fs}px`, '--pc-ff': FONT[s.ff] || FONT.maru, '--pc-fw': s.b ? '700' : '400', '--pc-al': s.al, '--pc-w': s.w ? `${s.w}mm` : 'auto', '--pc-h': s.h ? `${s.h}mm` : 'auto', '--pc-ps': s.ps ? `${s.ps}mm` : '' };
    for (const k of Object.keys(v)) { if (v[k] === '') li.style.removeProperty(k); else li.style.setProperty(k, v[k]); }
    li.classList.toggle('pc-fix', !!s.w); li.classList.toggle('pc-tall', !!s.h); li.classList.toggle('pc-psz', !!s.ps); li.classList.toggle('pc-nochk', !s.chk);
    for (const p of ['top', 'left', 'right', 'bottom', 'none']) li.classList.toggle(`pc-p-${p}`, s.pic === p);
  }
  const grow = (a) => { a.style.height = 'auto'; a.style.height = `${a.scrollHeight + 2}px`; };
  function rowOf(it, i) {
    const t = TYPES[type], li = el('li', 'pc-row'); it.li = li;
    if (t.cap) li.append(field('pc-cap', it.cap, EN ? `Heading ${i + 1}` : `見出し${i + 1}`, (v) => { it.cap = v; }));
    if (t.num) li.append(el('span', 'pc-num', String(i + 1)));
    if (t.time) { const tl = t.tl || ['じかん', 'Time']; li.append(field('pc-time', it.time, EN ? `${tl[1]} ${i + 1}` : `${t.tl ? '担当' : '時間'}${i + 1}`, (v) => { it.time = v; }, EN ? tl[1] : tl[0])); }
    const frame = el('label', 'pc-pic'); if (it.has) frame.classList.add('has');
    const inp = el('input', 'pc-file'); inp.type = 'file'; inp.accept = 'image/*'; inp.setAttribute('aria-label', EN ? `Choose a picture for ${i + 1}` : `${i + 1}番目の絵や写真を選ぶ`); inp.addEventListener('change', () => load(inp.files[0], it, frame));
    frame.append(it.cv, el('span', 'pc-hint', two('絵を選ぶ', 'えを えらぶ', 'Picture')), inp); li.append(frame);
    // 文字：画面では書きこむ欄、印刷では同じ文字の箱（折り返して最後まで出る）
    const a = el('textarea', 'pc-text'), out = el('div', 'pc-out', it.text); a.rows = 1; a.value = it.text; a.maxLength = 300; a.autocomplete = 'off'; a.spellcheck = false; a.setAttribute('aria-label', EN ? `Words on card ${i + 1}` : `${i + 1}番目の文字`);
    a.addEventListener('input', () => { it.text = a.value; out.textContent = a.value; grow(a); fits(); }); out.setAttribute('aria-hidden', 'true'); li.append(a, out);
    const k = el('span', 'pc-check'); k.setAttribute('aria-hidden', 'true'); li.append(k);
    const e = btn('pc-edit', '⋯'); e.setAttribute('aria-label', EN ? `Change the look of card ${i + 1}` : `${i + 1}番目のカードの見た目を変える`); e.title = EN ? 'Change this card' : 'このカードだけ変える'; e.addEventListener('click', () => { pick(i, true); panel.open = true; panel.scrollIntoView({ block: 'nearest' }); }); li.append(e);
    li.addEventListener('focusin', () => pick(i, false)); paint(li, look(it)); return li;
  }
  let ol = el('ol', 'pc-rows');
  function draw() {
    const t = TYPES[type]; sheet.textContent = ''; sheet.className = `pc-sheet pc-${t.list ? 'list' : t.big ? 'big' : 'tile'}`;
    sheet.append(el('div', 'pc-head', field('pc-title', head.title, EN ? 'Title' : '題', (v) => { head.title = v; }, EN ? t.en : t.ja[1]),
      el('div', 'pc-sub', field('pc-name', head.name, EN ? 'Name' : '名前', (v) => { head.name = v; }, EN ? 'Name' : 'なまえ'), field('pc-date', head.date, EN ? 'Date' : '日付', (v) => { head.date = v; }, EN ? 'Date' : '　がつ　　にち'))));
    ol = el('ol', 'pc-rows'); items.forEach((it, i) => ol.append(rowOf(it, i))); sheet.append(ol); sel = Math.min(sel, items.length - 1); arrange();
  }
  // 紙と並べ方。大きさを決めたカードがあるときは、画面でも紙と同じ幅にして、入る大きさに縮めて見せる
  function arrange() {
    const p = PAPER[sheetSet.paper], W = (sheetSet.land ? p[1] : p[0]) - M * 2, H = (sheetSet.land ? p[0] : p[1]) - M * 2, fix = items.some((it) => look(it).w);
    root.dataset.paper = sheetSet.paper + (sheetSet.land ? 'l' : ''); sheet.classList.toggle('pc-free', fix); sheet.classList.toggle('pc-nohead', !sheetSet.head); sheet.classList.toggle('pc-cut', sheetSet.cut);
    sheet.style.setProperty('--pc-gap', `${sheetSet.gap}mm`); if (sheetSet.cols && !fix) ol.style.setProperty('grid-template-columns', `repeat(${sheetSet.cols}, minmax(0, 1fr))`, 'important'); else ol.style.removeProperty('grid-template-columns');
    sheet.style.width = fix ? `${W}mm` : ''; sheet.style.zoom = ''; if (fix && view.clientWidth) { const z = (view.clientWidth - 8) / sheet.offsetWidth; if (z < 1) sheet.style.zoom = String(Math.max(0.35, z)); }
    for (const a of ol.querySelectorAll('.pc-text')) grow(a); fits();
    const s = look(items[scope === 'one' ? sel : 0] || { s: {} }), all = items.reduce((n, it) => n + look(it).copies, 0), g = sheetSet.gap; info.textContent = '';
    if (s.w && s.w > W) info.append(two(`幅が紙（印刷できる幅 ${W}mm）より広いです。紙の向きか大きさを変えてください。`, `はばが かみ（いんさつ できる はば ${W}mm）より ひろい です。かみの むきか おおきさを かえて ください。`, `Wider than the paper (printable width ${W} mm). Change the paper size or direction.`));
    else if (s.w && s.h) { const n = Math.floor((W + g) / (s.w + g)) * Math.floor((H + g) / (s.h + g)); info.append(two(`この大きさなら、紙1枚におよそ${n}枚入ります。印刷は合計${all}枚。`, `この おおきさなら、かみ 1まいに およそ ${n}まい はいります。いんさつは ごうけい ${all}まい。`, `About ${n} cards of this size fit on one sheet. ${all} cards will be printed.`)); }
    else info.append(two(`印刷するカードは合計${all}枚です。`, `いんさつ する カードは ごうけい ${all}まい です。`, `${all} cards will be printed.`));
  }
  function fits() { let over = 0; for (const it of items) { const s = look(it), bad = !!s.h && it.li && it.li.scrollHeight > it.li.clientHeight + 3; if (it.li) it.li.classList.toggle('pc-over', bad); if (bad) over++; } warn.textContent = ''; const s = look(items[sel] || { s: {} }); if (over) warn.append(two(`文字や絵が入りきらないカードが${over}枚あります。文字か絵を小さくするか、カードを大きくしてください。`, `もじや えが はいりきらない カードが ${over}まい あります。もじか えを ちいさく するか、カードを おおきく して ください。`, `${over} card(s) are too full. Make the text or picture smaller, or the card bigger.`)); else if (T.contrast(s.bg, s.fg) < 4.5) warn.append(two('背景と文字の色が近く、読みにくい組み合わせです。', 'はいけいと もじの いろが ちかく、よみにくい くみあわせ です。', 'These two colors are close and hard to read.')); }
  function fresh(ex) { const t = TYPES[type], n = Number(cnt.value) || t.n; sel = 0; items = Array.from({ length: n }, (_, i) => make(i)); if (ex) items.forEach((it, i) => { const e = t.ex[i] || ['', '', '']; if (!t.tl) it.time = e[0]; it.text = e[EN ? 2 : 1]; }); draw(); sync(); }

  // --- 見た目を選ぶ欄 ---
  const panel = el('details', 'pc-panel'); panel.open = window.innerWidth > 700; panel.append(el('summary', '', two('大きさ・色・枚数・紙を選ぶ', 'おおきさ・いろ・まいすう・かみを えらぶ', 'Choose size, colors, number and paper')));
  const setLook = (o) => { if (scope === 'one' && items[sel]) Object.assign(items[sel].s, o); else { Object.assign(base, o); for (const it of items) for (const k of Object.keys(o)) delete it.s[k]; } for (const it of items) if (it.li) paint(it.li, look(it)); arrange(); sync(); };
  const setSheet = (o) => { Object.assign(sheetSet, o); arrange(); sync(); };
  const SIZE = [['0x0', '自動（紙に合わせる）', 'じどう', 'Automatic'], ['91x55', '名刺 91×55mm', 'めいし 91×55mm', 'Business card 91×55 mm'], ['86x54', '免許証・診察券 86×54mm', 'めんきょしょう 86×54mm', 'ID card 86×54 mm'], ['60x60', '正方形・小 60×60mm', 'しかく しょう 60×60mm', 'Square 60×60 mm'], ['90x90', '正方形・大 90×90mm', 'しかく だい 90×90mm', 'Square 90×90 mm'], ['63x88', 'トランプ 63×88mm', 'トランプ 63×88mm', 'Playing card 63×88 mm'], ['105x74', 'A7よこ 105×74mm', 'A7 よこ 105×74mm', 'A7 landscape 105×74 mm'], ['148x105', 'A6よこ 148×105mm', 'A6 よこ 148×105mm', 'A6 landscape 148×105 mm'], ['100x148', 'はがき 100×148mm', 'はがき 100×148mm', 'Postcard 100×148 mm'], ['190x30', '細長い帯 190×30mm', 'ほそながい おび 190×30mm', 'Strip 190×30 mm'], ['50x20', 'ラベル 50×20mm', 'ラベル 50×20mm', 'Label 50×20 mm'], ['free', '数字で決める', 'すうじで きめる', 'Enter numbers']];
  const c = {};
  const scopeBox = el('div', 'pc-scope'); scopeBox.setAttribute('role', 'group'); scopeBox.setAttribute('aria-label', EN ? 'Which cards to change' : 'どのカードを変えるか');
  const sAll = btn('pc-tab', two('全部のカード', 'ぜんぶの カード', 'All cards')), sOne = btn('pc-tab'); sAll.addEventListener('click', () => { scope = 'all'; arrange(); sync(); }); sOne.addEventListener('click', () => { scope = 'one'; arrange(); sync(); }); scopeBox.append(sAll, sOne);
  const act = (l, f) => { const b = btn('pc-act', two(...l)); b.addEventListener('click', f); return b; };
  const move = (d) => { const j = sel + d; if (j < 0 || j >= items.length) return; [items[sel], items[j]] = [items[j], items[sel]]; sel = j; draw(); sync(); };
  const recount = () => { cnt.value = String(items.length); };
  const acts = el('div', 'pc-acts', act(['前へ動かす', 'まえへ', 'Move back'], () => move(-1)), act(['後ろへ動かす', 'うしろへ', 'Move on'], () => move(1)),
    act(['同じものを足す', 'おなじ ものを たす', 'Duplicate'], () => { if (items.length >= TYPES[type].max) return msg(EN ? 'No more cards can be added.' : 'これ以上は足せません。'); const o = items[sel], n = { ...o, s: { ...o.s }, cv: D.createElement('canvas'), li: null }; blank(n.cv); n.cv.getContext('2d').drawImage(o.cv, 0, 0); items.splice(sel + 1, 0, n); sel++; recount(); draw(); sync(); }),
    act(['このカードを消す', 'この カードを けす', 'Remove'], () => { if (items.length < 2) return; items.splice(sel, 1); sel = Math.min(sel, items.length - 1); recount(); draw(); sync(); }),
    act(['この見た目を全部に使う', 'この みためを ぜんぶに つかう', 'Use this look for all'], () => { base = look(items[sel]); for (const it of items) it.s = {}; scope = 'all'; draw(); sync(); }));
  c.size = T.select(['カードの大きさ', 'カードの おおきさ', 'Card size'], SIZE, '0x0', (v) => { if (v === 'free') { const s = cur(); setLook({ w: s.w || 90, h: s.h || 60 }); c.size.set('free'); c.w.input.focus(); return; } const [w, h] = v.split('x').map(Number); setLook({ w, h }); });
  c.w = T.number(['横幅（mm。空なら自動）', 'よこはば（mm。からなら じどう）', 'Width (mm, blank = automatic)'], 15, 277, 1, null, (v) => setLook({ w: v || 0 }));
  c.h = T.number(['縦幅（mm。空なら自動）', 'たてはば（mm。からなら じどう）', 'Height (mm, blank = automatic)'], 10, 277, 1, null, (v) => setLook({ h: v || 0 }));
  c.copies = T.number(['同じカードを何枚ずつ', 'おなじ カードを なんまいずつ', 'Copies of each card'], 1, 30, 1, 1, (v) => setLook({ copies: Math.round(v || 1) }));
  c.bg = T.color(['背景の色', 'はいけいの いろ', 'Background'], T.BG, '#ffffff', (v) => setLook({ bg: v })); c.fg = T.color(['文字の色', 'もじの いろ', 'Text color'], T.FG, '#222222', (v) => setLook({ fg: v })); c.ln = T.color(['枠の色', 'わくの いろ', 'Border color'], T.FG, '#555555', (v) => setLook({ ln: v }));
  c.fs = T.number(['文字の大きさ', 'もじの おおきさ', 'Text size'], 8, 120, 1, 17, (v) => setLook({ fs: v || 17 }));
  c.ff = T.select(['文字の形', 'もじの かたち', 'Font'], [['maru', '丸みのある字', 'まる', 'Rounded'], ['gothic', 'ゴシック', 'ゴシック', 'Plain'], ['kyoka', '教科書の字', 'きょうかしょ', 'Textbook'], ['mincho', '明朝', 'みんちょう', 'Serif']], 'maru', (v) => setLook({ ff: v }));
  c.al = T.select(['文字の位置', 'もじの いち', 'Text position'], [['left', '左', 'ひだり', 'Left'], ['center', '中央', 'まんなか', 'Centre'], ['right', '右', 'みぎ', 'Right']], 'left', (v) => setLook({ al: v })); c.b = T.check(['太字', 'ふとじ', 'Bold'], false, (v) => setLook({ b: v }));
  c.ls = T.select(['枠の線', 'わくの せん', 'Border'], [['solid', '線', 'せん', 'Line'], ['dashed', '破線', 'きれめの せん', 'Dashed'], ['dotted', '点線', 'てんせん', 'Dotted'], ['double', '二重線', 'にじゅう', 'Double'], ['none', 'なし', 'なし', 'None']], 'solid', (v) => setLook({ ls: v, ...(v === 'double' && cur().lw < 3 ? { lw: 4 } : {}) }));
  c.lw = T.number(['枠の太さ', 'わくの ふとさ', 'Border width'], 1, 12, 1, 2, (v) => setLook({ lw: v || 1 })); c.rad = T.number(['角の丸み', 'かどの まるみ', 'Corner roundness'], 0, 60, 1, 12, (v) => setLook({ rad: v || 0 }));
  c.pic = T.select(['絵の場所', 'えの ばしょ', 'Picture'], [['top', '上', 'うえ', 'Above'], ['left', '左', 'ひだり', 'Left'], ['right', '右', 'みぎ', 'Right'], ['bottom', '下', 'した', 'Below'], ['none', '絵を使わない', 'えを つかわない', 'No picture']], 'left', (v) => setLook({ pic: v }));
  c.ps = T.number(['絵の大きさ（mm。空なら自動）', 'えの おおきさ（mm。からなら じどう）', 'Picture size (mm, blank = automatic)'], 8, 180, 1, null, (v) => setLook({ ps: v || 0 })); c.chk = T.check(['印をつける四角', 'しるしの しかく', 'Tick box'], true, (v) => setLook({ chk: v }));
  c.paper = T.select(['紙', 'かみ', 'Paper'], [['a4', 'A4', 'A4', 'A4'], ['a5', 'A5', 'A5', 'A5'], ['b5', 'B5', 'B5', 'B5 (JIS)'], ['card', 'はがき', 'はがき', 'Postcard']], 'a4', (v) => setSheet({ paper: v })); c.land = T.select(['紙の向き', 'かみの むき', 'Direction'], [[0, '縦', 'たて', 'Portrait'], [1, '横', 'よこ', 'Landscape']], 0, (v) => setSheet({ land: v === '1' }));
  c.cols = T.select(['横に並べる数（自動の大きさのとき）', 'よこに ならべる かず', 'Cards per row (automatic size)'], [[0, '自動', 'じどう', 'Automatic'], ...[1, 2, 3, 4, 5, 6].map((n) => [n, String(n), String(n), String(n)])], 0, (v) => setSheet({ cols: Number(v) })); c.gap = T.number(['カードの間（mm）', 'カードの あいだ（mm）', 'Gap (mm)'], 0, 20, 1, 3, (v) => setSheet({ gap: v || 0 }));
  c.head = T.check(['題・名前・日付も印刷', 'だい・なまえ・ひづけも いんさつ', 'Print title, name and date'], true, (v) => setSheet({ head: v })); c.cut = T.check(['切り取り線をつける', 'きりとりせんを つける', 'Cutting lines'], false, (v) => setSheet({ cut: v }));
  // まとめて変える組み合わせ
  const THEME = [[['やさしい黄', 'やさしい きいろ', 'Soft yellow'], { bg: '#fff8e1', fg: '#222222', ln: '#a8842c' }], [['水色と紺', 'みずいろと こん', 'Blue'], { bg: '#dff0fa', fg: '#1f3a5f', ln: '#1f3a5f' }], [['若草', 'わかくさ', 'Green'], { bg: '#e2f3df', fg: '#1f5132', ln: '#1f5132' }], [['桃', 'もも', 'Pink'], { bg: '#fde3e0', fg: '#222222', ln: '#a12622' }], [['藤', 'ふじ', 'Purple'], { bg: '#ece4f6', fg: '#222222', ln: '#5a2f7a' }], [['黒地に白', 'くろに しろ', 'White on black'], { bg: '#1d1d1d', fg: '#ffffff', ln: '#1d1d1d', b: true }], [['黄地に黒', 'きいろに くろ', 'Black on yellow'], { bg: '#fff0a8', fg: '#222222', ln: '#222222', b: true, lw: 3 }], [['白地に黒', 'しろに くろ', 'Plain'], { bg: '#ffffff', fg: '#222222', ln: '#555555', b: false, lw: 2 }]];
  const themes = el('div', 'pc-themes'); for (const [l, o] of THEME) { const b = btn('pc-theme', two(...l)); b.style.backgroundColor = o.bg; b.style.color = o.fg; b.style.borderColor = o.ln; b.addEventListener('click', () => setLook({ ...o })); themes.append(b); }
  const rain = btn('pc-act', two('1枚ずつ違う色にする', '1まいずつ ちがう いろに する', 'A different color for each')); rain.addEventListener('click', () => { const P = T.BG.slice(1, 9); items.forEach((it, i) => { it.s.bg = P[i % P.length][0]; it.s.fg = '#222222'; paint(it.li, look(it)); }); scope = 'one'; arrange(); sync(); }); themes.append(rain);
  const reset = act(['見た目を元にもどす', 'みためを もとに もどす', 'Reset the look'], () => { base = NEWLOOK(); sheetSet = NEWSHEET(); for (const it of items) it.s = {}; scope = 'all'; draw(); sync(); });
  const grp = (l, ...k) => { const f = el('fieldset', 'pc-grp', el('legend', '', two(...l)), ...k); return f; };
  panel.append(grp(['どれを変えるか', 'どれを かえるか', 'Which cards'], scopeBox, acts), grp(['大きさと枚数', 'おおきさと まいすう', 'Size and number'], c.size.box, c.w.box, c.h.box, c.copies.box), grp(['色', 'いろ', 'Colours'], themes, c.bg.box, c.fg.box, c.ln.box), grp(['文字', 'もじ', 'Text'], c.fs.box, c.ff.box, c.al.box, c.b.box), grp(['枠と絵', 'わくと え', 'Border and picture'], c.ls.box, c.lw.box, c.rad.box, c.pic.box, c.ps.box, c.chk.box), grp(['紙と並べ方', 'かみと ならべかた', 'Paper and layout'], c.paper.box, c.land.box, c.cols.box, c.gap.box, c.head.box, c.cut.box), el('div', 'pc-bar', reset));
  const cur = () => (scope === 'one' && items[sel] ? look(items[sel]) : base);
  function pick(i, one) { sel = i; if (one) scope = 'one'; items.forEach((it, j) => it.li && it.li.classList.toggle('pc-sel', scope === 'one' && j === i)); if (one) arrange(); sync(); }
  function sync() {
    const s = cur(); sAll.setAttribute('aria-pressed', String(scope === 'all')); sOne.setAttribute('aria-pressed', String(scope === 'one')); sOne.textContent = ''; sOne.append(two(`${sel + 1}番目のカードだけ`, `${sel + 1}ばんめの カード だけ`, `Only card ${sel + 1}`)); acts.hidden = scope !== 'one';
    items.forEach((it, j) => it.li && it.li.classList.toggle('pc-sel', scope === 'one' && j === sel));
    const k = `${s.w}x${s.h}`; if (D.activeElement !== c.size.input || c.size.input.value !== 'free') c.size.set(SIZE.some((x) => x[0] === k) ? k : 'free'); c.w.set(s.w || null); c.h.set(s.h || null); c.ps.set(s.ps || null);
    for (const n of ['copies', 'bg', 'fg', 'ln', 'fs', 'ff', 'al', 'b', 'ls', 'lw', 'rad', 'pic', 'chk']) c[n].set(s[n]); for (const n of ['paper', 'cols', 'gap', 'head', 'cut']) c[n].set(sheetSet[n]); c.land.set(sheetSet.land ? 1 : 0);
  }

  // --- 種類・数・保存 ---
  const cnt = D.createElement('select'); cnt.id = 'pc-count';
  function counts() { cnt.textContent = ''; const t = TYPES[type]; for (let i = 1; i <= t.max; i++) { const o = el('option', '', String(i)); o.value = String(i); cnt.append(o); } cnt.value = String(t.n); }
  const kept = new Map(); // 種類を変えたときの作りかけ（開いているあいだだけ覚えておく。戻すと元どおり）
  const tabs = el('div', 'pc-tabs'); tabs.setAttribute('role', 'group'); tabs.setAttribute('aria-label', EN ? 'Kind of card' : 'カードの種類');
  const setType = (k) => { type = k; for (const x of tabs.children) x.setAttribute('aria-pressed', String(x.dataset.k === k)); counts(); base = NEWLOOK(); };
  for (const k of Object.keys(TYPES)) { const t = TYPES[k], b = btn('pc-tab', two(t.ja[0], t.ja[1], t.en)); b.dataset.k = k; b.addEventListener('click', () => { if (k === type) return; kept.set(type, { items, base, sheetSet, title: head.title }); setType(k); scope = 'all'; const o = kept.get(k); if (o) { ({ items, base, sheetSet } = o); head.title = o.title; sel = 0; recount(); draw(); sync(); } else { head.title = ''; sheetSet = { ...sheetSet }; fresh(false); } msg(''); }); tabs.append(b); }
  cnt.addEventListener('change', () => { const n = Number(cnt.value); while (items.length > n) items.pop(); while (items.length < n) items.push(make(items.length)); draw(); sync(); });
  // 手元で直せる1枚のファイル（HTML）を作る。プログラムは入っていない。文字を押すと、そのまま書きかえられる
  const esc = (s) => String(s).replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);
  function save() {
    const t = TYPES[type], ed = (k, v) => `<div class="${k}" contenteditable="true">${esc(v)}</div>`, title = head.title || (EN ? t.en : t.ja[1]), p = PAPER[sheetSet.paper], fix = items.some((it) => look(it).w), cols = sheetSet.cols || (t.list ? 1 : t.big ? 2 : 3);
    const CSS = `@page{size:${sheetSet.land ? p[1] : p[0]}mm ${sheetSet.land ? p[0] : p[1]}mm;margin:${M}mm}*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}body{margin:0 auto;padding:12px;max-width:${(sheetSet.land ? p[1] : p[0]) - M * 2 + 8}mm;color:#222;background:#fff;font-family:${FONT.maru}}.no{font-size:13px;line-height:1.7;background:#f5f0e2;border-radius:8px;padding:10px 14px}h1{font-size:26px;margin:12px 0 4px}.s{display:flex;gap:20px;margin:0 0 10px;font-size:16px}.s div{flex:1;border-bottom:1.5px solid #555;min-height:1.8em}ol{list-style:none;margin:0;padding:0;gap:${sheetSet.gap}mm;${fix ? 'display:flex;flex-wrap:wrap' : `display:grid;grid-template-columns:repeat(${cols},minmax(0,1fr))`}}li{padding:2mm;break-inside:avoid;display:flex;align-items:center;gap:2mm;overflow:hidden}li.v{flex-direction:column;justify-content:center}.c{font-weight:700}.n{font-weight:700;min-width:1.4em;text-align:center}.t{min-width:4em}.p{border:1px dashed #999;border-radius:8px;overflow:hidden;flex:none;background:#fff}.p img{width:100%;height:100%;object-fit:contain;display:block}.x{line-height:1.45;min-height:1.5em;width:100%;overflow-wrap:anywhere;white-space:pre-wrap}.k{width:9mm;height:9mm;border:2px solid;border-radius:6px;flex:none}[contenteditable]:focus{outline:3px solid #e0a030}@media print{.no{display:none}body{padding:0;max-width:none}}`;
    const one = (it, i) => { const s = look(it), col = s.pic === 'top' || s.pic === 'bottom' || (s.pic === 'none' && !t.list), ps = s.ps || (t.list ? 24 : t.big ? 55 : 28), pic = s.pic === 'none' ? '' : `<div class="p" style="width:${ps}mm;height:${ps}mm" contenteditable="true">${it.has ? `<img alt="" src="${it.cv.toDataURL('image/png')}">` : ''}</div>`, after = s.pic === 'right' || s.pic === 'bottom', x = ed('x', it.text);
      return `<li class="${col ? 'v' : ''}" style="${s.w ? `width:${s.w}mm;` : ''}${s.h ? `height:${s.h}mm;` : ''}background:${s.bg};color:${s.fg};border:${s.lw}px ${s.ls} ${s.ln};border-radius:${s.rad}px;font-size:${s.fs}px;font-weight:${s.b ? 700 : 400};text-align:${s.al};font-family:${esc(FONT[s.ff] || FONT.maru)}">${t.cap ? ed('c', it.cap) : ''}${t.num ? `<div class="n">${i + 1}</div>` : ''}${t.time ? ed('t', it.time) : ''}${after ? x + pic : pic + x}${s.chk ? '<div class="k"></div>' : ''}</li>`; };
    const rows = items.map((it, i) => one(it, i).concat('\n').repeat(look(it).copies)).join('');
    const how = EN ? 'Click any text to change it. To add a picture, click a picture box and paste a copied image. Print with your browser’s menu (Ctrl+P); if colors are missing, turn on “Background graphics” in the print window. To keep your changes, save the page from the browser menu, or print to PDF. This file sends nothing. This gray box is not printed.' : '文字を押すと、そのまま書きかえられます。絵の枠を押して、コピーした画像を貼りつけることもできます。印刷は、ブラウザのメニューの「印刷」（Ctrl＋P）から。色が出ないときは、印刷の画面で「背景のグラフィック」を入れてください。直した内容を残すときは、ブラウザの「名前を付けて保存」か、印刷の画面で「PDFに保存」を選んでください。このファイルは、どこにも何も送りません。この説明の枠は、印刷されません。';
    const top = sheetSet.head ? `<h1 contenteditable="true">${esc(title)}</h1>\n<div class="s">${ed('', (EN ? 'Name: ' : 'なまえ：') + head.name)}${ed('', (EN ? 'Date: ' : 'ひづけ：') + head.date)}</div>\n` : '';
    const html = `<!doctype html>\n<html lang="${EN ? 'en' : 'ja'}">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data: blob:; style-src 'unsafe-inline'">\n<title>${esc(title)}</title>\n<style>${CSS}</style>\n</head>\n<body>\n<p class="no">${esc(how)}</p>\n${top}<ol>\n${rows}</ol>\n</body>\n</html>\n`;
    T.download(`card-${type}.html`, html, 'text/html'); msg(EN ? 'Saved as a file. Open it in your browser to edit and print.' : 'ファイルに保存しました。開くと、ブラウザで文字を直して印刷できます。');
  }
  // 作りかけを、設定ごとファイルに残す／読み込む（読み込むときは、決まった形と範囲の値だけを使う）
  function keep() { T.download(`card-${type}-work.json`, JSON.stringify({ app: 'tomoshibi-cards', v: 1, type, head, sheet: sheetSet, base, items: items.map((it) => ({ cap: it.cap, time: it.time, text: it.text, s: it.s, pic: it.has ? it.cv.toDataURL('image/png') : '' })) }), 'application/json'); msg(EN ? 'Saved your work. Use “Open saved work” next time.' : '作りかけを保存しました。次は「作りかけを開く」から続けられます。'); }
  const RULE = { w: [0, 277], h: [0, 277], lw: [1, 12], rad: [0, 60], fs: [8, 120], ps: [0, 180], copies: [1, 30] }, WORD = { ls: ['solid', 'dashed', 'dotted', 'double', 'none'], ff: Object.keys(FONT), al: ['left', 'center', 'right'], pic: ['top', 'left', 'right', 'bottom', 'none'] };
  function clean(o) { const r = {}; if (!o || typeof o !== 'object') return r; for (const k of Object.keys(RULE)) if (typeof o[k] === 'number') r[k] = k === 'copies' ? Math.round(clamp(o[k], ...RULE[k], RULE[k][0])) : clamp(o[k], ...RULE[k], RULE[k][0]); for (const k of Object.keys(WORD)) if (WORD[k].includes(o[k])) r[k] = o[k]; for (const k of ['bg', 'fg', 'ln']) if (typeof o[k] === 'string' && hex(o[k], '')) r[k] = hex(o[k], ''); for (const k of ['b', 'chk']) if (typeof o[k] === 'boolean') r[k] = o[k]; return r; }
  const str = (v, n) => (typeof v === 'string' ? v.slice(0, n) : '');
  function restore(text) {
    let d; try { d = JSON.parse(text); } catch { d = null; }
    if (!d || d.app !== 'tomoshibi-cards' || d.v !== 1 || !Object.hasOwn(TYPES, d.type) || !Array.isArray(d.items) || !d.items.length) return msg(EN ? 'This file is not saved work from this page.' : 'このページで保存した作りかけのファイルではないようです。');
    setType(d.type); Object.assign(base, clean(d.base)); sheetSet = NEWSHEET(); const h = d.sheet || {}; if (Object.hasOwn(PAPER, h.paper)) sheetSet.paper = h.paper; sheetSet.land = h.land === true; sheetSet.head = h.head !== false; sheetSet.cut = h.cut === true; sheetSet.gap = clamp(h.gap, 0, 20, 3); sheetSet.cols = Math.round(clamp(h.cols, 0, 6, 0));
    for (const k of ['title', 'name', 'date']) head[k] = str(d.head && d.head[k], 80); scope = 'all'; sel = 0;
    items = d.items.slice(0, TYPES[type].max).map((x) => { const it = { cap: str(x && x.cap, 80), time: str(x && x.time, 80), text: str(x && x.text, 300), s: clean(x && x.s), cv: D.createElement('canvas'), has: false }; blank(it.cv); const u = x && x.pic; if (typeof u === 'string' && /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(u)) { const im = new Image(); im.onload = () => { put(it.cv, im, im.width, im.height); it.has = true; const f = it.li && it.li.querySelector('.pc-pic'); if (f) f.classList.add('has'); }; im.src = u; } return it; });
    recount(); draw(); sync(); msg(EN ? 'Opened your saved work.' : '作りかけを開きました。');
  }
  // 印刷の直前に「何枚ずつ」の分を足し、終わったら外す
  window.addEventListener('beforeprint', () => { for (const k of ol.querySelectorAll('.pc-copy')) k.remove(); items.forEach((it) => { let at = it.li; for (let n = 1; n < look(it).copies; n++) { const k = it.li.cloneNode(true); k.classList.add('pc-copy'); k.setAttribute('aria-hidden', 'true'); const a = it.li.querySelectorAll('input[type="text"]'); k.querySelectorAll('input[type="text"]').forEach((x, i) => { x.value = a[i].value; }); const cv = k.querySelector('canvas'); if (cv) { blank(cv); cv.getContext('2d').drawImage(it.cv, 0, 0); } at.after(k); at = k; } }); });
  window.addEventListener('afterprint', () => { for (const k of ol.querySelectorAll('.pc-copy')) k.remove(); });
  let rz = 0; window.addEventListener('resize', () => { cancelAnimationFrame(rz); rz = requestAnimationFrame(arrange); });

  const ex = btn('sv-btn pc-btn', two('例を入れる', 'れいを いれる', 'Fill in an example')); ex.addEventListener('click', () => fresh(true));
  const clr = btn('sv-btn pc-btn', two('空にする', 'からに する', 'Clear')); clr.addEventListener('click', () => { head.title = head.name = head.date = ''; fresh(false); msg(EN ? 'Cleared.' : '空にしました。'); });
  const dl = btn('sv-btn pc-btn', two('文字を直せるファイルに保存', 'もじを なおせる ファイルに ほぞん', 'Save as an editable page')); dl.addEventListener('click', save);
  const kp = btn('sv-btn pc-btn', two('作りかけを保存', 'つくりかけを ほぞん', 'Save my work')); kp.addEventListener('click', keep); const fi = T.opener('.json,application/json', restore), op = btn('sv-btn pc-btn', two('作りかけを開く', 'つくりかけを ひらく', 'Open saved work')); op.addEventListener('click', () => fi.click());
  const lab = el('label', 'pc-count', two('カードの数', 'カードの かず', 'How many cards'), cnt); lab.htmlFor = 'pc-count';
  sheetSet = NEWSHEET(); setType('day'); root.textContent = '';
  root.append(el('div', 'pc-ctrl sv-print', tabs, el('div', 'pc-bar', lab, ex, clr), el('div', 'pc-bar', dl, kp, op, fi), panel, info, warn, say), view); fresh(false);
})();
