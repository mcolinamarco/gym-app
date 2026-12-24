// Dumbbells: never inside the body, each other or the bench, and never touching at the top.
import * as THREE from 'three';
import { DB, insideDB } from '../../core/props.js';
import { surface } from '../../../tools/contact.mjs';
const V = THREE.Vector3;
export function extra(rig, inst, P) {
  const out = [], p = new V(), W = inst.weights, blocks = inst.supports().filter(s => s.box).map(surface), ends = {};
  for (const s of ['L', 'R']) {
    let n = 0; for (let i = 0; i < rig.d.nv; i++) { if (rig.names[rig.dom[i]].match(/^(hand|f\d\d)/)) continue; if (insideDB(W[s], p.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]))) n++; }
    if (n) out.push(['body inside dumbbell ' + s, n]);
    ends[s] = []; for (const e of [-1, 1]) for (const l of [0, DB.head]) for (let a = 0; a < 6; a++) ends[s].push(W[s].localToWorld(new V(DB.R * Math.sin(a * Math.PI / 3), e * (DB.handle / 2 + l), DB.R * Math.cos(a * Math.PI / 3))));
    let gap = 9; for (const q of ends[s]) for (const f of blocks) gap = Math.min(gap, f(q)[0]); if (gap < 0.005) out.push(['dumbbell to bench (cm)', gap * 100]);
  }
  const gap = Math.min(...ends.L.map(q => q.x)) - Math.max(...ends.R.map(q => q.x)); if (gap < 0.02) out.push(['gap between dumbbells (cm)', gap * 100]);
  return out;
}
