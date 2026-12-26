// 組み立て時に作る、検索エンジンでも読める静的なページ（2026-11 追加）
//   - 今週のともしび（weekly.html / weekly.en.html）：この1週間に原典を確認して掲載した手動掲載の情報から5〜10件
//   - RSS（feed.xml / feed.en.xml）：新しく掲載した手動掲載の情報（公開URLが分かるときだけ作る）
//   - 都道府県別の福祉の相談先（welfare-pref.html と welfare-pref-01.html〜47）：確認の記録があるリンクだけ
// 安全のため：
//   - 文字はすべて esc() で HTML の特別な文字を無害化してから入れる（データの中の < > & " ' を、タグや属性として解釈させない）
//   - 外部へのリンクは https で、呼び出し側が渡す許可の判定（isOkUrl）を通ったものだけ
//   - 元のページ（site/ の HTML。CSP などは scripts/check-repo.mjs で検査済み）の決まった印の間だけを差し替え、
//     出来上がったページを verifyGenerated() で検査する（script の数・CSP が元と同じ、外部リンクが許可の判定を通る）
// 生成AIはこの処理に関与しない。外部への通信はしない。

export const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

const DAY = 86400000;
const jstDate = (ms) => new Date(ms + 9 * 3600000).toISOString().slice(0, 10);

export const LAYER_NAMES = {
  research: { ja: '研究と対策', en: 'Research & Response' },
  mental: { ja: 'こころ', en: 'Mental health' },
  welfare: { ja: '福祉', en: 'Welfare' },
  crime: { ja: '防犯', en: 'Crime prevention' },
  disaster: { ja: '防災', en: 'Disasters' },
  prevent: { ja: '予防と医療の備え', en: 'Prevention & Preparedness' },
  programs: { ja: '新しい支援の制度', en: 'New support programs' },
  observances: { ja: '国際デー・啓発の日', en: 'International days' },
  volunteer: { ja: '助け合い・ボランティア', en: 'Helping & Volunteering' },
};

// 今週の5〜10件を選ぶ。日本時間で今日を含む7日間に確認（checkedAt）したものを、公表日の新しい順に最大 max 件。
// min 件に足りないときは、それより前に確認したものを足す（filled: true）。表示から外れた（superseded）ものは使わない
export function pickWeekly(items, nowMs, min = 5, max = 10) {
  const count = Math.max(min, max);
  const to = jstDate(nowMs);
  const from = jstDate(nowMs - 6 * DAY);
  const usable = items.filter((x) => !x.superseded && x.source?.url);
  const byNew = (a, b) => (b.publishedAt || '').localeCompare(a.publishedAt || '') || a.id.localeCompare(b.id);
  const week = usable.filter((x) => x.checkedAt >= from && x.checkedAt <= to).sort(byNew);
  const rest = usable.filter((x) => !week.includes(x)).sort((a, b) => (b.checkedAt || '').localeCompare(a.checkedAt || '') || byNew(a, b));
  const picked = week.slice(0, count);
  const filled = picked.length < min;
  if (filled) picked.push(...rest.slice(0, min - picked.length));
  return { from, to, inWeek: Math.min(week.length, count), items: picked, filled };
}

const fmtDate = (iso, lang) => {
  const [y, m, d] = String(iso).slice(0, 10).split('-').map(Number);
  if (!y) return '';
  return lang === 'en' ? new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-US', { timeZone: 'UTC', year: 'numeric', month: 'short', day: 'numeric' }) : `${y}年${m}月${d}日`;
};
const t = (o, lang) => (lang === 'en' ? o?.en || o?.ja : o?.ja || o?.en) || '';

export function renderWeekly(week, lang, isOkUrl) {
  const en = lang === 'en';
  const out = [];
  out.push(`    <p class="item-meta">${esc(en ? `Checked between ${fmtDate(week.from, 'en')} and ${fmtDate(week.to, 'en')} (Japan time). Updated when the site is built.` : `${fmtDate(week.from, 'ja')}〜${fmtDate(week.to, 'ja')}（日本時間）に確認した情報。サイトを組み立てるたびに更新します。`)}</p>`);
  if (week.filled) out.push(`    <p class="item-meta">${esc(en ? (week.inWeek ? `Only ${week.inWeek} item(s) were added this week, so recent items are also shown.` : 'No items were added this week, so recent items are shown.') : week.inWeek ? `今週の掲載は${week.inWeek}件のため、最近の情報もあわせて載せています。` : '今週は新しい掲載がないため、最近の情報を載せています。')}</p>`);
  out.push('    <hr class="weekly-sep">');
  if (!week.items.length) {
    out.push(`    <p>${esc(en ? 'There are no items yet.' : 'まだ掲載した情報がありません。')}</p>`);
    return out.join('\n');
  }
  out.push('    <ul class="week-list">');
  for (const x of week.items) {
    const url = isOkUrl(x.source.url) ? x.source.url : null;
    const layer = LAYER_NAMES[x.layer] ? t(LAYER_NAMES[x.layer], lang) : '';
    const meta = [layer, en ? `published ${fmtDate(x.publishedAt, 'en')}` : `公表 ${fmtDate(x.publishedAt, 'ja')}`, sourceName(x.source.name, lang)].filter(Boolean).join(en ? ' · ' : '・');
    out.push('      <li>');
    out.push(`        <h3>${esc(t(x.title, lang))}</h3>`);
    out.push(`        <p class="item-meta">${esc(meta)}</p>`);
    out.push(`        <p>${esc(withAttribution(x, lang))}</p>`);
    if (url) out.push(`        <p><a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(en ? 'Open the original source' : '原典を開く')}</a></p>`);
    out.push('      </li>');
  }
  out.push('    </ul>');
  out.push(`    <p class="item-meta">${esc(en ? 'Summaries are written by this site from the original sources. If anything differs, the original source is correct.' : '要約は、このサイトが原典をもとに作成したものです。内容に違いがある場合は、原典が正となります。')}</p>`);
  return out.join('\n');
}

