// One-arm dumbbell row, left knee and left hand on a flat bench. Technique, angles and speed: Jacob Goodin PhD, CSCS (side-on);
// arm path cross-checked with Renaissance Periodization (three-quarter view).
import { makeBench, BENCH } from '../../core/props.js';
import { dumbbellExercise } from '../dumbbell-common.js';
import { ROW } from './table.js';

const pad = { c: [ROW.benchX, BENCH.top - BENCH.pad / 2, ROW.benchFront - BENCH.len / 2], half: [BENCH.w / 2, BENCH.pad / 2, BENCH.len / 2] };
export default dumbbellExercise({
  id: 'dumbbell-row', name: 'Dumbbell row', style: 'Right arm, left knee and hand on the bench', note: 'Video keyframes from Jacob Goodin PhD · checked against Renaissance Periodization',
  aria: '3D figure for the one-arm dumbbell row. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Lats', 1], ['Mid back', .8], ['Rear shoulder', .6], ['Biceps', .5]],
  weights: { latR: 1, midbackR: .8, deltrR: .6, bicR: .5 },
  table: ROW, load: 0.3, hands: ['R'], rest: { L: ROW.hand }, palmsLoaded: true, prepareRig: rig => rig.smooth.from(45, 80),
  tempo: [['Bottom', 0.25], ['Pulling', 0.65], ['Top', 0.25], ['Lowering', 0.65]],
  props: m => ({ placed: [makeBench(m, ROW.benchX, ROW.benchFront)], supports: [
    { name: 'bench (knee)', box: pad, parts: /^(thigh|shin)L/, need: true },
    { name: 'bench (hand)', box: pad, parts: /^(hand|f\d\d)L/, need: true }] }),
  camera: { pos: [-3.4, 1.5, 2.0], target: [0, 0.65, 0.1], minDistance: 0.8, orbit: { r: 3.9, y: 1.4, cz: 0.1 } },
});
