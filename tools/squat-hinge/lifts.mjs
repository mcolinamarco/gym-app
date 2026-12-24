// Keyframes of the front squat, goblet squat and stiff-legged deadlift, measured from the coach videos in
// batch-26-50/squat-hinge/SOURCES.md (MediaPipe on ~30 frames a rep). p = 0 is the first pose, p = 1 the far end of the movement.
import * as THREE from 'three';
import { curve, rig, X } from '../standing/solve.mjs';
const V = THREE.Vector3, D = Math.PI / 180;
// the curve averaged over a sliding window, to take the corners off at the keyframes; the two ends keep their values
export const smooth = (keys, w = 0.16) => { const c = curve(keys), g = p => p < 0 ? 2 * c(0) - c(-p) : p > 1 ? 2 * c(1) - c(2 - p) : c(p); return p => { let a = 0, n = 0; for (let i = -12; i <= 12; i++) { const u = i / 13, k = (1 - u * u) ** 2; a += k * g(p + u * w); n += k; } return a / n; }; };
const track = keys => { const f = Object.fromEntries(Object.entries(keys).map(([n, k]) => [n, smooth(k)])); return p => Object.fromEntries(Object.entries(f).map(([n, g]) => [n, g(p)])); };
const sides = f => ({ L: f(1), R: f(-1) });
const onBar = (bar, gripX) => sides(k => ({ c: new V(k * gripX, bar.y, bar.z), ax: X.clone().multiplyScalar(k) }));
const shoulder = (chest, dir) => rig.shoulderAt('L', new V(...dir).normalize()).applyMatrix4(chest.m);

export const RACK = [0, 1.542, 0.1078];   // bar on the front of the shoulders, against the base of the neck (modelled coordinates)
export const BLADES = -18;   // shoulder blades spread, which brings the shoulders forward under the bar (judgement)
export const KB = { hs: 0.066, R: 0.1, tilt: 42 };
export const LIFTS = {
  // Lead: RP "Front Squat" 2.6-5.5 s (front three-quarter: depth, stance, upright trunk, grip, elbows). Side view, angles only: Jayd Harrison 75-80 s.
  'front-squat': { stance: 0.36, toeOut: 25, load: 0.5, grip: 'bar28', gripX: 0.31, blades: BLADES,
    pose: track({ lean: [[0, 1], [.22, 6], [.48, 12.5], [.66, 16.5], [.8, 19], [1, 20.5]], knee: [[0, 5], [1, 124]], neck: [[0, 0], [1, -8]], head: [[0, 0], [1, -8]] }),
    over: p => -0.015 * Math.min(1, 2 * p),
    weight(p, { chest, cfg }) { const bar = new V(...RACK).applyMatrix4(chest.m).setX(0); return { bar, T: onBar(bar, cfg.gripX) }; },
    arms: () => ({ wrist: -80, flexW: 20, flex: [-87, 20], sideK: 25, side: [-14, 28], bend: [10, 149], axisTol: 1, twist: 12, foreLim: [-83, 83], foreW: 200, turnW: 300, elbow: [.2, -.64, .74], elbowFrame: 'chest', elbowW: .05, starts: [[-.9, 0, 0, 2.4, 0, -1.2, 0], [-.9, .3, .8, 2.4, -.6, -1.2, 0], [-.9, .3, -.8, 2.4, .6, -1.2, 0], [-1.1, .2, -1.6, 2.4, 1, -1.2, 0], [-1.1, .2, 1.6, 2.4, -1, -1.2, 0]] }) },
  // Lead: OPEX "Goblet Squat" 0.2-3.2 s (kettlebell, grip, arms, stance). Side view, body angle only: Horton Barbell 9.0-12.3 s.
  'goblet-squat': { stance: 0.42, toeOut: 20, load: 0.28, grip: 'db32', table: { tilt: KB.tilt * D },
    pose: track({ lean: [[0, 1], [.15, 9], [.35, 19], [.55, 25], [.75, 28], [1, 28]], knee: [[0, 6], [1, 119]], neck: [[0, 0], [1, -10]], head: [[0, 0], [1, -8]] }),
    over: p => -0.01 * Math.min(1, 2 * p),
    weight(p, { chest, cfg }) { const S = shoulder(chest, [.2, -.85, .5]), tilt = KB.tilt * D, c = new V(0, S.y, S.z + .248), down = new V(0, -Math.cos(tilt), Math.sin(tilt)); return { bar: c.clone().addScaledVector(down, .14), hands: c, T: sides(k => ({ c: new V(k * KB.hs, c.y, c.z), ax: down.clone() })) }; },
    arms: () => ({ wrist: -10, flexW: 15, sideAt: 5, sideK: 12, side: [-14, 28], bend: [10, 146], axisTol: 1, elbow: [.22, -.86, .45], elbowW: .15 }) },
  // p = 0 is the bar on the floor. Lead: RP "Stiff Legged Deadlift" 5.5-11 s (front three-quarter). Side view: Barbell Logic "Romanian vs Straight Leg" 88.9-96.5 s.
  'stiff-legged-deadlift': { stance: 0.27, toeOut: 10, load: 0.7, grip: 'bar28', gripX: 0.27,
    pose: track({ lean: [[0, 89.9], [.2, 73], [.45, 45], [.7, 23], [.88, 7], [1, -2]], knee: [[0, 47], [.2, 38], [.45, 26], [.7, 15], [1, 5]], neck: [[0, -14], [1, 0]], head: [[0, -10], [1, 0]] }),
    over: () => -0.01, barZ: smooth([[0, .012], [.1, .012], [.35, .0172], [.5, .018], [.65, .0215], [.8, .0365], [1, .061]]),
    weight(p, { chest, cfg }) { const S = shoulder(chest, [.1, -1, 0]), z = cfg.mid + cfg.barZ(p), r = cfg.reach ?? .668, bar = new V(0, S.y - Math.sqrt(r * r - (S.x - cfg.gripX) ** 2 - (S.z - z) ** 2), z); return { bar, T: onBar(bar, cfg.gripX) }; },
    arms: () => ({ wrist: 0, bend: [2, 9], flexW: 5, fore: 30, foreW: 12 }) },
};
