// 今日の世界「おでかけ・旅」の見どころ：国立公園（環境省の一覧と白書の説明から、このサイトの言葉で短く書いたもの）、日本の世界遺産（world-heritage.html と同じ一覧）、
// 世界の国ごとのユネスコの公式ページ、花と紅葉の平年の日（気象庁）。2026-12-25 に原典で確認
const lines = (s) => s.split('\n').map((l) => l.split('|').map((x) => x.trim()));
// 名前 | 読み | 英語 | 都道府県の番号 | 環境省のページ | ひとこと | 読み | 英語
export const PARKS = lines(`利尻礼文サロベツ|りしり れぶん サロベツ|Rishiri-Rebun-Sarobetsu|1|rishiri-rebun-sarobetsu|高山の花と湿原の花|こうざんの はなと しつげんの はな|alpine and wetland flowers
知床|しれとこ|Shiretoko|1|shiretoko|冬の流氷と、野生の動物|ふゆの りゅうひょうと、やせいの どうぶつ|winter drift ice and wildlife
阿寒摩周|あかん ましゅう|Akan-Mashu|1|akan-mashu|マリモの湖と、澄んだ摩周湖|マリモの みずうみと、すんだ ましゅうこ|marimo algae and clear Lake Mashu
釧路湿原|くしろ しつげん|Kushiro-shitsugen|1|kushiro-shitsugen|日本でいちばん広い湿原とタンチョウ|にほんで いちばん ひろい しつげんと タンチョウ|Japan’s largest wetland and its cranes
大雪山|だいせつざん|Daisetsuzan|1|daisetsuzan|火山の山なみと高山の花|かざんの やまなみと こうざんの はな|volcanoes and alpine flowers
支笏洞爺|しこつ とうや|Shikotsu-Toya|1|shikotsu-toya|凍らない湖と、新しい火山|こおらない みずうみと、あたらしい かざん|ice-free lakes and young volcanoes
十和田八幡平|とわだ はちまんたい|Towada-Hachimantai|2,3,5|towada-hachimantai|奥入瀬の渓流と、古い湯治場|おいらせの けいりゅうと、ふるい とうじば|Oirase stream and old hot-spring inns
三陸復興|さんりく ふっこう|Sanriku Fukko|2,3,4|sanriku-fukko|大きな海の崖と、入り組んだ海岸|おおきな うみの がけと、いりくんだ かいがん|sea cliffs and a deeply indented coast
磐梯朝日|ばんだい あさひ|Bandai-Asahi|6,7,15|bandai-asahi|出羽三山と猪苗代湖|でわ さんざんと いなわしろこ|the Dewa mountains and Lake Inawashiro
日光|にっこう|Nikko|7,9,10|nikko|戦場ヶ原の湿原と渓谷|せんじょうがはらの しつげんと けいこく|Senjogahara marshland and gorges
尾瀬|おぜ|Oze|7,9,10,15|oze|ミズバショウの咲く湿原|ミズバショウの さく しつげん|wetland known for skunk cabbage flowers
上信越高原|じょうしんえつ こうげん|Joshin’etsukogen|10,15,20|joshinetsu-kogen|2000m級の山と高原|2000メートル きゅうの やまと こうげん|2,000 m peaks and highlands
妙高戸隠連山|みょうこう とがくし れんざん|Myoko-Togakushi Renzan|15,20|myoko-togakushi-renzan||| 
秩父多摩甲斐|ちちぶ たま かい|Chichibu-Tama-Kai|11,13,19,20|chichibu-tama-kai|川のはじまりの山と、古い森|かわの はじまりの やまと、ふるい もり|river headwaters and old forests
小笠原|おがさわら|Ogasawara|13|ogasawara|ここだけにすむ生きもの|ここだけに すむ いきもの|species found nowhere else
富士箱根伊豆|ふじ はこね いず|Fuji-Hakone-Izu|13,14,19,22|fuji-hakone-izu|富士山と湖、伊豆の海岸と島|ふじさんと みずうみ、いずの かいがんと しま|Mt Fuji, its lakes and the Izu coast
中部山岳|ちゅうぶ さんがく|Chubusangaku|15,16,20,21|chubu-sangaku|3000m級の山と、ライチョウ|3000メートル きゅうの やまと、ライチョウ|3,000 m peaks and rock ptarmigan
白山|はくさん|Hakusan|16,17,18,21|hakusan|高山の花が多い、信仰の山|こうざんの はなが おおい、しんこうの やま|a sacred mountain rich in alpine flowers
南アルプス|みなみ アルプス|Minami Alps|19,20,22|minamialps|北岳などの高い山と、めずらしい花|きただけ などの たかい やまと、めずらしい はな|high peaks and rare flowers
伊勢志摩|いせ しま|Ise-Shima|24|ise-shima|入り組んだ海岸と島々|いりくんだ かいがんと しまじま|an indented coast and islands
吉野熊野|よしの くまの|Yoshino-Kumano|24,29,30|yoshino-kumano|吉野山の桜と、海の断崖|よしのやまの さくらと、うみの だんがい|Mt Yoshino’s cherry trees and sea cliffs
山陰海岸|さんいん かいがん|San’inkaigan|26,28,31|sanin-kaigan|鳥取砂丘と、波がけずった洞窟|とっとり さきゅうと、なみが けずった どうくつ|Tottori Sand Dunes and sea caves
瀬戸内海|せとないかい|Setonaikai|27,28,30,33,34,35,36,37,38,40,44|setonaikai|島々の眺めと、松のある砂浜|しまじまの ながめと、まつの ある すなはま|island views and pine-lined beaches
大山隠岐|だいせん おき|Daisen-Oki|31,32,33|daisen-oki|大山と、隠岐の断崖|だいせんと、おきの だんがい|Mt Daisen and the cliffs of Oki
足摺宇和海|あしずり うわかい|Ashizuri-Uwakai|38,39|ashizuri-uwakai|足摺岬の断崖とサンゴの海|あしずり みさきの だんがいと サンゴの うみ|Cape Ashizuri and coral waters
西海|さいかい|Saikai|42|saikai|九十九島など、およそ400の島|くじゅうくしま など、およそ 400の しま|some 400 islands, including Kujukushima
雲仙天草|うんぜん あまくさ|Unzen-Amakusa|42,43,46|unzen-amakusa|雲仙の温泉と、天草の島々|うんぜんの おんせんと、あまくさの しまじま|Unzen hot springs and the Amakusa islands
阿蘇くじゅう|あそ くじゅう|Aso-Kuju|43,44|aso-kuju|大きなカルデラと草原|おおきな カルデラと そうげん|a vast caldera and grasslands
霧島錦江湾|きりしま きんこうわん|Kirishima-Kinkowan|45,46|kirishima-kinkowan|火山の連なりと桜島|かざんの つらなりと さくらじま|a chain of volcanoes and Sakurajima
屋久島|やくしま|Yakushima|46|yakushima|樹齢1000年をこえる屋久杉|じゅれい 1000ねんを こえる やくすぎ|cedars over 1,000 years old
奄美群島|あまみ ぐんとう|Amamigunto|46|amami-gunto||| 
やんばる|やんばる|Yambaru|47|yambaru||| 
慶良間諸島|けらま しょとう|Keramashoto|47|kerama-shoto|澄んだ青い海と、ザトウクジラ|すんだ あおい うみと、ザトウクジラ|clear blue sea and humpback whales
西表石垣|いりおもて いしがき|Iriomote-Ishigaki|47|iriomote-ishigaki|亜熱帯の森とサンゴ礁|あねったいの もりと サンゴしょう|subtropical forest and coral reefs
日高山脈襟裳十勝|ひだか さんみゃく えりも とかち|Hidakasanmyaku-Erimo-Tokachi|1|hidakasanmyaku-erimo-tokachi||| `).map(([ja, kana, en, p, slug, a, b, c]) => ({ name: [ja + '国立公園', kana + ' こくりつ こうえん', en + ' National Park'], pref: p.split(',').map(Number), url: 'https://www.env.go.jp/nature/nationalparks/list/' + slug + '/', note: [a, b, c] }));
// 名前 | 英語 | 都道府県の番号 | ユネスコの番号
export const HERITAGE = lines(`法隆寺地域の仏教建造物|Buddhist Monuments in the Horyu-ji Area|29|660
姫路城|Himeji-jo|28|661
屋久島|Yakushima|46|662
白神山地|Shirakami-Sanchi|2,5|663
古都京都の文化財（京都市、宇治市、大津市）|Historic Monuments of Ancient Kyoto (Kyoto, Uji and Otsu Cities)|25,26|688
白川郷・五箇山の合掌造り集落|Historic Villages of Shirakawa-go and Gokayama|16,21|734
原爆ドーム|Hiroshima Peace Memorial (Genbaku Dome)|34|775
厳島神社|Itsukushima Shinto Shrine|34|776
古都奈良の文化財|Historic Monuments of Ancient Nara|29|870
日光の社寺|Shrines and Temples of Nikko|9|913
琉球王国のグスク及び関連遺産群|Gusuku Sites and Related Properties of the Kingdom of Ryukyu|47|972
紀伊山地の霊場と参詣道|Sacred Sites and Pilgrimage Routes in the Kii Mountain Range|24,29,30|1142
知床|Shiretoko|1|1193
石見銀山遺跡とその文化的景観|Iwami Ginzan Silver Mine and its Cultural Landscape|32|1246
小笠原諸島|Ogasawara Islands|13|1362
平泉‐仏国土（浄土）を表す建築・庭園及び考古学的遺跡群‐|Hiraizumi – Temples, Gardens and Archaeological Sites Representing the Buddhist Pure Land|3|1277
富士山‐信仰の対象と芸術の源泉‐|Fujisan, sacred place and source of artistic inspiration|19,22|1418
富岡製糸場と絹産業遺産群|Tomioka Silk Mill and Related Sites|10|1449
明治日本の産業革命遺産　製鉄・製鋼、造船、石炭産業|Sites of Japan’s Meiji Industrial Revolution: Iron and Steel, Shipbuilding and Coal Mining|3,22,35,40,41,42,43,46|1484
ル・コルビュジエの建築作品‐近代建築運動への顕著な貢献‐|The Architectural Work of Le Corbusier, an Outstanding Contribution to the Modern Movement|13|1321
「神宿る島」宗像・沖ノ島と関連遺産群|Sacred Island of Okinoshima and Associated Sites in the Munakata Region|40|1535
長崎と天草地方の潜伏キリシタン関連遺産|Hidden Christian Sites in the Nagasaki Region|42,43|1495
百舌鳥・古市古墳群‐古代日本の墳墓群‐|Mozu-Furuichi Kofun Group: Mounded Tombs of Ancient Japan|27|1593
奄美大島、徳之島、沖縄島北部及び西表島|Amami-Oshima Island, Tokunoshima Island, Northern part of Okinawa Island, and Iriomote Island|46,47|1574
北海道・北東北の縄文遺跡群|Jomon Prehistoric Sites in Northern Japan|1,2,3,5|1632
佐渡島の金山|Sado Island Gold Mines|15|1698
飛鳥・藤原の宮都|Ancient Capitals of Asuka and Fujiwara|29|1757`).map(([ja, en, p, id]) => ({ ja, en, pref: p.split(',').map(Number), url: 'https://whc.unesco.org/en/list/' + id }));
const PARTIES = new Map('AFG:af AGO:ao ALB:al AND:ad ARE:ae ARG:ar ARM:am ATG:ag AUS:au AUT:at AZE:az BDI:bi BEL:be BEN:bj BFA:bf BGD:bd BGR:bg BHR:bh BHS:bs BIH:ba BLR:by BLZ:bz BOL:bo BRA:br BRB:bb BRN:bn BTN:bt BWA:bw CAF:cf CAN:ca CHE:ch CHL:cl CHN:cn CIV:ci CMR:cm COD:cd COG:cg COK:ck COL:co COM:km CPV:cv CRI:cr CUB:cu CYP:cy CZE:cz DEU:de DJI:dj DMA:dm DNK:dk DOM:do DZA:dz ECU:ec EGY:eg ERI:er ESP:es EST:ee ETH:et FIN:fi FJI:fj FRA:fr FSM:fm GAB:ga GBR:gb GEO:ge GHA:gh GIN:gn GMB:gm GNB:gw GNQ:gq GRC:gr GRD:gd GTM:gt GUY:gy HND:hn HRV:hr HTI:ht HUN:hu IDN:id IND:in IRL:ie IRN:ir IRQ:iq ISL:is ISR:il ITA:it JAM:jm JOR:jo JPN:jp KAZ:kz KEN:ke KGZ:kg KHM:kh KIR:ki KNA:kn KOR:kr KWT:kw LAO:la LBN:lb LBR:lr LBY:ly LCA:lc LKA:lk LSO:ls LTU:lt LUX:lu LVA:lv MAR:ma MCO:mc MDA:md MDG:mg MDV:mv MEX:mx MHL:mh MKD:mk MLI:ml MLT:mt MMR:mm MNE:me MNG:mn MOZ:mz MRT:mr MUS:mu MWI:mw MYS:my NAM:na NER:ne NGA:ng NIC:ni NIU:nu NLD:nl NOR:no NPL:np NRU:nr NZL:nz OMN:om PAK:pk PAN:pa PER:pe PHL:ph PLW:pw PNG:pg POL:pl PRK:kp PRT:pt PRY:py PSE:ps QAT:qa ROU:ro RUS:ru RWA:rw SAU:sa SDN:sd SEN:sn SGP:sg SLB:sb SLE:sl SLV:sv SMR:sm SOM:so SRB:rs SSD:ss STP:st SUR:sr SVK:sk SVN:si SWE:se SWZ:sz SYC:sc SYR:sy TCD:td TGO:tg THA:th TJK:tj TKM:tm TLS:tl TON:to TTO:tt TUN:tn TUR:tr TUV:tv TZA:tz UGA:ug UKR:ua URY:uy USA:us UZB:uz VAT:va VCT:vc VEN:ve VNM:vn VUT:vu WSM:ws YEM:ye ZAF:za ZMB:zm ZWE:zw'.split(' ').map((x) => x.split(':')));
export const partyUrl = (id) => (PARTIES.has(id) ? 'https://whc.unesco.org/en/statesparties/' + PARTIES.get(id) : '');
// 平年の日（1991〜2020年）：気候の地点（today-extra.js の CLIMATE）ごとに、うめの開花・あじさいの開花・いちょうの黄葉
export const FLOWERS = {
  札幌: ['04-29', '07-16', '11-04'], 仙台: ['03-01', '06-30', '11-23'], 東京: ['01-22', '06-05', '11-23'], 新潟: ['03-11', '06-23', '11-13'], 長野: ['03-18', '06-29', '11-10'], 名古屋: ['01-28', '06-11', '11-18'],
  大阪: ['02-13', '06-07', '11-22'], 広島: ['02-06', '06-10', '11-15'], 高松: ['01-13', '06-09', ''], 福岡: ['01-31', '06-05', '11-21'], 鹿児島: ['02-02', '06-01', ''], 那覇: ['01-13', '', ''],
};
