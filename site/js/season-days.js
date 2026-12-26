// 季節の演出を出す日。見ている人の端末の日付と時刻だけで決める（位置情報は使わず、何も送らず、何も保存しない）。
// この表に当てはまらない日は、ふだんの絵（welcome：鯨）を出す。
// 月は 1〜12。from と to は月×100＋日。年をまたぐ期間は、2つに分けて書く。
const RANGES = [
  { id: 'christmas', from: 1224, to: 1225 },
  { id: 'yearend', from: 1229, to: 1231 },
  { id: 'newyear', from: 101, to: 103 },
  { id: 'baobab', from: 124, to: 124 }, // アフリカとアフリカ系の人々の文化の世界デー（ユネスコ）
  { id: 'kindness', from: 214, to: 214 },
  { id: 'spring', from: 320, to: 321 }, // 春分のころ・国際ノウルーズ・デー（3月21日）
  { id: 'water', from: 413, to: 415 }, // 東南アジアなどの、水と花の新年のころ
  { id: 'earthday', from: 422, to: 422 },
  { id: 'carp', from: 505, to: 505 },
  { id: 'kites', from: 521, to: 521 }, // 対話と発展のための世界文化多様性デー
  { id: 'ocean', from: 608, to: 608 }, // 世界海洋デー
  { id: 'midsummer', from: 621, to: 621 }, // 夏至・冬至を祝う国際デー（北半球では夏至、南半球では冬至のころ）
  { id: 'stars', from: 707, to: 707 },
  { id: 'balloons', from: 730, to: 730 }, // 国際友情デー
  { id: 'peace', from: 921, to: 921 }, // 国際平和デー
  { id: 'mind', from: 1010, to: 1010 }, // 世界メンタルヘルス・デー
  { id: 'harvest', from: 1016, to: 1016 }, // 世界食料デー
  { id: 'lantern', from: 1031, to: 1031 },
  { id: 'boats', from: 1120, to: 1120 }, // 世界子どもの日
  { id: 'aurora', from: 1211, to: 1211 }, // 国際山岳デー
  { id: 'solstice', from: 1221, to: 1222 }, // 冬至のころ
];
// 旧正月（冬至のあとの2回目の新月の日）：国によって1日ずれる年は、両方の日に出す
const LUNAR_DAYS = new Set(['2027-206', '2027-207', '2028-126', '2028-127', '2029-213', '2030-203', '2031-123', '2032-211', '2033-131', '2034-219', '2035-208', '2036-128', '2037-215', '2038-204', '2039-124', '2040-212']);
// ウェーサーク（国連の国際デー：5月の満月の日）
const VESAK_DAYS = new Set(['2027-520', '2028-508', '2029-527', '2030-517', '2031-507', '2032-525', '2033-514', '2034-503', '2035-522', '2036-510', '2037-529', '2038-518', '2039-508', '2040-526']);
// 中秋の名月（旧暦の8月15日）は年ごとに変わるため、日付の表で持つ
const MOON_DAYS = new Set(['2027-915', '2028-1003', '2029-922', '2030-912', '2031-1001', '2032-919', '2033-908', '2034-927', '2035-916', '2036-1004', '2037-924', '2038-913', '2039-1002', '2040-920']);
// 国や地域の公的な祝日の発表で確かめた年だけ（毎年、発表を見て足す）：断食月明けの祝い（イード）、光の祭り（ディワリ・ディーパバリ）
const CRESCENT_DAYS = new Set(['2027-310']);
const DIYA_DAYS = new Set(['2027-1028', '2027-1029']);
// マタリキ（ニュージーランドの、冬の星の新年）：同国の法律で決まっている祝日の日付
const MATARIKI_DAYS = new Set(['2027-625', '2028-714', '2029-706', '2030-621', '2031-711', '2032-702', '2033-624']);
// ハヌカ（8日間の灯りの祭り）：暦の計算で求めた期間の、中ほどの日だけに出す（クリスマス・冬至・年末の絵と重ならない日）
const CANDLE_DAYS = new Set(['2027-1226', '2027-1227', '2027-1228', '2028-1214', '2028-1215', '2028-1216', '2029-1203', '2029-1204', '2029-1205', '2030-1223']);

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
  return RANGES.find((r) => md >= r.from && md <= r.to)?.id ?? null;
}
// 時刻限定の絵（開いた場所の時刻＝端末の時計だけで決める）。朝4時〜7時は dawn、夜22時〜朝4時は latenight。その日の絵がある日は、その日の絵を先に出す
// 大みそかの夜から元日の朝だけは、年越しの絵をそのまま出す
export function hourFor(date = new Date()) {
  const h = date.getHours(), md = (date.getMonth() + 1) * 100 + date.getDate();
  if ((md === 1231 && h >= 22) || (md === 101 && h < 7)) return null;
  if (h >= 4 && h < 7) return 'dawn';
  return h >= 22 || h < 4 ? 'latenight' : null;
}
// いま出す絵。決まった日ならその日の絵、時刻限定の時間ならその絵、どちらでもなければ、ふだんの絵
export const sceneFor = (date = new Date()) => seasonFor(date) ?? hourFor(date) ?? 'welcome';
