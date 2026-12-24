// Bench with a seat and a back pad for seated pressing. Sizes follow a common utility bench (judgement); the pads sit where the
// body in table.js touches them.
import * as THREE from 'three';
const V = THREE.Vector3, PAD = 0.075, W = 0.14, BACK = 0.74, SEAT = 0.36;

// the two pads as blocks { name, c, half, q }: recline in degrees from upright, back = distance of the back pad's face, seatTop
export function seatBlocks({ recline, back, seatTop }) {
  const a = recline * Math.PI / 180, n = [Math.sin(a), Math.cos(a)], up = [Math.cos(a), -Math.sin(a)]; // [y, z]
  const s0 = (seatTop + 0.02 - n[0] * back) / up[0], m = s0 + BACK / 2, face = [n[0] * back + up[0] * m, n[1] * back + up[1] * m];
  const zs = n[1] * back + up[1] * s0; // where the back pad meets the seat
  return [
    { name: 'seat', c: [0, seatTop - PAD / 2, zs + SEAT / 2 + 0.01], half: [W, PAD / 2, SEAT / 2] },
    { name: 'back pad', c: [0, face[0] - n[0] * PAD / 2, face[1] - n[1] * PAD / 2], half: [W, BACK / 2, PAD / 2], q: [Math.sin(-a / 2), 0, 0, Math.cos(a / 2)] }];
}
export function makeSeat(material, table) {
  const g = new THREE.Group(), [seat, back] = seatBlocks(table);
  const box = (w, h, d, c, q) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material); m.position.set(...c); if (q) m.quaternion.set(...q); g.add(m); return m; };
  for (const b of [seat, back]) box(b.half[0] * 2, b.half[1] * 2, b.half[2] * 2, b.c, b.q);
  const beam = (p, q, w) => { const A = new V(...p), d = new V(...q).sub(A), m = box(w, w, d.length(), A.clone().addScaledVector(d, .5).toArray()); m.quaternion.setFromUnitVectors(new V(0, 0, 1), d.normalize()); };
  const under = seat.c[1] - PAD / 2, front = seat.c[2] + SEAT / 2 - 0.1, rear = back.c[2] - 0.16, a = table.recline * Math.PI / 180, behind = PAD / 2 + 0.02;
  beam([0, 0.07, front], [0, 0.07, rear], 0.05);                       // floor rail
  beam([0, 0.07, front - 0.02], [0, under, front - 0.02], 0.05);       // seat post
  beam([0, under - 0.025, front], [0, under - 0.025, seat.c[2] - SEAT / 2], 0.05);
  beam([0, 0.07, rear + 0.03], [0, back.c[1] - Math.sin(a) * behind, back.c[2] - Math.cos(a) * behind], 0.05); // strut to the back pad
  box(0.36, 0.05, 0.07, [0, 0.025, front]); box(0.5, 0.05, 0.07, [0, 0.025, rear]);
  return g;
}
