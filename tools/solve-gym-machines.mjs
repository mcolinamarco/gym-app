// Makes table.js for the seated press, fly, abduction, adduction and hack squat machines. Usage: node tools/solve-gym-machines.mjs [exercise id]
// Numbers under `m` are measured from the coach clips: one camera and a left-right mirrored body fitted to MediaPipe
// landmarks (sources and error bars in the project's NOTES). lean = trunk back from upright; thigh and shin = angle from
// straight down, + forward; splay = how far the leg is turned out about a vertical line through the hip; elev and plane =
// upper arm from hanging and round the body (0 out to the side, 90 forward, negative behind); wrist = [out from the
// shoulder joint, up the trunk, forward of it] in metres. Lists run from the start of the rep to its turn.
// How the machine moves (the arc of a lever, a turning arm, a sled on a rail) is worked out here from those points.
import fs from 'fs';
import * as THREE from 'three';
import { makeRig, solver, part, low, table, V, Q, M4, R, D } from './press-solver.mjs';
import { handGrip } from '../src/core/hand-grip.js';
import { blades } from '../src/core/shoulder-blades.js';
import '../src/core/press-grip.js';
const X = new V(1, 0, 0), Y = new V(0, 1, 0), K = 41, CURL = 0.55, cx = { L: 1, R: -1 };
const at = (list, p) => { if (!Array.isArray(list)) return list; const f = p * (list.length - 1), i = Math.min(list.length - 2, Math.floor(f)); return list[i] + (list[i + 1] - list[i]) * (f - i); };
const at3 = (list, p) => new V(...[0, 1, 2].map(k => at(list.map(a => a[k]), p)));
const blur = (a, w) => a.map((_, i) => { let s = 0, n = 0; for (let j = -w; j <= w; j++) { const k = i + j, e = a.length - 1, v = k < 0 ? 2 * a[0] - a[-k] : k > e ? 2 * a[e] - a[2 * e - k] : a[k], g = w + 1 - Math.abs(j); s += g * v; n += g; } return s / n; });
const smoothV = (l, w) => { const c = ['x', 'y', 'z'].map(k => blur(l.map(v => v[k]), w)); return l.map((_, i) => new V(c[0][i], c[1][i], c[2][i])); };
const mir = (s, v) => new V(cx[s] * v.x, v.y, v.z);

