// The dumbbell stays outside the body and clear of the bench, both palms stay under its top end, and the hands never cross.
import * as THREE from 'three';
import { insidePDB, PDB } from './props.js';
import { surface } from '../../../tools/contact.mjs';
export function extra(rig, inst, P) {
  const out = [], v = new THREE.Vector3(), inv = inst.bell.matrixWorld.clone().invert(), gap = { L: 9, R: 9 }, near = { L: 9, R: 9 }; let deep = 0;
  for (let i = 0; i < rig.d.nv; i++) { v.fromArray(P, i * 3).applyMatrix4(inv); deep = Math.max(deep, insidePDB(v)); const m = /^(hand|f\d\d)([LR])$/.exec(rig.names[rig.dom[i]]); if (!m) continue;
    if (Math.hypot(v.x, v.z) < PDB.R) gap[m[2]] = Math.min(gap[m[2]], PDB.handle / 2 - v.y); near[m[2]] = Math.min(near[m[2]], (m[2] === 'L' ? 1 : -1) * v.x); }
  if (deep > 0.001) out.push(['body inside the dumbbell (mm)', deep * 1000]);
  for (const s of 'LR') { if (gap[s] > 0.003) out.push([`${s} palm off the dumbbell (mm)`, gap[s] * 1000]); if (near[s] < 0) out.push([`${s} hand across the middle (mm)`, near[s] * 1000]); }
  const f = inst.supports().filter(s => s.box).map(surface); let low = 9; for (const y of [-1, 1]) for (let a = 0; a < 16; a++) { inst.bell.localToWorld(v.set(PDB.R * Math.cos(a * Math.PI / 8), y * (PDB.handle / 2 + PDB.head), PDB.R * Math.sin(a * Math.PI / 8))); low = Math.min(low, v.y, ...f.map(g => g(v)[0])); }
  if (low < 0.01) out.push(['dumbbell to bench or floor (cm)', low * 100]);
  return out;
}
