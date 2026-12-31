// 「今日の読書のすすめ」。青空文庫で読める作品を、1日ごとに1つすすめる（今日の世界：today）。
// ・載せるのは、権利の切れた作品だけ。青空文庫の公式の図書カード・作家別の一覧で、題・作者・作品の番号を確かめたもの（2026-12-31）
// ・本文はのせない。図書カードへのリンクだけ。ひとことの紹介は、このサイトが書いた文
// ・外部への通信も、保存もしない。どの作品になるかは、日付だけで決まる（だれが見ても、その日は同じ）
// 作品を足すとき：WORKS に1行足し、同じ URL を scripts/allowed-sources.json の pageLinks にも足す（許可リストが先。運用者が決める）
import { dayNo, el, say } from './night.js';
const EN = typeof document !== 'undefined' && document.documentElement.lang === 'en';
// 作者：[名前, 読み, 英語]
const WHO = {
  kenji: ['宮沢賢治', 'みやざわ けんじ', 'Miyazawa Kenji'], akutagawa: ['芥川龍之介', 'あくたがわ りゅうのすけ', 'Akutagawa Ryunosuke'], soseki: ['夏目漱石', 'なつめ そうせき', 'Natsume Soseki'],
  torahiko: ['寺田寅彦', 'てらだ とらひこ', 'Terada Torahiko'], nankichi: ['新美南吉', 'にいみ なんきち', 'Niimi Nankichi'], mimei: ['小川未明', 'おがわ みめい', 'Ogawa Mimei'],
  ukichiro: ['中谷宇吉郎', 'なかや うきちろう', 'Nakaya Ukichiro'], dazai: ['太宰治', 'だざい おさむ', 'Dazai Osamu'], ogai: ['森鴎外', 'もり おうがい', 'Mori Ogai'],
  takeo: ['有島武郎', 'ありしま たけお', 'Arishima Takeo'], ranpo: ['江戸川乱歩', 'えどがわ らんぽ', 'Edogawa Ranpo'], motojiro: ['梶井基次郎', 'かじい もとじろう', 'Kajii Motojiro'],
  andersen: ['アンデルセン／矢崎源九郎 訳', 'アンデルセン／やざき げんくろう やく', 'H. C. Andersen, translated into Japanese by Yazaki Genkuro'],
};
const TALE = ['童話', 'どうわ', 'Children’s tale'], STORY = ['小説', 'しょうせつ', 'Story'], ESSAY = ['随筆', 'ずいひつ', 'Essay'];
// 作品：[作者, 図書カードの URL（検査が読めるように、組み立てずに全部書く）, 種類, 題, 題の読み, 題の英語, 紹介, 紹介の読み, 紹介の英語, 長い作品なら 1]
export const WORKS = [
  ['kenji', 'https://www.aozora.gr.jp/cards/000081/card43754.html', TALE, '注文の多い料理店', 'ちゅうもんの おおい りょうりてん', 'The Restaurant of Many Orders', '山で道に迷った二人の紳士が見つけた、少しふしぎな西洋料理店のお話。', 'やまで みちに まよった ふたりの しんしが みつけた、すこし ふしぎな せいよう りょうりてんの おはなし。', 'Two gentlemen lost in the hills come upon a rather strange restaurant.'],
  ['kenji', 'https://www.aozora.gr.jp/cards/000081/card470.html', TALE, 'セロ弾きのゴーシュ', 'セロひきの ゴーシュ', 'Gauche the Cellist', '上手にひけないセロ弾きのところへ、夜ごと動物たちがたずねてきます。', 'じょうずに ひけない セロひきの ところへ、よごと どうぶつたちが たずねて きます。', 'Night after night, animals come to visit a cellist who cannot play well.'],
  ['kenji', 'https://www.aozora.gr.jp/cards/000081/card43752.html', TALE, 'どんぐりと山猫', 'どんぐりと やまねこ', 'The Acorns and the Wildcat', '山猫から届いたおかしなはがき。どんぐりたちの、にぎやかな裁判が始まります。', 'やまねこから とどいた おかしな はがき。どんぐりたちの、にぎやかな さいばんが はじまります。', 'An odd postcard from a wildcat leads a boy to a noisy trial among acorns.'],
  ['kenji', 'https://www.aozora.gr.jp/cards/000081/card456.html', TALE, '銀河鉄道の夜', 'ぎんが てつどうの よる', 'Night on the Galactic Railroad', '星まつりの夜、少年は友だちと、銀河を走る汽車に乗ります。', 'ほしまつりの よる、しょうねんは ともだちと、ぎんがを はしる きしゃに のります。', 'On the night of the star festival, a boy and his friend ride a train through the Milky Way.', 1],
  ['kenji', 'https://www.aozora.gr.jp/cards/000081/card459.html', TALE, '双子の星', 'ふたごの ほし', 'The Twin Stars', '小さなお宮にすむ双子の星が、銀笛を吹く空のお話。', 'ちいさな おみやに すむ ふたごの ほしが、ぎんてきを ふく そらの おはなし。', 'Twin stars live in small palaces in the sky and play silver flutes.'],
  ['kenji', 'https://www.aozora.gr.jp/cards/000081/card43757.html', TALE, '水仙月の四日', 'すいせんづきの よっか', 'The Fourth of the Narcissus Month', '雪の野原で、雪童子と雪狼が吹雪を起こす日のお話。', 'ゆきの のはらで、ゆきわらすと ゆきおいのが ふぶきを おこす ひの おはなし。', 'A day when the snow-child and the snow-wolves raise a blizzard over the fields.'],
  ['kenji', 'https://www.aozora.gr.jp/cards/000081/card43756.html', TALE, '月夜のでんしんばしら', 'つきよの でんしんばしら', 'Telegraph Poles on a Moonlit Night', '月の夜、線路のわきの電信柱が、列をつくって歩きだします。', 'つきの よる、せんろの わきの でんしんばしらが、れつを つくって あるきだします。', 'On a moonlit night, the poles beside the railway begin to march in line.'],
  ['kenji', 'https://www.aozora.gr.jp/cards/000081/card2656.html', TALE, 'ざしき童子のはなし', 'ざしきぼっこの はなし', 'Tales of Zashiki-bokko', '家にすむという子どもの、ふしぎな話を4つ。とても短い作品です。', 'いえに すむと いう こどもの、ふしぎな はなしを 4つ。とても みじかい さくひん です。', 'Four very short tales of a child-spirit said to live in old houses.'],
  ['kenji', 'https://www.aozora.gr.jp/cards/000081/card51156.html', TALE, 'いちょうの実', 'いちょうの み', 'The Ginkgo Nuts', '夜明け前、いちょうの実たちが、旅立ちのしたくをします。', 'よあけ まえ、いちょうの みたちが、たびだちの したくを します。', 'Before dawn, the ginkgo nuts get ready to leave their mother tree.'],
  ['akutagawa', 'https://www.aozora.gr.jp/cards/000879/card92.html', STORY, '蜘蛛の糸', 'くもの いと', 'The Spider’s Thread', '極楽から地獄へ、一本の細い糸が下りてきます。数分で読める名作。', 'ごくらくから じごくへ、いっぽんの ほそい いとが おりて きます。すうふんで よめる めいさく。', 'A single thin thread comes down from paradise. A classic you can read in minutes.'],
  ['akutagawa', 'https://www.aozora.gr.jp/cards/000879/card43016.html', STORY, 'トロッコ', 'トロッコ', 'The Handcar', '工事のトロッコに心をひかれた少年の、遠くまで来てしまった一日。', 'こうじの トロッコに こころを ひかれた しょうねんの、とおくまで きて しまった いちにち。', 'A boy drawn to the railway handcars finds he has come much too far from home.'],
  ['akutagawa', 'https://www.aozora.gr.jp/cards/000879/card43017.html', STORY, '蜜柑', 'みかん', 'Mandarins', '冬の夕方の汽車で、向かいに座った少女。最後の場面が心に残る短編。', 'ふゆの ゆうがたの きしゃで、むかいに すわった しょうじょ。さいごの ばめんが こころに のこる たんぺん。', 'A winter train at dusk, and the girl in the opposite seat. The ending stays with you.'],
  ['akutagawa', 'https://www.aozora.gr.jp/cards/000879/card95.html', STORY, '魔術', 'まじゅつ', 'Magic', '雨の夜、魔術を教えてほしいと頼んだ私に、出された条件とは。', 'あめの よる、まじゅつを おしえて ほしいと たのんだ わたしに、だされた じょうけんとは。', 'On a rainy night, a man asks to be taught magic, and is given one condition.'],
  ['soseki', 'https://www.aozora.gr.jp/cards/000148/card752.html', STORY, '坊っちゃん', 'ぼっちゃん', 'Botchan', '無鉄砲でまっすぐな青年が、四国の中学校の先生になります。', 'むてっぽうで まっすぐな せいねんが、しこくの ちゅうがっこうの せんせいに なります。', 'A reckless, straightforward young man becomes a schoolteacher in Shikoku.', 1],
  ['soseki', 'https://www.aozora.gr.jp/cards/000148/card789.html', STORY, '吾輩は猫である', 'わがはいは ねこで ある', 'I Am a Cat', '名前のない猫が、先生の家に集まる人間たちをながめて語ります。', 'なまえの ない ねこが、せんせいの いえに あつまる にんげんたちを ながめて かたります。', 'A nameless cat observes the humans who gather at a teacher’s house.', 1],
  ['torahiko', 'https://www.aozora.gr.jp/cards/000042/card2363.html', ESSAY, '茶わんの湯', 'ちゃわんの ゆ', 'A Bowl of Hot Water', '湯気の立つ茶わん1つから、雲や風のしくみへ話が広がります。', 'ゆげの たつ ちゃわん 1つから、くもや かぜの しくみへ はなしが ひろがります。', 'From the steam of one bowl, a physicist leads you to clouds and winds.'],
  ['torahiko', 'https://www.aozora.gr.jp/cards/000042/card2359.html', ESSAY, '科学者とあたま', 'かがくしゃと あたま', 'Scientists and Brains', '科学者には、頭のよさと、わるさの両方がいるという話。', 'かがくしゃには、あたまの よさと、わるさの りょうほうが いると いう はなし。', 'Why a scientist needs to be both quick and slow of mind.'],
  ['torahiko', 'https://www.aozora.gr.jp/cards/000042/card1108.html', ESSAY, '科学者と芸術家', 'かがくしゃと げいじゅつか', 'Scientists and Artists', '遠いようで似ている、科学と芸術の仕事について。', 'とおいようで にて いる、かがくと げいじゅつの しごとに ついて。', 'On how alike the work of science and the work of art can be.'],
  ['nankichi', 'https://www.aozora.gr.jp/cards/000121/card637.html', TALE, '手袋を買いに', 'てぶくろを かいに', 'Buying Mittens', '寒い冬、子ぎつねが町へ手袋を買いに行きます。', 'さむい ふゆ、こぎつねが まちへ てぶくろを かいに いきます。', 'One cold winter, a little fox goes to town to buy mittens.'],
  ['nankichi', 'https://www.aozora.gr.jp/cards/000121/card635.html', TALE, 'おじいさんのランプ', 'おじいさんの ランプ', 'Grandfather’s Lamp', 'ランプを売って暮らしていた若者の村に、電灯がやって来ます。', 'ランプを うって くらして いた わかものの むらに、でんとうが やって きます。', 'Electric light comes to the village of a young man who sells lamps.'],
  ['nankichi', 'https://www.aozora.gr.jp/cards/000121/card4719.html', TALE, '去年の木', 'きょねんの き', 'Last Year’s Tree', '春になったらまた歌うと、木に約束した小鳥のお話。とても短い作品です。', 'はるに なったら また うたうと、きに やくそく した ことりの おはなし。とても みじかい さくひん です。', 'A little bird promises a tree to sing again in spring. Very short.'],
  ['nankichi', 'https://www.aozora.gr.jp/cards/000121/card630.html', TALE, '花のき村と盗人たち', 'はなのきむらと ぬすびとたち', 'Hananoki Village and the Thieves', '盗人のかしらが、村の子どもに子牛をあずけられて。', 'ぬすびとの かしらが、むらの こどもに こうしを あずけられて。', 'A village child hands a calf to the chief of a band of thieves.'],
  ['mimei', 'https://www.aozora.gr.jp/cards/001475/card54404.html', TALE, '月夜とめがね', 'つきよと めがね', 'The Moonlit Night and the Spectacles', '月のきれいな夜、おばあさんの家の戸をたたいたのは。', 'つきの きれいな よる、おばあさんの いえの とを たたいたのは。', 'On a beautiful moonlit night, someone knocks at an old woman’s door.'],
  ['mimei', 'https://www.aozora.gr.jp/cards/001475/card51076.html', TALE, '飴チョコの天使', 'あめチョコの てんし', 'The Caramel-Box Angels', 'お菓子の箱に描かれた天使たちの、町から田舎への旅。', 'おかしの はこに かかれた てんしたちの、まちから いなかへの たび。', 'Angels painted on sweet boxes travel from the city to the country.'],
  ['mimei', 'https://www.aozora.gr.jp/cards/001475/card50989.html', TALE, '眠い町', 'ねむい まち', 'The Sleepy Town', 'だれもが眠くなってしまう、ふしぎな町を訪れた少年のお話。', 'だれもが ねむく なって しまう、ふしぎな まちを おとずれた しょうねんの おはなし。', 'A boy visits a strange town where everyone grows sleepy.'],
  ['mimei', 'https://www.aozora.gr.jp/cards/001475/card51008.html', TALE, '殿さまの茶わん', 'とのさまの ちゃわん', 'The Lord’s Tea Bowl', 'りっぱで薄い茶わんと、熱いお茶。よい品とは何かのお話。', 'りっぱで うすい ちゃわんと、あつい おちゃ。よい しなとは なにかの おはなし。', 'A fine, thin bowl and very hot tea: a tale about what makes a thing good.'],
  ['ukichiro', 'https://www.aozora.gr.jp/cards/001569/card53210.html', ESSAY, '雪を作る話', 'ゆきを つくる はなし', 'On Making Snow', '雪の結晶を実験室で作ろうとした科学者が、自分で書いた話。', 'ゆきの けっしょうを じっけんしつで つくろうと した かがくしゃが、じぶんで かいた はなし。', 'A scientist tells how he set out to make snow crystals in the laboratory.'],
  ['ukichiro', 'https://www.aozora.gr.jp/cards/001569/card53208.html', ESSAY, '立春の卵', 'りっしゅんの たまご', 'The Egg on the First Day of Spring', '立春にだけ卵が立つ、というニュースを、自分でたしかめてみた話。', 'りっしゅんに だけ たまごが たつ、と いう ニュースを、じぶんで たしかめて みた はなし。', 'News says eggs stand up only on the first day of spring. He checks it himself.'],
  ['dazai', 'https://www.aozora.gr.jp/cards/000035/card1567.html', STORY, '走れメロス', 'はしれ メロス', 'Run, Melos!', '友との約束を守るために、メロスは走ります。', 'ともとの やくそくを まもる ために、メロスは はしります。', 'Melos runs to keep his promise to a friend.'],
  ['dazai', 'https://www.aozora.gr.jp/cards/000035/card2257.html', STORY, '黄金風景', 'おうごん ふうけい', 'Golden Landscape', '子どものころに冷たくあたった人と、思いがけず再会する話。', 'こどもの ころに つめたく あたった ひとと、おもいがけず さいかい する はなし。', 'A man unexpectedly meets again someone he was unkind to as a child.'],
  ['dazai', 'https://www.aozora.gr.jp/cards/000035/card246.html', STORY, '畜犬談', 'ちくけんだん', 'On Keeping a Dog', '犬がこわくてしかたのない人に、一匹の犬がついてきます。', 'いぬが こわくて しかたの ない ひとに、いっぴきの いぬが ついて きます。', 'A stray follows home a man who is terrified of dogs.'],
  ['dazai', 'https://www.aozora.gr.jp/cards/000035/card1564.html', STORY, '満願', 'まんがん', 'A Vow Fulfilled', '夏の朝、白いパラソルがくるくるとまわる。とても短い作品です。', 'なつの あさ、しろい パラソルが くるくると まわる。とても みじかい さくひん です。', 'A summer morning and a white parasol, twirling. Very short.'],
  ['dazai', 'https://www.aozora.gr.jp/cards/000035/card1573.html', STORY, '雪の夜の話', 'ゆきの よるの はなし', 'A Story of a Snowy Night', '雪の夜道で落とし物をした少女が、持ち帰ろうとしたもの。', 'ゆきの よみちで おとしものを した しょうじょが、もちかえろうと した もの。', 'A girl loses something on a snowy road, and tries to bring home something else.'],
  ['ogai', 'https://www.aozora.gr.jp/cards/000129/card1071.html', STORY, '寒山拾得', 'かんざん じっとく', 'Kanzan and Jittoku', '頭痛をなおしてくれた僧の言葉をたよりに、えらい人をたずねて行くと。', 'ずつうを なおして くれた そうの ことばを たよりに、えらい ひとを たずねて いくと。', 'An official cured of a headache by a monk sets out to meet two great men.'],
  ['takeo', 'https://www.aozora.gr.jp/cards/000025/card211.html', STORY, '一房の葡萄', 'ひとふさの ぶどう', 'A Bunch of Grapes', '友だちの絵の具をとってしまった「僕」と、先生のお話。', 'ともだちの えのぐを とって しまった 「ぼく」と、せんせいの おはなし。', 'A boy who took a classmate’s paints, and the teacher who helped him.'],
  ['ranpo', 'https://www.aozora.gr.jp/cards/001779/card57228.html', STORY, '怪人二十面相', 'かいじん にじゅうめんそう', 'The Fiend with Twenty Faces', '変装の名人の怪盗と、名探偵の明智小五郎、小林少年の知恵くらべ。', 'へんそうの めいじんの かいとうと、めいたんていの あけち こごろう、こばやし しょうねんの ちえくらべ。', 'A master thief of many disguises against detective Akechi and young Kobayashi.', 1],
  ['motojiro', 'https://www.aozora.gr.jp/cards/000074/card424.html', STORY, '檸檬', 'れもん', 'Lemon', '重い気持ちで町を歩く「私」が、果物屋で檸檬を1つ買います。', 'おもい きもちで まちを あるく 「わたし」が、くだものやで れもんを 1つ かいます。', 'Walking the streets with a heavy heart, a man buys a single lemon.'],
  ['andersen', 'https://www.aozora.gr.jp/cards/000019/card58165.html', TALE, '絵のない絵本', 'えの ない えほん', 'A Picture-book Without Pictures', '貧しい絵描きに、月が毎晩、空から見てきたことを話します。', 'まずしい えかきに、つきが まいばん、そらから みて きた ことを はなします。', 'Each night the moon tells a poor painter what it has seen from the sky.', 1],
  ['andersen', 'https://www.aozora.gr.jp/cards/000019/card58875.html', TALE, 'みにくいアヒルの子', 'みにくい アヒルの こ', 'The Ugly Duckling', '仲間はずれにされたアヒルの子が、冬をこえて出会うもの。', 'なかまはずれに された アヒルの こが、ふゆを こえて であう もの。', 'A duckling shut out by the others, and what it finds after the winter.'],
  ['andersen', 'https://www.aozora.gr.jp/cards/000019/card59261.html', TALE, '雪の女王', 'ゆきの じょおう', 'The Snow Queen', '連れ去られた友だちをさがして、少女が北へ旅をします。', 'つれさられた ともだちを さがして、しょうじょが きたへ たびを します。', 'A girl travels north to find the friend who was carried away.', 1],
];
// 1日ごとに、はなれた作品へとぶ（ひと回りするまで重ならず、同じ作者が続かない）
export const bookOf = (n) => ((n * 11 + 7) % WORKS.length + WORKS.length) % WORKS.length;

