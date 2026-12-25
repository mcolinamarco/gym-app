// The wheel carries weight only straight down: the body's centre of mass must lie between the knees and the wheel. And the arms, legs and head stay clear of the wheel.
import { bodyMass, centreOfMass } from '../../../tools/contact.mjs';
import { WHEEL } from '../core-common.js';
let w;
export const extra = (rig, inst, P) => { w ??= bodyMass(rig); const out = [], z = centreOfMass(P, w).z, wz = inst.wheel.position.z; if (z < 0 || z > wz) out.push(['weight not between knees and wheel (m)', z]);
  let deep = 0; for (let i = 0; i < rig.d.nv; i++) if (Math.abs(P[i * 3]) < WHEEL.half) deep = Math.max(deep, WHEEL.R - Math.hypot(P[i * 3 + 1] - WHEEL.R, P[i * 3 + 2] - wz)); if (deep > 0.0005) out.push(['body inside the wheel (mm)', deep * 1000]); return out; };
