// 「世界をくらべる」の「働く人の暮らしとAI」（2026-12-13 運用者の決定）。
// 最低賃金・労働時間・社会保障・失業・格差・貧困と、企業のAIの利用を、2つずつ選んで散布図（2次元）と表で見比べる。
// 決まり：国の順位・並べ替え・上位◯か国は出さない（表は名前の順だけ）。傾きの線や相関の数字は出さない（因果を言わない）。
// 値の無い国は描かず、推計で埋めない。文字はすべて textContent で入れる。外部への通信はしない（同じサイトの JSON だけを読む）。

import { NATURE_LABELS } from './nature.js';

const isEn = typeof document !== 'undefined' && document.documentElement.lang === 'en';
const SVG = 'http://www.w3.org/2000/svg';
// 選べる指標（この順に並べる。値の大小の順ではない）
export const WORK_KEYS = ['euMinWage', 'euHours', 'wbSocProt', 'wbUnemployment', 'wbGini', 'wbPoverty', 'euAiUse'];
const DEFAULT = { x: 'euMinWage', y: 'euAiUse' };
const L = isEn
  ? {
      x: 'Horizontal axis', y: 'Vertical axis', country: 'Country / area', noData: 'No data', source: 'Source', log: ' (log scale)',
      both: (n) => `${n} countries and areas have values for both indicators.`,
      none: 'Select a point to see its values.',
      notFetched: 'This preview has not retrieved the figures (they are retrieved when the site is published).',
      failed: 'Some figures could not be retrieved in the latest update.',
      sample: 'Try with sample values', sampleNote: 'Sample values for checking how the view works. These are NOT real statistics.',
      loadFail: 'The data could not be loaded. Please try again later.', same: 'Please choose two different indicators.',
      tableSum: (n) => `Read as a table (${n} countries and areas with at least one of the two values, in name order)`,
      point: (name, xs, ys) => `${name}: ${xs}; ${ys}`, year: (y) => ` (${y})`,
    }
  : {
      x: '横の軸', y: '縦の軸', country: '国・地域', noData: 'データなし', source: '出典', log: '（対数目盛り）',
      both: (n) => `2つの値がそろっている国・地域：${n}`,
      none: '点を選ぶと、その国・地域の値と調査年を表示します。',
      notFetched: 'この確認版では値を取得していません（公開時に取得します）。',
      failed: '最新の更新で、一部の値を取得できませんでした。',
      sample: '見本の値で試す', sampleNote: '見方を確かめるための見本の値です。本物の統計ではありません。',
      loadFail: 'データを読み込めませんでした。時間をおいて、もう一度お試しください。', same: '違う2つの指標を選んでください。',
      tableSum: (n) => `表で読む（2つのうちどちらかの値がある${n}の国・地域。名前の順）`,
      point: (name, xs, ys) => `${name}：${xs}／${ys}`, year: (y) => `（${y}年）`,
    };
const pick = (o) => (isEn ? o?.en || o?.ja : o?.ja || o?.en) || '';
const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};
const svg = (tag, attrs = {}) => {
  const e = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  return e;
};
function safeUrl(url) {
  try {
    const u = new URL(url);
    return u.protocol === 'https:' && !u.username && !u.password ? u.href : null;
  } catch {
    return null;
  }
}
export function fmtValue(v, ind, en = isEn) {
  const s = new Intl.NumberFormat(en ? 'en-US' : 'ja-JP', { maximumFractionDigits: ind.decimals, minimumFractionDigits: ind.decimals }).format(v);
  if (ind.unit === '%') return `${s}%`;
  if (ind.unit === 'ppp$' || ind.unit === 'intl$') return en ? `$${s}` : `${s}ドル`;
  if (ind.unit === 'pps') return `${s} PPS`;
  if (ind.unit === 'h') return en ? `${s} h` : `${s}時間`;
  return s;
}
const shortName = (ind) => pick(ind.name).replace(/（[^）]*）$/, '').replace(/(?: \([^)]*\))+$/, '');

