// Legs of the hip thrust and walking lunge: each foot has its own place and tilt, the knee is a hinge in line with the toes.
import * as THREE from 'three';
import { rig, X, Y, L1, L2, channels } from '../standing/solve.mjs';
const V = THREE.Vector3, Q = THREE.Quaternion, M4 = THREE.Matrix4, D = 180 / Math.PI, H = n => rig.H[rig.bi[n]];
const basis = (d, ax) => { const x = ax.clone().addScaledVector(d, -ax.dot(d)).normalize(); return new M4().makeBasis(x, d, new V().crossVectors(x, d)); };
const turnTo = (d0, x0, d1, x1) => new Q().setFromRotationMatrix(basis(d1, x1).multiply(basis(d0, x0).transpose()));
export const footQ = (s, toeOut, pitch) => new Q().setFromAxisAngle(Y, (s === 'L' ? 1 : -1) * toeOut / D).multiply(new Q().setFromAxisAngle(X, pitch / D));
// hipsAt: world place of the pelvis bone, qh its turn; foot: { at: ankle, q, toes: q of the toes, out: way the knee points (deg) }
export function leg(s, hipsAt, qh, foot, prev) {
  const k = s === 'L' ? 1 : -1, Hp = H('thigh' + s).clone().sub(H('hips')).applyQuaternion(qh).add(hipsAt), d = foot.at.clone().sub(Hp), full = d.length(), len = Math.min(full, (L1 + L2) * 0.9995); d.normalize();
  const c = (L1 * L1 - L2 * L2 + len * len) / (2 * len), h = Math.sqrt(Math.max(0, L1 * L1 - c * c)), o = foot.out / D, pole = new V(k * Math.sin(o), foot.up ?? 0, Math.cos(o)); pole.addScaledVector(d, -pole.dot(d)).normalize();
  const kn = Hp.clone().addScaledVector(d, c).addScaledVector(pole, h), hinge = new V().crossVectors(pole, d).normalize(), dt = kn.clone().sub(Hp).normalize(), ds = foot.at.clone().sub(kn).normalize();
  const qT = turnTo(rig.restDir('thigh' + s), X, dt, hinge), qS = turnTo(rig.restDir('shin' + s), X, ds, hinge);
  return { pose: { ['thigh' + s]: channels('thigh' + s, qT, qh, prev?.['thigh' + s]), ['shin' + s]: channels('shin' + s, qS, qT, prev?.['shin' + s]), ['foot' + s]: channels('foot' + s, foot.q, qS, prev?.['foot' + s]), ...(foot.toes ? { ['toes' + s]: channels('toes' + s, foot.toes, foot.q, prev?.['toes' + s]) } : {}) },
    knee: kn, hip: Hp, reach: full / (L1 + L2), bend: 180 - Math.acos(Math.max(-1, Math.min(1, (L1 * L1 + L2 * L2 - len * len) / (2 * L1 * L2)))) * D, thigh: Math.atan2(kn.z - Hp.z, Hp.y - kn.y) * D, shin: Math.atan2(kn.z - foot.at.z, kn.y - foot.at.y) * D };
}
