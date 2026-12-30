// 吉岡美術館 静寂の棟 S-07 誰もいない駅
// 駅名が「ここ」の、夜のホーム。屋根の灯り、濡れた床に映る光、雨と夜気、駅名標、発車標、電光掲示板、ベンチ、自動販売機、忘れ物。
// だれも乗っていない電車が静かに来て、扉を開ける。乗ると、海や夜の街、観覧車の港など、三十の景色のどれかへ連れていってくれる（places.js・places-more.js）。帰りの電車は、いつでも「ここ」へ戻る。
// 何もしないで待っている人の前にだけ、灯りをつけた別の電車が止まり、窓の中のだれかが手をふって、ホームの灯りをひとつ増やしていく。
// この展示は「立ち止まる」「待っていい」「行き先は決めなくていい」「今夜はここにいていい」ためのもの。こわがらせる演出はしない。
// 2D の canvas だけで描く。外部の読み込み・保存・通信はない。HTML の文字列は差しこまない。点滅はしない
(function () {
  'use strict';
  const D = document, B = D.body, G = window;
  const EN = (D.documentElement.lang || '').toLowerCase().startsWith('en');
  const L = (ja, en) => (EN ? en : ja);
  const $ = (id) => D.getElementById(id);
  const cv = $('scene');
  if (!cv || !cv.getContext) return;
  const cx = cv.getContext('2d');
  if (!cx || !G.MuGrain || !G.StnPlaces) return;
  const reduce = !!(G.matchMedia && G.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const TAU = Math.PI * 2;
  const R = (a, b) => a + (b - a) * Math.random();
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
  function rng(seed) { let s = (seed * 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  const emit = (t, v) => { try { G.dispatchEvent(new CustomEvent('mu-demo', { detail: { t, v: v || 0 } })); } catch (e) { } };
  // 読み上げ用（#notice は画面には出ない）
  let noticeT = 0;
  function say(ja, en, ms) { const n = $('notice'); if (!n) return; n.textContent = L(ja, en); n.classList.add('on'); clearTimeout(noticeT); noticeT = setTimeout(() => n.classList.remove('on'), ms || 7000); }
  const SERIF = '"Hiragino Mincho ProN","Yu Mincho","Noto Serif JP",serif';
  const SANS = '"Hiragino Sans","Noto Sans JP","Yu Gothic UI",system-ui,sans-serif';
  const MG = G.MuGrain;
  const mk = (w, h) => { const c = D.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  const S = { W: 1, H: 1, T: 0, idle: 0, dpr: 1 };

  // ---------------- 言葉 ----------------
  const HERE = L('ここ', 'Here');
  const PL = G.StnPlaces, IDS = PL ? PL.LIST : [], NAME = (id) => PL.P[id].name[EN ? 1 : 0];
  const DEST = IDS.map(NAME);
  // 発車標の行き先は、少しずつ、やわらかな言葉に変わっていく
  const GENTLE = EN ? ['Slowly', 'Decide later', 'No need to choose', 'When you feel sleepy', 'When morning comes', 'Here, tonight', 'Whenever you like']
    : ['ゆっくり', 'あとで決める', 'まだ決めなくていい', 'ねむくなったら', '朝が来たら', '今夜はここ', 'いつでもいい'];
  const KIND = L('各停', 'Local'), ANY = L('いつでも', 'Anytime');
  const SIGN_SUB = EN ? ['Here', 'Here, tonight', 'Here is fine', 'You can stay here'] : ['ここ', '今夜は ここ', 'ここで いい', 'ここに いていい'];
  // 電光掲示板：ゆっくり流れる、責めない言葉
  const LED = EN ? [
    'Thank you for waiting with us tonight.',
    'The next train leaves whenever you decide.',
    'To the sea, to the city. Whenever you feel like it.',
    'You don’t have to choose a destination yet.',
    'You are welcome to stay out of the rain here.',
    'Tonight, you can stay right here.',
    'There are people who will listen. You can find them below.',
  ] : [
    '本日も　ご利用いただき　ありがとうございます',
    'つぎの電車は、あなたが決めたときに　出ます',
    '海へも、街へも。気が向いたら、どうぞ',
    '行き先は、まだ　決めなくていい',
    '雨やどりしていっても、いいですよ',
    '今夜は、ここにいていい',
    '話を聞いてくれる場所が、あります（画面の下に）',
  ];
  // 忘れ物と、それにまつわる、だれかの小さな記憶
  const ITEMS = [
    { k: 'umbrella', m: EN ? ['One rainy night, a stranger said “Come under,” and shared half an umbrella.', 'An umbrella I never gave back. If we meet again, I can return it then.']
      : ['雨の夜、知らない人が「入っていきなよ」と、傘を半分かしてくれた。', '返しそびれた傘。また会えたら、そのとき返せばいい。'] },
    { k: 'glove', m: EN ? ['Just one glove. The other is probably still warm in someone’s pocket.', 'My hands were cold, so we shared a pair, one glove each.']
      : ['片方だけの手袋。もう片方は、たぶん今も、だれかのポケットであたたかい。', '手が冷たいねと、一組を半分ずつ使った帰り道。'] },
    { k: 'crane', m: EN ? ['While we waited, the child beside me folded this crane and gave it to me.', 'A crane with crooked wings. It still looks like it could fly.']
      : ['待ち時間に、となりの子が折ってくれた鶴。', '羽の曲がった鶴。それでも、ちゃんと飛べそうな顔をしている。'] },
    { k: 'scarf', m: EN ? ['A scarf with uneven stitches. Clumsy kindness is still warm.', 'Someone wrapped this around my neck and said, “You look cold.”']
      : ['編み目のふぞろいなマフラー。不器用なやさしさも、ちゃんとあたたかい。', '「寒そうだね」と、首にかけてくれた人がいた。'] },
    { k: 'bear', m: EN ? ['A little bear from a key ring. A small sign of the way home.', 'Its ear is worn from being held whenever I felt uneasy.']
      : ['鍵についていた、小さなくま。帰り道の目じるし。', '不安なとき、いつもにぎっていたから、耳がすりへっている。'] },
  ];

  // ---------------- 配置 ----------------
  // 左上の題名と戻るボタンの、下のはし（画面の幅や文字の大きさで変わる）
  function uiTop() { const n = D.querySelector('.st-nav'), b = n ? n.getBoundingClientRect().bottom : 0; return clamp(b > 0 ? b + 12 : 118, S.W > 500 ? 130 : 112, 190); }
  function layout() {
    const W = S.W, H = S.H, mob = W < H * 0.8;
    const k = mob ? Math.min(W / 6.2, H / 11) : Math.min(W / 12.5, H / 7);
    const yP = mob ? H * 0.615 : H * 0.64, yC = mob ? H * 0.07 : H * 0.11;
    const fy = (f) => yP + f * (H - yP);
    const th = k * 2.0, tTop = yP - k * 0.05 - th, CL = k * 6.4;
    const Lo = { mob, k, yP, yC, fy, th, tTop, CL }, top = mob ? Math.max(uiTop(), yC + k * 0.32) : 0; // 縦長の画面では、題名と戻るリンクの下から
    // 縦長：上から 発車標・電光掲示板・駅名標 を、電車の屋根より上に順に収める。入りきらない分は高さを縮め、扉を看板でふさがない
    const g = mob ? k * 0.12 : 0, room = tTop + k * 0.1 - top - g * 2, u = clamp(room / (k * 3.05), 0.62, 1), hB = k * 1.3 * u, hL = k * 0.5 * Math.max(u, 0.8), hS = Math.max(k * 0.72, Math.min(k * 1.3, room - hB - hL));
    Lo.board = mob ? { x: W * 0.5 - k * 2.1, y: top, w: k * 4.2, h: hB } : { x: W * 0.3 - k * 2.1, y: yC + k * 0.22, w: k * 4.2, h: k * 1.3 };
    Lo.led = mob ? { x: W * 0.04, y: top + hB + g, w: W * 0.92, h: hL } : { x: W * 0.73 - k * 2.4, y: yC + k * 0.4, w: k * 4.8, h: k * 0.55 };
    if (!mob && H < 500) { // 横向きのスマホ：発車標と電光掲示板を、題名と戻るボタンの右に並べる（せまいときは、2つとも幅を縮める）
      const n = D.querySelector('.st-nav a:last-child'), t = D.querySelector('.st-title'), r = Math.min(W * 0.55, Math.max(n ? n.getBoundingClientRect().right : 0, t ? t.getBoundingClientRect().right : 0) + 16);
      if (r > Lo.board.x) {
        const room = W - 14 - r - 12, f = Math.min(1, room / (Lo.board.w + Lo.led.w));
        Lo.board.x = r; Lo.board.w *= Math.max(f, 0.74); Lo.led.x = r + Lo.board.w + 12; Lo.led.w = Math.max(60, Math.min(Lo.led.w, W - 14 - Lo.led.x));
      }
    }
    Lo.sign = mob ? { x: W * 0.5 - Math.min(k * 1.6, hS * 1.3), y: top + hB + hL + g * 2, w: Math.min(k * 3.2, hS * 2.6), h: hS, hang: true } : { x: Math.max(14, W * 0.115 - k * 1.55), y: fy(0.42) - k * 2.45, w: k * 3.1, h: k * 1.3, hang: false };
    Lo.bench = mob ? { cx: W * 0.4, y: fy(0.46), w: Math.min(k * 4.2, W * 0.66) } : { cx: W * 0.47, y: fy(0.6), w: k * 3.8 };
    Lo.vend = mob ? { cx: W * 0.86, base: fy(0.34), w: Math.min(k * 1.25, W * 0.2), h: k * 2.5 } : { cx: W * 0.85, base: fy(0.56), w: k * 1.55, h: k * 2.75 };
    Lo.pillars = mob ? [W * 0.05, W * 0.97] : [W * 0.215, W * 0.655];
    Lo.lamps = []; const n = mob ? 5 : 7; const mid = (n - 1) / 2;
    // 灯は、まんなかから外へ順にともる
    for (let j = 0; j < n; j++) { const i = Math.round(mid + (j % 2 ? -1 : 1) * Math.ceil(j / 2)); Lo.lamps.push((clamp(i, 0, n - 1) + 0.5) / n * W); }
    return Lo;
  }

  // ---------------- 状態 ----------------
  const SEEN = new Set(); let lastPlace = '';
  function init() {
    S.T = 0; S.idle = 0; S.rides = 0; S.ride = 0; S.wx = 1; S.wxT = 0; S.lit = 3; S.sits = 0; S.seat = 0;
    S.tr = null; S.gap = 2.5; S.special = 0; S.lastSpecial = -99; S.memo = null; S.cans = []; S.drop = null;
    S.signI = 0; S.signT = 0; S.cat = 0; S.flipT = 20; S.gi = 0; S.ledI = 0; S.ledX = null; S.helpOn = false;
    S.board = [[KIND, DEST[0], '23:41', 1], [KIND, DEST[2], '23:58', 1], [KIND, DEST[3], '0:12', 1]];
    S.place = null; S.auto = false; setTour(false); S.want = ''; S.lastShown = ''; const ds = $('dest'); if (ds) ds.value = ''; showBack(false);
    S.rip = []; S.motes = []; S.itemI = {};
    setHelp(false);
  }
  // 「自動でめぐる」：電車に乗り、景色を眺め、つぎの電車へ。三十の景色をひととおり（同じ所には二度行かない）まわったら、また最初から
  const STAY = 22; // 一つの景色にいる秒数
  function setTour(on) { S.tour = on; if (!on) S.auto = false; const b = $('tourBtn'); if (b) { b.textContent = on ? L('めぐるのをとめる', 'Stop the tour') : L('自動でめぐる', 'Auto tour'); b.setAttribute('aria-pressed', String(on)); } }
  function startTour() {
    setTour(true); if (paused) setPaused(false); if (S.place || S.ride) return;
    const t = S.tr; S.auto = true; if (!t) S.gap = 0; else if (t.sp) { if (t.st !== 'go') { t.st = 'go'; t.t = 0; } S.gap = 0; }
    say('自動でめぐります。三十の景色を順にまわります。', 'The tour has started. It visits all thirty places.', 6000);
  }
  function showBack(on) { const b = $('stnBack'); if (b) b.hidden = !on; B.classList.toggle('at-place', !!on); }
  // 行き先：選んでいればそこへ。おまかせなら、まだ降りていない所からひとつ。三十ぜんぶに降りたら、また最初から（つづけて同じ所にはならない）
  // SEEN＝このページを開いているあいだに降りた所（どこにも保存しない）。乗らずに見送った電車の行き先は、降りたことにしない
  function nextPlace(not) {
    if (S.want) return S.want;
    let a = IDS.filter((id) => !SEEN.has(id)); if (!a.length) { SEEN.clear(); a = IDS.slice(); }
    const b = a.filter((id) => id !== lastPlace && id !== not && id !== S.lastShown); if (b.length) a = b; else if (a.length > 1) a = a.filter((id) => id !== lastPlace);
    const id = a[Math.floor(Math.random() * a.length)]; S.lastShown = id; return id;
  }
  function goBack() { if (S.place && !S.place.out) { S.place.out = 0.001; emit('tick'); if (paused) { S.place = null; S.tr = { st: 'stop', t: 0, dx: 0, dest: HERE, sp: false, open: 0, back: 1 }; showBack(false); } } }
  function setHelp(on) { S.helpOn = on; const h = $('stnHelp'); if (h) { h.classList.toggle('on', !!on); if (h.offsetHeight) B.style.setProperty('--help-h', `${h.offsetHeight}px`); } }
  { const h = $('stnHelp'); if (h && window.ResizeObserver) new ResizeObserver(() => { if (h.offsetHeight) B.style.setProperty('--help-h', `${h.offsetHeight}px`); }).observe(h); } // 文字の大きさや画面の向きが変わったときも、高さをはかり直す // 「自動でめぐる」は、この案内が出ている間、その上へよける

  function newTrain() {
    const sp = !S.auto && S.idle > 24 && S.T - S.lastSpecial > 60, id = sp ? '' : nextPlace();
    if (sp) { S.lastSpecial = S.T; S.special++; emit('heal'); }
    S.tr = { st: 'come', t: 0, dx: -1, id, dest: sp ? L('ゆっくりで いい', 'Take your time') : NAME(id), sp, open: 0, wave: 0 };
  }
  function flipRow(i, dest, time) { const r = S.board[i]; r[4] = r[1]; r[5] = r[2]; r[1] = dest; if (time) r[2] = time; r[3] = 0; }

  // ---------------- 動き ----------------
  function update(dt) {
    S.T += dt; S.idle += dt;
    const Lo = S.Lo;
    // 天気：雨と、雨あがりの星空を、ゆっくりくり返す
    S.wxT += dt; if (S.wxT > (S.wx > 0.5 ? 48 : 60)) { S.wxT = 0; S.wxTarget = S.wx > 0.5 ? 0 : 1; }
    if (S.wxTarget != null) { S.wx += clamp(S.wxTarget - S.wx, -dt * 0.08, dt * 0.08); }
    if (S.wx > 0.2 && S.rip.length < 30 && Math.random() < dt * 14 * S.wx) S.rip.push({ x: Math.random() * S.W, y: lerp(Lo.yP + 4, S.H, Math.pow(Math.random(), 0.7)), t: 0 });
    for (const r of S.rip) r.t += dt; S.rip = S.rip.filter((r) => r.t < 1.6);
    // 光の粒（待っていると、ふえていく）
    const wantM = Math.min(40, Math.floor(6 + S.idle * 0.8)) * (1 - S.wx * 0.6);
    if (S.motes.length < wantM && Math.random() < dt * 3) S.motes.push({ x: Math.random() * S.W, y: lerp(Lo.yC + Lo.k, S.H * 0.95, Math.random()), t: 0, p: R(0, 9), life: R(7, 14) });
    for (const m of S.motes) m.t += dt; S.motes = S.motes.filter((m) => m.t < m.life);
    for (const r of S.board) if (r[3] < 1) r[3] = Math.min(1, r[3] + dt * 1.4);
    // 発車標：ときどき一行ずつ、やわらかな言葉に変わる
    S.flipT -= dt; if (S.flipT < 0) { S.flipT = 13; const i = S.gi % 3; flipRow(i, GENTLE[S.gi % GENTLE.length], S.gi > 2 ? ANY : null); S.gi++; emit('tick'); }
    if (S.signT > 0) S.signT -= dt;
    if (S.cat > 0) S.cat = Math.max(0, S.cat - dt);
    if (S.seat > 0) S.seat = Math.max(0, S.seat - dt * 0.12);
    if (S.memo) { S.memo.t += dt; if (S.memo.t > 9) S.memo = null; }
    if (S.drop) { S.drop.t += dt; if (S.drop.t > 1.4) { if (S.cans.length < 3) S.cans.push({ t: 0 }); S.drop = null; } }
    for (const c of S.cans) c.t += dt;
    // 電光掲示板
    const lw = Lo.led.w;
    if (S.ledX == null) S.ledX = lw;
    S.ledX -= dt * Lo.k * 0.75;
    if (S.ledX < -S.ledW - lw * 0.2) {
      S.ledI++;
      if (S.ledI >= LED.length - 1 && !S.helpOn && (S.T > 70 || S.special > 0)) { S.ledI = LED.length - 1; setHelp(true); }
      else if (S.ledI >= LED.length - 1 && !S.helpOn) S.ledI = 1;
      else if (S.ledI >= LED.length) S.ledI = 1;
      S.ledX = lw;
    }
    // 乗っている間
    if (S.ride) {
      S.ride += dt;
      if (S.ride > 8.2) arrive();
      return;
    }
    // 行き先の景色の中にいる間。帰りの電車は、いつでも出る
    if (S.place) {
      const p = S.place; p.t += dt; if (S.tour && !p.out && p.t > STAY) goBack(); if (p.out) { p.out += dt; if (p.out > 1.6) { S.place = null; S.tr = { st: 'stop', t: 0, dx: 0, dest: HERE, sp: false, open: 0, back: 1 }; showBack(false); emit('loop'); say(`「${HERE}」に帰ってきました。`, `Back at “${HERE}”.`, 5000); } }
      return;
    }
    // 電車
    if (!S.tr) { S.gap -= dt; if (S.gap < 0) newTrain(); return; }
    const t = S.tr; t.t += dt;
    const Tc = t.sp ? 9 : S.auto ? 6.5 : 7; // 呼んだ電車も、窓の明かりが速く流れて点滅のように見えない速さにする
    if (t.st === 'come') { const u = clamp(t.t / Tc, 0, 1); t.dx = -(1 - (1 - Math.pow(1 - u, 3))); if (u >= 1) { t.dx = 0; t.st = 'stop'; t.t = 0; } }
    else if (t.st === 'stop') { if (t.t > 0.8) { t.st = t.sp ? 'wait' : 'open'; t.t = 0; if (!t.sp) emit('tick'); } }
    else if (t.st === 'open') { t.open = clamp(t.t / 1.3, 0, 1); if (S.auto && t.open > 0.95) board(); if (t.t > 10) { t.st = 'close'; t.t = 0; } }
    else if (t.st === 'close') { t.open = 1 - clamp(t.t / 1.3, 0, 1); if (t.t > 2) { t.st = 'go'; t.t = 0; } }
    else if (t.st === 'wait') { t.wave = t.t; if (t.t > 13) { t.st = 'go'; t.t = 0; } }
    else if (t.st === 'go') {
      const u = t.t / 8; t.dx = Math.pow(u, 2.2);
      if (u >= 1) { if (t.sp) { if (S.lit < Lo.lamps.length) { S.lit++; S.litT = S.T; } flipRow(2, L('あなたの電車', 'Your train'), ANY); emit('heal'); } S.tr = null; S.gap = S.auto ? 0.2 : R(5, 9); }
    }
  }

  // ---------------- 触れる ----------------
  function hitTest(x, y) {
    const hs = S.hits || []; for (let i = hs.length - 1; i >= 0; i--) { const h = hs[i]; if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h.id; }
    return null;
  }
  function arrive() { const id = S.rideId; S.ride = 0; S.tr = null; lastPlace = id; SEEN.add(id); if (SEEN.size >= IDS.length) SEEN.clear(); S.want = ''; { const ds = $('dest'); if (ds) ds.value = ''; } S.place = { id, t: 0 }; showBack(true); emit('heal'); say(`${NAME(id)}に着きました。${PL.P[id].line[0]}「駅にもどる」で、いつでも帰れます。`, `You have arrived: ${NAME(id)}. ${PL.P[id].line[1]} Press “Back to the station” whenever you like.`, 12000); }
  function board() {
    const t = S.tr; if (!t || t.st !== 'open' || t.open < 0.6 || S.ride) return false;
    S.ride = 0.01; S.rides++; S.rideId = S.want || (t.id && !t.back && t.id !== lastPlace && !SEEN.has(t.id) ? t.id : nextPlace()); S.rideDest = NAME(S.rideId); S.auto = !!S.tour; emit('tap'); if (paused) arrive();
    return true;
  }
  function tap(x, y) {
    if (S.ride) return;
    if (S.place) { if (!S.place.out) PL.tap(S.place.id, x, y, S.W, S.H, S.T); return; }
    const id = hitTest(x, y);
    if (id && id.startsWith('item:')) {
      const i = +id.slice(5), it = ITEMS[i]; const n = S.itemI[i] || 0; S.itemI[i] = n + 1;
      S.memo = { i, text: it.m[n % it.m.length], t: 0 }; emit('tap'); return;
    }
    if (id === 'bench') { S.sits++; S.seat = 1; if (S.lit < S.Lo.lamps.length) { S.lit++; S.litT = S.T; } S.cat = 3; emit('heal'); return; }
    if (id === 'cat') { S.cat = 4; emit('tap'); return; }
    if (id === 'vend') { if (!S.drop) { S.drop = { t: 0 }; emit('tick'); } return; }
    if (id === 'sign') { S.signI = (S.signI + 1) % SIGN_SUB.length; S.signT = 1; emit('tap'); return; }
    if (id === 'board') { flipRow(S.gi % 3, GENTLE[S.gi % GENTLE.length], S.gi > 2 ? ANY : null); S.gi++; S.flipT = 13; emit('tick'); return; }
    if (id === 'train') { if (S.tr && S.tr.sp) { S.tr.wave = Math.max(S.tr.wave, 0); S.tr.big = 2.5; emit('heal'); return; } if (board()) return; }
  }

  // ---------------- 描く：部品 ----------------
  function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function glow(c, x, y, rad, col, a) { const g = c.createRadialGradient(x, y, 0, x, y, rad); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(0.35, `rgba(${col},${(a * 0.35).toFixed(3)})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(x - rad, y - rad, rad * 2, rad * 2); }
  function wrap(c, text, maxW) {
    const out = []; let line = '';
    const toks = EN ? text.split(/(\s+)/) : Array.from(text);
    for (const tk of toks) { const t2 = line + tk; if (c.measureText(t2).width > maxW && line.trim()) { out.push(line.trim()); line = tk.trim() ? tk : ''; } else line = t2; }
    if (line.trim()) out.push(line.trim()); return out;
  }

  // 遠景（空・丘・町の灯・柵）は大きさが変わったときだけ描く
  function makeBack() {
    const { W, H } = S, Lo = S.Lo, dp = S.dpr, cv0 = mk(W * dp, H * dp), c = cv0.getContext('2d');
    c.setTransform(dp, 0, 0, dp, 0, 0);
    const g = c.createLinearGradient(0, 0, 0, Lo.yP);
    g.addColorStop(0, '#0a1034'); g.addColorStop(0.45, '#1e2464'); g.addColorStop(0.78, '#5a3c86'); g.addColorStop(1, '#c8708a');
    c.fillStyle = g; c.fillRect(0, 0, W, Lo.yP + 2);
    const r = rng(77);
    // 遠い町のにじみ
    glow(c, W * 0.7, Lo.yP - Lo.k * 1.4, Lo.k * 5, '255,170,120', 0.12);
    glow(c, W * 0.2, Lo.yP - Lo.k * 1.2, Lo.k * 4, '200,150,220', 0.08);
    // 丘
    for (let layer = 0; layer < 2; layer++) {
      c.beginPath(); c.moveTo(0, Lo.yP);
      const base = Lo.yP - Lo.k * (layer ? 0.9 : 1.5);
      for (let x = 0; x <= W; x += 8) c.lineTo(x, base - Math.sin(x / W * 5 + layer * 2) * Lo.k * 0.25 - Math.sin(x / W * 13 + layer) * Lo.k * 0.08);
      c.lineTo(W, Lo.yP); c.closePath(); c.fillStyle = layer ? '#1e2048' : '#35306a'; c.fill();
    }
    // 丘の家の灯
    for (let i = 0; i < 190; i++) {
      const x = r() * W, y = Lo.yP - Lo.k * (0.3 + r() * 1.0), s = 0.8 + r() * 1.4;
      glow(c, x, y, s * 5, '255,196,130', 0.25 + r() * 0.2);
      c.fillStyle = `rgba(255,226,170,${(0.6 + r() * 0.4).toFixed(2)})`; c.fillRect(x - s * 0.5, y - s * 0.5, s, s);
    }
    // 線路の向こうの柵と草
    c.fillStyle = '#121220'; c.fillRect(0, Lo.yP - Lo.k * 0.35, W, Lo.k * 0.35);
    c.strokeStyle = 'rgba(120,120,150,0.35)'; c.lineWidth = 1;
    for (let x = 0; x < W; x += Lo.k * 0.6) { c.beginPath(); c.moveTo(x, Lo.yP - Lo.k * 0.62); c.lineTo(x, Lo.yP - Lo.k * 0.3); c.stroke(); }
    c.beginPath(); c.moveTo(0, Lo.yP - Lo.k * 0.55); c.lineTo(W, Lo.yP - Lo.k * 0.55); c.stroke();
    c.fillStyle = 'rgba(40,52,48,0.9)';
    for (let i = 0; i < W / 3; i++) { const x = r() * W, h = Lo.k * (0.1 + r() * 0.25); c.fillRect(x, Lo.yP - Lo.k * 0.3 - h, 1, h); }
    // 遠いほうのレール
    const rl = c.createLinearGradient(0, 0, W, 0); rl.addColorStop(0, 'rgba(200,200,230,0.15)'); rl.addColorStop(0.5, 'rgba(255,220,190,0.45)'); rl.addColorStop(1, 'rgba(200,200,230,0.15)');
    c.fillStyle = rl; c.fillRect(0, Lo.yP - Lo.k * 0.12, W, 1.2);
    S.back = cv0;
    // 屋根（梁・天井）
    const rf = mk(W * dp, (Lo.yC + Lo.k * 0.3) * dp), x = rf.getContext('2d'); x.setTransform(dp, 0, 0, dp, 0, 0);
    const rg = x.createLinearGradient(0, 0, 0, Lo.yC); rg.addColorStop(0, '#0e0c20'); rg.addColorStop(1, '#3a2c48');
    x.fillStyle = rg; x.fillRect(0, 0, W, Lo.yC);
    for (let i = 0; i < 14; i++) { const y = Lo.yC * (i / 14); x.fillStyle = `rgba(255,220,180,${(0.012 + i * 0.002).toFixed(3)})`; x.fillRect(0, y, W, 1); }
    const eg = x.createLinearGradient(0, Lo.yC - Lo.k * 0.18, 0, Lo.yC + Lo.k * 0.1); eg.addColorStop(0, '#2b2836'); eg.addColorStop(0.6, '#4a4252'); eg.addColorStop(1, 'rgba(30,26,36,0)');
    x.fillStyle = eg; x.fillRect(0, Lo.yC - Lo.k * 0.18, W, Lo.k * 0.28);
    S.roof = rf;
    // 床のタイル（奥へ向かってすぼまる）
    const fl = mk(W * dp, (H - Lo.yP + 2) * dp), f = fl.getContext('2d'); f.setTransform(dp, 0, 0, dp, 0, -Lo.yP * dp);
    const fg = f.createLinearGradient(0, Lo.yP, 0, H); fg.addColorStop(0, '#4a4070'); fg.addColorStop(0.3, '#332e58'); fg.addColorStop(1, '#1a1838');
    f.fillStyle = fg; f.fillRect(0, Lo.yP, W, H - Lo.yP);
    const vx = W * 0.5, vy = Lo.yP - Lo.k * 4;
    f.strokeStyle = 'rgba(160,160,190,0.07)'; f.lineWidth = 1;
    for (let i = 1; i < 12; i++) { const y = lerp(Lo.yP, H, Math.pow(i / 12, 1.6)); f.beginPath(); f.moveTo(0, y); f.lineTo(W, y); f.stroke(); }
    for (let i = -16; i <= 16; i++) { const xb = vx + i * Lo.k * 1.1; f.beginPath(); f.moveTo(lerp(vx, xb, (Lo.yP - vy) / (H - vy)), Lo.yP); f.lineTo(xb, H); f.stroke(); }
    // 奥のふち（ホームの縁石）
    const lg = f.createLinearGradient(0, Lo.yP, 0, Lo.yP + Lo.k * 0.14); lg.addColorStop(0, '#77727e'); lg.addColorStop(1, 'rgba(60,58,70,0)');
    f.fillStyle = lg; f.fillRect(0, Lo.yP, W, Lo.k * 0.14);
    for (let i = 0; i < 400; i++) { f.fillStyle = `rgba(255,255,255,${(r() * 0.035).toFixed(3)})`; f.fillRect(r() * W, lerp(Lo.yP, H, r()), 1.5, 1.5); }
    S.floor = fl;
    // 軒先から垂れる、藤の花
    const wi = mk(W * dp, Lo.k * 2.2 * dp), v = wi.getContext('2d'); v.setTransform(dp, 0, 0, dp, 0, 0);
    for (let i = 0, n = Math.ceil(W / (Lo.k * 0.17)); i < n; i++) { const x = (i + r() * 0.8) * W / n, dn = 0.45 + 0.55 * Math.sin(x / Lo.k * 0.9 + 1) * Math.sin(x / Lo.k * 0.37), l = Lo.k * (0.28 + 1.15 * r() * Math.max(0.12, dn)), pk = r() < 0.24; for (let j = 0, m = Math.round(l / Lo.k * 95); j < m; j++) { const t = j / m, w = Lo.k * 0.115 * Math.pow(1 - t, 0.7) + 1; v.globalAlpha = 0.9; v.fillStyle = (pk ? ['#ffd0e4', '#f4a0c8', '#d878b0'] : ['#d8c4ff', '#a484ec', '#7a5cd0', '#f0e4ff'])[Math.floor(r() * (pk ? 3 : 4))]; v.beginPath(); v.ellipse(x + (r() + r() - 1) * w, t * l, Lo.k * (0.014 + 0.018 * r()), Lo.k * (0.012 + 0.014 * r()), r() * 3, 0, TAU); v.fill(); } for (let j = 0; j < 7; j++) { v.fillStyle = ['#6a9a6a', '#8abf7c', '#4a7a5c'][j % 3]; v.beginPath(); v.ellipse(x + (r() - 0.5) * Lo.k * 0.3, r() * Lo.k * 0.1, Lo.k * 0.06, Lo.k * 0.022, r() * 3, 0, TAU); v.fill(); } }
    v.globalAlpha = 1; S.wis = wi;
    for (const o of [cv0, rf, fl, wi]) MG.bake(o, { n: 0.8, base: 0.8, amp: 1.3, hue: 0.12, star: 1.2 });
  }

  function drawSky(c) {
    const { W } = S, Lo = S.Lo, k = Lo.k;
    c.drawImage(S.back, 0, 0, W, S.H);
    // 雨のあいだは雲、雨あがりは星と月
    const clear = 1 - S.wx;
    if (clear > 0.02) {
      const r = rng(5);
      for (let i = 0; i < 120; i++) { const x = r() * W, y = Lo.yC + r() * (Lo.yP - Lo.yC - k * 1.6), a = clear * (0.25 + 0.5 * r()) * (0.7 + 0.3 * Math.sin(S.T * (0.3 + r() * 0.5) + i)); c.fillStyle = `rgba(235,235,255,${a.toFixed(3)})`; c.fillRect(x, y, r() < 0.1 ? 1.8 : 1.1, r() < 0.1 ? 1.8 : 1.1); }
      const mx = Lo.mob ? W * 0.84 : W * 0.88, my = Lo.mob ? Lo.yC + k * 3.2 : Lo.yC + k * 1.6, mr = k * 0.34;
      glow(c, mx, my, mr * 6, '230,226,255', 0.18 * clear);
      c.save(); c.globalAlpha = clear; c.fillStyle = '#f4efe0'; c.beginPath(); c.arc(mx, my, mr, 0, TAU); c.fill();
      c.fillStyle = '#0f1430'; c.beginPath(); c.arc(mx + mr * 0.42, my - mr * 0.18, mr * 0.92, 0, TAU); c.fill(); c.restore();
    }
    if (S.wx > 0.02) {
      const r = rng(9);
      for (let i = 0; i < 9; i++) {
        const x = ((r() * 1.4 - 0.2) * W + S.T * k * 0.05 * (0.5 + r())) % (W * 1.4) - W * 0.2, y = Lo.yC + r() * (Lo.yP - Lo.yC) * 0.5, s = k * (1.6 + r() * 2.2);
        const g = c.createRadialGradient(x, y, 0, x, y, s); g.addColorStop(0, `rgba(70,66,96,${(0.45 * S.wx).toFixed(3)})`); g.addColorStop(1, 'rgba(70,66,96,0)');
        c.fillStyle = g; c.beginPath(); c.ellipse(x, y, s * 1.6, s * 0.6, 0, 0, TAU); c.fill();
      }
    }
  }

  // 電車の一両
  function drawCar(c, x, y, L0, th, t, ci, ncars) {
    const k = S.Lo.k, sp = t.sp;
    // 屋根の上の灯り（特別な電車だけ）
    const body = c.createLinearGradient(0, y, 0, y + th);
    if (sp) { body.addColorStop(0, '#3a4675'); body.addColorStop(0.4, '#25305a'); body.addColorStop(1, '#121833'); }
    else { body.addColorStop(0, '#d9b98e'); body.addColorStop(0.6, '#a87c5a'); body.addColorStop(0.61, '#2f7f8e'); body.addColorStop(0.8, '#1f5a74'); body.addColorStop(1, '#173a56'); }
    const front = ci === ncars - 1, back = ci === 0;
    c.save();
    c.beginPath();
    const rN = th * 0.22;
    c.moveTo(x + (back ? rN : 2), y); c.lineTo(x + L0 - (front ? rN * 1.6 : 2), y);
    if (front) c.quadraticCurveTo(x + L0, y, x + L0, y + rN * 1.8); else c.lineTo(x + L0, y);
    c.lineTo(x + L0, y + th); c.lineTo(x, y + th);
    if (back) { c.lineTo(x, y + rN); c.quadraticCurveTo(x, y, x + rN, y); } else c.lineTo(x, y);
    c.closePath(); c.fillStyle = body; c.fill();
    c.clip();
    // 屋根のかげ
    const rg = c.createLinearGradient(0, y, 0, y + th * 0.1); rg.addColorStop(0, 'rgba(0,0,0,0.35)'); rg.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = rg; c.fillRect(x, y, L0, th * 0.1);
    // 帯
    if (sp) { c.fillStyle = 'rgba(232,196,120,0.85)'; c.fillRect(x, y + th * 0.64, L0, Math.max(1, th * 0.012)); c.fillRect(x, y + th * 0.69, L0, Math.max(1, th * 0.006)); }
    else { const bg = c.createLinearGradient(0, y + th * 0.62, 0, y + th * 0.72); bg.addColorStop(0, '#e8a860'); bg.addColorStop(0.16, '#e8a860'); bg.addColorStop(0.17, '#3aa0a8'); bg.addColorStop(1, '#2a7f90'); c.fillStyle = bg; c.fillRect(x, y + th * 0.62, L0, th * 0.1); c.fillStyle = 'rgba(255,255,255,0.4)'; c.fillRect(x, y + th * 0.735, L0, 1); }
    // 窓と扉
    const doors = [0.17, 0.5, 0.83], dw = k * 0.95, wy = y + th * 0.17, wh = th * 0.38;
    const interior = (ix, iw, iy, ih) => {
      const ig = c.createLinearGradient(0, iy, 0, iy + ih); ig.addColorStop(0, sp ? '#ffe2a8' : '#fff4dc'); ig.addColorStop(1, sp ? '#e8a868' : '#f2d6a4');
      c.fillStyle = ig; c.fillRect(ix, iy, iw, ih);
      // 向かいの座席と、つり革
      c.fillStyle = sp ? 'rgba(120,60,60,0.55)' : 'rgba(60,110,120,0.55)'; c.fillRect(ix, iy + ih * 0.72, iw, ih * 0.28);
      c.strokeStyle = 'rgba(120,100,80,0.45)'; c.lineWidth = 1;
      for (let s = ix + 6; s < ix + iw - 4; s += k * 0.32) { c.beginPath(); c.moveTo(s, iy); c.lineTo(s, iy + ih * 0.22); c.stroke(); c.beginPath(); c.arc(s, iy + ih * 0.26, k * 0.05, 0, TAU); c.stroke(); }
      c.fillStyle = 'rgba(255,255,255,0.7)'; c.fillRect(ix, iy + 1, iw, Math.max(1, ih * 0.03));
    };
    let prev = x + k * 0.25;
    doors.forEach((d, di) => {
      const dx = x + L0 * d - dw / 2;
      // 窓（扉と扉の間）
      if (dx - prev > k * 0.5) {
        const w0 = dx - prev - k * 0.3, n = w0 > k * 2.4 ? 2 : 1, gap = k * 0.14, ww = (w0 - gap * (n - 1)) / n;
        for (let i = 0; i < n; i++) {
          const wx = prev + k * 0.15 + i * (ww + gap);
          c.save(); rr(c, wx, wy, ww, wh, k * 0.06); c.clip(); interior(wx, ww, wy, wh);
          // だれかが手をふる窓（特別な電車の、まんなかの車両）
          if (sp && ci === 1 && di === 1 && i === 0) {
            const px = wx + ww * 0.5, py = wy + wh * 0.62, s = wh * 0.32;
            c.fillStyle = 'rgba(150,96,84,0.9)'; c.beginPath(); c.ellipse(px, py + s * 0.95, s * 0.75, s * 0.7, 0, Math.PI, TAU); c.fill();
            c.fillStyle = 'rgba(238,196,160,0.95)'; c.beginPath(); c.arc(px, py, s * 0.42, 0, TAU); c.fill();
            c.fillStyle = 'rgba(90,60,52,0.9)'; c.beginPath(); c.arc(px, py - s * 0.08, s * 0.44, Math.PI * 1.05, Math.PI * 1.95); c.fill();
            c.fillStyle = 'rgba(238,196,160,0.95)';
            const wv = Math.sin((t.wave || 0) * (t.big ? 7 : 4)) * (t.big ? 0.7 : 0.45);
            c.save(); c.translate(px + s * 0.55, py + s * 0.5); c.rotate(-0.5 + wv); c.fillRect(-s * 0.1, -s * 1.1, s * 0.2, s * 1.1); c.beginPath(); c.arc(0, -s * 1.12, s * 0.15, 0, TAU); c.fill(); c.restore();
          }
          c.restore();
          const gl = c.createLinearGradient(wx, wy, wx + ww, wy + wh); gl.addColorStop(0, 'rgba(255,255,255,0.18)'); gl.addColorStop(0.3, 'rgba(255,255,255,0)'); gl.addColorStop(0.7, 'rgba(255,255,255,0)'); gl.addColorStop(1, 'rgba(255,255,255,0.08)');
          c.fillStyle = gl; c.fillRect(wx, wy, ww, wh);
          c.strokeStyle = sp ? 'rgba(232,196,120,0.6)' : 'rgba(90,96,110,0.7)'; c.lineWidth = 1; rr(c, wx, wy, ww, wh, k * 0.06); c.stroke();
        }
      }
      prev = dx + dw;
      // 扉
      const op = t.open || 0, slide = op * dw * 0.48;
      c.save(); c.beginPath(); c.rect(dx, y + th * 0.08, dw, th * 0.92); c.clip();
      if (op > 0) interior(dx, dw, y + th * 0.08, th * 0.92);
      for (const sgn of [-1, 1]) {
        const lx = sgn < 0 ? dx - slide : dx + dw / 2 + slide;
        const dg = c.createLinearGradient(lx, 0, lx + dw / 2, 0); dg.addColorStop(0, sp ? '#2d3866' : '#b88e68'); dg.addColorStop(1, sp ? '#202a50' : '#8f6648');
        c.fillStyle = dg; c.fillRect(lx, y + th * 0.08, dw / 2, th * 0.92);
        c.save(); rr(c, lx + dw * 0.08, y + th * 0.17, dw * 0.34, th * 0.36, k * 0.04); c.clip(); interior(lx + dw * 0.08, dw * 0.34, y + th * 0.17, th * 0.36); c.restore();
        c.strokeStyle = 'rgba(70,74,86,0.6)'; c.strokeRect(lx + 0.5, y + th * 0.08, dw / 2 - 1, th * 0.92);
      }
      c.restore();
      // 行き先（まんなかの扉の上）
      if (di === 1) {
        const pw = k * 1.5, ph = th * 0.075, px = dx + dw / 2 - pw / 2, py = y + th * 0.035;
        c.fillStyle = '#0b0b10'; c.fillRect(px, py, pw, ph);
        c.font = `${Math.round(ph * 0.82)}px ${SANS}`; c.textAlign = 'center'; c.textBaseline = 'middle';
        let fs = ph * 0.82; while (c.measureText(t.dest).width > pw * 0.92 && fs > 6) { fs -= 0.5; c.font = `${fs}px ${SANS}`; }
        c.fillStyle = sp ? '#ffd890' : '#ff9a3c'; c.fillText(t.dest, px + pw / 2, py + ph * 0.55);
      }
    });
    // 車体のつや
    const sh = c.createLinearGradient(0, y, 0, y + th); sh.addColorStop(0.08, 'rgba(255,255,255,0)'); sh.addColorStop(0.12, `rgba(255,236,210,${sp ? 0.08 : 0.16})`); sh.addColorStop(0.16, 'rgba(255,255,255,0)');
    c.fillStyle = sh; c.fillRect(x, y, L0, th);
    c.restore();
    // 前の灯（まぶしくしない）と、うしろの小さな赤い灯
    if (front) glow(c, x + L0 - k * 0.15, y + th * 0.72, k * 0.6, '255,236,200', 0.35);
    if (back) glow(c, x + k * 0.12, y + th * 0.72, k * 0.35, '255,90,80', 0.35);
    // 特別な電車：屋根に並ぶ小さな灯
    if (sp) for (let i = 0; i < 6; i++) { const lx = x + L0 * (i + 0.5) / 6, ly = y - k * 0.12 + Math.sin(S.T * 1.3 + i + ci) * k * 0.02; c.strokeStyle = 'rgba(200,180,140,0.5)'; c.beginPath(); c.moveTo(lx, y); c.lineTo(lx, ly); c.stroke(); glow(c, lx, ly, k * 0.35, '255,206,130', 0.55); c.fillStyle = '#ffe6b0'; c.beginPath(); c.arc(lx, ly, k * 0.05, 0, TAU); c.fill(); }
  }

  function trainLeft(t) { const Lo = S.Lo, tl = Lo.CL * 3 + Lo.k * 0.4; const stop = S.W / 2 - tl / 2; return stop + t.dx * (S.W + tl + Lo.k); }
  function drawTrain(c) {
    const t = S.tr; if (!t) return;
    const Lo = S.Lo, x0 = trainLeft(t);
    for (let i = 0; i < 3; i++) {
      const x = x0 + i * (Lo.CL + Lo.k * 0.2);
      if (x > S.W + 10 || x + Lo.CL < -10) continue;
      drawCar(c, x, Lo.tTop, Lo.CL, Lo.th, t, i, 3);
      if (i < 2) { c.fillStyle = '#1c1c24'; c.fillRect(x + Lo.CL, Lo.tTop + Lo.th * 0.12, Lo.k * 0.2, Lo.th * 0.88); }
    }
    if (t.st === 'stop' || t.st === 'open' || t.st === 'close' || t.st === 'wait') S.hits.push({ id: 'train', x: Math.max(0, x0), y: Lo.tTop, w: Math.min(S.W, Lo.CL * 3), h: Lo.th });
  }
  // 電車の窓・扉の光が、濡れた床に映る
  function drawReflections(c) {
    const Lo = S.Lo, t = S.tr, k = Lo.k, wet = 0.45 + 0.55 * S.wx;
    if (t && !S.ride) {
      const x0 = trainLeft(t);
      for (let i = 0; i < 3; i++) {
        const x = x0 + i * (Lo.CL + k * 0.2);
        const g = c.createLinearGradient(0, Lo.yP, 0, Lo.yP + k * 1.6);
        g.addColorStop(0, `rgba(255,214,150,${(0.16 * wet).toFixed(3)})`); g.addColorStop(1, 'rgba(255,214,150,0)');
        c.fillStyle = g; c.fillRect(x + k * 0.3, Lo.yP, Lo.CL - k * 0.6, k * 1.6);
        // 扉が開いていると、光が床にこぼれる
        if (t.open > 0.05) for (const d of [0.17, 0.5, 0.83]) {
          const dx = x + Lo.CL * d, w = k * 0.95 * t.open;
          const pg = c.createLinearGradient(0, Lo.yP, 0, Lo.yP + k * 2.4); pg.addColorStop(0, `rgba(255,226,170,${(0.32 * t.open).toFixed(3)})`); pg.addColorStop(1, 'rgba(255,226,170,0)');
          c.fillStyle = pg; c.beginPath(); c.moveTo(dx - w / 2, Lo.yP); c.lineTo(dx + w / 2, Lo.yP); c.lineTo(dx + w * 1.1, Lo.yP + k * 2.4); c.lineTo(dx - w * 1.1, Lo.yP + k * 2.4); c.closePath(); c.fill();
        }
      }
    }
    // 屋根の灯の映りこみ（縦にのびる光）
    Lo.lamps.forEach((lx, i) => {
      if (i >= S.lit) return;
      const g = c.createLinearGradient(0, Lo.yP, 0, S.H);
      g.addColorStop(0, 'rgba(255,210,150,0)'); g.addColorStop(0.35, `rgba(255,210,150,${(0.12 * wet).toFixed(3)})`); g.addColorStop(1, 'rgba(255,210,150,0)');
      c.fillStyle = g; c.fillRect(lx - k * 0.09, Lo.yP, k * 0.18, S.H - Lo.yP);
      glow(c, lx, lerp(Lo.yP, S.H, 0.55), k * 1.1, '255,200,140', 0.06 * wet);
    });
  }
  function drawRoof(c) {
    const Lo = S.Lo, k = Lo.k, W = S.W;
    c.drawImage(S.roof, 0, 0, W, Lo.yC + k * 0.3);
    // 柱
    for (const px of Lo.pillars) {
      const g = c.createLinearGradient(px - k * 0.12, 0, px + k * 0.12, 0); g.addColorStop(0, '#2e2844'); g.addColorStop(0.45, '#8a7a94'); g.addColorStop(1, '#241f38');
      c.fillStyle = g; c.fillRect(px - k * 0.1, Lo.yC - 2, k * 0.2, Lo.fy(0.5) - Lo.yC);
      c.fillStyle = 'rgba(255,220,170,0.1)'; c.fillRect(px - k * 0.02, Lo.yC, 1, Lo.fy(0.5) - Lo.yC);
    }
    // 灯
    Lo.lamps.forEach((lx, i) => {
      const on = i < S.lit, ly = Lo.yC + k * 0.12;
      c.strokeStyle = 'rgba(30,28,36,0.9)'; c.lineWidth = 1; c.beginPath(); c.moveTo(lx, Lo.yC - k * 0.05); c.lineTo(lx, ly); c.stroke();
      c.fillStyle = on ? '#3b3442' : '#242129'; c.beginPath(); c.moveTo(lx - k * 0.22, ly + k * 0.12); c.lineTo(lx - k * 0.1, ly); c.lineTo(lx + k * 0.1, ly); c.lineTo(lx + k * 0.22, ly + k * 0.12); c.closePath(); c.fill();
      if (on) {
        const born = paused || !(i === S.lit - 1 && S.litT != null) ? 1 : clamp((S.T - S.litT) / 2.5, 0, 1);
        // 光の円すい
        const cg = c.createLinearGradient(0, ly, 0, Lo.yP + k * 0.6); cg.addColorStop(0, `rgba(255,220,166,${(0.17 * born).toFixed(3)})`); cg.addColorStop(1, 'rgba(255,214,160,0)');
        c.fillStyle = cg; c.beginPath(); c.moveTo(lx - k * 0.2, ly + k * 0.12); c.lineTo(lx + k * 0.2, ly + k * 0.12); c.lineTo(lx + k * 1.5, Lo.yP + k * 0.6); c.lineTo(lx - k * 1.5, Lo.yP + k * 0.6); c.closePath(); c.fill();
        // 床にできる、やわらかな光だまり
        const py = Lo.fy(0.35), pg = c.createRadialGradient(lx, py, 0, lx, py, k * 2.2); pg.addColorStop(0, `rgba(255,214,160,${(0.26 * born).toFixed(3)})`); pg.addColorStop(1, 'rgba(255,214,160,0)');
        c.save(); c.translate(lx, py); c.scale(1, 0.32); c.translate(-lx, -py); c.fillStyle = pg; c.fillRect(lx - k * 2.2, py - k * 2.2, k * 4.4, k * 4.4); c.restore();
        glow(c, lx, ly + k * 0.14, k * 0.9, '255,216,160', 0.6 * born);
        c.fillStyle = `rgba(255,244,220,${born.toFixed(2)})`; c.beginPath(); c.ellipse(lx, ly + k * 0.13, k * 0.16, k * 0.04, 0, 0, TAU); c.fill();
      }
    });
  }
  // 発車標
  function drawBoard(c) {
    const Lo = S.Lo, b = Lo.board, k = Lo.k;
    c.strokeStyle = 'rgba(40,38,48,0.9)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(b.x + b.w * 0.15, Lo.yC); c.lineTo(b.x + b.w * 0.15, b.y); c.moveTo(b.x + b.w * 0.85, Lo.yC); c.lineTo(b.x + b.w * 0.85, b.y); c.stroke();
    const fg = c.createLinearGradient(0, b.y, 0, b.y + b.h); fg.addColorStop(0, '#3a3744'); fg.addColorStop(1, '#1d1b24');
    c.fillStyle = fg; rr(c, b.x - 3, b.y - 3, b.w + 6, b.h + 6, 4); c.fill();
    c.fillStyle = '#050507'; c.fillRect(b.x, b.y, b.w, b.h);
    const hh = b.h * 0.2; c.fillStyle = '#16151c'; c.fillRect(b.x, b.y, b.w, hh);
    c.font = `${Math.round(hh * 0.7)}px ${SANS}`; c.textBaseline = 'middle'; c.textAlign = 'left'; c.fillStyle = 'rgba(230,230,240,0.75)';
    c.fillText(L('発車　つぎの電車', 'Departures'), b.x + k * 0.1, b.y + hh * 0.55);
    const rh = (b.h - hh) / 3;
    S.board.forEach((row, i) => {
      const y = b.y + hh + i * rh;
      c.save(); c.beginPath(); c.rect(b.x, y, b.w, rh); c.clip();
      const draw = (kind, dest, time, oy, a) => {
        const fs = rh * 0.6; c.globalAlpha = a;
        c.font = `${fs}px ${SANS}`; c.textBaseline = 'middle';
        c.fillStyle = '#7fe0a0'; c.textAlign = 'left'; c.fillText(kind, b.x + k * 0.1, y + rh * 0.52 + oy);
        let f2 = fs; c.font = `${f2}px ${SANS}`; const dw = b.w * 0.5; while (c.measureText(dest).width > dw && f2 > 6) { f2 -= 0.5; c.font = `${f2}px ${SANS}`; }
        c.fillStyle = '#ffae4a'; c.fillText(dest, b.x + b.w * 0.24, y + rh * 0.52 + oy);
        c.font = `${fs * 0.92}px ${SANS}`; c.textAlign = 'right'; c.fillStyle = '#ffae4a'; c.fillText(time, b.x + b.w - k * 0.1, y + rh * 0.52 + oy);
        c.globalAlpha = 1;
      };
      const p = ease(row[3]);
      if (p < 1 && row[4] != null) draw(row[0], row[4], row[5], -p * rh, 1 - p);
      draw(row[0], row[1], row[2], (1 - p) * rh, p);
      c.restore();
    });
    // 光る文字のにじみ
    glow(c, b.x + b.w * 0.5, b.y + b.h * 0.6, b.w * 0.55, '255,160,70', 0.07);
    // 点の目（LED のつぶつぶ）
    c.fillStyle = 'rgba(0,0,0,0.28)'; for (let y = b.y + hh; y < b.y + b.h; y += 2) c.fillRect(b.x, y, b.w, 0.7);
    S.hits.push({ id: 'board', x: b.x, y: b.y, w: b.w, h: b.h });
  }
  // 電光掲示板（流れる言葉）
  function drawLed(c) {
    const Lo = S.Lo, b = Lo.led;
    c.strokeStyle = 'rgba(40,38,48,0.9)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(b.x + b.w * 0.1, Lo.yC); c.lineTo(b.x + b.w * 0.1, b.y); c.moveTo(b.x + b.w * 0.9, Lo.yC); c.lineTo(b.x + b.w * 0.9, b.y); c.stroke();
    c.fillStyle = '#2a2833'; rr(c, b.x - 3, b.y - 3, b.w + 6, b.h + 6, 3); c.fill();
    c.fillStyle = '#060507'; c.fillRect(b.x, b.y, b.w, b.h);
    const msg = LED[S.ledI % LED.length];
    c.save(); c.beginPath(); c.rect(b.x + 2, b.y, b.w - 4, b.h); c.clip();
    c.font = `${Math.round(b.h * 0.62)}px ${SANS}`; c.textBaseline = 'middle'; c.textAlign = 'left';
    S.ledW = c.measureText(msg).width;
    const last = S.ledI === LED.length - 1;
    c.fillStyle = last ? '#ffd28a' : '#ff8a3a'; c.fillText(msg, b.x + S.ledX, b.y + b.h * 0.54);
    c.fillStyle = 'rgba(0,0,0,0.38)'; for (let x = b.x; x < b.x + b.w; x += 2) c.fillRect(x, b.y, 0.7, b.h);
    for (let y = b.y; y < b.y + b.h; y += 2) c.fillRect(b.x, y, b.w, 0.7);
    c.restore();
    glow(c, b.x + b.w / 2, b.y + b.h / 2, b.w * 0.5, '255,140,60', 0.06);
  }
  // 駅名標
  function drawSign(c) {
    const Lo = S.Lo, s = Lo.sign, k = Lo.k;
    if (s.hang) { c.strokeStyle = 'rgba(50,48,58,0.9)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(s.x + s.w * 0.2, Lo.yC); c.lineTo(s.x + s.w * 0.2, s.y); c.moveTo(s.x + s.w * 0.8, Lo.yC); c.lineTo(s.x + s.w * 0.8, s.y); c.stroke(); }
    else { const pg = c.createLinearGradient(s.x, 0, s.x + s.w, 0); pg.addColorStop(0, '#2a2832'); pg.addColorStop(1, '#3c3946'); c.fillStyle = pg; c.fillRect(s.x + s.w * 0.12, s.y + s.h, k * 0.1, Lo.fy(0.42) - s.y - s.h); c.fillRect(s.x + s.w * 0.88 - k * 0.1, s.y + s.h, k * 0.1, Lo.fy(0.42) - s.y - s.h); }
    glow(c, s.x + s.w / 2, s.y + s.h / 2, s.w * 0.9, '230,240,255', 0.12);
    c.fillStyle = '#4a4756'; rr(c, s.x - 3, s.y - 3, s.w + 6, s.h + 6, 4); c.fill();
    const g = c.createLinearGradient(0, s.y, 0, s.y + s.h); g.addColorStop(0, '#fff6e2'); g.addColorStop(1, '#f0dfc0'); c.fillStyle = g; c.fillRect(s.x, s.y, s.w, s.h);
    const by = s.y + s.h * 0.72; c.fillStyle = '#2f6f8c'; c.fillRect(s.x, by, s.w, s.h * 0.28);
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#1b1b22';
    c.font = `${Math.round(s.h * (EN ? 0.34 : 0.4))}px ${SERIF}`; c.fillText(HERE, s.x + s.w / 2, s.y + s.h * 0.27);
    const sub = SIGN_SUB[S.signI];
    c.font = `${Math.round(s.h * 0.13)}px ${SANS}`; c.fillStyle = `rgba(60,60,70,${(0.85 - S.signT * 0.5).toFixed(2)})`; c.fillText(EN ? sub : (S.signI ? sub : 'koko'), s.x + s.w / 2, s.y + s.h * 0.55);
    c.font = `${Math.round(s.h * 0.13)}px ${SANS}`; c.fillStyle = '#f2f4f8';
    c.textAlign = 'left'; c.fillText(L('← きのう', '← Yesterday'), s.x + s.w * 0.04, by + s.h * 0.14);
    c.textAlign = 'right'; c.fillText(L('あした →', 'Tomorrow →'), s.x + s.w * 0.96, by + s.h * 0.14);
    S.hits.push({ id: 'sign', x: s.x, y: s.y, w: s.w, h: s.h });
  }
  // 自動販売機
  function drawVend(c) {
    const Lo = S.Lo, v = Lo.vend, k = Lo.k, x = v.cx - v.w / 2, y = v.base - v.h;
    glow(c, v.cx, y + v.h * 0.4, v.w * 2.2, '210,230,255', 0.16);
    const fg = c.createLinearGradient(x, 0, x + v.w, 0); fg.addColorStop(0, '#a83c50'); fg.addColorStop(0.5, '#dc6470'); fg.addColorStop(1, '#8a2c44');
    c.fillStyle = fg; rr(c, x, y, v.w, v.h, k * 0.06); c.fill();
    const wx = x + v.w * 0.08, wy = y + v.h * 0.07, ww = v.w * 0.84, wh = v.h * 0.48;
    const wg = c.createLinearGradient(0, wy, 0, wy + wh); wg.addColorStop(0, '#f4f8ff'); wg.addColorStop(1, '#d6e2f2'); c.fillStyle = wg; c.fillRect(wx, wy, ww, wh);
    const cols = ['#c98a4a', '#e8d2a8', '#8a5a3a', '#d84a3a', '#3a6aa0', '#e8c060'];
    for (let r0 = 0; r0 < 3; r0++) for (let i = 0; i < 4; i++) {
      const cx0 = wx + ww * (i + 0.5) / 4, cy0 = wy + wh * (r0 + 0.45) / 3, cw = ww * 0.14, ch = wh * 0.2;
      const cg = c.createLinearGradient(cx0 - cw / 2, 0, cx0 + cw / 2, 0); cg.addColorStop(0, cols[(r0 * 4 + i) % 6]); cg.addColorStop(0.4, '#ffffff'); cg.addColorStop(1, cols[(r0 * 4 + i + 2) % 6]);
      c.fillStyle = cg; rr(c, cx0 - cw / 2, cy0 - ch / 2, cw, ch, cw * 0.3); c.fill();
      c.fillStyle = r0 < 2 ? '#e0393a' : '#2f6fd0'; c.fillRect(cx0 - cw * 0.6, cy0 + ch * 0.62, cw * 1.2, ch * 0.18);
    }
    c.font = `${Math.max(7, Math.round(v.w * 0.11))}px ${SANS}`; c.textAlign = 'center'; c.fillStyle = '#fff4e8';
    c.fillText(L('あったか〜い', 'HOT'), x + v.w / 2, wy + wh + v.h * 0.05);
    c.fillStyle = '#1d1416'; c.fillRect(x + v.w * 0.12, y + v.h * 0.78, v.w * 0.76, v.h * 0.12);
    if (S.drop) { const p = clamp(S.drop.t / 0.5, 0, 1); glow(c, v.cx, y + v.h * 0.84, v.w * 0.6, '255,200,140', 0.4 * (1 - Math.abs(p - 0.5))); }
    S.hits.push({ id: 'vend', x, y, w: v.w, h: v.h });
  }
  // ベンチ・猫・忘れ物
  function drawBench(c) {
    const Lo = S.Lo, b = Lo.bench, k = Lo.k, x = b.cx - b.w / 2, y = b.y;
    // 座ると、ベンチのまわりがほんのりあたたかくなる
    glow(c, b.cx, y, b.w * 0.9, '255,190,120', 0.06 + 0.18 * S.seat + Math.min(0.1, S.sits * 0.02));
    c.fillStyle = 'rgba(0,0,0,0.35)'; c.beginPath(); c.ellipse(b.cx, y + k * 0.55, b.w * 0.55, k * 0.12, 0, 0, TAU); c.fill();
    c.fillStyle = '#26232c'; for (const fx of [0.08, 0.92]) { c.fillRect(x + b.w * fx - k * 0.05, y - k * 0.75, k * 0.1, k * 1.3); }
    const wood = (yy, hh) => { const g = c.createLinearGradient(0, yy, 0, yy + hh); g.addColorStop(0, '#a3713f'); g.addColorStop(1, '#6a4526'); c.fillStyle = g; rr(c, x, yy, b.w, hh, hh * 0.3); c.fill(); c.fillStyle = 'rgba(255,220,170,0.18)'; c.fillRect(x + 2, yy + 1, b.w - 4, 1); };
    wood(y - k * 0.78, k * 0.16); wood(y - k * 0.55, k * 0.16); wood(y - k * 0.02, k * 0.13); wood(y + k * 0.11, k * 0.1);
    S.hits.push({ id: 'bench', x, y: y - k * 0.85, w: b.w, h: k * 1.4 });
    // 猫（ベンチの右はし）
    const ccx = x + b.w * 0.86, ccy = y - k * 0.05, s = k * 0.56, up = S.cat > 0 ? Math.sin(Math.min(1, S.cat / 1) * Math.PI / 2) : 0;
    c.fillStyle = '#18161c';
    c.beginPath(); c.ellipse(ccx, ccy - s * 0.28, s * 0.62, s * 0.32, 0, 0, TAU); c.fill();
    const hx = ccx - s * 0.48, hy = ccy - s * (0.35 + up * 0.25);
    c.beginPath(); c.arc(hx, hy, s * 0.24, 0, TAU); c.fill();
    c.beginPath(); c.moveTo(hx - s * 0.2, hy - s * 0.1); c.lineTo(hx - s * 0.14, hy - s * 0.38); c.lineTo(hx - s * 0.02, hy - s * 0.18); c.fill();
    c.beginPath(); c.moveTo(hx + s * 0.04, hy - s * 0.2); c.lineTo(hx + s * 0.16, hy - s * 0.38); c.lineTo(hx + s * 0.2, hy - s * 0.08); c.fill();
    const tw = Math.sin(S.T * (S.cat > 0 ? 2.4 : 0.8)) * 0.3;
    c.strokeStyle = '#18161c'; c.lineWidth = s * 0.09; c.lineCap = 'round'; c.beginPath(); c.moveTo(ccx + s * 0.55, ccy - s * 0.2); c.quadraticCurveTo(ccx + s * 0.95, ccy - s * (0.3 + tw), ccx + s * 0.75, ccy - s * (0.7 + tw)); c.stroke();
    c.strokeStyle = 'rgba(255,200,150,0.35)'; c.lineWidth = 1; c.beginPath(); c.arc(ccx, ccy - s * 0.28, s * 0.62, Math.PI * 1.1, Math.PI * 1.7); c.stroke();
    if (up > 0.3) { c.fillStyle = '#e8d070'; c.beginPath(); c.ellipse(hx - s * 0.08, hy, s * 0.04, s * 0.025 * up, 0, 0, TAU); c.ellipse(hx + s * 0.08, hy, s * 0.04, s * 0.025 * up, 0, 0, TAU); c.fill(); }
    S.hits.push({ id: 'cat', x: ccx - s * 0.8, y: ccy - s * 0.8, w: s * 1.8, h: s });
    // 忘れ物
    const pos = [[0.03, -0.35], [0.24, -0.06], [0.42, -0.08], [0.6, -0.7], [0.72, -0.1]];
    ITEMS.forEach((it, i) => {
      const ix = x + b.w * pos[i][0], iy = y + k * pos[i][1], s0 = k * 0.36, hot = S.memo && S.memo.i === i;
      if (hot) glow(c, ix, iy - s0 * 0.4, s0 * 2.2, '255,220,170', 0.3 * (1 - S.memo.t / 9));
      glow(c, ix, iy - s0 * 0.3, s0 * 1.1, '255,230,200', 0.08 + 0.05 * Math.sin(S.T * 0.8 + i));
      c.save(); c.translate(ix, iy);
      if (it.k === 'umbrella') {
        c.rotate(-0.25); c.strokeStyle = '#2c2a36'; c.lineWidth = Math.max(1, s0 * 0.08); c.beginPath(); c.moveTo(0, k * 0.4); c.lineTo(0, -s0 * 1.6); c.stroke();
        c.beginPath(); c.arc(-s0 * 0.12, k * 0.4, s0 * 0.12, 0, Math.PI); c.stroke();
        const ug = c.createLinearGradient(-s0 * 0.3, 0, s0 * 0.3, 0); ug.addColorStop(0, '#3f6aa8'); ug.addColorStop(1, '#22406e');
        c.fillStyle = ug; c.beginPath(); c.moveTo(0, -s0 * 1.7); c.quadraticCurveTo(s0 * 0.36, -s0 * 0.6, s0 * 0.12, -s0 * 0.1); c.lineTo(-s0 * 0.12, -s0 * 0.1); c.quadraticCurveTo(-s0 * 0.36, -s0 * 0.6, 0, -s0 * 1.7); c.fill();
      } else if (it.k === 'glove') {
        c.fillStyle = '#d9b26a'; c.beginPath(); c.ellipse(0, -s0 * 0.18, s0 * 0.3, s0 * 0.2, 0.2, 0, TAU); c.fill();
        c.beginPath(); c.ellipse(-s0 * 0.3, -s0 * 0.3, s0 * 0.12, s0 * 0.07, -0.6, 0, TAU); c.fill();
        c.fillStyle = '#b8402e'; c.fillRect(s0 * 0.22, -s0 * 0.3, s0 * 0.14, s0 * 0.24);
      } else if (it.k === 'crane') {
        c.fillStyle = '#f2a6b8'; c.beginPath(); c.moveTo(-s0 * 0.45, -s0 * 0.1); c.lineTo(0, -s0 * 0.55); c.lineTo(s0 * 0.1, -s0 * 0.1); c.closePath(); c.fill();
        c.fillStyle = '#e48aa0'; c.beginPath(); c.moveTo(-s0 * 0.1, -s0 * 0.1); c.lineTo(s0 * 0.5, -s0 * 0.42); c.lineTo(s0 * 0.3, -s0 * 0.1); c.closePath(); c.fill();
        c.fillStyle = '#f7c2ce'; c.beginPath(); c.moveTo(-s0 * 0.45, -s0 * 0.1); c.lineTo(-s0 * 0.6, -s0 * 0.4); c.lineTo(-s0 * 0.35, -s0 * 0.1); c.fill();
      } else if (it.k === 'scarf') {
        const sg = c.createLinearGradient(-s0, 0, s0, 0); sg.addColorStop(0, '#7a2f3c'); sg.addColorStop(1, '#a8485a');
        c.fillStyle = sg; c.beginPath(); c.moveTo(-s0 * 0.9, 0); c.quadraticCurveTo(0, s0 * 0.25, s0 * 0.9, 0); c.lineTo(s0 * 0.9, s0 * 0.25); c.quadraticCurveTo(0, s0 * 0.5, -s0 * 0.9, s0 * 0.25); c.fill();
        c.fillRect(s0 * 0.55, 0, s0 * 0.26, s0 * 1.0);
        c.strokeStyle = 'rgba(255,220,200,0.3)'; c.lineWidth = 1; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(s0 * (0.58 + i * 0.06), s0); c.lineTo(s0 * (0.58 + i * 0.06), s0 * 1.15); c.stroke(); }
      } else if (it.k === 'bear') {
        c.strokeStyle = '#b8b8c0'; c.lineWidth = 1; c.beginPath(); c.arc(s0 * 0.25, -s0 * 0.25, s0 * 0.12, 0, TAU); c.stroke();
        c.fillStyle = '#b98a5e'; c.beginPath(); c.arc(0, -s0 * 0.2, s0 * 0.2, 0, TAU); c.fill(); c.beginPath(); c.arc(-s0 * 0.14, -s0 * 0.38, s0 * 0.07, 0, TAU); c.arc(s0 * 0.14, -s0 * 0.38, s0 * 0.07, 0, TAU); c.fill();
        c.fillStyle = '#3a2a20'; c.fillRect(-s0 * 0.07, -s0 * 0.24, s0 * 0.03, s0 * 0.03); c.fillRect(s0 * 0.05, -s0 * 0.24, s0 * 0.03, s0 * 0.03);
      }
      c.restore();
      S.hits.push({ id: 'item:' + i, x: ix - k * 0.3, y: iy - k * 0.6, w: k * 0.6, h: k * 0.75 });
    });
    // 自動販売機から出てきた、あたたかい缶（湯気）
    S.cans.forEach((cn, i) => {
      const ix = x + b.w * (0.32 + i * 0.09), iy = y - k * 0.02, s0 = k * 0.2;
      const cg = c.createLinearGradient(ix - s0 * 0.4, 0, ix + s0 * 0.4, 0); cg.addColorStop(0, '#8a5a3a'); cg.addColorStop(0.45, '#e8d2a8'); cg.addColorStop(1, '#6a3a22');
      c.fillStyle = cg; rr(c, ix - s0 * 0.4, iy - s0 * 1.2, s0 * 0.8, s0 * 1.2, s0 * 0.15); c.fill();
      for (let j = 0; j < 3; j++) { const tt = (S.T * 0.4 + j / 3 + i * 0.3) % 1; c.strokeStyle = `rgba(255,255,255,${(0.25 * Math.sin(tt * Math.PI)).toFixed(3)})`; c.lineWidth = 1.2; c.beginPath(); c.moveTo(ix, iy - s0 * 1.3 - tt * s0 * 2); c.quadraticCurveTo(ix + Math.sin(tt * 6 + j) * s0 * 0.4, iy - s0 * 1.6 - tt * s0 * 2, ix, iy - s0 * 2 - tt * s0 * 2); c.stroke(); }
    });
  }
  function drawRain(c) {
    if (S.wx < 0.02) return;
    const Lo = S.Lo, k = Lo.k, W = S.W, H = S.H, n = Math.floor(160 * S.wx), r = rng(3);
    c.strokeStyle = `rgba(200,210,235,${(0.28 * S.wx).toFixed(3)})`; c.lineWidth = 1; c.beginPath();
    for (let i = 0; i < n; i++) {
      const sp = 0.8 + r() * 0.6, x0 = r() * W * 1.2, y = ((r() * H + S.T * H * 0.9 * sp) % (H + 40)) - 20, x = (x0 - (y / H) * W * 0.12) % (W * 1.2);
      const len = k * (0.18 + r() * 0.2);
      c.moveTo(x, y); c.lineTo(x - len * 0.12, y + len);
    }
    c.stroke();
    // 灯の下では、雨が光って見える
    Lo.lamps.forEach((lx, i) => { if (i >= S.lit) return; c.strokeStyle = `rgba(255,226,180,${(0.3 * S.wx).toFixed(3)})`; c.beginPath(); for (let j = 0; j < 8; j++) { const x = lx + (r() - 0.5) * k * 2.2, y = Lo.yC + ((r() * (Lo.yP - Lo.yC)) + S.T * H * 0.9) % (Lo.yP - Lo.yC); c.moveTo(x, y); c.lineTo(x - 1, y + k * 0.25); } c.stroke(); });
    // 床の水たまりの波紋
    for (const p of S.rip) { const a = (1 - p.t / 1.6) * 0.3 * S.wx, rad = k * 0.05 + p.t * k * 0.25; c.strokeStyle = `rgba(210,220,240,${a.toFixed(3)})`; c.beginPath(); c.ellipse(p.x, p.y, rad, rad * 0.3, 0, 0, TAU); c.stroke(); }
  }
  // 灯のまわりと、濡れた床と、遠い町で、ゆっくり明るさの移ろう光の粒
  function drawSparkle(c) {
    const Lo = S.Lo, k = Lo.k, W = S.W, H = S.H, eco = quality === 'eco', d = MG.dot(), Hs = MG.H, T = S.T; c.save(); c.globalCompositeOperation = 'lighter';
    const put = (x, y, r, a) => { if (a < 0.02) return; c.globalAlpha = Math.min(1, a); c.drawImage(d, x - r, y - r, r * 2, r * 2); };
    Lo.lamps.forEach((lx, i) => { if (i >= S.lit) return; for (let j = 0, n = eco ? 14 : 46; j < n; j++) { const q = i * 50 + j, v = (Hs[q & 1023] + T * (0.018 + 0.02 * Hs[(q * 3) & 1023])) % 1, sp = (Hs[(q * 7) & 1023] - 0.5) * (0.4 + 2.4 * v); put(lx + sp * k + Math.sin(T * 0.5 + q) * k * 0.05, Lo.yC + k * 0.3 + v * (Lo.yP - Lo.yC + k * 0.4), k * (0.022 + 0.03 * Hs[(q * 11) & 1023]), Math.sin(v * Math.PI) * 0.75 * (0.6 + 0.4 * Math.sin(T * 0.9 + q))); } put(lx, Lo.yC + k * 0.25, k * 0.5, 0.5); });
    MG.twinkle(c, T, [0, Lo.yP, W, H - Lo.yP], eco ? 40 : 170, { a: 0.55 + 0.3 * S.wx }); c.globalCompositeOperation = 'lighter';
    MG.twinkle(c, T + 9, [0, Lo.yP - k * 1.5, W, k * 1.3], eco ? 30 : 110, { a: 0.75 }); MG.twinkle(c, T + 23, [0, Lo.yC, W, Lo.yP - Lo.yC - k * 1.6], eco ? 20 : 90, { a: 0.2 + 0.7 * (1 - S.wx) });
    c.restore(); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  }
  function drawMotes(c) {
    for (const m of S.motes) {
      const a = Math.sin(Math.PI * m.t / m.life) * 0.7, x = m.x + Math.sin(m.t * 0.5 + m.p) * S.Lo.k * 0.4, y = m.y - m.t * S.Lo.k * 0.08;
      glow(c, x, y, S.Lo.k * 0.18, '255,230,160', a * 0.6);
      c.fillStyle = `rgba(255,246,210,${a.toFixed(3)})`; c.beginPath(); c.arc(x, y, 1.2, 0, TAU); c.fill();
    }
  }
  function drawMemo(c) {
    if (!S.memo) return;
    const Lo = S.Lo, k = Lo.k, b = Lo.bench, m = S.memo, a = paused ? 1 : clamp(m.t / 0.8, 0, 1) * clamp((9 - m.t) / 1.2, 0, 1);
    const fs = Math.max(13, Math.min(17, k * 0.21));
    c.font = `${fs}px ${SERIF}`; c.textAlign = 'center'; c.textBaseline = 'middle';
    const right = S.W < 720 && Lo.vend ? Lo.vend.cx - Lo.vend.w / 2 - 8 : S.W - 12; // せまい画面では、自動販売機の手前で折り返す
    const maxW = Math.min(S.W * 0.84, k * 6.5, right - 12), lines = wrap(c, m.text, maxW);
    const cx0 = clamp(b.cx, maxW / 2 + 12, right - maxW / 2), cy0 = b.y - k * 1.55 - lines.length * fs * 0.8 - m.t * 2;
    const g = c.createRadialGradient(cx0, cy0 + lines.length * fs * 0.4, 0, cx0, cy0 + lines.length * fs * 0.4, maxW * 0.6);
    g.addColorStop(0, `rgba(8,8,16,${(0.86 * a).toFixed(3)})`); g.addColorStop(0.6, `rgba(8,8,16,${(0.6 * a).toFixed(3)})`); g.addColorStop(1, 'rgba(8,8,16,0)');
    c.fillStyle = g; c.fillRect(cx0 - maxW, cy0 - fs * 2, maxW * 2, lines.length * fs * 1.7 + fs * 4);
    lines.forEach((ln, i) => { c.fillStyle = `rgba(255,240,220,${(0.95 * a).toFixed(3)})`; c.fillText(ln, cx0, cy0 + i * fs * 1.65); });
  }
  // 乗っている間：車内から見る夜
  function drawRide(c) {
    const { W, H } = S, k = S.Lo.k, t = S.ride;
    const a = clamp(t / 1.2, 0, 1) * clamp((8.2 - t) / 1.0, 0, 1);
    c.save(); c.globalAlpha = a;
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#d8ac78'); g.addColorStop(0.55, '#9a6a4c'); g.addColorStop(1, '#5a3a34'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    // 天井の灯の帯と、窓の上の小さな掲示
    const cg = c.createLinearGradient(0, 0, 0, H * 0.06); cg.addColorStop(0, 'rgba(255,252,240,0.95)'); cg.addColorStop(1, 'rgba(255,252,240,0)');
    c.fillStyle = cg; c.fillRect(0, 0, W, H * 0.06);
    const CARDS = EN ? ['Take your time', 'No need to choose yet', 'You can rest here tonight'] : ['ゆっくりで いい', '行き先は あとで', '今夜は ここで 休んでいい'];
    // 床（足もとが少し暗い）
    const fg = c.createLinearGradient(0, H * 0.8, 0, H); fg.addColorStop(0, '#7a6a58'); fg.addColorStop(1, '#4a3e34'); c.fillStyle = fg; c.fillRect(0, H * 0.8, W, H * 0.2);
    // 窓の外：ゆっくり流れる町の灯
    const mobR = S.Lo.mob, pw = Math.min(W * 0.7, k * 6, mobR ? 1e4 : W * 0.34), ph = Math.min(k * 0.75, H * 0.085), py = mobR ? uiTop() : H * 0.045, cardH = H * (mobR ? 0.056 : 0.045);
    // 上から 案内表示・貼り紙・窓 の順に、重ならないように置く。窓の下のはしは、いつも同じ高さ
    const wy = Math.max(H * 0.27, mobR ? py + ph + cardH + H * 0.026 : 0), wh = H * 0.56 - wy;
    for (let i = 0; i < 3; i++) {
      const wx = W * (0.06 + i * 0.32), ww = W * 0.26;
      c.save(); rr(c, wx, wy, ww, wh, k * 0.15); c.clip();
      const sg = c.createLinearGradient(0, wy, 0, wy + wh); sg.addColorStop(0, '#0e1548'); sg.addColorStop(0.6, '#5a3c8a'); sg.addColorStop(1, '#e08a90'); c.fillStyle = sg; c.fillRect(wx, wy, ww, wh);
      { // 窓の外：遠い山、町の家なみ、家々の灯。三つの窓は、ひとつづきの同じ景色を映す
        const by = wy + wh, scroll = t * k; for (let i2 = 0; i2 < 40; i2++) { const r2 = rng(500 + i2), x = r2() * W, y = wy + wh * 0.5 * r2(); glow(c, x, y, k * (0.03 + 0.04 * r2()), '255,246,226', 0.9); }
        [['#54418c', 0.34, 0.12, 0.3, 900], ['#352b68', 0.22, 0.1, 0.9, 420]].forEach(([col, b0, am, v, wl], q) => { c.fillStyle = col; c.beginPath(); c.moveTo(wx, by); for (let x = wx; x <= wx + ww + 6; x += 6) { const u = (x + scroll * v) / (k * wl / 90); c.lineTo(x, by - wh * (b0 + am * (0.6 * Math.sin(u) + 0.4 * Math.sin(u * 2.3 + q)))); } c.lineTo(wx + ww + 6, by); c.fill(); });
        const cw0 = k * 0.62, off = scroll * 2.2, n0 = Math.floor((wx + off) / cw0) - 1, n1 = Math.ceil((wx + ww + off) / cw0) + 1; for (let n = n0; n <= n1; n++) { const r2 = rng(n * 77 + 5), x = n * cw0 - off, w2 = cw0 * (0.6 + 0.3 * r2()), h2 = wh * (0.09 + 0.11 * r2()); c.fillStyle = '#1c1a48'; c.fillRect(x, by - h2, w2, h2); c.beginPath(); c.moveTo(x - w2 * 0.1, by - h2 + 1); c.lineTo(x + w2 / 2, by - h2 - w2 * 0.28); c.lineTo(x + w2 * 1.1, by - h2 + 1); c.fill(); for (let q = 0; q < 2; q++) if (r2() < 0.8) { const lx = x + w2 * (0.2 + 0.42 * q), col = r2() < 0.75 ? '255,206,130' : '255,170,170'; c.fillStyle = `rgb(${col})`; c.fillRect(lx, by - h2 * 0.66, w2 * 0.18, h2 * 0.3); glow(c, lx + w2 * 0.09, by - h2 * 0.5, k * 0.2, col, 0.6); } if (r2() < 0.3) { const lx = x + w2 * 1.2; glow(c, lx, by - h2 * 1.5, k * 0.3, '255,226,170', 0.8); glow(c, lx, by - h2 * 1.5, k * 0.08, '255,250,230', 1); } }
      }
      { const q = c.createLinearGradient(wx, wy, wx + ww, wy + wh); q.addColorStop(0, 'rgba(255,255,255,.14)'); q.addColorStop(0.4, 'rgba(255,255,255,0)'); c.fillStyle = q; c.fillRect(wx, wy, ww, wh); }
      c.restore();
      c.strokeStyle = 'rgba(120,100,80,0.8)'; c.lineWidth = 3; rr(c, wx, wy, ww, wh, k * 0.15); c.stroke();
      // 窓の上の掲示
      const mob = S.Lo.mob, cw = ww * (mob ? 1 : 0.7), chh = cardH, cx1 = wx + ww / 2 - cw / 2, cy1 = wy - chh - H * 0.012;
      c.fillStyle = 'rgba(250,238,214,0.95)'; rr(c, cx1, cy1, cw, chh, 4); c.fill(); c.strokeStyle = 'rgba(150,120,90,0.6)'; c.lineWidth = 1; c.stroke();
      c.fillStyle = '#3e2818'; c.textAlign = 'center'; c.textBaseline = 'middle';
      let fz = mob ? clamp(chh * 0.29, 13, 19) : chh * 0.55; c.font = `${fz}px ${SERIF}`; if (!mob) while (c.measureText(CARDS[i]).width > cw * 0.9 && fz > 6) { fz -= 0.5; c.font = `${fz}px ${SERIF}`; }
      const cl = !mob ? [CARDS[i]] : EN ? wrap(c, CARDS[i], cw * 0.92) : CARDS[i].replace('今夜は ', '今夜は').split(' '); // 文字の形そのものの上下をはかって、札のまんなかに置く（書体や端末がちがっても、上に寄らない）
      c.textBaseline = 'alphabetic'; const m0 = c.measureText(cl[0]), m1 = c.measureText(cl[cl.length - 1]), up = m0.actualBoundingBoxAscent || fz * 0.82, dn = m1.actualBoundingBoxDescent || fz * 0.1, y0 = cy1 + (chh - (up + dn + (cl.length - 1) * fz * 1.25)) / 2 + up + 0.5;
      cl.forEach((q, j) => c.fillText(q, wx + ww / 2, y0 + j * fz * 1.25)); c.textBaseline = 'middle';
    }
    // つり革
    for (let i = 0; i < 9; i++) { const x = W * (i + 0.5) / 9, sw = Math.sin(t * 1.4 + i * 0.6) * 0.08; c.save(); c.translate(x, 0); c.rotate(sw); c.strokeStyle = 'rgba(90,70,50,0.7)'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, H * 0.1); c.stroke(); c.beginPath(); c.arc(0, H * 0.12, k * 0.1, 0, TAU); c.stroke(); c.restore(); }
    // 向かいの座席
    { // 背もたれと座面。ひとり分ずつ、やわらかくふくらむ
      const n = S.Lo.mob ? 4 : 7, x0 = W * 0.03, w1 = W * 0.94 / n, yb = H * 0.6, hb = H * 0.115, ys = yb + hb - H * 0.012, hs = H * 0.062;
      for (let i = 0; i < n; i++) { const x = x0 + i * w1; let q = c.createLinearGradient(0, yb, 0, yb + hb); q.addColorStop(0, '#d87a84'); q.addColorStop(0.25, '#b8525f'); q.addColorStop(1, '#7c2e40'); c.fillStyle = q; rr(c, x + 1.5, yb, w1 - 3, hb, k * 0.16); c.fill(); q = c.createRadialGradient(x + w1 * 0.42, yb + hb * 0.36, 0, x + w1 / 2, yb + hb * 0.5, w1 * 0.55); q.addColorStop(0, 'rgba(255,214,200,.34)'); q.addColorStop(1, 'rgba(60,10,40,.18)'); c.fillStyle = q; c.fill(); c.fillStyle = 'rgba(80,20,44,.55)'; for (let a2 = 0; a2 < 2; a2++) { c.beginPath(); c.arc(x + w1 * (0.33 + 0.34 * a2), yb + hb * 0.48, k * 0.035, 0, TAU); c.fill(); }
        q = c.createLinearGradient(0, ys, 0, ys + hs); q.addColorStop(0, '#e08a90'); q.addColorStop(0.3, '#c05c68'); q.addColorStop(1, '#6a2438'); c.fillStyle = q; rr(c, x + 1, ys, w1 - 2, hs, k * 0.14); c.fill(); }
      c.strokeStyle = '#e8c890'; c.lineWidth = Math.max(2, k * 0.05); c.beginPath(); c.moveTo(x0, yb - k * 0.07); c.lineTo(W - x0, yb - k * 0.07); c.stroke(); c.fillStyle = '#4a2c2c'; c.fillRect(x0, ys + hs, W - x0 * 2, H * 0.022); }
    { let q = c.createLinearGradient(0, H * 0.8, 0, H); q.addColorStop(0, 'rgba(24,14,24,.35)'); q.addColorStop(0.25, 'rgba(20,12,24,.74)'); q.addColorStop(1, 'rgba(12,8,20,.86)'); c.fillStyle = q; c.fillRect(0, H * 0.8, W, H * 0.2); if (!S.Lo.mob) { c.save(); c.scale(620, 210); q = c.createRadialGradient(0.2, 0, 0, 0.2, 0, 0.8); q.addColorStop(0, 'rgba(24,14,24,.86)'); q.addColorStop(0.55, 'rgba(24,14,24,.7)'); q.addColorStop(1, 'rgba(24,14,24,0)'); c.fillStyle = q; c.fillRect(0, 0, 1, 1); c.restore(); } } // 題名と説明の文字を読みやすく
    // 案内表示
    const px = mobR ? W / 2 - pw / 2 : Math.max(W / 2 - pw / 2, Math.min(500, W - pw - 20));
    c.fillStyle = '#0a0a10'; rr(c, px, py, pw, ph, 6); c.fill();
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `${Math.round(ph * 0.42)}px ${SANS}`;
    const txt = t < 5 ? L(`${S.rideDest} 行き`, `Bound for ${S.rideDest}`) : L(`まもなく　${S.rideDest}`, `Arriving: ${S.rideDest}`);
    let tz = Math.round(ph * 0.42); while (c.measureText(txt).width > pw * 0.92 && tz > 9) { tz--; c.font = `${tz}px ${SANS}`; } c.fillStyle = '#ffb060'; c.fillText(txt, px + pw / 2, py + ph / 2);
    c.restore();
    c.fillStyle = `rgba(0,0,0,${(1 - a) * 0.9 * (t < 1.2 || t > 7.2 ? 1 : 0)})`; c.fillRect(0, 0, W, H);
  }

  // 着いた先の景色と、駅名のかわりの、短い言葉
  const opt = () => ({ dpr: S.dpr, eco: quality === 'eco', still: paused && reduce });
  function drawPlace(c) {
    const { W, H } = S, p = S.place, Lo = S.Lo; PL.draw(c, p.id, W, H, S.T, opt());
    const a = paused ? 1 : ease((p.t - 1) / 1.6) * (1 - ease((p.t - 12) / 2.5)); if (a > 0.01) { const nm = NAME(p.id), ln = PL.P[p.id].line[EN ? 1 : 0], f1 = clamp(Lo.k * 0.4, 25, 40), f2 = clamp(Lo.k * 0.215, 16, 21); c.font = `${f2}px ${SERIF}`; const ls = wrap(c, ln, Math.min(W * 0.86, 640)); let tw = 0; ls.forEach((t) => { tw = Math.max(tw, c.measureText(t).width); }); c.font = `${f1}px ${SERIF}`; tw = Math.max(tw, c.measureText(nm).width); const y = H - (Lo.mob ? 200 : 206) - ls.length * f2 * 1.75, bh = f1 * 1.9 + ls.length * f2 * 1.75, cy = y + bh / 2 - f1 * 0.75;
      // 文字のうしろ：その景色の色を、にじませてから深くしたもの。ふちは、ふわっと消える
      const [q0, q1, q2] = PL.tint(cy / H), rx = Math.min(W * 0.72, tw * 0.5 + f1 * 4.2), ry = bh * 1.05 + f1 * 0.6; c.save(); c.translate(W / 2, cy); c.scale(rx, ry); for (const [ox, col, k] of [[-0.24, q0, 0.5], [0.24, q2, 0.5], [0, q1, 0.74]]) { const g = c.createRadialGradient(ox, 0, 0, ox, 0, 1); for (let i = 0; i <= 8; i++) { const u = i / 8; g.addColorStop(u, `rgba(${col},${(k * a * Math.pow(1 - u * u, 2)).toFixed(3)})`); } c.fillStyle = g; c.fillRect(-1.3, -1, 2.6, 2); } c.restore();
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.shadowColor = `rgba(${q1},${(0.9 * a).toFixed(3)})`; c.shadowBlur = f1 * 0.4 * S.dpr; c.fillStyle = `rgba(255,250,238,${a.toFixed(3)})`; for (let n = 0; n < 2; n++) { c.font = `${f1}px ${SERIF}`; c.fillText(nm, W / 2, y); c.font = `${f2}px ${SERIF}`; ls.forEach((t, i) => c.fillText(t, W / 2, y + f1 * 1.35 + i * f2 * 1.75)); } c.shadowBlur = 0; c.shadowColor = 'transparent'; }
    const dk = Math.max(paused ? 0 : 1 - ease(p.t / 1.8), p.out ? ease(p.out / 1.5) : 0); if (dk > 0.003) { c.fillStyle = `rgba(6,8,20,${dk.toFixed(3)})`; c.fillRect(0, 0, W, H); }
  }

  // ---------------- 一枚の絵 ----------------
  function draw(c) {
    const { W, H } = S, Lo = S.Lo;
    S.hits = [];
    if (!S.back) makeBack();
    if (S.place) { drawPlace(c); return; }
    if (S.ride && S.ride > 1.2) { if (S.ride > 1.6) PL.ready(S.rideId, W, H, opt()); drawRide(c); if (S.ride < 7.2) MG.pass(c, S.T, { dark: 0.05, gain: 0.3, eco: quality === 'eco', dpr: S.dpr, bloom: 0.16 }); return; }
    drawSky(c);
    drawTrain(c);
    c.drawImage(S.floor, 0, Lo.yP, W, H - Lo.yP + 2);
    { // 濡れた床に、電車と空がうっすら映る。横に、ゆっくりゆれる
      const dp = S.dpr, hh = Math.min(H - Lo.yP, Lo.yP - Lo.yC), n = quality === 'eco' ? 12 : 30; c.save(); for (let i = 0; i < n; i++) { const u = i / n, sy = Lo.yP - hh * (i + 1) / n; c.globalAlpha = (0.44 + 0.16 * S.wx) * Math.pow(1 - u, 0.8); c.drawImage(cv, 0, sy * dp, W * dp, hh / n * dp, Math.sin(S.T * 0.8 + i * 0.8) * (0.5 + 3 * u), Lo.yP + hh * (i + 1) / n, W, -hh / n - 0.5); } c.restore(); }
    drawReflections(c);
    drawRoof(c);
    c.drawImage(S.wis, Math.sin(S.T * 0.5) * 1.2, Lo.yC - Lo.k * 0.1, W, Lo.k * 2.2);
    drawVend(c); drawBench(c);
    drawRain(c);
    // 周辺の暗がり
    const vg = c.createRadialGradient(W / 2, H * 0.55, Math.min(W, H) * 0.35, W / 2, H * 0.55, Math.max(W, H) * 0.8);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,8,0.5)'); c.fillStyle = vg; c.fillRect(0, 0, W, H);
    MG.pass(c, S.T, { dark: 0.06, gain: 0.5, eco: quality === 'eco', dpr: S.dpr, bloom: 0.2 });
    drawSparkle(c);
    // 文字のあるものは、粒の上に、はっきりと
    drawBoard(c); drawLed(c); drawSign(c); drawMotes(c); drawMemo(c);
    if (S.ride) drawRide(c);
  }

  // ---------------- 枠組み ----------------
  let quality = 'auto', last = 0, paused = true, speed = 1, dirty = true;
  cv.addEventListener('pointerdown', (e) => { if (e.button && e.button !== 0) return; S.idle = 0; tap(e.clientX, e.clientY); dirty = true; });
  ['keydown', 'wheel'].forEach((t) => D.addEventListener(t, () => { S.idle = 0; }, { passive: true }));
  const pauseBtn = $('pause');
  const setPaused = (v) => { paused = v; if (pauseBtn) { pauseBtn.setAttribute('aria-pressed', String(v)); pauseBtn.textContent = v ? L('動きを再開する', 'Resume') : L('動きを止める', 'Pause'); } last = 0; dirty = true; };
  if (pauseBtn) pauseBtn.addEventListener('click', () => setPaused(!paused));
  const addBtn = $('add'); if (addBtn) addBtn.addEventListener('click', () => {
    // 「乗る」：扉が開いていればすぐ。まだなら、つぎの電車を呼んで、来たら乗る
    S.idle = 0; dirty = true; if (S.ride || S.place || board()) return; S.auto = true; const t = S.tr; if (paused) { S.tr = { st: 'open', t: 0, dx: 0, id: nextPlace(), dest: '', sp: false, open: 1 }; board(); return; } if (!t) S.gap = 0; else if (t.sp || t.st === 'close' || t.st === 'go') { if (t.sp && t.st !== 'go') { t.st = 'go'; t.t = 0; } S.gap = 0; }
  });
  const ds = $('dest'); if (ds) { for (const id of IDS) { const o = D.createElement('option'); o.value = id; o.textContent = L('行き先：', 'To: ') + NAME(id); ds.appendChild(o); } ds.addEventListener('change', () => { S.want = ds.value; if (S.tr && !S.tr.sp && S.want) { S.tr.id = S.want; S.tr.dest = NAME(S.want); } dirty = true; }); }
  const bk = $('stnBack'); if (bk) bk.addEventListener('click', () => { goBack(); dirty = true; });
  const tb = $('tourBtn'); if (tb) tb.addEventListener('click', () => { S.idle = 0; if (S.tour) setTour(false); else startTour(); dirty = true; });
  const speedBtn = $('speed');
  if (speedBtn) speedBtn.addEventListener('click', () => { const SP = [1, 1.25, 1.5, 2]; speed = SP[(SP.indexOf(speed) + 1) % SP.length]; speedBtn.textContent = speed === 1 ? L('速さ：ふつう', 'Speed: normal') : L(`速さ：×${speed}`, `Speed: ×${speed}`); speedBtn.setAttribute('aria-pressed', String(speed !== 1)); });
  const restart = $('restart'); if (restart) restart.addEventListener('click', () => { init(); emit('loop'); dirty = true; });
  const textBtn = $('textBtn'), textSec = $('text');
  if (textBtn && textSec) textBtn.addEventListener('click', () => { const open = !textSec.classList.contains('on'); textSec.classList.toggle('on', open); textBtn.setAttribute('aria-expanded', String(open)); });
  const qSel = $('quality'); if (qSel) qSel.addEventListener('change', (e) => { quality = e.target.value; resize(); });
  const imm = $('immerse'); if (imm) imm.addEventListener('click', () => B.classList.add('immersive'));
  const rest = $('restore'); if (rest) rest.addEventListener('click', () => B.classList.remove('immersive'));
  D.addEventListener('keydown', (e) => { if (e.key === 'Escape') B.classList.remove('immersive'); });

  function resize() {
    S.W = Math.max(1, G.innerWidth); S.H = Math.max(1, G.innerHeight);
    const dev = G.devicePixelRatio || 1;
    S.dpr = quality === 'eco' ? 1 : quality === 'high' ? Math.min(dev, 2.5) : Math.min(dev, 1.6);
    cv.width = Math.round(S.W * S.dpr); cv.height = Math.round(S.H * S.dpr);
    S.Lo = layout(); S.back = null; if (PL) PL.clear();
    dirty = true;
  }
  function render() { cx.setTransform(S.dpr, 0, 0, S.dpr, 0, 0); draw(cx); dirty = false; }
  function frame(now) {
    requestAnimationFrame(frame);
    if (D.hidden) { last = 0; return; }
    let dt = last ? (now - last) / 1000 : 0; last = now; dt = Math.min(dt, 0.05) * speed;
    if (paused) { if (dirty) render(); return; }
    update(dt);
    render();
  }
  G.addEventListener('resize', resize);
  resize(); init(); setTimeout(resize, 700); // 題名の大きさが決まってから、もう一度置き直す
  function begin() {
    if (reduce) { for (let i = 0; i < 240; i++) update(0.05); setHelp(true); setPaused(true); render(); say('動きを減らす設定に合わせて、止めた状態で表示しています。', 'Shown paused to match your reduced-motion setting.', 12000); }
    else setPaused(false);
  }
  const gate = $('gate');
  if (gate && B.dataset.wing === 'poison') {
    B.classList.add('gated'); gate.hidden = false; render();
    $('gateEnter').addEventListener('click', () => { gate.hidden = true; B.classList.remove('gated'); begin(); if (pauseBtn) pauseBtn.focus(); });
    $('gateEnter').focus();
  } else begin();
  requestAnimationFrame(frame);
})();
