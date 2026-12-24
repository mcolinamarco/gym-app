// Cable crunch: kneeling with the back to a high pulley, rope over the shoulders and held at the chin; the back rounds down while
// the hips ease back over the heels. Angles and tempo measured from Renaissance Periodization (youtube.com/watch?v=6GMKPQVERzw);
// see tools/solve-abs.mjs.
import * as THREE from 'three';
import { cableExercise, cable, gate, ball, Tube, ROPE } from '../cable-common.js';
import { curling } from '../ab-common.js';
import { T } from './table.js';
const V = THREE.Vector3, P = new V(...T.pulley), TT = { ...T, pulley: [T.pulley] };
// the rope lies the same way on the chest all through the rep: points on the left strand in the chest's modelled frame, knot last
const NAPE = [[0.088, 1.545, 0.1], [0.098, 1.575, 0.04], [0.085, 1.6, -0.03]], KNOT = [0, 1.63, -0.12];
const base = cableExercise({
  T: TT, tempo: [['Top', 0.6], ['Crunch down', 1.2], ['Bottom', 0.6], ['Return', 1.2]], grip: 'bar28', r: ROPE.r, half: 0.06, R: 0.024,
  id: 'cable-crunch', name: 'Cable crunch', style: 'Rope, kneeling', note: 'Measured from Renaissance Periodization',
  aria: '3D figure for the kneeling cable crunch. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Abs', 1], ['Obliques', .5], ['Grip', .25]],
  weights: { abs1: 1, abs2: 1, abs3: 1, oblL: .5, oblR: .5, fflexL: .25, fflexR: .25 },
  camera: { pos: [3.7, 1.3, 2.6], target: [0, 0.8, 0], minDistance: 0.8, orbit: { r: 5.2, y: 1.3, cz: 0 } },
  build(mat, T) {
    const g = new THREE.Group(), line = cable(g, mat, T.pulley[0]), knot = ball(g, mat, 0.021), tubes = {}, ends = {};
    for (const s of ['L', 'R']) { tubes[s] = new Tube(mat, ROPE.r, 46, 14); tubes[s].name = 'rope'; tubes[s].free = 36; g.add(tubes[s]); ends[s] = new THREE.Mesh(new THREE.CylinderGeometry(ROPE.stop, ROPE.stop, 0.034, 24), mat); g.add(ends[s]); }
    const post = new THREE.Group(); gate(post, mat, [0, T.pulley[0][1], -P.z], -P.z + .5); post.rotation.y = Math.PI; g.add(post);
    return { placed: [g], tubes, move(f) {
      const M = parts.chest(), k = new V(...KNOT).applyMatrix4(M); knot.position.copy(k); line.set(k); parts.knot = k;
      for (const s of ['L', 'R']) { const m = s === 'L' ? 1 : -1, c = new V(...f['h' + s]), a = new V(...f['a' + s]).normalize(), i = c.clone().addScaledVector(a, -0.05), way = [k.clone(), ...NAPE.slice().reverse().map(p => new V(p[0] * m, p[1], p[2]).applyMatrix4(M)), c.clone().addScaledVector(a, -0.08), i];
        tubes[s].set([...new THREE.CatmullRomCurve3(way, false, 'centripetal').getPoints(36), ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => i.clone().addScaledVector(a, (0.05 + ROPE.half) * n / 9))]);
        ends[s].position.copy(c).addScaledVector(a, ROPE.half + 0.012); ends[s].quaternion.setFromUnitVectors(new V(0, 1, 0), a); } } };
  },
}), parts = {};
export default curling({ ...base, create(rig, material) {
  parts.chest = () => { const i = rig.bi.chest; return new THREE.Matrix4().multiplyMatrices(rig.bones[i].matrixWorld, rig.skeleton.boneInverses[i]); };
  const inst = base.create(rig, material);
  return { ...inst, // knees, shins and toes on the floor; the cable pulls where the rope meets it, behind the neck
    supports: () => [{ name: 'floor', plane: { p: [0, 0, 0], n: [0, 1, 0] }, parts: /^(foot|toes|shin|thigh)/, need: true }],
    loads: () => [{ name: 'cable', p: parts.knot.toArray(), f: P.clone().sub(parts.knot).normalize().multiplyScalar(T.tension).toArray() }] };
} });
