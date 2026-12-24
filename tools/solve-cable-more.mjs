// Makes table.js for the cable lateral raise, cable curl, overhead cable extension, chin-up and straight-arm pulldown. Usage: node tools/solve-cable-more.mjs [exercise id]
// Same method and the same meaning of every number as tools/solve-cable.mjs (read the notes there); kept apart so that
// file's exercises stay exactly as they are. New here: `skew` (one hand ahead of the other), `tilt` (EZ bar).
import fs from 'fs';
import * as THREE from 'three';
import { makeRig, solver, part, low, table, V, Q, R, D } from './press-solver.mjs';
import { handGrip } from '../src/core/hand-grip.js';
import { blades } from '../src/core/shoulder-blades.js';
import { loads, strand } from '../src/exercises/cable-common.js';
import { twistAbout } from '../src/core/anatomy.js';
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
  'cable-lateral-raise': { name: 'LATERAL', grip: 'db32', m: { lean: [-15, -10, -6, -5, -5], elev: [21, 40, 62, 83, 102], plane: [54, 35, 25, 17, 11], flex: [22, 17, 16, 20, 22], x: [.15, .5, .68, .78, .79] },
    hipShare: 0.75, look: [6, 4, 2, 0, 0], free: true, blade: [0, 0], axis: [[.6, -.15, -.78], [.5, -.05, -.86], [.42, -.1, -.9], [.38, -.15, -.9], [.35, -.2, -.9]], blur: 9, hand: [[-0.58, 0.125], [-0.5, 0.16], [-0.31, 0.2], [-0.06, 0.25], [0.13, 0.22]], tight: 0.08, bend: 18, feet: { x: 0.13, z: 0, out: 12 }, knee: 0.17,
    pulley: [[-1.15, 0.2, 0.47], [1.15, 0.2, 0.43]], skew: 0.02, tension: 0.07, over: 0.01 }, // the left hand 2 cm ahead and the right 2 cm back, so the crossing cables pass each other
  'cable-curl': { name: 'CURL', grip: 'bar28', m: { lean: [-4, -1, 1, 2, 2], elev: [16, 14, 13, 13, 14], plane: [30, 30, 30, 33, 42], flex: [24, 49, 80, 110, 130], x: 0.24 },
    hipShare: 0.7, look: [6, 5, 4, 3, 3], blade: [0, 0], tilt: 28, axis: [[-.906, 0, -.259], [-.906, -.183, -.183], [-.906, -.256, -.02], [-.906, -.24, .1], [-.906, -.2, .165]], turn: [-80, 78], hand: [[-0.63, 0.17], [-0.525, 0.29], [-0.33, 0.38], [-0.13, 0.35], [-0.02, 0.285]], bend: 24, feet: { x: 0.12, z: 0, out: 10 }, knee: 0.16, pulley: [[0, 0.3, 0.75]], tension: 0.25, over: 0.03 },
  'cable-overhead-extension': { name: 'OVERHEAD', grip: 'bar28', m: { lean: [1, -1, -3, -5, -6], elev: [145, 143, 145, 152, 161], plane: [62, 60, 52, 42, 35], flex: [125, 100, 70, 38, 15], x: [.065, .07, .095, .155, .21] },
    hipShare: 0.8, look: [8, 8, 7, 6, 6], free: true, blur: 7, blade: [0, 0], axis: [[.1, .95, -.1], [.1, .85, .4], [.1, .6, .75], [.12, .3, .95], [.15, .15, .97]], hand: [[0.2, -0.15], [0.37, -0.14], [0.5, -0.05], [0.61, 0], [0.69, 0]], tight: 0.06, bend: 20, feet: { x: 0.13, z: 0, out: 10 }, knee: 0.17, pulley: [[0, 0.3, -0.75]], tension: 0.07, over: -0.03, strand: 0.36, sideW: 20 },
  'chin-up': { name: 'CHINUP', grip: 'db32', m: { lean: [8, 13, 18, 23, 26], elev: [157, 128, 92, 54, 18], plane: [72, 74, 76, 64, 40], flex: [18, 45, 80, 114, 136], x: 0.22 },
    hipShare: 0.8, look: [-14, -12, -10, -12, -14], wrist: [-50, 30], turn: [-80, 78], blade: [0, 0], axis: [[-.94, 0, .342], [-.94, 0, .342]], hand: [[0.58, 0.06], [0.5, 0.15], [0.37, 0.24], [0.24, 0.26], [0.04, 0.27]], tight: 0.03, hang: 2.35, legs: { hip: 17, knee: 86, together: 2.5 }, fixed: true, tension: 0 },
  'straight-arm-pulldown': { name: 'STRAIGHTARM', grip: 'bar28', m: { lean: [-19, -17, -12, -7, -9], elev: [152, 120, 88, 52, 16], plane: [62, 70, 68, 60, 38], flex: [17, 28, 38, 36, 33], x: 0.29 },
    blur: 10, hipShare: 0.8, look: [-2, 0, 2, 3, 4], blade: [0, 0], axis: [[1, 0, 0], [1, 0, 0]], hand: [[0.43, 0.42], [0.145, 0.55], [-0.1, 0.55], [-0.41, 0.39], [-0.55, 0.17]], bend: 30, feet: { x: 0.14, z: 0, out: 12 }, knee: 0.17, pulley: 'front', ahead: 0.45, height: 2.3, tension: 0.15, over: -0.01 },
};

