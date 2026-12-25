// Burpee: chest to the floor, jump with the arms overhead. Usage: node tools/dynamic/burpee.mjs
// Starts from the corrections found earlier (burpee-start.json; about 200 rounds from nothing); after changing the movement, run more rounds.
// Order, timing and arms: CrossFit, 3/4 view, every frame 2.0-7.4 s. Distances and body angles from the side: ArtisStrength, 3.4-6.5 s.
import { settle, patch, part, save, report } from './settle.mjs'; import { rig, FOOT, FLAT, onBall, pose } from './body.mjs'; import { loop, hipsOver, ramp } from './curves.mjs'; import { footPlan } from './feet.mjs';
import { blades } from '../../src/core/shoulder-blades.js';
const START = JSON.parse((await import('fs')).readFileSync('tools/dynamic/burpee-start.json')), T = 5.6, N = 260, dt = T / N, q = t => Math.round(t / dt) * dt, X = .125, OUT = 8, BACK = -.985, TIPTOE = 70, HAND = { x: .3, z: .42 };   // BACK: ball of the foot (as if flat) in the push-up position
// hands touch, feet leave, feet land behind, body on the floor, body off the floor, feet leave, feet land in front, hands off, jump, landing
const H0 = q(.87), A0 = q(1), A1 = q(1.35), D0 = q(1.95), D1 = q(2.25), B0 = q(2.92), B1 = q(3.27), H1 = q(3.42), UP = q(4.07), LAND = q(4.45), TOE = 42, TOUCH = 26;
const up = (at, a, d) => t => t < at - d ? 0 : a * ((t - at + d) / d) ** 2, down = (at, a, d) => t => a * (1 - ramp(at - .03, at + d, t)) / (1 - ramp(at - .03, at + d, at)), sum = (...f) => t => f.reduce((s, g) => s + g(t), 0);
const plan = s => footPlan(s, T, OUT, [
  { from: LAND - T, to: A0, x: X, z: 0, pitch: t => t < .5 ? down(LAND - T, TOUCH, .16)(t) : up(A0, 16, .12)(t), via: [[.35, -.36, .3, 58], [.72, -.8, .3, 72]] },
  { from: A1, to: B0, x: X, z: BACK, pitch: () => TIPTOE, via: [[.32, -.68, .31, 64], [.68, -.2, .26, 44]] },
  { from: B1, to: UP, x: X, z: 0, pitch: t => t < 3.6 ? down(B1, 17, .14)(t) : up(UP, TOE, .17)(t), via: [[.25, .0, .24 + .0, 52], [.5, .0, .27, 48], [.78, .0, .2, 38]] }]);
