// Dumbbell reverse fly, standing hinge. Technique and speed: Renaissance Periodization (they call it the bent lateral raise);
// trunk and knee angles cross-checked with Brian Broussard, DPT (side view).
import { dumbbellExercise } from '../dumbbell-common.js';
import { shoulderLift } from '../../core/shoulder-lift.js';
import { FLY } from './table.js';
export default dumbbellExercise({
  id: 'dumbbell-reverse-fly', name: 'Dumbbell reverse fly', style: 'Bent over', note: 'Video keyframes from Renaissance Periodization · checked against Brian Broussard, DPT',
  aria: '3D figure for the bent-over dumbbell reverse fly. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Rear shoulder', 1], ['Middle back', .7], ['Traps', .5]],
  weights: { deltrL: 1, deltrR: 1, midbackL: .7, midbackR: .7, trapL: .5, trapR: .5 },
  table: FLY, load: 0.08, prepareRig: rig => { rig.smooth.from(45, 80); shoulderLift(rig); }, tempo: [['Bottom', 0.4], ['Raising', 0.8], ['Top', 0.3], ['Lowering', 1.0]],
  camera: { pos: [2.6, 1.6, 3.4], target: [0, 0.75, 0.1], minDistance: 0.8, orbit: { r: 4.3, y: 1.3, cz: 0.1 } },
});
