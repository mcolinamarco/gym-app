// Props for the standing calf raise: a heavier hex dumbbell (about 22.5 kg, sized by eye from the E3 Rehab video)
// and a plain wall for the support hand. The flat bumper plate is the shared makeFloorPlate.
import * as THREE from 'three';
export const BIGDB = { handle: 0.135, hr: 0.016, head: 0.075, R: 0.08 };
export function makeBigDumbbell(material) {
  const g = new THREE.Group(), D = BIGDB;
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(D.hr, D.hr, D.handle + 0.01, 20), material));
  for (const s of [-1, 1]) {
    const h = new THREE.Mesh(new THREE.CylinderGeometry(D.R, D.R, D.head, 6), material);
    h.position.y = s * (D.handle / 2 + D.head / 2); g.add(h);
    const c = new THREE.Mesh(new THREE.CylinderGeometry(D.hr * 1.7, D.hr * 1.7, 0.012, 20), material);
    c.position.y = s * (D.handle / 2 - 0.004); g.add(c);
  }
  return g;
}
// is a world point inside the dumbbell?
export function insideBigDB(g, p) {
  const l = g.worldToLocal(p.clone()), r = Math.hypot(l.x, l.z), y = Math.abs(l.y), D = BIGDB;
  if (y <= D.handle / 2) return r < D.hr;
  if (y <= D.handle / 2 + D.head) return r < D.R * Math.cos(Math.PI / 6);
  return false;
}
// Wall: a slab whose inner face is the plane x = x0 (the wall stands on the person's right, faces +x).
export const WALL = { t: 0.1, h: 2.1, len: 1.3 };
export function makeWall(material, x0, zc) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(WALL.t, WALL.h, WALL.len), material);
  m.position.set(x0 - WALL.t / 2, WALL.h / 2, zc);
  return m;
}
