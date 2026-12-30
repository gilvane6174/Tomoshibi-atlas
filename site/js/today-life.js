// 今日の世界の「くらし」：明日のしたく・窓口の休み・近い期限・こよみ・空と海・今日のひとつ。
// すべてこの画面の中の計算だけで、外部への通信も保存もしない。数え方の出典は、ページの下の「出典とこのページについて」に書く
export const CHECKED_AT = '2026-12-26'; // 期限・休みの決まりを公式ページで確かめた日（年に1回見直す。scripts/check-upkeep.mjs が知らせる）
const DAY = 864e5;
const no = (s) => Math.round(Date.parse(s + 'T00:00:00Z') / DAY), at = (n) => new Date(n * DAY).toISOString().slice(0, 10), wd = (s) => new Date(s + 'T00:00:00Z').getUTCDay();

// ---- 休みの数え方。hol(日付) は、その日が日本の祝日・休日かどうか ----
const rest = (s, hol) => wd(s) === 0 || wd(s) === 6 || hol(s);
// 国の役所：土日・祝日・12月29日〜1月3日（行政機関の休日に関する法律）
export const officeOff = (s, hol) => rest(s, hol) || s.slice(5) >= '12-29' || s.slice(5) <= '01-03';
// 銀行：土日・祝日・12月31日〜1月3日（銀行法施行令）
export const bankOff = (s, hol) => rest(s, hol) || s.slice(5) === '12-31' || s.slice(5) <= '01-03';
export const forward = (s, off) => { let n = no(s); while (off(at(n))) n++; return at(n); }; // その日か、あとの最初の開いている日
export const back = (s, off) => { let n = no(s); while (off(at(n))) n--; return at(n); }; // その日か、前の最後の開いている日
// 土日と祝日だけで3日以上つづく休み。いま休みの途中なら、その休み
export function longBreak(s, hol) {
  let n = no(s);
  if (rest(s, hol)) while (rest(at(n - 1), hol)) n--;
  for (const end = no(s) + 400; n < end; n++) {
    let k = 0;
    while (rest(at(n + k), hol)) k++;
    if (k >= 3 && n + k > no(s)) return { from: at(n), to: at(n + k - 1), days: k };
    n += k;
  }
  return null;
}

// ---- 近い期限：決まりを確かめたものだけ（2026年12月26日に、それぞれの公式ページで確認） ----
const NTA = 'https://www.nta.go.jp/taxes/shiraberu/shinkoku/tokushu/shinkoku-nagare/shinkoku-nagare.htm', YOTEI = 'https://www.nta.go.jp/taxes/shiraberu/taxanswer/shotoku/2040.htm';
const DUES = [
  // [月日, ずらし方（f：休みなら次の開庁日、b：休みなら前の平日、''：そのまま）, 名前×3, 説明×3, 公式ページ]
  ['01-10', '', 'ふるさと納税のワンストップ特例の申請', 'ふるさと のうぜいの ワンストップ とくれい', 'One-stop form for hometown tax donations', '前の年の寄附の分。1月10日までに、寄附した自治体へ届くように。過ぎたときは確定申告で。', 'まえの としの きふの ぶん。1がつ とおか までに、きふ した じちたいへ とどく ように。すぎた ときは かくてい しんこくで。', 'For last year’s donations. It should reach each municipality by 10 January. If you miss it, file a tax return.', 'https://www.soumu.go.jp/main_sosiki/jichi_zeisei/czaisei/czaisei_seido/furusato/mechanism/procedure.html'],
  ['02-16', 'f', '確定申告の受付が始まる', 'かくてい しんこくの うけつけが はじまる', 'Income tax filing opens', '税金が戻る「還付申告」は、1月から出せます。', 'ぜいきんが もどる しんこくは、1がつから だせます。', 'Refund claims can be filed from January.', NTA],
  ['03-15', 'f', '確定申告と贈与税の期限', 'かくてい しんこくと ぞうよぜいの きげん', 'Income tax and gift tax deadline', '申告と納税の両方の期限です。', 'しんこくと、ぜいきんを おさめる きげん です。', 'The deadline for both filing and paying.', NTA],
  ['05-31', 'f', '自動車税・軽自動車税（多くの所）', 'くるまの ぜいきん（おおくの ところ）', 'Car tax (most places)', '4月1日の持ち主に届きます。期限は、届いた通知書で確かめてください。', '4がつ ついたちの もちぬしに とどきます。きげんは、とどいた かみで たしかめて ください。', 'Sent to the owner as of 1 April. Check the date on your notice.', 'https://www.soumu.go.jp/main_content/001030561.pdf'],
  ['07-31', 'f', '所得税の予定納税（第1期）', 'しょとくぜいの よてい のうぜい（1かいめ）', 'Income tax prepayment (1st)', '税務署から通知が届いた人だけです。', 'ぜいむしょから おしらせが とどいた ひと だけ です。', 'Only if you received a notice from the tax office.', YOTEI],
  ['11-30', 'f', '所得税の予定納税（第2期）', 'しょとくぜいの よてい のうぜい（2かいめ）', 'Income tax prepayment (2nd)', '税務署から通知が届いた人だけです。', 'ぜいむしょから おしらせが とどいた ひと だけ です。', 'Only if you received a notice from the tax office.', YOTEI],
  ...['02', '04', '06', '08', '10', '12'].map((m) => [`${m}-15`, 'b', '年金の支払日', 'ねんきんの しはらいび', 'Public pension payday', '前の2か月分。15日が土日・祝日のときは、その前の平日です。', 'まえの 2かげつ ぶん。15にちが やすみの ときは、その まえの へいじつ です。', 'For the previous two months. If the 15th is a day off, the weekday before.', 'https://www.nenkin.go.jp/section/faq/jukyu/uketori/uketori/shiharaiduki/20140421-01.html']),
];
export function dues(s, hol, max = 10) {
  const y = +s.slice(0, 4), off = (x) => officeOff(x, hol), out = [];
  for (const Y of [y, y + 1]) for (const d of DUES) {
    const raw = `${Y}-${d[0]}`, day = d[1] === 'f' ? forward(raw, off) : d[1] === 'b' ? back(raw, off) : raw;
    if (day >= s) out.push({ day, k: no(day) - no(s), name: d.slice(2, 5), note: d.slice(5, 8), url: d[8] });
  }
  return out.sort((a, b) => a.k - b.k).slice(0, max);
}

