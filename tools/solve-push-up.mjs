// Makes push-up/table.js: hands and toes planted, a near-straight body turning about the balls of the feet, arms solved as real
// joints. Angles measured from E3 Rehab (side-on rep and the view from above). Usage: node tools/solve-push-up.mjs
import fs from 'fs';
import { makeRig, solver, part, low, bisect, table, V, Q, M4, R, D } from './press-solver.mjs';
import { floorHand } from '../src/exercises/push-up/hand.js';
import { blades } from '../src/core/shoulder-blades.js';
import { FLOOR_HAND } from '../src/exercises/push-up/hand-data.js';
const K = 41, CURL = 0.55, CLEAR = 0.0005, lerp = (a, b, t) => a + (b - a) * t, X = new V(1, 0, 0);
const C = {
  hipBend: [12, 1], // legs steeper than the trunk, top and bottom, degrees (video: about 20 and 1, +-10)
  knee: [4, 5], heelBack: [20, 3], // foot leaning back from upright (the ankle moves forward about 4.5 cm)
  elbowTop: 13, chestGap: 0.04, // elbow bend at the top; chest to floor at the bottom, metres
  ahead: 0.08, // shoulder ahead of the wrist at the top, metres
  // shoulder blades, degrees pulled back: they come together about 15 deg from top to bottom (Suprak 2013); the bottom puts the
  // shoulder joint about 16 cm above the chest's lowest skin, as in the side-on frame
  blades: [-3, 12],
  handX: 0.34, handOut: 4, footX: 0.13, nod: [-8, -22], pole: [[0.3,0.2,-1], [0.85,0.25,-0.6]],
};
const rig = makeRig(), S = solver(rig), HANDS = { L: floorHand(rig, 'L', FLOOR_HAND), R: floorHand(rig, 'R', FLOOR_HAND) }, foot = {}, ids = { toes: part(rig, /^(foot|toes)/), chest: part(rig, /^(chest|spine|hips)$/), face: part(rig, /^head$/), handL: part(rig, /^(hand|f\d\d)L$/) };
const root = [0, 0, 0], place = p => { rig.apply(p, CURL, HANDS); rig.root.position.set(...root); rig.root.updateMatrixWorld(true); };
const ball = new V(C.footX, 0.03, 0), fv = S.H('footL').clone().sub(S.H('toesL')), r = Math.hypot(fv.y, fv.z), rest = Math.atan2(-fv.z, fv.y); // rest: how far the ankle is behind the ball, as modelled
const l1 = S.H('shinL').distanceTo(S.H('thighL')), l2 = S.H('footL').distanceTo(S.H('shinL')), hipMid = new V(0, S.H('thighL').y, S.H('thighL').z);
// legs: slope of the hip-to-ankle line (deg above level); everything else follows the depth d (0 top, 1 bottom)
function body(d, slope, prev) {
  rig.blades = lerp(...C.blades, d); const back = lerp(...C.heelBack, d) * R, qF = new Q().setFromAxisAngle(X, rest - back), kb = lerp(...C.knee, d) * R, L = Math.sqrt(l1 * l1 + l2 * l2 + 2 * l1 * l2 * Math.cos(kb));
  const ank = s => new V((s === 'L' ? 1 : -1) * C.footX, ball.y + r * Math.cos(back), ball.z - r * Math.sin(back)), a = ank('L'), hipX = S.H('thighL').x, run = Math.sqrt(L * L - (C.footX - hipX) ** 2);
  const hip = new V(0, a.y + run * Math.sin(slope * R), a.z + run * Math.cos(slope * R)), x = (90 - slope + lerp(...C.hipBend, d)) * R;
  const pose = { hips: { x }, spine: { x: 0 }, chest: { x: 0 }, neck: { x: lerp(...C.nod, d) * .5 * R }, head: { x: lerp(...C.nod, d) * .5 * R } };
  root.splice(0, 3, 0, 0, 0); place(pose); const at = hipMid.clone().applyMatrix4(S.skin('hips')); root.splice(0, 3, 0, hip.y - at.y, hip.z - at.z); place(pose);
  for (const s of ['L', 'R']) { S.leg(s, pose, ank(s), new V((s === 'L' ? 1 : -1) * C.footX, -5, a.z + 0.4), qF, prev); pose['toes' + s] = S.channels('toes' + s, new Q(), qF, prev?.['toes' + s]); }
  place(pose); return pose;
}
// ball of the foot on the floor: lift until the lowest point just touches
const tune = (d, s) => { for (let k = 0; k < 4; k++) { body(d, s); ball.y += CLEAR - low(rig.skinned(), ids.toes); } return ball.y; };
const la = S.H('forearmL').distanceTo(S.H('upperarmL')), lf = S.H('handL').distanceTo(S.H('forearmL'));
// the flat hand: palm down, fingers forward
const handQ = s => { const m = s === 'L' ? 1 : -1, p = new V(m * FLOOR_HAND.down[0], ...FLOOR_HAND.down.slice(1)).normalize(), f = new V(m * FLOOR_HAND.forward[0], ...FLOOR_HAND.forward.slice(1)); f.addScaledVector(p, -f.dot(p)).normalize();
  const F = new V(m * Math.sin(C.handOut * R), 0, Math.cos(C.handOut * R)), b = (u, v) => new M4().makeBasis(u, v, new V().crossVectors(u, v)); return new Q().setFromRotationMatrix(b(new V(0, -1, 0), F).multiply(b(p, f).transpose())); };
