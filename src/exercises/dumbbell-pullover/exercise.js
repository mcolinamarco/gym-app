// Dumbbell pullover, lying along a flat bench: one dumbbell hangs from both flat hands, held under its top end.
// Technique, angles and speed: OPEX (side view); elbow width and hands: Renaissance Periodization. See tools/solve-pullover.mjs.
import * as THREE from 'three';
import { makeBenchH } from '../../core/props-barbell.js';
import { repLength, repDepth, sampleRep } from '../../core/motion.js';
import { benchBlocks } from '../dumbbell-press/press.js';
import { floorHand } from '../dumbbell-row/hand.js';
import { makePulloverDumbbell } from './props.js';
import { T } from './table.js';
const CURL = 0.55, tempo = [['Top', 0.5], ['Lowering', 2.1], ['Bottom', 0.3], ['Lifting', 1.1]], GRIP = {};
export default {
  id: 'dumbbell-pullover', name: 'Dumbbell pullover', style: 'Flat bench', note: 'Video keyframes from OPEX · hands from Renaissance Periodization',
  aria: '3D figure for the dumbbell pullover. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Lats', 1], ['Chest', .8], ['Triceps', .4]],
  weights: { latL: 1, latR: 1, pecL: .8, pecR: .8, triL: .4, triR: .4 },
  tempo, length: repLength(tempo), curl: CURL, grip: GRIP, table: T,
  camera: { pos: [3.0, 1.5, 1.6], target: [0, 0.65, -0.2], minDistance: 0.8, orbit: { r: 3.6, y: 1.5, cz: -0.2 } },
  prepareRig: rig => { rig.smooth.from(45, 80); for (const s of ['L', 'R']) GRIP[s] = floorHand(rig, s, T.hand); },
  create(rig, material) {
    const bench = makeBenchH(material, T.bench.seatTop, 0, T.bench.seatFront), bell = makePulloverDumbbell(material), blocks = benchBlocks(T.bench), at = t => { const d = repDepth(tempo, t); return { ...sampleRep(T.frames, d.p, ['db', 'tilt']), phase: d.phase }; };
    return {
      attached: [], placed: [bench, bell], bell, table: T, poseAt: t => at(t).pose,
      supports: () => [...blocks.map(({ name, c, half, q }) => ({ name, box: { c, half, q }, parts: /^(hips|spine|chest|neck|head|thigh)/, need: true })), { name: 'floor', plane: { p: [0, 0, 0], n: [0, 1, 0] }, parts: /^(foot|toes)/, need: true }],
      loads: () => [{ name: 'dumbbell', p: bell.position.toArray(), f: [0, -T.load, 0] }],
      handles: () => null,
      update(t) { const f = at(t); rig.apply(f.pose, CURL, GRIP); rig.root.position.set(...f.root); rig.root.updateMatrixWorld(true); bell.position.set(...f.db); bell.quaternion.setFromAxisAngle(new THREE.Vector3(1, 0, 0), f.tilt[0]); bell.updateMatrixWorld(true); return f.phase; },
    };
  },
};
