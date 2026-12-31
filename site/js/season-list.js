// 「季節の絵を全部見る」のページ。絵の部品は、トップの演出（season.js）と同じものを使う。保存も通信もしない（読むのは、押した絵の部品だけ）
// 新しい絵を足したときは、この表のいちばん上に1行足す（足し忘れは、scripts/test.mjs が知らせる）
import { loadSeason, playSeason, SEASON_TEXT } from './season.js';
import { DAY_TABLES, RANGES } from './season-days.js';

// [絵の名前, 日本語, ひらがな, 英語]
export const NAMES = [
  ['cotton', '綿毛の草原', 'わたげの そうげん', 'A field of cotton-down'],
  ['braille', '世界点字デー', 'せかい てんじ デー', 'World Braille Day'],
  ['sparks', '世界自閉症啓発デー', 'せかい じへいしょう けいはつ デー', 'World Autism Awareness Day'],
  ['ripples', '手話言語の国際デー（手話の日）', 'しゅわ げんごの こくさい デー（しゅわの ひ）', 'International Day of Sign Languages'],
  ['tree', '国際高齢者デー', 'こくさい こうれいしゃ デー', 'International Day of Older Persons'],
  ['teacups', '介護の日', 'かいごの ひ', 'Care Day in Japan'],
  ['paths', '国際障がい者デー', 'こくさい しょうがいしゃ デー', 'International Day of Persons with Disabilities'],
  ['birthday', 'このサイトの誕生日', 'この サイトの たんじょうび', 'This site’s birthday'],
  ['dusk', '夕方（17〜19時）', 'ゆうがた（17〜19じ）', 'Dusk (5–7 p.m.)'],
  ['perseids', 'ペルセウス座流星群のころ', 'ペルセウスざ りゅうせいぐんの ころ', 'Perseid meteors'],
  ['eyes', '世界野生生物の日', 'せかい やせい せいぶつの ひ', 'World Wildlife Day'],
  ['lights', '光の国際デー', 'ひかりの こくさい デー', 'International Day of Light'],
  ['earthrise', '月の国際デー', 'つきの こくさい デー', 'International Moon Day'],
  ['whales', 'うるう日', 'うるうび', 'Leap day'],
  ['dawn', '朝（4〜7時）', 'あさ（4〜7じ）', 'Dawn (4–7 a.m.)'],
  ['latenight', '夜ふけ（22〜4時）', 'よふけ（22〜4じ）', 'Late night (10 p.m.–4 a.m.)'],
  ['boats', '世界子どもの日', 'せかい こどもの ひ', 'World Children’s Day'],
  ['aurora', '国際山岳デー', 'こくさい さんがく デー', 'International Mountain Day'],
  ['harvest', '世界食料デー', 'せかい しょくりょう デー', 'World Food Day'],
  ['balloons', '国際フレンドシップ・デー', 'こくさい フレンドシップ・デー', 'International Day of Friendship'],
  ['matariki', 'マタリキ（冬の星の新年）', 'マタリキ（ふゆの ほしの しんねん）', 'Matariki, the Māori New Year'],
  ['midsummer', '夏至のころ', 'げしの ころ', 'Midsummer'],
  ['ocean', '世界海洋デー', 'せかい かいよう デー', 'World Oceans Day'],
  ['kites', '文化の多様性の日', 'ぶんかの たようせいの ひ', 'World Day for Cultural Diversity'],
  ['water', '水と花の新年', 'みずと はなの しんねん', 'New Year of water and flowers'],
  ['baobab', 'アフリカの文化の世界デー', 'アフリカの ぶんかの せかい デー', 'World Day for African Culture'],
  ['candles', 'ハヌカ', 'ハヌカ', 'Hanukkah'],
  ['diya', '光の祭り（ディワリ）', 'ひかりの まつり（ディワリ）', 'Diwali'],
  ['crescent', '断食月明けの祝い', 'だんじきづき あけの いわい', 'Eid al-Fitr'],
  ['solstice', '冬至のころ', 'とうじの ころ', 'Winter solstice'],
  ['peace', '国際平和デー', 'こくさい へいわ デー', 'International Day of Peace'],
  ['mind', '世界メンタルヘルス・デー', 'せかい メンタルヘルス・デー', 'World Mental Health Day'],
  ['vesak', 'ウェーサーク（5月の満月）', 'ウェーサーク（5がつの まんげつ）', 'Vesak, the full moon in May'],
  ['carp', 'こどもの日', 'こどもの ひ', 'Children’s Day in Japan'],
  ['spring', '春分のころ', 'しゅんぶんの ころ', 'Around the spring equinox'],
  ['lunar', '旧正月', 'きゅうしょうがつ', 'Lunar New Year'],
  ['lantern', '10月31日', '10がつ 31にち', 'October 31'],
  ['moon', '中秋の名月', 'ちゅうしゅうの めいげつ', 'Harvest moon'],
  ['stars', '七夕', 'たなばた', 'Tanabata, the star festival'],
  ['earthday', '国際マザーアース・デー（地球の日）', 'こくさい マザーアース・デー（ちきゅうの ひ）', 'Earth Day'],
  ['kindness', '2月14日', '2がつ じゅうよっか', 'February 14'],
  ['newyear', 'お正月', 'おしょうがつ', 'New Year'],
  ['yearend', '年末', 'ねんまつ', 'Year end'],
  ['christmas', 'クリスマス', 'クリスマス', 'Christmas'],
  ['welcome', 'ふだんの日', 'ふだんの ひ', 'Ordinary days'],
];
const MOVES = ['年ごとに変わる日', 'としごとに かわる ひ', 'The date changes each year'];
// 出る日：綿毛の草原は、日付では書かない
const OFTEN = { cotton: ['静かに過ごす日', 'しずかに すごす ひ', 'Quiet days'], welcome: ['決まった絵のない日', 'きまった えの ない ひ', 'When no other picture is set'], dawn: MOVES.map(() => ''), dusk: MOVES.map(() => ''), latenight: MOVES.map(() => '') };
export function daysOf(id) {
  if (OFTEN[id]) return OFTEN[id];
  if (DAY_TABLES[id]) return MOVES;
  const mon = (n) => new Date(Date.UTC(2028, Math.floor(n / 100) - 1, n % 100)).toLocaleDateString('en-US', { month: 'long', day: 'numeric', timeZone: 'UTC' });
  const f = [(n) => `${Math.floor(n / 100)}月${n % 100}日`, (n) => `${Math.floor(n / 100)}がつ ${n % 100}にち`, mon];
  return f.map((g, i) => RANGES.filter((r) => r.id === id).map((r) => (r.from === r.to ? g(r.from) : `${g(r.from)}${i === 2 ? ' – ' : '〜'}${g(r.to)}`)).join(i === 2 ? ', ' : '・'));
}

