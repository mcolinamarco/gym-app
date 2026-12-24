// Solves the step-up and the reverse lunge, dumbbells at the sides, and writes their tables.
// Usage: node tools/squat-hinge/steps.mjs <step-up | reverse-lunge>
// Given against time (seconds, read from the videos): trunk lean, height of the hips, path and tilt of the moving foot, and where the
// centre of mass of body and dumbbells is (over the standing foot while the other one is in the air). Worked out: where the pelvis has
// to be for that centre of mass, the legs, and the arms hanging with the dumbbells. Same method as walking-lunge.mjs.
// The left foot stays put with its ankle at z = 0; the right one moves.
// Leads: E3 Rehab "Step Ups" 3.0-6.2 s and "Dumbbell Reverse Lunge" 0.6-4.1 s (both true side views). Foot spacing is judgement.
import fs from 'fs';
import * as THREE from 'three';
import { rig, place, useGrip, round, skinPoints, com, curve } from '../standing/solve.mjs';
import { armAngles } from '../../src/core/anatomy.js';
import { leg, footQ } from './legs.mjs';
import { armsTo, chestNow, AF } from './stand.mjs';
const V = THREE.Vector3, Q = THREE.Quaternion, R = Math.PI / 180, X = new V(1, 0, 0), H = n => rig.H[rig.bi[n]], SIDES = ['L', 'R'];
// keys: [seconds, value]; ball: [seconds, z of the ball of the foot from the left one's, height above the floor]
export const STEPS = {
  'step-up': { T: 3.7, width: 0.2, out: 7, load: 0.12, box: { h: 0.25, back: -0.105, len: 0.42, w: 0.62 },
    lean: [[0, 3], [.3, 3], [.75, 9], [1.05, 13], [1.3, 12], [1.65, 6], [2.1, 5], [2.4, 8], [2.7, 8], [3.1, 4], [3.4, 3], [3.7, 3]],
    hipY: [[0, 1.251], [.35, 1.251], [.55, 1.235], [.85, 1.16], [1.2, 1.01], [1.5, .953], [1.7, .945], [2.05, .945], [2.3, .957], [2.55, 1.015], [2.85, 1.15], [3.15, 1.235], [3.35, 1.251], [3.7, 1.251]],
    comZ: [[0, .045], [.4, .045], [.8, .04], [1.2, .01], [1.45, -.03], [1.75, -.14], [2.05, -.14], [2.35, -.01], [2.6, .035], [3.0, .045], [3.7, .045]],
    comX: [[0, 0], [.12, .01], [.5, .078], [1.2, .085], [1.45, .078], [1.75, .03], [2.05, .03], [2.35, .078], [2.6, .085], [3.1, .078], [3.55, .01], [3.7, 0]],
    ballZ: [[0, 0], [.53, 0], [.68, -.10], [.9, -.32], [1.15, -.45], [1.4, -.47], [2.5, -.47], [2.62, -.45], [2.78, -.33], [2.95, -.12], [3.08, -.01], [3.14, 0], [3.7, 0]],
    ballY: [[0, .25], [.53, .25], [.66, .29], [.86, .285], [1.05, .16], [1.25, .05], [1.42, 0], [2.48, 0], [2.6, .06], [2.75, .24], [2.9, .32], [3.03, .28], [3.14, .25], [3.7, .25]],
    pitch: [[0, 0], [.42, 0], [.55, 14], [.8, 34], [1.1, 40], [1.42, 34], [1.68, 0], [2.08, 0], [2.3, 24], [2.5, 42], [2.7, 48], [2.9, 22], [3.08, 4], [3.16, 0], [3.7, 0]],
    air: [.53, 1.42, 2.48, 3.14] },
  'reverse-lunge': { T: 3.8, width: 0.2, out: 6, load: 0.12, hang: .095, elbow: .17, mirror: true,
    lean: [[0, 2], [.3, 2], [.6, 9], [.95, 18], [1.2, 18], [1.55, 15], [1.9, 11], [2.2, 11], [2.45, 14], [2.75, 12], [3.05, 4], [3.35, 1], [3.8, 2]],
    hipY: [[0, 1.001], [.3, 1.001], [.6, .985], [.95, .90], [1.22, .765], [1.5, .625], [1.75, .547], [1.95, .525], [2.2, .525], [2.4, .575], [2.62, .70], [2.85, .865], [3.1, .968], [3.38, 1.0], [3.8, 1.001]],
    comZ: [[0, .045], [.4, .045], [.85, .02], [1.2, -.03], [1.45, -.11], [1.75, -.19], [1.95, -.205], [2.2, -.205], [2.42, -.12], [2.6, -.03], [2.95, .035], [3.3, .045], [3.8, .045]],
    comX: [[0, 0], [.1, .01], [.45, .078], [1.2, .08], [1.45, .055], [1.9, .035], [2.2, .035], [2.42, .06], [2.6, .08], [3.15, .078], [3.6, .01], [3.8, 0]],
    ballZ: [[0, 0], [.5, 0], [.65, -.12], [.87, -.45], [1.08, -.79], [1.22, -.89], [2.6, -.89], [2.74, -.78], [2.94, -.38], [3.12, -.08], [3.24, 0], [3.8, 0]],
    ballY: [[0, 0], [.5, 0], [.65, .045], [.85, .06], [1.05, .045], [1.15, .02], [1.22, 0], [2.6, 0], [2.74, .045], [2.94, .05], [3.12, .02], [3.24, 0], [3.8, 0]],
    pitch: [[0, 0], [.36, 0], [.5, 18], [.65, 40], [.85, 58], [1.2, 63], [1.5, 65], [1.9, 70], [2.2, 70], [2.6, 66], [2.8, 55], [3.0, 24], [3.16, 4], [3.24, 0], [3.8, 0]],
    air: [.5, 1.22, 2.6, 3.24] },
};
const FPS = 30, ank = H('footL'), ball = H('toesL').clone().sub(ank).setX(0);
const footV = s => [...Array(rig.d.nv).keys()].filter(i => new RegExp(`^(foot|toes)${s}$`).test(rig.names[rig.dom[i]])), FV = { L: footV('L'), R: footV('R') };
const SOLE = (() => { let y = 9; for (const i of FV.L) y = Math.min(y, rig.d.pos[i * 3 + 1]); return ank.y - y; })();
export function solveSteps(c) {
  useGrip('db32'); const top = c.box?.h ?? 0, near = c.box ? top : 0;
  // smooth curves that repeat every T seconds, corners averaged over a short window
  const loop = (keys, w) => { const f = curve(keys), g = t => f(((t % c.T) + c.T) % c.T); return t => { let a = 0, n = 0; for (let i = -8; i <= 8; i++) { const x = i / 9, k = (1 - x * x) ** 2; a += k * g(t + x * w); n += k; } return a / n; }; };
  const F = { lean: loop(c.lean, .16), hipY: loop(c.hipY, .14), comZ: loop(c.comZ, .12), comX: loop(c.comX, .12), ballZ: loop(c.ballZ, .03), ballY: loop(c.ballY, .03), pitch: loop(c.pitch, .06) }, [off1, on1, off2, on2] = c.air;
  const yaw = (v, s) => v.applyAxisAngle(new V(0, 1, 0), (s === 'L' ? 1 : -1) * c.out * R);
  const foot = (s, z, y, a) => { const q = new Q().setFromAxisAngle(X, a * R), p = new V(0, SOLE + .0003, 0).add(ball).sub(ball.clone().applyQuaternion(q)); return yaw(p, s).add(new V((s === 'L' ? 1 : -1) * c.width / 2, y, z)); };
  const inAir = t => { const f = (a, b) => t > a && t < b ? Math.min(1, (t - a) / .15, (b - t) / .15) : 0; return Math.max(f(off1, on1), f(off2, on2)); };
  const S = {};
  const solve = t => {
    const l = F.lean(t) * R, pose0 = { hips: { x: l }, neck: { x: -l * .5 }, head: { x: -l * .3 } }, qh = new Q().setFromAxisAngle(X, l), want = new V(F.comX(t), 0, F.comZ(t)), drop = H('hips').clone().sub(H('thighL')).setX(0).applyQuaternion(qh);
    const a = Math.max(0, F.pitch(t)), air = inAir(t), feet = { L: { at: foot('L', 0, near, 0), a: 0, toe: 0 }, R: { at: foot('R', F.ballZ(t), Math.max(F.ballY(t), 0), a), a, toe: a * air * .75 } };
    const at = (S.at ?? want).clone(); at.y = F.hipY(t) + drop.y; let arms = S.arms ?? {}, L, pose, P = S.P;
    for (let it = 0; it < 7; it++) {
      pose = { ...pose0, ...arms }; L = {}; for (const s of SIDES) { const f = feet[s]; L[s] = leg(s, at, qh, { at: f.at, q: footQ(s, c.out, f.a), toes: footQ(s, c.out, f.toe), out: c.out }, S.pose); Object.assign(pose, L[s].pose); }
      place(pose, at); const chest = chestNow(), hang = s => { const k = s === 'L' ? 1 : -1, j = rig.shoulderAt(s, new V(k * .12, -1, 0).normalize()).applyMatrix4(chest.m); return { c: new V(j.x + k * (c.hang ?? .085), j.y - Math.sqrt(.655 ** 2 - (c.hang ?? .085) ** 2 - .03 ** 2), j.z - .03), ax: new V(0, 0, -1) }; };
      const G = { L: hang('L'), R: hang('R') }, r = armsTo(G, chest, { wrist: 0, flexW: 6, sideAt: 0, sideK: 8, bend: [4, 30], axisTol: 2, elbow: [c.elbow ?? .14, -.97, -.16], elbowW: .06 }, P, S.pose); P = r.P; arms = r.arms; Object.assign(pose, arms); place(pose, at);
      const m = com(skinPoints()).add(G.L.c.clone().add(G.R.c).multiplyScalar(c.load)).divideScalar(1 + 2 * c.load), dx = want.x - m.x, dz = want.z - m.z; if (Math.hypot(dx, dz) < 1e-4) break; at.x += dx; at.z += dz; }
    const an = armAngles(rig, 'L', AF); Object.assign(S, { at, arms, pose, P }); const Pn = skinPoints(); let lo = 9; for (const i of FV.R) lo = Math.min(lo, Pn[i * 3 + 1]);
    return { pose, root: rig.root.position.toArray(), log: { t, lean: l / R, hipY: F.hipY(t), 'L knee': L.L.bend, 'L thigh': L.L.thigh, 'L shin': L.L.shin, 'L reach': L.L.reach, 'R knee': L.R.bend, 'R thigh': L.R.thigh, 'R shin': L.R.shin, 'R reach': L.R.reach, 'R kneeY': L.R.knee.y, 'R lowY': lo, air, hipZ: L.L.hip.z, elbow: an.elbow, miss: Math.max(P.L.miss, P.R.miss) * 1000 } };
  };
  const N = Math.round(c.T * FPS), frames = [], log = []; solve(0);
  for (let k = 0; k < N; k++) { const r = solve(k / N * c.T); frames.push({ pose: r.pose, root: r.root }); log.push(r.log); }
  return { frames, log };
}
const id = process.argv[2], c = STEPS[id];
if (c) {
  let { frames, log } = solveSteps(c);
  if (c.mirror) { const neg = v => v ? -v : 0, swap = p => Object.fromEntries(Object.entries(p).map(([n, k]) => [/^(hips|spine|chest|neck|head)$/.test(n) ? n : n.replace(/[LR]$/, s => s === 'L' ? 'R' : 'L'), { x: k.x || 0, z: neg(k.z), tw: neg(k.tw) }])); frames = [...frames, ...frames.map(f => ({ pose: swap(f.pose), root: [-f.root[0], f.root[1], f.root[2]] }))]; }
  for (let k = 1; k < frames.length; k++) for (const n in frames[k].pose) for (const e of ['x', 'z', 'tw']) { const a = frames[k - 1].pose[n]?.[e], b = frames[k].pose[n]; if (a !== undefined && b[e] !== undefined) while (Math.abs(b[e] - a) > Math.PI) b[e] += b[e] < a ? 2 * Math.PI : -2 * Math.PI; }
  console.table(log.filter((_, k) => k % 5 === 0).map(r => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, +v.toFixed(/[YZt]$|reach/.test(k) ? 3 : 0)]))));
  // jerks: the sharpest changes of speed of any joint, in m/s2, and when
  const J = {}, jt = ['hips', 'chest', 'shinL', 'shinR', 'footL', 'footR', 'handL', 'handR'], path = frames.map(f => { rig.apply(f.pose, .55); rig.root.position.set(...f.root); rig.root.updateMatrixWorld(true); return Object.fromEntries(jt.map(n => [n, rig.bones[rig.bi[n]].getWorldPosition(new V())])); }), n = path.length;
  for (const j of jt) { let m = [0, 0]; for (let k = 0; k < n; k++) { const a = path[(k + n - 1) % n][j].clone().add(path[(k + 1) % n][j]).addScaledVector(path[k][j], -2).length() * FPS * FPS; if (a > m[0]) m = [a, k / FPS]; } J[j] = m[0].toFixed(0) + ' @' + m[1].toFixed(2); }
  console.log('speed changes', JSON.stringify(J), '| worst reach', Math.max(...log.map(l => Math.max(l['L reach'], l['R reach']))).toFixed(4), '| grip miss', Math.max(...log.map(l => l.miss)).toFixed(2), 'mm');
  fs.mkdirSync(`src/exercises/${id}`, { recursive: true });
  fs.writeFileSync(`src/exercises/${id}/table.js`, `// Made by tools/squat-hinge/steps.mjs: ${c.mirror ? 'two reps (right leg back, then its mirror image)' : 'one rep'}, evenly spaced in time.\nexport const TABLE = ${JSON.stringify(round({ seconds: c.T * (c.mirror ? 2 : 1), rep: c.T, load: c.load, air: c.air, ...(c.box ? { box: c.box } : {}), frames }))};\n`);
}
