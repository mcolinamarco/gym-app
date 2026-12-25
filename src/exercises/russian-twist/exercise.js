// Russian twist: sitting back on the buttocks, feet off the floor, a plate carried from hip to hip as the trunk turns.
// Angles and tempo measured from PureGym's side view (youtube.com/watch?v=99T1EfpMwPA); see tools/solve-core.mjs.
import * as THREE from 'three';
import { repLength, repDepth, sampleRep } from '../../core/motion.js';
import { blades } from '../../core/shoulder-blades.js';
import { spineCurl } from '../../core/spine-curl.js';
import { handGrip } from '../../core/hand-grip.js';
import { PLATE, makePlate } from '../core-common.js';
import { T } from './table.js';
const TEMPO = [['Left side', 0.25], ['Turn right', 1.0], ['Right side', 0.25], ['Turn left', 1.0]], CURL = 0.55, GRIP = handGrip('db32'), floor = { p: [0, 0, 0], n: [0, 1, 0] };
export default {
  id: 'russian-twist', name: 'Russian twist', style: 'Weight plate, feet off the floor', note: 'Measured from PureGym',
  aria: '3D figure for the Russian twist. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Obliques', 1], ['Abs', .7], ['Hip flexors, front thighs', .4]],
  weights: { oblL: 1, oblR: 1, abs1: .7, abs2: .7, abs3: .7, rfL: .4, rfR: .4 },
  sweep: true, curl: CURL, grip: GRIP, length: repLength(TEMPO), tempo: TEMPO, load: '5 kg plate',
  camera: { pos: [2.5, 1.1, 2.2], target: [0, 0.35, 0.05], minDistance: 0.8, orbit: { r: 3.1, y: 1.0, cz: 0.05 } },
  prepareRig: rig => { rig.smooth.from(15, 40); blades(rig); spineCurl(rig); },
  create(rig, mat) {
    const plate = makePlate(mat); plate.name = 'plate';
    const frameAt = t => { const d = repDepth(TEMPO, t); return { ...sampleRep(T.frames, d.p, ['plate', 'turn']), phase: d.phase }; };
    return {
      attached: [], placed: [plate], plate, table: T, poseAt: t => frameAt(t).pose,
      supports: () => [{ name: 'floor under the hips', plane: floor, parts: /^(hips|thigh)/, need: true }],
      loads: () => [{ name: 'plate', p: plate.position.toArray(), f: [0, -T.load, 0] }],
      handles: s => ({ p: new THREE.Vector3(s === 'L' ? PLATE.x : -PLATE.x, 0, 0).applyQuaternion(plate.quaternion).add(plate.position), a: new THREE.Vector3(0, 1, 0).applyQuaternion(plate.quaternion), r: PLATE.r, grip: 'db32', length: PLATE.open }),
      update(t) { const f = frameAt(t); plate.position.set(...f.plate); plate.quaternion.set(...f.turn).normalize(); plate.updateMatrixWorld(true); rig.apply(f.pose, CURL, GRIP); rig.root.position.set(...f.root); rig.root.updateMatrixWorld(true); return f.phase; },
    };
  },
};
