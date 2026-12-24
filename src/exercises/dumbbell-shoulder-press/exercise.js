// Seated dumbbell shoulder press. Technique and speed: Renaissance Periodization; angles cross-checked with CJFIT (front and side).
import '../../core/press-grip.js';
import { dumbbellExercise } from '../dumbbell-common.js';
import { makeSeat, seatBlocks } from './seat.js';
import { PRESS } from './table.js';

export default dumbbellExercise({
  id: 'dumbbell-shoulder-press', name: 'Dumbbell shoulder press', style: 'Seated, back supported', note: 'Video keyframes from Renaissance Periodization · checked against CJFIT',
  aria: '3D figure for the seated dumbbell shoulder press. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Front shoulder', 1], ['Side shoulder', .8], ['Triceps', .8], ['Upper chest', .4]],
  weights: { deltfL: 1, deltfR: 1, deltsL: .8, deltsR: .8, triL: .8, triR: .8, pecuL: .4, pecuR: .4 },
  table: PRESS, load: 0.25, grip: 'db32press', prepareRig: rig => rig.smooth.from(45, 80),
  tempo: [['Bottom', 0.35], ['Pressing', 0.7], ['Top', 0.5], ['Lowering', 1.2]],
  props: m => ({ placed: [makeSeat(m, PRESS)], supports: seatBlocks(PRESS).map(b => ({ name: b.name, box: b, parts: /^(hips|spine|chest|thigh)/, need: true })) }),
  camera: { pos: [2.3, 1.6, 3.4], target: [0, 0.85, 0.05], minDistance: 0.8, orbit: { r: 4.2, y: 1.4, cz: 0 } },
});
