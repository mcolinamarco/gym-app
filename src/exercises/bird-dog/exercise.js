// Bird dog: on hands and knees, one leg and the opposite arm reach out level, then the other side.
// Angles and tempo measured from NASM's side view (youtube.com/watch?v=ZdAHe9_HeEw), checked against Hinge Health's; see tools/solve-core.mjs.
import { blades } from '../../core/shoulder-blades.js';
import { spineCurl } from '../../core/spine-curl.js';
import { floorHand } from '../push-up/hand.js';
import { FLOOR_HAND } from '../push-up/hand-data.js';
import { bothSides } from '../core-common.js';
import { T } from './table.js';
const TEMPO = [['Start', 0.5], ['Reach out', 1.2], ['Hold', 0.8], ['Return', 1.1]], REP = bothSides(TEMPO), CURL = 0.55, GRIP = {}, floor = { p: [0, 0, 0], n: [0, 1, 0] };
export default {
  id: 'bird-dog', name: 'Bird dog', style: 'Alternating sides', note: 'Measured from NASM',
  aria: '3D figure for the bird dog. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Glutes', 1], ['Lower back', .8], ['Abs, obliques', .6], ['Shoulders', .5]],
  weights: { gmaxL: 1, gmaxR: 1, erecL: .8, erecR: .8, abs1: .6, abs2: .6, abs3: .6, oblL: .6, oblR: .6, deltfL: .5, deltfR: .5, hamL: .5, hamR: .5 },
  curl: CURL, grip: GRIP, length: REP.length, tempo: TEMPO, load: 'Body weight',
  camera: { pos: [3.1, 1.3, 1.9], target: [0, 0.4, 0.15], minDistance: 0.8, orbit: { r: 3.7, y: 1.2, cz: 0.15 } },
  prepareRig: rig => { rig.smooth.from(30, 65); blades(rig); spineCurl(rig); for (const s of ['L', 'R']) GRIP[s] = floorHand(rig, s, FLOOR_HAND); },
  create(rig) {
    const frameAt = t => REP.at(T.frames, t);
    return {
      attached: [], placed: [], table: T, palmsLoaded: true, poseAt: t => frameAt(t).pose, loads: () => [], handles: () => null,
      supports: () => [{ name: 'floor under the hands', plane: floor, parts: /^(hand|f\d\d)/, need: true }, { name: 'floor under the knees', plane: floor, parts: /^(shin|thigh)/, need: true }, { name: 'floor under the feet', plane: floor, parts: /^(foot|toes)/, need: true }],
      update(t) { const f = frameAt(t); rig.apply(f.pose, CURL, GRIP); rig.root.position.set(...f.root); rig.root.updateMatrixWorld(true); return f.phase; },
    };
  },
};
