// Dumbbell front raise, standing, both arms together. Technique and speed: OPEX (front view); arm path and trunk from Live Lean TV's side view.
// OPEX lifts to about eye level; this stops at shoulder height, as the written cue says. Angles: tools/fit-dumbbell.mjs.
import { dumbbellExercise } from '../dumbbell-common.js';
import { FRONT } from './table.js';
export default dumbbellExercise({
  id: 'dumbbell-front-raise', name: 'Dumbbell front raise', style: 'Standing, both arms', note: 'Video keyframes from OPEX · side view from Live Lean TV',
  aria: '3D figure for the dumbbell front raise. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Front shoulder', 1], ['Side shoulder', .4], ['Upper chest', .4], ['Upper traps', .3]],
  weights: { deltfL: 1, deltfR: 1, deltsL: .4, deltsR: .4, pecuL: .4, pecuR: .4, trapL: .3, trapR: .3 },
  prepareRig: rig => rig.smooth.from(45, 80),
  table: FRONT, load: 0.07, tempo: [['Bottom', 0.5], ['Raising', 0.9], ['Top', 0.3], ['Lowering', 1.1]],
  camera: { pos: [2.9, 1.5, 3.4], target: [0, 0.85, 0.1], minDistance: 0.8, orbit: { r: 4.4, y: 1.2, cz: 0.1 } },
});
