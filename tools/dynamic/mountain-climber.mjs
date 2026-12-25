// Mountain climber, one drive with each leg. Usage: node tools/dynamic/mountain-climber.mjs
// Positions: Well+Good, side view, 48.6-50.8 s. Speed and the feet swapping in the air: The PE Guy, side view, 9.0-11.0 s (0.93 s for both legs).
import { settle, patch, part, save, report, mod } from './settle.mjs'; import { rig, FLAT, H, onBall } from './body.mjs'; import { loop, hipsOver } from './curves.mjs';
import { blades } from '../../src/core/shoulder-blades.js';
const T = .93, N = 64, dt = T / N, BLADES = -10, R = Math.PI / 180, L1 = .454, L2 = .474;
rig.smooth.from(15, 40); blades(rig); rig.blades = BLADES;
const WIDE = .1, DOWN = .41, LAND = .97, PITCH = 68, HAND = [.235, .03, 1.34], ARC = .05;   // DOWN: share of the cycle a foot is on the floor
// everything in shares of the cycle since this foot landed (0) or, for the body, since either foot landed (repeats every .5)
const bob = loop([[0, .035], [.1, .012], [.2, 0], [.3, .008], [.4, .04], [.45, .05]], .5, .03);            // hips above the lead's height
const LEAN = loop([[0, 85], [.2, 81], [.4, 86], [.45, 88]], .5, .03);
const ROUND = 12, IN = [40, 88], DRIVE = .28, mj = x => { x = Math.min(1, Math.max(0, x)); return x * x * x * (10 - 15 * x + 6 * x * x); };   // ROUND: the back rounds a little, as The PE Guy's does (amount: judgement), so that the thigh meets the belly without sinking in; IN: knee in, thigh and lower leg from upright; share of the cycle the leg takes to get there
const B0 = onBall('L', WIDE, 0, PITCH, 0), roll = v => PITCH + 8 * mj((v - .24) / .16) + 8 * (1 - mj(v / .14)), toe = (m, a) => { const p = onBall('L', WIDE, 0, a, 0); return [m * WIDE, p[1], p[2] - B0[2]]; };   // the heel rises a little as the foot pushes off
const base = hipsOver([B0[1], 0], -55, 73, 81 - ROUND / 2, WIDE);
function frame(k, [dx, dy, dz, tip]) {
  const u = k / N, l = LEAN(mod(u, .5)) + tip - ROUND / 2, hips = [dx, base[1] + bob(mod(u, .5)) + dy, base[2] + dz], c = Math.cos(l * R), s = Math.sin(l * R), o = H('thighL').clone().sub(H('hips')), J = [hips[1] + o.y * c - o.z * s, hips[2] + o.y * s + o.z * c];
  const foot = (m, v) => {
    if (v >= LAND) v = 0; if (v < DOWN) return { at: toe(m, roll(v)), pitch: roll(v), flat: .92, out: 0, knee: 3, on: 0 };
    // off the floor: to the measured knee-in position under the hip and back, starting and landing softly
    const w = Math.min(mj((v - DOWN) / DRIVE), mj((LAND - v) / DRIVE)), y = J[0] - L1 * Math.cos(IN[0] * R) - L2 * Math.cos(IN[1] * R), z = J[1] + L1 * Math.sin(IN[0] * R) - L2 * Math.sin(IN[1] * R);
    const P = mj((v - DOWN) / DRIVE) < 1 ? roll(DOWN) : roll(0), A = toe(m, P);
    return { at: [m * (WIDE - .01 * w), A[1] + (y - A[1]) * w + ARC * 4 * w * (1 - w), A[2] + (z - A[2]) * w], pitch: P + (60 - P) * w, flat: .92 - .75 * w, out: 0, knee: 3, near: 1 - w };
  };
  const arm = { hand: HAND, elbow: [.35, -.2, -1], out: 4, on: 0 };
  return { hips, lean: l, bend: ROUND, neck: -8, head: -10, grip: FLAT, feet: { L: foot(1, mod(u, 1)), R: foot(-1, mod(u + .5, 1)) }, arms: { L: arm, R: arm } };
}
const UP = v => v >= DOWN && v < LAND, AIR = v => UP(v) && UP(v + .5);
const G = { L: part(/^(foot|toes)L/), R: part(/^(foot|toes)R/), h: [part(/^(hand|f\d\d)L/), part(/^(hand|f\d\d)R/)] };
const r = settle({ n: N, dt, frame, sideways: true, free: k => AIR(mod(k / N, .5)), keep: .025, tip: 1, rounds: +(process.argv[2] ?? 30), contacts: (k, P) => patch(P, [...G.h, ...[['L', 0], ['R', .5]].filter(([, a]) => !UP(mod(k / N + a, 1))).map(([s]) => G[s])], .85, .8) });
report(r, dt, 2, o => ({ y: +o.hips.y.toFixed(3), z: +o.hips.z.toFixed(3), over: Object.entries(o.over).filter(e => e[1] > 0).map(e => e[0] + (e[1] * 1000).toFixed(0)).join() }));
await save('mountain-climber', 'mountain-climber.mjs: one drive with each leg, evenly spaced in time, from the landing of the left foot.', { seconds: T, down: DOWN, blades: BLADES }, r.out.map(o => ({ pose: o.pose, root: o.root })));
