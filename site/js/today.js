// 今日の世界：日付・時刻・月・日の出・祝日はこの画面の中で計算し、できごと・天気・何の日は同じサイトの中のデータだけを読む（外部への通信・保存なし）。
// 日本の外から見たときは、端末の時刻の設定（時刻帯）から国を選び、その国の時刻・天気・公式サイトを先に出す
import { isOver, nextUntil } from './until.js';
import { setupKanaSwitch } from './kana-switch.js';
import { setupExtra } from './today-extra.js';
import { setupLife } from './today-life.js';
import { ZONES, ALIASES } from './places.js';

const D = document, $ = (id) => D.getElementById(id);
const EN = D.documentElement.lang === 'en';
let kana = false;
// 文は [日本語, ひらがな, 英語] の順。ひらがなが無いもの（カタカナの地名など）は日本語をそのまま使う
const say = (a) => (EN ? a[2] : kana && a[1] ? a[1] : a[0]);
const JST = 'Asia/Tokyo', DAY = 864e5;
const el = (tag, cls, text) => { const e = D.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const fmt = (tz, o) => new Intl.DateTimeFormat(EN ? 'en-US' : 'ja-JP', { timeZone: tz, ...o });
const ymd = (d, tz = JST) => new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
const dayNo = (s) => Math.round(Date.parse(s + 'T00:00:00Z') / DAY); // 「年-月-日」を通し番号に
const isoAt = (n) => new Date(n * DAY).toISOString().slice(0, 10);
const HM = EN ? { hour: 'numeric', minute: '2-digit', hour12: true } : { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' };
const KD = { 1: 'ついたち', 2: 'ふつか', 3: 'みっか', 4: 'よっか', 5: 'いつか', 6: 'むいか', 7: 'なのか', 8: 'ようか', 9: 'ここのか', 10: 'とおか', 14: 'じゅうよっか', 20: 'はつか', 24: 'にじゅうよっか' }, kd = (n) => KD[n] || `${n}にち`; // 日付の読み
const WD = ['にち', 'げつ', 'か', 'すい', 'もく', 'きん', 'ど'];

// ---- 見ている国・地域：端末の時刻帯から選ぶ。手で変えてもよい（保存しない） ----
const PLACES = new Map(ZONES.split('\n').map((l) => { const [id, z] = l.split('|'); return [id, z.split(';').map((x) => { const [tz, lat, lon] = x.split(','); return { id, tz, lat: +lat, lon: +lon }; })]; }));
let deviceTz = '';
try { deviceTz = new Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch { /* 分からないときは日本 */ }
deviceTz = new Map(ALIASES.split('\n').map((l) => l.split(' '))).get(deviceTz) || deviceTz;
const devicePlace = [...PLACES.values()].flat().find((x) => x.tz === deviceTz);
let place = devicePlace || PLACES.get('JPN')[0];
const abroad = () => place.id !== 'JPN';
// 日付の書き方：漢字は「12月23日（水）」、ひらがなは「12がつ 23にち（すい）」、英語は「Wed, Dec 23」
function dateText(iso, long) {
  const d = new Date(iso + 'T00:00:00Z');
  if (EN) return fmt('UTC', { weekday: long ? 'long' : 'short', month: long ? 'long' : 'short', day: 'numeric' }).format(d);
  if (kana) return `${d.getUTCMonth() + 1}がつ ${kd(d.getUTCDate())}（${WD[d.getUTCDay()]}ようび）`;
  return fmt('UTC', { month: 'long', day: 'numeric' }).format(d) + '（' + fmt('UTC', { weekday: 'short' }).format(d) + '）';
}

// ---- 太陽と月（目安。Meeus の略式） ----
const rad = Math.PI / 180, cent = (ms) => (ms / DAY + 2440587.5 - 2451545) / 36525, wrap = (x) => ((x % 360) + 360) % 360;
function sunLon(ms) { // 太陽黄経（度）
  const T = cent(ms), M = (357.5291 + 35999.0503 * T) * rad;
  return wrap(280.46646 + 36000.76983 * T + (1.914602 - 0.004817 * T) * Math.sin(M) + 0.019993 * Math.sin(2 * M) + 0.00029 * Math.sin(3 * M) - 0.00569 - 0.00478 * Math.sin((125.04 - 1934.136 * T) * rad));
}
function moon(ms) { // 太陽と月の方向の差（離角）から、形と光っている割合を出す
  const T = cent(ms), Dd = 297.8502 + 445267.1115 * T, M = 357.5291 + 35999.0503 * T, m = 134.9634 + 477198.8676 * T, s = (x) => Math.sin(x * rad);
  const e = wrap(Dd + 6.289 * s(m) - 2.1 * s(M) + 1.274 * s(2 * Dd - m) + 0.658 * s(2 * Dd) + 0.214 * s(2 * m) + 0.11 * s(Dd));
  const names = [
    [7, '新月のころ', 'しんげつの ころ', 'around new moon'], [80, '夕方に見える細い月', 'ゆうがたに みえる ほそい つき', 'a crescent, seen in the evening'], [100, '上弦（右半分が光る月）のころ', 'みぎ はんぶんが ひかる つき', 'around first quarter'],
    [167, '満月へふくらむ月', 'まんげつへ ふくらむ つき', 'waxing toward full'], [193, '満月のころ', 'まんげつの ころ', 'around full moon'], [260, '満月をすぎた月', 'まんげつを すぎた つき', 'just past full'],
    [280, '下弦（左半分が光る月）のころ', 'ひだり はんぶんが ひかる つき', 'around last quarter'], [353, '明け方に見える細い月', 'あけがたに みえる ほそい つき', 'a crescent, seen before dawn'], [361, '新月のころ', 'しんげつの ころ', 'around new moon'],
  ];
  const south = place.lat < 0, flip = (x) => (south ? x.replace(/右半分|左半分|みぎ はんぶん|ひだり はんぶん/, (h) => ({ 右半分: '左半分', 左半分: '右半分', 'みぎ はんぶん': 'ひだり はんぶん', 'ひだり はんぶん': 'みぎ はんぶん' })[h]) : x); // 南半球では、光る側が左右逆に見える
  return { name: flip(say(names.find((n) => e < n[0]).slice(1))), pct: Math.round((1 - Math.cos(e * rad)) * 50), e };
}
function sunTimes(iso, lat, lon, alt = -0.833) { // 日の出・日の入り（ミリ秒）。alt は太陽の高さ（度）
  const noon = Date.parse(iso + 'T12:00:00Z') - (lon / 15) * 36e5, T = cent(noon), L = sunLon(noon) * rad, ob = (23.4393 - 0.013 * T) * rad;
  const dec = Math.asin(Math.sin(ob) * Math.sin(L)), ra = Math.atan2(Math.cos(ob) * Math.sin(L), Math.cos(L)) / rad;
  const eq = ((wrap(280.46646 + 36000.76983 * T) - 0.0057 - ra + 540) % 360) - 180; // 均時差（度）
  const h = Math.acos((Math.sin(alt * rad) - Math.sin(lat * rad) * Math.sin(dec)) / (Math.cos(lat * rad) * Math.cos(dec))) / rad;
  const mid = Date.parse(iso + 'T00:00:00Z') + ((180 - lon - eq) / 360) * DAY;
  return [mid - (h / 360) * DAY, mid + (h / 360) * DAY];
}

// ---- 何の日：祝日と二十四節気は計算、それ以外は確かめた一覧（data/today.json） ----
const HOL = {
  元日: ['がんじつ', "New Year's Day"], 成人の日: ['せいじんの ひ', 'Coming of Age Day'], 建国記念の日: ['けんこく きねんの ひ', 'National Foundation Day'], 天皇誕生日: ['てんのう たんじょうび', "The Emperor's Birthday"], 春分の日: ['しゅんぶんの ひ', 'Vernal Equinox Day'],
  昭和の日: ['しょうわの ひ', 'Showa Day'], 憲法記念日: ['けんぽう きねんび', 'Constitution Memorial Day'], みどりの日: ['みどりの ひ', 'Greenery Day'], こどもの日: ['こどもの ひ', "Children's Day"], 海の日: ['うみの ひ', 'Marine Day'], 山の日: ['やまの ひ', 'Mountain Day'],
  敬老の日: ['けいろうの ひ', 'Respect for the Aged Day'], 秋分の日: ['しゅうぶんの ひ', 'Autumnal Equinox Day'], スポーツの日: ['スポーツの ひ', 'Sports Day'], 文化の日: ['ぶんかの ひ', 'Culture Day'], 勤労感謝の日: ['きんろう かんしゃの ひ', 'Labor Thanksgiving Day'],
  振替休日: ['ふりかえ きゅうじつ', 'Substitute holiday'], 国民の休日: ['こくみんの きゅうじつ', "Citizens' holiday"],
};
const TERMS = [['春分', 'しゅんぶん', 'Vernal equinox'], ['立夏', 'りっか', 'Rikka: first day of summer in the old calendar'], ['夏至', 'げし（ひるが いちばん ながい ひ）', 'Summer solstice'], ['立秋', 'りっしゅう', 'Risshu: first day of autumn in the old calendar'], ['秋分', 'しゅうぶん', 'Autumnal equinox'], ['立冬', 'りっとう', 'Ritto: first day of winter in the old calendar'], ['冬至', 'とうじ（ひるが いちばん みじかい ひ）', 'Winter solstice'], ['立春', 'りっしゅん', 'Risshun: first day of spring in the old calendar']];
const nth = (y, mo, n) => { const w = new Date(Date.UTC(y, mo - 1, 1)).getUTCDay(); return 1 + ((8 - w) % 7) + (n - 1) * 7; }; // 第n月曜日
// その日の始めと終わりの太陽黄経から、45度ごとの節目がその日に入るかを調べる（0：春分 … 7：立春）
function termOf(iso) {
  const t = Date.parse(iso + 'T00:00:00+09:00'), a = Math.floor(sunLon(t) / 45), b = Math.floor(sunLon(t + DAY) / 45);
  return a === b ? -1 : b;
}
const holCache = new Map();
function holidays(y) {
  if (holCache.has(y)) return holCache.get(y);
  const h = new Map(), add = (mo, d, n) => h.set(`${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`, n);
  const eq = (mo, k) => { for (let d = 18; d < 26; d++) if (termOf(`${y}-${mo}-${d}`) === k) return d; return 21; };
  add(1, 1, '元日'); add(1, nth(y, 1, 2), '成人の日'); add(2, 11, '建国記念の日'); add(2, 23, '天皇誕生日'); add(3, eq('03', 0), '春分の日');
  add(4, 29, '昭和の日'); add(5, 3, '憲法記念日'); add(5, 4, 'みどりの日'); add(5, 5, 'こどもの日'); add(7, nth(y, 7, 3), '海の日'); add(8, 11, '山の日');
  add(9, nth(y, 9, 3), '敬老の日'); add(9, eq('09', 4), '秋分の日'); add(10, nth(y, 10, 2), 'スポーツの日'); add(11, 3, '文化の日'); add(11, 23, '勤労感謝の日');
  const sunday = (n) => new Date(n * DAY).getUTCDay() === 0;
  for (const k of [...h.keys()].sort()) if (sunday(dayNo(k))) { let j = dayNo(k) + 1; while (h.has(isoAt(j))) j++; h.set(isoAt(j), '振替休日'); }
  for (const k of [...h.keys()]) { const n = dayNo(k); if (h.has(isoAt(n + 2)) && !h.has(isoAt(n + 1)) && !sunday(n + 1)) h.set(isoAt(n + 1), '国民の休日'); }
  holCache.set(y, h);
  return h;
}
// 日本の外の国の祝日：各国政府の公表（出典はページの下）に合わせた決まり。主なものだけ。地域ごとの休日・振替の日は入れない。ドイツは州が祝日を決めるので、連邦の条約で決まる1日だけ
const md = (y, mo, d) => `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
const nthDay = (y, mo, n, w) => 1 + ((w - new Date(Date.UTC(y, mo - 1, 1)).getUTCDay() + 7) % 7) + (n - 1) * 7; // 第n○曜日（wは0が日曜）
const lastMon = (y, mo) => { const e = new Date(Date.UTC(y, mo, 0)); return e.getUTCDate() - ((e.getUTCDay() + 6) % 7); };
function easter(y) { // 復活祭（グレゴリオ暦）
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30, l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114;
  return dayNo(md(y, Math.floor(n / 31), (n % 31) + 1));
}
const NY = [(y) => md(y, 1, 1), '元日', 'がんじつ', "New Year's Day"], XMAS = [(y) => md(y, 12, 25), 'クリスマス', '', 'Christmas Day'], BOX = [(y) => md(y, 12, 26), 'ボクシング・デー', '', 'Boxing Day'];
const GF = [(y) => isoAt(easter(y) - 2), '聖金曜日', 'せい きんようび', 'Good Friday'], EM = [(y) => isoAt(easter(y) + 1), '復活祭の月曜日', 'ふっかつさいの げつようび', 'Easter Monday'];
const ABROAD = {
  USA: [NY, [(y) => md(y, 1, nthDay(y, 1, 3, 1)), 'キング牧師の誕生日', 'キング ぼくしの たんじょうび', 'Birthday of Martin Luther King, Jr.'], [(y) => md(y, 2, nthDay(y, 2, 3, 1)), 'ワシントン誕生日', 'ワシントン たんじょうび', "Washington's Birthday"], [(y) => md(y, 5, lastMon(y, 5)), 'メモリアル・デー', '', 'Memorial Day'], [(y) => md(y, 6, 19), 'ジューンティーンス（奴隷解放の記念日）', 'ジューンティーンス（どれい かいほうの きねんび）', 'Juneteenth National Independence Day'], [(y) => md(y, 7, 4), '独立記念日', 'どくりつ きねんび', 'Independence Day'], [(y) => md(y, 9, nthDay(y, 9, 1, 1)), '労働者の日', 'ろうどうしゃの ひ', 'Labor Day'], [(y) => md(y, 10, nthDay(y, 10, 2, 1)), 'コロンブス・デー', '', 'Columbus Day'], [(y) => md(y, 11, 11), '退役軍人の日', 'たいえき ぐんじんの ひ', 'Veterans Day'], [(y) => md(y, 11, nthDay(y, 11, 4, 4)), '感謝祭', 'かんしゃさい', 'Thanksgiving Day'], XMAS],
  GBR: [NY, GF, EM, [(y) => md(y, 5, nthDay(y, 5, 1, 1)), '5月初めの休日（イングランド・ウェールズ）', '5がつ はじめの きゅうじつ（イングランド・ウェールズ）', 'Early May bank holiday (England and Wales)'], [(y) => md(y, 5, lastMon(y, 5)), '春の休日（イングランド・ウェールズ）', 'はるの きゅうじつ（イングランド・ウェールズ）', 'Spring bank holiday (England and Wales)'], [(y) => md(y, 8, lastMon(y, 8)), '夏の休日（イングランド・ウェールズ）', 'なつの きゅうじつ（イングランド・ウェールズ）', 'Summer bank holiday (England and Wales)'], XMAS, BOX],
  CAN: [NY, GF, EM, [(y) => isoAt(dayNo(md(y, 5, 25)) - 1 - ((new Date(Date.UTC(y, 4, 24)).getUTCDay() + 6) % 7)), 'ビクトリア・デー', '', 'Victoria Day'], [(y) => md(y, 7, 1), 'カナダ・デー', '', 'Canada Day'], [(y) => md(y, 9, nthDay(y, 9, 1, 1)), '労働者の日', 'ろうどうしゃの ひ', 'Labour Day'], [(y) => md(y, 9, 30), '真実と和解の日', 'しんじつと わかいの ひ', 'National Day for Truth and Reconciliation'], [(y) => md(y, 10, nthDay(y, 10, 2, 1)), '感謝祭', 'かんしゃさい', 'Thanksgiving Day'], [(y) => md(y, 11, 11), 'リメンブランス・デー', '', 'Remembrance Day'], XMAS, BOX],
  AUS: [NY, [(y) => md(y, 1, 26), 'オーストラリア・デー', '', 'Australia Day'], GF, EM, [(y) => md(y, 4, 25), 'アンザック・デー', '', 'Anzac Day'], XMAS, BOX],
  FRA: [NY, EM, [(y) => md(y, 5, 1), '労働の日', 'ろうどうの ひ', 'Labour Day'], [(y) => md(y, 5, 8), '第二次世界大戦の戦勝記念日', 'だいにじ せかい たいせんの せんしょう きねんび', 'Victory Day 1945'], [(y) => isoAt(easter(y) + 39), 'キリスト昇天祭', 'キリスト しょうてんさい', 'Ascension Day'], [(y) => isoAt(easter(y) + 50), '聖霊降臨祭の月曜日', 'せいれい こうりんさいの げつようび', 'Whit Monday'], [(y) => md(y, 7, 14), '国民の祭典の日', 'こくみんの さいてんの ひ', 'National Day'], [(y) => md(y, 8, 15), '聖母被昇天祭', 'せいぼ ひしょうてんさい', 'Assumption Day'], [(y) => md(y, 11, 1), '諸聖人の日', 'しょせいじんの ひ', "All Saints' Day"], [(y) => md(y, 11, 11), '第一次世界大戦の休戦記念日', 'だいいちじ せかい たいせんの きゅうせん きねんび', 'Armistice Day 1918'], XMAS],
  DEU: [[(y) => md(y, 10, 3), 'ドイツ統一の日', 'ドイツ とういつの ひ', 'Day of German Unity']],
};
const KIND = { hol: ['祝日・休日', 'しゅくじつ・きゅうじつ', 'holiday'], un: ['国連・国際デー', 'こくれん・こくさい デー', 'UN / international'], jp: ['国の記念日', 'くにの きねんび', 'national'], cu: ['年中行事・できごと', 'ねんじゅう ぎょうじ・できごと', 'custom / event'], term: ['季節の節目', 'きせつの ふしめ', 'season'] };
let DAYS = [], daysState = 'loading'; // daysState：loading＝読み込み中、ok＝読めた、none＝一度も読めていない
function daysOf(iso) {
  if (abroad()) return (ABROAD[place.id] || []).filter((h) => h[0](+iso.slice(0, 4)) === iso).map((h) => [h.slice(1), 'hol']).concat(DAYS.filter((d) => d.kind === 'un' && d.date === iso.slice(5)).map((d) => [[d.ja, d.jaKana, d.en], d.kind]));
  const h = holidays(+iso.slice(0, 4)).get(iso), k = termOf(iso);
  const out = h ? [[[h, ...HOL[h]], 'hol']] : [];
  if (k >= 0 && k !== 0 && k !== 4) out.push([TERMS[k], 'term']); // 春分・秋分は祝日として出る
  return out.concat(DAYS.filter((d) => d.date === iso.slice(5)).map((d) => [[d.ja, d.jaKana, d.en], d.kind]));
}
// 時刻帯の名前の都市と、画面に書く都市が違う国は、書いた都市の位置で日の出を計算する
const SUN_AT = { 'Asia/Kolkata': { lat: 28.61, lon: 77.21 }, 'Asia/Shanghai': { lat: 39.9, lon: 116.4 } };
const sunCity = () => (SUN_AT[place.tz] ? say(WORLD.find((x) => x[2] === place.tz)[0]) : zoneCity());
let shownDay = '';
function drawDay(now, force) {
  const s = ymd(now, place.tz);
  if (s === shownDay && !force) return;
  if (shownDay && !force) setTimeout(() => extra.draw()); // 日付が変わったら、予報や旬の札も描き直す
  shownDay = s;
  const y = +s.slice(0, 4), n = dayNo(s), i = n - dayNo(y + '-01-01') + 1, left = dayNo(y + '-12-31') - n;
  const wd = new Date(s + 'T00:00:00Z');
  $('tdDate').classList.toggle('kana', kana);
  $('tdDate').replaceChildren(EN ? fmt('UTC', { month: 'long', day: 'numeric' }).format(wd) : kana ? `${wd.getUTCMonth() + 1}がつ ${kd(wd.getUTCDate())}` : fmt('UTC', { month: 'long', day: 'numeric' }).format(wd), el('small', '', kana ? WD[wd.getUTCDay()] + 'ようび' : fmt('UTC', { weekday: 'long' }).format(wd)));
  const m = moon(Date.parse(s + 'T21:00:00Z') - (place.lon / 15) * 36e5), t = daysOf(s), spot = SUN_AT[place.tz] || (abroad() ? place : { lat: 35.6581, lon: 139.7414 });
  const sun = sunTimes(s, spot.lat, spot.lon).map((x) => (Number.isFinite(x) ? fmt(place.tz, HM).format(new Date(x + 3e4)) : null));
  // どの国・どの言葉でも、1行目に小さな見出し、2行目に中身（長さで行の数がばらつかないように）
  // 記念日が1つも無いとき：「無い」「この国の祝日は載せていない」「読めていない」を言い分ける（読めないのに「ふつうの日」と断定しない）
  const noDay = daysState === 'loading' ? ['読み込んでいます…', 'よみこんで います…', 'Loading…']
    : daysState === 'none' ? ['記念日を読み込めませんでした', 'きねんびを よみこめませんでした', 'Could not load the list of days']
      : abroad() && !ABROAD[place.id] ? ['国際デーなし（この国の祝日は未掲載）', 'こくさいデー なし（しゅくじつは みけいさい）', 'No UN day (national holidays not listed)']
        : ['一覧にある祝日や記念日はなし', 'いちらんに ある きねんびは なし', 'No holiday or observance on our list'];
  const li = (a, b) => { const e = el('li'); e.append(el('span', '', a), el('b', '', b)); return e; };
  const names = t.map((x) => say(x[0])).join(EN ? '; ' : '、'), city = sunCity(), shown = abroad() ? (city === placeName() ? '' : city) : say(['東京', 'とうきょう', 'Tokyo']);
  $('tdFacts').replaceChildren(
    li(say(['今日は', 'きょうは', 'Today']), names || say(noDay)),
    li(say(abroad() ? [`${y}年`, `${y}ねん`, `${y}`] : [`${y}年（令和${y - 2018}年）`, `${y}ねん（れいわ ${y - 2018}ねん）`, `${y}`]), say([`${i}日目`, `${i}にちめ`, `Day ${i}`]) + (left ? say([`。あと${left}日`, `。あと ${left}にち`, `, ${left} day${left > 1 ? 's' : ''} left`]) : say(['。今年の最後の日', '。ことしの さいごの ひ', ', the last day of the year']))),
    li(say(['日の出と日の入り', 'ひので・ひのいり', 'Sunrise and sunset']) + say(shown ? [`（${shown}、およそ）`, `（${shown}、およそ）`, ` (${shown}, approx.)`] : ['（およそ）', '（およそ）', ' (approx.)']), sun[0] ? say([`${sun[0]}と${sun[1]}`, `${sun[0]} と ${sun[1]}`, `${sun[0]} and ${sun[1]}`]) : say(['今日はなし（白夜か極夜）', 'きょうは なし（びゃくやか きょくや）', 'None today (midnight sun or polar night)'])),
    li(say(['今夜の月', 'こんやの つき', 'Moon tonight']), say([`${m.name}（明るい部分 およそ${m.pct}%）`, `${m.name}（あかるさ およそ ${m.pct}%）`, `${m.name} (about ${m.pct}% lit)`])));
  const list = [];
  for (let k = 0; k <= 21; k++) for (const x of daysOf(isoAt(n + k))) list.push([isoAt(n + k), x, k]);
  $('tdDays').replaceChildren(...list.map(([q, [name, kind], k]) => {
    const e = el('li', k ? '' : 'now'), b = el('div', '', say(name));
    b.append(el('span', 'k', say(KIND[kind])));
    e.append(el('time', '', k ? dateText(q) : say(['今日', 'きょう', 'Today'])), b);
    return e;
  }));
}

// ---- 最初は5件だけ出し、「もっと見る」で20件まで開く。開いたかどうかは、描き直しても覚えておく ----
const FIRST = 5, MOST = 20, opened = new Set();
function more(id, rows, most = MOST) { // rows の数の上限は、呼ぶ側がもっと少なくしてよい（期限は10件）
  const box = $(id), list = rows.slice(0, most), extra = list.length - FIRST, host = box.closest('table') || box;
  let b = host.nextElementSibling?.classList.contains('td-more') ? host.nextElementSibling : null;
  const show = () => list.forEach((x, k) => { x.hidden = k >= FIRST && !opened.has(id); });
  box.replaceChildren(...list);
  show();
  if (!b) {
    b = el('button', 'td-more');
    b.type = 'button';
    b.setAttribute('aria-controls', id);
    host.after(b);
  }
  const label = () => { const o = opened.has(id); b.setAttribute('aria-expanded', String(o)); b.textContent = o ? say(['閉じる', 'とじる', 'Show less']) : say([`もっと見る（あと${extra}件）`, `もっと みる（あと ${extra}けん）`, `Show ${extra} more`]); };
  b.hidden = extra <= 0 || host.hidden;
  b.onclick = () => { const o = opened.has(id); if (o) opened.delete(id); else opened.add(id); show(); label(); if (o) host.scrollIntoView({ block: 'nearest' }); };
  label();
}
const linkBtn = (name, url) => { const li = el('li'), a = el('a', 'td-btn', name); a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer'; li.append(a); return li; };

// ---- 世界の都市：時刻はこの画面で計算、天気はサイトのデータ ----
const WORLD = [
  [['東京', 'とうきょう', 'Tokyo'], ['日本', 'にほん', 'Japan'], JST, 'RJTT'], [['ソウル', '', 'Seoul'], ['韓国', 'かんこく', 'South Korea'], 'Asia/Seoul', 'RKSS'], [['北京', 'ペキン', 'Beijing'], ['中国', 'ちゅうごく', 'China'], 'Asia/Shanghai', 'ZBAA'],
  [['シンガポール', '', 'Singapore'], ['東南アジア', 'とうなん アジア', 'Southeast Asia'], 'Asia/Singapore', 'WSSS'], [['ニューデリー', '', 'New Delhi'], ['インド', '', 'India'], 'Asia/Kolkata', 'VIDP'], [['ドバイ', '', 'Dubai'], ['アラブ首長国連邦', 'アラブ しゅちょうこく れんぽう', 'UAE'], 'Asia/Dubai', 'OMDB'],
  [['ナイロビ', '', 'Nairobi'], ['ケニア', '', 'Kenya'], 'Africa/Nairobi', 'HKJK'], [['カイロ', '', 'Cairo'], ['エジプト', '', 'Egypt'], 'Africa/Cairo', 'HECA'], [['ベルリン', '', 'Berlin'], ['ドイツ', '', 'Germany'], 'Europe/Berlin', 'EDDB'],
  [['パリ', '', 'Paris'], ['フランス', '', 'France'], 'Europe/Paris', 'LFPG'], [['ロンドン', '', 'London'], ['イギリス', '', 'United Kingdom'], 'Europe/London', 'EGLL'], [['サンパウロ', '', 'São Paulo'], ['ブラジル', '', 'Brazil'], 'America/Sao_Paulo', 'SBGR'],
  [['ニューヨーク', '', 'New York'], ['アメリカ東部', 'アメリカ とうぶ', 'US East'], 'America/New_York', 'KJFK'], [['ボストン', '', 'Boston'], ['マサチューセッツ州', 'マサチューセッツしゅう', 'Massachusetts'], 'America/New_York', 'KBOS'], [['ロサンゼルス', '', 'Los Angeles'], ['アメリカ西部', 'アメリカ せいぶ', 'US West'], 'America/Los_Angeles', 'KLAX'], [['サンフランシスコ', '', 'San Francisco'], ['カリフォルニア州', 'カリフォルニアしゅう', 'California'], 'America/Los_Angeles', 'KSFO'], [['ホノルル', '', 'Honolulu'], ['ハワイ', '', 'Hawaii'], 'Pacific/Honolulu', 'PHNL'],
  [['オークランド', '', 'Auckland'], ['ニュージーランド', '', 'New Zealand'], 'Pacific/Auckland', 'NZAA'], [['シドニー', '', 'Sydney'], ['オーストラリア', '', 'Australia'], 'Australia/Sydney', 'YSSY'],
  [['バンコク', '', 'Bangkok'], ['タイ', '', 'Thailand'], 'Asia/Bangkok', 'VTBS'], [['ヨハネスブルク', '', 'Johannesburg'], ['南アフリカ', 'みなみ アフリカ', 'South Africa'], 'Africa/Johannesburg', 'FAOR'], [['メキシコシティ', '', 'Mexico City'], ['メキシコ', '', 'Mexico'], 'America/Mexico_City', 'MMMX'],
];
const JAPAN = [[['札幌（新千歳）', 'さっぽろ（しんちとせ）', 'Sapporo'], 'RJCC'], [['仙台', 'せんだい', 'Sendai'], 'RJSS'], [['東京（羽田）', 'とうきょう（はねだ）', 'Tokyo'], 'RJTT'], [['名古屋（中部）', 'なごや（ちゅうぶ）', 'Nagoya'], 'RJGG'], [['大阪（伊丹）', 'おおさか（いたみ）', 'Osaka'], 'RJOO'], [['広島', 'ひろしま', 'Hiroshima'], 'RJOA'], [['福岡', 'ふくおか', 'Fukuoka'], 'RJFF'], [['那覇', 'なは', 'Naha'], 'ROAH']];
// 日本の外の国の観測（空港の名前ではなく、近くの都市の名前で出す）
const CITY = Object.fromEntries(`USA ニューヨーク/New York KJFK ボストン/Boston KBOS ロサンゼルス/Los Angeles KLAX サンフランシスコ/San Francisco KSFO シカゴ/Chicago KORD マイアミ/Miami KMIA デンバー/Denver KDEN シアトル/Seattle KSEA アンカレジ/Anchorage PANC ホノルル/Honolulu PHNL
CAN トロント/Toronto CYYZ モントリオール/Montreal CYUL バンクーバー/Vancouver CYVR|MEX メキシコシティ/Mexico City MMMX|BRA サンパウロ/São Paulo SBGR ブラジリア/Brasília SBBR|ARG ブエノスアイレス/Buenos Aires SAEZ|CHL サンティアゴ/Santiago SCEL|COL ボゴタ/Bogotá SKBO|PER リマ/Lima SPJC
GBR ロンドン/London EGLL エディンバラ/Edinburgh EGPH|IRL ダブリン/Dublin EIDW|FRA パリ/Paris LFPG マルセイユ/Marseille LFML|DEU ベルリン/Berlin EDDB ミュンヘン/Munich EDDM|ESP マドリード/Madrid LEMD|PRT リスボン/Lisbon LPPT|ITA ローマ/Rome LIRF|NLD アムステルダム/Amsterdam EHAM|BEL ブリュッセル/Brussels EBBR|CHE チューリッヒ/Zurich LSZH|AUT ウィーン/Vienna LOWW
DNK コペンハーゲン/Copenhagen EKCH|NOR オスロ/Oslo ENGM|SWE ストックホルム/Stockholm ESSA|FIN ヘルシンキ/Helsinki EFHK|POL ワルシャワ/Warsaw EPWA|CZE プラハ/Prague LKPR|HUN ブダペスト/Budapest LHBP|ROU ブカレスト/Bucharest LROP|GRC アテネ/Athens LGAV|TUR イスタンブール/Istanbul LTFM|RUS モスクワ/Moscow UUEE
SAU リヤド/Riyadh OERK|ISR テルアビブ/Tel Aviv LLBG|JOR アンマン/Amman OJAI|QAT ドーハ/Doha OTHH|ARE ドバイ/Dubai OMDB|EGY カイロ/Cairo HECA|MAR カサブランカ/Casablanca GMMN|KEN ナイロビ/Nairobi HKJK|ETH アディスアベバ/Addis Ababa HAAB|NGA ラゴス/Lagos DNMM|GHA アクラ/Accra DGAA|ZAF ヨハネスブルク/Johannesburg FAOR
IND ニューデリー/New Delhi VIDP ムンバイ/Mumbai VABB|PAK カラチ/Karachi OPKC|BGD ダッカ/Dhaka VGHS|LKA コロンボ/Colombo VCBI|NPL カトマンズ/Kathmandu VNKT|THA バンコク/Bangkok VTBS|VNM ハノイ/Hanoi VVNB ホーチミン/Ho Chi Minh City VVTS|MYS クアラルンプール/Kuala Lumpur WMKK|SGP シンガポール/Singapore WSSS|IDN ジャカルタ/Jakarta WIII|PHL マニラ/Manila RPLL
TWN 台北/Taipei RCTP|HKG 香港/Hong Kong VHHH|CHN ペキン/Beijing ZBAA シャンハイ/Shanghai ZSPD|KOR ソウル/Seoul RKSS プサン/Busan RKPK|MNG ウランバートル/Ulaanbaatar ZMCK|AUS シドニー/Sydney YSSY メルボルン/Melbourne YMML ブリスベン/Brisbane YBBN パース/Perth YPPH|NZL オークランド/Auckland NZAA ウェリントン/Wellington NZWN クライストチャーチ/Christchurch NZCH`
  .split(/[\n|]/).map((l) => [l.slice(0, 3), [...l.slice(4).matchAll(/([^/]+)\/(.+?) ([A-Z]{4})(?: |$)/g)].map((m) => [[m[1], { 台北: 'たいぺい', 香港: 'ホンコン' }[m[1]] || '', m[2]], m[3]])]));
// 警報の公式ページ（公式と確かめた国だけ。そのほかの国は、世界気象機関の案内だけを出す）
const MET = { USA: [['米国 国立気象局の警報（英語）', 'アメリカ こくりつ きしょうきょく（えいご）', 'US National Weather Service alerts'], 'https://www.weather.gov/alerts'], GBR: [['英国気象庁の警報（英語）', 'イギリス きしょうちょう（えいご）', 'UK Met Office warnings'], 'https://weather.metoffice.gov.uk/warnings-and-advice/uk-warnings'], CAN: [['カナダ政府の警報（英語）', 'カナダ せいふ（えいご）', 'Canada weather alerts'], 'https://www.weather.gc.ca/warnings/index_e.html'], AUS: [['オーストラリア気象局の警報（英語）', 'オーストラリア きしょうきょく（えいご）', 'Bureau of Meteorology warnings'], 'https://www.bom.gov.au/australia/warnings/'], FRA: [['フランス気象局の警報（フランス語）', 'フランス きしょうきょく（フランスご）', 'Météo-France Vigilance (French)'], 'https://vigilance.meteofrance.fr/fr'] };
const WMO = [['世界気象機関：世界の警報（英語）', 'せかい きしょう きかん：せかいの けいほう（えいご）', 'WMO: official warnings worldwide'], 'https://severeweather.wmo.int/'];
const WX = {
  thunder: ['雷', 'かみなり', 'thunder'], snow: ['雪', 'ゆき', 'snow'], heavyRain: ['強い雨', 'つよい あめ', 'heavy rain'], rain: ['雨', 'あめ', 'rain'], lightRain: ['弱い雨', 'よわい あめ', 'light rain'], fog: ['霧', 'きり', 'fog'], haze: ['もや', 'もや', 'haze'],
  cloudy: ['くもり', 'くもり', 'cloudy'], mostlyCloudy: ['雲が多い', 'くもが おおい', 'mostly cloudy'], partlyCloudy: ['晴れ、雲あり', 'はれ、くも あり', 'partly cloudy'], clear: ['晴れ', 'はれ', 'clear'],
};
let wx = null, wxState = 'loading';
function cells(id, tz) {
  const seen = wx?.stations?.[id], age = seen ? Date.now() - seen.at : Infinity;
  const o = age < 6 * 36e5 && age > -36e5 ? seen : null; // 6時間より前の観測は出さない（開いたままのときも）
  const w = el('td', 'w', o ? say(WX[o.wx]) : '—');
  if (o && tz) w.append(el('small', '', (ymd(new Date(o.at), tz) === ymd(new Date(), tz) ? '' : fmt(tz, { month: 'numeric', day: 'numeric' }).format(new Date(o.at)) + ' ') + fmt(tz, HM).format(new Date(o.at)))); // 前の日の観測には、日付も付ける
  // 観測した時刻（その土地の時間）
  return [w, el('td', 'n c', o ? `${o.temp}℃` : '—'), el('td', 'n p', o ? `${o.hpa} hPa` : '—')];
}
function offMin(tz, now) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }).formatToParts(now).map((x) => [x.type, +x.value]));
  return Math.round((Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - Math.floor(now / 6e4) * 6e4) / 6e4);
}
function diffText(d, tz) {
  if (!d) return tz === place.tz ? say(['基準', 'きじゅん', '—']) : say(['同じ', 'おなじ', 'same']);
  const a = Math.abs(d), h = Math.floor(a / 60), m = a % 60, s = d > 0 ? '＋' : '−';
  return EN ? `${d > 0 ? '+' : '−'}${h}${m ? ':' + String(m).padStart(2, '0') : ''} h` : s + h + (kana ? 'じかん' : '時間') + (m ? m + (kana ? 'ふん' : '分') : '');
}
function rowHead(name, sub) { const th = el('th'); th.scope = 'row'; th.append(el('b', '', say(name))); if (sub) th.append(el('span', '', say(sub))); return th; }
function drawWorld(now) {
  const base = offMin(place.tz, now), today = ymd(now, place.tz);
  const near = WORLD.filter((w) => PLACES.get(place.id).some((z) => z.tz === w[2])); // 見ている国の都市を先に
  more('tdWorld', [...new Set([...near, WORLD[0], ...WORLD])].map(([c, n, tz, id]) => {
    const tr = el('tr'), iso = ymd(now, tz), w = new Date(iso + 'T00:00:00Z').getUTCDay();
    const date = kana ? `${+iso.slice(5, 7)}/${+iso.slice(8)}（${WD[w]}）` : fmt(tz, EN ? { month: 'short', day: 'numeric', weekday: 'short' } : { month: 'numeric', day: 'numeric', weekday: 'short' }).format(now);
    const day = el('td', 'd' + (iso === today ? '' : ' other'), date);
    if (iso !== today) day.append(el('small', '', say(iso < today ? ['前の日', 'まえの ひ', 'Previous day'] : ['次の日', 'つぎの ひ', 'Next day']))); // 日付の違いを、色だけにしない
    tr.append(rowHead(c, n), day, el('td', 't', fmt(tz, HM).format(now)), el('td', 'x', diffText(offMin(tz, now) - base, tz)), ...cells(id, tz));
    return tr;
  }), WORLD.length);
}
// 国の中に時刻帯がいくつもあるときは、世界の都市の表にある時刻帯が分かる所だけ、その土地の時間で出す。分からない所は時刻を出さない
const obsTz = (id) => WORLD.find((x) => x[3] === id)?.[2] || (PLACES.get(place.id).length === 1 ? place.tz : null);
function drawJapan() {
  const rows = abroad() ? (CITY[place.id] || []).filter(([, id]) => wxState !== 'ok' || wx.stations[id]) : JAPAN;
  $('tdJapan').closest('table').hidden = wxState === 'none' || !rows.length; // 天気が無いときは、「—」だけの表を出さない
  $('tdNoWx').hidden = !abroad() || rows.length > 0;
  more('tdJapan', rows.map(([c, id]) => { const tr = el('tr'); tr.append(rowHead(c), ...cells(id, obsTz(id))); return tr; }));
  if (abroad()) {
    const li = el('li'), h = el('a', 'td-btn', say(['緊急の番号と相談先', 'きんきゅうの ばんごうと そうだんさき', 'Emergency numbers and help'])); h.href = `country-help${EN ? '.en' : ''}.html#c-${place.id}`; li.append(h);
    $('tdMet').replaceChildren(...[MET[place.id], WMO].filter(Boolean).map(([n, u]) => linkBtn(say(n), u)), li);
  }
  let text = '';
  if (wxState === 'ok') {
    const at = new Date(wx.observedTo), when = dateText(ymd(at, place.tz)) + ' ' + fmt(place.tz, HM).format(at), zone = say(abroad() ? [`${placeName()}の時間`, `${placeName()}の じかん`, `${placeName()} time`] : ['日本時間', 'にほん じかん', 'Japan time']);
    text = say([`天気は、${when}ごろ（${zone}）までの空港の観測です。`, `てんきは、${when}ごろ（${zone}）までの くうこうの かんそく です。`, `Weather: airport observations up to about ${when} (${zone}). `]);
    if (Date.now() - at > 4 * 36e5) text += say(['時間がたっているので、今の天気は公式のページで確かめてください。', 'じかんが たって いるので、いまの てんきは こうしきの ページで たしかめて ください。', 'This is some time ago, so please check official pages for current weather. ']);
  } else if (wxState === 'none') text = say(['いまは天気のデータがありません。下の公式のページで確かめてください。', 'いまは てんきの データが ありません。したの こうしきの ページで たしかめて ください。', 'Weather data is not available right now. Please check the official pages below. ']);
  for (const e of D.querySelectorAll('[data-obs]')) e.textContent = text;
}

// ---- できごと・ニュース：サイトが集めた情報の見出し・日付・出どころ・原典だけを出す ----
const KEEP = 14, KEEP_LIGHT = 14, KEEP_NEWS = 31; // 何日前までの公表を出すか
const CAUTION = { quake: ['地震', 'じしん', 'Earthquake'], disaster: ['防災', 'ぼうさい', 'Disaster'], outbreak: ['感染症', 'かんせんしょう', 'Outbreak'], security: ['セキュリティ', 'セキュリティ', 'Security'], crime: ['防犯', 'ぼうはん', 'Crime prevention'] };
const LIGHT = { prevent: ['予防と医療の備え', 'よぼうと いりょうの そなえ', 'Prevention'], programs: ['新しい支援の制度', 'あたらしい しえんの せいど', 'New support'], research: ['研究と対策', 'けんきゅうと たいさく', 'Research'], care: ['こころと福祉', 'こころと ふくし', 'Mind and welfare'], volunteer: ['助け合い', 'たすけあい', 'Volunteering'], observances: ['国際デー', 'こくさい デー', 'Observances'] };
const NAMES = { ...CAUTION, ...LIGHT };
let failed = new Set(); // いちばん新しい読み込みで、読めなかった分野（前の情報が残っていても数える）
let got = null, base = 0, countries = new Map(), open = [], official = null;
const safe = (u) => { try { const x = new URL(u); return x.protocol === 'https:' && !x.username && !x.password ? x.href : null; } catch { return null; } };
async function json(path) {
  const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 20000);
  try { const r = await fetch(path, { cache: 'no-cache', signal: ctl.signal }); if (!r.ok) throw new Error(path); return await r.json(); } finally { clearTimeout(timer); }
}
const PLACE_KANA = { アメリカ合衆国: 'アメリカ', 諸島: ' しょとう', 民主共和国: ' みんしゅ きょうわこく', 共和国: ' きょうわこく', 首長国連邦: ' しゅちょうこく れんぽう', 連邦: ' れんぽう', 領インド洋地域: 'りょう インドよう ちいき', '領南方・南極地域': 'りょう なんぽう・なんきょく ちいき', 領: 'りょう ', 島: 'とう', 韓国: 'かんこく', 北朝鮮: 'きたちょうせん', 台湾: 'たいわん', 香港: 'ホンコン', 西サハラ: 'にし サハラ', 赤道ギニア: 'せきどう ギニア', 中央アフリカ: 'ちゅうおう アフリカ', 東ティモール: 'ひがし ティモール', 南アフリカ: 'みなみ アフリカ', 南スーダン: 'みなみ スーダン', 南極大陸: 'なんきょく たいりく', 北マケドニア: 'きた マケドニア', 北マリアナ: 'きた マリアナ', 国: 'こく' };
const PLACE_KANJI = new RegExp(Object.keys(PLACE_KANA).sort((a, b) => b.length - a.length).join('|'), 'g');
const placeKana = (s) => s.replace('日本', 'にほん').replace('中国', 'ちゅうごく').replace(PLACE_KANJI, (x) => PLACE_KANA[x]);
// 見出し：地震は「どこで、どのくらい」が先に分かる形にする。英語だけの見出しには「（英語）」を付ける
function headline(k, i) {
  const usgs = /^地震（マグニチュード([\d.]+)）｜USGSの表記：(.+)$/.exec(i.title.ja || '');
  if (usgs && !EN) {
    const c = countries.get(i.countries?.[0]), where = c ? (kana ? placeKana(c.ja) : c.ja) : say(['海域など', 'うみ など', '']);
    return { text: say([`${where}で地震（マグニチュード${usgs[1]}）`, `${where}で じしん（マグニチュード ${usgs[1]}）`, '']), extra: say([`場所の表記：${usgs[2]}`, `ばしょ：${usgs[2]}`, '']) };
  }
  if (EN) return i.title.en ? { text: i.title.en } : { text: i.title.ja, lang: 'ja', extra: 'in Japanese' };
  return i.title.ja ? { text: i.title.ja } : { text: i.title.en, lang: 'en', extra: say(['英語の見出し', 'えいごの みだし', '']) };
}
function sourceName(s) { const p = s.split(' / '); return s.startsWith('U.S. Geological Survey') && !EN ? say(['米国地質調査所（USGS）', 'アメリカ ちしつ ちょうさじょ（USGS）', '']) : EN ? p[p.length - 1] : p[0]; }
function item({ k, i, day }) {
  const li = el('li'), h = k === 'open' ? { text: i.title.en, lang: 'en', extra: say(['英語', 'えいご', '']) } : headline(k, i), a = el('a', '', h.text);
  a.href = safe(i.source.url); a.target = '_blank'; a.rel = 'noopener noreferrer';
  if (h.lang) a.lang = h.lang;
  li.append(a, el('p', '', [k === 'open' ? say(['研究・データのサイト', 'けんきゅうと データの サイト', 'Research and data site']) : say(NAMES[k]), dateText(day), sourceName(i.source.name), h.extra].filter(Boolean).join(EN ? ' · ' : '・')));
  return li;
}
function drawEvents() {
  if (!got) return;
  evUntil = nextUntil(got.flatMap(([, d]) => d?.items || []));
  const today = dayNo(ymd(new Date(base))), seen = new Set(), here = (x) => x.i.countries?.length === 1 && x.i.countries[0] === place.id;
  // 日付の新しい順。日本の外では、同じ日ならその国のものを先にする
  const byDay = (a, b) => (a.day < b.day ? 1 : a.day > b.day ? -1 : abroad() ? here(b) - here(a) : 0);
  const all = got.flatMap(([k, d]) => (d?.items || []).map((i) => ({ k, i }))).concat(open.map((o) => ({ k: 'open', i: { id: o.id, title: { en: o.title }, countries: [], publishedAt: o.publishedAt, source: { name: o.source, url: o.url } } })))
    .filter(({ i }) => !i.superseded && !isOver(i) && (i.title?.ja || i.title?.en) && safe(i.source?.url)).map((x) => ({ ...x, day: x.i.publishedAt.length > 10 ? ymd(new Date(x.i.publishedAt)) : x.i.publishedAt })).filter((x) => today - dayNo(x.day) >= -1).sort(byDay);
  // 最初に見える5件は、同じ分野ばかりにならないよう per 件までにする。残りは新しい順
  const pick = (test, keep, per) => {
    const n = {}, top = [], fit = all.filter((x) => !seen.has(x.i.id) && test(x) && today - dayNo(x.day) <= keep);
    const jpOnly = (x) => x.i.countries?.length === 1 && x.i.countries[0] === 'JPN'; // 日本の外では、日本だけの発表を後ろにする
    const pool = abroad() ? [...fit.filter((x) => !jpOnly(x)), ...fit.filter(jpOnly)] : fit;
    if (abroad()) for (const x of pool) if (here(x) && top.length < 3) { top.push(x); n[x.k] = (n[x.k] || 0) + 1; } // その国のものを3件まで先頭に
    for (const x of pool) if (top.length < FIRST && !top.includes(x) && (n[x.k] || 0) < per) { top.push(x); n[x.k] = (n[x.k] || 0) + 1; }
    const out = [...top, ...pool.filter((x) => !top.includes(x))].slice(0, MOST);
    for (const x of out) seen.add(x.i.id);
    return out;
  };
  const put = (id, rows, names) => {
    const failed = !got.some(([k, d]) => names[k] && d);
    more(id, rows.length ? rows.map(item) : [el('li', '', failed ? say(['情報を読み込めませんでした。公式リンクから確かめてください。', 'じょうほうを よみこめませんでした。こうしき リンクから たしかめて ください。', 'Could not load. Please use the official links.']) : say(['いま、ここに出す新しい発表はありません。', 'いま、ここに だす あたらしい はっぴょうは ありません。', 'Nothing new to show here right now.']))]);
  };
  const news = (x) => x.k !== 'quake', main = (x) => news(x) && x.k !== 'open'; // 小さな地震の続きでニュースが埋まらないように
  // ニュースの欄が空にならないよう、「支えになること」と「ニュース」は公表日で分ける：ニュースは、できごとの最初の5件に出ないものから選ぶ
  const caution = pick((x) => CAUTION[x.k] && (today - dayNo(x.day) <= 7 || x.k !== 'quake'), KEEP, 3), light = pick((x) => LIGHT[x.k], KEEP_LIGHT, 2);
  put('tdCaution', caution, CAUTION);
  put('tdLight', light, LIGHT);
  for (const x of [...caution.slice(FIRST), ...light.slice(FIRST)]) if (news(x)) seen.delete(x.i.id);
  put('tdJp', pick((x) => main(x) && here(x), KEEP_NEWS, 2), NAMES);
  put('tdWd', pick((x) => news(x) && !here(x), KEEP_NEWS, 2), { ...NAMES, open: 1 });
  // 読めた分野と読めなかった分野が混じるときは、「足りないかもしれない」とはっきり書く（全部だめなときは、上の一覧の中で伝える）
  const lost = failed.size + (openLost ? 1 : 0), part = $('tdPartial');
  part.hidden = !lost || !got.some(([, d]) => d);
  part.textContent = part.hidden ? '' : say(['一部の情報を読み込めませんでした。前に読み込んだ情報のままの所や、下の一覧に出ていない発表があるかもしれません。大事なことは、公式のページでも確かめてください。', 'いちぶの じょうほうを よみこめませんでした。まえに よみこんだ じょうほうの ままの ところや、したの いちらんに でて いない はっぴょうが あるかも しれません。だいじな ことは、こうしきの ページでも たしかめて ください。', 'Some information could not be loaded, so parts of this page may show earlier data or miss some announcements. For anything important, please also check the official pages.']);
  // 取得が1日以上止まっている分野は、いつの内容かを書く（「○時の時点」は、いちばん新しい分野の時刻のため）
  const old = got.filter(([, d]) => base - Date.parse(d?.retrievedAt || '') > 26 * 36e5);
  if (old.length) {
    const names = (i) => old.map(([k, d]) => `${NAMES[k][i]}（${dateText(ymd(new Date(d.retrievedAt), place.tz))}）`).join(i === 2 ? ', ' : '、');
    part.hidden = false;
    part.textContent += say([`次の分野は、新しい情報を取得できていません。（）の日に取れた内容です：${names(0)}。`, `つぎの ぶんやは、あたらしい じょうほうを しゅとく できて いません。（）の ひに とれた ないよう です：${names(1)}。`, ` New information could not be retrieved for these topics; the date shows when it was last retrieved: ${names(2)}.`]);
  }
  const at = new Date(base), when = dateText(ymd(at, place.tz)) + ' ' + fmt(place.tz, HM).format(at);
  $('tdAsOf').textContent = !got.some(([, d]) => d) ? '' : say([`（${when}の時点）`, `（${when} の とき）`, ` (as of ${when})`]);
}