// 軸の目盛り。お金の指標（物価の違いをならした単位）は桁が大きく違うため対数目盛り
export function makeAxis(vals, unit) {
  const lo = Math.min(...vals);
  const hi = Math.max(...vals);
  if (['ppp$', 'intl$', 'pps'].includes(unit) && lo > 0) {
    const a = Math.log10(lo) - 0.05;
    const b = Math.log10(hi) + 0.05;
    const ticks = [];
    for (let e = Math.floor(a); e <= Math.ceil(b); e++) for (const m of hi / lo < 12 ? [1, 2, 3, 5, 7] : [1, 3]) {
      const t = m * 10 ** e;
      if (Math.log10(t) >= a && Math.log10(t) <= b) ticks.push(t);
    }
    return { log: true, pos: (v) => (Math.log10(v) - a) / (b - a || 1), ticks };
  }
  const span = hi - lo || Math.abs(hi) || 1;
  const step0 = span / 5;
  const mag = 10 ** Math.floor(Math.log10(step0));
  const step = [1, 2, 5, 10].map((m) => m * mag).find((s) => s >= step0) || 10 * mag;
  const a = Math.floor((lo - span * 0.03) / step) * step;
  const b = Math.ceil((hi + span * 0.03) / step) * step;
  const ticks = [];
  for (let t = a; t <= b + step / 2; t += step) ticks.push(Number(t.toFixed(10)));
  return { log: false, pos: (v) => (v - a) / (b - a || 1), ticks };
}

function sampleData(countries) {
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const mk = (key, unit, decimals, ja, en, lo, hi, n = 120) => {
    const values = {};
    for (const c of countries.slice(0, n)) values[c.id] = [Number((lo + rnd() * (hi - lo)).toFixed(decimals)), 2024];
    return { key, unit, decimals, status: 'ok', group: 'work', name: { ja: `見本の値 ${ja}`, en: `Sample ${en}` }, note: { ja: L.sampleNote, en: L.sampleNote }, values, count: Object.keys(values).length, sample: true };
  };
  return [mk('euMinWage', 'pps', 0, 'A（お金）', 'A (money)', 80, 3500), mk('euHours', 'h', 1, 'B（時間）', 'B (hours)', 25, 50), mk('euAiUse', '%', 1, 'C（割合）', 'C (share)', 2, 40, 40)];
}

