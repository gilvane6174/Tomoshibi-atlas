// 季節の演出：トップの画面を開くたびに、光の粒でできた絵が静かに出る。ふだんの日は鯨、決まった日はその日の絵（season-days.js）。
// ・画像は使わず、すべてこの場で点を描く。外部の読み込み・保存・通信はない。
// ・画面の操作をさえぎらない（押す・さわる・キーを打つと、すぐに消える）。点滅・速い動き・音は入れない。
// ・「視差効果を減らす」設定の人には、動かない絵をうっすら見せるだけにする。
// ・言葉は、祝うことを求めない短い文にする（ひとりで過ごす人・喪中の人・祝わない人もいるため）。
import { sqrt, makeSprites, abs, lerp, clamp, ease } from './season-kit.js';

export const SEASON_TEXT = {
  welcome: { ja: '今日も、良い日になりますように。', kana: 'きょうも、いい ひに なりますように。', en: 'May today be a good day for you.' },
  christmas: { ja: 'おだやかなひとときを。', kana: 'おだやかな ひとときを。', en: 'Wishing you a quiet moment.' },
  yearend: { ja: '一年、おつかれさまでした。', kana: 'いちねん、おつかれさまでした。', en: 'You’ve come a long way this year.' },
  newyear: { ja: '新しい年も、あなたのペースで。', kana: 'あたらしい としも、あなたの ペースで。', en: 'A new year, at your own pace.' },
  kindness: { ja: '今日は、自分にも何かひとつ。', kana: 'きょうは、じぶんにも なにか ひとつ。', en: 'Do one small thing for yourself today.' },
  earthday: { ja: '今日も、この星で。', kana: 'きょうも、この ほしで。', en: 'Here, on this planet, today.' },
  stars: { ja: '願いごとは、小さくてもいい。', kana: 'ねがいごとは、ちいさくても いい。', en: 'Small wishes count, too.' },
  moon: { ja: '月を眺める日に。', kana: 'つきを ながめる ひに。', en: 'A day for looking up at the moon.' },
  lunar: { ja: '月のめぐりの、新しい年に。', kana: 'つきの めぐりの、あたらしい としに。', en: 'For the new year of the moon.' },
  spring: { ja: '昼と夜が、同じくらいになるころ。', kana: 'ひると よるが、おなじ くらいに なる ころ。', en: 'When day and night are nearly equal.' },
  carp: { ja: '風にのって、のびのびと。', kana: 'かぜに のって、のびのびと。', en: 'Swimming freely in the wind.' },
  vesak: { ja: '満月の夜、水に浮かぶ灯り。', kana: 'まんげつの よる、みずに うかぶ あかり。', en: 'Lights on the water, under a full moon.' },
  peace: { ja: 'しずかな空が、続きますように。', kana: 'しずかな そらが、つづきますように。', en: 'May the skies stay peaceful.' },
  mind: { ja: 'こころも、休んでいい。', kana: 'こころも、やすんで いい。', en: 'Your mind may rest, too.' },
  solstice: { ja: '長い夜に、小さな灯りを。', kana: 'ながい よるに、ちいさな あかりを。', en: 'A small light for the longest night.' },
  crescent: { ja: '細い月の下で、分けあう夜。', kana: 'ほそい つきの したで、わけあう よる。', en: 'A night to share, under a slender moon.' },
  diya: { ja: '灯りを並べて、夜をあたたかく。', kana: 'あかりを ならべて、よるを あたたかく。', en: 'Small lamps to warm the night.' },
  candles: { ja: '一晩に一つずつ、灯りがふえる。', kana: 'ひとばんに ひとつずつ、あかりが ふえる。', en: 'One more light, each night.' },
  baobab: { ja: '大きな木の下に、集まるように。', kana: 'おおきな きの したに、あつまるように。', en: 'Like gathering under a great tree.' },
  water: { ja: '水と花で、すがすがしく。', kana: 'みずと はなで、すがすがしく。', en: 'Fresh water, fresh flowers.' },
  kites: { ja: '色もかたちも、ちがうまま空へ。', kana: 'いろも かたちも、ちがうまま そらへ。', en: 'Every color and shape, in the same sky.' },
  ocean: { ja: '海も、ゆっくり息をしている。', kana: 'うみも、ゆっくり いきを している。', en: 'The ocean breathes slowly, too.' },
  midsummer: { ja: '長い昼にも、短い昼にも。', kana: 'ながい ひるにも、みじかい ひるにも。', en: 'On the longest day, or the shortest.' },
  matariki: { ja: '夜明け前の空に、星がもどる。', kana: 'よあけまえの そらに、ほしが もどる。', en: 'The stars return before dawn.' },
  balloons: { ja: 'はなれていても、同じ空の下。', kana: 'はなれていても、おなじ そらの した。', en: 'Far apart, under the same sky.' },
  harvest: { ja: 'おいしいものは、少し分けると楽しい。', kana: 'おいしい ものは、すこし わけると たのしい。', en: 'Good food is more fun when you share a little.' },
  boats: { ja: '小さな船にも、おだやかな海を。', kana: 'ちいさな ふねにも、おだやかな うみを。', en: 'Calm seas for every small boat.' },
  aurora: { ja: '山は、いつも静かにそこにある。', kana: 'やまは、いつも しずかに そこに ある。', en: 'The mountains are there, quiet as ever.' },
  dawn: { ja: 'おはようございます。今日は、できるぶんだけで大丈夫。', kana: 'おはようございます。きょうは、できる ぶんだけで だいじょうぶ。', en: 'Good morning. Whatever you can manage today is enough.' },
  latenight: { ja: 'まだ起きていましたか。少し休んでいってください。', kana: 'まだ おきて いましたか。すこし やすんで いって ください。', en: 'Still awake? Stay and rest a while.' },
  lantern: { ja: '灯をくわえて、夜の散歩。', kana: 'あかりを くわえて、よるの さんぽ。', en: 'An evening stroll with a little light.' },
  cotton: { ja: 'やさしい風が、どこまでも届きますように。', kana: 'やさしい かぜが、どこまでも とどきますように。', en: 'May a gentle wind reach every place.' },
  braille: { ja: '指先にも、灯りはとどく。', kana: 'ゆびさきにも、あかりは とどく。', en: 'Light can reach the fingertips, too.' },
  sparks: { ja: 'それぞれの、星のまたたき。', kana: 'それぞれの、ほしの またたき。', en: 'Each star, in its own rhythm.' },
  ripples: { ja: '手のことばも、ひろがっていく。', kana: 'ての ことばも、ひろがって いく。', en: 'Words made with the hands travel far, too.' },
  tree: { ja: '年輪のぶんだけ、木かげは広い。', kana: 'ねんりんの ぶんだけ、こかげは ひろい。', en: 'The older the tree, the wider its shade.' },
  teacups: { ja: 'お茶にしましょう。あなたのぶんも。', kana: 'おちゃに しましょう。あなたの ぶんも。', en: 'Time for tea. There is a cup for you, too.' },
  paths: { ja: 'ちがう灯りで、同じ道を。', kana: 'ちがう あかりで、おなじ みちを。', en: 'Different lights, along the same road.' },
  birthday: { ja: '灯りが、またひとつ。', kana: 'あかりが、また ひとつ。', en: 'One more light.' },
  dusk: { ja: '夜が、ゆっくり降りてきます。', kana: 'よるが、ゆっくり おりて きます。', en: 'Evening is settling in, slowly.' },
  perseids: { ja: '見えても、見えなくても、星は流れている。', kana: 'みえても、みえなくても、ほしは ながれて いる。', en: 'Seen or unseen, the stars are falling.' },
  eyes: { ja: '森の奥にも、くらしがある。', kana: 'もりの おくにも、くらしが ある。', en: 'Deep in the forest, too, life goes on.' },
  lights: { ja: 'ひとつの灯りから、となりの灯りへ。', kana: 'ひとつの あかりから、となりの あかりへ。', en: 'From one light to the next.' },
  earthrise: { ja: 'あの青い星に、みんないる。', kana: 'あの あおい ほしに、みんな いる。', en: 'On that blue planet, everyone.' },
  whales: { ja: '四年に一度の日も、ゆっくりと。', kana: 'よねんに いちどの ひも、ゆっくりと。', en: 'A day that comes every four years. No hurry.' },
};

