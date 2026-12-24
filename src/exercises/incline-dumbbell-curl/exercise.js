// Incline dumbbell curl, both arms together. Set-up: Scott Herman; arm path, bench angle and tempo: All Strength Training (side view),
// because Herman swings the elbow forward and here the upper arm stays still. Legs and seat are judgement.
import { dumbbellExercise } from '../dumbbell-common.js';
import { makeSeat, seatBlocks } from '../dumbbell-shoulder-press/seat.js';
import { INCLINE_CURL } from './table.js';
export default dumbbellExercise({
  id: 'incline-dumbbell-curl', name: 'Incline dumbbell curl', style: 'Both arms, 45° bench', note: 'Measured from Scott Herman and All Strength Training videos',
  aria: '3D figure for the incline dumbbell curl. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Biceps', 1], ['Forearms', .5]], weights: { bicL: 1, bicR: 1, fflexL: .5, fflexR: .5 },
  table: INCLINE_CURL, load: 0.12, tempo: [['Arms straight', 0.7], ['Curling', 1.0], ['Top', 0.3], ['Lowering', 1.5]],
  props: m => ({ placed: [makeSeat(m, INCLINE_CURL)], supports: seatBlocks(INCLINE_CURL).map(b => ({ name: b.name, box: b, parts: /^(hips|spine|chest|neck|head|thigh)/, need: true })) }),
  camera: { pos: [2.9, 1.5, 2.6], target: [0, 0.7, 0], minDistance: 0.8, orbit: { r: 4, y: 1.4, cz: 0 } },
});
