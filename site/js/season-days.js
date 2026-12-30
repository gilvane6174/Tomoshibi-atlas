// 季節の演出を出す日。見ている人の端末の日付と時刻だけで決める（位置情報は使わず、何も送らず、何も保存しない）。
// この表に当てはまらない日は、ふだんの絵（welcome：鯨）を出す。
// 月は 1〜12。from と to は月×100＋日。年をまたぐ期間は、2つに分けて書く。
const RANGES = [
  { id: 'christmas', from: 1224, to: 1225 },
  { id: 'cotton', from: 1226, to: 1226 },
  { id: 'yearend', from: 1229, to: 1231 },
  { id: 'newyear', from: 101, to: 103 },
  { id: 'braille', from: 104, to: 104 }, // 世界点字デー
  { id: 'cotton', from: 117, to: 117 },
  { id: 'baobab', from: 124, to: 124 }, // アフリカとアフリカ系の人々の文化の世界デー（ユネスコ）
  { id: 'cotton', from: 127, to: 127 },
  { id: 'kindness', from: 214, to: 214 },
  { id: 'whales', from: 229, to: 229 }, // うるう日
  { id: 'eyes', from: 303, to: 303 }, // 世界野生生物の日
  { id: 'cotton', from: 311, to: 311 },
  { id: 'spring', from: 320, to: 321 }, // 春分のころ・国際ノウルーズ・デー（3月21日）
  { id: 'cotton', from: 325, to: 325 },
  { id: 'sparks', from: 402, to: 402 }, // 世界自閉症啓発デー
  { id: 'cotton', from: 407, to: 407 },
  { id: 'water', from: 413, to: 415 }, // 東南アジアなどの、水と花の新年のころ
  { id: 'cotton', from: 416, to: 416 },
  { id: 'earthday', from: 422, to: 422 },
  { id: 'cotton', from: 426, to: 426 },
  { id: 'carp', from: 505, to: 505 },
  { id: 'cotton', from: 508, to: 508 },
  { id: 'lights', from: 516, to: 516 }, // 光の国際デー
  { id: 'kites', from: 521, to: 521 }, // 対話と発展のための世界文化多様性デー
  { id: 'ocean', from: 608, to: 608 }, // 世界海洋デー
  { id: 'midsummer', from: 621, to: 621 }, // 夏至・冬至を祝う国際デー（北半球では夏至、南半球では冬至のころ）
  { id: 'stars', from: 707, to: 707 },
  { id: 'earthrise', from: 720, to: 720 }, // 月の国際デー
  { id: 'cotton', from: 728, to: 728 },
  { id: 'balloons', from: 730, to: 730 }, // 国際フレンドシップ・デー
  { id: 'cotton', from: 806, to: 806 },
  { id: 'cotton', from: 809, to: 809 },
  { id: 'perseids', from: 812, to: 813 }, // ペルセウス座流星群のころ
  { id: 'cotton', from: 815, to: 815 },
  { id: 'cotton', from: 821, to: 821 },
  { id: 'cotton', from: 911, to: 911 },
  { id: 'peace', from: 921, to: 921 }, // 国際平和デー
  { id: 'ripples', from: 923, to: 923 }, // 手話言語の国際デー（手話の日）
  { id: 'tree', from: 1001, to: 1001 }, // 国際高齢者デー
  { id: 'mind', from: 1010, to: 1010 }, // 世界メンタルヘルス・デー
  { id: 'harvest', from: 1016, to: 1016 }, // 世界食料デー
  { id: 'birthday', from: 1025, to: 1025 }, // このサイトを公開した日（2026年10月25日）
  { id: 'lantern', from: 1031, to: 1031 },
  { id: 'teacups', from: 1111, to: 1111 }, // 介護の日
  { id: 'boats', from: 1120, to: 1120 }, // 世界子どもの日
  { id: 'paths', from: 1203, to: 1203 }, // 国際障がい者デー
  { id: 'cotton', from: 1209, to: 1209 },
  { id: 'aurora', from: 1211, to: 1211 }, // 国際山岳デー
  { id: 'solstice', from: 1221, to: 1222 }, // 冬至のころ
];
// 旧正月（冬至のあとの2回目の新月の日）：国によって1日ずれる年は、両方の日に出す
const LUNAR_DAYS = new Set(['2027-206', '2027-207', '2028-126', '2028-127', '2029-213', '2030-203', '2031-123', '2032-211', '2033-131', '2034-219', '2035-208', '2036-128', '2037-215', '2038-204', '2039-124', '2040-212']);
// ウェーサーク（国連の国際デー：5月の満月の日）
const VESAK_DAYS = new Set(['2027-520', '2028-508', '2029-527', '2030-517', '2031-507', '2032-525', '2033-514', '2034-503', '2035-522', '2036-510', '2037-529', '2038-518', '2039-508', '2040-526']);
// 中秋の名月（旧暦の8月15日）は年ごとに変わるため、日付の表で持つ
const MOON_DAYS = new Set(['2027-915', '2028-1003', '2029-922', '2030-912', '2031-1001', '2032-919', '2033-908', '2034-927', '2035-916', '2036-1004', '2037-924', '2038-913', '2039-1002', '2040-921']);
// 国や地域の公的な祝日の発表で確かめた年だけ（毎年、発表を見て足す）：断食月明けの祝い（イード）、光の祭り（ディワリ・ディーパバリ）
const CRESCENT_DAYS = new Set(['2027-310']);
const DIYA_DAYS = new Set(['2027-1028', '2027-1029']);
// マタリキ（ニュージーランドの、冬の星の新年）：同国の法律で決まっている祝日の日付
const MATARIKI_DAYS = new Set(['2027-625', '2028-714', '2029-706', '2030-621', '2031-711', '2032-702', '2033-624']);
// ハヌカ（8日間の灯りの祭り）：暦の計算で求めた期間の、中ほどの日だけに出す（クリスマス・冬至・年末の絵と重ならない日）
const CANDLE_DAYS = new Set(['2027-1227', '2027-1228', '2028-1214', '2028-1215', '2028-1216', '2029-1203', '2029-1204', '2029-1205', '2030-1223']);

