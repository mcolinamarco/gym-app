// Triceps pushdown with a short straight bar: upper arms stay close to the sides, the elbows straighten all the way.
// Angles and tempo measured from Renaissance Periodization's demonstration (youtube.com/shorts/6Fzep104f0s); see tools/solve-cable.mjs.
import * as THREE from 'three';
import { cableExercise, Tube, cable, gate, rod, mean } from '../cable-common.js';
import { T } from './table.js';
const V = THREE.Vector3, P = new V(...T.pulley[0]), HOOK = 0.035;
export default cableExercise({
  T, tempo: [['Top', 0.35], ['Push down', 0.7], ['Hold', 0.55], ['Return', 1.6]], grip: 'bar28', r: 0.014,
  id: 'triceps-pushdown-bar', name: 'Triceps pushdown', style: 'Straight bar', note: 'Measured from Renaissance Periodization',
  aria: '3D figure for the triceps pushdown with a straight bar. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Triceps', 1], ['Forearms', .3]],
  weights: { triL: 1, triR: 1, fflexL: .3, fflexR: .3, latL: .15, latR: .15 },
  camera: { pos: [3.8, 1.6, 3.6], target: [0, 1.05, 0.2], minDistance: 0.8, orbit: { r: 5.2, y: 1.5, cz: 0.2 } },
  build(mat, T) {
    const g = new THREE.Group(), b = new THREE.Group(), line = cable(g, mat, T.pulley[0]); g.add(b);
    const bar = new Tube(mat, 0.014, 2, 20).set([new V(-.25, 0, 0), new V(.25, 0, 0)]); b.add(bar); const hook = rod(b, mat, [0, 0, 0], [0, HOOK, 0], 0.01); hook.name = 'hook';
    gate(g, mat, T.pulley[0], P.z + .5);
    return { placed: [g], move(f) { const m = mean(f), d = P.clone().sub(m).normalize(); b.position.copy(m); hook.position.copy(d).multiplyScalar(HOOK / 2); hook.quaternion.setFromUnitVectors(new V(0, 1, 0), d); m.addScaledVector(d, HOOK); line.set(m); } };
  },
});
