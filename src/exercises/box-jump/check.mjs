import { noSlide } from '../moving-check.mjs';
import { TABLE } from './table.js';
const H = TABLE.box.h;
export const extra = (rig, inst, P, t) => noSlide(rig, inst, P, t, /^(foot|toes)/, p => p.y < 0.002 || Math.abs(p.y - H) < 0.002 && p.z > TABLE.box.front);
