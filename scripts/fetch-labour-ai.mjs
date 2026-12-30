// 「世界をくらべる」の「働く人の暮らしとAI」（2026-12-13 運用者の決定）の指標。
// 取得先は scripts/allowed-sources.json の fetchEndpoints（ilo・eu で始まるキー）だけ。取得の流れは fetch-worldbank.mjs と同じ
// （24時間ごと・リダイレクトは追わない・大きさの上限・失敗しても公開は止めない）。
// 2026-12-28：ILO の4つは取得を止めた（自動の取得を受け付けないため）。最低賃金と労働時間は Eurostat、社会保障は世界銀行の指標に替えた。平均の月収は代わりがない。
// 国際労働機関（ILO）の ILOSTAT（SDMX の JSON）と、欧州統計局（Eurostat）の API（JSON-stat 2.0）から、国ごとの最新の値と年だけを取り出す。
// 推計で埋めない（値の無い国は画面で「データなし」）。国の順位・並べ替えには使わない（画面は名前の順の表と2次元の散布図だけ）。
// 利用条件：ILO のデータは 2023-05-03 以降 CC BY 4.0、Eurostat は出典を示せば再利用できる（docs/SOURCES.md）。生成AIはこの処理に関与しない。

export const MAX_RECORDS = 5000;
const YEAR = /^(19|20)\d{2}$/;

// Eurostat の国コード（2文字。ギリシャは EL、英国は UK）→ 地図の国・地域の id。EU・ユーロ圏などの集計は含めない
export const EUROSTAT_GEO = {
  BE: 'BEL', BG: 'BGR', CZ: 'CZE', DK: 'DNK', DE: 'DEU', EE: 'EST', IE: 'IRL', EL: 'GRC', ES: 'ESP', FR: 'FRA', HR: 'HRV', IT: 'ITA', CY: 'CYP',
  LV: 'LVA', LT: 'LTU', LU: 'LUX', HU: 'HUN', MT: 'MLT', NL: 'NLD', AT: 'AUT', PL: 'POL', PT: 'PRT', RO: 'ROU', SI: 'SVN', SK: 'SVK', FI: 'FIN',
  SE: 'SWE', IS: 'ISL', LI: 'LIE', NO: 'NOR', CH: 'CHE', UK: 'GBR', BA: 'BIH', ME: 'MNE', MK: 'MKD', AL: 'ALB', RS: 'SRB', TR: 'TUR', XK: 'KOS',
  MD: 'MDA', UA: 'UKR', GE: 'GEO',
};

