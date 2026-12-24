// Dumbbell curl, one arm at a time, palms forward throughout, elbow staying by the side. Technique and speed: Scott Herman
// (youtube sAq_ocpRh_I, three-quarter and front views; the video has no side view).
import { dumbbellExercise } from '../dumbbell-common.js';
import { CURL } from './table.js';
export default dumbbellExercise({
  id: 'dumbbell-curl', name: 'Dumbbell curl', style: 'Alternating arms', note: 'Video keyframes from Scott Herman',
  aria: '3D figure for the alternating dumbbell curl. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Biceps', 1], ['Forearm', .45], ['Front shoulder', .35]],
  weights: { bicL: 1, bicR: 1, fflexL: .45, fflexR: .45, deltfL: .35, deltfR: .35 }, scrubLabel: 'Both reps',
  table: CURL, load: 0.15, alternate: true, tempo: [['Arms down', 0.8], ['Curling', 1.2], ['Top', 0.5], ['Lowering', 1.3]],
  camera: { pos: [2.6, 1.5, 3.7], target: [0, 0.85, 0], minDistance: 0.8, orbit: { r: 4.2, y: 1.2, cz: 0 } },
});
