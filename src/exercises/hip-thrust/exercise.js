import { standingLift } from '../standing-barbell-common.js';
import { makeBench, BENCH } from '../../core/props.js';
import { TABLE } from './table.js';
const lift = standingLift({ id: 'hip-thrust', name: 'Hip thrust', style: 'Barbell, back on a bench', note: 'Measured from RP and Girls Gone Strong videos', aria: '3D figure for the barbell hip thrust. Drag to rotate, pinch or scroll to zoom.', legend: [['Glute max', 1], ['Hamstrings', .5], ['Quads', .4], ['Adductors', .4]], weights: { gmaxL: 1, gmaxR: 1, hamL: .5, hamR: .5, vlL: .4, vlR: .4, vmL: .4, vmR: .4, addL: .4, addR: .4 }, table: TABLE, plates: [[0.225, 0.05]], tempo: [['Bottom', .4], ['Lifting', .9], ['Top', .9], ['Lowering', 1.1]], camera: { pos: [3.3, 1.5, 2.8], target: [0, 0.5, 0.25], minDistance: 0.8, orbit: { r: 4.3, y: 1.1, cz: 0.2 } } });
export default { ...lift, create(rig, material) {
  const inst = lift.create(rig, material), bench = makeBench(material, 0, TABLE.edge), floorAndBar = inst.supports;
  return { ...inst, placed: [...inst.placed, bench], supports: () => [...floorAndBar(), { name: 'bench', box: { c: [0, BENCH.top - BENCH.pad / 2, TABLE.edge - BENCH.len / 2], half: [BENCH.w / 2, BENCH.pad / 2, BENCH.len / 2] }, parts: /^(chest|spine)/, need: true }] };
} };
