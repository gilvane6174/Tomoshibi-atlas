// ともしび道具箱：計算と時計だけを動かすプログラム（2026-12-17 追加）
// 安全のため：
//   - 外部への通信はしない。入力した内容はブラウザに保存しない（localStorage・Cookie を使わない）
//   - 画面の書き換えは textContent（文字）だけ。HTML として解釈させる書き換えはしない
//   - 時計は、ページが見えているあいだだけ1秒ごとに動かし、別のタブに切り替えたら止める
(function () {
  'use strict';
  const en = document.documentElement.lang === 'en';
  const $ = (id) => document.getElementById(id);
  const nf = new Intl.NumberFormat(en ? 'en-US' : 'ja-JP', { maximumFractionDigits: 1 });
  const DASH = '—';

  // 人数・日数のように、整数だけの欄（data-int）
  const whole = (el) => el.hasAttribute('data-int');
  // 入力欄の数を読む。空・数でない・範囲外は NaN（表示は「—」）
  function read(id, min, max) {
    const el = $(id);
    if (!el || el.value.trim() === '') return NaN;
    const v = Number(el.value);
    return Number.isFinite(v) && v >= min && v <= max && (!whole(el) || Number.isInteger(v)) ? v : NaN;
  }
  function put(id, v) {
    const el = $(id);
    if (el) el.textContent = Number.isFinite(v) ? nf.format(v) : DASH;
  }
  function bind(ids, fn) {
    if (!ids.every((id) => $(id))) return;
    for (const id of ids) $(id).addEventListener('input', fn);
    fn();
  }

  // 使えない数が残っているあいだは、その道具の終わりに、計算から外していることを出す
  function part(i) {
    const s = i.closest('.sv-sec');
    if (!s) return;
    let m = s.querySelector('.tk-part');
    if (!s.querySelector('[aria-invalid="true"]')) { if (m) m.remove(); return; }
    if (m) return;
    m = document.createElement('p');
    m.className = 'tk-part tk-bad';
    m.setAttribute('role', 'status');
    m.textContent = en ? 'Some boxes cannot be used as entered, so they are left out of the results.' : s.closest('.kana-on') ? 'つかえない かずの らんは、けいさんから はずして います。' : '使えない数の欄は、計算から外しています。結果は、途中までの目安です。';
    const o = s.querySelector('.tk-out');
    if (o) o.after(m); else s.append(m);
  }
  // 入れられない数（範囲の外・数でない）のときは、欄の下に、入れられる範囲を出す（黙って「—」にしない）
  document.addEventListener('input', (e) => {
    const i = e.target;
    if (!i.matches || !i.matches('input[type="number"]')) return;
    const bad = i.validity.badInput || i.validity.rangeOverflow || i.validity.rangeUnderflow || (whole(i) && i.value !== '' && !Number.isInteger(Number(i.value)));
    let n = i.parentNode.querySelector('.tk-bad');
    if (!bad) { i.removeAttribute('aria-invalid'); if (n) n.remove(); part(i); return; }
    i.setAttribute('aria-invalid', 'true');
    if (!n) { n = document.createElement('small'); n.className = 'tk-bad'; n.setAttribute('role', 'status'); i.after(n); }
    const kana = !!i.closest('.kana-on'), a = i.min, b = i.max;
    part(i);
    n.textContent = whole(i) && i.value !== '' && !i.validity.rangeOverflow && !i.validity.rangeUnderflow ? (en ? 'Enter a whole number, such as 2' : kana ? 'てんの ない かずを いれて ください（れい：2）' : '小数点のない数を入れてください（例：2）') : a && b ? (en ? `Enter a number from ${a} to ${b}` : kana ? `${a} から ${b} までの かずを いれて ください` : `${a}〜${b}の数を入れてください`) : en ? 'Enter a valid number' : kana ? 'かずを いれて ください' : '数を入れてください';
  });

  // 1. 防災の備蓄：飲み水・調理の水は1人1日3リットル、食事は1日3食で数える（政府広報オンラインの目安）
  bind(['st-people', 'st-days'], () => {
    const p = read('st-people', 1, 50);
    const d = read('st-days', 1, 30);
    const water = p * d * 3;
    put('st-water', water);
    const gal = document.querySelector('[data-gal]'); if (gal) gal.textContent = Number.isFinite(water) ? String(Math.round(water * 2.64172) / 10) : DASH; // 米ガロン（英語版だけ。1リットル＝0.264172米ガロン）
    put('st-bottles', Math.ceil(water / 2));
    put('st-meals', p * d * 3);
  });

  // 2. 停電の電源：Wh = mAh × V ÷ 1000、使える時間 = Wh ÷ W（変換の損失は引かない単純な割り算）
  bind(['pw-mah', 'pw-volt', 'pw-watt', 'pw-phone'], () => {
    const mah = read('pw-mah', 100, 1000000);
    const v = read('pw-volt', 1, 60);
    const w = read('pw-watt', 0.1, 3000);
    const phone = read('pw-phone', 500, 20000);
    const wh = (mah * v) / 1000;
    put('pw-wh', wh);
    put('pw-hours', wh / w);
    put('pw-charges', mah / phone);
  });

  // 3. ひと月のお金：入力した支出を足し、収入との差を出す（判定や助言はしない）
  const budgetIds = ['bd-rent', 'bd-food', 'bd-util', 'bd-phone', 'bd-move', 'bd-med', 'bd-other'];
  bind([...budgetIds, 'bd-income'], () => {
    let total = 0;
    let any = false;
    for (const id of budgetIds) {
      const v = read(id, 0, 100000000);
      if (Number.isFinite(v)) {
        total += v;
        any = true;
      }
    }
    put('bd-total', any ? total : NaN);
    const inc = read('bd-income', 0, 100000000);
    put('bd-diff', any && Number.isFinite(inc) ? inc - total : NaN);
  });

  // 4. 学習の計画：全体の量 ÷（週の日数 × 週の数）
  bind(['sd-total', 'sd-days', 'sd-weeks'], () => {
    const t = read('sd-total', 1, 100000);
    const d = read('sd-days', 1, 7);
    const wk = read('sd-weeks', 1, 520);
    put('sd-per', t / (d * wk));
    put('sd-sessions', d * wk);
  });

  // 5. セキュリティの自己点検：チェックの数を数えるだけ（どれに付けたかは保存しない）
  const boxes = Array.from(document.querySelectorAll('input[data-check]'));
  if (boxes.length && $('ck-count')) {
    const update = () => {
      $('ck-count').textContent = String(boxes.filter((b) => b.checked).length);
      $('ck-all').textContent = String(boxes.length);
    };
    for (const b of boxes) b.addEventListener('change', update);
    update();
  }

  // 6. 世界の時刻：端末の時計をもとに、各地の時刻を表示（英語版は米国式の AM/PM）
  const rows = Array.from(document.querySelectorAll('[data-tz]'));
  if (rows.length) {
    const opt = en
      ? { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true }
      : { month: 'numeric', day: 'numeric', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false };
    const fmts = new Map();
    for (const r of rows) {
      const tz = r.getAttribute('data-tz');
      try {
        fmts.set(r, new Intl.DateTimeFormat(en ? 'en-US' : 'ja-JP', tz === 'local' ? opt : { ...opt, timeZone: tz }));
      } catch {
        r.textContent = DASH; // 端末がその地域の時刻に対応していないとき
      }
    }
    let timer = null;
    const tick = () => {
      const now = new Date();
      for (const [r, f] of fmts) r.textContent = f.format(now);
    };
    const start = () => {
      if (timer === null) {
        tick();
        timer = setInterval(tick, 1000);
      }
    };
    const stop = () => {
      if (timer !== null) clearInterval(timer);
      timer = null;
    };
    document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
    if (!document.hidden) start();
  }
})();
