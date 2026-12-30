// ことばの深呼吸（英単語）：単語と意味がぼんやり浮かんでは消え、次の単語へ自動で進む。
// 背景は、奥行きのある泡と光が漂い、ゆっくり鼓動するように明るさと波紋が広がる（2D canvas。外部の読み込み・保存・通信なし）
import { phrases } from './tail.js';
const D = document, $ = (id) => D.getElementById(id);
const EN = D.documentElement.lang === 'en';
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const DATA = self.EW_LV || {};
const LEVELS = Object.keys(DATA).sort();

// ---- 単語の並び ----
// レベル・順番ごとに、並びと見ていた位置をページの中だけで覚える（切り替えて戻ると、続きから。ブラウザには保存しない）
let list = [], idx = 0, cur = '';
const mem = new Map();
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function build() {
  if (cur) mem.set(cur, { list, idx });
  const lv = $('ewLevel').value;
  cur = lv + '|' + $('ewOrder').value;
  const m = mem.get(cur);
  if (m) { list = m.list; idx = m.idx; return; }
  const keys = lv === 'all' ? LEVELS : [lv];
  list = [];
  for (const k of keys) for (const w of DATA[k] || []) list.push(w); // w は [番号, 英単語, 日本語の意味]
  if ($('ewOrder').value === 'shuffle') shuffle(list);
  idx = 0;
}
// 何番目から見るか：番号を入れて「この番号へ」。本の順のときは、アドレスの # のあとに今の番号を入れる
// （ブックマークすると、次に開いたときもその番号から。ばらばらのときは並びが毎回変わるので、番号は入れない）
function jump(n) {
  if (!list.length || !Number.isFinite(n)) return;
  idx = Math.min(list.length, Math.max(1, Math.round(n))) - 1;
  show();
}
function writeHash() {
  const o = $('ewOrder').value, p = new URLSearchParams({ lv: $('ewLevel').value, o });
  if (o === 'seq' && list.length) p.set('n', String((idx % list.length) + 1));
  try { history.replaceState(null, '', '#' + p.toString()); } catch { /* 使えない環境では何もしない */ }
}
function readHash() {
  const p = new URLSearchParams(location.hash.slice(1));
  const lv = p.get('lv'), o = p.get('o'), n = parseInt(p.get('n') || '', 10);
  if (lv && [...$('ewLevel').options].some((op) => op.value === lv)) $('ewLevel').value = lv;
  if (o === 'seq' || o === 'shuffle') $('ewOrder').value = o;
  return o === 'seq' && n > 0 ? n : 0;
}

