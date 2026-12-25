// The forces of movement, for the balance rule in contact.mjs. Every point of the body and every weight has an acceleration,
// read from the pose a moment before and a moment after; the floor has to supply it on top of holding everything up.
//   In the air nothing can supply it, so the rule then says: the centre of mass falls freely and the body's spin stays the same.
//   On the ground it says: the push that is needed comes from within the feet (or hands), and only ever pushes.
// create() returns moving: h, the spacing of its frames in seconds (poses in between are straight lines, so h is the
// shortest time over which an acceleration can be read).
import * as THREE from 'three';
const V = THREE.Vector3, G = 9.81;
export const MOVING_OFF = 0.05;   // body weights, and body weights x metres: a push within 5% counts as right (judgement)
export function inertia(rig, inst, P, t, w, com, loads) {
  const h = inst.moving, at = s => { inst.update(s); return { P: rig.skinned(), L: inst.loads ? inst.loads() : [] }; }, A = at(t - h), B = at(t + h); inst.update(t);
  const push = new V(), turn = new V(), a = new V(), r = new V(), add = (m, r) => { push.addScaledVector(a, -m); turn.addScaledVector(r.clone().cross(a), -m); };
  for (let i = 0; i < w.length; i++) { const k = i * 3; a.set(A.P[k] + B.P[k] - 2 * P[k], A.P[k + 1] + B.P[k + 1] - 2 * P[k + 1], A.P[k + 2] + B.P[k + 2] - 2 * P[k + 2]).divideScalar(h * h * G); add(w[i], r.fromArray(P, k).sub(com)); }
  loads.forEach((l, i) => { const p = v => new V(...(v.isVector3 ? v.toArray() : v)), p0 = p(l.p); a.copy(p(A.L[i].p)).add(p(B.L[i].p)).addScaledVector(p0, -2).divideScalar(h * h * G); add(-(l.f.isVector3 ? l.f.y : l.f[1]), p0.sub(com)); });
  return { push, turn };
}
// parts of the given bones that stay on a surface for three moments in a row but slide along it: the fastest, in metres a second
// (inst.floorSpeed: how fast the floor itself runs along z, when the view travels with a walker)
export function sliding(rig, inst, P, t, ids, touches) {
  const h = inst.moving, at = s => { inst.update(s); return rig.skinned(); }, A = at(t - h), B = at(t + h); inst.update(t); let v = 0;
  const q = new V(), on = (S, i) => touches(q.fromArray(S, i * 3));
  for (const i of ids) if (on(A, i) && on(P, i) && on(B, i)) v = Math.max(v, Math.hypot(B[i * 3] - A[i * 3], (B[i * 3 + 2] - A[i * 3 + 2]) - 2 * h * (inst.floorSpeed ?? 0)) / (2 * h));
  return v;
}
