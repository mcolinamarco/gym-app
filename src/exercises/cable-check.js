// Extra check for the cable exercises: nothing the page draws (machine, cable, rope, bar) passes through the body.
// Hands are measured against their own handle in tools/hands.mjs, so skin of the hand close to its grip is left out here,
// except against rope strands and handle straps (their first m.free pieces), which must not pass through the fingers.
import * as THREE from 'three';
export function extra(rig, inst, P) {
  const out = {}, q = new THREE.Vector3(), l = new THREE.Vector3(), nv = rig.d.nv, box = new THREE.Box3(), hand = i => /^(hand|f\d\d)/.test(rig.names[rig.dom[i]]), c = Object.fromEntries(['L', 'R'].map(s => [s, new THREE.Vector3(...(inst.handles(s)?.p ?? [0, -9, 0]))]));
  const own = i => hand(i) && Math.min(q.distanceTo(c.L), q.distanceTo(c.R)) < 0.09;
  for (const o of inst.placed) o.updateMatrixWorld(true);
  const meshes = []; for (const o of inst.placed) o.traverse(m => { if (m.isMesh) meshes.push(m); });
  for (const m of meshes) { const g = m.geometry, a = g.parameters, inv = m.matrixWorld.clone().invert(); let deep = 0; const pts = m.pts?.map(p => p.clone().applyMatrix4(m.matrixWorld)), seg = pts && pts.slice(1).map((b, i) => [pts[i], b]);
    if (seg) box.setFromPoints(pts).expandByScalar(m.r); else { g.computeBoundingBox(); box.copy(g.boundingBox).applyMatrix4(m.matrixWorld); }
    for (let i = 0; i < nv; i++) { q.fromArray(P, i * 3); if (!box.containsPoint(q)) continue; const mine = own(i); if (mine && !m.free) continue; let d;
      if (seg) { d = 9; for (const [u, w] of mine ? seg.slice(0, m.free) : seg) { const e = l.copy(w).sub(u), L = e.lengthSq(), t = Math.min(1, Math.max(0, q.clone().sub(u).dot(e) / L)); d = Math.min(d, q.distanceTo(u.clone().addScaledVector(e, t)) - m.r); } }
      else { l.copy(q).applyMatrix4(inv); d = a.width !== undefined ? Math.max(Math.abs(l.x) - a.width / 2, Math.abs(l.y) - a.height / 2, Math.abs(l.z) - a.depth / 2) : a.radiusTop !== undefined ? Math.max(Math.hypot(l.x, l.z) - a.radiusTop, Math.abs(l.y) - a.height / 2) : l.length() - a.radius; }
      if (d < -0.001) deep = Math.min(deep, d); }
    if (deep) { const k = `body inside ${m.name || m.parent?.name || 'a prop'} (mm)`; out[k] = Math.min(out[k] ?? 0, deep * 1000); } }
  return Object.entries(out);
}
