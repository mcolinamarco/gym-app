import { standingLift } from '../standing-barbell-common.js';
import { TABLE } from './table.js';
export default standingLift({
  id: 'barbell-lunge', name: 'Barbell lunge', style: 'Forward, alternating legs', note: 'Measured from E3 Rehab and Simon Paige videos',
  aria: '3D figure for the forward barbell lunge. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Quads', 1], ['Glute max', .9], ['Adductors', .5], ['Hamstrings', .4], ['Calves', .3]],
  weights: { vlL: 1, vlR: 1, vmL: 1, vmR: 1, rfL: .9, rfR: .9, gmaxL: .9, gmaxR: .9, addL: .5, addR: .5, hamL: .4, hamR: .4, gasL: .3, gasR: .3 },
  table: TABLE, plates: [[0.225, 0.03]],
  phases: [[.5, 'Standing'], [1.15, 'Stepping forward'], [1.95, 'Lowering'], [2.25, 'Bottom'], [2.72, 'Pushing back'], [3.3, 'Stepping back'], [3.8, 'Standing']],
  camera: { pos: [3.9, 1.4, 3.4], target: [0, 0.85, 0.2], minDistance: 0.8, orbit: { r: 5.0, y: 1.1, cz: 0.2 } },
});
