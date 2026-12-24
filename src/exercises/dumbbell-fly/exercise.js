// Flat dumbbell fly: a wide arc with slightly bent elbows, palms facing each other. From Renaissance Periodization; see tools/solve-chest-triceps.mjs.
import { dumbbellPress } from '../dumbbell-press/press.js';
import { T } from './table.js';
export default dumbbellPress({
  id: 'dumbbell-fly', name: 'Dumbbell fly', style: 'Flat bench', note: 'Video keyframes from Renaissance Periodization',
  aria: '3D figure for the flat dumbbell fly. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Chest', 1], ['Front shoulder', .6], ['Biceps', .2]],
  weights: { pecL: 1, pecR: 1, deltfL: .6, deltfR: .6, bicL: .2, bicR: .2 },
  table: T, tempo: [['Top', 0.4], ['Lowering', 2.1], ['Bottom', 0.6], ['Lifting', 1.1]],
  camera: { pos: [2.6, 1.7, 2.2], target: [0, 0.6, -0.1], minDistance: 0.8, orbit: { r: 3.4, y: 1.6, cz: -0.1 } },
  load: 'Two hex dumbbells',
});
