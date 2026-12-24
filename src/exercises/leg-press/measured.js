import { handGrip } from '../../core/hand-grip.js';
export const M = {
  note: 'provisional', gripArg: handGrip('handle29'), tempo: [['Legs long', 0.4], ['Lowering', 2.0], ['Bottom', 0.3], ['Pressing', 1.5]],
  start: { trunk: -57, hip: 98, knee: 10, ankle: 0, wide: 3 }, end: { knee: 95 }, press: { rail: 45, plate: 45 },
  grip: 'handle29', handle: { c: [0.32, -0.06, 0.16], a: [0, 0.7, 1] },
  height: { pad: 'seat', y: 0.36 },
  pads: [{ name: 'seat', normal: 125, w: 0.42, thick: 0.08, span: [-0.10, 0.14], skin: '^(hips|thigh)' }, { name: 'back pad', normal: 57, w: 0.42, thick: 0.08, span: [0.0, 0.78], skin: '^(hips|spine|chest|neck|head)' }],
};
