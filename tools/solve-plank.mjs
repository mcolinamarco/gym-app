// Makes plank/table.js: forearms and toes planted, shoulders over the elbows, one near-straight line from head to heels.
// Angles measured from NASM's side view (youtube.com/watch?v=mwlp75MS6Rg). It is a hold: frames run from breathing out to
// breathing in, a movement of a few millimetres at the chest (judgement). Usage: node tools/solve-plank.mjs
import fs from 'fs';
import { makeRig, solver, part, low, bisect, table, V, Q, M4, R, D } from './press-solver.mjs';
import { openHand } from '../src/core/hand-grip.js';
import { blades } from '../src/core/shoulder-blades.js';
import { HAND } from '../src/exercises/plank/hand.js';
const K = 9, CURL = 0.55, CLEAR = 0.0005, lerp = (a, b, t) => a + (b - a) * t, X = new V(1, 0, 0);
const C = {
  trunk: 1, knee: 4, heelBack: 32, // degrees: trunk above level toward the head, knee bend, foot leaning back from upright
  elbowX: 0.215, palmDown: 25, footX: 0.12, nod: -10, // metres; palm turned down from facing the other hand; head: - looks ahead
  blades: [-3, -1.8], bend: [0.3, 0], // breathing: shoulder blades spread a little more with the breath out, the trunk rounds by under a degree
};
const rig = makeRig(); blades(rig); rig.smooth.from(15, 40);
const S = solver(rig), HANDS = { L: openHand(rig, 'L', HAND), R: openHand(rig, 'R', HAND) }, ids = { toes: part(rig, /^(foot|toes)/), hand: part(rig, /^(hand|f\d\d)L$/), arm: part(rig, /^(forearm|upperarm)L$/) };
const root = [0, 0, 0], place = p => { rig.apply(p, CURL, HANDS); rig.root.position.set(...root); rig.root.updateMatrixWorld(true); };
const ball = new V(C.footX, 0.03, 0), fv = S.H('footL').clone().sub(S.H('toesL')), r = Math.hypot(fv.y, fv.z), rest = Math.atan2(-fv.z, fv.y);
const l1 = S.H('shinL').distanceTo(S.H('thighL')), l2 = S.H('footL').distanceTo(S.H('shinL')), la = S.H('forearmL').distanceTo(S.H('upperarmL')), lf = S.H('handL').distanceTo(S.H('forearmL')), hipMid = new V(0, S.H('thighL').y, S.H('thighL').z), shMid = new V(0, S.H('upperarmL').y, S.H('upperarmL').z);
const line0 = Math.atan2(shMid.z - hipMid.z, shMid.y - hipMid.y); // the modelled hip-to-shoulder line
// legs at `slope` above level; the trunk is turned until its hip-to-shoulder line has the measured slope
function body(b, slope, prev) {
  rig.blades = lerp(...C.blades, b); const back = C.heelBack * R, qF = new Q().setFromAxisAngle(X, rest - back), kb = C.knee * R, L = Math.sqrt(l1 * l1 + l2 * l2 + 2 * l1 * l2 * Math.cos(kb)), curl = lerp(...C.bend, b) * R;
  const ank = s => new V((s === 'L' ? 1 : -1) * C.footX, ball.y + r * Math.cos(back), ball.z - r * Math.sin(back)), a = ank('L'), run = Math.sqrt(L * L - (C.footX - S.H('thighL').x) ** 2);
  const hip = new V(0, a.y + run * Math.sin(slope * R), a.z + run * Math.cos(slope * R)), x = (90 - C.trunk) * R - line0;
  const pose = { hips: { x: x - curl }, spine: { x: curl }, chest: { x: curl }, neck: { x: C.nod * .5 * R }, head: { x: C.nod * .5 * R - curl } };
  root.splice(0, 3, 0, 0, 0); place(pose); const at = hipMid.clone().applyMatrix4(S.skin('hips')); root.splice(0, 3, 0, hip.y - at.y, hip.z - at.z); place(pose);
  for (const s of ['L', 'R']) { S.leg(s, pose, ank(s), new V((s === 'L' ? 1 : -1) * C.footX, -5, a.z + 0.4), qF, prev); pose['toes' + s] = S.channels('toes' + s, new Q(), qF, prev?.['toes' + s]); }
  place(pose); return pose;
}
const shoulder = chest => rig.shoulderAt('L', new V(0, -1, 0).applyQuaternion(chest.q.clone().invert())).applyMatrix4(chest.m);
// the hand: fingers forward along the forearm, thumb up, palm facing the other hand and a little down
const handQ = (s, dir) => { const m = s === 'L' ? 1 : -1, pn = rig.palmNormal(s), f = rig.restDir('f31' + s), F = new V(m * dir.x, dir.y, dir.z).normalize(), p = new V(-m * Math.cos(C.palmDown * R), -Math.sin(C.palmDown * R), 0), b = (u, v) => { const w = v.clone().normalize(), n = u.clone().addScaledVector(w, -u.dot(w)).normalize(); return new M4().makeBasis(n, w, new V().crossVectors(n, w)); };
  return new Q().setFromRotationMatrix(b(p, F).multiply(b(pn, f).transpose())); };
