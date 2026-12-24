// Shoulder blades pulled back or spread, for presses. The shared rig only draws the collarbone back when the arm goes up to
// the side; a lifter also squeezes the blades together (bench press) or lets them come together on the way down (push-up).
// An exercise turns it on with  prepareRig: rig => blades(rig)  and sets rig.blades (degrees, + = pulled back) before rig.apply.
// The body itself is unchanged: the same collarbone turns a little further.
import * as THREE from 'three';
export function blades(rig) {
  if (rig.blades !== undefined) return; rig.blades = 0; const own = rig.collarTurn.bind(rig), Y = new THREE.Vector3(0, 1, 0);
  rig.collarTurn = (s, dir) => new THREE.Quaternion().setFromAxisAngle(Y, (s === 'L' ? 1 : -1) * rig.blades * Math.PI / 180).multiply(own(s, dir));
}
