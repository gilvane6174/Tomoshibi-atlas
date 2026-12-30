// 季節の絵「lantern」。その日に、この1枚だけを読む（season.js）
import { clamp, hypot, sqrt, sin, TAU, lerp, ease, cos, makeTrail, makeAir, drawAir, dot, drawTrail } from './season-kit.js';
import { Figure } from './season-figure.js';

// ---- 灯をくわえた猫 ----
function catParts() {
  const c = ['violet', 'ink', 'ink', 'blue'];
  const tip = ['violet', 'white'];
  const paw = (id, k) => { const o = id === id.toUpperCase() ? { alpha: 0.55 } : {}; return [{ id: id + '1', colors: c, ...o }, { id: id + '2', colors: c, ...o }, { id: id + '3', colors: c, ...o }, { id: id + '4', colors: ['violet', 'white'], ...o }]; };
  return [
    ...paw('F', 0.8), ...paw('B', 1), ...Array.from({ length: 12 }, (_, k) => ({ id: 't' + k, colors: k > 9 ? tip : c })),
    { id: 'loin', colors: c }, { id: 'chest', colors: c }, { id: 'neck', colors: c }, ...paw('b', 1.2), ...paw('f', 1),
    { id: 'e2', quad: 1, colors: ['violet', 'pink'], alpha: 0.7 }, { id: 'head', colors: c }, { id: 'muz', colors: ['violet', 'white'] }, { id: 'e1', quad: 1, colors: ['violet', 'pink'] },
    { id: 'eye', colors: ['gold'], eye: '#f0c04a' },
    { id: 'cord', colors: ['gold'] }, { id: 'lamp', colors: ['orange', 'gold', 'cream'], glow: true }, { id: 'cap', colors: ['cream'] }, { id: 'cap2', colors: ['cream'] },
  ];
}

// 付け根と足首の位置から、あいだの関節を求める（side：曲がる向き。1 は前、-1 は後ろ）
function joint(ax, ay, bx, by, l1, l2, side) {
  const d = clamp(hypot(bx - ax, by - ay), 0.01, l1 + l2 - 0.002);
  const m = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const o = sqrt(Math.max(0, l1 * l1 - m * m)) * side;
  const [ux, uy] = [(bx - ax) / d, (by - ay) / d];
  return [ax + ux * m - uy * o, ay + uy * m + ux * o];
}

