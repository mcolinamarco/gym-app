// Solves the hip thrust and writes its rep table. Usage: node tools/squat-hinge/hip-thrust.mjs
// Given: how far the trunk leans back, the head, the bench and where the feet stand. Worked out: the back rolls on the edge of
// the bench without entering it, the knees follow from hips and feet, the bar lies in the crease of the hips, the arms reach it.
// Lead: RP "Barbell Hip Thrust" 0.2-9.4 s (front three-quarter). Side view, angles only: Girls Gone Strong 62-68 s.
import fs from 'fs';
import * as THREE from 'three';
import { rig, X, place, useGrip, round, skinM, skinPoints } from '../standing/solve.mjs';
import { armAngles } from '../../src/core/anatomy.js';
import { BENCH } from '../../src/core/props.js';
import { leg, footQ } from './legs.mjs';
import { smooth } from './lifts.mjs';
import { armsTo, chestNow, AF } from './stand.mjs';
const V = THREE.Vector3, Q = THREE.Quaternion, D = Math.PI / 180, H = n => rig.H[rig.bi[n]], K = 41;
const lean = smooth([[0, 41], [.3, 53], [.65, 70], [1, 84]]), flex = smooth([[0, 30], [.35, 27], [.7, 16], [1, 8]]);   // deg: trunk back from upright; head and neck bent forward
const STANCE = 0.32, OUT = 14, GRIPX = 0.33, LOAD = 0.6, BLADE = [0, 1.332, -0.075];   // BLADE: the spot on the back, at the bottom of the shoulder blades, that sits on the edge
const EDGE = 0, TOP = BENCH.top, HW = BENCH.w / 2, onBench = [...Array(rig.d.nv).keys()].filter(i => /^(spine|chest|neck|head|hips|upperarm)/.test(rig.names[rig.dom[i]])), near = [...Array(rig.d.nv).keys()].filter(i => /^(spine|hips|thigh)/.test(rig.names[rig.dom[i]]) && Math.abs(rig.d.pos[i * 3]) < 0.3);
const sides = (() => { const on = new Set(onBench), m = new Map(), T = rig.d.idx; for (let t = 0; t < T.length; t += 3) for (const [a, b] of [[T[t], T[t + 1]], [T[t + 1], T[t + 2]], [T[t + 2], T[t]]]) if (on.has(a) && on.has(b)) m.set(Math.min(a, b) * 1e5 + Math.max(a, b), [a, b]); return [...m.values()]; })();
useGrip('bar28');
const ankle0 = (() => { place({}, H('hips').clone()); const P = skinPoints(); let lo = 9; for (let i = 0; i < rig.d.nv; i++) if (/^(foot|toes)L$/.test(rig.names[rig.dom[i]])) lo = Math.min(lo, P[i * 3 + 1]); return rig.bones[rig.bi.footL].getWorldPosition(new V()).y - lo + 0.0002; })();
const blade = new V(...BLADE).sub(H('hips'));
let feetZ = null;
const Y0 = 1.332, ROLL = -.015;   // the edge meets the back at Y0, and moves this far along it as the hips rise (m)
function trunk(p, arms = {}) { blade.y = Y0 + ROLL * p - H('hips').y; // rolls the back on the edge; returns where the pelvis ends up
  const a = -lean(p) * D, f = flex(p) * D, pose = { hips: { x: a }, neck: { x: f * .55 }, head: { x: f * .45 }, ...arms }, q = new Q().setFromAxisAngle(X, a), at = new V(0, TOP, EDGE).sub(blade.clone().applyQuaternion(q)); at.x = 0;
  place(pose, at); const P = skinPoints(); let low = 9;   // lowest skin over the pad, with the skin's own edges cut where they pass the bench's edge
  for (const i of onBench) if (Math.abs(P[i * 3]) < HW && P[i * 3 + 2] <= EDGE) low = Math.min(low, P[i * 3 + 1]);
  for (const [i, j] of sides) { const a = P[i * 3 + 2] - EDGE, b = P[j * 3 + 2] - EDGE; if (a * b < 0 && Math.abs(P[i * 3]) < HW) low = Math.min(low, P[i * 3 + 1] + (P[j * 3 + 1] - P[i * 3 + 1]) * a / (a - b)); }
  at.y += TOP - low - 0.00095;
  return { pose, q, at };
}
function solve(p, prev, prevP) {
  let T = trunk(p), arms = {}, sol = { P: prevP }, L;
  if (feetZ === null) { const t = trunk(1), hip = H('thighL').clone().sub(H('hips')).applyQuaternion(t.q).add(t.at); let z = hip.z + 0.45; for (let i = 0; i < 20; i++) { const l = leg('L', t.at, t.q, { at: new V(STANCE / 2, ankle0, z), q: footQ('L', OUT, 0), out: OUT }); z += l.knee.z - z; } feetZ = z; T = trunk(p); }   // shins upright at the top
  for (const s of ['L', 'R']) { L = { ...L, [s]: leg(s, T.at, T.q, { at: new V((s === 'L' ? 1 : -1) * STANCE / 2, ankle0, feetZ), q: footQ(s, OUT, 0), out: OUT, up: .3 }, prev) }; Object.assign(T.pose, L[s].pose); }
  place(T.pose, T.at); const P = skinPoints();
  // the bar: out from the hip joint, halfway between square to the belly and square to the thigh, until it clears the skin
  const n1 = new V(0, 0, 1).applyQuaternion(T.q), th = L.L.knee.clone().sub(L.L.hip).setX(0).normalize(), n2 = new V(0, th.z, -th.y), d = n1.clone().add(n2).normalize(), o = L.L.hip.clone().setX(0), bar = new V();
  for (let r = 0.05; r < 0.3; r += 0.0005) { bar.copy(o).addScaledVector(d, r); let m = 9; for (const i of near) m = Math.min(m, Math.hypot(P[i * 3 + 1] - bar.y, P[i * 3 + 2] - bar.z)); if (m > 0.0158) break; }
  const chest = chestNow(), side = k => ({ c: new V(k * GRIPX, bar.y, bar.z), ax: X.clone().multiplyScalar(k) });
  sol = armsTo({ L: side(1), R: side(-1) }, chest, { wrist: -5, flexW: 12, bend: [6, 120], elbow: [.42, -.6, .55], elbowW: .15, sideAt: 0, axisTol: .5 }, sol.P, prev); Object.assign(T.pose, sol.arms); place(T.pose, T.at);
  const an = armAngles(rig, 'L', AF); return { pose: T.pose, root: rig.root.position.toArray(), bar, P: sol.P, log: { p, lean: lean(p), thighUp: L.L.thigh - 90, shin: -L.L.shin, knee: L.L.bend, hipY: L.L.hip.y, barY: bar.y, barZ: bar.z, elbow: an.elbow, fore: an.forearm, wrist: an.wristFlex, side: an.wristSide, miss: Math.max(sol.P.L.miss, sol.P.R.miss) * 1000 } };
}
const frames = [], log = []; let prev, prevP; for (let k = 0; k < K; k++) { const r = solve(k / (K - 1), prev, prevP); prev = r.pose; prevP = r.P; frames.push({ pose: r.pose, root: r.root, bar: r.bar.toArray() }); log.push(r.log); }
console.table(log.filter((_, k) => k % 8 === 0).map(r => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, +v.toFixed(/[YZ]$/.test(k) ? 3 : 1)]))));
console.log('feet', feetZ.toFixed(3), 'worst grip miss', Math.max(...log.map(l => l.miss)).toFixed(2), 'mm');
fs.writeFileSync('src/exercises/hip-thrust/table.js', `// Made by tools/squat-hinge/hip-thrust.mjs: from the bottom (frames[0]) to hips fully up (last frame).\nexport const TABLE = ${JSON.stringify(round({ gripX: GRIPX, load: LOAD, edge: EDGE, frames }))};\n`);
