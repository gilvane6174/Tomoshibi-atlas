// ともしび道具箱：計算・日数・記録の道具（保存や送信はしない。ファイルに残すのは、ボタンを押したときだけ）
(function () {
  'use strict';
  const D = document, T = window.TK, $ = (id) => D.getElementById(id); if (!T || !$('main')) return;
  const { EN, el, two, btn } = T;
  const nf = new Intl.NumberFormat(EN ? 'en-US' : 'ja-JP', { maximumFractionDigits: 1 }), n0 = new Intl.NumberFormat(EN ? 'en-US' : 'ja-JP', { maximumFractionDigits: 0 });
  const val = (id, a, b) => { const e = $(id); if (!e || e.value.trim() === '') return NaN; const v = Number(e.value); return Number.isFinite(v) && v >= a && v <= b && (!e.hasAttribute('data-int') || Number.isInteger(v)) ? v : NaN; };
  const or0 = (v) => (Number.isFinite(v) ? v : 0);
  const put = (id, v, f = nf) => { const e = $(id); if (e) e.textContent = Number.isFinite(v) ? f.format(v) : '—'; };
  const show = (id, ...k) => { const e = $(id); if (e) e.replaceChildren(...(k.length ? k : ['—'])); };
  const on = (ids, fn) => { for (const id of ids) { const e = $(id); if (!e) return; e.addEventListener('input', fn); e.addEventListener('change', fn); } fn(); };
  // 日付は、時刻や時差でずれないよう、世界時の0時で数える
  const DAY = 864e5, day = (s) => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s || ''); if (!m) return null; const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])); return +m[1] >= 1868 && +m[1] <= 2200 && d.getUTCMonth() === +m[2] - 1 ? d : null; };
  const today = () => { const n = new Date(); return new Date(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate())); };
  const iso = (d) => d.toISOString().slice(0, 10), plus = (d, n) => new Date(d.getTime() + n * DAY), diff = (a, b) => Math.round((b - a) / DAY);
  const months = (d, n) => { const y = d.getUTCFullYear(), m = d.getUTCMonth() + n, last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate(); return new Date(Date.UTC(y, m, Math.min(d.getUTCDate(), last))); };
  const WD = ['日', '月', '火', '水', '木', '金', '土'], WK = ['にち', 'げつ', 'か', 'すい', 'もく', 'きん', 'ど'];
  const dt = (d) => two(`${d.getUTCFullYear()}年${d.getUTCMonth() + 1}月${d.getUTCDate()}日（${WD[d.getUTCDay()]}）`, `${d.getUTCFullYear()}ねん ${d.getUTCMonth() + 1}がつ ${d.getUTCDate()}にち（${WK[d.getUTCDay()]}）`, d.toLocaleDateString('en-US', { timeZone: 'UTC', weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' }));
  const li = (...k) => el('li', '', ...k), strong = (x) => el('strong', '', x);
  const rowInput = (id, type, label, o = {}) => { const i = el('input'); i.id = id; i.type = type; i.autocomplete = 'off'; if (type === 'text') { i.maxLength = 60; i.spellcheck = false; } if (type === 'number') { i.inputMode = 'decimal'; i.min = 0; i.step = 'any'; } Object.assign(i, o); const l = el('label', '', el('span', 'tk-fl', two(...label)), i); l.htmlFor = id; return l; };
  // 行を足せる一覧。見えていない行も先に作っておき、足すたびに見せる
  function rows(box, max, first, make) { const all = Array.from({ length: max }, (_, i) => { const r = make(i); r.hidden = i >= first; box.append(r); return r; }); const b = btn('sv-btn tk-add sv-print', two('行を足す', 'ぎょうを たす', 'Add a row')); b.addEventListener('click', () => { const r = all.find((x) => x.hidden); if (r) { r.hidden = false; r.querySelector('input').focus(); } b.hidden = all.every((x) => !x.hidden); }); box.after(b); return { reveal: () => { for (const r of all) if (r.hidden && [...r.querySelectorAll('input')].some((i) => i.value)) r.hidden = false; } }; }
  const lists = [];

  // 1. 備蓄：トイレは1人1日5回、カセットボンベは1人1週間に約6本で数え、家にある量との差を出す
  on(['st-people', 'st-days', 'st-hw', 'st-hm', 'st-ht', 'st-hg'], () => {
    const p = val('st-people', 1, 50), d = val('st-days', 1, 30), need = { w: p * d * 3, m: p * d * 3, t: p * d * 5, g: Math.ceil((p * d * 6) / 7) };
    put('st-toilet', need.t); put('st-gas', need.g); const L = $('st-short'); L.textContent = ''; if (!Number.isFinite(p * d)) return;
    const N = { w: ['水', 'みず', 'water', 'リットル', 'リットル', 'liters'], m: ['食事', 'しょくじ', 'meals', '食分', 'しょくぶん', ''], t: ['携帯トイレ', 'けいたい トイレ', 'portable toilets', '回分', 'かいぶん', ''], g: ['カセットボンベ', 'カセット ボンベ', 'gas canisters', '本', 'ほん', ''] };
    for (const [k, id] of [['w', 'st-hw'], ['m', 'st-hm'], ['t', 'st-ht'], ['g', 'st-hg']]) { const h = val(id, 0, 1e5); if (!Number.isFinite(h)) continue; const s = need[k] - h, n = N[k], v = nf.format(Math.abs(s)); L.append(li(s > 0 ? two(`${n[0]}：あと${v}${n[3]}`, `${n[1]}：あと ${v}${n[4]}`, `${n[2]}: ${v} ${n[5]} more`) : two(`${n[0]}：足りています`, `${n[1]}：たりて います`, `${n[2]}: enough`))); }
  });

  // 2. 停電の電源：いくつかの機器を1日何時間ずつ使うか。損失は自分で選ぶ
  { const box = $('pw-list'); if (box) {
    const EX = [['スマホの充電', 'Phone charging'], ['照明', 'Light'], ['ルーター', 'Router']];
    lists.push(rows(box, 8, 3, (i) => el('div', 'tk-row tk-row3', rowInput(`pw-n${i}`, 'text', ['使うもの', 'つかう もの', 'Device'], { placeholder: EX[i] ? EX[i][EN ? 1 : 0] : '' }), rowInput(`pw-w${i}`, 'number', ['消費電力（W）', 'しょうひ でんりょく（W）', 'Power (W)'], { max: 3000 }), rowInput(`pw-h${i}`, 'number', ['1日に使う時間', 'いちにちに つかう じかん', 'Hours a day'], { max: 24 }))));
    const calc = () => { let wh = 0; for (let i = 0; i < 8; i++) wh += or0(val(`pw-w${i}`, 0, 3000) * val(`pw-h${i}`, 0, 24)); const cap = or0(val('pw-big', 1, 1e5)) || (val('pw-mah', 100, 1e6) * val('pw-volt', 1, 60)) / 1000, use = cap * (1 - Number($('pw-loss').value) / 100); put('pw-day', wh || NaN); put('pw-use', use); put('pw-days', wh ? use / wh : NaN); };
    box.addEventListener('input', calc); on(['pw-big', 'pw-loss', 'pw-mah', 'pw-volt'], calc);
  } }

  // 3. ひと月のお金：自由な項目と、年に1回の支払いを月にならす
  { const box = $('bd-list'); if (box) {
    lists.push(rows(box, 12, 3, (i) => el('div', 'tk-row tk-row2', rowInput(`bd-n${i}`, 'text', ['項目', 'こうもく', 'Item']), rowInput(`bd-a${i}`, 'number', ['金額（円）', 'きんがく（えん）', 'Amount'], { max: 1e8 }))));
    const ids = ['bd-rent', 'bd-food', 'bd-util', 'bd-phone', 'bd-move', 'bd-med', 'bd-other'];
    const calc = () => {
      const L = []; for (const id of ids) { const v = val(id, 0, 1e8); if (v > 0) { const f = $(id).closest('label'), a = f && [...f.querySelectorAll(':scope > span')].map((x) => x.textContent); L.push([v, EN ? [...f.childNodes].filter((x) => x.nodeType === 3).map((x) => x.data).join('').trim() : a[0], a && a[1]]); } }
      for (let i = 0; i < 12; i++) { const v = val(`bd-a${i}`, 0, 1e8), nm = $(`bd-n${i}`).value.trim(); if (v > 0) L.push([v, nm || (EN ? 'Other' : 'その他'), nm || 'その ほか']); }
      const y = or0(val('bd-year', 0, 1e9)) / 12; if (y) L.push([y, EN ? 'Yearly payments (per month)' : '年に1回の支払い（月あたり）', 'ねんに 1かいの しはらい（つき あたり）']);
      const sum = L.reduce((a, x) => a + x[0], 0), inc = val('bd-income', 0, 1e8); put('bd-all', sum || NaN, n0); put('bd-left', sum ? inc - sum : NaN, n0); put('bd-annual', sum ? sum * 12 : NaN, n0); put('bd-perday', sum && inc > sum ? (inc - sum) / 30 : NaN, n0);
      const B = $('bd-bars'); B.textContent = ''; for (const [v, ja, kn] of L.sort((a, b) => b[0] - a[0])) { const bar = el('span', 'tk-bar'); bar.style.width = `${Math.max(1, (v / sum) * 100).toFixed(1)}%`; B.append(li(el('span', 'tk-bar-l', EN ? ja : two(ja, kn || ja, ja), ` ${n0.format(v)}（${nf.format((v / sum) * 100)}%）`), bar)); }
    };
    box.addEventListener('input', calc); on([...ids, 'bd-year', 'bd-income'], calc);
  } }

  // 4. 学習の計画：進んだ量・始める日・休みの余裕から、終わる日を出す
  on(['sd-total', 'sd-days', 'sd-weeks', 'sd-done', 'sd-min', 'sd-start', 'sd-rest'], () => {
    const t = val('sd-total', 1, 1e5), d = val('sd-days', 1, 7), w = val('sd-weeks', 1, 520), done = or0(val('sd-done', 0, 1e5)), min = val('sd-min', 0, 600), rest = or0(val('sd-rest', 0, 20)), left = Math.max(0, t - done), use = w - rest, per = left === 0 ? 0 : use > 0 ? Math.ceil(left / (d * use)) : NaN, s = day($('sd-start').value) || today();
    put('sd-left', left); put('sd-per2', per); put('sd-time', min ? (per * min * d) / 60 : NaN); show('sd-end', ...(left > 0 && use <= 0 ? [two('休みの週が多く、進める週がありません。休みを減らすか、週の数を増やしてください。', 'やすみの しゅうが おおくて、すすめる しゅうが ありません。やすみを へらすか、しゅうの かずを ふやして ください。', 'Every week is a week off. Reduce the weeks off or add more weeks.')] : left === 0 ? [two('もう終わっています', 'もう おわって います', 'Already done')] : Number.isFinite(w) ? [dt(plus(s, w * 7 - 1))] : []));
  });

  // 5. 時刻の変換：選んだ町の日時を、ほかの町の時刻になおす
  { const from = $('cv-from'), at = $('cv-at'), out = $('cv-out'); if (from && at && out) {
    const C = [['Asia/Tokyo', '東京', 'とうきょう', 'Tokyo'], ['Asia/Seoul', 'ソウル', 'ソウル', 'Seoul'], ['Asia/Shanghai', '北京・上海', 'ペキン・シャンハイ', 'Beijing, Shanghai'], ['Asia/Taipei', '台北', 'タイペイ', 'Taipei'], ['Asia/Hong_Kong', '香港', 'ホンコン', 'Hong Kong'], ['Asia/Manila', 'マニラ', 'マニラ', 'Manila'], ['Asia/Singapore', 'シンガポール', 'シンガポール', 'Singapore'], ['Asia/Bangkok', 'バンコク', 'バンコク', 'Bangkok'], ['Asia/Ho_Chi_Minh', 'ホーチミン', 'ホーチミン', 'Ho Chi Minh City'], ['Asia/Jakarta', 'ジャカルタ', 'ジャカルタ', 'Jakarta'], ['Asia/Yangon', 'ヤンゴン', 'ヤンゴン', 'Yangon'], ['Asia/Kathmandu', 'カトマンズ', 'カトマンズ', 'Kathmandu'], ['Asia/Kolkata', 'ニューデリー', 'ニューデリー', 'New Delhi'], ['Asia/Dubai', 'ドバイ', 'ドバイ', 'Dubai'], ['Africa/Nairobi', 'ナイロビ', 'ナイロビ', 'Nairobi'], ['Africa/Cairo', 'カイロ', 'カイロ', 'Cairo'], ['Africa/Johannesburg', 'ヨハネスブルグ', 'ヨハネスブルグ', 'Johannesburg'], ['Africa/Lagos', 'ラゴス', 'ラゴス', 'Lagos'], ['Europe/Istanbul', 'イスタンブール', 'イスタンブール', 'Istanbul'], ['Europe/Kyiv', 'キーウ', 'キーウ', 'Kyiv'], ['Europe/Berlin', 'ベルリン・パリ', 'ベルリン・パリ', 'Berlin, Paris'], ['Europe/London', 'ロンドン', 'ロンドン', 'London'], ['America/Sao_Paulo', 'サンパウロ', 'サンパウロ', 'São Paulo'], ['America/New_York', 'ニューヨーク', 'ニューヨーク', 'New York'], ['America/Chicago', 'シカゴ', 'シカゴ', 'Chicago'], ['America/Mexico_City', 'メキシコシティ', 'メキシコシティ', 'Mexico City'], ['America/Denver', 'デンバー', 'デンバー', 'Denver'], ['America/Los_Angeles', 'ロサンゼルス', 'ロサンゼルス', 'Los Angeles'], ['Pacific/Honolulu', 'ホノルル', 'ホノルル', 'Honolulu'], ['Australia/Sydney', 'シドニー', 'シドニー', 'Sydney'], ['Pacific/Auckland', 'オークランド', 'オークランド', 'Auckland']];
    const has = C.filter(([z]) => { try { new Intl.DateTimeFormat('en-US', { timeZone: z }); return true; } catch { return false; } });
    for (const [z, ja, kn, en] of has) { const o = el('option', '', EN ? en : ja); o.value = z; if (!EN) o.dataset.kn = kn; from.append(o); }
    // その地域の時差（分）。夏時間も、その日時の値になる
    const off = (z, t) => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: z, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }).formatToParts(t).map((x) => [x.type, Number(x.value)])); return (Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - Math.floor(t / 6e4) * 6e4) / 6e4; };
    const n = new Date(), pad = (x) => String(x).padStart(2, '0'); at.value = `${n.getFullYear()}-${pad(n.getMonth() + 1)}-${pad(n.getDate())}T${pad(n.getHours())}:00`;
    on(['cv-from', 'cv-at'], () => { out.textContent = ''; const m = /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)/.exec(at.value); if (!m) return; const w = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]); const z0 = from.value, fits = [...new Set([-1440, 1440].map((k) => w - off(z0, w + k * 6e4) * 6e4))].filter((x) => x + off(z0, x) * 6e4 === w).sort((a, b) => a - b); if (!fits.length) { out.append(li(two('この時刻は、夏時間の切り替えで存在しません。1時間ずらして入れてください。', 'この じこくは、なつじかんの きりかえで ありません。1じかん ずらして いれて ください。', 'This time does not exist because clocks change for daylight saving. Please shift it by an hour.'))); return; } if (fits.length > 1) out.append(li(two('この時刻は、夏時間の切り替えで2回あります。先に来るほうで計算しています。', 'この じこくは、なつじかんの きりかえで 2かい あります。さきに くる ほうで けいさん して います。', 'This time happens twice because clocks change for daylight saving. The first one is used here.'))); const t = fits[0]; for (const [z, ja, kn, en] of has) if (z !== from.value) out.append(li(el('span', '', two(ja, kn, en)), el('time', '', new Intl.DateTimeFormat(EN ? 'en-US' : 'ja-JP', { timeZone: z, month: 'numeric', day: 'numeric', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: EN }).format(t)))); });
  } }

  // 6. 自己点検：まだのものだけを一覧にする
  { const boxes = [...D.querySelectorAll('input[data-check]')], L = $('ck-left'); if (boxes.length && L) {
    const f = () => { L.textContent = ''; for (const b of boxes) if (!b.checked) { const s = b.closest('label').querySelector(':scope > span').cloneNode(true); L.append(li(s)); } if (!L.children.length) L.append(li(two('全部できています。', 'ぜんぶ できて います。', 'All done.'))); };
    for (const b of boxes) b.addEventListener('change', f); f(); $('ck-reset').addEventListener('click', () => { for (const b of boxes) { b.checked = false; b.dispatchEvent(new Event('change')); } });
  } }

  // 8. 相談のメモ：相談先ごとの例を、欄に書き足す
  { const S = $('cm-kind'), A = $('cm-ask'), B = $('cm-docs'); if (S && A && B) {
    const X = {
      hosp: [['いつから、どんな症状があるか\nどんなときに強くなり、どんなときに楽か\nいま飲んでいる薬・アレルギー\nこの検査や治療の目的と、ほかの方法\nふだん気をつけること\n次はいつ来るか。急いで来るのはどんなときか', 'Since when, and what symptoms\nWhat makes it worse or better\nMedicines I take and allergies\nWhat this test or treatment is for, and other options\nWhat to be careful about in daily life\nWhen to come next, and when to come in a hurry'], ['健康保険の資格が分かるもの\nお薬手帳\n検査の結果・紹介状\n症状を書いたメモ', 'Health insurance proof\nMedication record\nTest results or referral letter\nNotes on symptoms']],
      welf: [['いまの状況で使える制度はどれか\nどの書類が、いつまでに要るか\nお金はかかるか。先に払って後で戻るのか\n決まるまでにどのくらいかかるか\n今日できないときは、次に何をすればよいか', 'Which support can I use now\nWhich papers are needed, and by when\nWill it cost anything, and is it paid back later\nHow long until a decision\nIf it cannot be done today, what is the next step'], ['本人を確かめられるもの\n収入や預金が分かるもの\n届いた通知や手帳・受給者証', 'ID\nPapers showing income and savings\nLetters received, disability certificate, etc.']],
      work: [['いつ・どこで・だれが・何をしたか\n契約と違うところ\n会社に伝えたことと、その返事\nどうなってほしいか（支払い・やめたい・続けたい）\n相談したことを会社に知られるか', 'When, where, who and what happened\nWhat differs from the contract\nWhat I told the company and its reply\nWhat I want (payment, leaving, staying)\nWill the company learn that I asked'], ['雇用契約書・労働条件通知書\n給与明細\n働いた時間の記録\nメールなどのやり取り', 'Contract or notice of working conditions\nPay slips\nRecord of hours worked\nEmails and messages']],
      school: [['本人が困っていること\n家での様子と、学校での様子\nうまくいったやり方\nお願いしたいこと（席・声かけ・休む場所など）\nこれからの連絡の取り方', 'What the child finds hard\nHow things are at home and at school\nWhat has worked well\nWhat we would like (seat, prompts, a place to rest)\nHow to keep in touch'], ['連絡帳やお知らせ\n相談機関や医師の書類（あれば）\n本人の気持ちを書いたメモ', 'Notes from school\nPapers from a doctor or support center, if any\nNotes on how the child feels']],
      buy: [['契約した日・相手・商品・金額\nどう誘われたか、何と言われたか\nどうしたいか（やめたい・返金してほしい）\nもう払ったか、何で払ったか\n相手に連絡したか、その返事', 'Date, seller, item and amount\nHow I was approached and what I was told\nWhat I want (cancel, refund)\nHave I paid, and how\nHave I contacted them, and the reply'], ['契約書・申込書・領収書\n広告や注文画面の写し\nカードの明細\nメールやSNSのやり取り', 'Contract, order form, receipt\nCopy of the ad or order screen\nCard statement\nEmails and messages']],
    };
    $('cm-add').addEventListener('click', () => { const x = X[S.value]; if (!x) return; for (const [a, v] of [[A, x[0]], [B, x[1]]]) { const t = v[EN ? 1 : 0]; if (!a.value.includes(t)) a.value = a.value.trim() ? `${a.value.trimEnd()}\n${t}` : t; a.style.height = 'auto'; a.style.height = `${a.scrollHeight + 4}px`; } });
  } }

  // 13. 大きく見せることば
  { const box = $('say-box'), out = $('say-out'), txt = $('say-text'); if (box && out && txt) {
    const P = [['耳が聞こえにくいです。書いてください。', 'みみが きこえにくい です。かいて ください。', 'I am hard of hearing. Please write it down.'], ['ゆっくり話してください。', 'ゆっくり はなして ください。', 'Please speak slowly.'], ['声が出せません。', 'こえが だせません。', 'I cannot speak right now.'], ['体の具合が悪いです。人を呼んでください。', 'からだの ぐあいが わるい です。ひとを よんで ください。', 'I feel ill. Please call someone.'], ['少し休ませてください。', 'すこし やすませて ください。', 'Please let me rest for a while.'], ['トイレはどこですか。', 'トイレは どこ ですか。', 'Where is the toilet?'], ['ここへ行きたいです。', 'ここへ いきたい です。', 'I want to go here.'], ['ありがとうございます。', 'ありがとう ございます。', 'Thank you very much.']];
    let bg = '#ffffff', fg = '#222222';
    const fit = () => { out.textContent = txt.value || (EN ? 'Type above' : '上の欄に書いてください'); out.style.wordBreak = /[ぁ-ん] [ぁ-んァ-ヶ]/.test(txt.value) ? 'keep-all' : 'normal'; const w = Number($('say-size').value); if (w) { out.style.fontSize = `${w}px`; return; } let a = 16, b = 260; while (b - a > 2) { const m = (a + b) >> 1; out.style.fontSize = `${m}px`; if (out.scrollHeight <= box.clientHeight - 24 && out.scrollWidth <= out.clientWidth + 1) a = m; else b = m; } out.style.fontSize = `${a}px`; };
    const paint = () => { box.style.setProperty('--say-bg', bg); box.style.setProperty('--say-fg', fg); };
    for (const [ja, kn, en] of P) { const b = btn('pc-tab', two(ja, kn, en)); b.addEventListener('click', () => { txt.value = EN ? en : D.body.classList.contains('kana') || !b.querySelector('.kana-alt') || getComputedStyle(b.querySelector('.kana-alt')).display === 'none' ? ja : kn; fit(); }); $('say-pre').append(b); }
    $('say-look').append(T.color(['背景の色', 'はいけいの いろ', 'Background'], T.BG, bg, (v) => { bg = v; paint(); }).box, T.color(['文字の色', 'もじの いろ', 'Text color'], T.FG, fg, (v) => { fg = v; paint(); }).box);
    const mark = D.createComment('say'); const big = (o) => { if (o) { box.after(mark); D.body.append(box); } else mark.replaceWith(box); D.documentElement.classList.toggle('tk-say-on', o); box.classList.toggle('is-full', o); $('say-close').hidden = !o; if (o) $('say-close').focus(); else $('say-full').focus(); requestAnimationFrame(fit); };
    $('say-full').addEventListener('click', () => big(true)); $('say-close').addEventListener('click', () => big(false)); $('say-turn').addEventListener('click', () => out.classList.toggle('is-turn'));
    D.addEventListener('keydown', (e) => { if (e.key === 'Escape' && box.classList.contains('is-full')) big(false); }); txt.addEventListener('input', fit); $('say-size').addEventListener('change', fit); window.addEventListener('resize', fit); paint(); fit();
  } }

  // 14. 見えるタイマー：残りの時間を円で見せる。点滅はしない。音は選んだときだけ、小さく2回
  { const cv = $('tm-face'), go = $('tm-go'); if (cv && go) {
    let total = 300, left = 300, end = 0, id = 0, col = '#2f7f8f', ac = null, way = null; const c = cv.getContext('2d'), R = 300;
    const label = () => go.replaceChildren(id ? two('止める', 'とめる', 'Pause') : left < total && left > 0 ? two('続ける', 'つづける', 'Resume') : two('始める', 'はじめる', 'Start'));
    const draw = () => { cv.width = cv.height = R * 2; c.clearRect(0, 0, R * 2, R * 2); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(R, R, R - 6, 0, 7); c.fill(); if (left > 0) { c.fillStyle = col; c.beginPath(); c.moveTo(R, R); c.arc(R, R, R - 34, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(0.99999, left / total)); c.closePath(); c.fill(); } c.strokeStyle = '#55606a'; for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; c.lineWidth = i % 3 ? 4 : 8; c.beginPath(); c.moveTo(R + Math.cos(a) * (R - 26), R + Math.sin(a) * (R - 26)); c.lineTo(R + Math.cos(a) * (R - 8), R + Math.sin(a) * (R - 8)); c.stroke(); } const s = Math.ceil(left); $('tm-left').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
    // 終わりの音は、始めた時に「何秒後に鳴らすか」を音の時計へ予約しておく（長く裏に回したタブは、ふつうの時計が1分に1回ほどに間引かれるため）
    let bell = [], due = 0;
    const hush = () => { for (const o of bell) o.stop(); bell = []; };
    const chime = (wait) => { hush(); if (!ac || !$('tm-sound').checked) return; due = ac.currentTime + Math.max(0, wait); bell = [0, 0.7].map((k) => { const o = ac.createOscillator(), g = ac.createGain(), t = due + k; o.frequency.value = 660; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.12, t + 0.05); g.gain.exponentialRampToValueAtTime(0.001, t + 0.6); o.connect(g).connect(way.node); o.start(t); o.stop(t + 0.65); return o; }); };
    // 音の部品：「始める」を押したときか、動いている途中で音にチェックを入れたときに用意する（どちらも、人が押したときだけ）
    const arm = () => { if ($('tm-sound').checked && !ac && window.AudioContext) { ac = new AudioContext(); way = window.TomoshibiSound.exit(ac, { isOn: () => !!id, keep: () => !!id }); } if (ac) way.free().then(() => { if (id) chime((end - Date.now()) / 1000); }); };
    const halt = () => { clearInterval(id); id = 0; label(); }, stop = () => { halt(); hush(); };
    const tick = () => { left = Math.max(0, (end - Date.now()) / 1000); draw(); if (left) return; halt(); $('tm-say').replaceChildren(two('時間になりました。', 'じかんに なりました。', 'Time is up.')); if (ac && (!bell.length || due > ac.currentTime + 0.3)) chime(0); };
    const set = (m) => { stop(); total = left = m * 60; $('tm-say').textContent = ''; draw(); label(); };
    go.addEventListener('click', () => { if (id) { left = Math.max(0, (end - Date.now()) / 1000); stop(); return; } if (left <= 0) left = total; $('tm-say').textContent = ''; end = Date.now() + left * 1000; id = setInterval(tick, 250); label(); arm(); });
    $('tm-sound').addEventListener('change', () => { if (id) arm(); });
    $('tm-reset').addEventListener('click', () => set(total / 60)); $('tm-min').addEventListener('input', () => { const m = val('tm-min', 1, 180); if (m) set(m); });
    for (const m of [1, 3, 5, 10, 15, 25, 45, 60]) { const b = btn('pc-tab', two(`${m}分`, `${m}ふん`, `${m} min`)); b.addEventListener('click', () => { $('tm-min').value = m; set(m); }); $('tm-quick').append(b); }
    $('tm-look').append(T.color(['円の色', 'えんの いろ', 'Color'], [['#2f7f8f', '青緑', '', 'Teal'], ['#c25b3a', '赤茶', '', 'Rust'], ['#b8860b', '金茶', '', 'Gold'], ['#4b6cb7', '青', '', 'Blue'], ['#5d8a3f', '緑', '', 'Green'], ['#7a5a9a', '紫', '', 'Purple']], col, (v) => { col = v; draw(); }).box);
    set(5);
  } }

  // 15. 記録・予定の表：横が日にち、縦が項目の表を作って印刷する
  { const box = $('lg-table'), names = $('lg-rows'); if (box && names) {
    const X = { body: ['よく眠れた\n体の調子\n気分\n薬を飲んだ\n出かけた\nひとこと', 'Slept well\nBody\nMood\nTook medicine\nWent out\nA few words'], med: ['朝の薬\n昼の薬\n夕方の薬\n寝る前の薬\n塗り薬', 'Morning medicine\nNoon medicine\nEvening medicine\nBedtime medicine\nCream or ointment'], house: ['ごみ出し\n洗濯\n食器洗い\n買い物\n掃除\nお風呂', 'Rubbish\nLaundry\nDishes\nShopping\nCleaning\nBath'], care: ['来た人・時間\n薬\n水分\nトイレ\n体調で気づいたこと\n次の人へ', 'Who came, when\nMedicine\nDrinks\nToilet\nAnything noticed\nFor the next person'], habit: ['ストレッチ\n勉強\n本を読む\n片づけ\nゆっくり休む', 'Stretch\nStudy\nRead\nTidy up\nRest'], shift: ['名前1\n名前2\n名前3\n名前4\n名前5\n名前6', 'Name 1\nName 2\nName 3\nName 4\nName 5\nName 6'], free: ['\n\n\n\n', '\n\n\n\n'] };
    const f = () => {
      const R = names.value.split('\n').slice(0, 25), n = Number($('lg-cols').value), kind = $('lg-kind').value, s = day($('lg-start').value) || today(), t = el('table', `tk-log${n > 10 ? ' is-many' : ''}`), h = el('tr', '', el('th', '', '')); if (!R.some((x) => x.trim())) R.length = Math.max(R.length, 6);
      const cap = $('lg-title').value.trim(); if (cap) t.append(el('caption', '', cap));
      for (let i = 0; i < n; i++) { const th = el('th'); th.scope = 'col'; if (kind === 'day') { const d = plus(s, i), w = d.getUTCDay(); th.append(`${n > 10 && i && d.getUTCDate() !== 1 ? '' : `${d.getUTCMonth() + 1}/`}${d.getUTCDate()}`, el('br'), EN ? 'SMTWTFS'[w] : WD[w]); if (w === 0 || w === 6) th.className = 'is-we'; } else if (kind === 'week') th.append(EN ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][i % 7] : `${WD[(i + 1) % 7]}`); else if (kind === 'num') th.append(String(i + 1)); h.append(th); }
      t.append(el('thead', '', h)); const b = el('tbody'); for (const x of Array.from(R)) { const th = el('th', '', x || ''); th.scope = 'row'; const tr = el('tr', '', th); for (let i = 0; i < n; i++) tr.append(el('td')); b.append(tr); } t.append(b); t.style.setProperty('--lg-h', `${Number($('lg-high').value)}mm`); box.replaceChildren(t); $('log').dataset.paper = $('lg-paper').value;
    };
    $('lg-start').value = iso(today()); $('lg-set').addEventListener('change', () => { names.value = X[$('lg-set').value][EN ? 1 : 0]; const o = $('lg-set').selectedOptions[0]; $('lg-title').value = $('lg-set').value === 'free' ? '' : o.textContent; f(); }); names.value = X.body[EN ? 1 : 0]; $('lg-title').value = $('lg-set').selectedOptions[0].textContent;
    on(['lg-rows', 'lg-cols', 'lg-kind', 'lg-start', 'lg-title', 'lg-high', 'lg-paper'], f);
  } }

  // 16. 定期の支払い：毎月・毎年などを、月あたり・年あたりにそろえる
  { const box = $('sb-list'); if (box) {
    const PER = [[12, '毎月', 'まいつき', 'Monthly'], [52.18, '毎週', 'まいしゅう', 'Weekly'], [6, '2か月ごと', '2かげつ ごと', 'Every 2 months'], [4, '3か月ごと', '3かげつ ごと', 'Every 3 months'], [2, '半年ごと', 'はんとし ごと', 'Every 6 months'], [1, '毎年', 'まいとし', 'Yearly']];
    lists.push(rows(box, 24, 2, (i) => { const s = el('select'); s.id = `sb-p${i}`; for (const [v, ja, kn, en] of PER) { const o = el('option', '', EN ? en : ja); o.value = String(v); if (!EN) o.dataset.kn = kn; s.append(o); } const l = el('label', '', el('span', 'tk-fl', two('払う間隔', 'はらう かんかく', 'How often')), s); l.htmlFor = s.id; return el('div', 'tk-row tk-row5', rowInput(`sb-n${i}`, 'text', ['名前', 'なまえ', 'Name']), rowInput(`sb-a${i}`, 'number', ['1回の金額（円）', '1かいの きんがく（えん）', 'Amount'], { max: 1e8 }), l, rowInput(`sb-d${i}`, 'date', ['次の更新日', 'つぎの こうしんび', 'Next renewal']), rowInput(`sb-m${i}`, 'text', ['解約の方法・メモ', 'かいやくの ほうほう・メモ', 'How to cancel, notes'])); }));
    const calc = () => { let y = 0; const N = []; for (let i = 0; i < 24; i++) { const a = val(`sb-a${i}`, 0, 1e8); if (Number.isFinite(a)) y += a * Number($(`sb-p${i}`).value); const d = day($(`sb-d${i}`).value); if (d) N.push([diff(today(), d), $(`sb-n${i}`).value.trim() || (EN ? 'No name' : '名前なし'), d]); } put('sb-month', y ? y / 12 : NaN, n0); put('sb-year', y || NaN, n0); const L = $('sb-next'); L.textContent = ''; for (const [n, nm, d] of N.filter((x) => x[0] >= 0).sort((a, b) => a[0] - b[0]).slice(0, 5)) L.append(li(strong(nm), '：', dt(d), n ? two(`（あと${n}日）`, `（あと ${n}にち）`, ` (${n} days left)`) : two('（今日）', '（きょう）', ' (today)'))); };
    box.addEventListener('input', calc); box.addEventListener('change', calc); calc();
  } }

  // 17. クーリング・オフ：書面を受け取った日を1日目として、最後の日を数える
  on(['co-date', 'co-type', 'co-shop', 'co-item', 'co-price', 'co-paid', 'co-made', 'co-back'], () => {
    const d = day($('co-date').value), n = Number($('co-type').value), S = $('co-state');
    if (!d) { show('co-last'); S.replaceChildren(two('書面を受け取った日を入れてください。', 'しょめんを うけとった ひを いれて ください。', 'Enter the day you received the papers.')); } else {
      const last = plus(d, n - 1), left = diff(today(), last); show('co-last', dt(last));
      S.replaceChildren(left > 0 ? two(`今日を入れて、あと${left + 1}日です。早めに出してください。`, `きょうを いれて、あと ${left + 1}にち です。はやめに だして ください。`, `${left + 1} days left, counting today. Send it soon.`) : left === 0 ? two('今日が最後の日です。今日のうちに出してください。迷ったら188へ。12月29日〜1月3日は相談窓口の多くが休みなので、つながらなくても先に出してください。', 'きょうが さいごの ひ です。きょうの うちに だして ください。まよったら 188へ。12がつ 29にち〜1がつ みっかは そうだん まどぐちの おおくが やすみ なので、つながらなくても さきに だして ください。', 'Today is the last day. Send it today. If unsure, call 188, but many consumer centers are closed from Dec 29 to Jan 3, so send the notice even if you cannot get through.') : two('この数え方では期間を過ぎています。書面に不備がある・妨害されたなど、過ぎてもできる場合があります。188へ相談してください。', 'この かぞえかたでは きかんを すぎて います。しょめんに まちがいが ある・じゃまを された など、すぎても できる ばあいが あります。188へ そうだん して ください。', 'By this count the period has passed. It may still be possible, for example if the papers were faulty or you were obstructed. Call 188.'));
    }
    const v = (id) => $(id).value.trim(), jd = (x) => { const k = day(x); return k ? `${k.getUTCFullYear()}年${k.getUTCMonth() + 1}月${k.getUTCDate()}日` : '　　　　年　　月　　日'; };
    $('co-letter').value = ['通知書', '', '次の契約を解除します。', '', `契約年月日：${jd(v('co-made'))}`, `商品・サービスの名前：${v('co-item') || '　'}`, `契約金額：${v('co-price') ? `${n0.format(Number(v('co-price')))}円` : '　　　　　円'}`, `会社の名前：${v('co-shop') || '　'}`, '', ...(Number(v('co-paid')) > 0 ? [`支払った代金${n0.format(Number(v('co-paid')))}円を返金してください。`] : []), ...($('co-back').value === 'have' ? ['受け取った商品を引き取ってください。'] : $('co-back').value === 'gave' ? ['引き渡した商品を返してください。'] : []), '', '出した日：　　　　年　　月　　日', '住所：', '氏名：'].join('\n');
  });

  // 18. 割増賃金の目安と、年次有給休暇の日数
  on(['wk-type', 'wk-pay', 'wk-hours', 'wk-over', 'wk-night', 'wk-holi', 'wk-hnight'], () => {
    const m = $('wk-type').value === 'month', p = val('wk-pay', 0, 1e8), h = m ? p / val('wk-hours', 1, 400) : p, o = or0(val('wk-over', 0, 400)), n = or0(val('wk-night', 0, 400)), y = or0(val('wk-holi', 0, 400)), yn = or0(val('wk-hnight', 0, 400)); $('wk-hours').closest('label').hidden = !m;
    const a = Math.min(o, 60) * h * 1.25, b = Math.max(0, o - 60) * h * 1.5, c = n * h * 0.25, d = y * h * 1.35, e = yn * h * 0.25; put('wk-hour', h, n0); put('wk-a', a, n0); put('wk-b', b, n0); put('wk-c', c + e, n0); put('wk-d', d, n0); put('wk-sum', a + b + c + d + e, n0);
    const bad = yn > y; $('wk-warn').hidden = !bad; if (bad) for (const id of ['wk-c', 'wk-sum']) $(id).textContent = '—'; // 休日のうちの深夜が、休日の時間より長いとき
  });
  on(['pl-start', 'pl-days'], () => {
    const TB = { 5: [10, 11, 12, 14, 16, 18, 20], 4: [7, 8, 9, 10, 12, 13, 15], 3: [5, 6, 6, 8, 9, 10, 11], 2: [3, 4, 4, 5, 6, 6, 7], 1: [1, 2, 2, 2, 3, 3, 3] }, L = $('pl-out'), s = day($('pl-start').value); L.textContent = ''; if (!s) { L.append(li(two('働き始めた日を入れてください。', 'はたらきはじめた ひを いれて ください。', 'Enter the day you started work.'))); return; }
    const t = today(); let next = false; TB[$('pl-days').value].forEach((n, i) => { const q = months(s, 6 + i * 12), d = q.getUTCDate() === s.getUTCDate() ? q : plus(q, 1), x = li(dt(d), two(`：${n}日`, `：${n}にち`, `: ${n} days`)); if (i === 6) x.append(two('（その後も1年ごとに同じ日数）', '（その あとも 1ねん ごとに おなじ にっすう）', ' (and the same every year after)')); if (!next && d > t) { next = true; x.className = 'is-now'; x.append(two('　← 次にもらえる日', '　← つぎに もらえる ひ', ' ← next')); } L.append(x); });
  });

  // 19. 医療費控除：（払った額 − 戻った額）−（10万円か、総所得金額等の5％の少ないほう）、上限200万円
  on(['mt-paid', 'mt-back', 'mt-income'], () => { const p = val('mt-paid', 0, 1e9), b = or0(val('mt-back', 0, 1e9)), i = val('mt-income', 0, 1e10), line = Number.isFinite(i) && i < 2e6 ? i * 0.05 : 1e5, r = Math.min(2e6, Math.max(0, p - b - line)); put('mt-line', line, n0); put('mt-res', r, n0); $('mt-say').replaceChildren(!Number.isFinite(p) ? '' : r > 0 ? two('この金額が、税金の計算のもとになる所得から引かれます。戻ってくるお金そのものではありません。', 'この きんがくが、ぜいきんの けいさんの もとに なる しょとく から ひかれます。もどって くる おかね そのものでは ありません。', 'This amount is taken off your taxable income. It is not the money you get back.') : two('この金額では、医療費控除の対象になりません。', 'この きんがくでは、いりょうひ こうじょの たいしょうに なりません。', 'At this amount the deduction does not apply.')); });

  // 20. 年齢・和暦・学校の年
  { const ERA = [['令和', 'れいわ', 'Reiwa', 2018, '2019-05-01', 99], ['平成', 'へいせい', 'Heisei', 1988, '1989-01-08', 31], ['昭和', 'しょうわ', 'Showa', 1925, '1926-12-25', 64], ['大正', 'たいしょう', 'Taisho', 1911, '1912-07-30', 15], ['明治', 'めいじ', 'Meiji', 1867, '1868-01-25', 45]];
    const era = (d) => { const e = ERA.find((x) => iso(d) >= x[4]); if (!e) return null; const y = d.getUTCFullYear() - e[3]; return two(`${e[0]}${y === 1 ? '元' : y}年`, `${e[1]} ${y === 1 ? 'がん' : y}ねん`, `${e[2]} ${y}`); };
    if ($('yr-era')) { ERA.forEach((e, i) => { const o = el('option', '', EN ? e[2] : e[0]); o.value = String(i); if (!EN) o.dataset.kn = e[1]; $('yr-era').append(o); }); if (!$('yr-at').value) $('yr-at').value = iso(today()); }
    on(['yr-birth', 'yr-at'], () => {
      const b = day($('yr-birth').value), a = day($('yr-at').value) || today(), L = $('yr-school'); L.textContent = ''; if (!b || a < b) { show('yr-age'); show('yr-jp'); return; }
      const y = b.getUTCFullYear(), m = b.getUTCMonth() + 1, d = b.getUTCDate(), age = a.getUTCFullYear() - y - (a.getUTCMonth() + 1 < m || (a.getUTCMonth() + 1 === m && a.getUTCDate() < d) ? 1 : 0); show('yr-age', two(`${age}歳`, `${age}さい`, `${age}`)); show('yr-jp', era(b) || '—');
      // 4月2日生まれから翌年4月1日生まれまでが同じ学年
      const s = y + (m < 4 || (m === 4 && d === 1) ? 6 : 7), g = (yy, mm) => { const x = new Date(Date.UTC(yy, mm - 1, mm === 4 ? 1 : 31)); const f = D.createDocumentFragment(); f.append(two(`${yy}年`, `${yy}ねん`, `${yy}`), '（', era(x) || '', '）', two(`${mm}月`, `${mm}がつ`, mm === 4 ? ' Apr' : ' Mar')); return f; };
      for (const [ja, kn, en, i, o] of [['小学校', 'しょうがっこう', 'Elementary school', s, s + 6], ['中学校', 'ちゅうがっこう', 'Junior high school', s + 6, s + 9], ['高校（3年）', 'こうこう（3ねん）', 'High school (3 years)', s + 9, s + 12], ['短大・専門（2年）', 'たんだい・せんもん（2ねん）', 'Two-year college', s + 12, s + 14], ['大学（4年）', 'だいがく（4ねん）', 'University (4 years)', s + 12, s + 16]]) L.append(li(strong(two(ja, kn, en)), '：', g(i, 4), two(' 入学　', ' にゅうがく　', ' start, '), g(o, 3), two(' 卒業', ' そつぎょう', ' graduation')));
    });
    on(['yr-era', 'yr-num'], () => { const e = ERA[Number($('yr-era').value)], n = val('yr-num', 1, 99); show('yr-west', ...(e && Number.isInteger(n) && n <= e[5] ? [two(`西暦${e[3] + n}年`, `せいれき ${e[3] + n}ねん`, String(e[3] + n))] : [])); });
  }

  // 21. 日数・期限
  on(['dy-from', 'dy-to'], () => { const a = day($('dy-from').value), b = day($('dy-to').value); if (!a || !b) { show('dy-n'); show('dy-w'); return; } const n = diff(a, b), k = Math.abs(n); show('dy-n', two(`${k}日${n < 0 ? '前' : '後'}（両方の日を入れると${k + 1}日間）`, `${k}にち ${n < 0 ? 'まえ' : 'ご'}（りょうほうの ひを いれると ${k + 1}にちかん）`, `${k} days ${n < 0 ? 'earlier' : 'later'} (${k + 1} days counting both)`)); show('dy-w', two(`${Math.floor(k / 7)}週間と${k % 7}日`, `${Math.floor(k / 7)}しゅうかんと ${k % 7}にち`, `${Math.floor(k / 7)} weeks and ${k % 7} days`)); });
  on(['dy-base', 'dy-num', 'dy-unit', 'dy-dir'], () => { const b = day($('dy-base').value), n = val('dy-num', 0, 36500), s = $('dy-dir').value === 'b' ? -1 : 1, u = $('dy-unit').value; if (!b || !Number.isInteger(n) || (u !== 'd' && u !== 'w' && n > 1200)) { show('dy-res'); return; } show('dy-res', dt(u === 'd' ? plus(b, s * n) : u === 'w' ? plus(b, s * n * 7) : months(b, s * n * (u === 'y' ? 12 : 1)))); });
  for (const id of ['dy-from', 'dy-base']) if ($(id) && !$(id).value) { $(id).value = iso(today()); $(id).dispatchEvent(new Event('input')); }

  // 22. 貯める・返す
  const span = (n) => { const y = Math.floor(n / 12), m = n % 12; return two(`${y ? `${y}年` : ''}${m || !y ? `${m}か月` : ''}`, `${y ? `${y}ねん ` : ''}${m || !y ? `${m}かげつ` : ''}`, `${y ? `${y} yr ` : ''}${m || !y ? `${m} mo` : ''}`); };
  on(['sv-goal', 'sv-have', 'sv-per'], () => { const g = val('sv-goal', 1, 1e10), h = or0(val('sv-have', 0, 1e10)), p = val('sv-per', 1, 1e9), n = Math.ceil(Math.max(0, g - h) / p); if (!Number.isFinite(n) || n > 1200) { show('sv-n'); show('sv-when'); return; } show('sv-n', span(n)); const d = months(today(), n); show('sv-when', two(`${d.getUTCFullYear()}年${d.getUTCMonth() + 1}月ごろ`, `${d.getUTCFullYear()}ねん ${d.getUTCMonth() + 1}がつ ごろ`, `around ${d.toLocaleDateString('en-US', { timeZone: 'UTC', year: 'numeric', month: 'long' })}`)); });
  on(['ln-bal', 'ln-rate', 'ln-per'], () => {
    const b = val('ln-bal', 1, 1e10), r = val('ln-rate', 0, 100) / 1200, p = val('ln-per', 1, 1e9); for (const id of ['ln-n', 'ln-int', 'ln-all']) show(id); $('ln-say').textContent = ''; if (!Number.isFinite(b * r * p)) return;
    if (p <= b * r) { $('ln-say').append(two('この返済額では、利息にも足りず、残りが減りません。早めに相談してください。', 'この へんさいがくでは、りそくにも たりず、のこりが へりません。はやめに そうだん して ください。', 'This payment does not even cover the interest, so the debt will not shrink. Please ask for help early.')); return; }
    let x = b, n = 0, i = 0; while (x > 0.5 && n < 1200) { const k = x * r; i += k; x = Math.max(0, x + k - p); n++; } if (x > 0.5) { $('ln-say').append(two('100年より長くかかります。', '100ねんより ながく かかります。', 'It would take more than 100 years.')); return; } show('ln-n', span(n)); put('ln-int', i, n0); put('ln-all', b + i, n0);
  });

  // 入力した内容を、ひとつのファイルに残す・読み込む（ボタンを押したときだけ。カード作りの欄は、そちらのボタンで）
  { const sv = $('tk-save'), op = $('tk-open'), say = $('tk-say'); if (sv && op) {
    const F = () => [...D.querySelectorAll('#main input[id], #main select[id], #main textarea[id]')].filter((e) => !e.closest('#pc-app') && e.type !== 'file' && e.id !== 'co-letter' && !e.id.startsWith('tkui-'));
    const boxes = () => [...D.querySelectorAll('input[data-check]')];
    sv.addEventListener('click', () => { const v = {}; for (const e of F()) v[e.id] = e.type === 'checkbox' ? e.checked : e.value; T.download('toolkit-notes.json', JSON.stringify({ app: 'tomoshibi-toolkit', v: 1, fields: v, checks: boxes().map((b) => b.checked) }), 'application/json'); say.replaceChildren(two('保存しました。名前や連絡先も入っているので、置き場所に気をつけてください。', 'ほぞん しました。なまえや れんらくさきも はいって いるので、おきばしょに きを つけて ください。', 'Saved. It may contain names and contacts, so keep it somewhere safe.')); });
    const fi = T.opener('.json,application/json', (t) => { let d; try { d = JSON.parse(t); } catch { d = null; } if (!d || d.app !== 'tomoshibi-toolkit' || d.v !== 1 || !d.fields || typeof d.fields !== 'object' || Array.isArray(d.fields)) { say.replaceChildren(two('このページで保存したファイルではないようです。', 'この ページで ほぞん した ファイルでは ない ようです。', 'This does not look like a file saved from this page.')); return; }
      // ファイルの内容に入れ替える（前に入れていた内容や、別の人のメモが混ざらないように、ファイルに無い欄は空にする）。選ぶ欄は、いまある選択肢だけを使う
      for (const e of F()) { const v = Object.hasOwn(d.fields, e.id) ? d.fields[e.id] : null; if (e.type === 'checkbox') e.checked = v === true; else if (e.tagName === 'SELECT') { if (typeof v === 'string' && [...e.options].some((o) => o.value === v)) e.value = v; else { const d0 = [...e.options].findIndex((o) => o.defaultSelected); e.selectedIndex = Math.max(0, d0); } } else e.value = typeof v === 'string' ? v.slice(0, 5000) : ''; }
      boxes().forEach((b, i) => { b.checked = Array.isArray(d.checks) && d.checks[i] === true; b.dispatchEvent(new Event('change')); });
      for (const x of lists) x.reveal(); for (const e of F()) if (e.id !== 'lg-set') { e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); } say.replaceChildren(two('読み込みました。前に入れていた内容は、ファイルの内容に入れ替わりました。', 'よみこみました。まえに いれて いた ないようは、ファイルの ないように いれかわりました。', 'Opened. What was on the page has been replaced with the contents of the file.')); });
    sv.after(fi); op.addEventListener('click', () => fi.click());
  } }
})();
