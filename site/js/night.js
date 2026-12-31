// 「今、世界のどこかでは」と「夜に読む短い文章」。さびしい夜に（midnight-harbor）と、今日の世界（today）で使う。
// ・世界の時刻は、端末の時計と、ブラウザが持つ時差の表だけで計算する。外部への通信も、保存もしない
// ・「だれかが見ています」のような、確かめられない人数や数字は出さない。書くのは、その時刻なら、ふつうにありそうな暮らしのことだけ
// ・文章は、権利の切れた作品だけ（作者の没年と、はじめて世に出た年を確かめた）。青空文庫の公開ファイルから、文字づかいを変えずにのせ、出典と図書カードへのリンクを付ける
const EN = typeof document !== 'undefined' && document.documentElement.lang === 'en';
export const el = (t, c, ...k) => { const n = document.createElement(t); if (c) n.className = c; n.append(...k); return n; };
// [ふつうの文, ひらがなの文, 英語]。ひらがなの切り替えは、ページの決まり（kana-std・kana-alt）にまかせる
export const say = ([ja, kana, en]) => { if (EN) return document.createTextNode(en); const f = document.createDocumentFragment(); f.append(el('span', 'kana-std', ja), el('span', 'kana-alt', kana)); return f; };

// ---- 今、世界のどこかでは ----
export const CITIES = [
  ['ホノルル', 'Honolulu', 'Pacific/Honolulu'], ['アンカレッジ', 'Anchorage', 'America/Anchorage'], ['バンクーバー', 'Vancouver', 'America/Vancouver'], ['メキシコシティ', 'Mexico City', 'America/Mexico_City'], ['シカゴ', 'Chicago', 'America/Chicago'], ['トロント', 'Toronto', 'America/Toronto'], ['リマ', 'Lima', 'America/Lima'], ['サンティアゴ', 'Santiago', 'America/Santiago'], ['リオデジャネイロ', 'Rio de Janeiro', 'America/Sao_Paulo'],
  ['レイキャビク', 'Reykjavik', 'Atlantic/Reykjavik'], ['リスボン', 'Lisbon', 'Europe/Lisbon'], ['ロンドン', 'London', 'Europe/London'], ['パリ', 'Paris', 'Europe/Paris'], ['オスロ', 'Oslo', 'Europe/Oslo'], ['ローマ', 'Rome', 'Europe/Rome'], ['ダカール', 'Dakar', 'Africa/Dakar'], ['ケープタウン', 'Cape Town', 'Africa/Johannesburg'], ['ヘルシンキ', 'Helsinki', 'Europe/Helsinki'], ['ナイロビ', 'Nairobi', 'Africa/Nairobi'], ['イスタンブール', 'Istanbul', 'Europe/Istanbul'],
  ['ムンバイ', 'Mumbai', 'Asia/Kolkata'], ['カトマンズ', 'Kathmandu', 'Asia/Kathmandu'], ['ダッカ', 'Dhaka', 'Asia/Dhaka'], ['バンコク', 'Bangkok', 'Asia/Bangkok'], ['ジャカルタ', 'Jakarta', 'Asia/Jakarta'], ['シンガポール', 'Singapore', 'Asia/Singapore'], ['マニラ', 'Manila', 'Asia/Manila'], ['パース', 'Perth', 'Australia/Perth'], ['ソウル', 'Seoul', 'Asia/Seoul'], ['東京', 'Tokyo', 'Asia/Tokyo', 'とうきょう'], ['シドニー', 'Sydney', 'Australia/Sydney'], ['オークランド', 'Auckland', 'Pacific/Auckland'],
];
// その時刻の暮らし。[はじまりの時, 言い方…]
const HOURS = [
  [0, ['夜ふけです。眠っている人も、起きている人もいます。', 'よふけ です。ねむって いる ひとも、おきて いる ひとも います。', 'Deep night. Some are asleep, and some are awake.'], ['しずかな夜です。遅い仕事を終えて、帰る人もいるころです。', 'しずかな よる です。おそい しごとを おえて、かえる ひとも いる ころ です。', 'A quiet night. Someone may be heading home from a late shift.']],
  [4, ['まだ暗いうちから、市場やパン屋に灯りがつきます。', 'まだ くらい うちから、いちばや パンやに あかりが つきます。', 'It is still dark, but lights come on at the markets and bakeries.'], ['もうすぐ朝です。湯をわかす台所が、ひとつ、ふたつ。', 'もうすぐ あさ です。おゆを わかす だいどころが、ひとつ、ふたつ。', 'Morning is near. Here and there, a kettle goes on.']],
  [6, ['朝ごはんのころです。', 'あさごはんの ころ です。', 'It is breakfast time.'], ['朝のしたくで、台所も洗面所も混みあいます。', 'あさの したくで、だいどころも せんめんじょも こみあいます。', 'Kitchens and bathrooms are busy with people getting ready.'], ['窓を開けて、新しい空気を入れるころです。', 'まどを あけて、あたらしい くうきを いれる ころ です。', 'Windows open to let in the new day.']],
  [9, ['一日が、動きはじめています。', 'いちにちが、うごきはじめて います。', 'The day is getting under way.'], ['洗たく物が、外で揺れています。', 'せんたくものが、そとで ゆれて います。', 'Washing is swaying on the line.']],
  [12, ['お昼ごはんのころです。', 'おひるごはんの ころ です。', 'It is lunchtime.'], ['木かげのベンチは、昼休みの人でうまります。', 'こかげの ベンチは、ひるやすみの ひとで うまります。', 'The shady benches fill up with people on their lunch break.']],
  [14, ['午後の、のんびりしたころです。', 'ごごの、のんびり した ころ です。', 'A slow part of the afternoon.'], ['お茶をいれて、ひと息つくころです。', 'おちゃを いれて、ひといき つく ころ です。', 'Time to put the kettle on and take a breath.']],
  [17, ['家へ帰る人が、ふえるころです。', 'いえへ かえる ひとが、ふえる ころ です。', 'More and more people are heading home.'], ['どこかの家から、夕ごはんのにおいがします。', 'どこかの いえから、ゆうごはんの においが します。', 'The smell of dinner drifts from a house nearby.']],
  [19, ['家々に、灯りがともっています。', 'いえいえに、あかりが ともって います。', 'Lights are on in the houses.'], ['一日のことを、話しているころです。', 'いちにちの ことを、はなして いる ころ です。', 'People are talking over the day.']],
  [22, ['そろそろ、灯りを消す家もあるころです。', 'そろそろ、あかりを けす いえも ある ころ です。', 'In some homes, the lights are going out.'], ['寝る前に、本を少しだけ読む人もいます。', 'ねる まえに、ほんを すこしだけ よむ ひとも います。', 'Some people read a few pages before they sleep.']],
];
export function localHour(zone, now) { const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: zone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(now).map((q) => [q.type, q.value])); return [+p.hour, +p.minute]; }
export const clockText = (h, m, en = EN) => (en ? `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}` : `${h}:${String(m).padStart(2, '0')}`);
export function lineFor(h, k) { const row = HOURS.filter((r) => r[0] <= h).at(-1); return row[1 + (k % (row.length - 1))]; }
// turn 回めに見せる街：地球をひと回りするように、はなれた6つを選ぶ
export function pickCities(turn) { const n = CITIES.length, out = []; for (let i = 0; i < 6; i++) out.push(CITIES[(turn * 5 + Math.round(i * n / 6)) % n]); return out; }
function worldNow(box) {
  let turn = Math.floor(Date.now() / 36e5);
  const list = el('ul', 'nw-list'), near = el('p', 'nw-near'), more = el('button', 'nw-btn', say(['ほかの街も見る', 'ほかの まちも みる', 'See other cities'])); more.type = 'button';
  const show = () => {
    const now = new Date();
    list.replaceChildren(...pickCities(turn).map((c, i) => { const [h, m] = localHour(c[2], now), li = el('li'); li.append(el('b', '', c[3] ? say([c[0], c[3], c[1]]) : EN ? c[1] : c[0]), el('time', '', clockText(h, m)), el('span', '', say(lineFor(h, turn + i)))); return li; }));
    // 見ている人のところが夜なら、同じころに夜をすごしている街を添える
    const me = now.getHours(); near.hidden = !(me >= 21 || me < 5);
    if (!near.hidden) { const same = CITIES.filter((c) => { const [h] = localHour(c[2], now); return h >= 21 || h < 5; }), a = []; for (let i = 0; i < Math.min(4, same.length); i++) a.push(same[(turn + i * Math.max(1, Math.floor(same.length / 4))) % same.length]); const u = [...new Set(a)]; near.hidden = !u.length; near.replaceChildren(say([`${u.map((c) => c[0]).join('、')}も、いま夜です。`, `${u.map((c) => c[3] || c[0]).join('、')}も、いま よる です。`, `It is night in ${u.map((c) => c[1]).join(', ')} too.`])); }
  };
  more.addEventListener('click', () => { turn += 1; show(); });
  box.replaceChildren(list, near, more); show(); setInterval(() => { if (!document.hidden) show(); }, 30000);
}

