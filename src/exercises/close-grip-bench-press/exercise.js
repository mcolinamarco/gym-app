// Close-grip bench press. Technique from Renaissance Periodization, touch point and bar path from Barbell Logic; see tools/solve-chest-triceps.mjs.
import { lyingBarbell } from '../lying-barbell.js';
import { T } from './table.js';
export default lyingBarbell({
  id: 'close-grip-bench-press', name: 'Close-grip bench press', style: 'Barbell, flat bench', note: 'Video keyframes from Renaissance Periodization and Barbell Logic',
  aria: '3D figure for the close-grip barbell bench press. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Triceps', 1], ['Chest', .7], ['Front shoulder', .6]],
  weights: { triL: 1, triR: 1, pecL: .7, pecR: .7, deltfL: .6, deltfR: .6 },
  table: T, tempo: [['Top', 0.5], ['Lowering', 1.4], ['On the chest', 0.6], ['Pressing', 1.0]], weight: 0.6, plate: { r: 0.225, t: 0.05 },
  camera: { pos: [2.9, 1.75, 2.3], target: [0, 0.6, -0.1], minDistance: 0.8, orbit: { r: 3.8, y: 1.6, cz: -0.1 } },
  load: 'Barbell, one 450 mm plate per side',
});
