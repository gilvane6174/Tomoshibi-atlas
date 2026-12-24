// 日本語の題名の最後の4文字をひとまとまりにして、1〜2文字だけが次の行に残る改行を防ぐ（文字は変えない）。
// ページの本文は、組み立てのときに同じ処理をしている（scripts/lib/tail.mjs）。
const TAIL = /^(.{5,}[ぁ-ゖァ-ー々一-鿿、。（）「」！？])([ぁ-ゖァ-ー々一-鿿、。（）「」！？0-9]{4})$/su;
export function keepTail(e) {
  const m = TAIL.exec(e.textContent);
  if (!m || e.childElementCount) return e;
  const s = document.createElement('span');
  s.className = 'nb';
  s.textContent = m[2];
  e.replaceChildren(m[1], s);
  return e;
}
