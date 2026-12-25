import { noSlide } from '../moving-check.mjs';
export const extra = (rig, inst, P, t) => noSlide(rig, inst, P, t, /^(foot|toes|hand|f\d\d)/);
