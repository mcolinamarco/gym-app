// Open hands that rest on something: the hand on the hip (pogo hops). The palm is laid on the side of the pelvis, just
// under the waist, fingers forward; then each finger bends until its skin touches. Writes src/core/hand-rest-data.js.
import * as THREE from 'three';
import fs from 'fs';
import { MeshBVH } from 'three-mesh-bvh';
import { Rig, decode } from '../src/core/rig.js';
import { META, BODY } from '../src/core/body_c.js';
import { openHand } from '../src/core/hand-grip.js';
const V = THREE.Vector3, Q = THREE.Quaternion, M4 = THREE.Matrix4, rig = new Rig(META, decode(META, BODY)), s = 'L', nv = rig.d.nv, R = Math.PI / 180;
const H = n => rig.H[rig.bi[n + s]], dom = i => rig.names[rig.dom[i]];
const height = +(process.env.HEIGHT ?? 0.115), ahead = +(process.env.FORWARD ?? 0.04), down = +(process.env.DOWN ?? 30), thumb = +(process.env.THUMB ?? 5);
// trunk and thigh skin as modelled
const pos = rig.d.pos, ix = rig.d.idx, tris = []; for (let t = 0; t < ix.length; t += 3) if ([0, 1, 2].every(k => /^(hips|spine|chest|thigh)/.test(dom(ix[t + k])))) tris.push(ix[t], ix[t + 1], ix[t + 2]);
const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos.slice(), 3)); g.setIndex(tris); g.computeVertexNormals(); const bvh = new MeshBVH(g), gi = g.index.array;
const dist = p => { const h = bvh.closestPointToPoint(p, {}), f = h.faceIndex * 3, a = [0, 1, 2].map(k => new V().fromBufferAttribute(g.attributes.position, gi[f + k])), n = new V(); new THREE.Triangle(...a).getNormal(n); return Math.sign(p.clone().sub(h.point).dot(n)) * h.distance; };
// the place: most sideways trunk point at that height
const y0 = rig.H[rig.bi.hips].y + height, z0 = rig.H[rig.bi.thighL].z + ahead, ray = new V(0.5, y0, z0), hit = bvh.raycastFirst(new THREE.Ray(ray, new V(-1, 0, 0)), THREE.DoubleSide), C = hit.point;
const n = new V(); let w = 0; for (let i = 0; i < nv; i++) { const p = new V(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]); if (!/^(hips|spine|thigh)/.test(dom(i)) || p.distanceTo(C) > 0.06) continue; n.add(new V().fromBufferAttribute(g.attributes.normal, i)); w++; } n.normalize();
const pn = rig.palmNormal(s), h = rig.restDir('hand' + s); h.addScaledVector(pn, -h.dot(pn)).normalize();
const to = n.clone().negate(), hd = new V(0, -Math.sin(down * R), Math.cos(down * R)); hd.addScaledVector(to, -hd.dot(to)).normalize();
const base = (a, b) => new M4().makeBasis(a, b, new V().crossVectors(a, b)), q = new Q().setFromRotationMatrix(base(hd, to).multiply(base(h, pn).transpose()));
const palm = H('hand').clone().lerp(H('f31'), 0.6), parts = f => [...Array(nv).keys()].filter(i => f.test(dom(i)) && dom(i).endsWith(s)), handV = parts(/^hand/), bind = i => new V(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
let W; const put = v => v.sub(H('hand')).applyQuaternion(q).add(W);
const nb = rig.geo.attributes.normal, palmV = handV.filter(i => new V().fromBufferAttribute(nb, i).dot(pn) > 0.6), q0 = q.clone(), side = new V().crossVectors(hd, to);
// tilt the hand until the whole palm, not just its heel, lies on the skin
const seat = (a, b) => { q.copy(q0).premultiply(new Q().setFromAxisAngle(side, a * R)).premultiply(new Q().setFromAxisAngle(hd, b * R)); W = C.clone().addScaledVector(n, 0.03).sub(palm.clone().sub(H('hand')).applyQuaternion(q));
  for (let k = 0; k < 5; k++) { let lo = 9; for (const i of handV) lo = Math.min(lo, dist(put(bind(i)))); W.addScaledVector(n, 0.001 - lo); } return palmV.reduce((x, i) => x + dist(put(bind(i))) ** 2, 0) / palmV.length; };
let best = [9]; for (let a = -30; a <= 30; a += 6) for (let b = -30; b <= 30; b += 6) { const e = seat(a, b); if (e < best[0]) best = [e, a, b]; }
seat(best[1], best[2]); console.log('palm on average', (Math.sqrt(best[0]) * 1000).toFixed(1), 'mm off, tilt', best[1], best[2]);
// fingers: skin of one finger for a bend, in the modelled hand
const bend = {}, skinOf = (f, b) => { const G = openHand(rig, s, { bend: { [f]: b }, thumb, lift: f === 1 ? b : 0 }).q, M = {}; let P = new M4(); for (let j = 1; j <= 3; j++) { const nn = `f${f}${j}`, o = H(nn), m = new M4().makeTranslation(o.x, o.y, o.z).multiply(new M4().makeRotationFromQuaternion(new Q().fromArray(G[nn]))).multiply(new M4().makeTranslation(-o.x, -o.y, -o.z)); P = P.clone().multiply(m); M[rig.bi[nn + s]] = P; }
  return parts(new RegExp(`^f${f}`)).map(i => { const v = bind(i), r = new V(); for (let k = 0; k < 4; k++) { const wt = rig.d.sw[i * 4 + k] / 255; if (wt) r.addScaledVector(M[rig.d.si[i * 4 + k]] ? v.clone().applyMatrix4(M[rig.d.si[i * 4 + k]]) : v, wt); } return put(r); }); };
for (let f = 2; f <= 5; f++) { let b = -20; const gap = b => Math.min(...skinOf(f, b).map(dist)); while (b < 45 && gap(b + 1) > 0.002) b++; bend[f] = b; console.log('finger', f, 'bend', b, 'gap', (gap(b) * 1000).toFixed(1), 'mm'); }
let lift = -20; const tg = b => Math.min(...skinOf(1, b).map(dist)); while (lift < 60 && tg(lift) < 0.002) lift++;
console.log('thumb lift', lift, 'gap', (tg(lift) * 1000).toFixed(1), 'mm; side of the body faces', n.toArray().map(x => x.toFixed(2)).join(' '), 'at', C.toArray().map(x => x.toFixed(3)).join(' '));
const five = x => x.toArray().map(v => +v.toFixed(5)), both = o => ({ L: openHand(rig, 'L', o), R: openHand(rig, 'R', o) });
const tidy = G => { for (const s in G) for (const k in G[s].q) G[s].q[k] = G[s].q[k].map(v => +v.toFixed(5)); return G; };
fs.writeFileSync('src/core/hand-rest-data.js', `// Made by tools/solve-open-hands.mjs. Finger bends for hands that rest on something.
// HIP_HAND: palm on the side of the pelvis, fingers forward, thumb back. HIP_PLACE: where that puts the left hand on the modelled pelvis (right = mirror).
export const HIP_HAND = ${JSON.stringify(tidy(both({ bend, thumb, lift })))};
export const HIP_PLACE = ${JSON.stringify({ q: five(q), at: five(W) })};
// FLAT_HAND: palm flat, fingers almost straight (on the wall)
export const FLAT_HAND = ${JSON.stringify(tidy(both({ bend: { 2: 2, 3: 2, 4: 2, 5: 2 }, thumb: 5, lift: 20 })))};
`);
