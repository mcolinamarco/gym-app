// Face pull with a rope from a low pulley: arms long in front, then elbows high and wide with the hands beside the head.
// Angles and tempo measured from Renaissance Periodization's demonstration (youtube.com/shorts/-MODnZdnmAQ); see tools/solve-cable.mjs.
import * as THREE from 'three';
import { cableExercise, cable, lowPost, rope } from '../cable-common.js';
import { T } from './table.js';
const V = THREE.Vector3, P = new V(...T.pulley[0]);
T.extra = ['k'];
export default cableExercise({
  T, tempo: [['Reach', 0.3], ['Pull', 0.65], ['Hold', 0.55], ['Return', 1.0]], grip: 'bar28', r: 0.0135, half: 0.06, R: 0.024,
  id: 'face-pull', name: 'Face pull', style: 'Rope, low pulley', note: 'Measured from Renaissance Periodization',
  aria: '3D figure for the face pull. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Rear and side shoulder', 1], ['Middle back, upper traps', .75], ['Biceps', .3]],
  weights: { deltrL: 1, deltrR: 1, deltsL: .7, deltsR: .7, midback: .75, trap: .7, bicL: .3, bicR: .3 },
  camera: { pos: [3.9, 1.7, 3.2], target: [0, 1.1, 0.4], minDistance: 0.8, orbit: { r: 5.4, y: 1.6, cz: 0.4 } },
  build(mat, T) {
    const g = new THREE.Group(), line = cable(g, mat, T.pulley[0]), r = rope(g, mat);
    lowPost(g, mat, T.pulley[0]);
    return { placed: [g], move(f) { const k = new V(...f.k); r.set(k, f, P.clone().sub(k).normalize()); line.set(k); } };
  },
});
