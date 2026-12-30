// 季節の絵「yearend」。その日に、この1枚だけを読む（season.js）
import { birds } from './season-birds.js';

export default (E, d) => birds(E, d, 'swan', [[0, 0, 1], [-1.75, 0.62, 0.8], [-1.95, -0.72, 0.74]], 0.5);
