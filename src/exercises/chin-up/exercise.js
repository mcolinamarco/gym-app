// Chin-up: underhand grip about shoulder width, from a full hang to the chin over the bar.
// Angles measured from Renaissance Periodization's underhand pull-up (youtube.com/watch?v=9JC1EwqezGY), body lean checked
// against a side view (youtube.com/watch?v=heWTxkpINeA); see tools/solve-cable-more.mjs.
import * as THREE from 'three';
import { cableExercise, Tube, beam, box } from '../cable-common.js';
import { T } from './table.js';
const V = THREE.Vector3;
export default cableExercise({
  T, tempo: [['Hang', 0.6], ['Pull', 0.9], ['Top', 0.4], ['Lower', 1.4]], grip: 'db32', r: 0.016,
  id: 'chin-up', name: 'Chin-up', style: 'Underhand grip', note: 'Measured from Renaissance Periodization',
  aria: '3D figure for the chin-up. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Lats', 1], ['Biceps', .8], ['Middle back', .5], ['Rear shoulder', .35], ['Abs', .3]],
  weights: { latL: 1, latR: 1, bicL: .8, bicR: .8, midback: .5, deltrL: .35, deltrR: .35, fflexL: .4, fflexR: .4, abs1: .3, abs2: .3, abs3: .3 },
  camera: { pos: [-3.4, 1.9, -4.2], target: [0, 1.4, 0], minDistance: 0.8, orbit: { r: 5.6, y: 1.7, cz: 0 } },
  build(mat, T) {
    // the bar is bent like the station in the clip: the parts under the hands turn their outer ends toward the lifter
    const g = new THREE.Group(), [x, y, z] = T.frames[0].hL, [ax, , az] = T.frames[0].aL, w = 0.72, k = az / ax, IN = 0.08, OUT = 0.09, r = 0.02;
    const at = u => z + (u < x - IN ? -IN : u > x + OUT ? OUT : u - x) * k, soft = u => [-r, -r / 2, 0, r / 2, r].reduce((a, d) => a + at(Math.abs(u + d)), 0) / 5;
    g.add(new Tube(mat, 0.016, 145, 20).set(Array.from({ length: 145 }, (_, i) => { const u = w * (i / 72 - 1); return new V(u, y, soft(u)); })));
    for (const s of [-1, 1]) { beam(g, mat, [s * w, 0, at(w)], [s * w, y + .08, at(w)], 0.06); box(g, mat, [0.07, 0.05, 0.9], [s * w, 0.025, at(w)]); }
    return { placed: [g] };
  },
});
