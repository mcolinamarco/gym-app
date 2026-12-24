// Shapes the hand that is planted on the floor in the push-up: tilts the palm so its heel and the pads under the knuckles are
// level, then bends each finger joint, and lifts the thumb, until the skin meets the floor. Writes push-up/hand-data.js.
import fs from 'fs';
import { makeRig, V, Q, R } from './press-solver.mjs';
import { floorHand } from '../src/exercises/push-up/hand.js';
const rig = makeRig(), s = 'L', nv = rig.d.nv, by = {}; for (let i = 0; i < nv; i++) (by[rig.names[rig.dom[i]]] ??= []).push(i);
const WRIST = 80 * R, G = { bend: { 2: [0, 0, 0], 3: [0, 0, 0], 4: [0, 0, 0], 5: [0, 0, 0] }, thumb: 6, lift: [0, 0, 0] };
// skin in the hand's own frame, the wrist bent back as it is under load
const pn = rig.palmNormal(s), f3 = rig.H[rig.bi.f31L].clone().sub(rig.H[rig.bi.handL]), fwd = f3.addScaledVector(pn, -f3.dot(pn)).normalize(), across = new V().crossVectors(fwd, pn), N = rig.neutral, axW = across.clone().applyQuaternion(N.handL);
const skin = () => { rig.apply({}, 0.55, { L: floorHand(rig, s, G) }); const b = rig.bones[rig.bi.handL], qi = b.quaternion.clone(); b.quaternion.copy(qi).multiply(new Q().setFromAxisAngle(across, WRIST)); rig.root.updateMatrixWorld(true); const f = fwd.clone().applyQuaternion(b.quaternion), f0 = fwd.clone().applyQuaternion(qi), pp = pn.clone().applyQuaternion(qi); if (f.dot(pp) > f0.dot(pp)) { b.quaternion.copy(qi).multiply(new Q().setFromAxisAngle(across, -WRIST)); } rig.updateTwist(); rig.root.updateMatrixWorld(true); rig.smooth.update();
  const P = rig.skinned(), c = b.getWorldPosition(new V()), inv = b.getWorldQuaternion(new Q()).invert(); return i => new V(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]).sub(c).applyQuaternion(inv); };
let at = skin(), tip = 0, roll = 0, n; const normal = () => { n = pn.clone().applyAxisAngle(across, tip * R).applyAxisAngle(fwd, roll * R); };
const depth = l => l.reduce((m, i) => Math.max(m, at(i).dot(n)), -9), palm = by.handL.map(i => [i, at(i)]), P = at => palm.map(([i, p]) => p);
const zone = (a, b, c, d) => palm.filter(([i, p]) => { const u = p.dot(fwd), v = p.dot(across); return u >= a && u < b && v >= c && v < d; }).map(x => x[0]);
const w = palm.map(([, p]) => p.dot(across)), lo = Math.min(...w), hi = Math.max(...w), mid = (lo + hi) / 2, PL = rig.H[rig.bi.f31L].distanceTo(rig.H[rig.bi.handL]), heel = zone(0, 0.42 * PL, -9, 9), front = [zone(0.64 * PL, 1.1 * PL, -9, mid), zone(0.64 * PL, 1.1 * PL, mid, 9)];
const solve = (f, a, b) => { let fa = f(a); for (let k = 0; k < 30; k++) { const m = (a + b) / 2, v = f(m); if (Math.sign(v) === Math.sign(fa)) a = m; else b = m; } return (a + b) / 2; };
for (let k = 0; k < 6; k++) { tip = solve(t => { tip = t; normal(); return depth(heel) - Math.max(...front.map(depth)); }, -25, 25); normal(); roll = solve(t => { roll = t; normal(); return depth(front[0]) - depth(front[1]); }, -15, 15); normal(); }
roll = 0; normal(); // a little more weight on the thumb side (judgement): lets the elbow stand over or just outside the hand
const floor = depth(by.handL);
// all segments of a finger together: gap to the floor, going through it counting far more
const cost = (names, reg) => { at = skin(); return names.reduce((c, b) => { const g = (floor - depth(by[b])) * 1000; return c + (g < 0.3 ? 30 * (g - 0.3) ** 2 : (g - 0.3) ** 2); }, reg); };
const fit = (a, lim, names) => { let best = 1e9; for (const st of [8, 4, 2, 1, 0.5]) for (let moved = true; moved;) { moved = false; for (let j = 0; j < 3; j++) for (const d of [-st, st]) { const old = a[j]; a[j] = Math.max(lim[j][0], Math.min(lim[j][1], old + d)); const c = cost(names, a.reduce((x, y) => x + y * y * 0.002, 0)); if (c < best - 1e-6) { best = c; moved = true; } else a[j] = old; } } };
for (let f = 2; f <= 5; f++) fit(G.bend[f], [[-30, 40], [0, 30], [-5, 25]], [1, 2, 3].map(j => `f${f}${j}L`));
fit(G.lift, [[-35, 35], [-25, 25], [-20, 20]], [1, 2, 3].map(j => `f1${j}L`));
at = skin(); normal(); console.log('tip', tip.toFixed(1), 'roll', roll.toFixed(1), JSON.stringify(G)); for (const b of Object.keys(by).filter(b => /^(hand|f\d\d)L$/.test(b))) console.log(b, ((floor - depth(by[b])) * 1000).toFixed(1));
fs.writeFileSync('src/exercises/push-up/hand-data.js', `// Made by tools/solve-floor-hand.mjs: finger bends (degrees) and the direction in the left hand that points straight down.\nexport const FLOOR_HAND = ${JSON.stringify({ ...G, down: n.toArray().map(x => +x.toFixed(5)), forward: fwd.toArray().map(x => +x.toFixed(5)) })};\n`);
