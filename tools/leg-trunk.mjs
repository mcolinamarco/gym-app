// Legs against the trunk, which the clipping check in qa.mjs leaves out: how deep the skin of each leg sits inside the trunk.
// Points close to the hip joint are not read, because there leg and trunk are one piece of skin.
import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { cornerNormal } from './qa.mjs';
const V = THREE.Vector3;
export const SKIP = 0.2;     // metres from the hip joint where reading starts
const cache = new WeakMap();
// [{ s, i, r, depth }]: side, skin point, distance from its hip joint, depth inside the trunk (metres)
export function legsInTrunk(rig, P = rig.skinned(), least = 0.002) {
  let c = cache.get(rig);
  if (!c) { const seg = rig.segments(), idx = rig.d.idx, tris = []; for (let t = 0; t < idx.length; t += 3) if (!seg[idx[t]] && !seg[idx[t + 1]] && !seg[idx[t + 2]]) tris.push(idx[t], idx[t + 1], idx[t + 2]); cache.set(rig, c = { tris, legs: [...seg.keys()].filter(i => seg[i] > 2).map(i => [i, seg[i] === 3 ? 'L' : 'R']) }); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(c.tris.slice());
  const box = new THREE.Box3(), v = new V(), n = new V(), T = new THREE.Triangle(), out = [], hip = {}; for (const i of c.tris) box.expandByPoint(v.fromArray(P, i * 3));
  for (const s of 'LR') hip[s] = rig.bones[rig.bi['thigh' + s]].getWorldPosition(new V());
  const bvh = new MeshBVH(g), ix = g.index.array;
  for (const [i, s] of c.legs) { v.fromArray(P, i * 3); const r = v.distanceTo(hip[s]); if (r < SKIP || !box.containsPoint(v)) continue;
    const hit = bvh.closestPointToPoint(v); if (!hit) continue; const f = hit.faceIndex * 3; T.setFromAttributeAndIndices(g.attributes.position, ix[f], ix[f + 1], ix[f + 2]); T.getNormal(n);
    const off = v.clone().sub(hit.point); if (off.dot(n) > -least || off.dot(cornerNormal(g, hit.point, n)) > -0.7 * hit.distance) continue; // really inside, not past the open edge where the leg was cut off
    if (hit.distance > least) out.push({ s, i, r, depth: hit.distance }); }
  return out;
}
// How deep is allowed. In a deep fold the thigh presses into the belly and both give way, so a little overlap at the crease is
// what real contact looks like; further along the thigh it is not. Judgement, not measured: 4 cm at the crease (about 2 cm of
// belly and 2 cm of thigh), 2 cm beyond it.
export const CREASE_END = 0.25, GIVE = [0.04, 0.02];
export function legTrunkFaults(rig, P) {
  const worst = {}; for (const { s, r, depth } of legsInTrunk(rig, P)) { const far = r > CREASE_END; if (depth <= GIVE[+far]) continue; const k = `${s} leg inside the trunk ${far ? 'past' : 'at'} the hip crease (mm)`; worst[k] = Math.max(worst[k] ?? 0, depth * 1000); }
  return Object.entries(worst);
}
