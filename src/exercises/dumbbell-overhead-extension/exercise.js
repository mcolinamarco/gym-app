// Standing overhead triceps extension, one dumbbell in each hand, palms facing each other. Technique, angles and speed: OPEX
// (standing, near side-on); elbow width and the way the dumbbells are held: OPEX (seated, three-quarter front).
import { dumbbellExercise } from '../dumbbell-common.js';
import { OVERHEAD } from './table.js';

export default dumbbellExercise({
  id: 'dumbbell-overhead-extension', name: 'Overhead triceps extension', style: 'Standing, two dumbbells', note: 'Video keyframes from OPEX',
  aria: '3D figure for the standing dumbbell overhead triceps extension. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Triceps', 1], ['Front shoulder', .2]],
  weights: { triL: 1, triR: 1, deltfL: .2, deltfR: .2 },
  table: OVERHEAD, load: 0.1, prepareRig: rig => rig.smooth.from(45, 80),
  tempo: [['Top', 0.5], ['Lowering', 1.2], ['Bottom', 0.4], ['Extending', 0.75]],
  camera: { pos: [3.2, 1.7, 2.2], target: [0, 1.1, 0], minDistance: 0.8, orbit: { r: 4.4, y: 1.5, cz: 0 } },
});
