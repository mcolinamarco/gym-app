// Glute bridge on the floor, body weight: feet flat, shoulders and head down, arms resting beside the body.
import { repLength, repDepth, sampleRep } from '../../core/motion.js';
import { openHand } from '../../core/hand-grip.js';
import { HAND } from './hand.js';
import { TABLE } from './table.js';
const TEMPO = [['Lying', .7], ['Lifting', 1.3], ['Top, squeeze', 1.4], ['Lowering', 1.4]], CURL = .55;
export default {
  id: 'glute-bridge', name: 'Glute bridge', style: 'On the floor, body weight', note: 'Measured from an E3 Rehab video',
  aria: '3D figure for the glute bridge. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Glute max', 1], ['Hamstrings', .5], ['Adductors', .3], ['Lower back', .3]], weights: { gmaxL: 1, gmaxR: 1, hamL: .5, hamR: .5, addL: .3, addR: .3, erecL: .3, erecR: .3 },
  curl: CURL, length: repLength(TEMPO), tempo: TEMPO,
  camera: { pos: [2.9, 1.1, 2.4], target: [0, .25, .4], minDistance: .8, orbit: { r: 3.6, y: 1.0, cz: .4 } }, load: 'Body weight',
  prepareRig(rig) { this.grip = { L: openHand(rig, 'L', HAND), R: openHand(rig, 'R', HAND) }; }, // the clipping check reads the hand's shape from grip
  create(rig) {
    const hands = { L: openHand(rig, 'L', HAND), R: openHand(rig, 'R', HAND) }, floor = { p: [0, 0, 0], n: [0, 1, 0] }, frameAt = t => { const d = repDepth(TEMPO, t); return { ...sampleRep(TABLE.frames, d.p), phase: d.phase }; };
    return {
      attached: [], placed: [], table: TABLE, poseAt: t => frameAt(t).pose,
      supports: () => [['back', /^(chest|spine|hips|thigh.)$/], ['head', /^head$/], ['feet', /^(foot|toes)/], ['arms', /^(upperarm|forearm|hand|f\d\d)/]].map(([n, parts]) => ({ name: 'floor under the ' + n, plane: floor, parts, need: true })),
      loads: () => [], handles: () => null,
      update(t) { const f = frameAt(t); rig.apply(f.pose, CURL, hands); rig.root.position.set(...f.root); rig.root.updateMatrixWorld(true); return f.phase; },
    };
  },
};
