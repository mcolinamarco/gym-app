// Moves an exercise from an earlier version of the body onto the current one, keeping what was approved.
//   Trunk, legs and feet: the skin stays where it was in the earlier version (contacts and balance carry over).
//   Arms: solved again as real joints (src/core/anatomy.js) - the elbow only bends, the forearm turns, the wrist
//   bends a little - so that the hands hold the same things in the same places.
// Usage: node tools/fit-body.mjs <checkout of the earlier version> <exercise id>
// Settings per exercise are in tools/fit-settings.mjs. Writes src/exercises/<id>/table.js.
import * as THREE from 'three';
import fs from 'fs';
import path from 'path';
import { pathToFileURL } from 'url';
import { Rig, decode } from '../src/core/rig.js';
import { META, BODY } from '../src/core/body_c.js';
import { handGrip, gripMarker } from '../src/core/hand-grip.js';
import { armFrame, armAngles } from '../src/core/anatomy.js';
import { SETTINGS } from './fit-settings.mjs';
const V = THREE.Vector3, Q = THREE.Quaternion, M4 = THREE.Matrix4, R = Math.PI / 180;
const oldRoot = path.resolve(process.argv[2]), id = process.argv[3], cfg = SETTINGS[id];
const imp = p => import(pathToFileURL(path.join(oldRoot, p)));
const O3 = await imp('node_modules/three/build/three.module.js');
const old = await imp('src/core/rig.js'), oldBody = await imp('src/core/body_c.js');
const oldEx = (await (await imp('src/exercises/index.js')).EXERCISES.find(e => e.id === id).load()).default;
const o = new old.Rig(oldBody.META, old.decode(oldBody.META, oldBody.BODY), { legacyHands: !!oldEx.legacyHands });
const inst = oldEx.create(o, new O3.MeshBasicMaterial());
const rig = new Rig(META, decode(META, BODY)), N = rig.neutral, H = n => rig.H[rig.bi[n]];
const grip = Object.assign({}, ...Object.entries(cfg.hands).filter(([, h]) => h.grip).map(([s, h]) => handGrip(h.grip, s)));
for (const [s, h] of Object.entries(cfg.hands)) if (h.open) grip[s] = h.open[s];
const curl = oldEx.curl;

// skin matrix of a bone in the earlier version: takes modelled coordinates to the world
o.names.forEach((n, i) => { o.bones[i].userData.inv = o.skeleton.boneInverses[i]; });
const skin = n => new M4().fromArray(new O3.Matrix4().multiplyMatrices(o.bones[o.bi[n]].matrixWorld, o.bones[o.bi[n]].userData.inv).elements);
const rot = m => new Q().setFromRotationMatrix(m), at = (m, p) => p.clone().applyMatrix4(m);

// ---- pose channels ----
const X = new V(1, 0, 0), Z = new V(0, 0, 1), par = n => rig.names[rig.parent[rig.bi[n]]];
// { x, z, tw } of bone n so that its world rotation (relative to the modelled pose) is q, given its parent's
function channels(n, q, qp, prev) {
  const Np = N[par(n)], W = Np.clone().multiply(qp.clone().invert()).multiply(q).multiply(N[n].clone().invert()); // = worldR * twist about the neutral direction
  const d = rig.restDir(n).applyQuaternion(N[n]), t = d.clone().applyQuaternion(W), r = Math.hypot(d.x, d.y), best = [];
  const a0 = Math.atan2(d.y, d.x), c = Math.acos(Math.max(-1, Math.min(1, t.x / r)));
  for (const k of [1, -1]) { let z = k * c - a0; z = Math.atan2(Math.sin(z), Math.cos(z)); const dz = d.clone().applyAxisAngle(Z, z); let x = Math.atan2(t.z, t.y) - Math.atan2(dz.z, dz.y); x = Math.atan2(Math.sin(x), Math.cos(x));
    const S = new Q().setFromAxisAngle(X, x).multiply(new Q().setFromAxisAngle(Z, z)), res = S.invert().multiply(W); let tw = 2 * Math.atan2(res.x * d.x + res.y * d.y + res.z * d.z, res.w); tw = Math.atan2(Math.sin(tw), Math.cos(tw));
    best.push({ x, z, tw }); }
  const cost = b => prev ? Math.abs(b.x - prev.x) + Math.abs(b.z - prev.z) : Math.abs(b.x) + Math.abs(b.z);
  const b = best.sort((a, b) => cost(a) - cost(b))[0];
  if (prev) for (const k of ['x', 'z', 'tw']) while (Math.abs(b[k] - prev[k]) > Math.PI) b[k] += b[k] < prev[k] ? 2 * Math.PI : -2 * Math.PI;
  return b;
}
const minimal = (q, dir, to) => new Q().setFromUnitVectors(dir.clone().applyQuaternion(q), to.clone().normalize()).multiply(q);

