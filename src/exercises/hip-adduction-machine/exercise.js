// Seated hip adduction machine: pads inside the knees, feet on rests, both legs squeezing in about the hips, back on the pad.
// Trunk, thigh, shin and arms from Live Lean TV's side view (youtube.com/watch?v=fpVHoidfg60); how far the legs open and close
// from Colossus Fitness's front view (youtube.com/watch?v=MLBm7i341Rw); see tools/solve-gym-machines.mjs.
import * as THREE from 'three';
import { gymMachine, pad, beam, box, rod, stack, bent, gripBar, behind, RADIUS, V } from '../gym-machines.js';
import { T } from './table.js';
export default gymMachine({
  T, tempo: [['Legs apart', 0.5], ['Squeeze in', 1.5], ['Hold', 0.6], ['Open slowly', 1.6]], grip: 'handle29', fixed: true,
  id: 'hip-adduction-machine', name: 'Hip adduction machine', style: 'Seated', note: 'Measured from Live Lean TV and Colossus Fitness',
  aria: '3D figure for the seated hip adduction machine. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Inner thighs', 1]], weights: { addL: 1, addR: 1 },
  camera: { pos: [2.9, 1.6, 3.4], target: [0, 0.75, 0.1], minDistance: 0.8, orbit: { r: 4.6, y: 1.3, cz: 0.1 } }, load: 'Weight stack',
  loads: (f, T) => ['L', 'R'].map(s => { const k = T.knee[s], q = new THREE.Quaternion().setFromAxisAngle(new V(0, 1, 0), (s === 'L' ? 1 : -1) * f.go[0]), o = new V(...T.pivot[s]); return { name: 'knee pad ' + s, p: new V(...k.c).sub(o).applyQuaternion(q).add(o).toArray(), f: new V(...k.n).applyQuaternion(q).multiplyScalar(0.15).toArray() }; }),
  build(mat, T) {
    const g = new THREE.Group(), legs = {}, [seat, back] = T.pads, st = stack(mat, -0.85, -0.1), s0 = behind(seat, -0.05, 0.02), top = behind(back, 0.24), low = behind(back, -0.22), yp = s0[1] - 0.12;
    pad(g, mat, seat); pad(g, mat, back); beam(g, mat, s0, [0, 0.03, s0[2]], 0.08); beam(g, mat, top, low); beam(g, mat, low, [0, s0[1], s0[2] - 0.05], 0.05); beam(g, mat, top, [0, 0.03, top[2] - 0.05], 0.05);
    beam(g, mat, [0, 0.025, top[2] - 0.12], [0, 0.025, 0.12], 0.05); for (const z of [top[2] - 0.1, 0.12]) box(g, mat, [0.6, 0.05, 0.07], [0, 0.025, z]); box(g, mat, [0.85, 0.05, 0.07], [-0.425, 0.025, -0.1]);
    box(g, mat, [T.pivot.L[0] * 2 + 0.08, 0.05, 0.08], [0, yp - 0.05, 0]); beam(g, mat, [0, yp - 0.05, 0], [0, yp - 0.05, s0[2]], 0.05);
    for (const s of ['L', 'R']) { const k = s === 'L' ? 1 : -1, h = new V(...T.frames[0]['h' + s]), a = new V(...T.frames[0]['a' + s]), e = h.clone().addScaledVector(a, 0.085);
      gripBar(g, mat, h, a, RADIUS.handle29, 0.085); bent(g, mat, [e.toArray(), [k * 0.2, e.y - 0.02, e.z - 0.02], [0, s0[1], s0[2]]], 0.028);
      // everything that swings with the leg, drawn in the first pose and turned about the pivot
      const o = new V(...T.pivot[s]), L = legs[s] = new THREE.Group(), kn = T.knee[s], r = T.rest[s], at = p => new V(...p).sub(o), shift = q => ({ ...q, c: at(q.c).toArray() }); L.position.copy(o); g.add(L); pad(L, mat, shift(kn)); pad(L, mat, shift(r));
      const kc = at(kn.c), rc = at(r.c), d = new V(rc.x, 0, rc.z).normalize(), out = new V(k * d.z, 0, -k * d.x), P = (r, side, y) => d.clone().multiplyScalar(r).addScaledVector(out, side).setY(y).toArray(), face = kc.clone().addScaledVector(new V(...kn.n), -kn.half[1] - 0.012), y1 = rc.y - 0.035;
      rod(L, mat, [0, yp - 0.09, 0], [0, yp + 0.03, 0], 0.03); // the lever stays on the inner side of the leg
      const A = P(0.27, -0.07, yp), up = kc.clone().addScaledVector(new V(...kn.t), -0.02).addScaledVector(new V(...kn.x), -Math.abs(kn.half[0]) * Math.sign(kn.x[1]) * 0.7); bent(L, mat, [[0, yp, 0], A, up.toArray()], 0.036); bent(L, mat, [A, P(0.36, -0.07, y1), P(rc.dot(d), 0, y1)], 0.034); }
    return { placed: [g, st], move(f) { legs.L.rotation.y = f.go[0]; legs.R.rotation.y = -f.go[0]; st.lifted.position.y = -0.28 * f.go[0]; } };
  },
});
