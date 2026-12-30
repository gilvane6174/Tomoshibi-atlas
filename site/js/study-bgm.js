// 学習ページ（英単語・情報・心理学）のBGM。歌詞なし。音はすべてその場で合成する（音声ファイル・外部の読み込み・保存・通信なし）。
// ・最初は鳴らない。ページを開いたときの窓で「BGMを流して始める」を選ぶか、「BGM」のボタンを押したときだけ鳴る。
//   窓を×・Esc・外側で閉じたときは、音なしのまま
// ・「速さ」の設定（とてもゆっくり・ゆっくり・ふつう）に合わせて、曲の速さも変わる
// ・ページを隠すと止まり、戻すと続きから鳴る。急に大きな音は出さない
(function () {
  'use strict';
  const D = document;
  const btn = D.getElementById('studyBgm');
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!btn) return;
  if (!AC) { btn.hidden = true; return; }
  const EN = D.documentElement.lang === 'en';
  const speedSel = D.getElementById('ewSpeed') || D.getElementById('swSpeed');

  // ページごとの曲。chords は低い音から順の音の高さ（MIDI番号）。1つの和音を bars 小節（1小節＝8つ割り）鳴らす
  const TUNES = {
    // 英単語：深い水の中。丸い木琴のような音がときどき鳴り、遠くで波が寄せる
    ew: { bpm: 58, bars: 2, voice: 'wood', chords: [[48, 55, 64, 71, 74], [45, 52, 60, 67, 71], [41, 48, 57, 64, 67], [43, 50, 60, 64, 69]], air: [420, 0.016, 0.07],
      hit: (s, r) => (s % 8 === 0 ? r < 0.8 : s % 2 === 0 ? r < 0.46 : r < 0.12) },
    // 情報：点と線。小さな音が規則正しく並び、考えごとのリズムを支える
    it: { bpm: 66, bars: 2, voice: 'dot', chords: [[50, 57, 62, 64, 69], [46, 53, 62, 65, 69], [41, 53, 60, 67, 69], [43, 53, 58, 62, 67]], order: [0, 2, 4, 3, 1, 3, 4, 2],
      hit: (s, r) => s % 2 === 0 || r < 0.55 },
    // 心理学：あたたかい部屋。低めの和音の上に、まばらなピアノ。息をするような風の音
    ps: { bpm: 50, bars: 2, voice: 'felt', chords: [[41, 48, 57, 64, 67], [38, 45, 53, 60, 64], [46, 53, 57, 62, 65], [36, 43, 52, 57, 62]], air: [300, 0.014, 0.1],
      hit: (s, r) => (s % 8 === 0 ? r < 0.9 : s % 2 === 0 ? r < 0.34 : r < 0.05) },
  };
  // 音色：[倍音, 強さ, 余韻の秒] の重ね合わせ
  const VOICES = {
    wood: { gain: 0.075, lp: 2200, up: 12, parts: [[1, 1, 1.5], [2, 0.16, 0.7], [3.9, 0.05, 0.16]] },
    dot: { gain: 0.05, lp: 1700, up: 12, parts: [[1, 1, 0.55], [2, 0.22, 0.3], [3, 0.08, 0.18]] },
    felt: { gain: 0.085, lp: 1300, up: 12, parts: [[1, 1, 2.8], [2, 0.3, 1.6], [3, 0.1, 0.9]] },
  };
  const tune = TUNES[D.body.dataset.set] || TUNES.ew;
  const voice = VOICES[tune.voice];
  const VOLUME = 0.75;

  let ctx = null, quiet = null, master = null, dry = null, wet = null, timer = 0, stopTimer = 0, on = false, nextAt = 0, step = 0;
  const hz = (midi) => 440 * Math.pow(2, (midi - 69) / 12);
  // 速さの選択肢の並び（上から、とてもゆっくり・ゆっくり・ふつう）に合わせる
  const tempo = () => tune.bpm * ([0.8, 1, 1.25][speedSel ? speedSel.selectedIndex : 1] || 1);

  function reverbTail() {
    const n = Math.floor(ctx.sampleRate * 3), buf = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      let soft = 0;
      for (let i = 0; i < n; i++) {
        soft = soft * 0.6 + (Math.random() * 2 - 1) * 0.4;
        d[i] = soft * Math.exp(-i / ctx.sampleRate / 0.8);
      }
    }
    return buf;
  }
  function build() {
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0;
    const limit = ctx.createDynamicsCompressor();
    limit.threshold.value = -16;
    limit.ratio.value = 4;
    master.connect(limit);
    quiet = window.TomoshibiSound.exit(ctx, { isOn: () => on, onShow: run });
    limit.connect(quiet.node);
    dry = ctx.createGain();
    dry.connect(master);
    wet = ctx.createConvolver();
    wet.buffer = reverbTail();
    const back = ctx.createGain();
    back.gain.value = 0.5;
    wet.connect(back);
    back.connect(master);
    if (tune.air) air(...tune.air);
  }
  // 遠くの波・息のような音：雑音を低くこもらせ、ゆっくり大きくなったり小さくなったりさせる
  function air(freq, gain, rate) {
    const n = ctx.sampleRate * 4, buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource(), low = ctx.createBiquadFilter(), level = ctx.createGain(), swing = ctx.createOscillator(), depth = ctx.createGain();
    src.buffer = buf;
    src.loop = true;
    low.type = 'lowpass';
    low.frequency.value = freq;
    level.gain.value = gain;
    swing.frequency.value = rate;
    depth.gain.value = gain * 0.8;
    swing.connect(depth);
    depth.connect(level.gain);
    src.connect(low);
    low.connect(level);
    level.connect(dry);
    src.start();
    swing.start();
  }
  function send(node, echo) {
    node.connect(dry);
    const g = ctx.createGain();
    g.gain.value = echo;
    node.connect(g);
    g.connect(wet);
  }
  // 1つの音（ぽろん、と鳴って消える）
  function pluck(midi, at, strength) {
    const low = ctx.createBiquadFilter();
    low.type = 'lowpass';
    low.frequency.value = voice.lp;
    send(low, 0.7);
    for (const [mul, amp, len] of voice.parts) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = hz(midi) * mul;
      g.gain.setValueAtTime(0, at);
      g.gain.linearRampToValueAtTime(voice.gain * amp * strength, at + 0.012);
      g.gain.setTargetAtTime(0, at + 0.012, len / 3);
      o.connect(g);
      g.connect(low);
      o.start(at);
      o.stop(at + len * 2.5);
    }
  }
  // 和音の土台（ゆっくりふくらみ、次の和音に重なりながら消える）
  function pad(notes, at, len) {
    const low = ctx.createBiquadFilter(), g = ctx.createGain(), rise = Math.min(2.4, len * 0.4), fall = Math.min(3.2, len * 0.5);
    low.type = 'lowpass';
    low.frequency.value = 620;
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(0.034, at + rise);
    g.gain.setValueAtTime(0.034, at + len);
    g.gain.linearRampToValueAtTime(0, at + len + fall);
    low.connect(g);
    send(g, 0.5);
    for (const midi of notes) for (const cents of [-5, 5]) {
      const o = ctx.createOscillator();
      o.type = 'triangle';
      o.frequency.value = hz(midi);
      o.detune.value = cents;
      o.connect(low);
      o.start(at);
      o.stop(at + len + fall + 0.05);
    }
  }
  // 少し先の分まで音を予約する。速さは1つずつ読み直すので、途中で変えても音が途切れない
  function plan() {
    if (nextAt < ctx.currentTime) nextAt = ctx.currentTime + 0.08;
    while (nextAt < ctx.currentTime + 0.5) {
      const size = tune.bars * 8, inChord = step % size, chord = tune.chords[Math.floor(step / size) % tune.chords.length], gap = 30 / tempo();
      if (inChord === 0) pad(chord.slice(0, 4), nextAt, gap * size);
      if (tune.hit(step, Math.random())) {
        const pick = tune.order ? tune.order[step % tune.order.length] : 1 + Math.floor(Math.random() * (chord.length - 1));
        pluck(chord[pick] + voice.up, nextAt, (step % 8 === 0 ? 1 : 0.72) * (0.85 + Math.random() * 0.15));
      }
      nextAt += gap;
      step++;
    }
  }
  function run() {
    clearInterval(timer);
    if (!on || D.hidden) return; // 再開を待つあいだに止められた・隠れたときは鳴らさない
    plan();
    timer = setInterval(plan, 150);
  }
  function fade(to, sec) {
    const t = ctx.currentTime, g = master.gain, from = g.value;
    g.cancelScheduledValues(t);
    g.setValueAtTime(from, t);
    g.linearRampToValueAtTime(to, t + sec);
  }
  function label() {
    btn.textContent = EN ? `Music: ${on ? 'on' : 'off'}` : `BGM：${on ? 'あり' : 'なし'}`;
    btn.setAttribute('aria-pressed', String(on));
  }
  function set(v) {
    if (v === on) return;
    on = v;
    label();
    clearTimeout(stopTimer);
    if (on) {
      if (!ctx) build();
      ctx.resume().then(() => { if (on) { run(); fade(VOLUME, 1.6); } }, () => { on = false; label(); });
    } else {
      fade(0, 0.6);
      stopTimer = setTimeout(() => { clearInterval(timer); ctx.suspend(); }, 700);
    }
  }
  btn.addEventListener('click', () => set(!on));
  D.addEventListener('visibilitychange', () => {
    if (D.hidden) clearInterval(timer); // 音を下げて止めるのと、戻ったときの再開は、音の出口（sound-exit.js）が受け持つ
  });
  // ほかのページから「戻る」で帰ってきたときは「なし」から始める（美術館・夜の港と同じ。自動では鳴らさない）
  window.addEventListener('pageshow', (e) => { if (e.persisted && on) set(false); });
  label();
  // 最初に、音を流すかどうかをたずねる（窓を出せないブラウザでは、音なしのまま）
  if (window.TomoshibiDialog && window.TomoshibiDialog.askStudyMusic) window.TomoshibiDialog.askStudyMusic(() => set(true));
})();