// ---- 明日のしたく：予報の数字から選ぶ、このサイトの目安 ----
const WEAR = [
  [30, '半袖で。帽子や日傘と、飲みものも', 'はんそで。ぼうしと、のみものも', 'Short sleeves, a hat and a drink'], [25, '半袖。冷房よけに羽織るものを1枚', 'はんそで。はおる ものを 1まい', 'Short sleeves, plus a layer for air conditioning'], [20, '長袖1枚くらい', 'ながそで 1まい くらい', 'One long-sleeved layer'],
  [15, '長袖に、薄い上着', 'ながそでに、うすい うわぎ', 'Long sleeves and a light jacket'], [10, 'セーターや、しっかりした上着', 'セーターや、しっかりした うわぎ', 'A sweater or a proper jacket'], [5, '冬のコート', 'ふゆの コート', 'A winter coat'], [-99, '厚いコートに、手袋やマフラー', 'あつい コートに、てぶくろや マフラー', 'A heavy coat, gloves and a scarf'],
];
export function prepare(d) {
  if (!d || typeof d.w !== 'string') return [];
  const out = [], p = d.pop, wet = /雨|雪/.test(d.w), snow = /雪/.test(d.w), num = Number.isFinite, pour = p >= 50 || /^(大|暴風)?(雨|雪)/.test(d.w) || (wet && !num(p)); // pour：雨や雪が主役の日
  const add = (kind, ...t) => out.push({ kind, text: t });
  if (/大雨|大雪|暴風|風雪|激しい/.test(d.w)) add('storm', '荒れた天気の予報です。先に気象庁の警報を確かめ、急がない外出は見合わせる', 'あれた てんきの よほう です。さきに きしょうちょうの けいほうを たしかめ、いそがない がいしゅつは みあわせる', 'Rough weather is forecast. Check JMA warnings first and put off trips that can wait');
  else if (pour) add('rain', snow ? '雪か雨の備えを。すべりにくい靴で' : '傘を持って出る', snow ? 'ゆきか あめの そなえを。すべりにくい くつで' : 'かさを もって でる', snow ? 'Be ready for snow or rain; wear shoes that grip' : 'Take an umbrella');
  else if (p >= 30 || wet) add('rain', '折りたたみ傘があると安心', 'おりたたみの かさが あると あんしん', 'A folding umbrella, just in case');
  else if (num(p)) add('rain', '傘は、たぶんいらない', 'かさは、たぶん いらない', 'Probably no umbrella needed');
  if (num(d.hi)) { const w = WEAR.find((x) => d.hi >= x[0]), gap = num(d.lo) && d.hi - d.lo >= 10; add('wear', w[1] + (gap ? '。朝晩と昼の差が大きいので、脱ぎ着しやすく' : ''), w[2] + (gap ? '。あさばんと ひるの さが おおきい ので、ぬぎき しやすく' : ''), w[3] + (gap ? '. Big swing between morning and afternoon, so wear layers' : '')); }
  if (pour) add('wash', '部屋干しか、別の日に', 'へやに ほすか、べつの ひに', 'Dry indoors, or wait a day');
  else if (num(p)) { if (p <= 20 && !wet && /晴/.test(d.w)) { const cold = d.hi < 10; add('wash', cold ? '外に干せそう。乾くのは遅め' : '外に干せそう', cold ? 'そとに ほせそう。かわくのは おそめ' : 'そとに ほせそう', cold ? 'Outdoors should work, but slowly' : 'Good for drying outdoors'); } else add('wash', '外に干すなら、早めに取りこむ', 'そとに ほすなら、はやめに とりこむ', 'If outdoors, bring it in early'); }
  if (num(d.lo) && d.lo <= -4) add('pipe', '水道の凍結に注意。むき出しの管や蛇口を、布などで包む', 'すいどうが こおるかも。そとの くだや じゃぐちを、ぬの などで つつむ', 'Pipes may freeze. Wrap exposed pipes and taps');
  if (num(d.lo) && d.lo <= 0) add('ice', '朝は0℃以下の予報。路面の凍結に注意', 'あさは 0ど いかの よほう。みちが こおるかも。すべらない ように', '0°C or below in the morning. Watch for icy ground');
  if (d.hi >= 30) add('heat', '暑さに注意。のどがかわく前に飲み、冷房を使う', 'あつさに ちゅうい。のどが かわく まえに のみ、れいぼうを つかう', 'Hot. Drink before you are thirsty and use air conditioning');
  return out;
}

