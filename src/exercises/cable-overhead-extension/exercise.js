// Overhead cable triceps extension with a rope, facing away from a low pulley: elbows high, hands from behind the head to overhead.
// Angles and tempo measured from Renaissance Periodization (youtube.com/watch?v=kqidUIf1eJE); see tools/solve-cable-more.mjs.
import * as THREE from 'three';
import { cableExercise, cable, lowPost, rope } from '../cable-common.js';
import { T } from './table.js';
const V = THREE.Vector3, P = new V(...T.pulley[0]);
T.extra = ['k'];
export default cableExercise({
  T, tempo: [['Hands behind head', 0.7], ['Extend', 0.7], ['Overhead', 0.65], ['Lower', 1.2]], grip: 'bar28', r: 0.0135, half: 0.06, R: 0.024,
  id: 'cable-overhead-extension', name: 'Overhead cable triceps extension', style: 'Rope, facing away', note: 'Measured from Renaissance Periodization',
  aria: '3D figure for the overhead cable triceps extension. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Triceps', 1], ['Forearms', .3], ['Abs', .25]],
  weights: { triL: 1, triR: 1, fflexL: .3, fflexR: .3, abs1: .25, abs2: .25, abs3: .25 },
  camera: { pos: [3.8, 1.8, 3.4], target: [0, 1.15, -0.1], minDistance: 0.8, orbit: { r: 5.6, y: 1.6, cz: -0.1 } },
  build(mat, T) {
    const g = new THREE.Group(), line = cable(g, mat, T.pulley[0]), r = rope(g, mat), post = new THREE.Group();
    lowPost(post, mat, [0, P.y, -P.z]); post.rotation.y = Math.PI; g.add(post);
    return { placed: [g], move(f) { const k = new V(...f.k); r.set(k, f, P.clone().sub(k).normalize()); line.set(k); } };
  },
});
