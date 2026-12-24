// Building blocks for lying presses and push-ups: arms solved as real joints to put the hands on a bar, a dumbbell or
// the floor, legs placed from hip to ankle, and pose channels for a wanted bone direction. Same arm model as fit-body.mjs.
import * as THREE from 'three';
import { Rig, decode } from '../src/core/rig.js';
import { META, BODY } from '../src/core/body_c.js';
import { gripMarker } from '../src/core/hand-grip.js';
import { armFrame, armAngles, twistAbout } from '../src/core/anatomy.js';
import { legAngles } from './legs.mjs';
export const V = THREE.Vector3, Q = THREE.Quaternion, M4 = THREE.Matrix4, D = 180 / Math.PI, R = Math.PI / 180;
const X = new V(1, 0, 0), Z = new V(0, 0, 1);
export const makeRig = () => { const r = new Rig(META, decode(META, BODY)); r.smooth.from(45, 80); return r; };
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

export function solver(rig, gripName) {
  const N = rig.neutral, H = n => rig.H[rig.bi[n]], par = n => rig.names[rig.parent[rig.bi[n]]], AF = { L: armFrame(rig, 'L'), R: armFrame(rig, 'R') }, mark = {};
  if (gripName) for (const s of ['L', 'R']) { const m = gripMarker(rig, s, gripName); mark[s] = { c: m.position.clone(), ax: X.clone().applyQuaternion(m.quaternion) }; m.removeFromParent(); }
  const worldOf = n => rig.bones[rig.bi[n]].getWorldQuaternion(new Q()), skin = n => new M4().copy(rig.bones[rig.bi[n]].matrixWorld).multiply(rig.skeleton.boneInverses[rig.bi[n]]);
  // { x, z, tw } so that bone n gets world rotation q (relative to the modelled pose), its parent having qp
  function channels(n, q, qp, prev) {
    const W = N[par(n)].clone().multiply(qp.clone().invert()).multiply(q).multiply(N[n].clone().invert()), d = rig.restDir(n).applyQuaternion(N[n]), t = d.clone().applyQuaternion(W), r = Math.hypot(d.x, d.y), a0 = Math.atan2(d.y, d.x), c = Math.acos(Math.max(-1, Math.min(1, t.x / r)));
    const all = [1, -1].map(k => { const z = wrap(k * c - a0), dz = d.clone().applyAxisAngle(Z, z), x = wrap(Math.atan2(t.z, t.y) - Math.atan2(dz.z, dz.y)), res = new Q().setFromAxisAngle(X, x).multiply(new Q().setFromAxisAngle(Z, z)).invert().multiply(W); return { x, z, tw: wrap(2 * Math.atan2(res.x * d.x + res.y * d.y + res.z * d.z, res.w)) }; });
    const cost = b => prev ? Math.abs(wrap(b.x - prev.x)) + Math.abs(wrap(b.z - prev.z)) : Math.abs(b.x) + Math.abs(b.z), b = all.sort((a, b) => cost(a) - cost(b))[0];
    if (prev) for (const k of ['x', 'z', 'tw']) b[k] = prev[k] + wrap(b[k] - prev[k]);
    return b;
  }
  const minimal = (q, dir, to) => new Q().setFromUnitVectors(dir.clone().applyQuaternion(q), to.clone().normalize()).multiply(q);
  // near: a world rotation of the upper arm; p[0..2] are then small turns from it, which stay well behaved when the arm is level
  function arm(s, p, chest, near) {
    const F = AF[s], k = s === 'L' ? 1 : -1, n = 'upperarm' + s;
    const qu = near ? near.clone().multiply(new Q().setFromEuler(new THREE.Euler(p[0], p[1], p[2]))) : chest.q.clone().multiply(N[par(n)].clone().invert()).multiply(new Q().setFromAxisAngle(X, p[0])).multiply(new Q().setFromAxisAngle(Z, k * p[1])).multiply(N[n]).multiply(new Q().setFromAxisAngle(F.u, k * p[2]));
    const qf = qu.clone().multiply(new Q().setFromAxisAngle(F.hinge, p[3] - F.bend0)).multiply(new Q().setFromAxisAngle(F.f, k * p[4]));
    const qh = qf.clone().multiply(new Q().setFromAxisAngle(F.flexAx, p[5])).multiply(new Q().setFromAxisAngle(F.sideAx, p[6]));
    const S = rig.shoulderAt(s, F.u.clone().applyQuaternion(chest.q.clone().invert().multiply(qu))).applyMatrix4(chest.m), E = H('forearm' + s).clone().sub(H('upperarm' + s)).applyQuaternion(qu).add(S), W = H('hand' + s).clone().sub(H('forearm' + s)).applyQuaternion(qf).add(E);
    return { qu, qf, qh, S, E, W };
  }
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
  // T: { c, ax } the handle's centre and direction, or { W, q } the wrist and hand rotation; elbow: wanted elbow position.
  // opt.along: how far (m, soft) the hand may slide along the handle; opt.elbowW, opt.wrist [lo, hi] deg, opt.calm, opt.twist, opt.side (deg), opt.sideW
  // opt.axW: how far (deg, soft) the handle may turn from T.ax, for a rope that follows the hand
  // opt.way: T.ax points from the index finger to the little finger, so the hand can't hold the handle the other way round
  function solveArm(s, chest, T, prev, opt = {}) {
    const near = opt.near;
    const res = p => { const a = arm(s, p, chest, near), r = [], d = (v, w) => r.push(v.x / w, v.y / w, v.z / w);
      if (T.q) { d(a.W.clone().sub(T.W), 0.0003); const e = T.q.clone().invert().multiply(a.qh); if (e.w < 0) e.set(-e.x, -e.y, -e.z, -e.w); d(new V(e.x, e.y, e.z).multiplyScalar(2), 0.3 * R); }
      else { const x = mark[s].ax.clone().applyQuaternion(a.qh); d(mark[s].c.clone().applyQuaternion(a.qh).add(a.W).sub(T.c), 0.0003); d(new V().crossVectors(x, T.ax), (opt.axW ?? 0.1) * R); if (opt.way) r.push(Math.min(0, x.dot(T.ax)) * 1000); }
      const [lo, hi] = opt.wrist ?? [-35, 35]; r.push(p[5] / R / (opt.wristW ?? 12), (p[6] / R - 3) / (opt.sideW ?? 8), soft(p[5] / R, lo, hi, 1), soft(p[6] / R, opt.sideLo ?? -12, opt.side ?? 24, 1), p[4] / R / 60, soft(p[4] / R, -75, 78, 1.5), soft(p[3] / R, 5, 145, 0.7), near ? 0 : p[2] / R / 60);
      if (opt.twist) r.push(soft(twistAbout(new Q().setFromAxisAngle(AF[s].flexAx, p[5]).multiply(new Q().setFromAxisAngle(AF[s].sideAx, p[6])), AF[s].h) / R, -opt.twist, opt.twist, 0.5));
      if (T.E) d(a.E.clone().sub(T.E), opt.elbowW ?? 0.03); if (prev) for (let i = 0; i < 7; i++) r.push((p[i] - prev[i]) / R / (opt.calm ?? 40)); return r; };
    const starts = prev ? [prev] : []; if (!prev) for (const a of [-0.6, -1.2, -1.6]) for (const z of [0.3, 0.9]) for (const t of [-1, 0, 1]) for (const f of [-0.8, 0.8]) starts.push([a, z, t, 1.2, f, 0, 0]);
    return { ...starts.map(p => lm(res, p)).sort((a, b) => a.c - b.c)[0], near };
  }
  // leg from the posed pelvis to an ankle position, knee toward `aim`, foot rotation qF
  const l1 = H('shinL').distanceTo(H('thighL')), l2 = H('footL').distanceTo(H('shinL'));
  function leg(s, pose, ankle, aim, qF, prev) {
    const qh = worldOf('hips'), Hp = H('thigh' + s).clone().applyMatrix4(skin('hips')), d = ankle.clone().sub(Hp), L = Math.min(d.length(), (l1 + l2) * 0.9999); d.normalize(); const c = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - c * c)), side = aim.clone().sub(Hp); side.addScaledVector(d, -side.dot(d)).normalize();
    const kn = Hp.clone().addScaledVector(d, c).addScaledVector(side, h), an = Hp.clone().addScaledVector(d, L);
    // the shin hinges on the thigh: turn the thigh so its knee axis is square to the leg's plane
    const td = kn.clone().sub(Hp).normalize(), sd = an.clone().sub(kn).normalize(), ax = new V().crossVectors(td, sd).normalize(), rd = rig.restDir('thigh' + s), rs = rig.restDir('shin' + s), hinge = X.clone().addScaledVector(rs, -X.dot(rs)).normalize();
    const basis = (a, b) => { const y = a.clone().normalize(), x = b.clone().addScaledVector(y, -b.dot(y)).normalize(); return new M4().makeBasis(x, y, new V().crossVectors(x, y)); };
    const to = (dir, d2) => new Q().setFromRotationMatrix(basis(d2, ax).multiply(basis(dir, hinge).transpose()));
    const qT = to(rd, td), qS = minimal(qT, rs, sd); pose['thigh' + s] = channels('thigh' + s, qT, qh, prev?.['thigh' + s]); pose['shin' + s] = channels('shin' + s, qS, qT, prev?.['shin' + s]); pose['foot' + s] = channels('foot' + s, qF, qS, prev?.['foot' + s]);
  }
  const chestOf = () => ({ q: worldOf('chest'), m: skin('chest') });
  const setArm = (s, pose, a, chest, prev) => { pose['upperarm' + s] = channels('upperarm' + s, a.qu, chest.q, prev?.['upperarm' + s]); pose['forearm' + s] = channels('forearm' + s, a.qf, a.qu, prev?.['forearm' + s]); pose['hand' + s] = channels('hand' + s, a.qh, a.qf, prev?.['hand' + s]); };
  // sideways angle of the upper arm from the trunk (0 = at the side), in degrees
  const fromTrunk = s => { const u = rig.restDir('upperarm' + s).applyQuaternion(worldOf('upperarm' + s)), down = new V(0, -1, 0).applyQuaternion(worldOf('chest')); return u.angleTo(down) * D; };
  return { H, AF, mark, worldOf, skin, channels, arm, solveArm, leg, chestOf, setArm, fromTrunk, armAngles: s => armAngles(rig, s, AF[s]), legAngles: s => legAngles(rig, s) };
}
export const part = (rig, re) => [...Array(rig.d.nv).keys()].filter(i => re.test(rig.names[rig.dom[i]]));
export const low = (P, ids) => ids.reduce((m, i) => Math.min(m, P[i * 3 + 1]), 9);
export function bisect(f, a, b, n = 40) { let fa = f(a); for (let i = 0; i < n; i++) { const m = (a + b) / 2, v = f(m); if (Math.sign(v) === Math.sign(fa)) { a = m; fa = v; } else b = m; } return (a + b) / 2; }
const round = x => typeof x === 'number' ? +x.toFixed(5) : Array.isArray(x) ? x.map(round) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, round(v)])) : x;
export const table = (name, note, t) => `// Made by ${note}. One rep from the top (frames[0]) to the bottom (last frame).\nexport const ${name} = ${JSON.stringify(round(t))};\n`;
