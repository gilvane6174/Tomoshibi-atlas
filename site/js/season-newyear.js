// 季節の絵「newyear」。その日に、この1枚だけを読む（season.js）
import { rng, stamp, TAU, ease, dot, sin, cos, hypot } from './season-kit.js';
import { birds } from './season-birds.js';
import { sunBall } from './season-dust.js';

export default (E, d) => {
  const r = rng(101);
  const R = Math.min(E.W * 0.3, E.H * 0.27);
  // 昇っていく日：粒の円と、水面の帯
  const sun = sunBall(E, R, [[0, [255, 214, 136]], [0.42, [250, 166, 78]], [0.75, [232, 104, 58]], [1, [196, 62, 58]]], 102, 1.2), motes = Array.from({ length: (420 * d) | 0 }, () => ({ a: r() * TAU, k: 1.02 + 0.5 * r() ** 1.8, j: r() * TAU, z: r() }));
  const sea = Array.from({ length: (3600 * d) | 0 }, () => ({ x: r() * 2 - 1, y: r() ** 1.7, j: r() * TAU, z: r(), c: ['gold', 'orange', 'rose', 'sky'][(r() * 4) | 0] }));
  const fly = birds(E, d, 'crane', [[0, 0, 1], [-1.9, -0.55, 0.78]], 0.36);
  // 横に広い画面では、文が水面の上にくる。光の粒を文の下まで切れ目なく続け、文の所だけ少しおさえる
  const wide = E.W > E.H * 1.15;
  const hy = E.H * (E.H > E.W ? 0.56 : 0.66), ty = E.H * (E.H > 500 ? 0.91 : 0.94) - (E.H > 500 ? 55 : 45) - hy; // 文のまん中の高さ（水平線から下へ。style.css の .season-clear と同じ決まり）
  const more = wide ? Array.from({ length: (5200 * d) | 0 }, () => ({ x: r() * 2 - 1, y: r() ** 1.25, j: r() * TAU, z: r() ** 2, c: ['gold', 'orange', 'gold', 'cream', 'rose'][(r() * 5) | 0] })) : [];
  const draw = (t, a) => {
    const up = hy + R * 0.85 - (E.calm ? 1 : ease(t / (E.T * 0.74))) * R * 2.13; // 水平線から離れて、丸ごと昇りきる
    E.ctx.globalCompositeOperation = 'lighter';
    for (const [k, al] of [[2.6, 0.2], [1.5, 0.3]]) dot(E, 'orange', E.W / 2, Math.min(up, hy), R * k, a * al * ease(t / 3));
    // 日の面：上は明るい金、下は深い朱。水平線より下は切り取る
    const { ctx } = E;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, E.W, hy);
    ctx.clip();
    ctx.globalCompositeOperation = 'source-over';
    stamp(E, sun, E.W / 2, up, a);
    ctx.globalCompositeOperation = 'lighter';
    for (const q of motes) dot(E, q.z < 0.6 ? 'gold' : 'orange', E.W / 2 + cos(q.a + t * 0.012) * q.k * R, up + sin(q.a + t * 0.012) * q.k * R, (0.8 + q.z * 1.2) * E.k, a * (0.3 + 0.3 * sin(t * 0.9 + q.j)) * (1.6 - q.k)); // 日のまわりにただよう、金の粉
    ctx.restore();
    ctx.globalCompositeOperation = 'lighter';
    for (const q of sea) {
      // 水面の光：手前ほど横に広がり、波の筋にそって並ぶ
      const w = R * (0.75 + q.y * 1.7);
      const band = 0.55 + 0.45 * sin(q.y * 58 + t * 0.9 + q.x * 2.4);
      const low = wide ? 1 - 0.8 * ease(1.5 - hypot((q.x * w) / 190, (q.y * E.H * 0.2 - ty) / 28)) : 1;
      dot(E, q.c, E.W / 2 + q.x * w + sin(t * 0.8 + q.j) * 4, hy + 3 + q.y * E.H * 0.2, (0.8 + q.z * 1.3) * E.k, a * low * 0.85 * band * (1 - q.x * q.x) * (1 - q.y));
    }
    const bright = ease(t / 2.6);
    for (const q of more) {
      const w = R * (0.72 + q.y * 1.5);
      const x = q.x * w + sin(t * 0.7 + q.j) * 4;
      const y = q.y * E.H * 0.235;
      const line = (0.5 + 0.5 * sin(q.y * 70 - t * 0.7 + sin(q.x * 5 + t * 0.3) * 0.9)) ** 1.6; // 横に流れる波の筋
      const calm = 1 - 0.74 * ease(1.5 - hypot(x / 190, (y - ty) / 28));  // 文の読みやすさのため
      dot(E, q.c, E.W / 2 + x, hy + 2 + y, (0.8 + q.z * 1.7) * E.k, 1.35 * a * bright * calm * (0.12 + 0.88 * line) * (0.34 + 0.66 * q.z) * (1 - q.x * q.x) * (1 - q.y ** 2) * (0.85 + 0.15 * sin(t * 1.1 + q.j)));
    }
    fly(t, a);
  };
  draw.clear = wide;
  return draw;
};
