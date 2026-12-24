// Makes the table.js of the Arnold press, the dumbbell overhead triceps extension and the triceps kickback from the angles
// measured in the coach videos (sources at the top of each exercise.js). Same method as tools/fit-dumbbell.mjs.
//   node tools/fit-press-triceps.mjs [id]          p: 0 = start of the rep, 1 = end
import { writeFileSync } from 'fs';
import * as THREE from 'three';
import { solveRep, through, tableText, say } from './pose-solver.mjs';
import { Rig, decode } from '../src/core/rig.js';
import { META, BODY } from '../src/core/body_c.js';
import { floorHand } from '../src/exercises/dumbbell-row/hand.js';
import { FLOOR_HAND } from '../src/exercises/dumbbell-row/hand-data.js';
import '../src/core/press-grip.js';
import { handGrip } from '../src/core/hand-grip.js';
const V = THREE.Vector3, R = Math.PI / 180;
const curve = (ps, ys) => through(ps.map((p, i) => [p, ys[i]])), curves = (ps, list) => { const f = [0, 1, 2].map(k => curve(ps, list.map(v => v[k]))); return p => f.map(g => g(p)); };
// { up, fwd } of an upper arm seen `side` degrees from hanging in the side view (+ = forward) and `front` degrees out in the front view
const seen = (side, front) => { const v = new V(Math.abs(Math.cos(side * R)) * Math.tan(front * R), -Math.cos(side * R), Math.sin(side * R)).normalize(); return { up: Math.acos(-v.y) / R, fwd: Math.atan2(v.z, v.x) / R }; };
const probe = new Rig(META, decode(META, BODY)), H = n => probe.H[probe.bi[n]], THIGH = H('shinL').distanceTo(H('thighL')), SHIN = H('footL').distanceTo(H('shinL'));
const hipFrom = trunk => { probe.root.position.set(0, 0, 0); probe.apply({ ...trunk }, 0.55, {}); probe.root.updateMatrixWorld(true); const at = n => probe.bones[probe.bi[n]].getWorldPosition(new V()); return at('thighL').sub(at('hips')); };
function skin({ rig, frames }, re, fn, grip) { for (const f of frames) { rig.apply(f.pose, 0.55, grip); rig.root.position.set(...f.root); rig.root.updateMatrixWorld(true); const P = rig.skinned(); for (let i = 0; i < rig.d.nv; i++) if (re.test(rig.names[rig.dom[i]])) fn(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); } }
// what the model's own joints look like in a side view: upper arm and forearm from hanging, + = forward
function views(r, s, grip) { const J = n => r.rig.bones[r.rig.bi[n + s]].getWorldPosition(new V()); for (const k of [0, 10, 20, 30, 40]) { const f = r.frames[k]; r.rig.apply(f.pose, 0.55, grip); r.rig.root.position.set(...f.root); r.rig.root.updateMatrixWorld(true); const a = J('upperarm'), b = J('forearm'), c = J('hand'), h = J('thigh'), d = (p, q, k) => (Math.atan2(q[k] - p[k], p.y - q.y) / R).toFixed(0); console.log('  p', k / 40, 'side: upper arm', d(a, b, 'z'), 'forearm', d(b, c, 'z'), '| front:', d(a, b, 'x'), d(b, c, 'x'), '| trunk lean', (Math.atan2(a.z - h.z, a.y - h.y) / R).toFixed(0), '| hand', c.toArray().map(x => x.toFixed(2)).join(' ')); } }