// 指標の定義。provider で読み方を決める。group: 'work' は「働く人の暮らしとAI」の画面だけで使う（値の順の表・3Dには出さない）
// expect：応答の各次元が、この値だけになっているか確かめる（別の系列が混ざった応答を使わない）
export const WORK_INDICATORS = [
  {
    key: 'iloEarnings',
    provider: 'ilo',
    group: 'work',
    code: 'EAR_EMTA_NB',
    expect: { FREQ: 'A', MEASURE: 'EAR_EMTA_NB', SEX: 'SEX_T', CUR: 'CUR_TYPE_PPP' },
    nature: 'statistics',
    unit: 'ppp$',
    decimals: 0,
    range: [10, 50000],
    maxAge: 12,
    name: { ja: '従業員の平均月収（2021年の購買力平価ドル）', en: 'Average monthly earnings of employees (2021 PPP $)' },
    note: {
      ja: '雇われて働く人が受け取る1か月の給与の平均（税などを引く前）。物価の違いをならした「購買力平価」のドルに直した値です（ILO の換算）。自営業の人は含みません。調査の年と方法は国ごとに違います。',
      en: 'Average gross monthly pay of employees, converted by the ILO into US dollars at purchasing power parity (2021) to adjust for price differences. Self-employed people are not included. Survey years and methods differ by country.',
    },
    source: { name: 'International Labour Organization, ILOSTAT', url: 'https://ilostat.ilo.org/topics/wages/' },
  },
  {
    key: 'iloMinWage',
    provider: 'ilo',
    group: 'work',
    code: 'EAR_INEE_NB',
    expect: { FREQ: 'A', MEASURE: 'EAR_INEE_NB', CUR: 'CUR_TYPE_PPP' },
    nature: 'statistics',
    unit: 'ppp$',
    decimals: 0,
    range: [1, 20000],
    maxAge: 12,
    name: { ja: '法律で決められた最低賃金（月額、2021年の購買力平価ドル）', en: 'Statutory monthly minimum wage (2021 PPP $)' },
    note: {
      ja: '法律などで決められた1か月の最低賃金（税などを引く前）。地域や業種で違う国は、ILO が決めた代表の額です。最低賃金の制度が無い国や、労使の協約で決める国は値がありません。物価の違いをならした「購買力平価」のドルに直した値です（ILO の換算）。',
      en: 'Statutory gross monthly minimum wage. Where rates differ by region or sector, the ILO uses a representative rate. Countries without a statutory minimum wage (for example where wages are set by collective agreements) have no value. Converted by the ILO into US dollars at purchasing power parity (2021).',
    },
    source: { name: 'International Labour Organization, ILOSTAT', url: 'https://ilostat.ilo.org/topics/wages/' },
  },
  {
    key: 'iloHours',
    provider: 'ilo',
    group: 'work',
    code: 'HOW_TEMP_NB',
    expect: { FREQ: 'A', MEASURE: 'HOW_TEMP_NB', SEX: 'SEX_T' },
    nature: 'statistics',
    unit: 'h',
    decimals: 1,
    range: [1, 100],
    maxAge: 12,
    name: { ja: '1週間に実際に働いた時間（働く人1人あたりの平均）', en: 'Average weekly hours actually worked per employed person' },
    note: {
      ja: '雇われている人も自営業の人も含めた、働く人1人が1週間に実際に働いた時間の平均（休んだ時間は除き、残業を含む）。短い時間で働く人が多い国では、平均は短くなります。調査の年と方法は国ごとに違います。',
      en: 'Average hours actually worked in a week per employed person, including the self-employed (time off excluded, overtime included). Countries with many part-time workers have shorter averages. Survey years and methods differ by country.',
    },
    source: { name: 'International Labour Organization, ILOSTAT', url: 'https://ilostat.ilo.org/topics/working-time/' },
  },
  {
    key: 'iloSocProt',
    provider: 'ilo',
    group: 'work',
    code: 'SDG_0131_RT',
    expect: { FREQ: 'A', MEASURE: 'SDG_0131_RT', SEX: 'SEX_T', SOC: 'SOC_CONTIG_TOTAL' },
    nature: 'statistics',
    unit: '%',
    decimals: 1,
    range: [0, 100],
    maxAge: 12,
    name: { ja: '社会保障の給付を少なくとも1つ受けられる人の割合', en: 'Population covered by at least one social protection benefit (%)' },
    note: {
      ja: '年金・失業・子ども・障がい・出産・労働災害などの社会保障の給付のうち、少なくとも1つを受けられる人の、人口に対する割合（持続可能な開発目標 SDG 1.3.1。ILO の集計）。給付の額や十分さは表しません。',
      en: 'Share of the population covered by at least one social protection benefit, such as pensions, unemployment, child, disability, maternity or employment injury benefits (SDG indicator 1.3.1, compiled by the ILO). It does not show how large or adequate the benefits are.',
    },
    source: { name: 'International Labour Organization, ILOSTAT (SDG indicator 1.3.1)', url: 'https://ilostat.ilo.org/topics/social-protection/' },
  },
  {
    key: 'euMinWage',
    provider: 'eurostat',
    group: 'work',
    code: 'earn_mw_cur/PPS',
    halfYear: true, // 半年ごとの値（2026-S2 の形）。いちばん新しい半年の値を使い、年だけを出す
    expect: { freq: 'S', currency: 'PPS' },
    nature: 'statistics',
    unit: 'pps',
    decimals: 0,
    range: [1, 20000],
    maxAge: 3,
    name: { ja: '法律で決められた最低賃金（月額・購買力標準 PPS・ヨーロッパ）', en: 'Statutory monthly minimum wage (PPS, Europe)' },
    note: {
      ja: '国の決まりによる1か月の最低賃金（税などを引く前）。物価の違いをならした、欧州統計局の「購買力標準（PPS）」という単位の値で、1月1日と7月1日の時点の額のうち新しいほうです。値があるのは、国の最低賃金があるEUの加盟国と周辺の国だけです（日本は「データなし」）。',
      en: 'National gross monthly minimum wage in purchasing power standards (PPS), a Eurostat unit that adjusts for price differences. The newer of the 1 January and 1 July amounts is shown. Only EU member states and neighboring countries with a national minimum wage have values (Japan shows "No data").',
    },
    source: { name: 'Eurostat, Minimum wages (earn_mw_cur)', url: 'https://ec.europa.eu/eurostat/cache/metadata/en/earn_minw_esms.htm' },
  },
  {
    key: 'euHours',
    provider: 'eurostat',
    group: 'work',
    code: 'lfsa_ewhan2',
    expect: { freq: 'A', nace_r2: 'TOTAL', wstatus: 'EMP', worktime: 'TOTAL', age: 'Y15-64', sex: 'T', unit: 'HR' },
    nature: 'statistics',
    unit: 'h',
    decimals: 1,
    range: [1, 100],
    maxAge: 6,
    name: { ja: '1週間に実際に働いた時間（主な仕事・15〜64歳の平均・ヨーロッパ）', en: 'Average weekly hours actually worked in the main job (ages 15–64, Europe)' },
    note: {
      ja: '15〜64歳の働く人が、主な仕事で1週間に実際に働いた時間の平均（自営業の人と、短い時間で働く人を含む。欧州統計局の労働力調査）。その週に働いた人だけの平均です。値があるのはEUの加盟国と周辺のいくつかの国だけです（日本は「データなし」）。',
      en: 'Average hours actually worked in a week in the main job by employed people aged 15–64, including the self-employed and part-time workers, among those who worked that week (Eurostat labour force survey). Only EU member states and some neighboring countries have values (Japan shows "No data").',
    },
    source: { name: 'Eurostat, EU labour force survey (lfsa_ewhan2)', url: 'https://ec.europa.eu/eurostat/cache/metadata/en/lfsa_esms.htm' },
  },
  {
    key: 'wbSocProt',
    provider: 'wb',
    group: 'work',
    code: 'per_allsp.cov_pop_tot',
    nature: 'statistics',
    unit: '%',
    decimals: 1,
    range: [0, 100],
    maxAge: 12,
    name: { ja: '社会保護・労働の制度の対象になっている人の割合', en: 'Coverage of social protection and labor programs (% of population)' },
    note: {
      ja: '年金・手当・生活の支援・仕事の支援などの制度の対象になっている人の、人口に対する割合。各国の家計調査をもとに世界銀行がまとめた値で、所得の低い国と中くらいの国が中心です（日本は「データなし」）。調査の年は国ごとに違い、古いものもあります。給付の額や十分さは表しません。',
      en: 'Share of the population covered by social protection and labor programs, such as pensions, allowances, social assistance and job support. Compiled by the World Bank from household surveys, mainly for low- and middle-income countries (Japan shows "No data"). Survey years differ and some are old. It does not show how large or adequate the benefits are.',
    },
    source: { name: 'World Bank, ASPIRE: The Atlas of Social Protection', url: 'https://data.worldbank.org/indicator/per_allsp.cov_pop_tot' },
  },
  {
    key: 'euAiUse',
    provider: 'eurostat',
    group: 'work',
    code: 'isoc_eb_ai/E_AI_TANY',
    expect: { freq: 'A', size_emp: 'GE10', nace_r2: 'C10-S951_X_K', indic_is: 'E_AI_TANY', unit: 'PC_ENT' },
    nature: 'statistics',
    unit: '%',
    decimals: 1,
    range: [0, 100],
    maxAge: 6,
    name: { ja: 'AIの技術を1つ以上使っている企業の割合（従業員10人以上・ヨーロッパ）', en: 'Enterprises using at least one AI technology (10+ persons employed, Europe) (%)' },
    note: {
      ja: '従業員10人以上の企業（金融・農業などを除く）のうち、文章の分析・音声認識・文章や画像の生成・機械学習などのAIの技術を1つ以上使っている企業の割合（欧州統計局の企業のICT利用調査）。値があるのはEUの加盟国と周辺のいくつかの国だけで、日本を含むほかの国は「データなし」です。どの技術をAIに数えるかは、調査の年によって見直されることがあります。',
      en: 'Share of enterprises with 10 or more persons employed (excluding finance, agriculture and some other sectors) that use at least one AI technology, such as text mining, speech recognition, generating text or images, or machine learning (Eurostat survey on ICT usage in enterprises). Only EU member states and some neighbouring countries have values; other countries, including Japan, show "No data". The list of technologies counted as AI may be revised between survey years.',
    },
    source: { name: 'Eurostat, ICT usage in enterprises (isoc_eb_ai)', url: 'https://ec.europa.eu/eurostat/cache/metadata/en/isoc_e_esms.htm' },
  },
];

