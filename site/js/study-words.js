// 学び直しのことば（情報・セキュリティ／心理学）：用語のあとに説明が自動で出て次へ進むカードと、探せる一覧
// 背景は2D canvas。情報は「点の格子を信号が走る」、心理学は英単語のページと同じ光の粒の塊と鼓動の輪（紫の色違い）。外部の読み込み・保存・通信なし
const D = document, $ = (id) => D.getElementById(id);
const EN = D.documentElement.lang === 'en';
const SET = D.body.dataset.set === 'ps' ? 'ps' : 'it';
const DATA = (SET === 'ps' ? self.SW_PS : self.SW_IT) || {};
const KEYS = Object.keys(DATA).sort();
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const T = EN
  ? { none: 'No terms in this field', fail: 'The term data could not be loaded. Please reload the page.', of: ' / ', hits: (n) => n + (n === 1 ? ' term found' : ' terms found'), more: 'Show more', empty: 'No terms match.' }
  : { none: 'この分野には用語がありません', fail: '用語のデータを読み込めませんでした。ページを開き直してください。', of: ' / ', hits: (n) => n + ' 語が見つかりました', more: 'もっと見る', empty: '当てはまる用語がありません。' };

// ---- 並び ----
// 分野・順番ごとに、並びと見ていた位置をページの中だけで覚える（切り替えて戻ると、続きから。ブラウザには保存しない。2026-12-18）
let list = [], idx = 0, cur = '';
const mem = new Map();
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function rowsOf(key) { return (key === 'all' ? KEYS : [key]).flatMap((k) => (DATA[k] || []).map((r) => [k, r[1], r[2]])); }
function build() {
  if (cur) mem.set(cur, { list, idx });
  cur = $('swField').value + '|' + $('swOrder').value;
  const m = mem.get(cur);
  if (m) { list = m.list; idx = m.idx; return; }
  list = rowsOf($('swField').value);
  if ($('swOrder').value === 'shuffle') shuffle(list);
  idx = 0;
}
// 何番目から見るか：番号を入れて「この番号へ」。資料の順のときは、アドレスの # のあとに今の番号を入れる
// （ブックマークすると、次に開いたときもその番号から。ばらばらのときは並びが毎回変わるので、番号は入れない）
function writeHash() {
  const o = $('swOrder').value, p = new URLSearchParams({ f: $('swField').value, o });
  if (o === 'seq' && list.length) p.set('n', String(idx + 1));
  try { history.replaceState(null, '', '#' + p.toString()); } catch { /* 使えない環境では何もしない */ }
}
function readHash() {
  const p = new URLSearchParams(location.hash.slice(1));
  const f = p.get('f'), o = p.get('o'), n = parseInt(p.get('n') || '', 10);
  if (f && [...$('swField').options].some((op) => op.value === f)) $('swField').value = f;
  if (o === 'seq' || o === 'shuffle') $('swOrder').value = o;
  return o === 'seq' && n > 0 ? n : 0;
}

