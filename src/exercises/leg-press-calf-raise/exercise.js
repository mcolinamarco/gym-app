// Calf raise on the 45-degree leg press: balls of the feet on the plate's lower edge, heels free, knees slightly bent. Same machine as the leg press.
import { makeCreate, repLength } from '../leg-machines.js';
import { build } from '../leg-press/exercise.js';
import { addSoleus } from '../seated-calf-raise/exercise.js';
import { T } from './table.js';
import { M } from './measured.js';
export default {
  id: 'leg-press-calf-raise', name: 'Leg press calf raise', style: '45-degree sled', note: M.note,
  aria: '3D figure for the calf raise on a 45-degree leg press. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Gastrocnemius', 1], ['Soleus', .8]], weights: { gastmL: 1, gastlL: 1, solL: .8, gastmR: 1, gastlR: 1, solR: .8 },
  curl: 0.55, grip: M.gripArg, length: repLength(M.tempo), tempo: M.tempo, prepareRig: addSoleus,
  camera: { pos: [4.1, 1.7, 2.6], target: [0, 0.85, 0.35], minDistance: 0.8, orbit: { r: 4.7, y: 1.4, cz: 0.35 } }, load: 'Plates on the sled',
  create: makeCreate({ T, tempo: M.tempo, grip: M.grip, build: (mat, T, rig) => build(mat, T, rig, T.sole.feet) }),
};
