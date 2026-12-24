// Incline barbell bench press on a 30 degree bench. Technique from Barbell Logic, speed and arms from Renaissance Periodization; see tools/solve-chest-triceps.mjs.
import { lyingBarbell } from '../lying-barbell.js';
import { T } from './table.js';
export default lyingBarbell({
  id: 'incline-bench-press', name: 'Incline bench press', style: 'Barbell, 30° bench', note: 'Video keyframes from Barbell Logic and Renaissance Periodization',
  aria: '3D figure for the incline barbell bench press. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Upper chest', 1], ['Front shoulder', .8], ['Chest', .6], ['Triceps', .6]],
  weights: { pecuL: 1, pecuR: 1, deltfL: .8, deltfR: .8, pecL: .6, pecR: .6, triL: .6, triR: .6 },
  table: T, tempo: [['Top', 0.5], ['Lowering', 1.6], ['On the chest', 0.4], ['Pressing', 1.0]], weight: 0.65, plate: { r: 0.225, t: 0.05 },
  camera: { pos: [2.9, 1.8, 2.3], target: [0, 0.75, -0.1], minDistance: 0.8, orbit: { r: 3.8, y: 1.7, cz: -0.1 } },
  load: 'Barbell, one 450 mm plate per side',
});