// ---- カード：英単語のページと同じく、用語が出て、少しあとに下へ説明が出て、自動で次へ進む ----
const term = $('swTerm'), desc = $('swDesc'), count = $('swCount'), tag = $('swTag');
let paused = false, timers = [];
function label(k) { const o = $('swField').querySelector(`option[value="${k}"]`); return o ? o.textContent : ''; }
function clearT() { timers.forEach(clearTimeout); timers = []; }
function show() {
  clearT();
  D.body.classList.remove('sw-open', 'sw-out');
  if (!list.length) {
    term.textContent = KEYS.length ? T.none : T.fail; term.classList.add('sw-err');
    desc.textContent = ''; tag.textContent = ''; count.textContent = ''; return;
  }
  term.classList.remove('sw-err');
  const [k, t, d] = list[idx];
  term.textContent = t; desc.textContent = d; tag.textContent = label(k);
  count.textContent = (idx + 1) + T.of + list.length;
  $('swNum').max = String(list.length);
  writeHash();
  term.classList.remove('sw-in'); void term.offsetWidth; term.classList.add('sw-in');
  pulse();
  const sec = parseFloat($('swSpeed').value) * 1000;
  // 説明は長さに合わせて少し長く見せる（短い説明は速さの設定どおり）
  const stay = sec + Math.max(0, d.length - 50) * (sec < 8000 ? 28 : 40);
  // 用語が見えてから説明を出す（止めているときも、用語より先に説明が見えないように、少し待つ）
  timers.push(setTimeout(() => D.body.classList.add('sw-open'), paused ? 900 : Math.max(1300, Math.min(2600, sec * 0.3))));
  if (paused) return;
  timers.push(setTimeout(() => D.body.classList.add('sw-out'), stay));
  timers.push(setTimeout(() => { idx = (idx + 1) % list.length; show(); }, stay + 900));
}
function go(d) { if (!list.length) return; idx = (idx + d + list.length) % list.length; show(); }
const pauseBtn = $('swPause');
function setPause(v) {
  paused = v;
  pauseBtn.setAttribute('aria-pressed', String(v));
  pauseBtn.textContent = v ? (EN ? 'Resume' : '再開') : (EN ? 'Pause' : '一時停止');
  D.querySelector('.sw-card').setAttribute('aria-live', v ? 'polite' : 'off'); // 自動で進む間は、読み上げを割り込ませない（英単語のページと同じ）
  if (v) { clearT(); D.body.classList.remove('sw-out'); D.body.classList.add('sw-open'); } else show();
}
pauseBtn.addEventListener('click', () => setPause(!paused));
const goNum = () => {
  const n = parseInt($('swNum').value, 10);
  if (!list.length || !Number.isFinite(n)) return;
  idx = Math.min(list.length, Math.max(1, n)) - 1;
  show();
};
$('swGo').addEventListener('click', goNum);
$('swNum').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); goNum(); } });
$('swPrev').addEventListener('click', () => go(-1));
$('swNext').addEventListener('click', () => go(1));
// 一覧を表示している間は、カードのタイマーを動かさない（見えないところで切り替えが続かないように）
const listing = () => !$('swList').hidden;
for (const id of ['swField', 'swOrder']) $(id).addEventListener('change', () => { build(); if (listing()) { clearT(); shown = 60; renderList(); } else show(); });
$('swSpeed').addEventListener('change', () => { if (!listing()) show(); });
D.addEventListener('keydown', (e) => {
  if (e.target.closest('select, input, textarea, dialog') || !$('swList').hidden) return;
  if (e.key === ' ') { if (e.target.closest('button, a')) return; e.preventDefault(); setPause(!paused); }
  else if (e.key === 'ArrowRight') go(1);
  else if (e.key === 'ArrowLeft') go(-1);
});
// 見ていない間（別のタブ・画面を消したとき）は進めない。戻ったら、今の語から続ける
D.addEventListener('visibilitychange', () => { if (paused || listing()) return; if (D.hidden) clearT(); else show(); });

// ---- 注意書きの×：その場で閉じるだけ（保存しないので、開き直すとまた出る） ----
const noteX = $('swNoteX');
if (noteX) noteX.addEventListener('click', () => { $('swNote').hidden = true; measure(); $('swModeCard').focus(); });

