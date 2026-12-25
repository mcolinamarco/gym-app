// Box jump with a step down; see tools/dynamic/box-jump.mjs.
import * as THREE from 'three';
import { blades } from '../../core/shoulder-blades.js';
import { movingExercise, FLOOR } from '../moving-common.js';
import { TABLE } from './table.js';
const B = TABLE.box, [r0, r1] = TABLE.right, [l0, l1] = TABLE.left, c = [0, B.h / 2, B.front + B.len / 2];
export default movingExercise({
  table: TABLE, id: 'box-jump', name: 'Box jump', style: '51 cm (20 in) box, step down', note: 'Positions from a CrossFit video, jump speed from Slayer Fitness',
  aria: '3D figure jumping onto a box and stepping down. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Quads', 1], ['Glute max', 1], ['Calves', .8], ['Hamstrings', .5]], weights: { vl: 1, vm: 1, rf: .7, gmax: 1, gastl: .8, gastm: .8, sol: .8, ham: .5 },
  scrubLabel: 'One jump', scrubAria: 'Scrub through one box jump', camera: { pos: [4.4, 1.6, 2.6], target: [0, 0.95, 0.35], minDistance: 0.8, orbit: { r: 5.2, y: 1.3, cz: 0.35 } },
  prepareRig: rig => { rig.smooth.from(45, 80); blades(rig); rig.blades = 0; },
  phases: [[.2, 'Standing'], [.72, 'Dip, arms back'], [TABLE.up, 'Push off, arms forward'], [TABLE.land, 'In the air'], [1.65, 'Soft landing'], [2.15, 'Stand up tall'], [r0, 'Standing on the box'], [r1, 'Step down, right foot first'], [l0, 'Right foot on the floor'], [l1, 'Left foot follows'], [TABLE.seconds, 'Standing']],
  supports: [{ name: 'floor', plane: FLOOR, parts: /^(foot|toes)/ }, { name: 'box', box: { c, half: [B.w / 2, B.h / 2, B.len / 2] }, parts: /^(foot|toes)/ }],
  setup(rig, material) { const box = new THREE.Mesh(new THREE.BoxGeometry(B.w, B.h, B.len), material); box.position.set(...c); return { placed: [box] }; },
});