export const SET = {
  'machine-chest-press': { grip: 'bar28press', m: { lean: 15, thigh: 103, shin: 5, splay: 21, elev: [85, 89, 92], plane: [-42, 5, 62], wrist: [[.19, -.06, .06], [.185, 0, .25], [.175, .01, .51]] },
    move: 'lever', pivot: { y: 0.025 }, nudge: [[0, 0, 0], [0, 0.01, 0.055]], axis: [1, 0, 0], blade: [8, -8], floor: 0.05, foot: 14,
    pads: [{ name: 'seat', normal: 88, w: 0.36, thick: 0.07, span: [-0.17, 0.2], skin: '^(hips|thigh)' }, { name: 'back pad', normal: 15, w: 0.26, thick: 0.07, span: [0.08, 0.62], skin: '^(hips|spine|chest)' }] },
  'machine-shoulder-press': { grip: 'bar28press', m: { lean: 26, thigh: 96, shin: -14, splay: 18, elev: [45, 93, 160], plane: [-32, 28, 25], wrist: [[.135, -.02, .08], [.145, .27, .13], [.125, .53, .10]] },
    move: 'lever', soft: .4, pivot: { y: 'start' }, nudge: [[.03, .035, .02], [.02, .035, .01]], elbowW: .05, axis: [.87, 0, -.45], blade: [0, 0], foot: 16,
    pads: [{ name: 'seat', normal: 85, w: 0.36, thick: 0.07, span: [-0.17, 0.2], skin: '^(hips|thigh)' }, { name: 'back pad', normal: 26, w: 0.28, thick: 0.07, span: [0.08, 0.62], skin: '^(hips|spine|chest)' }] },
  'pec-deck-fly': { grip: 'db32', m: { lean: 5, thigh: 77, shin: -28, splay: 28, elev: [82, 78, 78], plane: [-13, 45, 100], wrist: [[.55, -.03, -.02], [.4, -.07, .42], [-.15, -.07, .57]] },
    move: 'swing', half: 0.05, r: 0.641, pz: 0.025, turn: [-9, 0], elbowW: 0.07, wristW: 7, axis: [0, -1, 0], blade: [10, -10], foot: 26,
    pads: [{ name: 'seat', normal: 96, w: 0.32, thick: 0.07, span: [-0.17, 0.13], skin: '^(hips|thigh)' }, { name: 'back pad', normal: 5, w: 0.24, thick: 0.07, span: [0.1, 0.6], skin: '^(hips|spine|chest)' }] },
  'reverse-pec-deck': { grip: 'db32', m: { lean: -11, thigh: 59, shin: -31, splay: 22, elev: [103, 100, 97], plane: [71, 30, -14], wrist: [[.17, .13, .5], [.44, .1, .28], [.53, .08, -.12]] },
    move: 'swing', half: 0.38, r: 0.642, pz: 0.02,  elbowW: 0.07, wristW: 7, axis: [0, -1, 0], blade: [-8, 10], foot: 20,
    pads: [{ name: 'seat', normal: 104, w: 0.3, thick: 0.07, span: [-0.17, 0.1], skin: '^(hips|thigh)' }, { name: 'chest pad', normal: 169, w: 0.22, thick: 0.08, span: [0.14, 0.46], skin: '^(hips|spine|chest)' }] },
  'hip-abduction-machine': { grip: 'handle29', m: { lean: 21, thigh: 98, shin: 15, splay: [10, 41], elev: 33, plane: -9, wrist: [.15, -.5, -.09] },
    move: 'legs', axis: [.25, -.35, -.9], blade: [0, 0], rest: 0.1, foot: 0, pitch: 6,
    pads: [{ name: 'seat', normal: 86, w: 0.34, thick: 0.07, span: [-0.17, 0.16], skin: '^(hips|thigh)' }, { name: 'back pad', normal: 21, w: 0.3, thick: 0.07, span: [0.08, 0.66], skin: '^(hips|spine|chest)' }] },
  'hip-adduction-machine': { grip: 'handle29', m: { lean: 22, thigh: 100, shin: 18, splay: [45, 5], elev: 33, plane: -20, wrist: [.15, -.5, -.09] },
    move: 'legs', inner: true, axis: [.25, -.35, -.9], blade: [0, 0], rest: 0.1, foot: 0, pitch: 6,
    pads: [{ name: 'seat', normal: 86, w: 0.34, thick: 0.07, span: [-0.17, 0.16], skin: '^(hips|thigh)' }, { name: 'back pad', normal: 22, w: 0.3, thick: 0.07, span: [0.08, 0.66], skin: '^(hips|spine|chest)' }] },
  'hack-squat': { grip: 'handle29', m: { lean: 42, hip: [23, 118], knee: [10, 135], kneeOut: [.14, .28], elev: 66, plane: 42, wrist: [.08, .15, .16] },
    move: 'sled', rail: 45, plate: 40, feet: 0.17, foot: 12, axis: [.1, .1, 1], blade: [0, 0],
    pads: [{ name: 'back pad', normal: 42, w: 0.34, thick: 0.07, span: [0.0, 0.62], skin: '^(hips|spine|chest)' }] },
};

