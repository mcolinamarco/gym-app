// Measures the body's arms and hands against published measurements of men the same height (184 cm).
// Usage: node tools/body/measure.mjs [body file]
//   de Leva 1996 (J Biomech 29:1223), male joint-to-joint lengths, scaled from 174.1 to 184 cm.
//   ANSUR II 2012 (US Army, public data): median of the 457 men within 2 cm of 184 cm.
import * as THREE from 'three';
import path from 'path';
import { pathToFileURL } from 'url';
import { Rig, decode } from '../../src/core/rig.js';
const { META, BODY } = await import(pathToFileURL(path.resolve(process.argv[2] ?? 'src/core/body_c.js')));
const rig = new Rig(META, decode(META, BODY)), V = THREE.Vector3, H = n => rig.H[rig.bi[n + 'L']], P = rig.d.pos, ix = rig.d.idx, nm = i => rig.names[rig.dom[i]];
const d = (a, b) => H(a).distanceTo(H(b)) * 100;
// girth: the stretched-tape length round a slice of the skin at right angles to a limb
function slice(at, ax, ok) {
  const x = new V(1, 0, 0).cross(ax).normalize(), y = ax.clone().cross(x), pts = [], v = i => new V().fromArray(P, i * 3).sub(at);
  for (let t = 0; t < ix.length; t += 3) { const T = [ix[t], ix[t + 1], ix[t + 2]]; if (!T.every(i => ok.test(nm(i)))) continue; const q = T.map(v), h = q.map(p => p.dot(ax));
    for (let k = 0; k < 3; k++) { const a = h[k], b = h[(k + 1) % 3]; if ((a < 0) !== (b < 0)) { const p = q[k].clone().lerp(q[(k + 1) % 3], a / (a - b)); pts.push([p.dot(x), p.dot(y)]); } } }
  pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const c = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = L => { const s = []; for (const p of L) { while (s.length > 1 && c(s.at(-2), s.at(-1), p) <= 0) s.pop(); s.push(p); } s.pop(); return s; };
  const hull = [...half(pts), ...half([...pts].reverse())]; let g = 0, w = 0; hull.forEach((p, i) => { const q = hull[(i + 1) % hull.length]; g += Math.hypot(p[0] - q[0], p[1] - q[1]); for (const r of hull) w = Math.max(w, Math.hypot(p[0] - r[0], p[1] - r[1])); });
  return { girth: g * 100, width: w * 100 };
}
const palm = H('f31').clone().sub(H('hand')), pu = palm.clone().normalize(), kn = slice(H('hand').clone().addScaledVector(palm, 0.97), pu, /^(hand|f[2-5]1)L/), fu = rig.restDir('forearmL');
let fore = 0, bi = 0; for (let t = 0.1; t < 0.6; t += 0.05) fore = Math.max(fore, slice(H('forearm').clone().lerp(H('hand'), t), fu, /^forearmL/).girth);
for (let t = 0.4; t < 0.8; t += 0.05) bi = Math.max(bi, slice(H('upperarm').clone().lerp(H('forearm'), t), rig.restDir('upperarmL'), /^upperarmL/).girth);
let wrist = 99; for (let t = 0.88; t <= 1; t += 0.02) wrist = Math.min(wrist, slice(H('forearm').clone().lerp(H('hand'), t), fu, /^(forearm|hand)L/).girth);
const f3 = d('f31', 'f32') + d('f32', 'f33') + rig.T[rig.bi.f33L].distanceTo(H('f33')) * 100;
let thick = [9, -9]; const pn = rig.palmNormal('L'), c = H('hand').clone().addScaledVector(palm, 0.75), side = new V().crossVectors(pu, pn); for (let i = 0; i < rig.d.nv; i++) { if (!/^(hand|f[2-5]1)L/.test(nm(i))) continue; const v = new V().fromArray(P, i * 3).sub(c); if (Math.abs(v.dot(pu)) > .008 || Math.abs(v.dot(side)) > .012) continue; const h = v.dot(pn); thick = [Math.min(thick[0], h), Math.max(thick[1], h)]; }
const rows = [['upper arm, shoulder to elbow joint', d('upperarm', 'forearm'), '29.8 (de Leva)'], ['forearm, elbow to wrist joint', d('forearm', 'hand'), '28.4 (de Leva)'], ['wrist to middle knuckle', d('hand', 'f31'), '9.1 (de Leva)'],
  ['hand, wrist to fingertip, straight', d('hand', 'f31') + f3, '19.9 (de Leva), 20.0 (ANSUR)'], ['thumb, base joint to tip', d('f11', 'f12') + d('f12', 'f13') + rig.T[rig.bi.f13L].distanceTo(H('f13')) * 100, ''], ['shoulder to fingertip', d('upperarm', 'forearm') + d('forearm', 'hand') + d('hand', 'f31') + f3, '78.1 (de Leva)'],
  ['shoulder joint to joint', H('upperarm').x * 200, '~41 (ANSUR shoulder breadth 42.6, less ~0.7 a side)'], ['girth at the knuckles', kn.girth, '21.8 (ANSUR)'], ['breadth at the knuckles', kn.width, '9.0 (ANSUR)'], ['palm thickness, centre', (thick[1] - thick[0]) * 100, ''], ['wrist girth', wrist, '18.1 (ANSUR)'], ['forearm girth', fore, '31.7 (ANSUR), 33.0 athletic'], ['upper arm girth', bi, '36.5 flexed (ANSUR), 38.7 athletic']];
for (const [k, a, b] of rows) console.log(k.padEnd(38), a.toFixed(1).padStart(5), ' ', b);