// ---- 表示の流れ：最初の語 → 少しして2つ目 → しばらく置いて、ぼんやり消える → 次へ ----
const word = $('ewWord'), mean = $('ewMean'), count = $('ewCount');
let paused = false, swapping = false, timers = [];
const clearT = () => { timers.forEach(clearTimeout); timers = []; };
function set(el, cls) { el.classList.remove('on', 'off', 'cut'); if (cls) el.classList.add(cls); }
// 前の語を、その場で消す。ゆっくり消しながら文字を入れ替えると、次の語の意味が、単語より先に見えてしまう
function cut() { for (const e of [word, mean]) { set(e, 'cut'); void e.offsetWidth; } }
// 意味は、言葉の切れ目（<wbr>）だけで折り返す
function put(el, text, lang) {
  el.lang = lang;
  if (lang !== 'ja') { el.textContent = text; return; }
  el.replaceChildren(...phrases(text).flatMap((p, i) => (i ? [D.createElement('wbr'), p] : [p])));
}
// 長い意味・長い単語は、決めた枠（操作のボタンが動かない高さ）と画面の幅に収まるまで、少しずつ小さくする
const card = $('ewCard'), stage = card.closest('.ew-stage');
function fit() {
  const max = Math.max(200, parseFloat(getComputedStyle(stage).minHeight) || 0) - (count.offsetHeight || 0) - 8;
  for (const e of [word, mean]) {
    e.style.removeProperty('--fit');
    if (e.lang === 'en') for (let k = 0.95; k > 0.3 && e.scrollWidth > e.clientWidth + 1; k -= 0.05) e.style.setProperty('--fit', k.toFixed(2));
  }
  const j = word.lang === 'ja' ? word : mean;
  const px = parseFloat(getComputedStyle(j).fontSize); // 16px より小さくはしない（それでも入らないときは、枠のほうが少しのびる）
  for (let k = 0.95; k * px >= 16 && card.offsetHeight > max; k -= 0.05) j.style.setProperty('--fit', k.toFixed(2));
}
addEventListener('resize', () => fit());
function show() {
  clearT();
  if (!list.length) { // データの読み込みに失敗したとき（空なのか失敗なのかが分かるように書く）
    word.textContent = LEVELS.length ? (EN ? 'No words at this level' : 'このレベルには単語がありません') : (EN ? 'The word data could not be loaded. Please reload the page.' : '単語のデータを読み込めませんでした。ページを開き直してください。');
    word.classList.add('ew-err'); set(word, 'on'); return;
  }
  word.classList.remove('ew-err');
  const [, en, ja] = list[idx % list.length];
  const sec = parseFloat($('ewSpeed').value) * 1000;
  const jaFirst = $('ewDir').value === 'ja';
  D.body.classList.toggle('dir-ja', jaFirst);
  const fast = sec < 4500;
  D.body.classList.toggle('ew-fast', fast); // 「はやく」のときは、出入りの動きも短くする
  cut();
  // 文字を入れ替えてから、ふわっと出す。1つ目が見えてから、2つ目を出す
  swapping = true;
  timers.push(setTimeout(() => {
    swapping = false;
    put(word, jaFirst ? ja : en, jaFirst ? 'ja' : 'en');
    put(mean, jaFirst ? en : ja, jaFirst ? 'en' : 'ja');
    count.textContent = (EN ? 'Word ' : '') + ((idx % list.length) + 1) + ' / ' + list.length + (EN ? '' : ' 語目');
    $('ewNum').max = String(list.length);
    fit();
    writeHash();
    set(word, 'on');
    timers.push(setTimeout(() => { set(mean, 'on'); }, Math.max(fast ? 900 : 1500, sec * 0.38)));
    if (!paused) timers.push(setTimeout(fadeOut, sec));
  }, 120));
}
// 自動で流すときは、つらい意味の語（自殺・性暴力・虐殺など）を飛ばす。単語の一覧からは消さず、「前へ」「次へ」や番号で進めば出る
const QUIET = new Set(('suicide suicidal rape rapist molestation pornography pornographic murder murderer killer killing kill homicide manslaughter '
  + 'genocide holocaust massacre slaughter slayer assassin assassination decapitation behead dismemberment mutilation strangulation strangle suffocation asphyxiation asphyxiate '
  + 'electrocution execution hanging torture torturous abuse mistreatment mistreat cruelty atrocity sadism bestiality enslavement slavery slave '
  + 'corpse morgue autopsy coroner coffin casket cremation bereavement abortion miscarry starvation starve drown fatality death dead die dying deceased persecution persecute decimate ghoul choke extermination exterminate castration stab lethal grenade '
  + 'hopelessness hopeless despair despairing desperation kidnap abduction overdose gook pervert necropolitics terrorism terrorist gunshot '
  + 'assault deflower harassment harass bully bullying trauma traumatic beheading infanticide patricide lynch lynching crucify crucifixion genocidal').split(' '));
const isQuiet = (i) => QUIET.has(String(list[i % list.length]?.[1] || '').toLowerCase());
function skipQuiet() { for (let n = 0; n < list.length && isQuiet(idx); n++) idx++; }
function fadeOut() {
  [word, mean].forEach((e) => set(e, 'off'));
  timers.push(setTimeout(() => { idx++; skipQuiet(); show(); }, D.body.classList.contains('ew-fast') ? 750 : 2300));
}
function go(d) { idx = (idx + d + list.length) % Math.max(1, list.length); show(); }

