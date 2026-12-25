// Side plank on the right forearm, legs straight and stacked, top hand on the hip. A hold: only the breath moves. Body line and arms from
// E3 Rehab (youtube.com/watch?v=eRygfYEe1hs); the fore-aft line of the hips and the breathing are judgement. See tools/solve-core.mjs.
import { repLength, repDepth, sampleRep } from '../../core/motion.js';
import { blades } from '../../core/shoulder-blades.js';
import { spineCurl } from '../../core/spine-curl.js';
import { handGrip } from '../../core/hand-grip.js';
import { HIP_HAND } from '../../core/hand-rest-data.js';
import { T } from './table.js';
const TEMPO = [['Hold', 0.4], ['Hold, breathe in', 1.8], ['Hold', 0.2], ['Hold, breathe out', 2.2]], CURL = 0.55, GRIP = { L: HIP_HAND.L, R: handGrip('bar28').R }, floor = { p: [0, 0, 0], n: [0, 1, 0] };
export default {
  id: 'side-plank', name: 'Side plank', style: 'On the right forearm, legs straight', note: 'Measured from E3 Rehab',
  aria: '3D figure for the side plank. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Lower-side obliques', 1], ['Side of the hip', .7], ['Abs', .4], ['Shoulder', .35]],
  weights: { oblR: 1, gmedR: .7, abs1: .4, abs2: .4, abs3: .4, deltsR: .35, oblL: .25 },
  curl: CURL, grip: GRIP, length: repLength(TEMPO), tempo: TEMPO, load: 'Body weight',
  camera: { pos: [1.4, 1.1, 3.4], target: [0.45, 0.35, 0], minDistance: 0.8, orbit: { r: 3.6, y: 1.0, cz: 0 } },
  prepareRig: rig => { rig.smooth.from(30, 60); blades(rig); spineCurl(rig); },
  create(rig) {
    const frameAt = t => { const d = repDepth(TEMPO, t); return { ...sampleRep(T.frames, d.p, ['blades']), phase: d.phase }; };
    return {
      attached: [], placed: [], table: T, poseAt: t => { const f = frameAt(t); rig.blades = f.blades[0]; return f.pose; }, loads: () => [], handles: () => null,
      supports: () => [{ name: 'floor under the forearm', plane: floor, parts: /^(forearm|upperarm|hand|f\d\d)/, need: true }, { name: 'floor under the foot', plane: floor, parts: /^(foot|toes)/, need: true }],
      update(t) { const f = frameAt(t); rig.blades = f.blades[0]; rig.apply(f.pose, CURL, GRIP); rig.root.position.set(...f.root); rig.root.updateMatrixWorld(true); return f.phase; },
    };
  },
};