// RSS 2.0。項目のリンクは原典（許可の判定を通ったもの）。公開URL（base）が無いときは作らない
const rfc822 = (iso) => new Date(`${String(iso).slice(0, 10)}T00:00:00+09:00`).toUTCString();
export function renderRss(items, lang, base, nowMs, isOkUrl, count = 20) {
  if (!base) return null;
  const en = lang === 'en';
  const list = items
    .filter((x) => !x.superseded && x.source?.url && isOkUrl(x.source.url))
    .sort((a, b) => (b.checkedAt || '').localeCompare(a.checkedAt || '') || (b.publishedAt || '').localeCompare(a.publishedAt || '') || a.id.localeCompare(b.id))
    .slice(0, count);
  const lines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0">',
    '<channel>',
    `<title>${esc(en ? 'Tomoshibi Atlas — new items' : 'Tomoshibi Atlas（ともしびアトラス）新着')}</title>`,
    `<link>${esc(base + (en ? 'weekly.en.html' : 'weekly.html'))}</link>`,
    `<description>${esc(en ? 'Public information on welfare, prevention, new support programs, volunteering, research, crime prevention and disasters, checked against the original sources. Run by Yutaka Yoshioka (non-profit).' : '福祉・予防・新しい支援の制度・助け合い・研究と対策・防犯・防災などの公的な情報を、原典を確認して掲載しています。運営：Yutaka Yoshioka（吉岡有隆・非営利）')}</description>`,
    `<language>${en ? 'en' : 'ja'}</language>`,
    `<lastBuildDate>${new Date(nowMs).toUTCString()}</lastBuildDate>`,
  ];
  for (const x of list) {
    lines.push('<item>');
    lines.push(`<title>${esc(t(x.title, lang))}</title>`);
    lines.push(`<link>${esc(x.source.url)}</link>`);
    lines.push(`<description>${esc(withAttribution(x, lang))}</description>`);
    lines.push(`<guid isPermaLink="false">tomoshibi-atlas:${esc(x.id)}</guid>`);
    if (x.publishedAt) lines.push(`<pubDate>${rfc822(x.publishedAt)}</pubDate>`);
    lines.push('</item>');
  }
  lines.push('</channel>', '</rss>', '');
  return lines.join('\n');
}

// 都道府県
const ROLE = { main: '生活の困りごと', mind: 'こころの健康', bousai: '災害・防災' };
export const prefFile = (p) => `welfare-pref-${p.code}.html`;

export function renderPrefIndex(prefs) {
  const out = [`    <h2>${kanaPair('都道府県を選ぶ', 'とどうふけんを えらぶ')}</h2>`, '    <ul class="pref-grid">'];
  // ひらがな表示のときは、都道府県のボタンもひらがなで出す（正式名は漢字のほう）
  for (const p of prefs) out.push(`      <li><a href="${esc(prefFile(p))}">${kanaPair(p.ja, prefKanaOf(p))}</a></li>`);
  out.push('    </ul>');
  return out.join('\n');
}


// 救急の電話相談（＃7119）の実施状況。消防庁「救急安心センター事業（♯7119）」のページの一覧を、運用者が写したもの（確認日 checkedAt）
// [状況, 対象年齢, 補足] 状況：all … 都道府県のほぼ全域（補足に除く地域）／ part … 一部の地域だけ／ none … 実施していない
// 対象年齢：all … 全年齢／ 15 … 概ね15歳以上（15歳未満は＃8000）。見直しのときは出典の最新の一覧で47都道府県すべてを照合する
export const ER_SOURCE = { name: '消防庁「救急安心センター事業（♯7119）」の実施地域の一覧', url: 'https://www.fdma.go.jp/mission/enrichment/appropriate/appropriate007.html', checkedAt: '2026-12-24' }; // 2026-12-24 消防庁の一覧（令和8年7月現在等）と47都道府県の実施状況を照合して一致（新潟県・香川県の受付時間は、一覧より新しい県の公式ページに合わせている）。窓口名・受付時間の照合は data/curated/er-lines.json の verifiedAt
export const ER7119 = {
  '01': ['part', 'all', '札幌市とその周辺の市町村'], '02': ['all', '15'], '03': ['all', '15'], '04': ['all', '15'], '05': ['all', '15'], '06': ['all', '15'], '07': ['all', '15'],
  '08': ['all', '15'], '09': ['all', '15'], '10': ['all', 'all'], '11': ['all', 'all'], '12': ['all', '15'], '13': ['all', 'all', '島しょ部を除く'], '14': ['all', 'all'],
  '15': ['all', '15'], '16': ['all', '15'], '17': ['all', '15'], '18': ['all', '15'], '19': ['all', 'all'], '20': ['all', '15'], '21': ['all', 'all'],
  '22': ['all', '15'], '23': ['part', '15', '名古屋市'], '24': ['none'], '25': ['all', '15'], '26': ['all', 'all'], '27': ['all', 'all'], '28': ['all', 'all'],
  '29': ['all', 'all'], '30': ['part', 'all', '田辺市とその周辺の市町'], '31': ['all', '15'], '32': ['none'], '33': ['all', 'all'], '34': ['all', 'all', '大崎上島町を除く'],
  '35': ['all', '15', '萩市・阿武町を除く。岩国市・和木町は広島の窓口で全年齢、携帯電話からかけるときの番号は広島市の案内で確認'], '36': ['all', '15'], '37': ['all', '15'], '38': ['all', '15'], '39': ['all', 'all'],
  '40': ['all', 'all'], '41': ['none'], '42': ['all', 'all'], '43': ['all', '15'], '44': ['all', '15'], '45': ['none'], '46': ['none', null, '県は2027年4月1日の開始を目指しています'], '47': ['all', 'all', '北大東村を除く'],
};
const AGE = { all: '全年齢', 15: '概ね15歳以上（15歳未満は＃8000）' };
export function er7119Text(code) {
  const [st, age, note] = ER7119[code] || [];
  if (st === 'all') return `＃7119：実施（${note ? note + '・' : ''}${AGE[age]}）`;
  if (st === 'part') return `＃7119：一部の地域で実施（${note}・${AGE[age]}）`;
  if (st === 'none') return `＃7119：実施していません。${note ? note + '。それまでは、' : ''}都道府県・市町村の救急相談の窓口をご確認ください`; // 鹿児島県の補足は、県議会での知事の説明（県の公式ページ、2026-11-26 更新）による（2026-12-22 確認。始まったら消防庁の一覧と県の公式で確かめて直す）
  return '＃7119：確認中';
}
// 「急な病気・けがのとき」のページの、都道府県ごとの救急相談の表
// 窓口ごとの受付時間（data/curated/er-lines.json。運用者が出典と照合したときだけ出す）。
// 2026-12-15 N回：都道府県のページに、医療情報ネット（ナビイ）で病院・診療所を探す案内を足した（都道府県ごとの絞り込みはナビイの画面で行う。?つきのURLは使わない）
// 窓口ごとの直通の番号は載せない（＃7119 などの短い番号だけを案内し、つながらないときは消防庁の一覧へ案内する）
export function erCentersOf(code, er) {
  if (!er || !er.show) return [];
  return er.centers.filter((c) => c.prefs.includes(code));
}
// ひらがな表示のための受付時間の読み（窓口の名前は固有名詞なので、漢字のまま。2026-12-17）
const HOURS_KANA = {
  '全日24時間': 'まいにち 24じかん',
  '全日：午後6時〜翌午前8時': 'まいにち：ごご 6じ〜よくあさ ごぜん 8じ',
  '平日・土曜：午後7時〜翌午前8時／日曜・祝日：午前8時〜翌午前8時（お盆・年末年始を含む）': 'へいじつ・どようび：ごご 7じ〜よくあさ ごぜん 8じ／にちようび・しゅくじつ：ごぜん 8じ〜よくあさ ごぜん 8じ（おぼん・ねんまつ ねんしも）',
  '平日：午後7時〜翌午前8時／土日祝・年末年始：午前8時〜翌午前8時': 'へいじつ：ごご 7じ〜よくあさ ごぜん 8じ／どにち しゅくじつ・ねんまつ ねんし：ごぜん 8じ〜よくあさ ごぜん 8じ',
  '平日：午後7時〜翌午前9時／土曜：午後1時〜翌午前9時／日祝：午前9時〜翌午前9時': 'へいじつ：ごご 7じ〜よくあさ ごぜん 9じ／どようび：ごご 1じ〜よくあさ ごぜん 9じ／にちようび・しゅくじつ：ごぜん 9じ〜よくあさ ごぜん 9じ',
  '月〜土：午後6時〜翌午前8時／日祝・年末年始：24時間': 'げつ〜ど：ごご 6じ〜よくあさ ごぜん 8じ／にちようび・しゅくじつ・ねんまつ ねんし：24じかん',
  '月〜土：午後6時〜翌午前8時／日祝：午前8時〜翌午前8時（春の大型連休・年末年始は24時間）': 'げつ〜ど：ごご 6じ〜よくあさ ごぜん 8じ／にちようび・しゅくじつ：ごぜん 8じ〜よくあさ ごぜん 8じ（はるの おおがた れんきゅう・ねんまつ ねんしは 24じかん）',
  '月〜金：午後4時〜翌午前10時／土日祝：午前10時〜翌午前10時': 'げつ〜きん：ごご 4じ〜よくあさ ごぜん 10じ／どにち しゅくじつ：ごぜん 10じ〜よくあさ ごぜん 10じ',
  '月〜金：午後6時〜翌午前8時／土日祝：24時間': 'げつ〜きん：ごご 6じ〜よくあさ ごぜん 8じ／どにち しゅくじつ：24じかん',
};