// solveArm from press-solver.mjs with one more option, `turn`: how far the forearm may turn, degrees [palm up, palm down]. An
// underhand grip on a straight fixed bar needs more than the usual -75; tools/hands.mjs allows 85.
function armSolver(S) {
  const X = new V(1, 0, 0);
  const soft = (v, lo, hi, w) => (v < lo ? v - lo : v > hi ? v - hi : 0) / w;
  function lm(f, p0) {
    let p = p0.slice(), r = f(p), c = r.reduce((a, x) => a + x * x, 0), lam = 1e-2; const n = p.length;
    for (let it = 0; it < 200; it++) { const J = p.map((_, i) => { const q = p.slice(); q[i] += 1e-5; return f(q).map((x, k) => (x - r[k]) / 1e-5); }); let moved = false;
      for (let t = 0; t < 12; t++) { const A = J.map((a, i) => [...J.map((b, j) => a.reduce((x, y, k) => x + y * b[k], 0) * (i === j ? 1 + lam : 1)), -a.reduce((x, y, k) => x + y * r[k], 0)]);
        for (let i = 0; i < n; i++) { let m = i; for (let j = i + 1; j < n; j++) if (Math.abs(A[j][i]) > Math.abs(A[m][i])) m = j; [A[i], A[m]] = [A[m], A[i]]; for (let j = 0; j < n; j++) if (j !== i) { const q = A[j][i] / A[i][i]; for (let k = i; k <= n; k++) A[j][k] -= q * A[i][k]; } }
        const q = p.map((x, i) => x + Math.max(-0.4, Math.min(0.4, A[i][n] / A[i][i]))), r2 = f(q), c2 = r2.reduce((a, x) => a + x * x, 0);
        if (c2 < c) { const gain = c - c2; p = q; r = r2; c = c2; lam = Math.max(1e-9, lam / 5); moved = gain > 1e-9 * c; break; } lam *= 4; } if (!moved) break; }
    return { p, c };
  }
  function solveArm(s, chest, T, prev, opt = {}) {
    const near = opt.near;
    const res = p => { const a = S.arm(s, p, chest, near), r = [], d = (v, w) => r.push(v.x / w, v.y / w, v.z / w);
      if (T.q) { d(a.W.clone().sub(T.W), 0.0003); const e = T.q.clone().invert().multiply(a.qh); if (e.w < 0) e.set(-e.x, -e.y, -e.z, -e.w); d(new V(e.x, e.y, e.z).multiplyScalar(2), 0.3 * R); }
      else { const x = S.mark[s].ax.clone().applyQuaternion(a.qh); d(S.mark[s].c.clone().applyQuaternion(a.qh).add(a.W).sub(T.c), 0.0003); d(new V().crossVectors(x, T.ax), (opt.axW ?? 0.1) * R); if (opt.way) r.push(Math.min(0, x.dot(T.ax)) * 1000); }
      const [lo, hi] = opt.wrist ?? [-35, 35]; r.push(p[5] / R / (opt.wristW ?? 12), (p[6] / R - 3) / (opt.sideW ?? 8), soft(p[5] / R, lo, hi, 1), soft(p[6] / R, opt.sideLo ?? -12, opt.side ?? 24, 1), p[4] / R / 60, soft(p[4] / R, ...(opt.turn ?? [-75, 78]), 1.5), soft(p[3] / R, 5, 145, 0.7), near ? 0 : p[2] / R / 60);
      if (opt.twist) r.push(soft(twistAbout(new Q().setFromAxisAngle(S.AF[s].flexAx, p[5]).multiply(new Q().setFromAxisAngle(S.AF[s].sideAx, p[6])), S.AF[s].h) / R, -opt.twist, opt.twist, 0.5));
      if (T.E) d(a.E.clone().sub(T.E), opt.elbowW ?? 0.03); if (prev) for (let i = 0; i < 7; i++) r.push((p[i] - prev[i]) / R / (opt.calm ?? 40)); return r; };
    const starts = prev ? [prev] : []; if (!prev) for (const a of [-0.6, -1.2, -1.6]) for (const z of [0.3, 0.9]) for (const t of [-1, 0, 1]) for (const f of [-0.8, 0.8]) starts.push([a, z, t, 1.2, f, 0, 0]);
    return { ...starts.map(p => lm(res, p)).sort((a, b) => a.c - b.c)[0], near };
  }
  return solveArm;
}