function setup() {
  const D = document, $ = (id) => D.getElementById(id), EN = /^en/i.test(D.documentElement.lang || '');
  const grid = $('slGrid'), all = $('slAll'), say = $('slSay'), wait = (t) => new Promise((r) => { setTimeout(r, t); }), busy = () => D.querySelector('.season');
  const kana = () => D.body.classList.contains('kana-on');
  // 日本語のページでは、漢字の文とひらがなの文を並べて入れる（切り替えは CSS）
  const put = (el, w) => { if (EN) { el.textContent = w[2]; return el; } for (const [c, x] of [['kana-std', w[0]], ['kana-alt', w[1]]]) { const s = D.createElement('span'); s.className = c; s.textContent = x; el.append(s); } return el; };
  let run = 0;
  const play = async (id, me) => {
    while (busy()) { await wait(100); if (me !== run) return; }
    try { await loadSeason(id); } catch { say.textContent = EN ? 'This picture could not be loaded. Please try again.' : kana() ? 'えを よみこめません でした。もういちど おして みて ください。' : '絵を読み込めませんでした。もう一度押してみてください。'; return; }
    if (me !== run) return;
    let ok = null;
    try { ok = playSeason(id, EN ? 'en' : kana() ? 'kana' : 'ja'); } catch { /* 描けない端末 */ }
    say.textContent = ok ? '' : EN ? 'This device cannot show the pictures.' : kana() ? 'この たんまつでは、えを だせません。' : 'この端末では、絵を出せません。';
  };
  const stop = D.createElement('button');
  stop.type = 'button'; stop.className = 'sl-stop'; stop.hidden = true;
  put(stop, ['ここで終わる', 'ここで おわる', 'Stop here']);
  D.body.append(stop);
  const end = () => { run++; stop.hidden = true; all.focus({ preventScroll: true }); };
  stop.addEventListener('click', end);
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !stop.hidden) end(); });
  for (const n of NAMES) {
    const li = D.createElement('li'), b = D.createElement('button'), h = put(D.createElement('b'), n.slice(1)), d = daysOf(n[0]), t = SEASON_TEXT[n[0]];
    b.type = 'button'; b.append(h);
    if (d[0]) b.append(put(D.createElement('small'), d));
    b.append(put(D.createElement('span'), [t.ja, t.kana, t.en]));
    b.addEventListener('click', () => { stop.hidden = true; play(n[0], ++run); });
    li.append(b); grid.append(li);
  }
  say.textContent = '';
  all.hidden = false;
  all.addEventListener('click', async () => {
    const me = ++run;
    stop.hidden = false;
    for (const [id] of NAMES) {
      await play(id, me);
      while (me === run && busy()) await wait(150);
      if (me !== run) return;
      await wait(500);
    }
    if (me === run) stop.hidden = true;
  });
}
if (typeof document !== 'undefined' && document.getElementById('slGrid')) setup();
