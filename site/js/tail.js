// 日本語の改行を、言葉の途中で折れないようにする（文字は変えない）。
// 見出しは文節の切れ目だけで折り返し、本文は文の終わりのひとまとまりが、1〜2文字だけ次の行に残らないようにする。
// ページの本文は、組み立てのときに同じ処理をしている（scripts/lib/tail.mjs）。
const seg = typeof Intl === 'object' && Intl.Segmenter ? new Intl.Segmenter('ja', { granularity: 'word' }) : null;
const KANA = /^[ぁ-ゖー]+$/u;
const CLOSE = /^[、。，．・：；！？）」』】〕〉》…～〜ー％%／/]/u;
const OPEN = /[（「『【〔〈《]$/u;
const SMALL = /^[ぁぃぅぇぉっゃゅょゎァィゥェォッャュョヮーんン]/u;
const KATA = /^[ァ-ヶー]+$/u; // 「スマ／ホ」「パス／キー」のように、カタカナの言葉を分けない
const ALONE = /^[方人]$/u; // 「探し／方」「している／人」のように、1文字だけを次の行に残さない
const words = (text) => (seg ? [...seg.segment(text)].map((x) => x.segment) : [text]);

// 文節に分ける：助詞や送りがなは前の言葉につけ、かっこは中の言葉につける
export function phrases(text) {
  const out = [];
  for (const w of words(text)) {
    const prev = out[out.length - 1];
    const join = prev !== undefined && (
      OPEN.test(prev) || ALONE.test(w) || /っ$/u.test(prev) || (/その$/u.test(prev) && /^[0-9]/u.test(w))
      || (KATA.test(w) && KATA.test(prev) && prev.length + w.length <= 8)
      || (/[）」』】]$/u.test(prev) && KANA.test(w) && w.length <= 2)
      || /^（?[おご一-鿿]$/u.test(prev) || CLOSE.test(w) || SMALL.test(w) || /^\s/u.test(w)
      || (KANA.test(w) && !/[、。・）」』】]$/u.test(prev) && !(w.length > 2 && /[をは]$/u.test(prev)))
      || (/^[一-鿿々]$/u.test(w) && /[一-鿿々ァ-ヶー0-9０-９]$/u.test(prev))
      || (/^[^ぁ-ゖァ-ヶ一-鿿（「『【]/u.test(w) && /[!-~＃]$/u.test(prev))
      || (/^[一-鿿]/u.test(w) && /[0-9０-９]$/u.test(prev))
      || /＃$/u.test(prev)
    );
    if (join) out[out.length - 1] += w; else out.push(w);
  }
  return out;
}

// 文の終わりで、分けずに置くひとまとまり（4・5文字）。長いまとまりは、前の行が大きく余るので付けない。無ければ空
export function tailOf(text) {
  for (const list of [phrases(text), words(text)]) {
    let t = '';
    for (let i = list.length - 1; i > 0 && t.length < 4; i--) t = list[i] + t;
    if (t.length >= 4 && t.length <= 5 && !SMALL.test(t) && !CLOSE.test(t)) return t;
  }
  return '';
}

const JA_END = /[ぁ-ゖァ-ー々一-鿿、。（）「」！？]$/u;
export function keepTail(e) {
  const text = e.textContent;
  if (e.childElementCount || text.length < 9 || !JA_END.test(text)) return e;
  if (/^H[1-4]$/.test(e.tagName)) {
    const list = phrases(text);
    if (list.length < 2) return e;
    const s = document.createElement('span');
    s.className = 'ph';
    list.forEach((p, i) => s.append(...(i ? [document.createElement('wbr'), p] : [p])));
    e.replaceChildren(s);
    return e;
  }
  const t = tailOf(text);
  if (!t || text.length < t.length + 3) return e;
  const s = document.createElement('span');
  s.className = 'nb';
  s.textContent = t;
  e.replaceChildren(text.slice(0, -t.length), s);
  return e;
}