// 出典の書き出し（「〜の発表によれば、」）と要約をつなぐ。要約がもともと「〜によれば、」「According to 〜,」で
// 始まっているときは、そこを外して二重にならないようにする（2026-12-19 レビューの指摘）
function withAttribution(x, lang) {
  const en = lang === 'en';
  let s = t(x.summary, lang);
  if (!x.attribution) return s;
  s = en ? s.replace(/^According to [^,]{1,80},\s*/, '') : s.replace(/^[^、。]{1,40}によれば、/, '');
  return t(x.attribution, lang) + (en ? ', ' : '、') + s;
}

function erCenterHtml(c) {
  const k = HOURS_KANA[c.hours];
  const hours = k ? kanaPair(c.hours, k) : esc(c.hours);
  return `<span class="er-center">${esc(c.name)}：${hours}</span>`;
}
const AGE_KANA = { all: 'ぜんねんれい', 15: 'おおむね 15さい いじょう（15さい みまんは ＃8000）' };
const NOTE_KANA = {
  '札幌市とその周辺の市町村': 'さっぽろしと その まわりの しちょうそん',
  '名古屋市': 'なごやし',
  '田辺市とその周辺の市町': 'たなべしと その まわりの しちょう',
  '島しょ部を除く': 'しまの ちいきを のぞく',
  '大崎上島町を除く': 'おおさきかみじまちょうを のぞく',
  '萩市・阿武町を除く。岩国市・和木町は広島の窓口で全年齢、携帯電話からかけるときの番号は広島市の案内で確認': 'はぎし・あぶちょうを のぞく。いわくにし・わきちょうは ひろしまの まどぐちで ぜんねんれい、けいたい でんわから かける ときの ばんごうは ひろしましの あんないで たしかめる',
  '県は2027年4月1日の開始を目指しています': 'けんは 2027ねん 4がつ ついたちの かいしを めざして います',
  '北大東村を除く': 'きただいとうそんを のぞく',
};
// er7119Text のひらがな版（表に ひらがな表示を付けるため）
export function er7119Kana(code) {
  const [st, age, note] = ER7119[code] || [];
  const n = note ? NOTE_KANA[note] || note : '';
  if (st === 'all') return `＃7119：じっし（${n ? n + '・' : ''}${AGE_KANA[age]}）`;
  if (st === 'part') return `＃7119：いちぶの ちいきで じっし（${n}・${AGE_KANA[age]}）`;
  if (st === 'none') return `＃7119：じっし して いません。${n ? n + '。それまでは、' : ''}とどうふけん・しちょうそんの きゅうきゅう そうだんの まどぐちを ごかくにん ください`;
  return '＃7119：かくにんちゅう';
}
// ＃7119 がつながらないとき（直通の番号はここには載せず、消防庁の一覧へ案内する）
const ER_NO_CONNECT = '＃7119 がつながらない電話（ダイヤル回線・一部のIP電話など）や地域があります。そのときは、下の消防庁の一覧で、お住まいの地域の番号をご確認ください。';
const ER_NO_CONNECT_KANA = '＃7119 が つながらない でんわ（ダイヤル かいせん・いちぶの IP でんわ など）や ちいきが あります。その ときは、しょうぼうちょうの いちらんで、おすまいの ちいきの ばんごうを ごかくにん ください。';
export function renderErTable(prefs, er) {
  const out = ['    <table class="er-table">', `      <thead><tr><th scope="col">${kanaPair('都道府県', 'とどうふけん')}</th><th scope="col">${kanaPair('救急の電話相談（＃7119）・受付時間', 'きゅうきゅうの でんわ そうだん（＃7119）・うけつけ じかん')}</th><th scope="col">${kanaPair('子ども（＃8000）', 'こども（＃8000）')}</th></tr></thead>`, '      <tbody>'];
  for (const p of prefs) {
    const centers = erCentersOf(p.code, er).map(erCenterHtml).join('');
    out.push(`        <tr><th scope="row"><a href="${esc(prefFile(p))}">${kanaPair(p.ja, prefKanaOf(p))}</a></th><td>${kanaPair(er7119Text(p.code).replace(/^＃7119：/, ''), er7119Kana(p.code).replace(/^＃7119：/, ''))}${centers}</td><td>${kanaPair('実施', 'じっし')}</td></tr>`);
  }
  out.push('      </tbody>', '    </table>');
  if (er && !er.show) out.push(er.expired ? '    <p class="item-meta">窓口ごとの受付時間は、運用者の確認の時期を過ぎたため、いまは載せていません。下の消防庁の一覧でご確認ください。</p>' : '    <p class="item-meta">窓口ごとの受付時間は、運用者が消防庁の一覧と照らし合わせたあとに載せます（いまは確認中）。</p>');
  out.push(`    <p class="item-meta">${ER_NO_CONNECT}</p>`);
  out.push(`    <p class="item-meta">出典：<a href="${esc(ER_SOURCE.url)}" target="_blank" rel="noopener noreferrer">${esc(ER_SOURCE.name)}</a>（確認日 ${esc(ER_SOURCE.checkedAt)}）、<a href="https://kakarikata.mhlw.go.jp/kakaritsuke/8000.html" target="_blank" rel="noopener noreferrer">厚生労働省「子どもの症状は＃8000」</a>（全国47都道府県で実施）。＃7119 以外の番号で救急の電話相談をしている地域もあります。番号・受付時間・対象地域・対象年齢は変わることがあるため、お住まいの都道府県・市町村の公式サイトでもご確認ください。</p>`);
  return out.join('\n');
}

