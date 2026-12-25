// Two-hand kettlebell swing to chest height. Usage: node tools/dynamic/swing.mjs
// Lead: StrongFirst (Brett Jones), side view, two cycles of every frame 25.2-27.3 s, 1.76 s a swing. Stance and grip: PureGym, front view.
import fs from 'fs'; import * as THREE from 'three';
import { settle, patch, part } from './settle.mjs'; import { useGrip, FOOT, angles, rig } from './body.mjs'; import { loop, hipsOver, roundAll, unwind } from './curves.mjs';
import { blades } from '../../src/core/shoulder-blades.js'; import { handGrip } from '../../src/core/hand-grip.js'; import { SWING_BELL as BELL } from '../../src/exercises/kettlebell-swing/bell.js';
const V = THREE.Vector3, D = 180 / Math.PI, T = 1.76, N = 64, dt = T / N, STANCE = .57, OUT = 24, KNEE = 2, LOAD = 0.28;
// so that nothing passes through anything: shoulder blades spread 22 deg, a wide stance, and the arms swing back 23% less far than filmed
const BLADES = -22, BACK = .77, MORE = -4, HAND = BELL.hand;
// seconds from the deepest point of the backswing; degrees. Both cycles averaged.
const lean = loop([[0, 80], [.07, 76], [.14, 65], [.21, 52], [.28, 38], [.35, 23], [.42, 10], [.49, 2], [.56, -3], [.7, -4], [.9, -2], [1.1, -1], [1.22, 1], [1.29, 5], [1.36, 12], [1.42, 21], [1.49, 34], [1.56, 50], [1.62, 65], [1.69, 76]], T);
const thigh = loop([[0, 45], [.07, 44], [.14, 41], [.21, 40], [.28, 34], [.35, 25], [.42, 16], [.49, 10], [.56, 7], [.8, 6], [1.1, 6], [1.22, 7], [1.29, 11], [1.36, 19], [1.42, 25], [1.49, 32], [1.56, 37], [1.62, 41], [1.69, 44]], T);
const shin = loop([[0, 10], [.14, 12], [.28, 9], [.35, 5], [.42, 2], [.56, 2], [1.1, 2], [1.36, 1], [1.49, 1], [1.56, 3], [1.62, 7]], T);
const arm = loop([[0, -57], [.07, -52], [.14, -41], [.21, -27], [.28, -10], [.35, 10], [.42, 28], [.49, 40], [.56, 52], [.62, 65], [.69, 76], [.76, 85], [.82, 90], [.9, 92], [1.0, 90], [1.09, 82], [1.16, 74], [1.22, 63], [1.29, 48], [1.36, 31], [1.42, 13], [1.49, -5], [1.56, -23], [1.62, -40], [1.69, -53]], T);   // shoulder to hand, forward of hanging
const bend = loop([[0, 6], [.28, 6], [.42, 12], [.62, 20], [.9, 22], [1.16, 20], [1.36, 14], [1.49, 7]], T, .1);
const lag = loop([[0, 6], [.2, 0], [.42, -12], [.62, -6], [.9, 0], [1.16, 4], [1.42, 8], [1.56, 14]], T, .1);   // bell ahead of (+) or behind the line of the arms
rig.smooth.from(45, 80); blades(rig); rig.blades = BLADES; useGrip('db32'); const GRIP = handGrip('db32'), AX = new V(1, 0, 0);
const S0 = a => rig.shoulderAt('L', new V(0, -Math.cos(a), Math.sin(a))).sub(rig.H[rig.bi.hips]);   // shoulder joint with the arm raised by a from the trunk
const reach = b => { const u = .298, f = .284 + .075; return Math.sqrt(u * u + f * f + 2 * u * f * Math.cos(b / D)); };
function frame(k, [, dy, dz, tip]) {
  const t = k * dt, l = lean(t) + tip, hips = hipsOver([FOOT, 0], thigh(t), shin(t), lean(t), STANCE / 2); hips[1] += dy; hips[2] += dz;
  const a = Math.max(arm(t), 0) / D + Math.min(arm(t), 0) * BACK / D, sh = S0(a + l / D).applyAxisAngle(AX, l / D).add(new V(...hips)), out = sh.x - HAND, L = Math.sqrt(reach(bend(t) + MORE) ** 2 - out * out), bar = new V(0, sh.y - L * Math.cos(a), sh.z + L * Math.sin(a));
  // elbows point out to the sides: that keeps the upper arms off the chest and lets the hands pass between the thighs
  const S = new V(sh.x, sh.y, sh.z), d = new V(HAND, bar.y, bar.z).sub(S), len = d.length(), u = .298, f = .359, c = (u * u - f * f + len * len) / (2 * len), h = Math.sqrt(Math.max(0, u * u - c * c)); d.normalize(); const pole = new V(1, -.6 * Math.max(0, Math.sin(a)), 0); pole.addScaledVector(d, -pole.dot(d)).normalize(); const e = d.multiplyScalar(c).addScaledVector(pole, h).normalize();
  const how = { wrist: 0, flexW: 14, sideAt: 4, fore: 40, bend: [4, 60], axisTol: 1.5, side: [-15, 28], elbow: e.toArray(), elbowW: .03 }, each = f => ({ L: f(1), R: f(-1) });
  return { hips, lean: l, neck: -l * .28, head: -l * .22, grip: GRIP, barAt: bar, bellAt: a + lag(t) / D, feet: each(m => ({ at: [m * STANCE / 2, FOOT, 0], out: OUT, knee: OUT + KNEE, on: 0 })), arms: each(m => ({ bar: new V(m * HAND, bar.y, bar.z), ax: new V(m, 0, 0), how })) };
}
const bell = f => ({ p: new V(0, f.barAt.y - Math.cos(f.bellAt) * BELL.drop, f.barAt.z + Math.sin(f.bellAt) * BELL.drop), f: [0, -LOAD, 0] });
const FEET = [part(/^(foot|toes)L/), part(/^(foot|toes)R/)], contacts = (k, P) => patch(P, FEET);
const r = settle({ n: N, dt, frame, contacts, loads: (k, o) => [bell(o.f)], rounds: +(process.argv[2] ?? 10), keep: .04 });
console.table(r.out.map((o, k) => ({ t: +(k * dt).toFixed(2), lean: Math.round(o.f.lean), knee: Math.round(o.legL.bend), thigh: Math.round(o.legL.thigh), shin: Math.round(o.legL.shin), miss: +(o.miss * 100).toFixed(1), push: +o.force.y.toFixed(2), grip: +((o.armL.miss ?? 0) * 1000).toFixed(1), barY: +o.f.barAt.y.toFixed(2) })).filter((_, k) => k % 4 === 0));
const frames = unwind(r.out.map(o => ({ pose: o.pose, root: o.root, bar: o.f.barAt.toArray(), turn: [o.f.bellAt] })));
fs.writeFileSync('src/exercises/kettlebell-swing/table.js', `// Made by tools/dynamic/swing.mjs: one swing, evenly spaced in time, from the deepest point of the backswing.\nexport const TABLE = ${JSON.stringify(roundAll({ seconds: T, load: LOAD, blades: BLADES, frames }))};\n`);