$('ewPrev').addEventListener('click', () => go(-1));
$('ewNext').addEventListener('click', () => go(1));
const pauseBtn = $('ewPause');
function setPause(v) {
  paused = v;
  pauseBtn.setAttribute('aria-pressed', String(v));
  pauseBtn.textContent = v ? (EN ? 'Resume' : '再開') : (EN ? 'Pause' : '一時停止');
  // 止めているあいだは、いまの単語をはっきり見せたまま、読み上げソフトにも伝える
  $('ewCard').setAttribute('aria-live', v ? 'polite' : 'off');
  if (v && !swapping) { clearT(); [word, mean].forEach((e) => set(e, 'on')); } else show();
}
pauseBtn.addEventListener('click', () => setPause(!paused));
for (const id of ['ewLevel', 'ewOrder']) $(id).addEventListener('change', () => { build(); skipQuiet(); show(); });
for (const id of ['ewSpeed', 'ewDir']) $(id).addEventListener('change', () => show());
const goNum = () => jump(parseInt($('ewNum').value, 10));
$('ewGo').addEventListener('click', goNum);
$('ewNum').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); goNum(); } });
D.addEventListener('keydown', (e) => {
  if (e.target.closest('select, input, textarea, dialog')) return;
  if (e.key === ' ') { if (e.target.closest('button, a')) return; e.preventDefault(); setPause(!paused); }
  else if (e.key === 'ArrowRight') go(1);
  else if (e.key === 'ArrowLeft') go(-1);
});
// 見ていない間（別のタブ・画面を消したとき）は進めない。戻ったら、今の語から続ける
D.addEventListener('visibilitychange', () => { if (paused) return; if (D.hidden) clearT(); else show(); });

