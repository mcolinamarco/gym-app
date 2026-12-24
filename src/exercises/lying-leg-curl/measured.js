import { handGrip } from '../../core/hand-grip.js';
export const M = {
  note: 'provisional', gripArg: handGrip('handle29'), tempo: [['Legs straight', 0.3], ['Curling', 1.2], ['Heels up', 0.3], ['Lowering', 2.0]],
  start: { trunk: 97, hip: 22, knee: 5, ankle: 5, neck: -20 }, end: { trunk: 97, hip: 22, knee: 100, ankle: 5, neck: -20 },
  grip: 'handle29', handle: { c: [0.27, -0.36, 0.62], a: [0, 0, 1] },
  height: { pad: 'thigh pad', y: 0.78 },
  pads: [{ name: 'chest pad', normal: 97, w: 0.38, thick: 0.07, span: [-0.52, -0.03], skin: '^(hips|spine|chest)' }, { name: 'thigh pad', normal: 68, w: 0.38, thick: 0.07, span: [-0.02, 0.32], skin: '^(hips|thigh)' }],
  rollers: { shin: { on: 'shin', at: 0.84, side: 1, r: 0.055, half: 0.24 } },
};