export function seasonFor(date = new Date()) {
  const md = (date.getMonth() + 1) * 100 + date.getDate();
  const key = `${date.getFullYear()}-${md}`;
  if (MOON_DAYS.has(key)) return 'moon';
  if (LUNAR_DAYS.has(key)) return 'lunar';
  if (VESAK_DAYS.has(key)) return 'vesak';
  if (CRESCENT_DAYS.has(key)) return 'crescent';
  if (DIYA_DAYS.has(key)) return 'diya';
  if (CANDLE_DAYS.has(key)) return 'candles';
  if (MATARIKI_DAYS.has(key)) return 'matariki';
  const id = RANGES.find((r) => md >= r.from && md <= r.to)?.id ?? null;
  return id ?? (md >= 1115 && md <= 1121 && date.getDay() === 0 ? 'cotton' : null); // 11月の第3日曜日
}
// 時刻限定の絵（開いた場所の時刻＝端末の時計だけで決める）。朝4時〜7時は dawn、夕方17時〜19時は dusk、夜22時〜朝4時は latenight。その日の絵がある日は、その日の絵を先に出す（綿毛の草原の日は、時刻限定の絵が先）
// 大みそかの夜から元日の朝だけは、年越しの絵をそのまま出す
export function hourFor(date = new Date()) {
  const h = date.getHours(), md = (date.getMonth() + 1) * 100 + date.getDate();
  if ((md === 1231 && h >= 22) || (md === 101 && h < 7)) return null;
  if (h >= 4 && h < 7) return 'dawn';
  if (h >= 17 && h < 19) return 'dusk';
  return h >= 22 || h < 4 ? 'latenight' : null;
}
// いま出す絵。決まった日ならその日の絵、時刻限定の時間ならその絵、どれでもなければ、ふだんの絵。綿毛の草原だけは、時刻限定の絵に先をゆずる
export function sceneFor(date = new Date()) {
  const day = seasonFor(date), hour = hourFor(date);
  return (day === 'cotton' ? hour ?? day : day ?? hour) ?? 'welcome';
}
// 日付の表（重なりと、年ごとの日付の期限を、自動で調べるため。scripts/check-upkeep.mjs と検査が使う）
export const DAY_TABLES = { moon: MOON_DAYS, lunar: LUNAR_DAYS, vesak: VESAK_DAYS, crescent: CRESCENT_DAYS, diya: DIYA_DAYS, candles: CANDLE_DAYS, matariki: MATARIKI_DAYS };
export { RANGES };
