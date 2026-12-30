// 季節の絵「mind」。その日に、この1枚だけを読む（season.js）
import { lotusPond } from './season-lotus.js';

export default (E, d) => lotusPond(E, d, { moon: false, c: ['green', 'white', 'cream'], bg: ['#1f6040', '#a9b8a6'], float: ['green', 'white', 'cream'], seed: 1010 });
