import { noSlide, bellClear } from '../moving-check.mjs';
export const extra = (rig, inst, P, t) => [...noSlide(rig, inst, P, t, /^(foot|toes)/), ...['L', 'R'].flatMap(s => bellClear(rig, P, inst.bells[s], inst.bellSize))];
