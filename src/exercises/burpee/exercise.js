// Burpee, chest to the floor, jump with the arms overhead; see tools/dynamic/burpee.mjs.
import { blades } from '../../core/shoulder-blades.js';
import { movingExercise, FLOOR } from '../moving-common.js';
import { floorHand } from '../push-up/hand.js';
import { FLOOR_HAND } from '../push-up/hand-data.js';
import { TABLE } from './table.js';
const { hands: [h0, h1], back: [a0, a1], floor: [d0, d1], front: [b0, b1], jump: [up, land] } = TABLE;
export default movingExercise({
  table: TABLE, id: 'burpee', name: 'Burpee', style: 'Chest to the floor, jump overhead', note: 'Order and speed from a CrossFit video, side view from ArtisStrength',
  aria: '3D figure doing a burpee. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Quads', 1], ['Chest', .8], ['Glute max', .8], ['Triceps', .7], ['Abs', .6], ['Calves', .6]], weights: { vl: 1, vm: 1, rf: .8, pec: .8, pecL: .8, pecR: .8, gmax: .8, triL: .7, triR: .7, deltfL: .6, deltfR: .6, abs: .6, gastl: .6, gastm: .6, sol: .6 },
  scrubLabel: 'One burpee', scrubAria: 'Scrub through one burpee', camera: { pos: [4.6, 1.6, 2.4], target: [0, 0.95, -0.1], minDistance: 0.8, orbit: { r: 5.4, y: 1.3, cz: -0.1 } },
  prepareRig: rig => { rig.smooth.from(45, 80); blades(rig); rig.blades = 0; },
  phases: [[.2, 'Standing'], [h0, 'Fold down'], [a0, 'Hands on the floor'], [a1, 'Jump the feet back'], [d0, 'Lower to the floor'], [d1, 'Chest and thighs on the floor'], [b0, 'Push up'], [b1, 'Jump the feet in'], [h1, 'Feet by the hands'], [up, 'Stand up and push off'], [land, 'Jump, arms overhead'], [5.1, 'Soft landing'], [TABLE.seconds, 'Standing']],
  // mu: palms and shoes grip a dry floor better than the usual 0.5 (judgement); the chest, belly and thighs rest on the floor at the bottom
  supports: [['hands', /^(hand|f\d\d)/], ['feet', /^(foot|toes)/], ['body', /^(chest|spine|hips|thigh)/]].map(([n, parts]) => ({ name: `floor under the ${n}`, plane: FLOOR, parts, mu: 0.8 })),
  setup: rig => ({ hands: { L: floorHand(rig, 'L', FLOOR_HAND), R: floorHand(rig, 'R', FLOOR_HAND) }, palmsLoaded: true }),
});