function solve(id) {
  const C = SET[id], rig = makeRig(); blades(rig); const S = solver(rig, C.grip); S.solveArm = armSolver(S); const grip = handGrip(C.grip), w = bodyMass(rig), f = Object.fromEntries(Object.entries(C.m).map(([k, v]) => [k, through(v)]));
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
  const mir = (s, v) => new V(cx[s] * v.x, v.y, v.z), at = (s, v) => { const w = mir(s, v); w.z += cx[s] * (C.skew ?? 0); return w; };
  // the arms are solved frame by frame, each starting from its neighbour; run from the start and from the end, keep the better
  let way = 0;
  const doArms = () => { const run = back => { const out = [], prev = {}; let sum = 0;
      for (let i = 0; i < K; i++) { const k = back ? K - 1 - i : i, p = k / (K - 1), pose = poses[k]; place(pose, roots[k], bl(p)); const chest = S.chestOf(), a = ax(p).normalize(); if (C.tilt) { const y = Math.hypot(a.y, a.z), t = Math.sin(C.tilt * R) / y; a.set(-Math.cos(C.tilt * R), a.y * t, a.z * t); } out[k] = { chest, a };
        for (const s of ['L', 'R']) { const r = S.solveArm(s, chest, { c: at(s, handles[k]), ax: mir(s, a), E: at(s, elbows[k]) }, prev[s], { elbowW: 0.02, wrist: C.wrist ?? [-35, 30], wristW: C.wrist ? 60 : 25, turn: C.turn, twist: C.wrist && 9.5, sideW: C.sideW ?? 14, side: 28, sideLo: C.sideLo, axW: C.strand ? 12 : undefined, way: true, calm: 25 }); prev[s] = r.p; out[k][s] = r; sum += r.c; } } return { out, sum }; };
    for (const pose of poses) for (const n of ['upperarm', 'forearm', 'hand']) for (const s of ['L', 'R']) delete pose[n + s];
    // then again, each frame held close to the smoothed run of its neighbours, so no joint jumps between two equally good answers
    const calm = best => { for (let n = 0; n < 8; n++) { const P = {}, N = {}; for (const s of ['L', 'R']) { for (let k = 1; k < K; k++) best.out[k][s].p = best.out[k][s].p.map((a, i) => { const b = best.out[k - 1][s].p[i]; return b + Math.atan2(Math.sin(a - b), Math.cos(a - b)); }); const c = best.out[0][s].p.map((_, i) => blur(best.out.map(o => o[s].p[i]), 5)); P[s] = Array.from({ length: K }, (_, k) => c.map((a, i) => i < 3 ? 0 : a[k])); N[s] = blurQ(best.out.map(o => S.arm(s, o[s].p, o.chest, o[s].near).qu), 5); }
        for (let k = 0; k < K; k++) { const p = k / (K - 1); place(poses[k], roots[k], bl(p)); for (const s of ['L', 'R']) best.out[k][s] = S.solveArm(s, best.out[k].chest, { c: at(s, handles[k]), ax: mir(s, best.out[k].a), E: at(s, elbows[k]) }, P[s][k], { elbowW: 0.02, wrist: C.wrist ?? [-35, 30], wristW: C.wrist ? 60 : 25, turn: C.turn, twist: C.wrist && 9.5, sideW: C.sideW ?? 14, side: 28, sideLo: C.sideLo, axW: C.strand ? 12 : undefined, way: true, calm: 1.5, near: N[s][k] }); } } return best; };
    let best; if (way) best = run(way < 0); else { const a = run(false), b = run(true); best = a.sum <= b.sum ? a : b; way = best === a ? 1 : -1; }
    calm(best); let last = null; frames = [];
    for (let k = 0; k < K; k++) { const pose = poses[k], { chest, a } = best.out[k], fr = { pose, root: roots[k].toArray(), bl: [bl(k / (K - 1))] }; legs(pose, roots[k], last); rig.blades = fr.bl[0];
      for (const s of ['L', 'R']) { const r = best.out[k][s], A = S.arm(s, r.p, chest, r.near); S.setArm(s, pose, A, chest, last); fr['h' + s] = at(s, handles[k]).toArray(); fr['a' + s] = (C.strand ? S.mark[s].ax.clone().applyQuaternion(A.qh) : mir(s, a)).toArray(); // a rope lies the way the hand holds it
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
  fs.writeFileSync(`src/exercises/${id}/table.js`, table('T', 'tools/solve-cable-more.mjs', { ...T, frames }).replace('from the top (frames[0]) to the bottom (last frame)', 'from the start of the pull (frames[0]) to its end (last frame)'));
}
for (const id of Object.keys(SET)) if (!process.argv[2] || process.argv[2] === id) solve(id);
