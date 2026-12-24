// The whole bar, not just the part near the hands: never inside the body, the bench or the floor.
import * as THREE from 'three';
import { insideBar } from './lying-barbell.js';
import { surface } from '../../tools/contact.mjs';
export function extra(rig, inst, P) {
  const out = [], b = inst.bar.position, l = new THREE.Vector3(); let n = 0, gap = 9;
  for (let i = 0; i < rig.d.nv; i++) { l.fromArray(P, i * 3).sub(b); if (insideBar(l, inst.plate, /^(hand|f\d\d)/.test(rig.names[rig.dom[i]]))) n++; }
  if (n) out.push(['body inside the bar', n]);
  for (const s of inst.supports()) { const f = surface(s); for (let x = -0.65; x <= 0.65; x += 0.05) { const r = f(new THREE.Vector3(x, 0, 0).add(b)); if (r) gap = Math.min(gap, r[0] - 0.014); } }
  if (gap < 0.005) out.push(['bar to bench (cm)', gap * 100]); if (b.y < inst.plate.r) out.push(['plate in the floor', b.y]);
  return out;
}
