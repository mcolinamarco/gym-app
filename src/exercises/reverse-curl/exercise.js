import { standingLift } from '../standing-barbell-common.js';
import { TABLE } from './table.js';
export default standingLift({
  id: 'reverse-curl', name: 'Reverse curl', style: 'Straight bar, palms down', note: 'Measured from Horton Barbell and LLL Exercise Library videos',
  aria: '3D figure for the standing barbell reverse curl. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Forearms', 1], ['Biceps', .7]], weights: { fextL: 1, fextR: 1, fflexL: .4, fflexR: .4, bicL: .7, bicR: .7 },
  table: TABLE, prepareRig: rig => rig.smooth.from(45, 80), plates: [[0.16, 0.03]], tempo: [['Arms straight', .5], ['Curling', .8], ['Top', .5], ['Lowering', 1.1]],
  camera: { pos: [3.5, 1.4, 3.6], target: [0, 0.85, 0], minDistance: 0.8, orbit: { r: 4.8, y: 1.1, cz: 0 } },
});
