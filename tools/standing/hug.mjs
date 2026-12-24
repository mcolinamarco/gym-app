// Finds how far forward of mid-foot the bar has to travel so it slides up the legs without entering them.
// Usage: node tools/standing/hug.mjs <exercise id> [rounds]   prints [p, metres] keys for `barZ` in tools/standing/lifts.mjs
import { build, rig, skinPoints, curve } from './solve.mjs';
import { LIFTS } from './lifts.mjs';
const cfg = LIFTS[process.argv[2]], rounds = +(process.argv[3] ?? 0), R = 0.0142, N = 21, part = i => rig.names[rig.dom[i]], legs = /^(thigh|shin|hips|spine|chest)/;
const T = rig.geo?.index?.array ?? rig.mesh.geometry.index.array, E = new Map();
for (let t = 0; t < T.length; t += 3) for (const [a, b] of [[T[t], T[t + 1]], [T[t + 1], T[t + 2]], [T[t + 2], T[t]]]) if (legs.test(part(a)) && legs.test(part(b))) E.set(a < b ? a + '_' + b : b + '_' + a, [a, b]);
const edges = [...E.values()];
const need = f => { rig.apply(f.pose, 0.55); rig.root.position.set(...f.root); rig.root.updateMatrixWorld(true); const P = skinPoints(); let z = -9, w = 0, y = f.bar[1];
  for (const [a, b] of edges) { const ya = P[a * 3 + 1] - y, yb = P[b * 3 + 1] - y; if ((ya > R && yb > R) || (ya < -R && yb < -R)) continue;
    for (let u = 0; u <= 1; u += 0.125) { const dy = ya + (yb - ya) * u; if (Math.abs(dy) >= R) continue; const v = P[a * 3 + 2] * (1 - u) + P[b * 3 + 2] * u + Math.sqrt(R * R - dy * dy); if (v > z) { z = v; w = a; } } }
  return [z, part(w)]; };
let z = [...Array(N).keys()].map(k => cfg.barZ(k / (N - 1)));
for (let r = 0; r <= rounds; r++) {
  const c = curve(z.map((v, k) => [k / (N - 1), v])), { frames } = build({ ...cfg, frames: N, barZ: c }), n = frames.map(need), gap = n.map((v, k) => frames[k].bar[2] - v[0]);
  if (r === rounds) { n.forEach((v, k) => console.log((k / (N - 1)).toFixed(2), 'gap', (gap[k] * 1000).toFixed(1), 'mm', v[1], '| z', (z[k] * 1000).toFixed(1), '| y', frames[k].bar[1].toFixed(3))); break; }
  z = z.map((v, k) => v + 0.7 * (0.002 - gap[k])); 
}
console.log(JSON.stringify(z.map((v, k) => [+(k / (N - 1)).toFixed(2), +v.toFixed(4)])));
