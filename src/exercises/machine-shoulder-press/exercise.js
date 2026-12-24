// Seated machine shoulder press: lever arms that pivot behind the shoulders, overhand on angled grips, back pad leaned back.
// Angles and tempo measured from Renaissance Periodization's demonstration (youtube.com/watch?v=WvLMauqrnK8); see tools/solve-gym-machines.mjs.
import * as THREE from 'three';
import { gymMachine, pad, beam, box, rod, stack, bent, gripBar, behind, onHands, RADIUS, V } from '../gym-machines.js';
import { T } from './table.js';
export default gymMachine({
  T, tempo: [['Handles low', 0.85], ['Press', 0.65], ['Arms long', 0.5], ['Lower', 1.2]], grip: 'bar28press',
  id: 'machine-shoulder-press', name: 'Machine shoulder press', style: 'Seated, overhand grip', note: 'Measured from Renaissance Periodization',
  aria: '3D figure for the seated machine shoulder press. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Front and side shoulder', 1], ['Triceps', .6], ['Upper chest', .35]], weights: { deltfL: 1, deltfR: 1, deltsL: .8, deltsR: .8, triL: .6, triR: .6, pecuL: .35, pecuR: .35, trap: .3 },
  camera: { pos: [3.4, 1.6, 3.5], target: [0, 0.9, -0.05], minDistance: 0.8, orbit: { r: 5.1, y: 1.4, cz: -0.05 } }, load: 'Weight stack',
  loads: f => onHands(f, () => [0, -0.15, 0]),
  build(mat, T) {
    const g = new THREE.Group(), lever = new THREE.Group(), [seat, back] = T.pads, L = T.lever, X = 0.52, h = T.frames[0].hL, st = stack(mat, -0.95, -0.2), s0 = behind(seat, -0.02, 0.02), top = behind(back, 0.22), low = behind(back, -0.2), [py, pz] = [L.p[1], L.p[2]];
    pad(g, mat, seat); pad(g, mat, back); beam(g, mat, s0, [0, 0.03, s0[2] + 0.12], 0.07); beam(g, mat, top, low); beam(g, mat, low, [0, s0[1], s0[2]], 0.05);
    bent(g, mat, [[0, 0.03, s0[2] + 0.2], [0, 0.03, pz + 0.12], [0, 0.16, pz], [0, py, pz]], 0.07); beam(g, mat, top, [0, top[1], pz], 0.05); box(g, mat, [0.75, 0.05, 0.07], [0, 0.025, pz + 0.1]); box(g, mat, [0.95, 0.05, 0.07], [-0.475, 0.025, -0.2]);
    lever.position.set(0, py, pz); g.add(lever); rod(lever, mat, [-X, 0, 0], [X, 0, 0], 0.03);
    // each grip slopes from the lever's end forward and in, and turns with the lever
    for (const k of [1, -1]) { const s = k > 0 ? 'L' : 'R', a0 = L.angles[0], c = new V(k * h[0], L.r * Math.cos(a0), L.r * Math.sin(a0)), a = new V(...T.frames[0]['a' + s]), out = (X - h[0]) / Math.abs(a.x);
      gripBar(lever, mat, c, a, RADIUS.bar28press, 0.085, out - 0.085); beam(lever, mat, [k * X, 0, 0], c.addScaledVector(a, out).toArray(), 0.05); }
    return { placed: [g, st], move(f) { lever.rotation.x = f.go[0] - L.angles[0]; st.lifted.position.y = 0.35 * (L.angles[0] - f.go[0]); } };
  },
});
