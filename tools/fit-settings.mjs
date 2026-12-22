// What each hand holds or touches, for tools/fit-body.mjs. The holds come from the approved videos; numbers that
// only shape comfort (elbow bend range, how level a dumbbell hangs) are judgement.
import { HIP_PLACE, HIP_HAND, FLAT_HAND } from '../src/core/hand-rest-data.js';
import { BAR } from '../src/core/props-barbell.js';
const abs = ({ old, inst }) => ({ benchX: old.benchX, benchFront: old.benchFront, benchY: +inst.bench.position.y.toFixed(5) });
const dumbbell = { grip: 'db32', bend: [6, 14] };
const onHip = { hip: HIP_PLACE, open: HIP_HAND, keep: true, keepPos: 0.0002, keepRot: 0.2, flex: [-60, 40], flexW: 30 };
const WALL_X = -0.8094;
export const SETTINGS = {
  'split-squat-upright': { pin: { L: 'foot', R: 'foot' }, hands: { L: dumbbell, R: dumbbell }, table: abs },
  'split-squat-lean': { pin: { L: 'foot', R: 'foot' }, hands: { L: dumbbell, R: dumbbell }, table: abs },
  'single-leg-rdl': { knee: 'L', name: 'SLRDL', frames: 41, pin: { L: 'foot', R: 'free' }, hands: { L: { keep: true, keepPos: 0.02, keepRot: 15, bend: [6, 14] }, R: dumbbell }, table: ({ inst }) => ({ ankleZ: +inst.footRef.z.toFixed(5) }) },
  'pogo-hops': { pin: { L: 'toes', R: 'toes' }, hands: { L: onHip, R: onHip } },
  'seated-calf-raise': { lap: { half: BAR.padL / 2, r: BAR.padR }, seat: 0.17, table: ({ old, seat }) => ({ ...old, benchTop: +(seat - 0.0005).toFixed(4), frames: undefined }), pin: { L: 'toes', R: 'toes' }, hands: { L: { grip: 'bar28', bar: 'x', gripX: 0.27 }, R: { grip: 'bar28', bar: 'x', gripX: 0.27 } } },
  'standing-calf-raise': { knee: 'L', table: ({ old }) => ({ ...old, wallX: WALL_X, frames: undefined }), pin: { L: 'toes', R: 'free' }, hands: { L: dumbbell, R: { open: FLAT_HAND, wall: WALL_X, fingersUp: 60, shift: [0.08, 0], keep: true, keepPos: 0.001, keepRot: 8, flex: [-55, 20], flexW: 25, calm: 5, elbowW: 0.3 } } },
  'romanian-deadlift': { knee: 'L', pin: { L: 'foot', R: 'foot' }, barFree: 0.03, hands: { L: { grip: 'bar28', bar: 'x', gripX: 0.28, bend: [4, 10] }, R: { grip: 'bar28', bar: 'x', gripX: 0.28, bend: [4, 10] } } },
  'trap-bar-deadlift': { knee: 'L', pin: { L: 'foot', R: 'foot' }, depth: 0.955, barFree: 0.03, barMin: 0.225, hands: { L: { grip: 'handle29', bar: 'z', gripX: 0.3, bend: [4, 10] }, R: { grip: 'handle29', bar: 'z', gripX: 0.3, bend: [4, 10] } } },
};
