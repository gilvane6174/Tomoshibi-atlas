// 季節の絵「vesak」。その日に、この1枚だけを読む（season.js）
import { lotusPond } from './season-lotus.js';

export default (E, d) => lotusPond(E, d, { moon: true, c: ['pink', 'rose', 'cream'], bg: ['#7c3350', '#c98a4e'], float: ['cream', 'pink'], seed: 520 });
