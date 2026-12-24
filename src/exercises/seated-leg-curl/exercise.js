// Seated leg curl machine.
import * as THREE from 'three';
import { makeCreate, beam, box, handles, pad, rod, shinPush, stack, repLength } from '../leg-machines.js';
import { T } from './table.js';
import { M } from './measured.js';
export function build(mat, T) {
  const g = new THREE.Group(), [seat, back] = T.pads, zk = T.knee[2], yk = T.knee[1], z0 = seat.c[2], y = seat.c[1] - 0.07, st = stack(mat, -0.62, zk - 0.05), tp = T.frames[0]['thigh pad'];
  pad(g, mat, seat); pad(g, mat, back);
  box(g, mat, [0.08, 0.06, seat.half[2] * 2 - 0.06], [0, y - 0.01, z0]); beam(g, mat, [0, y, z0 + 0.02], [0, 0.05, z0 - 0.05], 0.07); beam(g, mat, [0, y, z0 - 0.15], [0, 0.05, z0 - 0.35], 0.06);
  box(g, mat, [0.08, 0.05, 0.55], [0, 0.025, z0 - 0.27]); for (const z of [z0 - 0.52, z0 - 0.05]) box(g, mat, [0.55, 0.05, 0.07], [0, 0.025, z]);
  const b = new THREE.Vector3(...back.c).addScaledVector(new THREE.Vector3(...back.n), -0.06), t = new THREE.Vector3(...back.t); beam(g, mat, b.clone().addScaledVector(t, 0.2).toArray(), b.clone().addScaledVector(t, -back.half[2]).toArray(), 0.05); beam(g, mat, b.clone().addScaledVector(t, -back.half[2]).toArray(), [0, y, z0 - 0.2], 0.05);
  handles(g, mat, T, (p, a, k) => rod(g, mat, [p.x, p.y, p.z + a.z * 0.075], [k * 0.1, y - 0.01, p.z + a.z * 0.075], 0.014));
  rod(g, mat, [-0.27, yk, zk], [-0.6, yk, zk], 0.03); beam(g, mat, [-0.5, yk, zk], [-0.5, 0.05, zk], 0.06); box(g, mat, [0.55, 0.05, 0.07], [-0.27, 0.025, z0 - 0.05]); beam(g, mat, [-0.5, 0.025, zk], [-0.5, 0.025, z0 - 0.05], 0.05);
  beam(g, mat, [-0.42, yk, zk], [-0.42, tp[1], tp[2]], 0.04); rod(g, mat, [-0.42, tp[1], tp[2]], [-0.2, tp[1], tp[2]], 0.018);
  const lever = new THREE.Group(); g.add(lever); const L = Math.hypot(T.frames[0].shin[1] - yk, T.frames[0].shin[2] - zk); lever.position.set(-0.3, yk, zk); beam(lever, mat, [0, 0, 0], [0, -L, 0], 0.045); rod(lever, mat, [0.04, 0, 0], [-0.05, 0, 0], 0.06); rod(lever, mat, [0, -L, 0], [0.08, -L, 0], 0.018);
  return { placed: [g, st], move(f) { lever.rotation.x = Math.atan2(-(f.shin[2] - zk), -(f.shin[1] - yk)); st.lifted.position.y = 0.0045 * (f.leg[1] - T.frames[0].leg[1]); } };
}
export default {
  id: 'seated-leg-curl', name: 'Seated leg curl', style: 'Machine, both legs', note: M.note,
  aria: '3D figure for the seated leg curl machine. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Hamstrings', 1], ['Calf muscles (help)', .35]], weights: { hamL: 1, hamR: 1, gastmL: .35, gastmR: .35, gastlL: .35, gastlR: .35 },
  curl: 0.55, grip: M.gripArg, length: repLength(M.tempo), tempo: M.tempo,
  camera: { pos: [3.6, 1.5, 2.4], target: [0, 0.75, 0.15], minDistance: 0.8, orbit: { r: 4.3, y: 1.3, cz: 0.15 } }, load: 'Weight stack',
  create: makeCreate({ T, tempo: M.tempo, grip: M.grip, build, loads: f => shinPush(f, T, 0.25, 1) }),
};
