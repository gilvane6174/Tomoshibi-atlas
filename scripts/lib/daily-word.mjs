// 「今日の英単語」：英単語のページのデータ（中学2年〜高校1年相当）から、日付だけで1語を選ぶ。同じ日なら何度組み立てても同じ語。全部の語が一巡するまで、同じ語は出ない（daily-order.mjs）。
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { ROOT } from './safety.mjs';
import { dailyOrder, pickOfDay } from './daily-order.mjs';

const LEVELS = ['02', '03', '04'];
// つらい話題・きつい言葉は、朝いちばんに見る1語には選ばない（英単語のページには今までどおり載っている）
const SKIP = /死|殺|被害|犠牲|薬|犯|戦|暴|罪|病|差別|性的|武器|銃|爆|敵|攻撃|憎|嫌|怒|苦|痛|傷|奴隷|墓|恐|不幸|失敗|盗|刑|虐|軍|血|貧|孤独|泣|悲|絶望|破壊|災|監視|飢|洪水|津波|地震|竜巻|ハリケーン|サイクロン|噴火|侵略|侵害|汚染|がん|破産|借金|放置|依存|けが|逮捕|危機|緊急|絶滅|難民|失業|感染|偏見|違法|違反|孤立|事故|手術|景気後退|植民|帝国|訴訟|恥|肥満/;

export function readWords(level) {
  const src = readFileSync(resolve(ROOT, `site/js/ew-${level}.js`), 'utf8');
  const head = `self.EW_LV["${level}"] = `;
  const i = src.indexOf(head);
  if (i < 0) throw new Error(`ew-${level}.js: 形が違う`);
  return JSON.parse(src.slice(i + head.length).trim().replace(/;$/, '').replace(/,\s*\]$/, ']'));
}

export function wordOrder(words = LEVELS.flatMap(readWords)) {
  const once = new Map(); // 学年をまたいで同じ語があれば、最初の1つだけ
  for (const w of words) if (/^[a-z]{4,}$/.test(w[1]) && !SKIP.test(w[2]) && !once.has(w[1])) once.set(w[1], w);
  return dailyOrder([...once.values()], { salt: 'word', nameOf: (w) => w[1] });
}
export function dailyWord(date, words) {
  const [, en, ja] = pickOfDay(wordOrder(words), date);
  return { date, en, ja };
}
