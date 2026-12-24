// Makes table.js for the cable exercises and the pull-up. Usage: node tools/solve-cable.mjs [exercise id]
// The numbers under `m` are measured from the coach clips (camera fit to MediaPipe landmarks; sources and error bars in
// the project's NOTES): lean = hip-to-shoulder line, + back; elev and plane = upper arm from hanging and round the body
// (0 out to the side, 90 forward, negative behind); flex = elbow bend; x = half the distance between the hands.
// p runs from the start of the pull (0) to its end (1). Everything not under `m` is worked out here or is judgement.
import fs from 'fs';
import * as THREE from 'three';
import { makeRig, solver, part, low, table, V, Q, R, D } from './press-solver.mjs';
import { handGrip } from '../src/core/hand-grip.js';
import { blades } from '../src/core/shoulder-blades.js';
import { loads, strand } from '../src/exercises/cable-common.js';
import { bodyMass, centreOfMass } from './contact.mjs';
const K = 41, CURL = 0.55, Q4 = [0, .25, .5, .75, 1], X = new V(1, 0, 0), Y = new V(0, 1, 0);
// smooth curve through [p, value] points that never overshoots a measured value (monotone cubic)
function through(ys, xs = Q4) {
  if (typeof ys === 'number') return () => ys; if (ys.length !== xs.length) xs = ys.map((_, i) => i / (ys.length - 1));
  const n = xs.length, d = [], m = []; for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i]));
  return p => { let i = 0; while (i < n - 2 && p > xs[i + 1]) i++; const h = xs[i + 1] - xs[i], t = Math.min(1, Math.max(0, (p - xs[i]) / h)), t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * m[i + 1]; };
}
const vec3 = list => { const f = [0, 1, 2].map(k => through(list.map(a => a[k]))); return p => new V(...f.map(g => g(p))); };
const blur = (a, w) => a.map((_, i) => { let s = 0, n = 0; for (let j = -w; j <= w; j++) { const k = i + j; let v; if (k < 0) v = 2 * a[0] - a[-k]; else if (k > a.length - 1) v = 2 * a[a.length - 1] - a[2 * (a.length - 1) - k]; else v = a[k]; const g = w + 1 - Math.abs(j); s += g * v; n += g; } return s / n; });
const blurQ = (list, w) => { const l = [list[0].clone()]; for (let i = 1; i < list.length; i++) { const q = list[i].clone(); if (q.dot(l[i - 1]) < 0) q.set(-q.x, -q.y, -q.z, -q.w); l.push(q); } const c = ['x', 'y', 'z', 'w'].map(k => blur(l.map(q => q[k]), w)); return l.map((_, i) => new Q(c[0][i], c[1][i], c[2][i], c[3][i]).normalize()); };
const smoothV = (list, w) => { const c = ['x', 'y', 'z'].map(k => blur(list.map(v => v[k]), w)); return list.map((_, i) => new V(c[0][i], c[1][i], c[2][i])); };