// ---- 今日の動物と英単語 ----
let animal = null, word = null;
function drawRest() {
  $('tdAnimal').parentElement.hidden = !animal; $('tdWord').parentElement.hidden = !word;
  if (animal) $('tdAnimal').replaceChildren(el('b', '', EN ? animal.title.en : animal.title.ja), EN ? animal.summary.en : animal.summary.ja);
  if (word) { const b = el('b', '', word.en); b.lang = 'en'; const s = el('span', '', word.ja); s.lang = 'ja'; $('tdWord').replaceChildren(b, s); }
}

// ---- 国の名前と、国で変わる文 ----
const placeName = () => { if (!abroad()) return say(['日本', 'にほん', 'Japan']); const c = countries.get(place.id); return c ? (EN ? c.enName : kana ? placeKana(c.ja) : c.ja) : say(['選んだ国', 'えらんだ くに', 'the selected country']); };
// 時刻帯の代表の都市。日本語の名前が分かるものだけ日本語、ほかは国の名前
const zoneCity = () => { if (EN) return place.tz.split('/').pop().replaceAll('_', ' '); const w = WORLD.find((x) => x[2] === place.tz); return w ? say(w[0]) : placeName(); };
const AB = {
  clock: (n) => say(zoneCity() === n ? [`${n}の時間`, `${n}の じかん`, `Local time (${n})`] : [`${n}の時間（${zoneCity()}）`, `${n}の じかん（${zoneCity()}）`, `Local time (${zoneCity()})`]),
  tab: (n) => n, name: (n) => n,
  safe: () => say(['緊急のときの情報源ではありません。避難などの判断は、お住まいの国の気象機関や自治体の発表で確かめてください。', 'きんきゅうの ときの じょうほうげんでは ありません。ひなん などの はんだんは、すんで いる くにの きしょう きかんや じちたいの はっぴょうで たしかめて ください。', 'This is not a source for emergencies. For evacuation and other decisions, check your national weather service and local authorities.']),
  newsH: (n) => say([`${n}と世界のニュース`, `${n}と せかいの ニュース`, `News: ${n} and the world`]),
  worldLead: (n) => say([`日付の色が違う都市は、${n}と日付が違います。`, `ひづけの いろが ちがう まちは、${n}と ひづけが ちがいます。`, 'A colored date means it differs from your local date. ']),
  wxH: (n) => say([`${n}の天気と気圧`, `${n}の てんきと きあつ`, `Weather: ${n}`]),
  daysH: () => say(['祝日と国際デー', 'しゅくじつと こくさい デー', 'Holidays and international days']),
  daysLead: (n) => say(place.id === 'DEU' ? ['ドイツは、多くの祝日を州が決めています。ここに載せるのは、連邦で決まる「ドイツ統一の日」と、国連の国際デーです。今日から3週間分。', 'ドイツは、おおくの しゅくじつを しゅうが きめて います。ここに のせるのは、くにで きまる「ドイツ とういつの ひ」と、こくれんの こくさい デー です。きょうから 3しゅうかん ぶん。', 'In Germany most holidays are set by each state. This list has only the federal Day of German Unity and UN international days, for the next three weeks.'] : ABROAD[place.id] ? [`${n}の主な祝日と、国連の国際デーです。今日から3週間分。地域ごとの休日や振替休日は、その国の公式の情報で確かめてください。`, `${n}の おもな しゅくじつと、こくれんの こくさい デー です。きょうから 3しゅうかん ぶん。ちいきごとの やすみや ふりかえ きゅうじつは、その くにの こうしきの じょうほうで たしかめて ください。`, `Main holidays in ${n} and UN international days for the next three weeks. Please check official sources there for regional and substitute holidays.`] : [`国連の国際デーです。今日から3週間分。${n}の祝日は、まだ載せていません。`, `こくれんの こくさい デー です。きょうから 3しゅうかん ぶん。${n}の しゅくじつは、まだ のせて いません。`, `UN international days for the next three weeks. Holidays in ${n} are not listed yet.`]),
};
function drawPlace() {
  const a = abroad(), n = placeName();
  for (const e of D.querySelectorAll('[data-jp]')) e.hidden = a;
  for (const e of D.querySelectorAll('[data-ab]')) { e.hidden = !a; if (a && AB[e.dataset.ab]) e.textContent = AB[e.dataset.ab](n); }
  const sel = $('tdPlace');
  if (countries.size && sel.dataset.k !== String(kana)) { // 国の一覧は、名前のデータを読み終えてから作る
    sel.dataset.k = String(kana);
    const cmp = new Intl.Collator(EN ? 'en' : 'ja'), list = [...PLACES.keys()].filter((id) => countries.has(id)).map((id) => { const c = countries.get(id); return [id, EN ? c.enName : kana ? placeKana(c.ja) : c.ja]; }).sort((x, y) => (y[0] === 'JPN') - (x[0] === 'JPN') || cmp.compare(x[1], y[1]));
    sel.replaceChildren(...list.map(([id, t]) => { const o = el('option', '', t); o.value = id; return o; }));
  }
  sel.value = place.id;
  // その国の公式サイト（サイトのリンク集から。日本の外のときだけ読む）
  const box = $('tdOff'), links = a && official ? official[place.id] || [] : [];
  box.hidden = !links.length;
  box.replaceChildren(...links.filter((l) => safe(l.url)).map((l) => linkBtn(EN ? l.name.en : kana ? l.name.jaKana || l.name.ja : l.name.ja, l.url)));
  if (a && !official) { official = {}; json('data/today-places.json').then((d) => { official = d; drawPlace(); }, () => { official = null; }); }
}
$('tdPlace').addEventListener('change', (e) => { const z = PLACES.get(e.target.value); if (!z) return; place = devicePlace?.id === e.target.value ? devicePlace : z[0]; drawAll(); });

