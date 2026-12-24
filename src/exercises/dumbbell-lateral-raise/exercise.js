// Dumbbell lateral raise, standing. Technique and speed: Renaissance Periodization; angles cross-checked with Barbell Logic (front and side).
import { dumbbellExercise } from '../dumbbell-common.js';
import { LATERAL } from './table.js';
export default dumbbellExercise({
  id: 'dumbbell-lateral-raise', name: 'Dumbbell lateral raise', style: 'Standing', note: 'Video keyframes from Renaissance Periodization · checked against Barbell Logic',
  aria: '3D figure for the dumbbell lateral raise. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Side shoulder', 1], ['Front shoulder', .5], ['Upper traps', .5]],
  weights: { deltsL: 1, deltsR: 1, deltfL: .5, deltfR: .5, trapL: .5, trapR: .5 },
  table: LATERAL, load: 0.1, tempo: [['Bottom', 0.5], ['Raising', 0.9], ['Top', 0.3], ['Lowering', 1.1]],
  camera: { pos: [2.4, 1.5, 3.9], target: [0, 0.85, 0], minDistance: 0.8, orbit: { r: 4.4, y: 1.2, cz: 0 } },
});
