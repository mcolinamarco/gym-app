// Hack squat machine: back and shoulders against a sled on a 45-degree rail, feet on a sloping plate, hands on the grips by the head.
// Angles and tempo measured from Renaissance Periodization's demonstration (youtube.com/watch?v=rYgNArpwE7E), depth checked
// against Physio Plus Fitness (youtube.com/watch?v=-lAnEGH2blE); see tools/solve-gym-machines.mjs.
import * as THREE from 'three';
import { gymMachine, pad, beam, box, rod, bent, gripBar, behind, plateBox, PLATE, RADIUS, V } from '../gym-machines.js';
import { T } from './table.js';
const dir = new V(...T.railDir), RAIL = 0.3; // half the distance between the rails
export default gymMachine({
  T, tempo: [['Top', 0.5], ['Lower', 2.2], ['Bottom', 1.0], ['Push up', 1.3]], grip: 'handle29',
  id: 'hack-squat', name: 'Hack squat', style: '45-degree sled', note: 'Measured from Renaissance Periodization',
  aria: '3D figure for the hack squat machine. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Quadriceps', 1], ['Glutes', .6], ['Inner thigh', .4]], weights: { rfL: .7, rfR: .7, vlL: 1, vlR: 1, vmL: 1, vmR: 1, gmaxL: .6, gmaxR: .6, addL: .4, addR: .4 },
  camera: { pos: [4.2, 1.6, 2.9], target: [0, 0.75, 0.05], minDistance: 0.8, orbit: { r: 5.2, y: 1.4, cz: 0.05 } }, load: 'Plates on the sled',
  loads: (f, T) => T.pads.slice(1).map(p => ({ name: p.name, p: new V(...p.c).addScaledVector(dir, f.go[0]).toArray(), f: dir.clone().multiplyScalar(0.4).toArray() })),
  build(mat, T) {
    const g = new THREE.Group(), sled = new THREE.Group(), [back, ...cushions] = T.pads, n = new V(...back.n), up = new V(...back.t), at = (x, u, d) => new V(...behind(back, u, d, x)), travel = T.slide.at(-1);
    pad(sled, mat, back); cushions.forEach(p => pad(sled, mat, p));
    // sled: a frame behind the pad, a yoke that carries the cushions and grips, and horns with plates
    const H = 0.31, low = -0.28, F = T.frames[0], h = new V(...F.hL), yoke = h.clone().sub(at(0, 0, 0.02)).dot(up);
    for (const k of [-1, 1]) beam(sled, mat, at(k * 0.12, low, 0.03).toArray(), at(k * 0.12, yoke, 0.03).toArray(), 0.045); for (const u of [low, 0.0]) beam(sled, mat, at(-RAIL, u, 0.075).toArray(), at(RAIL, u, 0.075).toArray(), 0.045); beam(sled, mat, at(-0.3, yoke, 0.03).toArray(), at(0.3, yoke, 0.03).toArray(), 0.045);
    for (const s of ['L', 'R']) { const k = s === 'L' ? 1 : -1, c = new V(...F['h' + s]), a = new V(...F['a' + s]), e = c.clone().addScaledVector(a, -0.085); gripBar(sled, mat, c, a, RADIUS.handle29, 0.085); beam(sled, mat, e.toArray(), at(e.x, yoke, 0.03).toArray(), 0.028);
      const p = cushions[k > 0 ? 0 : 1], q = new V(...p.c).addScaledVector(new V(...p.n), -p.half[1] - 0.012), w = q.clone().sub(at(0, 0, 0.03)); beam(sled, mat, q.clone().addScaledVector(n, 0.05).toArray(), q.clone().addScaledVector(n, -w.dot(n)).toArray(), 0.03);
      const hub = at(0, 0.0, 0.13); rod(sled, mat, [k * 0.28, hub.y, hub.z], [k * 0.62, hub.y, hub.z], 0.025); for (const e of [0, 1]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.045, 48), mat); m.rotation.z = Math.PI / 2; m.position.set(k * (0.44 + e * 0.05), hub.y, hub.z); sled.add(m); } }
    // rails, posts and the foot plate
    const P = plateBox(T), pn = new V(...T.plate.n), pt = new V(...T.plate.t), pc = new V(...P.c), m = new THREE.Mesh(new THREE.BoxGeometry(...P.half.map(x => x * 2)), mat); m.position.copy(pc); m.quaternion.set(...P.q); m.name = 'foot plate'; g.add(m);
    const mid = at(0, 0, 0.125), drop = (mid.y - 0.05) / -dir.y, lo = mid.clone().addScaledVector(dir, drop), hi = mid.clone().addScaledVector(dir, -0.62);
    for (const k of [-1, 1]) { const x = k * RAIL; beam(g, mat, [x, lo.y, lo.z], [x, hi.y, hi.z], 0.05); beam(g, mat, [x, hi.y, hi.z], [x, 0.03, hi.z], 0.06); const f = pc.clone().addScaledVector(pn, -0.035).addScaledVector(pt, 0.2); beam(g, mat, [x, 0.03, hi.z], [x, 0.03, f.z], 0.05); beam(g, mat, [x, f.y, f.z], [x, 0.03, f.z], 0.05); }
    for (const z of [hi.z, lo.z + 0.05]) box(g, mat, [RAIL * 2, 0.05, 0.06], [0, 0.03, z]); box(g, mat, [RAIL * 2, 0.06, 0.06], [0, hi.y, hi.z]);
    return { placed: [g, sled], move(f) { sled.position.copy(dir).multiplyScalar(f.go[0]); } };
  },
});
