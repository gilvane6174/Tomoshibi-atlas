// 今日の世界：予報・この2日の地震・各地のイベント・旅の目安・季節の確認・今夜の空・旬・用語。today.js から呼ばれる。
// 通信も保存もしない（読むのは today.js が読んだ data/today.json の中身だけ）。画面は createElement と textContent だけで作る
import { PREF_KANA } from './pref-top.js';
import { AREAS, areasOf, mainArea, nearestArea } from './jma-areas.js';
import { FLOWERS, partyUrl, nearestSights } from './today-places.js';
import { LOCAL } from './local-links.js';
import { kouOf, kouRow, sekkiOf } from './today-life.js';

const D = document, $ = (id) => D.getElementById(id), DAY = 864e5;
const PREF = '北海道 青森県 岩手県 宮城県 秋田県 山形県 福島県 茨城県 栃木県 群馬県 埼玉県 千葉県 東京都 神奈川県 新潟県 富山県 石川県 福井県 山梨県 長野県 岐阜県 静岡県 愛知県 三重県 滋賀県 京都府 大阪府 兵庫県 奈良県 和歌山県 鳥取県 島根県 岡山県 広島県 山口県 徳島県 香川県 愛媛県 高知県 福岡県 佐賀県 長崎県 熊本県 大分県 宮崎県 鹿児島県 沖縄県'.split(' ');
const PREF_EN = 'Hokkaido Aomori Iwate Miyagi Akita Yamagata Fukushima Ibaraki Tochigi Gunma Saitama Chiba Tokyo Kanagawa Niigata Toyama Ishikawa Fukui Yamanashi Nagano Gifu Shizuoka Aichi Mie Shiga Kyoto Osaka Hyogo Nara Wakayama Tottori Shimane Okayama Hiroshima Yamaguchi Tokushima Kagawa Ehime Kochi Fukuoka Saga Nagasaki Kumamoto Oita Miyazaki Kagoshima Okinawa'.split(' ');
// 気象庁の平年値（1991〜2020年）：[地点, 読み, 英語, 受け持つ県, 月ごとの平均気温, さくらの開花, かえでの紅葉, 梅雨入り, 梅雨明け]
const T = (s) => s.split(',').map(Number);
const CLIMATE = [
  ['札幌', 'さっぽろ', 'Sapporo', [1, 1], T('-3.2,-2.7,1.1,7.3,13,17,21.1,22.3,18.6,12.1,5.2,-.9'), '05-01', '10-28'],
  ['仙台', 'せんだい', 'Sendai', [2, 7], T('2,2.4,5.5,10.7,15.6,19.2,22.9,24.4,21.2,15.7,9.8,4.5'), '04-08', '11-21', '06-12', '07-24'],
  ['東京', 'とうきょう', 'Tokyo', [8, 14], T('5.4,6.1,9.4,14.3,18.8,21.9,25.7,26.9,23.3,18,12.5,7.7'), '03-24', '11-28', '06-07', '07-19'],
  ['新潟', 'にいがた', 'Niigata', [15, 18], T('2.5,3.1,6.2,11.3,16.7,20.9,24.9,26.5,22.5,16.7,10.5,5.3'), '04-08', '11-15', '06-11', '07-23'],
  ['長野', 'ながの', 'Nagano', [19, 20], T('-.4,.4,4.3,10.6,16.4,20.4,24.3,25.4,21,14.4,7.9,2.3'), '04-11', '11-12', '06-07', '07-19'],
  ['名古屋', 'なごや', 'Nagoya', [21, 24], T('4.8,5.5,9.2,14.6,19.4,23,26.9,28.2,24.5,18.6,12.6,7.2'), '03-24', '11-28', '06-06', '07-19'],
  ['大阪', 'おおさか', 'Osaka', [25, 30], T('6.2,6.6,9.9,15.2,20.1,23.6,27.7,29,25.2,19.5,13.8,8.7'), '03-27', '12-01', '06-06', '07-19'],
  ['広島', 'ひろしま', 'Hiroshima', [31, 35], T('5.4,6.2,9.5,14.8,19.6,23.2,27.2,28.5,24.7,18.8,12.9,7.5'), '03-25', '11-22', '06-06', '07-19'],
  ['高松', 'たかまつ', 'Takamatsu', [36, 39], T('5.9,6.3,9.4,14.7,19.8,23.3,27.5,28.6,24.7,19,13.2,8.1'), '03-27', '11-23', '06-05', '07-17'],
  ['福岡', 'ふくおか', 'Fukuoka', [40, 44], T('6.9,7.8,10.8,15.4,19.9,23.3,27.4,28.4,24.7,19.6,14.2,9.1'), '03-22', '12-01', '06-04', '07-19'],
  ['鹿児島', 'かごしま', 'Kagoshima', [45, 46], T('8.7,9.9,12.8,17.1,21,24,28.1,28.8,26.3,21.6,16.2,10.9'), '03-26', '12-15', '05-30', '07-15'],
  ['那覇', 'なは', 'Naha', [47, 47], T('17.3,17.5,19.1,21.5,24.2,27.2,29.1,29,27.9,25.5,22.5,19'), '01-16', '', '05-10', '06-21'],
];
// 世界の地点の平年値（気象庁「世界の地点別平年値」）：国 → [地点, 英語, 月ごとの平均気温, 月ごとの降水量]
const WORLD_CLIMATE = {
  KOR: ['ソウル', 'Seoul', T('-1.9,.7,6.1,12.6,18.3,22.7,25.3,26.1,21.7,15.1,7.5,.2'), T('16,28,37,72,104,130,415,348,142,52,51,24')], CHN: ['ペキン', 'Beijing', T('-2.8,.6,7.5,15.1,21.3,25.3,27.2,26,21.2,13.8,5.2,-1'), T('2,6,9,22,37,73,171,114,53,29,14,3')],
  HKG: ['カオルン', 'Kowloon', T('16.1,16.8,19.1,22.7,26,28,28.6,28.4,27.6,25.3,21.9,17.8'), T('33,37,69,139,285,454,382,456,321,117,39,29')], THA: ['バンコク', 'Bangkok', T('27.6,28.7,29.8,30.8,30.5,29.8,29.3,29.1,28.7,28.5,28.4,27.4'), T('24,19,54,93,215,210,183,212,344,304,47,14')],
  MYS: ['クアラルンプール', 'Kuala Lumpur', T('27.3,27.7,28.1,28.1,28.5,28.4,28,28,27.7,27.5,27.1,27'), T('231,196,272,304,220,142,166,173,218,281,357,284')], IND: ['ニューデリー', 'New Delhi', T('13.9,17.6,22.9,29.1,32.7,33.3,31.5,30.4,29.6,26.2,20.5,15.6'), T('20,26,21,13,26,88,197,226,131,17,5,11')],
  LKA: ['コロンボ', 'Colombo', T('27.2,27.6,28.4,28.6,28.9,28.3,28.1,28.1,27.9,27.5,27.3,27.2'), T('87,81,112,229,303,198,120,120,264,347,322,187')], USA: ['ニューヨーク', 'New York', T('1.2,2.2,5.9,11.8,17.4,22.7,26,25.2,21.4,15.1,9.3,4.3'), T('83,74,102,97,91,103,107,112,98,97,80,105')],
  DEU: ['ベルリン', 'Berlin', T('1.2,2.1,5.2,10.2,14.6,18,20.1,19.7,15.3,10.2,5.4,2.3'), T('49,37,41,30,50,57,71,58,46,45,43,42')], AUT: ['ウィーン', 'Vienna', T('.8,2.3,6.1,11.3,15.8,19.6,21.4,20.9,15.7,10.5,5.8,1.5'), T('42,38,52,42,80,70,78,66,65,47,46,46')],
  CHE: ['ジュネーブ', 'Geneva', T('2.3,3,6.9,10.6,14.7,18.4,20.7,20.2,15.9,11.4,6.2,3'), T('72,55,61,66,78,81,78,80,87,94,88,88')], ESP: ['マドリード', 'Madrid', T('6.5,8,11.3,13.6,17.5,22.7,26.1,25.7,21,15.4,9.9,7'), T('32,34,33,47,49,22,11,10,23,61,54,48')],
  PRT: ['リスボン', 'Lisbon', T('11.6,12.3,14.5,15.8,18.3,20.9,22.6,23.2,21.5,18.6,14.7,12.4'), T('96,76,74,72,52,16,2,8,36,100,132,100')], FIN: ['ヘルシンキ', 'Helsinki', T('-4.3,-4.8,-1.4,4.5,10.4,15.2,18.2,16.5,11.6,5.7,1.3,-1.9'), T('55,36,33,35,39,63,59,76,60,84,73,61')],
  NOR: ['オスロ', 'Oslo', T('-4.4,-4.2,-.5,4.6,10.1,14.2,16.5,15.1,10.6,5,.4,-3.5'), T('64,47,45,50,66,78,82,101,80,96,89,67')], FRA: ['ニース', 'Nice', T('8.7,9.3,11.7,14.1,17.8,21.6,24.2,24.5,21,17.1,12.6,9.4'), T('74,51,51,69,40,36,14,17,79,126,138,90')],
  TUR: ['アンカラ', 'Ankara', T('.9,3,6.9,11.5,16.7,20.9,24.4,24.2,19.6,13.9,7.2,2.8'), T('39,35,49,42,52,42,16,15,16,33,33,41')], AUS: ['ブリズベン', 'Brisbane', T('25.2,24.9,23.7,21.1,18.2,15.8,15,15.8,18.4,20.5,22.5,24'), T('127,152,118,68,94,66,33,33,33,77,89,123')],
GBR: ['ロンドン', 'London', T('5.7,6,8,10.5,13.7,16.8,19,18.7,15.9,12.3,8.5,6.1'), T('60,47,42,43,47,50,47,58,46,66,69,60')],
  SGP: ['シンガポール', 'Singapore', T('26.8,27.3,27.9,28.2,28.6,28.5,28.2,28.1,28,27.9,27.2,26.8'), T('221,105,151,164,164,137,145,149,133,167,254,333')],
  GRC: ['アテネ', 'Athens', T('10.1,10.6,12.8,16.2,21.1,26.1,28.9,29,24.7,20.1,15.5,11.7'), T('52,37,38,26,16,10,9,3,17,37,66,66')],
  PHL: ['マニラ', 'Manila', T('26.4,26.9,28.2,29.7,29.8,29.1,28,27.7,27.8,27.9,27.7,26.8'), null],
  VNM: ['ホーチミン', 'Ho Chi Minh City', T('26.8,27.8,29.2,30,29.7,28.5,28.1,28.1,27.7,27.5,27.5,26.8'), null],
  IRL: ['ダブリン', 'Dublin', T('5.3,5.5,6.5,8.1,10.8,13.4,15.1,15,13,10.3,7.3,5.6'), T('62,53,53,55,57,64,63,72,61,80,86,73')],
  POL: ['ワルシャワ', 'Warsaw', T('-1.5,-.4,3.2,9.2,14.3,17.7,19.7,19.1,14,8.6,3.9,-.1'), T('33,30,29,34,56,62,82,61,52,41,36,37')],
  CZE: ['プラハ', 'Prague', T('-.8,.3,4,9.1,13.4,16.8,18.7,18.5,13.9,8.7,3.8,.3'), T('20,17,29,27,60,71,76,66,39,34,29,25')],
  TWN: ['タイペイ', 'Taipei', T('16.4,16.9,18.8,22.3,25.6,28.2,29.9,29.4,27.7,24.6,22,18.1'), T('109,158,169,167,260,346,229,387,353,161,107,94')],
  CAN: ['バンクーバー', 'Vancouver', T('3.9,5.2,7.1,9.7,12.9,15.5,17.7,18.1,15,10.3,6.1,3.9'), T('172,100,106,95,68,63,48,44,45,115,177,168')],
  ZAF: ['ケープタウン', 'Cape Town', T('21.6,21.7,20.2,17.7,15.3,13.1,12.5,12.9,14.4,16.8,18.5,20.6'), T('10,11,13,41,63,89,81,73,44,29,26,12')],
  ARG: ['ブエノスアイレス', 'Buenos Aires', T('24.6,23.6,22,18.5,15.3,12.3,11.2,12.9,14.7,17.6,20.5,23.2'), T('130,95,121,120,89,55,54,56,58,89,96,105')],
  RUS: ['モスクワ', 'Moscow', T('-6.2,-5.9,-.7,6.9,13.6,17.3,19.7,17.6,11.9,5.8,-.5,-4.4'), T('53,44,39,37,61,77,84,78,66,70,52,51')],
  ARE: ['アブダビ', 'Abu Dhabi', T('19.2,20.6,23.4,27.7,31.8,33.8,35.5,36,33.3,29.8,25.2,21.1'), T('9,6,13,5,0,0,0,0,0,0,3,7')],
  MNG: ['ウランバートル', 'Ulaanbaatar', T('-21.4,-16.2,-6.1,3.1,10.3,16.3,19.1,16.8,10.2,1.1,-10.4,-19'), T('2,3,4,9,21,45,80,66,28,10,7,3')],
  ISL: ['レイキャビク', 'Reykjavik', T('.7,.6,1.2,3.7,6.7,9.9,11.7,11.1,8.5,4.9,2.2,.8'), T('87,91,81,59,52,43,51,65,87,80,87,97')],
  HUN: ['ブダペスト', 'Budapest', T('0,2,6.5,12.4,16.9,20.7,22.5,22.2,16.9,11.4,5.9,.9'), T('31,31,32,35,66,66,74,59,51,44,47,39')],
  MEX: ['メキシコシティ', 'Mexico City', T('14.4,16.5,18.1,19.7,19.8,18.5,17.5,17.6,17.2,16.6,15.4,14.9'), T('7,3,13,43,80,185,235,192,152,73,12,9')],
  PER: ['リマ', 'Lima', T('22.8,23.6,23.1,21.1,19.2,17.9,17.3,16.5,16.7,17.6,19,20.8'), T('0,1,0,0,0,0,0,0,1,0,0,0')], MAR: ['カサブランカ', 'Casablanca', T('13,14,15.6,17.1,19.3,21.4,23,23.5,22.4,20.3,16.7,14.5'), T('66,44,41,33,16,3,1,0,12,46,71,70')],
};
// 季節の確認：その月に見る人が多い、公式のページ。[月, 名前, 読み, 英語, ひとこと, 読み, 英語, URL]
const SEASON = [
  [[2, 3, 4, 5], '花粉', 'かふん', 'Pollen', 'スギ・ヒノキの飛ぶ量（環境省）', 'スギ・ヒノキの とぶ りょう（かんきょうしょう）', 'Cedar and cypress counts (Ministry of the Environment)', 'https://www.env.go.jp/chemi/anzen/kafun/'],
  [[3, 4, 5], '黄砂', 'こうさ', 'Yellow dust', '黄砂の予測図（気象庁）', 'こうさの よそくず（きしょうちょう）', 'Forecast maps (JMA)', 'https://www.data.jma.go.jp/env/kosahp/aerosol.html'],
  [[5, 6, 7, 8, 9, 10], '熱中症', 'ねっちゅうしょう', 'Heat', '暑さ指数と警戒情報（環境省）', 'あつさ しすうと けいかい じょうほう（かんきょうしょう）', 'Heat index and alerts (Ministry of the Environment)', 'https://www.wbgt.env.go.jp/'],
  [[6, 7, 8, 9, 10], '台風', 'たいふう', 'Typhoons', 'いまの台風と進路（気象庁）', 'いまの たいふうと しんろ（きしょうちょう）', 'Current tracks (JMA)', 'https://www.jma.go.jp/bosai/map.html'],
  [[12, 1, 2, 3], '雪', 'ゆき', 'Snow', '積もった深さと、6時間先まで（気象庁）', 'つもった ふかさと、6じかん さきまで（きしょうちょう）', 'Depth now and six hours ahead (JMA)', 'https://www.jma.go.jp/bosai/snow/'],
  // 1年を通して出すもの。行の数が半端になるときだけ、最後の1つを足してそろえる（drawSeason）
  [[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], '空気のよごれ・PM2.5', 'くうきの よごれ・PM2.5', 'Air quality, PM2.5', '全国の測定値（環境省 そらまめくん）', 'ぜんこくの そくていち（かんきょうしょう そらまめくん）', 'Readings across Japan (Ministry of the Environment)', 'https://soramame.env.go.jp/'],
];
const SEASON_FILL = [[], '2週間先までの気温', '2しゅうかん さきまでの きおん', 'Temperatures two weeks ahead', 'これからの暑さ・寒さの目安（気象庁）', 'これからの あつさ・さむさの めやす（きしょうちょう）', 'How warm or cold it will get (JMA)', 'https://www.data.jma.go.jp/cpd/twoweek/'];
// 旬の食べもの（農林水産省「学ぼう！日本と世界の食べ物」の、季節ごとの例）
const SHUN_URL = 'https://www.maff.go.jp/j/syokuiku/kodomo_navi/learn/seasons1.html';
const SHUN = [
  [['ハクサイ', 'Napa cabbage'], ['ミカン', 'Mandarin oranges'], ['ブリ', 'Yellowtail'], ['ダイコン', 'Daikon radish'], ['ブロッコリー', 'Broccoli'], ['カキ（牡蠣）', 'Oysters', 'カキ（かい）'], ['ネギ', 'Long green onions']],
  [['菜の花', 'Rapeseed blossoms', 'なのはな'], ['イチゴ', 'Strawberries'], ['アサリ', 'Clams'], ['タケノコ', 'Bamboo shoots'], ['ソラマメ', 'Broad beans'], ['アスパラガス', 'Asparagus']],
  [['キュウリ', 'Cucumbers'], ['トマト', 'Tomatoes'], ['アジ', 'Horse mackerel'], ['スイカ', 'Watermelon'], ['モモ', 'Peaches'], ['ピーマン', 'Green peppers'], ['ゴーヤー', 'Bitter melon']],
  [['サツマイモ', 'Sweet potatoes'], ['カキ（柿）', 'Persimmons', 'カキ（くだもの）'], ['サンマ', 'Pacific saury'], ['栗', 'Chestnuts', 'くり'], ['シメジ', 'Shimeji mushrooms'], ['ギンナン', 'Ginkgo nuts'], ['ナシ', 'Japanese pears']],
];
// いまごろの花（月ごと。よく知られた花から、このサイトが選んだ例。咲く時期は地域と年でずれる）
const HANA = [
  [['水仙', 'すいせん', 'Daffodils'], ['椿', 'つばき', 'Camellias'], ['ロウバイ', 'ロウバイ', 'Wintersweet']], [['梅', 'うめ', 'Plum blossoms'], ['福寿草', 'ふくじゅそう', 'Pheasant’s eye'], ['椿', 'つばき', 'Camellias']],
  [['菜の花', 'なのはな', 'Rapeseed flowers'], ['桃の花', 'ももの はな', 'Peach blossoms'], ['木蓮', 'もくれん', 'Magnolias']], [['桜', 'さくら', 'Cherry blossoms'], ['チューリップ', 'チューリップ', 'Tulips'], ['たんぽぽ', 'たんぽぽ', 'Dandelions']],
  [['藤', 'ふじ', 'Wisteria'], ['牡丹', 'ぼたん', 'Peonies'], ['バラ', 'バラ', 'Roses']], [['紫陽花', 'あじさい', 'Hydrangeas'], ['花菖蒲', 'はなしょうぶ', 'Japanese irises'], ['クチナシ', 'クチナシ', 'Gardenias']],
  [['朝顔', 'あさがお', 'Morning glories'], ['蓮', 'はす', 'Lotus'], ['ひまわり', 'ひまわり', 'Sunflowers']], [['ひまわり', 'ひまわり', 'Sunflowers'], ['百日紅', 'さるすべり', 'Crape myrtle'], ['朝顔', 'あさがお', 'Morning glories']],
  [['彼岸花', 'ひがんばな', 'Red spider lilies'], ['萩', 'はぎ', 'Bush clover'], ['コスモス', 'コスモス', 'Cosmos']], [['コスモス', 'コスモス', 'Cosmos'], ['金木犀', 'きんもくせい', 'Fragrant olive'], ['りんどう', 'りんどう', 'Gentians']],
  [['菊', 'きく', 'Chrysanthemums'], ['山茶花', 'さざんか', 'Sasanqua camellias'], ['ツワブキ', 'ツワブキ', 'Leopard plants']], [['山茶花', 'さざんか', 'Sasanqua camellias'], ['シクラメン', 'シクラメン', 'Cyclamens'], ['水仙', 'すいせん', 'Daffodils']],
];
const SEASONS = [['冬', 'ふゆ', 'winter'], ['春', 'はる', 'spring'], ['夏', 'なつ', 'summer'], ['秋', 'あき', 'autumn']];
// 空の見もの（国立天文台「ほしぞら情報」で確かめたもの。毎年ほぼ同じ時期の流星群は、年を書かない）
const SKY_URL = 'https://www.nao.ac.jp/astro/sky/';
const SKY = [
  ['2027-01-04', 'しぶんぎ座流星群', 'しぶんぎざ りゅうせいぐん', 'Quadrantid meteors', '見ごろは4日の夜明け前。暗い空で1時間に15〜20個くらい', 'みごろは よっかの よあけまえ。くらい そらで 1じかんに 15〜20こ くらい', 'Best before dawn on Jan 4; about 15–20 an hour under dark skies'],
  ['2027-01-22', 'この年でいちばん近い満月', 'この としで いちばん ちかい まんげつ', 'Closest full moon of 2027', '', '', ''],
  ['2027-02-20', '火星が地球に近づく', 'かせいが ちきゅうに ちかづく', 'Mars at its closest', '', '', ''],
  ['08-13', 'ペルセウス座流星群', 'ペルセウスざ りゅうせいぐん', 'Perseid meteors', '毎年、このころがいちばん多い時期', 'まいとし、この ころが いちばん おおい じき', 'Peaks around this date every year'],
  ['12-14', 'ふたご座流星群', 'ふたござ りゅうせいぐん', 'Geminid meteors', '毎年、このころがいちばん多い時期', 'まいとし、この ころが いちばん おおい じき', 'Peaks around this date every year'],
];
// 天気の言葉（気象庁の発表のまま）を、ひらがなと英語に
const W_KANA = [['風雪強い', 'ふうせつ つよい'], ['伴う', 'ともなう'], ['朝晩', 'あさばん'], ['昼過ぎ', 'ひるすぎ'], ['山沿い', 'やまぞい'], ['時々', ' ときどき '], ['一時', ' いちじ '], ['後', ' のち '], ['晴れ', 'はれ'], ['大雨', 'おおあめ'], ['大雪', 'おおゆき'], ['暴風雨', 'ぼうふうう'], ['暴風雪', 'ぼうふうせつ'], ['風雪', 'ふうせつ'], ['霧雨', 'きりさめ'], ['霧', 'きり'], ['雨', 'あめ'], ['雪', 'ゆき'], ['雷', 'かみなり'], ['強い', 'つよい'], ['激しい', 'はげしい'], ['所により', ' ところに より '], ['朝', 'あさ'], ['夕', 'ゆう'], ['夜', 'よる'], ['か', ' か ']];
const W_EN = [['風雪強い', 'strong wind and snow'], ['で雷を伴う', ' with thunder'], ['で暴風を伴う', ' with violent wind'], ['雷雨', 'thunderstorms'], ['みぞれ', 'sleet'], ['所により', ' in places '], ['時々', ' with some '], ['一時', ' with brief '], ['後', ', then '], ['晴れ', 'sun'], ['くもり', 'cloud'], ['大雨', 'heavy rain'], ['大雪', 'heavy snow'], ['暴風雨', 'stormy rain'], ['暴風雪', 'blizzard'], ['風雪', 'wind and snow'], ['霧雨', 'drizzle'], ['霧', 'fog'], ['雨', 'rain'], ['雪', 'snow'], ['雷', 'thunder'], ['か', ' or ']];
const INT = { 3: ['3', '3', '3'], 4: ['4', '4', '4'], '5-': ['5弱', '5じゃく', '5 Lower'], '5+': ['5強', '5きょう', '5 Upper'], '6-': ['6弱', '6じゃく', '6 Lower'], '6+': ['6強', '6きょう', '6 Upper'], 7: ['7', '7', '7'] };
const SVG = 'http://www.w3.org/2000/svg';

