// Same hand as in the push-up (branch bench-pushup, src/exercises/push-up/); keep one copy once both are in the app.
// The hand planted on the floor: palm down, fingers spread as modelled and each joint bent until its skin meets the floor
// (angles in hand-data.js, made by tools/solve-floor-hand.mjs). Works for either side; the right hand mirrors the left.
import * as THREE from 'three';
const V = THREE.Vector3, Q = THREE.Quaternion, R = Math.PI / 180;
// bend[f] = [knuckle, middle, end] degrees toward the palm; thumb = degrees away from the index finger; lift = degrees off the palm side
export function floorHand(rig, s, { bend, thumb, lift }) {
  const pn = rig.palmNormal(s), q = {}, H = n => rig.H[rig.bi[n + s]];
  for (let f = 2; f <= 5; f++) {
    const d1 = rig.restDir(`f${f}1${s}`), flat = d1.clone().addScaledVector(pn, -d1.dot(pn)).normalize(), ax = new V().crossVectors(flat, pn).normalize(); let C = new Q(), a = 0;
    for (let j = 1; j <= 3; j++) { a += bend[f][j - 1] * R; const n = `f${f}${j}`, d = (j < 3 ? H(`f${f}${j + 1}`) : rig.T[rig.bi[n + s]]).clone().sub(H(n)).normalize();
      const N = new Q().setFromUnitVectors(d, flat.clone().applyAxisAngle(ax, a)); q[n] = C.clone().invert().multiply(N).toArray(); C = N; }
  }
  const t = rig.restDir('f11' + s), i = rig.restDir('f21' + s), out = pn.clone(); if (t.clone().applyAxisAngle(out, 0.1).angleTo(i) < t.angleTo(i)) out.negate();
  const tx = new V().crossVectors(pn, t).normalize();
  q.f11 = new Q().setFromAxisAngle(out, thumb * R).multiply(new Q().setFromAxisAngle(tx, lift[0] * R)).toArray(); q.f12 = new Q().setFromAxisAngle(tx, lift[1] * R).toArray(); q.f13 = new Q().setFromAxisAngle(tx, lift[2] * R).toArray();
  return { q };
}
