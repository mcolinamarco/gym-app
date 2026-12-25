// Nordic hamstring curl: kneeling on a pad with the ankles held under a fixed roller; the body leans forward from the knees, the hands
// catch the floor and push back up. Measured from E3 Rehab against time (the way up differs from the way down); see tools/solve-legs-more.mjs.
// The roller holds the ankles down: it is the support that keeps the lean in balance. Pad and frame sizes are judgement.
import * as THREE from 'three';
import { sampleLoop } from '../../core/motion.js';
import { blades } from '../../core/shoulder-blades.js';
import { beam, box, rod, roller } from '../leg-machines.js';
import { floorHand } from '../push-up/hand.js';
import { FLOOR_HAND } from '../push-up/hand-data.js';
import { TABLE as T } from './table.js';
const CURL = 0.55, PHASES = [[0.4, 'Upright'], [2.3, 'Leaning, hamstrings braking'], [2.75, 'Hands catch the floor'], [3.4, 'Pushing off with the hands'], [4.7, 'Back up'], [T.seconds, 'Upright']];
const handsOf = rig => ({ L: floorHand(rig, 'L', FLOOR_HAND), R: floorHand(rig, 'R', FLOOR_HAND) });
export default {
  id: 'nordic-hamstring-curl', name: 'Nordic hamstring curl', style: 'Ankles under a roller', note: 'Measured from an E3 Rehab video',
  aria: '3D figure for the Nordic hamstring curl. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Hamstrings', 1], ['Glutes', .4], ['Lower back', .3]], weights: { hamL: 1, hamR: 1, gmaxL: .4, gmaxR: .4, erecL: .3, erecR: .3 },
  curl: CURL, length: T.seconds,
  camera: { pos: [3.7, 1.3, 2.4], target: [0, 0.55, 0.3], minDistance: 0.8, orbit: { r: 4.6, y: 1.1, cz: 0.3 } }, load: 'Body weight',
  prepareRig(rig) { rig.smooth.from(15, 40); blades(rig); rig.blades = T.blades; this.grip = handsOf(rig); }, // the clipping check reads the hand's shape from grip
  create(rig, mat) {
    const hands = handsOf(rig), g = new THREE.Group(), { top, z } = T.pad, r = T.roller, back = r.p[2] - 0.02, mid = (z[0] + z[1]) / 2, half = [0.22, top / 2, (z[1] - z[0]) / 2], roll = roller(mat, r.r, r.half); roll.position.set(...r.p);
    box(g, mat, half.map(h => h * 2), [0, top / 2, mid]).name = 'kneeling pad'; // frame: two posts beside the ankles carry the roller's axle
    for (const k of [-1, 1]) { beam(g, mat, [k * 0.32, 0.03, z[1] - 0.05], [k * 0.32, 0.03, back - 0.3], 0.05); beam(g, mat, [k * 0.32, 0.03, back], [k * 0.32, r.p[1] + 0.07, back], 0.05); beam(g, mat, [k * 0.32, r.p[1], back], [k * 0.32, 0.03, back - 0.26], 0.035); }
    rod(g, mat, [-0.32, r.p[1], r.p[2]], [0.32, r.p[1], r.p[2]], 0.016); box(g, mat, [0.64, 0.04, 0.05], [0, 0.02, back - 0.3]); box(g, mat, [0.64, 0.03, 0.05], [0, 0.015, z[0] - 0.03]);
    const floor = { p: [0, 0, 0], n: [0, 1, 0] };
    return {
      attached: [], placed: [g, roll], table: T, palmsLoaded: true, poseAt: t => sampleLoop(T.frames, T.seconds, t).pose,
      supports: () => [{ name: 'floor', plane: floor }, { name: 'kneeling pad', need: true, box: { c: [0, top / 2, mid], half } }, { name: 'ankle roller', need: true, cyl: { p: r.p, a: [1, 0, 0], r: r.r, half: r.half } }],
      loads: () => [], handles: () => null,
      update(t) { const f = sampleLoop(T.frames, T.seconds, t), at = ((t % T.seconds) + T.seconds) % T.seconds; rig.apply(f.pose, CURL, hands); rig.root.position.set(...f.root); rig.root.updateMatrixWorld(true); return PHASES.find(([end]) => at <= end)[1]; },
    };
  },
};