// ---- 予報・地震・イベント・旅の目安など（today-extra.js）に渡すもの ----
const nextHoliday = (iso) => { // 今日から1年のうちで、いちばん近い祝日（日本と、祝日を計算できる国だけ）
  const n = dayNo(iso);
  for (let k = 0; k <= 366; k++) { const d = isoAt(n + k), y = +d.slice(0, 4), h = abroad() ? (ABROAD[place.id] || []).find((x) => x[0](y) === d)?.slice(1) : holidays(y).get(d); if (h) return { k, name: say(abroad() ? h : [h, ...HOL[h]]) }; }
  return null;
};
const offToday = (iso) => { const y = +iso.slice(0, 4), nm = (id, ja) => { const c = countries.get(id); return c ? (EN ? c.enName : kana ? placeKana(c.ja) : c.ja) : ja; }; return [...(holidays(y).has(iso) ? [nm('JPN', '日本')] : []), ...Object.keys(ABROAD).filter((id) => ABROAD[id].some((h) => h[0](y) === iso)).map((id) => nm(id, '')).filter(Boolean)]; };
const flu = () => { // 載せてある、いちばん新しい週のインフルエンザの公表
  const d = got?.find(([k]) => k === 'prevent')?.[1]?.items?.filter((i) => /-influenza-week\d+$/.test(i.id) && safe(i.source?.url)).sort((x, y) => (x.publishedAt < y.publishedAt ? 1 : -1))[0];
  return d && Date.now() - Date.parse(d.publishedAt) < 21 * DAY ? { url: safe(d.source.url), text: EN ? d.title.en : d.title.ja } : null;
};
const life = setupLife({ more, todayOf: () => ymd(new Date()), say, el, dateText, sunLon, sunTimes, hol: (s) => holidays(+s.slice(0, 4)).has(s), clock: (ms) => fmt(JST, HM).format(new Date(ms + 3e4)) });
const moonAt = (s) => moon(Date.parse(s + 'T21:00:00+09:00'));
const extra = setupExtra({ after: ({ tomorrow, spot, name }) => { // 日本のときだけ：明日のしたく・くらし・空と海・こよみ
  if (abroad()) return;
  const s = ymd(new Date());
  life.drawPrep(tomorrow, spot); life.drawLife(s); life.drawSky(s, spot, name, moonAt(s)); life.drawCal(s);
}, sunLon, say, el, ymd, dayNo, isoAt, dateText, EN, more, abroad, id: () => place.id, tz: () => place.tz, hm: (d) => fmt(JST, HM).format(d), moon: () => moon(Date.parse(ymd(new Date(), place.tz) + 'T21:00:00Z') - (place.lon / 15) * 36e5), nextHoliday, offToday, flu });
function drawAll() { const now = new Date(); drawPlace(); drawDay(now, true); drawWorld(now); drawJapan(); drawEvents(); drawRest(); extra.draw(); }
let evUntil = Infinity; // 出している中で、いちばん近い期限（過ぎたら描き直す）
let minute = '', loadedAt = Date.now(), openLost = false;
function tick() {
  const now = new Date(), m = String(Math.floor(now / 6e4));
  $('tdClock').textContent = fmt(place.tz, { ...HM, second: '2-digit' }).format(now);
  if (m !== minute) { minute = m; drawDay(now); drawWorld(now); drawJapan(); if (now >= evUntil) drawEvents(); }
  if (now - loadedAt > 36e5) load(); // 開いたままのときは、1時間に1回だけ、サイトのデータを読み直す
}
if (!EN) setupKanaSwitch((on) => { kana = on; drawAll(); });
drawPlace(); drawJapan(); tick();
setInterval(() => { if (!D.hidden) tick(); }, 1000);
D.addEventListener('visibilitychange', () => { if (!D.hidden) tick(); });

