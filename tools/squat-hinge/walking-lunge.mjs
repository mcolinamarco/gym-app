// Solves the walking lunge and writes its table. Usage: node tools/squat-hinge/walking-lunge.mjs
// One step is solved (left foot in front at the bottom, right foot travels to the next bottom); the next step is its mirror image,
// so the loop is two steps long. Given: trunk, height of the hips, path of the feet and of the centre of mass. Worked out: where the
// pelvis has to be for that centre of mass (body and dumbbells), the legs, the arms hanging with the dumbbells.
// Lead: RP "Dumbbell Walking Lunge" 0.4-8.8 s (close to side-on). No front view: step width is judgement.
import fs from 'fs';
import * as THREE from 'three';
import { rig, place, useGrip, round, skinPoints, com, curve } from '../standing/solve.mjs';
import { armAngles } from '../../src/core/anatomy.js';
import { leg, footQ } from './legs.mjs';
import { armsTo, chestNow, AF } from './stand.mjs';
const V = THREE.Vector3, Q = THREE.Quaternion, R = Math.PI / 180, H = n => rig.H[rig.bi[n]], N = 48, SIDES = ['L', 'R'];
export const STEP = 0.72, WIDTH = 0.2, OUT = 6, LOAD = 0.12, T = 2.6;   // metres ankle to ankle, between the feet, toes out; each dumbbell in body weights; seconds a step
// moments of the step, 0 = bottom: the back foot leaves the floor at OFF, the heel lands at LAND
const OFF = .345, LAND = .70, FLAT = .76;
// a smooth curve through [u, value] keys, with its corners averaged off; before 0 and after 1 the step goes on (add = change per step, flip = mirrored)
const path = (keys, w, { add = 0, flip = 1, ends = false } = {}) => { const c = curve(keys, ends), g = u => u < 0 ? flip * (c(u + 1) - add) : u > 1 ? flip * c(u - 1) + add : c(u); return u => { let a = 0, n = 0; for (let i = -10; i <= 10; i++) { const x = i / 11, k = (1 - x * x) ** 2; a += k * g(u + x * w); n += k; } return a / n; }; };
const lean = path([[0, 10], [.08, 10], [.3, 8], [.5, 0], [.7, 1], [.92, 10], [1, 10]], .06);
const hipY = path([[0, .535], [.08, .535], [.34, .855], [.50, .97], [.58, .94], [.70, .772], [.92, .535], [1, .535]], .07);
const comZ = path([[0, -.13], [.08, -.13], [.34, .03], [.5, .10], [.60, .152], [.70, .186], [.92, STEP - .13], [1, STEP - .13]], .05, { add: STEP });
const comX = path([[0, .042], [.08, .044], [.32, .080], [.66, .086], [.75, .065], [.85, -.010], [.92, -.038], [1, -.042]], .05, { flip: -1 });
const pitchBack = curve([[0, 0], [.565, 0], [.63, 14], [LAND, 38], [.92, 60], [1, 60]]);            // heel of the left foot rising, about the ball of the foot
const pitchOff = curve([[0, 60], [.08, 60], [OFF, 70]]);                                               // the right foot, until it leaves the floor
const swingPitch = curve([[OFF, 70], [.43, 58], [.53, 22], [.62, -8], [LAND, -13], [FLAT, 0], [1, 0]]), swingZ = curve([[OFF, 0], [.40, .05], [.47, .30], [.55, .62], [.63, .90], [LAND, 1]]), swingLift = curve([[OFF, 0], [.42, .075], [.49, .105], [.56, .07], [.63, .03], [LAND, 0]]);
useGrip('db32');
// the foot: height of the ankle over the sole for a tilt, heel up (toes stay flat) or toes up (rolls on the heel)
const footV = [...Array(rig.d.nv).keys()].filter(i => /^(foot|toes)L$/.test(rig.names[rig.dom[i]])), ank = H('footL'), ball = H('toesL').clone().sub(ank); ball.x = 0;
const yaw = (v, s) => v.applyAxisAngle(new V(0, 1, 0), (s === 'L' ? 1 : -1) * OUT * R);
const SOLE = (() => { let y = 9; for (const i of footV) y = Math.min(y, rig.d.pos[i * 3 + 1]); return ank.y - y; })(), solePts = footV.map(i => new V().fromArray(rig.d.pos, i * 3).sub(ank));
const heelRoll = a => { if (a >= 0) return SOLE; const q = new Q().setFromAxisAngle(new V(1, 0, 0), a * R); let y = 9; for (const p of solePts) y = Math.min(y, p.clone().applyQuaternion(q).y); return -y; };
function foot(s, u, prevZ) { // ankle place, tilt; s = 'L' stays put at z = 0 until it is the back foot, 'R' starts one step behind and ends one step ahead
  const x = (s === 'L' ? 1 : -1) * WIDTH / 2, ballPivot = (z, a) => { const q = new Q().setFromAxisAngle(new V(1, 0, 0), a * R), p = new V(0, SOLE + .0002, 0).add(ball).sub(ball.clone().applyQuaternion(q)); return yaw(p, s).add(new V(x, 0, z)); };
  if (s === 'L') { const a = pitchBack(u); return { at: ballPivot(0, Math.max(0, a)), a: Math.max(0, a), flat: true, planted: true }; }
  if (u <= OFF) { const a = pitchOff(u); return { at: ballPivot(-STEP, a), a, flat: true, planted: true }; }
  const a = swingPitch(u), from = ballPivot(-STEP, pitchOff(OFF)), heel = -.045, roll = p => { const q = new Q().setFromAxisAngle(new V(1, 0, 0), p * R), h = new V(0, -SOLE, heel); return h.clone().sub(h.clone().applyQuaternion(q)).z; };
  const to = new V(x, heelRoll(Math.min(0, a)) + (a < 0 ? .0008 : .0002), STEP + roll(Math.min(0, a)));
  if (u >= LAND) return { at: to, a, flat: false, planted: true };
  const land = new V(x, heelRoll(swingPitch(LAND)) + .0008, STEP + roll(swingPitch(LAND))), w = swingZ(u), at = from.clone().lerp(land, w); at.y += swingLift(u); return { at, a, flat: false, toesUp: Math.max(0, 1 - (u - OFF) / .1), planted: false };
}
function solve(u, S) {
  const l = lean(u) * R, pose0 = { hips: { x: l }, neck: { x: -l * .5 }, head: { x: -l * .3 } }, qh = new Q().setFromAxisAngle(new V(1, 0, 0), l), F = { L: foot('L', u), R: foot('R', u) }, want = new V(comX(u), 0, comZ(u)), drop = H('hips').clone().sub(H('thighL')).setX(0).applyQuaternion(qh);
  const at = (S.at ?? new V(0, 0, want.z)).clone(); at.y = hipY(u) + drop.y; let arms = S.arms ?? {}, L, pose, P = S.P;
  for (let it = 0; it < 5; it++) {
    pose = { ...pose0, ...arms }; L = {}; for (const s of SIDES) { const f = F[s], bend = f.flat ? 1 : f.toesUp ?? 0; L[s] = leg(s, at, qh, { at: f.at, q: footQ(s, OUT, f.a), toes: footQ(s, OUT, f.a * (1 - bend)), out: OUT }, S.pose); Object.assign(pose, L[s].pose); }
    place(pose, at); const chest = chestNow(), hang = s => { const k = s === 'L' ? 1 : -1, j = rig.shoulderAt(s, new V(k * .12, -1, 0).normalize()).applyMatrix4(chest.m); return { c: new V(j.x + k * .085, j.y - Math.sqrt(.655 ** 2 - .085 ** 2 - .03 ** 2), j.z - .03), ax: new V(0, 0, -1) }; };
    const T2 = { L: hang('L'), R: hang('R') }, a = armsTo(T2, chest, { wrist: 0, flexW: 6, sideAt: 0, sideK: 8, bend: [4, 30], axisTol: 2, elbow: [.14, -.97, -.16], elbowW: .06 }, P, S.pose); P = a.P; arms = a.arms; Object.assign(pose, arms); place(pose, at);
    const c = com(skinPoints()).add(T2.L.c.clone().add(T2.R.c).multiplyScalar(LOAD)).divideScalar(1 + 2 * LOAD), dx = want.x - c.x, dz = want.z - c.z; if (Math.hypot(dx, dz) < 1e-4) break; at.x += dx; at.z += dz; }
  const an = armAngles(rig, 'L', AF); Object.assign(S, { at, arms, pose, P });
  return { pose, root: rig.root.position.toArray(), log: { u, lean: lean(u), hipY: hipY(u), 'L knee': L.L.bend, 'L thigh': L.L.thigh, 'L shin': L.L.shin, 'L reach': L.L.reach, 'L heel': F.L.a, 'R knee': L.R.bend, 'R thigh': L.R.thigh, 'R shin': L.R.shin, 'R reach': L.R.reach, 'R kneeY': L.R.knee.y, hipZ: L.L.hip.z, comZ: want.z, elbow: an.elbow, miss: Math.max(P.L.miss, P.R.miss) * 1000 } };
}
const S = {}, half = [], log = []; solve(0, S); for (let k = 0; k < N; k++) { const r = solve(k / N, S); half.push({ pose: r.pose, root: r.root, walk: comZ(k / N) }); log.push(r.log); }
const neg = v => v ? -v : 0, mirror = p => Object.fromEntries(Object.entries(p).map(([n, c]) => [/^(hips|spine|chest|neck|head)$/.test(n) ? n : n.replace(/[LR]$/, s => s === 'L' ? 'R' : 'L'), { x: c.x || 0, z: neg(c.z), tw: neg(c.tw) }]));
const frames = [...half, ...half.map(f => ({ pose: mirror(f.pose), root: [-f.root[0], f.root[1], f.root[2] + STEP], walk: f.walk + STEP }))].map(f => ({ pose: f.pose, root: [f.root[0], f.root[1], f.root[2] - f.walk], walk: [f.walk] }));   // the view moves along with the body
// angles may differ by whole turns between the two halves: bring neighbours together
for (let k = 1; k < frames.length; k++) for (const n in frames[k].pose) for (const c of ['x', 'z', 'tw']) { const a = frames[k - 1].pose[n]?.[c], b = frames[k].pose[n]; if (a !== undefined && b[c] !== undefined) while (Math.abs(b[c] - a) > Math.PI) b[c] += b[c] < a ? 2 * Math.PI : -2 * Math.PI; }
console.table(log.filter((_, k) => k % 3 === 0).map(r => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, +v.toFixed(/[YZu]$|reach/.test(k) ? 2 : 0)]))));
console.log('worst grip miss', Math.max(...log.map(l => l.miss)).toFixed(2), 'mm');
fs.writeFileSync('src/exercises/walking-lunge/table.js', `// Made by tools/squat-hinge/walking-lunge.mjs: two steps (left foot in front, then right), evenly spaced in time.\nexport const TABLE = ${JSON.stringify(round({ step: STEP, load: LOAD, seconds: 2 * T, off: OFF, land: LAND, frames }))};\n`);