// 英語版の「急な病気・けが」のページの、都道府県ごとの救急相談の表（2026-12-18 追加）。中身は日本語版と同じデータから作る。
// 窓口の名前は固有名詞なので日本語のまま（lang="ja"）。受付時間は下の対応表で英語にする（対応表にない書き方のときは、受付時間を出さずに日本語版へ案内する）
const AGE_EN = { all: 'All ages.', 15: 'Roughly age 15 and over (under 15: call #8000).' };
const NOTE_EN = {
  '札幌市とその周辺の市町村': 'Sapporo and nearby cities, towns and villages',
  '名古屋市': 'Nagoya City',
  '田辺市とその周辺の市町': 'Tanabe City and nearby cities and towns',
  '島しょ部を除く': 'except the islands',
  '大崎上島町を除く': 'except Osakikamijima Town',
  '萩市・阿武町を除く。岩国市・和木町は広島の窓口で全年齢、携帯電話からかけるときの番号は広島市の案内で確認': 'except Hagi City and Abu Town; in Iwakuni City and Waki Town, the Hiroshima line answers for all ages, and if you call from a mobile phone, check the number in the City of Hiroshima\u2019s guide',
  '県は2027年4月1日の開始を目指しています': 'The prefecture aims to start it on 1 April 2027 (announced in November 2026; not yet in service)',
  '北大東村を除く': 'except Kitadaito Village',
};
export const HOURS_EN = {
  '全日24時間': 'every day, 24 hours',
  '全日：午後6時〜翌午前8時': 'every day: 6 PM to 8 AM the next morning',
  '平日・土曜：午後7時〜翌午前8時／日曜・祝日：午前8時〜翌午前8時（お盆・年末年始を含む）': 'weekdays and Saturdays: 7 PM to 8 AM the next morning / Sundays and public holidays: 8 AM to 8 AM the next morning (including the Obon and New Year holidays)',
  '平日：午後7時〜翌午前8時／土日祝・年末年始：午前8時〜翌午前8時': 'weekdays: 7 PM to 8 AM the next morning / weekends, public holidays and the New Year holidays: 8 AM to 8 AM the next morning',
  '平日：午後7時〜翌午前9時／土曜：午後1時〜翌午前9時／日祝：午前9時〜翌午前9時': 'weekdays: 7 PM to 9 AM the next morning / Saturdays: 1 PM to 9 AM the next morning / Sundays and public holidays: 9 AM to 9 AM the next morning',
  '月〜土：午後6時〜翌午前8時／日祝・年末年始：24時間': 'Monday to Saturday: 6 PM to 8 AM the next morning / Sundays, public holidays and the New Year holidays: 24 hours',
  '月〜土：午後6時〜翌午前8時／日祝：午前8時〜翌午前8時（春の大型連休・年末年始は24時間）': 'Monday to Saturday: 6 PM to 8 AM the next morning / Sundays and public holidays: 8 AM to 8 AM the next morning (24 hours during the spring long holidays and the New Year holidays)',
  '月〜金：午後4時〜翌午前10時／土日祝：午前10時〜翌午前10時': 'Monday to Friday: 4 PM to 10 AM the next morning / weekends and public holidays: 10 AM to 10 AM the next morning',
  '月〜金：午後6時〜翌午前8時／土日祝：24時間': 'Monday to Friday: 6 PM to 8 AM the next morning / weekends and public holidays: 24 hours',
};
export function er7119En(code) {
  const [st, age, note] = ER7119[code] || [];
  const n = note ? NOTE_EN[note] || '' : '';
  if (st === 'all') return `Available${n ? ` (${n})` : ''}. ${AGE_EN[age]}`;
  if (st === 'part') return `Only in some areas${n ? ` (${n})` : ''}. ${AGE_EN[age]}`;
  if (st === 'none') return `Not available${n ? `. ${n}` : ''}. Check your prefecture\u2019s or city\u2019s emergency advice service.`;
  return 'Being checked.';
}
export function renderErTableEn(prefs, er) {
  const out = ['    <table class="er-table">', '      <thead><tr><th scope="col">Prefecture</th><th scope="col">Emergency advice line (#7119) and hours</th><th scope="col">Children (#8000)</th></tr></thead>', '      <tbody>'];
  let missing = 0;
  for (const p of prefs) {
    const centers = erCentersOf(p.code, er).map((c) => {
      const h = HOURS_EN[c.hours];
      if (!h) missing++;
      return `<span class="er-center"><span lang="ja">${esc(c.name)}</span>${h ? `: ${esc(h)}` : ''}</span>`;
    }).join('');
    out.push(`        <tr><th scope="row">${esc(p.en || p.ja)}</th><td>${esc(er7119En(p.code))}${centers}</td><td>Available</td></tr>`);
  }
  out.push('      </tbody>', '    </table>');
  if (er && !er.show) out.push(er.expired ? '    <p class="item-meta">The hours of each line are not shown at the moment, because the operator\u2019s regular check is overdue. Please check the FDMA list below.</p>' : '    <p class="item-meta">The hours of each line will be shown after the operator has compared them with the FDMA list (being checked now).</p>');
  if (missing) out.push('    <p class="item-meta">For some lines, the hours are shown only on the <a href="emergency-care.html#er-lines" hreflang="ja" lang="ja">Japanese page</a>.</p>');
  out.push('    <p class="item-meta">Some phones (rotary-dial lines, some IP phones) and some areas cannot reach #7119. In that case, check the number for your area in the FDMA list below.</p>');
  out.push(`    <p class="item-meta">Sources: <a href="${esc(ER_SOURCE.url)}" target="_blank" rel="noopener noreferrer">FDMA: areas where #7119 is available (Japanese)</a> (checked ${esc(new Date(ER_SOURCE.checkedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }))}), <a href="https://kakarikata.mhlw.go.jp/kakaritsuke/8000.html" target="_blank" rel="noopener noreferrer">MHLW: children\u2019s symptoms, #8000 (Japanese)</a> (available in all 47 prefectures). Some areas run an emergency advice line on a number other than #7119. Numbers, hours, areas and age limits can change, so please also check the official website of your prefecture or city. Most of these lines are in Japanese.</p>`);
  return out.join('\n');
}

