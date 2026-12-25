// Ab wheel rollout from the knees, all the way out. Angles and tempo measured from E3 Rehab's side view
// (youtube.com/watch?v=LxWhR-k5NGU), the second rep, which starts with the hips already forward; see tools/solve-core.mjs.
import * as THREE from 'three';
import { repLength, repDepth, sampleRep } from '../../core/motion.js';
import { blades } from '../../core/shoulder-blades.js';
import { spineCurl } from '../../core/spine-curl.js';
import { handGrip } from '../../core/hand-grip.js';
import { WHEEL, makeWheel } from '../core-common.js';
import { T } from './table.js';
const TEMPO = [['Start', 0.3], ['Roll out', 1.2], ['Hold', 0.2], ['Pull back', 1.2]], CURL = 0.55, GRIP = handGrip('db32'), PAD = { w: 0.5, z0: -0.3, z1: 0.2 };
export default {
  id: 'ab-wheel-rollout', name: 'Ab wheel rollout', style: 'From the knees', note: 'Measured from E3 Rehab',
  aria: '3D figure for the ab wheel rollout. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Abs', 1], ['Obliques', .6], ['Lats', .5], ['Glutes', .35]],
  weights: { abs1: 1, abs2: 1, abs3: 1, oblL: .6, oblR: .6, latL: .5, latR: .5, gmaxL: .35, gmaxR: .35 },
  curl: CURL, grip: GRIP, length: repLength(TEMPO), tempo: TEMPO, load: 'Body weight',
  camera: { pos: [3.2, 1.1, 2.2], target: [0, 0.3, 0.5], minDistance: 0.8, orbit: { r: 3.8, y: 1.1, cz: 0.5 } },
  prepareRig: rig => { rig.smooth.from(45, 80); blades(rig); spineCurl(rig); },
  create(rig, mat) {
    const wheel = makeWheel(mat), pad = new THREE.Mesh(new THREE.BoxGeometry(PAD.w, T.pad, PAD.z1 - PAD.z0), mat); wheel.name = 'wheel'; pad.name = 'knee pad'; pad.position.set(0, T.pad / 2, (PAD.z0 + PAD.z1) / 2);
    const frameAt = t => { const d = repDepth(TEMPO, t); return { ...sampleRep(T.frames, d.p, ['z']), phase: d.phase }; };
    return {
      attached: [], placed: [wheel, pad], wheel, table: T, poseAt: t => frameAt(t).pose,
      supports: () => [{ name: 'knee pad', box: { c: pad.position.toArray(), half: [PAD.w / 2, T.pad / 2, (PAD.z1 - PAD.z0) / 2] }, parts: /^(shin|thigh)/, need: true }, { name: 'floor under the toes', plane: { p: [0, 0, 0], n: [0, 1, 0] }, parts: /^(foot|toes)/, need: true }],
      loads: () => [],
      // the wheel can roll, so the hands may only press down on it: check.mjs tests that the weight lies between the knees and the wheel
      handles: s => ({ p: [s === 'L' ? WHEEL.x : -WHEEL.x, WHEEL.R, wheel.position.z], a: [1, 0, 0], r: WHEEL.r, grip: 'db32', fixed: true, length: 0.055 }),
      update(t) { const f = frameAt(t); wheel.position.set(0, WHEEL.R, f.z[0]); wheel.rotation.x = (f.z[0] - T.frames[0].z[0]) / WHEEL.R; wheel.updateMatrixWorld(true); rig.apply(f.pose, CURL, GRIP); rig.root.position.set(...f.root); rig.root.updateMatrixWorld(true); return f.phase; },
    };
  },
};
