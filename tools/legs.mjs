// Leg joint checks, the counterpart of the arm limits in hands.mjs: a thigh or shin turned about its own length wrings the
// skin at the joints, and no clipping check sees it. Angles are in degrees, relative to the bone the joint hangs from.
//   hipTurn    turn of the thigh about its length, + = toes out
//   knee       bend, 0 = as modelled (almost straight); kneeSide = sideways bend, which a knee can't do; kneeTurn = turn of the shin
//   ankle      + = toes up; ankleTurn + = toes out; ankleRoll = sole tipping in or out
// Limits (judgement, set a little wider than standard range-of-motion tables: hip turn about 45 each way, knee about 150,
// ankle 20 up and 50 down unloaded but up to about 40 up under load).
import * as THREE from 'three';
const V = THREE.Vector3, Q = THREE.Quaternion, D = 180 / Math.PI, X = new V(1, 0, 0);
export const LEG_LIMITS = { hipTurn: [-50, 60], knee: [-10, 160], kneeSide: [-12, 12], kneeTurn: [-25, 40], ankle: [-65, 45], ankleTurn: [-30, 35], ankleRoll: [-35, 35] };
const twist = (q, ax) => { let a = 2 * Math.atan2(q.x * ax.x + q.y * ax.y + q.z * ax.z, q.w); if (a > Math.PI) a -= 2 * Math.PI; if (a < -Math.PI) a += 2 * Math.PI; return a; };
export function legAngles(rig, s) {
  const k = s === 'L' ? 1 : -1, b = n => rig.bones[rig.bi[n + s]].quaternion, thigh = rig.restDir('thigh' + s), shin = rig.restDir('shin' + s);
  const hinge = X.clone().addScaledVector(shin, -X.dot(shin)).normalize(), d = shin.clone().applyQuaternion(b('shin')), side = Math.asin(Math.max(-1, Math.min(1, d.dot(hinge))));
  const flat = d.clone().addScaledVector(hinge, -d.dot(hinge)), bend = Math.atan2(new V().crossVectors(shin, flat).dot(hinge), shin.dot(flat));
  const bent = new Q().setFromAxisAngle(hinge, bend), left = new Q().setFromUnitVectors(shin.clone().applyQuaternion(bent), d).multiply(bent).invert().multiply(b('shin'));
  // the ankle: toes up or down and turned, read from where the foot's own forward and up directions point in the shin's frame
  const f = new V(0, 0, 1).applyQuaternion(b('foot')), up = new V(0, 1, 0).applyQuaternion(b('foot')), out = new V(1, 0, 0).applyQuaternion(b('foot'));
  const pitch = Math.atan2(f.y, Math.hypot(f.x, f.z)), turn = Math.atan2(f.x, f.z), lvl = new V(0, 1, 0).cross(f).normalize(), roll = Math.atan2(out.clone().cross(lvl).dot(f), out.dot(lvl));
  return { hipTurn: k * twist(b('thigh'), thigh.clone().negate()) * D, knee: bend * D, kneeSide: k * side * D, kneeTurn: k * twist(left, shin.clone().negate()) * D, ankle: pitch * D, ankleTurn: k * turn * D, ankleRoll: k * roll * D };
}
export const legFaults = rig => ['L', 'R'].flatMap(s => Object.entries(legAngles(rig, s)).filter(([k, v]) => v < LEG_LIMITS[k][0] || v > LEG_LIMITS[k][1]).map(([k, v]) => [`${s} ${k}`, v]));
