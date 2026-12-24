// Makes table.js for dumbbell-press (flat) and incline-dumbbell-press. Usage: node tools/solve-dumbbell-presses.mjs [id]
// Sources: Barbell Logic (behind-the-head rep, incline side and front reps) and Renaissance Periodization (flat, three-quarter).
import fs from 'fs';
import { makeRig, solver, part, low, bisect, table, V, Q, M4, R } from './press-solver.mjs';
import { handGrip } from '../src/core/hand-grip.js';
import '../src/core/press-grip.js';
const SET = {
  'dumbbell-press': { name: 'FLAT', tilt: 0, chest: -101, hips: -79, top: 0.43, foot: 0.22, footX: 0.31, toes: 22,
    // upper arm at the bottom: degrees from the trunk (seen from above) and below level; dumbbell turned from the bench's length, bottom and top
    away: 45, below: 30, yaw: [45, 90], topX: 0.2 },
  'incline-dumbbell-press': { name: 'INCLINE', tilt: 30, chest: -99, hips: -83, top: 0.45, foot: 0.42, footX: 0.24, toes: 12, away: 45, below: 30, yaw: [75, 90], topX: 0.2 },
};
const K = 41, CURL = 0.55, REST = 0.0018;
for (const [id, C] of Object.entries(SET)) {
  if (process.argv[2] && process.argv[2] !== id) continue;
  const rig = makeRig(), S = solver(rig, 'db32press'), grip = handGrip('db32press'), root = [0, 0, 0];
  const ids = { but: part(rig, /^hips$/), back: part(rig, /^(chest|spine)$/), head: part(rig, /^head$/), foot: part(rig, /^(foot|toes)L$/), seat: part(rig, /^(hips|thigh)/) };
  const trunk = (sp, hd, tilt = 0) => ({ hips: { x: (C.hips + tilt) * R }, spine: { x: sp - C.hips * R }, chest: { x: C.chest * R - sp }, neck: { x: hd * .5 }, head: { x: hd * .5 } });
  const place = p => { rig.apply(p, CURL, grip); rig.root.position.set(...root); rig.root.updateMatrixWorld(true); };
  const flat = p => { rig.apply(p, CURL, grip); return rig.skinned(); }, pad = (P, l) => low(P, l.filter(i => Math.abs(P[i * 3]) < 0.15));
  const sp = bisect(x => { const P = flat(trunk(x, 0)); return pad(P, ids.but) - pad(P, ids.back); }, -100 * R, -40 * R), hd = bisect(h => { const P = flat(trunk(sp, h)); return pad(P, ids.head) - pad(P, ids.back); }, -0.9, 0.9);
  const lift = -Math.min(...['but', 'back', 'head'].map(k => pad(flat(trunk(sp, hd)), ids[k]))) + REST; // height above the pad's plane, lying flat
  const base = trunk(sp, hd, C.tilt), n = new V(0, Math.cos(C.tilt * R), Math.sin(C.tilt * R)), along = new V(0, -Math.sin(C.tilt * R), Math.cos(C.tilt * R)); // pad normal; direction down the pad toward the seat
  // the modelled pelvis turns about the hips bone, so work out where the root goes by matching the lying pose turned by the tilt
  const hipsH = S.H('hips'), centre = new V(0, hipsH.y + lift, hipsH.z).sub(new V()), d = centre.y;
  root.splice(0, 3, ...n.clone().multiplyScalar(d).add(new V(0, C.top, 0)).sub(hipsH).toArray());
  place(base);
  let bench = { seatTop: C.top };
  if (C.tilt) { // slide down the backrest until the seat carries the hips
    place(base); let P = rig.skinned(); const under = low(P, ids.but.filter(i => Math.abs(P[i * 3]) < 0.15)); bench.hinge = [0, C.top, 0];
    // the backrest's plane passes through `hinge`; the seat is the level plane the hips rest on
    bench.seatTop = under - REST; const drop = C.top - bench.seatTop; root[1] += drop; bench.seatTop = C.top; bench.hinge = [0, C.top + drop, 0]; }
  place(base);
  const hip = S.H('thighL').clone().applyMatrix4(S.skin('hips')), foot0 = low(flat({}), ids.foot); let up = 0;
  for (let k = 0; k < 5; k++) { place(base); for (const s of ['L', 'R']) { const m = s === 'L' ? 1 : -1; S.leg(s, base, new V(m * C.footX, S.H('footL').y - foot0 + up, hip.z + C.foot), new V(m * C.footX * 1.4, 0.9, hip.z + 1), new Q().setFromAxisAngle(new V(0, 1, 0), m * C.toes * R)); } place(base); up += 0.0005 - low(rig.skinned(), ids.foot); }
  if (C.tilt) for (let k = 0; k < 3; k++) { // bending the hips reshapes the seat of the body: settle it onto the seat again, feet kept on the floor
    place(base); const gap = low(rig.skinned(), ids.but.filter(i => Math.abs(rig.d.pos[i * 3]) < 0.13)) - REST * 0.5 - bench.seatTop; root[1] -= gap; bench.hinge[1] -= gap; place(base); let u = 0;
    for (let j = 0; j < 4; j++) { place(base); for (const s of ['L', 'R']) { const m = s === 'L' ? 1 : -1; S.leg(s, base, new V(m * C.footX, S.H('footL').y - foot0 + u, hip.z + C.foot), new V(m * C.footX * 1.4, 0.9, hip.z + 1), new Q().setFromAxisAngle(new V(0, 1, 0), m * C.toes * R)); } place(base); u += 0.0005 - low(rig.skinned(), ids.foot); } }
  place(base);
  const chest = S.chestOf(), la = S.H('forearmL').distanceTo(S.H('upperarmL')), lf = S.H('handL').distanceTo(S.H('forearmL')) + S.mark.L.c.dot(S.H('f31L').clone().sub(S.H('handL')).normalize()) - 0.016; // elbow to handle, the wrist bent back a little
  // wanted arm: directions of upper arm and forearm, blended from the bottom to the top of the rep (left side)
  const down = new V(0, -1, 0).applyQuaternion(chest.q); down.y = 0; down.normalize(); // toward the feet, level
  const uB = down.clone().multiplyScalar(Math.cos(C.away * R)).add(new V(Math.sin(C.away * R), 0, 0)).multiplyScalar(Math.cos(C.below * R)).add(new V(0, -Math.sin(C.below * R), 0)), fB = new V(0, 1, 0);
  const S0 = (dir => rig.shoulderAt('L', dir.clone().applyQuaternion(chest.q.clone().invert())).applyMatrix4(chest.m)), frames = [], prev = {}; let last = null;
  const sT = S0(new V(0, 1, 0)), uT = new V((C.topX + 0.045 - sT.x) / (la + lf) * 1.0 + 0.09, 1, 0.045).normalize(), fT = new V(-0.055, 1, -0.045).normalize();
  const turn = (a, b, t) => new V().copy(a).applyQuaternion(new Q().slerpQuaternions(new Q(), new Q().setFromUnitVectors(a, b), t)), ang = [];
  for (let k = 0; k < K; k++) { const t = k / (K - 1), pose = structuredClone(base), hands = {};
    for (const s of ['L', 'R']) { const m = s === 'L' ? 1 : -1, u = turn(uB, uT, t), f = turn(fB, fT, t), E = S0(u).addScaledVector(u, la), c = E.clone().addScaledVector(f, lf + 0.013 * t), y = (C.yaw[0] + (C.yaw[1] - C.yaw[0]) * t) * R, mir = v => new V(m * v.x, v.y, v.z);
      const a = S.solveArm(s, chest, { c: mir(c), ax: new V(m * Math.sin(y), 0, Math.cos(y)), E: mir(E) }, prev[s], { elbowW: 0.015, wrist: [-35, 10], wristW: 20 }); prev[s] = a.p; S.setArm(s, pose, S.arm(s, a.p, chest), chest, last); hands[s] = mir(c); }
    last = pose; place(pose); frames.unshift({ pose, root: root.slice() });
    if (k % 10 === 0) { const a = S.armAngles('L'); console.log(id, (1 - t).toFixed(2), 'hand', hands.L.toArray().map(x => x.toFixed(3)).join(','), 'elbow', a.elbow.toFixed(0), 'forearm', a.forearm.toFixed(0), 'wrist', a.wristFlex.toFixed(0), a.wristSide.toFixed(0), 'arm from trunk', S.fromTrunk('L').toFixed(0)); } }
  // where the bench ends: seat front edge a little beyond the hip joint
  bench.seatFront = hip.z + (C.tilt ? 0.2 : 0.06); bench.tilt = C.tilt;
  console.log(id, 'spine', (sp / R).toFixed(1), 'head', (hd / R).toFixed(1), 'bench', JSON.stringify(bench), 'legs', JSON.stringify(S.legAngles('L'), (k, v) => typeof v === 'number' ? Math.round(v) : v));
  fs.writeFileSync(`src/exercises/${id}/table.js`, table(C.name, 'tools/solve-dumbbell-presses.mjs', { bench, frames }));
}