const stand = (x, z = 0, out = 8) => ({ L: { at: [x, z], out }, R: { at: [x, z], out } });
export const SET = {
  'lat-pulldown': { name: 'PULLDOWN', grip: 'bar28', m: { lean: [3, 19, 28, 34, 37], elev: [127, 102, 81, 59, 46], plane: [14, 13, 6, -5, -20], flex: [15, 47, 67, 81, 87], x: 0.57 }, sideLo: -17,
    hipShare: 0.75, look: [-12, 0, 4, 4, 2], blade: [0, 12], axis: [[.91, -.41, 0], [.91, -.41, 0]], hand: [[0.43, 0.04], [0.35, 0.11], [0.24, 0.15], [0.12, 0.16], [0.01, 0.15]],
    hip: [0.56, 0], feet: { x: 0.2, z: 0.47, out: 12 }, knee: 0.24, pulley: 'above', height: 2.3, tension: 0.6, seat: { half: [.17, .035, .2], c: -0.03 }, roll: { along: 0.62, r: 0.05, half: 0.27 } },
  'pull-up': { name: 'PULLUP', grip: 'db32', m: { lean: [8, 13, 17, 19, 20], elev: [146, 126, 103, 73, 45], plane: [10, 22, 14, 4, -8], flex: [14, 50, 80, 105, 121], x: 0.39 },
    hipShare: 0.5, look: [-14, -10, -4, 2, 6], blade: [0, 12], axis: [[1, 0, 0], [1, 0, 0]], hand: [[0.53, 0.05], [0.44, 0.1], [0.35, 0.13], [0.2, 0.15], [0.05, 0.15]], hang: 2.35, legs: { hip: 4, knee: 22, together: 2.5 }, fixed: true, tension: 0 },
  'seated-cable-row': { name: 'ROW', grip: 'db32', m: { lean: [-36, -12, -2, 6, 16], elev: [88, 60, 41, 33, 34], plane: [97, 72, 43, 8, -20], flex: [12, 51, 78, 98, 116], x: 0.105 },
    hipShare: 0.6, look: [10, 4, 2, 0, -2], blade: [-10, 6], axis: [[0, -.94, -.34], [0, -1, -.05], [0, -1, .1]], hand: [[-0.24, 0.47], [-0.26, 0.39], [-0.24, 0.32], [-0.225, 0.265], [-0.19, 0.215]], tight: 0.035,
    hip: [0.56, 0], plateFeet: { x: 0.18, y: 0.29, z: 0.73, pitch: 38, out: 16 }, knee: 0.42, pulley: [[0, 0.62, 1.55]], tension: 0.5, seat: { half: [.17, .035, .4], c: -0.2 } },
  'triceps-pushdown-bar': { name: 'PUSHDOWN', grip: 'bar28', m: { lean: [-11, -13, -14, -14, -16], elev: [16, 20, 21, 18, 19], plane: [-2, -37, -42, -12, 75], flex: [118, 111, 94, 68, 12], x: 0.15 },
    hipShare: 0.8, look: [6, 6, 6, 6, 6], blade: [0, 0], axis: [[1, 0, 0], [1, 0, 0]], hand: [[-0.18, 0.24], [-0.28, 0.17], [-0.38, 0.11], [-0.47, 0.10], [-0.56, 0.15]], bend: 17, feet: { x: 0.13, z: 0, out: 10 }, knee: 0.17, pulley: 'front', ahead: 0.55, height: 2.25, tension: 0.25, over: 0.055 },
  'triceps-pushdown-rope': { name: 'ROPEDOWN', grip: 'bar28', m: { lean: [-21, -19, -19, -19, -20], elev: [21, 17, 17, 18, 20], plane: [62, 20, -6, 10, 60], flex: [113, 99, 79, 56, 8], x: [.045, .05, .08, .135, .25] },
    hipShare: 0.8, look: [8, 8, 8, 8, 8], blade: [0, 0], axis: [[.12, -.99, 0], [.2, -.92, -.25], [.35, -.8, -.45], [.65, -.55, -.48], [.93, -.17, -.33]], hand: [[-0.18, 0.17], [-0.30, 0.15], [-0.42, 0.095], [-0.50, 0.05], [-0.57, 0.065]], tight: 0.06, bend: 24, feet: { x: 0.13, z: 0, out: 10 }, knee: 0.15, pulley: 'front', ahead: 0.55, height: 2.25, tension: 0.22, over: 0.055, strand: 0.36 },
  'cable-chest-fly': { name: 'FLY', grip: 'db32', m: { lean: [-12, -14, -17, -17, -16], elev: [76, 77, 77, 80, 85], plane: [-11, 14, 34, 61, 88], flex: [25, 33, 42, 43, 36], x: [.79, .71, .57, .32, .047] },
    hipShare: 0.7, look: [6, 6, 6, 6, 6], free: true, blade: [8, -8], axis: [[0, -.93, -.36], [0, -1, 0]], hand: [[-0.07, -0.00], [-0.09, 0.22], [-0.08, 0.33], [-0.06, 0.48], [-0.03, 0.52]], bend: 0, split: { front: 'R', x: 0.13, z: [0.24, -0.3], out: [6, 14], heel: 14 }, drop: 0.09, knee: 0.12, pulley: [[1.35, 1.36, 0.08], [-1.35, 1.36, 0.08]], tension: 0.1, over: 0.05 },
  'face-pull': { name: 'FACEPULL', grip: 'bar28', m: { lean: [6, 9, 12, 12, 12], elev: [60, 67, 82, 95, 101], plane: [100, 62, 28, 4, -13], flex: [15, 58, 96, 114, 112], x: [.088, .14, .19, .25, .27] },
    hipShare: 0.6, free: true, blur: 11, look: [2, 4, 5, 5, 5], blade: [-8, 8], axis: [[.9, .05, -.3], [.88, .35, -.15], [.8, .5, -.2], [.88, .4, -.2], [.95, .25, -.2]], hand: [[-0.18, 0.46], [-0.04, 0.41], [0.05, 0.33], [0.14, 0.2], [0.19, 0.04]], tight: 0.07, bend: 24, feet: { x: 0.14, z: 0, out: 10 }, knee: 0.17, pulley: [[0, 0.75, 1.75]], tension: 0.11, over: 0.1, strand: 0.36, sideW: 20 },
};

