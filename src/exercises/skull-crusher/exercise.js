// Skull crusher (lying triceps extension) with the bar lowered behind the head, as Barbell Logic teaches it: elbows bend
// first, then the upper arms tip back. The shoulders lie at the end of the bench, so the head is held up past it. See tools/solve-chest-triceps.mjs.
import { lyingBarbell } from '../lying-barbell.js';
import { T } from './table.js';
export default lyingBarbell({
  id: 'skull-crusher', name: 'Skull crusher', style: 'Barbell, behind the head', note: 'Video keyframes from Barbell Logic',
  aria: '3D figure for the lying triceps extension, or skull crusher. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Triceps', 1], ['Lats', .3]],
  weights: { triL: 1, triR: 1, latL: .3, latR: .3 },
  table: T, tempo: [['Top', 0.5], ['Lowering', 2.6], ['Stretch', 0.5], ['Extending', 1.9]], weight: 0.3, plate: { r: 0.143, t: 0.03 },
  camera: { pos: [3.1, 1.6, 1.4], target: [0, 0.65, -0.1], minDistance: 0.8, orbit: { r: 3.8, y: 1.6, cz: -0.1 } },
  load: 'Barbell, one small plate per side',
});
