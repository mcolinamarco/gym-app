// Flat dumbbell press: 45 degree dumbbells at the bottom, across the body at the top (Barbell Logic); speed from Renaissance Periodization.
import { dumbbellPress } from './press.js';
import { FLAT } from './table.js';
export default dumbbellPress({
  id: 'dumbbell-press', name: 'Dumbbell chest press', style: 'Flat bench', note: 'Video keyframes from Barbell Logic and Renaissance Periodization',
  aria: '3D figure for the flat dumbbell chest press. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Chest', 1], ['Triceps', .6], ['Front shoulder', .6]],
  weights: { pecL: 1, pecR: 1, triL: .6, triR: .6, deltfL: .6, deltfR: .6 },
  table: FLAT, tempo: [['Top', 0.4], ['Lowering', 1.7], ['Bottom', 0.4], ['Pressing', 1.0]],
  camera: { pos: [2.6, 1.7, 2.2], target: [0, 0.6, -0.1], minDistance: 0.8, orbit: { r: 3.4, y: 1.6, cz: -0.1 } },
  load: 'Two hex dumbbells',
});
