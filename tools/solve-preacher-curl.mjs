// Makes the table.js of the preacher curl from the angles measured in the coach videos (see exercise.js), and fits the bench to the
// body: the arm pad lies along the backs of the upper arms, its rear face against the chest. Usage: node tools/solve-preacher-curl.mjs
// p: 0 = arms straight, 1 = top. Trunk, legs and upper arms stay still; only the elbows bend.
import { writeFileSync } from 'fs';
import * as THREE from 'three';
import { solveRep, through, tableText, say } from './pose-solver.mjs';
import { arm, channels, chestNow, rig, solveArm, useGrip } from './standing/solve.mjs';
import { armAngles } from '../src/core/anatomy.js';
import { handGrip } from '../src/core/hand-grip.js';
import { GRIPS } from '../src/core/grip-data.js';
import { SLOPE, GRIP_X } from '../src/exercises/preacher-curl/bench.js';
const V = THREE.Vector3, Q = THREE.Quaternion, R = Math.PI / 180, K = 41, NAME = 'bar28', GRIP = handGrip(NAME);
// measured (side view): trunk 28 deg forward, thigh 14 deg below level, shin 32 deg back, upper arm 43 deg forward of hanging, elbow 8 to 130
const LEAN = 28, THIGH = 11, SHIN = 31, UPPER = 43, SEAT = 7, FORE = through([[0, UPPER + 12], [1, UPPER + 124]]);
const FOOT = 0.0755, KNEE_X = 0.2, hipY = FOOT + 0.4778 * Math.cos(SHIN * R) + 0.4544 * Math.sin(THIGH * R), ankleZ = 0.05 + 0.44 * Math.cos(THIGH * R) - 0.4778 * Math.sin(SHIN * R);
const foot = { at: [KNEE_X, FOOT, ankleZ], out: 14 }, hang = { up: 20, fwd: 60, to: [0, 0, 1], bend: 20, turn: 0 };
const body = solveRep({ K: 2, frame: () => ({ trunk: { hips: { x: 22 * R }, spine: { x: 3 * R }, chest: { x: (LEAN - 25) * R }, neck: { x: -13 * R }, head: { x: -11 * R } }, pelvis: [0, hipY + 0.014, 0], feet: { L: foot, R: { ...foot, at: [-KNEE_X, FOOT, ankleZ] } }, arms: { L: hang, R: hang } }) });
say('body', body); const still = body.frames[0];

useGrip(NAME); rig.smooth.from(45, 80);
const place = pose => { rig.apply(pose, 0.55, GRIP); rig.root.position.set(...still.root); rig.root.updateMatrixWorld(true); };
place(still.pose); const m = chestNow().m, chest = { q: new Q().setFromRotationMatrix(m), m };
const J = n => rig.H[rig.bi[n + 'L']], c = new V(...GRIPS[NAME].bar.c), along = J('f31').clone().sub(J('hand')).normalize(), x = c.dot(along), REACH = Math.hypot(J('forearm').distanceTo(J('hand')) + x, Math.sqrt(c.lengthSq() - x * x)) - 0.004;
const ua = new V(-0.04, -Math.cos(UPPER * R), Math.sin(UPPER * R)).normalize(), S = rig.shoulderAt('L', ua.clone().applyQuaternion(chest.q.clone().invert())).applyMatrix4(chest.m), E = S.clone().addScaledVector(ua, J('upperarm').distanceTo(J('forearm')));
const frames = [], log = []; let prev = {}, last = null;
for (let k = K - 1; k >= 0; k--) { // from the bent end, where the elbow can only bend one way
  const f = FORE(k / (K - 1)) * R, d = new V(0, -Math.cos(f), Math.sin(f)), n = new V(0, Math.sin(f), Math.cos(f)), bar = E.clone().addScaledVector(d, Math.sqrt(REACH ** 2 - (GRIP_X - E.x) ** 2)).setX(0), pose = structuredClone(still.pose);
  for (const s of ['L', 'R']) { const g = s === 'L' ? 1 : -1, T = { c: new V(g * GRIP_X, bar.y, bar.z), ax: new V(-g * Math.cos(SLOPE), 0, 0).addScaledVector(n, -Math.sin(SLOPE)) };
    prev[s] = solveArm(s, chest, T, prev[s], { bend: [3, 146], flex: [-25, 35], wrist: 0, flexW: 6, side: [-10, 26], fore: -65, foreW: 30, foreLim: [-82, 75], elbow: ua.toArray(), elbowW: 0.004, ...(prev[s] ? { turn: prev[s][2] / R, turnW: 3 } : {}) }).p; const a = arm(s, prev[s], chest);
    for (const [b, q, p] of [['upperarm', a.qu, chest.q], ['forearm', a.qf, a.qu], ['hand', a.qh, a.qf]]) pose[b + s] = channels(b + s, q, p, last?.[b + s]);
    if (s === 'L') log[k] = { p: k / (K - 1), miss: a.c.distanceTo(T.c) * 1000, elbowMoved: a.E.distanceTo(E) * 1000 }; }
  place(pose); Object.assign(log[k], Object.fromEntries(Object.entries(armAngles(rig, 'L')).map(([n, v]) => [n, +v.toFixed(1)]))); last = pose; frames[k] = { pose, root: still.root, bar: bar.toArray(), turn: [Math.PI / 2 - f] };
}
console.table([0, .25, .5, .75, 1].map(q => log[Math.round(q * (K - 1))]).map(r => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, +(+v).toFixed(1)]))));

