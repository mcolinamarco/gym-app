// Box jump: jump up, stand tall, step down one foot at a time. Usage: node tools/dynamic/box-jump.mjs
// Positions: CrossFit, side view (slow motion 9.2-12.7 s; step down 16.8-18.8 s in real time). Speed of the jump: Slayer Fitness, side view, 5.0-6.8 s.
import { settle, patch, part, save, report, mod } from './settle.mjs'; import { rig, FOOT, onBall } from './body.mjs'; import { loop, hipsOver, ramp } from './curves.mjs'; import { footPlan } from './feet.mjs';
import { blades } from '../../src/core/shoulder-blades.js';
const T = 4.2, N = 200, dt = T / N, BOX = { h: .51, w: .76, len: .61, front: .52 }, X = .11, OUT = 7, Z = .6;   // Z: how far the feet travel
const q = t => Math.round(t / dt) * dt, UP = q(1.0), LAND = q(1.38), R0 = q(2.45), R1 = q(3.07), L0 = q(3.32), L1 = q(3.77), TOE = 43;
const push = t => t < UP - .135 ? 0 : TOE * ((t - UP + .135) / .135) ** 2, touch = (at, a, d) => t => a * (1 - ramp(at - .03, at + d, t)) / (1 - ramp(at - .03, at + d, at)), leave = (at, a, d) => t => a * ramp(at - d, at + .03, t) / ramp(at - d, at + .03, at);
const jump = [[.18, .08, .27 + FOOT, 62], [.37, .1, .47 + FOOT, 60], [.57, .195, .65 + FOOT, 46], [.76, .35, .68 + FOOT, 30], [.92, .53, .57 + FOOT, 10]];
const plan = (s, off, on, down, up, via) => footPlan(s, T, OUT, [{ from: on - T, to: UP, x: X, z: 0, pitch: t => t > .5 ? push(t) : touch(on - T, down, .16)(t), via: jump }, { from: LAND, to: off, x: X, z: Z, y: BOX.h, pitch: t => t < 2 ? touch(LAND, 6, .06)(t) : leave(off, up, .2)(t), via }]);
const FEET = { L: plan('L', L0, L1, 18, 14, [[.3, .47, .72, 24], [.55, .24, .63, 36], [.8, .07, .3, 32]]), R: plan('R', R0, R1, 24, 26, [[.25, .43, .72, 42], [.55, .16, .52, 52], [.82, .02, .24, 38]]) };
const B = [FOOT + BOX.h, Z], F = [FOOT, 0], ball = a => { const p = onBall('L', X, 0, a, OUT); return [p[1], p[2]]; };
// [seconds, ankle of the leg that carries, thigh, lower leg, trunk], degrees from upright
const K = [[0, F, 4, 3, 0], [.2, F, 6, 4, 2], [.45, F, 22, 20, 20], [.72, F, 41, 35, 35], [.86, F, 27, 34, 26], [UP, ball(TOE), 2, 23, 14],
  [LAND, B, 62, 22, 38], [1.6, B, 65, 27, 41], [1.8, B, 45, 20, 29], [2.12, B, 6, 4, 1], [2.3, B, 5, 4, 1], [R0, B, 16, 9, 8], [q(2.8), B, 66, 22, 15], [R1, F, 4, 17, 9], [L0, F, 1, 7, 5], [L1, F, 4, 4, 1]];
const at = K.map(([t, a, th, sh, le]) => [t, hipsOver(a, th, sh, le, X)]), rise = [.1, .2, .3].map(t => [UP + t, at[5][1][1] + 2.6 * t - 4.905 * t * t]);
const hy = loop([...at.map(([t, p]) => [t, p[1]]), ...rise], T), hz = loop(at.map(([t, p]) => [t, p[2]]), T, .08), lean = loop([...K.map(k => [k[0], k[4]]), [1.08, 14], [1.16, 20], [1.26, 30]], T);
const hx = loop([[0, 0], [2.15, 0], [R0, .075], [2.8, .08], [R1, .03], [L0, -.075], [3.5, -.08], [L1, -.03], [4.05, 0]], T, .1);
const arm = loop([[0, 0], [.2, -8], [.47, -58], [.6, -40], [.72, 0], [.85, 45], [UP, 68], [1.07, 66], [1.14, 56], [1.22, 49], [1.29, 42], [LAND, 35], [1.6, 27], [1.85, 14], [2.15, 3], [2.8, 2], [3.1, 8], [3.5, 6], [3.8, 1]], T);
const bend = loop([[0, 12], [.3, 8], [.6, 14], [.8, 34], [UP, 46], [1.14, 38], [1.29, 24], [LAND, 14], [1.6, 10], [2.2, 12], [2.8, 18], [3.4, 16]], T), away = loop([[0, 11], [.47, 13], [.72, 16], [UP, 10], [LAND, 12], [1.6, 14], [2.2, 11], [2.7, 13], [3.4, 14], [3.75, 15], [3.95, 11]], T);
rig.smooth.from(45, 80); blades(rig); rig.blades = 0;
function frame(k, [dx, dy, dz, tip]) {
  const t = k * dt, l = lean(t) + tip, a = { fwd: arm(t), out: away(t), bend: bend(t), turn: 0 };
  return { hips: [hx(t) + dx, hy(t) + dy, hz(t) + dz], lean: l, neck: -l * .3, head: -l * .25, feet: { L: FEET.L(t), R: FEET.R(t) }, arms: { L: a, R: a } };
}
const G = { L: part(/^(foot|toes)L/), R: part(/^(foot|toes)R/) }, downs = k => ['L', 'R'].filter(s => FEET[s](k * dt).on !== undefined);
const r = settle({ n: N, dt, frame, sideways: true, rounds: +(process.argv[2] ?? 36), keep: .03, tip: 1, free: k => k * dt > 2.85 && k * dt < 3.2, contacts: (k, P) => patch(P, downs(k).map(s => G[s])) });
report(r, dt, 5, (o, k) => ({ y: +o.hips.y.toFixed(3), z: +o.hips.z.toFixed(3), x: +o.hips.x.toFixed(3), on: downs(k).join(''), over: Object.entries(o.over).filter(e => e[1] > 0).map(e => e[0] + (e[1] * 1000).toFixed(0)).join() }));
await save('box-jump', 'box-jump.mjs: evenly spaced in time, from standing in front of the box.', { seconds: T, box: BOX, up: UP, land: LAND, right: [R0, R1], left: [L0, L1] }, r.out.map(o => ({ pose: o.pose, root: o.root })));
