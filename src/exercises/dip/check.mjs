// Dip: the body hangs over the hands, and no part of it runs into the bars or uprights.
import { STAND } from './exercise.js';
import { bodyMass, centreOfMass } from '../../../tools/contact.mjs';
let w;
export function extra(rig, inst, P) {
  const out = [], [x, y, z] = inst.table.hand, c = centreOfMass(P, (w ??= bodyMass(rig))), off = c.z - z; let n = 0;
  if (Math.abs(off) > 0.04) out.push(['centre of mass ahead of the hands (cm)', off * 100]);
  for (let i = 0; i < rig.d.nv; i++) { const a = Math.abs(P[i * 3]) - x, b = P[i * 3 + 1] - y, d = P[i * 3 + 2] - z, hand = /^(hand|f\d\d)/.test(rig.names[rig.dom[i]]);
    if ((!hand && Math.hypot(a, b) < STAND.r && d < STAND.front && d > STAND.back) || (Math.abs(a) < 0.03 && b < 0.06 && d > STAND.front && d < STAND.front + 0.06)) n++; }
  if (n) out.push(['body inside the bars', n]);
  return out;
}