// ---- 七十二候：太陽の方向（黄経）5度ごと。立春（315度）の初候から。名前と読みは国立天文台 暦Wiki の一覧、意味はこのサイトが短く直した ----
const KOU = `東風解凍|はるかぜこおりをとく|春の風が氷をとかす|はるの かぜが こおりを とかす|Spring wind melts the ice
黄鶯睍睆|うぐいすなく|うぐいすが鳴きはじめる|うぐいすが なきはじめる|Bush warblers start to sing
魚上氷|うおこおりをいずる|割れた氷の間から魚がはねる|こおりの あいだから さかなが はねる|Fish leap through broken ice
土脉潤起|つちのしょううるおいおこる|雨で土がうるおう|あめで つちが うるおう|Rain moistens the soil
霞始靆|かすみはじめてたなびく|かすみがたなびきはじめる|かすみが たなびきはじめる|Mist begins to drift
草木萌動|そうもくめばえいずる|草や木が芽を出す|くさや きが めを だす|Grass and trees bud
蟄虫啓戸|すごもりむしとをひらく|冬ごもりの虫が出てくる|ふゆごもりの むしが でて くる|Sleeping insects come out
桃始笑|ももはじめてさく|桃の花が咲きはじめる|ももの はなが さきはじめる|Peach trees begin to bloom
菜虫化蝶|なむしちょうとなる|青虫がちょうになる|あおむしが ちょうに なる|Caterpillars become butterflies
雀始巣|すずめはじめてすくう|すずめが巣を作りはじめる|すずめが すを つくりはじめる|Sparrows start to nest
桜始開|さくらはじめてひらく|桜が咲きはじめる|さくらが さきはじめる|Cherry trees begin to bloom
雷乃発声|かみなりすなわちこえをはっす|遠くで雷が鳴りはじめる|とおくで かみなりが なりはじめる|Distant thunder begins
玄鳥至|つばめきたる|つばめが南からやって来る|つばめが みなみから やって くる|Swallows arrive
鴻雁北|こうがんかえる|雁が北へ帰る|がんが きたへ かえる|Wild geese fly north
虹始見|にじはじめてあらわる|雨のあとに虹が見えはじめる|あめの あとに にじが みえはじめる|Rainbows begin to appear
葭始生|あしはじめてしょうず|水辺の葦が芽を出す|みずべの あしが めを だす|Reeds sprout by the water
霜止出苗|しもやんでなえいずる|霜が終わり、稲の苗が育つ|しもが おわり、いねの なえが そだつ|Frost ends, rice seedlings grow
牡丹華|ぼたんはなさく|ぼたんの花が咲く|ぼたんの はなが さく|Peonies bloom
蛙始鳴|かわずはじめてなく|かえるが鳴きはじめる|かえるが なきはじめる|Frogs start to call
蚯蚓出|みみずいずる|みみずが地面に出てくる|みみずが じめんに でて くる|Earthworms surface
竹笋生|たけのこしょうず|たけのこが生えてくる|たけのこが はえて くる|Bamboo shoots come up
蚕起食桑|かいこおきてくわをはむ|蚕が桑の葉をさかんに食べる|かいこが くわの はを たべる|Silkworms feast on mulberry
紅花栄|べにばなさかう|べに花がさかんに咲く|べにばなが さかんに さく|Safflowers bloom
麦秋至|むぎのときいたる|麦が実り、取り入れのころ|むぎが みのり、とりいれの ころ|Wheat ripens for harvest
蟷螂生|かまきりしょうず|かまきりが生まれる|かまきりが うまれる|Praying mantises hatch
腐草為蛍|くされたるくさほたるとなる|草のかげから蛍が光り出す|くさの かげから ほたるが ひかりだす|Fireflies glow from the damp grass
梅子黄|うめのみきばむ|梅の実が黄色く熟す|うめの みが きいろく じゅくす|Plums turn yellow
乃東枯|なつかれくさかるる|冬に芽を出したうつぼ草が枯れる|ふゆに めを だした うつぼぐさが かれる|Self-heal withers
菖蒲華|あやめはなさく|あやめの花が咲く|あやめの はなが さく|Irises bloom
半夏生|はんげしょうず|半夏（からすびしゃく）が生える|からすびしゃくが はえる|Crow-dipper sprouts
温風至|あつかぜいたる|熱い風が吹いてくる|あつい かぜが ふいて くる|Hot winds arrive
蓮始開|はすはじめてひらく|はすの花が開きはじめる|はすの はなが ひらきはじめる|Lotus flowers begin to open
鷹乃学習|たかすなわちわざをならう|鷹のひなが飛ぶことをおぼえる|たかの ひなが とぶ ことを おぼえる|Young hawks learn to fly
桐始結花|きりはじめてはなをむすぶ|桐が実を結びはじめる|きりが みを むすびはじめる|Paulownia trees set seed
土潤溽暑|つちうるおうてむしあつし|土がしめって蒸し暑い|つちが しめって むしあつい|Damp earth, humid heat
大雨時行|たいうときどきにふる|時どき大雨が降る|ときどき おおあめが ふる|Heavy rains come at times
涼風至|すずかぜいたる|涼しい風が立ちはじめる|すずしい かぜが たちはじめる|Cool winds begin
寒蝉鳴|ひぐらしなく|ひぐらしが鳴く|ひぐらしが なく|Evening cicadas sing
蒙霧升降|ふかききりまとう|深い霧が立ちこめる|ふかい きりが たちこめる|Thick fog rolls in
綿柎開|わたのはなしべひらく|綿の実がはじける|わたの みが はじける|Cotton bolls open
天地始粛|てんちはじめてさむし|暑さがようやくおさまる|あつさが ようやく おさまる|The heat finally eases
禾乃登|こくものすなわちみのる|稲が実る|いねが みのる|Rice ripens
草露白|くさのつゆしろし|草の露が白く光る|くさの つゆが しろく ひかる|Dew shines white on the grass
鶺鴒鳴|せきれいなく|せきれいが鳴く|せきれいが なく|Wagtails sing
玄鳥去|つばめさる|つばめが南へ帰る|つばめが みなみへ かえる|Swallows leave
雷乃収声|かみなりすなわちこえをおさむ|雷が鳴らなくなる|かみなりが ならなく なる|Thunder falls silent
蟄虫坏戸|むしかくれてとをふさぐ|虫が土にもぐって戸を閉じる|むしが つちに もぐる|Insects close their burrows
水始涸|みずはじめてかるる|田の水を抜いて稲刈りのしたく|たんぼの みずを ぬいて いねかりの したく|Fields are drained for harvest
鴻雁来|こうがんきたる|雁が北から渡ってくる|がんが きたから わたって くる|Wild geese arrive
菊花開|きくのはなひらく|菊の花が咲く|きくの はなが さく|Chrysanthemums bloom
蟋蟀在戸|きりぎりすとにあり|戸口で秋の虫が鳴く|とぐちで あきの むしが なく|Crickets chirp by the door
霜始降|しもはじめてふる|霜が降りはじめる|しもが おりはじめる|First frosts
霎時施|こさめときどきふる|小雨が時どき降る|こさめが ときどき ふる|Light rain now and then
楓蔦黄|もみじつたきばむ|もみじやつたが色づく|もみじや つたが いろづく|Maples and ivy change color
山茶始開|つばきはじめてひらく|山茶花が咲きはじめる|さざんかが さきはじめる|Sasanqua camellias begin to bloom
地始凍|ちはじめてこおる|大地が凍りはじめる|だいちが こおりはじめる|The ground starts to freeze
金盞香|きんせんかさく|水仙の花が咲いて香る|すいせんの はなが さいて かおる|Daffodils bloom, fragrant
虹蔵不見|にじかくれてみえず|虹を見かけなくなる|にじを みかけなく なる|Rainbows hide away
朔風払葉|きたかぜこのはをはらう|北風が木の葉を払う|きたかぜが このはを はらう|North wind sweeps the leaves
橘始黄|たちばなはじめてきばむ|橘の実が黄色くなりはじめる|たちばなの みが きいろく なりはじめる|Tachibana citrus turns yellow
閉塞成冬|そらさむくふゆとなる|空が重く、冬らしくなる|そらが おもく、ふゆらしく なる|Heavy skies, real winter
熊蟄穴|くまあなにこもる|熊が穴にこもる|くまが あなに こもる|Bears retire to their dens
鱖魚群|さけのうおむらがる|鮭が群れて川を上る|さけが むれて かわを のぼる|Salmon run upriver
乃東生|なつかれくさしょうず|うつぼ草が芽を出す|うつぼぐさが めを だす|Self-heal sprouts
麋角解|さわしかのつのおつる|大きな鹿の角が落ちる|おおきな しかの つのが おちる|Great deer shed their antlers
雪下出麦|ゆきくだりてむぎのびる|雪の下で麦が芽を出す|ゆきの したで むぎが めを だす|Wheat sprouts under the snow
芹乃栄|せりすなわちさかう|せりがよく育つ|せりが よく そだつ|Water dropwort thrives
水泉動|しみずあたたかをふくむ|地中で凍った泉が動きはじめる|こおった いずみが うごきはじめる|Frozen springs begin to stir
雉始雊|きじはじめてなく|きじの雄が鳴きはじめる|きじの おすが なきはじめる|Pheasants begin to call
款冬華|ふきのはなさく|ふきのとうが顔を出す|ふきのとうが かおを だす|Butterbur buds appear
水沢腹堅|さわみずこおりつめる|沢の水に厚い氷が張る|さわの みずに あつい こおりが はる|Streams freeze hard
鶏始乳|にわとりはじめてとやにつく|鶏が卵を産みはじめる|にわとりが たまごを うみはじめる|Hens begin to lay`.split('\n').map((l) => l.split('|'));
export const kouCount = KOU.length, kouRow = (i) => KOU[i];
// その日の終わり（日本時間24時）の太陽の方向で決める。節目が日のうちに来る日は、その日から次の候
const kouNo = (s, sunLon) => Math.floor((((sunLon(Date.parse(s + 'T00:00:00+09:00') + DAY) - 315) % 360) + 360) % 360 / 5);
// 二十四節気：七十二候を3つずつまとめたもの（立春から）
const SEKKI = '立春|りっしゅん|Start of spring 雨水|うすい|Rainwater 啓蟄|けいちつ|Insects awaken 春分|しゅんぶん|Spring equinox 清明|せいめい|Clear and bright 穀雨|こくう|Grain rain 立夏|りっか|Start of summer 小満|しょうまん|Lesser fullness 芒種|ぼうしゅ|Grain in ear 夏至|げし|Summer solstice 小暑|しょうしょ|Lesser heat 大暑|たいしょ|Greater heat 立秋|りっしゅう|Start of autumn 処暑|しょしょ|Heat subsides 白露|はくろ|White dew 秋分|しゅうぶん|Autumn equinox 寒露|かんろ|Cold dew 霜降|そうこう|Frost falls 立冬|りっとう|Start of winter 小雪|しょうせつ|Lesser snow 大雪|たいせつ|Greater snow 冬至|とうじ|Winter solstice 小寒|しょうかん|Lesser cold 大寒|だいかん|Greater cold'.split(/ (?=[一-龥])/).map((x) => x.split('|'));
export const sekkiOf = (i) => [SEKKI[Math.floor(i / 3)], i % 3];
const NTH = [['初候', 'さいしょの こう', 'first of 3'], ['次候', '2ばんめの こう', 'second of 3'], ['末候', 'さいごの こう', 'last of 3']];
export const sekkiCount = SEKKI.length;
export function kouOf(s, sunLon) {
  const i = kouNo(s, sunLon); let a = no(s), b = a;
  while (kouNo(at(a - 1), sunLon) === i) a--;
  while (kouNo(at(b + 1), sunLon) === i) b++;
  return { i, from: at(a), to: at(b) };
}
// 週番号（ISO 8601：月曜始まり。1月4日を含む週が第1週）
export function weekNo(s) { const n = no(s), thu = n + 3 - ((wd(s) + 6) % 7), y = at(thu).slice(0, 4); return Math.floor((thu - no(`${y}-01-01`)) / 7) + 1; }
// 潮の大きさの目安：月と太陽の方向の差（度）が 0・180 に近いほど大きく、90・270 に近いほど小さい
export const tideOf = (e) => { const d = ((e % 180) + 180) % 180; return d <= 24 || d >= 156 ? 'big' : d >= 66 && d <= 114 ? 'small' : 'mid'; };
const TIDE = { big: ['大きい（大潮のころ）', 'おおきい（おおしおの ころ）', 'Large (around spring tide)'], mid: ['中くらい', 'ちゅう くらい', 'Medium'], small: ['小さい（小潮のころ）', 'ちいさい（こしおの ころ）', 'Small (around neap tide)'] };