function dayBook(box) {
  let n = dayNo();
  const body = el('div', 'nr-body db-body'), more = el('button', 'nw-btn', say(['ほかの作品を見る', 'ほかの さくひんを みる', 'Show another'])); more.type = 'button'; body.setAttribute('aria-live', 'polite');
  const show = () => {
    const w = WORKS[bookOf(n)], who = WHO[w[0]], title = el('h3', 'nr-title', say([`『${w[3]}』`, `『${w[4]}』`, w[5]])), by = el('p', 'db-by'), a = el('a', 'db-link', say(['青空文庫で読む', 'あおぞら ぶんこで よむ', 'Read at Aozora Bunko (in Japanese)']));
    by.append(say(who), el('span', 'db-kind', say(w[2])));
    if (w[9]) by.append(el('span', 'db-kind', say(['長めの作品', 'ながめの さくひん', 'Long'])));
    a.href = w[1]; a.target = '_blank'; a.rel = 'noopener noreferrer';
    if (EN) { const ja = el('span', 'db-ja', w[3]); ja.lang = 'ja'; title.append(' ', ja); }
    body.replaceChildren(title, by, el('p', 'db-intro', say([w[6], w[7], w[8]])), a);
  };
  more.addEventListener('click', () => { n += 1; show(); }); box.replaceChildren(body, more); show();
}
if (typeof document !== 'undefined') for (const b of document.querySelectorAll('[data-day-book]')) dayBook(b);
