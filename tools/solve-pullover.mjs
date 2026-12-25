// Makes dumbbell-pullover/table.js. Usage: node tools/solve-pullover.mjs
// Measured from OPEX's side view (youtube.com/watch?v=CSkSflHdC3A, about +-5 degrees): the line from shoulder to wrist, the elbow
// bend and how far the dumbbell leans. Elbow width from Renaissance Periodization (jQjWlIwG4sI), by eye. The rest is judgement.
import fs from 'fs';
import { solver, table, V, Q, M4, R, D } from './press-solver.mjs';
import { through } from './pose-solver.mjs';
import { lie } from './lie-on-bench.mjs';
import { floorHand } from '../src/exercises/dumbbell-row/hand.js';
import { FLOOR_HAND } from '../src/exercises/dumbbell-row/hand-data.js';
import { PDB } from '../src/exercises/dumbbell-pullover/props.js';
const K = 41, CURL = 0.55, X = new V(1, 0, 0), mix = (a, b, t) => a + (b - a) * t;
const LINE = [0, 90], BEND = through([[0, 15], [0.5, 15], [1, 20]]);            // shoulder to wrist: degrees from upright toward the head; elbow bend
const LEAN = through([[0, 33], [0.22, 22], [0.69, 8], [1, -8]]);                 // top end of the dumbbell toward the feet
const OUT = [0.02, 0.05];                                                        // elbows outside the line from shoulder to wrist, metres
const { rig, root, base, bench } = lie({ tilt: 0, chest: -101, hips: -79, top: 0.43, foot: 0.33, footX: 0.2, toes: 10, blades: 0, smooth: [45, 80] }, 'db32press'), S = solver(rig);
// 1. the hand: flat, turned in by `yaw`, thumb open, as close to the middle as leaves room for the handle between thumb and forefinger
const nv = rig.d.nv, ids = [...Array(nv).keys()].filter(i => /^(hand|f\d\d)L$/.test(rig.names[rig.dom[i]])), down = new V(...FLOOR_HAND.down), fwd = new V(...FLOOR_HAND.forward).addScaledVector(down, -down.dot(new V(...FLOOR_HAND.forward))).normalize();
let best = null;
for (let thumb = -25; thumb <= 0; thumb += 5) { const hand = { ...FLOOR_HAND, thumb }; rig.apply({}, CURL, { L: floorHand(rig, 'L', hand) }); rig.root.updateMatrixWorld(true); const P = rig.skinned(), b = rig.bones[rig.bi.handL], c = b.getWorldPosition(new V()), qi = b.getWorldQuaternion(new Q()).invert(), pts = ids.map(i => new V().fromArray(P, i * 3).sub(c).applyQuaternion(qi)), depth = Math.max(...pts.map(p => p.dot(down)));
  for (let yaw = 0; yaw <= 40; yaw += 2) { // seen from above with the fingers forward (z), the thumb of the left hand toward -x
    const a = yaw * R, side = new V().crossVectors(down, fwd), sgn = Math.sign(pts.filter((_, k) => /^f1/.test(rig.names[rig.dom[ids[k]]])).reduce((s, p) => s + p.dot(side), 0)), q2 = pts.map(p => { const u = p.dot(fwd), w = -sgn * p.dot(side); return [w * Math.cos(a) - u * Math.sin(a), u * Math.cos(a) + w * Math.sin(a)]; });
    const xo = 0.004 - Math.min(...q2.map(p => p[0])); // nearest skin 4 mm from the middle
    for (let zo = -0.16; zo <= 0.0; zo += 0.002) { let g = 9; for (const p of q2) g = Math.min(g, Math.hypot(p[0] + xo, p[1] + zo)); if (g < PDB.hr + 0.0008) continue; const thumbZ = q2.filter((_, k) => /^f13/.test(rig.names[rig.dom[ids[k]]])).reduce((s, p) => Math.max(s, p[1] + zo), -9), idxZ = q2.filter((_, k) => /^f23/.test(rig.names[rig.dom[ids[k]]])).reduce((s, p) => Math.max(s, p[1] + zo), -9);
      if (thumbZ > -PDB.hr || idxZ < 0.02) continue; const cost = xo + Math.abs(yaw - 14) * 0.004 - zo * 0.2; // both thumbs on the near side of the handle
      if (!best || cost < best.cost) best = { cost, thumb, yaw, xo, zo, depth, hand, g, thumbZ, idxZ }; } } }
