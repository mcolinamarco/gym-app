// Mountain climber at running speed; see tools/dynamic/mountain-climber.mjs.
import { blades } from '../../core/shoulder-blades.js';
import { movingExercise, FLOOR } from '../moving-common.js';
import { floorHand } from '../push-up/hand.js';
import { FLOOR_HAND } from '../push-up/hand-data.js';
import { TABLE } from './table.js';
const T = TABLE.seconds, D = TABLE.down;
export default movingExercise({
  table: TABLE, id: 'mountain-climber', name: 'Mountain climber', style: 'Running pace', note: 'Positions from a Well+Good video, speed from The PE Guy',
  aria: '3D figure doing mountain climbers. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Abs', 1], ['Hip flexors', .8], ['Obliques', .6], ['Front shoulder', .5], ['Quads', .4]], weights: { abs: 1, rf: .8, obl: .6, deltfL: .5, deltfR: .5, vl: .4, vm: .4 },
  scrubLabel: 'One drive each leg', scrubAria: 'Scrub through one drive with each leg', camera: { pos: [3.4, 1.2, 1.4], target: [0, 0.4, 0.75], minDistance: 0.8, orbit: { r: 3.7, y: 1.1, cz: 0.75 } },
  prepareRig: rig => { rig.smooth.from(15, 40); blades(rig); rig.blades = TABLE.blades; },
  phases: [[T * D, 'Right knee drives in'], [T * .5, 'Feet swap'], [T * (.5 + D), 'Left knee drives in'], [T, 'Feet swap']],
  // mu: palms and shoe toes grip a dry floor better than the usual 0.5 (judgement); while the feet swap, only the hands push
  supports: [{ name: 'floor under the hands', plane: FLOOR, parts: /^(hand|f\d\d)/, mu: 0.8, need: true }, { name: 'floor under the feet', plane: FLOOR, parts: /^(foot|toes)/, mu: 0.8 }],
  setup: rig => ({ hands: { L: floorHand(rig, 'L', FLOOR_HAND), R: floorHand(rig, 'R', FLOOR_HAND) }, palmsLoaded: true }),
});
