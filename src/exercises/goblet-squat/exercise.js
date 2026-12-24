import * as THREE from 'three';
import { repLength, repDepth, sampleRep } from '../../core/motion.js';
import { handGrip } from '../../core/hand-grip.js';
import { makeKettlebell, KBELL } from './kettlebell.js';
import { TABLE } from './table.js';
const CURL = 0.55, GRIP = handGrip('db32'), tempo = [['Top', .6], ['Lowering', 1.2], ['Bottom', .3], ['Rising', 1.0]], X = new THREE.Vector3(1, 0, 0);
export default {
  id: 'goblet-squat', name: 'Goblet squat', style: 'Kettlebell held by the horns', note: 'Measured from OPEX and Horton Barbell videos', aria: '3D figure for the goblet squat. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Quads', 1], ['Glute max', .8], ['Adductors', .6], ['Upper back', .4], ['Biceps', .4]],
  weights: { rf: .9, vl: 1, vm: 1, gmax: .8, add: .6, midback: .4, bic: .4, erec: .3 },
  tempo, length: repLength(tempo), curl: CURL, grip: GRIP, camera: { pos: [3.1, 1.4, 3.4], target: [0, 0.85, 0], minDistance: 0.8, orbit: { r: 4.4, y: 1.1, cz: 0 } },
  create(rig, material) {
    const bell = makeKettlebell(material), at = t => { const d = repDepth(tempo, t); return { ...sampleRep(TABLE.frames, d.p, ['hands', 'bar']), phase: d.phase }; };
    return {
      attached: [], placed: [bell], bell, table: TABLE, poseAt: t => at(t).pose,
      update(t) { const f = at(t); rig.apply(f.pose, CURL, GRIP); rig.root.position.set(...f.root); rig.root.updateMatrixWorld(true); bell.position.set(...f.hands); bell.quaternion.setFromAxisAngle(X, -TABLE.tilt); return f.phase; },
      supports: () => [{ name: 'floor', plane: { p: [0, 0, 0], n: [0, 1, 0] }, parts: /^(foot|toes)/, need: true }],
      loads: () => [{ name: 'kettlebell', p: new THREE.Vector3(0, KBELL.ballY, 0).applyQuaternion(bell.quaternion).add(bell.position), f: [0, -TABLE.load, 0] }],
      handles: s => ({ p: new THREE.Vector3((s === 'L' ? 1 : -1) * KBELL.hs, 0, 0).applyQuaternion(bell.quaternion).add(bell.position), a: new THREE.Vector3(0, 1, 0).applyQuaternion(bell.quaternion), r: KBELL.r, grip: 'db32', length: 0.045 }),
    };
  },
};
