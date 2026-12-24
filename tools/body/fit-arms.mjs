// Corrects the arm and hand proportions of the body that build_body.py makes, from published measurements (see measure.mjs):
//   upper arm 27.6 -> 29.8 cm, forearm 28.2 -> 28.4, wrist to middle knuckle 11.8 -> 9.4, hand 8 % narrower at the knuckles.
// Shoulder to fingertip stays the same length: the elbow and wrist were simply too high up the arm.
// The palm stops at 9.4, not de Leva's 9.1, so that the whole hand (19.6) stays near the measured 20.0: our fingers are ~4 mm short.
// The thumb is a normal length but sat too far down the hand: its base joint goes from 5.2 to 2.9 cm from the wrist (a real one is about 2.5).
// Skin stretches along each bone and is shared at the joints by the skin weights; fingers and thumb move without changing length.
// Trunk, legs, head, skin weights and mesh are untouched.
// Usage: node tools/body/fit-arms.mjs <body made by build_body.py> <output>
import fs from 'fs';
import path from 'path';
import { pathToFileURL } from 'url';
const [, , src, out] = process.argv, { META, BODY } = await import(pathToFileURL(path.resolve(src)));
if (META.arms) throw new Error('this body already has corrected arms');
const TARGET = { upperarm: 0.298, forearm: 0.284, palm: 0.094 }, NARROW = 0.92, THUMB = +(process.env.THUMB ?? 0.012);
const bi = Object.fromEntries(META.bones.map((n, i) => [n, i])), buf = Buffer.from(BODY, 'base64'), nv = META.nv;
const pos = new Float32Array(nv * 3).map((_, i) => buf.readFloatLE(i * 4)), si = buf.subarray(nv * 12, nv * 16), sw = buf.subarray(nv * 16, nv * 20);
const add = (a, b, k = 1) => a.map((x, i) => x + k * b[i]), sub = (a, b) => add(a, b, -1), dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0), len = a => Math.sqrt(dot(a, a)), unit = a => a.map(x => x / len(a));
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), ramp = x => { const t = clamp(x, 0, 1); return t * t * (3 - 2 * t); };
const heads = META.heads.map(h => h.slice()), tails = META.tails.map(h => h.slice()), delta = new Map();
for (const s of 'LR') {
  const H = n => META.heads[bi[n + s]], stretch = (a, b, L) => { const v = sub(H(b), H(a)), l = len(v), u = unit(v); return { o: H(a), u, l, k: L / l - 1 }; };
  const U = stretch('upperarm', 'forearm', TARGET.upperarm), F = stretch('forearm', 'hand', TARGET.forearm), P = stretch('hand', 'f31', TARGET.palm);
  const along = (B, p, hi = B.l) => B.u.map(x => x * B.k * clamp(dot(sub(p, B.o), B.u), 0, hi));
  const dE = along(U, H('forearm')), dW = add(dE, along(F, H('hand')));
  let side = sub(H('f51'), H('f21')); side = unit(add(side, P.u, -dot(side, P.u)));                      // across the knuckles
  const narrow = p => side.map(x => x * (NARROW - 1) * dot(sub(p, P.o), side) * ramp(dot(sub(p, P.o), P.u) / (0.6 * P.l)));
  // the knuckles don't all lie at the same distance from the wrist, so each finger moves as its own knuckle does
  const palm = (p, hi) => add(add(dW, along(P, p, hi)), narrow(p)), base = f => add(dW, along(P, H(`f${f}1`), 1)), thumb = add(add(dW, along(P, H('f11'), 1)), P.u, -THUMB);
  const move = { ['upperarm' + s]: p => along(U, p), ['forearm' + s]: p => add(dE, along(F, p)), ['hand' + s]: p => palm(p, 1) };
  for (let f = 1; f <= 5; f++) for (let j = 1; j <= 3; j++) move[`f${f}${j}${s}`] = f === 1 ? () => thumb : p => add(base(f), narrow(p));
  // palm skin past the knuckle line stretches no further than the knuckles did
  const far = Math.max(...[2, 3, 4, 5].map(f => dot(sub(H(`f${f}1`), P.o), P.u))); move['hand' + s] = p => palm(p, far);
  for (const n in move) { const i = bi[n]; heads[i] = add(heads[i], n === 'upperarm' + s ? [0, 0, 0] : n === 'forearm' + s ? dE : n === 'hand' + s ? dW : move[n](META.heads[i])); tails[i] = add(tails[i], move[n](META.tails[i])); delta.set(i, move[n]); }
}
for (let v = 0; v < nv; v++) { const p = [pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]], d = [0, 0, 0]; for (let k = 0; k < 4; k++) { const w = sw[v * 4 + k] / 255, m = delta.get(si[v * 4 + k]); if (w && m) { const q = m(p); for (let c = 0; c < 3; c++) d[c] += w * q[c]; } }
  for (let c = 0; c < 3; c++) buf.writeFloatLE(p[c] + d[c], (v * 3 + c) * 4); }
const five = a => a.map(h => h.map(x => +x.toFixed(5))), meta = { ...META, heads: five(heads), tails: five(tails), arms: 'fit-arms.mjs' };
fs.writeFileSync(out, `export const META=${JSON.stringify(meta)};\nexport const BODY="${buf.toString('base64')}";\n`);