// 絵の部品。1枚ずつ別のファイルに分けてあり、その日の1枚だけを読む（ほかの日の絵は読まない）
export const PARTS = {
  christmas: () => import('./season-christmas.js'),
  yearend: () => import('./season-yearend.js'),
  newyear: () => import('./season-newyear.js'),
  kindness: () => import('./season-kindness.js'),
  welcome: () => import('./season-welcome.js'),
  earthday: () => import('./season-earthday.js'),
  stars: () => import('./season-stars.js'),
  moon: () => import('./season-moon.js'),
  lantern: () => import('./season-lantern.js'),
  lunar: () => import('./season-lunar.js'),
  spring: () => import('./season-spring.js'),
  carp: () => import('./season-carp.js'),
  vesak: () => import('./season-vesak.js'),
  mind: () => import('./season-mind.js'),
  peace: () => import('./season-peace.js'),
  solstice: () => import('./season-solstice.js'),
  crescent: () => import('./season-crescent.js'),
  diya: () => import('./season-diya.js'),
  candles: () => import('./season-candles.js'),
  baobab: () => import('./season-baobab.js'),
  water: () => import('./season-water.js'),
  kites: () => import('./season-kites.js'),
  ocean: () => import('./season-ocean.js'),
  midsummer: () => import('./season-midsummer.js'),
  matariki: () => import('./season-matariki.js'),
  balloons: () => import('./season-balloons.js'),
  harvest: () => import('./season-harvest.js'),
  dawn: () => import('./season-dawn.js'),
  latenight: () => import('./season-latenight.js'),
  boats: () => import('./season-boats.js'),
  aurora: () => import('./season-aurora.js'),
  cotton: () => import('./season-cotton.js'),
  braille: () => import('./season-braille.js'),
  sparks: () => import('./season-sparks.js'),
  ripples: () => import('./season-ripples.js'),
  tree: () => import('./season-tree.js'),
  teacups: () => import('./season-teacups.js'),
  paths: () => import('./season-paths.js'),
  birthday: () => import('./season-birthday.js'),
  dusk: () => import('./season-dusk.js'),
  perseids: () => import('./season-perseids.js'),
  eyes: () => import('./season-eyes.js'),
  lights: () => import('./season-lights.js'),
  earthrise: () => import('./season-earthrise.js'),
  whales: () => import('./season-whales.js'),
};
const READY = new Map();
// その絵の部品を読んでおく（お知らせを読んでいるあいだに）
export const loadSeason = async (id) => { if (PARTS[id] && !READY.has(id)) READY.set(id, (await PARTS[id]()).default); };

