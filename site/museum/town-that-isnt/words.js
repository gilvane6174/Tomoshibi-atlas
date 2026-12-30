// 存在しない街（毒の棟 P-08）で、ギミックや自動で出てくる言葉。直すときは、このファイルだけを直せばよい（動きのプログラム scene.js は、さわらなくてよい）。
// ・1行が1つの言葉。ja が日本語、en が英語。両方そろえる。足すときは行を足す。消すときは行を消す（どの組も、1つ以上は残す）
// ・毒の棟の、少し不穏な部屋です。特定の人や団体、実在の事件を思わせる言葉、死や自分を傷つけることを思わせる言葉、ほかの人の歌詞や詩は書かない
// ・絵の中に描くので、短く（日本語は12文字くらい、英語は25文字くらいまで）
// ・HTML は使えない（文字としてそのまま出る）。直したら npm test を通す
window.MU_WORDS = {
  // ときどき浮かんで、溶けて消える、人生を問う言葉。main が大きい字、sub がまわりの小さい字
  ask: [
    { ja: { main: '生きる意味', sub: ['何故', '何処まで'] }, en: { main: 'MEANING OF LIFE', sub: ['why', 'how far'] } },
    { ja: { main: '何者', sub: ['誰', '未だ'] }, en: { main: 'WHO AM I', sub: ['nobody', 'still'] } },
    { ja: { main: '空虚', sub: ['虚ろ'] }, en: { main: 'EMPTINESS', sub: ['hollow'] } },
    { ja: { main: '本当の自分', sub: ['仮面', '何処'] }, en: { main: 'THE REAL ME', sub: ['where', 'mask'] } },
    { ja: { main: '誰のために', sub: ['己'] }, en: { main: 'FOR WHOM', sub: ['for me?'] } },
    { ja: { main: '存在理由', sub: ['無', '未だ'] }, en: { main: 'REASON TO EXIST', sub: ['none', 'yet'] } },
    { ja: { main: '虚無', sub: ['無'] }, en: { main: 'NOTHINGNESS', sub: ['void'] } },
    { ja: { main: '孤独', sub: ['独り', '此処'] }, en: { main: 'ALONE', sub: ['always', 'here'] } },
    { ja: { main: '諸行無常', sub: ['儚'] }, en: { main: 'NOTHING LASTS', sub: ['even this'] } },
    { ja: { main: '選ばなかった人生', sub: ['もう一人の私'] }, en: { main: 'THE LIFE NOT CHOSEN', sub: ['other me'] } },
    { ja: { main: '幸福とは', sub: ['何時'] }, en: { main: 'WHAT IS HAPPINESS', sub: ['when'] } },
    { ja: { main: '帰る場所', sub: ['路'] }, en: { main: 'A PLACE TO RETURN', sub: ['no road'] } },
  ],
};
