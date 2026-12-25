// Keyframes of each standing lift. p = 0 is the first pose of the rep, p = 1 the far end of the movement.
import * as THREE from 'three';
import { curve as curve0, rig } from './solve.mjs';
import { GRIPS } from '../../src/core/grip-data.js';
import { shoulderLift } from '../../src/core/shoulder-lift.js';
import { SLOPE, GRIP_X } from '../../src/exercises/preacher-curl/bench.js';
const V = THREE.Vector3;
// upper arm, and elbow to the middle of a bar held in a given grip with the wrist straight, both read from the body
const at = n => rig.H[rig.bi[n + 'L']], UPPER = at('upperarm').distanceTo(at('forearm'));
const toBar = grip => { const c = new V(...GRIPS[grip].bar.c), u = at('f31').clone().sub(at('hand')).normalize(), x = c.dot(u); return Math.hypot(at('forearm').distanceTo(at('hand')) + x, Math.sqrt(c.lengthSq() - x * x)); };
const track = (keys, curve = curve0) => { const f = Object.fromEntries(Object.entries(keys).map(([n, k]) => [n, curve(k)])); return p => Object.fromEntries(Object.entries(f).map(([n, g]) => [n, g(p)])); };
// the same curve averaged over a sliding window, to take the corners off at the keyframes; the two ends keep their values
const smooth = (keys, w = 0.16) => { const c = curve0(keys), g = p => p < 0 ? 2 * c(0) - c(-p) : p > 1 ? 2 * c(1) - c(2 - p) : c(p); return p => { let a = 0, n = 0; for (let i = -12; i <= 12; i++) { const u = i / 13, k = (1 - u * u) ** 2; a += k * g(p + u * w); n += k; } return a / n; }; };
// a bar resting in a fixed place on the chest (modelled coordinates)
const onChest = at => (p, { chest }) => new V(...at).applyMatrix4(chest.m).setX(0);
const shoulder = (chest, dir = new V(0.1, -1, 0)) => rig.shoulderAt('L', dir.clone().normalize()).applyMatrix4(chest.m);
// a bar hanging from arms of a given shoulder-to-bar length, at depth barZ (from mid-foot)
const hang = (reach, gripX) => (p, { chest, cfg }) => { const S = shoulder(chest), zb = cfg.mid + cfg.barZ(p), r = typeof reach === 'function' ? reach(p) : reach; return new V(0, S.y - Math.sqrt(Math.max(0, r * r - (S.x - gripX) ** 2 - (S.z - zb) ** 2)), zb); };
const BACK = [0, 1.541, -0.0672];
// overhead press: upper arm angle forward of straight down (measured), and the bar from the shoulders to straight arms
const UA = smooth([[0, 38], [.1, 55], [.32, 98], [.7, 150], [1, 180]]), OPEN = smooth([[0, 147], [.1, 136.5], [.32, 103], [.7, 54], [1, 17]]);
// at the shoulders the wrist bends back and lets the bar sink toward them; it straightens as the bar leaves (amount is judgement)
const PRESS_WRIST = smooth([[0, -30], [.1, -22], [.32, -10], [1, -8]]);
const PRESS = [[-.4, .3, 0, 2.2, 0, -.2, 0], [-.4, .3, .8, 2.2, 0, -.2, 0], [-.4, .3, -.8, 2.2, 0, -.2, 0], [-.6, .2, -2, 2.2, -.6, -.1, 0], [-.6, .2, 2, 2.2, .6, -.1, 0]];
// the elbow opening sets how far the bar is from the shoulder joint, and so its height
const PALM = smooth([[0, toBar('bar28press') + .003], [.25, toBar('bar28press') + .008], [1, toBar('bar28press') + .008]]); // elbow to the middle of a bar in the palm; less at the shoulders, where the wrist gives a little
const PRESSED = (p, { chest, cfg }) => { const f = UA(p) * Math.PI / 180, S = rig.shoulderAt('L', new V(.28, -Math.cos(f), Math.sin(f)).applyQuaternion(chest.q.clone().invert()).normalize()).applyMatrix4(chest.m), z = cfg.mid + cfg.barZ(p), L = PALM(p), D2 = UPPER ** 2 + L ** 2 + 2 * UPPER * L * Math.cos(OPEN(p) * Math.PI / 180); return new V(0, S.y + Math.sqrt(Math.max(0, D2 - (S.x - cfg.gripX) ** 2 - (S.z - z) ** 2)), z); };
const D2R = Math.PI / 180;
// REACH: elbow to the middle of a bar held in the fingers. Where the hands put the bar when the upper arm and forearm point at the given angles (seen from the side, forward of straight down)
const byArms = (ua, fa, out, REACH = toBar('bar28') - .006) => (p, { chest, cfg }) => { const u = ua(p) * D2R, f = fa(p) * D2R, d = new V(out(p), -Math.cos(u), Math.sin(u)).normalize(), S = shoulder(chest, d.clone().applyQuaternion(chest.q.clone().invert())), E = S.addScaledVector(d, UPPER), r = Math.sqrt(REACH ** 2 - (cfg.gripX - E.x) ** 2); return new V(0, E.y - r * Math.cos(f), E.z + r * Math.sin(f)); };
const elbowAt = (ua, out, w = .02) => p => ({ elbow: [out(p), -Math.cos(ua(p) * D2R), Math.sin(ua(p) * D2R)], elbowW: w });
const CURL_WRIST = smooth([[0, -8], [.5, -15], [1, -15]]);
const CURL = smooth([[0, 3.6], [.35, 7], [.62, 14], [.85, 37], [1, 50]]), CURL_BEND = smooth([[0, 15], [.3, 68], [.6, 118], [.85, 131], [1, 127]]), CURL_OUT = () => .23;
const ROW = smooth([[0, -8], [.3, -20], [.6, -47], [1, -73]]), ROW_FORE = smooth([[0, 2], [.3, 9], [.6, 20], [1, 26.3]]), ROW_OUT = smooth([[0, .16], [.35, .27], [1, .35]]);
// EZ-bar curl: the forearm angle f (forward of straight down) also turns the bar, so its angled grips stay square to the forearms
const EZ = smooth([[0, 9], [.5, 12], [1, 20]]), EZ_BEND = smooth([[0, 30], [1, 128]]), EZ_F = p => EZ(p) + EZ_BEND(p), EZ_OUT = smooth([[0, .28], [.4, .23], [.7, .17], [1, .15]]);
// shrug: shoulder to bar with the elbow bent by so many degrees
const SHRUG_BEND = smooth([[0, 8], [1, 18]]), bent = f => p => { const L = toBar('bar28') - .004; return Math.sqrt(UPPER ** 2 + L ** 2 + 2 * UPPER * L * Math.cos(f(p) * D2R)); };
// upright row: the upper arm rises out to the side (degrees from hanging) and a little forward of it; the bar hangs below the hands, close to the body
const UP = smooth([[0, 14], [.5, 51], [1, 90]]), UP_FWD = smooth([[0, 35], [.5, 26], [1, 22]]);
const UP_SIDE = smooth([[0, 2], [.25, 14], [.5, 25], [.75, 28], [1, 28.5]]);
const UP_FORE = smooth([[0, 14], [.5, -18], [1, -50]]);
const upDir = p => { const u = UP(p) * D2R, f = UP_FWD(p) * D2R; return new V(Math.sin(u) * Math.cos(f), -Math.cos(u), Math.sin(u) * Math.sin(f)); };
const PULLED = (p, { chest, cfg }) => { const d = upDir(p), E = shoulder(chest, d.clone().applyQuaternion(chest.q.clone().invert())).addScaledVector(d, UPPER), z = cfg.mid + cfg.barZ(p), L = toBar('bar28') - .006; return new V(0, E.y - Math.sqrt(Math.max(0, L * L - (E.x - cfg.gripX) ** 2 - (E.z - z) ** 2)), z); };
// Pendlay row: from the floor each rep, so the first pose has the arms straight and the bar at plate height
const PEND = smooth([[0, -12], [.3, -23], [.6, -54], [1, -95]]), PEND_FORE = smooth([[0, -9], [.3, 2], [.6, 11], [1, 10]]), PEND_OUT = smooth([[0, .16], [.35, .27], [1, .38]]);
// reverse curl: the elbows stay by the ribs (Horton Barbell); palms down
const REV = smooth([[0, 4], [1, 8]]), REV_BEND = smooth([[0, 14.5], [1, 122]]), REV_OUT = () => .24;
export const LIFTS = {
  // Batch 76-100 (sources: batch-76-100/barbell/SOURCES.md).
  // p = 0 is the bar on the floor. Lead: E3 Rehab "Pendlay Row" 5.0-6.05 s (front three-quarter, MediaPipe 3D); side view, angles only: Lindsey Stroker 10.6-12.1 s.
  'pendlay-row': { stance: 0.32, toeOut: 15, load: 0.45, gripX: 0.33,
    pose: track({ lean: [[0, 87.4], [.3, 78], [.6, 66], [1, 57]], knee: [[0, 53], [.3, 42], [.6, 29], [1, 23]], neck: [[0, -14], [1, -14]], head: [[0, -8], [1, -8]] }, smooth),
    bar: byArms(PEND, PEND_FORE, PEND_OUT), arms: p => ({ bend: [3, 140], flexW: 8, ...elbowAt(PEND, PEND_OUT)(p) }) },
  // Lead: Champion PT "Barbell Good Morning" 43.9-46.9 s (true side view); stance and hands: Barbell Logic "Good Morning: Gym Shorts" 13-25 s.
  'good-morning': { stance: 0.34, toeOut: 15, load: 0.35, gripX: 0.37,
    pose: track({ lean: [[0, 3], [.2, 18], [.47, 36], [.62, 46], [.83, 60], [1, 71]], knee: [[0, 6], [.2, 19], [.47, 34], [.62, 40], [1, 50]], neck: [[0, 0], [1, -12]], head: [[0, 0], [1, -8]] }, smooth),
    over: () => -0.01, bar: onChest(BACK), arms: { wrist: 0, flexW: 12, bend: [10, 150], side: [-19, 30], sideW: .3, axisTol: 1, elbow: [.27, -.95, -.1], elbowFrame: 'chest', elbowW: .15, starts: [[-.1, 0, -2.2, 2.4, -.6, .3, -.3]] } },
  // p = 0 is the bar on the pins, 3-4 in below the kneecap. Lead: Barbell Logic "Gym Shorts: The Rack Pull", side view 31-36 s, front view 18.9-22.8 s; T Nation 1.4-5.1 s, angles only.
  'rack-pull': { stance: 0.27, toeOut: 10, load: 0.8, gripX: 0.285,
    pose: track({ lean: [[0, 61], [.3, 46.5], [.6, 26], [.85, 6], [1, -3]], knee: [[0, 47], [.3, 33.5], [.6, 19], [1, 3]], neck: [[0, -12], [1, 0]], head: [[0, -8], [1, 0]] }, smooth),
    over: p => -0.012 * p, barZ: smooth([[0, .0385], [.1, .0425], [.2, .039], [.3, .029], [.4, .0215], [.5, .0205], [.6, .024], [.7, .031], [.85, .043], [1, .055]], .08), bar: hang(0.66, 0.285), arms: { wrist: 0, bend: [2, 9], flexW: 5, fore: 30, foreW: 12 } },
  // Technique, grip width and tempo: Horton Barbell "Reverse Curls" 1.0-3.0 s; side view, angles only: LLL Exercise Library 9.4-13.3 s.
  'reverse-curl': { stance: 0.30, toeOut: 15, load: 0.2, gripX: 0.24, prepareRig: rig => rig.smooth.from(45, 80),
    pose: track({ lean: [[0, -2], [1, -2]], knee: [[0, 5], [1, 5]] }), over: () => -0.01,
    bar: byArms(REV, p => REV(p) + REV_BEND(p), REV_OUT), arms: p => ({ wrist: 0, flexW: 8, bend: [3, 146], ...elbowAt(REV, REV_OUT, .015)(p) }) },
  // Arm path: Scott Herman "Close-Grip EZ-Bar Curl" side view 0:34-0:42, marked by hand; grip and tempo: his "Inside-Grip Bicep Curl
  // With E-Z Bar" 1:00-1:08; feet: Horton Barbell. The upper arm moves less than in the video (10 to about 33 there): see exercise.js.
  'ez-bar-curl': { stance: 0.30, toeOut: 14, load: 0.25, gripX: GRIP_X, prepareRig: rig => rig.smooth.from(45, 80),
    pose: track({ lean: [[0, -2], [1, -2]], knee: [[0, 5], [1, 5]] }), over: () => -0.01, turn: p => Math.PI / 2 - EZ_F(p) * D2R,
    axis: (p, k) => { const f = EZ_F(p) * D2R; return new V(-k * Math.cos(SLOPE), 0, 0).addScaledVector(new V(0, Math.sin(f), Math.cos(f)), -Math.sin(SLOPE)); },
    bar: byArms(EZ, EZ_F, EZ_OUT), arms: p => ({ bend: [3, 146], flex: [-25, 35], wrist: 0, flexW: 6, side: [-10, 26], fore: -65, foreW: 30, foreLim: [-81.5, 75], foreLimW: .25, axisTol: .2, twist: 6, ...elbowAt(EZ, EZ_OUT, .004)(p) }) },
  // Front view, grip, speed and height: Renaissance Periodization "Barbell Shrug" 0:00-0:04; side view: PTLDN "How to do a Barbell Shrug" 0:05-0:14.
  'barbell-shrug': { stance: 0.27, toeOut: 10, load: 0.6, gripX: 0.25, prepareRig: shoulderLift,
    pose: track({ lean: [[0, 4], [1, 4]], knee: [[0, 8], [1, 8]], neck: [[0, -3], [1, -3]], head: [[0, -1], [1, -1]], shoulders: [[0, 0], [1, 21]] }), over: () => 0,
    barZ: smooth([[0, .0645], [1, .061]]), bar: hang(bent(SHRUG_BEND), 0.25), arms: { wrist: 0, bend: [2, 40], flexW: 6, fore: 45, foreW: 15 } },
  // Movement and tempo: Scott Herman "Barbell Upright Row" 0:54-1:00, stopped with the upper arms level; that height: The Barbell Physio (front view).
  'upright-row': { stance: 0.30, toeOut: 10, load: 0.25, gripX: 0.3, prepareRig: shoulderLift,
    pose: track({ lean: [[0, 2], [1, -3]], knee: [[0, 6], [1, 6]], shoulders: [[0, 0], [.4, 2], [1, 9]] }, smooth), over: () => 0,
    barZ: smooth([[0, .088], [.4, .095], [.7, .118], [1, .15]]), bar: PULLED, arms: p => ({ wrist: 0, flexW: 14, flex: [-35, 45], side: [-18, 30], sideW: .2, sideAt: UP_SIDE(p), sideK: 2, axisTol: .3, bend: [3, 146], fore: UP_FORE(p), foreW: 8, elbow: upDir(p).toArray(), elbowW: .015 }) },
  // Side view: Alan Thrall "How To Squat - Any Style" 6:37-6:43, high-bar half (MediaPipe, two reps); front view 11:28-11:43.
  // knee = bend; lean = trunk from vertical, less the 3 deg by which the shoulder sits ahead of the hip when upright
  squat: { stance: 0.34, toeOut: 27, load: 0.6, gripX: 0.37,
    pose: track({ lean: [[0, 0], [.17, 2.5], [.37, 8], [.55, 17], [.71, 24.5], [.8, 28], [.9, 31], [1, 32.5]], knee: [[0, 5], [1, 131]], neck: [[0, 0], [1, -10]], head: [[0, 0], [1, -9]] }),
    over: p => -0.02 * Math.min(1, 2 * p), bar: onChest(BACK), arms: { wrist: 0, flexW: 12, bend: [10, 150], side: [-19, 30], sideW: .3, axisTol: 1, elbow: [.27, -.95, -.1], elbowFrame: 'chest', elbowW: .15, starts: [[-.1, 0, -2.2, 2.4, -.6, .3, -.3]] } },
  // p = 0 is the bar on the floor. Side view: Barbell Logic "How to Deadlift (Best Setup)" 2:43-2:49, one rep (MediaPipe on
  // masked frames); start position also Alan Thrall "5 Step Deadlift" 6:57-7:03; stance and grip from its front view 6:01-6:17.
  deadlift: { stance: 0.28, toeOut: 12, load: 0.8, gripX: 0.285,
    pose: track({ lean: [[0, 74], [.3, 66], [.55, 53.5], [.8, 32], [.9, 17.5], [1, -3]], knee: [[0, 78.1], [.3, 60], [.6, 43], [.8, 32], [.9, 21], [1, 3]], neck: [[0, -14], [1, 0]], head: [[0, -8], [1, 0]] }, smooth),
    over: p => -0.012 * p, barZ: smooth([[0, .015], [.1, .024], [.3, .032], [.57, .0465], [.65, .046], [.78, .037], [.87, .037], [1, .055]]), bar: hang(0.66, 0.285), arms: { wrist: 0, bend: [2, 9], flexW: 5, fore: 30, foreW: 12 } },
  // p = 0 is the bar in front of the shoulders, elbows folded as far as the model's arms allow. Side view: Alan Thrall "How To Overhead Press" 5:15-5:19, one rep (MediaPipe); front 0:05-0:09.
  'overhead-press': { stance: 0.30, toeOut: 12, load: 0.35, gripX: 0.25, grip: 'bar28press',
    pose: track({ lean: [[0, -19], [.1, -15.5], [.32, -10], [.7, -4], [1, 1.5]], bend: [[0, -11], [.32, -6], [1, 0]], knee: [[0, 6], [1, 3]], neck: [[0, -2], [.3, -2], [.75, 5], [1, 5]], head: [[0, 0], [1, 0]] }, smooth),
    barZ: smooth([[0, .028], [.3, .028], [.7, .0], [1, -.02]]), bar: PRESSED, over: p => -0.02,
    arms: p => { const f = UA(p) * Math.PI / 180, o = .28; return { wrist: PRESS_WRIST(p), flex: [-50, 20], flexW: 6, side: [-15, 25], bend: [3, 150], axisTol: 1, elbow: [o, -Math.cos(f) * .96, Math.sin(f) * .96], elbowW: .15, starts: PRESS }; } },
  // Side view: Barbell Logic "Bent-Over Row: Gym Shorts" 0:21-0:26, two reps (MediaPipe; the arm at the top read by hand); front 0:15-0:21.
  'barbell-row': { stance: 0.30, toeOut: 15, load: 0.45, gripX: 0.32,
    pose: track({ lean: [[0, 41], [.4, 37.5], [1, 34]], knee: [[0, 46], [.4, 34], [1, 25]], neck: [[0, -14], [1, -14]], head: [[0, -8], [1, -8]] }, smooth),
    bar: byArms(ROW, ROW_FORE, ROW_OUT), arms: p => ({ bend: [3, 140], flexW: 8, ...elbowAt(ROW, ROW_OUT)(p) }) },
  // Side view: Barbell Logic "Gym Shorts: The Barbell Curl" 0:23-0:28, one rep; angles at the top read by hand (the plate hides
  // the hands and head from MediaPipe); grip width and stance from its front view 0:29-0:36.
  'barbell-curl': { stance: 0.34, toeOut: 20, load: 0.25, gripX: .27, grip: 'bar28curl', palmUp: true,
    pose: track({ lean: [[0, -3], [1, -3]], knee: [[0, 4], [1, 4]] }), over: () => -0.01,
    bar: byArms(CURL, p => CURL(p) + CURL_BEND(p), CURL_OUT, toBar('bar28curl') - .003), arms: p => ({ bend: [3, 146], flex: [-22, 35], wrist: CURL_WRIST(p), flexW: 5, side: [-10, 28], sideW: .5, sideAt: 0, sideK: 40, fore: -76, foreW: 25, foreLim: [-83, 75], foreLimW: .3, twist: 6.5, ...elbowAt(CURL, CURL_OUT, .015)(p) }) },
};
