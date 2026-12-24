// How close the bar comes to the body (hands left out), and where. Usage: node tools/standing/gap.mjs <exercise id>
import * as THREE from 'three';
import { rig } from './solve.mjs';
const ex = (await import(`../../src/exercises/${process.argv[2]}/exercise.js`)).default, inst = ex.create(rig, new THREE.MeshBasicMaterial());
for (const q of [0, .1, .2, .3, .4, .5, .6, .7, .8, .9, 1]) { const [a, b] = ex.tempo; let lo = 0, hi = 1; const e = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; e(m) < q ? lo = m : hi = m; }
  inst.update(a[1] + b[1] * Math.min(.999999, Math.max(1e-7, lo))); const P = rig.skinned(), c = inst.bar.position; let best = [9]; for (let i = 0; i < rig.d.nv; i++) { const n = rig.names[rig.dom[i]]; if (/^(hand|f\d)/.test(n) || Math.abs(P[i * 3]) > .65) continue; const d = Math.hypot(P[i * 3 + 1] - c.y, P[i * 3 + 2] - c.z) - 0.014; if (d < best[0]) best = [d, n, P[i * 3], P[i * 3 + 1] - c.y, P[i * 3 + 2] - c.z]; }
  console.log(q, 'gap', (best[0] * 1000).toFixed(1), 'mm at', best[1], best.slice(2).map(x => (x * 1000).toFixed(0)).join(' '), '| bar', c.y.toFixed(3), c.z.toFixed(3)); }
