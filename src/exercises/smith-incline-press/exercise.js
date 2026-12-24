// Smith machine incline press. Technique, bench angle and speed: Renaissance Periodization (three-quarter side); grip width and
// elbows: ScottHermanFitness (front). The bar runs on the rails of the shared Smith machine.
import { lyingBarbell } from '../lying-barbell.js';
import { smithMachine, SMITH } from '../smith-machine.js';
import { T } from './table.js';
const [r, t] = SMITH.plates[0];

export default lyingBarbell({
  id: 'smith-incline-press', name: 'Smith machine incline press', style: '30° bench', note: 'Video keyframes from Renaissance Periodization · checked against ScottHermanFitness',
  aria: '3D figure for the Smith machine incline press. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Upper chest', 1], ['Front shoulder', .8], ['Triceps', .7]],
  weights: { pecuL: 1, pecuR: 1, pecL: .5, pecR: .5, deltfL: .8, deltfR: .8, triL: .7, triR: .7 },
  table: T, weight: 0.6, plate: { r, t },
  tempo: [['Top', 0.4], ['Lowering', 1.7], ['Bottom', 0.5], ['Pressing', 0.75]],
  props: (m, { rail }) => { const s = smithMachine(m, { at: { y: rail.y, z: rail.z }, tilt: rail.tilt }); return { bar: s.bar, placed: [s.frame], supports: s.solids() }; },
  camera: { pos: [3.1, 1.7, 2.9], target: [0, 0.95, 0], minDistance: 0.8, orbit: { r: 4.8, y: 1.6, cz: 0 } },
});