// ---- the bench ---- (side view: y up, z forward)
const arms = [], trunk = [], seat = [];
frames.forEach((f, k) => { if (k % 2) return; place(f.pose); const P = rig.skinned(); for (let i = 0; i < rig.d.nv; i++) { const n = rig.names[rig.dom[i]], p = [P[i * 3 + 1], P[i * 3 + 2]], ax = Math.abs(P[i * 3]);
  if (/^(upperarm|forearm)/.test(n)) { const t = (p[0] - S.y) * ua.y + (p[1] - S.z) * ua.z; if (t > 0.1 && t < 0.35) arms.push([...p, t]); }
  if (k === 0 && ax < 0.3 && /^(hips|spine|chest)/.test(n)) trunk.push(p); if (k === 0 && ax < 0.15 && /^(hips|thigh)/.test(n) && p[1] < 0.12) seat.push(p); } });
// pad: the flattest plane that touches the backs of the arms both above and at the elbow
let best = null; for (let a = UPPER - 14; a <= UPPER + 14; a += 0.25) { const up = [Math.sin(a * R), Math.cos(a * R)], h = p => p[0] * up[0] + p[1] * up[1], near = arms.filter(p => p[2] < 0.2), far = arms.filter(p => p[2] >= 0.2), m1 = Math.min(...near.map(h)), m2 = Math.min(...far.map(h)); if (!best || Math.abs(m1 - m2) < best.gap) best = { gap: Math.abs(m1 - m2), a, h: Math.min(m1, m2) }; }
const face = 24, f = [-Math.sin(face * R), Math.cos(face * R)], chestAt = Math.max(...trunk.filter(p => p[0] * Math.sin(best.a * R) + p[1] * Math.cos(best.a * R) < best.h).map(p => p[0] * f[0] + p[1] * f[1]));
const bench = { padTilt: best.a, padAt: best.h + 0.0003, chestTilt: face, chestAt: chestAt + 0.0005, seatTilt: SEAT, seatAt: Math.min(...seat.map(p => p[0] * Math.cos(SEAT * R) + p[1] * Math.sin(SEAT * R))) + 0.0005, elbow: E.toArray(), shoulder: S.toArray() };
console.log(bench, 'pad touches arm and elbow within', (best.gap * 1000).toFixed(1), 'mm');
writeFileSync(new URL('../src/exercises/preacher-curl/table.js', import.meta.url), tableText('PREACHER', { ...bench, load: 0.25 }, frames, 'Made by tools/solve-preacher-curl.mjs from the measured angles; do not edit by hand.'));
