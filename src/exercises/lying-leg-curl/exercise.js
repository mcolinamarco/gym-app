// Lying leg curl machine.
import * as THREE from 'three';
import { makeCreate, beam, box, handles, pad, rod, shinPush, stack, repLength } from '../leg-machines.js';
import { T } from './table.js';
import { M } from './measured.js';
export function build(mat, T) {
  const g = new THREE.Group(), [chest, thigh] = T.pads, st = stack(mat, -0.62, T.knee[2] + 0.1), zk = T.knee[2], yk = T.knee[1], under = (p, u) => new THREE.Vector3(...p.c).addScaledVector(new THREE.Vector3(...p.n), -p.half[1] - 0.025).addScaledVector(new THREE.Vector3(...p.t), u).toArray();
  pad(g, mat, chest); pad(g, mat, thigh);
  beam(g, mat, under(chest, -0.2), under(chest, 0.2)); beam(g, mat, under(thigh, -0.14), under(thigh, 0.12)); beam(g, mat, under(chest, 0.2), under(thigh, -0.14));
  const a = under(chest, -0.1), b = under(thigh, 0.05); beam(g, mat, a, [0, 0.03, a[2] + 0.06], 0.06); beam(g, mat, b, [0, 0.03, b[2]], 0.06); box(g, mat, [0.07, 0.05, a[2] - b[2] + 0.2], [0, 0.025, (a[2] + b[2]) / 2 + 0.03]); for (const z of [a[2] + 0.1, b[2] - 0.05]) box(g, mat, [0.55, 0.05, 0.07], [0, 0.025, z]);
  handles(g, mat, T, (p, d) => { const e = p.clone().addScaledVector(d, 0.075); rod(g, mat, e.toArray(), [0, e.y, e.z], 0.014); }); const h = T.handle.L; beam(g, mat, [0, h.p[1] + h.a[1] * 0.075, h.p[2] + h.a[2] * 0.075], under(chest, -0.15), 0.04);
  rod(g, mat, [-0.27, yk, zk], [-0.6, yk, zk], 0.03); beam(g, mat, [-0.5, yk, zk], [-0.5, 0.05, zk], 0.06); box(g, mat, [0.55, 0.05, 0.07], [-0.27, 0.025, zk]); beam(g, mat, [0, 0.025, zk], [0, 0.025, b[2]], 0.05);
  const lever = new THREE.Group(); g.add(lever); const L = Math.hypot(T.frames[0].shin[1] - yk, T.frames[0].shin[2] - zk); lever.position.set(-0.3, yk, zk); beam(lever, mat, [0, 0, 0], [0, -L, 0], 0.045); rod(lever, mat, [0.04, 0, 0], [-0.05, 0, 0], 0.06); rod(lever, mat, [0, -L, 0], [0.08, -L, 0], 0.018);
  return { placed: [g, st], move(f) { lever.rotation.x = Math.atan2(-(f.shin[2] - zk), -(f.shin[1] - yk)); st.lifted.position.y = 0.0045 * (f.leg[1] - T.frames[0].leg[1]); } };
}
export default {
  id: 'lying-leg-curl', name: 'Lying leg curl', style: 'Machine, both legs', note: M.note,
  aria: '3D figure for the lying leg curl machine. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Hamstrings', 1], ['Calf muscles (help)', .35]], weights: { hamL: 1, hamR: 1, gastmL: .35, gastmR: .35, gastlL: .35, gastlR: .35 },
  curl: 0.55, grip: M.gripArg, length: repLength(M.tempo), tempo: M.tempo,
  camera: { pos: [3.6, 1.7, -2.0], target: [0, 0.75, 0], minDistance: 0.8, orbit: { r: 4.4, y: 1.5, cz: 0 } }, load: 'Weight stack',
  create: makeCreate({ T, tempo: M.tempo, grip: M.grip, build, loads: f => shinPush(f, T, 0.25, 1) }),
};
