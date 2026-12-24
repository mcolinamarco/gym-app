// Solves the glute bridge on the floor and writes its table. Usage: node tools/squat-hinge/glute-bridge.mjs
// Given: how far the trunk tips, where the feet stand, where the hands lie. Worked out: the back rolls on the floor over a fixed spot
// between the shoulder blades, the head stays down, the knees follow from hips and feet, the arms stay on the floor.
// Lead: E3 Rehab "Bridge" 6.0-12.0 s (side view). Foot and hand spacing are judgement (no front view).
import fs from 'fs';
import * as THREE from 'three';
import { rig, round } from '../standing/solve.mjs';
import { solver, part, low, bisect, V, Q, M4, R } from '../press-solver.mjs';
import { openHand } from '../../src/core/hand-grip.js';
import { HAND } from '../../src/exercises/glute-bridge/hand.js';
import { leg, footQ } from './legs.mjs';
import { smooth } from './lifts.mjs';
const K = 41, CURL = .55, GAP = .0005, X = new V(1, 0, 0), S = solver(rig), HANDS = { L: openHand(rig, 'L', HAND), R: openHand(rig, 'R', HAND) };
const C = { stance: .25, out: 8, shinTop: -4, raise: 28.5, handX: .40, handOut: 8 };   // m, deg: ankle to ankle, toes out, shin past upright at the top, trunk tipped at the top, hands from the middle, fingers out
const ids = { back: part(rig, /^(chest|spine)$/).filter(i => Math.abs(rig.d.pos[i * 3]) < .17), butt: part(rig, /^(hips|thigh.)$/), head: part(rig, /^head$/), foot: part(rig, /^(foot|toes)L$/), hand: part(rig, /^(hand|f\d\d)L$/), fore: part(rig, /^forearmL$/), upper: part(rig, /^upperarmL$/) };
const root = [0, 0, 0], place = p => { rig.apply(p, CURL, HANDS); rig.root.position.set(...root); rig.root.updateMatrixWorld(true); }, skin = p => { place(p); return rig.skinned(); };
// lying: rib cage flat, the pelvis turned until buttocks and back both rest on the floor
const trunk = (pelvis, chest, h) => ({ hips: { x: pelvis }, spine: { x: (chest - pelvis) / 2 }, chest: { x: (chest - pelvis) / 2 }, neck: { x: h * .55 }, head: { x: h * .45 } });
const CH0 = -90 * R, PEL0 = bisect(x => { const P = skin(trunk(x, CH0, 0)); return low(P, ids.butt) - low(P, ids.back); }, -100 * R, -60 * R), TOP = -(90 + C.raise) * R;
console.log('pelvis lying', (PEL0 / R).toFixed(1));
const pelvisAt = smooth([[0, 0], [.3, .36], [.7, .76], [1, 1]]), chestAt = smooth([[0, 0], [.3, .24], [.7, .7], [1, 1]]);   // the pelvis starts a little ahead of the ribs ("tuck the pelvis"; amount is judgement)
const spot = (() => { let b = -1, d = 9; for (const i of ids.back) { const e = Math.hypot(rig.d.pos[i * 3], rig.d.pos[i * 3 + 1] - 1.43) - rig.d.pos[i * 3 + 2] * -1; if (Math.abs(rig.d.pos[i * 3]) < .09 && e + (rig.d.pos[i * 3 + 2] > 0 ? 9 : 0) < d) { d = e; b = i; } } return b; })();   // the skin that stays put, between the shoulder blades
function lie(p) { const a = PEL0 + (TOP - PEL0) * pelvisAt(p), c = CH0 + (TOP - CH0) * chestAt(p); root.splice(0, 3, 0, 0, 0);
  const h = bisect(h => { const P = skin(trunk(a, c, h)); return low(P, ids.head) - low(P, ids.back); }, -.5, 1.1, 24), pose = trunk(a, c, h), P = skin(pose); root[1] = GAP - Math.min(low(P, ids.back), low(P, ids.butt)); root[2] = -P[spot * 3 + 2]; place(pose); return pose; }
