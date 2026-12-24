// Dip on parallel bars, knees bent behind. From Renaissance Periodization, side-on depth and lean from E3 Rehab; see tools/solve-chest-triceps.mjs.
import * as THREE from 'three';
import { handGrip } from '../../core/hand-grip.js';
import '../../core/press-grip.js';
import { blades } from '../../core/shoulder-blades.js';
import { repLength, repDepth, sampleRep } from '../../core/motion.js';
import { T } from './table.js';

const TEMPO = [['Top', 0.4], ['Lowering', 1.4], ['Bottom', 0.5], ['Pressing', 0.9]], GRIP = handGrip('db32press'), CURL = 0.55;
export const STAND = { r: 0.016, front: 0.62, back: -0.16 }; // bar radius, and how far each bar runs ahead of and behind the hand, metres

function makeStand(material) {
  const g = new THREE.Group(), [x, y, z] = T.hand, V = THREE.Vector3;
  const box = (w, h, d, p) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material); m.position.set(...p); g.add(m); };
  for (const s of [-1, 1]) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(STAND.r, STAND.r, STAND.front - STAND.back, 24), material); m.quaternion.setFromUnitVectors(new V(0, 1, 0), new V(0, 0, 1)); m.position.set(s * x, y, z + (STAND.front + STAND.back) / 2); g.add(m);
    box(0.06, y + 0.06, 0.06, [s * x, (y + 0.06) / 2, z + STAND.front + 0.03]); box(0.06, 0.05, 1.3, [s * x, 0.025, z + 0.1]);
  }
  box(2 * x, 0.06, 0.06, [0, y - 0.3, z + STAND.front + 0.03]);
  return g;
}
export default {
  id: 'dip', name: 'Dip', style: 'Parallel bars', note: 'Video keyframes from Renaissance Periodization and E3 Rehab',
  aria: '3D figure for the parallel bar dip. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Chest', 1], ['Triceps', .9], ['Front shoulder', .6]],
  weights: { pecL: 1, pecR: 1, triL: .9, triR: .9, deltfL: .6, deltfR: .6 },
  curl: CURL, grip: GRIP, length: repLength(TEMPO), tempo: TEMPO,
  camera: { pos: [-3.0, 1.9, 3.4], target: [0, 1.15, 0], minDistance: 0.8, orbit: { r: 4.6, y: 1.8, cz: 0 } },
  load: 'Bodyweight',
  prepareRig: rig => { rig.smooth.from(...T.smooth); blades(rig); rig.blades = T.blades; },
  create(rig, material) {
    const stand = makeStand(material), frameAt = t => { const d = repDepth(TEMPO, t); return { ...sampleRep(T.frames, d.p, []), phase: d.phase }; };
    const at = s => new THREE.Vector3((s === 'L' ? 1 : -1) * T.hand[0], T.hand[1], T.hand[2]);
    return {
      attached: [], placed: [stand], table: T, poseAt: t => frameAt(t).pose,
      supports: () => [{ name: 'floor', plane: { p: [0, 0, 0], n: [0, 1, 0] } }],
      loads: () => [],
      handles: s => ({ p: at(s), a: new THREE.Vector3(0, 0, 1), r: STAND.r, grip: 'db32press', fixed: true }),
      update(t) { const fr = frameAt(t); rig.apply(fr.pose, CURL, GRIP); rig.root.position.set(...fr.root); rig.root.updateMatrixWorld(true); return fr.phase; },
    };
  },
};
