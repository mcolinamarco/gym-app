// Farmer's walk with two kettlebells, two steps. Usage: node tools/dynamic/farmers-walk.mjs
// Lead: E3 Rehab, side view, every frame 4.6-6.4 s: 0.8 s a step, both feet down for almost half of it. Step width and bells: PureGym, front view.
import * as THREE from 'three';
import { settle, patch, part, save, report, mod } from './settle.mjs'; import { useGrip, FOOT, onBall, onHeel, rig, H } from './body.mjs'; import { ramp } from './curves.mjs';
import { handGrip } from '../../src/core/hand-grip.js'; import { CARRY_BELL as BELL } from '../../src/exercises/kettlebell-swing/bell.js';
const V = THREE.Vector3, STEP = 0.52, T = 0.8, N = 64, dt = 2 * T / N, WIDE = 0.075, OUT = 7, LOAD = 0.28, LEAN = -1;
// one foot's step, in steps since its heel landed: sole flat, heel starts to rise, toes leave the floor; the next landing is at 2
const FLAT = .14, RISE = .9, OFF = 1.46, LAND = .27, HEEL = -14, TOE = 46;
const pitch = u => u < FLAT ? HEEL * (1 - ramp(0, FLAT, u)) : u < RISE ? 0 : HEEL * ramp(OFF, 2, u) + TOE * ((u - RISE) / (OFF - RISE)) ** 2 * (1 - ramp(OFF - .02, 1.72, u));
const zOf = u => LAND - u * STEP, down = u => u < OFF;
function planted(s, u) { const x = (s === 'L' ? 1 : -1) * WIDE, a = pitch(u); return u < FLAT ? onHeel(s, x, zOf(u), a, OUT) : u < RISE ? [x, FOOT, zOf(u)] : onBall(s, x, zOf(u), a, OUT); }
function foot(s, u) {
  if (down(u)) return { at: planted(s, u), pitch: pitch(u), flat: u > FLAT ? 1 : 0, out: OUT, on: 0 };
  const a = planted(s, OFF - 1e-6), b = planted(s, 0), w = (u - OFF) / (2 - OFF), h = 2 - OFF, m = -STEP * h, w2 = w * w, w3 = w2 * w, va = [0, .22 * h, m], vb = [0, -.12 * h, m], at = a.map((v, i) => (2 * w3 - 3 * w2 + 1) * v + (w3 - 2 * w2 + w) * va[i] + (3 * w2 - 2 * w3) * b[i] + (w3 - w2) * vb[i]); at[1] += .035 * Math.sin(Math.PI * w) ** 2;
  return { at, pitch: pitch(u), flat: 1 - ramp(0, .35, w), out: OUT };
}
useGrip('db32'); const GRIP = handGrip('db32'), how = { wrist: 0, flexW: 6, sideAt: 0, sideK: 8, bend: [4, 30], axisTol: 2, elbow: [.14, -.985, -.1], elbowW: .06 };
const SX = H('upperarmL').x, HANG = SX + .09;
function frame(k, [dx, dy, dz, tip]) {
  const u = k * dt / T, hips = [.018 * Math.sin((u - .23) * Math.PI) + dx, FOOT + .908 + .011 * Math.cos((u - .73) * 2 * Math.PI) + dy, -.05 + dz], l = LEAN + tip, S = H('upperarmL').clone().sub(H('hips')).applyAxisAngle(new V(1, 0, 0), l * Math.PI / 180);
  const each = f => ({ L: f(1), R: f(-1) });
  return { hips, lean: l, neck: 1, grip: GRIP, feet: { L: foot('L', mod(u, 2)), R: foot('R', mod(u + 1, 2)) }, bells: each(m => new V(m * HANG + hips[0], S.y + hips[1] - .627, S.z + hips[2] - .02)), get arms() { return each(m => ({ bar: this.bells[m > 0 ? 'L' : 'R'], ax: new V(0, 0, -1), how })); } };
}
const G = { L: part(/^(foot|toes)L/), R: part(/^(foot|toes)R/) };
const r = settle({ n: N, dt, frame, sideways: true, rounds: +(process.argv[2] ?? 14), keep: .03, contacts: (k, P) => patch(P, [['L', 0], ['R', 1]].filter(([, a]) => down(mod(k * dt / T + a, 2))).map(([s]) => G[s])),
  loads: (k, o) => ['L', 'R'].map(s => ({ p: o.f.bells[s].clone().add(new V(0, -BELL.drop, 0)), f: [0, -LOAD, 0] })) });
report(r, dt, 4, o => ({ x: +o.hips.x.toFixed(3), y: +o.hips.y.toFixed(3), z: +o.hips.z.toFixed(3), heelL: Math.round(o.f.feet.L.pitch), grip: +(o.armL.miss * 1000).toFixed(1) }));
await save('farmers-walk', "farmers-walk.mjs: two steps, evenly spaced in time, from the landing of the left heel.", { seconds: 2 * T, load: LOAD, step: STEP, off: OFF }, r.out.map(o => ({ pose: o.pose, root: o.root })));