const PRESS = handGrip('db32press'), KICK = { L: floorHand(probe, 'L', FLOOR_HAND), ...handGrip('db32', 'R') };
const RECLINE = 17, PAD = { top: 0.43, knee: 0.0475, ankle: 0.06, wrist: 0.0375 };
const FIT = {
  // Jordan Syatt, front and side; NutriTrain for the opening of the elbows and the top
  'arnold-press': { name: 'ARNOLD', side: 'L', grip: PRESS, prepareRig: rig => rig.smooth.from(45, 80), frame: (() => {
    const ps = [0, .3, .55, .8, 1], up = curve(ps, [62, 80, 101, 136, 164]), fwd = curve(ps, [83, 64, 34, 24, 25]), bend = curve(ps, [141, 108, 82, 44, 13]), face = curve(ps, [4, 45, 105, 155, 176]);
    const to = curves(ps, [[-.12, .8, -.52], [-.08, 1, -.15], [-.05, 1, .05], [-.4, 1, .1], [-1, 1, .1]]);
    return p => { const w = face(p) * R, foot = { at: [0.29, 0.076, 0.4], out: 28 }, arm = { world: true, up: up(p), fwd: fwd(p), to: to(p), bend: bend(p), palm: [-Math.sin(w), 0, -Math.cos(w)], flex: -8 };
      return { trunk: { hips: { x: -RECLINE * R }, neck: { x: 8 * R }, head: { x: 8 * R } }, pelvis: [0, 0.545, 0], feet: { L: foot, R: { ...foot, at: [-0.29, 0.076, 0.4] } }, arms: { L: arm, R: arm } }; };
  })(), extra: r => { // the seat and the back pad go where the body already is
    const a = RECLINE * R; let back = 9, seat = 9;
    skin(r, /^(hips|spine|chest|neck|head)/, (x, y, z) => { if (Math.abs(x) < 0.145) back = Math.min(back, y * Math.sin(a) + z * Math.cos(a)); }, PRESS);
    skin(r, /^(hips|thigh)/, (x, y, z) => { if (Math.abs(x) < 0.145 && z < 0.3) seat = Math.min(seat, y); }, PRESS);
    return { recline: RECLINE, back, seatTop: seat }; } },
  // OPEX standing, near side-on; elbow width and hands from OPEX seated
  'dumbbell-overhead-extension': { name: 'OVERHEAD', side: 'L', prepareRig: rig => rig.smooth.from(45, 80), frame: (() => {
    const ps = [0, .5, 1], ahead = curve(ps, [163, 157, 152]), out = curve(ps, [2, 10, 16]), bend = curve(ps, [15, 62, 109]), lean = curve(ps, [-11, -8, -6]), to = curves(ps, [[-.8, .2, -.8], [-.45, .2, -.9], [-.5, .25, -.85]]);
    return p => { const l = lean(p) * R, f = { at: [0.13, 0.076, -0.012], out: 10 }, arm = { world: true, ...seen(ahead(p), out(p)), to: to(p), bend: bend(p), palm: [-1, 0, 0] };
      return { trunk: { hips: { x: l * .6 }, spine: { x: l * .2 }, chest: { x: l * .2 }, neck: { x: 3 * R }, head: { x: 4 * R } }, pelvis: [0, 0.991, -0.02], feet: { L: f, R: { ...f, at: [-0.13, 0.076, -0.012] } }, arms: { L: arm, R: arm } }; };
  })() },
  // ScottHermanFitness, near side-on; elbow path checked against OPEX (true side)
  'triceps-kickback': { name: 'KICKBACK', side: 'R', grip: KICK, prepareRig: rig => rig.smooth.from(45, 80), frame: (() => {
    const bend = curve([0, 1], [105, 10]), up = curve([0, .5, 1], [100, 98, 97]), out = curve([0, 1], [24, 15]);
    const knee = new V(0.115, PAD.top + PAD.knee, 0), ankle = new V(0.115, PAD.top + PAD.ankle, 0); ankle.z = -Math.sqrt(SHIN ** 2 - (ankle.y - knee.y) ** 2);
    const trunk = { hips: { x: 68 * R }, spine: { x: 8 * R }, chest: { x: 8 * R }, neck: { x: -14 * R }, head: { x: -12 * R } }, h = hipFrom(trunk), hipL = new V(h.x, 0, 0.0); hipL.y = knee.y + Math.sqrt(THIGH ** 2 - (h.x - knee.x) ** 2);
    const dir = (u, o) => new V(Math.sin(u * R) * Math.cos((o - 90) * R), -Math.cos(u * R), Math.sin(u * R) * Math.sin((o - 90) * R));
    return p => ({ trunk, pelvis: hipL.clone().sub(h).toArray(), feet: { L: { at: ankle.toArray(), knee: knee.clone().sub(hipL), pitch: 128 }, R: { at: [-0.15, 0.076, -0.2], out: 4 } },
      arms: { L: { world: true, hand: { at: [0.175, PAD.top + PAD.wrist, 0.5], palm: [0, -1, 0], fingers: [0.1, 0, 1], down: FLOOR_HAND.down, forward: FLOOR_HAND.forward }, elbow: [0.6, 0, -1] },
        R: { world: true, up: up(p), fwd: out(p) - 90, to: new V(-1, 0, 0).cross(dir(up(p), out(p))).normalize(), bend: bend(p), palm: [-1, 0, 0] } } });
  })(), extra: r => { for (const [n, re] of [['knee', /^(thigh|shin)L/], ['hand', /^(hand|f..)L/]]) { let y = 9; skin(r, re, (a, b) => { y = Math.min(y, b); }, KICK); console.log('  above the pad (mm):', n, ((y - PAD.top) * 1000).toFixed(1)); } return { benchX: 0.155, benchFront: 0.78, hand: KICK.L }; } },
};
const only = process.argv[2];
for (const [id, { name, extra, side, ...o }] of Object.entries(FIT)) { if (only && only !== id) continue;
  const r = solveRep(o); say(id, r); views(r, side, o.grip ?? handGrip('db32'));
  writeFileSync(new URL(`../src/exercises/${id}/table.js`, import.meta.url), tableText(name, extra?.(r) ?? {}, r.frames, 'Made by tools/fit-press-triceps.mjs from the measured angles; do not edit by hand.')); }
