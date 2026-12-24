// Barbell shrug, standing, overhand. Technique, grip, height and speed: Renaissance Periodization (front view, bare bar); how the bar
// hangs in front of the thighs: PTLDN (side view, used for the angle only). Trunk angle and plate size are judgement.
import { standingLift } from '../standing-barbell-common.js';
import { shoulderLift } from '../../core/shoulder-lift.js';
import { TABLE } from './table.js';
export default standingLift({
  id: 'barbell-shrug', name: 'Barbell shrug', style: 'Standing', note: 'Measured from Renaissance Periodization and PTLDN videos',
  aria: '3D figure for the barbell shrug. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Upper traps', 1], ['Forearms', .4]], weights: { trapL: 1, trapR: 1, fflexL: .4, fflexR: .4 },
  table: TABLE, prepareRig: shoulderLift, plates: [[0.225, 0.045]], tempo: [['Bottom', 0.8], ['Shrugging', 0.6], ['Top', 0.7], ['Lowering', 0.9]],
  camera: { pos: [2.6, 1.5, 3.8], target: [0, 0.9, 0], minDistance: 0.8, orbit: { r: 4.6, y: 1.3, cz: 0 } },
});
