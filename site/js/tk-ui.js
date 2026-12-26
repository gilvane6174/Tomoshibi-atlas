// ともしび道具箱：画面を作るための小さな部品（ほかの道具箱のプログラムから使う）
// 安全のため：外部への通信も、ブラウザへの保存もしない。画面は createElement と textContent だけで作る
(function () {
  'use strict';
  const D = document, EN = D.documentElement.lang === 'en';
  const el = (t, c, ...k) => { const e = D.createElement(t); if (c) e.className = c; for (const x of k) if (x != null) e.append(x); return e; };
  // 漢字・ひらがな・英語の3つを持つ文字
  const two = (ja, kn, en) => { const f = D.createDocumentFragment(); if (EN) f.append(en); else if (ja === kn) f.append(ja); else f.append(el('span', 'kana-std', ja), el('span', 'kana-alt', kn)); return f; };
  const btn = (c, ...k) => { const b = el('button', c, ...k); b.type = 'button'; return b; };
  const clamp = (v, a, b, d) => { const n = Number(v); return v !== '' && v != null && Number.isFinite(n) ? Math.min(b, Math.max(a, n)) : d; };
  const hex = (v, d) => (/^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : d);
  const BG = [['#ffffff', '白', 'しろ', 'White'], ['#fff8e1', 'クリーム', 'クリーム', 'Cream'], ['#fff0a8', '黄', 'きいろ', 'Yellow'], ['#ffe3c2', '橙', 'だいだい', 'Orange'], ['#fde3e0', '桃', 'もも', 'Pink'], ['#ece4f6', '紫', 'むらさき', 'Purple'], ['#dff0fa', '水色', 'みずいろ', 'Light blue'], ['#e2f3df', '緑', 'みどり', 'Green'], ['#eeeeee', '灰', 'はいいろ', 'Grey'], ['#1d1d1d', '黒', 'くろ', 'Black']];
  const FG = [['#222222', '黒', 'くろ', 'Black'], ['#1f3a5f', '紺', 'こん', 'Navy'], ['#1f5132', '深緑', 'ふかみどり', 'Dark green'], ['#a12622', '赤', 'あか', 'Red'], ['#5b3a1e', '茶', 'ちゃいろ', 'Brown'], ['#5a2f7a', '紫', 'むらさき', 'Purple'], ['#ffffff', '白', 'しろ', 'White']];
  // 文字と背景の明るさの比（4.5より小さいと読みにくい）
  const lum = (h) => { const p = [1, 3, 5].map((i) => { const c = parseInt(h.slice(i, i + 2), 16) / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }); return 0.2126 * p[0] + 0.7152 * p[1] + 0.0722 * p[2]; };
  const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  // 選ぶ欄の中の文字も、「ひらがなで よむ」に合わせて入れ替える
  const box = D.querySelector('[data-kana-box]'), kana = () => { const on = !!box && box.classList.contains('kana-on'); for (const o of D.querySelectorAll('option[data-kn]')) { if (!o.dataset.ja) o.dataset.ja = o.textContent; o.textContent = on ? o.dataset.kn : o.dataset.ja; } };
  if (box && !EN) new MutationObserver(kana).observe(box, { attributes: true, attributeFilter: ['class'] });
  let uid = 0;
  const wrap = (label, input) => { const l = el('label', 'tk-f', el('span', 'tk-fl', two(...label)), input); input.id = input.id || `tkui-${++uid}`; l.htmlFor = input.id; return l; };
  function select(label, opts, val, on) {
    const s = el('select');
    for (const [v, ja, kn, en] of opts) { const o = el('option', '', EN ? en : ja); o.value = String(v); if (kn && !EN) o.dataset.kn = kn; s.append(o); }
    s.value = String(val); s.addEventListener('change', () => on(s.value)); return { box: wrap(label, s), set: (v) => { s.value = String(v); }, input: s };
  }
  function number(label, min, max, step, val, on) {
    const i = el('input'); i.type = 'number'; i.inputMode = 'decimal'; i.min = min; i.max = max; i.step = step; i.autocomplete = 'off'; i.value = val == null ? '' : val;
    i.addEventListener('input', () => on(i.value === '' ? null : clamp(i.value, min, max, null))); return { box: wrap(label, i), set: (v) => { if (D.activeElement !== i) i.value = v == null ? '' : v; }, input: i };
  }
  // 色：見本のボタンと、好きな色を選ぶ欄
  function color(label, list, val, on) {
    const g = el('div', 'tk-sw'), all = [], pick = el('input', 'tk-pick'); g.setAttribute('role', 'group'); g.setAttribute('aria-label', EN ? label[2] : label[0]);
    const mark = (v) => { for (const b of all) b.setAttribute('aria-pressed', String(b.dataset.v === v)); pick.value = v; };
    for (const [v, ja, , en] of list) { const b = btn('tk-chip'); b.dataset.v = v; b.style.backgroundColor = v; b.setAttribute('aria-label', EN ? en : ja); b.title = EN ? en : ja; b.addEventListener('click', () => { mark(v); on(v); }); all.push(b); g.append(b); }
    pick.type = 'color'; pick.setAttribute('aria-label', EN ? `${label[2]}: any colour` : `${label[0]}：好きな色`); pick.addEventListener('input', () => { mark(pick.value); on(pick.value); });
    g.append(pick); mark(val); return { box: el('div', 'tk-f tk-fc', el('span', 'tk-fl', two(...label)), g), set: mark };
  }
  function check(label, val, on) {
    const i = el('input'); i.type = 'checkbox'; i.checked = val; i.autocomplete = 'off'; i.addEventListener('change', () => on(i.checked));
    const l = el('label', 'tk-ck', i, el('span', '', two(...label))); return { box: l, set: (v) => { i.checked = v; }, input: i };
  }
  function download(name, text, type) {
    const url = URL.createObjectURL(new Blob([text], { type: `${type};charset=utf-8` })), a = el('a'); a.href = url; a.download = name; D.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 20000);
  }
  // ファイルを選んで、中の文字を読む（この端末の中だけ）
  function opener(accept, on) {
    const i = el('input'); i.type = 'file'; i.accept = accept; i.hidden = true; i.addEventListener('change', async () => { const f = i.files[0]; i.value = ''; if (f && f.size < 40e6) { try { on(await f.text()); } catch { on(''); } } else if (f) on(''); }); return i;
  }
  window.TK = Object.freeze({ EN, el, two, btn, clamp, hex, BG, FG, contrast, select, number, color, check, download, opener });
})();
