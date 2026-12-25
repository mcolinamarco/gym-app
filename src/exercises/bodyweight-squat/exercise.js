// Bodyweight squat, arms reaching forward on the way down. Side angles and tempo from PureGym, stance from E3 Rehab; see tools/solve-legs-more.mjs.
import { repLength, repDepth, sampleRep } from '../../core/motion.js';
import { openHand } from '../../core/hand-grip.js';
import { HAND } from '../plank/hand.js';
import { TABLE } from './table.js';
const TEMPO = [['Standing', 0.8], ['Lowering', 1.2], ['Bottom', 0.6], ['Rising', 1.0]], CURL = 0.55;
export default {
  id: 'bodyweight-squat', name: 'Bodyweight squat', style: 'Arms reaching forward', note: 'Measured from a PureGym video',
  aria: '3D figure for the bodyweight squat. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Quads', 1], ['Glute max', .8], ['Adductors', .5]], weights: { rfL: .7, rfR: .7, vlL: 1, vlR: 1, vmL: 1, vmR: 1, gmaxL: .8, gmaxR: .8, addL: .5, addR: .5 },
  curl: CURL, length: repLength(TEMPO), tempo: TEMPO,
  camera: { pos: [3.7, 1.5, 2.6], target: [0, 0.85, 0], minDistance: 0.8, orbit: { r: 4.5, y: 1.3, cz: 0 } }, load: 'Body weight',
  prepareRig(rig) { rig.smooth.from(45, 80); this.grip = { L: openHand(rig, 'L', HAND), R: openHand(rig, 'R', HAND) }; }, // the clipping check reads the hand's shape from grip
  create(rig) {
    const hands = { L: openHand(rig, 'L', HAND), R: openHand(rig, 'R', HAND) }, floor = { p: [0, 0, 0], n: [0, 1, 0] }, frameAt = t => { const d = repDepth(TEMPO, t); return { ...sampleRep(TABLE.frames, d.p), phase: d.phase }; };
    return {
      attached: [], placed: [], table: TABLE, poseAt: t => frameAt(t).pose,
      supports: () => ['L', 'R'].map(s => ({ name: 'floor under foot ' + s, plane: floor, parts: new RegExp(`^(foot|toes)${s}$`), need: true })), loads: () => [], handles: () => null,
      update(t) { const f = frameAt(t); rig.apply(f.pose, CURL, hands); rig.root.position.set(...f.root); rig.root.updateMatrixWorld(true); return f.phase; },
    };
  },
};