// ---- arms ----
const AF = { L: armFrame(rig, 'L'), R: armFrame(rig, 'R') }, markers = {};
for (const s of ['L', 'R']) if (cfg.hands[s].grip) { const m = gripMarker(rig, s, cfg.hands[s].grip); markers[s] = { c: m.position.clone(), ax: X.clone().applyQuaternion(m.quaternion) }; m.removeFromParent(); }
// p = [upper arm x, z, turn; elbow bend from straight; forearm turn; wrist flex; wrist side], radians
function arm(s, p, chest) {
  const F = AF[s], k = s === 'L' ? 1 : -1, n = 'upperarm' + s;
  const qu = chest.q.clone().multiply(N[par(n)].clone().invert()).multiply(new Q().setFromAxisAngle(X, p[0])).multiply(new Q().setFromAxisAngle(Z, k * p[1])).multiply(N[n]).multiply(new Q().setFromAxisAngle(F.u, k * p[2]));
  const qf = qu.clone().multiply(new Q().setFromAxisAngle(F.hinge, p[3] - F.bend0)).multiply(new Q().setFromAxisAngle(F.f, k * p[4]));
  const qh = qf.clone().multiply(new Q().setFromAxisAngle(F.flexAx, p[5])).multiply(new Q().setFromAxisAngle(F.sideAx, p[6]));
  const S = at(chest.m, rig.shoulderAt(s, F.u.clone().applyQuaternion(chest.q.clone().invert().multiply(qu)))), E = H('forearm' + s).clone().sub(H('upperarm' + s)).applyQuaternion(qu).add(S), Wr = H('hand' + s).clone().sub(H('forearm' + s)).applyQuaternion(qf).add(E);
  return { qu, qf, qh, S, E, W: Wr };
}
const soft = (v, lo, hi, w) => (v < lo ? v - lo : v > hi ? v - hi : 0) / w;
function residuals(s, p, chest, T, prev, h) {
  const a = arm(s, p, chest), r = [], d = (v, w) => r.push(v.x / w, v.y / w, v.z / w);
  if (h.keep) { // the hand's skin stays where it was (on the hips, on the wall)
    const at0 = T.touch ? T.touch.clone().applyQuaternion(a.qh).add(a.W) : a.W; d(at0.clone().sub(T.W), h.keepPos ?? 0.001); const e = T.q.clone().invert().multiply(a.qh); if (e.w < 0) e.set(-e.x, -e.y, -e.z, -e.w); d(new V(e.x, e.y, e.z).multiplyScalar(2), (h.keepRot ?? 1) * R);
  } else {
    const M = markers[s], c = M.c.clone().applyQuaternion(a.qh).add(a.W), ax = M.ax.clone().applyQuaternion(a.qh);
    if (h.bar) { r.push((c.x - T.c.x) / (h.bar === 'x' ? 0.01 : 0.0003), (c.y - T.c.y) / 0.0003, (c.z - T.c.z) / (h.bar === 'z' ? 0.01 : 0.0003)); d(new V().crossVectors(ax, T.ax), 0.1 * R); }
    else { d(c.clone().sub(T.c), h.free ?? 0.03); d(new V().crossVectors(ax, T.ax), (h.level ?? 2) * R); }
  }
  // comfortable joints
  const fl = h.flex ?? [-35, 35]; r.push(p[5] / R / (h.flexW ?? 12), (p[6] / R - 3) / 8, soft(p[5] / R, ...fl, 1), soft(p[6] / R, -8, 20, 1), p[4] / R / 60, soft(p[4] / R, -60, 70, 1.5), soft(p[3] / R, h.bend?.[0] ?? 6, h.bend?.[1] ?? 145, 0.7), (p[2] / R - (h.turn ?? 0)) / 45);
  const eo = T.E.clone().add(new V(...(h.elbow ?? [0, 0, 0])).multiply(new V(s === 'L' ? 1 : -1, 1, 1))); d(a.E.clone().sub(eo), h.elbowW ?? 0.03);
  if (prev) for (let i = 0; i < 7; i++) r.push((p[i] - prev[i]) / R / (h.calm ?? 25));
  return r;
}
function solve(f, p0) {
  let p = p0.slice(), r = f(p), c = r.reduce((a, x) => a + x * x, 0), lam = 1e-2; const n = p.length;
  for (let it = 0; it < 200; it++) {
    const J = p.map((_, i) => { const q = p.slice(); q[i] += 1e-5; return f(q).map((x, k) => (x - r[k]) / 1e-5); });
    let moved = false;
    for (let t = 0; t < 12; t++) {
      const A = J.map((a, i) => [...J.map((b, j) => a.reduce((x, y, k) => x + y * b[k], 0) * (i === j ? 1 + lam : 1)), -a.reduce((x, y, k) => x + y * r[k], 0)]);
      for (let i = 0; i < n; i++) { let m = i; for (let j = i + 1; j < n; j++) if (Math.abs(A[j][i]) > Math.abs(A[m][i])) m = j; [A[i], A[m]] = [A[m], A[i]]; for (let j = 0; j < n; j++) if (j !== i) { const q = A[j][i] / A[i][i]; for (let k = i; k <= n; k++) A[j][k] -= q * A[i][k]; } }
      const q = p.map((x, i) => x + Math.max(-0.4, Math.min(0.4, A[i][n] / A[i][i]))), r2 = f(q), c2 = r2.reduce((a, x) => a + x * x, 0);
      if (c2 < c) { const gain = c - c2; p = q; r = r2; c = c2; lam = Math.max(1e-9, lam / 5); moved = gain > 1e-9 * c; break; }
      lam *= 4;
    }
    if (!moved) break;
  }
  return { p, c };
}

