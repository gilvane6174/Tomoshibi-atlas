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
      || (w === '家庭' && /[母父]子$/u.test(prev))
      || (/^込/u.test(w) && /[きしちみり]$/u.test(prev)) // 「巻き／込まれた」と分けない
      || (KANA.test(w) && !(w === 'かも' && prev.length > 4) && !/[、。・）」』】]$/u.test(prev) && !(w.length > 2 && /[をは]$/u.test(prev)))
      || (/^[一-鿿々]$/u.test(w) && /[一-鿿々ァ-ヶー0-9０-９]$/u.test(prev))
      || (/^[^ぁ-ゖァ-ヶ一-鿿（「『【]/u.test(w) && /[!-~＃]$/u.test(prev))
      || (/^[一-鿿]/u.test(w) && /[0-9０-９]$/u.test(prev))
      || /＃$/u.test(prev)
    );
    if (join) out[out.length - 1] += w; else out.push(w);
  }
  return out;
}

// 数と単位の間、カタカナの言葉の途中では分けない
const cuts = (a, b) => (/[0-9０-９億万]$/u.test(a) && /^[年月日時分秒円回人件号％%]/u.test(b))
  || (/(?:^|[^ァ-ヶー])[ァ-ヶー]{1,2}$/u.test(a) && /^[ァ-ヶー]/u.test(b))
  || (/[ァ-ヶー]$/u.test(a) && /^[ァ-ヶー]{1,2}(?:[^ァ-ヶー]|$)/u.test(b));
// 文の終わりで、分けずに置くひとまとまり。4・5文字を先に探し、無ければ3〜7文字（「対策」」「事務所です。」など）。それより長いものは、前の行が大きく余るので付けない。無ければ空
export function tailOf(text) {
  const lists = [phrases(text), words(text)];
  for (const [min, max] of [[4, 5], [3, 7]]) {
    for (const list of lists) {
      let t = '';
      for (let i = list.length - 1; i > 0 && t.length < min; i--) t = list[i] + t;
      if (t.length >= min && t.length <= max && !SMALL.test(t) && !CLOSE.test(t) && !cuts(text.slice(0, -t.length), t)) return t;
    }
  }
  return '';
}

// 「家庭）の」「保証」を」のように、かっこの後の助詞が次の行の頭に来ないように、まとめて置く短い文節
export const stick = (p) => p.length <= 8 && /[）」』】][ぁ-ゖ]/u.test(p);

const JA_END = /[ぁ-ゖァ-ー々一-鿿、。（）「」！？]$/u;
export function keepTail(e) {
  const text = e.textContent;
  if (e.childElementCount || text.length < 9 || !JA_END.test(text)) return e;
  if (/^H[1-4]$/.test(e.tagName)) {
    const list = phrases(text);
    if (list.length < 2) return e;
    const s = document.createElement('span');
    s.className = 'ph';
    list.forEach((p, i) => {
      if (i) s.append(document.createElement('wbr'));
      if (!stick(p)) return s.append(p);
      const b = document.createElement('span');
      b.className = 'nb';
      b.textContent = p;
      s.append(b);
    });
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
