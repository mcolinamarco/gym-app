// One-arm triceps kickback, left knee and left hand on a flat bench. Technique, angles and speed: ScottHermanFitness (near
// side-on); elbow path checked against OPEX (true side, a standing two-arm version). Bench hand shared with the dumbbell row.
import { makeBench, BENCH } from '../../core/props.js';
import { dumbbellExercise } from '../dumbbell-common.js';
import { KICKBACK as T } from './table.js';

const pad = { c: [T.benchX, BENCH.top - BENCH.pad / 2, T.benchFront - BENCH.len / 2], half: [BENCH.w / 2, BENCH.pad / 2, BENCH.len / 2] };
export default dumbbellExercise({
  id: 'triceps-kickback', name: 'Triceps kickback', style: 'Right arm, left knee and hand on the bench', note: 'Video keyframes from ScottHermanFitness · elbow path checked against OPEX',
  aria: '3D figure for the one-arm triceps kickback. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Triceps', 1], ['Rear shoulder', .3]],
  weights: { triR: 1, deltrR: .3 },
  table: T, load: 0.1, hands: ['R'], rest: { L: T.hand }, palmsLoaded: true, prepareRig: rig => rig.smooth.from(45, 80),
  tempo: [['Bent', 0.4], ['Extending', 0.65], ['Straight', 0.35], ['Bending', 0.6]],
  props: m => ({ placed: [makeBench(m, T.benchX, T.benchFront)], supports: [
    { name: 'bench (knee)', box: pad, parts: /^(thigh|shin)L/, need: true },
    { name: 'bench (hand)', box: pad, parts: /^(hand|f\d\d)L/, need: true }] }),
  camera: { pos: [-3.4, 1.5, 2.0], target: [0, 0.65, 0.1], minDistance: 0.8, orbit: { r: 3.9, y: 1.4, cz: 0.1 } },
});
