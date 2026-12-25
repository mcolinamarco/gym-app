// Makes the table.js of the dumbbell exercises from the angles measured in the coach videos.
//   node tools/fit-dumbbell.mjs            all
//   node tools/fit-dumbbell.mjs hammer-curl     one
// Sources and measured numbers: see the note at the top of each exercise. p: 0 = start of the rep, 1 = end.
import { writeFileSync } from 'fs';
import * as THREE from 'three';
import { solveRep, through, tableText, say } from './pose-solver.mjs';
import { Rig, decode } from '../src/core/rig.js';
import { META, BODY } from '../src/core/body_c.js';
import { floorHand } from '../src/exercises/dumbbell-row/hand.js';
import { FLOOR_HAND } from '../src/exercises/dumbbell-row/hand-data.js';
import '../src/core/press-grip.js';
import { handGrip } from '../src/core/hand-grip.js';
const V = THREE.Vector3, R = Math.PI / 180, mix = (a, b, t) => a + (b - a) * t;
const armDir = (up, fwd) => new V(Math.sin(up * R) * Math.cos(fwd * R), -Math.cos(up * R), Math.sin(up * R) * Math.sin(fwd * R));
// direction the forearm bends toward, for an elbow whose hinge points along h (body's left = +x)
const bendAbout = (h, up, fwd) => new V(...h).cross(armDir(up, fwd)).normalize();
// upper arm pointing so many degrees ahead of straight down seen from the side, and out seen from the front, as armDir wants it
const raised = (ahead, out) => { const z = Math.tan(ahead * R), x = Math.tan(out * R); return [Math.atan(Math.hypot(x, z)) / R, Math.atan2(z, x) / R]; };
const curve = pts => (pts.length === 1 ? () => pts[0][1] : through(pts));

// seated press: how far the back pad leans; which way the forearms point
const RECLINE = 17, PRESS_TO = p => [mix(-0.15, -1, p), 1, mix(0, 0.1, p)];
// row: pad height, how high the knee, ankle and wrist joints sit above it, how far forward the hand is, front end of the pad
const ROW = { top: 0.43, knee: 0.0475, ankle: 0.06, wrist: 0.0375, handZ: 0.52, front: 0.8 };

// standing: feet flat, hip width, knees soft
const stand = ({ x = 0.15, out = 10, drop = 0.005, z = -0.012 } = {}) => {
  const f = { at: [x, 0.076, z], out }; return { feet: { L: f, R: { ...f, at: [-x, 0.076, z] } }, pelvisY: 0.999 - drop };
};

// where the left hip joint sits from the middle of the pelvis, once the pelvis is turned
const probe = new Rig(META, decode(META, BODY));
const hipFrom = trunk => { probe.root.position.set(0, 0, 0); probe.apply({ ...trunk }, 0.55, {}); probe.root.updateMatrixWorld(true); const at = n => probe.bones[probe.bi[n]].getWorldPosition(new V()); return at('thighL').sub(at('hips')); };
const THIGH = probe.H[probe.bi.shinL].distanceTo(probe.H[probe.bi.thighL]), SHIN = probe.H[probe.bi.footL].distanceTo(probe.H[probe.bi.shinL]);
// skin points of the bones named by re, over every frame
function skin({ rig, frames }, re, fn, grip) { for (const f of frames) { rig.apply(f.pose, 0.55, grip); rig.root.position.set(...f.root); rig.root.updateMatrixWorld(true); const P = rig.skinned(); for (let i = 0; i < rig.d.nv; i++) if (re.test(rig.names[rig.dom[i]])) fn(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); } }

const ROW_HANDS = { L: floorHand(probe, 'L', FLOOR_HAND), ...handGrip('db32', 'R') };

