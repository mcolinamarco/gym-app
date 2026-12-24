// Hammer curl, both arms together. Technique and speed: Renaissance Periodization; elbow angle cross-checked with Supero Fitness (side-on).
import { dumbbellExercise } from '../dumbbell-common.js';
import { HAMMER } from './table.js';
export default dumbbellExercise({
  id: 'hammer-curl', name: 'Hammer curl', style: 'Both arms together', note: 'Video keyframes from Renaissance Periodization',
  aria: '3D figure for the hammer curl. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Biceps and brachialis', 1], ['Forearm', .8], ['Front shoulder', .35]],
  weights: { bicL: 1, bicR: 1, fextL: .8, fextR: .8, deltfL: .35, deltfR: .35 },
  table: HAMMER, load: 0.15, tempo: [['Bottom', 0.3], ['Curling', 0.8], ['Top', 0.6], ['Lowering', 1.2]],
  camera: { pos: [2.6, 1.5, 3.7], target: [0, 0.85, 0], minDistance: 0.8, orbit: { r: 4.2, y: 1.2, cz: 0 } },
});
