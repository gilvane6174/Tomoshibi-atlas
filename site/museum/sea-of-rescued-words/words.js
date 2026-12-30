// 言葉を救う海（毒の棟 P-03）で、ギミックや自動で出てくる言葉。直すときは、このファイルだけを直せばよい（動きのプログラム scene.js は、さわらなくてよい）。
// ・1行が1つの言葉。ja が日本語、en が英語。両方そろえる。足すときは行を足す。消すときは行を消す（どの組も、1つ以上は残す）
// ・毒の棟の、少し不穏な部屋です。特定の人や団体、実在の事件を思わせる言葉、死や自分を傷つけることを思わせる言葉、ほかの人の歌詞や詩は書かない
// ・絵の中に描くので、短く（日本語は12文字くらい、英語は25文字くらいまで）
// ・HTML は使えない（文字としてそのまま出る）。直したら npm test を通す
window.MU_WORDS = {
  // はじめに、海へ自然に流れてくる言葉（上から順に出る）
  auto: [
    { ja: '言えなかったありがとう', en: 'the thank-you I never said' },
    { ja: '返さなかった手紙', en: 'a letter left unanswered' },
    { ja: '開かなかった通知', en: 'a notification I never opened' },
    { ja: '既読のままの夜', en: 'read, but never replied' },
    { ja: '信じかけたうわさ', en: 'a rumour I almost believed' },
    { ja: '午前三時に流し見たニュース', en: 'the news I scrolled past at 3 a.m.' },
  ],
  // 流れてくる瓶の中の紙に書いてある言葉（どれか一つが、ばらばらに出る）
  bottle: [
    { ja: 'まだ、ここにいます', en: 'I am still here.' },
    { ja: '返事は、いりません', en: 'No need to reply.' },
    { ja: 'あなたの声で、読んでください', en: 'Please read this in your own voice.' },
  ],
  // 「流す」の欄で選べる言葉（上から順にめくれる）
  say: [
    { ja: 'ごめんね', en: 'I’m sorry' },
    { ja: 'ありがとう', en: 'Thank you' },
    { ja: '本当は、さみしかった', en: 'I was lonely, really' },
    { ja: 'いてくれて、うれしかった', en: 'I’m glad you were there' },
    { ja: 'ちゃんと聞いていたよ', en: 'I was listening' },
    { ja: '返事が遅くなって、ごめん', en: 'Sorry I’m so late to reply' },
    { ja: '元気でいてね', en: 'I hope you’re well' },
    { ja: 'また会いたい', en: 'I want to see you again' },
    { ja: 'あの日々が、好きだった', en: 'I loved those days' },
    { ja: 'うまく言えなかった', en: 'I couldn’t say it well' },
    { ja: 'おやすみ', en: 'Good night' },
    { ja: 'おかえり', en: 'Welcome home' },
  ],
};
