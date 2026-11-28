// Trap (hex) bar with low handles and bumper plates. New prop for the trap bar deadlift.
// Local frame: origin at the midpoint between the two handle centres, x across, z fore-aft, y up.
// Low handles sit level with the frame and the sleeves, so with 450 mm bumpers on the floor
// the handles are 225 mm high (same height as a barbell, as Alan Thrall says in the video).
// Sizes are judgement for a typical hex bar: handles 60 cm apart (centres), ~29 mm thick;
// 50 mm frame tube; sleeves 42 cm; two 450 mm bumpers per side (~6 cm thick each).
import * as THREE from 'three';
export const TRAP = {
  gx: 0.30, hr: 0.0145, hz: 0.215,          // handle centre x, radius, half length (front-back)
  tr: 0.025,                                 // frame tube radius
  sx: 0.50, fz: 0.30, fx: 0.22,              // side vertex x (sleeve root); front/back edge z and half width
  sleeveL: 0.42, sleeveR: 0.025, collarR: 0.035,
  plateR: 0.225, plateT: 0.06, plates: 2, plate0: 0.54,
};
function tube(g, material, a, b, r) {
  const d = b.clone().sub(a), m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 20), material);
  m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); g.add(m); return m;
}
export function hexPoints() {
  const T = TRAP, V = (x, z) => new THREE.Vector3(x, 0, z);
  return [V(T.sx, 0), V(T.fx, T.fz), V(-T.fx, T.fz), V(-T.sx, 0), V(-T.fx, -T.fz), V(T.fx, -T.fz)];
}
export function makeTrapBar(material) {
  const g = new THREE.Group(), T = TRAP, hp = hexPoints();
  for (let i = 0; i < 6; i++) tube(g, material, hp[i], hp[(i + 1) % 6], T.tr);
  for (const s of [-1, 1]) {
    tube(g, material, new THREE.Vector3(s * T.gx, 0, -handleEnd()), new THREE.Vector3(s * T.gx, 0, handleEnd()), T.hr);     // handle
    tube(g, material, new THREE.Vector3(s * T.sx, 0, 0), new THREE.Vector3(s * (T.sx + T.sleeveL), 0, 0), T.sleeveR);      // sleeve
    tube(g, material, new THREE.Vector3(s * (T.plate0 - 0.02), 0, 0), new THREE.Vector3(s * (T.plate0 - 0.005), 0, 0), T.collarR);
    for (let k = 0; k < T.plates; k++) { const x0 = T.plate0 + k * (T.plateT + 0.002);
      tube(g, material, new THREE.Vector3(s * x0, 0, 0), new THREE.Vector3(s * (x0 + T.plateT), 0, 0), T.plateR); }
  }
  return g;
}
// handle runs between the front and back angled frame tubes
export function handleEnd() { const T = TRAP; return T.fz * (T.sx - T.gx) / (T.sx - T.fx); }
function segDist(p, a, b) { const ab = b.clone().sub(a), t = Math.max(0, Math.min(1, p.clone().sub(a).dot(ab) / ab.lengthSq())); return p.distanceTo(a.clone().add(ab.multiplyScalar(t))); }
// point in the bar's local frame: which part is it inside (or null)? skipHandles leaves the handles out (hands hold them).
export function insideTrapBar(l, skipHandles = false) {
  const T = TRAP, hp = hexPoints(), ax = Math.abs(l.x);
  for (let i = 0; i < 6; i++) if (segDist(l, hp[i], hp[(i + 1) % 6]) < T.tr) return 'frame';
  const r = Math.hypot(l.y, l.z);
  if (!skipHandles && Math.abs(ax - T.gx) < T.hr * 3 && Math.hypot(ax - T.gx, l.y) < T.hr && Math.abs(l.z) <= handleEnd()) return 'handle';
  if (ax >= T.sx && ax <= T.sx + T.sleeveL && r < T.sleeveR) return 'sleeve';
  const p1 = T.plate0 + T.plates * (T.plateT + 0.002);
  if (ax >= T.plate0 && ax <= p1 && r < T.plateR) return 'plate';
  return null;
}