const FEET = { L: plan('L'), R: plan('R') }, F = [FOOT, 0], at = (z, a) => { const p = onBall('L', X, z, a, OUT); return [p[1], p[2]]; }, P = at(BACK, TIPTOE);
rig.smooth.from(45, 80); blades(rig); rig.blades = 0;
const elbow = d => [.35 + .25 * d, .1 * d, -1 + .1 * d], onHand = (d, high = 0) => ({ hand: [HAND.x, .032 + high, HAND.z], elbow: elbow(d), out: 6, on: 0 });
// lying: chest and pelvis both just on the floor
const TORSO = part(/^(chest|spine|hips|thigh)/), CHEST = part(/^chest/), PELVIS = part(/^(hips|thigh)/), BELLY = part(/^(spine|hips|thigh)/), low = (S, a) => a.reduce((m, i) => Math.min(m, S[i * 3 + 1]), 9);
const KNEES = -2, behind = t => ramp(A0, A1 - .05, t) * (1 - ramp(B0 + .05, B1, t));   // with the feet behind, the knees point at the floor
const LIEB = -6, LIE = (() => { let y = .13, lean = 88, o; const mem = {}, z = P[1] + .905; for (let i = 0; i < 14; i++) { const foot = m => ({ at: [m * X, P[0], P[1]], pitch: TIPTOE, flat: 1, out: OUT, up: KNEES, on: 0 }); o = pose({ hips: [0, y, z], lean: lean - LIEB / 2, bend: LIEB, neck: -18, head: -22, grip: FLAT, feet: { L: foot(1), R: foot(-1) }, arms: { L: onHand(1), R: onHand(1) } }, null, mem, 3); const c = low(o.P, CHEST), p = low(o.P, BELLY); y -= p - .0002; lean += Math.max(-4, Math.min(4, (c - p) / .35 * 57)) * .8; } console.log('lying: hips', y.toFixed(4), 'lean', lean.toFixed(2), 'chest', (low(o.P, CHEST) * 1000).toFixed(1), 'pelvis', (low(o.P, PELVIS) * 1000).toFixed(1), 'lowest', (low(o.P, o.P.map((_, i) => i).filter(i => i < rig.d.nv)) * 1000).toFixed(1), ['spine', 'hips', 'thighL', 'shinL', 'handL', 'forearmL', 'head', 'neck'].map(n => n + ' ' + (low(o.P, part(new RegExp('^' + n))) * 1000).toFixed(0)).join(' '), 'knee', o.legL.bend.toFixed(0)); return { hips: [0, y, z], lean }; })();
// [seconds, ankle of the legs that carry, thigh, lower leg, trunk], degrees from upright
const K = [[0, F, 4, 3, 0], [.2, F, 4, 3, 2], [.35, F, 8, 6, 14], [.48, F, 20, 9, 50], [.62, F, 29, 13, 76], [.77, F, 31, 14, 104], [H0, F, 29, 19, 130], [.93, at(0, 1), 29, 20, 131], [A0, at(0, 16), 27, 21, 130],
  [B1, at(0, 17), 28, 24, 129], [3.36, F, 30, 22, 129], [H1, F, 31, 20, 126], [3.55, F, 34, 20, 82], [3.65, F, 35, 24, 52], [3.77, F, 28, 23, 28], [3.92, F, 14, 17, 11], [UP, at(0, TOE), 1, 20, 3],
  [LAND, at(0, TOUCH), 8, 16, 5], [4.6, F, 21, 19, 11], [4.9, F, 6, 5, 3], [5.2, F, 4, 3, 0]];