// こころの相談先が、県とは別に市にもある所（政令指定都市。2026-12-23 時点の20市）
export const MIND_LIST = 'https://www.mhlw.go.jp/seisakunitsuite/bunya/kenkou_iryou/iyakuhin/yakubutsuranyou_taisaku/hoken_fukushi/index.html';
export const MIND_NOTE = {
  '01': ['札幌市', 'さっぽろし'], '04': ['仙台市', 'せんだいし'], '11': ['さいたま市', 'さいたまし'], '12': ['千葉市', 'ちばし'], '14': ['横浜市・川崎市・相模原市', 'よこはまし・かわさきし・さがみはらし'],
  '15': ['新潟市', 'にいがたし'], '22': ['静岡市・浜松市', 'しずおかし・はままつし'], '23': ['名古屋市', 'なごやし'], '26': ['京都市', 'きょうとし'], '27': ['大阪市・堺市', 'おおさかし・さかいし'],
  '28': ['神戸市', 'こうべし'], '33': ['岡山市', 'おかやまし'], '34': ['広島市', 'ひろしまし'], '40': ['北九州市・福岡市', 'きたきゅうしゅうし・ふくおかし'], '43': ['熊本市', 'くまもとし'],
};

export function renderPrefPage(p, prefs, isOkUrl, er) {
  const out = [];
  const shown = (p.links || []).filter((l) => isOkUrl(l.url));
  const local = (p.local || []).filter((l) => isOkUrl(l.url));
  out.push(`    <h2>${kanaPair(`${p.ja}の公式の相談先・災害情報`, `${prefKanaOf(p)}の こうしきの そうだんさき・さいがい じょうほう`)}</h2>`);
  if (shown.length) {
    out.push('    <ul>');
    for (const l of shown) out.push(`      <li>${esc(ROLE[l.role] ? `【${ROLE[l.role]}】` : '')}<a href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">${esc(t(l.title, 'ja'))}</a></li>`);
    out.push('    </ul>');
    const mind = MIND_NOTE[p.code];
    if (mind && shown.some((l) => l.role === 'mind')) {
      const list = (txt) => `<a href="${MIND_LIST}" target="_blank" rel="noopener noreferrer">${esc(txt)}</a>`;
      out.push(`    <p class="item-meta">${kanaRaw(`${esc(mind[0])}に住む人には、こころの健康の相談を受ける市のセンターがあります。電話番号は${list('厚生労働省「全国の精神保健福祉センター」')}に載っています。`, `${esc(mind[1])}に すむ ひとには、こころの けんこうの そうだんを うける しの センターが あります。でんわ ばんごうは ${list('こうせい ろうどうしょう「ぜんこくの せいしん ほけん ふくし センター」')}に のって います。`)}</p>`);
    }
  } else out.push(`    <p>${kanaPair('確認できた公式のページを準備しています。下の「困りごと別の探し方」から、国の相談先をご覧ください。', 'かくにん できた こうしきの ページを じゅんび して います。したの「こまりごと べつの さがしかた」から、くにの そうだんさきを ごらん ください。')}</p>`);
  // 役所の公式サイト：都道府県庁のトップと、市区町村（市役所・区役所・町村役場）の公式サイトを探す国の案内
  const top = prefTopUrl(p);
  out.push(`    <h2>${kanaPair('役所の公式サイト', 'やくしょの こうしき サイト')}</h2>`);
  out.push('    <ul>');
  if (top && isOkUrl(top)) {
    const a = (txt) => `<a href="${esc(top)}" target="_blank" rel="noopener noreferrer">${esc(txt)}</a>`;
    out.push(`      <li>${kanaRaw(`【都道府県庁】${a(`${p.ja}の公式サイト（トップページ）`)}`, `【とどうふけんちょう】${a(`${prefKanaOf(p)}の こうしき サイト（トップ ページ）`)}`)}</li>`);
  }
  const ms = (txt) => `<a href="${esc(MUNI_SEARCH.url)}" target="_blank" rel="noopener noreferrer">${esc(txt)}</a>`;
  out.push(`      <li>${kanaRaw(`【市区町村】お住まいの市役所・区役所・町村役場の公式サイトは、${ms(MUNI_SEARCH.ja)}から探せます。窓口の場所・受付時間は、市区町村の公式サイトで確かめてください。`, `【しくちょうそん】おすまいの しやくしょ・くやくしょ・ちょうそん やくばの こうしき サイトは、${ms('ちほう こうきょう だんたい じょうほう システム きこう（J-LIS）「ぜんこく じちたい マップ けんさく」')}から さがせます。まどぐちの ばしょ・うけつけ じかんは、しくちょうそんの こうしき サイトで たしかめて ください。`)}</li>`);
  out.push('    </ul>');
  if (local.length) {
    out.push(`    <h2>${kanaPair('市区町村・社会福祉協議会の相談ページ', 'しくちょうそん・しゃかい ふくし きょうぎかいの そうだんの ページ')}</h2>`);
    out.push(`    <p class="item-meta">${kanaPair('主な市区町村と社会福祉協議会のページです。お住まいの市区町村が無いときは、その市区町村の公式サイトで「生活困窮」「福祉の相談」などと探すか、都道府県のページの案内をご覧ください。', 'おもな しくちょうそんと しゃかい ふくし きょうぎかいの ページ です。おすまいの しくちょうそんが ない ときは、その しくちょうそんの こうしき サイトで「せいかつ こんきゅう」「ふくしの そうだん」などと さがすか、とどうふけんの ページの あんないを ごらん ください。')}</p>`);
    out.push('    <ul>');
    for (const l of local) out.push(`      <li>${esc(t(l.name, 'ja'))}：<a href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">${esc(t(l.title, 'ja'))}</a></li>`);
    out.push('    </ul>');
  }
  out.push(`    <p class="item-meta">${kanaPair('リンク先は、運用者またはAIが公式のページであることを確かめたものだけです（確認の記録が無いものは載せていません）。窓口の受付時間や内容は、リンク先でご確認ください。', 'リンクさきは、うんようしゃ または AI が こうしきの ページで あることを たしかめた もの だけ です（かくにんの きろくが ない ものは のせて いません）。まどぐちの うけつけ じかんや ないようは、リンクさきで ごかくにん ください。')}</p>`);
  out.push(`    <h2>${kanaPair('急な病気・けがの電話相談', 'きゅうな びょうき・けがの でんわ そうだん')}</h2>`);
  const centers = erCentersOf(p.code, er).map((c) => `\n      <li>${erCenterHtml(c)}</li>`).join('');
  out.push(`    <ul>\n      <li>${kanaPair(er7119Text(p.code), er7119Kana(p.code))}</li>${centers}\n      <li>${kanaPair('＃8000（子どもの急な病気）：実施（夜間・休日が中心。時間は都道府県で違います）', '＃8000（こどもの きゅうな びょうき）：じっし（よる・やすみの ひが ちゅうしん。じかんは とどうふけんで ちがいます）')}</li>\n      <li>${kanaRaw(`【病院・診療所を探す】<a href="https://www.iryou.teikyouseido.mhlw.go.jp/" target="_blank" rel="noopener noreferrer">医療情報ネット（ナビイ）</a>（厚生労働省）で、${esc(p.ja)}の病院・診療所を、場所・診療科・いま診てもらえるかなどから探せます。`, `【びょういん・しんりょうじょを さがす】<a href="https://www.iryou.teikyouseido.mhlw.go.jp/" target="_blank" rel="noopener noreferrer">いりょう じょうほう ネット（ナビイ）</a>で、${esc(prefKanaOf(p))}の びょういんを さがせます。`)}</li>\n    </ul>`);
  out.push(`    <p class="item-meta">${kanaPair(ER_NO_CONNECT.replace('下の消防庁', '消防庁'), ER_NO_CONNECT_KANA)}</p>`);
  const src = `<a href="${esc(ER_SOURCE.url)}" target="_blank" rel="noopener noreferrer">${esc(ER_SOURCE.name)}</a>`;
  // ひらがな表示では、出典の名前も読みで出す（リンク先は同じ）
  const srcKana = `<a href="${esc(ER_SOURCE.url)}" target="_blank" rel="noopener noreferrer">しょうぼうちょう「きゅうきゅう あんしん センター じぎょう（＃7119）」の じっし ちいきの いちらん</a>`;
  out.push(`    <p class="item-meta">${kanaRaw(`出典：${src}（確認日 ${esc(ER_SOURCE.checkedAt)}）。命にかかわると感じたら、迷わず119番へ。くわしくは<a href="emergency-care.html">急な病気・けがのとき</a>のページへ。`, `しゅってん：${srcKana}（かくにんび ${esc(ER_SOURCE.checkedAt)}）。いのちに かかわると かんじたら、まよわず 119ばんへ。くわしくは <a href="emergency-care.html">きゅうな びょうき・けがの とき</a>の ページへ。`)}</p>`);
  out.push(`    <h2>${kanaPair('全国共通の探し方（このサイトのまとめ）', 'ぜんこく きょうつうの さがしかた（この サイトの まとめ）')}</h2>`);
  out.push('    <ul>');
  for (const [href, text, kana] of [
    ['disability-services.html', '障がいのある人の福祉サービス・施設（生活介護・リハビリ・作業所・就労支援など）の探し方', 'しょうがいの ある ひとの ふくし サービス・しせつ（せいかつ かいご・リハビリ・さぎょうしょ・しゅうろう しえん など）の さがしかた'],
    ['family-support.html', 'ひとり親家庭（母子家庭・父子家庭）の支援の探し方', 'ひとりおや かてい（ぼし かてい・ふし かてい）の しえんの さがしかた'],
    ['emergency-care.html', '急な病気・けがのとき（救急車を呼ぶか迷ったら・応急手当）', 'きゅうな びょうき・けがの とき（きゅうきゅうしゃを よぶか まよったら・おうきゅう てあて）'],
    ['crime-prevention.html', '防犯対策（詐欺・闇バイト）と相談先', 'ぼうはん たいさく（さぎ・やみバイト）と そうだんさき'],
    ['troubles.html', '困りごとの逆引き（住まい・仕事・差別・外国の人）', 'こまりごとの ぎゃくびき（すまい・しごと・さべつ・がいこくの ひと）'],
  ])
    out.push(`      <li><a href="${esc(href)}">${kanaPair(text, kana)}</a></li>`);
  out.push('    </ul>');
  out.push(`    <h2>${kanaPair('ほかの都道府県', 'ほかの とどうふけん')}</h2>`);
  out.push('    <ul class="pref-grid">');
  for (const q of prefs) out.push(`      <li><a href="${esc(prefFile(q))}"${q.code === p.code ? ' aria-current="page"' : ''}>${esc(q.ja)}</a></li>`);
  out.push('    </ul>');
  return out.join('\n');
}

