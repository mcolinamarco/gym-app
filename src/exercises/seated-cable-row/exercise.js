// Close-grip seated cable row: neutral grip, feet on the platform, a forward reach and then the handle to the belly.
// Angles and tempo measured from Renaissance Periodization's demonstration (youtube.com/shorts/UCXxvVItLoM); see tools/solve-cable.mjs.
import * as THREE from 'three';
import { cableExercise, cable, box, beam, lowPost, Loop, mean } from '../cable-common.js';
import { T } from './table.js';
const V = THREE.Vector3, YOKE = 0.16, P = new V(...T.pulley[0]), yoke = f => { const m = mean(f); return m.add(P.clone().sub(m).normalize().multiplyScalar(YOKE)); };
export default cableExercise({
  T, tempo: [['Stretch', 0.4], ['Pull', 0.65], ['Hold', 0.65], ['Return', 1.3]], grip: 'db32', r: 0.016, smooth: [20, 45],
  id: 'seated-cable-row', name: 'Close-grip seated cable row', style: 'Neutral grip', note: 'Measured from Renaissance Periodization',
  aria: '3D figure for the close-grip seated cable row. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Lats, middle back', 1], ['Rear shoulder', .6], ['Biceps, lower back', .5]],
  weights: { latL: 1, latR: 1, midback: 1, trap: .45, deltrL: .6, deltrR: .6, bicL: .5, bicR: .5, erecL: .45, erecR: .45, fflexL: .25, fflexR: .25 },
  camera: { pos: [4.4, 1.5, 2.6], target: [0, 0.75, 0.45], minDistance: 0.8, orbit: { r: 5.2, y: 1.3, cz: 0.45 } },
  build(mat, T) {
    const g = new THREE.Group(), line = cable(g, mat, T.pulley[0]), s = T.boxes[0], loops = { L: new Loop(g, mat, 0.016, 0.066), R: new Loop(g, mat, 0.016, 0.066) };
    box(g, mat, s.half.map(x => x * 2), s.c).name = 'seat'; const y = s.c[1] - s.half[1], z0 = s.c[2] - s.half[2] + .1, z1 = s.c[2] + s.half[2] - .08;
    for (const z of [z0, z1]) { beam(g, mat, [0, 0, z], [0, y, z], 0.06); box(g, mat, [0.4, 0.05, 0.07], [0, 0.025, z]); } beam(g, mat, [0, 0.06, z0], [0, 0.06, P.z + .2], 0.06);
    const n = new V(...T.plate.n), t = new V(0, n.z, -n.y).negate(); if (t.y < 0) t.negate(); // up the plate
    for (const k of [-1, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.024, 0.34), mat), at = new V(k * T.plate.at[0] * 1.12, T.plate.at[1], T.plate.at[2]); at.addScaledVector(n, -(at.clone().sub(new V(...T.plate.p)).dot(n)) - 0.012).addScaledVector(t, 0.05); m.position.copy(at); m.quaternion.setFromUnitVectors(new V(0, 1, 0), n); m.name = 'foot plate'; g.add(m);
      const b = at.clone().addScaledVector(n, -0.03); beam(g, mat, [b.x, b.y, b.z], [0, 0.08, b.z + .1], 0.045); }
    lowPost(g, mat, T.pulley[0]);
    return { placed: [g], move(f) { const k = yoke(f); for (const s of ['L', 'R']) loops[s].set(f['h' + s], f['a' + s], k, 0.05); line.set(k); } };
  },
});
