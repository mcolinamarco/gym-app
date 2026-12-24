// Cable lateral raise, both arms: the cables cross in front of the body, so each hand is pulled down and across.
// Angles and tempo measured from Renaissance Periodization's cross-body lateral raise (youtube.com/watch?v=2OMbdPF7mz4); see tools/solve-cable-more.mjs.
import * as THREE from 'three';
import { cableExercise, cable, lowPost, Loop } from '../cable-common.js';
import { T } from './table.js';
const V = THREE.Vector3, APEX = 0.13;
export default cableExercise({
  T, tempo: [['Bottom', 0.5], ['Raise', 1.0], ['Top', 0.4], ['Lower', 1.6]], grip: 'db32', r: 0.016,
  id: 'cable-lateral-raise', name: 'Cable lateral raise', style: 'Both arms, cables crossed', note: 'Measured from Renaissance Periodization',
  aria: '3D figure for the cable lateral raise. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Side shoulder', 1], ['Front shoulder', .4], ['Upper back', .4]],
  weights: { deltsL: 1, deltsR: 1, deltfL: .4, deltfR: .4, deltrL: .25, deltrR: .25, trap: .4 },
  camera: { pos: [2.2, 1.6, 4.9], target: [0, 1.0, 0.1], minDistance: 0.8, orbit: { r: 5.8, y: 1.5, cz: 0.1 } },
  build(mat, T) {
    const g = new THREE.Group(), S = {};
    ['L', 'R'].forEach((s, k) => { const p = T.pulley[k], post = new THREE.Group(); lowPost(post, mat, [0, p[1], Math.abs(p[0])]); post.rotation.y = Math.sign(p[0]) * Math.PI / 2; post.position.z = p[2]; g.add(post);
      S[s] = { p: new V(...p), line: cable(g, mat, p), loop: new Loop(g, mat, 0.016, 0.07) }; });
    return { placed: [g], move(f) { for (const s of ['L', 'R']) { const c = new V(...f['h' + s]), d = S[s].p.clone().sub(c).normalize(), a = c.clone().addScaledVector(d, APEX); S[s].loop.set(c, f['a' + s], a, 0.03); S[s].line.set(a); } } };
  },
});
