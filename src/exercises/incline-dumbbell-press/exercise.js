// Incline dumbbell press on a 30 degree bench. Technique from Barbell Logic, speed from Barbell Logic and Renaissance Periodization.
import { dumbbellPress } from '../dumbbell-press/press.js';
import { INCLINE } from './table.js';
export default dumbbellPress({
  id: 'incline-dumbbell-press', name: 'Incline dumbbell press', style: '30° bench', note: 'Video keyframes from Barbell Logic and Renaissance Periodization',
  aria: '3D figure for the incline dumbbell press. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Upper chest', 1], ['Front shoulder', .8], ['Chest', .6], ['Triceps', .6]],
  weights: { pecuL: 1, pecuR: 1, deltfL: .8, deltfR: .8, pecL: .6, pecR: .6, triL: .6, triR: .6 },
  table: INCLINE, tempo: [['Top', 0.4], ['Lowering', 1.6], ['Bottom', 0.3], ['Pressing', 0.9]],
  camera: { pos: [2.6, 1.7, 2.2], target: [0, 0.75, -0.1], minDistance: 0.8, orbit: { r: 3.4, y: 1.7, cz: -0.1 } },
  load: 'Two hex dumbbells',
});
