// The heavier round dumbbell of the pullover (about 20 kg; sizes read off the OPEX clip, to about 1 cm), handle along local y.
import * as THREE from 'three';
export const PDB = { R: 0.085, head: 0.055, handle: 0.13, hr: 0.016 };
export function makePulloverDumbbell(material) {
  const g = new THREE.Group(), cyl = (r, h, y, n = 48) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, n), material); m.position.y = y; g.add(m); };
  cyl(PDB.hr, PDB.handle + 0.01, 0, 24); for (const s of [-1, 1]) { cyl(PDB.R, PDB.head, s * (PDB.handle + PDB.head) / 2); cyl(0.03, 0.006, s * (PDB.handle / 2 + PDB.head + 0.003), 32); }
  return g;
}
// how deep a point (in the dumbbell's own frame) is inside it, 0 if outside
export function insidePDB(l) {
  const r = Math.hypot(l.x, l.z), y = Math.abs(l.y), h = PDB.handle / 2;
  if (y <= h) return Math.max(0, PDB.hr - r); return Math.max(0, Math.min(PDB.R - r, y - h, h + PDB.head - y));
}
