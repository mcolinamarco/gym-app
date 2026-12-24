// Machine row with a chest pad: leaning on the pad, knees bent, feet on tilted plates, one lever with a handle on each side.
// Angles, tempo and layout from Renaissance Periodization (youtube.com/watch?v=_FrrYQxA6kc); see tools/solve-supported-pulls.mjs.
// Machine sizes are fitted to this body by eye (judgement).
import * as THREE from 'three';
import { gymMachine, pad, padBox, beam, box, rod, stack, bent, gripBar, behind, onHands, RADIUS } from '../gym-machines.js';
import { T } from './table.js';
const steps = ['L', 'R'].map(s => ({ ...T.step, name: 'foot plate ' + s, c: [(s === 'L' ? 1 : -1) * 0.135, T.step.c[1], T.step.c[2]], half: [0.055, ...T.step.half.slice(1)] }));
const ex = gymMachine({
  T, tempo: [['Arms long', 0.5], ['Pull', 1.0], ['Squeeze', 0.45], ['Return', 1.5]], grip: 'bar28press', fixed: true,
  id: 'machine-row', name: 'Machine row', style: 'Chest on the pad', note: 'Measured from Renaissance Periodization',
  aria: '3D figure for the machine row with a chest pad. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Lats', 1], ['Middle back', .9], ['Rear shoulder', .6], ['Biceps', .5], ['Traps', .4]],
  weights: { latL: 1, latR: 1, midbackL: .9, midbackR: .9, deltrL: .6, deltrR: .6, bicL: .5, bicR: .5, trapL: .4, trapR: .4 },
  camera: { pos: [3.6, 2.0, -2.0], target: [0, 0.85, 0.3], minDistance: 0.8, orbit: { r: 4.7, y: 1.6, cz: 0.3 } }, load: 'Weight stack',
  build(mat, T) {
    const g = new THREE.Group(), lever = new THREE.Group(), P = T.pads[0], st = stack(mat, -0.8, 0.75), [, py, pz] = T.lever.p, r = T.lever.r, FRONT = 1.0, h = T.frames[0].hL[0];
    pad(g, mat, P);
    for (const k of [-1, 1]) { const up = behind(P, 0.12, 0.02, k * 0.085), dn = behind(P, -0.12, 0.02, k * 0.085), foot = [k * 0.085, 0.04, FRONT], m = [0, 1, 2].map(i => up[i] + (foot[i] - up[i]) * 0.45); beam(g, mat, up, foot, 0.045); beam(g, mat, dn, m, 0.035);
      beam(g, mat, [k * 0.135, 0.025, -0.3], [k * 0.135, 0.025, FRONT], 0.05); box(g, mat, [0.05, py + 0.03, 0.06], [k * 0.06, (py + 0.03) / 2, pz]); box(g, mat, [0.12, 0.04, 0.06], [k * 0.095, 0.03, pz]); }
    for (const s of steps) { pad(g, mat, s); const b = behind(s, -0.02, 0, s.c[0]); beam(g, mat, b, [b[0], 0.04, b[2] - 0.06], 0.04); }
    for (const z of [-0.3, FRONT]) box(g, mat, [0.7, 0.05, 0.07], [0, 0.025, z]); box(g, mat, [0.8, 0.05, 0.07], [-0.4, 0.025, 0.75]); rod(g, mat, [-0.09, py, pz], [0.09, py, pz], 0.018);
    // the lever, drawn upright: one beam that bows forward round the knees, a cross piece, and an arm up each side of the pad
    lever.position.set(0, py, pz); g.add(lever); const X = h - 0.095; bent(lever, mat, [[0, 0, 0], [0, 0.22, 0.24], [0, 0.6, 0.4]], 0.045); beam(lever, mat, [-X - 0.02, 0.6, 0.4], [X + 0.02, 0.6, 0.4], 0.045);
    for (const k of [-1, 1]) { bent(lever, mat, [[k * X, 0.6, 0.4], [k * X, 0.95, 0.3], [k * X, r, 0]], 0.036); gripBar(lever, mat, [k * h, r, 0], [k, 0, 0], RADIUS.bar28press, 0.095); }
    return { placed: [g, st], move(f) { lever.rotation.x = f.go[0]; st.lifted.position.y = 0.45 * (T.frames[0].go[0] - f.go[0]); } };
  },
  // the stack pulls both hands back along the lever's arc
  loads: f => onHands(f, () => [0, -0.18 * Math.sin(f.go[0]), 0.18 * Math.cos(f.go[0])]),
});
const create = ex.create;
ex.create = (rig, mat) => { const inst = create(rig, mat); inst.supports = () => [{ name: 'floor', plane: { p: [0, 0, 0], n: [0, 1, 0] }, parts: /^(foot|toes)/ }, padBox(T.pads[0]), ...steps.map((s, i) => ({ ...padBox(s), parts: new RegExp(`^(foot|toes)${'LR'[i]}`) }))]; const h = inst.handles; inst.handles = s => ({ ...h(s), fixed: false }); return inst; };
export default ex;
