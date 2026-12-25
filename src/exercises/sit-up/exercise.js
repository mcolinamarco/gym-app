// Sit-up: knees bent, feet held down, fingertips at the temples. Angles, height and tempo measured from Nuffield Health
// (youtube.com/watch?v=onaQ0v_J5uU), whose top is about 58 degrees above the floor, not fully upright; see tools/solve-core.mjs.
import * as THREE from 'three';
import { repLength, repDepth, sampleRep } from '../../core/motion.js';
import { blades } from '../../core/shoulder-blades.js';
import { spineCurl } from '../../core/spine-curl.js';
import { templeHands } from '../core-common.js';
import { T } from './table.js';
const TEMPO = [['Down', 0.4], ['Sit up', 1.2], ['Top', 0.4], ['Lower', 1.4]], CURL = 0.55, GRIP = {}, floor = { p: [0, 0, 0], n: [0, 1, 0] };
export default {
  id: 'sit-up', name: 'Sit-up', style: 'Feet held, hands at the temples', note: 'Measured from Nuffield Health',
  aria: '3D figure for the sit-up. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Abs', 1], ['Obliques', .5], ['Hip flexors, front thighs', .5]],
  weights: { abs1: 1, abs2: 1, abs3: 1, oblL: .5, oblR: .5, rfL: .5, rfR: .5 },
  curl: CURL, grip: GRIP, length: repLength(TEMPO), tempo: TEMPO, load: 'Body weight',
  camera: { pos: [2.9, 1.1, 1.6], target: [0, 0.3, -0.05], minDistance: 0.8, orbit: { r: 3.5, y: 1.0, cz: -0.05 } },
  prepareRig: rig => { rig.smooth.from(45, 80); blades(rig); spineCurl(rig); Object.assign(GRIP, templeHands(rig)); },
  create(rig, mat) {
    // the anchor: a padded bar across the insteps on two short posts, in place of the partner in the video
    const g = new THREE.Group(), { p, r, half } = T.bar, rod = (rad, h, pos, turn) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, h, 28), mat); m.position.set(...pos); if (turn) m.rotation.z = Math.PI / 2; g.add(m); };
    rod(r, 2 * half, p, true); rod(0.014, 2 * half + 0.1, p, true); for (const k of [-1, 1]) { rod(0.014, p[1], [k * (half + 0.04), p[1] / 2, p[2]]); const b = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.012, 0.3), mat); b.position.set(k * (half + 0.04), 0.006, p[2]); g.add(b); }
    const frameAt = t => { const d = repDepth(TEMPO, t); return { ...sampleRep(T.frames, d.p), phase: d.phase }; };
    return {
      attached: [], placed: [g], table: T, poseAt: t => frameAt(t).pose, loads: () => [], handles: () => null,
      supports: () => [{ name: 'floor under the body', plane: floor, parts: /^(hips|spine|chest|upperarm|head|neck|thigh)/, need: true }, { name: 'floor under the feet', plane: floor, parts: /^(foot|toes)/, need: true }, { name: 'foot anchor', cyl: { p, a: [1, 0, 0], r, half }, parts: /^(foot|toes|shin)/, need: true }],
      update(t) { const f = frameAt(t); rig.apply(f.pose, CURL, GRIP); rig.root.position.set(...f.root); rig.root.updateMatrixWorld(true); return f.phase; },
    };
  },
};
