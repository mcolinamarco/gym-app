// Step-up: the left foot stays on the box for every rep and does the work, the right one goes down to the floor and back.
import * as THREE from 'three';
import { steppingExercise } from '../dumbbell-steps.js';
import { TABLE } from './table.js';
const [off, on, lift, land] = TABLE.air, B = TABLE.box;
export default steppingExercise({ table: TABLE, id: 'step-up', name: 'Step-up', style: 'Dumbbells at the sides', note: 'Measured from an E3 Rehab video', aria: '3D figure stepping up onto a box with dumbbells. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Quads', 1], ['Glute max', 1], ['Adductors', .5], ['Hamstrings', .4], ['Glute med', .4]], weights: { rfL: .8, vlL: 1, vmL: 1, gmaxL: 1, addL: .5, hamL: .4, gmedL: .4, fflex: .3 },
  phases: [[off, 'Standing on the box'], [on, 'Lowering'], [2.1, 'Right foot on the floor'], [land, 'Stepping up'], [TABLE.rep, 'Standing on the box']],
  props(material) {
    const g = new THREE.Group(), c = [0, B.h / 2, B.back + B.len / 2], box = new THREE.Mesh(new THREE.BoxGeometry(B.w, B.h, B.len), material); box.position.set(...c); g.add(box);
    return { placed: [g], supports: [{ name: 'box', box: { c, half: [B.w / 2, B.h / 2, B.len / 2] }, parts: /^(foot|toes)/, need: true }] };
  },
  camera: { pos: [3.7, 1.5, 2.4], target: [0, 0.95, -0.1], minDistance: 0.8, orbit: { r: 4.8, y: 1.2, cz: -0.1 } } });
