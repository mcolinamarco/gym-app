// Machine chest fly on the overhead-arm machine: vertical handles, long arms with a slight elbow bend, hands almost meeting.
// Angles and tempo measured from Renaissance Periodization's demonstration (youtube.com/watch?v=FDay9wFe5uE); see tools/solve-gym-machines.mjs.
import { gymMachine, flyMachine, onHands } from '../gym-machines.js';
import { T } from './table.js';
export default gymMachine({
  T, tempo: [['Open', 0.9], ['Squeeze', 1.0], ['Together', 0.9], ['Return', 1.3]], grip: 'db32',
  id: 'pec-deck-fly', name: 'Pec deck fly', style: 'Machine, handles', note: 'Measured from Renaissance Periodization',
  aria: '3D figure for the machine chest fly. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Chest', 1], ['Front shoulder', .5]], weights: { pecL: 1, pecR: 1, deltfL: .5, deltfR: .5, bicL: .2, bicR: .2 },
  camera: { pos: [2.9, 1.6, 4.3], target: [0, 0.95, 0.05], minDistance: 0.8, orbit: { r: 5.4, y: 1.4, cz: 0.05 } }, load: 'Weight stack',
  loads: f => onHands(f, s => { const g = f.go[0], k = s === 'L' ? 1 : -1; return [k * 0.08 * Math.sin(g), 0, -0.08 * Math.cos(g)]; }), // back along the handle's arc
  build: (mat, T) => flyMachine(mat, T, -0.62),
});
