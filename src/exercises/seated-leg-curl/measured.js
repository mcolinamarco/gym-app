import { handGrip } from '../../core/hand-grip.js';
export const M = {
  note: 'provisional', gripArg: handGrip('handle29'), tempo: [['Legs straight', 0.4], ['Curling', 1.2], ['Knees bent', 0.4], ['Returning', 2.0]],
  start: { trunk: -15, hip: 80, knee: 8, ankle: 5 }, end: { trunk: -15, hip: 80, knee: 100, ankle: 5 },
  grip: 'handle29', handle: { c: [0.325, -0.165, 0.08], a: [0, 0, 1] },
  height: { pad: 'seat', y: 0.62 },
  pads: [{ name: 'seat', normal: 85, w: 0.42, thick: 0.08, span: [-0.29, 0.12], skin: '^(hips|thigh)' }, { name: 'back pad', normal: 15, w: 0.34, thick: 0.07, span: [0.0, 0.62], skin: '^(hips|spine|chest)' }],
  rollers: { shin: { on: 'shin', at: 0.84, side: -1, r: 0.055, half: 0.24 }, 'thigh pad': { on: 'thigh', at: 0.84, side: 1, r: 0.05, half: 0.22 } },
};
