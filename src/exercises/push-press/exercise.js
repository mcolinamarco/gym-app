import '../../core/press-grip.js';
import { standingLift } from '../standing-barbell-common.js';
import { shoulderLift } from '../../core/shoulder-lift.js';
import { TABLE } from './table.js';
const lift = standingLift({
  id: 'push-press', name: 'Push press', style: 'Barbell, legs start the press', note: 'Measured from E3 Rehab and Fitness Pain Free videos',
  aria: '3D figure for the barbell push press. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Shoulders', 1], ['Triceps', .8], ['Quads', .7], ['Glute max', .6], ['Upper chest', .4]],
  weights: { deltfL: 1, deltfR: 1, deltsL: .8, deltsR: .8, triL: .8, triR: .8, vlL: .7, vlR: .7, vmL: .7, vmR: .7, rfL: .6, rfR: .6, gmaxL: .6, gmaxR: .6, trap: .5, pecuL: .4, pecuR: .4 },
  table: TABLE, gripName: 'bar28press', prepareRig: shoulderLift, plates: [[0.16, 0.03]],
  phases: [[.45, 'On the shoulders'], [1.02, 'Dip'], [1.3, 'Leg drive'], [1.78, 'Pressing'], [2.33, 'Lockout'], [3.12, 'Lowering'], [3.6, 'On the shoulders']],
  camera: { pos: [3.5, 1.5, 3.9], target: [0, 1.1, 0], minDistance: 0.8, orbit: { r: 5.4, y: 1.3, cz: 0 } },
});
// the bar on the shoulders pushes the hands back, so the wrist may go as far as a loaded one (tools/hands.mjs), as in the front squat
export default { ...lift, create: (rig, material) => Object.assign(lift.create(rig, material), { palmsLoaded: true }) };
