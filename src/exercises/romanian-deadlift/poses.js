// Romanian deadlift (two legs, barbell) key positions. Angles in radians, sagittal plane.
// trunk: forward pitch of the pelvis/torso (0 = upright); lean: forward tilt of the thighs (knee ahead of the hip);
// shin: forward tilt of the shins (knee ahead of the ankle). Knee flexion = lean + shin. Feet stay flat.
// Keyframes measured from Alan Thrall "How To: Romanian DL" (side-on, MediaPipe, about ±10°);
// lean is solved per frame for balance (tools/solve-rdl.mjs), so the KEYS lean is only a starting value.
import { measuredGrip } from '../../core/hand-grip.js';
// hands: measured power grasp (DexYCB) fitted round the 28 mm bar (src/core/hand-grip.js)
export const GRIP = measuredGrip('bar28');
export const CURL = 0.55;
// barbell 20 kg + one 15 kg bumper per side = 50 kg, counted as 0.55 x body weight (about 90 kg) in the balance (judgement)
export const LOAD = 0.55;
export function rdl({ trunk, lean, shin, neck = 0, head = 0 }) {
  const pose = { hips: { x: trunk }, neck: { x: neck }, head: { x: head } };
  for (const s of ['L', 'R']) { pose['thigh' + s] = { x: -trunk - lean }; pose['shin' + s] = { x: lean + shin }; pose['foot' + s] = { x: -shin }; }
  return pose;
}
export const KEYS = {
  top:    { trunk: -0.05, lean: 0.0, shin: 0.08 },   // standing tall, knees soft (video: hips through, ~5° knee)
  mid:    { trunk: 0.99, lean: 0.3, shin: 0.17 },   // bar at the knees (video 3:24: trunk ~57°)
  bottom: { trunk: 1.38, lean: 0.8, shin: 0.24 },   // bar at mid-shin (video 4:05-4:10: trunk ~85-92°, shin ~14-16°; depth set by the bar at mid-shin, see NOTES)
};
const PN = ['trunk', 'lean', 'shin', 'neck', 'head'];
const DEF = { neck: 0, head: 0 };
const KN = [KEYS.top, KEYS.mid, KEYS.bottom].map(k => ({ ...DEF, ...k }));
const KP = [0, KEYS.mid.trunk / KEYS.bottom.trunk, 1];
function pchip(xs, ys, x) {
  const h = [xs[1] - xs[0], xs[2] - xs[1]], d = [(ys[1] - ys[0]) / h[0], (ys[2] - ys[1]) / h[1]];
  const m = [d[0], d[0] * d[1] <= 0 ? 0 : (3 * (h[0] + h[1])) / ((2 * h[1] + h[0]) / d[0] + (h[1] + 2 * h[0]) / d[1]), d[1]];
  const i = x <= xs[1] ? 0 : 1, t = (x - xs[i]) / h[i], t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h[i] * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h[i] * m[i + 1];
}
// parameters at rep depth p (0 = standing, 1 = bottom)
export function paramsAt(p) { const o = {}; for (const n of PN) o[n] = pchip(KP, KN.map(k => k[n]), p); return o; }
