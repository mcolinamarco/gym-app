// The closed hand round a handle. The finger and thumb bends are worked out once per handle size by
// tools/solve-grip.mjs (grip-data.js): 'bar28' (28 mm barbell), 'handle29' (trap bar handle), 'db32' (dumbbell).
import * as THREE from 'three';
import { GRIPS } from './grip-data.js';
const V = THREE.Vector3;
// Pass the result (or { L } / { R } of it) as the grip argument of rig.apply.
export function handGrip(name, sides = 'LR') {
  return Object.fromEntries([...sides].map(s => [s, { q: GRIPS[name].q[s] }]));
}
// Marker on the hand bone at the handle centre: local x runs along the handle (index to little finger), local y is
// the palm normal made square to it. Solved on the left hand; the right hand is its mirror image.
export function gripMarker(rig, s, name) {
  const G = GRIPS[name], m = s === 'L' ? 1 : -1;
  const c = new V(G.bar.c[0] * m, G.bar.c[1], G.bar.c[2]), ax = new V(G.bar.ax[0] * m, G.bar.ax[1], G.bar.ax[2]).normalize();
  const pn = rig.palmNormal(s); pn.sub(ax.clone().multiplyScalar(pn.dot(ax))).normalize();
  const o = new THREE.Object3D(); o.position.copy(c);
  o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(ax, pn, new V().crossVectors(ax, pn)));
  rig.bones[rig.bi['hand' + s]].add(o);
  return o;
}
// An open hand: fingers straight in line with the palm, then bent. bend[f] = degrees at the knuckle (the middle joint
// bends the same, the end joint 60%); thumb = degrees it swings away from the index finger, lift = degrees it
// lifts back off the palm side.
export function openHand(rig, s, { bend = {}, thumb = 0, lift = 0 } = {}) {
  const Q = THREE.Quaternion, pn = rig.palmNormal(s), q = {}, R = Math.PI / 180;
  for (let f = 2; f <= 5; f++) {
    const d1 = rig.restDir(`f${f}1${s}`), flat = d1.clone().addScaledVector(pn, -d1.dot(pn)).normalize(), ax = new V().crossVectors(flat, pn).normalize(), b = (bend[f] ?? 0) * R;
    let C = new Q(), a = 0;
    for (let j = 1; j <= 3; j++) { a += j === 3 ? 0.6 * b : b; const n = `f${f}${j}`, end = j < 3 ? rig.H[rig.bi[`f${f}${j + 1}${s}`]] : rig.T[rig.bi[n + s]], d = end.clone().sub(rig.H[rig.bi[n + s]]).normalize();
      const N = new Q().setFromUnitVectors(d, flat.clone().applyAxisAngle(ax, a)); q[n] = C.invert().multiply(N).toArray(); C = N; }
  }
  const t = rig.restDir('f11' + s), i = rig.restDir('f21' + s), out = pn.clone(); if (t.clone().applyAxisAngle(out, 0.1).angleTo(i) < t.angleTo(i)) out.negate();
  const tx = new V().crossVectors(pn, t).normalize();
  q.f11 = new Q().setFromAxisAngle(out, thumb * R).multiply(new Q().setFromAxisAngle(tx, lift * R)).toArray(); q.f12 = q.f13 = [0, 0, 0, 1];
  return { q };
}
