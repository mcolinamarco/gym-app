import { standingLift } from '../standing-barbell-common.js';
import './grip.js';
import { TABLE } from './table.js';
export default standingLift({ gripName: 'bar28curl', id: 'barbell-curl', name: 'Barbell curl', style: 'Straight bar, standing', note: 'Measured from Barbell Logic video', aria: '3D figure for the standing barbell curl. Drag to rotate, pinch or scroll to zoom.', legend: [['Biceps', 1], ['Forearms', .5]], weights: { bicL: 1, bicR: 1, fflexL: .5, fflexR: .5 }, table: TABLE, plates: [[0.225, 0.03]], tempo: [['Arms straight', .5], ['Curling', 1.1], ['Top', .5], ['Lowering', 1.5]], camera: { pos: [3.5, 1.4, 3.6], target: [0, 0.9, 0], minDistance: 0.8, orbit: { r: 4.8, y: 1.15, cz: 0 } } });
