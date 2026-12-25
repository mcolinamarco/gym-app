// Solves the forward barbell lunge and writes its table. Usage: node tools/standing/barbell-lunge.mjs
// Given against time (seconds): trunk lean, height of the hips, the path and tilt of both feet, and where the centre of mass of body and
// bar is (over the back foot while the front one is in the air). Worked out: where the pelvis has to be for that, the legs, the arms.
// The left foot stays put (its heel rises); the right one steps out and back. The second rep is the mirror image.
// Lead: E3 Rehab "Barbell Forward Lunge" 3.35-6.85 s (front three-quarter); true side view, angles only: Simon Paige 1.4-4.3 s.
// Step length is the shortest of the estimates, so that the body can stay balanced until the front foot lands. Foot spacing is judgement.
import fs from 'fs';
import * as THREE from 'three';
import { rig, place, useGrip, round, skinPoints, com, curve, X } from './solve.mjs';
import { armAngles } from '../../src/core/anatomy.js';
import { leg, footQ } from '../squat-hinge/legs.mjs';
import { armsTo, chestNow, AF } from '../squat-hinge/stand.mjs';
import { LIFTS } from './lifts.mjs';
const V = THREE.Vector3, Q = THREE.Quaternion, R = Math.PI / 180, H = n => rig.H[rig.bi[n]], SIDES = ['L', 'R'];
const T = 3.8, FPS = 30, STEP = .65, WIDTH = .2, OUT = 6, LOAD = .35, GX = .37, BACK = [0, 1.541, -0.0672];
const OFF1 = .55, ON1 = 1.12, OFF2 = 2.72, ON2 = 3.28;   // the right foot leaves, lands, leaves and lands again
const loop = (keys, w) => { const f = curve(keys), g = t => f(((t % T) + T) % T); return t => { let a = 0, n = 0; for (let i = -8; i <= 8; i++) { const x = i / 9, k = (1 - x * x) ** 2; a += k * g(t + x * w); n += k; } return a / n; }; };
const F = {
  lean: loop([[0, 1], [.5, 1], [.9, 1], [1.2, 3], [1.6, 8], [2, 10], [2.25, 10], [2.5, 8], [2.8, 3], [3.2, 1], [3.8, 1]], .15),
  hipY: loop([[0, 1.001], [.3, 1.001], [.6, .99], [.85, .945], [1.0, .895], [1.12, .83], [1.5, .68], [1.85, .568], [2.0, .555], [2.2, .555], [2.42, .625], [2.72, .81], [2.86, .88], [3.0, .945], [3.25, .99], [3.5, 1.001], [3.8, 1.001]], .13),
  comZ: loop([[0, .045], [.4, .045], [.65, .09], [.82, .145], [.98, .178], [1.12, .188], [1.5, .345], [1.85, .485], [2.0, .505], [2.2, .505], [2.42, .385], [2.70, .19], [2.86, .178], [3.02, .14], [3.2, .075], [3.5, .045], [3.8, .045]], .1),
  comX: loop([[0, 0], [.1, .01], [.45, .08], [.7, .098], [1.12, .104], [1.4, .055], [1.9, -.005], [2.2, -.005], [2.45, .055], [2.72, .104], [3.1, .098], [3.3, .078], [3.68, .01], [3.8, 0]], .1),
  backPitch: loop([[0, 0], [.78, 0], [.95, 14], [1.12, 32], [1.5, 54], [1.9, 63], [2.25, 63], [2.5, 50], [2.72, 32], [2.88, 14], [3.04, 0], [3.8, 0]], .06),
  z: loop([[0, 0], [OFF1, 0], [.65, .08 * STEP], [.78, .38 * STEP], [.93, .78 * STEP], [1.05, .975 * STEP], [ON1, STEP], [OFF2, STEP], [2.8, .945 * STEP], [2.93, .66 * STEP], [3.08, .26 * STEP], [3.2, .04 * STEP], [ON2, 0], [3.8, 0]], .03),
  y: loop([[0, 0], [OFF1, 0], [.65, .05], [.8, .075], [.95, .05], [ON1, 0], [OFF2, 0], [2.82, .035], [2.98, .06], [3.13, .04], [ON2, 0], [3.8, 0]], .03),
  pitch: loop([[0, 0], [.42, 0], [.56, 20], [.68, 24], [.82, 6], [.98, -12], [ON1, -14], [1.24, 0], [2.6, 0], [OFF2, -10], [2.85, -8], [3.0, 8], [3.15, 16], [ON2, 8], [3.38, 0], [3.8, 0]], .04),
};
useGrip('bar28');
const ank = H('footL'), ball = H('toesL').clone().sub(ank).setX(0), footV = s => [...Array(rig.d.nv).keys()].filter(i => new RegExp(`^(foot|toes)${s}$`).test(rig.names[rig.dom[i]])), FV = { L: footV('L'), R: footV('R') };
const SOLE = (() => { let y = 9; for (const i of FV.L) y = Math.min(y, rig.d.pos[i * 3 + 1]); return ank.y - y; })(), solePts = FV.L.map(i => new V().fromArray(rig.d.pos, i * 3).sub(ank)), HEEL = new V(0, -SOLE, -.045);
const turn = a => new Q().setFromAxisAngle(X, a * R), yaw = (v, s) => v.applyAxisAngle(new V(0, 1, 0), (s === 'L' ? 1 : -1) * OUT * R);
// the ankle for a foot whose flat place is z, height y above the floor: heel up rolls about the ball, toes up about the heel
const ankle = (s, z, y, a) => { const q = turn(a); let p; if (a >= 0) p = new V(0, SOLE, 0).add(ball).sub(ball.clone().applyQuaternion(q)); else { let lo = 9; for (const v of solePts) lo = Math.min(lo, v.clone().applyQuaternion(q).y); p = new V(0, -lo, HEEL.z - HEEL.clone().applyQuaternion(q).z); } return yaw(p, s).add(new V((s === 'L' ? 1 : -1) * WIDTH / 2, y + .0003, z)); };
const S = {};
function solve(t) {
  const l = F.lean(t) * R, pose0 = { hips: { x: l }, neck: { x: -l * .5 }, head: { x: -l * .3 } }, qh = turn(l / R), want = new V(F.comX(t), 0, F.comZ(t)), drop = H('hips').clone().sub(H('thighL')).setX(0).applyQuaternion(qh);
  const air = (t > OFF1 && t < ON1) || (t > OFF2 && t < ON2), aL = Math.max(0, F.backPitch(t)), aR = F.pitch(t), feet = { L: { at: ankle('L', 0, 0, aL), a: aL, toe: 0 }, R: { at: ankle('R', F.z(t), air ? Math.max(0, F.y(t)) : 0, aR), a: aR, toe: Math.min(0, aR) } };
  const at = (S.at ?? want).clone(); at.y = F.hipY(t) + drop.y; let arms = S.arms ?? {}, L, pose, P = S.P, bar;
  for (let it = 0; it < 7; it++) {
    pose = { ...pose0, ...arms }; L = {}; for (const s of SIDES) { const f = feet[s]; L[s] = leg(s, at, qh, { at: f.at, q: footQ(s, OUT, f.a), toes: footQ(s, OUT, f.toe), out: OUT }, S.pose); Object.assign(pose, L[s].pose); }
    place(pose, at); const chest = chestNow(); bar = new V(...BACK).applyMatrix4(chest.m).setX(at.x);
    const r = armsTo(Object.fromEntries(SIDES.map((s, i) => { const k = i ? -1 : 1; return [s, { c: new V(bar.x + k * GX, bar.y, bar.z), ax: X.clone().multiplyScalar(k) }]; })), chest, LIFTS.squat.arms, P, S.pose); P = r.P; arms = r.arms; Object.assign(pose, arms); place(pose, at);
    const m = com(skinPoints(), bar, LOAD), dx = want.x - m.x, dz = want.z - m.z; if (Math.hypot(dx, dz) < 1e-4) break; at.x += dx; at.z += dz; }
  Object.assign(S, { at, arms, pose, P }); const an = armAngles(rig, 'L', AF), Pn = skinPoints(), low = s => { let y = 9; for (const i of FV[s]) y = Math.min(y, Pn[i * 3 + 1]); return y * 1000; };
  return { pose, root: rig.root.position.toArray(), bar: bar.toArray(), log: { t, lean: l / R, hipY: F.hipY(t), frontKnee: L.R.bend, frontThigh: L.R.thigh, frontShin: L.R.shin, reachF: L.R.reach, rearKnee: L.L.bend, rearThigh: L.L.thigh, rearShin: L.L.shin, reachB: L.L.reach, kneeY: L.L.knee.y, soleB: low('L'), soleF: low('R'), elbow: an.elbow, miss: Math.max(P.L.miss, P.R.miss) * 1000 } };
}
let frames = [], log = []; solve(0); for (let k = 0; k < Math.round(T * FPS); k++) { const r = solve(k / FPS); frames.push({ pose: r.pose, root: r.root, bar: r.bar }); log.push(r.log); }
const neg = v => v ? -v : 0, mirror = p => Object.fromEntries(Object.entries(p).map(([n, k]) => [/^(hips|spine|chest|neck|head)$/.test(n) ? n : n.replace(/[LR]$/, s => s === 'L' ? 'R' : 'L'), { x: k.x || 0, z: neg(k.z), tw: neg(k.tw) }]));
frames = [...frames, ...frames.map(f => ({ pose: mirror(f.pose), root: [-f.root[0], f.root[1], f.root[2]], bar: [-f.bar[0], f.bar[1], f.bar[2]] }))];
for (let k = 1; k < frames.length; k++) for (const n in frames[k].pose) for (const e of ['x', 'z', 'tw']) { const a = frames[k - 1].pose[n]?.[e], b = frames[k].pose[n]; if (a !== undefined && b[e] !== undefined) while (Math.abs(b[e] - a) > Math.PI) b[e] += b[e] < a ? 2 * Math.PI : -2 * Math.PI; }
console.table(log.filter((_, k) => k % 4 === 0).map(r => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, +v.toFixed(/[Yt]$|reach/.test(k) ? 3 : /sole/.test(k) ? 1 : 0)]))));
console.log('worst reach', Math.max(...log.map(l => Math.max(l.reachF, l.reachB))).toFixed(4), '| grip miss', Math.max(...log.map(l => l.miss)).toFixed(2), 'mm');
fs.writeFileSync('src/exercises/barbell-lunge/table.js', `// Made by tools/standing/barbell-lunge.mjs: two reps (right foot forward, then left), evenly spaced in time.\nexport const TABLE = ${JSON.stringify(round({ seconds: 2 * T, rep: T, gripX: GX, load: LOAD, frames }))};\n`);
