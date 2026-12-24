// Solves the back extension on a 45-degree bench and writes its table. Usage: node tools/squat-hinge/back-extension.mjs
// Given: how far the trunk leans, the angles of the still legs, the crossed arms. Worked out: the pelvis turns about the hip joints
// (flat back, no bend in the spine), and the pad, ankle roller and foot plate are fitted to the skin.
// Lead: E3 Rehab "Back Extension on Roman Chair" 4.25-10.25 s. Our judgement: E3's back rounds at the bottom and leans past straight
// at the top; here the back stays flat and stops in line with the legs, as the written cue says.
import fs from 'fs';
import { rig, round } from '../standing/solve.mjs';
import { solver, part, V, Q, R } from '../press-solver.mjs';
import { openHand } from '../../src/core/hand-grip.js';
import { HAND, ARMS } from '../../src/exercises/back-extension/arms.js';
import { leg, footQ } from './legs.mjs';
rig.smooth.from(45, 80);
const K = 41, CURL = .55, S = solver(rig), HANDS = { L: openHand(rig, 'L', HAND), R: openHand(rig, 'R', HAND) }, X = new V(1, 0, 0);
const C = { top: 44, bottom: 116, thigh: 45, shin: 52, foot: 50, ankleX: .105, ankleY: .30, out: 5 };   // deg from upright, m
const L1 = S.H('shinL').distanceTo(S.H('thighL')), L2 = S.H('footL').distanceTo(S.H('shinL')), dir = a => new V(0, Math.cos(a * R), Math.sin(a * R));
const ankle = new V(0, C.ankleY, 0), hip = ankle.clone().addScaledVector(dir(C.shin), L2).addScaledVector(dir(C.thigh), L1);
function pose(p, prev) {
  const a = (C.top + (C.bottom - C.top) * p) * R, q = new Q().setFromAxisAngle(X, a), at = hip.clone().sub(S.H('thighL').clone().sub(S.H('hips')).setX(0).applyQuaternion(q)), out = { hips: { x: a }, ...ARMS }, L = {};
  for (const s of ['L', 'R']) { L[s] = leg(s, at, q, { at: new V((s === 'L' ? 1 : -1) * C.ankleX, ankle.y, ankle.z), q: footQ(s, C.out, C.foot), out: 0 }, prev); Object.assign(out, L[s].pose); }
  rig.apply(out, CURL, HANDS); rig.root.position.set(0, 0, 0); rig.root.updateMatrixWorld(true); const d = at.clone().sub(rig.bones[0].getWorldPosition(new V())); rig.root.position.copy(d); rig.root.updateMatrixWorld(true);
  return { pose: out, root: d.toArray(), L: L.L };
}
const frames = [], log = [], skins = []; let last; for (let k = 0; k < K; k++) { const p = k / (K - 1), f = pose(p, last); last = f.pose; frames.push({ pose: f.pose, root: f.root }); skins.push(rig.skinned()); if (k % 10 === 0) log.push({ p, lean: C.top + (C.bottom - C.top) * p, thigh: -f.L.thigh, shin: f.L.shin, knee: f.L.bend, hipY: f.L.hip.y, ...S.legAngles('L') }); }
console.table(log.map(r => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, +(+v).toFixed(2)]))));
const at = (P, i) => new V(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]), GAP = .0007;
// pad: on the front of the thighs, its top edge below the crease of the hips
const down = dir(C.thigh).negate(), front = new V(0, -Math.sin(C.thigh * R), Math.cos(C.thigh * R)), half = [.19, .035, .085], mid = .195;
const legsUp = part(rig, /^(hips|thigh.)$/), depth = skins.map(P => { let m = -9; for (const i of legsUp) { const o = at(P, i).sub(hip), u = o.dot(down); if (Math.abs(o.x) < half[0] && Math.abs(u - mid) < half[2] + .006) m = Math.max(m, o.dot(front)); } return m; });
console.log('pad depth over the rep, mm', depth.filter((_, k) => k % 8 === 0).map(d => (d * 1000).toFixed(1)).join(' ')); const face = Math.max(...depth) + GAP;
const pad = { name: 'thigh pad', c: hip.clone().addScaledVector(down, mid).addScaledVector(front, face + half[1]).toArray(), half, n: front.clone().negate().toArray() };
// roller behind the lower legs, just above the heels; foot plate square to the soles
const P = skins[0], back = new V(0, Math.sin(C.shin * R), -Math.cos(C.shin * R)), r = .05, legSkin = part(rig, /^(shin|foot|toes).$/), foot = part(rig, /^(foot|toes).$/), base = ankle.clone().addScaledVector(dir(C.shin), .15); let d = .02;
for (; d < .3; d += .0002) { const c = base.clone().addScaledVector(back, d); if (Math.min(...legSkin.map(i => { const v = at(P, i); return Math.hypot(v.y - c.y, v.z - c.z); })) > r + GAP) break; }
const roller = { p: base.addScaledVector(back, d).toArray(), r, half: .2 }, n = dir(C.foot), sole = Math.min(...foot.map(i => at(P, i).dot(n))) - GAP, toe = new V(0, -Math.sin(C.foot * R), Math.cos(C.foot * R)), mids = foot.map(i => at(P, i).dot(toe)), tm = (Math.min(...mids) + Math.max(...mids)) / 2;
const plate = { name: 'foot plate', c: n.clone().multiplyScalar(sole - .01).addScaledVector(toe, tm).toArray(), half: [.24, .01, .17], n: n.toArray() };
console.log('pad', pad.c.map(x => x.toFixed(3)).join(' '), 'roller', roller.p.map(x => x.toFixed(3)).join(' '), 'plate', plate.c.map(x => x.toFixed(3)).join(' '));
fs.writeFileSync('src/exercises/back-extension/table.js', `// Made by tools/squat-hinge/back-extension.mjs: from the top (frames[0]) to the bottom (last frame).\nexport const TABLE = ${JSON.stringify(round({ pad, roller, plate, frames }))};\n`);