// ---- earlier version, frame by frame ----
const load = await imp(`src/exercises/${id}/table.js`), oldTable = Object.values(load)[0], K = cfg.frames ?? oldTable.frames.length;
const loop = !oldEx.tempo, times = [];
if (loop) for (let k = 0; k < K; k++) times.push(k / K * oldEx.length);
else { const [a, b] = oldEx.tempo, ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;   // time in the lowering phase at which the rep is p deep
  for (let k = 0; k < K; k++) { let lo = 0, hi = 1; for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; ease(m) < k / (K - 1) * (cfg.depth ?? 1) ? lo = m : hi = m; } times.push(a[1] + b[1] * Math.min(0.9999999, Math.max(1e-7, lo))); } }
let seat = 9, wallSpot; const legs = rig.names.length && Uint8Array.from({ length: rig.d.nv }, (_, i) => /^(thigh|shin|hips)/.test(rig.names[rig.dom[i]]));
const report = { arm: 0, foot: 0, ang: {} };
const footV = Object.fromEntries(['L', 'R'].map(s => [s, [...Array(rig.d.nv).keys()].filter(i => new RegExp(`^(${cfg.pin?.[s] === 'toes' ? '' : 'foot|'}toes)${s}$`).test(rig.names[rig.dom[i]]))]));   // skin that must stay on the floor (a dropped heel doesn't count)
const low = (P, s) => Math.min(...footV[s].map(i => P[i * 3 + 1]));
const handV = Object.fromEntries(['L', 'R'].map(s => [s, [...Array(rig.d.nv).keys()].filter(i => new RegExp(`^(hand|f\\d\\d)${s}$`).test(rig.names[rig.dom[i]]))]));
// hand skin for a solved arm (fingers as they are posed in the rig now)
const handSkin = (i, s, a) => { const b = rig.bones[rig.bi['hand' + s]], v = new V().fromBufferAttribute(rig.geo.attributes.position, i); rig.mesh.applyBoneTransform(i, v); v.applyMatrix4(rig.mesh.matrixWorld); return b.worldToLocal(v).applyQuaternion(a.qh).add(a.W); };
// the earlier version, read once; then every path is smoothed over neighbouring keyframes (the ends stay exactly put),
// so no joint changes speed abruptly part-way through a rep. Planted feet don't move, so smoothing leaves them planted.
const seen = times.map(t => { inst.update(t); o.root.updateMatrixWorld(true); const P = o.skinned(), S = {}; for (const n of o.names) { const m = skin(n), p = new V(), q = new Q(), h = H(n); p.copy(at(m, h)); q.copy(rot(m)); S[n] = { p, q }; }
  const src = {}, from = inst.poseAt(t); for (const n of ['hips', 'spine', 'chest', 'neck', 'head', 'toesL', 'toesR']) if (from[n]) src[n] = { x: 0, z: 0, tw: 0, ...from[n] };
  return { S, src, low: { L: low(P, 'L'), R: low(P, 'R') }, bar: inst.bar ? new V().copy(inst.bar.position) : null }; });
