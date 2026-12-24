// Concentration curl, seated across a flat bench, right arm. Technique, position and tempo: Scott Herman (front view); trunk, arm and
// leg angles from the side: OPEX. The back of the upper arm rests against the inside of the thigh and stays there.
import * as THREE from 'three';
import { Rig, decode } from '../../core/rig.js';
import { META, BODY } from '../../core/body_c.js';
import { BENCH, makeBench } from '../../core/props.js';
import { dumbbellExercise } from '../dumbbell-common.js';
import { thighHand } from './hand.js';
import { CONCENTRATION } from './table.js';
const B = CONCENTRATION.benchZ, SEAT = { c: [0, BENCH.top - BENCH.pad / 2, B], half: [BENCH.len / 2, BENCH.pad / 2, BENCH.w / 2] };
export default dumbbellExercise({
  id: 'concentration-curl', name: 'Concentration curl', style: 'Seated, right arm', note: 'Measured from Scott Herman and OPEX videos',
  aria: '3D figure for the seated concentration curl. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Biceps', 1], ['Forearm', .4]], weights: { bicR: 1, fflexR: .4 },
  table: CONCENTRATION, hands: ['R'], load: 0.15, rest: { L: thighHand(new Rig(META, decode(META, BODY)), 'L', CONCENTRATION.hand) },
  tempo: [['Arm straight', 0.4], ['Curling', 1.8], ['Top', 0.8], ['Lowering', 2.2]],
  props: m => { const g = new THREE.Group(), b = makeBench(m, 0, BENCH.len / 2); g.add(b); g.rotation.y = Math.PI / 2; g.position.z = B; return { placed: [g], supports: [{ name: 'bench', box: SEAT, parts: /^(hips|thigh)/, need: true }] }; },
  camera: { pos: [-0.9, 1.5, 3.4], target: [0, 0.65, 0.1], minDistance: 0.8, orbit: { r: 3.8, y: 1.3, cz: 0.1 } },
});
