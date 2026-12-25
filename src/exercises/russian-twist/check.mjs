// The plate stays clear of the body and the floor.
import * as THREE from 'three';
import { PLATE, insidePlate } from '../core-common.js';
const v = new THREE.Vector3();
export const extra = (rig, inst, P) => { const out = {}, pl = inst.plate; for (let i = 0; i < rig.d.nv; i++) { v.fromArray(P, i * 3); if (v.distanceToSquared(pl.position) > 0.03) continue; const d = insidePlate(pl.worldToLocal(v)); if (d > 0.0005) { const k = `${rig.names[rig.dom[i]]} inside the plate (mm)`; out[k] = Math.max(out[k] ?? 0, d * 1000); } }
  const n = v.set(0, 0, 1).applyQuaternion(pl.quaternion), low = pl.position.y - PLATE.R * Math.sqrt(1 - n.y * n.y) - PLATE.half * Math.abs(n.y); if (low < 0) out['plate through the floor (mm)'] = low * 1000; return Object.entries(out); };
