import { handGrip } from '../../core/hand-grip.js';
// Renaissance Periodization, youtu.be/KxEYX_cuesM, side view, 0.1 to 7.9 s and the ankle close-up; ankle range checked against E3 Rehab,
// youtu.be/6n1E-zu5qPE (true side view, horizontal machine). Read from small frames, about 5 to 10 degrees. frames[0] is the top (toes pushed out).
export const M = {
  note: 'Measured from Renaissance Periodization', gripArg: handGrip('handle29'),
  tempo: [['Top squeeze', 1.0], ['Lowering', 1.2], ['Bottom stretch', 0.8], ['Pushing out', 0.7]],
  start: { trunk: -66, spine: 5, neck: 14, hip: 66 }, calf: { rail: 45, plate: 45, pitch: [36, -8], knee: [4, 10], edge: 0.012 },
  grip: 'handle29', handle: { c: [0.38, -0.05, 0.08], a: [0, 1, 0.1] },
  height: { pad: 'seat', y: 0.36 },
  pads: [{ name: 'seat', normal: 115, w: 0.42, thick: 0.08, span: [-0.12, 0.10], skin: '^hips' }, { name: 'back pad', normal: 63, w: 0.42, thick: 0.08, span: [0.0, 0.78], skin: '^(hips|spine|chest|neck|head)' }],
};
