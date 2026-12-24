// Arnold press, seated with the back supported. Technique and arm path: Jordan Syatt (front and side); the way the elbows open,
// the top and the speed of the press: NutriTrain (front and side in one picture). Seat shared with the dumbbell shoulder press.
import '../../core/press-grip.js';
import { dumbbellExercise } from '../dumbbell-common.js';
import { makeSeat, seatBlocks } from '../dumbbell-shoulder-press/seat.js';
import { ARNOLD } from './table.js';

export default dumbbellExercise({
  id: 'arnold-press', name: 'Arnold press', style: 'Seated, back supported', note: 'Video keyframes from Jordan Syatt · checked against NutriTrain',
  aria: '3D figure for the seated Arnold press. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Front shoulder', 1], ['Side shoulder', .8], ['Triceps', .7], ['Upper chest', .4]],
  weights: { deltfL: 1, deltfR: 1, deltsL: .8, deltsR: .8, triL: .7, triR: .7, pecuL: .4, pecuR: .4 },
  table: ARNOLD, load: 0.2, grip: 'db32press', prepareRig: rig => rig.smooth.from(45, 80),
  tempo: [['Bottom', 0.4], ['Pressing', 1.25], ['Top', 0.4], ['Lowering', 1.3]],
  props: m => ({ placed: [makeSeat(m, ARNOLD)], supports: seatBlocks(ARNOLD).map(b => ({ name: b.name, box: b, parts: /^(hips|spine|chest|thigh)/, need: true })) }),
  camera: { pos: [2.3, 1.6, 3.4], target: [0, 0.85, 0.05], minDistance: 0.8, orbit: { r: 4.2, y: 1.4, cz: 0 } },
});
