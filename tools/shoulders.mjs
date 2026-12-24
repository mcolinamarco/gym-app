// Shoulder check: the outline of the shoulder from the neck, over the joint and down the arm. A real shoulder rises with the arm and keeps that line smooth; a body whose collarbone doesn't move folds in.
import * as THREE from 'three';
const V = THREE.Vector3;
// how deep that fold may be, in metres (judgement: with the fixed shoulder the deepest is about 10 mm; the dented one had 28 to 37)
export const DENT = 0.015;
export function shoulderLine(rig, s, P = rig.skinned()) {
  const at = n => rig.bones[rig.bi[n]].getWorldPosition(new V()), n = at('neck'), S = at('upperarm' + s), E = at('forearm' + s);
  const cq = rig.bones[rig.bi.chest].getWorldQuaternion(new THREE.Quaternion()), across = S.clone().sub(n), up = new V(0, 1, 0).applyQuaternion(cq);
  const a = across.clone().addScaledVector(up, -across.dot(up)); const N = S.clone().addScaledVector(a, -0.75); a.normalize();
  // up from the shoulder on the neck side; square to the arm, on its upper/outer side, along the arm
  const b = E.clone().sub(S).normalize(), na = up.clone(), nb = up.clone().addScaledVector(b, -up.dot(b)).normalize();
  const rays = []; const La = S.distanceTo(N), Lb = 0.16;
  for (let d = 0; d <= La; d += 0.005) rays.push([N.clone().addScaledVector(a, d), na]);
  const fan = na.angleTo(nb); for (let i = 1, k = Math.ceil(fan / 0.06); i < k; i++) rays.push([S, na.clone().multiplyScalar(Math.sin(fan * (1 - i / k))).addScaledVector(nb, Math.sin(fan * i / k)).normalize()]);
  for (let d = 0; d <= Lb; d += 0.005) rays.push([S.clone().addScaledVector(b, d), nb]);
  const ok = Uint8Array.from({ length: rig.d.nv }, (_, i) => rig.side[i] === (s === 'L' ? 1 : -1) && /^(chest|neck|spine|upperarm)/.test(rig.names[rig.dom[i]])), ix = rig.d.idx, T = [], p = i => new V(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]);
  for (let t = 0; t < ix.length; t += 3) if (ok[ix[t]] && ok[ix[t + 1]] && ok[ix[t + 2]]) { const tri = [p(ix[t]), p(ix[t + 1]), p(ix[t + 2])], h = tri.map(q => q.clone().sub(S).length()); if (Math.min(...h) < 0.25) T.push(tri); }
  const ray = new THREE.Ray(), hit = new V(), line = [];
  for (const [o, d] of rays) { ray.set(o, d); let far = -1; for (const t of T) if (ray.intersectTriangle(...t, false, hit)) { const l = hit.distanceTo(o); if (l < 0.2 && l > far) far = l; } if (far > 0) line.push(o.clone().addScaledVector(d, far)); }
  // the dent: how far the top of the shoulder stands above the lowest skin between it and the neck
  let dent = 0, where = null, low = 1e9, at0 = null;
  for (const p of line) { const d = p.clone().sub(S), h = d.dot(na), o = d.dot(a); if (o > 0.05) break; if (h < low) { low = h; at0 = p; } if (h - low > dent) { dent = h - low; where = at0; } }
  return { dent, where, line };
}
// Creases: with the arm above the horizontal the outline runs up the arm, so the dent can't be read. There the skin
// round the joint must not fold back on itself: the sharpest bend between two neighbouring faces, in degrees.
export const CREASE = 120;   // judgement: the smoothed shoulder stays under about 105; a pleat is 145 to 177
const patches = new WeakMap();
export function shoulderCrease(rig, s, P = rig.skinned()) {
  let all = patches.get(rig); if (!all) patches.set(rig, all = {});
  if (!all[s]) { const B = rig.d.pos, ix = rig.d.idx, J = rig.H[rig.bi['upperarm' + s]], v = new V(), ok = i => v.fromArray(B, i * 3).distanceTo(J) < 0.17 && /^(chest|spine|neck|upperarm)/.test(rig.names[rig.dom[i]]), tris = [], edges = new Map();
    for (let t = 0; t < ix.length; t += 3) { const T = [ix[t], ix[t + 1], ix[t + 2]]; if (!T.every(ok)) continue; for (let k = 0; k < 3; k++) { const a = T[k], b = T[(k + 1) % 3], key = Math.min(a, b) * rig.d.nv + Math.max(a, b); if (!edges.has(key)) edges.set(key, []); edges.get(key).push(tris.length); } tris.push(T); }
    all[s] = { tris, pairs: [...edges.values()].filter(e => e.length === 2) }; }
  const { tris, pairs } = all[s], p = i => new V().fromArray(P, i * 3), N = tris.map(T => { const a = p(T[0]); return p(T[1]).sub(a).cross(p(T[2]).sub(a)).normalize(); });
  return pairs.reduce((m, [a, b]) => Math.max(m, N[a].angleTo(N[b])), 0) * 180 / Math.PI;
}
// faults for the pose the rig is in, in the same form as handChecks
export const shoulderFaults = (rig, P) => ['L', 'R'].flatMap(s => { const up = rig.smooth.raised(s), out = [];
  if (up <= 95) { const d = shoulderLine(rig, s, P).dent; if (d > DENT) out.push([`${s} shoulder dented (mm)`, d * 1000]); }
  if (up > rig.smooth.full || up > 110) { const c = shoulderCrease(rig, s, P); if (c > CREASE) out.push([`${s} shoulder skin folded (deg)`, c]); }
  return out; });
