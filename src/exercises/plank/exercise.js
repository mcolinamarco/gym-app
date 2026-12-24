// Forearm plank, a hold: only the breath moves. Body line, arms and head from NASM's side view (youtube.com/watch?v=mwlp75MS6Rg);
// how wide the elbows and feet are, and the breathing, are judgement. See tools/solve-plank.mjs.
import { repLength, repDepth, sampleRep } from '../../core/motion.js';
import { blades } from '../../core/shoulder-blades.js';
import { openHand } from '../../core/hand-grip.js';
import { HAND } from './hand.js';
import { PLANK } from './table.js';

const TEMPO = [['Hold', 0.4], ['Hold, breathe in', 1.8], ['Hold', 0.2], ['Hold, breathe out', 2.2]], CURL = 0.55;

export default {
  id: 'plank', name: 'Plank', style: 'On the forearms', note: 'Measured from NASM',
  aria: '3D figure for the forearm plank. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Abs', 1], ['Obliques', .6], ['Glutes', .4], ['Front thighs, shoulders', .3]],
  weights: { abs1: 1, abs2: 1, abs3: 1, oblL: .6, oblR: .6, gmaxL: .4, gmaxR: .4, rfL: .3, rfR: .3, deltfL: .3, deltfR: .3 },
  curl: CURL, length: repLength(TEMPO), tempo: TEMPO,
  camera: { pos: [2.9, 1.2, 2.4], target: [0, 0.25, 0.8], minDistance: 0.8, orbit: { r: 3.6, y: 1.1, cz: 0.8 } },
  load: 'Body weight',
  prepareRig: rig => { rig.smooth.from(15, 40); blades(rig); },
  create(rig) {
    const hands = { L: openHand(rig, 'L', HAND), R: openHand(rig, 'R', HAND) }, floor = { p: [0, 0, 0], n: [0, 1, 0] };
    const frameAt = t => { const d = repDepth(TEMPO, t); return { ...sampleRep(PLANK.frames, d.p, ['blades']), phase: d.phase }; };
    return {
      attached: [], placed: [], table: PLANK, poseAt: t => { const f = frameAt(t); rig.blades = f.blades[0]; return f.pose; },
      supports: () => [{ name: 'floor under the forearms', plane: floor, parts: /^(forearm|upperarm|hand|f\d\d)/, need: true }, { name: 'floor under the feet', plane: floor, parts: /^(foot|toes)/, need: true }],
      loads: () => [], handles: () => null,
      update(t) { const f = frameAt(t); rig.blades = f.blades[0]; rig.apply(f.pose, CURL, hands); rig.root.position.set(...f.root); rig.root.updateMatrixWorld(true); return f.phase; },
    };
  },
};
