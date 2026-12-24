import '../../core/press-grip.js';
import { standingLift } from '../standing-barbell-common.js';
import { TABLE } from './table.js';
export default standingLift({ id: 'overhead-press', name: 'Overhead press', style: 'Barbell, standing', note: 'Measured from Alan Thrall video', aria: '3D figure for the standing barbell overhead press. Drag to rotate, pinch or scroll to zoom.', legend: [['Shoulders', 1], ['Triceps', .8], ['Upper chest', .5], ['Upper back', .5]], weights: { trap: .5, tri: .8 }, table: TABLE, gripName: 'bar28press', plates: [[0.225, 0.05]], tempo: [['On the shoulders', .6], ['Pressing', 1.2], ['Lockout', .6], ['Lowering', 1.3]], camera: { pos: [3.5, 1.5, 3.9], target: [0, 1.1, 0], minDistance: 0.8, orbit: { r: 5.4, y: 1.3, cz: 0 } } });
