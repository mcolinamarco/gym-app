// Makes src/exercises/bench-press/table.js. Usage: node tools/solve-bench-press.mjs
// Measured from Jeff Nippard's side-on rep: the plate moves 13.6 cm toward the feet and 24.7 cm down (45 cm plate assumed),
// close to a straight line. Fitted to our longer body: the bar starts over the shoulder joint and touches just below the nipples.
import fs from 'fs';
import { makeRig, solver, part, low, bisect, table, V, Q, R } from './press-solver.mjs';
import { handGrip } from '../src/core/hand-grip.js';
import '../src/core/press-grip.js';
import { blades } from '../src/core/shoulder-blades.js';
import { BAR } from '../src/core/props-barbell.js';
const rig = makeRig(), S = solver(rig, 'bar28press'), grip = handGrip('bar28press'), CURL = 0.55, K = 41, BENCH = 0.43;
blades(rig); rig.smooth.from(15, 40); rig.blades = 15; // blades squeezed together (Nippard cue), by as much as the body allows without the arm entering the chest
const GRIP = 0.35, TOUCH_Y = 1.285;                       // half grip width: 1.5 x shoulder width; height on the standing body where the bar touches
const ids = { but: part(rig, /^hips$/), back: part(rig, /^(chest|spine)$/), head: part(rig, /^head$/), foot: part(rig, /^(foot|toes)L$/) };
const CHEST = -106 * R, HIPS = -74 * R;                  // how far the rib cage and pelvis lean back from upright: a modest arch (judgement, as in the side-on shot)
const trunk = (sp, hd) => ({ hips: { x: HIPS }, spine: { x: sp - HIPS }, chest: { x: CHEST - sp }, neck: { x: hd * .5 }, head: { x: hd * .5 } }); // the pose holds each angle relative to the part below
const lay = p => { rig.apply(p, CURL, grip); return rig.skinned(); };
// an arched back: seat, shoulder blades and head all rest on the pad
const pad = (P, l) => low(P, l.filter(i => Math.abs(P[i * 3]) < 0.15));
let hd = 0; const sp = bisect(x => { const P = lay(trunk(x, 0)); return pad(P, ids.but) - pad(P, ids.back); }, -100 * R, -40 * R);
hd = bisect(h => { const P = lay(trunk(sp, h)); return pad(P, ids.head) - pad(P, ids.back); }, -0.9, 0.9);
const base = trunk(sp, hd); let P = lay(base); const y0 = BENCH + 0.0018 - Math.min(pad(P, ids.back), pad(P, ids.head), pad(P, ids.but)); const root = [0, y0, 0];
const place = p => { rig.apply(p, CURL, grip); rig.root.position.set(...root); rig.root.updateMatrixWorld(true); };
place(base);
// feet flat, set back toward the hips
const hip = S.H('thighL').clone().applyMatrix4(S.skin('hips')), footQ = s => new Q().setFromAxisAngle(new V(0, 1, 0), (s === 'L' ? 1 : -1) * 22 * R), foot0 = low(lay({}), ids.foot); let up = 0;
for (let k = 0; k < 4; k++) { place(base); for (const s of ['L', 'R']) { const m = s === 'L' ? 1 : -1; S.leg(s, base, new V(m * 0.3, S.H('footL').y - foot0 + up, hip.z + 0.2), new V(m * 0.42, 0.9, hip.z + 1), footQ(s)); } place(base); up += 0.0005 - low(rig.skinned(), ids.foot); }
const chest = S.chestOf(), sh = rig.shoulderAt('L', new V(0.2, 0, 1)).applyMatrix4(chest.m); P = rig.skinned();
const mid = part(rig, /^(chest|spine)$/).filter(i => Math.abs(rig.d.pos[i * 3]) < 0.16), spot = new V(0, TOUCH_Y, 0.138).applyMatrix4(chest.m).z;
let yb = 1; while (!mid.some(i => Math.hypot(P[i * 3 + 1] - yb, P[i * 3 + 2] - spot) < BAR.r + 0.001)) yb -= 0.0002; yb += 0.0002;   // lowered until it meets the chest
// top: arms straight but not locked, bar over the shoulder joint
const Fl = S.H('handL').distanceTo(S.H('forearmL')), prev = {}, frames = [], bottom = new V(0, yb, spot);
const reach = y => { const a = S.solveArm('L', chest, { c: new V(GRIP, y, sh.z), ax: new V(-1, 0, 0) }, null, {}); return a.p[3] / R - 8; };
const yt = bisect(reach, sh.y + 0.45, sh.y + 0.62, 14), top = new V(0, yt, sh.z);
let lastPose = null;
for (let k = 0; k < K; k++) {
  const u = k / (K - 1), bar = bottom.clone().lerp(top, u), pose = structuredClone(base); // solved from the bottom up
  for (const s of ['L', 'R']) { const m = s === 'L' ? 1 : -1, c = new V(m * GRIP, bar.y, bar.z);
    // forearm upright under the bar at the chest
    const a = S.solveArm(s, chest, { c, ax: new V(-m, 0, 0), E: c.clone().add(new V(0, -Fl - 0.06, 0.01)) }, prev[s], { elbowW: 0.03 + 0.1 * u, wrist: [-35, -15], wristW: 20 } /* wrist bent back a little, bar over the forearm (judgement) */);
    prev[s] = a.p; S.setArm(s, pose, S.arm(s, a.p, chest), chest, lastPose); }
  lastPose = pose; place(pose); frames.unshift({ pose, root, bar: bar.toArray() });
  if (k % 10 === 0) { const a = S.armAngles('L'); const j = n => S.H(n).clone().applyMatrix4(S.skin(n)).toArray().map(x => (x * 100).toFixed(1)).join(' '); console.log('S', j('upperarmL'), '| E', j('forearmL'), '| W', j('handL')); console.log((1 - u).toFixed(2), 'bar', bar.toArray().map(x => x.toFixed(3)).join(','), 'elbow', a.elbow.toFixed(0), 'off', a.offHinge.toFixed(0), 'forearm', a.forearm.toFixed(0), 'wrist', a.wristFlex.toFixed(0), a.wristSide.toFixed(0), 'arm from trunk', S.fromTrunk('L').toFixed(0)); }
}
console.log('spine', (sp / R).toFixed(1), 'head', (hd / R).toFixed(1), 'travel down', (yt - yb).toFixed(3), 'toward feet', (spot - sh.z).toFixed(3), 'legs', JSON.stringify(S.legAngles('L'), (k, v) => typeof v === 'number' ? Math.round(v) : v));
P = rig.skinned(); let front = -9; for (const i of ids.but) if (Math.abs(P[i * 3]) < 0.14 && P[i * 3 + 1] < BENCH + 0.02 && P[i * 3 + 1] > BENCH - 0.02) front = Math.max(front, P[i * 3 + 2]);
fs.writeFileSync('src/exercises/bench-press/table.js', table('PRESS', 'tools/solve-bench-press.mjs', { benchTop: BENCH, benchFront: hip.z + 0.06, gripX: GRIP, blades: rig.blades, frames }));
place(frames.at(-1).pose); P = rig.skinned(); const inside = {}; for (let i = 0; i < rig.d.nv; i++) { const y = P[i * 3 + 1], z = P[i * 3 + 2]; if (Math.abs(P[i * 3]) < 0.14 && y < BENCH - 0.0005 && y > BENCH - 0.05 && z < hip.z + 0.06 && z > hip.z - 1.1) { const n = rig.names[rig.dom[i]]; inside[n] = Math.max(inside[n] || 0, BENCH - y); } } console.log('in the pad', inside, 'highest chest over the pad', (mid.reduce((m, i) => Math.max(m, P[i * 3 + 1]), 0) - BENCH).toFixed(3), 'shoulder', (sh.y - BENCH).toFixed(3));