// ---- 一覧（探す）：文字は textContent で入れる。60語ずつ表示 ----
let shown = 60;
const listBox = $('swList'), q = $('swQ'), ul = $('swItems'), hits = $('swHits'), more = $('swMore');
const norm = (s) => s.normalize('NFKC').toLowerCase(); // 全角・半角・大文字・小文字の違いをそろえて探す
function renderList() {
  const words = norm(q.value).trim().split(/\s+/).filter(Boolean);
  const rows = rowsOf($('swField').value).filter(([, t, d]) => words.every((w) => norm(t + ' ' + d).includes(w)));
  hits.textContent = rows.length ? T.hits(rows.length) : (KEYS.length ? T.empty : T.fail);
  ul.replaceChildren(...rows.slice(0, shown).map(([k, t, d]) => {
    const li = D.createElement('li'), dt = D.createElement('p'), dd = D.createElement('p'), s = D.createElement('span');
    dt.className = 'sw-li-t'; dt.textContent = t; s.className = 'sw-li-k'; s.textContent = label(k); dt.append(s);
    dd.className = 'sw-li-d'; dd.textContent = d; li.append(dt, dd); return li;
  }));
  more.hidden = rows.length <= shown;
}
q.addEventListener('input', () => { shown = 60; renderList(); });
more.addEventListener('click', () => { shown += 60; renderList(); });
function mode(m) {
  const isList = m === 'list';
  listBox.hidden = !isList; $('swStage').hidden = isList; $('swCardCtrl').hidden = isList;
  $('swModeCard').setAttribute('aria-pressed', String(!isList)); $('swModeList').setAttribute('aria-pressed', String(isList));
  if (isList) { clearT(); shown = 60; renderList(); } else show();
  measure();
}
$('swModeCard').addEventListener('click', () => mode('card'));
$('swModeList').addEventListener('click', () => mode('list'));

// ---- 背景 ----
const cv = $('swSky'), x = cv && cv.getContext ? cv.getContext('2d') : null; // 使えない端末では背景だけを止める（用語のカードと一覧は使える）
let W = 0, H = 0, DPR = 1, kick = -10;
const veil = window.TomoshibiCalm ? window.TomoshibiCalm.create() : { set: () => false, step() {}, at: () => 1, fade() {} }; // 部品が届かなくても、用語は使えるように。 文字のまわりを、なめらかに静かにする（soft-calm.js）
const layer = D.createElement('canvas'), lx = layer.getContext('2d'); // 輪と波を描く、別の紙（文字の所をぼかしてから重ねる）
// 背景の動き：止めると、背景は止まった一枚の絵になる（動きを減らす設定のときと同じ。2026-12-18）
let motionOn = true;
const still = () => reduce.matches || !motionOn;
const motionBtn = $('swMotion');
if (motionBtn) motionBtn.addEventListener('click', () => {
  motionOn = !motionOn;
  motionBtn.setAttribute('aria-pressed', String(!motionOn));
  motionBtn.textContent = EN ? 'Motion: ' + (motionOn ? 'on' : 'off') : '背景の動き：' + (motionOn ? 'あり' : 'なし');
  draw(now);
});
// 波と輪の中心：用語のカードのまんなか（スマートフォン・横向きでも、文字のまわりに広がるように）
let focus = null;
function measure() {
  const calm = [];
  const cr = D.querySelector('.sw-card')?.getBoundingClientRect();
  focus = cr && cr.width && cr.bottom > 0 && cr.top < H ? [cr.left + cr.width / 2, cr.top + cr.height / 2] : null;
  for (const el of D.querySelectorAll('.sw-head h1, .sw-lead, .sw-card, .sw-ctrl, .sw-list, .sw-about, .sw-note')) {
    if (el.hidden) continue;
    const r = el.getBoundingClientRect();
    if (r.width && r.bottom > 0 && r.top < H) calm.push(el.classList.contains('sw-card') ? [r.left - 4, r.top - 4, r.right + 4, r.bottom + 4, Math.min(170, 70 + W * 0.09)] : [r.left - 8, r.top - 6, r.right + 8, r.bottom + 6, 60]);
  }
  if (veil.set(W, H, calm) && still()) draw(now);
}
function resize() {
  DPR = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight;
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR); measure();
  if (still()) draw(now);
}
addEventListener('resize', resize); addEventListener('scroll', measure, { passive: true });
setInterval(measure, 800);
// 文字のある場所では、背景をほとんど消し、外へ向かって少しずつ見せる（明るい表示では、文字の上は完全に消す）
function quiet(px, py, light) { const v = veil.at(px, py); return light ? v : 0.08 + 0.92 * v; }
let seed = 11;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const t0 = performance.now();
let now = 0;
function pulse() { kick = now; }

