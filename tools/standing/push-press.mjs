// Solves the push press and writes its table. Usage: node tools/standing/push-press.mjs
// The way up (dip, leg drive, press) differs from the way down, so the rep runs on its own clock: keys are [seconds, value].
// Lead: E3 Rehab "Barbell Push Press" 0.4-3.4 s (three-quarter, MediaPipe 3D); true side view, angles only: Fitness Pain Free 4.4-7.3 s.
// Same method as the other standing lifts (tools/squat-hinge/stand.mjs): trunk and knees are given, the hips go where body and bar balance.
import fs from 'fs';
import * as THREE from 'three';
import { rig, X, curve, round } from './solve.mjs';
import { stand, report } from '../squat-hinge/stand.mjs';
import { RACK } from '../squat-hinge/lifts.mjs';
import { shoulderLift } from '../../src/core/shoulder-lift.js';
import { GRIPS } from '../../src/core/grip-data.js';
import '../../src/core/press-grip.js';
const V = THREE.Vector3, D = Math.PI / 180, T = 3.6, N = 216, GRIP = 'bar28press', GX = .31;
const loop = (keys, w) => { const f = curve(keys), g = t => f(((t % T) + T) % T); return t => { let a = 0, n = 0; for (let i = -10; i <= 10; i++) { const x = i / 11, k = (1 - x * x) ** 2; a += k * g(t + x * w); n += k; } return a / n; }; };
export const F = {
  lean: loop([[0, -1], [.45, -1], [.95, 6], [1.05, 6], [1.3, -8], [1.45, -9], [1.75, -1], [2.35, -1], [2.65, -8], [2.95, -8], [3.15, -2], [3.4, -1], [3.6, -1]], .1),
  knee: loop([[0, 5], [.45, 5], [.92, 56], [1.03, 56], [1.33, 6], [1.5, 4], [2.9, 4], [3.1, 20], [3.2, 20], [3.45, 5], [3.6, 5]], .07),
  neck: loop([[0, 0], [.9, -3], [1.1, -6], [1.3, -16], [1.45, -14], [1.75, 4], [2.35, 4], [2.6, -8], [2.8, -16], [3.0, -14], [3.25, 0], [3.6, 0]], .08),
  up: loop([[0, 0], [1.14, 0], [1.3, .16], [1.45, .55], [1.62, .92], [1.78, 1], [2.33, 1], [2.55, .82], [2.8, .4], [2.98, .1], [3.12, 0], [3.6, 0]], .06),   // the bar, from the shoulders (0) to straight arms (1)
};
const at = n => rig.H[rig.bi[n + 'L']], UPPER = at('upperarm').distanceTo(at('forearm')), c = new V(...GRIPS[GRIP].bar.c), u = at('f31').clone().sub(at('hand')).normalize(), REACH = at('forearm').distanceTo(at('hand')) + c.dot(u), mix = (a, b, s) => a + (b - a) * s;
const UA = curve([[0, 42], [.15, 58], [.55, 108], [.85, 150], [1, 172]]), OUT = .24;
const LOCK = Math.sqrt(UPPER ** 2 + REACH ** 2 + 2 * UPPER * REACH * Math.cos(14 * D));
const cfg = { stance: .34, toeOut: 15, load: .4, grip: GRIP, gripX: GX, frames: N + 1, over: () => -.005,
  pose: p => { const t = p * T, s = F.up(t); return { lean: F.lean(t), bend: Math.min(0, F.lean(t)) * .6, knee: F.knee(t), neck: F.neck(t), head: F.neck(t) * .5, blades: mix(-18, 0, s), shoulders: 8 * s ** 3 }; },
  weight(p, { chest, cfg }) { const s = F.up(p * T), rack = new V(...RACK).add(new V(0, .002, .003)).applyMatrix4(chest.m), S = rig.shoulderAt('L', new V(OUT, 1, .1).normalize()).applyMatrix4(chest.m), z1 = cfg.mid - .015, top = S.y + Math.sqrt(LOCK ** 2 - (S.x - GX) ** 2 - (S.z - z1) ** 2);
    const bar = new V(0, mix(rack.y, top, s), mix(rack.z, z1, s) + .10 * Math.sin(Math.PI * Math.min(1, s ** .62)) ** 1.2 * (1 - s * .3)); return { bar, T: Object.fromEntries(['L', 'R'].map((n, i) => { const k = i ? -1 : 1; return [n, { c: new V(k * GX, bar.y, bar.z), ax: X.clone().multiplyScalar(k) }]; })) }; },
  arms: p => { const s = F.up(p * T), a = UA(s) * D; return { wrist: mix(-78, -8, Math.min(1, s * 2.2)), flexW: 14, flex: [-87, 20], sideK: 25, side: [-14, 28], bend: [10, 147.5], axisTol: 1, twist: 12, foreLim: [-83, 83], foreW: 200, turnW: 300, calm: 12, elbow: [OUT, -Math.cos(a) * .97, Math.sin(a) * .97], elbowW: .08, starts: [[-.9, 0, 0, 2.4, 0, -1.2, 0], [-.9, .3, .8, 2.4, -.6, -1.2, 0], [-.9, .3, -.8, 2.4, .6, -1.2, 0], [-1.1, .2, -1.6, 2.4, 1, -1.2, 0], [-1.1, .2, 1.6, 2.4, -1, -1.2, 0]] }; } };
shoulderLift(rig);
const { frames, log } = stand(cfg);
console.table(log.filter((_, k) => k % 8 === 0).map(r => ({ t: +(r.p * T).toFixed(2), ...Object.fromEntries(Object.entries(r).slice(1).map(([k, v]) => [k, +(+v).toFixed(/Y$|Z$/.test(k) ? 3 : 0)])) })));
const jump = Object.entries(frames[N].pose).flatMap(([n, a]) => ['x', 'z', 'tw'].map(e => [n + e, Math.abs((a[e] ?? 0) - (frames[0].pose[n][e] ?? 0)) / D])).sort((a, b) => b[1] - a[1])[0];
console.log('worst grip miss', Math.max(...log.map(l => l.miss)).toFixed(2), 'mm | loop closes within', jump[1].toFixed(2), 'deg', jump[0]);
frames.pop();
fs.writeFileSync('src/exercises/push-press/table.js', `// Made by tools/standing/push-press.mjs: one rep, evenly spaced in time.\nexport const TABLE = ${JSON.stringify(round({ seconds: T, gripX: GX, load: cfg.load, mid: cfg.mid, frames: frames.map(({ pose, root, bar }) => ({ pose, root, bar })) }))};\n`);
