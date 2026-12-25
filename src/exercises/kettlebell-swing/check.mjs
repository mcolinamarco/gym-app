import { noSlide, bellClear } from '../moving-check.mjs';
export const extra = (rig, inst, P, t) => [...noSlide(rig, inst, P, t, /^(foot|toes)/), ...bellClear(rig, P, inst.bell, inst.bellSize)];
