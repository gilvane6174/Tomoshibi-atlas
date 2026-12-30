// 季節の絵「christmas」。その日に、この1枚だけを読む（season.js）
import { sin, cos, clamp, crossing, makeTrail, makeAir, drawAir, drawTrail } from './season-kit.js';
import { Figure } from './season-figure.js';

// 2つの骨でできた足（付け根・曲げの角度・長さ）。角度は真下が 0、前がプラス
const leg = (x, y, a, b, l1, l2) => {
  const kx = x + sin(a) * l1;
  const ky = y - cos(a) * l1;
  return [x, y, kx, ky, kx + sin(a + b) * l2, ky - cos(a + b) * l2];
};
// ---- 四つ足の動物 ----
function quadLegs(pose, t, { front, back, l1, l2, r, speed, reach, far = 0.06 }) {
  const step = (name, base, ph, isFront) => {
    const a = sin(t * speed + ph) * reach + (isFront ? 0.08 : -0.05);
    const lift = Math.max(0, cos(t * speed + ph));
    const b = isFront ? -0.15 - lift * reach * 1.9 : 0.25 - lift * reach * 1.7 - 0.1;
    const o = name.endsWith('F') ? far : 0;
    const [x0, y0, x1, y1, x2, y2] = leg(base[0] + o, base[1], a, b, l1, l2);
    pose[name + '1'] = [x0, y0, x1, y1, r, r * 0.52];
    pose[name + '2'] = [x1, y1, x2, y2, r * 0.5, r * 0.36];
    pose[name + '3'] = [x2, y2, x2 + 0.045, y2 - 0.02, r * 0.5, r * 0.42];
  };
  step('foN', front, 0, true);
  step('foF', front, 0.9, true);
  step('baN', back, 2.6, false);
  step('baF', back, 3.5, false);
}

const legParts = (n, colors, hoof, k = 1) => ['foF', 'baF', 'foN', 'baN'].flatMap((id) => {
  const alpha = id.endsWith('F') ? 0.55 : 1;
  return [
    { id: id + '1', colors, alpha }, { id: id + '2', colors, alpha }, { id: id + '3', colors: hoof, alpha },
  ];
});
// トナカイと、その背に乗るサンタ
function riderParts() {
  const fur = ['amber', 'brown', 'brown', 'gold'];
  const coat = ['red', 'red', 'red', 'rose'];
  const horn = ['gold', 'cream'];
  const L = legParts(1, fur, ['cream', 'amber']);
  const antler = (s, alpha) => ['a', 'b', 'c', 'd', 'e', 'f'].map((k) => ({ id: 'h' + s + k, colors: horn, alpha }));
  return [
    ...L.slice(0, 6), ...antler('F', 0.5),
    { id: 'tail', colors: ['cream', 'white'] },
    { id: 'body', colors: fur }, { id: 'rump', colors: fur }, { id: 'neck', colors: fur }, { id: 'mane', colors: ['cream', 'gold', 'amber', 'brown'] },
    ...L.slice(6),
    { id: 'head', colors: fur }, { id: 'nose', colors: ['cream', 'amber'] }, { id: 'ear', colors: ['amber', 'cream'] }, ...antler('N', 1),
    { id: 'eye', colors: ['white'], eye: '#2a1a12' },
    { id: 'sack', colors: ['white', 'white', 'cream'], base: ['white', 'cream', 'sky'], lum: 2.1 }, { id: 'sackTop', colors: ['white', 'cream'], base: ['white', 'sky'], lum: 1.8 },
    { id: 'cloth', colors: ['green', 'teal', 'gold'] },
    { id: 'torso', colors: coat }, { id: 'hem', colors: ['white', 'cream'] },
    { id: 'thigh', colors: coat }, { id: 'shin', colors: coat }, { id: 'boot', colors: ['ink', 'white'] },
    { id: 'face', colors: ['cream', 'pink'], base: ['rose', 'orange'] }, { id: 'look', colors: ['white'], eye: '#2a1a12' }, { id: 'beard', colors: ['white', 'white', 'cream'], base: ['blue', 'sky', 'cream'] },
    { id: 'hat1', colors: coat }, { id: 'hat2', colors: coat }, { id: 'brim', colors: ['white', 'cream'] }, { id: 'pom', colors: ['white'] },
    { id: 'arm1', colors: coat }, { id: 'arm2', colors: coat }, { id: 'glove', colors: ['white', 'cream'] },
    { id: 'rein1', colors: ['gold'] }, { id: 'rein2', colors: ['gold'] },
  ];
}

