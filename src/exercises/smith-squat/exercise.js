// Smith machine squat: the bar runs on two sloping rails, so it travels forward a little on the way down.
import { standingLift } from '../standing-barbell-common.js';
import { smithMachine, SMITH } from '../smith-machine.js';
import { TABLE } from './table.js';
const lift = standingLift({ id: 'smith-squat', name: 'Smith machine squat', style: 'Bar on the upper back', note: 'Measured from an E3 Rehab video', aria: '3D figure for the Smith machine squat. Drag to rotate, pinch or scroll to zoom.', legend: [['Quads', 1], ['Glute max', .9], ['Adductors', .6]], weights: { rfL: .8, rfR: .8, vlL: 1, vlR: 1, vmL: 1, vmR: 1, gmaxL: .9, gmaxR: .9, addL: .6, addR: .6, erecL: .2, erecR: .2 }, table: TABLE, plates: SMITH.plates, tempo: [['Top', .5], ['Lowering', 1.5], ['Bottom', .3], ['Rising', 1.3]], camera: { pos: [3.1, 1.5, 4.0], target: [0, 0.95, 0], minDistance: 0.8, orbit: { r: 5.4, y: 1.2, cz: 0 } } });
export default { ...lift, create(rig, material) {
  const inst = lift.create(rig, material), smith = smithMachine(material, { at: { y: TABLE.rail.y, z: TABLE.mid + TABLE.rail.z }, tilt: TABLE.rail.tilt }), held = inst.bar;
  return { ...inst, bar: smith.bar, placed: [smith.bar, smith.frame],
    update(t) { const phase = inst.update(t); smith.bar.position.copy(held.position); return phase; },
    supports: () => [...inst.supports(), ...smith.solids(),
      // the rails keep the bar from moving forward or back, so it can steady the back as well as weigh on it
      { name: 'bar on the back', cyl: { p: held.position, a: [1, 0, 0], r: smith.size.barR, half: 0.2 }, parts: /^(chest|neck|upperarm)/, mu: 0.4 }] };
} };