// hips height (metres) and trunk while the hands are down: jump back, down to the floor, up, jump forward. Heights from CrossFit, where the camera's angle doesn't change them
const PLANK = [[A1, .58, 96], [1.43, .49, 89], [1.52, .45, 87], [1.6, .385, 87], [1.7, .3, 88], [1.8, .24, 88], [2.34, .235, 84], [2.43, .3, 79], [2.52, .37, 77], [2.6, .43, 77], [2.68, .48, 78], [2.77, .52, 80], [2.85, .575, 87], [B0, .67, 98]], AIR = [[1.1, .91, 124], [1.18, .81, 115], [1.27, .68, 105], [3.02, .83, 111], [3.1, .91, 122], [3.2, .94, 128]];
const pts = K.map(([t, a, th, sh, le]) => [t, hipsOver(a, th, sh, le, X), le]), H_UP = pts.find(p => p[0] === UP)[1][1];
for (const [t, y, le] of PLANK) pts.push([t, [0, y, P[1] + Math.sqrt(.895 ** 2 - (y - .06 - P[0]) ** 2)], le]);
for (const [t, y, le] of AIR) { const near = (u, v) => Math.abs(u[0] - t) - Math.abs(v[0] - t), g = pts.filter(p => p[0] < t).sort(near)[0], h = pts.filter(p => p[0] > t && !AIR.some(a => a[0] === p[0])).sort(near)[0], w = (t - g[0]) / (h[0] - g[0]); pts.push([t, [0, y, g[1][2] * (1 - w) + h[1][2] * w], le]); }
pts.push([D0, LIE.hips, LIE.lean], [D1, LIE.hips, LIE.lean]); for (const d of [.1, .19, .28]) pts.push([UP + d, [0, H_UP + 1.86 * d - 4.905 * d * d, .02], 4]);
const hy = loop(pts.map(p => [p[0], p[1][1]]), T), hz = loop(pts.map(p => [p[0], p[1][2]]), T, .08), lean = loop(pts.map(p => [p[0], p[2]]), T);
const lie = t => ramp(D0 - .1, D0 - dt, t) * (1 - ramp(D1 + dt, D1 + .1, t)), depth = t => ramp(1.4, D0, t) * (1 - ramp(D1, 2.65, t));
const fwd = loop([[0, 0], [.3, 6], [.5, 14], [.7, 12], [.87, 8], [3.45, 8], [3.6, 18], [3.77, 38], [3.85, 62], [3.93, 103], [4.02, 136], [4.1, 156], [4.2, 167], [4.35, 170], [4.45, 162], [4.6, 142], [4.77, 96], [4.93, 60], [5.1, 34], [5.3, 10]], T);
const bend = loop([[0, 12], [.5, 16], [.87, 12], [3.45, 14], [3.6, 30], [3.77, 84], [3.86, 96], [3.93, 80], [4.02, 52], [4.12, 22], [4.2, 10], [4.35, 9], [4.45, 32], [4.6, 72], [4.77, 104], [4.93, 108], [5.1, 84], [5.3, 34]], T), out = loop([[0, 11], [.45, 14], [.6, 21], [.75, 14], [3.45, 12], [3.57, 20], [3.68, 16], [3.85, 22], [4.15, 10], [4.4, 11], [4.75, 20], [5.0, 16], [5.3, 12]], T);
const head = loop([[0, 0], [.6, 0], [.95, 6], [1.3, -14], [1.8, -34], [D0, -40], [D1, -40], [2.6, -30], [2.9, -10], [3.2, 6], [3.45, -6], [3.8, -10], [4.1, -6], [4.5, 0]], T);
const round = loop([[0, 0], [.35, 3], [.87, 62], [1.05, 62], [1.4, 6], [D0, LIEB], [D1, LIEB], [2.85, 6], [3.17, 62], [3.4, 60], [3.7, 8], [4.0, 0]], T);   // rounding of the back while the hands are down by the feet (judgement: the loose shirts hide it)
const G = { L: part(/^(foot|toes)L/), R: part(/^(foot|toes)R/), h: [part(/^(hand|f\d\d)L/), part(/^(hand|f\d\d)R/)] }, handsOn = t => t > H0 - 1e-6 && t < H1 + 1e-6, down2 = t => t > D0 - 1e-6 && t < D1 + 1e-6;
const foot = (f, t) => Math.abs(t - LAND) < 2.5 * dt && f.on !== undefined ? { ...f, on: .002 } : f;   // the toes roll fast at the landing: a little higher, so that halfway between two frames they don't dip into the floor
function frame(k, [, dy, dz, tip]) {
  const t = k * dt, w = lie(t), mix = (a, b) => a + (b - a) * w, reach = ramp(H0 - .2, H0, t) * (1 - ramp(H1, H1 + .16, t)), free = { fwd: fwd(t), out: out(t), bend: bend(t), turn: 50 }, a = reach < .001 ? free : reach > .999 ? { ...onHand(depth(t)), on: Math.abs(t - H1) < 2.5 * dt ? .001 : 0 } : { mix: [free, onHand(0, Math.min(.05, .9 * Math.max(H0 - t, t - H1, 0))), reach] };
  return { hips: [0, mix(hy(t) + dy, LIE.hips[1]), mix(hz(t) + dz, LIE.hips[2])], lean: mix(lean(t) + tip, LIE.lean) - round(t) / 2, bend: round(t), neck: head(t) * .45, head: head(t) * .55, grip: FLAT, strict: true, feet: { L: { ...foot(FEET.L(t), t), up: KNEES * behind(t) }, R: { ...foot(FEET.R(t), t), up: KNEES * behind(t) } }, arms: { L: a, R: a } };
}
const contacts = (k, S) => { const t = k * dt; return patch(S, [...['L', 'R'].filter(s => FEET[s](t).on !== undefined).map(s => G[s]), ...(handsOn(t) ? G.h : []), ...(down2(t) ? [CHEST, PELVIS] : [])], .85, .8, .0022); };
const r = settle({ n: N, dt, frame, rounds: +(process.argv[2] ?? 6), keep: .04, tip: 1, free: k => { const t = k * dt; return t > A0 && t < A1 + .06 || t > B0 - .06 && t < B1; }, most: 4, careful: 200, start: START, contacts });
report(r, dt, 6, (o, k) => ({ y: +o.hips.y.toFixed(3), z: +o.hips.z.toFixed(3), elbow: +(o.over.armL * 1000).toFixed(0), low: +(low(o.P, TORSO) * 1000).toFixed(0), face: +(low(o.P, part(/^head/)) * 1000).toFixed(0) }));
await save('burpee', 'burpee.mjs: evenly spaced in time, from standing.', { seconds: T, hands: [H0, H1], back: [A0, A1], floor: [D0, D1], front: [B0, B1], jump: [UP, LAND] }, r.out.map(o => ({ pose: o.pose, root: o.root })));