function load() {
  loadedAt = Date.now();
  json('data/today.json').then((d) => { DAYS = Array.isArray(d.days) ? d.days : []; daysState = 'ok'; word = d.word || null; open = Array.isArray(d.open) ? d.open : []; openLost = false; wx = d.weather; wxState = wx?.stations ? 'ok' : 'none'; extra.set(d, true); }, () => { extra.set(null, false); if (!wx) wxState = 'none'; if (daysState !== 'ok') daysState = 'none'; openLost = true; }).then(drawAll);
  json('data/layers/animals.json').then((d) => { animal = d.items?.[0] || null; drawRest(); }, () => {});
  Promise.all([...Object.keys(NAMES).map((k) => json(`data/layers/${k}.json`).then((d) => [k, d], () => [k, null])), json('data/geo/country-index.json').then((l) => { countries = new Map((Array.isArray(l) ? l : []).map((c) => [c.id, c])); return ['_', null]; }, () => ['_', null])])
    .then((r) => { failed = new Set(r.filter(([k, d]) => k !== '_' && !d).map(([k]) => k)); const old = new Map(got || []); got = r.filter(([k]) => k !== '_').map(([k, d]) => [k, d || old.get(k) || null]); base = Math.max(0, ...got.map(([, d]) => Date.parse(d?.retrievedAt || '') || 0)) || Date.now(); drawAll(); });
}
load();

