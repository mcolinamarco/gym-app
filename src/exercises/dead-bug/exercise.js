// Dead bug: on the back, one leg straightens as the opposite arm reaches overhead, then the other side.
// Angles and tempo measured from E3 Rehab's side view (youtube.com/watch?v=BZYaCzbP09M); see tools/solve-core.mjs.
import { blades } from '../../core/shoulder-blades.js';
import { spineCurl } from '../../core/spine-curl.js';
import { bothSides, flatHands } from '../core-common.js';
import { T } from './table.js';
const TEMPO = [['Start', 0.4], ['Reach out', 1.4], ['Hold', 0.7], ['Return', 1.1]], REP = bothSides(TEMPO), CURL = 0.55, GRIP = {}, floor = { p: [0, 0, 0], n: [0, 1, 0] };
export default {
  id: 'dead-bug', name: 'Dead bug', style: 'Alternating sides', note: 'Measured from E3 Rehab',
  aria: '3D figure for the dead bug. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Abs', 1], ['Obliques', .6], ['Hip flexors, front thighs', .4]],
  weights: { abs1: 1, abs2: 1, abs3: 1, oblL: .6, oblR: .6, rfL: .4, rfR: .4 },
  curl: CURL, grip: GRIP, length: REP.length, tempo: TEMPO, load: 'Body weight',
  camera: { pos: [2.9, 1.4, 1.6], target: [0, 0.3, -0.1], minDistance: 0.8, orbit: { r: 3.7, y: 1.2, cz: -0.1 } },
  prepareRig: rig => { rig.smooth.from(15, 40); blades(rig); spineCurl(rig); Object.assign(GRIP, flatHands(rig)); },
  create(rig) {
    const frameAt = t => REP.at(T.frames, t);
    return {
      attached: [], placed: [], table: T, poseAt: t => frameAt(t).pose, loads: () => [], handles: () => null,
      supports: () => [{ name: 'floor under the back', plane: floor, parts: /^(hips|spine|chest|upperarm|head|neck)/, need: true }],
      update(t) { const f = frameAt(t); rig.apply(f.pose, CURL, GRIP); rig.root.position.set(...f.root); rig.root.updateMatrixWorld(true); return f.phase; },
    };
  },
};