function checkValue(v, ind) {
  if (typeof v !== 'number' || !Number.isFinite(v) || v < ind.range[0] || v > ind.range[1]) throw new Error('value');
  return Number(v.toFixed(Math.max(ind.decimals, 2)));
}
function checkYear(y, ind, thisYear) {
  const s = String(y ?? '');
  if (!YEAR.test(s) || Number(s) < 1990 || Number(s) > thisYear) throw new Error('year');
  return Number(s);
}
const tooOld = (y, ind, thisYear) => ind.maxAge && y < thisYear - ind.maxAge;

// ILOSTAT の SDMX（format=jsondata）の応答を { ISO3: [値, 年] } に直す。
// 応答の形：data.structures[0]（古い形は data.structure）.dimensions.series / observation と、data.dataSets[0].series
// series の鍵は「次元ごとの値の位置」を : でつないだもの。観測の鍵は TIME_PERIOD の位置
export function parseIloSdmx(doc, ind, countryIds, now = Date.now()) {
  const data = doc?.data;
  const st = Array.isArray(data?.structures) ? data.structures[0] : data?.structure;
  const dims = st?.dimensions;
  const series = data?.dataSets?.[0]?.series;
  if (!dims || !Array.isArray(dims.series) || !Array.isArray(dims.observation) || !series || typeof series !== 'object') throw new Error(`${ind.key}: unexpected response shape`);
  if (Array.isArray(doc.errors) && doc.errors.length) throw new Error(`${ind.key}: API error`);
  const sd = dims.series;
  const areaPos = sd.findIndex((d) => d?.id === 'REF_AREA');
  if (areaPos < 0) throw new Error(`${ind.key}: no REF_AREA`);
  // 期待した系列だけの応答か（地域以外の次元は、値が1つで、決めた値であること）
  for (const [id, want] of Object.entries(ind.expect)) {
    const d = sd.find((x) => x?.id === id);
    if (!d || !Array.isArray(d.values) || d.values.length !== 1 || d.values[0]?.id !== want) throw new Error(`${ind.key}: unexpected ${id}`);
  }
  const time = dims.observation.find((d) => d?.id === 'TIME_PERIOD') || dims.observation[0];
  if (!time || !Array.isArray(time.values)) throw new Error(`${ind.key}: no TIME_PERIOD`);
  const keys = Object.keys(series);
  if (keys.length > MAX_RECORDS) throw new Error(`${ind.key}: too many series`);
  const thisYear = new Date(now).getUTCFullYear();
  const values = {};
  let errors = 0;
  let raw = 0;
  for (const k of keys) {
    const pos = k.split(':').map(Number);
    if (pos.length !== sd.length || pos.some((p) => !Number.isInteger(p) || p < 0)) {
      errors++;
      continue;
    }
    const iso = sd[areaPos].values?.[pos[areaPos]]?.id;
    const obs = series[k]?.observations;
    if (!obs || typeof obs !== 'object') {
      errors++;
      continue;
    }
    for (const [t, arr] of Object.entries(obs)) {
      raw++;
      try {
        if (!countryIds.has(iso)) continue; // 地域の集計・地図に無い地域（正常な除外）
        const v0 = Array.isArray(arr) ? arr[0] : undefined;
        if (v0 === null || v0 === undefined || v0 === '') continue; // 値なし（正常）
        const v = checkValue(typeof v0 === 'string' ? Number(v0) : v0, ind);
        const y = checkYear(time.values[Number(t)]?.id, ind, thisYear);
        if (tooOld(y, ind, thisYear)) continue;
        const prev = values[iso];
        if (!prev || y > prev[1]) values[iso] = [v, y];
      } catch {
        errors++;
      }
    }
  }
  return { values, count: Object.keys(values).length, errors, raw };
}

