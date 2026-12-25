// Inverted row: heels on the floor, legs straight, body in one line, chest pulled to a bar in a rack.
// Angles and tempo measured from E3 Rehab (youtube.com/watch?v=D14prheU1y0); see tools/solve-inverted-row.mjs. Rack sizes are judgement.
import * as THREE from 'three';
import { cableExercise, beam, box, rod } from '../cable-common.js';
import { BAR } from '../../core/props-barbell.js';
import { T } from './table.js';
export default cableExercise({
  T, tempo: [['Hang', 0.4], ['Pull', 1.0], ['Top', 0.3], ['Lower', 1.1]], grip: 'bar28', r: 0.014,
  id: 'inverted-row', name: 'Inverted row', style: 'Bar in a rack, legs straight', note: 'Measured from E3 Rehab',
  aria: '3D figure for the inverted row. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Lats, middle back', 1], ['Rear shoulder', .6], ['Biceps', .6], ['Glutes, lower back', .3]],
  weights: { latL: 1, latR: 1, midback: 1, deltrL: .6, deltrR: .6, bicL: .6, bicR: .6, fflexL: .3, fflexR: .3, gmaxL: .3, gmaxR: .3, erec: .3 },
  camera: { pos: [3.2, 1.7, 2.3], target: [0, 0.6, 0.1], minDistance: 0.8, orbit: { r: 4.2, y: 1.6, cz: 0.1 } },
  build(mat, T) {
    const g = new THREE.Group(), [, y, z] = T.frames[0].hL, w = 0.585, on = BAR.inner, end = BAR.len / 2; // an empty bar, as filmed
    rod(g, mat, [-on, y, z], [on, y, z], BAR.r); for (const s of [-1, 1]) { rod(g, mat, [s * on, y, z], [s * (on + 0.03), y, z], BAR.collarR); rod(g, mat, [s * (on + 0.03), y, z], [s * end, y, z], BAR.sleeveR); }
    // the bar lies on two hooks in front of the uprights, which stand on the head side
    for (const s of [-1, 1]) { const zp = z - 0.075; beam(g, mat, [s * w, 0, zp], [s * w, 1.75, zp], 0.06); box(g, mat, [0.07, 0.05, 0.9], [s * w, 0.025, zp]); box(g, mat, [0.05, 0.02, 0.1], [s * w, y - 0.0245, z + 0.005]); box(g, mat, [0.05, 0.05, 0.012], [s * w, y - 0.0095, z + 0.049]); }
    box(g, mat, [2 * w, 0.05, 0.05], [0, 1.75, z - 0.075]);
    return { placed: [g] };
  },
});