// 人間の確認が済んでいない外部リンク（shouldUnlink が true）を外し、文字と「（確認待ち）」だけを残す。
// 「急な病気・けがのとき」のページで、運用者が月1回の確認をしていないリンクを公開しないために使う
// note：確認待ちの表示（英語のページでは英語の文を渡す。2026-12-11 英語版の急な病気・けがのページを追加）
export function unlinkUnchecked(html, shouldUnlink, note = '（リンクは運用者の確認待ち）') {
  return html.replace(/<a href="(https:\/\/[^"]+)"[^>]*>([\s\S]*?)<\/a>/g, (all, href, text) => (shouldUnlink(href.replace(/&amp;/g, '&')) ? `<span class="link-pending">${text}<small>${note}</small></span>` : all));
}

import { sourceName } from '../../site/js/source-name.js';
import { PUBLIC_TEL } from '../check-privacy.mjs';
import { prefTopUrl, MUNI_SEARCH, PREF_KANA } from '../../site/js/pref-top.js';
// 「ひらがなで よむ」用：漢字の表示と読みを並べる（切り替えは CSS）
export const kanaPair = (std, alt) => `<span class="kana-std">${esc(std)}</span><span class="kana-alt">${esc(alt)}</span>`;
// 中にリンクを含むとき用（std・alt は、呼ぶ側で esc 済みの HTML を渡す）
export const kanaRaw = (std, alt) => `<span class="kana-std">${std}</span><span class="kana-alt">${alt}</span>`;
export const prefKanaOf = (p) => PREF_KANA[Number(p.code) - 1] || p.ja;

