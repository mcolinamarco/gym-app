// Rack pull: a deadlift from pins just below the knee. The stand (posts behind the lifter, safety arms under the bar) is drawn
// simpler than the full rack in the video, so that it doesn't hide the body.
import * as THREE from 'three';
import { standingLift } from '../standing-barbell-common.js';
import { BAR } from '../../core/props-barbell.js';
import { TABLE } from './table.js';
const X = 0.59, W = 0.05, POST = 1.25, BACK = -0.62, FRONT = 0.42, TOP = TABLE.frames[0].bar[1] - BAR.r - 0.0005;   // metres; TOP = upper face of the safety arms
export const PARTS = [-1, 1].flatMap(s => [
  { c: [s * X, POST / 2, BACK], half: [W / 2, POST / 2, W / 2] },                                      // post
  { c: [s * X, W / 2, (BACK + FRONT) / 2], half: [W / 2, W / 2, (FRONT - BACK) / 2] },                 // floor beam
  { c: [s * X, TOP - W / 2, (BACK + FRONT) / 2], half: [W / 2, W / 2, (FRONT - BACK) / 2] },           // safety arm
  { c: [s * X, (TOP - W) / 2, FRONT - W / 2], half: [W / 2, (TOP - W) / 2, W / 2] },                   // front leg under it
]).concat([{ c: [0, W / 2, BACK], half: [X, W / 2, W / 2] }, { c: [0, POST - W / 2, BACK], half: [X, W / 2, W / 2] }]);
const lift = standingLift({
  id: 'rack-pull', name: 'Rack pull', style: 'Barbell, from just below the knee', note: 'Measured from Barbell Logic and T Nation videos',
  aria: '3D figure for the rack pull. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Glute max', 1], ['Lower back', .9], ['Hamstrings', .8], ['Upper back', .6]],
  weights: { gmaxL: 1, gmaxR: 1, erecL: .9, erecR: .9, hamL: .8, hamR: .8, trap: .6, midback: .5, latL: .4, latR: .4, vlL: .3, vlR: .3, vmL: .3, vmR: .3, fflexL: .4, fflexR: .4 },
  table: TABLE, plates: [[0.225, 0.05]], tempo: [['On the pins', .9], ['Pulling', .9], ['Lockout', 1.1], ['Lowering', 1.6]],
  camera: { pos: [3.5, 1.4, 3.6], target: [0, 0.85, 0], minDistance: 0.8, orbit: { r: 4.8, y: 1.1, cz: 0 } },
});
export default { ...lift, create(rig, material) {
  const inst = lift.create(rig, material), stand = new THREE.Group(), own = inst.supports;
  for (const { c, half } of PARTS) { const m = new THREE.Mesh(new THREE.BoxGeometry(...half.map(h => 2 * h)), material); m.position.set(...c); stand.add(m); }
  return { ...inst, placed: [...inst.placed, stand], supports: () => [...own(), ...PARTS.map(box => ({ name: 'rack', box, parts: /^$/ }))] };
} };
