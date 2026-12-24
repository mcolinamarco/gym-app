import { handGrip } from '../../core/hand-grip.js';
// Andrew Heming, youtu.be/X4ANCCW9Weo, side view, 75.8 to 81.7 s (two reps). Pose estimates from small frames, about 5 to 10 degrees.
export const M = {
  note: 'Set from a coach video (Andrew Heming)', gripArg: handGrip('handle29'),
  tempo: [['Knees bent', 0.3], ['Lifting', 0.95], ['Legs straight', 0.4], ['Lowering', 1.1]],
  start: { trunk: -31, hip: 52, knee: 96, ankle: -10, neck: 20 }, end: { trunk: -31, hip: 52, knee: 5, ankle: 5, neck: 20 },
  grip: 'handle29', handle: { c: [0.32, -0.16, -0.15], a: [0, -0.3, -1] },
  height: { pad: 'seat', y: 0.6 },
  pads: [{ name: 'seat', normal: 83, w: 0.42, thick: 0.08, span: [-0.31, 0.10], skin: '^(hips|thigh)' }, { name: 'back pad', normal: 31, w: 0.3, thick: 0.07, span: [0.0, 0.62], skin: '^(hips|spine|chest)' }],
  rollers: { shin: { on: 'shin', at: 0.8, side: 1, r: 0.065, half: 0.24 } },
};
