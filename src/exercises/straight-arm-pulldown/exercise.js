// Straight-arm pulldown: long bar on a high cable, from arms overhead with the hips hinged to the bar at the thighs, standing taller.
// Angles and tempo measured from Renaissance Periodization (youtube.com/watch?v=G9uNaXGTJ4w), trunk and arm path checked
// against Scott Herman's side view (youtube.com/watch?v=AjCCGN2tU3Q); see tools/solve-cable-more.mjs.
import * as THREE from 'three';
import { cableExercise, Tube, cable, gate, rod, mean } from '../cable-common.js';
import { T } from './table.js';
const V = THREE.Vector3, P = new V(...T.pulley[0]), HOOK = 0.04, Y = new V(0, 1, 0);
export default cableExercise({
  T, tempo: [['Arms up', 0.5], ['Pull down', 0.9], ['Hold', 0.7], ['Return', 1.3]], grip: 'bar28', r: 0.014,
  id: 'straight-arm-pulldown', name: 'Straight-arm pulldown', style: 'Long bar', note: 'Measured from Renaissance Periodization',
  aria: '3D figure for the straight-arm pulldown. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Lats', 1], ['Rear shoulder', .4], ['Triceps', .35], ['Abs', .3]],
  weights: { latL: 1, latR: 1, deltrL: .4, deltrR: .4, triL: .35, triR: .35, abs1: .3, abs2: .3, abs3: .3 },
  camera: { pos: [3.8, 1.6, 3.6], target: [0, 1.1, 0.2], minDistance: 0.8, orbit: { r: 5.4, y: 1.5, cz: 0.2 } },
  build(mat, T) {
    // straight under the hands, the ends bent away from the cable
    const g = new THREE.Group(), b = new THREE.Group(), line = cable(g, mat, T.pulley[0]), half = [[0, 0], [.2, 0], [.36, 0], [.385, -.006], [.41, -.018], [.54, -.088]].map(([x, y]) => new V(x, y, 0)); g.add(b);
    const pts = new THREE.CatmullRomCurve3([...half.slice(1).reverse().map(p => new V(-p.x, p.y, 0)), ...half], false, 'centripetal').getPoints(90);
    b.add(new Tube(mat, 0.014, pts.length, 20).set(pts)); rod(b, mat, [0, 0, 0], [0, HOOK, 0], 0.01).name = 'hook';
    gate(g, mat, T.pulley[0], P.z + .5, 0.7);
    return { placed: [g], move(f) { const m = mean(f), d = P.clone().sub(m).normalize(); b.position.copy(m); b.quaternion.setFromUnitVectors(Y, d); line.set(m.addScaledVector(d, HOOK)); } };
  },
});