const pelvis = () => ({ at: rig.bones[0].getWorldPosition(new V()), q: new Q().setFromRotationMatrix(S.skin('hips')) });
let ankleY = rig.H[rig.bi.footL].y - Math.min(...ids.foot.map(i => rig.d.pos[i * 3 + 1])) + GAP, footZ = .4, W, E, qh;
const legs = (pose, prev) => { const b = pelvis(), L = {}; for (const s of ['L', 'R']) { L[s] = leg(s, b.at, b.q, { at: new V((s === 'L' ? 1 : -1) * C.stance / 2, ankleY, footZ), q: footQ(s, C.out, 0), out: C.out, up: 3 }, prev); Object.assign(pose, L[s].pose); } return L; };
{ const pose = lie(1); footZ = bisect(z => { footZ = z; return legs(pose).L.shin - C.shinTop; }, .3, 1, 30); }
// the hand: palm down, fingers toward the feet and a little out
const flat = s => { const m = s === 'L' ? 1 : -1, f = new V(m * Math.sin(C.handOut * R), 0, Math.cos(C.handOut * R)), pn = rig.palmNormal(s), f0 = rig.restDir('f31' + s), b = (u, v) => { const w = v.clone().normalize(), n = u.clone().addScaledVector(w, -u.dot(w)).normalize(); return new M4().makeBasis(n, w, new V().crossVectors(n, w)); }; return new Q().setFromRotationMatrix(b(new V(0, -1, 0), f).multiply(b(pn, f0).transpose())); };
const la = S.H('forearmL').distanceTo(S.H('upperarmL')), lf = S.H('handL').distanceTo(S.H('forearmL'));
function arms(pose, prev, last) { const chest = S.chestOf(), out = {}; for (const s of ['L', 'R']) { const m = s === 'L' ? 1 : -1, a = S.solveArm(s, chest, { W: new V(m * W.x, W.y, W.z), q: flat(s), E: new V(m * E.x, E.y, E.z) }, prev?.[s], { elbowW: .01, wrist: [-30, 30], twist: 9.5, wristW: 30, sideW: 20 }); out[s] = a.p; out.c = a.c; S.setArm(s, pose, S.arm(s, a.p, chest), chest, last); } place(pose); return out; }
{ const pose = lie(0); legs(pose); const sh = rig.shoulderAt('L', new V(.35, -1, 0).normalize()).applyMatrix4(S.chestOf().m); W = new V(C.handX, .04, sh.z + (la + lf) * .86); E = new V((sh.x + W.x) / 2 + .04, .05, sh.z + la * .86); let prev;
  for (let k = 0; k < 12; k++) { prev = arms(pose, prev); const P = rig.skinned(); W.y += GAP - low(P, ids.hand); E.y += GAP - Math.min(low(P, ids.fore), low(P, ids.upper)); } }
const frames = [], log = []; let last, prev;
for (let k = 0; k < K; k++) { const p = k / (K - 1), pose = lie(p), L = legs(pose, last); prev = arms(pose, prev, last); last = pose; frames.push({ pose, root: root.slice() });
  const P = rig.skinned(), g = S.armAngles('L'), mm = i => +(low(P, i) * 1000).toFixed(1); if (k % 5 === 0) log.push({ p, trunk: -pose.hips.x / R, chest: -(pose.hips.x + pose.spine.x + pose.chest.x) / R, neck: (pose.neck.x + pose.head.x) / R, thighUp: L.L.thigh - 90, shin: L.L.shin, knee: L.L.bend, hipCm: L.L.hip.y * 100, elbow: g.elbow, turn: g.forearm, wrist: g.wristFlex, side: g.wristSide, tw: g.wristTwist, cost: prev.c, head: mm(ids.head), back: mm(ids.back), butt: mm(ids.butt), hand: mm(ids.hand), fore: mm(ids.fore), upper: mm(ids.upper), foot: mm(ids.foot) }); }
console.table(log.map(r => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, +v.toFixed(1)]))));
fs.writeFileSync('src/exercises/glute-bridge/table.js', `// Made by tools/squat-hinge/glute-bridge.mjs: from lying (frames[0]) to hips fully up (last frame).\nexport const TABLE = ${JSON.stringify(round({ frames }))};\n`);
