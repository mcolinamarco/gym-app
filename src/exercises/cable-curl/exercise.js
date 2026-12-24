// Cable curl with a short EZ bar on a low pulley, underhand, elbows almost still at the sides.
// Grip, bar and tempo from Renaissance Periodization (youtube.com/watch?v=opFVuRi_3b8); the still upper arm, the elbow bend and
// the trunk from Fitness Arabia's side view (youtube.com/watch?v=OsQupgowb00); see tools/solve-cable-more.mjs.
import * as THREE from 'three';
import { cableExercise, Tube, cable, lowPost, mean } from '../cable-common.js';
import { T } from './table.js';
const V = THREE.Vector3, HOOK = 0.035, OUT = 0.31;
// bar shape on one side: flat middle, a slope through the hand, a flat end
const slope = (x, n) => [new V(x - 0.075, n[1] * -0.075, n[2] * -0.075), new V(x + 0.06, n[1] * 0.06, n[2] * 0.06)];
export default cableExercise({
  T, tempo: [['Bottom', 0.6], ['Curl', 0.9], ['Top', 0.8], ['Lower', 1.7]], grip: 'bar28', r: 0.014,
  id: 'cable-curl', name: 'Cable curl', style: 'EZ bar, low pulley', note: 'Measured from Renaissance Periodization and Fitness Arabia',
  aria: '3D figure for the cable curl. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Biceps', 1], ['Forearms', .4], ['Front shoulder', .15]],
  weights: { bicL: 1, bicR: 1, fflexL: .4, fflexR: .4, deltfL: .15, deltfR: .15 },
  camera: { pos: [3.6, 1.6, 3.6], target: [0, 1.0, 0.2], minDistance: 0.8, orbit: { r: 5.2, y: 1.5, cz: 0.2 } },
  build(mat, T) {
    const g = new THREE.Group(), line = cable(g, mat, T.pulley[0]), P = new V(...T.pulley[0]); lowPost(g, mat, T.pulley[0]);
    const N = 25, bar = new Tube(mat, 0.014, 4 * N + 1, 18), hook = new Tube(mat, 0.009, 2, 12); bar.name = 'EZ bar'; hook.name = 'hook'; g.add(bar, hook);
    return { placed: [g], move(f) {
      const m = mean(f), x = f.hL[0], a = new V(...f.aL), n = [0, a.y / a.x, a.z / a.x], [i, o] = slope(x, n), half = [new V(0, i.y, i.z), i, o, new V(OUT, o.y, o.z)];
      const round = t => { const p = new V(), w = 0.018, at = u => { for (let k = 0; k < 3; k++) if (u <= half[k + 1].x || k === 2) return half[k].clone().lerp(half[k + 1], (u - half[k].x) / (half[k + 1].x - half[k].x)); }; for (const d of [-w, -w / 2, 0, w / 2, w]) p.add(at(Math.min(OUT, Math.abs(t + d)))); p.multiplyScalar(.2); p.x = t; return p; };
      const mid = m.clone().setX(0); bar.set(Array.from({ length: 4 * N + 1 }, (_, k) => round(OUT * (k / (2 * N) - 1)).add(mid)));
      const c = round(0).add(mid), d = P.clone().sub(c).normalize(), e = c.clone().addScaledVector(d, HOOK); hook.set([c, e]); line.set(e); } };
  },
});
