// Triceps pushdown with a rope: thumbs up at the top, the rope's ends pulled apart as the elbows straighten.
// Angles and tempo measured from Renaissance Periodization's demonstration (youtube.com/shorts/-xa-6cQaZKY); see tools/solve-cable.mjs.
import * as THREE from 'three';
import { cableExercise, cable, gate, rope } from '../cable-common.js';
import { T } from './table.js';
const V = THREE.Vector3, P = new V(...T.pulley[0]);
T.extra = ['k'];
export default cableExercise({
  T, tempo: [['Top', 0.3], ['Push down', 0.7], ['Hold', 0.65], ['Return', 1.35]], grip: 'bar28', r: 0.0135, half: 0.06, R: 0.024,
  id: 'triceps-pushdown-rope', name: 'Triceps pushdown', style: 'Rope', note: 'Measured from Renaissance Periodization',
  aria: '3D figure for the triceps pushdown with a rope. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Triceps', 1], ['Forearms', .3]],
  weights: { triL: 1, triR: 1, fflexL: .3, fflexR: .3, latL: .15, latR: .15 },
  camera: { pos: [3.8, 1.6, 3.6], target: [0, 1.05, 0.2], minDistance: 0.8, orbit: { r: 5.2, y: 1.5, cz: 0.2 } },
  build(mat, T) {
    const g = new THREE.Group(), line = cable(g, mat, T.pulley[0]), r = rope(g, mat);
    gate(g, mat, T.pulley[0], P.z + .5);
    return { placed: [g], move(f) { const k = new V(...f.k); r.set(k, f, P.clone().sub(k).normalize()); line.set(k); } };
  },
});
