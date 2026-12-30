// 季節の絵「whales」：うるう日。いつもの鯨のとなりに、子どもの鯨。その日に、この1枚だけを読む（season.js）
import { clamp, crossing, makeTrail, makeAir, drawAir, drawTrail, sin } from './season-kit.js';
import { Whale } from './season-whale.js';

export default (E, d) => {
  const S = clamp(Math.min(E.W * 0.32, E.H * 0.26), 76, 250), K = 0.42;
  if (!E.calm) E.T = 9;
  const big = new Whale(7000 * d, 422), kid = new Whale(3600 * d, 229);
  const path = crossing(E, S, 1.35, 2.2, E.W > E.H * 1.15 ? 0.4 : 0.44, 0.06), side = (t) => { const [x, y] = path(t); return [x - S * (0.16 - 0.14 * sin(t * 0.5)), y + S * (0.74 + 0.09 * sin(t * 0.8 + 1))]; }; // 子どもは、お腹の下を、少し先へ出たり、もどったり
  const trail = makeTrail(320 * d, ['sky', 'teal', 'white', 'blue'], 8), t2 = makeTrail(150 * d, ['sky', 'pink', 'white'], 29), air = makeAir(130 * d, ['teal', 'sky', 'green'], 9);
  return (t, a) => {
    drawAir(E, air, t, a, -0.04); drawTrail(E, trail, path, t, a * 0.8, S, -1.3, 0); drawTrail(E, t2, side, t, a * 0.7, S * K, -1.3, 0);
    const [x, y] = path(t), [u, v] = side(t);
    big.draw(E, x, y, S, t, a); kid.draw(E, u, v, S * K, t * 1.35 + 1.2, a);
  };
};