// ---- 今日のひとつ：数分でできる小さなこと。日付の順に1つ ----
const SMALL = `スマホの大事な写真を、もう1か所に写しておく|スマホの だいじな しゃしんを、もう 1かしょに うつして おく|Copy important photos to a second place
かばんの中のレシートを捨てる|かばんの なかの レシートを すてる|Clear old receipts from your bag
モバイルバッテリーを充電しておく|モバイル バッテリーを じゅうでん して おく|Charge your power bank
懐中電灯がつくか試す|かいちゅう でんとうが つくか ためす|Check that your torch works
冷蔵庫の、期限が近いものを手前に出す|れいぞうこの、きげんが ちかい ものを てまえに だす|Move food that expires soon to the front
飲み水の買い置きの期限を見る|のみみずの かいおきの きげんを みる|Check the dates on your stored water
使っていない月ぎめの契約を1つ見直す|つかって いない つきぎめの けいやくを 1つ みなおす|Review one subscription you do not use
玄関の、通り道をふさぐ物を1つどける|げんかんの、とおりみちを ふさぐ ものを 1つ どける|Clear one thing from your way out
大切な人の電話番号を、紙にも書いておく|たいせつな ひとの でんわ ばんごうを、かみにも かいて おく|Write key phone numbers on paper too
スマホの更新が来ていないか見る|スマホの こうしんが きて いないか みる|Check your phone for updates
歯ブラシの毛先が開いていないか見る|はブラシの けさきが ひらいて いないか みる|See if your toothbrush needs replacing
コンセントのほこりを取る。プラグを抜いてから|コンセントの ほこりを とる。プラグを ぬいてから|Dust a plug, after unplugging it
寝る場所に、倒れそうな物がないか見る|ねる ばしょに、たおれそうな ものが ないか みる|Look for things that could fall where you sleep
家から近い避難場所を1つ確かめる|いえから ちかい ひなん ばしょを 1つ たしかめる|Look up one evacuation site near you
使い回しのパスワードを1つだけ変える|つかいまわしの パスワードを 1つ だけ かえる|Change one reused password
窓を開けて、空気を入れかえる|まどを あけて、くうきを いれかえる|Open a window for fresh air
薬の残りと、期限を見る|くすりの のこりと、きげんを みる|Check what medicine you have and its dates
使わないアプリを1つ消す|つかわない アプリを 1つ けす|Delete one app you do not use
電池の買い置きを数える|でんちの かいおきを かぞえる|Count your spare batteries
財布のカードを1枚へらす|さいふの カードを 1まい へらす|Remove one card from your wallet
火災警報器のボタンを押して、鳴るか試す|かさい けいほうきの ボタンを おして、なるか ためす|Press the button on your smoke alarm to test it
しばらく会っていない人に、ひとこと送る|しばらく あって いない ひとに、ひとこと おくる|Send a short note to someone you miss
スマホの文字を、見やすい大きさにする|スマホの もじを、みやすい おおきさに する|Set your phone text to a comfortable size
期限切れの調味料を1つ捨てる|きげんぎれの ちょうみりょうを 1つ すてる|Throw out one expired seasoning
肩を回して、遠くを1分ながめる|かたを まわして、とおくを 1ぷん ながめる|Roll your shoulders and look into the distance
明日着る服を、先に出しておく|あした きる ふくを、さきに だして おく|Lay out tomorrow’s clothes
書類を1枚だけ片づける|しょるいを 1まい だけ かたづける|File just one piece of paper
トイレットペーパーの残りを数える|トイレット ペーパーの のこりを かぞえる|Count your toilet rolls
カーテンのすき間から、空を見る|カーテンの すきまから、そらを みる|Peek at the sky
今日よかったことを1つ思い出す|きょう よかった ことを 1つ おもいだす|Recall one good thing from today
なにもしない。休むのも用事のうち|なにも しない。やすむのも ようじの うち|Do nothing. Rest counts too`.split('\n').map((l) => l.split('|'));
export const smallCount = SMALL.length, smallOf = (s) => SMALL[no(s) % SMALL.length];