// 決まった印（<!-- gen:名前 --> 〜 <!-- /gen:名前 -->）の間を差し替える。印が無いときは例外（作り間違いで中身の無いページを公開しない）
export function replaceBlock(html, name, content) {
  const re = new RegExp(`<!-- gen:${name} -->[\\s\\S]*?<!-- /gen:${name} -->`);
  if (!re.test(html)) throw new Error(`印 gen:${name} が見つからない`);
  return html.replace(re, () => content);
}
// 印だけを消して、間の中身を残す（RSS を作ったときの案内リンクなど）
export function unwrapBlock(html, name) {
  const re = new RegExp(`<!-- gen:${name} -->([\\s\\S]*?)<!-- /gen:${name} -->`);
  if (!re.test(html)) throw new Error(`印 gen:${name} が見つからない`);
  return html.replace(re, (_, inner) => inner);
}
// title・説明（meta description・og）を差し替える
export function replaceHead(html, { title, desc }) {
  let out = html;
  if (title) out = out.replace(/<title>[^<]*<\/title>/, () => `<title>${esc(title)}</title>`).replace(/<meta property="og:title" content="[^"]*">/, () => `<meta property="og:title" content="${esc(title)}">`);
  if (desc) out = out.replace(/<meta name="description" content="[^"]*">/, () => `<meta name="description" content="${esc(desc)}">`).replace(/<meta property="og:description" content="[^"]*">/, () => `<meta property="og:description" content="${esc(desc)}">`);
  // 構造化データ（JSON-LD）の「このページ」（WebPage）の名前と説明も、同じものに差し替える（「<」は文字の印に置き換え、script を閉じさせない）
  out = out.replace(/(<script type="application\/ld\+json">)([\s\S]*?)(<\/script>)/, (all, a, json, b) => {
    let doc;
    try {
      doc = JSON.parse(json);
    } catch {
      return all;
    }
    const page = (doc['@graph'] || []).find((n) => n['@type'] === 'WebPage');
    if (!page) return all;
    if (title) page.name = title;
    if (desc) page.description = desc;
    return a + JSON.stringify(doc).replace(/</g, '\\u003c') + b;
  });
  return out;
}

// 出来上がったページの検査：CSP と script の数が元のページと同じ・イベント属性なし・外部リンクは許可の判定を通るもの・印が残っていない
// 電話をかけるリンクは、救急と警察の番号だけを許す（急な病気・けが、防犯のページの控えめなボタン。2026-11-20 運用者が承認）
// 2026-12-23 追加（運用者の承認）：公的な相談の短い番号（女性・DV・性暴力・消費者・児童）と、公開の相談電話（check-privacy.mjs の PUBLIC_TEL）
export const TEL_OK = new Set([
  ...['119', '%237119', '%238000', '110', '%239110', '188', '189', '%238778', '%238008', '%238891'].map((n) => `tel:${n}`),
  ...PUBLIC_TEL.map((n) => `tel:${n.replaceAll('-', '')}`),
]);
export function verifyGenerated(html, template, isOkUrl) {
  const errors = [];
  const csp = (h) => (h.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)">/) || [])[1];
  if (!csp(html) || csp(html) !== csp(template)) errors.push('CSP が元のページと違う');
  const count = (h) => (h.match(/<script\b/gi) || []).length;
  if (count(html) !== count(template)) errors.push('script の数が元のページと違う');
  const body = html.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g, '');
  if (/\son[a-z]+\s*=/i.test(body)) errors.push('イベント属性がある');
  if (/<(?:iframe|embed|object|form)\b/i.test(body)) errors.push('iframe などがある');
  for (const m of body.matchAll(/\bhref="([^"]*)"/g)) {
    const raw = m[1].replace(/&amp;/g, '&');
    if (/^https:\/\//.test(raw)) {
      if (!isOkUrl(raw)) errors.push(`許可されていない外部リンク（${raw}）`);
    } else if (TEL_OK.has(raw)) continue;
    else if (/^[a-z][a-z0-9+.-]*:/i.test(raw) || raw.startsWith('//')) errors.push(`使えない形のリンク（${raw}）`);
  }
  if (/<!-- \/?gen:/.test(html)) errors.push('差し替えの印が残っている');
  return errors;
}

