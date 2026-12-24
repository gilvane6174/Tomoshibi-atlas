// 吉岡美術館 静寂の棟 S-05 世界が眠っている間に
// 高台から見下ろす、眠った港町。細かく描いた家々の窓に明かりがともり、湾には大きな月の道。
// ・街に触れると、どこかの窓の、架空の誰かの夜が一行見え、その窓の明かりがゆっくり消える。たくさん眠らせると、起きている窓が一つだけ残る
// ・空に触れると流れ星。三つ流れると、家々から灯籠がのぼる。灯籠は、ときどき自然にものぼっていく
// ・ときどき、小さな魔女が月の前を横切って、ふっと消える
// ・屋根の上で寄り添う三匹の猫に触れると、三匹とも丸くなって眠る
// ・しばらくいると、山の奥から朝日がのぼり、空を渡って、また山の奥へ沈み、ゆっくり夜に戻る
// 太陽を山の奥から昇らせ山の奥へ沈める／太陽の中心を黒くしない（paint.js 側も直した）／
//   魔女のほうきの穂と星くずが、いつも進む向きの後ろに来るように／猫を三匹に／昼の窓が手前の家の上に浮く不具合を直す／
//   夜の街を、すみれ色の空とやわらかな雲、琥珀色の窓に（構図は変えない）
// 2D の canvas だけで描く。外部の読み込み・保存・通信はない。HTML 文字列の差し込みは使わない。点滅はしない
(function () {
  'use strict';
  const D = document, B = D.body, G = window;
  const EN = (D.documentElement.lang || '').toLowerCase().startsWith('en');
  const L = (ja, en) => (EN ? en : ja);
  const $ = (id) => D.getElementById(id);
  const cv = $('scene');
  if (!cv || !cv.getContext) return;
  const cx = cv.getContext('2d');
  if (!cx) return;
  const reduce = !!(G.matchMedia && G.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const TAU = Math.PI * 2;
  const R = (a, b) => a + (b - a) * Math.random();
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
  const easeIO = (t) => { t = clamp(t, 0, 1); return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; };
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const emit = (t, v) => { try { G.dispatchEvent(new CustomEvent('mu-sleep', { detail: { t, v: v || 0 } })); } catch (e) { } };
  function rng(seed) { let s = (seed * 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const rgb = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a == null ? 1 : a.toFixed(3)})`;

  // 窓の向こうの、架空の誰かの夜（もとの展示と同じ言葉）
  const SLEEP_LINES = EN ? [
    'Someone washing rice for tomorrow.', 'Someone closing a half-read novel.', 'Someone who cannot sleep, drinking a warm coffee.', 'Someone who did nothing today and ended the day anyway.',
    'Someone ironing a shirt for an interview.', 'Someone listening to the rain they cannot hear from here.', 'Someone folding a child’s small socks.', 'Someone rereading an old message and smiling.',
    'Someone feeding a cat that came back late.', 'Someone writing a letter they may never send.', 'Someone on a night shift, eating a cold rice ball.', 'Someone watering a plant they forgot this morning.',
    'Someone deciding to rest tomorrow.', 'Someone counting the ceiling’s stains again.', 'Someone humming a song from long ago.', 'Someone waiting for the kettle to boil.',
    'Someone practising a speech in a whisper.', 'Someone who finally cried, and then slept.', 'Someone fixing a broken umbrella.', 'Someone reading the same page for the third time.',
    'Someone turning off the TV and listening to the quiet.', 'Someone stroking a dog’s ear until it sleeps.', 'Someone putting away the last plate.', 'Someone looking at the same window you are.',
    'Someone wrapping a present early.', 'Someone stretching a stiff back.', 'Someone writing tomorrow’s to-do list, then crossing out half.', 'Someone who is just breathing, and that is enough.',
    'Someone peeling a mandarin in the dark.', 'Someone listening to an old radio programme.', 'Someone sewing a button back on.', 'Someone who took a long bath and forgot the time.',
    'Someone checking that the baby is breathing.', 'Someone translating a poem, one word at a time.', 'Someone lying awake, planning a trip they may never take.', 'Someone who said sorry today.',
    'Someone drawing in a sketchbook nobody will see.', 'Someone eating ice cream straight from the tub.', 'Someone baking bread for the morning.', 'Someone switching off the light at last.',
  ] : [
    '明日のために、米を研いでいる人。', '読みかけの小説を閉じた人。', '眠れずに、温かい珈琲を飲んでいる人。', '今日は何もせず、一日を終えた人。',
    '面接のために、シャツにアイロンをかけている人。', '雨の音を聞きながら、目を閉じている人。', '子どもの小さな靴下をたたんでいる人。', '古いメッセージを読み返して、少し笑った人。',
    '遅く帰ってきた猫に、ごはんをあげている人。', '出すかどうか分からない手紙を書いている人。', '夜勤の休憩に、冷めたおにぎりを食べている人。', '朝あげ忘れた植木に、水をやっている人。',
    '明日は休もうと決めた人。', '天井のしみを、また数えている人。', '昔の歌を、小さく口ずさんでいる人。', 'やかんのお湯が沸くのを待っている人。',
    '小さな声で、あいさつの練習をしている人。', 'やっと泣けて、そのまま眠った人。', '壊れた傘を直している人。', '同じページを三回読んでいる人。',
    'テレビを消して、静けさを聞いている人。', '犬の耳をなでて、寝かしつけている人。', '最後のお皿をしまった人。', 'あなたと同じ窓を見ている人。',
    '少し早めに、贈り物を包んでいる人。', 'こわばった背中を伸ばしている人。', '明日のやることを書いて、半分を消した人。', 'ただ息をしているだけの人。それで十分な人。',
    '暗い部屋で、みかんをむいている人。', '古いラジオの番組を聞いている人。', 'とれたボタンを付け直している人。', '長風呂をして、時間を忘れた人。',
    '赤ちゃんの寝息を確かめている人。', '詩を一語ずつ訳している人。', '行けるか分からない旅の計画を立てている人。', '今日、ごめんねと言えた人。',
    '誰にも見せないスケッチを描いている人。', 'アイスを容器のまま食べている人。', '朝のパンを焼いている人。', 'やっと明かりを消した人。',
  ];

  let W = 1, H = 1, dpr = 1, quality = 'auto', U = 50, HZ = 0;
  let T = 0, last = 0, paused = false, speed = 1, dirty = true;
  // 一日：夜 → 夜明け（まぶしい朝日）→ 朝 → また夜へ
  const P_NIGHT = 150, P_DAWN = 24, P_DAY = 30, P_DUSK = 26, PERIOD = P_NIGHT + P_DAWN + P_DAY + P_DUSK, SUN_SET = 0.6;
  let SKY = { n: 1, dawn: 0, sun: 0, day: 0 };
  let HOUSES = [], WINS = [], CHIMS = [], LAMPS = [], MOON = null;
  const SHOOT = [], LANT = [], SMOKE = [], ZZ = [];
  let shootN = 0, lantNext = 30, witch = null, witchNext = 22, tram = null, tramNext = 12, userOff = 0, allT = -1, lastWin = null, lineEl = null;
  const CAT = { sleep: -1 };

  // =====================================================================
  // 町をつくる（大きさが変わったときだけ）
  // =====================================================================
  const PAL = [[236, 224, 200], [226, 196, 150], [196, 206, 214], [205, 130, 100], [240, 232, 218], [214, 186, 160], [170, 188, 200], [228, 210, 176]];
  const ROOF = [[160, 72, 52], [120, 60, 50], [90, 100, 120], [140, 88, 66], [70, 84, 104]];
  let CITY = null, STARS = null, GLOW = null, MOONS = null, CLOUDS = null;
  function build() {
    const r = rng(17);
    const port = W / H < 0.9;
    HZ = H * (port ? 0.42 : 0.47);
    U = Math.min(W / 30, H / 17) * (port ? 1.7 : 1);
    const mr = Math.min(W, H) * (port ? 0.105 : 0.085);
    MOON = { x: W * (port ? 0.7 : 0.74), y: H * (port ? 0.17 : 0.2), r: mr };
    HOUSES = []; WINS = []; CHIMS = []; LAMPS = [];
    const rows = port ? 8 : 7;
    for (let row = 0; row < rows; row++) {
      const d = row / (rows - 1), sc = lerp(0.38, 1.35, Math.pow(d, 1.15)) * U, base = lerp(HZ + H * 0.11, H * 0.92, Math.pow(d, 0.9));
      let x = -r() * sc * 2;
      while (x < W + sc) {
        const w = sc * (1.3 + r() * 1.3), h = sc * (1.4 + r() * 1.5) + (row < 2 ? sc * r() * 0.6 : 0);
        const hs = { row, d, x, y: base, w, h, sc, col: PAL[(r() * PAL.length) | 0].map((v) => v + (r() - 0.5) * 18), roof: ROOF[(r() * ROOF.length) | 0], type: r() < 0.62 ? 'gable' : r() < 0.6 ? 'hip' : 'flat', rh: sc * (0.6 + r() * 0.7), tree: r() < 0.22 };
        // 時計の塔と、丸屋根（それぞれ一つ）
        if (row === 1 && !HOUSES.some((q) => q.type === 'tower') && x > W * 0.18 && x < W * 0.4) { hs.type = 'tower'; hs.w = sc * 1.1; hs.h = sc * 5.2; hs.col = [228, 214, 190]; }
        if (row === 2 && !HOUSES.some((q) => q.type === 'dome') && x > W * 0.6 && x < W * 0.8) { hs.type = 'dome'; hs.w = sc * 2.4; hs.h = sc * 2.6; hs.col = [238, 230, 214]; hs.roof = [80, 120, 120]; }
        HOUSES.push(hs);
        // 窓
        const cols = Math.max(1, Math.floor(w / (sc * 0.5))), fl = Math.max(1, Math.floor((hs.h - sc * 0.5) / (sc * 0.62)));
        const ww = sc * 0.17, wh = sc * 0.26, gx = (hs.w - cols * ww) / (cols + 1);
        if (hs.type !== 'dome' && hs.type !== 'tower') {
          for (let f = 0; f < fl; f++) for (let c = 0; c < cols; c++) {
            if (r() < 0.12) continue;
            const wx = hs.x + gx + c * (ww + gx), wy = base - sc * 0.45 - (f + 1) * (hs.h - sc * 0.45) / (fl + 0.4);
            WINS.push({ x: wx, y: wy, w: ww, h: wh, d, lit: r() < 0.36 ? 1 : 0, tgt: 0, next: r() * 40, warm: r(), cur: r() < 0.5, user: false, hs });
          }
        } else if (hs.type === 'tower') {
          WINS.push({ x: hs.x + hs.w / 2 - sc * 0.1, y: base - hs.h * 0.45, w: sc * 0.2, h: sc * 0.34, d, lit: 1, tgt: 1, next: 99, warm: 0.6, cur: false, user: false, hs });
        }
        for (const wn of WINS) if (wn.tgt === 0) wn.tgt = wn.lit;
        if (hs.type === 'gable' || hs.type === 'hip') if (r() < 0.45) { const chx = hs.x + hs.w * (0.2 + r() * 0.6); CHIMS.push({ x: chx, y: base - hs.h - hs.rh * 0.55, sc, smoke: r() < 0.5, ph: r() * TAU, hs }); }
        if (r() < 0.3) LAMPS.push({ x: x + w + sc * 0.1, y: base - sc * 0.05, sc, hs });
        x += w * (0.86 + r() * 0.12);
      }
    }
    drawCityCache(r);
    for (const wn of WINS) if (wn.attic && wn.tgt === 0) wn.tgt = wn.lit;
    drawSkyCache();
  }
  function roofPath(c, hs) {
    const { x, y, w, h, rh } = hs, top = y - h;
    c.beginPath();
    if (hs.type === 'gable') { c.moveTo(x - hs.sc * 0.08, top); c.lineTo(x + w / 2, top - rh); c.lineTo(x + w + hs.sc * 0.08, top); }
    else if (hs.type === 'hip') { c.moveTo(x - hs.sc * 0.08, top); c.lineTo(x + w * 0.25, top - rh * 0.8); c.lineTo(x + w * 0.75, top - rh * 0.8); c.lineTo(x + w + hs.sc * 0.08, top); }
    else { c.moveTo(x - hs.sc * 0.04, top); c.lineTo(x - hs.sc * 0.04, top - hs.sc * 0.12); c.lineTo(x + w + hs.sc * 0.04, top - hs.sc * 0.12); c.lineTo(x + w + hs.sc * 0.04, top); }
    c.closePath();
  }
  function frames(c, hs) {
    // 煙突と街灯も、その家といっしょに描く（奥のものが手前の家の上に浮かないように）
    for (const ch of CHIMS) if (ch.hs === hs) { c.fillStyle = 'rgb(150,100,80)'; c.fillRect(ch.x - ch.sc * 0.08, ch.y - ch.sc * 0.4, ch.sc * 0.16, ch.sc * 0.5); c.fillStyle = 'rgb(110,70,60)'; c.fillRect(ch.x - ch.sc * 0.11, ch.y - ch.sc * 0.44, ch.sc * 0.22, ch.sc * 0.07); }
    const nx = HOUSES[HOUSES.indexOf(hs) + 1];
    if (!nx || nx.row !== hs.row) for (const lp of LAMPS) if (lp.hs.row === hs.row) { c.strokeStyle = 'rgb(40,40,50)'; c.lineWidth = Math.max(0.6, lp.sc * 0.03); c.beginPath(); c.moveTo(lp.x, lp.y); c.lineTo(lp.x, lp.y - lp.sc * 0.7); c.stroke(); c.fillStyle = 'rgb(60,60,70)'; c.fillRect(lp.x - lp.sc * 0.06, lp.y - lp.sc * 0.82, lp.sc * 0.12, lp.sc * 0.14); }
    for (const wn of WINS) {
      if (wn.hs !== hs || wn.attic) continue;
      const haze = (1 - wn.d) * 0.45;
      c.fillStyle = rgb(mix([40, 44, 72], [150, 160, 190], haze)); c.fillRect(wn.x, wn.y, wn.w, wn.h);
      c.strokeStyle = rgb(mix([250, 244, 230], [190, 196, 214], haze), 0.9); c.lineWidth = Math.max(0.5, wn.w * 0.12); c.strokeRect(wn.x, wn.y, wn.w, wn.h);
      if (wn.d > 0.3) { c.lineWidth = Math.max(0.4, wn.w * 0.06); c.beginPath(); c.moveTo(wn.x + wn.w / 2, wn.y); c.lineTo(wn.x + wn.w / 2, wn.y + wn.h); c.moveTo(wn.x, wn.y + wn.h * 0.45); c.lineTo(wn.x + wn.w, wn.y + wn.h * 0.45); c.stroke(); c.fillStyle = rgb(mix([240, 234, 220], [190, 196, 214], haze)); c.fillRect(wn.x - wn.w * 0.12, wn.y + wn.h, wn.w * 1.24, wn.h * 0.1); }
    }
  }
  // 手前に描かれる家・木・屋根に隠れる窓は、明かりも灯さない
  function markHidden(ry) {
    const boxes = HOUSES.map((hs, i) => {
      const top = hs.y - hs.h - (hs.type === 'tower' ? hs.sc * 1.6 : hs.type === 'dome' ? hs.sc * 0.4 : hs.type === 'flat' ? hs.sc * 0.12 : hs.rh);
      return { i, x0: hs.x - hs.sc * (hs.tree ? 0.75 : 0.1), x1: hs.x + hs.w + hs.sc * 0.1, y0: top, y1: hs.y };
    });
    for (const lp of LAMPS) {
      lp.hid = false;
      for (let j = 0; j < boxes.length; j++) { const b = boxes[j]; if (HOUSES[j].row > lp.hs.row && lp.x > b.x0 && lp.x < b.x1 && lp.y - lp.sc * 0.75 > b.y0 && lp.y - lp.sc * 0.75 < b.y1) { lp.hid = true; break; } }
      if (lp.y - lp.sc * 0.8 > ry + 6 - (lp.x / W) * 10) lp.hid = true;
    }
    for (const wn of WINS) {
      const k = HOUSES.indexOf(wn.hs); wn.hid = false;
      for (let j = k + 1; j < boxes.length; j++) { const b = boxes[j]; if (wn.x + wn.w > b.x0 && wn.x < b.x1 && wn.y + wn.h > b.y0 && wn.y < b.y1) { wn.hid = true; break; } }
      // 手前の大きな屋根の下
      if (!wn.hid && wn.y + wn.h > ry + 6 - ((wn.x + wn.w / 2) / W) * 10 - 1) wn.hid = true;
      // 手前の煙突のうしろ
      const fx = W * 0.86; if (!wn.hid && wn.x + wn.w > fx - U * 0.06 && wn.x < fx + U * 0.56 && wn.y + wn.h > ry - 10 - U * 1.18) wn.hid = true;
    }
  }
  function drawCityCache(r) {
    if (!CITY) CITY = D.createElement('canvas');
    CITY.width = cv.width; CITY.height = cv.height;
    const c = CITY.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
    const br = rng(91); // 壁の筆あと用（家の形の乱数とは別にする）
    // 遠い山（湾の向こう）
    for (let i = 0; i < 2; i++) {
      c.fillStyle = i ? 'rgb(128,140,170)' : 'rgb(158,168,196)';
      c.beginPath(); c.moveTo(0, HZ); for (let x = 0; x <= W + 4; x += 4) c.lineTo(x, HZ - ridgeH(x, i)); c.lineTo(W, HZ); c.closePath(); c.fill();
    }
    // 海
    const sg = c.createLinearGradient(0, HZ, 0, HZ + H * 0.12); sg.addColorStop(0, 'rgb(150,170,200)'); sg.addColorStop(1, 'rgb(90,110,150)');
    c.fillStyle = sg; c.fillRect(0, HZ, W, H * 0.2);
    // 橋（湾にかかる、石のアーチ）
    const by = HZ + H * 0.035, bx0 = W * 0.05, bx1 = W * 0.55;
    c.fillStyle = 'rgb(120,120,140)'; c.fillRect(bx0, by - 4, bx1 - bx0, 5);
    for (let x = bx0; x < bx1; x += W * 0.045) { c.beginPath(); c.moveTo(x, by); c.quadraticCurveTo(x + W * 0.0225, by + H * 0.02, x + W * 0.045, by); c.lineTo(x + W * 0.045, by + H * 0.03); c.lineTo(x, by + H * 0.03); c.closePath(); c.fill(); }
    // 町の立つ丘（家と家のすきまから海が帯のように見えないよう、岸から手前は土と庭の緑）
    {
      const y0 = HZ + H * 0.075;
      const lg = c.createLinearGradient(0, y0, 0, H); lg.addColorStop(0, 'rgb(128,128,122)'); lg.addColorStop(0.35, 'rgb(122,112,98)'); lg.addColorStop(1, 'rgb(96,80,70)');
      c.fillStyle = lg; c.beginPath(); c.moveTo(0, y0 + 3); for (let x = 0; x <= W + 8; x += 8) c.lineTo(x, y0 + Math.sin(x / 37) * 2 + Math.sin(x / 13) * 1); c.lineTo(W, H); c.lineTo(0, H); c.closePath(); c.fill();
      // 庭木と石垣のむら
      for (let i = 0; i < 260; i++) {
        const yy = y0 + br() * (H - y0), d = (yy - y0) / (H - y0), rr = U * (0.12 + d * 0.45) * (0.6 + br() * 0.8), xx = br() * W;
        c.fillStyle = br() < 0.62 ? `rgba(${(64 + br() * 30) | 0},${(92 + br() * 30) | 0},${(70 + br() * 20) | 0},0.85)` : `rgba(150,136,116,0.5)`;
        c.beginPath(); c.ellipse(xx, yy, rr, rr * 0.7, 0, 0, TAU); c.fill();
      }
    }
    // 家々（奥から手前へ）
    for (const hs of HOUSES) {
      const { x, y, w, h, sc } = hs, top = y - h, haze = (1 - hs.d) * 0.45;
      const col = mix(hs.col, [170, 180, 205], haze), rc = mix(hs.roof, [150, 160, 190], haze);
      if (hs.tree) { c.fillStyle = rgb(mix([60, 90, 70], [150, 160, 190], haze)); for (let k = 0; k < 4; k++) { c.beginPath(); c.arc(x - sc * 0.3 + k * sc * 0.18, y - sc * (0.6 + (k % 2) * 0.25), sc * 0.42, 0, TAU); c.fill(); } }
      if (hs.type === 'tower') {
        c.fillStyle = rgb(col); c.fillRect(x, top, w, h);
        c.fillStyle = rgb(mix(col, [0, 0, 0], 0.18)); c.fillRect(x + w * 0.75, top, w * 0.25, h);
        c.fillStyle = rgb(rc); c.beginPath(); c.moveTo(x - sc * 0.1, top); c.lineTo(x + w / 2, top - sc * 1.6); c.lineTo(x + w + sc * 0.1, top); c.closePath(); c.fill();
        c.fillStyle = 'rgb(250,246,232)'; c.beginPath(); c.arc(x + w / 2, top + sc * 0.6, sc * 0.32, 0, TAU); c.fill(); c.strokeStyle = 'rgb(60,50,40)'; c.lineWidth = Math.max(0.8, sc * 0.03); c.stroke();
        c.beginPath(); c.moveTo(x + w / 2, top + sc * 0.6); c.lineTo(x + w / 2, top + sc * 0.4); c.moveTo(x + w / 2, top + sc * 0.6); c.lineTo(x + w / 2 + sc * 0.15, top + sc * 0.62); c.stroke();
        hs.clock = [x + w / 2, top + sc * 0.6, sc * 0.32];
        frames(c, hs);
        continue;
      }
      if (hs.type === 'dome') {
        c.fillStyle = rgb(col); c.fillRect(x, top + sc * 0.6, w, h - sc * 0.6);
        c.fillStyle = rgb(mix(col, [0, 0, 0], 0.15)); for (let k = 0; k < 4; k++) c.fillRect(x + w * (0.12 + k * 0.22), top + sc * 1.1, sc * 0.16, h - sc * 1.3);
        const dg = c.createLinearGradient(x, 0, x + w, 0); dg.addColorStop(0, rgb(mix(rc, [255, 255, 255], 0.25))); dg.addColorStop(1, rgb(mix(rc, [0, 0, 0], 0.3)));
        c.fillStyle = dg; c.beginPath(); c.ellipse(x + w / 2, top + sc * 0.62, w * 0.36, sc * 1.0, 0, Math.PI, TAU); c.fill();
        c.fillStyle = rgb(rc); c.fillRect(x + w / 2 - sc * 0.05, top - sc * 0.75, sc * 0.1, sc * 0.4);
        continue;
      }
      // 壁
      const g = c.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, rgb(mix(col, [255, 255, 255], 0.06))); g.addColorStop(0.7, rgb(col)); g.addColorStop(1, rgb(mix(col, [0, 0, 0], 0.16)));
      c.fillStyle = g; c.fillRect(x, top, w, h);
      // 壁の筆あと：やわらかな明暗のむら（絵の具を置いたような質感）
      if (sc > U * 0.5) {
        const nk = Math.round(w / sc * 3);
        for (let k = 0; k < nk; k++) { const sx2 = x + br() * w, sw = sc * (0.06 + br() * 0.16), sh = h * (0.25 + br() * 0.6), sy2 = top + br() * (h - sh); c.fillStyle = br() < 0.5 ? `rgba(255,248,236,${(0.04 + br() * 0.06).toFixed(3)})` : `rgba(60,48,90,${(0.03 + br() * 0.05).toFixed(3)})`; c.fillRect(sx2, sy2, sw, sh); }
      }
      // 足もとの影（家の根元を少し沈めて、奥行きを出す）
      { const ag = c.createLinearGradient(0, y - sc * 0.55, 0, y); ag.addColorStop(0, 'rgba(40,30,70,0)'); ag.addColorStop(1, `rgba(40,30,70,${(0.28 * hs.d + 0.06).toFixed(3)})`); c.fillStyle = ag; c.fillRect(x, y - sc * 0.55, w, sc * 0.55); }
      // 煉瓦の家は目地を描く
      if (col[0] > 180 && col[1] < 150) { c.strokeStyle = rgb(mix(col, [0, 0, 0], 0.15), 0.6); c.lineWidth = 0.5; for (let yy = top + sc * 0.12; yy < y; yy += sc * 0.12) { c.beginPath(); c.moveTo(x, yy); c.lineTo(x + w, yy); c.stroke(); } }
      // 屋根
      c.fillStyle = rgb(rc); roofPath(c, hs); c.fill();
      c.strokeStyle = rgb(mix(rc, [0, 0, 0], 0.3), 0.7); c.lineWidth = Math.max(0.5, sc * 0.02);
      if (hs.type !== 'flat') for (let k = 1; k < 5; k++) { const yy = top - hs.rh * (hs.type === 'hip' ? 0.8 : 1) * (k / 5); const hw = (hs.type === 'gable' ? (1 - k / 5) * (w / 2 + sc * 0.08) : (w / 2 + sc * 0.08) - k / 5 * w * 0.25); c.beginPath(); c.moveTo(x + w / 2 - hw, yy); c.lineTo(x + w / 2 + hw, yy); c.stroke(); }
      c.fillStyle = 'rgba(0,0,0,.16)'; c.fillRect(x, top, w, sc * 0.08);
      // 屋根裏の小窓
      if (hs.type === 'gable' && hs.rh > sc * 0.9) WINS.push({ x: x + w / 2 - sc * 0.08, y: top - hs.rh * 0.45, w: sc * 0.16, h: sc * 0.18, d: hs.d, lit: r() < 0.3 ? 1 : 0, tgt: 0, next: r() * 50, warm: r(), cur: false, user: false, hs, attic: true });
      // 扉
      c.fillStyle = rgb(mix([90, 60, 40], [150, 160, 190], haze)); c.fillRect(x + w * (0.15 + r() * 0.5), y - sc * 0.42, sc * 0.2, sc * 0.42);
      // 花箱と、ひさし
      if (hs.d > 0.35 && r() < 0.5) { c.fillStyle = rgb(mix([130, 80, 60], [150, 160, 190], haze)); c.fillRect(x + sc * 0.1, y - sc * 0.95, w - sc * 0.2, sc * 0.05); }
      // 窓の枠は、その家を描いたすぐあとに描く（後ろの家の窓が手前の家の上に浮かないように）
      frames(c, hs);
    }
    // 手前の大きな屋根（猫が歩く棟）
    const ry = H * (W / H < 0.9 ? 0.88 : 0.845);
    const rg = c.createLinearGradient(0, ry, 0, H); rg.addColorStop(0, 'rgb(170,86,60)'); rg.addColorStop(1, 'rgb(110,52,40)');
    c.fillStyle = rg; c.beginPath(); c.moveTo(-10, ry + 6); c.lineTo(W + 10, ry - 4); c.lineTo(W + 10, H + 10); c.lineTo(-10, H + 10); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(70,30,20,.6)'; c.lineWidth = 1; for (let x = -10; x < W + 20; x += U * 0.32) { c.beginPath(); c.moveTo(x, ry + 6 - (x / W) * 10); c.quadraticCurveTo(x + U * 0.16, ry + 14, x + U * 0.32, ry + 6 - ((x + U * 0.32) / W) * 10); c.stroke(); }
    for (let yy = ry + U * 0.35; yy < H; yy += U * 0.3) { c.beginPath(); c.moveTo(0, yy); c.lineTo(W, yy - 8); c.stroke(); }
    c.fillStyle = 'rgb(190,110,80)'; c.beginPath(); c.moveTo(-10, ry + 6); c.lineTo(W + 10, ry - 4); c.lineTo(W + 10, ry + 2); c.lineTo(-10, ry + 12); c.closePath(); c.fill();
    CAT.y0 = ry; // 棟の高さ（左端）
    markHidden(ry);
    // 手前の煙突
    const fx = W * 0.86, fy = ry - 10;
    c.fillStyle = 'rgb(150,90,70)'; c.fillRect(fx, fy - U * 1.1, U * 0.5, U * 1.15); c.fillStyle = 'rgb(120,70,56)'; c.fillRect(fx - U * 0.06, fy - U * 1.18, U * 0.62, U * 0.14);
    CHIMS.push({ x: fx + U * 0.25, y: fy - U * 1.18, sc: U * 1.6, smoke: true, ph: 0, front: true });
  }
  function drawSkyCache() {
    // 星（何百もの小さな点）と天の川は一度だけ描く
    if (!STARS) STARS = D.createElement('canvas');
    STARS.width = cv.width; STARS.height = Math.ceil(HZ * dpr);
    const c = STARS.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, HZ);
    const r = rng(5);
    c.save(); c.translate(W * 0.5, HZ * 0.5); c.rotate(-0.5);
    for (let i = 0; i < 1400; i++) { const x = (r() - 0.5) * W * 1.6, y = (r() + r() + r() - 1.5) * HZ * 0.12; c.fillStyle = `rgba(220,225,255,${(0.04 + r() * 0.1).toFixed(3)})`; c.beginPath(); c.arc(x, y, 0.6 + r() * 1.6, 0, TAU); c.fill(); }
    c.restore();
    for (let i = 0; i < 420; i++) { const x = r() * W, y = r() * HZ * 0.98, s = r(); c.fillStyle = `rgba(240,242,255,${(0.25 + s * 0.65).toFixed(3)})`; c.fillRect(x, y, s > 0.94 ? 2 : 1.1, s > 0.94 ? 2 : 1.1); }
    // 光のにじみ（窓・灯籠に使う）
    if (!GLOW) { GLOW = D.createElement('canvas'); GLOW.width = GLOW.height = 64; const g = GLOW.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,200,120,1)'); gr.addColorStop(0.25, 'rgba(255,170,90,.45)'); gr.addColorStop(1, 'rgba(255,150,70,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }
    // やわらかな雲（夜・朝焼け・昼の三色。筆でぽんぽんと置いたような丸い重なり）
    CLOUDS = [0, 1, 2].map((v) => { const k = D.createElement('canvas'); k.width = Math.ceil(W * dpr); k.height = Math.ceil(HZ * dpr); return k; });
    const cr = rng(29), puffs = [];
    const port = W / H < 0.9, bands = [[0.3, 0.1], [0.55, 0.12], [0.8, 0.08]];
    for (const [by, bh] of bands) {
      let x = cr() * W * 0.1;
      while (x < W * 0.98) {
        const rw = W * (0.05 + cr() * 0.07) * (port ? 1.6 : 1), n = 3 + ((cr() * 4) | 0), y0 = HZ * (by + (cr() - 0.5) * bh);
        if (cr() < 0.72) for (let j = 0; j < n; j++) puffs.push({ x: x + j * rw * 0.55 + (cr() - 0.5) * rw * 0.3, y: y0 - Math.sin((j + 0.5) / n * Math.PI) * rw * 0.35 + (cr() - 0.5) * rw * 0.15, r: rw * (0.45 + cr() * 0.4) * Math.sin((j + 0.6) / (n + 0.2) * Math.PI) + rw * 0.2, b: by });
        x += rw * (n * 0.55 + 0.6 + cr() * 1.4);
      }
    }
    // 横につなぎ目なく流せるよう、端にかかる雲は反対側にも置く
    for (const p of puffs.slice()) { if (p.x - p.r < 0) puffs.push({ ...p, x: p.x + W }); if (p.x + p.r > W) puffs.push({ ...p, x: p.x - W }); }
    const tints = [
      // 夜：すみれ色の雲、上のふちだけ月明かり
      { body: [84, 74, 136], body2: [52, 46, 100], rim: [200, 196, 236], a: 0.5 },
      // 朝焼け・夕焼け：桃色と橙
      { body: [250, 168, 150], body2: [190, 120, 150], rim: [255, 226, 180], a: 0.55 },
      // 昼：白い雲、下は淡い青灰
      { body: [250, 250, 252], body2: [196, 206, 228], rim: [255, 255, 255], a: 0.6 },
    ];
    tints.forEach((tn, v) => {
      const k = CLOUDS[v].getContext('2d'); k.setTransform(dpr, 0, 0, dpr, 0, 0); k.clearRect(0, 0, W, HZ);
      for (const p of puffs) {
        const g = k.createRadialGradient(p.x, p.y + p.r * 0.25, p.r * 0.1, p.x, p.y, p.r);
        g.addColorStop(0, rgb(tn.body2, tn.a)); g.addColorStop(0.6, rgb(mix(tn.body2, tn.body, 0.6), tn.a * 0.75)); g.addColorStop(1, rgb(tn.body, 0));
        k.fillStyle = g; k.beginPath(); k.arc(p.x, p.y, p.r, 0, TAU); k.fill();
      }
      k.globalCompositeOperation = 'lighter';
      for (const p of puffs) {
        const g = k.createRadialGradient(p.x - p.r * 0.15, p.y - p.r * 0.45, 0, p.x - p.r * 0.15, p.y - p.r * 0.45, p.r * 0.7);
        g.addColorStop(0, rgb(tn.rim, tn.a * 0.32)); g.addColorStop(1, rgb(tn.rim, 0));
        k.fillStyle = g; k.beginPath(); k.arc(p.x - p.r * 0.15, p.y - p.r * 0.45, p.r * 0.7, 0, TAU); k.fill();
      }
      k.globalCompositeOperation = 'source-over';
    });
    // 月
    if (!MOONS) MOONS = D.createElement('canvas');
    const mr = MOON.r, ms = Math.ceil(mr * 2 * dpr) + 4; MOONS.width = MOONS.height = ms;
    const m = MOONS.getContext('2d'); m.setTransform(dpr, 0, 0, dpr, 0, 0); const mc = mr + 2 / dpr;
    const mg = m.createRadialGradient(mc - mr * 0.3, mc - mr * 0.3, mr * 0.1, mc, mc, mr); mg.addColorStop(0, '#fffef6'); mg.addColorStop(0.75, '#f4eed6'); mg.addColorStop(1, '#ddd3b0');
    m.fillStyle = mg; m.beginPath(); m.arc(mc, mc, mr, 0, TAU); m.fill();
    const mr2 = rng(13);
    for (let i = 0; i < 12; i++) { const a = mr2() * TAU, q = mr2() * mr * 0.68, rr = mr * (0.1 + mr2() * 0.22), x = mc + Math.cos(a) * q, y = mc + Math.sin(a) * q, gg = m.createRadialGradient(x, y, 0, x, y, rr); gg.addColorStop(0, `rgba(165,155,130,${(0.08 + mr2() * 0.08).toFixed(3)})`); gg.addColorStop(1, 'rgba(165,155,130,0)'); m.fillStyle = gg; m.beginPath(); m.arc(x, y, rr, 0, TAU); m.fill(); }
    for (let i = 0; i < 26; i++) { const a = mr2() * TAU, q = mr2() * mr * 0.9; m.strokeStyle = 'rgba(150,140,120,.1)'; m.lineWidth = 0.6; m.beginPath(); m.arc(mc + Math.cos(a) * q, mc + Math.sin(a) * q, mr * 0.03 + mr2() * mr * 0.05, 0, TAU); m.stroke(); }
  }

  // =====================================================================
  // 空・一日の移ろい
  // =====================================================================
  function updateSky() {
    const t = T % PERIOD;
    let n = 1, dawn = 0, sun = 0, day = 0;
    if (t < P_NIGHT) { n = 1; }
    else if (t < P_NIGHT + P_DAWN) { const k = (t - P_NIGHT) / P_DAWN; n = 1 - ease(k * 1.2); dawn = Math.sin(Math.min(1, k * 1.1) * Math.PI) * 0.8 + ease(k) * 0.2; sun = ease(k); day = ease((k - 0.5) * 2); }
    else if (t < P_NIGHT + P_DAWN + P_DAY) { const k = (t - P_NIGHT - P_DAWN) / P_DAY; n = 0; sun = 1 + k * 0.3; day = 1; dawn = 0.2 * (1 - k); }
    else { const k = (t - P_NIGHT - P_DAWN - P_DAY) / P_DUSK; n = ease((k - 0.25) / 0.75); sun = (1.3) * (1 - ease(k * 1.3)); day = 1 - ease(k / 0.7); dawn = Math.sin(clamp(k / 0.8, 0, 1) * Math.PI) * 0.6; }
    // 太陽の道のり：夜明けのはじめに山の奥から顔を出し、夕方の半ばすぎに山の奥へ沈む（0〜1、範囲の外は見えない）
    const sp = (t - P_NIGHT) / (P_DAWN + P_DAY + P_DUSK * SUN_SET);
    SKY = { n, dawn, sun, day, t, sp };
    cv.__day = Math.max(day, 0.5 * clamp(sun, 0, 1)); // 光の絵筆（paint.js）に昼の明るさを伝える（昼は光のにじみを控えめに）
  }
  function drawSky(c) {
    const { n, dawn, day } = SKY;
    const top = mix(mix([120, 170, 230], [8, 10, 34], n), [255, 150, 130], dawn * 0.15);
    const mid = mix(mix([170, 205, 240], [30, 30, 80], n), [255, 160, 150], dawn * 0.55);
    const low = mix(mix([230, 236, 240], [72, 64, 122], n), [255, 200, 120], dawn * 0.9);
    const g = c.createLinearGradient(0, 0, 0, HZ); g.addColorStop(0, rgb(top)); g.addColorStop(0.6, rgb(mid)); g.addColorStop(1, rgb(low));
    c.fillStyle = g; c.fillRect(0, 0, W, HZ + 2);
    if (n > 0.02) { c.globalAlpha = n; c.drawImage(STARS, 0, 0, W, HZ); c.globalAlpha = 1; }
    void day;
  }
  function drawClouds(c) {
    if (!CLOUDS) return;
    const { n, dawn, day } = SKY, wN = n, wD = clamp(dawn * 1.3, 0, 1) * (1 - n * 0.7), wY = day * (1 - clamp(dawn * 1.2, 0, 1)), sum = wN + wD + wY || 1;
    const off = ((T * W * 0.0016) % W + W) % W;
    for (const [k, w] of [[0, wN], [1, wD], [2, wY]]) {
      const a = w / sum * (k === 0 ? 0.85 : 1) * (sum > 1 ? 1 : sum); if (a < 0.01) continue;
      c.globalAlpha = a; c.drawImage(CLOUDS[k], off, 0, W, HZ); c.drawImage(CLOUDS[k], off - W, 0, W, HZ);
    }
    c.globalAlpha = 1;
  }
  function drawMoon(c) {
    const { n } = SKY; if (n < 0.02) return;
    const m = MOON, a = n;
    const sink = (1 - n) * H * 0.12;
    const g = c.createRadialGradient(m.x, m.y + sink, m.r * 0.8, m.x, m.y + sink, m.r * 5); g.addColorStop(0, `rgba(255,248,220,${(0.32 * a).toFixed(3)})`); g.addColorStop(0.35, `rgba(190,205,255,${(0.1 * a).toFixed(3)})`); g.addColorStop(1, 'rgba(190,205,255,0)');
    c.fillStyle = g; c.fillRect(m.x - m.r * 5, m.y + sink - m.r * 5, m.r * 10, m.r * 10);
    c.globalAlpha = a; c.drawImage(MOONS, m.x - m.r - 2 / dpr, m.y + sink - m.r - 2 / dpr, MOONS.width / dpr, MOONS.height / dpr); c.globalAlpha = 1;
  }
  // 山の稜線の高さ（町の絵の山と、太陽の見え隠れで同じ形を使う）
  function ridgeH(x, i) {
    const t = x / W, gap = 1 - 0.85 * Math.exp(-Math.pow((t - 0.52) / 0.09, 2));
    return (i ? 0.06 : 0.1) * H * (0.35 + 0.65 * Math.pow(Math.sin(t * 3.2 + i * 1.7), 2)) * gap + Math.sin(x / 23 + i) * 1.5 + Math.sin(x / 71 + i * 2) * 4;
  }
  const ridgeY = (x) => HZ - Math.max(ridgeH(x, 0), ridgeH(x, 1));
  // 太陽の位置と色（山の奥から昇り、空を渡り、山の奥へ沈む）
  function sunState() {
    const sp = SKY.sp;
    if (!(sp > 0 && sp < 1)) { SKY.sv = 0; return null; }
    const port = W / H < 0.9, r = Math.min(W, H) * (port ? 0.06 : 0.045);
    const el = Math.sin(Math.PI * sp), lift = H * (port ? 0.3 : 0.36);
    const sx = W * lerp(port ? 0.26 : 0.3, port ? 0.72 : 0.68, sp), sy = HZ + r * 1.5 - lift * Math.pow(el, 0.8);
    const vis = ease(clamp((ridgeY(sx) - (sy - r)) / (2 * r), 0, 1)); // 山より上に出ている割合
    const low = 1 - clamp(el * 1.6, 0, 1); // 低いほど橙に
    SKY.sx = sx; SKY.sy = sy; SKY.sv = vis; SKY.sa = vis;
    return { sx, sy, r, el, vis, low };
  }
  // 太陽の光をおしゃれに。山の向こうから扇のように広がる光芒（やわらかな筋の束）、
  // 稜線のふちが金色に光り、空気のかすみと、光の中をただよう細かな光の粒。レンズの光は控えめな玉に
  let RAYS = null;
  function buildRays() {
    // 光芒の絵（一度だけ）：長さも太さも違う筋を、少しずつ回して重ねて、やわらかくぼかす
    const S = 512, base = D.createElement('canvas'); base.width = base.height = S;
    const b = base.getContext('2d'), r = rng(44); b.translate(S / 2, S / 2); b.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 64; i++) {
      const ang = r() * TAU, len = S * (0.2 + r() * 0.3), wd = 0.02 + r() * 0.07, al = 0.05 + r() * 0.16;
      // 中心は白く飛ばさず、少し離れた所から筋が見えはじめ、先へ向かってやわらかく消える
      const g = b.createLinearGradient(0, 0, Math.cos(ang) * len, Math.sin(ang) * len); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.12, `rgba(255,255,255,${al.toFixed(3)})`); g.addColorStop(0.45, `rgba(255,255,255,${(al * 0.5).toFixed(3)})`); g.addColorStop(1, 'rgba(255,255,255,0)');
      b.fillStyle = g; b.beginPath(); b.moveTo(0, 0); b.lineTo(Math.cos(ang - wd) * len, Math.sin(ang - wd) * len); b.lineTo(Math.cos(ang + wd) * len, Math.sin(ang + wd) * len); b.closePath(); b.fill();
    }
    RAYS = D.createElement('canvas'); RAYS.width = RAYS.height = S;
    const c = RAYS.getContext('2d'); c.translate(S / 2, S / 2); c.globalCompositeOperation = 'lighter';
    for (let k = -4; k <= 4; k++) { c.save(); c.rotate(k * 0.008); c.globalAlpha = 0.16; c.drawImage(base, -S / 2, -S / 2); c.restore(); }
  }
  const SUNDUST = [];
  function seedSunDust() { SUNDUST.length = 0; for (let i = 0; i < 46; i++) SUNDUST.push({ x: R(0, W), y: R(H * 0.1, H * 0.85), v: R(2, 7), ph: R(0, TAU), s: R(0.6, 1.6) }); }
  function drawSunBack(c) {
    const S = sunState(); if (!S) return;
    const { sx, sy, r, vis, low } = S, dz = 1 - 0.82 * SKY.day + 0.4 * SKY.dawn, gy = Math.min(sy, ridgeY(sx) + r * 0.3), M = Math.max(W, H);
    const pre = clamp(1 - Math.abs(SKY.sp - 0.5) * 2, 0, 1) * 0.2 + 0.8 * (vis > 0 ? 1 : 0.6);
    c.save(); c.globalCompositeOperation = 'lighter';
    // 山の奥からさす光（昇る前・沈んだあとも、稜線の上の空を染める）
    let g = c.createRadialGradient(sx, gy, 0, sx, gy, M * 0.5);
    g.addColorStop(0, `rgba(255,${(220 - 50 * low) | 0},${(160 - 60 * low) | 0},${(0.22 * dz * pre).toFixed(3)})`);
    g.addColorStop(0.2, `rgba(255,${(186 - 40 * low) | 0},${(128 - 40 * low) | 0},${(0.09 * dz * pre).toFixed(3)})`);
    g.addColorStop(1, 'rgba(255,160,110,0)');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    // 地平線にそって横にのびる、空気のかすみ（低いほど濃い橙）
    c.save(); c.translate(sx, ridgeY(sx)); c.scale(1, 0.16);
    g = c.createRadialGradient(0, 0, 0, 0, 0, M * 0.55); g.addColorStop(0, `rgba(255,${(200 - 40 * low) | 0},${(150 - 50 * low) | 0},${(0.18 * pre * (0.4 + 0.6 * low)).toFixed(3)})`); g.addColorStop(1, 'rgba(255,180,120,0)');
    c.fillStyle = g; c.fillRect(-M * 0.55, -M * 0.55, M * 1.1, M * 1.1); c.restore();
    // 光芒：山の向こうから、扇のように空へひろがる（ゆっくり回る）
    if (RAYS) {
      const sz = M * (1.1 + 0.3 * low), a = (0.24 + 0.26 * low) * dz * pre * (W / H < 0.9 ? 0.7 : 1);
      c.save(); c.translate(sx, gy); c.rotate(T * 0.006);
      c.globalAlpha = clamp(a, 0, 0.45);
      c.drawImage(RAYS, -sz / 2, -sz / 2, sz, sz);
      c.rotate(-T * 0.014 + 1.3); c.globalAlpha = clamp(a * 0.55, 0, 0.3); c.drawImage(RAYS, -sz * 0.36, -sz * 0.36, sz * 0.72, sz * 0.72);
      c.restore();
      // 光芒の色づけ（白い筋に、金と橙をのせる）
      g = c.createRadialGradient(sx, gy, 0, sx, gy, sz * 0.5); g.addColorStop(0, `rgba(255,214,150,${(0.1 * dz * pre).toFixed(3)})`); g.addColorStop(1, 'rgba(255,150,90,0)');
      c.fillStyle = g; c.fillRect(sx - sz / 2, gy - sz / 2, sz, sz);
    }
    c.restore();
    // 太陽そのもの：中心は白金、外へ向かって金・橙（黒くならないよう、明るさの段を重ねすぎない）
    const core = mix([255, 252, 240], [255, 220, 160], low), mid = mix([255, 232, 172], [255, 168, 96], low), rim = mix([255, 206, 130], [244, 120, 66], low);
    g = c.createRadialGradient(sx, sy, 0, sx, sy, r);
    g.addColorStop(0, rgb(core)); g.addColorStop(0.6, rgb(mix(core, mid, 0.45))); g.addColorStop(0.92, rgb(mid)); g.addColorStop(1, rgb(rim, 0.85));
    c.fillStyle = g; c.beginPath(); c.arc(sx, sy, r, 0, TAU); c.fill();
    c.save(); c.globalCompositeOperation = 'lighter';
    // 二重の光の輪（コロナ）：近くは白く、外はあたたかく
    g = c.createRadialGradient(sx, sy, r * 0.85, sx, sy, r * 2.0); g.addColorStop(0, rgb(core, 0.3 + 0.12 * low)); g.addColorStop(1, rgb(mid, 0));
    c.fillStyle = g; c.beginPath(); c.arc(sx, sy, r * 2.0, 0, TAU); c.fill();
    g = c.createRadialGradient(sx, sy, r * 1.2, sx, sy, r * 5); g.addColorStop(0, rgb(mid, 0.08 + 0.12 * low)); g.addColorStop(0.5, rgb(rim, 0.03 + 0.03 * low)); g.addColorStop(1, rgb(rim, 0));
    c.fillStyle = g; c.beginPath(); c.arc(sx, sy, r * 5, 0, TAU); c.fill();
    c.restore();
  }
  function drawSunFront(c) {
    if (!(SKY.sp > 0 && SKY.sp < 1)) return;
    const sx = SKY.sx, sy = SKY.sy, vis = SKY.sv || 0, low = 1 - clamp(Math.sin(Math.PI * SKY.sp) * 1.6, 0, 1), r = Math.min(W, H) * (W / H < 0.9 ? 0.06 : 0.045), dz = 1 - 0.85 * SKY.day + 0.5 * SKY.dawn, M = Math.max(W, H);
    c.save(); c.globalCompositeOperation = 'lighter';
    // 稜線のふちが、太陽のまわりだけ金色に光る（昇る前・沈むときにいちばん強い）
    const rimA = (0.25 + 0.75 * low) * clamp(1.2 - vis * 0.6, 0, 1);
    if (rimA > 0.02) {
      const span = W * 0.22, x0 = Math.max(0, sx - span), x1 = Math.min(W, sx + span);
      const rg = c.createLinearGradient(x0, 0, x1, 0); rg.addColorStop(0, 'rgba(255,214,150,0)'); rg.addColorStop(clamp((sx - x0) / (x1 - x0 || 1), 0.01, 0.99), `rgba(255,236,190,${(0.75 * rimA).toFixed(3)})`); rg.addColorStop(1, 'rgba(255,214,150,0)');
      c.strokeStyle = rg; c.lineJoin = 'round';
      for (const [lw, al] of [[7, 0.18], [3, 0.4], [1.2, 1]]) { c.globalAlpha = al; c.lineWidth = lw; c.beginPath(); for (let x = x0; x <= x1; x += 3) { const y = ridgeY(x) + 0.5; if (x === x0) c.moveTo(x, y); else c.lineTo(x, y); } c.stroke(); }
      c.globalAlpha = 1;
    }
    if (vis > 0.01) {
      const a = vis;
      // 町にかかる、やわらかな光のもや
      let g = c.createRadialGradient(sx, sy, 0, sx, sy, M * 0.7); g.addColorStop(0, `rgba(255,${(228 - 40 * low) | 0},176,${(0.12 * a * dz).toFixed(3)})`); g.addColorStop(0.18, `rgba(255,196,130,${(0.05 * a * dz).toFixed(3)})`); g.addColorStop(1, 'rgba(255,170,110,0)');
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      // 手前に落ちる、うすい光芒（奥の光芒と逆にゆっくり回る）
      if (RAYS) { const sz = M * 1.5; c.save(); c.translate(sx, sy); c.rotate(-T * 0.004 + 0.7); c.globalAlpha = 0.07 * a * dz; c.drawImage(RAYS, -sz / 2, -sz / 2, sz, sz); c.restore(); }
      // 横に細く走る光（レンズの光をひと筋だけ）
      c.save(); c.translate(sx, sy); c.scale(1, 0.018);
      g = c.createRadialGradient(0, 0, 0, 0, 0, W * 0.38); g.addColorStop(0, `rgba(255,240,214,${(0.38 * a * dz).toFixed(3)})`); g.addColorStop(0.4, `rgba(255,210,170,${(0.1 * a * dz).toFixed(3)})`); g.addColorStop(1, 'rgba(255,200,160,0)');
      c.fillStyle = g; c.fillRect(-W * 0.38, -W * 0.38, W * 0.76, W * 0.76); c.restore();
      // レンズの光の玉（太陽から画面の中心の向こうへ。淡く、色ちがい）
      const vx = W / 2 - sx, vy = H / 2 - sy;
      for (const [k, rr, col, al] of [[0.45, 0.35, '255,226,190', 0.08], [0.8, 0.9, '190,220,255', 0.045], [1.2, 0.5, '220,255,230', 0.05], [1.55, 1.4, '255,210,180', 0.035], [1.85, 0.3, '200,190,255', 0.07]]) {
        const gx = sx + vx * k, gy = sy + vy * k, rad = r * rr * 2, gg = c.createRadialGradient(gx, gy, 0, gx, gy, rad);
        gg.addColorStop(0, `rgba(${col},${(al * 0.6 * a).toFixed(3)})`); gg.addColorStop(0.75, `rgba(${col},${(al * a).toFixed(3)})`); gg.addColorStop(1, `rgba(${col},0)`);
        c.fillStyle = gg; c.beginPath(); c.arc(gx, gy, rad, 0, TAU); c.fill();
      }
      // 光の中をただよう、細かな光の粒（太陽に近いほど明るい）
      for (const p of SUNDUST) {
        const d = Math.hypot(p.x - sx, p.y - sy) / M, k = clamp(1 - d * 1.6, 0, 1) * a * dz;
        if (k < 0.02) continue;
        c.globalAlpha = k * (0.35 + 0.3 * Math.sin(T * 0.7 + p.ph)); const R0 = p.s * 3.2; c.drawImage(GLOW, p.x - R0, p.y - R0, R0 * 2, R0 * 2);
      }
      c.globalAlpha = 1;
    }
    c.restore();
  }
  function drawSea(c) {
    // 月の道・朝日の道のきらめき
    const { n, sun } = SKY;
    c.save(); c.globalCompositeOperation = 'lighter';
    const tracks = [];
    if (n > 0.05) tracks.push([MOON.x, n * 0.9, '230,235,255']);
    if (sun > 0.05 && SKY.sv > 0.01) tracks.push([SKY.sx, clamp(sun * 1.5, 0, 1) * 1.2 * SKY.sv, '255,220,160']);
    for (const [x0, a, col] of tracks) {
      for (let i = 0; i < 70; i++) {
        const u = i / 70, y = HZ + 2 + u * H * 0.09, w = (4 + u * 60) * (0.5 + 0.5 * Math.sin(T * 1.7 + i * 3.1)), x = x0 + Math.sin(i * 12.9 + T * 0.6) * (6 + u * 40);
        c.fillStyle = `rgba(${col},${(a * (0.25 + 0.35 * Math.sin(T * 2.3 + i)) * (1 - u * 0.4)).toFixed(3)})`; c.fillRect(x - w / 2, y, w, 1.2 + u);
      }
    }
    c.restore();
  }
  let TMP = null;
  function cityTinted() {
    // 町の色：夜は青く沈み、夜明けは金色に、朝は白くなる（町の絵の上だけに色をかける）
    const { n, dawn } = SKY;
    let col = mix([238, 234, 228], [70, 64, 126], n); col = mix(col, [255, 175, 135], dawn * 0.55);
    if (!TMP) TMP = D.createElement('canvas');
    if (TMP.width !== cv.width || TMP.height !== cv.height) { TMP.width = cv.width; TMP.height = cv.height; }
    const t = TMP.getContext('2d'); t.setTransform(1, 0, 0, 1, 0, 0); t.globalCompositeOperation = 'source-over'; t.clearRect(0, 0, TMP.width, TMP.height);
    t.drawImage(CITY, 0, 0);
    t.globalCompositeOperation = 'multiply'; t.fillStyle = rgb(col); t.fillRect(0, 0, TMP.width, TMP.height);
    if (SKY.sun > 0.05) { t.globalCompositeOperation = 'lighter'; const g = t.createLinearGradient(0, HZ * dpr, W * dpr, H * dpr); g.addColorStop(0, `rgba(255,190,120,${(0.12 * clamp(SKY.sun, 0, 1) * (1 - 0.5 * SKY.day)).toFixed(3)})`); g.addColorStop(1, 'rgba(255,190,120,0)'); t.fillStyle = g; t.fillRect(0, 0, TMP.width, TMP.height); }
    t.globalCompositeOperation = 'destination-in'; t.drawImage(CITY, 0, 0);
    t.globalCompositeOperation = 'source-over';
    return TMP;
  }
  function drawWindows(c) {
    const n = SKY.n, all = allT >= 0 ? ease((T - allT) / 6) : 0;
    c.save();
    for (const wn of WINS) {
      if (wn.hid) continue;
      let a = wn.lit * n * (1 - all * (wn === lastWin ? 0 : 1));
      if (a < 0.01) continue;
      const warm = wn.warm, col = warm < 0.7 ? [255, 206, 130] : [255, 226, 170];
      const g = c.createLinearGradient(wn.x, wn.y, wn.x, wn.y + wn.h); g.addColorStop(0, rgb(mix(col, [255, 160, 80], 0.3), a)); g.addColorStop(1, rgb(col, a));
      c.fillStyle = g; c.fillRect(wn.x, wn.y, wn.w, wn.h);
      if (wn.cur && wn.d > 0.3) { c.fillStyle = `rgba(170,90,60,${(0.55 * a).toFixed(3)})`; c.fillRect(wn.x, wn.y, wn.w * 0.22, wn.h); c.fillRect(wn.x + wn.w * 0.78, wn.y, wn.w * 0.22, wn.h); }
      if (wn.d > 0.3 && !wn.attic) { c.strokeStyle = `rgba(60,40,30,${(0.6 * a).toFixed(3)})`; c.lineWidth = Math.max(0.4, wn.w * 0.06); c.beginPath(); c.moveTo(wn.x + wn.w / 2, wn.y); c.lineTo(wn.x + wn.w / 2, wn.y + wn.h); c.moveTo(wn.x, wn.y + wn.h * 0.45); c.lineTo(wn.x + wn.w, wn.y + wn.h * 0.45); c.stroke(); }
    }
    c.globalCompositeOperation = 'lighter';
    for (const wn of WINS) {
      if (wn.hid) continue;
      const a = wn.lit * n * (1 - all * (wn === lastWin ? 0 : 1)); if (a < 0.02) continue;
      const s = Math.max(wn.w, wn.h) * (wn === lastWin && all > 0 ? 6 : 3.2); c.globalAlpha = 0.55 * a; c.drawImage(GLOW, wn.x + wn.w / 2 - s / 2, wn.y + wn.h / 2 - s / 2, s, s);
    }
    for (const lp of LAMPS) { if (lp.hid) continue; const s = lp.sc * 1.5; c.globalAlpha = 0.8 * n * (1 - all * 0.6); c.drawImage(GLOW, lp.x - s / 2, lp.y - lp.sc * 0.75 - s / 2, s, s); }
    c.globalAlpha = 1; c.restore();
  }
  function drawSmoke(c) {
    c.save();
    for (const p of SMOKE) { const a = (1 - p.age / p.life) * 0.22 * (0.5 + 0.5 * SKY.n) + 0.05 * SKY.day * (1 - p.age / p.life); c.fillStyle = `rgba(200,205,225,${a.toFixed(3)})`; c.beginPath(); c.arc(p.x, p.y, p.r, 0, TAU); c.fill(); }
    c.restore();
  }
  function drawTram(c) {
    if (!tram) return;
    const by = HZ + H * 0.035 - 4, x = tram.x, w = W * 0.05, h = H * 0.012, a = 0.4 + 0.6 * SKY.n;
    c.fillStyle = 'rgb(60,70,90)'; c.fillRect(x, by - h, w, h);
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 5; i++) { c.fillStyle = `rgba(255,220,150,${(0.85 * a * SKY.n).toFixed(3)})`; c.fillRect(x + w * (0.08 + i * 0.18), by - h * 0.8, w * 0.1, h * 0.45); }
    c.globalAlpha = 0.5 * SKY.n; c.drawImage(GLOW, x - w * 0.2, by - w * 0.4, w * 1.4, w * 0.8); c.restore();
  }
  function drawShoot(c) {
    c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
    for (const st of SHOOT) {
      const e = (T - st.t0) / st.dur; if (e < 0) continue;
      const hd = ease(Math.min(1, e)), tl = ease(Math.min(1, Math.max(0, e - 0.18) / 0.95)), a = Math.min(1, e * 2.2) * (1 - ease((e - 0.75) / 0.6)) * (0.35 + 0.65 * SKY.n);
      if (a <= 0.005) continue;
      const hx = st.x0 + st.dx * hd, hy = st.y0 + st.dy * hd, tx = st.x0 + st.dx * tl, ty = st.y0 + st.dy * tl;
      const g = c.createLinearGradient(tx, ty, hx, hy); g.addColorStop(0, 'rgba(160,180,255,0)'); g.addColorStop(1, `rgba(245,248,255,${(0.7 * a).toFixed(3)})`);
      c.strokeStyle = g; c.lineWidth = 2.4; c.beginPath(); c.moveTo(tx, ty); c.lineTo(hx, hy); c.stroke();
      const hg = c.createRadialGradient(hx, hy, 0, hx, hy, 12); hg.addColorStop(0, `rgba(255,255,255,${(0.7 * a).toFixed(3)})`); hg.addColorStop(1, 'rgba(200,215,255,0)'); c.fillStyle = hg; c.fillRect(hx - 12, hy - 12, 24, 24);
    }
    c.restore();
  }
  function drawLanterns(c) {
    for (const l of LANT) {
      const e = T - l.t0; if (e < 0) continue;
      const a = ease(e / 4) * (1 - ease((e - l.life + 10) / 10)) * (0.6 + 0.4 * SKY.n) * (1 - 0.9 * SKY.day);
      if (a <= 0.005) continue;
      const sz = l.sz * U * 0.32 * (0.55 + 0.45 * clamp(l.y / H + 0.4, 0, 1)), fl = 0.9 + 0.06 * Math.sin(T * 2.3 + l.ph) + 0.04 * Math.sin(T * 3.7 + l.ph * 2), tilt = Math.sin(T * 0.6 + l.ph) * 0.06;
      c.save(); c.translate(l.x, l.y); c.rotate(tilt);
      c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.5 * a * fl; c.drawImage(GLOW, -sz * 3.5, -sz * 3.5, sz * 7, sz * 7); c.globalAlpha = 1;
      c.globalCompositeOperation = 'source-over';
      const w0 = sz * 0.62, w1 = sz * 0.5, hh = sz * 0.85;
      const body = c.createLinearGradient(-w0, 0, w0, 0);
      body.addColorStop(0, `hsla(${24 + l.hue},85%,${38 * fl}%,${a})`); body.addColorStop(0.5, `hsla(${38 + l.hue},100%,${72 * fl}%,${a})`); body.addColorStop(1, `hsla(${22 + l.hue},80%,${36 * fl}%,${a})`);
      c.fillStyle = body; c.beginPath(); c.moveTo(-w0, -hh); c.quadraticCurveTo(0, -hh * 1.12, w0, -hh); c.lineTo(w1, hh); c.quadraticCurveTo(0, hh * 1.06, -w1, hh); c.closePath(); c.fill();
      c.strokeStyle = `rgba(120,50,20,${(0.35 * a).toFixed(3)})`; c.lineWidth = Math.max(0.5, sz * 0.05); for (const u of [-0.45, 0, 0.45]) { c.beginPath(); c.moveTo(u * w0, -hh); c.lineTo(u * w1, hh); c.stroke(); }
      c.restore();
    }
  }
  // 魔女をおしゃれに。月を背にしたシルエットに、上のふちだけ月の光の細いふち。
  // とんがり帽子は先がくるりと曲がり、髪とマントは風にたなびく。ほうきの穂は細い筋の束で、先に小さなランタン
  let WC = null, WR = null;
  function witchShape(c, s, e) {
    const wv = (k, sp) => Math.sin(T * sp + k);
    // ほうきの柄（ゆるく反った、木の柄）
    c.lineCap = 'round'; c.lineJoin = 'round';
    c.strokeStyle = '#0d0b18'; c.lineWidth = s * 0.055;
    c.beginPath(); c.moveTo(-s * 0.92, s * 0.13); c.quadraticCurveTo(0, s * 0.06, s * 0.9, -s * 0.06); c.stroke();
    // 穂：細い筋の束（根もとはしぼり、先は扇のように広がって、風にそよぐ）
    c.lineWidth = Math.max(0.35, s * 0.022);
    for (let i = 0; i < 26; i++) {
      const u = i / 25 - 0.5, sw = wv(i * 0.7, 5.5) * s * 0.03, len = s * (0.5 + 0.12 * Math.cos(u * 3) + 0.05 * Math.sin(i * 2.3));
      c.beginPath(); c.moveTo(-s * 0.86, s * 0.12 + u * s * 0.06);
      c.quadraticCurveTo(-s * 0.86 - len * 0.5, s * 0.12 + u * s * 0.22 + sw * 0.5, -s * 0.86 - len, s * 0.1 + u * s * 0.42 + sw);
      c.stroke();
    }
    c.lineWidth = s * 0.05; c.beginPath(); c.moveTo(-s * 0.84, s * 0.07); c.lineTo(-s * 0.84, s * 0.18); c.stroke(); // 穂をしばる紐
    // マント：肩から後ろへ、波打ちながらたなびく
    c.fillStyle = '#0d0b18';
    const f1 = wv(0, 4.2) * s * 0.05, f2 = wv(1.3, 3.6) * s * 0.07, f3 = wv(2.1, 5.1) * s * 0.04;
    c.beginPath(); c.moveTo(s * 0.16, -s * 0.44);
    c.bezierCurveTo(-s * 0.1, -s * 0.46, -s * 0.38, -s * 0.36 + f1, -s * 0.62, -s * 0.2 + f2);
    c.quadraticCurveTo(-s * 0.74, -s * 0.12 + f2, -s * 0.86, -s * 0.16 + f3);
    c.quadraticCurveTo(-s * 0.7, -s * 0.02 + f3, -s * 0.66, s * 0.04 + f1);
    c.quadraticCurveTo(-s * 0.45, -s * 0.02 + f1, -s * 0.3, s * 0.1);
    c.lineTo(s * 0.06, s * 0.1); c.lineTo(s * 0.2, -s * 0.24); c.closePath(); c.fill();
    // 体（前かがみに座る）とスカート
    c.beginPath(); c.moveTo(s * 0.05, -s * 0.42); c.quadraticCurveTo(s * 0.26, -s * 0.34, s * 0.24, -s * 0.08); c.quadraticCurveTo(s * 0.3, s * 0.12, s * 0.22, s * 0.2); c.lineTo(-s * 0.18, s * 0.2); c.quadraticCurveTo(-s * 0.12, -s * 0.12, s * 0.05, -s * 0.42); c.fill();
    // 脚と、先のとがったブーツ
    c.lineWidth = s * 0.06; c.beginPath(); c.moveTo(s * 0.14, s * 0.14); c.quadraticCurveTo(s * 0.2, s * 0.28, s * 0.16, s * 0.4); c.stroke();
    c.beginPath(); c.moveTo(s * 0.12, s * 0.38); c.quadraticCurveTo(s * 0.26, s * 0.42, s * 0.36, s * 0.34); c.lineTo(s * 0.3, s * 0.44); c.quadraticCurveTo(s * 0.2, s * 0.46, s * 0.12, s * 0.44); c.closePath(); c.fill();
    // 腕（柄をにぎる）
    c.lineWidth = s * 0.05; c.beginPath(); c.moveTo(s * 0.14, -s * 0.3); c.quadraticCurveTo(s * 0.3, -s * 0.12, s * 0.42, s * 0.03); c.stroke();
    // 頭と、後ろへ流れる長い髪（毛先は細く）
    c.beginPath(); c.arc(s * 0.18, -s * 0.55, s * 0.11, 0, TAU); c.fill();
    c.beginPath(); c.moveTo(s * 0.26, -s * 0.5); c.quadraticCurveTo(s * 0.33, -s * 0.47, s * 0.29, -s * 0.44); c.fill(); // 鼻先
    for (let i = 0; i < 6; i++) {
      const y0 = -s * (0.62 - i * 0.03), w0 = s * (0.05 - i * 0.004), sway = wv(i * 0.9, 4.6) * s * 0.06, L2 = s * (0.42 + i * 0.05);
      c.beginPath(); c.moveTo(s * 0.12, y0 - w0); c.bezierCurveTo(s * 0.0, y0 - w0 * 0.5, s * 0.08 - L2 * 0.5, y0 + s * 0.04 + sway * 0.5, s * 0.1 - L2, y0 + s * 0.12 + sway);
      c.bezierCurveTo(s * 0.08 - L2 * 0.5, y0 + s * 0.09 + sway * 0.5, s * 0.02, y0 + w0, s * 0.14, y0 + w0); c.fill();
    }
    // とんがり帽子：広いつば、先はうしろへ、くるりと曲がる
    c.beginPath(); c.ellipse(s * 0.17, -s * 0.66, s * 0.34, s * 0.06, -0.14, 0, TAU); c.fill();
    const tw = wv(0.5, 2.4) * s * 0.03;
    c.beginPath(); c.moveTo(s * 0.0, -s * 0.66);
    c.bezierCurveTo(s * 0.04, -s * 0.84, s * 0.04, -s * 0.98, -s * 0.08 + tw, -s * 1.1);
    c.quadraticCurveTo(-s * 0.2 + tw, -s * 1.18, -s * 0.3 + tw, -s * 1.08);
    c.quadraticCurveTo(-s * 0.22 + tw, -s * 1.1, -s * 0.15 + tw, -s * 1.06);
    c.bezierCurveTo(s * 0.1, -s * 0.94, s * 0.2, -s * 0.84, s * 0.33, -s * 0.69); c.closePath(); c.fill();
    void e;
  }
  function witchAt(w, e) {
    const u = ease(clamp(e, 0, 1)), du = 6 * u * (1 - u) + 1e-4;
    const x = lerp(w.x0, w.x1, u), y = lerp(w.y0, w.y1, u) + Math.sin(u * Math.PI * 2) * w.s * 0.4;
    const vx = (w.x1 - w.x0) * du, vy = ((w.y1 - w.y0) + Math.cos(u * Math.PI * 2) * Math.PI * 2 * w.s * 0.4) * du;
    return { x, y, th: clamp(Math.atan2(vy, Math.abs(vx)) * 0.7, -0.4, 0.4) };
  }
  function drawWitch(c) {
    const w = witch; if (!w) return;
    const e = (T - w.t0) / w.dur; if (e < 0 || e > 1.15) return;
    const dir = w.x1 >= w.x0 ? 1 : -1, P = witchAt(w, e), x = P.x, y = P.y, th = P.th;
    const a = Math.min(1, e * 5) * (1 - ease((e - 0.82) / 0.18)), s = w.s;
    // 穂の先の位置（魔女の後ろ）。体の向きに合わせて回す
    const tail = (q, k) => { const lx = -s * (1.3 + (k || 0)), ly = s * 0.14, cs = Math.cos(q.th), sn = Math.sin(q.th); return [q.x + dir * (lx * cs - ly * sn), q.y + (lx * sn + ly * cs)]; };
    // 消えるときは、光の粒になって、ゆっくりほどける
    if (e > 0.78) {
      c.save(); c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 16; i++) { const k = (e - 0.78) / 0.37, ang = i * TAU / 16 + k * 1.6, rr = s * (0.3 + 1.8 * k) * (0.7 + 0.3 * Math.sin(i * 3.7)); c.globalAlpha = 0.6 * (1 - k); const R0 = s * 0.14; c.drawImage(GLOW, x + Math.cos(ang) * rr - R0, y + Math.sin(ang) * rr - k * s * 0.6 - R0, R0 * 2, R0 * 2); }
      c.restore();
    }
    // ほうきのあとの星くず：過ぎてきた道すじの、穂の先から後ろへ（金と、うすいすみれ色）
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = 1; i < 16; i++) {
      const q = witchAt(w, Math.min(1, e) - i * 0.012), [tx, ty] = tail(q, 0.05 * Math.sin(i * 1.7)), k = 1 - i / 16;
      const jx = Math.sin(i * 7.3 + T) * s * 0.06, jy = Math.cos(i * 5.1 + T * 0.8) * s * 0.08 + i * s * 0.012;
      c.fillStyle = i % 3 ? `rgba(255,236,190,${(0.5 * a * k).toFixed(3)})` : `rgba(210,200,255,${(0.45 * a * k).toFixed(3)})`;
      c.beginPath(); c.arc(tx + jx, ty + jy, Math.max(0.5, s * 0.05 * k), 0, TAU); c.fill();
      if (i % 5 === 2) { const L2 = s * 0.18 * k; c.strokeStyle = `rgba(255,244,214,${(0.35 * a * k).toFixed(3)})`; c.lineWidth = 0.6; c.beginPath(); c.moveTo(tx + jx - L2, ty + jy); c.lineTo(tx + jx + L2, ty + jy); c.moveTo(tx + jx, ty + jy - L2); c.lineTo(tx + jx, ty + jy + L2); c.stroke(); }
    }
    c.restore();
    // シルエットを小さな下絵に描き、上のふちだけ光らせる
    const S2 = Math.ceil(s * 3.6), px = Math.ceil(S2 * dpr);
    if (!WC) { WC = D.createElement('canvas'); WR = D.createElement('canvas'); }
    if (WC.width !== px) { WC.width = WC.height = WR.width = WR.height = px; }
    const k = WC.getContext('2d'); k.setTransform(1, 0, 0, 1, 0, 0); k.clearRect(0, 0, px, px);
    k.setTransform(dpr, 0, 0, dpr, px / 2, px / 2); k.scale(dir, 1); k.rotate(th); witchShape(k, s, e);
    // 影の色にほんのり藍とすみれをのせる（真っ黒な切り絵にしない）
    k.setTransform(1, 0, 0, 1, 0, 0); k.globalCompositeOperation = 'source-atop';
    const kg = k.createLinearGradient(0, 0, 0, px); kg.addColorStop(0, 'rgba(70,58,120,.55)'); kg.addColorStop(0.5, 'rgba(36,30,70,.35)'); kg.addColorStop(1, 'rgba(10,8,20,0)');
    k.fillStyle = kg; k.fillRect(0, 0, px, px); k.globalCompositeOperation = 'source-over';
    const r2 = WR.getContext('2d'); r2.setTransform(1, 0, 0, 1, 0, 0); r2.globalCompositeOperation = 'source-over'; r2.clearRect(0, 0, px, px);
    r2.drawImage(WC, 0, 0); r2.globalCompositeOperation = 'destination-out'; r2.drawImage(WC, 0, Math.max(1, dpr * 1.1));
    r2.globalCompositeOperation = 'source-in'; r2.fillStyle = 'rgba(255,240,206,1)'; r2.fillRect(0, 0, px, px); r2.globalCompositeOperation = 'source-over';
    c.save();
    // 月明かりのにじみ（背中から）
    c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.18 * a; c.drawImage(GLOW, x - s * 1.6, y - s * 1.4, s * 3.2, s * 2.8);
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = a; c.drawImage(WC, x - S2 / 2, y - S2 / 2, S2, S2);
    c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.85 * a; c.drawImage(WR, x - S2 / 2, y - S2 / 2, S2, S2);
    // ほうきの先の、小さなランタン（あたたかい灯り）
    const lx = s * 0.93, ly = s * 0.08 + Math.sin(T * 3) * s * 0.02, cs = Math.cos(th), sn = Math.sin(th), Lx = x + dir * (lx * cs - ly * sn), Ly = y + (lx * sn + ly * cs);
    c.globalAlpha = a * (0.7 + 0.08 * Math.sin(T * 2.6)); const R1 = s * 0.55; c.drawImage(GLOW, Lx - R1, Ly - R1, R1 * 2, R1 * 2);
    c.globalAlpha = a; c.fillStyle = 'rgba(255,232,170,.95)'; c.beginPath(); c.arc(Lx, Ly, Math.max(0.8, s * 0.045), 0, TAU); c.fill();
    c.restore();
  }
  // 屋根の上で寄り添う、三匹の猫（うしろ姿。街と空をいっしょに眺めている）
  const CATS = [
    { dx: -0.43, k: 0.86, fur: [150, 148, 164], fur2: [236, 234, 240], lean: 0.12, ph: 1.3, tail: -1, kind: 'silver' },
    { dx: 0.45, k: 0.93, fur: [206, 122, 62], fur2: [150, 80, 40], lean: -0.1, ph: 2.6, tail: 1, kind: 'ginger' },
    { dx: 0, k: 1, fur: [24, 25, 34], fur2: [60, 62, 80], lean: 0.02, ph: 0, tail: 1, kind: 'black' },
  ];
  const catGX = () => W * (W / H < 0.9 ? 0.3 : 0.2);
  const catS = () => U * (W / H < 0.9 ? 1.45 : 2.0);
  // 昼、茶トラの猫が一匹、ゆっくり歩いて少し離れ、背伸びをして、また戻って三匹でくっつく（くり返し）
  // WALK：t0 からの秒で動きが決まる。横向きの姿（歩く・伸び）と、もとの後ろ姿を、ゆっくり入れかえる
  const WK = { turn: 1.1, out: 7.5, pause: 0.8, sIn: 2.0, sHold: 1.8, sOut: 1.8, turn2: 1.0, back: 7.5, settle: 1.3 };
  let WALK = null, walkNext = 0;
  function walkState() {
    if (!WALK) return null;
    const S = catS(), home = catGX() + 0.45 * S, D2 = S * (W / H < 0.9 ? 1.35 : 1.7), e = T - WALK.t0;
    let t = e, x = home, dir = 1, side = 1, st = 0, wph = 0, turnK = 1;
    const seg = (d) => { const k = t / d; t -= d; return k; };
    const walkPh = (dist) => dist / (S * 0.32) * Math.PI;
    let k;
    if ((k = seg(WK.turn)) < 1) { side = ease(k); turnK = 1; }
    else if ((k = seg(WK.out)) < 1) { const u = easeIO(k); x = home + D2 * u; wph = walkPh(D2 * u); }
    else if ((k = seg(WK.pause)) < 1) { x = home + D2; wph = walkPh(D2); }
    else if ((k = seg(WK.sIn)) < 1) { x = home + D2; st = ease(k); wph = walkPh(D2); }
    else if ((k = seg(WK.sHold)) < 1) { x = home + D2; st = 1; wph = walkPh(D2); }
    else if ((k = seg(WK.sOut)) < 1) { x = home + D2; st = 1 - ease(k); wph = walkPh(D2); }
    else if ((k = seg(WK.turn2)) < 1) { x = home + D2; turnK = Math.cos(Math.PI * ease(k)); dir = turnK >= 0 ? 1 : -1; wph = walkPh(D2); }
    else if ((k = seg(WK.back)) < 1) { const u = easeIO(k); x = home + D2 * (1 - u); dir = -1; turnK = -1; wph = walkPh(D2 * (1 + u)); }
    else if ((k = seg(WK.settle)) < 1) { x = home; dir = -1; turnK = -1; side = 1 - ease(k); }
    else return { done: true };
    return { x, dir, side, st, wph, turnK };
  }
  // 横向きの猫（足もとが原点、+x が前）。st：0 立ち・歩き → 1 伸び（前脚を前へ、お尻を高く）
  function catSide(c, ct, s, wph, st, rim, n) {
    const fur = mix(ct.fur, mix(ct.fur, [20, 18, 40], 0.72), n), fur2 = mix(ct.fur2, mix(ct.fur2, [30, 26, 56], 0.6), n);
    const body = rgb(fur), dark = rgb(mix(fur, [0, 0, 0], 0.3)), far = rgb(mix(fur, [0, 0, 0], 0.45)), light = rgb(mix(fur, [255, 240, 220], 0.22));
    const L2 = (a, b) => [lerp(a[0], b[0], st) * s, lerp(a[1], b[1], st) * s];
    const Hc = L2([-0.22, -0.4], [-0.22, -0.5]), Sc = L2([0.22, -0.39], [0.3, -0.19]);
    const bob = Math.abs(Math.sin(wph)) * s * 0.012 * (1 - st);
    Hc[1] -= bob; Sc[1] -= bob;
    const paw = (base, off) => { const q = wph + off; return [base * s + Math.sin(q) * s * 0.085 * (1 - st), -Math.max(0, Math.cos(q)) * s * 0.035 * (1 - st)]; };
    const fFront = lerp(0.24, 0.66, st), fFront2 = lerp(0.24, 0.6, st);
    const legs = [
      { from: Hc, to: paw(-0.22, Math.PI), far: true }, { from: Sc, to: paw(fFront2, 0), far: true },
      { from: Hc, to: paw(-0.2, 0), far: false }, { from: Sc, to: paw(fFront, Math.PI), far: false },
    ];
    const leg = (L, col) => {
      const [x0, y0] = L.from, [x1, y1] = L.to, kx = (x0 + x1) / 2 + (L.from === Hc ? -s * 0.05 : s * 0.02), ky = (y0 + y1) / 2;
      c.strokeStyle = col; c.lineWidth = s * 0.085; c.beginPath(); c.moveTo(x0, y0 + s * 0.04); c.quadraticCurveTo(kx, ky, x1, y1 - s * 0.02); c.stroke();
      c.fillStyle = col; c.beginPath(); c.ellipse(x1 + s * 0.02, y1 - s * 0.02, s * 0.055, s * 0.03, 0, 0, TAU); c.fill();
    };
    c.lineCap = 'round'; c.lineJoin = 'round';
    // しっぽ：立てて、先をゆっくり揺らす（伸びのときは、まっすぐ高く）
    const sw = Math.sin(T * 1.3 + ct.ph) * s * 0.05, tb = [Hc[0] - s * 0.14, Hc[1] - s * 0.04];
    const tt = L2([-0.6, -0.86], [-0.42, -1.08]);
    c.strokeStyle = body; c.lineWidth = s * 0.075;
    c.beginPath(); c.moveTo(tb[0], tb[1]); c.bezierCurveTo(tb[0] - s * 0.22, tb[1] - s * 0.02, tt[0] + s * 0.02 + sw * 0.3, tt[1] + s * 0.34, tt[0] + sw, tt[1]); c.stroke();
    if (ct.kind === 'ginger') { c.strokeStyle = rgb(fur2, 0.55); c.lineWidth = s * 0.08; c.setLineDash([s * 0.045, s * 0.07]); c.stroke(); c.setLineDash([]); }
    for (const L of legs) if (L.far) leg(L, far);
    // 体（胸とお尻のふくらみ、背中をつなぐ）
    const ang = Math.atan2(Sc[1] - Hc[1], Sc[0] - Hc[0]), mx = (Hc[0] + Sc[0]) / 2, my = (Hc[1] + Sc[1]) / 2, half = Math.hypot(Sc[0] - Hc[0], Sc[1] - Hc[1]) / 2;
    const bg = c.createLinearGradient(0, my - s * 0.2, 0, my + s * 0.16); bg.addColorStop(0, light); bg.addColorStop(0.55, body); bg.addColorStop(1, dark);
    c.fillStyle = bg;
    c.beginPath(); c.ellipse(mx, my, half + s * 0.14, s * (0.15 - 0.02 * st), ang, 0, TAU); c.fill();
    c.beginPath(); c.arc(Sc[0] + s * 0.03, Sc[1], s * 0.15, 0, TAU); c.fill();
    c.beginPath(); c.arc(Hc[0] - s * 0.02, Hc[1] + s * 0.01, s * 0.16, 0, TAU); c.fill();
    if (ct.kind === 'ginger') {
      c.save(); c.beginPath(); c.ellipse(mx, my, half + s * 0.14, s * (0.15 - 0.02 * st), ang, 0, TAU); c.arc(Hc[0] - s * 0.02, Hc[1] + s * 0.01, s * 0.16, 0, TAU); c.clip();
      c.strokeStyle = rgb(fur2, 0.6); c.lineWidth = s * 0.04;
      for (const u of [-0.75, -0.45, -0.15, 0.15, 0.45]) { const bx = mx + Math.cos(ang) * half * u, by = my + Math.sin(ang) * half * u; c.beginPath(); c.moveTo(bx - s * 0.02, by - s * 0.2); c.quadraticCurveTo(bx + s * 0.03, by - s * 0.08, bx - s * 0.01, by + s * 0.02); c.stroke(); }
      c.restore();
    }
    for (const L of legs) if (!L.far) leg(L, body);
    // 頭：歩くときは前を、伸びのときは少し上を向き、目を細める
    const hc = L2([0.42, -0.6], [0.62, -0.36]), hr = s * 0.135, tilt = lerp(0, -0.25, st);
    c.save(); c.translate(hc[0], hc[1] + bob * -1); c.rotate(tilt);
    c.fillStyle = body; c.beginPath(); c.arc(0, 0, hr, 0, TAU); c.fill();
    c.beginPath(); c.ellipse(hr * 0.72, hr * 0.28, hr * 0.48, hr * 0.38, 0.2, 0, TAU); c.fill(); // 鼻づら
    // 耳（向こう側は少し暗く）
    c.fillStyle = far; c.beginPath(); c.moveTo(-hr * 0.55, -hr * 0.5); c.lineTo(-hr * 0.5, -hr * 1.42); c.lineTo(hr * 0.05, -hr * 0.82); c.fill();
    c.fillStyle = body; c.beginPath(); c.moveTo(-hr * 0.1, -hr * 0.78); c.lineTo(hr * 0.28, -hr * 1.5); c.lineTo(hr * 0.62, -hr * 0.62); c.fill();
    c.fillStyle = 'rgba(230,150,150,.45)'; c.beginPath(); c.moveTo(hr * 0.06, -hr * 0.84); c.lineTo(hr * 0.28, -hr * 1.3); c.lineTo(hr * 0.48, -hr * 0.72); c.fill();
    if (ct.kind === 'ginger') { c.strokeStyle = rgb(fur2, 0.6); c.lineWidth = s * 0.025; for (const u of [-0.35, 0, 0.3]) { c.beginPath(); c.moveTo(hr * u, -hr * 0.95); c.lineTo(hr * (u - 0.05), -hr * 0.45); c.stroke(); } }
    // 目：歩くときはやわらかな瞳、伸びのときは気持ちよさそうに細める
    if (st < 0.5) { c.fillStyle = 'rgba(40,46,30,.95)'; c.beginPath(); c.ellipse(hr * 0.42, -hr * 0.12, hr * 0.13, hr * 0.17, 0.15, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,240,.85)'; c.beginPath(); c.arc(hr * 0.46, -hr * 0.18, hr * 0.045, 0, TAU); c.fill(); }
    else { c.strokeStyle = 'rgba(50,30,20,.85)'; c.lineWidth = Math.max(0.8, s * 0.016); c.beginPath(); c.arc(hr * 0.42, -hr * 0.18, hr * 0.14, 0.3, Math.PI - 0.3); c.stroke(); }
    c.fillStyle = 'rgba(214,120,120,.9)'; c.beginPath(); c.arc(hr * 1.12, hr * 0.12, hr * 0.07, 0, TAU); c.fill(); // 鼻
    c.strokeStyle = 'rgba(255,250,240,.35)'; c.lineWidth = 0.6; for (const dy of [0.2, 0.32]) { c.beginPath(); c.moveTo(hr * 0.9, hr * dy); c.lineTo(hr * 1.6, hr * (dy - 0.06)); c.stroke(); } // ひげ
    c.strokeStyle = rim; c.lineWidth = Math.max(1.1, s * 0.022); c.beginPath(); c.arc(0, 0, hr, Math.PI * 1.1, Math.PI * 1.75); c.stroke();
    c.restore();
    // 背中の光のふち
    c.strokeStyle = rim; c.lineWidth = Math.max(1, s * 0.02); c.globalAlpha *= 0.7;
    c.beginPath(); c.ellipse(mx, my, half + s * 0.14, s * (0.15 - 0.02 * st), ang, Math.PI * 1.15, Math.PI * 1.85); c.stroke();
  }
  function drawCats(c) {
    const S = catS(), gx = catGX(), sleep = CAT.sleep >= 0 ? ease((T - CAT.sleep) / 2) : 0, n = SKY.n;
    const rim = `rgba(${n > 0.5 ? '200,205,245' : '255,226,180'},${(0.5 + 0.4 * Math.max(n, SKY.sv || 0)).toFixed(3)})`;
    c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
    const WS = sleep > 0.5 ? null : walkState(), walking = !!(WS && !WS.done);
    for (const ct of CATS) {
      const s = S * ct.k, x = gx + ct.dx * S, y = catRidgeY(x) + 1;
      let ga = 1;
      if (walking && ct.kind === 'ginger') {
        // 横向きの姿（歩く・伸び）と、もとの後ろ姿を、ゆっくり入れかえる
        ga = 1 - WS.side;
        if (WS.side > 0.01) {
          const tk = Math.abs(WS.turnK) < 0.12 ? 0.12 * (WS.turnK < 0 ? -1 : 1) : WS.turnK;
          c.save(); c.globalAlpha = WS.side; c.translate(WS.x, catRidgeY(WS.x) + 1); c.scale(tk, 1); catSide(c, ct, s, WS.wph, WS.st, rim, n); c.restore();
        }
        if (ga < 0.01) continue;
      }
      const fur = mix(ct.fur, mix(ct.fur, [20, 18, 40], 0.72), n), fur2 = mix(ct.fur2, mix(ct.fur2, [30, 26, 56], 0.6), n), body = rgb(fur), dark = rgb(mix(fur, [0, 0, 0], 0.35));
      const br = 1 + 0.018 * Math.sin(T * 1.2 + ct.ph);
      c.save(); c.translate(x, y); c.globalAlpha = ga;
      if (sleep > 0.5) {
        // 丸くなって眠る（体を寄せ合い、しっぽで体を包む）
        const bb = 1 + 0.035 * Math.sin(T * 1.1 + ct.ph), hd = ct.kind === 'black' ? 1 : ct.tail, hx = s * 0.3 * hd;
        c.fillStyle = body; c.beginPath(); c.ellipse(0, -s * 0.24 * bb, s * 0.37, s * 0.25 * bb, 0, 0, TAU); c.fill();
        c.save(); c.clip();
        if (ct.kind === 'ginger') { c.strokeStyle = dark; c.lineWidth = s * 0.05; for (const u of [-0.22, -0.06, 0.1]) { c.beginPath(); c.moveTo(s * u, -s * 0.48); c.quadraticCurveTo(s * (u + 0.06), -s * 0.3, s * u, -s * 0.02); c.stroke(); } }
        if (ct.kind === 'silver') { const pg = c.createRadialGradient(0, -s * 0.08, 0, 0, -s * 0.08, s * 0.3); pg.addColorStop(0, rgb(fur2, 0.8)); pg.addColorStop(1, rgb(fur2, 0)); c.fillStyle = pg; c.fillRect(-s * 0.4, -s * 0.5, s * 0.8, s * 0.5); }
        c.restore();
        c.fillStyle = body; c.beginPath(); c.arc(hx, -s * 0.2, s * 0.16, 0, TAU); c.fill();
        c.beginPath(); c.moveTo(hx - s * 0.14, -s * 0.27); c.lineTo(hx - s * 0.11, -s * 0.47); c.lineTo(hx - s * 0.01, -s * 0.34); c.fill();
        c.beginPath(); c.moveTo(hx + s * 0.02, -s * 0.34); c.lineTo(hx + s * 0.13, -s * 0.47); c.lineTo(hx + s * 0.15, -s * 0.26); c.fill();
        c.strokeStyle = rim; c.lineWidth = 1; c.beginPath(); c.arc(hx, -s * 0.2, s * 0.16, Math.PI * 1.1, Math.PI * 1.9); c.stroke();
        c.strokeStyle = rgb(mix(fur, [255, 255, 255], 0.35), 0.8); c.lineWidth = Math.max(1, s * 0.02); for (const ex of [-0.06, 0.06]) { c.beginPath(); c.arc(hx + s * ex, -s * 0.2, s * 0.03, 0.2, Math.PI - 0.2); c.stroke(); }
        c.strokeStyle = dark; c.lineWidth = s * 0.08; c.beginPath(); c.ellipse(0, -s * 0.2, s * 0.34, s * 0.16, 0, hd > 0 ? 0.5 : Math.PI - 2.7, hd > 0 ? 2.7 : Math.PI - 0.5); c.stroke();
        if (ct.kind === 'black') { c.strokeStyle = '#c2453a'; c.lineWidth = s * 0.06; c.beginPath(); c.arc(hx, -s * 0.2, s * 0.15, 1.9, 2.9); c.stroke(); }
        c.strokeStyle = rim; c.lineWidth = 1; c.beginPath(); c.ellipse(0, -s * 0.24 * bb, s * 0.37, s * 0.25 * bb, 0, Math.PI * 1.1, Math.PI * 1.85); c.stroke();
        c.restore(); continue;
      }
      // しっぽ：屋根にそって外へ、先だけゆっくり揺れる（真ん中の黒猫は、となりの背中にそっと乗せる）
      const sw = Math.sin(T * 0.9 + ct.ph) * s * 0.06;
      c.strokeStyle = body; c.lineWidth = s * 0.085;
      c.beginPath();
      if (ct.kind === 'black' && !walking) { c.moveTo(s * 0.12, -s * 0.06); c.bezierCurveTo(s * 0.4, -s * 0.05, s * 0.48, -s * 0.38, s * 0.62 + sw * 0.5, -s * 0.36); }
      else { const d = ct.tail; c.moveTo(s * 0.12 * d, -s * 0.04); c.bezierCurveTo(s * 0.5 * d, 0, s * 0.62 * d, -s * 0.12, s * 0.58 * d + sw, -s * 0.34); }
      c.stroke();
      if (ct.kind === 'silver') { c.strokeStyle = rgb(fur2); c.lineWidth = s * 0.08; c.beginPath(); c.moveTo(s * -0.6 + sw, -s * 0.26); c.lineTo(s * -0.58 + sw, -s * 0.34); c.stroke(); }
      // 体（うしろ姿。少し寄りかかる）
      c.rotate(ct.lean + 0.03 * Math.sin(T * 0.35 + ct.ph));
      c.save(); c.scale(1, br);
      const bg = c.createLinearGradient(-s * 0.3, -s * 0.6, s * 0.3, 0); bg.addColorStop(0, rgb(mix(fur, [255, 255, 255], 0.06))); bg.addColorStop(1, dark);
      c.fillStyle = bg; c.beginPath(); c.moveTo(-s * 0.27, 0); c.quadraticCurveTo(-s * 0.33, -s * 0.5, 0, -s * 0.62); c.quadraticCurveTo(s * 0.33, -s * 0.5, s * 0.27, 0); c.closePath(); c.fill();
      c.save(); c.clip(); // 縞やぶちは体の形の中だけに
      if (ct.kind === 'ginger') { c.strokeStyle = rgb(fur2, 0.7); c.lineWidth = s * 0.05; for (const yy of [-0.5, -0.38, -0.26, -0.14]) { c.beginPath(); c.moveTo(-s * 0.34, yy * s - s * 0.03); c.quadraticCurveTo(0, yy * s + s * 0.05, s * 0.34, yy * s - s * 0.03); c.stroke(); } }
      if (ct.kind === 'silver') { const pg = c.createRadialGradient(0, -s * 0.05, 0, 0, -s * 0.05, s * 0.22); pg.addColorStop(0, rgb(fur2, 0.8)); pg.addColorStop(1, rgb(fur2, 0)); c.fillStyle = pg; c.beginPath(); c.arc(0, -s * 0.05, s * 0.22, 0, TAU); c.fill(); }
      c.restore();
      c.restore();
      // 頭と耳（夜は少し空を見上げ、ときどき耳がぴくりと動く）
      const look = n > 0.5 ? -0.08 : 0, hy = -s * 0.72 * br + look * s * 0.3, tw = ((T + ct.ph * 3) % 9) < 0.25 ? 0.18 : 0;
      c.fillStyle = body; c.beginPath(); c.arc(0, hy, s * 0.2, 0, TAU); c.fill();
      c.save(); c.translate(-s * 0.09, hy - s * 0.12); c.rotate(-tw); c.beginPath(); c.moveTo(-s * 0.07, 0); c.lineTo(-s * 0.05, -s * 0.19); c.lineTo(s * 0.06, -s * 0.05); c.fill(); c.restore();
      c.beginPath(); c.moveTo(s * 0.03, hy - s * 0.17); c.lineTo(s * 0.15, hy - s * 0.31); c.lineTo(s * 0.17, hy - s * 0.1); c.fill();
      if (ct.kind === 'ginger') { c.strokeStyle = rgb(fur2, 0.75); c.lineWidth = s * 0.035; for (const u of [-0.06, 0, 0.06]) { c.beginPath(); c.moveTo(s * u, hy - s * 0.19); c.lineTo(s * u * 1.2, hy - s * 0.06); c.stroke(); } }
      if (ct.kind === 'black') { c.strokeStyle = '#c2453a'; c.lineWidth = s * 0.065; c.beginPath(); c.moveTo(-s * 0.17, hy + s * 0.18); c.quadraticCurveTo(0, hy + s * 0.26, s * 0.17, hy + s * 0.18); c.stroke(); c.lineWidth = s * 0.045; c.beginPath(); c.moveTo(s * 0.1, hy + s * 0.22); c.quadraticCurveTo(s * 0.2, hy + s * 0.34, s * 0.16 + Math.sin(T * 1.4) * s * 0.03, hy + s * 0.42); c.stroke(); }
      // 光のふち（夜は月、朝は日の光）
      c.strokeStyle = rim; c.lineWidth = Math.max(1.3, s * 0.03); c.beginPath(); c.arc(0, hy, s * 0.2, Math.PI * 1.15, Math.PI * 1.85); c.stroke();
      c.globalAlpha = 0.55 * ga; c.lineWidth = Math.max(1, s * 0.02); c.beginPath(); c.moveTo(-s * 0.29, -s * 0.3); c.quadraticCurveTo(-s * 0.3, -s * 0.5, -s * 0.1, -s * 0.6); c.stroke(); c.globalAlpha = 1;
      c.restore();
    }
    c.restore();
    // 眠っている猫の「z」
    c.save(); c.fillStyle = 'rgba(230,235,255,.8)'; c.font = `${Math.round(S * 0.22)}px Georgia, serif`;
    for (const z of ZZ) { const a = 1 - z.age / 3; c.globalAlpha = Math.max(0, a); c.fillText('z', z.x, z.y); }
    c.restore();
  }
  const catRidgeY = (x) => (CAT.y0 || H * 0.88) + 6 - (x / W) * 10;
  function render() {
    dirty = false;
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawSky(cx);
    drawClouds(cx);
    drawSunBack(cx);
    drawMoon(cx);
    drawWitch(cx);
    drawShoot(cx);
    cx.setTransform(1, 0, 0, 1, 0, 0); cx.drawImage(cityTinted(), 0, 0); cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawSea(cx);
    drawTram(cx);
    drawWindows(cx);
    drawSmoke(cx);
    drawSunFront(cx);
    drawLanterns(cx);
    drawCats(cx);
  }

  // =====================================================================
  // 動き
  // =====================================================================
  function releaseLanterns(n, msg) {
    const lit = WINS.filter((w) => w.lit > 0.5 && w.d > 0.2 && !w.hid);
    for (let i = 0; i < n; i++) {
      const src = lit.length ? pick(lit) : { x: R(0, W), y: R(HZ + H * 0.1, H * 0.8) };
      LANT.push({ x: src.x, y: src.y, t0: T + R(0.3, n > 6 ? 8 : 4), vy: R(10, 16) * (H / 800), ph: R(0, TAU), sz: R(0.8, 1.25), hue: R(-8, 10), life: R(40, 56) });
    }
    while (LANT.length > 50) LANT.shift();
    emit('lantern', n);
    if (msg) srSay(msg);
  }
  let phaseWas = 'n';
  function update(dt) {
    updateSky();
    { const t = SKY.t, ph = t < P_NIGHT ? 'n' : t < P_NIGHT + P_DAWN ? 'dawn' : t < P_NIGHT + P_DAWN + P_DAY ? 'day' : 'dusk'; if (ph !== phaseWas) { phaseWas = ph; emit(ph); } }
    // 窓の明かりが、ゆっくりつき消えする
    for (const wn of WINS) {
      if (!wn.user) { wn.next -= dt; if (wn.next <= 0) { wn.next = R(12, 60); wn.tgt = Math.random() < 0.5 ? 1 : 0; } }
      wn.lit += ((SKY.day > 0.5 ? 0 : wn.tgt) - wn.lit) * Math.min(1, dt * 0.5);
    }
    if (allT >= 0 && (T - allT > 50 || SKY.day > 0.6)) { allT = -1; userOff = 0; for (const wn of WINS) { wn.user = false; wn.next = R(2, 20); } }
    if (SKY.day > 0.6) for (const wn of WINS) if (wn.user) wn.user = false;
    // 煙
    for (const ch of CHIMS) if (ch.smoke && Math.random() < dt * (ch.front ? 2 : 0.6)) SMOKE.push({ x: ch.x, y: ch.y, r: ch.sc * 0.08, age: 0, life: R(5, 8), vx: R(4, 9) * (ch.sc / 40) });
    for (const p of SMOKE) { p.age += dt; p.y -= dt * 8 * (1 + p.age * 0.2); p.x += p.vx * dt; p.r += dt * 2.2; }
    for (let i = SMOKE.length - 1; i >= 0; i--) if (SMOKE[i].age > SMOKE[i].life) SMOKE.splice(i, 1);
    if (SMOKE.length > 200) SMOKE.splice(0, SMOKE.length - 200);
    // 流れ星
    for (let i = SHOOT.length - 1; i >= 0; i--) if (T - SHOOT[i].t0 > SHOOT[i].dur + 1.5) SHOOT.splice(i, 1);
    // 灯籠：のぼる。夜のあいだ、ときどき自然にものぼる
    for (const l of LANT) { const e = T - l.t0; if (e < 0) continue; l.y -= l.vy * dt * (0.6 + 0.4 * Math.min(1, e / 6)); l.x += Math.sin(T * 0.21 + l.ph) * 3 * dt + 1.5 * dt; }
    for (let i = LANT.length - 1; i >= 0; i--) if (T - LANT[i].t0 > LANT[i].life || LANT[i].y < -60) LANT.splice(i, 1);
    if (T > lantNext) { lantNext = T + R(45, 85); if (SKY.n > 0.7) releaseLanterns(3 + Math.floor(R(0, 6)), null); }
    // 魔女：夜、ときどき月の前を横切って消える
    if (!witch && T > witchNext && SKY.n > 0.85) {
      const m = MOON, s = m.r * 0.42, dir = Math.random() < 0.5 ? 1 : -1;
      witch = { t0: T, dur: R(5.5, 7), s, x0: m.x - dir * m.r * 3.2, y0: m.y + m.r * R(0.2, 0.7), x1: m.x + dir * m.r * 1.9, y1: m.y - m.r * R(0.3, 0.8) };
      emit('witch');
    }
    if (witch && T - witch.t0 > witch.dur * 1.2) { witch = null; witchNext = T + R(45, 95); }
    // 橋の電車
    if (!tram && T > tramNext) { tram = { x: W * 0.02, v: W * 0.018 }; }
    if (tram) { tram.x += tram.v * dt; if (tram.x > W * 0.56) { tram = null; tramNext = T + R(40, 70); } }
    // 昼：茶トラが一匹、ゆっくり歩いて背伸びをして、また戻ってくる
    if (!WALK && SKY.day > 0.65 && CAT.sleep < 0 && T > walkNext) { WALK = { t0: T }; emit('catwalk'); }
    if (WALK) { const ws = walkState(); if (ws && ws.done) { WALK = null; walkNext = T + R(6, 10); } }
    for (const p of SUNDUST) { p.y -= p.v * dt; p.x += Math.sin(T * 0.3 + p.ph) * 3 * dt; if (p.y < H * 0.05) { p.y = H * 0.85; p.x = R(0, W); } }
    // 猫
    if (CAT.sleep >= 0) { if (T - CAT.sleep > 40 || SKY.day > 0.7) CAT.sleep = -1; else if (Math.random() < dt * 0.6) { const ct = pick(CATS); ZZ.push({ x: catGX() + (ct.dx + 0.15) * catS(), y: catRidgeY(catGX()) - catS() * 0.5, age: 0 }); } }
    for (const z of ZZ) { z.age += dt; z.y -= dt * 10; z.x += dt * 4; }
    for (let i = ZZ.length - 1; i >= 0; i--) if (ZZ[i].age > 3) ZZ.splice(i, 1);
    if (lineEl && T - lineEl.t0 > 7) { lineEl.el.classList.remove('on'); const el = lineEl.el; setTimeout(() => el.remove(), 1500); lineEl = null; }
  }

  // =====================================================================
  // 触れる
  // =====================================================================
  // 仕掛けの説明（「〜しました」など）は画面に出さず、読み上げだけにする。物語の一行（窓の向こうの誰かの夜）は画面に出す
  function srSay(text) { const sr = $('lineSr'); if (sr) sr.textContent = text; }
  function say(px, py, text) {
    const sr = $('lineSr'); if (sr) sr.textContent = text;
    if (lineEl) lineEl.el.remove();
    const el = D.createElement('p'); el.className = 'life-line'; el.textContent = text;
    el.style.left = `${clamp(px, 140, W - 140)}px`; el.style.top = `${clamp(py + 30, 120, H - 170)}px`;
    const box = $('lines') || B; box.appendChild(el); requestAnimationFrame(() => el.classList.add('on')); lineEl = { el, t0: T };
  }
  let lineI = Math.floor(Math.random() * 100);
  const nextLine = () => SLEEP_LINES[(lineI++) % SLEEP_LINES.length];
  function sleepWindow(px, py) {
    let best = null, bd = 1e9;
    for (const wn of WINS) { if (wn.lit < 0.5 || wn.hid) continue; const d = Math.hypot(px - (wn.x + wn.w / 2), py - (wn.y + wn.h / 2)); if (d < bd) { bd = d; best = wn; } }
    if (best && bd < U * 1.6) {
      best.tgt = 0; best.user = true; best.next = 999; userOff++; emit('sleep');
      say(best.x + best.w / 2, best.y, nextLine());
      if (userOff >= 10 && allT < 0) {
        const lit = WINS.filter((w) => w.lit > 0.5 && w.d > 0.3 && !w.hid);
        lastWin = lit.length ? pick(lit) : best; allT = T; emit('all');
        setTimeout(() => srSay(L('街じゅうの明かりが眠りました。まだ起きている窓が、ひとつだけ。', 'The whole town has gone to sleep. One window is still awake.')), 2200);
      }
      return true;
    }
    say(px, py, nextLine()); return false;
  }
  function touch(px, py) {
    if (SKY.day > 0.5 && py >= HZ) { srSay(L('朝です。みんな、もう起きています。', 'It is morning. Everyone is awake now.')); return; }
    const cxp = catGX(), cs = catS(), cy = catRidgeY(cxp) - cs * 0.45;
    if (Math.abs(px - cxp) < cs * 1.05 && Math.abs(py - cy) < cs * 0.65) { if (CAT.sleep < 0) { CAT.sleep = T; emit('cat'); srSay(L('三匹の猫は、寄り添ったまま丸くなって眠りました。', 'The three cats curled up together and fell asleep.')); } return; }
    if (py < HZ - H * 0.02) {
      if (SHOOT.length >= 4) return;
      const dir = px > W / 2 ? -1 : 1, len = Math.min(W, H) * R(0.26, 0.38), ang = R(0.28, 0.5);
      SHOOT.push({ x0: px, y0: py, dx: dir * Math.cos(ang) * len, dy: Math.sin(ang) * len * 0.6, t0: T, dur: R(2.6, 3.4) });
      shootN++; emit('star');
      if (shootN % 3 === 0) releaseLanterns(9 + Math.floor(R(0, 5)), L('星が三つ流れました。家々から、願いごとの灯籠がひとつずつのぼっていきます。', 'Three stars fell. From the houses, paper lanterns begin to rise, one wish each.'));
      else srSay([L('ゆっくりと、流れ星がひとつ。', 'A slow shooting star slid across the sky.'), L('星がひとつ、山の向こうへ流れていきました。', 'A star drifted down behind the hills.')][(shootN - 1) % 2]);
      return;
    }
    sleepWindow(px, py);
  }
  cv.addEventListener('pointerdown', (e) => { if (e.button && e.button !== 0) return; touch(e.clientX, e.clientY); dirty = true; });

  // =====================================================================
  // ボタン
  // =====================================================================
  let notice = null;
  function showNotice(msg, ms) { const n = $('notice'); if (!n) return; n.textContent = msg; n.classList.add('on'); clearTimeout(notice); notice = setTimeout(() => n.classList.remove('on'), ms || 8000); }
  const pauseBtn = $('pause');
  const setPaused = (v) => { paused = v; if (pauseBtn) { pauseBtn.setAttribute('aria-pressed', String(v)); pauseBtn.textContent = v ? L('動きを再開する', 'Resume') : L('動きを止める', 'Pause'); } last = 0; dirty = true; };
  if (pauseBtn) pauseBtn.addEventListener('click', () => setPaused(!paused));
  const addBtn = $('add'); if (addBtn) addBtn.addEventListener('click', () => { const lit = WINS.filter((w) => w.lit > 0.5 && w.d > 0.3 && !w.hid); if (lit.length) { const w = pick(lit); say(w.x + w.w / 2, w.y, nextLine()); } else say(W / 2, H * 0.5, nextLine()); });
  const speedBtn = $('speed');
  if (speedBtn) speedBtn.addEventListener('click', () => { const SP = [1, 1.25, 1.5, 2]; speed = SP[(SP.indexOf(speed) + 1) % SP.length]; speedBtn.textContent = speed === 1 ? L('速さ：ふつう', 'Speed: normal') : L(`速さ：×${speed}`, `Speed: ×${speed}`); speedBtn.setAttribute('aria-pressed', String(speed !== 1)); });
  const restart = $('restart'); if (restart) restart.addEventListener('click', () => { seed(); dirty = true; });
  const textBtn = $('textBtn'), textSec = $('text');
  if (textBtn && textSec) textBtn.addEventListener('click', () => { const open = !textSec.classList.contains('on'); textSec.classList.toggle('on', open); textBtn.setAttribute('aria-expanded', String(open)); });
  const qSel = $('quality'); if (qSel) qSel.addEventListener('change', (e) => { quality = e.target.value; resize(); });
  const imm = $('immerse'); if (imm) imm.addEventListener('click', () => B.classList.add('immersive'));
  const rest = $('restore'); if (rest) rest.addEventListener('click', () => B.classList.remove('immersive'));
  D.addEventListener('keydown', (e) => { if (e.key === 'Escape') B.classList.remove('immersive'); });

  // =====================================================================
  // はじまり
  // =====================================================================
  function resize() {
    W = Math.max(1, G.innerWidth); H = Math.max(1, G.innerHeight);
    const dev = G.devicePixelRatio || 1;
    dpr = quality === 'eco' ? 1 : quality === 'high' ? Math.min(dev, 2.5) : Math.min(dev, 1.75);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    build(); if (!RAYS) buildRays(); seedSunDust(); dirty = true;
  }
  function seed() {
    T = 0; SHOOT.length = 0; LANT.length = 0; SMOKE.length = 0; ZZ.length = 0; shootN = 0; lantNext = 26; witch = null; witchNext = 16; tram = null; tramNext = 8; userOff = 0; allT = -1; lastWin = null;
    CAT.sleep = -1; WALK = null; walkNext = 0;
    build(); updateSky();
    for (let i = 0; i < 40; i++) update(0.1); T = 4;
  }
  function frame(now) {
    requestAnimationFrame(frame);
    if (D.hidden) { last = 0; return; }
    let dt = last ? (now - last) / 1000 : 0; last = now; dt = Math.min(dt, 0.05) * speed;
    if (paused) { if (dirty) { updateSky(); render(); } return; }
    T += dt; update(dt); render();
  }
  G.addEventListener('resize', resize);
  resize(); seed();
  if (reduce) {
    setPaused(true); render();
    showNotice(L('動きを減らす設定に合わせて、止めた状態で表示しています。「動きを再開する」で動きます。', 'Shown paused to match your reduced-motion setting. Press “Resume” to start.'), 12000);
  } else {
    setPaused(false);
    showNotice(L('眠った港町です。街に触れると、誰かの夜が一行だけ見えます。空に触れると、流れ星。何も記録しません。', 'A harbour town asleep. Touch the town to glimpse one line of someone’s night; touch the sky for a shooting star. Nothing is recorded.'), 10000);
  }
  requestAnimationFrame(frame);
})();
