// Cable woodchop, high to low, standing with one foot ahead: hips and trunk turn together, two hands on a bar on a high cable.
// Angles and tempo measured from ProForm Physical Therapy (youtube.com/watch?v=jnG8cjO0fMQ); see tools/solve-woodchop.mjs. Machine and bar sizes are judgement.
import * as THREE from 'three';
import { cableExercise, cable, beam, box, wheel, Tube } from '../cable-common.js';
import { spineCurl } from '../../core/spine-curl.js';
import { T } from './table.js';
const V = THREE.Vector3;
const upper = f => new V(...f.hL).addScaledVector(new V(...f.aL).normalize(), T.over), lower = f => new V(...f.hR).addScaledVector(new V(...f.aR).normalize(), T.over);
const base = cableExercise({
  T, tempo: [['High', 0.5], ['Chop', 1.5], ['Low', 0.5], ['Return', 1.6]], grip: 'bar28', r: 0.014,
  id: 'cable-woodchop', name: 'Cable woodchop', style: 'High to low, standing', note: 'Measured from ProForm Physical Therapy',
  aria: '3D figure for the high-to-low cable woodchop. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Obliques', 1], ['Abs', .6], ['Lats', .4], ['Shoulders', .3]],
  weights: { oblL: 1, oblR: 1, abs1: .6, abs2: .6, abs3: .6, latL: .4, latR: .4, deltfL: .3, deltfR: .3 },
  camera: { pos: [-2.6, 1.6, 3.9], target: [0.15, 1.05, 0.1], minDistance: 0.8, orbit: { r: 5.0, y: 1.5, cz: 0.1 } },
  build(mat, T) {
    const g = new THREE.Group(), [x, y, z] = T.pulley[0], bar = new Tube(mat, 0.014, 2, 20), line = cable(g, mat, T.pulley[0]); g.add(bar);
    beam(g, mat, [x + 0.3, 0, z], [x + 0.3, y + 0.1, z], 0.08); box(g, mat, [0.5, 0.05, 0.6], [x + 0.4, 0.025, z]); beam(g, mat, [x + 0.3, y + 0.1, z], [x, y + 0.1, z], 0.05); wheel(g, mat, [x + 0.045, y + 0.04, z], [0, 0, 1]);
    return { placed: [g], move(f) { bar.set([lower(f), upper(f)]); line.set(upper(f)); } };
  },
});
export default {
  ...base, prepareRig: rig => { base.prepareRig(rig); spineCurl(rig); },
  create(rig, material) { const inst = base.create(rig, material), pull = new V();
    const at = () => { const c = new V(...inst.handles('L').p), a = new V(...inst.handles('L').a); return c.addScaledVector(a.normalize(), T.over); };
    return { ...inst, loads: () => { const p = at(); return [{ name: 'cable', p: p.toArray(), f: pull.set(...T.pulley[0]).sub(p).normalize().multiplyScalar(T.tension).toArray() }]; } }; },
};
