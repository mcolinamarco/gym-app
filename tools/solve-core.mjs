// Makes table.js for the Russian twist, ab wheel rollout, sit-up, side plank, dead bug and bird dog. Usage: node tools/solve-core.mjs [exercise id]
// Numbers under `m` are measured from the coach clips (MediaPipe landmarks; sources and error bars in the project's NOTES), as evenly
// spaced values from the start (p = 0) to the end (p = 1) of the movement, in degrees. Everything else is judgement.
import fs from 'fs';
import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { makeRig, solver, part, low, bisect, table, V, Q, M4, R, D } from './press-solver.mjs';
import { handGrip } from '../src/core/hand-grip.js';
import { spineCurl } from '../src/core/spine-curl.js';
import { blades } from '../src/core/shoulder-blades.js';
import { bodyMass, centreOfMass } from './contact.mjs';
import { mirrorFrame, flatHands, templeHands, PLATE, WHEEL } from '../src/exercises/core-common.js';
import { floorHand } from '../src/exercises/push-up/hand.js';
import { FLOOR_HAND } from '../src/exercises/push-up/hand-data.js';
import { HIP_HAND, HIP_PLACE } from '../src/core/hand-rest-data.js';
const CURL = 0.55, GAP = 0.0004, X = new V(1, 0, 0), Y = new V(0, 1, 0), sg = { L: 1, R: -1 }, SIDES = ['L', 'R'], lerp = (a, b, t) => a + (b - a) * t, clamp = t => Math.min(1, Math.max(0, t)), ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * t * (t * (6 * t - 15) + 10); };
export function through(ys) { // smooth curve through evenly spaced values that never overshoots one (monotone cubic)
  if (typeof ys === 'number') return () => ys; const n = ys.length, h = 1 / (n - 1), d = ys.slice(1).map((y, i) => (y - ys[i]) / h), m = ys.map((_, i) => i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i]));
  return p => { const i = Math.min(n - 2, Math.floor(p / h)), t = p / h - i, a = t * t, b = a * t; return (2 * b - 3 * a + 1) * ys[i] + (b - 2 * a + t) * h * m[i] + (3 * a - 2 * b) * ys[i + 1] + (b - a) * h * m[i + 1]; };
}
function kit(grip, G, from = [45, 80]) {
  const rig = makeRig(); blades(rig); spineCurl(rig); rig.smooth.from(...from); const S = solver(rig, grip), H = S.H, w = bodyMass(rig), hands = G(rig), at = (p, b) => p.clone().applyMatrix4(S.skin(b)), root = new V(), prev = {};
  const mid = n => new V(0, H(n + 'L').y, H(n + 'L').z), hipJ = mid('thigh'), shJ = mid('upperarm'), line0 = Math.atan2(shJ.z - hipJ.z, shJ.y - hipJ.y) * D, ids = re => part(rig, re);
  const len = { thigh: H('thighL').distanceTo(H('shinL')), shin: H('shinL').distanceTo(H('footL')), arm: H('upperarmL').distanceTo(H('forearmL')), fore: H('forearmL').distanceTo(H('handL')) };
  const K = { rig, S, prev, H, w, at, root, hipJ, shJ, line0, ids, len, joint: n => rig.bones[rig.bi[n]].getWorldPosition(new V()), com: () => centreOfMass(rig.skinned(), w),
    place: (pose, r = root, h = hands) => { rig.apply(pose, CURL, h); if (r !== root) root.copy(r); rig.root.position.copy(root); rig.root.updateMatrixWorld(true); },
    line: () => { const a = at(shJ, 'chest'), b = at(hipJ, 'hips'); return Math.atan2(a.z - b.z, a.y - b.y) * D; },
    // back: degrees the neck leans back while the head stays level, as when the head lies on the floor
    trunk: (pelvis, curl, head, tw = 0, back = 0) => { const n = (head - pelvis - curl) / 2 * R, b = back * R; return { hips: { x: pelvis * R }, curl: { x: curl * R, tw: tw * R }, neck: { x: n - b }, head: { x: n + b } }; },
    leaning: (lean, curl, head, tw = 0, back = 0) => { let a = lean - curl / 2 - line0; for (let i = 0; i < 6; i++) { K.place(K.trunk(a, curl, head, tw, back)); a += lean - K.line(); } return K.trunk(a, curl, head, tw, back); },
    hipTo: (pose, p) => { K.place(pose); root.add(p.clone().sub(at(hipJ, 'hips'))); K.place(pose); },
    // legs from world angles in the side view: thigh and shin pitch, + = turned back from hanging (as rig x)
    leg: (s, pose, thigh, shin, foot, spread = 0) => { const pel = pose.hips.x / R; pose['thigh' + s] = { x: (thigh - pel) * R, z: sg[s] * spread * R }; pose['shin' + s] = { x: (shin - thigh) * R }; pose['foot' + s] = { x: foot * R }; },
    // hand rotation with the fingers along `fingers` and the palm facing `palm` (world)
    handQ: (s, fingers, palm) => { const b = (n, d) => { const y = d.clone().normalize(), x = n.clone().addScaledVector(y, -n.dot(y)).normalize(); return new M4().makeBasis(x, y, new V().crossVectors(x, y)); }; return new Q().setFromRotationMatrix(b(palm, fingers).multiply(b(rig.palmNormal(s), rig.restDir('f31' + s)).transpose())); },
    // the first pose tries many starting points, so the arm doesn't settle in a twisted solution
    solve: (s, pose, T, opt, last) => { const chest = S.chestOf(); if (T.W && T.E && (!prev[s] || opt.exact)) K.seed(s, chest, T, opt); else if (!prev[s]) { let best = 1e9; for (const a of [-1.8, -1, -0.3]) for (const z of [0.1, 0.8]) for (const t of [-1.6, -0.8, 0, 0.8, 1.6]) for (const f of [-1, 0, 1]) { const g = S.solveArm(s, chest, T, [a, z, t, 0.8, f, 0, 0], { ...opt, calm: 1e6 }); if (g.c < best) { best = g.c; prev[s] = g.p; } } }
      const a = S.solveArm(s, chest, T, prev[s], opt); prev[s] = a.p; const g = S.arm(s, a.p, chest); S.setArm(s, pose, g, chest, last); return { c: a.c, ...g }; },
    // a starting point worked out from the wanted elbow and wrist: the upper arm points at the elbow and its hinge faces the wrist
    seed: (s, chest, T, opt) => { const F = S.AF[s], k = sg[s], Sh = K.shoulder(s, T.E.clone().sub(K.joint('upperarm' + s))), u = T.E.clone().sub(Sh).normalize(), f = T.W.clone().sub(T.E).normalize(), n = new V().crossVectors(u, f).normalize(), b = (y, x) => new M4().makeBasis(x, y, new V().crossVectors(x, y)), qu = new Q().setFromRotationMatrix(b(u, n).multiply(b(F.u, F.hinge).transpose())), c = S.channels('upperarm' + s, qu, chest.q), bend = u.angleTo(f); let best = 1e9;
      for (const f4 of [-1.3, -0.8, -0.3, 0.3, 0.8, 1.3]) for (const w of [0, -1.2]) { const g = S.solveArm(s, chest, T, [c.x, k * c.z, k * c.tw, bend, f4, w, 0], { ...opt, calm: 1e6 }); if (g.c < best) { best = g.c; prev[s] = g.p; } } },
    // where the shoulder joint is for an upper arm pointing along world direction d
    shoulder: (s, d) => { const c = S.chestOf(); return rig.shoulderAt(s, d.clone().normalize().applyQuaternion(c.q.clone().invert())).applyMatrix4(c.m); },
    handle: s => { const m = rig.bones[rig.bi['hand' + s]], q = m.getWorldQuaternion(new Q()); return { p: S.mark[s].c.clone().applyQuaternion(q).add(K.joint('hand' + s)), a: S.mark[s].ax.clone().applyQuaternion(q) }; },
    report: (p, extra = '') => { const P = rig.skinned(), a = S.armAngles('L'), b = S.armAngles('R'), l = S.legAngles('L'), r = S.legAngles('R'), c = centreOfMass(P, w), f = x => x.toFixed(0), dir = (m, n) => { const d = K.joint(n).sub(K.joint(m)); return f(Math.atan2(d.y, Math.hypot(d.x, d.z)) * D); };
      console.log(`  p ${p.toFixed(2)} lean ${f(K.line())} pelvis ${f(new V(0, 1, 0).applyQuaternion(S.worldOf('hips')).angleTo(Y) * D)} | above level: thigh ${dir('thighL', 'shinL')}/${dir('thighR', 'shinR')} shin ${dir('shinL', 'footL')}/${dir('shinR', 'footR')} arm ${dir('upperarmL', 'forearmL')}/${dir('upperarmR', 'forearmR')} fore ${dir('forearmL', 'handL')}/${dir('forearmR', 'handR')} | knee ${f(l.knee)}/${f(r.knee)} ankle ${f(l.ankle)}/${f(r.ankle)} elbow ${f(a.elbow)}/${f(b.elbow)} turn ${f(a.forearm)}/${f(b.forearm)} wrist ${f(a.wristFlex)},${f(a.wristSide)}/${f(b.wristFlex)},${f(b.wristSide)} | com ${c.toArray().map(x => x.toFixed(3))} low ${(P.reduce((m, y, i) => i % 3 === 1 ? Math.min(m, y) : m, 9) * 1000).toFixed(1)} ${extra}`); } };
  return K;
}
// a knee on the ground at (x, ground, 0) with the thigh turned `thigh` degrees back from upright and the foot resting on its toes behind
const kneel = (K, C) => { const G = { knee: 0.06, ank: 0.13 }, shin = K.ids(/^shin|^thigh/), foot = K.ids(/^(foot|toes)/); return { G,
  hip: thigh => { const up = Math.sqrt(K.len.thigh ** 2 - (C.knee - K.H('thighL').x) ** 2); return new V(0, G.knee + C.ground + up * Math.cos(thigh * R), up * Math.sin(-thigh * R)); },
  legs: (pose, sides, last) => { for (const s of sides) { const l = K.len.shin * 0.9995, kn = new V(sg[s] * C.knee, G.knee + C.ground, 0), dx = sg[s] * (C.foot - C.knee), dy = G.ank + (C.footGround ?? C.ground) - kn.y, an = new V(kn.x + dx, kn.y + dy, -Math.sqrt(l ** 2 - dx * dx - dy * dy)); K.S.leg(s, pose, an, kn.clone().add(new V(0, 0, 0.5)), new Q().setFromAxisAngle(X, (90 + C.plantar) * R), last); } },
  settle: s => { const P = K.rig.skinned(), one = ids => ids.filter(i => K.rig.names[K.rig.dom[i]].endsWith(s)); G.knee += GAP + C.ground - low(P, one(shin)); G.ank += GAP + (C.footGround ?? C.ground) - low(P, one(foot)); } }; };