function solve(id) {
  const C = SET[id], rig = makeRig(); blades(rig); const S = solver(rig, C.grip), grip = handGrip(C.grip), w = bodyMass(rig), f = Object.fromEntries(Object.entries(C.m).map(([k, v]) => [k, through(v)]));
  const H = S.H, mid = n => H(n + 'L').clone().add(H(n + 'R')).multiplyScalar(.5), hipJ = mid('thigh'), shJ = mid('upperarm'), line0 = Math.atan2(shJ.z - hipJ.z, shJ.y - hipJ.y) * D; // + = forward, as modelled
  const la = H('forearmL').distanceTo(H('upperarmL')), lf = H('handL').distanceTo(H('forearmL')), feetIds = part(rig, /^(foot|toes)/);
  const look = through(C.look), ax0 = vec3(C.axis), axs = smoothV(Array.from({ length: K }, (_, k) => ax0(k / (K - 1))), 7), ax = p => axs[Math.round(p * (K - 1))].clone(), hand = [0, 1].map(i => through(C.hand.map(a => a[i]))), bl = p => C.blade[0] + (C.blade[1] - C.blade[0]) * p;
  const place = (p, root, b) => { rig.blades = b; rig.apply(p, CURL, grip); rig.root.position.copy(root); rig.root.updateMatrixWorld(true); };
  // trunk: hips, spine and chest share the turn; adjusted until the hip-to-shoulder line has the measured lean
  const trunk = p => { const want = -f.lean(p); let a = want - line0; const make = () => { const h = a * C.hipShare, s = a - h, n = -(a) + look(p); return { hips: { x: h * R }, spine: { x: s * .55 * R }, chest: { x: s * .45 * R }, neck: { x: n * .5 * R }, head: { x: n * .5 * R } }; };
    for (let i = 0; i < 6; i++) { place(make(), new V(), 0); const A = shJ.clone().applyMatrix4(S.skin('chest')), B = hipJ.clone().applyMatrix4(S.skin('hips')); a += want - Math.atan2(A.z - B.z, A.y - B.y) * D; } return make(); };
  // legs: feet planted (floor or foot plate), or hanging
  const sole = -low((place({}, new V(), 0), rig.skinned()), feetIds) + H('footL').y, cx = { L: 1, R: -1 }; let up = { L: 0, R: 0 };
  const footQ = (s, out, pitch = 0) => new Q().setFromAxisAngle(Y, cx[s] * out * R).multiply(new Q().setFromAxisAngle(X, pitch * R));
  function legs(pose, root, prev) {
    place(pose, root, 0); const hz = hipJ.clone().applyMatrix4(S.skin('hips')).z;
    for (const s of ['L', 'R']) { const k = cx[s];
      if (C.legs) { pose['thigh' + s] = { x: -C.legs.hip * R, z: -k * C.legs.together * R }; pose['shin' + s] = { x: (C.legs.knee - C.legs.hip) * R, z: 0 }; pose['foot' + s] = { x: 42 * R }; continue; }
      let at, out, pitch = 0, toes = 0;
      if (C.feet) { at = [C.feet.x, sole, C.feet.z]; out = C.feet.out; } else if (C.plateFeet) { at = [C.plateFeet.x, C.plateFeet.y, C.plateFeet.z]; out = C.plateFeet.out; pitch = -C.plateFeet.pitch; }
      else { const fr = s === C.split.front ? 0 : 1; at = [C.split.x, sole, C.split.z[fr]]; out = C.split.out[fr]; if (fr) { pitch = C.split.heel; toes = -C.split.heel; } }
      S.leg(s, pose, new V(k * at[0], at[1] + up[s], at[2]), new V(k * C.knee * 1.5, 0.6 + (C.plateFeet ? 1 : 0), Math.max(hz, at[2]) + 1), footQ(s, out, pitch), prev); if (toes) pose['toes' + s] = { x: toes * R }; }
  }
  // 1. trunk and legs, hips where they belong
  const poses = Q4 && Array.from({ length: K }, (_, k) => trunk(k / (K - 1)));
  const hipAt = (pose, at) => { place(pose, new V(), 0); return at.clone().sub(hipJ.clone().applyMatrix4(S.skin('hips'))); };
  let hipY = C.hip?.[0], hipZ = C.hip?.[1] ?? -0.03; if (!C.hip && !C.legs) { const l = H('footL').distanceTo(H('shinL')) + H('shinL').distanceTo(H('thighL')); const a = H('thighL').y - H('footL').y; hipY = sole + a - (C.drop ?? (l - Math.sqrt(H('shinL').distanceTo(H('thighL')) ** 2 + H('footL').distanceTo(H('shinL')) ** 2 + 2 * H('shinL').distanceTo(H('thighL')) * H('footL').distanceTo(H('shinL')) * Math.cos(C.bend * R)))); }
  const roots = poses.map(p => hipAt(p, new V(0, hipY ?? 1, hipZ)));
  let T = { name: C.name, fixed: !!C.fixed, floor: !!(C.feet || C.split), tension: C.tension }, frames = [];
  // 2. the feet settle on the floor
  if (!C.legs && !C.plateFeet) for (let i = 0; i < 4; i++) { legs(poses[0], roots[0]); place(poses[0], roots[0], 0); const P = rig.skinned(); for (const s of ['L', 'R']) up[s] += 0.0003 - low(P, part(rig, new RegExp(`^(foot|toes)${s}$`))); }
  // 3. arms: from the measured angles to where the handle is and where the elbow points, then as real joints
  const fix = new Array(K).fill(0), markLen = S.mark.L.c.length(), handles = [], elbows = [];
  const arms = () => { handles.length = elbows.length = 0;
    for (let k = 0; k < K; k++) { const p = k / (K - 1); place(poses[k], roots[k], bl(p)); const chest = S.chestOf(), le = f.lean(p) * R, up = new V(0, Math.cos(le), -Math.sin(le)), fw = new V(0, Math.sin(le), Math.cos(le));
      const dir = (el, pl) => new V().addScaledVector(up, -Math.cos(el * R)).addScaledVector(fw, Math.sin(el * R) * Math.sin(pl * R)).addScaledVector(X, Math.sin(el * R) * Math.cos(pl * R));
      const u = dir(f.elev(p), f.plane(p)), sh = rig.shoulderAt('L', u.clone().applyQuaternion(chest.q.clone().invert())).applyMatrix4(chest.m), E = sh.clone().addScaledVector(u, la), L = lf + markLen * 0.93, x = f.x(p);
      // forearm: the direction that best fits the measured elbow bend, hand spacing (exact on a bar) and hand position from the shoulder
      const miss = F => { const h = E.clone().addScaledVector(F, L); return ((u.angleTo(F) * D - f.flex(p) - fix[k]) / 12) ** 2 + ((h.x - x) / (C.free ? 0.04 : 0.002)) ** 2 + ((h.y - sh.y - hand[0](p)) / (C.tight ?? 0.1)) ** 2 + ((h.z - sh.z - hand[1](p)) / (C.tight ?? 0.1)) ** 2; };
      let F = null, best = 1e9; for (let i = 0; i < 1500; i++) { const y = 1 - 2 * (i + .5) / 1500, g = i * 2.399963, d = new V(Math.sqrt(1 - y * y) * Math.cos(g), y, Math.sqrt(1 - y * y) * Math.sin(g)), c = miss(d); if (c < best) { best = c; F = d; } }
      for (let h = 0.03; h > 1e-5;) { let ok = false; for (const e of [[h, 0, 0], [-h, 0, 0], [0, h, 0], [0, -h, 0], [0, 0, h], [0, 0, -h], [h, h, 0], [h, -h, 0], [-h, h, 0], [-h, -h, 0], [0, h, h], [0, h, -h], [0, -h, h], [0, -h, -h]]) { const d = F.clone().add(new V(...e)).normalize(), c = miss(d); if (c < best) { best = c; F = d; ok = true; } } if (!ok) h /= 2; }
      elbows.push(E); handles.push(E.clone().addScaledVector(F, L)); }
    const hs = smoothV(handles, C.blur ?? 7), es = smoothV(elbows, C.blur ?? 7); hs.forEach((v, i) => { if (!C.free) v.x = f.x(i / (K - 1)); handles[i] = v; elbows[i] = es[i]; }); };
  const mir = (s, v) => new V(cx[s] * v.x, v.y, v.z);
  // the arms are solved frame by frame, each starting from its neighbour; run from the start and from the end, keep the better
  let way = 0;
  const doArms = () => { const run = back => { const out = [], prev = {}; let sum = 0;
      for (let i = 0; i < K; i++) { const k = back ? K - 1 - i : i, p = k / (K - 1), pose = poses[k]; place(pose, roots[k], bl(p)); const chest = S.chestOf(), a = ax(p).normalize(); out[k] = { chest, a };
        for (const s of ['L', 'R']) { const r = S.solveArm(s, chest, { c: mir(s, handles[k]), ax: mir(s, a), E: mir(s, elbows[k]) }, prev[s], { elbowW: 0.02, wrist: [-35, 30], wristW: 25, sideW: C.sideW ?? 14, side: 28, sideLo: C.sideLo, axW: C.strand ? 12 : undefined, way: true, calm: 25 }); prev[s] = r.p; out[k][s] = r; sum += r.c; } } return { out, sum }; };
    for (const pose of poses) for (const n of ['upperarm', 'forearm', 'hand']) for (const s of ['L', 'R']) delete pose[n + s];
    // then again, each frame held close to the smoothed run of its neighbours, so no joint jumps between two equally good answers
    const calm = best => { for (let n = 0; n < 8; n++) { const P = {}, N = {}; for (const s of ['L', 'R']) { for (let k = 1; k < K; k++) best.out[k][s].p = best.out[k][s].p.map((a, i) => { const b = best.out[k - 1][s].p[i]; return b + Math.atan2(Math.sin(a - b), Math.cos(a - b)); }); const c = best.out[0][s].p.map((_, i) => blur(best.out.map(o => o[s].p[i]), 5)); P[s] = Array.from({ length: K }, (_, k) => c.map((a, i) => i < 3 ? 0 : a[k])); N[s] = blurQ(best.out.map(o => S.arm(s, o[s].p, o.chest, o[s].near).qu), 5); }
        for (let k = 0; k < K; k++) { const p = k / (K - 1); place(poses[k], roots[k], bl(p)); for (const s of ['L', 'R']) best.out[k][s] = S.solveArm(s, best.out[k].chest, { c: mir(s, handles[k]), ax: mir(s, best.out[k].a), E: mir(s, elbows[k]) }, P[s][k], { elbowW: 0.02, wrist: [-35, 30], wristW: 25, sideW: C.sideW ?? 14, side: 28, sideLo: C.sideLo, axW: C.strand ? 12 : undefined, way: true, calm: 1.5, near: N[s][k] }); } } return best; };
    let best; if (way) best = run(way < 0); else { const a = run(false), b = run(true); best = a.sum <= b.sum ? a : b; way = best === a ? 1 : -1; }
    calm(best); let last = null; frames = [];
    for (let k = 0; k < K; k++) { const pose = poses[k], { chest, a } = best.out[k], fr = { pose, root: roots[k].toArray(), bl: [bl(k / (K - 1))] }; legs(pose, roots[k], last); rig.blades = fr.bl[0];
      for (const s of ['L', 'R']) { const r = best.out[k][s], A = S.arm(s, r.p, chest, r.near); S.setArm(s, pose, A, chest, last); fr['h' + s] = mir(s, handles[k]).toArray(); fr['a' + s] = (C.strand ? S.mark[s].ax.clone().applyQuaternion(A.qh) : mir(s, a)).toArray(); // a rope lies the way the hand holds it
        if (s === 'L') { fr.off = A.E.distanceTo(elbows[k]); fr.cost = r.c; fr.flex = A.E.clone().sub(A.S).angleTo(A.W.clone().sub(A.E)) * D; } }
      last = pose; frames.push(fr); } };
  // the clip's elbow bend is to the wrist, the solver aims at the handle: correct for the difference
  const refit = () => { for (let i = 0; i < 3; i++) { arms(); doArms(); for (let k = 0; k < K; k++) { fix[k] += Math.max(-8, Math.min(8, 0.8 * (f.flex(k / (K - 1)) - frames[k].flex))); fix[k] = Math.max(-12, Math.min(12, fix[k])); } fix.splice(0, K, ...blur(fix, 3)); } arms(); };
  refit();
  const pulley = () => { if (Array.isArray(C.pulley)) T.pulley = C.pulley.map(a => a.slice()); else if (C.pulley === 'above') { const z = handles.reduce((a, h) => a + h.z, 0) / K; T.pulley = [[0, C.height, z]]; } else if (C.pulley === 'front') T.pulley = [[0, C.height, handles[K - 1].z + C.ahead]]; };
  pulley();
  // 4. balance
  const comZ = k => { place(poses[k], roots[k], frames[k].bl[0]); return centreOfMass(rig.skinned(), w); };
  if (C.legs) { // hanging: the body's middle has to stay straight under the bar, so the bar sits over it
    let hs = handles.map(h => h.clone()); for (let it = 0; it < 6; it++) { doArms(); const d = blur(frames.map((_, k) => comZ(k).z - handles[k].z), 6); for (let k = 0; k < K; k++) { handles[k].z += d[k]; elbows[k].z += d[k] * 0.5; } if (Math.max(...d.map(Math.abs)) < 5e-4) break; }
    const bar = new V(0, C.hang, 0); doArms(); for (let k = 0; k < K; k++) { const s = new V(0, bar.y - handles[k].y, bar.z - handles[k].z); roots[k].add(s); handles[k].add(s); elbows[k].add(s); } doArms();
  } else if (C.feet && !C.hip || C.split) for (let it = 0; it < 3; it++) { doArms(); // standing: the hips shift until the push from the floor is where it should be, `over` metres ahead of mid-foot
    const z0 = frames.map((fr, k) => { const c = comZ(k); let N = 1, M = c.z; for (const l of loads(T, fr)) { const q = l.p, g = l.f; N -= g[1]; M += q[1] * g[2] - q[2] * g[1]; } return M / N; }), mean = z0.reduce((a, b) => a + b) / K, want = (C.split ? 0 : 0.06) + C.over; if (it === 2) console.log(id, 'floor push', Math.min(...z0).toFixed(3), Math.max(...z0).toFixed(3), 'want', want); if (it < 2) { const sway = blur(z0.map(z => (z - mean) * 0.4), 6); roots.forEach((r, k) => { r.z += want - mean - sway[k]; }); arms(); if (C.pulley === 'front') pulley(); } }
  else doArms();
  // 5. seat, thigh pad and foot plate laid against the skin
  const skins = [0, 10, 20, 30, 40].map(k => { place(poses[k], roots[k], frames[k].bl[0]); return rig.skinned(); }), hz = hipZ;
  if (C.seat) { const h = C.seat.half, zc = hz + C.seat.c, ids = part(rig, /^(hips|thigh|spine)/), lows = skins.map(P => ids.reduce((m, i) => Math.abs(P[i * 3]) < h[0] && Math.abs(P[i * 3 + 2] - zc) < h[2] ? Math.min(m, P[i * 3 + 1]) : m, 9)); console.log(id, 'seat gap per frame mm', lows.map(l => ((l - Math.min(...lows)) * 1000).toFixed(1)).join(' ')); T.boxes = [{ name: 'seat', c: [0, Math.min(...lows) + 0.0005 - h[1], zc], half: h }]; }
  if (C.roll) { const P0 = (place(poses[0], roots[0], 0), S.skin('thighL')), a = H('thighL').clone().applyMatrix4(P0), b = H('shinL').clone().applyMatrix4(P0), c = a.lerp(b, C.roll.along), r = C.roll.r; let y = c.y + 0.3; const hit = y => skins.some(P => { for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i]) < C.roll.half && Math.hypot(P[i + 1] - y, P[i + 2] - c.z) < r) return true; return false; }); while (!hit(y)) y -= 0.0005; T.rolls = [{ name: 'thigh pad', p: [0, y, c.z], r, half: C.roll.half }]; }
  if (C.plateFeet) { const a = C.plateFeet.pitch * R, n = new V(0, Math.cos(a), -Math.sin(a)), P = skins[0]; let m = 9; for (const i of feetIds) m = Math.min(m, n.y * P[i * 3 + 1] + n.z * P[i * 3 + 2]); T.plate = { p: n.clone().multiplyScalar(m + 0.0003).toArray(), n: n.toArray(), at: [C.plateFeet.x, C.plateFeet.y, C.plateFeet.z] }; }
  // 6. where the rope's knot is: on the cable's line, a strand's length from the hands
  if (C.strand) frames.forEach((fr, k) => { const m = new V(0, (fr.hL[1] + fr.hR[1]) / 2, fr.hL[2]), up = new V(...T.pulley[0]).sub(m).normalize(), a = new V(...fr.aL).normalize(), i = new V(...fr.hL).addScaledVector(a, -0.05); // the strands don't stretch
    const len = d => { const p = strand(m.clone().addScaledVector(up, d), up, i, a, 'L', 30); return p.slice(1).reduce((s, q, j) => s + q.distanceTo(p[j]), 0.05); }; let lo = 0.02, hi = 0.6; for (let n = 0; n < 40; n++) { const d = (lo + hi) / 2; len(d) < C.strand ? lo = d : hi = d; } fr.k = m.addScaledVector(up, lo).toArray(); });
  // report
  for (const k of [0, 10, 20, 30, 40]) { const p = k / 40; place(poses[k], roots[k], frames[k].bl[0]); const a = S.armAngles('L'), e = H('upperarmL'), jo = n => new V().setFromMatrixPosition(rig.bones[rig.bi[n]].matrixWorld), sh = jo('upperarmL'), el = jo('forearmL'), wr = jo('handL'), hp = hipJ.clone().applyMatrix4(S.skin('hips')), up2 = new V(0, Math.cos(f.lean(p) * R), -Math.sin(f.lean(p) * R)), fw = new V(0, -up2.z, up2.y), u = el.clone().sub(sh).normalize(), lg = S.legAngles('L');
    const got = { elev: Math.acos(-u.dot(up2)) * D, plane: Math.atan2(u.dot(fw), u.x) * D, flex: u.angleTo(wr.clone().sub(el)) * D };
    (T.got ??= []).push(got); console.log(`  ${p.toFixed(2)} cost ${frames[k].cost.toFixed(0)} elev ${got.elev.toFixed(0)}/${f.elev(p).toFixed(0)} plane ${got.plane.toFixed(0)}/${f.plane(p).toFixed(0)} flex ${got.flex.toFixed(0)}/${f.flex(p).toFixed(0)} | elbow off ${(frames[k].off * 1000).toFixed(0)}mm forearm ${a.forearm.toFixed(0)} wrist ${a.wristFlex.toFixed(0)} ${a.wristSide.toFixed(0)} ${a.wristTwist.toFixed(0)} | hand ${frames[k].hL.map(x => x.toFixed(2))} hip ${hp.y.toFixed(2)},${hp.z.toFixed(2)} | knee ${lg.knee.toFixed(0)} ankle ${lg.ankle.toFixed(0)}`); }
  delete T.got; delete T.name; frames.forEach(fr => { delete fr.off; delete fr.cost; delete fr.flex; });
  fs.writeFileSync(`src/exercises/${id}/table.js`, table('T', 'tools/solve-cable.mjs', { ...T, frames }).replace('from the top (frames[0]) to the bottom (last frame)', 'from the start of the pull (frames[0]) to its end (last frame)'));
}
for (const id of Object.keys(SET)) if (!process.argv[2] || process.argv[2] === id) solve(id);
