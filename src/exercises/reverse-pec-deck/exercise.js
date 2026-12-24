// Machine reverse fly: facing the pad on the overhead-arm machine, long arms sweeping out and back at shoulder height.
// Angles and tempo measured from Renaissance Periodization's demonstration (youtube.com/watch?v=5YK4bgzXDp0); see tools/solve-gym-machines.mjs.
import { gymMachine, flyMachine, onHands } from '../gym-machines.js';
import { T } from './table.js';
export default gymMachine({
  T, tempo: [['Arms forward', 0.8], ['Pull back', 0.8], ['Hold', 0.75], ['Return', 1.0]], grip: 'db32',
  id: 'reverse-pec-deck', name: 'Reverse pec deck', style: 'Machine, facing the pad', note: 'Measured from Renaissance Periodization',
  aria: '3D figure for the machine reverse fly. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Rear shoulder', 1], ['Middle back', .7]], weights: { deltrL: 1, deltrR: 1, midback: .7, trap: .5, deltsL: .3, deltsR: .3 },
  camera: { pos: [-3.0, 1.7, -4.0], target: [0, 0.95, 0.25], minDistance: 0.8, orbit: { r: 5.4, y: 1.5, cz: 0.25 } }, load: 'Weight stack',
  loads: f => onHands(f, s => { const g = f.go[0], k = s === 'L' ? 1 : -1; return [-k * 0.05 * Math.sin(g), 0, 0.05 * Math.cos(g)]; }), // forward along the handle's arc
  build: (mat, T) => flyMachine(mat, T, 0.62),
});
