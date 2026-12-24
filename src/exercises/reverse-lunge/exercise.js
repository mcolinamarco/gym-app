// Reverse lunge, legs taking turns: right foot steps back, then the left.
import { steppingExercise } from '../dumbbell-steps.js';
import { TABLE } from './table.js';
const back = n => (n ? 'left' : 'right'), [off, on, lift, land] = TABLE.air;
export default steppingExercise({ table: TABLE, id: 'reverse-lunge', name: 'Reverse lunge', style: 'Dumbbells, alternating legs', note: 'Measured from an E3 Rehab video', aria: '3D figure doing reverse lunges with dumbbells. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Quads', 1], ['Glute max', 1], ['Adductors', .5], ['Hamstrings', .4], ['Glute med', .4]], weights: { rf: .8, vl: 1, vm: 1, gmax: 1, add: .5, ham: .4, gmed: .4, fflex: .3 },
  scrubLabel: 'Two reps', scrubAria: 'Scrub through two reps, one per leg',
  phases: [[off, 'Standing'], [on, n => `Stepping back (${back(n)} foot)`], [1.9, 'Lowering'], [2.25, 'Bottom'], [lift, 'Pushing up'], [land, n => `Stepping in (${back(n)} foot)`], [TABLE.rep, 'Standing']],
  camera: { pos: [3.6, 1.3, 2.7], target: [0, 0.85, -0.2], minDistance: 0.8, orbit: { r: 4.6, y: 1.1, cz: -0.2 } } });