console.log('hand: thumb', best.thumb, 'turned in', best.yaw, 'wrist', best.xo.toFixed(3), 'beside and', (-best.zo).toFixed(3), 'behind the handle, gap to it', (best.g * 1000 - PDB.hr * 1000).toFixed(1), 'mm; thumb tip', best.thumbZ.toFixed(3), 'finger tip', best.idxZ.toFixed(3));
bench.seatFront = Math.min(...(rig.apply(base, CURL, {}), rig.root.position.set(...root), rig.root.updateMatrixWorld(true), [...rig.skinned()].filter((_, i) => i % 3 === 2 && /^head/.test(rig.names[rig.dom[(i - 2) / 3]])))) + 1.16; // the top of the head level with the end of the bench, as filmed
const T = { bench, hand: { bend: best.hand.bend, thumb: best.thumb, lift: best.hand.lift }, load: 0.22, frames: [] }, HANDS = { L: floorHand(rig, 'L', best.hand), R: floorHand(rig, 'R', best.hand) };
const basis = (x, y) => new M4().makeBasis(x, y, new V().crossVectors(x, y)), place = p => { rig.apply(p, CURL, HANDS); rig.root.position.set(...root); rig.root.updateMatrixWorld(true); };
place(base); const chest = S.chestOf(), la = S.H('forearmL').distanceTo(S.H('upperarmL')), lf = S.H('handL').distanceTo(S.H('forearmL'));
// 2. the arms: hands fixed to the dumbbell, dumbbell where the measured arm puts it
const solve = (k, prev) => { const p = k / (K - 1), lean = LEAN(p) * R, up = new V(0, Math.cos(lean), Math.sin(lean)), head = new V(0, Math.sin(lean), -Math.cos(lean)), g = mix(...LINE, p) * R, b = BEND(p) * R, L = Math.sqrt(la * la + lf * lf + 2 * la * lf * Math.cos(b)), line = new V(0, Math.cos(g), -Math.sin(g)), out = {}; let W;
  const sh = rig.shoulderAt('L', new V(-0.15, line.y, line.z).normalize().applyQuaternion(chest.q.clone().invert())).applyMatrix4(chest.m), dx = best.xo - sh.x;
  W = sh.clone().addScaledVector(line, Math.sqrt(L * L - dx * dx)).setX(best.xo);
  const db = W.clone().addScaledVector(up, best.depth + 0.0008 - PDB.handle / 2).addScaledVector(head, -best.zo).setX(0);
  for (const s of ['L', 'R']) { const m = s === 'L' ? 1 : -1, a = best.yaw * R, f = head.clone().multiplyScalar(Math.cos(a)).addScaledVector(X, -m * Math.sin(a)), mir = v => new V(m * v.x, v.y, v.z), q = new Q().setFromRotationMatrix(basis(up, f).multiply(basis(mir(down).normalize(), mir(fwd).normalize()).transpose()));
    const E = sh.clone().lerp(W, la / (la + lf)).add(new V(mix(...OUT, p), 0, 0)).addScaledVector(new V(0, Math.sin(g), Math.cos(g)), 0.03);
    out[s] = S.solveArm(s, chest, { W: mir(W), q, E: mir(E) }, prev?.[s].p, { elbowW: 0.03, wrist: [-65, 30], wristW: 60, sideW: 40, twist: 8, near: prev && S.arm(s, prev[s].p, chest, prev[s].near).qu, calm: 25 }); }
  return { out, db, lean }; };
let prev = null, last = null;
for (let k = 0; k < K; k++) { const r = solve(k, prev && { L: { ...prev.L, p: prev.L.p }, R: { ...prev.R, p: prev.R.p } }), pose = structuredClone(base);
  for (const s of ['L', 'R']) S.setArm(s, pose, S.arm(s, r.out[s].p, chest, r.out[s].near), chest, last);
  prev = Object.fromEntries(['L', 'R'].map(s => { const A = S.arm(s, r.out[s].p, chest, r.out[s].near); return [s, { p: [0, 0, 0, ...r.out[s].p.slice(3)], near: A.qu }]; })); last = pose; place(pose);
  T.frames.push({ pose, root: root.slice(), db: r.db.toArray(), tilt: [r.lean] });
  if (k % 8 === 0) { const a = S.armAngles('L'), j = n => rig.bones[rig.bi[n]].getWorldPosition(new V()), u = j('forearmL').sub(j('upperarmL')), f = j('handL').sub(j('forearmL')), an = v => (Math.atan2(-v.z, v.y) * D).toFixed(0); console.log((k / 40).toFixed(2), 'cost', r.out.L.c.toFixed(1), 'arm', an(u), 'forearm', an(f), 'elbow', a.elbow.toFixed(0), 'elbow x', j('forearmL').x.toFixed(2), 'turn', a.forearm.toFixed(0), 'wrist', a.wristFlex.toFixed(0), a.wristSide.toFixed(0), a.wristTwist.toFixed(0), '| hand y', j('handL').y.toFixed(2), '| from trunk', S.fromTrunk('L').toFixed(0)); } }
console.log('knee', S.legAngles('L').knee.toFixed(0)); fs.writeFileSync('src/exercises/dumbbell-pullover/table.js', table('T', 'tools/solve-pullover.mjs', T));
