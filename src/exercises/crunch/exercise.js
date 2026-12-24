// Floor crunch: knees bent, feet flat, arms crossed on the chest; the back rounds until the shoulder blades leave the floor.
// Angles and tempo measured from Scott Herman's side view (youtube.com/watch?v=NGRKFMKhF8s); see tools/solve-abs.mjs.
import { repLength, repDepth, sampleRep } from '../../core/motion.js';
import { blades } from '../../core/shoulder-blades.js';
import { spineCurl } from '../../core/spine-curl.js';
import { restHand } from '../ab-common.js';
import { T } from './table.js';
const TEMPO = [['Down', 0.4], ['Curl up', 0.6], ['Top', 0.3], ['Lower', 0.8]], CURL = 0.55, GRIP = {}, floor = { p: [0, 0, 0], n: [0, 1, 0] };
export default {
  id: 'crunch', name: 'Crunch', style: 'On the floor, arms crossed', note: 'Measured from Scott Herman',
  aria: '3D figure for the floor crunch. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Abs', 1], ['Obliques', .4]],
  weights: { abs1: 1, abs2: 1, abs3: 1, oblL: .4, oblR: .4 },
  curl: CURL, grip: GRIP, length: repLength(TEMPO), tempo: TEMPO, load: 'Body weight',
  camera: { pos: [2.9, 1.1, 1.6], target: [0, 0.2, -0.1], minDistance: 0.8, orbit: { r: 3.4, y: 1.0, cz: -0.1 } },
  prepareRig: rig => { rig.smooth.from(45, 80); blades(rig); spineCurl(rig); for (const s of ['L', 'R']) GRIP[s] = restHand(rig, s); },
  create(rig) {
    const frameAt = t => { const d = repDepth(TEMPO, t); return { ...sampleRep(T.frames, d.p), phase: d.phase }; };
    return {
      attached: [], placed: [], table: T, poseAt: t => frameAt(t).pose, loads: () => [], handles: () => null,
      supports: () => [{ name: 'floor under the back', plane: floor, parts: /^(hips|spine|chest|upperarm|head|neck|thigh)/, need: true }, { name: 'floor under the feet', plane: floor, parts: /^(foot|toes)/, need: true }],
      update(t) { const f = frameAt(t); rig.apply(f.pose, CURL, GRIP); rig.root.position.set(...f.root); rig.root.updateMatrixWorld(true); return f.phase; },
    };
  },
};