function start(all, countries, mode) {
  const root = document.getElementById('work-view');
  const selX = document.getElementById('wk-x');
  const selY = document.getElementById('wk-y');
  const notes = document.getElementById('wk-notes');
  const status = document.getElementById('wk-status');
  const chart = document.getElementById('wk-chart');
  const info = document.getElementById('wk-info');
  const tableBox = document.getElementById('wk-table');
  document.getElementById('wk-x-label').textContent = L.x;
  document.getElementById('wk-y-label').textContent = L.y;
  const nameOf = (c) => (isEn ? c.enName || c.en?.[0] || c.id : c.ja || c.id);
  const byName = (a, b) => nameOf(a).localeCompare(nameOf(b), isEn ? 'en' : 'ja');
  const sorted = [...countries].sort(byName);
  let inds = [];

  const setInds = (list) => {
    inds = list;
    for (const [sel, want] of [[selX, DEFAULT.x], [selY, DEFAULT.y]]) {
      sel.replaceChildren();
      for (const ind of inds) {
        const o = el('option', null, shortName(ind));
        o.value = ind.key;
        sel.append(o);
      }
      if (inds.some((i) => i.key === want)) sel.value = want;
    }
    if (selX.value === selY.value && inds.length > 1) selY.value = inds.find((i) => i.key !== selX.value).key;
    draw();
  };

  function noteFor(ind) {
    const p = el('p', 'note');
    const nat = NATURE_LABELS[isEn ? 'en' : 'ja'][ind.nature];
    if (nat) {
      const b = el('span', 'badge nature nature-' + ind.nature, nat[0]);
      b.title = nat[1];
      p.append(b, ' ');
    }
    p.append(el('strong', null, shortName(ind) + (isEn ? ': ' : '：')), pick(ind.note) + ' ');
    const src = safeUrl(ind.source?.url);
    if (src) {
      const a = el('a', null, `${L.source}: ${ind.source.name}`);
      a.href = src;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      p.append(a);
    }
    return p;
  }

  function draw() {
    const ix = inds.find((i) => i.key === selX.value);
    const iy = inds.find((i) => i.key === selY.value);
    notes.replaceChildren();
    chart.replaceChildren();
    tableBox.replaceChildren();
    info.textContent = '';
    if (!ix || !iy) return;
    notes.append(noteFor(ix), noteFor(iy));
    if (ix.key === iy.key) {
      status.textContent = L.same;
      return;
    }
    const vx = ix.values || {};
    const vy = iy.values || {};
    const pts = countries.filter((c) => vx[c.id] && vy[c.id]);
    const anyFailed = [ix, iy].some((i) => !i.sample && i.status !== 'ok');
    status.textContent = mode !== 'live' && !ix.sample ? L.notFetched : `${L.both(pts.length)}${anyFailed ? ' ' + L.failed : ''}`;
    if (pts.length) drawChart(ix, iy, pts, vx, vy);
    drawTable(ix, iy, vx, vy);
  }

  function describe(c, ix, iy, vx, vy) {
    const part = (ind, v) => (v ? `${shortName(ind)} ${fmtValue(v[0], ind)}${L.year(v[1])}` : `${shortName(ind)} ${L.noData}`);
    return L.point(nameOf(c), part(ix, vx[c.id]), part(iy, vy[c.id]));
  }

  function drawChart(ix, iy, pts, vx, vy) {
    // 画面の幅に合わせて描く（スマホで文字が小さくなりすぎないように）
    const W = Math.round(Math.min(640, Math.max(300, chart.clientWidth || 640)));
    const H = W < 500 ? Math.round(W * 0.85) : 420;
    const m = { l: W < 500 ? 52 : 64, r: 14, t: 14, b: 54 };
    const ax = makeAxis(pts.map((c) => vx[c.id][0]), ix.unit);
    const ay = makeAxis(pts.map((c) => vy[c.id][0]), iy.unit);
    const X = (v) => m.l + ax.pos(v) * (W - m.l - m.r);
    const Y = (v) => H - m.b - ay.pos(v) * (H - m.t - m.b);
    const s = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'wk-svg', role: 'group' });
    s.setAttribute('aria-label', `${shortName(ix)} × ${shortName(iy)}`);
    const grid = svg('g', { class: 'wk-grid' });
    for (const t of ax.ticks) {
      const x = X(t);
      grid.append(svg('line', { x1: x, x2: x, y1: m.t, y2: H - m.b }));
      const lab = svg('text', { x, y: H - m.b + 16, 'text-anchor': 'middle', class: 'wk-tick' });
      lab.textContent = fmtValue(t, { ...ix, decimals: Math.abs(t) < 10 && !Number.isInteger(t) ? 1 : 0 });
      grid.append(lab);
    }
    for (const t of ay.ticks) {
      const y = Y(t);
      grid.append(svg('line', { x1: m.l, x2: W - m.r, y1: y, y2: y }));
      const lab = svg('text', { x: m.l - 6, y: y + 4, 'text-anchor': 'end', class: 'wk-tick' });
      lab.textContent = fmtValue(t, { ...iy, decimals: Math.abs(t) < 10 && !Number.isInteger(t) ? 1 : 0 });
      grid.append(lab);
    }
    s.append(grid);
    const xl = svg('text', { x: (m.l + W - m.r) / 2, y: H - 12, 'text-anchor': 'middle', class: 'wk-axis' });
    xl.textContent = shortName(ix) + (ax.log ? L.log : '');
    const yl = svg('text', { x: 14, y: (m.t + H - m.b) / 2, 'text-anchor': 'middle', class: 'wk-axis', transform: `rotate(-90 14 ${(m.t + H - m.b) / 2})` });
    yl.textContent = shortName(iy) + (ay.log ? L.log : '');
    s.append(xl, yl);
    const g = svg('g', { class: 'wk-points' });
    // 日本は最後に描いて、ほかの点に隠れないようにする
    const ordered = [...pts.filter((c) => c.id !== 'JPN'), ...pts.filter((c) => c.id === 'JPN')];
    for (const c of ordered) {
      const p = svg('circle', { cx: X(vx[c.id][0]).toFixed(1), cy: Y(vy[c.id][0]).toFixed(1), r: c.id === 'JPN' ? 6 : 4.5, class: c.id === 'JPN' ? 'wk-pt jp' : 'wk-pt', tabindex: 0, role: 'button' });
      const text = describe(c, ix, iy, vx, vy);
      p.setAttribute('aria-label', text);
      const t = svg('title');
      t.textContent = text;
      p.append(t);
      const show = () => {
        for (const o of g.querySelectorAll('.wk-pt.on')) o.classList.remove('on');
        p.classList.add('on');
        info.textContent = text;
      };
      p.addEventListener('click', show);
      p.addEventListener('focus', show);
      p.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          show();
        }
      });
      g.append(p);
    }
    s.append(g);
    chart.append(s);
    info.textContent = L.none;
  }

  function drawTable(ix, iy, vx, vy) {
    const rows = sorted.filter((c) => vx[c.id] || vy[c.id]);
    const det = el('details');
    det.append(el('summary', null, L.tableSum(rows.length)));
    const wrap = el('div', 'cmp-table-wrap');
    const table = el('table', 'cmp-table wk-table');
    const head = el('tr');
    for (const h of [L.country, shortName(ix), shortName(iy)]) head.append(el('th', null, h));
    table.append(el('thead'));
    table.tHead.append(head);
    const body = el('tbody');
    for (const c of rows) {
      const tr = el('tr');
      tr.append(el('td', null, nameOf(c)));
      for (const [ind, v] of [[ix, vx[c.id]], [iy, vy[c.id]]]) tr.append(el('td', v ? null : 'cmp-nodata', v ? `${fmtValue(v[0], ind)}${L.year(v[1])}` : L.noData));
      body.append(tr);
    }
    table.append(body);
    wrap.append(table);
    det.append(wrap);
    tableBox.append(det);
  }

  selX.addEventListener('change', draw);
  selY.addEventListener('change', draw);
  // 画面の幅が変わったら描き直す（スマホの縦横の切り替えなど）。幅が同じなら描き直さない
  let lastW = 0;
  let timer = 0;
  window.addEventListener('resize', () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      const w = chart.clientWidth;
      if (w && Math.abs(w - lastW) > 20 && !root.closest('[hidden]')) {
        lastW = w;
        draw();
      }
    }, 200);
  });
  const usable = all.filter((i) => WORK_KEYS.includes(i.key)).sort((a, b) => WORK_KEYS.indexOf(a.key) - WORK_KEYS.indexOf(b.key));
  setInds(usable);
  const anyValues = usable.some((i) => i.status === 'ok' && i.count > 0);
  if (!anyValues && mode !== 'live') {
    const b = el('button', 'filter-btn', L.sample);
    b.type = 'button';
    b.addEventListener('click', () => {
      setInds(sampleData(countries));
      b.remove();
    });
    root.querySelector('.wk-controls').append(b);
  }
}

async function main() {
  const status = document.getElementById('wk-status');
  try {
    const [data, countries] = await Promise.all([
      fetch('data/compare.json', { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : Promise.reject(new Error('load')))),
      fetch('data/geo/country-index.json', { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : Promise.reject(new Error('load')))),
    ]);
    if (!Array.isArray(data?.indicators) || !Array.isArray(countries)) throw new Error('shape');
    start(data.indicators.filter((x) => x.status !== 'disabled'), countries, data.mode);
  } catch {
    status.textContent = L.loadFail;
  }
}

if (typeof document !== 'undefined' && document.getElementById('work-view')) main();
