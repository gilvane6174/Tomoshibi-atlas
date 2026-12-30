// 音の出口。どのページの音も、ここを通ってからスピーカーへ出す。
// ・ページを閉じる・移る・隠す・一時停止するときに、音をいきなり切ると「ビッ」という雑音になる。先に出口の音量をなめらかに 0 まで下げてから止める
// ・「音の大きさ」のつまみを、音のボタンのとなりに出す。端末の音量を下げずに、このページの音だけを小さくできる
//   （端末の音量を下げたままにして、電話や大事な知らせの音に気づけなくなるのを防ぐため）。その場だけの設定で、保存も通信もしない
//   const out = TomoshibiSound.exit(ctx, { isOn: () => 鳴らしている最中か, onShow: 画面に戻ったあとにすること, keep: () => 隠れていても鳴らすか })
//   out.node … 音をつなぐ所　out.hold() … 下げてから止める　out.free() … 動かして、なめらかに戻す
(function () {
  'use strict';
  const W = window, D = document, EN = D.documentElement.lang === 'en';
  const FULL = 10, TOP = 12; // つまみの目もり：0（聞こえない）〜10（はじめの大きさ）〜12（少し大きい）
  let level = FULL;
  const vols = new Set();
  const loud = () => Math.pow(level / FULL, 1.7); // 耳には、このくらいの曲がり方が自然に聞こえる

  function exit(ctx, opt) {
    const o = opt || {}, node = ctx.createGain(), g = node.gain, vol = ctx.createGain();
    let timer = 0, away = false, stop = false, turn = 0; // stop：止めておきたいか　turn：頼まれた順の番号（遅れて届いた古い返事を捨てる）
    vol.gain.value = loud();
    node.connect(vol);
    vol.connect(ctx.destination);
    vols.add({ ctx, vol });
    const ramp = (to, sec) => {
      const t = ctx.currentTime, from = g.value;
      g.cancelScheduledValues(t);
      g.setValueAtTime(from, t);
      g.linearRampToValueAtTime(to, t + sec);
    };
    const live = () => ctx.state === 'running', quiet = () => {}; // quiet：端末に断られたときは、鳴らないままにする
    const hidden = () => D.hidden && !(o.keep && o.keep());
    const halt = () => { if (live()) ctx.suspend().catch(quiet); };
    function hold() {
      const my = ++turn;
      stop = true;
      clearTimeout(timer);
      if (!live()) return;
      ramp(0, 0.05);
      timer = setTimeout(() => { if (my === turn) halt(); }, 120);
    }
    function free() {
      const my = ++turn;
      stop = false;
      clearTimeout(timer);
      if (ctx.state === 'closed') return Promise.resolve();
      // 止める途中かもしれないので、いつも動かし直す。待つあいだに隠れた・止められたときは、音を出さない
      return Promise.resolve(ctx.resume()).then(() => { if (my === turn && !hidden()) ramp(1, 0.25); }, quiet);
    }
    function back() { // 画面に戻った：鳴らしていた人だけ、続きから。音なしの人は、出口を開けておくだけ
      if (!away || D.hidden) return;
      away = false;
      if (!o.isOn || o.isOn()) free().then(() => { if (!D.hidden && o.onShow) o.onShow(); });
      else { turn++; stop = false; clearTimeout(timer); ramp(1, 0.05); }
    }
    ctx.addEventListener('statechange', () => {
      if (!live()) return;
      if (stop || hidden()) { ramp(0, 0.02); clearTimeout(timer); timer = setTimeout(() => { if (stop || hidden()) halt(); }, 60); } // 遅れて動きだした：もう一度止める
      else if (g.value < 0.999) ramp(1, 0.25); // 音のボタンから動かし直された：出口を開ける
    });
    D.addEventListener('visibilitychange', () => { if (!D.hidden) back(); else if (hidden()) { away = true; hold(); } });
    W.addEventListener('pageshow', back);
    // 同じ画面で別のページへ移るリンク：押した時から静かに下げる（移らなかったときは、少しあとに戻す）
    W.addEventListener('click', (e) => {
      const a = e.target.closest && e.target.closest('a[href]');
      if (!a || !live() || e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || a.hasAttribute('download')) return;
      if ((a.target && a.target !== '_self') || a.href.split('#')[0] === location.href.split('#')[0] || !/^https?:/.test(a.protocol)) return;
      const my = ++turn;
      ramp(0, 0.12);
      clearTimeout(timer);
      timer = setTimeout(() => { if (my === turn && !stop && !hidden()) ramp(1, 0.4); }, 4000);
    });
    // 閉じる直前：まだ鳴っていれば、下がりきるまでのほんの一瞬（長くて0.07秒）だけ待つ。リンクで移るときは、もう下がっているので待たない
    W.addEventListener('pagehide', () => {
      away = true;
      if (!live() || g.value < 0.02) return;
      ramp(0, 0.02);
      const end = performance.now() + Math.min(70, 30 + 1000 * ((ctx.baseLatency || 0) + (ctx.outputLatency || 0)));
      while (performance.now() < end) { /* 音が消えるのを待つ */ }
    });
    return { node, hold, free };
  }

  // ---- 音の大きさ（このページだけ） ----
  function setLevel(v) {
    level = Math.min(TOP, Math.max(0, Number(v) || 0));
    for (const { ctx, vol } of vols) vol.gain.setTargetAtTime(loud(), ctx.currentTime, 0.04);
  }
  function knob() {
    if (D.getElementById('sndVol')) return;
    // 音のボタンのとなり。ない部屋では、操作のならびの最後。夜の港とMVはメニューの中（見えるタイマーは、音を選ぶ欄の下）
    const at = ['#bgmBtn', '#menu .row', '#bSnd', '#studyBgm', '#mhMenu .mh-snd', '#tm-sound'].map((q) => D.querySelector(q)).find(Boolean), box = D.getElementById('ctrl');
    if (!at && !box) return;
    const wrap = D.createElement('label'), text = D.createElement('span'), r = D.createElement('input');
    wrap.className = 'snd-vol';
    if (D.querySelector('.kana-alt')) {
      for (const [c, s] of [['kana-std', '音の大きさ'], ['kana-alt', 'おとの おおきさ']]) { const x = D.createElement('span'); x.className = c; x.textContent = s; text.append(x); }
    } else text.textContent = EN ? 'Volume' : '音の大きさ';
    r.type = 'range'; r.id = 'sndVol'; r.min = '0'; r.max = String(TOP); r.step = '1'; r.value = String(level);
    r.title = EN ? 'Changes only the sound of this page. Your device volume stays the same.' : '端末の音量は変えずに、このページの音だけを変えます';
    const tell = () => r.setAttribute('aria-valuetext', EN ? `${Math.round((level / FULL) * 100)} percent` : `${Math.round((level / FULL) * 100)}パーセント`);
    r.addEventListener('input', () => { setLevel(r.value); tell(); });
    for (const t of ['keydown', 'pointerdown', 'click']) r.addEventListener(t, (e) => e.stopPropagation()); // 矢印キーなどで、ページのほかの操作が動かないように
    tell();
    wrap.append(text, r);
    const near = at && at.id === 'tm-sound' ? at.closest('label') : at;
    if (near) near.after(wrap); else box.append(wrap);
  }
  W.TomoshibiSound = { exit, setLevel };
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', knob); else knob();
})();
