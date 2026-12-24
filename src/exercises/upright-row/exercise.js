// Barbell upright row, standing, overhand grip. Movement and tempo: Scott Herman, who pulls to the chin; here the rep stops with the
// upper arms level with the shoulders, as The Barbell Physio does it (front view) and as StrengthLog advises for the shoulder.
import { standingLift } from '../standing-barbell-common.js';
import { shoulderLift } from '../../core/shoulder-lift.js';
import { TABLE } from './table.js';
export default standingLift({
  id: 'upright-row', name: 'Upright row', style: 'Barbell, elbows to shoulder height', note: 'Measured from Scott Herman and The Barbell Physio videos',
  aria: '3D figure for the barbell upright row. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Side shoulder', 1], ['Upper traps', .8], ['Biceps', .4], ['Forearms', .3]],
  weights: { deltsL: 1, deltsR: 1, trapL: .8, trapR: .8, bicL: .4, bicR: .4, fflexL: .3, fflexR: .3 },
  table: TABLE, prepareRig: shoulderLift, plates: [[0.16, 0.03]], tempo: [['Bottom', 0.5], ['Pulling', 0.9], ['Top', 0.4], ['Lowering', 1.1]],
  camera: { pos: [2.6, 1.5, 3.8], target: [0, 0.95, 0], minDistance: 0.8, orbit: { r: 4.6, y: 1.3, cz: 0 } },
});
