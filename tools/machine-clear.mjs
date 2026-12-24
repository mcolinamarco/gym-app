// Is any body point inside any part of the machine (every beam, lever, pad and plate, not only the pads the shared
// check knows about)? Hands are skipped on their handles; those are checked by the shared rule.
// Usage: node tools/machine-clear.mjs <exercise ids...>
import * as THREE from 'three';
import { Rig, decode } from '../src/core/rig.js'; import { META, BODY } from '../src/core/body_c.js'; import { EXERCISES } from '../src/exercises/index.js';
let bad = 0;
for (const id of process.argv.slice(2)) {
  const ex = (await EXERCISES.find(e => e.id === id).load()).default, rig = new Rig(META, decode(META, BODY)), inst = ex.create(rig, new THREE.MeshBasicMaterial()), hits = {}, nv = rig.d.nv, v = new THREE.Vector3();
  const hs = ['L', 'R'].map(s => inst.handles(s));
  for (let k = 0; k <= 24; k++) { inst.update(k / 24 * ex.length * 0.9999); const P = rig.skinned();
    inst.placed.forEach((o, oi) => { o.updateMatrixWorld(true); let mi = 0; o.traverse(m => { if (!m.isMesh) return; mi++; const g = m.geometry, p = g.parameters, inv = m.matrixWorld.clone().invert(); if (!g.boundingSphere) g.computeBoundingSphere(); const c = g.boundingSphere.center.clone().applyMatrix4(m.matrixWorld), R = g.boundingSphere.radius;
      for (let i = 0; i < nv; i++) { v.fromArray(P, i * 3); if (v.distanceTo(c) > R) continue; const n = rig.names[rig.dom[i]]; if (/^(hand|f\d\d)/.test(n) && g.type === 'CylinderGeometry' && Math.abs(p.radiusTop - 0.0145) < 1e-6) continue;
        v.applyMatrix4(inv); const d = g.type === 'BoxGeometry' ? Math.min(p.width / 2 - Math.abs(v.x), p.height / 2 - Math.abs(v.y), p.depth / 2 - Math.abs(v.z)) : Math.min(p.radiusTop - Math.hypot(v.x, v.z), p.height / 2 - Math.abs(v.y));
        if (d > 0.001) { const key = `part ${oi}.${mi} (${g.type.slice(0, 3)}) x ${n}`; hits[key] = Math.max(hits[key] ?? 0, d); } } }); }); }
  const l = Object.entries(hits).map(([k, d]) => `${k} ${(d * 1000).toFixed(1)} mm`); console.log(id + ':', l.length ? l.join(', ') : 'nothing inside the machine'); bad += l.length;
}
process.exit(bad ? 1 : 0);