// ---- 夜に読む短い文章 ----
const YAGI = { who: ['八木重吉', 'Yagi Jukichi'], book: ['詩集『秋の瞳』1925年', '“Eyes of Autumn” (1925)'], url: 'https://www.aozora.gr.jp/cards/000013/card11.html', base: ['底本：「八木重吉全詩集1」ちくま文庫（入力：j.utiyama、校正：富田倫生）', 'Text prepared by the volunteers of Aozora Bunko'] };
const UEDA = { who: ['カアル・ブッセ／上田敏 訳', 'Karl Busse, after the Japanese of Ueda Bin'], book: ['訳詩集『海潮音』1905年', '“The Sound of the Tide” (1905)'], url: 'https://www.aozora.gr.jp/cards/000235/card51172.html', base: ['底本：「上田敏全訳詩集」岩波文庫', 'Text prepared by the volunteers of Aozora Bunko'] };
// [題, 本文（改行は /、ふりがなは {字|よみ}）, 英語の題, 英語（このサイトの訳）, 出典]
export const READINGS = [
  ['心　よ', 'こころよ/では　いつておいで//しかし//また　もどつておいでね//やつぱり/ここが　いいのだに//こころよ/では　行つておいで', 'Heart', 'Heart of mine, / off you go, then. // But // come back again, won’t you? // After all, / this is a good place to be. // Heart of mine, / off you go, then.', YAGI],
  ['序', '私は、友が無くては、耐へられぬのです。しかし、私には、ありません。この貧しい詩を、これを、読んでくださる方の胸へ捧げます。そして、私を、あなたの友にしてください。', 'Foreword', 'I cannot bear to be without a friend. Yet I have none. I offer these poor poems to the heart of whoever reads them. And please, let me be your friend.', YAGI],
  ['鳩が飛ぶ', 'あき空を　はとが　とぶ、/それでよい/それで　いいのだ', 'Doves Fly', 'Doves fly across the autumn sky. / That is fine. / That is just as it should be.', YAGI],
  ['草に　すわる', 'わたしの　まちがひだつた/わたしのまちがひだつた/こうして　草にすわれば　それがわかる', 'Sitting on the Grass', 'I was mistaken. / I was mistaken. / Sitting on the grass like this, I can see it.', YAGI],
  ['幼い日', 'おさない日は/水が　もの云ふ日//木が　そだてば/そだつひびきが　きこゆる日', 'Childhood Days', 'Childhood days / were days when water talked, // days when, as a tree grew, / you could hear it growing.', YAGI],
  ['雲', 'くものある日/くもは　かなしい/くもの　ない日/そらは　さびしい', 'Clouds', 'On days with clouds, / the clouds are sad. / On days without them, / the sky is lonely.', YAGI],
  ['霧が　ふる', '霧が　ふる/きりが　ふる/あさが　しづもる/きりがふる', 'Mist Falls', 'Mist falls, / mist is falling. / The morning settles into quiet. / Mist falls.', YAGI],
  ['美しい　夢', 'やぶれたこの　窓から/ゆふぐれ　街なみいろづいた　木をみたよる/ひさしぶりに　美しい夢をみた', 'A Beautiful Dream', 'The night I saw, through this broken window, / the trees along the street turning color at dusk, / I had a beautiful dream, the first in a long while.', YAGI],
  ['しづかな　画家', 'だれでも　みてゐるな、/わたしは　ひとりぼつちで描くのだ、/これは　ひろい空　しづかな空、/わたしのハイ・ロマンスを　この空へ　描いてやらう', 'A Quiet Painter', 'Nobody look, please. / I paint all by myself. / This is a wide sky, a quiet sky. / Onto this sky I shall paint my high romance.', YAGI],
  ['黎明', 'れいめいは　さんざめいて　ながれてゆく/やなぎのえだが　さらりさらりと　なびくとき/あれほどおもたい　わたしの　こころでさへ/なんとはなしに　さらさらとながされてゆく', 'Daybreak', 'Daybreak goes streaming by, astir with sound. / When the willow branches sway, lightly, lightly, / even my heart, that was so heavy, / is somehow carried along, softly rustling.', YAGI],
  ['虹', 'この虹をみる　わたしと　ちさい妻、/やすやすと　この虹を讃めうる/わたしら二人　けふのさひわひのおほいさ', 'Rainbow', 'We see this rainbow, my small wife and I. / How easily the two of us can praise it, / and how great is our good fortune today.', YAGI],
  ['静かな　焔', '{各|ひと}つの　木に/{各|ひと}つの　影/木　は/しづかな　ほのほ', 'A Quiet Flame', 'To each tree, / one shadow. / A tree is / a quiet flame.', YAGI],
  ['あめの　日', 'しろい　きのこ/きいろい　きのこ/あめの日/しづかな日', 'A Day of Rain', 'White mushrooms, / yellow mushrooms. / A day of rain, / a quiet day.', YAGI],
  ['秋の日の　こころ', '花が　咲いた/秋の日の/こころのなかに　花がさいた', 'Heart on an Autumn Day', 'A flower has opened. / In the heart / of an autumn day, a flower has opened.', YAGI],
  ['白い　路', '白い　路/まつすぐな　杉/わたしが　のぼる、/いつまでも　のぼりたいなあ', 'A White Path', 'A white path, / straight cedars, / and I climb. / How I would like to go on climbing for ever.', YAGI],
  ['沼と風', 'おもたい/沼ですよ/しづかな/かぜ　ですよ', 'Marsh and Wind', 'This is / a heavy marsh. / This is / a quiet wind.', YAGI],
  ['おほぞらの　こころ', 'わたしよ　わたしよ/白鳥となり/らんらんと　透きとほつて/おほぞらを　かけり/おほぞらの　うるわしいこころに　ながれよう', 'The Heart of the Great Sky', 'O self, my self, / become a swan, / bright and clear right through, / soar across the great sky, / and flow into its beautiful heart.', YAGI],
  ['おほぞらの　水', 'おほぞらを　水　ながれたり/みづのこころに　うかびしは/かぢもなき　銀の　{小舟|おぶね}、ああ/ながれゆく　みづの　さやけさ/うかびたる　ふねのしづけさ', 'Water in the Great Sky', 'Water flows across the great sky. / Afloat on the heart of that water / is a small silver boat with no rudder. Ah, / how clear the water that flows, / how still the boat that floats.', YAGI],
  ['柳も　かるく', 'やなぎも　かるく/春も　かるく/赤い　{山車|だし}には　赤い児がついて/青い　山車には　青い児がついて/柳もかるく/はるもかるく/けふの　まつりは　花のようだ', 'The Willow, Lightly', 'The willow, lightly, / the spring, lightly. / With the red float walk children in red, / with the blue float walk children in blue. / The willow, lightly, / the spring, lightly. / Today’s festival is like a flower.', YAGI],
  ['ちいさい　ふくろ', 'これは　ちいさい　ふくろ/ねんねこ　おんぶのとき/せなかに　たらす　赤いふくろ/まつしろな　絹のひもがついてゐます/けさは/しなやかな　秋/ごらんなさい/机のうへに　金糸のぬいとりもはいつた　赤いふくろがおいてある', 'A Little Bag', 'This is a little bag, / a red bag that hangs down the back / when a baby is carried. / It has a cord of pure white silk. / This morning / is a gentle autumn. / Look: / on the desk lies a red bag, embroidered with gold thread.', YAGI],
  ['咲く心', 'うれしきは/こころ　咲きいづる日なり/秋、山にむかひて　うれひあれば/わがこころ　花と咲くなり', 'The Heart in Bloom', 'What gladdens me / is a day when the heart comes into bloom. / In autumn, facing the mountains with a sorrow, / my heart opens as a flower.', YAGI],
  ['赤ん坊が　わらふ', '赤んぼが　わらふ/あかんぼが　わらふ/わたしだつて　わらふ/あかんぼが　わらふ', 'The Baby Laughs', 'The baby laughs, / the baby laughs, / and I laugh too. / The baby laughs.', YAGI],
  ['葉', '葉よ、/しんしん　と/冬日がむしばんでゆく、/おまへも/葉と　現ずるまでは/いらいらと　さぶしかつたらうな//葉よ、/葉と　現じたる/この日　おまへの　崇厳//でも、葉よ/いままでは　さぶしかつたらうな', 'Leaf', 'Leaf, / hushed, hushed, / the winter days wear you away. / Until you became a leaf / you too / must have been restless and lonely. // Leaf, / on this day you have become a leaf, / how noble you are. // And yet, leaf, / you must have been lonely until now.', YAGI],
  ['山のあなた', '山のあなたの空遠く/「{幸|さいはひ}」住むと人のいふ。/噫、われひとゝ{尋|と}めゆきて、/涙さしぐみかへりきぬ。/山のあなたになほ遠く/「幸」住むと人のいふ。', 'Beyond the Mountains', 'Far in the sky beyond the mountains, / people say, there lives a thing called happiness. / Ah, I too went out with others in search of it / and came home again with tears in my eyes. / Farther still, beyond those mountains, / people say, there lives a thing called happiness.', UEDA],
];
const lines = (node, text) => { // 本文。空の行で連を分け、ふりがなは ruby にする
  for (const verse of text.split(/ ?\/\/ ?/)) { const p = el('p'); verse.split(/ ?\/ ?/).forEach((row, i) => { if (i) p.append(el('br')); for (const s of row.split(/(\{[^}]+\})/)) { const m = s.match(/^\{(.+)\|(.+)\}$/); if (m) { const r = el('ruby', '', m[1]); r.append(el('rp', '', '（'), el('rt', '', m[2]), el('rp', '', '）')); p.append(r); } else if (s) p.append(s); } }); node.append(p); }
};
export const dayNo = (d = new Date()) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
export const readingOf = (n) => ((n * 7) % READINGS.length + READINGS.length) % READINGS.length; // 1日ごとに、となりではない作品へ。ひと回りするまで重ならない
function nightRead(box) {
  let n = dayNo(); const body = el('div', 'nr-body'), more = el('button', 'nw-btn', say(['ほかの一編を読む', 'ほかの ひとつを よむ', 'Read another'])); more.type = 'button'; body.setAttribute('aria-live', 'polite');
  const show = () => {
    const [t, x, te, xe, s] = READINGS[readingOf(n)], h = el('h3', 'nr-title', t), ja = el('div', 'nr-text'), src = el('p', 'nr-src'); h.lang = ja.lang = 'ja'; lines(ja, x); body.replaceChildren();
    if (EN) { const e = el('div', 'nr-text nr-en'); lines(e, xe); const h2 = el('h3', 'nr-title', te); h.className = 'nr-sub'; body.append(h2, e, h, ja); } else body.append(h, ja);
    const a = el('a', '', EN ? 'Aozora Bunko (library card)' : '青空文庫の図書カード'); a.href = s.url; a.target = '_blank'; a.rel = 'noopener noreferrer';
    src.append(`${EN ? s.who[1] : s.who[0]}${EN ? ', ' : '　'}${EN ? s.book[1] : s.book[0]}`, el('br'), a, EN ? `. ${s.base[1]}. English version by this site.` : `。${s.base[0]}`); body.append(src);
  };
  more.addEventListener('click', () => { n += 1; show(); }); box.replaceChildren(body, more); show();
}
if (typeof document !== 'undefined') { for (const b of document.querySelectorAll('[data-world-now]')) worldNow(b); for (const b of document.querySelectorAll('[data-night-read]')) nightRead(b); }
