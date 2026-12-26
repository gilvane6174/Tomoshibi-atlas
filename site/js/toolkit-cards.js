// ともしび道具箱：財布サイズの紙カードの、大きさ・色・枚数・印刷するかどうか（保存や送信はしない）
(function () {
  'use strict';
  const D = document, T = window.TK, box = D.querySelector('.tk-cards'); if (!T || !box) return;
  const { EN, el, two, btn } = T, cards = [...box.querySelectorAll('.tk-card')];
  const SIZE = [['88x0', 'いつもの大きさ（横88mm）', 'いつもの おおきさ（よこ 88mm）', 'Usual (88 mm wide)'], ['91x55', '名刺 91×55mm', 'めいし 91×55mm', 'Business card 91×55 mm'], ['86x54', '免許証・診察券 86×54mm', 'めんきょしょう 86×54mm', 'ID card 86×54 mm'], ['74x105', 'A7たて 74×105mm', 'A7 たて 74×105mm', 'A7 portrait 74×105 mm'], ['105x74', 'A7よこ 105×74mm', 'A7 よこ 105×74mm', 'A7 landscape 105×74 mm'], ['105x148', 'A6たて 105×148mm', 'A6 たて 105×148mm', 'A6 portrait 105×148 mm'], ['95x170', '手帳にはさむ 95×170mm', 'てちょうに はさむ 95×170mm', 'Planner 95×170 mm'], ['free', '数字で決める', 'すうじで きめる', 'Enter numbers']];
  const NEW = () => ({ w: 88, h: 0, bg: '#ffffff', fg: '#222222', fs: 11, copies: 1, print: true }), S = new Map(), UI = new Map();
  const note = el('p', 'item-meta tk-cnote'), count = () => { const n = cards.reduce((a, c) => a + (S.get(c).print ? S.get(c).copies : 0), 0); note.replaceChildren(two(`印刷するカードは合計${n}枚です。書くことが多くて入りきらないときは、縦に伸びます。`, `いんさつ する カードは ごうけい ${n}まい です。かく ことが おおくて はいりきらない ときは、たてに のびます。`, `${n} cards will be printed. A card grows taller if its fields do not fit.`)); };
  const paint = (c) => { const s = S.get(c); for (const [k, v] of [['--tc-w', `${s.w}mm`], ['--tc-h', s.h ? `${s.h}mm` : '0'], ['--tc-bg', s.bg], ['--tc-fg', s.fg], ['--tc-fs', `${s.fs}px`]]) c.style.setProperty(k, v); c.classList.toggle('is-color', s.bg !== '#ffffff' || s.fg !== '#222222'); c.classList.toggle('is-off', !s.print); count(); };
  const sync = (c) => { const s = S.get(c), u = UI.get(c), k = `${s.w}x${s.h}`; u.size.set(SIZE.some((x) => x[0] === k) ? k : 'free'); u.w.set(s.w); u.h.set(s.h || null); u.bg.set(s.bg); u.fg.set(s.fg); u.fs.set(s.fs); u.copies.set(s.copies); u.print.set(s.print); };
  for (const c of cards) {
    S.set(c, NEW()); const s = () => S.get(c), set = (o) => { Object.assign(s(), o); paint(c); sync(c); }, u = {}; UI.set(c, u);
    u.print = T.check(['このカードを印刷する', 'この カードを いんさつ する', 'Print this card'], true, (v) => set({ print: v }));
    u.size = T.select(['大きさ', 'おおきさ', 'Size'], SIZE, '88x0', (v) => { if (v === 'free') { u.size.set('free'); u.w.input.focus(); return; } const [w, h] = v.split('x').map(Number); set({ w, h }); });
    u.w = T.number(['横幅（mm）', 'よこはば（mm）', 'Width (mm)'], 50, 190, 1, 88, (v) => set({ w: v || 88 })); u.h = T.number(['縦幅（mm。空なら自動）', 'たてはば（mm。からなら じどう）', 'Height (mm, blank = automatic)'], 30, 270, 1, null, (v) => set({ h: v || 0 }));
    u.copies = T.number(['枚数', 'まいすう', 'Copies'], 1, 30, 1, 1, (v) => set({ copies: Math.round(v || 1) })); u.fs = T.number(['文字の大きさ', 'もじの おおきさ', 'Text size'], 8, 24, 1, 11, (v) => set({ fs: v || 11 }));
    u.bg = T.color(['背景の色', 'はいけいの いろ', 'Background'], T.BG, '#ffffff', (v) => set({ bg: v })); u.fg = T.color(['文字の色', 'もじの いろ', 'Text color'], T.FG, '#222222', (v) => set({ fg: v }));
    const all = btn('pc-act', two('全部のカードに同じ見た目を使う', 'ぜんぶの カードに おなじ みためを つかう', 'Use this look for every card')); all.addEventListener('click', () => { const { print, copies, ...k } = s(); for (const x of cards) { Object.assign(S.get(x), k); paint(x); sync(x); } });
    const p = el('details', 'tk-cset sv-print', el('summary', '', two('大きさ・色・枚数を選ぶ', 'おおきさ・いろ・まいすうを えらぶ', 'Size, colors and copies')), el('div', 'tk-cgrid', u.size.box, u.w.box, u.h.box, u.copies.box, u.fs.box, u.bg.box, u.fg.box, all)); c.append(u.print.box, p); u.print.box.classList.add('sv-print', 'tk-conoff');
  }
  box.after(note); for (const c of cards) paint(c);
  const uncopy = () => { for (const k of box.querySelectorAll('.tk-copy')) k.remove(); };
  window.addEventListener('beforeprint', () => { uncopy(); for (const c of cards) { let at = c; for (let n = 1; S.get(c).print && n < S.get(c).copies; n++) { const k = c.cloneNode(true), a = c.querySelectorAll('input[type="text"]'); k.classList.add('tk-copy'); k.setAttribute('aria-hidden', 'true'); k.querySelectorAll('input[type="text"]').forEach((x, i) => { x.value = a[i].value; }); for (const x of k.querySelectorAll('[id]')) x.removeAttribute('id'); at.after(k); at = k; } } });
  window.addEventListener('afterprint', uncopy);
})();
