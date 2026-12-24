import { standingLift } from '../standing-barbell-common.js';
import { TABLE } from './table.js';
export default standingLift({ id: 'squat', name: 'Squat', style: 'Barbell, high bar', note: 'draft', aria: 'x', legend: [['Quads', 1]], weights: { rfL: .8, rfR: .8, vlL: 1, vlR: 1, vmL: 1, vmR: 1, gmaxL: 1, gmaxR: 1, addL: .6, addR: .6, erecL: .4, erecR: .4 }, table: TABLE, plates: [[0.225, 0.05]], tempo: [['Top', .6], ['Lowering', 2], ['Bottom', .2], ['Rising', 1.4]], camera: { pos: [3.5, 1.4, 3.6], target: [0, 0.85, 0], minDistance: 0.8, orbit: { r: 4.8, y: 1.1, cz: 0 } } });