// ---- 画面に描く ----
export function setupLife(a) {
  const D = document, $ = (id) => D.getElementById(id), { say, el, dateText, hol, sunLon, sunTimes, clock, todayOf } = a;
  const row = (k, v, s) => { const w = el('div'), dd = el('dd', '', v); if (s) dd.append(el('span', 'tl-s', s)); w.append(el('dt', '', k), dd); return w; };
  const away = (k) => (k === 0 ? say(['今日', 'きょう', 'Today']) : k === 1 ? say(['明日', 'あした', 'Tomorrow']) : say([`あと${k}日`, `あと ${k}にち`, `In ${k} days`]));
  const KIND = { storm: ['外出', 'がいしゅつ', 'Going out'], rain: ['傘', 'かさ', 'Rain'], wear: ['服', 'ふく', 'Clothes'], wash: ['洗濯', 'せんたく', 'Laundry'], pipe: ['水道', 'すいどう', 'Pipes'], ice: ['足もと', 'あしもと', 'Footing'], heat: ['暑さ', 'あつさ', 'Heat'], home: ['帰り道', 'かえりみち', 'Way home'], night: ['今夜のうちに', 'こんやの うちに', 'Tonight'] };
  // 天気に関係なく言えること。1段3枚の並びが半端になるときだけ、足りない分を足す（spot：選んだ地域の目印の地点）
  function fillers(spot) {
    const t = at(no(todayOf()) + 1), s = spot ? sunTimes(t, spot[0], spot[1])[1] : NaN, out = [];
    if (Number.isFinite(s)) out.push({ kind: 'home', text: [`日の入りは${clock(s)}ごろ。暗くなってから歩くなら、明るい色の服や反射材を`, `ひのいりは ${clock(s)}ごろ。くらく なってから あるくなら、あかるい いろの ふくや はんしゃざいを`, `Sunset is around ${clock(s)}. If you walk after dark, wear light colors or a reflector`] });
    out.push({ kind: 'night', text: ['携帯電話を充電して、かばんと鍵を決まった場所に', 'けいたい でんわを じゅうでん して、かばんと かぎを きまった ばしょに', 'Charge your phone, and put your bag and keys in their usual place'] });
    return out;
  }
  function drawPrep(d, spot) { // d：明日の予報（無いときは出さない）
    const box = $('tlPrep'), rows = prepare(d); $('tlPrepBox').hidden = !rows.length;
    for (const f of rows.length ? fillers(spot) : []) if (rows.length % 3) rows.push(f);
    box.replaceChildren(...rows.map((r) => { const li = el('li', r.kind === 'storm' || r.kind === 'pipe' || r.kind === 'ice' || r.kind === 'heat' ? 'care' : ''); li.append(el('b', '', say(KIND[r.kind])), el('span', '', say(r.text))); return li; }));
  }
  function drawLife(today) {
    const H = (s) => hol(s), state = (off) => { const c = off(today, H); return c ? say([`お休み。次は${dateText(forward(today, (s) => off(s, H)))}`, `おやすみ。つぎは ${dateText(forward(today, (s) => off(s, H)))}`, `Closed. Next open ${dateText(forward(today, (s) => off(s, H)))}`]) : say(['開いている日', 'あいて いる ひ', 'Open today']); };
    const b = longBreak(today, H), n = no(today);
    $('tlOpen').replaceChildren(
      row(say(['役所の窓口', 'やくしょの まどぐち', 'Government offices']), state(officeOff), say(['土日・祝日と12月29日〜1月3日が休み（国の決まり）。市区町村の窓口は、違うことがあります。', 'どようび・にちようび・しゅくじつと、12がつ 29にち〜1がつ みっかが やすみ。しちょうそんは、ちがう ことが あります。', 'Closed on weekends, holidays and 29 Dec – 3 Jan by national law. City offices may differ.'])),
      row(say(['銀行の窓口', 'ぎんこうの まどぐち', 'Bank counters']), state(bankOff), say(['土日・祝日と12月31日〜1月3日が休み。店やATMによって違います。', 'どようび・にちようび・しゅくじつと、12がつ 31にち〜1がつ みっかが やすみ。みせや ATMに よって ちがいます。', 'Closed on weekends, holidays and 31 Dec – 3 Jan. Branches and ATMs vary.'])),
      ...(b ? [row(say(['次の連休（3日以上）', 'つぎの れんきゅう（みっか いじょう）', 'Next long weekend']), b.from <= today ? say([`いま${b.days}連休（${dateText(b.to)}まで）`, `いま ${b.days}れんきゅう（${dateText(b.to)} まで）`, `Now, until ${dateText(b.to)} (${b.days} days)`]) : `${away(no(b.from) - n)}${say(['（', '（', ' ('])}${dateText(b.from)}${say(['から', 'から', ', '])}${say([`${b.days}連休）`, ` ${b.days}れんきゅう）`, `${b.days} days)`])}`, say(['土日と祝日だけで数えています。', 'どようび・にちようびと しゅくじつ だけで かぞえて います。', 'Counting weekends and public holidays only.']))] : []));
    a.more('tlDues', dues(today, H).map((d) => {
      const li = el('li'), box = el('div'), l = el('a', '', say(d.name)), t = el('time', '', dateText(d.day)); t.append(el('b', '', away(d.k)));
      l.href = d.url; l.target = '_blank'; l.rel = 'noopener noreferrer'; box.append(l, el('p', '', say(d.note))); li.append(t, box); return li;
    }));
  }
  function drawSky(today, spot, name, moon) { // spot：選んだ地域の目印の地点
    const J = (ms) => (Number.isFinite(ms) ? clock(ms) : '—'), day = (s) => { const [r, x] = sunTimes(s, spot[0], spot[1]); return x - r; };
    const [r, s] = sunTimes(today, spot[0], spot[1]), [r6, s6] = sunTimes(today, spot[0], spot[1], -6), s18 = sunTimes(today, spot[0], spot[1], -18)[1], len = Math.round(day(today) / 6e4), diff = Math.round((day(today) - day(at(no(today) - 1))) / 1e3), m = Math.floor(Math.abs(diff) / 60), sec = Math.abs(diff) % 60;
    const more = diff >= 0, ja = `${m ? `${m}分` : ''}${sec}秒`, ka = `${m ? `${m}ふん ` : ''}${sec}びょう`, en = `${m ? `${m} min ` : ''}${sec} s`;
    $('tlSky').replaceChildren(
      row(say(['日の出・日の入り', 'ひので・ひのいり', 'Sunrise and sunset']), say([`${J(r)}・${J(s)}`, `${J(r)}・${J(s)}`, `${J(r)}, ${J(s)}`]), say([`灯りなしで動ける明るさは、${J(r6)}ごろから${J(s6)}ごろまで。`, `あかり なしで うごける あかるさは、${J(r6)}ごろから ${J(s6)}ごろまで。`, `Light enough to be outside without a lamp from about ${J(r6)} to ${J(s6)}.`])),
      row(say(['昼の長さ', 'ひるの ながさ', 'Daylight']), say([`${Math.floor(len / 60)}時間${len % 60}分`, `${Math.floor(len / 60)}じかん ${len % 60}ふん`, `${Math.floor(len / 60)} h ${len % 60} min`]), say(more ? [`昨日より、およそ${ja}長い。`, `きのうより、およそ ${ka} ながい。`, `About ${en} longer than yesterday.`] : [`昨日より、およそ${ja}短い。`, `きのうより、およそ ${ka} みじかい。`, `About ${en} shorter than yesterday.`])),
      row(say(['空が真っ暗になる', 'そらが まっくらに なる', 'Fully dark']), say([`${J(s18)}ごろ`, `${J(s18)}ごろ`, `Around ${J(s18)}`]), say([`星を見るなら、このあと。今夜の月は${moon.name}。`, `ほしを みるなら、この あと。こんやの つきは ${moon.name}。`, `The best time for stars is after this. Moon: ${moon.name}.`])),
      row(say(['潮の満ち引きの大きさ', 'しおの みちひきの おおきさ', 'Tidal range']), say(TIDE[tideOf(moon.e)]), say(['月の形からの目安。時刻と高さは、下の潮位表で。', 'つきの かたちからの めやす。じこくと たかさは、したの ちょういひょうで。', 'Estimated from the moon. See the tide tables below for times and heights.'])));
    $('tlSkyAt').textContent = name;
  }
  function drawCal(today) {
    const k = kouOf(today, sunLon), w = KOU[k.i], [sk, nth] = sekkiOf(k.i), n = el('b', '', say([`${sk[0]}（${sk[1]}）・${NTH[nth][0]}`, `${sk[1]}・${NTH[nth][1]}`, `${sk[2]}, ${NTH[nth][2]}`]));
    $('tlKou').replaceChildren(n, say([`${w[0]}（${w[1]}）。${w[2]}ころ。`, `${w[1]}。${w[3]} ころ。`, `${w[0]}: ${w[4]}. `]), el('span', 'tl-s', say([`${dateText(k.from)}〜${dateText(k.to)}`, `${dateText(k.from)}〜${dateText(k.to)}`, `${dateText(k.from)} – ${dateText(k.to)}`])));
    $('tlWeek').replaceChildren(el('b', '', say([`第${weekNo(today)}週`, `だい ${weekNo(today)}しゅう`, `Week ${weekNo(today)}`])), say(['月曜始まりの、国際的な数え方（ISO 8601）です。', 'げつようび はじまりの、せかいで つかう かぞえかた です。', 'ISO 8601, weeks starting on Monday.']));
    $('tlSmall').textContent = say(smallOf(today));
  }
  return { drawPrep, drawLife, drawSky, drawCal };
}
