// 季節の絵：群れで飛ぶ鳥（白鳥・鶴）
import { sin, cos, clamp, crossing, makeTrail, makeAir, drawAir, drawTrail } from './season-kit.js';
import { Figure } from './season-figure.js';

// ---- 鳥（白鳥・鶴） ----
export function birdParts(kind) {
  const w = ['white', 'white', 'sky', 'cream'];
  const crane = kind === 'crane';
  const night = kind === 'dove' ? ['white', 'white', 'sky'] : ['blue', 'blue', 'sky', 'ink']; // 白い羽の影は青
  const tip = crane ? ['ink', 'ink', 'violet'] : w;
  return [
    { id: 'wF', wing: 1, dark: crane, colors: ['sky', 'blue', 'white'], base: kind === 'dove' ? ['sky', 'blue'] : ['blue', 'blue', 'ink'], alpha: kind === 'dove' ? 0.8 : 0.62 },
    ...(crane ? [{ id: 'l1', colors: ['ink', 'violet'] }] : []),
    { id: 'tail', quad: 1, colors: crane ? tip : w, base: night },
    { id: 'body', colors: w, base: night }, { id: 'n1', colors: w, base: night }, { id: 'n2', colors: crane ? ['ink', 'white'] : w, base: night },
    { id: 'head', colors: w, base: night }, { id: 'crown', colors: crane ? ['red', 'rose'] : w }, { id: 'beak', colors: crane ? ['cream', 'ink'] : ['orange', 'gold'] },
    { id: 'wN', wing: 1, dark: crane, colors: w, base: night },
  ].map((p) => (kind === 'dove' ? { ...p, lum: p.id === 'wF' ? 2 : 2.8 } : p)); // 鳩は白く
}

export function birdPose(t, ph, kind) {
  const crane = kind === 'crane';
  const f = sin(t * 2.3 + ph);
  const g = sin(t * 2.3 + ph - 0.9);
  const b = -f * 0.04;
  const p = {};
  p.body = [-0.36, b, 0.3, 0.04 + b, 0.1, crane ? 0.13 : 0.16];
  p.tail = [-0.3, 0.09 + b, -0.74, 0.045 + b, -0.72, -0.005 + b, -0.3, -0.09 + b];
  p.n1 = [0.36, 0.07 + b, 0.72, 0.13 + b, crane ? 0.075 : 0.09, 0.05];
  p.n2 = [0.72, 0.13 + b, 1.08, 0.15 + b, 0.048, 0.04];
  p.head = [1.12, 0.16 + b, 1.2, 0.15 + b, 0.06, 0.045];
  p.crown = [1.12, 0.205 + b, 1.16, 0.2 + b, 0.02, 0.02];
  p.beak = [1.25, 0.145 + b, crane ? 1.46 : 1.38, 0.12 + b, 0.026, 0.008];
  if (kind === 'dove') Object.assign(p, { body: [-0.3, b, 0.24, 0.05 + b, 0.12, 0.17], n1: [0.26, 0.07 + b, 0.4, 0.13 + b, 0.15, 0.11], n2: [0.4, 0.13 + b, 0.46, 0.16 + b, 0.1, 0.09], head: [0.49, 0.18 + b, 0.55, 0.18 + b, 0.095, 0.08], crown: [0.5, 0.24 + b, 0.52, 0.24 + b, 0.02, 0.02], beak: [0.63, 0.165 + b, 0.72, 0.15 + b, 0.026, 0.01] });
  if (crane) p.l1 = [-0.5, -0.02 + b, -1.15, -0.05 + b + g * 0.02, 0.02, 0.012];
  // 翼：付け根は広く、先へ向かって細く長い。打ち下ろしでは先が遅れてしなる
  const wing = (s, o, k) => {
    const a1 = 0.25 + f * 0.75;
    const a2 = a1 + g * 0.55 - 0.1;
    const [y1, x1] = [sin(a1) * 0.62 * k, 0.02 - cos(a1) * 0.12];
    const [y2, x2] = [y1 + sin(a2) * 0.8 * k, x1 - 0.3 - cos(a2) * 0.2];
    p[s] = [[0.27 + o, 0.08 + b], [x1 + 0.2 + o, y1 + 0.08 + b], [x2 + 0.1 + o, y2 + 0.04 + b], [-0.32 + o, 0.05 + b], [x1 - 0.4 + o, y1 + b], [x2 - 0.12 + o, y2 - 0.02 + b]];
  };
  const w = kind === 'dove' ? 0.78 : 1; // 鳩の翼は短い
  wing('wF', 0.14, 0.9 * w);
  wing('wN', 0, w);
  return p;
}
export function birds(E, d, kind, place, y0) {
  const S = clamp(Math.min(E.W * 0.23, E.H * 0.19), 56, 185);
  const figs = place.map(([, , k], i) => new Figure(birdParts(kind), birdPose(0, 0, kind), d * k * k, 60 + i));
  const path = crossing(E, S, 1.7, 4, y0, 0.08);
  const trail = makeTrail(260 * d, ['sky', 'white', 'cream'], 12);
  const air = makeAir(90 * d, ['white', 'sky', 'cream'], 13);
  return (t, a) => {
    drawAir(E, air, t, a, 0.035);
    drawTrail(E, trail, path, t, a * 0.7, S, -0.6, 0);
    const [x, y] = path(t);
    place.forEach(([dx, dy, k], i) => figs[i].draw(E, birdPose(t, i * 1.3, kind), x + dx * S, y - dy * S, S * k, t, a * (i ? 0.85 : 1)));
  };
}