export const FIT = {
  'dumbbell-lateral-raise': { name: 'LATERAL', frame: (() => {
    const up = curve([[0, 22], [0.25, 50], [0.7, 90], [1, 112]]), fwd = curve([[0, 78], [0.25, 46], [0.55, 25], [1, 18]]), bend = curve([[0, 14], [0.4, 12], [1, 15]]);
    const palm = curve([[0, 0], [0.25, 0.5], [0.6, 1], [1, 1]]);
    return p => { const s = stand({ x: 0.13 }), u = up(p), f = fwd(p), k = palm(p);
      const arm = { up: u, fwd: f, to: [mix(-1, 0, k), 0, mix(0.35, 1, k)], bend: bend(p), palm: new V(-0.8, 0, -0.6).lerp(new V(...armDir(u - 90, f).toArray()), k).toArray() };
      return { trunk: {}, pelvis: [0, s.pelvisY, -0.057], feet: s.feet, arms: { L: arm, R: arm } }; };
  })() },
  // front raise: ahead = upper arm forward of straight down, measured 3 to 100 or more; stopped where the hands are level with the shoulders (judgement).
  // The body sways back a little as the weights go forward, as in the side view.
  'dumbbell-front-raise': { name: 'FRONT', prepareRig: rig => rig.smooth.from(45, 80), frame: (() => {
    const ahead = curve([[0, 12], [0.5, 46], [1, 84]]), out = curve([[0, 6], [0.5, 5], [1, 3]]), bend = curve([[0, 14], [0.5, 8], [1, 9]]), back = curve([[0, 0], [1, 1]]);
    return p => { const s = stand({ x: 0.13 }), h = ahead(p), [u, f] = raised(Math.min(h, 89), out(p)), k = back(p), S = Math.sin(h * R), C = Math.cos(h * R);
      const arm = { world: true, up: u, fwd: f, to: [-0.6, S, C], bend: bend(p), palm: [-0.1, -S, -C] };
      return { trunk: { hips: { x: -2.5 * k * R }, neck: { x: 1 * k * R }, head: { x: 1.5 * k * R } }, pelvis: [0, s.pelvisY, -0.057 - 0.012 * k], feet: s.feet, arms: { L: arm, R: arm } }; };
  })() },
  // both curls: ahead, out = how far the upper arm points ahead of and out from straight down, in degrees
  'hammer-curl': { name: 'HAMMER', frame: (() => {
    const ahead = curve([[0, 14], [0.5, 17], [1, 14]]), out = curve([[0, 10], [1, 11]]), bend = curve([[0, 18], [1, 110]]);
    return p => { const s = stand({ x: 0.13 }), [u, f] = raised(ahead(p), out(p)), arm = { up: u, fwd: f, to: bendAbout([-1, 0, 0], u, f), bend: bend(p), turn: 0 };
      return { trunk: {}, pelvis: [0, s.pelvisY, -0.057], feet: s.feet, arms: { L: arm, R: arm } }; };
  })() },
  'dumbbell-curl': { name: 'CURL', frame: (() => {
    const ahead = curve([[0, 7], [0.5, 12], [1, 26]]), out = curve([[0, 14], [0.5, 13], [1, 9]]), bend = curve([[0, 10], [1, 122]]);
    const at = p => { const [u, f] = raised(ahead(p), out(p)); return { up: u, fwd: f, to: bendAbout([-1, 0, 0], u, f), bend: bend(p), turn: -84 }; };
    return p => { const s = stand({ x: 0.15 }); return { trunk: {}, pelvis: [0, s.pelvisY, -0.057], feet: s.feet, arms: { L: at(0), R: at(p) } }; };
  })() },
  'dumbbell-shoulder-press': { name: 'PRESS', grip: handGrip('db32press'), prepareRig: rig => rig.smooth.from(45, 80), frame: (() => {
    const up = curve([[0, 60], [0.3, 97], [0.7, 136], [1, 164]]), fwd = curve([[0, 32], [1, 25]]), bend = curve([[0, 134], [0.3, 94], [0.7, 50], [1, 13]]), lean = -RECLINE;
    return p => { const u = up(p), f = fwd(p), foot = { at: [0.29, 0.076, 0.4], out: 28 };
      const arm = { world: true, up: u, fwd: f, to: PRESS_TO(p), bend: bend(p), palm: [mix(-0.15, 0, p), 0, 1], flex: -8 };
      return { trunk: { hips: { x: lean * R }, neck: { x: 8 * R }, head: { x: 8 * R } }, pelvis: [0, 0.545, 0], feet: { L: foot, R: { ...foot, at: [-0.29, 0.076, 0.4] } }, arms: { L: arm, R: arm } }; };
  })(), extra: r => { // the seat and the back pad go where the body already is
    const a = RECLINE * R; let back = 9, seat = 9;
    skin(r, /^(hips|spine|chest|neck|head)/, (x, y, z) => { if (Math.abs(x) < 0.145) back = Math.min(back, y * Math.sin(a) + z * Math.cos(a)); }, handGrip('db32press'));
    skin(r, /^(hips|thigh)/, (x, y, z) => { if (Math.abs(x) < 0.145 && z < 0.3) seat = Math.min(seat, y); }, handGrip('db32press'));
    return { recline: RECLINE, back, seatTop: seat }; } },
  'dumbbell-row': { name: 'ROW', grip: ROW_HANDS, prepareRig: rig => rig.smooth.from(45, 80), frame: (() => {
    const lean = curve([[0, 90], [1, 70]]), turn = curve([[0, -13], [1, 25]]), up = curve([[0, 9], [1, 79]]), out = curve([[0, 10], [1, 24]]), bend = curve([[0, 9], [1, 97]]), hipZ = curve([[0, 0], [1, 0.03]]);
    const knee = new V(0.115, ROW.top + ROW.knee, 0), ankle = new V(0.115, ROW.top + ROW.ankle, 0); ankle.z = -Math.sqrt(SHIN ** 2 - (ankle.y - knee.y) ** 2);
    return p => { const l = lean(p) - 65, t = -turn(p) * R;
      const trunk = { hips: { x: 65 * R, tw: t * 0.2 }, spine: { x: l * 0.5 * R, tw: t * 0.4 }, chest: { x: l * 0.5 * R, tw: t * 0.4 }, neck: { x: -20 * R, tw: -t * 0.5 }, head: { x: -15 * R, tw: -t * 0.4 } };
      const h = hipFrom(trunk), hx = h.x, dz = hipZ(p), hipL = new V(hx, 0, dz); hipL.y = knee.y + Math.sqrt(THIGH ** 2 - (hx - knee.x) ** 2 - dz ** 2);
      return { trunk, pelvis: hipL.clone().sub(h).toArray(), feet: { L: { at: ankle.toArray(), knee: knee.clone().sub(hipL), pitch: 128 }, R: { at: [-0.21, 0.076, -0.22], out: 12 } },
        arms: { L: { world: true, hand: { at: [0.175, ROW.top + ROW.wrist, ROW.handZ], palm: [0, -1, 0], fingers: [0.1, 0, 1], down: FLOOR_HAND.down, forward: FLOOR_HAND.forward }, elbow: [0.6, 0, -1] },
          R: { world: true, up: up(p), fwd: out(p) - 90, to: bendAbout([-1, 0, 0], up(p), out(p) - 90), bend: bend(p), palm: [-1, 0, 0] } } }; };
  })(), extra: r => { const low = {}; for (const [n, re] of [['knee', /^(thigh|shin)L/], ['hand', /^(hand|f..)L/]]) { let y = 9; skin(r, re, (a, b) => { y = Math.min(y, b); }, ROW_HANDS); low[n] = ((y - ROW.top) * 1000).toFixed(1); } console.log('  above the pad (mm):', low); return { benchX: 0.155, benchFront: ROW.front, hand: ROW_HANDS.L }; } },
};

const only = process.argv[2];
for (const [id, { name, extra, ...o }] of Object.entries(FIT)) {
  if (only && only !== id) continue;
  const r = solveRep(o); say(id, r);
  writeFileSync(new URL(`../src/exercises/${id}/table.js`, import.meta.url), tableText(name, extra?.(r) ?? {}, r.frames, 'Made by tools/fit-dumbbell.mjs from the measured angles; do not edit by hand.'));
}
