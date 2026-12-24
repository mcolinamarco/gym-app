// Dumbbell shrug, standing. Technique, height and speed: Renaissance Periodization (front view); how far forward the dumbbells
// hang: All Strength Training (three-quarter side view, used for the angle only).
import { dumbbellExercise } from '../dumbbell-common.js';
import { shoulderLift } from '../../core/shoulder-lift.js';
import { SHRUG } from './table.js';
export default dumbbellExercise({
  id: 'dumbbell-shrug', name: 'Dumbbell shrug', style: 'Standing', note: 'Video keyframes from Renaissance Periodization',
  aria: '3D figure for the dumbbell shrug. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Upper traps', 1], ['Forearms', .4]],
  weights: { trapL: 1, trapR: 1, fflexL: .4, fflexR: .4 },
  table: SHRUG, load: 0.25, prepareRig: shoulderLift, tempo: [['Bottom', 0.7], ['Shrugging', 0.8], ['Top', 0.8], ['Lowering', 0.9]],
  camera: { pos: [2.2, 1.5, 3.6], target: [0, 0.9, 0], minDistance: 0.8, orbit: { r: 4.2, y: 1.3, cz: 0 } },
});
