// Seated machine chest press: a low-pivot lever on each side, overhand grips level with the chest.
// Angles and tempo measured from Renaissance Periodization's demonstration (youtube.com/watch?v=NwzUje3z0qY); see tools/solve-gym-machines.mjs.
import * as THREE from 'three';
import { gymMachine, pad, beam, box, rod, stack, bent, gripBar, behind, onHands, RADIUS } from '../gym-machines.js';
import { T } from './table.js';
export default gymMachine({
  T, tempo: [['Handles back', 0.6], ['Press', 0.95], ['Arms long', 0.35], ['Return', 1.2]], grip: 'bar28press',
  id: 'machine-chest-press', name: 'Machine chest press', style: 'Seated, overhand grip', note: 'Measured from Renaissance Periodization',
  aria: '3D figure for the seated machine chest press. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Chest', 1], ['Front shoulder, triceps', .6]], weights: { pecL: 1, pecR: 1, deltfL: .6, deltfR: .6, triL: .6, triR: .6 },
  camera: { pos: [3.3, 1.5, 3.5], target: [0, 0.8, 0.1], minDistance: 0.8, orbit: { r: 4.8, y: 1.3, cz: 0.1 } }, load: 'Weight stack',
  loads: f => onHands(f, () => [0, 0, -0.2]),
  build(mat, T) {
    const g = new THREE.Group(), lever = new THREE.Group(), [seat, back] = T.pads, L = T.lever, X = 0.56, h = T.frames[0].hL, st = stack(mat, -0.95, -0.15), s0 = behind(seat, -0.02, 0.02), top = behind(back, 0.2), low = behind(back, -0.2);
    pad(g, mat, seat); pad(g, mat, back); beam(g, mat, s0, [0, 0.03, s0[2]], 0.07); beam(g, mat, top, low); beam(g, mat, low, [0, s0[1], s0[2]], 0.05); beam(g, mat, top, [0, 0.03, top[2] - 0.12], 0.05);
    beam(g, mat, [0, 0.025, top[2] - 0.2], [0, 0.025, 0.3], 0.05); box(g, mat, [0.8, 0.05, 0.07], [0, 0.025, top[2] - 0.16]); box(g, mat, [0.95, 0.05, 0.07], [-0.475, 0.025, -0.15]);
    box(g, mat, [0.84, T.floor, 0.44], [0, T.floor / 2, 0.5]).name = 'foot platform';
    lever.position.set(0, L.p[1], L.p[2]); g.add(lever); // built upright, turned by the lever's angle
    rod(lever, mat, [-X - 0.04, 0, 0], [X + 0.04, 0, 0], 0.02);
    for (const k of [1, -1]) { bent(lever, mat, [[k * X, 0, 0], [k * X, L.r * 0.45, 0.03], [k * X, L.r + 0.02, 0]], 0.05); gripBar(lever, mat, [k * h[0], L.r, 0], [k, 0, 0], RADIUS.bar28press, 0.075, X - h[0] - 0.075); }
    return { placed: [g, st], move(f) { lever.rotation.x = f.go[0]; st.lifted.position.y = 0.55 * (f.go[0] - L.angles[0]); } };
  },
});
