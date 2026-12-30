// 季節の絵「welcome」。その日に、この1枚だけを読む（season.js）
import { clamp, crossing, makeTrail, makeAir, drawAir, drawTrail } from './season-kit.js';
import { Whale } from './season-whale.js';

// ふだんの日：鯨がゆったり泳いで、来てくれた人を迎える
export default (E, d) => {
  const S = clamp(Math.min(E.W * 0.34, E.H * 0.272), 80, 262);
  const fig = new Whale(7800 * d, 422);
  const path = crossing(E, S, 1.3, 2.1, 0.49, 0.07);
  const trail = makeTrail(380 * d, ['sky', 'teal', 'white', 'blue'], 8);
  const air = makeAir(130 * d, ['teal', 'sky', 'green'], 9);
  return (t, a) => {
    drawAir(E, air, t, a, -0.04);
    drawTrail(E, trail, path, t, a * 0.8, S, -1.3, 0);
    const [x, y] = path(t);
    fig.draw(E, x, y, S, t, a);
  };
};
