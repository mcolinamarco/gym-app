// Pull-up: overhand grip a little wider than the shoulders, from a full hang to chin over the bar.
// Angles measured from Jeff Nippard's pull-up video (youtube.com/watch?v=Hdc7Mw6BIEE): front view 1:39, rear view 5:36; see tools/solve-cable.mjs.
import * as THREE from 'three';
import { cableExercise, Tube, beam, box } from '../cable-common.js';
import { T } from './table.js';
const V = THREE.Vector3;
export default cableExercise({
  T, tempo: [['Hang', 0.4], ['Pull', 1.1], ['Top', 0.6], ['Lower', 1.8]], grip: 'db32', r: 0.016,
  id: 'pull-up', name: 'Pull-up', style: 'Overhand grip', note: 'Measured from Jeff Nippard',
  aria: '3D figure for the pull-up. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Lats', 1], ['Middle back', .6], ['Biceps, rear shoulder', .5], ['Abs', .3]],
  weights: { latL: 1, latR: 1, midback: .6, bicL: .55, bicR: .55, deltrL: .45, deltrR: .45, fflexL: .35, fflexR: .35, abs1: .3, abs2: .3, abs3: .3 },
  camera: { pos: [-3.4, 1.9, -4.2], target: [0, 1.4, 0], minDistance: 0.8, orbit: { r: 5.6, y: 1.7, cz: 0 } },
  build(mat, T) {
    const g = new THREE.Group(), [, y, z] = T.frames[0].hL, w = 0.72; g.add(new Tube(mat, 0.016, 2, 20).set([new V(-w, y, z), new V(w, y, z)]));
    for (const s of [-1, 1]) { beam(g, mat, [s * w, 0, z], [s * w, y + .08, z], 0.06); box(g, mat, [0.07, 0.05, 0.9], [s * w, 0.025, z]); }
    return { placed: [g] };
  },
});