function riderPose(t) {
  const p = {};
  const sp = 3.1;
  const b = sin(t * sp + 0.5) * 0.035;
  const nod = sin(t * sp + 1.2) * 0.03;
  quadLegs(p, t, { front: [0.52, -0.08 + b], back: [-0.78, -0.04 + b], l1: 0.46, l2: 0.5, r: 0.115, speed: sp, reach: 0.62 });
  p.body = [-0.62, 0.1 + b, 0.5, 0.12 + b, 0.27, 0.3];
  p.rump = [-0.8, 0.1 + b, -0.6, 0.1 + b, 0.24, 0.27];
  p.tail = [-1.04, 0.24 + b, -1.14, 0.3 + b + nod, 0.07, 0.04];
  p.neck = [0.62, 0.24 + b, 0.98, 0.78 + b + nod, 0.23, 0.13];
  p.mane = [0.74, 0.12 + b, 0.98, 0.56 + b + nod, 0.15, 0.08];
  const hx = 1.04;
  const hy = 0.86 + b + nod;
  p.head = [hx, hy, hx + 0.27, hy - 0.1, 0.13, 0.085];
  p.nose = [hx + 0.33, hy - 0.125, hx + 0.38, hy - 0.14, 0.072, 0.06];
  p.ear = [hx - 0.1, hy + 0.08, hx - 0.26, hy + 0.13, 0.05, 0.02];
  p.eye = [hx + 0.09, hy + 0.035, hx + 0.095, hy + 0.035, 0.02, 0.02];
  // 角：後ろへ反ってから前へ起き上がる主枝と、4本の小枝
  for (const [s, o] of [['N', 0], ['F', 0.1]]) {
    const x = hx - 0.02 + o;
    const y = hy + 0.11;
    p['h' + s + 'a'] = [x, y, x - 0.2, y + 0.3, 0.03, 0.026];
    p['h' + s + 'b'] = [x - 0.2, y + 0.3, x - 0.14, y + 0.62, 0.026, 0.02];
    p['h' + s + 'c'] = [x - 0.14, y + 0.62, x + 0.08, y + 0.82, 0.02, 0.01];
    p['h' + s + 'd'] = [x - 0.06, y + 0.1, x + 0.2, y + 0.24, 0.022, 0.01];
    p['h' + s + 'e'] = [x - 0.18, y + 0.44, x - 0.38, y + 0.6, 0.02, 0.01];
    p['h' + s + 'f'] = [x - 0.15, y + 0.6, x - 0.24, y + 0.84, 0.018, 0.01];
  }
  const y = b * 1.15;
  const x = -0.16;
  p.cloth = [x - 0.2, 0.4 + y, x + 0.24, 0.4 + y, 0.06, 0.06];
  p.sack = [x - 0.52, 0.75 + y, x - 0.47, 0.82 + y, 0.33, 0.3];
  p.sackTop = [x - 0.36, 1.12 + y, x - 0.24, 1.08 + y, 0.07, 0.05];
  p.torso = [x, 0.6 + y, x + 0.06, 0.98 + y, 0.26, 0.19];
  p.hem = [x - 0.2, 0.46 + y, x + 0.2, 0.46 + y, 0.06, 0.06];
  p.thigh = [x + 0.06, 0.47 + y, x + 0.36, 0.28 + y, 0.13, 0.105];
  p.shin = [x + 0.36, 0.27 + y, x + 0.3, -0.04 + y, 0.095, 0.075];
  p.boot = [x + 0.3, -0.1 + y, x + 0.42, -0.14 + y, 0.075, 0.06];
  p.face = [x + 0.13, 1.25 + y, x + 0.15, 1.25 + y, 0.15, 0.14];
  p.look = [x + 0.2, 1.275 + y, x + 0.2, 1.275 + y, 0.017, 0.017];
  p.beard = [x + 0.2, 1.14 + y, x + 0.21, 0.98 + y, 0.13, 0.08];
  p.brim = [x - 0.04, 1.37 + y, x + 0.26, 1.35 + y, 0.045, 0.045];
  const f = sin(t * 1.7) * 0.05;
  p.hat1 = [x + 0.1, 1.44 + y, x - 0.03, 1.66 + y, 0.135, 0.08];
  p.hat2 = [x - 0.03, 1.66 + y, x - 0.26, 1.64 + y + f, 0.075, 0.035];
  p.pom = [x - 0.31, 1.6 + y + f, x - 0.32, 1.6 + y + f, 0.065, 0.065];
  p.arm1 = [x + 0.08, 0.93 + y, x + 0.24, 0.7 + y, 0.095, 0.08];
  p.arm2 = [x + 0.24, 0.7 + y, x + 0.5, 0.76 + y, 0.08, 0.065];
  p.glove = [x + 0.56, 0.78 + y, x + 0.58, 0.78 + y, 0.065, 0.06];
  p.rein1 = [x + 0.6, 0.77 + y, 0.88, 0.62 + b, 0.008, 0.008];
  p.rein2 = [0.88, 0.62 + b, hx + 0.24, hy - 0.12, 0.008, 0.008];
  return p;
}

export default (E, d) => {
  const S = clamp(Math.min(E.W * 0.27, E.H * 0.2), 62, 190);
  const fig = new Figure(riderParts(), riderPose(0), d * 0.9, 1224);
  const path = crossing(E, S, 1.5, 1.6, E.W > E.H ? 0.52 : 0.56, 0.09);
  const trail = makeTrail(900 * d, ['gold', 'cream', 'white', 'sky', 'gold'], 5);
  const air = makeAir(110 * d, ['white', 'sky', 'cream'], 6);
  return (t, a) => {
    drawAir(E, air, t, a, 0.05);
    drawTrail(E, trail, path, t, a, S, -0.9, 0.1);
    const [x, y] = path(t);
    fig.draw(E, riderPose(t), x, y, S, t, a);
  };
};
