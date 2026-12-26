// 都道府県別の相談先のページの英語版（welfare-pref.en.html と welfare-pref-01.en.html〜47）。
// 日本語版（static-pages.mjs の renderPrefPage）と同じデータ・同じ判定を使い、文だけを英語にする。外部への通信はしない
import { esc, prefFile, erCentersOf, er7119En, HOURS_EN, ER_SOURCE, MIND_NOTE, MIND_LIST } from './static-pages.mjs';
import { prefTopUrl, MUNI_SEARCH } from '../../site/js/pref-top.js';

export const prefFileEn = (p) => prefFile(p).replace('.html', '.en.html');
// 「Aomori Prefecture」「Tokyo Metropolis」は、ボタンや題名では短く「Aomori」「Tokyo」にする
export const prefNameEn = (p) => p.en.replace(/ (?:Prefecture|Metropolis)$/, '');
const ROLE_EN = { main: 'Daily life', mind: 'Mental health', bousai: 'Disasters', consult: 'Consultation' };
const MIND_EN = {
  '01': 'Sapporo City', '04': 'Sendai City', 11: 'Saitama City', 12: 'Chiba City', 14: 'Yokohama, Kawasaki or Sagamihara City', 15: 'Niigata City', 22: 'Shizuoka City or Hamamatsu City', 23: 'Nagoya City',
  26: 'Kyoto City', 27: 'Osaka City or Sakai City', 28: 'Kobe City', 33: 'Okayama City', 34: 'Hiroshima City', 40: 'Kitakyushu City or Fukuoka City', 43: 'Kumamoto City',
};
const a = (url, text) => `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(text)}</a>`;
const grid = (prefs, now) => prefs.map((q) => `      <li><a href="${esc(prefFileEn(q))}"${q.code === now ? ' aria-current="page"' : ''}>${esc(prefNameEn(q))}</a></li>`);

export function renderPrefIndexEn(prefs) {
  return ['    <h2>Choose a prefecture</h2>', '    <ul class="pref-grid">', ...grid(prefs), '    </ul>'].join('\n');
}

export function renderPrefHeadEn(p) {
  return `    <h1>${esc(prefNameEn(p))}: where to get help, and disaster information</h1>\n    <p class="lead"><a href="welfare-pref.en.html">Back to all prefectures</a></p>\n    <p class="item-meta">Most of the linked pages are in Japanese. Your browser’s translation function may help. If you want to talk in another language, see <a href="troubles.en.html">Help by situation</a>.</p>`;
}

export function renderPrefPageEn(p, prefs, isOkUrl, er) {
  const out = [];
  const shown = (p.links || []).filter((l) => isOkUrl(l.url));
  const local = (p.local || []).filter((l) => isOkUrl(l.url));
  out.push(`    <h2>Official help and disaster information in ${esc(prefNameEn(p))}</h2>`);
  if (shown.length) {
    out.push('    <ul>', ...shown.map((l) => `      <li>${ROLE_EN[l.role] ? `<strong>${ROLE_EN[l.role]}</strong>: ` : ''}${a(l.url, l.title.en)}</li>`), '    </ul>');
    if (MIND_NOTE[p.code] && shown.some((l) => l.role === 'mind')) out.push(`    <p class="item-meta">If you live in ${MIND_EN[p.code]}, your city has its own mental health centre. Phone numbers are on the ${a(MIND_LIST, 'MHLW list of mental health and welfare centres (Japanese)')}.</p>`);
  } else out.push('    <p>Official pages for this prefecture are being prepared. Please use the nationwide guide below.</p>');
  out.push('    <h2>Official websites of local governments</h2>', '    <ul>');
  const top = prefTopUrl(p);
  if (top && isOkUrl(top)) out.push(`      <li><strong>Prefectural government</strong>: ${a(top, `${prefNameEn(p)} official website (top page)`)}</li>`);
  out.push(`      <li><strong>City, ward, town or village office</strong>: find its official website with the ${a(MUNI_SEARCH.url, MUNI_SEARCH.en)}. Check the address and opening hours there.</li>`, '    </ul>');
  if (local.length) {
    out.push('    <h2>Help pages of cities, towns and social welfare councils</h2>');
    out.push('    <p class="item-meta">These are the main ones. If yours is not listed, look on its official website for “生活困窮” (financial hardship) or “福祉の相談” (welfare consultation), or use the prefecture’s page above.</p>');
    out.push('    <ul>', ...local.map((l) => `      <li>${a(l.url, l.title.en)}</li>`), '    </ul>');
  }
  out.push('    <p class="item-meta">Only pages confirmed to be official by the operator or an AI are listed. Check opening hours and details on each page.</p>');
  out.push('    <h2>Phone advice for sudden illness or injury</h2>', '    <ul>');
  out.push(`      <li><strong>#7119</strong> (should I call an ambulance?): ${esc(er7119En(p.code))}</li>`);
  for (const c of erCentersOf(p.code, er)) out.push(`      <li><span lang="ja">${esc(c.name)}</span>${HOURS_EN[c.hours] ? `: ${esc(HOURS_EN[c.hours])}` : ''}</li>`);
  out.push('      <li><strong>#8000</strong> (sudden illness of a child): Available, mainly at night and on holidays. Hours differ by prefecture.</li>');
  out.push(`      <li><strong>Hospitals and clinics</strong>: search in ${esc(prefNameEn(p))} by place, department and opening hours on ${a('https://www.iryou.teikyouseido.mhlw.go.jp/', 'Navii, the medical information network (MHLW)')}</li>`, '    </ul>');
  out.push(`    <p class="item-meta">Source: ${a(ER_SOURCE.url, 'FDMA list of areas where #7119 is available (Japanese)')} (checked ${esc(new Date(ER_SOURCE.checkedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }))}). Most of these lines are in Japanese. If you cannot reach #7119, check the number for your area in that list. If you think a life is in danger, call 119 at once. See also <a href="emergency-care.en.html">Sudden illness or injury</a>.</p>`);
  out.push('    <h2>Guides for all of Japan (on this site)</h2>', '    <ul>');
  for (const [href, text] of [
    ['welfare-guide.en.html', 'Finding welfare support by topic'],
    ['disability-services.en.html', 'Services for people with disabilities'],
    ['family-support.en.html', 'Support for single-parent families'],
    ['crime-prevention.en.html', 'Scams and crime prevention'],
    ['troubles.en.html', 'Help by situation (housing, work, discrimination, foreign residents)'],
  ]) out.push(`      <li><a href="${href}">${text}</a></li>`);
  out.push('    </ul>', '    <h2>Other prefectures</h2>', '    <ul class="pref-grid">', ...grid(prefs, p.code), '    </ul>');
  return out.join('\n');
}
