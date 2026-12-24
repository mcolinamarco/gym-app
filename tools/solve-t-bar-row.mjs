// Makes the table.js of the T-bar row from the angles measured in the coach video (see exercise.js). Usage: node tools/solve-t-bar-row.mjs
// p: 0 = arms straight, 1 = handles at the belly. Heights are solved from the platform and raised by its height at the end.
import { writeFileSync } from 'fs';
import * as THREE from 'three';
import { build, curve, round, rig } from './standing/solve.mjs';
import { GRIPS } from '../src/core/grip-data.js';
import { shoulderLift } from '../src/core/shoulder-lift.js';
import { PLATFORM } from '../src/exercises/t-bar-row/machine.js';
const V = THREE.Vector3, R = Math.PI / 180, mix = (a, b, t) => a + (b - a) * t;
// the shoulder blades travel with the pose: spread at the bottom, pulled together at the top
shoulderLift(rig); rig.smooth.from(45, 80); let girdle = { x: 0, z: 0 }; const apply = rig.apply; rig.apply = (pose, ...a) => { pose.shoulders = girdle; return apply(pose, ...a); };
const J = n => rig.H[rig.bi[n + 'L']], UPPER = J('upperarm').distanceTo(J('forearm')), c = new V(...GRIPS.bar28.bar.c), along = J('f31').clone().sub(J('hand')).normalize(), x = c.dot(along), REACH = Math.hypot(J('forearm').distanceTo(J('hand')) + x, Math.sqrt(c.lengthSq() - x * x)) - 0.006;
// measured directions (body's left, down, forward) of the upper arm and forearm at the two ends
const UA = [new V(.2, .98, .03), new V(.7, .45, -.54)], FA = [new V(.02, .97, .2), new V(-.12, .9, .42)];
const LEAN = curve([[0, 74], [.35, 62], [.7, 51], [1, 46]]), KNEE = curve([[0, 53], [1, 50]]), BACK = curve([[0, -5], [1, 5]]);
const elbow = p => { const u = UA[0].clone().lerp(UA[1], p).normalize(); return [u.x, -u.y, u.z]; };
const cfg = { stance: 0.3, toeOut: 12, load: 0.4, gripX: 0.36, over: () => 0,
  pose: p => { girdle = { x: 0, z: BACK(p) * R }; return { lean: LEAN(p), bend: 8, knee: KNEE(p), neck: -18, head: -14 }; },
  arms: p => ({ bend: [4, 140], flexW: 10, elbow: elbow(p), elbowW: 0.12 }) };
// where the arms put the handle at the two ends; the lever's pivot is the point behind the heels that is equally far from both
const free = (p, { chest }) => { const i = Math.round(p), u = UA[i].clone().normalize(), d = new V(u.x, -u.y, u.z), S = rig.shoulderAt('L', d.clone().applyQuaternion(chest.q.clone().invert())).applyMatrix4(chest.m), E = S.addScaledVector(d, UPPER), f = new V(0, -FA[i].y, FA[i].z).normalize(); return new V(0, E.y, E.z).addScaledVector(f, Math.sqrt(REACH ** 2 - (cfg.gripX - E.x) ** 2)); };
const [A, B] = build({ ...cfg, frames: 2, bar: free }).frames.map(f => new V(...f.bar)), z0 = -0.85, y0 = (A.y + B.y) / 2 - (z0 - (A.z + B.z) / 2) * (B.z - A.z) / (B.y - A.y);
const a0 = Math.atan2(A.y - y0, A.z - z0), a1 = Math.atan2(B.y - y0, B.z - z0), L = Math.hypot(A.y - y0, A.z - z0), angle = p => mix(a0, a1, p);
console.log('handle from', A.toArray().map(v => v.toFixed(3)), 'to', B.toArray().map(v => v.toFixed(3)), '| pivot', y0.toFixed(3), z0, '| lever', L.toFixed(3), 'm,', (a0 / R).toFixed(1), 'to', (a1 / R).toFixed(1), 'deg');
const { frames, log } = build({ ...cfg, frames: 41, bar: p => new V(0, y0 + L * Math.sin(angle(p)), z0 + L * Math.cos(angle(p))) });
console.table([0, .25, .5, .75, 1].map(q => log[Math.round(q * 40)]).map(r => Object.fromEntries(['p', 'lean', 'knee', 'elbow', 'fore', 'wrist', 'side', 'miss', 'com'].map(k => [k, +r[k].toFixed(1)]))));
frames.forEach((f, k) => { f.root[1] += PLATFORM.h; f.bar[1] += PLATFORM.h; f.lever = [angle(k / 40)]; });
writeFileSync(new URL('../src/exercises/t-bar-row/table.js', import.meta.url), `// Made by tools/solve-t-bar-row.mjs: arms straight in frames[0], handles at the belly in the last frame.\nexport const ROW = ${JSON.stringify(round({ gripX: cfg.gripX, load: cfg.load, pivot: [0, y0 + PLATFORM.h, z0], lever: L, frames }))};\n`);
