// Smooth curves through keys measured from a video, for movements that repeat. keys: [[seconds, value], ...]
import { rig, H } from './body.mjs';
import { L1, L2 } from '../standing/solve.mjs';
const R = Math.PI / 180, mod = (a, b) => ((a % b) + b) % b;
// round: seconds over which corners are averaged off; per: length of the loop; add: change per loop (a foot that has walked on)
export function loop(keys, per, round = 0.05, add = 0) {
  const K = keys.slice().sort((a, b) => a[0] - b[0]), n = K.length, key = i => { const j = mod(i, n), c = Math.floor(i / n); return [K[j][0] + c * per, K[j][1] + c * add]; };
  const slope = i => { const [a, b, c] = [key(i - 1), key(i), key(i + 1)], p = (b[1] - a[1]) / (b[0] - a[0]), q = (c[1] - b[1]) / (c[0] - b[0]); return p * q <= 0 ? 0 : 2 / (1 / p + 1 / q); };
  const at = t => { const c = Math.floor((t - K[0][0]) / per), u = t - c * per; let i = 0; while (i < n - 1 && u > K[i + 1][0]) i++; const a = key(i), b = key(i + 1), h = b[0] - a[0], x = (u - a[0]) / h, y = 1 - x; return c * add + a[1] * y * y * (1 + 2 * x) + b[1] * x * x * (3 - 2 * x) + h * (slope(i) * x * y * y - slope(i + 1) * x * x * y); };
  if (!round) return at; return t => { let s = 0, m = 0; for (let i = -6; i <= 6; i++) { const x = i / 7, k = (1 - x * x) ** 2; s += k * at(t + x * round); m += k; } return s / m; };
}
// a smooth curve through keys [[t, value], ...] that starts and ends with the given speeds (a foot that leaves one spot and lands on another)
export function spline(keys, v0 = 0, v1 = 0) {
  const n = keys.length, h = i => keys[i + 1][0] - keys[i][0], d = i => (keys[i + 1][1] - keys[i][1]) / h(i), a = [], b = [], c = [], y = []; b[0] = 1; c[0] = 0; y[0] = v0; for (let i = 1; i < n - 1; i++) { a[i] = h(i); b[i] = 2 * (h(i - 1) + h(i)); c[i] = h(i - 1); y[i] = 3 * (h(i) * d(i - 1) + h(i - 1) * d(i)); } a[n - 1] = 0; b[n - 1] = 1; y[n - 1] = v1;
  for (let i = 1; i < n; i++) { const w = a[i] / b[i - 1]; b[i] -= w * c[i - 1]; y[i] -= w * y[i - 1]; } const m = []; m[n - 1] = y[n - 1] / b[n - 1]; for (let i = n - 2; i >= 0; i--) m[i] = (y[i] - c[i] * m[i + 1]) / b[i];
  return t => { let i = 0; while (i < n - 2 && t > keys[i + 1][0]) i++; const x = (t - keys[i][0]) / h(i), z = 1 - x; return keys[i][1] * z * z * (1 + 2 * x) + keys[i + 1][1] * x * x * (3 - 2 * x) + h(i) * (m[i] * x * z * z - m[i + 1] * x * x * z); };
}
export const ramp = (a, b, t) => { const x = Math.min(1, Math.max(0, (t - a) / (b - a))); return x * x * x * (x * (6 * x - 15) + 10); };
// where the hip bone is when a leg has this thigh and shin angle (degrees from upright, knee forward) above an ankle at [y, z], wide apart by x
export function hipsOver(ankle, thigh, shin, lean, x = 0.1) {
  const o = H('thighL').clone().sub(H('hips')), k = Math.sqrt(1 - ((x - o.x) / (L1 + L2)) ** 2), c = Math.cos(lean * R), s = Math.sin(lean * R);
  return [0, ankle[0] + k * (L2 * Math.cos(shin * R) + L1 * Math.cos(thigh * R)) - (o.y * c - o.z * s), ankle[1] + k * (L2 * Math.sin(shin * R) - L1 * Math.sin(thigh * R)) - (o.y * s + o.z * c)];
}
// six decimals: a frame is so short that a tenth of a millimetre between frames would already show up as a tenth of the body weight
export const roundAll = x => typeof x === 'number' ? +x.toFixed(6) : Array.isArray(x) ? x.map(roundAll) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).filter(([k, v]) => !(['x', 'z', 'tw'].includes(k) && Math.abs(v) < 5e-5)).map(([k, v]) => [k, roundAll(v)])) : x;
// whole turns between neighbouring frames, and round the end of the loop, are taken out: the page mixes neighbours
export function unwind(frames) { const n = frames.length; for (let k = 1; k < n; k++) for (const b in frames[k].pose) for (const c of ['x', 'z', 'tw']) { const a = frames[k - 1].pose[b]?.[c], o = frames[k].pose[b]; if (a === undefined || o[c] === undefined) continue; while (Math.abs(o[c] - a) > Math.PI) o[c] += o[c] < a ? 2 * Math.PI : -2 * Math.PI; }
  let off = 0; for (const b in frames[0].pose) for (const c of ['x', 'z', 'tw']) off = Math.max(off, Math.abs((frames[n - 1].pose[b]?.[c] ?? 0) - (frames[0].pose[b][c] ?? 0))); if (off > 2) console.log('LOOP END: a joint is a whole turn off', off); return frames; }
export { rig };
