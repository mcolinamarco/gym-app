// Decline barbell bench press. Technique, grip and speed: ScottHermanFitness (three-quarter side); bench slope, legs on the
// rollers and the bar's lowest point: MyTraining (three-quarter side, whole bench).
import { lyingBarbell } from '../lying-barbell.js';
import { makeDeclineBench, padBlock } from './bench.js';
import { T } from './table.js';

export default lyingBarbell({
  id: 'decline-bench-press', name: 'Decline bench press', style: 'Barbell, 15° decline', note: 'Video keyframes from ScottHermanFitness · bench checked against MyTraining',
  aria: '3D figure for the decline barbell bench press. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Chest', 1], ['Triceps', .7], ['Front shoulder', .4]],
  weights: { pecL: 1, pecR: 1, triL: .7, triR: .7, deltfL: .4, deltfR: .4 },
  table: T, weight: 0.8, plate: { r: 0.225, t: 0.05 },
  tempo: [['Top', 0.6], ['Lowering', 2.2], ['Bottom', 0.4], ['Pressing', 0.9]],
  props: (m, table) => ({ pads: [padBlock(table.bench)], placed: [makeDeclineBench(m, table)], feetUp: true,
    supports: table.rolls.map(r => ({ name: r.name, cyl: { p: r.p, a: [1, 0, 0], r: r.r, half: r.half }, parts: /^(thigh|shin|foot|toes)/, need: true })) }),
  camera: { pos: [2.9, 1.9, 1.9], target: [0, 0.75, -0.1], minDistance: 0.8, orbit: { r: 4.2, y: 1.7, cz: -0.1 } },
});
