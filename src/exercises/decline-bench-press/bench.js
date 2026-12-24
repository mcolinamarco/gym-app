// Decline bench: one sloping pad, a roller under the knees and one in front of the ankles on a post. Sizes follow a common
// gym bench (judgement); the slope and the rollers' places come from table.js, where the body touches them.
import * as THREE from 'three';
const V = THREE.Vector3, PAD = 0.075, W = 0.14, LEN = 1.18;
// B: { seatTop: height of the pad's face at z = 0, tilt (negative: head low), seatFront }
export function padBlock(B) {
  const a = -B.tilt * Math.PI / 180, up = [Math.sin(a), Math.cos(a)], n = [Math.cos(a), -Math.sin(a)], s = B.seatFront / Math.cos(a) - LEN / 2; // [y, z]
  return { name: 'bench', c: [0, B.seatTop + up[0] * s - n[0] * PAD / 2, up[1] * s - n[1] * PAD / 2], half: [W, PAD / 2, LEN / 2], q: [Math.sin(-a / 2), 0, 0, Math.cos(a / 2)] };
}
export function makeDeclineBench(material, T) {
  const g = new THREE.Group(), pad = padBlock(T.bench), a = -T.bench.tilt * Math.PI / 180, [knee, foot] = T.rolls;
  const box = (w, h, d, p, q) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material); m.position.set(...p); if (q) m.quaternion.set(...q); g.add(m); };
  const beam = (p, q, w = 0.05) => { const A = new V(...p), d = new V(...q).sub(A), m = new THREE.Mesh(new THREE.BoxGeometry(w, w, d.length()), material); m.position.copy(A).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(new V(0, 0, 1), d.normalize()); g.add(m); };
  const under = (s, d = PAD / 2 + 0.025) => [0, pad.c[1] + Math.sin(a) * s - Math.cos(a) * d, pad.c[2] + Math.cos(a) * s + Math.sin(a) * d]; // a point s along the pad, d below its middle
  box(pad.half[0] * 2, PAD, LEN, pad.c, pad.q);
  const rear = under(-0.45), front = under(0.44), zr = rear[2], zf = front[2], end = Math.max(foot.p[2], zf) + 0.02;
  beam(under(-0.5), under(0.5)); beam([0, 0.03, zr], rear); beam([0, 0.03, zf], front); beam([0, 0.07, zr], [0, 0.07, end]);
  box(0.5, 0.05, 0.07, [0, 0.025, zr]); box(0.5, 0.05, 0.07, [0, 0.025, end]);
  beam([0, 0.07, knee.p[2]], [0, knee.p[1], knee.p[2]], 0.04); beam([0, 0.07, foot.p[2]], [0, foot.p[1], foot.p[2]], 0.04); // roller posts, between the legs
  for (const r of T.rolls) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r.r, r.r, 2 * r.half, 32), material); m.rotation.z = Math.PI / 2; m.position.set(...r.p); g.add(m); }
  return g;
}
