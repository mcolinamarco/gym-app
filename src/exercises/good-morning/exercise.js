import { standingLift } from '../standing-barbell-common.js';
import { TABLE } from './table.js';
export default standingLift({
  id: 'good-morning', name: 'Good morning', style: 'Barbell on the upper back', note: 'Measured from Champion PT and Barbell Logic videos',
  aria: '3D figure for the barbell good morning. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Hamstrings', 1], ['Glute max', .9], ['Lower back', .9], ['Adductors', .4]],
  weights: { hamL: 1, hamR: 1, gmaxL: .9, gmaxR: .9, erecL: .9, erecR: .9, addL: .4, addR: .4, trap: .3 },
  table: TABLE, plates: [[0.16, 0.03]], tempo: [['Standing', .8], ['Lowering', 1.6], ['Bottom', .6], ['Rising', 1.1]],
  camera: { pos: [3.5, 1.4, 3.6], target: [0, 0.85, 0], minDistance: 0.8, orbit: { r: 4.8, y: 1.1, cz: 0 } },
});