// 演出を出す（先に loadSeason で読んでおく）。mode は 'ja'・'kana'・'en'、date は絵が使う日付（誕生日の灯りの数）。終わる・さわられると、自分で片づける
export function playSeason(id, mode = 'ja', date = new Date()) {
  const make = READY.get(id);
  if (!make || document.querySelector('.season')) return null;
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const box = document.createElement('div');
  box.className = 'season';
  box.setAttribute('aria-hidden', 'true'); // 飾りなので、読み上げの対象にしない
  const cv = document.createElement('canvas');
  const tx = document.createElement('p');
  tx.className = 'season-text';
  tx.lang = mode === 'en' ? 'en' : 'ja';
  for (const w of (SEASON_TEXT[id][mode] || SEASON_TEXT[id].ja).match(mode === 'en' ? /.+/g : /[^。、]+[。、]?/g)) { const b = document.createElement('bdi'); b.textContent = w; tx.append(b); } // 読点・句点の所でだけ、行を変える
  // 日本語・ひらがなのときは、下に小さく英語も添える
  if (mode !== 'en') {
    const en = document.createElement('span');
    en.lang = 'en';
    en.textContent = SEASON_TEXT[id].en;
    tx.append(en);
  }
  box.append(cv, tx);
  const ctx = cv.getContext('2d');
  if (!ctx) return null;
  const W = innerWidth;
  const H = innerHeight;
  const dpr = Math.min(devicePixelRatio || 1, 2, Math.max(1, sqrt(3.6e6 / (W * H)))); // 細かい画面では、粒もくっきり描く
  cv.width = Math.round(W * dpr);
  cv.height = Math.round(H * dpr);
  const small = Math.min(W, H) < 500;
  const E = { ctx, W, H, dpr, T: calm ? 4 : 8, calm, k: small ? 0.85 : 1.15, spr: makeSprites(), fine: null, small: 0, date };
  // 小さな粒は、描く大きさに近い絵を使う（大きな絵を縮めると、動いたときにちらつくため）
  E.fine = makeSprites(Math.max(6, Math.round(7 * dpr)));
  E.small = 4.5;
  let scene = make(E, small ? 0.8 : 1);
  document.body.append(box); // 絵が用意できてから置く（用意に失敗した端末で、地球儀まで止まったままにならないように）
  document.body.classList.add('season-on'); // 出ているあいだ、後ろの地球儀は描くのを休む（動きがかくつかないように）
  if (scene.low) tx.classList.add('season-low');
  if (scene.clear) tx.classList.add('season-clear');
  let slow = 0;
  let count = 0;
  let t0 = null;
  let last = 0;
  let t = 0;
  let step = 1 / 60;
  let endAt = null;
  let raf = 0;
  const finish = () => {
    cancelAnimationFrame(raf);
    box.remove();
    document.body.classList.remove('season-on');
    for (const [k, f] of on) removeEventListener(k, f, true);
  };
  const leave = () => { if (endAt === null) { endAt = performance.now(); box.style.transitionDuration = '.36s'; box.classList.add('season-out'); } };
  const on = [['pointerdown', leave], ['keydown', leave], ['wheel', leave], ['resize', leave], ['pagehide', finish], ['visibilitychange', finish]];
  for (const [k, f] of on) addEventListener(k, f, { capture: true, passive: true });
  const frame = (now) => {
    if (t0 === null) { t0 = last = now; box.classList.add('season-in'); }
    // 1こまの間隔のばらつきをならし、動きをなめらかにする。重い端末でも、急に飛ばず、長引きもしない
    const dt = Math.min(0.12, (now - last) / 1000);
    step = abs(dt - step) > 0.03 ? dt : lerp(step, dt, 0.18);
    t += now > t0 ? step : 0;
    // はじめのうちに遅いと分かった端末では、粒を減らして作り直す（まだうっすらとしか見えていない）
    if (count >= 0 && now > t0 && !scene.low) {
      count += 1;
      if (now - last > 42) slow += 1;
      if (count === 8) { count = -1; if (slow >= 5) { try { scene = make(E, small ? 0.42 : 0.55); } catch { return finish(); } now = performance.now(); } }
    }
    last = now;
    const out = endAt === null ? 1 : 1 - clamp((now - endAt) / 380);
    if (t >= E.T || out <= 0 || now - t0 > 14000) return finish();
    if (E.T - t < 0.9) box.classList.add('season-out');
    const a = ease(t / 0.7) * ease((E.T - t) / 0.7) * out;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    try {
      E.now = calm ? 2 : t;
      scene(calm ? 4 * 0.5 : t, a);
    } catch {
      return finish(); // 描けない端末で、暗い幕だけが残らないように
    }
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  return { leave };
}
