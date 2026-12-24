// Assisted pull-up, kneeling on the machine's pad: overhand on angled handles wider than the shoulders, from straight arms to chin over the hands.
// Angles and tempo from Colossus Fitness (youtube.com/watch?v=gx0RWT7WbmA); body line checked against Laci Renee's side view
// (youtube.com/watch?v=lGCl8kVa6-c); see tools/solve-supported-pulls.mjs. Machine sizes are fitted to this body by eye (judgement).
import * as THREE from 'three';
import { gymMachine, pad, padBox, beam, box, rod, stack, bent, gripBar, RADIUS, V } from '../gym-machines.js';
import { T } from './table.js';
let now = T.frames[0]; const knees = f => ({ ...T.knees, c: [0, f.go[0] - T.knees.half[1], T.knees.c[2]] });
const ex = gymMachine({
  T, tempo: [['Arms long', 0.8], ['Pull', 1.8], ['Top', 0.75], ['Lower', 3.0]], grip: 'db32', fixed: true,
  id: 'assisted-pull-up', name: 'Assisted pull-up', style: 'Kneeling on the machine', note: 'Measured from Colossus Fitness',
  aria: '3D figure for the assisted pull-up machine. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Lats', 1], ['Middle back', .6], ['Biceps', .5], ['Rear shoulder', .4]],
  weights: { latL: 1, latR: 1, midbackL: .6, midbackR: .6, bicL: .5, bicR: .5, deltrL: .4, deltrR: .4 },
  camera: { pos: [-3.0, 1.9, -4.2], target: [0, 1.4, 0.1], minDistance: 0.8, orbit: { r: 5.6, y: 1.7, cz: 0.1 } }, load: 'Assisted by the weight stack',
  build(mat, T) {
    const g = new THREE.Group(), ride = new THREE.Group(), st = stack(mat, -0.85, 0.62, 1.5), F = 0.62, y0 = T.frames[0].go[0], k0 = knees(T.frames[0]);
    for (const s of ['L', 'R']) { const k = s === 'L' ? 1 : -1, h = new V(...T.frames[0]['h' + s]), a = new V(...T.frames[0]['a' + s]).normalize(), i = h.clone().addScaledVector(a, -0.085), o = h.clone().addScaledVector(a, 0.1);
      gripBar(g, mat, h, a, RADIUS.db32, 0.085, 0.015); // each handle ends on a tube that comes over from the front post
      bent(g, mat, [[k * 0.66, 0.03, F], [k * 0.66, 1.75, F], [k * 0.66, 2.2, F - 0.22], [k * 0.66, o.y + 0.02, o.z + 0.04], o.toArray()], 0.05); rod(g, mat, i.toArray(), i.clone().addScaledVector(a, -0.012).toArray(), 0.022);
      rod(g, mat, [k * 0.4, 1.45, F], [k * 0.4, 1.45, 0.02], 0.017); box(g, mat, [0.3, 0.05, 0.05], [k * 0.53, 1.45, F]); box(g, mat, [0.07, 0.05, 1.1], [k * 0.66, 0.025, 0.25]); // dip handles beside the hips
      rod(g, mat, [k * 0.09, 0.05, F], [k * 0.09, 1.65, F], 0.016); }
    for (const y of [0.05, 1.65]) box(g, mat, [1.37, 0.05, 0.05], [0, y, F]);
    // the knee pad and the carriage it rides on, drawn at the bottom of the rep
    pad(ride, mat, k0); box(ride, mat, [0.28, 0.16, 0.06], [0, y0 - 0.12, F]); beam(ride, mat, [0, y0 - 0.098, k0.c[2] - 0.05], [0, y0 - 0.098, F], 0.055); g.add(ride);
    return { placed: [g, st], move(f) { now = f; ride.position.y = f.go[0] - y0; st.lifted.position.y = 0.55 * (T.frames.at(-1).go[0] - f.go[0]); } };
  },
});
const create = ex.create;
ex.create = (rig, mat) => { const inst = create(rig, mat); inst.supports = () => [{ name: 'floor', plane: { p: [0, 0, 0], n: [0, 1, 0] } }, { ...padBox(knees(now)), parts: /^(thigh|shin)/ }]; return inst; };
export default ex;
