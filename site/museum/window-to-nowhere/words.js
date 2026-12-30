// 世界のどこかの窓辺（毒の棟 P-04）で、ギミックや自動で出てくる言葉。直すときは、このファイルだけを直せばよい（動きのプログラム scene.js は、さわらなくてよい）。
// ・1行が1つの言葉。ja が日本語、en が英語。両方そろえる。足すときは行を足す。消すときは行を消す（どの組も、1つ以上は残す）
// ・毒の棟の、少し不穏な部屋です。特定の人や団体、実在の事件を思わせる言葉、死や自分を傷つけることを思わせる言葉、ほかの人の歌詞や詩は書かない
// ・絵の中に描くので、短く（日本語は12文字くらい、英語は25文字くらいまで）
// ・HTML は使えない（文字としてそのまま出る）。直したら npm test を通す
window.MU_WORDS = {
  // ガラスの曇りに書かれる短い言葉（どれか一つが、ばらばらに出る。少し前に出た言葉は避ける）
  glass: [
    { ja: 'みてたよ', en: 'I SAW YOU' },
    { ja: 'なかにいれて', en: 'LET ME IN' },
    { ja: 'こっちみて', en: 'LOOK AT ME' },
    { ja: 'うしろにいる', en: 'BEHIND YOU' },
    { ja: 'あけて', en: 'OPEN UP' },
    { ja: 'おかえり', en: 'WELCOME HOME' },
    { ja: 'まだおきてる？', en: 'STILL AWAKE?' },
    { ja: 'しってるよ', en: 'I KNOW' },
    { ja: 'ここ、さむい', en: 'IT IS COLD HERE' },
    { ja: 'なまえよんで', en: 'SAY MY NAME' },
    { ja: 'もういっかい', en: 'ONCE MORE' },
    { ja: 'ずっといっしょ', en: 'ALWAYS TOGETHER' },
    { ja: 'めがあったね', en: 'OUR EYES MET' },
    { ja: 'わすれないで', en: 'DON’T FORGET ME' },
    { ja: 'あしたもくるね', en: 'SEE YOU TOMORROW' },
    { ja: 'かおみせて', en: 'SHOW ME YOUR FACE' },
    { ja: 'だれといるの', en: 'WHO IS WITH YOU' },
    { ja: 'そこにすわって', en: 'SIT RIGHT THERE' },
    { ja: 'ないてるの？', en: 'ARE YOU CRYING?' },
    { ja: 'ねえ', en: 'HEY' },
    { ja: 'へんじして', en: 'ANSWER ME' },
    { ja: 'わらって', en: 'SMILE' },
    { ja: 'ひとりたりない', en: 'ONE IS MISSING' },
    { ja: 'つめたいね', en: 'SO COLD' },
    { ja: 'まだいるよ', en: 'STILL HERE' },
    { ja: 'まばたきした', en: 'YOU BLINKED' },
    { ja: 'あそぼ', en: 'PLAY WITH ME' },
    { ja: 'おなじかお', en: 'SAME FACE' },
  ],
};
