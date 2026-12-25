// 45-degree leg press: a sled with a foot plate, loaded with bumper plates, running on two rails.
import * as THREE from 'three';
import { makeCreate, beam, box, handles, pad, rod, repLength } from '../leg-machines.js';
import { T } from './table.js';
import { M } from './measured.js';
const V = THREE.Vector3;
export function build(mat, T, rig, FEET = -0.07) { // FEET: where the plate's middle is from the feet; it sits low so the feet land above its middle, as in the video
  const g = new THREE.Group(), sled = new THREE.Group(), [seat, back] = T.pads, n = new V(...T.sole.n), dir = new V(...T.sole.dir), c = new V(...T.sole.c), up = new V().crossVectors(new V(1, 0, 0), n), travel = -T.frames.at(-1).slide[0];
  pad(g, mat, seat); pad(g, mat, back);
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.02, 0.46), mat); plate.position.copy(c).addScaledVector(n, -0.0106).addScaledVector(up, FEET); plate.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new V(1, 0, 0), n, up)); sled.add(plate);
  const hub = c.clone().addScaledVector(n, -0.14).addScaledVector(up, FEET), rail = s => u => [s * 0.42, ...hub.clone().addScaledVector(dir, u).toArray().slice(1)];
  for (const s of [-1, 1]) { beam(sled, mat, [s * 0.25, ...c.clone().addScaledVector(n, -0.03).addScaledVector(up, FEET).toArray().slice(1)], [s * 0.25, ...hub.toArray().slice(1)], 0.05);
    for (const [u, r] of [[0, 0.17]]) for (const e of [0, 1]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.045, 48), mat); m.rotation.z = Math.PI / 2; m.position.set(s * (0.52 + e * 0.05), hub.y, hub.z); sled.add(m); }
    const lo = rail(s)(-travel - 0.12), hi = rail(s)(0.22); beam(g, mat, lo, hi, 0.05); const k = Math.max(0, (lo[1] - 0.05) / dir.y); beam(g, mat, lo, [lo[0], 0.05, lo[2] - k * dir.z], 0.05); beam(g, mat, hi, [hi[0], 0.05, hi[2] + 0.06], 0.05); beam(g, mat, [s * 0.42, 0.025, seat.c[2] - 0.75], [s * 0.42, 0.025, hi[2] + 0.12], 0.05); }
  rod(sled, mat, [-0.68, hub.y, hub.z], [0.68, hub.y, hub.z], 0.025);
  const at = (p, u) => new V(...p.c).addScaledVector(new V(...p.n), -p.half[1] - 0.025).addScaledVector(new V(...p.t), u).toArray(), top = at(back, 0.28), low = at(back, -0.3), hiZ = rail(1)(0.22)[2];
  beam(g, mat, top, low); beam(g, mat, top, [0, 0.05, top[2] - 0.05]); beam(g, mat, low, [0, 0.05, low[2]]); for (const z of [top[2] - 0.05, low[2], hiZ + 0.06]) box(g, mat, [0.89, 0.05, 0.06], [0, 0.025, z]);
  handles(g, mat, T, (p, a, k) => { const e = p.clone().addScaledVector(a, -0.075); rod(g, mat, e.toArray(), [k * 0.1, e.y - 0.09, e.z], 0.014); });
  return { placed: [g, sled], move(f) { sled.position.copy(dir).multiplyScalar(f.slide[0]); } };
}
export default {
  id: 'leg-press', name: 'Leg press', style: '45-degree sled', note: M.note,
  aria: '3D figure for the 45-degree leg press. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Quadriceps', 1], ['Glutes', .6], ['Inner thigh', .4]], weights: { rfL: .6, rfR: .6, vlL: 1, vlR: 1, vmL: 1, vmR: 1, gmaxL: .6, gmaxR: .6, addL: .4, addR: .4 },
  curl: 0.55, grip: M.gripArg, length: repLength(M.tempo), tempo: M.tempo,
  camera: { pos: [4.1, 1.7, 2.6], target: [0, 0.75, 0.3], minDistance: 0.8, orbit: { r: 4.7, y: 1.4, cz: 0.3 } }, load: 'Plates on the sled',
  create: makeCreate({ T, tempo: M.tempo, grip: M.grip, build }),
};
