import { handGrip } from '../../core/hand-grip.js';
// Andrew Heming, youtu.be/gWlzDNhuHUg, side view, 23.4 to 29.3 s (two reps). Pose estimates from small frames, about 5 to 10 degrees.
export const M = {
  note: 'Set from a coach video (Andrew Heming)', gripArg: handGrip('handle29'),
  tempo: [['Legs straight', 0.6], ['Curling', 0.75], ['Heels up', 0.4], ['Lowering', 1.1]],
  start: { trunk: 97, hip: 27, knee: 4, ankle: 0, neck: -10 }, end: { trunk: 97, hip: 27, knee: 112, ankle: 12, neck: -10 },
  grip: 'handle29', handle: { c: [0.28, -0.44, 0.69], a: [0, 1, 0.4], elbow: [0.32, -0.28, 0.38] },
  height: { pad: 'thigh pad', y: 0.78 },
  pads: [{ name: 'chest pad', normal: 83, w: 0.28, thick: 0.07, span: [-0.44, -0.05], skin: '^(hips|spine|chest)' }, { name: 'thigh pad', normal: 110, w: 0.38, thick: 0.07, span: [0.07, 0.37], skin: '^(hips|thigh)' }],
  rollers: { shin: { on: 'shin', at: 0.78, side: -1, r: 0.07, half: 0.24 } },
};
