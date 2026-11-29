import * as THREE from 'three';
// Overhand bar grip (28 mm shaft): fingers hug the bar instead of the closed fist.
// Fitted on the rig so no finger, thumb or palm vertex is inside the shaft; the thumb bends at its knuckle and end joint (bend axis rolled toward the fingers) and lies across the bar toward the fingers; the index and little
// fingers wrap a little less because their knuckles sit closer to the bar than the middle two.
export const BAR_GRIP_SHAPE = {
  gf: { 2: [0.36, 0.36, 0.4], 3: [0.551, 0.542, 0.542], 4: [0.551, 0.542, 0.542], 5: [0.348, 0.342, 0.342] },
  th: [1.2, 0.5, 0.6, -0.3, 1.2],
};
export const BAR_GRIP = { L: BAR_GRIP_SHAPE, R: BAR_GRIP_SHAPE };
// bar centre in the hand, from the middle knuckle: back toward the wrist (u) and out from the palm (v), metres
const BAR_U = -0.014, BAR_V = 0.058;
// marker on the hand bone at the bar centre; its local x axis runs along the bar (index to little finger)
export function barGripMarker(rig, s) {
  const H = n => rig.H[rig.bi[n]];
  const ax = H('f51' + s).clone().sub(H('f21' + s)).normalize(), pn = rig.palmNormal(s);
  const u = H('f31' + s).clone().sub(H('hand' + s)); u.sub(ax.clone().multiplyScalar(u.dot(ax))).normalize();
  const v = new THREE.Vector3().crossVectors(ax, u); if (v.dot(pn) < 0) v.negate();
  const o = new THREE.Object3D();
  o.position.copy(H('f31' + s)).add(u.multiplyScalar(BAR_U)).add(v.multiplyScalar(BAR_V)).sub(H('hand' + s));
  o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(ax, pn, new THREE.Vector3().crossVectors(ax, pn).normalize()));
  rig.bones[rig.bi['hand' + s]].add(o);
  return o;
}