// ---- 目次：いま読んでいる場所のボタンを目立たせ、見える位置まで横に送る ----
const tabs = [...D.querySelectorAll('.td-tabs a')], bar = D.querySelector('.td-tabs ul');
let active = null;
function spy() {
  const line = D.querySelector('.td-tabs').getBoundingClientRect().bottom + 24, end = innerHeight + scrollY >= D.documentElement.scrollHeight - 4;
  let on = null;
  for (const a of tabs) { const t = D.getElementById(a.hash.slice(1)); if (!t.hidden && t.getBoundingClientRect().top <= line) on = a; }
  if (end && on) on = tabs[tabs.length - 1];
  if (on === active) return;
  active?.removeAttribute('aria-current');
  active = on;
  if (!on) return;
  on.setAttribute('aria-current', 'true');
  bar.scrollTo({ left: on.offsetLeft - (bar.clientWidth - on.offsetWidth) / 2, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}
let queued = false;
addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; spy(); }); } }, { passive: true });
spy();

// 目次は、上の帯のすぐ下に固定する。帯の高さは端末・文字の大きさ・画面の向きで変わるので、実際の高さに合わせる（1px 重ねて、すき間を作らない）
const head = D.querySelector('.doc-top');
if (head) new ResizeObserver(() => D.body.style.setProperty('--td-tabs-top', `${Math.floor(head.getBoundingClientRect().height) - 1}px`)).observe(head, { box: 'border-box' });
