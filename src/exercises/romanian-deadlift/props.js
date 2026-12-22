// Romanian deadlift barbell (exercise-specific prop): the same Olympic bar and 450 mm bumpers as the shared
// barbell (src/core/props-barbell.js BAR sizes), without the seated-calf-raise foam pad. One bumper per side.
import * as THREE from 'three';
import { BAR } from '../../core/props-barbell.js';
export function makeRdlBarbell(material) {
  const g = new THREE.Group(); const B = BAR;
  const cyl = (r, l, x) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, 32), material); m.rotation.z = Math.PI / 2; m.position.x = x; g.add(m); return m; };
  cyl(B.r, 2 * B.inner, 0);                                                                          // shaft
  for (const s of [-1, 1]) {
    cyl(B.collarR, 0.03, s * (B.inner + 0.015));                                                       // collar
    cyl(B.sleeveR, B.len / 2 - B.inner - 0.03, s * (B.inner + 0.03 + (B.len / 2 - B.inner - 0.03) / 2)); // sleeve
    cyl(B.plateR, B.plateT, s * (B.inner + 0.03 + B.plateT / 2 + 0.002));                             // bumper
    cyl(0.05, 0.012, s * (B.inner + 0.03 + B.plateT + 0.008));                                        // outer collar clamp
  }
  return g;
}
// point in the barbell's local frame (bar along x): which part is it inside, if any?
export function insideRdlBar(l, skipShaft = false) {
  const B = BAR, r = Math.hypot(l.y, l.z), x = Math.abs(l.x);
  if (!skipShaft && x <= B.inner && r < B.r) return 'shaft';
  const p0 = B.inner + 0.032, p1 = p0 + B.plateT; if (x >= p0 && x <= p1 && r < B.plateR) return 'plate';
  if (x > B.inner && x <= B.len / 2 && r < B.collarR) return 'sleeve';
  return null;
}