// 情報：格子の点と、格子の上を走る信号
const runners = Array.from({ length: 30 }, () => ({ x: rnd(), y: rnd(), h: rnd() < 0.5, v: 0.03 + rnd() * 0.05, d: rnd() < 0.5 ? 1 : -1, w: rnd() * 6.28 }));
function drawIT(t, light) {
  const g = x.createLinearGradient(0, 0, W, H);
  if (light) { g.addColorStop(0, '#f8fafd'); g.addColorStop(1, '#eaf0f7'); } else { g.addColorStop(0, '#060b18'); g.addColorStop(1, '#0b1730'); }
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  const S = W < 640 ? 26 : 34, cx = focus ? focus[0] : W / 2, cy = focus ? focus[1] : H * 0.42, age = still() ? 9 : t - kick;
  // 格子の点：中央からの四角い波（カードが変わったとき）で少し明るくなる
  for (let gy = S / 2; gy < H; gy += S) for (let gx = S / 2; gx < W; gx += S) {
    const q = quiet(gx, gy, light); if (!q) continue;
    const dist = Math.max(Math.abs(gx - cx), Math.abs(gy - cy) * 1.4), wave = age < 2.4 ? Math.max(0, 1 - Math.abs(dist - age * 420) / 60) * (1 - age / 2.4) : 0;
    const a = (light ? 0.3 : 0.2) + (light ? 0.55 : 0.55) * wave;
    x.fillStyle = light ? `rgba(40,80,140,${(a * q).toFixed(3)})` : `rgba(120,170,255,${(a * q).toFixed(3)})`;
    const r = (light ? 1.5 : 1.1) + wave * 1.6; x.fillRect(gx - r / 2, gy - r / 2, r, r);
  }
  // 信号：格子の線に沿って進み、短い尾を引く
  for (const s of runners) {
    const p = ((s.h ? s.x : s.y) + (still() ? 0 : t * s.v * s.d)) % 1, pos = ((p + 1) % 1);
    const lineX = Math.round((s.h ? s.y : s.x) * (s.h ? H : W) / S - 0.5) * S + S / 2;
    for (let k = 0; k < 14; k++) {
      const off = pos - s.d * k * 0.004, px = s.h ? ((off + 1) % 1) * W : lineX, py = s.h ? lineX : ((off + 1) % 1) * H;
      const q = quiet(px, py, light); if (!q) continue;
      const a = (1 - k / 14) * (light ? 0.85 : 0.75) * q * (0.7 + 0.3 * Math.sin(t * 2 + s.w));
      x.fillStyle = light ? `rgba(15,85,165,${a.toFixed(3)})` : `rgba(140,220,255,${a.toFixed(3)})`;
      const r = k ? (light ? 2 : 1.6) : (light ? 3.2 : 2.6); x.fillRect(px - r / 2, py - r / 2, r, r);
    }
  }
}

