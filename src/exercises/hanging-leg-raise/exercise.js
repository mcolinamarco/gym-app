// Hanging leg raise: from a full hang the legs swing up with the knees a little bent and the pelvis curls up after them.
// Angles and tempo measured from Renaissance Periodization (youtube.com/watch?v=7FwGZ8qY5OU), grip width and leg spacing from
// PureGym's front view (youtube.com/watch?v=Yrtvs-nEnk0); see tools/solve-abs.mjs.
import * as THREE from 'three';
import { cableExercise, Tube, beam, box } from '../cable-common.js';
import { curling } from '../ab-common.js';
import { T } from './table.js';
const V = THREE.Vector3;
export default curling(cableExercise({
  T, tempo: [['Hang', 0.8], ['Raise', 0.8], ['Top', 0.3], ['Lower', 1.2]], grip: 'db32', r: 0.016,
  id: 'hanging-leg-raise', name: 'Hanging leg raise', style: 'Knees slightly bent', note: 'Measured from Renaissance Periodization',
  aria: '3D figure for the hanging leg raise. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Abs', 1], ['Obliques', .5], ['Front of the hips', .5], ['Grip', .35]],
  weights: { abs1: 1, abs2: 1, abs3: 1, oblL: .5, oblR: .5, rfL: .5, rfR: .5, fflexL: .35, fflexR: .35, latL: .2, latR: .2 },
  camera: { pos: [4.4, 1.7, 2.6], target: [0, 1.4, 0.1], minDistance: 0.8, orbit: { r: 5.6, y: 1.6, cz: 0.1 } },
  build(mat, T) {
    const g = new THREE.Group(), [, y, z] = T.frames[0].hL, w = 0.72;
    g.add(new Tube(mat, 0.016, 2, 20).set([new V(-w, y, z), new V(w, y, z)]));
    for (const s of [-1, 1]) { beam(g, mat, [s * w, 0, z], [s * w, y + .08, z], 0.06); box(g, mat, [0.07, 0.05, 0.9], [s * w, 0.025, z]); }
    return { placed: [g] };
  },
}));