function solve(id) {
  const C = SET[id], m = C.m, rig = makeRig(); blades(rig); const S = solver(rig, C.grip), grip = handGrip(C.grip), H = S.H, nv = rig.d.nv, dom = i => rig.names[rig.dom[i]];
  const mid = n => H(n + 'L').clone().add(H(n + 'R')).multiplyScalar(.5), hipJ = mid('thigh'), shJ = mid('upperarm'), l1 = H('shinL').distanceTo(H('thighL')), l2 = H('footL').distanceTo(H('shinL')), la = H('forearmL').distanceTo(H('upperarmL'));
  const place = (p, root, b = 0) => { rig.blades = b; rig.apply(p, CURL, grip); rig.root.position.copy(root); rig.root.updateMatrixWorld(true); };
  const bl = p => C.blade[0] + (C.blade[1] - C.blade[0]) * p, hipNow = () => hipJ.clone().applyMatrix4(S.skin('hips'));
  // 1. trunk: turned as one piece, adjusted until the hip-to-shoulder line has the measured lean; the head stays nearer upright
  const trunk = () => { let a = -m.lean; const make = () => ({ hips: { x: a * R }, spine: { x: 0 }, chest: { x: 0 }, neck: { x: -a * (C.look ?? 0.35) * R }, head: { x: -a * (C.look ?? 0.35) * R } });
    for (let i = 0; i < 6; i++) { place(make(), new V()); const A = shJ.clone().applyMatrix4(S.skin('chest')), B = hipNow(); a += -m.lean - Math.atan2(A.z - B.z, A.y - B.y) * D; } return make(); };
  const base = trunk(), poses = Array.from({ length: K }, () => structuredClone(base)); place(base, new V()); const root0 = hipNow().negate(); // hips' middle at the origin
  const roots = poses.map(() => root0.clone()), hx = H('thighL').x, legDir = a => new V(0, -Math.cos(a * R), Math.sin(a * R)), footQ = (s, out, pitch = 0) => new Q().setFromAxisAngle(Y, cx[s] * out * R).multiply(new Q().setFromAxisAngle(X, -pitch * R));
  const T = {}; let legs = [], prev = null;
  // 2. legs
  if (C.move !== 'sled') poses.forEach((pose, k) => { const w = at(m.splay, k / (K - 1)), turn = new Q().setFromAxisAngle(Y, w * R), ank = legDir(m.thigh).multiplyScalar(l1).addScaledVector(legDir(m.shin), l2).applyQuaternion(turn).add(new V(hx, 0, 0)), kn = legDir(m.thigh).multiplyScalar(l1).applyQuaternion(turn).add(new V(hx, 0, 0));
    place(pose, roots[k]); for (const s of ['L', 'R']) S.leg(s, pose, mir(s, ank), mir(s, kn), footQ(s, C.move === 'legs' ? w : C.foot, C.pitch ?? 0), prev); prev = pose; legs.push(w); });
  else { // the feet stay on the plate and the sled slides on its rail: hip and knee follow. Even steps of knee bend.
    const th = m.hip[0] + m.lean, ank = legDir(th).multiplyScalar(l1).addScaledVector(legDir(th - m.knee[0]), l2).setX(C.feet), dir = new V(0, -Math.sin(C.rail * R), Math.cos(C.rail * R)); // the way down
    const hipToAnk = u => ank.clone().sub(dir.clone().multiplyScalar(u)).sub(new V(hx, 0, 0)).length(), knee = u => 180 - Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + l2 * l2 - hipToAnk(u) ** 2) / (2 * l1 * l2)))) * D;
    const k0 = knee(0), slide = Array.from({ length: K }, (_, k) => { if (!k) return 0; const want = k0 + (m.knee[1] - k0) * k / (K - 1); let a = 0, b = 1; for (let i = 0; i < 40; i++) { const u = (a + b) / 2; knee(u) < want ? a = u : b = u; } return a; });
    T.slide = slide; T.railDir = dir.toArray();
    let aims = []; const step = turn => poses.forEach((pose, k) => { if (!turn) roots[k].addScaledVector(dir, slide[k]); place(pose, roots[k]); const h = hipNow(); const want = at(m.kneeOut, k / (K - 1)), leg = x => { for (const s of ['L', 'R']) S.leg(s, pose, mir(s, ank), new V(cx[s] * x, h.y + 1, h.z + 1), footQ(s, C.foot, C.plate), prev); };
      const kneeX = x => { leg(x); place(pose, roots[k]); return new V().setFromMatrixPosition(rig.bones[rig.bi.shinL].matrixWorld).x; }; if (turn) { leg(aims[k]); prev = pose; return; } let a = -1.5, b = 3; for (let i = 0; i < 22; i++) { const x = (a + b) / 2; kneeX(x) < want ? a = x : b = x; } aims[k] = a; leg(a); prev = pose; });
    step(0); const k1 = 8; for (let k = 0; k < k1; k++) aims[k] = aims[k1]; aims = blur(aims, 8); prev = null; step(1); } // a nearly straight leg says little about where the knee points, so the first part follows the rest
  const skin = k => { place(poses[k], roots[k], bl(k / (K - 1))); return rig.skinned(); }, some = [0, 10, 20, 30, 40];
  // 3. everything onto the floor (or its foot plate)
  const feet = part(rig, /^(foot|toes)/); let lift;
  if (C.move === 'sled') { const n = new V(0, Math.cos(C.plate * R), -Math.sin(C.plate * R)), P = skin(0); let lo = 9, c = new V(), z0 = 9, z1 = -9, t = new V(0, Math.sin(C.plate * R), Math.cos(C.plate * R)); for (const i of feet) { const q = new V(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); lo = Math.min(lo, q.dot(n)); z0 = Math.min(z0, q.dot(t)); z1 = Math.max(z1, q.dot(t)); }
    c.addScaledVector(n, lo - 0.0006).addScaledVector(t, (z0 + z1) / 2); T.plate = { p: c, n, t }; const lows = low(skin(K - 1), [...Array(nv).keys()]), heel = c.y - t.y * 0.24; lift = 0.06 - Math.min(lows, heel); }
  else lift = (C.move === 'legs' ? C.rest + 0.02 : C.floor ?? 0) + 0.0004 - low(skin(0), feet);
  roots.forEach(r => { r.y += lift; }); if (T.plate) T.plate.p.y += lift;
  const hip0 = new V(0, lift, 0); T.hip = hip0.toArray(); T.floor = C.floor ?? 0;
  // 4. pads against the skin, in the frame that moves with them
  const slideOf = k => T.slide ? new V(...T.railDir).multiplyScalar(T.slide[k]) : new V();
  let skins; const shells = () => some.map(k => { const P = skin(k), d = slideOf(k); for (let i = 0; i < nv; i++) { P[i * 3 + 1] -= d.y; P[i * 3 + 2] -= d.z; } return P; }); skins = shells();
  const lay = (p, n, t, o, side = X) => { let lo = 9; const re = new RegExp(p.skin); for (const P of p.first ? [skins[0]] : skins) for (let i = 0; i < nv; i++) { if (!re.test(dom(i))) continue; const q = new V(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]).sub(o), u = q.dot(t); if (Math.abs(q.dot(side)) > p.w / 2 + 0.004 || u < p.span[0] - 0.004 || u > p.span[1] + 0.004) continue; lo = Math.min(lo, q.dot(n)); }
    return { name: p.name, c: o.clone().addScaledVector(t, (p.span[0] + p.span[1]) / 2).addScaledVector(n, lo + 0.0004 - p.thick / 2).toArray(), half: [p.w / 2, p.thick / 2, (p.span[1] - p.span[0]) / 2], n: n.toArray(), t: t.toArray(), x: side.toArray() }; };
  if (C.move === 'legs') { // knee pads and foot rests turn with the leg about a vertical line through the hip: laid once, in the first pose
    T.pivot = { L: [hx, 0, 0], R: [-hx, 0, 0] }; T.turn = legs.map(w => (w - legs[0]) * R); const P = skins[0]; T.rest = {}; T.knee = {};
    for (const s of ['L', 'R']) { const y = new Q().setFromAxisAngle(Y, cx[s] * legs[0] * R), t = legDir(m.thigh).applyQuaternion(y), n = X.clone().multiplyScalar(C.inner ? cx[s] : -cx[s]).applyQuaternion(y), side = new V().crossVectors(t, n).normalize(); // side: up across the pad
      T.knee[s] = lay({ name: 'knee pad ' + s, w: 0.15, thick: 0.06, span: [l1 * 0.73, l1 * 0.99], skin: `^(thigh|shin)${s}`, first: true }, n, t, hip0.clone().add(new V(cx[s] * hx, 0, 0)), side);
      const q = footQ(s, legs[0], C.pitch), fn = Y.clone().applyQuaternion(q), ft = new V(0, 0, 1).applyQuaternion(q), fx = X.clone().applyQuaternion(q), a = H('footL').clone(); place(poses[0], roots[0]); const an = new V().setFromMatrixPosition(rig.bones[rig.bi['foot' + s]].matrixWorld);
      T.rest[s] = lay({ name: 'foot rest ' + s, w: 0.12, thick: 0.024, span: [-0.04, 0.12], skin: `^(foot|toes)${s}`, first: true }, fn, ft, an, fx); } }
  // (inner: the pads sit between the knees, for the adduction machine)
  // 5. handles: from the measured wrist to the middle of the grip, then on to the path the machine allows
  const reach = S.mark.L.c.length() * (C.reach ?? 0.9), rows = [], up = new V(0, Math.cos(m.lean * R), -Math.sin(m.lean * R)), fw = new V(0, -up.z, up.y), dirArm = (el, pl) => new V().addScaledVector(up, -Math.cos(el * R)).addScaledVector(fw, Math.sin(el * R) * Math.sin(pl * R)).addScaledVector(X, Math.sin(el * R) * Math.cos(pl * R));
  const still = C.move === 'legs' || C.move === 'sled', wr = p => Array.isArray(m.wrist[0]) ? at3(m.wrist, p) : new V(...m.wrist);
  const armAt = (k, p) => { place(poses[k], roots[k], bl(p)); const chest = S.chestOf(), u = dirArm(at(m.elev, p), at(m.plane, p)), sh = rig.shoulderAt('L', u.clone().applyQuaternion(chest.q.clone().invert())).applyMatrix4(chest.m), sh0 = new V(H('upperarmL').x, 0, 0).add(new V(0, ...shJ.clone().applyMatrix4(S.skin('chest')).toArray().slice(1))), E = sh.clone().addScaledVector(u, la), w = wr(p), W = sh0.addScaledVector(X, w.x).addScaledVector(up, w.y).addScaledVector(fw, w.z); return { chest, sh, E, W, c: W.clone().addScaledVector(W.clone().sub(E).normalize(), reach) }; };
  const way = k => { const p = k / (K - 1); return p + (C.soft ?? 0) * p * (1 - p); }; // soft: smaller lever steps near the end, where the arm is almost straight and a little travel is a lot of elbow bend
  let hs; const marks = [0, .5, 1].map(p => armAt(Math.round(p * (K - 1)), p));
  if (C.move === 'lever') { const a = marks[0].c.clone(), b = marks[2].c.clone(); a.add(new V(...(C.nudge?.[0] ?? [0, 0, 0]))); b.add(new V(...(C.nudge?.[1] ?? [0, 0, 0]))); const py = C.pivot.y === 'start' ? a.y + (C.pivot.dy ?? 0) : C.pivot.y, pz = (b.z ** 2 - a.z ** 2 + (b.y - py) ** 2 - (a.y - py) ** 2) / (2 * (b.z - a.z)), r = Math.hypot(a.y - py, a.z - pz), an = v => Math.atan2(v.z - pz, v.y - py), a0 = an(a), a1 = an(b);
    T.lever = { p: [0, py, pz], r, angles: Array.from({ length: K }, (_, k) => a0 + (a1 - a0) * way(k)) }; hs = T.lever.angles.map((g, k) => new V(a.x + (b.x - a.x) * k / (K - 1), py + r * Math.cos(g), pz + r * Math.sin(g))); const x = (a.x + b.x) / 2; hs.forEach(h => { h.x = x; }); // the grip stays the same distance apart, as on the machine filmed
    console.log(id, 'pivot', py.toFixed(2), pz.toFixed(2), 'arm', r.toFixed(2), 'turn', ((a1 - a0) * D).toFixed(0), 'the measured middle is', ((Math.hypot(marks[1].c.y - py, marks[1].c.z - pz) - r) * 1000).toFixed(0), 'mm off the arc, grip', x.toFixed(3)); }
  else if (C.move === 'swing') { // handles hang from arms that turn about a vertical line; same machine for fly and reverse fly
    const px = C.px ?? H('upperarmL').x - 0.01, c = marks.map(o => o.c), z0 = marks[0].sh.z * 0 + shJ.clone().applyMatrix4((place(poses[0], roots[0]), S.skin('chest'))).z + (C.pz ?? 0.01), r = C.r ?? Math.hypot(c[2].x - px, c[2].z - z0), y = (c[0].y + c[1].y + c[2].y) / 3, ang = v => Math.atan2(v.z - z0, v.x - px) * D, a = C.turn ?? [ang(c[0]), ang(c[2])];
    // stop where the hands are as far apart as filmed at the closed end
    const shut = Math.acos((C.half - px) / r) * D; if (id === 'pec-deck-fly') a[1] = shut; else a[0] = shut;
    T.swing = { p: [px, y, z0], r, angles: Array.from({ length: K }, (_, k) => (a[0] + (a[1] - a[0]) * k / (K - 1)) * R) }; hs = T.swing.angles.map(g => new V(px + r * Math.cos(g), y, z0 + r * Math.sin(g))); console.log(id, 'turn', a.map(x => x.toFixed(0)).join(' > '), 'radius', r.toFixed(3), 'measured', c.map(v => v.toArray().map(x => x.toFixed(2)).join(',')).join(' | '), 'height', y.toFixed(2)); }
  else hs = poses.map((_, k) => marks[0].c.clone().add(new V(...(C.nudge ?? [0, 0, 0]))).add(slideOf(k)));
  // 6. arms as real joints: hand on the handle, elbow where it was measured
  const ax = new V(...C.axis).normalize(), axT = still && C.move === 'sled' ? new V(ax.x, 0, 0).addScaledVector(up, ax.y).addScaledVector(fw, ax.z) : ax, axAt = k => T.lever ? axT.clone().applyAxisAngle(X, T.lever.angles[k] - T.lever.angles[0]) : axT, opt = { elbowW: C.elbowW ?? 0.03, wrist: C.wrist ?? [-35, 30], wristW: C.wristW ?? 14, sideW: 14, side: 26, way: true, calm: 25 }, E = poses.map((_, k) => armAt(k, way(k)).E), Es = smoothV(E, 6), sol = { L: [], R: [] }, ch = [];
  const run = back => { const o = { L: [], R: [] }; let sum = 0; for (let i = 0; i < K; i++) { const k = back ? K - 1 - i : i; place(poses[k], roots[k], bl(k / (K - 1))); ch[k] = S.chestOf(); for (const s of ['L', 'R']) { const r = still && i ? { ...o[s][back ? k + 1 : k - 1] } : S.solveArm(s, ch[k], { c: mir(s, hs[k]), ax: mir(s, axAt(k)), E: mir(s, Es[k]) }, i ? o[s][back ? k + 1 : k - 1].p : null, opt); o[s][k] = r; sum += r.c; } } return { o, sum }; };
  const A = run(false), B = still ? A : run(true), best = (A.sum <= B.sum ? A : B).o;
  if (!still) for (let n = 0; n < 4; n++) for (const s of ['L', 'R']) { for (let k = 1; k < K; k++) best[s][k].p = best[s][k].p.map((a, i) => { const b = best[s][k - 1].p[i]; return b + Math.atan2(Math.sin(a - b), Math.cos(a - b)); }); const c = best[s][0].p.map((_, i) => blur(best[s].map(o => o.p[i]), 5)); for (let k = 0; k < K; k++) { place(poses[k], roots[k], bl(k / (K - 1))); best[s][k] = S.solveArm(s, ch[k], { c: mir(s, hs[k]), ax: mir(s, axAt(k)), E: mir(s, Es[k]) }, c.map(a => a[k]), { ...opt, calm: 2 }); } }
  const frames = poses.map((pose, k) => { place(pose, roots[k], bl(k / (K - 1))); const fr = { pose, root: roots[k].toArray(), bl: [bl(k / (K - 1))] }; for (const s of ['L', 'R']) { const a = S.arm(s, best[s][k].p, ch[k], best[s][k].near); S.setArm(s, pose, a, ch[k], k ? poses[k - 1] : null); fr['h' + s] = mir(s, hs[k]).toArray(); fr['a' + s] = mir(s, axAt(k)).toArray(); }
    fr.go = [T.lever ? T.lever.angles[k] : T.swing ? T.swing.angles[k] : T.turn ? T.turn[k] : T.slide[k]]; return fr; });
  // 7. seat, back pad and cushions, now that the arms are where they belong: they shape the shoulders and the back
  skins = shells();
  T.pads = C.pads.map(p => { const n = new V(0, Math.sin(p.normal * R), Math.cos(p.normal * R)), t = p.name === 'seat' ? new V(0, -n.z, n.y) : new V(0, Math.abs(n.z), -Math.sign(n.z) * n.y); return lay(p, n, t, hip0); });
  if (C.move === 'sled') { const up = new V(0, Math.cos(m.lean * R), -Math.sin(m.lean * R)), fw = new V(0, -up.z, up.y); place(poses[0], roots[0]); const sh = shJ.clone().applyMatrix4(S.skin('chest')); // cushions on the shoulders
    T.pads.push(...['L', 'R'].map(s => { const tilt = -0.32 * cx[s], n = up.clone().negate().applyAxisAngle(fw, tilt), side = X.clone().applyAxisAngle(fw, tilt); return lay({ name: 'shoulder pad ' + s, w: 0.1, thick: 0.08, span: [-0.07, 0.1], skin: '^(chest|spine|neck|upperarm)' }, n, fw, sh.clone().add(new V(cx[s] * 0.135, 0, 0)), side); })); }
  for (const k of some) { place(poses[k], roots[k], frames[k].bl[0]); const jo = n => new V().setFromMatrixPosition(rig.bones[rig.bi[n]].matrixWorld), sh = jo('upperarmL'), el = jo('forearmL'), w = jo('handL'), u = el.clone().sub(sh).normalize(), h = hipNow(), th = jo('shinL').sub(jo('thighL')), sn = jo('footL').sub(jo('shinL')), a = S.armAngles('L'), g = S.legAngles('L'), p = way(k), hipBend = Math.atan2(th.z, -th.y) * D - m.lean;
    (T.got ??= []).push(0); console.log(`  ${p.toFixed(2)} elev ${(Math.acos(-u.dot(up)) * D).toFixed(0)}/${at(m.elev, p).toFixed(0)} plane ${(Math.atan2(u.dot(fw), u.x) * D).toFixed(0)}/${at(m.plane, p).toFixed(0)} elbow ${(u.angleTo(w.clone().sub(el)) * D).toFixed(0)} forearm ${a.forearm.toFixed(0)} wrist ${a.wristFlex.toFixed(0)} ${a.wristSide.toFixed(0)} | hand ${frames[k].hL.map(x => x.toFixed(2))} sh ${sh.toArray().map(x => x.toFixed(2))} | hip ${hipBend.toFixed(0)} knee ${(th.angleTo(sn) * D).toFixed(0)} kneeX ${jo('shinL').x.toFixed(2)} ankle ${g.ankle.toFixed(0)} turn ${g.hipTurn.toFixed(0)} hipY ${h.y.toFixed(2)} cost ${best.L[k].c.toFixed(0)}`); }
  delete T.got; if (T.plate) T.plate = Object.fromEntries(Object.entries(T.plate).map(([k, v]) => [k, v.toArray()]));
  fs.mkdirSync(`src/exercises/${id}`, { recursive: true }); fs.writeFileSync(`src/exercises/${id}/table.js`, table('T', 'tools/solve-gym-machines.mjs', { ...T, frames }).replace('from the top (frames[0]) to the bottom (last frame)', 'from its start (frames[0]) to its turn (last frame)'));
}
for (const id of Object.keys(SET)) if (!process.argv[2] || process.argv[2] === id) solve(id);
