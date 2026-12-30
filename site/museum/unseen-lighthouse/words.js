// 誰にも届かない灯台（静寂の棟 S-03）で、ギミックや自動で出てくる言葉。直すときは、このファイルだけを直せばよい（動きのプログラム scene.js は、さわらなくてよい）。
// ・1行が1つの言葉。ja が日本語、en が英語。両方そろえる。足すときは行を足す。消すときは行を消す（どの組も、1つ以上は残す）
// ・静寂の棟の、休むための部屋です。特定の人や団体、実在の事件を思わせる言葉、死や自分を傷つけることを思わせる言葉、ほかの人の歌詞や詩は書かない
// ・1行は短く（日本語は35文字くらいまで）
// ・HTML は使えない（文字としてそのまま出る）。直したら npm test を通す
window.MU_WORDS = {
  // 灯台守の部屋の机の日誌（触れるたびに、次の日の一行）
  log: [
    { ja: '十一月三日。凪。月が明るく、光の中を船が二隻とおった。', en: 'Nov 3. Calm sea. A bright moon; two ships passed in the light.' },
    { ja: '風は西から。夕方、カモメが一羽、手すりでしばらく休んでいった。', en: 'Wind from the west. At dusk a gull rested on the rail for a while.' },
    { ja: '灯油を足して、ガラスを拭いた。星のよく見える夜。', en: 'Topped up the oil and wiped the glass. A good night for stars.' },
    { ja: '沖の船が一度だけ、光を返してくれた。', en: 'A ship far out flashed its light back at me, once.' },
    { ja: '今日は誰も来なかった。それでも、灯はともす。', en: 'No one came today. I lit the lamp all the same.' },
    { ja: '霧。霧の中で、光はゆっくり歩くように回る。', en: 'Fog. In fog the beam turns slowly, as if it were walking.' },
    { ja: '紅茶をいれた。湯気で窓のすみが少しくもった。', en: 'Made tea. The steam clouded a corner of the window.' },
    { ja: '波の音を数えていたら、眠くなった。', en: 'I counted the waves until I grew sleepy.' },
    { ja: '流れ星をひとつ見た。願いごとは、書かないでおく。', en: 'One shooting star. I will not write down the wish.' },
    { ja: '夜明けまで、あと四時間。今夜も灯はよく回っている。', en: 'Four hours to dawn. The light is turning well tonight.' },
  ],
  // 下の小さな家の食卓（触れるたびに、次の一行）
  home: [
    { ja: 'ちょうど、火からおろしたところです。急がなくて大丈夫。', en: 'It has only just come off the heat. There is no hurry.' },
    { ja: 'パンは、少し厚めに切ってあります。', en: 'The bread is sliced a little thick.' },
    { ja: '机に、書き置きがひとつ。「お好きな席へ、どうぞ」', en: 'A note on the table: “Sit wherever you like.”' },
    { ja: 'おかわりも、たっぷりあります。', en: 'There is plenty more in the pot.' },
    { ja: '牛乳は、飲みごろの温かさです。', en: 'The milk is just warm enough.' },
    { ja: '残しても、だれも気にしません。', en: 'You can leave some. No one will mind.' },
    { ja: 'りんごのパイは、あとの楽しみに。', en: 'The pie can wait until later.' },
  ],
};
