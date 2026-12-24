// Shoulders that lift (shrug) and pull back or spread, set per keyframe. The shared rig lifts the collarbone only when the arm
// goes up; here an exercise can raise the whole shoulder with the arm hanging, or raise it further at the top of a press.
// Turn it on with  prepareRig: rig => shoulderLift(rig)  and put the amount in the pose, next to the bones:
//     pose.shoulders = { x: lift, z: back }     radians the collarbone turns: x + = up, z + = pulled back
// so keyframes blend it and every check sees it. The body itself is unchanged, and other exercises are untouched.
//
// Range: the collarbone lifts up to about 45 degrees and drops about 10 (Neumann, Kinesiology of the Musculoskeletal System,
// 2010). That is the end of a textbook range, so this stops at 30; what the arm itself already lifts counts toward it.
import * as THREE from 'three';
import { blades } from './shoulder-blades.js';
const R = Math.PI / 180, Z = new THREE.Vector3(0, 0, 1);
export const LIFT_MAX = 30, DROP_MAX = 10;
// The upper trapezius shortens as it lifts the shoulder and bunches up beside the neck; without that the skin between the neck
// and a lifted shoulder sags into a hollow. BUNCH = how far it rises (metres) at a lift of 20 degrees: judgement, set so that the
// line from the neck to the shoulder stays as straight as in the video.
// The skin of the armpit is drawn up with the shoulder too, about half as far (PIT = its hollow on the modelled body).
const PIT = [0.198, 1.375, -0.02], BUNCH = 0.034, ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function trapezius(rig) {
  const { pos, nv } = rig.d, n = rig.geo.attributes.normal.array, out = [], S = rig.H[rig.bi.upperarmL], N = rig.H[rig.bi.neck];
  for (let i = 0; i < nv; i++) { if (!/^(chest|neck|upperarm)/.test(rig.names[rig.dom[i]])) continue; const u = Math.abs(pos[i * 3]) / S.x, y = pos[i * 3 + 1], pit = 0.5 * (1 - ss(0.3, 1, Math.hypot(Math.abs(pos[i * 3]) - PIT[0], y - PIT[1], pos[i * 3 + 2] - PIT[2]) / 0.07));
    const w = pit + ss(0.12, 0.42, u) * (1 - ss(0.55, 1.0, u)) * ss(-0.35, 0.55, n[i * 3 + 1]) * ss(S.y - 0.06, S.y + 0.02, y) * (1 - ss(N.y + 0.02, N.y + 0.1, y)); if (w > 0.002) out.push([i, w, pos[i * 3 + 1]]); }
  return out;
}
export function shoulderLift(rig) {
  if (rig.shoulderLift !== undefined) return; blades(rig); rig.shoulderLift = 0; const trap = trapezius(rig); let bunched = 0;
  const bunch = () => { const h = BUNCH * Math.max(0, Math.min(LIFT_MAX, rig.shoulderLift)) / 20; if (h === bunched) return; bunched = h; const a = rig.geo.attributes.position;
    for (const [i, w, y] of trap) a.array[i * 3 + 1] = rig.smooth.rest[i * 3 + 1] = y + h * w; a.needsUpdate = true; };
  const own = rig.collarTurn.bind(rig), apply = rig.apply.bind(rig);
  rig.collarTurn = (s, dir) => {
    const q = own(s, dir), k = s === 'L' ? 1 : -1, c = rig.collar[s], along = rig.H[rig.bi['upperarm' + s]].clone().sub(c.at).normalize();
    const now = (Math.asin(along.clone().applyQuaternion(q).y) - Math.asin(along.y)) / R, add = Math.max(-DROP_MAX, Math.min(LIFT_MAX, now + rig.shoulderLift)) - now;
    return new THREE.Quaternion().setFromAxisAngle(Z, k * add * R).multiply(q);
  };
  rig.apply = (pose = {}, ...rest) => { rig.shoulderLift = (pose.shoulders?.x || 0) / R; rig.blades = (pose.shoulders?.z || 0) / R; bunch(); return apply(pose, ...rest); };
}