const sig = loop ? 0 : cfg.smooth ?? 2, span = Math.ceil(sig * 3), W8 = []; for (let i = -span; i <= span; i++) W8.push([i, sig ? Math.exp(-i * i / 2 / sig / sig) : 1]);
const mean = (k, get) => { const n = seen.length, end = k === 0 || k === n - 1; if (!sig || end) return get(seen[k]); let a = 0, w = 0; for (const [i, g] of W8) { const j = k + i, v = j < 0 ? 2 * get(seen[0]) - get(seen[-j]) : j >= n ? 2 * get(seen[n - 1]) - get(seen[2 * n - 2 - j]) : get(seen[j]); a += g * v; w += g; } return a / w; };
const smoothed = k => { const f = seen[k], v3 = get => new V(...['x', 'y', 'z'].map(c => mean(k, e => get(e)[c]))), S = {}, src = {};
  for (const n of o.names) { const q0 = f.S[n].q, q = new Q(...['x', 'y', 'z', 'w'].map(c => mean(k, e => e.S[n].q[c] * Math.sign(e.S[n].q.dot(q0) || 1)))).normalize(), p = v3(e => e.S[n].p); S[n] = new M4().makeTranslation(p.x, p.y, p.z).multiply(new M4().makeRotationFromQuaternion(q)).multiply(new M4().makeTranslation(-H(n).x, -H(n).y, -H(n).z)); }
  for (const n in f.src) src[n] = Object.fromEntries(['x', 'z', 'tw'].map(c => [c, mean(k, e => e.src[n][c])]));
  return { S, src, low: { L: mean(k, e => e.low.L), R: mean(k, e => e.low.R) }, bar: f.bar && v3(e => e.bar) }; };
// Near a straight knee a millimetre at the hip is degrees at the knee, so for exercises led by a planted leg the knee
// bend itself is smoothed and the hips ride up or down (a few mm) to match.
const ankleOf = (S, s, dy = 0) => { const q = rot(S['foot' + s]), pin = cfg.pin?.[s] ?? 'foot', A = pin === 'toes' ? at(S['toes' + s], H('toes' + s)).sub(H('toes' + s).clone().sub(H('foot' + s)).applyQuaternion(q)) : at(S['foot' + s], H('foot' + s)); A.y += dy; return A; };
const l1 = H('shinL').distanceTo(H('thighL')), l2 = H('footL').distanceTo(H('shinL'));
const kneeOf = S => { const L = Math.min(ankleOf(S, cfg.knee).distanceTo(at(S.hips, H('thigh' + cfg.knee))), (l1 + l2) * 0.9999); return Math.PI - Math.acos((l1 * l1 + l2 * l2 - L * L) / (2 * l1 * l2)); };
if (cfg.knee) seen.forEach(e => { const m = n => new M4().makeTranslation(e.S[n].p.x, e.S[n].p.y, e.S[n].p.z).multiply(new M4().makeRotationFromQuaternion(e.S[n].q)).multiply(new M4().makeTranslation(-H(n).x, -H(n).y, -H(n).z)); e.knee = kneeOf({ hips: m('hips'), ['foot' + cfg.knee]: m('foot' + cfg.knee), ['toes' + cfg.knee]: m('toes' + cfg.knee) }); });
const ride = (S, k) => { const want = mean(k, e => e.knee), L = Math.sqrt(l1 * l1 + l2 * l2 + 2 * l1 * l2 * Math.cos(want)), d = at(S.hips, H('thigh' + cfg.knee)).sub(ankleOf(S, cfg.knee)), dy = Math.sqrt(Math.max(0, L * L - d.x * d.x - d.z * d.z)) - d.y; report.ride = Math.max(report.ride ?? 0, Math.abs(dy));
  for (const n in S) if (!/^(foot|toes|shin)/.test(n) || cfg.pin[n.slice(-1)] === 'free') S[n].premultiply(new M4().makeTranslation(0, dy, 0)); return dy; };