// ---- 背景：細かな光の粒が集まった、やわらかな塊が漂う。塊はゆっくり呼吸し、鼓動にあわせて粒の輪が広がる ----
// 明るい表示（html.light）のときは白い背景に淡い青緑の粒。単語・見出し・操作の上では粒を薄くして、文字にかぶらないようにする
const cv = $('ewSky'), x = cv.getContext('2d');
let W = 0, H = 0, DPR = 1, beatOn = true;
const beatBtn = $('ewBeat');
beatBtn.addEventListener('click', () => {
  beatOn = !beatOn;
  beatBtn.setAttribute('aria-pressed', String(beatOn));
  beatBtn.textContent = EN ? 'Heartbeat: ' + (beatOn ? 'on' : 'off') : '背景の鼓動：' + (beatOn ? 'あり' : 'なし');
});
// 背景の動き：止めると、粒も輪も止まった一枚の絵になる（動きを減らす設定のときと同じ。2026-12-18）
let motionOn = true;
const motionBtn = $('ewMotion');
motionBtn.addEventListener('click', () => {
  motionOn = !motionOn;
  motionBtn.setAttribute('aria-pressed', String(!motionOn));
  motionBtn.textContent = EN ? 'Motion: ' + (motionOn ? 'on' : 'off') : '背景の動き：' + (motionOn ? 'あり' : 'なし');
});
const veil = window.TomoshibiCalm ? window.TomoshibiCalm.create() : { set: () => false, step() {}, at: () => 1 }; // 部品が届かなくても、単語は使えるように。 文字のまわりを、なめらかに静かにする（soft-calm.js）
let focus = null; // 鼓動の中心：単語と意味のまとまりのまんなか（スマートフォン・横向きでも、文字のまわりに輪が広がるように）
function measure() {
  const calm = [];
  const cr = $('ewCard').getBoundingClientRect();
  focus = cr.width && cr.bottom > 0 && cr.top < H ? [cr.left + cr.width / 2, cr.top + cr.height / 2] : null;
  for (const sel of ['#ewCard', '.ew-head h1', '.ew-eyebrow', '.ew-lead', '.ew-count', '.ew-ctrl', '.ew-about']) {
    const el = D.querySelector(sel);
    if (!el) continue;
    const r = el.getBoundingClientRect();
    if (r.width && r.bottom > 0 && r.top < H) calm.push(sel === '#ewCard' ? [r.left - 6, r.top - 2, r.right + 6, r.bottom + 2, Math.min(190, 80 + W * 0.1)] : [r.left - 10, r.top - 6, r.right + 10, r.bottom + 6, 60]);
  }
  if (veil.set(W, H, calm)) dirty = true;
}
let dirty = true; // 止めているあいだは、大きさや明るさが変わったときだけ描き直す
function resize() {
  if (!x) return;
  dirty = true;
  DPR = Math.min(2, window.devicePixelRatio || 1);
  W = innerWidth; H = innerHeight;
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  measure();
}
addEventListener('resize', resize); addEventListener('scroll', measure, { passive: true }); resize();
setInterval(measure, 700);
let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const gauss = () => (rnd() + rnd() + rnd() - 1.5) / 1.5;
// 塊：中心・広がり・奥行き。粒は塊の中にガウス分布で散らばり、それぞれ小さく揺れる
const clumps = Array.from({ length: 13 }, () => {
  const z = 0.25 + rnd() * 0.75, n = 50 + Math.floor(rnd() * 70);
  return { x: rnd(), y: rnd(), z, s: 0.05 + rnd() * 0.08, w: rnd() * 6.28, hue: 168 + rnd() * 34,
    p: Array.from({ length: n }, () => ({ dx: gauss(), dy: gauss() * 0.7, w: rnd() * 6.28, r: 0.5 + rnd() * 1.3 })) };
});
const dust = Array.from({ length: 260 }, () => ({ x: rnd(), y: rnd(), z: 0.1 + rnd() * 0.9, w: rnd() * 6.28 }));
let mx = 0, my = 0, tmx = 0, tmy = 0;
addEventListener('pointermove', (e) => { tmx = e.clientX / W - 0.5; tmy = e.clientY / H - 0.5; }, { passive: true });
// 鼓動：1.2秒ごとに「トクン、トクン」（2つの山）
function beat(t) {
  const u = (t % 1.2) / 1.2;
  return Math.exp(-Math.pow((u - 0.08) / 0.045, 2)) + 0.65 * Math.exp(-Math.pow((u - 0.27) / 0.05, 2));
}
// 文字のある場所では粒を消し、外へ向かって少しずつ見せる（暗い表示はごく薄く残す）
function quiet(px, py) { const v = veil.at(px, py); return lightNow ? v : 0.07 + 0.93 * v; }
let lightNow = false, tStill = 0;
const t0 = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  if (D.hidden) return;
  const still = reduce.matches || !motionOn, light = D.documentElement.classList.contains('light');
  if (still && !dirty && light === lightNow) return;
  dirty = !still;
  // 止めているあいだは時間も止める（粒のまたたきも止まる）
  const t = still ? tStill : (tStill = (now - t0) / 1000);
  lightNow = light;
  veil.step(still);
  if (!still) { mx += (tmx - mx) * 0.03; my += (tmy - my) * 0.03; } // 止めているあいだは、指やマウスに合わせた動きも止める
  x.setTransform(DPR, 0, 0, DPR, 0, 0);
  const bt = beatOn && !still ? beat(t) : 0;
  const br = 0.5 + 0.5 * Math.sin(t * (2 * Math.PI / 10));
  const g = x.createLinearGradient(0, 0, 0, H);
  if (light) { g.addColorStop(0, '#fbfdfd'); g.addColorStop(0.6, `rgb(${238 - br * 4},${246 - br * 3},${246 - br * 2})`); g.addColorStop(1, `rgb(${226 - bt * 6},${240 - bt * 4},${240 - bt * 3})`); }
  else { g.addColorStop(0, `rgb(${6 + br * 4},${18 + br * 8},${30 + br * 10})`); g.addColorStop(0.6, `rgb(${8 + br * 6},${40 + br * 12},${56 + br * 12})`); g.addColorStop(1, `rgb(${10 + bt * 6},${58 + bt * 14},${66 + bt * 16})`); }
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  const fx = focus ? focus[0] : W / 2, fy = focus ? focus[1] : H * 0.42;
  const cx = fx - (still ? 0 : mx * 30), cy = fy - (still ? 0 : my * 20), M = Math.min(W, H);
  const rg = x.createRadialGradient(cx, cy, 0, cx, cy, M * (0.45 + 0.03 * bt + 0.02 * br));
  rg.addColorStop(0, light ? `rgba(120,200,205,${0.10 + 0.05 * bt})` : `rgba(150,235,240,${0.14 + 0.07 * bt})`); rg.addColorStop(1, 'rgba(40,120,140,0)');
  x.fillStyle = rg; x.fillRect(0, 0, W, H);
  const col = light ? (h, a) => `hsla(${h},45%,38%,${a})` : (h, a) => `hsla(${h},75%,88%,${a})`;
  // 遠くの細かな粒
  for (const m of dust) {
    const px = ((m.x - mx * 0.04 * m.z) % 1 + 1) % 1 * W, py = ((m.y - (still ? 0 : t * 0.003 * m.z) - my * 0.04 * m.z) % 1 + 1) % 1 * H;
    const a = (0.12 + 0.3 * m.z * (0.6 + 0.4 * Math.sin(t * 1.1 + m.w))) * quiet(px, py) * (light ? 0.7 : 1);
    x.fillStyle = col(185, a.toFixed(3)); const r = 0.5 + m.z; x.fillRect(px - r / 2, py - r / 2, r, r);
  }
  // 粒の塊：ゆっくり上へ漂い、呼吸のようにふくらんだりしぼんだりする
  for (const c of clumps) {
    const sp = still ? 0 : 0.004 + 0.01 * c.z;
    const yy = ((c.y - t * sp) % 1.3 + 1.3) % 1.3 - 0.15;
    const ccx = (c.x + Math.sin(t * 0.12 + c.w) * 0.03 - mx * 0.1 * c.z) * W, ccy = (yy - my * 0.06 * c.z) * H;
    const breath = 1 + 0.08 * Math.sin(t * (2 * Math.PI / 8) + c.w) + 0.05 * bt * c.z, sz = c.s * M * (0.6 + c.z) * breath;
    for (const q of c.p) {
      const wob = still ? 0 : Math.sin(t * 0.7 + q.w) * 0.08;
      const px = ccx + (q.dx + wob) * sz, py = ccy + (q.dy + Math.cos(t * 0.6 + q.w) * 0.06) * sz;
      const a = (0.18 + 0.5 * c.z) * (0.55 + 0.45 * Math.sin(t * 0.9 + q.w)) * quiet(px, py) * (light ? 0.75 : 1);
      if (a < 0.02) continue;
      x.fillStyle = col(c.hue, a.toFixed(3)); const r = q.r * (0.6 + c.z * 0.7); x.fillRect(px - r / 2, py - r / 2, r, r);
    }
  }
  // 鼓動の輪：線ではなく、細かな粒がつくる輪が中央から広がって消える（明るい表示では濃い青緑の粒で、はっきり見えるようにする）
  if (beatOn && !still) {
    for (let k = 0; k < 3; k++) {
      const u = ((t + k * 1.2) % 3.6) / 3.6, rr = M * (0.14 + u * 0.75), n = 150, ds = light ? 2.4 : 2;
      for (let i = 0; i < n; i++) {
        const ang = (i / n) * Math.PI * 2 + k, px = cx + Math.cos(ang) * rr, py = cy + Math.sin(ang) * rr * 0.62;
        const a = (light ? 0.62 : 0.48) * (1 - u) * (0.75 + 0.25 * bt) * quiet(px, py);
        if (a < 0.02) continue;
        x.fillStyle = light ? `hsla(186,65%,26%,${a.toFixed(3)})` : col(178, a.toFixed(3)); x.fillRect(px - ds / 2, py - ds / 2, ds, ds);
      }
    }
  }
}
if (x) requestAnimationFrame(frame); // 絵を描けないブラウザでは、背景なしで単語だけを出す
// 動きを減らす設定では、泡を止める（鼓動の波紋も出さない）

const startAt = readHash();
build();
if (startAt) { idx = Math.min(list.length, startAt) - 1; skipQuiet(); } // 番号つきのしおりから自動で始まるときも、つらい意味の語は飛ばす
else skipQuiet();
// 動きを減らす設定の人には、自動で次へ進まず一時停止から始める
if (reduce.matches) setPause(true);
show();
