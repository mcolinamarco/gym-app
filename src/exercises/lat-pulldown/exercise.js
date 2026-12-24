// Lat pulldown: wide overhand grip on a bent bar, seated with the thighs under a pad, leaning back as the bar comes down.
// Angles and tempo measured from Renaissance Periodization's demonstration (youtube.com/shorts/YCKPD4BSD2E); see tools/solve-cable.mjs.
import * as THREE from 'three';
import { cableExercise, Tube, cable, box, beam, rod, gate, mean } from '../cable-common.js';
import { T } from './table.js';
const V = THREE.Vector3, G = T.frames[0], HALF = G.hL[0], A = new V(...G.aL), UP = 0.1; // grip distance from the middle, slope of the bar at the grips, height of its middle over the grips
function bar(mat) { // straight in the middle, bent down to the slope of the hands
  const s = A.y / A.x, right = [[0, UP], [.1, UP], [.2, UP], [.28, UP - .004], [.34, UP - .018]], pts = [];
  for (const [x, y] of right) pts.push(new V(x, y, 0)); for (const x of [.45, .5, .55, .6, .65, .69]) pts.push(new V(x, (x - HALF) * s, 0));
  const c = new THREE.CatmullRomCurve3([...pts.slice(1).reverse().map(p => new V(-p.x, p.y, 0)), ...pts], false, 'centripetal').getPoints(90); return new Tube(mat, 0.014, c.length, 18).set(c); }
export default cableExercise({
  T, tempo: [['Stretch', 0.4], ['Pull', 0.7], ['Hold', 0.45], ['Return', 1.0]], grip: 'bar28', r: 0.014,
  id: 'lat-pulldown', name: 'Lat pulldown', style: 'Wide overhand grip', note: 'Measured from Renaissance Periodization',
  aria: '3D figure for the lat pulldown. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Lats', 1], ['Middle back', .6], ['Biceps, rear shoulder', .5]],
  weights: { latL: 1, latR: 1, midback: .6, bicL: .5, bicR: .5, deltrL: .45, deltrR: .45, fflexL: .25, fflexR: .25 },
  camera: { pos: [3.4, 1.7, 4.2], target: [0, 1.1, 0.15], minDistance: 0.8, orbit: { r: 5.2, y: 1.5, cz: 0.15 } },
  build(mat, T) {
    const g = new THREE.Group(), b = new THREE.Group(), line = cable(g, mat, T.pulley[0]), s = T.boxes[0], r = T.rolls[0], pads = new THREE.Group();
    b.add(bar(mat)); g.add(b); gate(g, mat, T.pulley[0], 1.12); rod(b, mat, [0, UP, 0], [0, UP + .035, 0], 0.01);
    box(pads, mat, s.half.map(x => x * 2), s.c).name = 'seat'; beam(pads, mat, [0, 0, s.c[2]], [0, s.c[1] - s.half[1], s.c[2]], 0.07); beam(pads, mat, [0, 0.03, s.c[2] - .15], [0, 0.03, 1.1], 0.06); g.add(pads);
    const roll = new Tube(mat, r.r, 2, 32).set([new V(-r.half, r.p[1], r.p[2]), new V(r.half, r.p[1], r.p[2])]); roll.name = 'thigh pad'; g.add(roll); beam(g, mat, [0, r.p[1] + .02, r.p[2] + .05], [0, r.p[1] + .1, .74], 0.05); beam(g, mat, [0, r.p[1] + .1, .76], [0, .05, .98], 0.06);
    return { placed: [g], move(f) { const m = mean(f); b.position.copy(m); m.y += UP + .035; line.set(m); } };
  },
});
