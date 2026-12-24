// 季節の演出を出す日。見ている人の端末の日付と時刻だけで決める（位置情報は使わず、何も送らず、何も保存しない）。
// この表に当てはまらない日は、ふだんの絵（welcome：鯨）を出す。
// 月は 1〜12。from と to は月×100＋日。年をまたぐ期間は、2つに分けて書く。
const RANGES = [
  { id: 'christmas', from: 1224, to: 1225 },
  { id: 'yearend', from: 1229, to: 1231 },
  { id: 'newyear', from: 101, to: 103 },
  { id: 'kindness', from: 214, to: 214 },
  { id: 'earthday', from: 422, to: 422 },
  { id: 'stars', from: 707, to: 707 },
  { id: 'lantern', from: 1031, to: 1031 },
];
// 中秋の名月（旧暦の8月15日）は年ごとに変わるため、日付の表で持つ
const MOON_DAYS = new Set(['2027-915', '2028-1003', '2029-922', '2030-912', '2031-1001', '2032-919', '2033-908', '2034-927', '2035-916', '2036-1004', '2037-924', '2038-913', '2039-1002', '2040-920']);

export function seasonFor(date = new Date()) {
  const md = (date.getMonth() + 1) * 100 + date.getDate();
  if (MOON_DAYS.has(`${date.getFullYear()}-${md}`)) return 'moon';
  return RANGES.find((r) => md >= r.from && md <= r.to)?.id ?? null;
}
// その日に出す絵。決まった日でなければ、ふだんの絵
export const sceneFor = (date = new Date()) => seasonFor(date) ?? 'welcome';