// 猫の歩き：足は1本ずつ順に出る（後ろ・前・反対の後ろ・反対の前）。地面についた足は、体の進む速さと同じだけ後ろへ流れるので、すべって見えない。
// step：1歩で進む長さ、v：1秒に進む長さ（どちらも体の大きさを1とした比）
function catPose(t, v, step) {
  const p = {};
  const duty = 0.64;
  const w = t * v * duty / step; // 歩みの回数
  const ground = -0.62;
  const sway = (ph) => sin((w * 2 + ph) * TAU);
  const hipY = 0.03 + sway(0.1) * 0.014;
  const shoY = 0.03 + sway(0.6) * 0.014;
  const foot = (ph) => {
    const k = (((w + ph) % 1) + 1) % 1;
    if (k < duty) return [lerp(0.5, -0.5, k / duty) * step, 0, 0];
    const q = (k - duty) / (1 - duty);
    return [lerp(-0.5, 0.5, ease(q)) * step, sin(q * Math.PI) * 0.1, sin(q * Math.PI)];
  };
  const back = (id, ph, o) => {
    const [fx, fy, up] = foot(ph);
    const [hx, hy] = [-0.44 + o, hipY];
    const [x, y] = [-0.47 + o + fx, ground + fy];
    const [ax, ay] = [x - 0.09 - up * 0.05, y + 0.15 + up * 0.02]; // かかと
    const [kx, ky] = joint(hx, hy, ax, ay, 0.29, 0.3, 1);
    p[id + '1'] = [hx, hy, kx, ky, 0.135, 0.08];
    p[id + '2'] = [kx, ky, ax, ay, 0.068, 0.04];
    p[id + '3'] = [ax, ay, x, y + 0.02, 0.038, 0.034];
    p[id + '4'] = [x, y + 0.015, x + 0.05, y + 0.005 - up * 0.02, 0.038, 0.034];
  };
  const front = (id, ph, o) => {
    const [fx, fy, up] = foot(ph);
    const [hx, hy] = [0.36 + o, shoY - 0.02];
    const [x, y] = [0.38 + o + fx, ground + fy];
    const [ax, ay] = [x - 0.015 - up * 0.07, y + 0.1 + up * 0.03]; // 手首
    const [kx, ky] = joint(hx, hy, ax, ay, 0.27, 0.29, -1);
    p[id + '1'] = [hx, hy, kx, ky, 0.105, 0.06];
    p[id + '2'] = [kx, ky, ax, ay, 0.054, 0.038];
    p[id + '3'] = [ax, ay, x, y + 0.02, 0.036, 0.034];
    p[id + '4'] = [x, y + 0.015, x + 0.045, y + 0.005 - up * 0.02, 0.037, 0.033];
  };
  back('b', 0, 0);
  front('f', 0.75, 0);
  back('B', 0.5, 0.05);
  front('F', 0.25, 0.05);
  const mid = [-0.05, 0.02 + (hipY + shoY) / 2];
  p.loin = [-0.46, hipY + 0.02, ...mid, 0.155, 0.145];
  p.chest = [...mid, 0.37, shoY + 0.04, 0.145, 0.165];
  const nod = sway(0.35) * 0.012;
  const [hx, hy] = [0.66, 0.31 + nod];
  p.neck = [0.4, shoY + 0.09, hx - 0.03, hy - 0.03, 0.135, 0.105];
  p.head = [hx, hy, hx + 0.07, hy - 0.01, 0.145, 0.125];
  p.muz = [hx + 0.15, hy - 0.06, hx + 0.18, hy - 0.065, 0.06, 0.05];
  p.e1 = [hx - 0.13, hy + 0.08, hx - 0.09, hy + 0.27, hx - 0.075, hy + 0.265, hx + 0.02, hy + 0.13];
  p.e2 = [hx + 0.02, hy + 0.12, hx + 0.075, hy + 0.265, hx + 0.09, hy + 0.26, hx + 0.13, hy + 0.09];
  p.eye = [hx + 0.115, hy + 0.025, hx + 0.12, hy + 0.025, 0.018, 0.018];
  // しっぽ：付け根から先へ、波がゆっくり伝わる
  let q = [-0.58, hipY + 0.09];
  const bend = [q];
  let a = 2.05;
  const wag = ease((t - 5) / 0.6); // 終わりぎわに、しっぽを大きめにふる
  for (let k = 0; k < 5; k++) {
    a -= 0.2 - sin(t * 1.5 - k * 0.75) * 0.13 * (1 - wag) - sin((t - 5) * 5.2 - k * 0.55) * 0.27 * wag - (k > 2 ? -0.34 : 0);
    q = [q[0] + cos(a + 0.55) * 0.2, q[1] + sin(a + 0.55) * 0.2];
    bend.push(q);
  }
  // 節のあいだを曲線でつなぐ
  const along = (u) => {
    const i = Math.min(4, u | 0);
    const f = u - i;
    const [p0, p1, p2, p3] = [bend[Math.max(0, i - 1)], bend[i], bend[i + 1], bend[Math.min(5, i + 2)]];
    return [0, 1].map((n) => 0.5 * (2 * p1[n] + (p2[n] - p0[n]) * f + (2 * p0[n] - 5 * p1[n] + 4 * p2[n] - p3[n]) * f * f + (3 * p1[n] - p0[n] - 3 * p2[n] + p3[n]) * f * f * f));
  };
  for (let k = 0; k < 12; k++) p['t' + k] = [...along((k * 5) / 12), ...along(((k + 1) * 5) / 12), 0.056 - k * 0.0021, 0.054 - k * 0.0021];
  const l = sin(w * TAU * 2) * 0.03;
  const m = [hx + 0.2, hy - 0.1];
  p.cord = [...m, m[0] + l * 0.4, m[1] - 0.12, 0.006, 0.006];
  p.cap = [m[0] - 0.04 + l * 0.6, m[1] - 0.14, m[0] + 0.04 + l * 0.6, m[1] - 0.14, 0.018, 0.018];
  p.lamp = [m[0] + l * 0.7, m[1] - 0.25, m[0] + l, m[1] - 0.35, 0.11, 0.11];
  p.cap2 = [m[0] - 0.04 + l, m[1] - 0.47, m[0] + 0.04 + l, m[1] - 0.47, 0.018, 0.018];
  return p;
}

export default (E, d) => {
  const S = clamp(Math.min(E.W * 0.33, E.H * 0.25), 76, 210);
  const fig = new Figure(catParts(), catPose(0, 0.8, 0.44), d * 1.25, 1031);
  // 猫らしい、ゆっくりした歩み。広い画面では端から端までは行かず、画面の中ほどを歩く
  const v = Math.min(0.92, (E.W / S + 2) / E.T);
  const path = (t) => [E.W / 2 + (t - E.T / 2) * v * S, E.H * (E.W > E.H ? 0.45 : 0.5)];
  const trail = makeTrail(240 * d, ['orange', 'gold', 'violet'], 31);
  const air = makeAir(90 * d, ['violet', 'gold', 'ink'], 32);
  return (t, a) => {
    drawAir(E, air, t, a, -0.02);
    const [x, y] = path(t);
    for (const [k, al] of [[1.5, 0.14], [0.7, 0.3]]) dot(E, 'orange', x + 0.86 * S, y + 0.1 * S, S * k, a * al);
    drawTrail(E, trail, path, t, a * 0.7, S, 0.8, -0.1);
    fig.draw(E, catPose(t, v, 0.44), x, y, S, t, a);
  };
};