const blur = (a, w) => a.map((_, i) => { let s = 0, n = 0; for (let j = -w; j <= w; j++) { const k = i + j, e = a.length - 1, v = k < 0 ? 2 * a[0] - a[-k] : k > e ? 2 * a[e] - a[2 * e - k] : a[k], g = w + 1 - Math.abs(j); s += g * v; n += g; } return s / n; });
const arr = v => v.toArray();

const MAKE = {
  'russian-twist'() {
    const C = { lean: [-31,-31], curl: 12, turn: 36, thigh: 43, shin: -24, plantar: 18, spread: -1.5, head: 6, height: [0.42, 0.11], out: 0.35, fore: [0.11, -0.1], yaw: 70, tip: [38, 0], roll: 35, drop: 2, far0: 0, soft: 10, near: [1, 0, -0.3], far: [-0.2, -0.6, 1] };
    const K = kit('db32', () => handGrip('db32'), [15, 40]), { S, rig } = K, N = 41, seat = K.ids(/^(hips|thigh)/), half = []; let last = null, shift = 0; const ax = new V(0, -1, 0);
    const legs = pose => SIDES.forEach(s => K.leg(s, pose, -(90 + C.thigh), -(90 + C.shin), C.plantar, C.spread));
    const sit = u => { const a = u * u; let pose; for (let i = 0; i < 2; i++) { pose = K.leaning(lerp(...C.lean, u), C.curl, C.head, C.turn * Math.sin(u * Math.PI / 2)); } legs(pose); K.place(pose, new V()); K.root.y = GAP - low(rig.skinned(), seat); const h = K.at(K.hipJ, 'hips'); K.root.z = -h.z; K.place(pose); return pose; };
    const plate = (u, hip) => { const e = Math.sin(u * Math.PI / 2), a = 1 - Math.cos(u ** C.drop * Math.PI / 2); // plate centre relative to the hips, and its rotation
      return { c: new V(C.out * e, hip.y + lerp(...C.height, a), hip.z + lerp(...C.fore, e * e)), q: new Q().setFromAxisAngle(Y, C.yaw * e * R).multiply(new Q().setFromAxisAngle(X, -lerp(...C.tip, a) * R)).multiply(new Q().setFromAxisAngle(new V(0, 0, 1), -C.roll * ss(0, 0.6, u) * R)) }; };
    // solved twice: the first pass finds where the elbows can go, the second follows those paths smoothed, so no elbow jerks up or down
    let path = null; const smooth = E => { const at = (s, k) => k >= 0 ? E[s][k].clone() : E[s === 'L' ? 'R' : 'L'][-k].clone().multiply(new V(-1, 1, 1)), out = {}; for (const s of SIDES) { let line = Array.from({ length: 2 * N - 1 }, (_, i) => at(s, i - N + 1)); const c = ['x', 'y', 'z'].map(a => { let v = line.map(p => p[a]); for (let r = 0; r < 2; r++) v = blur(v, C.soft); return v; }); out[s] = line.map((_, i) => new V(c[0][i], c[1][i], c[2][i])).slice(N - 1); } return out; };
    for (let pass = 0; pass < 2; pass++) { const E1 = { L: [], R: [] }; half.length = 0; last = null; for (const s of SIDES) delete K.prev[s];
    for (let k = 0; k < N; k++) { const u = k / (N - 1), pose = sit(u); let cost = 0;
      const pl = plate(u, K.at(K.hipJ, 'hips')); for (const s of SIDES) { const c = new V(sg[s] * PLATE.x, 0, 0).applyQuaternion(pl.q).add(pl.c), Sh = K.joint('upperarm' + s), d = c.clone().sub(Sh); // near arm: elbow behind; far arm: across the front, elbow ahead of the belly
        const l1 = K.len.arm, l2 = K.len.fore + 0.07, l = Math.min(d.length(), l1 + l2 - 1e-4), n = d.clone().normalize(), a = (l1 * l1 - l2 * l2 + l * l) / (2 * l), w = ss(C.far0, 1, u), o = new V(sg[s] * 0.55, -1, -0.3).lerp(s === 'L' ? new V(...C.near) : new V(...C.far), w).applyQuaternion(S.chestOf().q); o.addScaledVector(n, -o.dot(n)).normalize();
        const E = path ? path[s][k] : Sh.clone().addScaledVector(n, a).addScaledVector(o, Math.sqrt(Math.max(0, l1 * l1 - a * a)));
        cost += K.solve(s, pose, { c, ax: ax.clone().applyQuaternion(pl.q), E }, { way: true, elbowW: path ? 0.01 : 0.03, wrist: [-35, 35], side: 26, twist: 9, calm: 20, axW: 0.4 }, last).c; }
      K.place(pose); for (const s of SIDES) E1[s].push(K.joint('forearm' + s)); const P = rig.skinned(), tz = seat.filter(i => P[i * 3 + 1] < 0.004).map(i => P[i * 3 + 2]), z0 = Math.min(...tz), z1 = Math.max(...tz);
      half.push({ pose, root: arr(K.root), plate: arr(pl.c), turn: [pl.q.x, pl.q.y, pl.q.z, pl.q.w] }); last = pose; if (pass && k % 8 === 0) K.report(u, `patch z ${z0.toFixed(3)} ${z1.toFixed(3)} cost ${cost.toFixed(1)}`); }
      path = smooth(E1); }
    // the other side is the mirror image; the table runs from the left side to the right side
    const flip = f => ({ ...mirrorFrame(f), plate: [-f.plate[0], f.plate[1], f.plate[2]], turn: [f.turn[0], -f.turn[1], -f.turn[2], f.turn[3]] });
    return { load: 0.065, frames: [...half.slice().reverse(), ...half.slice(1).map(flip)] };
  },

  'ab-wheel-rollout'() {
    const C = { m: { trunk: [35, 26, 15, 6, 2], thigh: [44, 38, 29, 18, 11], head: [47, 55, 67, 82, 92] }, elbow: [17, 26], curl: 10, knee: 0.118, foot: 0.09, plantar: 22, ground: 0.05, footGround: 0, x: WHEEL.x };
    const K = kit('db32', () => handGrip('db32')), { S, rig } = K, N = 41, f = Object.fromEntries(Object.entries(C.m).map(([k, v]) => [k, through(v)])), kn = kneel(K, C), frames = []; let last = null;
    for (let k = 0; k < N; k++) { const p = k / (N - 1), pose = K.leaning(90 - f.trunk(p), C.curl, 90 + f.head(p) - 47 - 20); let cost = 0;
      for (let i = 0; i < (k ? 4 : 15); i++) { K.hipTo(pose, kn.hip(-(90 - f.thigh(p)))); kn.legs(pose, SIDES, last); K.place(pose); kn.settle('L'); }
      // the wheel rolls on the floor as far ahead as nearly straight arms reach
      const Sh = K.joint('upperarmL'), kept = { ...K.prev }, reach = (z, final) => { Object.assign(K.prev, kept); if (!kept.L) delete K.prev.L; let c = 0; for (const s of final ? SIDES : ['L']) { const h = new V(sg[s] * C.x, WHEEL.R, z), E = new V(sg[s] * Sh.x, Sh.y, Sh.z).lerp(h, 0.46).add(new V(sg[s] * 0.18, 0, -0.02)), a = K.solve(s, pose, { c: h, ax: new V(sg[s], 0, 0), E }, { way: true, elbowW: 0.05, wrist: [-35, 45], side: 28, twist: 9.5, calm: 20 }, last); c += a.c; } if (final) return c; K.place(pose); return S.armAngles('L').elbow; };
      const z = bisect(z => reach(z) - lerp(...C.elbow, p), k ? frames[k - 1].z[0] - 0.01 : Sh.z, k ? frames[k - 1].z[0] + 0.05 : Sh.z + 0.35, 14); cost = reach(z, true);
      K.place(pose); last = pose; frames.push({ pose, root: arr(K.root), z: [z] }); if (k % 8 === 0) K.report(p, `wheel ${z.toFixed(3)} cost ${cost.toFixed(1)} chest ${(low(rig.skinned(), K.ids(/^(chest|spine|hips)$/)) * 1000).toFixed(0)} face ${(low(rig.skinned(), K.ids(/^(head|neck)$/)) * 1000).toFixed(0)}`); }
    return { pad: C.ground, frames };
  },

  'dead-bug'() {
    const C = { thigh: [96, 174], shin: [-14, -2], arm: [103, 9], fore: [92, 0], still: [103, 92], plantar: 12, spread: 0, curl: 2, head: -91, wide: 13 };
    const K = kit(null, flatHands, [15, 40]), { S, rig } = K, N = 41, frames = [], back = K.ids(/^(hips|spine|chest|upperarm|neck)/), up = K.ids(/^(chest|upperarm)/), hp = K.ids(/^(hips|spine)$/), head = K.ids(/^head/); let last = null;
    const legs = (pose, g) => { K.leg('R', pose, -(270 - C.thigh[0]), -(90 + C.shin[0]), C.plantar, C.spread); K.leg('L', pose, -(270 - lerp(...C.thigh, g)), -(90 + lerp(...C.shin, g)), C.plantar, C.spread); return pose; }, leg = p => 1 - (1 - p) ** 1.4;
    let tilts = Array(N).fill(0), nods = Array(N).fill(25);
    const dir = a => new V(0, Math.sin(a * R), -Math.cos(a * R)); // from pointing at the head end (0) through straight up (90)
    const arms = (pose, p) => { let c = 0; for (const s of SIDES) { const u = dir(s === 'R' ? lerp(...C.arm, p) : C.still[0]), fo = dir(s === 'R' ? lerp(...C.fore, p) : C.still[1]); u.x = sg[s] * Math.sin(C.wide * R); const Sh = K.shoulder(s, u), E = Sh.clone().addScaledVector(u.normalize(), K.len.arm), W = E.clone().addScaledVector(fo, K.len.fore);
      c += K.solve(s, pose, { W, q: K.handQ(s, fo, new V(-sg[s], 0, 0)), E }, { elbowW: 0.01, wrist: [-30, 30], wristW: 40, sideW: 25, twist: 9.5, calm: 30 }, last).c; } K.place(pose, new V()); return c; };
    const at = (k, t) => { const p = k / (N - 1), pose = legs(K.trunk(-90 - t, C.curl, C.head, 0, nods[k]), leg(p)); K.place(pose, new V()); return [pose, arms(pose, p)]; };
    // the back lies flat: the pelvis is tipped until the buttocks and the upper back both rest on the floor, whatever the limbs do; the head rests too
    for (let pass = 0; pass < 2; pass++) { let t = tilts[0]; for (let k = 0; k < N; k += 4) { for (let i = 0; i < 5; i++) { at(k, t); const P = rig.skinned(); t -= (low(P, hp) - low(P, up)) / 0.4 * D; } tilts[k] = t; } for (let k = 0; k < N; k++) if (k % 4) tilts[k] = lerp(tilts[k - k % 4], tilts[k - k % 4 + 4], (k % 4) / 4); tilts = blur(tilts, 4);
      for (let k = 0; k < N; k += 4) nods[k] = bisect(h => { nods[k] = h; at(k, tilts[k]); const P = rig.skinned(); return low(P, head) - low(P, back); }, 0, 50, 12);
      for (let k = 0; k < N; k++) if (k % 4) nods[k] = lerp(nods[k - k % 4], nods[k - k % 4 + 4], (k % 4) / 4); nods = blur(nods, 2); }
    console.log('  tilt', tilts[0].toFixed(1), tilts[N - 1].toFixed(1), 'neck back', nods[0].toFixed(1), nods[N - 1].toFixed(1)); for (const s of SIDES) delete K.prev[s];
    for (let k = 0; k < N; k++) { const p = k / (N - 1), [pose, cost] = at(k, tilts[k]), h = K.at(K.hipJ, 'hips'); K.root.set(0, GAP - low(rig.skinned(), [...back, ...head]), -h.z); K.place(pose);
      last = pose; frames.push({ pose, root: arr(K.root) }); if (k % 8 === 0) { const P = rig.skinned(); K.report(p, `cost ${cost.toFixed(1)} heel ${(low(P, K.ids(/^(foot|toes|shin)L/)) * 1000).toFixed(0)} hand ${(low(P, K.ids(/^(forearm|hand|f\d\d)R/)) * 1000).toFixed(0)} hips ${(low(P, hp) * 1000).toFixed(1)} upper back ${(low(P, up) * 1000).toFixed(1)} head ${(low(P, head) * 1000).toFixed(1)}`); } }
    return { frames };
  },

  'sit-up'() {
    const C = { m: { line: [0, 10, 26, 43, 58], curl: [-3, 15, 26, 31, 32], head: [-88, -62, -38, -18, -4] }, foot: [0.12, 0.52], knee: 0.14, out: 6,
      tip: [0.083, 1.752, 0.052], fingers: [-0.22, 0.74, -0.63], palm: [-0.85, -0.1, -0.35], elbow: [0.34, -0.6, 0.72] };
    const K = kit(null, templeHands), { S, rig, H } = K, N = 41, body = K.ids(/^(hips|spine|chest|upperarm|neck|head|thigh)/), foot = K.ids(/^(foot|toes)/), headIds = K.ids(/^head/), trunkIds = K.ids(/^(hips|spine|chest)/);
    const curl = through(C.m.curl), line = through(C.m.line), at0 = h => { const p = K.leaning(-90, C.m.curl[0], C.m.head[0], 0, h); K.place(p, new V()); const P = rig.skinned(); return low(P, headIds) - low(P, trunkIds); };
    const rest = bisect(at0, 0, 50, 16); console.log('  neck leaning back at the start', rest.toFixed(1)); const head = through(C.m.head), frames = []; let last = null, ank = 0.09;
    // the hand in the head's own (modelled) frame: middle fingertip on the temple
    const tipLen = (s => { const h = H('hand' + s), t = rig.T[rig.bi['f33' + s]]; return t.distanceTo(h) * 0.985; })('L'), F = new V(...C.fingers).normalize(), W0 = new V(...C.tip).addScaledVector(F, -tipLen), mir = v => new V(-v.x, v.y, v.z);
    let push = 0; const hands = (pose, last) => { let c = 0; const qh = S.worldOf('head'); for (const s of SIDES) { const m = v => s === 'L' ? v.clone() : mir(v), W = K.at(m(W0.clone().add(new V(push, 0, 0))), 'head'), q = qh.clone().multiply(K.handQ(s, m(F), m(new V(...C.palm)))), u = m(new V(...C.elbow)).applyQuaternion(S.worldOf('chest')), Sh = K.shoulder(s, u); c += K.solve(s, pose, { W, q, E: Sh.addScaledVector(u.normalize(), K.len.arm) }, { elbowW: 0.05, wrist: [-45, 45], wristW: 30, sideW: 20, side: 28, twist: 9.5, calm: 25 }, last).c; } return c; };
    for (let k = 0; k < N; k++) { const p = k / (N - 1), pose = K.leaning(-90 + line(p), curl(p), head(p), 0, rest * (1 - ss(0, 0.45, p))); K.place(pose, new V());
      const legs = () => { for (const s of SIDES) S.leg(s, pose, new V(sg[s] * C.foot[0], ank, C.foot[1]), new V(sg[s] * C.knee, 3, 0.3), new Q().setFromAxisAngle(Y, sg[s] * C.out * R), last); };
      let cost = 0; for (let i = 0; i < 4; i++) { const h = K.at(K.hipJ, 'hips'); K.root.add(new V(0, GAP - low(rig.skinned(), body), -h.z)); K.place(pose); legs(); K.place(pose); ank += GAP - low(rig.skinned(), foot); if (i === 2) { cost = hands(pose, last); K.place(pose); } }
      if (k === 0) { // slide the hands sideways until the fingertips just touch the head
        const idx = rig.d.idx, tri = [], isHead = new Uint8Array(rig.d.nv); headIds.forEach(i => { isHead[i] = 1; }); for (let t = 0; t < idx.length; t += 3) if (isHead[idx[t]] && isHead[idx[t + 1]] && isHead[idx[t + 2]]) tri.push(idx[t], idx[t + 1], idx[t + 2]); const fing = K.ids(/^(hand|f\d\d)L$/);
        const gap = x => { push = x; hands(pose, last); K.place(pose); const P = rig.skinned(), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(tri.slice()); const b = new MeshBVH(g), ix = g.index.array, v = new V(); let m = 9; for (const i of fing) { v.fromArray(P, i * 3); const h = b.closestPointToPoint(v, {}, 0, 0.08); if (!h) continue; m = Math.min(m, (b.raycast(new THREE.Ray(v.clone(), Y), THREE.DoubleSide).length % 2 ? -1 : 1) * h.distance); } return m; };
        let x = -0.04, g = gap(x); for (let i = 0; i < 60 && g < 0.0006; i++) { x += Math.max(0.0003, Math.min(0.004, 0.0006 - g)); g = gap(x); } console.log('  hands moved out', (x * 1000).toFixed(1), 'gap mm', (g * 1000).toFixed(2)); cost = hands(pose, last); K.place(pose); }
      last = pose; frames.push({ pose, root: arr(K.root) }); if (k % 5 === 0) { const P = rig.skinned(), tz = body.filter(i => P[i * 3 + 1] < 0.004).map(i => P[i * 3 + 2]); K.report(p, `cost ${cost.toFixed(1)} patch ${Math.min(...tz).toFixed(2)} ${Math.max(...tz).toFixed(2)} ankles ${ank.toFixed(3)}`); } }
    // the padded bar rests on both insteps
    const r = 0.035, z = C.foot[1] + 0.075, P = rig.skinned(); let y = 0; for (const i of foot) { const d = P[i * 3 + 2] - z; if (Math.abs(d) < r) y = Math.max(y, P[i * 3 + 1] + Math.sqrt(r * r - d * d)); }
    return { bar: { p: [0, y + GAP, z], r, half: 0.26 }, frames };
  },

  'side-plank'() {
    const C = { slope: 12, trunk: 2.5, toe: 4, knee: 4, kneeTop: 14, lift: 3, elbow: -0.035, breath: [0, 0.6], legZ: -0.04, fist: [0.12, -1, 0], stack: 0.0008 };
    const K = kit('bar28', rig => ({ L: HIP_HAND.L, R: handGrip('bar28').R }), [30, 60]), { S, rig, H } = K, N = 9, Z = new V(0, 0, 1), frames = [], armR = K.ids(/^(forearm|upperarm)R$/), handR = K.ids(/^(hand|f\d\d)R$/), ft = s => K.ids(new RegExp(`^(foot|toes)${s}$`)), FR = ft('R'), FL = ft('L');
    // the body lies on its right side: turned a quarter about the line of sight, head to the figure's right, facing the viewer
    let slope = C.slope, eY = 0.04, wY = 0.05, aR = new V(1.2, 0.05, 0), gapL = 0.09, last = null, cost = 0; const legL = K.len.thigh + K.len.shin;
    const body = b => { const pose = K.trunk(0, 0, 0); pose.hips = { x: 0, z: (90 - slope - C.trunk) * R }; pose.neck = { z: C.trunk * 0 * R }; K.place(pose, new V()); const Sh = K.joint('upperarmR'), E = new V(Sh.x, Sh.y - Math.sqrt(K.len.arm ** 2 - C.elbow ** 2), Sh.z); K.root.set(-E.x, eY - E.y, -E.z); K.place(pose); return pose; };
    const legs = pose => { const qF = new Q().setFromAxisAngle(Z, (90 - slope) * R); for (const s of ['R', 'L']) { const Hp = H('thigh' + s).clone().applyMatrix4(S.skin('hips')), d = Math.sqrt(K.len.thigh ** 2 + K.len.shin ** 2 + 2 * K.len.thigh * K.len.shin * Math.cos((s === 'L' ? C.kneeTop : C.knee) * R)); const y = s === 'R' ? aR.y : aR.y + gapL; const an = new V(Hp.x + Math.sqrt(d * d - (y - Hp.y) ** 2 - C.legZ ** 2), y, Hp.z + C.legZ - 0.02); S.leg(s, pose, an, Hp.clone().add(new V(0.45, s === 'L' ? C.lift : 0, 3)), s === 'L' ? qF.clone().multiply(new Q().setFromAxisAngle(Y, C.toe * R)) : qF, last); } };
    const arms = pose => { const Sh = K.joint('upperarmR'), E = new V(Sh.x, eY, Sh.z + C.elbow), f = new V(...C.fist), F = new V(0, wY - eY, 1).normalize(); let c = K.solve('R', pose, { W: E.clone().addScaledVector(F, K.len.fore), q: K.handQ('R', F, new V(1, 0, 0)), E }, { elbowW: 0.004, wrist: [-30, 30], wristW: 40, sideW: 30, twist: 9.5 }, last).c;
      const qh = S.worldOf('hips'), W = K.at(new V(...HIP_PLACE.at).add(new V(0.0035, 0, 0)), 'hips'); c += K.solve('L', pose, { W, q: qh.clone().multiply(new Q(...HIP_PLACE.q)), E: Sh.clone().add(new V(0.15, 0.6, -0.1)) }, { elbowW: 0.4, wrist: [-60, 40], wristW: 30, side: 28, twist: 9.5 }, last).c; return c; };
    for (let k = 0; k < N; k++) { const b = k / (N - 1); rig.blades = lerp(...C.breath, b); let pose;
      for (let i = 0; i < (k ? 6 : 30); i++) { pose = body(b); legs(pose); cost = arms(pose); K.place(pose); const P = rig.skinned(); eY += GAP - low(P, armR); wY += GAP - low(P, handR); aR.y += GAP - low(P, FR);
        // top foot rests on the lower one
        const top = new Map(); let g = 9; for (const i of FR) { const key = Math.round(P[i * 3] * 125) + ',' + Math.round(P[i * 3 + 2] * 125); top.set(key, Math.max(top.get(key) ?? -9, P[i * 3 + 1])); } for (const i of FL) { const key = Math.round(P[i * 3] * 125) + ',' + Math.round(P[i * 3 + 2] * 125), y = top.get(key); if (y !== undefined) g = Math.min(g, P[i * 3 + 1] - y); } gapL += C.stack - g;
        const an = K.joint('footR'), hp = K.joint('thighR'); slope += 0.6 * (Math.asin((hp.y - an.y) / hp.distanceTo(an)) * D - slope); }
      last = pose; frames.push({ pose, root: arr(K.root), blades: [rig.blades] }); if (k % 4 === 0) { const j = K.joint, sl = (a, c) => (Math.atan2(c.y - a.y, c.x - a.x) * D).toFixed(1); K.report(b, `cost ${cost.toFixed(1)} slope ${slope.toFixed(1)} trunk ${sl(j('chest'), j('hips'))} legR ${sl(j('thighR'), j('footR'))} legL ${sl(j('thighL'), j('footL'))} arm ${sl(j('upperarmR'), j('forearmR'))} foot gap ${gapL.toFixed(3)} elbow z ${j('forearmR').z.toFixed(3)} hip low ${(low(rig.skinned(), K.ids(/^(hips|thigh)/)) * 1000).toFixed(0)}`); } }
    return { frames };
  },

  'bird-dog'() {
    const C = { trunk: [13.5, 14], curl: 2, thigh: [1, 90], shin: 97, head: [84, 88], knee: 0.106, foot: 0.095, plantar: 25, ground: 0, handX: 0.265, ahead: 0.045, handOut: 8, swivel: 45, arm: 2, fore: 5, footEnd: 25, sway: 0.0, elbowIn: 8 };
    // the elbow of a planted arm: on the circle round the shoulder-wrist line, turned `swivel` degrees outward from straight back
    const elbowAt = (s, Sh, W) => { const d = W.clone().sub(Sh), l = Math.min(d.length(), K.len.arm + K.len.fore - 1e-4), u = d.normalize(), c = (K.len.arm ** 2 - K.len.fore ** 2 + l * l) / (2 * l), h = Math.sqrt(Math.max(0, K.len.arm ** 2 - c * c)), o = new V(sg[s] * Math.sin(C.swivel * R), 0, -Math.cos(C.swivel * R)); o.addScaledVector(u, -o.dot(u)).normalize(); return Sh.clone().addScaledVector(u, c).addScaledVector(o, h); };
    const K = kit(null, rig => Object.fromEntries(SIDES.map(s => [s, floorHand(rig, s, FLOOR_HAND)])), [30, 65]), { S, rig, H } = K, N = 41, kn = kneel(K, C), handR = K.ids(/^(hand|f\d\d)R$/), frames = [], W = new V(C.handX, 0.05, 0.4); let last = null, start = null, qS;
    const flat = s => { const m = sg[s], p = new V(m * FLOOR_HAND.down[0], ...FLOOR_HAND.down.slice(1)).normalize(), f = new V(m * FLOOR_HAND.forward[0], ...FLOOR_HAND.forward.slice(1)); f.addScaledVector(p, -f.dot(p)).normalize(); const F = new V(m * Math.sin(C.handOut * R), 0, Math.cos(C.handOut * R)), b = (u, v) => new M4().makeBasis(u, v, new V().crossVectors(u, v)); return new Q().setFromRotationMatrix(b(new V(0, -1, 0), F).multiply(b(p, f).transpose())); };
    const planted = { elbowW: 0.004, wrist: [-94, 10], wristW: 400, calm: 20, twist: 14.5, side: 29, sideW: 25 };
    for (let k = 0; k < N; k++) { const p = k / (N - 1), g = p, sway = C.sway * ss(0, 0.3, p), pose = K.leaning(90 - lerp(...C.trunk, g), C.curl, lerp(...C.head, g)); let cost = 0;
      for (let i = 0; i < (k ? 4 : 15); i++) { K.hipTo(pose, kn.hip(C.thigh[0]).add(new V(sway, 0, 0))); kn.legs(pose, k ? ['L'] : SIDES, last); K.place(pose); kn.settle('L'); }
      if (!k) start = structuredClone(pose); else { const pel = pose.hips.x / R, e = { thighR: { x: (C.thigh[1] - pel) * R, z: 0, tw: 0 }, shinR: { x: (C.shin - C.thigh[1]) * R, z: 0, tw: 0 }, footR: { x: C.footEnd * R, z: 0, tw: 0 } }; for (const n in e) pose[n] = Object.fromEntries(['x', 'z', 'tw'].map(c => [c, lerp(start[n][c] + (n === 'thighR' && c === 'x' ? start.hips.x - pose.hips.x : 0), e[n][c], g) + (n === 'shinR' && c === 'x' ? 10 * R * Math.sin(Math.PI * g) : 0)])); K.place(pose); }
      if (!k) W.z = K.joint('upperarmR').z + C.ahead;
      for (let i = 0; i < (k ? 3 : 10); i++) { const Sh = K.joint('upperarmR'), T = new V(-W.x, W.y, W.z), a = K.solve('R', pose, { W: T, q: flat('R'), E: elbowAt('R', Sh, T) }, planted, last); cost = a.c; K.place(pose); if (i < 2 || !k) W.y += GAP - low(rig.skinned(), handR); }
      { // the reaching arm: from the planted hand forward and up, the elbow leading a little less than the hand
        const Sh = K.joint('upperarmL'); if (!k) { const T = W.clone(); K.solve('L', pose, { W: T, q: flat('L'), E: elbowAt('L', Sh, T) }, planted, last); K.place(pose); const a = K.joint('upperarmL'), b = K.joint('forearmL'), c = K.joint('handL'), an = (u, v) => [Math.atan2(v.y - u.y, v.z - u.z) * D, Math.asin((v.x - u.x) / u.distanceTo(v)) * D]; C.a0 = an(a, b); C.f0 = an(b, c); qS = flat('L'); }
        else { const lead = 24 * Math.sin(Math.PI * Math.min(1, g * 1.0)) ** 1, A = lerp(C.a0[0], C.arm, g), Fo = lerp(C.f0[0], C.fore, g) + lead, vec = (e, o) => new V(Math.sin(o * R), Math.sin(e * R) * Math.cos(o * R), Math.cos(e * R) * Math.cos(o * R)), u = vec(A, lerp(C.a0[1], 3, g)), f = vec(Fo, lerp(C.f0[1], -3, g)), S0 = K.shoulder('L', u), E = S0.clone().addScaledVector(u, K.len.arm), T = E.clone().addScaledVector(f, K.len.fore), q = qS.clone().slerp(K.handQ('L', f, new V(-1, -0.25, 0)), ss(0, 0.75, g));
          cost += K.solve('L', pose, { W: T, q, E }, { ...planted, elbowW: 0.01, wristW: 200, wrist: [-94, 40], calm: 15 }, last).c; } K.place(pose); }
      last = pose; frames.push({ pose, root: arr(K.root) }); if (k % 5 === 0) { const P = rig.skinned(); K.report(p, `cost ${cost.toFixed(1)} handL ${(low(P, K.ids(/^(hand|f\d\d)L$/)) * 1000).toFixed(0)} footR ${(low(P, K.ids(/^(foot|toes|shin)R$/)) * 1000).toFixed(0)} wrist ${W.toArray().map(x => x.toFixed(3))}`); } }
    return { frames };
  },
};
const only = process.argv[2];
for (const [id, make] of Object.entries(MAKE)) { if (only && only !== id) continue; console.log(id); const T = make(); fs.mkdirSync(`src/exercises/${id}`, { recursive: true });
  fs.writeFileSync(`src/exercises/${id}/table.js`, table('T', 'tools/solve-core.mjs', T).replace('One rep from the top (frames[0]) to the bottom (last frame)', 'From the start of the movement (frames[0]) to its end (last frame)')); }