export function setupExtra(a) {
  const { say, el, ymd, dayNo, isoAt, dateText, EN, more } = a;
  let data = {}, state = 'loading';
  const q = new URLSearchParams(location.search).get('area') || '';
  let zone = AREAS.find((x) => x.code === q) || mainArea(13), area = zone.pref;
  const zoneName = (z = zone) => (areasOf(z.pref).length > 1 ? say(z.name) : ''), placeText = () => prefName(area) + (zoneName() ? (EN ? `, ${zoneName()}` : ` ${zoneName()}`) : '');
  const kn = (list, s) => list.reduce((t, [x, y]) => t.replaceAll(x, y), s).replace(/\s+/g, ' ').replace(/ ,/g, ',').trim();
  const words = (w) => say([w, kn(W_KANA, w), (() => { const s = kn(W_EN, w); return s[0].toUpperCase() + s.slice(1); })()]);
  // 「晴れ時々｜くもり」のように、言葉の切れ目でだけ折り返す
  const wordEl = (w) => { const e = el('span', 'tx-w'); words(w).split(/(?<=時々|一時|後)(?=.)/).forEach((x, i) => { if (i) e.append(el('wbr')); e.append(x); }); return e; };
  // 気象庁の地震の情報を最後に読めた時刻（サイト全体の更新とは別）。3時間より古い・一部を読めていない・一度も読めていないときは、「ひと目で」の札にも「なし」と出さない
  const quakeAt = () => Date.parse(('quakesAt' in data ? data.quakesAt : data.builtAt) || ''), quakeLate = () => !(Date.now() - quakeAt() < 3 * 36e5) || !!data.quakesPart;
  const prefName = (n) => say([PREF[n - 1], PREF_KANA[n - 1], PREF_EN[n - 1]]);
  const src = (name, url) => { const e = el('a', '', name); e.href = url; e.target = '_blank'; e.rel = 'noopener noreferrer'; return e; };
  // 天気の小さな絵：初めの天気を大きく、あとの天気を小さく
  function icon(w) {
    const s = D.createElementNS(SVG, 'svg'); s.setAttribute('viewBox', '0 0 48 36'); s.setAttribute('class', 'tx-ico'); s.setAttribute('aria-hidden', 'true');
    const add = (t, o) => { const e = D.createElementNS(SVG, t); for (const k in o) e.setAttribute(k, o[k]); s.append(e); };
    const one = (k, x, y, z) => {
      if (k === '晴') { add('circle', { cx: x, cy: y, r: 7 * z, fill: '#f0b04a' }); for (let i = 0; i < 8; i++) { const g = i * Math.PI / 4; add('path', { d: `M${x + Math.cos(g) * 9.5 * z} ${y + Math.sin(g) * 9.5 * z}L${x + Math.cos(g) * 13 * z} ${y + Math.sin(g) * 13 * z}`, stroke: '#f0b04a', 'stroke-width': 2 * z, 'stroke-linecap': 'round' }); } return; }
      add('path', { d: `M${x - 10 * z} ${y + 5 * z}a${5.6 * z} ${5.6 * z} 0 0 1 ${1.6 * z}-${11 * z}a${8 * z} ${8 * z} 0 0 1 ${15 * z}-${1 * z}a${6 * z} ${6 * z} 0 0 1 ${2.6 * z} ${12 * z}z`, fill: k === 'く' ? '#a9b4c6' : '#8c99b0' });
      for (let i = 0; i < 3 && (k === '雨' || k === '雪'); i++) { const X = x + (i - 1) * 6.5 * z, Y = y + 9 * z; if (k === '雨') add('path', { d: `M${X + 1.4 * z} ${Y}l${-2.4 * z} ${6 * z}`, stroke: '#6fa8e8', 'stroke-width': 2.2 * z, 'stroke-linecap': 'round' }); else add('circle', { cx: X, cy: Y + 3 * z + (i % 2) * 2, r: 1.9 * z, fill: '#dfeaff', stroke: '#7fa0cc', 'stroke-width': .7 }); }
    };
    const list = [...w.matchAll(/晴|くもり|雨|雪/g)].map((m) => m[0][0]).filter((x, i, l) => l.indexOf(x) === i).slice(0, 2);
    if (list[1]) { one(list[0], 15, 15, .95); one(list[1], 36, 22, .72); } else one(list[0] || 'く', 24, 16, 1.15);
    return s;
  }
  // 週間の予報は、季節によって「南部・北部・五島」のようにまとめた区域で出る（気象庁の季節細分）。ほかの区域そのものの予報は使わない
  // 週間の予報に、明日・あさっての細かい予報を重ねて、1日1行にする
  function forecastDays(p = zone) {
    const w = data.forecast?.week || {}, f = { day: data.forecast?.day?.[p.code], week: w[p.code] || w[p.office] || w[p.code.slice(0, 4) + '00'] || Object.entries(w).find(([c]) => c.slice(0, 3) === p.office.slice(0, 3) && !AREAS.some((z) => z.code === c))?.[1] }; if (!f.day && !f.week) return null;
    const today = ymd(new Date()), m = new Map();
    for (const d of f.week?.days || []) m.set(d.d, { ...d });
    for (const d of f.day?.days || []) { const o = m.get(d.d) || {}; m.set(d.d, { ...o, ...d, lo: d.lo ?? o.lo, hi: d.hi ?? o.hi, pop: d.pop ?? o.pop }); }
    const days = [...m.values()].filter((d) => d.d >= today).sort((x, y) => (x.d < y.d ? -1 : 1)).slice(0, 7);
    return days.length ? { days, f, today } : null;
  }
  const temp = (d) => { const b = el('span', 'tx-tmp'); b.append(el('b', 'hi', d.hi == null ? '—' : `${d.hi}℃`), el('i', '', '/'), el('b', 'lo', d.lo == null ? '—' : `${d.lo}℃`)); b.setAttribute('role', 'img'); b.setAttribute('aria-label', say([`最高 ${d.hi ?? '—'}度、最低 ${d.lo ?? '—'}度`, `いちばん たかい きおん ${d.hi ?? '—'}ど、ひくい きおん ${d.lo ?? '—'}ど`, `High ${d.hi ?? '—'}, low ${d.lo ?? '—'} °C`])); return b; };
  function drawForecast() {
    const box = $('txDays'), r = forecastDays(), msg = $('txNo'), when = $('txWhen');
    box.replaceChildren(); msg.hidden = !!r; box.hidden = when.hidden = !r;
    if (!r) { msg.textContent = state === 'loading' ? say(['読み込んでいます…', 'よみこんで います…', 'Loading…']) : say(['この地域の予報は、いま表示できません。下の「天気予報」から、気象庁のページで見られます。', 'この ちいきの よほうは、いま ひょうじ できません。したの「てんき よほう」から、きしょうちょうの ページで みられます。', 'The forecast for this area is not available right now. Use the “Forecast” button below for the JMA page.']); return; }
    r.days.forEach((d) => {
      const n = dayNo(d.d) - dayNo(r.today), li = el('li', n === 1 ? 'next' : '');
      li.append(el('time', '', n === 0 ? say(['今日', 'きょう', 'Today']) : n === 1 ? say(['明日', 'あした', 'Tomorrow']) : dateText(d.d)), icon(d.w), wordEl(d.w), temp(d), el('span', 'tx-pop', d.pop == null ? '' : say([`降水 ${d.pop}%`, `あめ ${d.pop}%`, `Rain ${d.pop}%`])));
      box.append(li);
    });
    const at = Math.max(...[r.f.day?.at, r.f.week?.at].filter(Boolean).map((x) => Date.parse(x))), p = new Date(at), o = r.f.day || r.f.week, old = Math.min(...[r.f.day?.at, r.f.week?.at].filter(Boolean).map((x) => Date.parse(x)));
    const by = r.f.day?.spot && areasOf(area).length ? r.f.day.spot : o.spot || zone.spot;
    when.textContent = (Date.now() - old > 18 * 36e5 ? say(['【古い予報です】最新は、下の「天気予報」から気象庁のページで見てください。', '【ふるい よほう です】さいしんは、したの「てんき よほう」から きしょうちょうの ページで みて ください。', 'This forecast is old. See the JMA page below for the latest. ']) : '') + say([`気象庁の発表（${dateText(ymd(p))} ${a.hm(p)}）をそのまま載せています。天気は${placeText()}、気温は${by}。あさってより先は、広めの区域の週間予報です。`, `きしょうちょうの はっぴょう（${dateText(ymd(p))} ${a.hm(p)}）を そのまま のせて います。あさってより さきは、ひろめの くいきの しゅうかん よほう です。`, `As issued by the Japan Meteorological Agency at ${a.hm(p)} JST, ${dateText(ymd(p))}. Temperatures are for the main station in the area. Later days use the weekly forecast for a wider area.`]);
  }
  // 海外の予報（データがあるときだけ）
  function drawAbroad() {
    const f = data.abroad?.[a.id()], box = $('txAbroad'), today = ymd(new Date(), a.tz()), days = (f?.days || []).filter((d) => d.d >= today);
    box.hidden = !days.length; if (!days.length) return;
    $('txAbDays').replaceChildren(...days.map((d) => { const n = dayNo(d.d) - dayNo(today), li = el('li', n === 1 ? 'next' : ''); li.append(el('time', '', n === 0 ? say(['今日', 'きょう', 'Today']) : n === 1 ? say(['明日', 'あした', 'Tomorrow']) : dateText(d.d)), icon(d.w), wordEl(d.w), temp(d)); return li; }));
    $('txAbNote').textContent = say([`${f.ja}の予報です。ノルウェー気象研究所（MET Norway）のデータ（CC BY 4.0）から、このサイトが日ごとにまとめました。その国の気象機関の発表と違うことがあります。`, `${f.ja}の よほう です。ノルウェー きしょう けんきゅうじょの データ（CC BY 4.0）から、この サイトが ひごとに まとめました。`, `Forecast for ${f.en}. Data from MET Norway (CC BY 4.0), summarized by day by this site. It may differ from the national weather service.`]);
  }
  // この2日の地震（日本で震度3以上）
  function drawQuakes() {
    const list = (data.quakes || []).filter((x) => INT[x.int] && Date.now() - Date.parse(x.at) < 2 * DAY);
    const rows = list.map((x) => { const li = el('li'), t = new Date(x.at), b = el('div', '', say([x.area, x.area, x.area])); if (EN) b.lang = 'ja'; b.append(el('span', 'k', x.mag ? say([`マグニチュード${x.mag}`, `マグニチュード ${x.mag}`, `M${x.mag}`]) : '')); li.append(el('span', `tx-int i${x.int[0]}`, say([`震度${INT[x.int][0]}`, `しんど ${INT[x.int][1]}`, `Int. ${INT[x.int][2]}`])), el('time', '', `${dateText(ymd(t))} ${a.hm(t)}`), b); return li; });
    // 一覧があっても、3時間より古いときは、そのあとの地震が抜けているかもしれないと知らせる
    const built = quakeAt(), qLate = quakeLate(), old = rows.length && Number.isFinite(built) && qLate, nt = $('txQuakeOld');
    if (nt) { nt.hidden = !old; if (old) { const t = new Date(built), at = `${dateText(ymd(t))} ${a.hm(t)}`; nt.textContent = say([`${at}までの情報です。そのあとの地震は、下の気象庁のページで確かめてください。`, `${at} までの じょうほう です。その あとの じしんは、したの きしょうちょうの ページで たしかめて ください。`, `As of ${at}. For later earthquakes, please check the JMA page below.`]); } }
    more('txQuakes', rows.length ? rows : [el('li', 'none', state !== 'ok' ? say(['いま、読み込めていません。気象庁のページで確かめてください。', 'いま、よみこめて いません。きしょうちょうの ページで たしかめて ください。', 'Not loaded. Please check the JMA page.']) : qLate ? say(['地震の情報を新しく読めていないため、最近の地震が載っていないことがあります。下の気象庁のページで確かめてください。', 'じしんの じょうほうを あたらしく よめて いない ため、さいきんの じしんが のって いない ことが あります。したの きしょうちょうの ページで たしかめて ください。', 'We could not read the latest earthquake reports, so recent earthquakes may be missing. Please check the JMA page below.']) : say(['この2日に、震度3以上の地震の発表は、このページの記録にはありません。', 'この ふつかに、しんど 3 いじょうの じしんの はっぴょうは、この ページの きろくには ありません。', 'No earthquake of intensity 3 or more in our records for the last two days.']))]);
    return list;
  }
  // イベント：「地元」（選んだ都道府県）と「各地」（ほかの都道府県）をタブで分ける。どちらも最初は5件、「もっと見る」で15件まで（これから3週間）
  const EV_FIRST = 5, EV_MOST = 15, EV_DAYS = 21;
  let evLocal = true, evOpen = false, evPicked = false; // evPicked：見る人がタブを選んだか
  const evTabs = [$('txEvNear'), $('txEvFar')];
  // 使ってよい形か（組み立てのときに検査済みでも、画面でもう一度見る。リンクは自治体だけが使える lg.jp の https だけ）
  const evDay = (d) => typeof d === 'string' && /^\d{4}-\d\d-\d\d$/.test(d) && Number.isFinite(Date.parse(d + 'T00:00:00Z')) && isoAt(dayNo(d)) === d;
  const evUrl = (u) => { try { const x = new URL(u); return x.protocol === 'https:' && !x.username && !x.password && !x.port && !x.search && !x.hash && /^([a-z0-9-]+\.)+lg\.jp$/.test(x.hostname) ? x.href : ''; } catch { return ''; } };
  // 「各地」は、同じ都道府県ばかりにならないように、1つの県から1件ずつ選んでから日付の順に並べる
  const spread = (rows) => { const by = new Map(); for (const e of rows) by.set(e.pref, [...(by.get(e.pref) || []), e]); const out = []; for (let i = 0; out.length < EV_MOST && [...by.values()].some((l) => l[i]); i++) for (const l of by.values()) if (l[i] && out.length < EV_MOST) out.push(l[i]); return out.sort((x, y) => (x.from < y.from ? -1 : x.from > y.from ? 1 : 0)); };
  function drawEvents() {
    const today = ymd(new Date()), limit = isoAt(dayNo(today) + EV_DAYS - 1), all = (data.events || []).filter((e) => e && evDay(e.from) && evDay(e.to) && e.from <= e.to && e.to >= today && e.from <= limit), near = all.filter((e) => e.pref === area).slice(0, EV_MOST), far = spread(all.filter((e) => e.pref !== area));
    if (!evPicked) evLocal = !!near.length || !far.length; // 地元が0件のときは、最初から「各地」を開く
    const rows = evLocal ? near : far, shown = evOpen ? rows : rows.slice(0, EV_FIRST), box = $('txEvents'), b = $('txEvMore');
    evTabs.forEach((t, i) => { const on = evLocal === !i; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; });
    evTabs[0].textContent = say([`地元（${near.length}件）`, `じもと（${near.length}けん）`, `Local (${near.length})`]); evTabs[1].textContent = say([`各地（${far.length}件）`, `かくち（${far.length}けん）`, `Elsewhere (${far.length})`]);
    $('txEvPanel').setAttribute('aria-labelledby', evTabs[evLocal ? 0 : 1].id);
    // 日付：1日だけ／これから始まって続く（始まり〜終わり）／もう始まっている（いつまで）
    const when = (e) => (e.to === e.from ? dateText(e.from) : e.from <= today ? say([`開催中（${dateText(e.to)}まで）`, `いま やって います（${dateText(e.to)} まで）`, `Now, until ${dateText(e.to)}`]) : `${dateText(e.from)}${EN ? ' – ' : '〜'}${dateText(e.to)}`);
    const readAt = Date.parse(data.eventsAt || ''), stale = Number.isFinite(readAt) && Date.now() - readAt > 3 * DAY, never = state === 'ok' && !Number.isFinite(readAt);
    const none = state === 'loading' ? ['読み込んでいます…', 'よみこんで います…', 'Loading…']
      : state !== 'ok' || never ? ['いま、催しを読み込めていません。上の「地元の催しと観光をさがす」から見られます。', 'いま、もよおしを よみこめて いません。うえの「じもとの もよおしと かんこうを さがす」から みられます。', 'Events could not be loaded. Try the local sites above.']
        : evLocal ? [`${prefName(area)}の催しは、いま使えるデータに1件もありません。上の「地元の催しと観光をさがす」から見られます。`, `${prefName(area)}の もよおしは、いま つかえる データに 1けんも ありません。うえの「じもとの もよおしと かんこうを さがす」から みられます。`, `Our data has no events for ${prefName(area)} right now. Try the local sites above.`]
          : ['これから3週間の催しは、いま使えるデータに1件もありません。', 'これから 3しゅうかんの もよおしは、いま つかえる データに 1けんも ありません。', 'Our data has no events for the next three weeks.'];
    box.replaceChildren(...(shown.length ? shown.map((e) => {
      const li = el('li'), url = evUrl(e.url), h = url ? src(e.name, url) : el('b', '', e.name), d = el('div'); if (EN) d.lang = 'ja';
      const org = e.org || (/^\d{6}$/.test(e.code) ? say([`自治体コード ${e.code}`, `じちたい コード ${e.code}`, `municipality code ${e.code}`]) : '');
      d.append(h, el('p', '', e.place)); if (org) d.append(el('p', 'org', say([`データの公開元：${org}`, `データの こうかいもと：${org}`, `Data published by: ${org}`]))); li.append(el('time', '', when(e)), d); return li;
    }) : [el('li', 'none', say(none))]));
    const left = rows.length - EV_FIRST, note = $('txEvOld');
    b.hidden = left <= 0; b.textContent = evOpen ? say(['閉じる', 'とじる', 'Show less']) : say([`もっと見る（あと${left}件）`, `もっと みる（あと ${left}けん）`, `Show ${left} more`]); b.setAttribute('aria-expanded', String(evOpen));
    note.hidden = !Number.isFinite(readAt); if (!stale) note.textContent = note.hidden ? '' : say([`${dateText(ymd(new Date(readAt)))}に読みました。`, `${dateText(ymd(new Date(readAt)))}に よみました。`, `Read on ${dateText(ymd(new Date(readAt)))}.`]); else note.textContent = say([`${dateText(ymd(new Date(readAt)))}に読んだ分です。そのあとの追加や変更は入っていません。`, `${dateText(ymd(new Date(readAt)))}に よんだ ぶん です。その あとの ついかや へんこうは はいって いません。`, `Read on ${dateText(ymd(new Date(readAt)))}. Later additions and changes are not included.`]);
  }
  const evTab = (i, focus) => { evPicked = true; evLocal = !i; evOpen = false; drawEvents(); if (focus) evTabs[i].focus(); };
  evTabs.forEach((t, i) => { t.addEventListener('click', () => evTab(i)); t.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); evTab(1 - i, true); } }); });
  $('txEvMore').addEventListener('click', () => { evOpen = !evOpen; drawEvents(); if (!evOpen) $('txEvPanel').scrollIntoView({ block: 'nearest' }); });
  // 地元の入口：どの都道府県も同じ3つ（催し・観光地・日本観光振興協会のその都道府県のページ）
  function drawLocal() {
    const [ev, spot, j, mark] = LOCAL[area - 1], n = prefName(area), btn = (u, t) => { const li = el('li'), l = src(t, u); l.className = 'td-btn'; li.append(l); return li; };
    $('txLocal').replaceChildren(btn(ev, say(['催し', 'もよおし', 'Events'])), btn(spot, say(['観光地', 'かんこうち', 'Sights'])), btn(j, say(['旅の案内', 'たびの あんない', 'Travel guide'])));
    $('txLocalNote').textContent = mark === 'AA' ? say([`3つとも日本観光振興協会のページです。「催し」と「観光地」は、全国のページから${n}を選んでください。`, `3つとも にほん かんこう しんこう きょうかいの ページ です。「もよおし」と「かんこうち」は、ぜんこくの ページから ${n}を えらんで ください。`, `All three are pages of the Japan Travel and Tourism Association, in Japanese. For events and sights, choose ${n} on the nationwide page.`])
      : mark === 'AT' ? say([`「催し」と「旅の案内」は日本観光振興協会のページ（「催し」は全国のページから${n}を選んでください）、「観光地」は${n}の公式の観光案内のトップページです。`, `「もよおし」と「たびの あんない」は にほん かんこう しんこう きょうかいの ページ（「もよおし」は ぜんこくの ページから ${n}を えらんで ください）、「かんこうち」は ${n}の こうしきの かんこう あんないの トップページ です。`, `Events and Travel guide are pages of the Japan Travel and Tourism Association (for events, choose ${n} on the nationwide page). Sights opens the front page of the official tourism site for ${n}. All in Japanese.`])
      : say([`「催し」「観光地」は${n}の公式の観光案内、「旅の案内」は日本観光振興協会のページです。${mark.includes('T') ? 'トップページが開くものがあります。' : ''}`, `「もよおし」「かんこうち」は ${n}の こうしきの かんこう あんない、「たびの あんない」は にほん かんこう しんこう きょうかいの ページ です。${mark.includes('T') ? 'トップページが ひらく ものが あります。' : ''}`, `Events and Sights open the official tourism site for ${n}; Travel guide is by the Japan Travel and Tourism Association. All in Japanese.${mark.includes('T') ? ' Some open the site’s home page.' : ''}`]);
  }
  // 月の番号の並び → 「3月〜5月・10月」
  const monthName = (m) => say([`${m}月`, `${m}がつ`, new Date(Date.UTC(2026, m - 1, 1)).toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' })]);
  function months(ok) {
    if (ok.every(Boolean)) return say(['一年じゅう', 'いちねんじゅう', 'All year']);
    const out = [];
    for (let m = 0; m < 12; m++) if (ok[m] && !ok[(m + 11) % 12]) { let e = m; while (ok[(e + 1) % 12]) e = (e + 1) % 12; out.push(e === m ? monthName(m + 1) : `${monthName(m + 1)}${EN ? '–' : '〜'}${monthName(e + 1)}`); }
    return out.join(EN ? ', ' : '・') || say(['当てはまる月なし', 'あてはまる つき なし', 'None']);
  }
  const NICE = (t) => t >= 15 && t <= 24; // 過ごしやすさの目安（このサイトの決めた幅）
  const md = (s) => dateText(`${ymd(new Date()).slice(0, 4)}-${s}`).replace(/（.*?）|^\w{3}, /, '');
  function drawTrip() {
    const abroad = a.abroad(), dl = $('txTrip'), m = +ymd(new Date(), a.tz()).slice(5, 7) - 1, row = (k, v) => { const w = el('div'); w.append(el('dt', '', k), el('dd', '', v)); return w; }, out = [];
    let spot = '';
    if (!abroad) {
      const c = CLIMATE.find((x) => area >= x[3][0] && area <= x[3][1]), y = ymd(new Date()).slice(5);
      // 梅雨だけは、気象庁の地方の分け方に合わせる（青森・岩手・秋田は東北北部、山口は九州北部。平年は1991〜2020年）
      const rain = [2, 3, 5].includes(+area) ? ['06-15', '07-28'] : +area === 35 ? ['06-04', '07-19'] : [c[7], c[8]];
      spot = say(c);
      out.push(row(say(['いまごろの気温', 'いまごろの きおん', 'Typical temperature now']), say([`平均 ${c[4][m]}℃（${m + 1}月の平年）`, `へいきん ${c[4][m]}℃（${m + 1}がつの へいねん）`, `Average ${c[4][m]} °C (${monthName(m + 1)})`])), row(say(['過ごしやすい時期の目安', 'すごしやすい じきの めやす', 'Mild months']), months(c[4].map(NICE))));
      const fl = FLOWERS[c[0]] || [], sights = [[fl[0], ['うめが咲く', 'うめが さく', 'Plum trees bloom']], [c[5], ['さくらが咲きはじめる', 'さくらが さきはじめる', 'Cherry trees start to bloom']], [fl[1], ['あじさいが咲く', 'あじさいが さく', 'Hydrangeas bloom']], [fl[2], ['いちょうが黄色くなる', 'いちょうが きいろく なる', 'Ginkgo trees turn yellow']], [c[6], ['かえでが赤くなる', 'かえでが あかく なる', 'Maples turn red']]].filter((x) => x[0]);
      const next = sights.sort((p, r) => (p[0] >= y ? 0 : 1) - (r[0] >= y ? 0 : 1) || (p[0] < r[0] ? -1 : 1)).slice(0, 3); // これから来るものを先に
      out.push(row(say(['これからの見ごろ', 'これからの みごろ', 'Coming up']), next.map(([d, t]) => say([`${t[0]}のは ${md(d)}ごろ`, `${t[1]}のは ${md(d)}ごろ`, `${t[2]}: around ${md(d)}`])).join(EN ? '; ' : '、')));
      out.push(row(say(['雨の多い時期', 'あめの おおい じき', 'Rainy season']), rain[0] ? say([`梅雨 ${md(rain[0])}ごろ〜${md(rain[1])}ごろ`, `つゆ ${md(rain[0])}ごろ〜${md(rain[1])}ごろ`, `Around ${md(rain[0])} to ${md(rain[1])}`]) : say(['梅雨の時期の発表なし', 'つゆの はっぴょう なし', 'No rainy season declared'])));
    } else {
      const c = WORLD_CLIMATE[a.id()];
      if (c) {
        spot = EN ? c[1] : c[0];
        out.push(row(say(['いまごろの気温', 'いまごろの きおん', 'Typical temperature now']), say([`平均 ${c[2][m]}℃（${m + 1}月の平年）`, `へいきん ${c[2][m]}℃（${m + 1}がつの へいねん）`, `Average ${c[2][m]} °C (${monthName(m + 1)})`])), row(say(['過ごしやすい時期の目安', 'すごしやすい じきの めやす', 'Mild months']), months(c[2].map(NICE))), row(say(['雨の多い月', 'あめの おおい つき', 'Wet months']), !c[3] ? say(['平年値なし', 'へいねんち なし', 'No figures']) : c[3].some((x) => x >= 150) ? months(c[3].map((x) => x >= 150)) : say(['特に多い月はない', 'とくに おおい つきは ない', 'No especially wet months'])));
      } else out.push(row(say(['気候の目安', 'きこうの めやす', 'Climate']), say(['この国の平年値は、まだ載せていません。下の公式ページで確かめてください。', 'この くにの へいねんちは、まだ のせて いません。したの こうしき ページで たしかめて ください。', 'Not listed yet for this country. Please see the official pages below.'])));
    }
    dl.replaceChildren(...out);
    // 見どころ：選んだ区域に近い順に3つ（都道府県の境をまたぐ。250kmより遠いものは、2つに足りないときだけ）。海外はユネスコの公式ページ
    const li3 = (u, t, n) => { const li = el('li'); li.append(src(t, u)); if (n) li.append(el('span', '', n)); return li; };
    const about = (s) => [s.x.url, s.park ? say(s.x.name) : EN ? s.x.en : s.x.ja, [s.park ? (s.x.note[0] ? say(s.x.note) : '') : say(['世界遺産', 'せかい いさん', 'World Heritage']), s.km < 15 ? say(['すぐ近く', 'すぐ ちかく', 'very near']) : say([`約${Math.round(s.km / 10) * 10}km`, `やく ${Math.round(s.km / 10) * 10}km`, `about ${Math.round(s.km / 10) * 10} km`])].filter(Boolean).join(EN ? ' – ' : '・')];
    const sorted = abroad ? [] : nearestSights(zone.at[0]), near = sorted.slice(0, 3).filter((s, i) => i < 2 || s.km <= 250), rest = sorted.filter((s) => s.x.pref.includes(area) && !near.includes(s));
    $('txSee').replaceChildren(...(abroad ? (partyUrl(a.id()) ? [li3(partyUrl(a.id()), say(['この国の世界遺産（ユネスコの公式ページ・英語）', 'この くにの せかい いさん（ユネスコ・えいご）', 'World Heritage sites in this country (UNESCO)']), '')] : []) : near.map((s) => li3(...about(s)))));
    $('txSeeFar').replaceChildren(...rest.map((s) => li3(...about(s)))); $('txFar').hidden = !rest.length;
    $('txSeeH').hidden = $('txSee').hidden = !$('txSee').children.length;
    if (!abroad) drawLocal();
    $('txTripNote').textContent = spot ? say([`${spot}の平年値（1991〜2020年、気象庁）から、このサイトが作った目安です。「過ごしやすい」は月の平均気温が15〜24℃の月。山や海沿い、北と南では変わります。`, `${spot}の へいねんち（きしょうちょう）から、この サイトが つくった めやす です。「すごしやすい」は つきの へいきん きおんが 15〜24℃の つき です。`, `A rough guide made by this site from ${spot} climate normals (1991–2020, JMA). “Mild” means a monthly average of 15–24 °C. Mountains, coasts and other regions differ.`]) : '';
  }
  function drawSeason() {
    const m = +ymd(new Date()).slice(5, 7), flu = a.flu();
    const row = (s) => { const li = el('li'), l = src(say(s.slice(1, 4)), s[7]); li.append(l, el('span', '', say(s.slice(4, 7)))); return li; }, rows = SEASON.filter((s) => s[0].includes(m)).map(row);
    if (flu) { const li = el('li'); li.append(src(say(['インフルエンザ', 'インフルエンザ', 'Influenza']), flu.url), el('span', '', flu.text.replace(/^インフルエンザ、|^(Influenza|Flu)[,:] /, ''))); rows.unshift(li); }
    if (rows.length % 2) rows.push(row(SEASON_FILL));
    $('txSeason').replaceChildren(...rows);
  }
  const seasonNo = (iso) => Math.floor((+iso.slice(5, 7) % 12) / 3);
  function skyNext(today) {
    const y = +today.slice(0, 4), all = SKY.flatMap((s) => (s[0].length > 5 ? [s] : [[`${y}-${s[0]}`, ...s.slice(1)], [`${y + 1}-${s[0]}`, ...s.slice(1)]]));
    return all.map((s) => [dayNo(s[0]) - dayNo(today), s]).filter(([k]) => k >= 0).sort((p, r) => p[0] - r[0])[0];
  }
  const fromNow = (k) => (k === 0 ? say(['今日', 'きょう', 'Today']) : k === 1 ? say(['明日', 'あした', 'Tomorrow']) : say([`あと${k}日`, `あと ${k}にち`, `In ${k} days`]));
  // 上の一覧：ひと目で分かる札。押すと、くわしい所へ
  function drawGlance() {
    const abroad = a.abroad(), today = ymd(new Date(), a.tz()), n = dayNo(today), cards = [];
    const card = (href, k, v, s, ic) => { const li = el('li'), l = el('a', 'tx-card'); l.href = href; if (/^https:/.test(href)) { l.target = '_blank'; l.rel = 'noopener noreferrer'; } l.append(el('span', 'k', k)); const b = el('b', '', v); if (ic) b.prepend(ic); l.append(b); if (s) l.append(el('span', 's', s)); li.append(l); return li; };
    if (!abroad) {
      const f = forecastDays(), d = f?.days.find((x) => dayNo(x.d) === n + 1);
      cards.push(card('#japan', say([`明日の天気（${placeText()}）`, `あしたの てんき（${placeText()}）`, `Tomorrow (${placeText()})`]), d ? words(d.w) : say(['予報を見る', 'よほうを みる', 'See forecast']), d ? say([`最高\u00a0${d.hi ?? '—'}℃・最低\u00a0${d.lo ?? '—'}℃${d.pop == null ? '' : `・降水\u00a0${d.pop}%`}`, `たかい ${d.hi ?? '—'}℃・ひくい ${d.lo ?? '—'}℃${d.pop == null ? '' : `・あめ ${d.pop}%`}`, `${d.hi ?? '—'} / ${d.lo ?? '—'} °C${d.pop == null ? '' : `, rain ${d.pop}%`}`]) : '', d && icon(d.w)));
      const qs = drawQuakes(), big = [...qs].sort((x, y) => (x.int < y.int ? 1 : -1))[0];
      cards.push(card('#quakes', say(['この2日の地震', 'この ふつかの じしん', 'Earthquakes, last 2 days']), state !== 'ok' || (quakeLate() && !big) ? '—' : big ? say([`最大 震度${INT[big.int][0]}`, `さいだい しんど ${INT[big.int][1]}`, `Up to intensity ${INT[big.int][2]}`]) : say(['震度3以上なし', 'しんど 3 いじょう なし', 'None of 3 or more']), big ? say([`${big.area} ほか計${qs.length}件`, `${big.area} など ${qs.length}けん`, `${qs.length} in total`]) : quakeLate() ? say(['新しい情報を読めていません', 'あたらしい じょうほうを よめて いません', 'Latest reports not read']) : say(['このページの記録で', 'この ページの きろくで', 'in our records'])));
    }
    const h = a.nextHoliday(today);
    if (h) cards.push(card('#days', say(['次の祝日まで', 'つぎの しゅくじつ まで', 'Next public holiday']), fromNow(h.k), `${h.name}${EN ? ', ' : ' '}${dateText(isoAt(n + h.k))}`));
    const off = a.offToday(today);
    if (off.length) cards.push(card('#days', say(['今日が祝日の国（日本と主な6か国のうち）', 'きょうが しゅくじつの くに（にほんと 6かこくの うち）', 'On holiday today (of 7 countries checked)']), off.length > 1 ? say([`${off.length}か国`, `${off.length}かこく`, `${off.length} countries`]) : off[0], off.join(EN ? ', ' : '・')));
    const mo = a.moon(), sk = abroad ? null : skyNext(today); // 流星群の見ごろは日本での見え方なので、日本のときだけ
    cards.push(card(SKY_URL, say(['今夜の空', 'こんやの そら', 'Night sky']), mo.name[0].toUpperCase() + mo.name.slice(1), sk && sk[0] <= 45 ? say([`${sk[1][1]}：${fromNow(sk[0])}（${md(sk[1][0].slice(5))}）${sk[0] <= 7 ? sk[1][4] : ''}`, `${sk[1][2]}：${fromNow(sk[0])}（${md(sk[1][0].slice(5))}）${sk[0] <= 7 ? sk[1][5] : ''}`, `${sk[1][3]}: ${fromNow(sk[0]).toLowerCase()} (${md(sk[1][0].slice(5))}) ${sk[0] <= 7 ? sk[1][6] : ''}`]) : say([`明るい部分 およそ${mo.pct}%`, `あかるさ およそ ${mo.pct}%`, `About ${mo.pct}% lit`])));
    if (!abroad) { const s = seasonNo(today), l = SHUN[s], f = l[n % l.length], h2 = HANA[+today.slice(5, 7) - 1], w = h2[n % h2.length];
      cards.push(card('#trip', say(['旬の花', 'しゅんの はな', 'Flower of the season']), say([w[0] === w[1] ? w[0] : `${w[0]}（${w[1]}）`, w[1], w[2]]), say([`${+today.slice(5, 7)}月ごろの花の例。時期は地域で違います`, `${+today.slice(5, 7)}がつ ごろの はなの れい。ちいきで ちがいます`, `Around ${monthName(+today.slice(5, 7))}; it varies by region`])));
      cards.push(card(SHUN_URL, say(['旬の食材', 'しゅんの しょくざい', 'Food in season']), say([f[0], f[2] || f[0], f[1]]), say([`${SEASONS[s][0]}の食べもの（農林水産省の例）`, `${SEASONS[s][1]}の たべもの（のうりん すいさんしょうの れい）`, `A ${SEASONS[s][2]} food (from the agriculture ministry)`]))); }
    // 札の数を3の倍数にそろえる（今日が祝日の国があるかどうかで、数が変わるため）
    const left = dayNo(`${today.slice(0, 4)}-12-31`) - n, spare = [
      () => { const k = kouOf(ymd(new Date()), a.sunLon).i, [sk] = sekkiOf(k), w = kouRow(k); return card('#days', say(['こよみの上では', 'こよみの うえでは', 'In the old calendar']), say(sk), say([`${w[2]}ころ`, `${w[3]} ころ`, w[4]])); },
      () => card('#days', say(['今年は', 'ことしは', 'This year']), left ? say([`あと${left}日`, `あと ${left}にち`, `${left} days left`]) : say(['最後の日', 'さいごの ひ', 'Last day']), say(['これから3週間の祝日・記念日も', 'これから 3しゅうかんの きねんびも', 'See what is coming up'])),
    ];
    while (cards.length % 3 && spare.length) cards.push(spare.shift()());
    $('txGlance').replaceChildren(...cards);
  }
  function drawTerms() {
    for (const [k, id] of [['ps', 'txPs'], ['it', 'txIt']]) { const t = data.terms?.[k], box = $(id); box.parentElement.hidden = !t; if (t) { const p = el('b', '', t.name), s = el('span', '', t.text); p.lang = s.lang = 'ja'; box.replaceChildren(p, s); } }
  }
  const sel = $('txArea'), sub = $('txZone'), here = $('txHere'), msg = $('txHereMsg');
  const option = (v, t) => { const o = el('option', '', t); o.value = v; return o; };
  function drawArea() {
    sel.replaceChildren(...PREF.map((_, i) => option(String(i + 1), prefName(i + 1)))); sel.value = String(area);
    const list = areasOf(area);
    sub.replaceChildren(...list.map((z) => option(z.code, EN ? say(z.name) : `${say(z.name)}（${z.spot}）`))); sub.value = zone.code; sub.disabled = list.length < 2;
    for (const e of D.querySelectorAll('[data-pref]')) e.textContent = prefName(area);
  }
  function pick(z, km = null) { // 選んだ地域はアドレスに書くだけ（保存しない）。現在地から選んだときは、アドレスにも書かない
    zone = z; area = z.pref;
    const u = new URL(location.href);
    if (km === null) u.searchParams.set('area', z.code); else u.searchParams.delete('area');
    try { history.replaceState(null, '', u.href); } catch { /* 書けないときは、そのまま */ }
    msg.textContent = km === null ? '' : say([`現在地から、いちばん近い「${placeText()}」${km > 50 ? `（約${Math.round(km / 10) * 10}km先の、日本の陸の予報です）` : '（陸の予報です）'}を選びました。違うときは、上の欄で選び直してください。`, `いまの ばしょから、いちばん ちかい「${placeText()}」${km > 50 ? `（やく ${Math.round(km / 10) * 10}km さきの、にほんの りくの よほう です）` : '（りくの よほう です）'}を えらびました。ちがう ときは、うえで えらびなおして ください。`, `Nearest area to you: ${placeText()}${km > 50 ? ` (about ${Math.round(km / 10) * 10} km away, on land in Japan)` : ' (land forecast)'}. If this is wrong, choose another above.`]);
    draw();
  }
  let asked = 0; // 現在地を調べている間に手で選んだときは、あとから届いた位置で上書きしない
  const byHand = (z) => { asked++; here.disabled = false; pick(z); };
  sel.addEventListener('change', () => byHand(mainArea(+sel.value)));
  sub.addEventListener('change', () => byHand(AREAS.find((z) => z.code === sub.value) || zone));
  // 現在地：押したときに1回だけ、おおよその位置を聞く。位置は、この画面の中で近い区域を選ぶ計算に使うだけで、保存も送信もしない
  here.addEventListener('click', () => {
    const fail = (t) => { msg.textContent = say(t); here.disabled = false; };
    if (!('geolocation' in navigator)) return fail(['この端末では、現在地を使えません。', 'この たんまつでは、げんざいちを つかえません。', 'Location is not available on this device.']);
    here.disabled = true; msg.textContent = say(['現在地を確かめています…', 'いまの ばしょを たしかめて います…', 'Checking your location…']);
    const my = ++asked;
    navigator.geolocation.getCurrentPosition((pos) => {
      if (my !== asked) return;
      const n = nearestArea(Math.round(pos.coords.latitude * 50) / 50, Math.round(pos.coords.longitude * 50) / 50); // 約2km単位に丸める（市や郡ごとの予報区域を選ぶため。国だけ分かればよい地球儀は約10km）
      if (!n || n.km > 150) return fail(['日本の予報の区域の近くではないようです。上の欄で選んでください。', 'にほんの よほうの くいきの ちかく では ないようです。うえで えらんで ください。', 'You do not seem to be near a Japanese forecast area. Please choose above.']);
      here.disabled = false; pick(n.area, n.km);
    }, (e) => my === asked && fail(e.code === 1 ? ['現在地の利用が許可されませんでした。上の欄で選べます。', 'げんざいちの りようが きょか されません でした。うえで えらべます。', 'Location was not allowed. You can choose above.'] : ['現在地を確かめられませんでした。上の欄で選べます。', 'げんざいちを たしかめられません でした。うえで えらべます。', 'Your location could not be found. You can choose above.']), { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 });
  });
  function draw() { drawArea(); if (!a.abroad()) { drawForecast(); drawEvents(); } else drawAbroad(); drawTrip(); drawSeason(); drawTerms(); drawGlance(); a.after?.({ tomorrow: a.abroad() ? null : forecastDays()?.days.find((x) => dayNo(x.d) === dayNo(ymd(new Date())) + 1) || null, spot: zone.at[0], name: placeText() }); }
  return { draw, set(d, ok) { if (d) data = d; state = ok ? 'ok' : data.days ? 'ok' : 'none'; } };
}
