import { handGrip } from '../../core/hand-grip.js';
// Physio Plus Fitness, youtu.be/GutQSsdFxPE, three-quarter view, 48.6 to 54.5 s. Pose estimates from small frames, about 5 to 10 degrees; more for the trunk.
export const M = {
  note: 'Set from a physio channel video (Physio Plus Fitness)', gripArg: handGrip('handle29'),
  tempo: [['Legs long', 0.6], ['Lowering', 2.0], ['Bottom', 0.4], ['Pressing', 1.0]],
  start: { trunk: -72, spine: 5, neck: -12, hip: 81, knee: 8, ankle: -10, wide: 3 }, end: { knee: 105 }, press: { rail: 45, plate: 45 },
  grip: 'handle29', handle: { c: [0.36, -0.06, 0.12], a: [0, 1, 0.1] },
  height: { pad: 'seat', y: 0.36 },
  pads: [{ name: 'seat', settle: true, normal: 125, w: 0.42, thick: 0.08, span: [-0.12, 0.10], skin: '^hips' }, { name: 'back pad', normal: 69, w: 0.42, thick: 0.08, span: [0.0, 0.78], skin: '^(hips|spine|chest|neck|head)' }],
};