// Eurostat の API（JSON-stat 2.0）の応答を { ISO3: [値, 年] } に直す。地域（geo）と年（time）以外の次元は1つの値だけであること
export function parseEurostat(doc, ind, countryIds, now = Date.now()) {
  if (!doc || doc.class !== 'dataset' || !Array.isArray(doc.id) || !Array.isArray(doc.size) || doc.id.length !== doc.size.length || !doc.dimension) throw new Error(`${ind.key}: unexpected response shape`);
  const pos = (dimId) => {
    const idx = doc.dimension[dimId]?.category?.index;
    if (Array.isArray(idx)) return idx;
    if (idx && typeof idx === 'object') return Object.entries(idx).sort((a, b) => a[1] - b[1]).map((e) => e[0]);
    throw new Error(`${ind.key}: no index for ${dimId}`);
  };
  for (const [id, want] of Object.entries(ind.expect)) {
    const list = pos(id);
    if (list.length !== 1 || list[0] !== want) throw new Error(`${ind.key}: unexpected ${id}`);
  }
  const gi = doc.id.indexOf('geo');
  const ti = doc.id.indexOf('time');
  if (gi < 0 || ti < 0) throw new Error(`${ind.key}: no geo/time`);
  doc.id.forEach((d, i) => {
    if (i !== gi && i !== ti && doc.size[i] !== 1) throw new Error(`${ind.key}: extra dimension ${d}`);
  });
  const geos = pos('geo');
  const times = pos('time');
  if (geos.length !== doc.size[gi] || times.length !== doc.size[ti] || geos.length * times.length > MAX_RECORDS) throw new Error(`${ind.key}: unexpected size`);
  // 平らにした位置 = 各次元の位置 × その次元より後ろの大きさの積 の和
  const stride = doc.size.map((_, i) => doc.size.slice(i + 1).reduce((a, b) => a * b, 1));
  const val = doc.value;
  const get = (n) => (Array.isArray(val) ? val[n] : val && typeof val === 'object' ? val[String(n)] : undefined);
  const thisYear = new Date(now).getUTCFullYear();
  const values = {};
  const when = {};
  let errors = 0;
  let raw = 0;
  for (let g = 0; g < geos.length; g++) {
    const iso = EUROSTAT_GEO[geos[g]];
    for (let t = 0; t < times.length; t++) {
      const v0 = get(g * stride[gi] + t * stride[ti]);
      if (v0 === null || v0 === undefined) continue; // 値なし（正常）
      raw++;
      try {
        if (!iso || !countryIds.has(iso)) continue; // EU・ユーロ圏などの集計、地図に無い地域（正常な除外）
        const v = checkValue(v0, ind);
        const half = ind.halfYear ? /^(\d{4})-S([12])$/.exec(times[t]) : null;
        if (ind.halfYear && !half) throw new Error('half year');
        const y = checkYear(half ? half[1] : times[t], ind, thisYear);
        if (tooOld(y, ind, thisYear)) continue;
        const at = y * 2 + (half ? Number(half[2]) : 0); // 半年ごとの値は、同じ年なら後の半年を使う
        if (!(iso in when) || at > when[iso]) {
          values[iso] = [v, y];
          when[iso] = at;
        }
      } catch {
        errors++;
      }
    }
  }
  return { values, count: Object.keys(values).length, errors, raw };
}