let E = new V(C.elbowX, 0.04, 0), W = new V(C.elbowX, 0.04, lf);
function arms(pose, prev, last) { const chest = S.chestOf(), out = {}; for (const s of ['L', 'R']) { const m = s === 'L' ? 1 : -1, a = S.solveArm(s, chest, { W: new V(m * W.x, W.y, W.z), q: handQ(s, W.clone().sub(E)), E: new V(m * E.x, E.y, E.z) }, prev?.[s], { elbowW: 0.002, wrist: [-30, 30], wristW: 60, sideW: 40, twist: 9.5 }); out[s] = a.p; out.c = a.c; S.setArm(s, pose, S.arm(s, a.p, chest), chest, last); } place(pose); return out; }
const settle = (b, sl) => { for (let k = 0; k < 4; k++) { body(b, sl); ball.y += CLEAR - low(rig.skinned(), ids.toes); } };
// slope of the legs that puts the shoulder one upper arm above the elbow
let slope = 9; const fit = b => { for (let k = 0; k < 3; k++) { settle(b, slope); slope = bisect(s => { body(b, s); const Sh = shoulder(S.chestOf()); return Sh.y - E.y - Math.sqrt(la * la - (Sh.x - E.x) ** 2) + 0.0002; }, -5, 25); } };
for (let k = 0; k < 14; k++) { fit(0); const pose = body(0, slope), Sh = shoulder(S.chestOf()); E.z = Sh.z; W.z = E.z + Math.sqrt(lf * lf - (W.y - E.y) ** 2); arms(pose); const P = rig.skinned(); E.y += CLEAR - low(P, ids.arm); W.y += CLEAR - low(P, ids.hand); }
const frames = []; let prev, last;
for (let k = 0; k < K; k++) { const b = k / (K - 1); fit(b); const pose = body(b, slope, last); // toes and elbows stay put; the body slides a hair along the floor line instead of the feet
  prev = arms(pose, prev, last); last = pose; frames.push({ pose, root: root.slice(), blades: [rig.blades] });
  const P = rig.skinned(), g = S.armAngles('L'), l = S.legAngles('L'), j = n => rig.bones[rig.bi[n]].getWorldPosition(new V()), sl = (a, c) => (Math.atan2(c.y - a.y, c.z - a.z) * D).toFixed(1), Sh = j('upperarmL'), El = j('forearmL'), hp = j('thighL');
  if (k % 4 === 0) console.log('b', b.toFixed(2), 'cost', prev.c.toFixed(2), 'shin', sl(j('footL'), j('shinL')), 'thigh', sl(j('shinL'), hp), 'trunk', sl(hp, Sh), 'upper arm', sl(Sh, El), 'forearm', sl(El, j('handL')), 'elbow', g.elbow.toFixed(0), 'turn', g.forearm.toFixed(0), 'wrist', g.wristFlex.toFixed(0), g.wristSide.toFixed(0), g.wristTwist.toFixed(0), 'ankle', l.ankle.toFixed(0), 'arm low', (low(P, ids.arm) * 1000).toFixed(1), 'hand', (low(P, ids.hand) * 1000).toFixed(1), 'toes', (low(P, ids.toes) * 1000).toFixed(1), 'chest mm', (j('chest').y * 1000).toFixed(1), 'head->', sl(Sh, j('head'))); }
fs.writeFileSync('src/exercises/plank/table.js', table('PLANK', 'tools/solve-plank.mjs', { frames }).replace('One rep from the top (frames[0]) to the bottom (last frame)', 'One breath from out (frames[0]) to in (last frame)'));
