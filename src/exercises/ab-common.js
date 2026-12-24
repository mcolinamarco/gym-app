// What the ab exercises share: the back that rounds all the way up (src/core/spine-curl.js), set up on the body for one of them.
import * as THREE from 'three';
import { openHand } from '../core/hand-grip.js';
import { spineCurl } from '../core/spine-curl.js';
export const curling = ex => ({ ...ex, prepareRig: rig => { ex.prepareRig(rig); spineCurl(rig); } });
// an open hand lying on the body: fingers side by side and a little bent, thumb alongside
export function restHand(rig, s) {
  const G = openHand(rig, s, { bend: { 2: 12, 3: 13, 4: 14, 5: 15 }, thumb: -5, lift: 22 }), pn = rig.palmNormal(s), flat = f => { const d = rig.restDir(`f${f}1${s}`); return d.addScaledVector(pn, -d.dot(pn)).normalize(); }, mid = flat(3);
  for (const f of [2, 4, 5]) { const d = flat(f), a = Math.atan2(new THREE.Vector3().crossVectors(d, mid).dot(pn), d.dot(mid)), k = { 2: 0.75, 4: 0.75, 5: 0.7 }[f]; G.q[`f${f}1`] = new THREE.Quaternion().setFromAxisAngle(pn, a * k).multiply(new THREE.Quaternion().fromArray(G.q[`f${f}1`])).toArray(); }
  return G;
}
