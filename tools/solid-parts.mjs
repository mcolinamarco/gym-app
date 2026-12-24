// Extra check for exercises on a machine or bench: no body point inside any drawn part (beams, posts, legs), not only the pads and
// handles that supports() lists. The hands may close round their own handle; contact.mjs and hands.mjs check that.
import * as THREE from 'three';
const v = new THREE.Vector3(), c = new THREE.Vector3(), inv = new THREE.Matrix4();
export function extra(rig, inst, P) {
  const hits = {}, grips = ['L', 'R'].map(s => inst.handles(s)).filter(Boolean);
  for (const o of inst.placed) { o.updateMatrixWorld(true); o.traverse(m => {
    if (!m.isMesh) return; const g = m.geometry, p = g.parameters; if (!g.boundingSphere) g.computeBoundingSphere(); c.copy(g.boundingSphere.center).applyMatrix4(m.matrixWorld); const R = g.boundingSphere.radius ** 2; inv.copy(m.matrixWorld).invert();
    for (let i = 0; i < rig.d.nv; i++) { v.fromArray(P, i * 3); if (v.distanceToSquared(c) > R) continue; const n = rig.names[rig.dom[i]];
      if (/^(hand|f\d\d)/.test(n) && g.type === 'CylinderGeometry' && grips.some(h => Math.abs(p.radiusTop - h.r) < 1e-6)) continue;
      v.applyMatrix4(inv); const d = g.type === 'BoxGeometry' ? Math.min(p.width / 2 - Math.abs(v.x), p.height / 2 - Math.abs(v.y), p.depth / 2 - Math.abs(v.z)) : Math.min(p.radiusTop - Math.hypot(v.x, v.z), p.height / 2 - Math.abs(v.y));
      if (d > 0.001) { const k = `${n} inside ${m.name || o.name || g.type} (mm)`; hits[k] = Math.max(hits[k] ?? 0, d * 1000); } } }); }
  return Object.entries(hits);
}
