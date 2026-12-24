import { handGrip } from '../../core/hand-grip.js';
export const M = {
  note: 'provisional', gripArg: handGrip('handle29'),
  tempo: [['Knees bent', 0.3], ['Lifting', 1.5], ['Legs straight', 0.4], ['Lowering', 2.0]],
  start: { trunk: -20, hip: 72, knee: 100, ankle: 5 }, end: { trunk: -20, hip: 72, knee: 6, ankle: 5 },
  grip: 'handle29', handle: { c: [0.325, -0.165, 0.08], a: [0, 0, 1] },
  height: { pad: 'seat', y: 0.6 },
  pads: [{ name: 'seat', normal: 88, w: 0.42, thick: 0.08, span: [-0.31, 0.12], skin: '^(hips|thigh)' }, { name: 'back pad', normal: 20, w: 0.34, thick: 0.07, span: [0.0, 0.62], skin: '^(hips|spine|chest)' }],
  rollers: { shin: { on: 'shin', at: 0.78, side: 1, r: 0.055, half: 0.24 } },
};
