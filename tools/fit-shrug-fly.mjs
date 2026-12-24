// Makes the table.js of the dumbbell shrug and the dumbbell reverse fly from the angles measured in the coach videos.
// Usage: node tools/fit-shrug-fly.mjs [exercise id]     p: 0 = weights down, 1 = top. How it was measured: see each exercise.js.
import { writeFileSync } from 'fs';
import * as THREE from 'three';
import { solveRep, through, tableText, say } from './pose-solver.mjs';
import { bodyMass, centreOfMass } from './contact.mjs';
import { shoulderLift } from '../src/core/shoulder-lift.js';
import { handGrip } from '../src/core/hand-grip.js';
const V = THREE.Vector3, R = Math.PI / 180, GRIP = handGrip('db32'), mix = (a, b, t) => a + (b - a) * t;
const armDir = (up, fwd) => new V(Math.sin(up * R) * Math.cos(fwd * R), -Math.cos(up * R), Math.sin(up * R) * Math.sin(fwd * R));
const FOOT = 0.0755, MID = 0.075;   // ankle height with the sole on the floor; where the weight sits, ahead of the ankle
const both = (at, out) => ({ L: { at, out }, R: { at: [-at[0], at[1], at[2]], out } });
const LEG = [0.4544, 0.4778];       // thigh, shin
// pelvis height for a wanted knee bend, with the pelvis z ahead of the ankles and tipped forward by lean; the hip joints sit 5 cm ahead of its centre
const hipY = (knee, z, lean, dx = 0.05) => FOOT + Math.sqrt(LEG[0] ** 2 + LEG[1] ** 2 + 2 * LEG[0] * LEG[1] * Math.cos(knee * R) - (z + 0.05 * Math.cos(lean * R)) ** 2 - dx ** 2) + 0.05 * Math.sin(lean * R) - 0.005;

const FIT = {
  'dumbbell-shrug': { name: 'SHRUG', load: 0.25, frame: (() => {
    const lift = through([[0, 0], [1, 20]]), up = through([[0, 11], [1, 25]]), bend = through([[0, 7], [1, 21]]);
    return (p, z) => { const arm = { world: true, up: up(p), fwd: mix(10, 0, p), to: [mix(-.3, -1, p), 0, 1], bend: bend(p), palm: [-.75, 0, -.65] };
      return { trunk: { shoulders: { x: lift(p) * R }, hips: { x: 5 * R }, neck: { x: -3 * R }, head: { x: -2 * R } }, pelvis: [0, hipY(9, z, 5), z], feet: both([0.14, FOOT, 0], 10), arms: { L: arm, R: arm } }; };
  })() },
  'dumbbell-reverse-fly': { name: 'FLY', load: 0.08, frame: (() => {
    const lean = through([[0, 66], [1, 54]]), up = through([[0, 9], [.5, 50], [1, 95]]), bend = through([[0, 10], [.5, 16], [1, 20]]), back = through([[0, -4], [1, 12]]), fwd = through([[0, 5], [.5, -5], [1, -8]]);
    return (p, z) => { const u = up(p), f = fwd(p), arm = { world: true, up: u, fwd: f, to: [mix(-.4, 0, p), mix(0, -.5, p), 1], bend: bend(p), palm: armDir(u - 90, f).toArray() };
      const l = lean(p); return { trunk: { shoulders: { z: back(p) * R }, hips: { x: (l - 8) * R }, spine: { x: 4 * R }, chest: { x: 4 * R }, neck: { x: -16 * R }, head: { x: -12 * R } }, pelvis: [0, hipY(45, z, l - 8), z], feet: both([0.16, FOOT, 0], 12), arms: { L: arm, R: arm } }; };
  })() },
};
const only = process.argv[2], K = 41;
for (const [id, { name, frame, load }] of Object.entries(FIT)) {
  if (only && only !== id) continue;
  const prepareRig = rig => { rig.smooth.from(...(id === 'dumbbell-reverse-fly' ? [45, 80] : [95, 130])); shoulderLift(rig); };
  // the hips go as far back as keeps body and dumbbells over the middle of the foot
  const at = Array(K).fill(-0.05); let r, W;
  for (let it = 0; it < 7; it++) {
    r = solveRep({ K, grip: GRIP, prepareRig, frame: p => frame(p, at[Math.round(p * (K - 1))]) }); W ??= bodyMass(r.rig); let worst = 0;
    r.frames.forEach((f, k) => { r.rig.apply(f.pose, 0.55, GRIP); r.rig.root.position.set(...f.root); r.rig.root.updateMatrixWorld(true); const c = centreOfMass(r.rig.skinned(), W), h = ['L', 'R'].reduce((a, s) => a + r.rig.bones[r.rig.bi['f31' + s]].getWorldPosition(new V()).z / 2, 0), z = (c.z + 2 * load * h) / (1 + 2 * load) - MID; worst = Math.max(worst, Math.abs(z)); at[k] -= z * 1.15; });
    if (it === 6) console.log(id, 'balance off by', (worst * 1000).toFixed(1), 'mm; hips back', at[0].toFixed(3), at[K - 1].toFixed(3));
  }
  say(id, r); writeFileSync(new URL(`../src/exercises/${id}/table.js`, import.meta.url), tableText(name, {}, r.frames, 'Made by tools/fit-shrug-fly.mjs from the measured angles; do not edit by hand.'));
}
