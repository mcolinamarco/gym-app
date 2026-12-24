import { handGrip } from '../../core/hand-grip.js';
// John Kahl PT DPT, youtu.be/J3jIll3i5X0, side view, 11.5 to 15.4 s. Pose estimates from small frames, about 5 to 10 degrees.
export const M = {
  note: 'Set from a coach video (John Kahl, DPT)', gripArg: handGrip('handle29'),
  tempo: [['Legs long', 0.35], ['Curling', 1.0], ['Knees bent', 0.35], ['Returning', 1.2]],
  start: { trunk: -15, hip: 84, knee: 17, ankle: 4 }, end: { trunk: -15, hip: 84, knee: 95, ankle: -3 },
  grip: 'handle29', handle: { c: [0.325, -0.12, 0.165], a: [0, 0.35, 1] },
  height: { pad: 'seat', y: 0.62 },
  pads: [{ name: 'seat', normal: 99, w: 0.42, thick: 0.08, span: [-0.29, 0.10], skin: '^(hips|thigh)' }, { name: 'back pad', normal: 15, w: 0.34, thick: 0.07, span: [0.0, 0.62], skin: '^(hips|spine|chest)' }],
  rollers: { shin: { on: 'shin', at: 0.85, side: -1, r: 0.055, half: 0.24 }, 'thigh pad': { on: 'thigh', at: 0.75, side: 1, r: 0.06, half: 0.22 } },
};
