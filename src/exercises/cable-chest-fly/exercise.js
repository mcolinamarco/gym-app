// Standing cable chest fly: split stance between two cables, arms long with a slight elbow bend, hands all the way together.
// Angles and tempo measured from Renaissance Periodization's demonstration (youtube.com/shorts/4mfLHnFL0Uw); see tools/solve-cable.mjs.
import * as THREE from 'three';
import { cableExercise, cable, box, wheel, Loop } from '../cable-common.js';
import { T } from './table.js';
const V = THREE.Vector3, APEX = 0.18;
export default cableExercise({
  T, tempo: [['Stretch', 0.35], ['Squeeze', 0.75], ['Together', 0.75], ['Open', 1.25]], grip: 'db32', r: 0.016,
  id: 'cable-chest-fly', name: 'Standing cable chest fly', style: 'Split stance', note: 'Measured from Renaissance Periodization',
  aria: '3D figure for the standing cable chest fly. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Chest', 1], ['Front shoulder', .55], ['Biceps', .2]],
  weights: { pecL: 1, pecR: 1, deltfL: .55, deltfR: .55, bicL: .2, bicR: .2, abs1: .2 },
  camera: { pos: [2.6, 1.6, 4.9], target: [0, 1.0, 0.15], minDistance: 0.8, orbit: { r: 5.8, y: 1.5, cz: 0.15 } },
  build(mat, T) {
    const g = new THREE.Group(), S = {};
    ['L', 'R'].forEach((s, k) => { const p = T.pulley[k], x = Math.sign(p[0]); S[s] = { p: new V(...p), line: cable(g, mat, p), loop: new Loop(g, mat, 0.016, 0.07) };
      box(g, mat, [0.07, 2.2, 0.07], [p[0] + x * .16, 1.1, p[2]]); box(g, mat, [0.3, 0.05, 0.7], [p[0] + x * .16, 0.025, p[2]]); box(g, mat, [0.1, 0.16, 0.1], [p[0] + x * .16, p[1], p[2]]); wheel(g, mat, [p[0] + x * .03, p[1] - .045, p[2]], [0, 0, 1]); box(g, mat, [0.12, 0.03, 0.03], [p[0] + x * .09, p[1] - .045, p[2]]); });
    return { placed: [g], move(f) { for (const s of ['L', 'R']) { const c = new V(...f['h' + s]), d = S[s].p.clone().sub(c).normalize(), a = c.clone().addScaledVector(d, APEX); S[s].loop.set(c, f['a' + s], a, 0.045); S[s].line.set(a); } } };
  },
});
