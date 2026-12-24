// Push-up. Technique, body angles and speed from E3 Rehab (side-on rep and the view from above); see tools/solve-push-up.mjs.
import { repLength, repDepth, sampleRep } from '../../core/motion.js';
import { blades } from '../../core/shoulder-blades.js';
import { floorHand } from './hand.js';
import { FLOOR_HAND } from './hand-data.js';
import { PUSHUP } from './table.js';

// about 3.1 s down, a short stop, 1.3 s up, as in the video
const TEMPO = [['Top', 0.4], ['Lowering', 3.1], ['Bottom', 0.3], ['Pushing up', 1.3]], CURL = 0.55;

export default {
  id: 'push-up', name: 'Push-up', style: 'Bodyweight', note: 'Video keyframes from E3 Rehab',
  aria: '3D figure for the push-up. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Chest', 1], ['Triceps', .8], ['Front shoulder', .6]],
  weights: { pecL: 1, pecR: 1, triL: .8, triR: .8, deltfL: .6, deltfR: .6 },
  curl: CURL, length: repLength(TEMPO), tempo: TEMPO,
  camera: { pos: [2.9, 1.3, 2.4], target: [0, 0.3, 0.85], minDistance: 0.8, orbit: { r: 3.6, y: 1.2, cz: 0.85 } },
  load: 'Body weight',
  prepareRig: rig => { rig.smooth.from(15, 40); blades(rig); },
  create(rig) {
    const hands = { L: floorHand(rig, 'L', FLOOR_HAND), R: floorHand(rig, 'R', FLOOR_HAND) };
    const frameAt = t => { const d = repDepth(TEMPO, t); return { ...sampleRep(PUSHUP.frames, d.p, ['blades']), phase: d.phase }; };
    const floor = { p: [0, 0, 0], n: [0, 1, 0] };
    return {
      attached: [], placed: [], table: PUSHUP, palmsLoaded: true, poseAt: t => { const fr = frameAt(t); rig.blades = fr.blades[0]; return fr.pose; },
      supports: () => [{ name: 'floor under the hands', plane: floor, parts: /^(hand|f\d\d)/, need: true }, { name: 'floor under the feet', plane: floor, parts: /^(foot|toes)/, need: true }],
      loads: () => [], handles: () => null,
      update(t) { const fr = frameAt(t); rig.blades = fr.blades[0]; rig.apply(fr.pose, CURL, hands); rig.root.position.set(...fr.root); rig.root.updateMatrixWorld(true); return fr.phase; },
    };
  },
};