const frames = []; let prevPose = null; const prevArm = {};
for (let k = 0; k < times.length; k++) {
  const { S, src, low: was, bar } = smoothed(k), pose = {}, hips = S.hips;
  if (cfg.knee) { const dy = ride(S, k); if (bar) bar.y += dy; }
  // trunk: the same rotations; the root makes the pelvis skin match
  for (const n of ['hips', 'spine', 'chest', 'neck', 'head']) if (src[n]) pose[n] = { ...src[n] };
  const dl = {};
  for (const s of ['L', 'R']) { dl[s] = 0; }
  let root;
  for (let pass = 0; pass < 3; pass++) {
    for (const s of ['L', 'R']) {
      const pin = cfg.pin?.[s] ?? 'foot', qF = rot(S['foot' + s]);
      // pinned toes stay planted and the foot keeps its tilt; otherwise the whole foot stays where it was
      const A = pin === 'toes' ? at(S['toes' + s], H('toes' + s)).sub(H('toes' + s).clone().sub(H('foot' + s)).applyQuaternion(qF)) : at(S['foot' + s], H('foot' + s)); A.y += dl[s];
      if (pin === 'free') { let up = rot(hips); for (const b of ['thigh', 'shin', 'foot']) { const q = rot(S[b + s]); pose[b + s] = channels(b + s, q, up, prevPose?.[b + s]); up = q; } if (src['toes' + s]) pose['toes' + s] = { ...src['toes' + s] }; continue; }
      const Hp = at(hips, H('thigh' + s)), Kn = at(S['thigh' + s], H('shin' + s));
      const d = A.clone().sub(Hp), L = Math.min(d.length(), (l1 + l2) * 0.99995); d.normalize(); const c = (l1 * l1 - l2 * l2 + L * L) / (2 * L), hgt = Math.sqrt(Math.max(0, l1 * l1 - c * c));
      const side = Kn.clone().sub(Hp); side.addScaledVector(d, -side.dot(d)).normalize(); const kn = Hp.clone().addScaledVector(d, c).addScaledVector(side, hgt), an = Hp.clone().addScaledVector(d, L);
      const qT = minimal(rot(S['thigh' + s]), rig.restDir('thigh' + s), kn.clone().sub(Hp)), qS = minimal(rot(S['shin' + s]), rig.restDir('shin' + s), an.sub(kn));
      const pv = n => prevPose?.[n]; const qh = rot(hips);
      pose['thigh' + s] = channels('thigh' + s, qT, qh, pv('thigh' + s)); pose['shin' + s] = channels('shin' + s, qS, qT, pv('shin' + s)); pose['foot' + s] = channels('foot' + s, qF, qS, pv('foot' + s));
      if (src['toes' + s]) pose['toes' + s] = { ...src['toes' + s] };
    }
    rig.apply(pose, curl, grip); const w = at(new M4().copy(rig.bones[0].matrixWorld).multiply(rig.skeleton.boneInverses[0]), H('hips')), g = at(hips, H('hips')); root = g.sub(w);
    rig.root.position.copy(root); rig.root.updateMatrixWorld(true); const P = rig.skinned();
    for (const s of ['L', 'R']) { const e = was[s] - low(P, s); if (pass === 2) report.foot = Math.max(report.foot, cfg.pin?.[s] === 'free' ? 0 : Math.abs(e)); if (cfg.pin?.[s] !== 'free') dl[s] += e; }
  }
  if (cfg.lap) { // the bar rests on the thighs: 1.6 mm above the highest skin under its pad (as before)
    const P = rig.skinned(), hits = y => { for (let i = 0; i < rig.d.nv; i++) if (legs[i] && Math.abs(P[i * 3]) < cfg.lap.half && Math.hypot(P[i * 3 + 1] - y, P[i * 3 + 2] - bar.z) < cfg.lap.r + 0.0016) return true; return false; };
    while (!hits(bar.y - 0.0002)) bar.y -= 0.0002;
  }
  if (cfg.seat) { const P = rig.skinned(); for (let i = 0; i < rig.d.nv; i++) if (Math.abs(P[i * 3]) < 0.15 && P[i * 3 + 2] < cfg.seat && !/^(foot|toes|hand|f\d)/.test(rig.names[rig.dom[i]])) seat = Math.min(seat, P[i * 3 + 1]); }
  // arms
  const cb = rig.bones[rig.bi.chest], chest = { q: cb.getWorldQuaternion(new Q()), m: new M4().copy(cb.matrixWorld).multiply(rig.skeleton.boneInverses[rig.bi.chest]) };
  const jobs = {};
  for (const s of ['L', 'R']) {
    const h = cfg.hands[s], T = { E: at(S['upperarm' + s], H('forearm' + s)), W: at(S['hand' + s], H('hand' + s)), q: rot(S['hand' + s]) };
    if (h.hip) { // on the pelvis (the right hand is the mirror image)
      const k = s === 'L' ? 1 : -1, p = h.hip, qh = rot(hips); T.q = qh.clone().multiply(new Q(p.q[0], k * p.q[1], k * p.q[2], p.q[3])); const HB = rig.bones[0]; T.W = at(new M4().copy(HB.matrixWorld).multiply(rig.skeleton.boneInverses[0]), new V(k * p.at[0], p.at[1], p.at[2])); }
    if (h.wall !== undefined) { // palm flat on the wall (which faces +x), fingers up and forward; it stays on one spot
      const F = AF[s], a = h.fingersUp * R, b = (x, y) => new M4().makeBasis(x, y, new V().crossVectors(x, y)); T.q = new Q().setFromRotationMatrix(b(new V(0, Math.sin(a), Math.cos(a)), new V(-1, 0, 0)).multiply(b(F.h, F.pn).transpose()));
      // the finger pads stay on one spot; the heel of the hand may lift off a little
      T.touch = H('f33' + s).clone().sub(H('hand' + s)); wallSpot ??= T.W.clone().add(T.touch.clone().applyQuaternion(T.q)).add(new V(0, ...h.shift)); T.W.set(h.wall + 0.01, wallSpot.y, wallSpot.z); }
    if (h.bar === 'x') { T.ax = X.clone().multiplyScalar(-1); if (s === 'R') T.ax.negate(); T.c = new V((s === 'L' ? 1 : -1) * h.gripX, bar.y, bar.z); }
    else if (h.bar === 'z') { T.ax = Z.clone(); T.c = new V((s === 'L' ? 1 : -1) * h.gripX, bar.y, bar.z); }
    else if (h.grip) { T.ax = new V(...(h.axis ?? [0, 0, 1])).normalize(); const M = markers[s]; T.c = M.c.clone().applyQuaternion(T.q).add(T.W); }
    if (T.ax) { const M = markers[s], cur = M.ax.clone().applyQuaternion(T.q); if (cur.dot(T.ax) < 0) T.ax.negate(); }
    jobs[s] = { h, T };
  }
  const run = (s, T, h) => { const f = p => residuals(s, p, chest, T, prevArm[s], h); const starts = prevArm[s] ? [prevArm[s]] : [[-0.1, 0, 0, 0.3, 0, 0, 0], [0.5, 0.4, -0.7, 1.6, -0.5, 0, 0], [0.5, 0.4, 0.7, 1.6, 0.5, 0, 0], [0, 0, 0.6, 0.3, 1, 0, 0], [0, 0, -0.6, 1.5, 1, 0, 0], [-0.8, 0.2, 0, 1, 0.5, 0, 0]].map(a => { a[0] -= (pose.hips?.x || 0); return a; });
    return starts.map(p => solve(f, p)).sort((a, b) => a.c - b.c)[0]; };
  if (cfg.barFree) { // the bar's height follows the arms: find the height where both arms are happiest
    const cost = y => ['L', 'R'].reduce((a, s) => { const { h, T } = jobs[s], t2 = { ...T, c: T.c.clone().setY(y) }; return a + run(s, t2, h).c; }, 0) + ((y - bar.y) / cfg.barFree) ** 2;
    let a = Math.max(cfg.barMin ?? 0, bar.y - 0.08), b = Math.max(a, bar.y + 0.05); for (let i = 0; i < 22; i++) { const m = a + (b - a) * 0.382, n = a + (b - a) * 0.618; cost(m) < cost(n) ? b = n : a = m; }
    bar.y = Math.max(cfg.barMin ?? 0, (a + b) / 2); for (const s of ['L', 'R']) jobs[s].T.c.y = bar.y;
  }
  for (const s of ['L', 'R']) {
    const { h, T } = jobs[s]; let sol = run(s, T, h);
    if (h.wall !== undefined) for (let k = 0; k < 4; k++) { // the hand rests on the wall: its nearest skin is 1 mm off it
      const a = arm(s, sol.p, chest); let lo = 9; for (const i of handV[s]) lo = Math.min(lo, handSkin(i, s, a).x); T.W.x += h.wall + 0.001 - lo; sol = run(s, T, h); }
    prevArm[s] = sol.p; const a = arm(s, sol.p, chest);
    pose['upperarm' + s] = channels('upperarm' + s, a.qu, chest.q, prevPose?.['upperarm' + s]); pose['forearm' + s] = channels('forearm' + s, a.qf, a.qu, prevPose?.['forearm' + s]); pose['hand' + s] = channels('hand' + s, a.qh, a.qf, prevPose?.['hand' + s]);
    const M = markers[s], miss = h.keep ? (T.touch ? T.touch.clone().applyQuaternion(a.qh).add(a.W) : a.W).distanceTo(T.W) : M.c.clone().applyQuaternion(a.qh).add(a.W).sub(T.c).multiply(new V(h.bar === 'x' ? 0 : 1, 1, h.bar === 'z' ? 0 : 1)).length(); report.arm = Math.max(report.arm, miss);
  }
  rig.apply(pose, curl, grip); for (const s of ['L', 'R']) { const a = armAngles(rig, s, AF[s]); for (const k in a) { const q = (report.ang[s + ' ' + k] ??= [1e9, -1e9]); q[0] = Math.min(q[0], a[k]); q[1] = Math.max(q[1], a[k]); } }
  prevPose = pose; const fr = { pose, root: root.toArray() }; if (bar) fr.bar = bar.toArray(); frames.push(fr);
}
const round = x => typeof x === 'number' ? +x.toFixed(5) : Array.isArray(x) ? x.map(round) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).filter(([k, v]) => !(['x', 'z', 'tw'].includes(k) && Math.abs(v) < 5e-6)).map(([k, v]) => [k, round(v)])) : x;
const extra = cfg.table ? cfg.table({ old: oldTable, inst, seat }) : Object.fromEntries(Object.entries(oldTable).filter(([k]) => k !== 'frames'));
const name = cfg.name ?? Object.keys(load)[0];
fs.writeFileSync(`src/exercises/${id}/table.js`, `// Made by tools/fit-body.mjs. ${loop ? 'One cycle' : 'One rep from the top (frames[0]) to the bottom (last frame)'}.\nexport const ${name} = ${JSON.stringify({ ...extra, frames: frames.map(round) })};\n`);
console.log(id, K, 'frames | hands off target', (report.arm * 1000).toFixed(1), 'mm | hips moved', ((report.ride ?? 0) * 1000).toFixed(1), 'mm | soles', (report.foot * 1000).toFixed(2), 'mm');
for (const [k, v] of Object.entries(report.ang)) if (!/wristTwist|offHinge/.test(k)) process.stdout.write(`${k} ${v[0].toFixed(0)}..${v[1].toFixed(0)} | `); console.log();