const qh = { L: handQ('L'), R: handQ('R') }, wrist = new V(C.handX, 0.05, 0);
const shoulder = (chest, dir) => rig.shoulderAt('L', dir.clone().applyQuaternion(chest.q.clone().invert())).applyMatrix4(chest.m);
const elbow = (Sh, W, dep) => { const d = W.clone().sub(Sh), L = Math.min(d.length(), (la + lf) * 0.9999), u = d.normalize(), c = (la * la - lf * lf + L * L) / (2 * L), h = Math.sqrt(Math.max(0, la * la - c * c)), p = new V(...C.pole[0]).lerp(new V(...C.pole[1]), Math.min(1, dep * 1.5)); p.addScaledVector(u, -p.dot(u)).normalize(); return Sh.clone().addScaledVector(u, c).addScaledVector(p, h); };
function arms(pose, dep, prev, last, path) {
  const chest = S.chestOf(), out = {};
  for (const s of ['L', 'R']) { const m = s === 'L' ? 1 : -1; let Sh = shoulder(chest, new V(0.1, -1, 0)), E; for (let k = 0; k < 6; k++) { E = elbow(Sh, wrist, dep); Sh = shoulder(chest, E.clone().sub(Sh)); }
    const a = S.solveArm(s, chest, { W: new V(m * wrist.x, wrist.y, wrist.z), q: qh[s], E: path ? new V(m * path.x, path.y, path.z) : new V(m * E.x, E.y, E.z) }, prev?.[s], { wrist: [-94, 10], wristW: 400, elbowW: path ? 0.004 : 0.02, calm: 20, twist: 14.5, side: 29, sideW: 25 }); out[s] = a.p; out.c = a.c; S.setArm(s, pose, S.arm(s, a.p, chest), chest, last); out.Sh = Sh; }
  place(pose); return out;
}
// how far apart shoulder and wrist are for the wanted elbow bend at the top
const reach = Math.sqrt(la * la + lf * lf + 2 * la * lf * Math.cos(C.elbowTop * R)); blades(rig); rig.smooth.from(15, 40); let sTop = 16, sBot = 0, pT, pB, bT, bB, res;
for (let k = 0; k < 6; k++) {
  bT = tune(0, sTop); const top = s => { body(0, s); const Sh = shoulder(S.chestOf(), new V(0.35, -1, -0.15).normalize()); return { Sh, y: wrist.y + Math.sqrt(reach ** 2 - (Sh.x - wrist.x) ** 2 - C.ahead ** 2) }; };
  sTop = bisect(s => { const t = top(s); return t.Sh.y - t.y; }, 5, 35); wrist.z = top(sTop).Sh.z - C.ahead;
  const pose = body(0, sTop); arms(pose, 0); wrist.y += CLEAR - low(rig.skinned(), ids.handL);
}
ball.y = bT; for (let k = 0; k < 4; k++) { bB = tune(1, sBot); sBot = bisect(s => { body(1, s); return low(rig.skinned(), ids.chest) - C.chestGap; }, -12, 14); }
const hOf = (d, s) => { body(d, s); return shoulder(S.chestOf(), new V(0.5, 0, -0.5)).y; }; ball.y = bT; const hT = hOf(0, sTop); ball.y = bB; const hB = hOf(1, sBot);
// depth of each keyframe: the elbow bends at an even rate, so it eases out of the nearly straight arm at the top instead of snapping
const span = x => Math.sqrt(la * la + lf * lf + 2 * la * lf * Math.cos(lerp(C.elbowTop, 122, x) * R)), depth = x => (span(0) - span(x)) / (span(0) - span(1));
const frames = [], bodies = []; let prev, last; ball.y = bT; let sl = sTop;
for (let k = 0; k < K; k++) { const d = depth(k / (K - 1)), h = lerp(hT, hB, d);
  for (let j = 0; j < 3; j++) { sl = bisect(s => hOf(d, s) - h, sl - 8, sl + 4); body(d, sl, last); ball.y += CLEAR - low(rig.skinned(), ids.toes); }
  sl = bisect(s => hOf(d, s) - h, sl - 8, sl + 4); last = body(d, sl, last); bodies.push({ pose: last, root: root.slice(), sl, d }); }
