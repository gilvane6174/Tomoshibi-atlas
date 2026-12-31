// 情報源の名前の表示（2026-12-11 土台。少しずつ広げる）。
// データでは「日本語名 / 英語名」の形で持つ。英語の画面では「 / 」の後ろ（英語名）だけを出す。
// 英語名の無い名前は、下の小さな対応表にあれば英語名を出し、無ければそのまま出す（推測で訳さない）。
// 「PAHO/WHO」のように空白の無い「/」は名前の一部なので、分けない。
const EN = new Map([
  ['厚生労働省', 'Ministry of Health, Labour and Welfare (MHLW)'],
  ['警察庁', 'National Police Agency (NPA)'],
  ['消費者庁', 'Consumer Affairs Agency (CAA)'],
  ['国民生活センター', 'National Consumer Affairs Center of Japan'],
  ['気象庁', 'Japan Meteorological Agency (JMA)'],
  ['消防庁', 'Fire and Disaster Management Agency (FDMA)'],
  ['こども家庭庁', 'Children and Families Agency'],
  ['情報処理推進機構（IPA）', 'Information-technology Promotion Agency, Japan (IPA)'],
  // 2026-12-15 追加（各機関の公式の英語名）
  ['環境省 (Ministry of the Environment, Japan)', 'Ministry of the Environment, Japan'],
  ['環境省', 'Ministry of the Environment, Japan'],
  ['内閣府', 'Cabinet Office, Japan'],
  ['法務省', 'Ministry of Justice, Japan'],
  ['外務省', 'Ministry of Foreign Affairs of Japan'],
  ['文部科学省', 'Ministry of Education, Culture, Sports, Science and Technology (MEXT)'],
  ['国土交通省', 'Ministry of Land, Infrastructure, Transport and Tourism (MLIT)'],
  ['総務省', 'Ministry of Internal Affairs and Communications (MIC)'],
  ['経済産業省', 'Ministry of Economy, Trade and Industry (METI)'],
  ['農林水産省', 'Ministry of Agriculture, Forestry and Fisheries (MAFF)'],
  ['金融庁', 'Financial Services Agency (FSA)'],
  ['デジタル庁', 'Digital Agency'],
  ['防災庁', 'National Disaster Management Agency'],
  ['国税庁', 'National Tax Agency'],
  ['文化庁', 'Agency for Cultural Affairs'],
  ['出入国在留管理庁', 'Immigration Services Agency of Japan'],
  ['日本年金機構', 'Japan Pension Service'],
  ['法テラス（日本司法支援センター）', 'Japan Legal Support Center (Houterasu)'],
  ['国立健康危機管理研究機構（JIHS）', 'Japan Institute for Health Security (JIHS)'],
  ['JPCERTコーディネーションセンター', 'JPCERT Coordination Center (JPCERT/CC)'],
  ['情報通信研究機構（NICT）', 'National Institute of Information and Communications Technology (NICT)'],
  // セキュリティ対策の記録の出典（data/curated/security-log.json の名前と同じ文字にする）
  ['Aikido Security ほか、セキュリティ企業の調査（2026年11月。リンクは載せていません）', 'Research by Aikido Security and other security companies (November 2026; not linked)'],
  ['IPA（情報処理推進機構）', 'IPA (Information-technology Promotion Agency, Japan)'],
  ['OX Security、StepSecurity、Socket の調査（2026年12月。リンクは載せていません）', 'Research by OX Security, StepSecurity and Socket (December 2026; not linked)'],
  ['JFrog Security Research の調査（2026年12月21日公表、22日更新。リンクは載せていません）', 'Research by JFrog Security Research (published 21 December 2026, updated 22 December; not linked)'],
  ['CSO の記事（2026年12月22日。リンクは載せていません）', 'CSO article (22 December 2026; not linked)'],
  ['JPCERT/CC・IPA の2026年12月の注意喚起（リンクは載せていません）', 'December 2026 alerts from JPCERT/CC and IPA (not linked)'],
  ['HashiCorp の発表（2026年12月17日更新）・デジタル庁の発表（2026年12月25日）。リンクは載せていません', 'Statements by HashiCorp (updated 17 December 2026) and the Digital Agency (25 December 2026); not linked'],
  ['Eclipse Adoptium の発表（2026年12月24・25日）と、セキュリティ企業の調査。リンクは載せていません', 'Statements by Eclipse Adoptium (24–25 December 2026) and research by security companies; not linked'],
  ['セキュリティ企業 Aikido Security の調査（2026年3月13日）。リンクは載せていません', 'Research by Aikido Security (13 March 2026); not linked'],
]);
export function sourceName(name, lang) {
  if (typeof name !== 'string') return '';
  if (lang !== 'en') return name;
  const parts = name.split(/\s\/\s|）\/\s?/);
  if (parts.length === 2 && parts[1].trim()) return parts[1].trim();
  return EN.get(name.trim()) || name;
}