// 福祉・住まい・支援制度のことばの説明（2026-12-18）。ページの本文に出てくることばだけを選んで、たたんだ一覧にする（scripts/lib/terms.mjs）
import { TERMS } from './terms.mjs';
export function pageTextForTerms(html, lang) {
  let s = html.replace(/<!-- gen:terms -->[\s\S]*?<!-- \/gen:terms -->/g, '').replace(/<head>[\s\S]*?<\/head>/i, '');
  // script・style・noscript の中身を、取り残しがなくなるまでくり返し外す
  for (let prev = ''; prev !== s;) { prev = s; s = s.replace(/<(script|style|noscript)\b[\s\S]*?<\/\1\s*>/gi, ''); }
  if (lang === 'ja') s = s.replace(/<span class="kana-alt">[\s\S]*?<\/span>/g, '');
  // タグを外したあと、残った < と > も消す（ことばの照合にだけ使う文字列で、HTML としては出さない）
  s = s.replace(/<[^>]*>/g, ' ').replace(/[<>]/g, ' ');
  return lang === 'en' ? s.toLowerCase() : s;
}
export function termsFor(html, lang) {
  const text = pageTextForTerms(html, lang);
  return TERMS.filter((t) => (lang === 'en' ? t.enMatch : t.match).some((m) => text.includes(lang === 'en' ? m.toLowerCase() : m)));
}
const termId = (t) => `term-${TERMS.indexOf(t) + 1}`;
// 本文に最初に出てくる1か所だけ、ことばから説明へのリンクを張る（2026-12-23）。押すと小さな窓で説明が出る（site-dialog.js）。
// 見出し・リンク・ボタン・目次・ひらがな表示の文・ことばの説明そのものの中には張らない。張りすぎないよう、1つのことばにつき1か所・1ページ8か所まで
export function linkTerms(html, lang) {
  const list = termsFor(html, lang);
  const start = html.indexOf('<main');
  const end = html.lastIndexOf('</main>');
  if (!list.length || start < 0 || end < start) return html;
  const SKIP = new Set(['a', 'h1', 'h2', 'h3', 'h4', 'button', 'summary', 'nav', 'script', 'style', 'noscript', 'dl', 'label', 'select', 'svg', 'details', 'table', 'strong']);
  const VOID = new Set(['br', 'img', 'input', 'hr', 'meta', 'link', 'wbr', 'col', 'source', 'path', 'circle', 'use']);
  const left = new Set(list);
  let made = 0;
  const stack = [];
  const out = [];
  for (const part of html.slice(start, end).split(/(<!--[\s\S]*?-->|<[^>]*>)/)) {
    if (!part) continue;
    if (part.startsWith('<')) {
      const m = part.match(/^<(\/?)([a-z][a-z0-9]*)/i);
      if (m && !VOID.has(m[2].toLowerCase()) && !part.endsWith('/>')) {
        const tag = m[2].toLowerCase();
        if (m[1]) {
          const i = stack.map((x) => x.tag).lastIndexOf(tag);
          if (i >= 0) stack.length = i;
        } else stack.push({ tag, skip: SKIP.has(tag) || /class="[^"]*\b(?:kana-alt|page-oneline|item-meta|er-call)\b/.test(part) });
      }
      out.push(part);
      continue;
    }
    if (!left.size || stack.some((x) => x.skip) || !stack.some((x) => x.tag === 'p' || x.tag === 'li')) {
      out.push(part);
      continue;
    }
    // 1つの文のかたまりの中では、最初に見つかった1つだけ
    let hit = null;
    const hay = lang === 'en' ? part.toLowerCase() : part;
    for (const t of left) {
      for (const w of lang === 'en' ? t.enMatch : t.match) {
        const i = hay.indexOf(lang === 'en' ? w.toLowerCase() : w);
        if (i >= 0 && (!hit || i < hit.i || (i === hit.i && w.length > hit.w.length))) hit = { t, i, w };
      }
    }
    if (!hit) {
      out.push(part);
      continue;
    }
    left.delete(hit.t);
    if (lang === 'en') hit.w += part.slice(hit.i + hit.w.length).match(/^[a-z]*/i)[0]; // 複数形などの語尾まで含める
    if ((made += 1) >= 8) left.clear(); // 1ページに8か所まで
    out.push(part.slice(0, hit.i), `<a class="term-link" href="#${termId(hit.t)}">${part.slice(hit.i, hit.i + hit.w.length)}</a>`, part.slice(hit.i + hit.w.length));
  }
  return html.slice(0, start) + out.join('') + html.slice(end);
}
export function renderTerms(html, lang) {
  const list = termsFor(html, lang);
  if (!list.length) return '';
  const out = [];
  if (lang === 'en') {
    out.push('    <details class="terms" id="terms">', `      <summary>Words used on this page (${list.length}): short explanations</summary>`);
    out.push('      <p class="item-meta">Short, plain explanations of the systems and services mentioned on this page. Using them is nothing to be ashamed of. Conditions and amounts differ by program and by person, and can change. If you are not sure whether you qualify, it is fine to ask the office first.</p>');
    out.push('      <dl class="terms-list">');
    for (const t of list) out.push(`        <dt id="${termId(t)}">${esc(t.en)}</dt><dd>${esc(t.de)}</dd>`);
  } else {
    out.push('    <details class="terms" id="terms">', `      <summary>${kanaPair(`このページのことばの説明（${list.length}語）`, `この ページの ことばの せつめい（${list.length}ご）`)}</summary>`);
    out.push(`      <p class="item-meta">${kanaPair('このページに出てくる制度や窓口のことばを、短く説明します。使うことを恥ずかしく思う必要はありません。使える条件や金額は制度や人によって違い、変わることもあります。当てはまるか分からないときも、まず窓口に聞いて大丈夫です。', 'この ページに でてくる せいどや まどぐちの ことばを、みじかく せつめい します。つかう ことを はずかしく おもう ひつようは ありません。つかえる じょうけんや きんがくは せいどや ひとに よって ちがい、かわる ことも あります。あてはまるか わからない ときも、まず まどぐちに きいて だいじょうぶ です。')}</p>`);
    out.push('      <dl class="terms-list">');
    for (const t of list) out.push(`        <dt id="${termId(t)}">${kanaPair(t.ja, t.kana)}</dt><dd>${kanaPair(t.d, t.dk)}</dd>`);
  }
  out.push('      </dl>', '    </details>');
  return out.join('\n');
}

// CSS のコメントと空行を外す（引用符の中＝絵の埋め込みなどには触らない）
export function stripCssComments(css) {
  return css.replace(/("(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*')|\/\*[\s\S]*?\*\//g, (m, q) => q || '').replace(/[ \t]+$/gm, '').replace(/\n{2,}/g, '\n').trimStart();
}

// 「＃7119」「＃8000」のような番号が、行の終わりで「＃」と数字に分かれないようにする（読み間違いを防ぐ）。
// 本文の文字だけを対象にし、タグの中・題名・プログラム・選択肢には触れない
export function keepHashNumbers(html) {
  const at = html.indexOf('<body');
  if (at < 0) return html;
  let skip = null;
  return html.slice(0, at) + html.slice(at).split(/(<[^>]*>)/).map((part) => {
    if (part.startsWith('<')) {
      const m = part.match(/^<(\/?)(script|style|textarea|option|title)\b/i);
      if (m) skip = m[1] ? null : m[2];
      return part;
    }
    return skip ? part : part.replace(/[＃#]\d{4}(?!\d)/g, '<span class="nb">$&</span>');
  }).join('');
}