// arms from the bottom up, each pose close to the one before it, so the elbow never swings round where the arm is almost straight
// First pass finds where the elbow can go; its path is then smoothed over the rep and followed in the second pass.
const y0 = wrist.y; let path = null; bodies.reverse();
for (let pass = 0; pass < 2; pass++) { const seen = []; prev = last = null; wrist.y = y0; frames.length = 0;
for (const { pose, root: r0, sl, d } of bodies) { let a; const want = path?.[seen.length]; root.splice(0, 3, ...r0); rig.blades = lerp(...C.blades, d); place(pose);
  for (let j = 0; j < 3; j++) { a = arms(pose, d, prev, last, want); const e = CLEAR - low(rig.skinned(), ids.handL); if (j < 2) wrist.y += e; } // the skin at the heel of the hand shifts a little as the wrist bends
  prev = a; last = pose; seen.push(S.arm('L', a.L, S.chestOf()).E); frames.unshift({ pose, root: r0, blades: [rig.blades] });
  const P = rig.skinned(), k = frames.length;
  if (pass && (k % 5 === 1 || k > 36)) { const g = S.armAngles('L'), u = rig.restDir('upperarmL').applyQuaternion(S.worldOf('upperarmL')), f = rig.restDir('forearmL').applyQuaternion(S.worldOf('forearmL')), l = S.legAngles('L');
    console.log(d.toFixed(2), 'leg', sl.toFixed(1), 'trunk', (sl - lerp(...C.hipBend, d)).toFixed(1), 'elbow', g.elbow.toFixed(0), 'forearm turn', g.forearm.toFixed(0), 'wrist', g.wristFlex.toFixed(0), g.wristSide.toFixed(0) + '/' + g.wristTwist.toFixed(0), 'arm/trunk', S.fromTrunk('L').toFixed(0), 'elbow out', ((S.arm('L', a.L, S.chestOf()).E.x - wrist.x) * 100).toFixed(1), 'from above', (Math.atan2(u.x, -u.z) * D).toFixed(0), 'upper arm down', (Math.asin(-u.y) * D).toFixed(0), 'forearm down', (Math.asin(-f.y) * D).toFixed(0), 'ahead', (a.Sh.z - wrist.z).toFixed(3), 'chest', low(P, ids.chest).toFixed(3), 'face', low(P, ids.face).toFixed(3), 'hand', low(P, ids.handL).toFixed(4), ((wrist.y - y0) * 1000).toFixed(1), 'touching', ids.handL.filter(i => P[i * 3 + 1] < 0.004).length, 'toes', low(P, ids.toes).toFixed(4), 'ankle', l.ankle.toFixed(0), 'cost', a.c.toFixed(2)); } }
  for (let r = 0; r < 15; r++) for (let i = 1, old = seen.map(v => v.clone()); i < seen.length - 1; i++) seen[i].copy(old[i]).multiplyScalar(2).add(old[i - 1]).add(old[i + 1]).multiplyScalar(0.25);
  path = seen; }
fs.writeFileSync('src/exercises/push-up/table.js', table('PUSHUP', 'tools/solve-push-up.mjs', { frames }));
