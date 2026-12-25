import { standingLift } from '../standing-barbell-common.js';
import { TABLE } from './table.js';
export default standingLift({
  id: 'pendlay-row', name: 'Pendlay row', style: 'Barbell, from the floor each rep', note: 'Measured from E3 Rehab and Lindsey Stroker videos',
  aria: '3D figure for the Pendlay row. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Lats', 1], ['Upper back', 1], ['Rear shoulders', .6], ['Biceps', .5], ['Lower back', .5]],
  weights: { latL: 1, latR: 1, midbackL: 1, midbackR: 1, trap: .6, deltrL: .6, deltrR: .6, bicL: .5, bicR: .5, erecL: .5, erecR: .5, fflexL: .3, fflexR: .3, hamL: .3, hamR: .3 },
  table: TABLE, plates: [[0.225, 0.05]], tempo: [['On the floor', 1.2], ['Pulling', .6], ['Top', .15], ['Lowering', .7]],
  camera: { pos: [3.5, 1.4, 3.6], target: [0, 0.85, 0], minDistance: 0.8, orbit: { r: 4.8, y: 1.1, cz: 0 } },
});
