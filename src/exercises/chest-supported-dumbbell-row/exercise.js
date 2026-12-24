// Chest-supported dumbbell row on a low incline bench, legs almost straight behind with the toes on the floor. Technique, angles and
// speed: Renaissance Periodization (youtube.com/watch?v=tZUYS7X50so), who lifts the chest off the pad at the top; elbow path checked
// against PSP Petawawa's side view (youtube.com/watch?v=wvWCXvlKBfg). Bench sizes other than the pad's angle are judgement.
import * as THREE from 'three';
import { dumbbellExercise } from '../dumbbell-common.js';
import { shoulderLift } from '../../core/shoulder-lift.js';
import { pad, padBox, beam, box, rod, behind } from '../gym-machines.js';
import { ROW } from './table.js';
function bench(m) {
  const g = new THREE.Group(), P = ROW.pad, a = behind(P, -0.05, 0.03), b = behind(P, 0.1, 0.03), z0 = P.c[2] - 0.3, z1 = P.c[2] + 0.32; pad(g, m, P);
  beam(g, m, behind(P, -0.17, 0.02), behind(P, 0.17, 0.02), 0.04); beam(g, m, a, [0, 0.13, a[2]], 0.05); beam(g, m, b, [0, 0.13, b[2] + 0.04], 0.04); beam(g, m, [0, 0.13, z0], [0, 0.13, z1 - 0.05], 0.05); // posts and the low rail
  beam(g, m, [0, 0.13, z1 - 0.05], [0, 0.03, z1], 0.05); beam(g, m, [0, 0.13, z0], [0, 0.03, z0 - 0.04], 0.05); box(g, m, [0.4, 0.045, 0.06], [0, 0.0225, z1]); box(g, m, [0.16, 0.045, 0.06], [0, 0.0225, z0 - 0.04]); return g;
}
export default dumbbellExercise({
  id: 'chest-supported-dumbbell-row', name: 'Chest-supported dumbbell row', style: 'Incline bench', note: 'Video keyframes from Renaissance Periodization',
  aria: '3D figure for the chest-supported dumbbell row. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Middle back', 1], ['Lats', .8], ['Rear shoulder', .7], ['Biceps', .5], ['Traps', .4]],
  weights: { midbackL: 1, midbackR: 1, latL: .8, latR: .8, deltrL: .7, deltrR: .7, bicL: .5, bicR: .5, trapL: .4, trapR: .4 },
  table: ROW, load: 0.2, prepareRig: rig => { rig.smooth.from(45, 80); shoulderLift(rig); },
  tempo: [['Arms long', 0.5], ['Pulling', 0.95], ['Top', 0.45], ['Lowering', 1.6]],
  // friction 0.6 (a shirt on a grippy pad, judgement): on a 30 degree slope the usual 0.5 lets the belly slide a little halfway up
  props: m => ({ placed: [bench(m)], supports: [{ ...padBox(ROW.pad), mu: 0.6 }] }),
  camera: { pos: [-3.4, 1.9, -1.2], target: [0, 0.65, 0.3], minDistance: 0.8, orbit: { r: 4.2, y: 1.4, cz: 0.3 } },
});
