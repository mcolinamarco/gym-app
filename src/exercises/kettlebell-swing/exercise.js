// Two-hand kettlebell swing to chest height; see tools/dynamic/swing.mjs.
import * as THREE from 'three';
import { handGrip } from '../../core/hand-grip.js';
import { blades } from '../../core/shoulder-blades.js';
import { movingExercise, FLOOR } from '../moving-common.js';
import { makeBell, SWING_BELL as BELL } from './bell.js';
import { TABLE } from './table.js';
const X = new THREE.Vector3(1, 0, 0);
export default movingExercise({
  table: TABLE, extra: ['bar', 'turn'], grip: handGrip('db32'), id: 'kettlebell-swing', name: 'Kettlebell swing', style: 'Two hands, to chest height', note: 'Measured from a StrongFirst video',
  aria: '3D figure doing two-hand kettlebell swings. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Glute max', 1], ['Hamstrings', .9], ['Lower back', .6], ['Quads', .4], ['Forearms', .4]], weights: { gmax: 1, ham: .9, erec: .6, vl: .4, vm: .4, rf: .3, fflex: .4, lat: .3 },
  scrubLabel: 'Swing', scrubAria: 'Scrub through one swing', camera: { pos: [3.6, 1.2, 1.9], target: [0, 0.85, 0.1], minDistance: 0.8, orbit: { r: 4.2, y: 1.1, cz: 0.1 } },
  prepareRig: rig => { rig.smooth.from(45, 80); blades(rig); rig.blades = TABLE.blades; },
  phases: [[.1, 'Bell back between the legs'], [.52, 'Hips drive forward'], [1.12, 'Bell floats to chest height'], [1.42, 'Bell falls'], [1.7, 'Hinge back'], [TABLE.seconds, 'Bell back between the legs']],
  supports: [{ name: 'floor', plane: FLOOR, parts: /^(foot|toes)/, need: true }],
  setup(rig, material) {
    const bell = makeBell(material, BELL), at = () => new THREE.Vector3(0, -BELL.drop, 0).applyQuaternion(bell.quaternion).add(bell.position);
    return { placed: [bell], bell, bellSize: BELL, show(f) { bell.position.set(...f.bar); bell.quaternion.setFromAxisAngle(X, -f.turn[0]); bell.updateMatrixWorld(true); },
      loads: () => [{ name: 'kettlebell', p: at(), f: [0, -TABLE.load, 0] }], handles: () => ({ p: bell.position.clone(), a: X, r: BELL.r, grip: 'db32', length: BELL.hs - BELL.corner }) };
  },
});