// 心理学：英単語のページと同じ描き方（光の粒の塊が漂い、ゆっくり呼吸し、鼓動にあわせて粒の輪が広がる）を、紫から薔薇色の色違いで
const gauss = () => (rnd() + rnd() + rnd() - 1.5) / 1.5;
const clumps = Array.from({ length: 13 }, () => {
  const z = 0.25 + rnd() * 0.75, n = 50 + Math.floor(rnd() * 70);
  return { x: rnd(), y: rnd(), z, s: 0.05 + rnd() * 0.08, w: rnd() * 6.28, hue: 262 + rnd() * 50,
    p: Array.from({ length: n }, () => ({ dx: gauss(), dy: gauss() * 0.7, w: rnd() * 6.28, r: 0.5 + rnd() * 1.3 })) };
});
const dust = Array.from({ length: 260 }, () => ({ x: rnd(), y: rnd(), z: 0.1 + rnd() * 0.9, w: rnd() * 6.28 }));
// 鼓動：1.2秒ごとに「トクン、トクン」（2つの山）
function beat(t) {
  const u = (t % 1.2) / 1.2;
  return Math.exp(-Math.pow((u - 0.08) / 0.045, 2)) + 0.65 * Math.exp(-Math.pow((u - 0.27) / 0.05, 2));
}
function drawPS(t, light) {
  const still = reduce.matches || !motionOn, bt = still ? 0 : beat(t), br = 0.5 + 0.5 * Math.sin(t * (2 * Math.PI / 10));
  const g = x.createLinearGradient(0, 0, 0, H);
  if (light) { g.addColorStop(0, '#fdfbfd'); g.addColorStop(0.6, `rgb(${244 - br * 3},${238 - br * 4},${246 - br * 2})`); g.addColorStop(1, `rgb(${238 - bt * 4},${228 - bt * 6},${242 - bt * 3})`); }
  else { g.addColorStop(0, `rgb(${18 + br * 6},${10 + br * 4},${32 + br * 10})`); g.addColorStop(0.6, `rgb(${36 + br * 10},${18 + br * 6},${58 + br * 12})`); g.addColorStop(1, `rgb(${52 + bt * 14},${24 + bt * 6},${66 + bt * 16})`); }
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  const cx = focus ? focus[0] : W / 2, cy = focus ? focus[1] : H * 0.42, M = Math.min(W, H);
  const rg = x.createRadialGradient(cx, cy, 0, cx, cy, M * (0.45 + 0.03 * bt + 0.02 * br));
  rg.addColorStop(0, light ? `rgba(190,150,210,${0.10 + 0.05 * bt})` : `rgba(225,180,245,${0.13 + 0.07 * bt})`); rg.addColorStop(1, 'rgba(120,60,140,0)');
  x.fillStyle = rg; x.fillRect(0, 0, W, H);
  const col = light ? (h, a) => `hsla(${h},40%,40%,${a})` : (h, a) => `hsla(${h},70%,88%,${a})`;
  for (const m of dust) {
    const px = m.x * W, py = ((m.y - (still ? 0 : t * 0.003 * m.z)) % 1 + 1) % 1 * H;
    const a = (0.12 + 0.3 * m.z * (0.6 + 0.4 * Math.sin(t * 1.1 + m.w))) * quiet(px, py, light) * (light ? 0.7 : 1);
    if (a < 0.02) continue;
    x.fillStyle = col(285, a.toFixed(3)); const r = 0.5 + m.z; x.fillRect(px - r / 2, py - r / 2, r, r);
  }
  for (const c of clumps) {
    const sp = still ? 0 : 0.004 + 0.01 * c.z;
    const yy = ((c.y - t * sp) % 1.3 + 1.3) % 1.3 - 0.15;
    const ccx = (c.x + (still ? 0 : Math.sin(t * 0.12 + c.w) * 0.03)) * W, ccy = yy * H;
    const breath = 1 + (still ? 0 : 0.08 * Math.sin(t * (2 * Math.PI / 8) + c.w)) + 0.05 * bt * c.z, sz = c.s * M * (0.6 + c.z) * breath;
    for (const q of c.p) {
      const wob = still ? 0 : Math.sin(t * 0.7 + q.w) * 0.08;
      const px = ccx + (q.dx + wob) * sz, py = ccy + (q.dy + (still ? 0 : Math.cos(t * 0.6 + q.w) * 0.06)) * sz;
      const a = (0.18 + 0.5 * c.z) * (0.55 + 0.45 * Math.sin(t * 0.9 + q.w)) * quiet(px, py, light) * (light ? 0.75 : 1);
      if (a < 0.02) continue;
      x.fillStyle = col(c.hue, a.toFixed(3)); const r = q.r * (0.6 + c.z * 0.7); x.fillRect(px - r / 2, py - r / 2, r, r);
    }
  }
  // 呼吸の輪と波紋（吉岡美術館「深呼吸の間」の考え方）：細い光の輪が4秒かけて広がり、6秒かけて縮む。
  // 一定の間隔で、輪から細い光の波が一つずつ外へこぼれ、ゆっくり薄れて消える。線は細く、外側にごく淡いにじみ。文字の上は、なめらかに消す
  const cyc = 10, ph = still ? 0.4 : (t % cyc) / cyc;
  const ease = (u) => u * u * (3 - 2 * u);
  const grow = ph < 0.4 ? ease(ph / 0.4) : 1 - ease((ph - 0.4) / 0.6);
  const R0 = M * (0.2 + 0.07 * grow), ry = 0.62;
  if (!lx) return; // 別の紙を作れない端末では、輪と波を出さないだけにする
  if (layer.width !== cv.width || layer.height !== cv.height) { layer.width = cv.width; layer.height = cv.height; }
  lx.setTransform(DPR, 0, 0, DPR, 0, 0); lx.clearRect(0, 0, W, H);
  const line = (r, a, w) => {
    if (a < 0.004) return;
    const rgb = light ? '120,70,150' : '242,214,255';
    lx.beginPath(); lx.ellipse(cx, cy, r, r * ry, 0, 0, Math.PI * 2);
    lx.strokeStyle = `rgba(${rgb},${(a * 0.16).toFixed(3)})`; lx.lineWidth = w * 9; lx.stroke();
    lx.strokeStyle = `rgba(${rgb},${(a * 0.4).toFixed(3)})`; lx.lineWidth = w * 3; lx.stroke();
    lx.strokeStyle = `rgba(${rgb},${a.toFixed(3)})`; lx.lineWidth = w; lx.stroke();
  };
  line(R0, (light ? 0.5 : 0.42) * (0.7 + 0.3 * grow), light ? 1.3 : 1);
  if (!still) {
    // 2.4秒ごと（鼓動2回ごと）に一つ、輪から外へ光の波。3本までを重ねて、7秒ほどかけてゆっくり消す（目が疲れない間隔）
    for (let k = 0; k < 3; k++) {
      const age = (t % 2.4) + k * 2.4, u = age / 7.2;
      if (u >= 1) continue;
      const r = R0 + M * 0.55 * (1 - Math.pow(1 - u, 2.2));
      line(r, (light ? 0.4 : 0.32) * Math.pow(1 - u, 1.6) * (0.6 + 0.4 * (1 - k / 3)), light ? 1.1 : 0.9);
    }
  }
  veil.fade(lx);
  x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(layer, 0, 0); x.restore();
}
function draw(t) {
  if (!x) return;
  x.setTransform(DPR, 0, 0, DPR, 0, 0);
  const light = D.documentElement.classList.contains('light');
  veil.step(still());
  (SET === 'ps' ? drawPS : drawIT)(t, light);
}
let drawnLight = null;
function frame(n) {
  requestAnimationFrame(frame);
  if (D.hidden) return;
  const light = D.documentElement.classList.contains('light');
  if (still() && light === drawnLight) return; // 動きを減らす設定や「背景の動き：なし」のときは、明るさを変えたときだけ描き直す
  drawnLight = light;
  if (!still()) now = (n - t0) / 1000;
  draw(now);
}
resize();
requestAnimationFrame(frame);
reduce.addEventListener('change', () => draw(now));

const startAt = readHash();
build();
if (startAt) idx = Math.min(list.length, startAt) - 1;
// 動きを減らす設定の人には、自動で次へ進まず一時停止から始める（「再開」や ← → で進められる）
if (reduce.matches) setPause(true);
show();
