// Builds the rep table of a standing barbell lift from measured keyframes.
//   Usage: node tools/standing/run.mjs <exercise id>     (settings: tools/standing/lifts.mjs)
// Given for each moment of the rep: trunk lean, knee bend, where the bar is. Worked out here:
//   legs    feet planted flat; the knee only hinges, in line with the toes; the hips travel forward or back until
//           the centre of mass of body and bar is over the chosen spot on the foot
//   arms    real joints (src/core/anatomy.js) with the solved grip closed round the bar
import * as THREE from 'three';
import { Rig, decode } from '../../src/core/rig.js';
import { META, BODY } from '../../src/core/body_c.js';
import { handGrip, gripMarker } from '../../src/core/hand-grip.js';
import '../../src/core/press-grip.js';
import '../../src/exercises/barbell-curl/grip.js';
import { armFrame, armAngles } from '../../src/core/anatomy.js';
import { bodyMass, centreOfMass } from '../contact.mjs';
const V = THREE.Vector3, Q = THREE.Quaternion, M4 = THREE.Matrix4, R = Math.PI / 180;
export const X = new V(1, 0, 0), Y = new V(0, 1, 0), Z = new V(0, 0, 1);
export const rig = new Rig(META, decode(META, BODY)), N = rig.neutral, H = n => rig.H[rig.bi[n]];
let GRIP;
const W = bodyMass(rig), CURL = 0.55;

// smooth curve through [p, value] keyframes, never overshooting them (monotone cubic); flat at both ends when `ends`
export function curve(keys, ends = false) {
  const n = keys.length, x = keys.map(k => k[0]), y = keys.map(k => k[1]); if (n === 1) return () => y[0];
  const d = [], m = []; for (let i = 0; i < n - 1; i++) d.push((y[i + 1] - y[i]) / (x[i + 1] - x[i]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? (ends ? 0 : d[0]) : i === n - 1 ? (ends ? 0 : d[n - 2]) : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
  return p => { let i = 0; while (i < n - 2 && p > x[i + 1]) i++; const h = x[i + 1] - x[i], t = Math.min(1, Math.max(0, (p - x[i]) / h)), a = t * t * (3 - 2 * t), b = t * (1 - t) * (1 - t), c = t * t * (1 - t); return y[i] * (1 - a) + y[i + 1] * a + h * (m[i] * b - m[i + 1] * c); };
}

const par = n => rig.names[rig.parent[rig.bi[n]]];
export function channels(n, q, qp, prev) { // pose channels { x, z, tw } that turn bone n to world rotation q (from the modelled pose)
  const Np = N[par(n)], w = Np.clone().multiply(qp.clone().invert()).multiply(q).multiply(N[n].clone().invert());
  const d = rig.restDir(n).applyQuaternion(N[n]), t = d.clone().applyQuaternion(w), r = Math.hypot(d.x, d.y), best = [], a0 = Math.atan2(d.y, d.x), c = Math.acos(Math.max(-1, Math.min(1, t.x / r)));
  for (const k of [1, -1]) { let z = k * c - a0; z = Math.atan2(Math.sin(z), Math.cos(z)); const dz = d.clone().applyAxisAngle(Z, z); let x = Math.atan2(t.z, t.y) - Math.atan2(dz.z, dz.y); x = Math.atan2(Math.sin(x), Math.cos(x));
    const S = new Q().setFromAxisAngle(X, x).multiply(new Q().setFromAxisAngle(Z, z)), e = S.invert().multiply(w); let tw = 2 * Math.atan2(e.x * d.x + e.y * d.y + e.z * d.z, e.w); tw = Math.atan2(Math.sin(tw), Math.cos(tw)); best.push({ x, z, tw }); }
  const cost = b => prev ? Math.abs(b.x - prev.x) + Math.abs(b.z - prev.z) : Math.abs(b.x) + Math.abs(b.z), b = best.sort((a, b) => cost(a) - cost(b))[0];
  if (prev) for (const k of ['x', 'z', 'tw']) while (Math.abs(b[k] - prev[k]) > Math.PI) b[k] += b[k] < prev[k] ? 2 * Math.PI : -2 * Math.PI;
  return b;
}
const basis = (d, ax) => { const x = ax.clone().addScaledVector(d, -ax.dot(d)).normalize(); return new M4().makeBasis(x, d, new V().crossVectors(x, d)); };
const turnTo = (d0, x0, d1, x1) => new Q().setFromRotationMatrix(basis(d1, x1).multiply(basis(d0, x0).transpose()));
export const L1 = H('shinL').distanceTo(H('thighL')), L2 = H('footL').distanceTo(H('shinL'));
export const boneQ = n => rig.bones[rig.bi[n]].getWorldQuaternion(new Q());
export const skinM = n => { const i = rig.bi[n]; return new M4().copy(rig.bones[i].matrixWorld).multiply(rig.skeleton.boneInverses[i]); };

// ---- arms: p = [upper arm x, z, turn; elbow bend from straight; forearm turn; wrist flex; wrist side; and, when h.twist allows it, the hand turning a few degrees on the forearm under load] ----
const AF = { L: armFrame(rig, 'L'), R: armFrame(rig, 'R') }, MK = {};
export function useGrip(name) { GRIP = handGrip(name); for (const s of ['L', 'R']) { const m = gripMarker(rig, s, name); MK[s] = { c: m.position.clone(), ax: X.clone().applyQuaternion(m.quaternion) }; m.removeFromParent(); } }
useGrip('bar28');
export function arm(s, p, chest) {
  const F = AF[s], k = s === 'L' ? 1 : -1, n = 'upperarm' + s;
  const qu = chest.q.clone().multiply(N[par(n)].clone().invert()).multiply(new Q().setFromAxisAngle(X, p[0])).multiply(new Q().setFromAxisAngle(Z, k * p[1])).multiply(N[n]).multiply(new Q().setFromAxisAngle(F.u, k * p[2]));
  const qf = qu.clone().multiply(new Q().setFromAxisAngle(F.hinge, p[3] - F.bend0)).multiply(new Q().setFromAxisAngle(F.f, k * p[4]));
  const qh = qf.clone().multiply(new Q().setFromAxisAngle(F.f, k * (p[7] ?? 0))).multiply(new Q().setFromAxisAngle(F.flexAx, p[5])).multiply(new Q().setFromAxisAngle(F.sideAx, p[6]));
  const S = rig.shoulderAt(s, F.u.clone().applyQuaternion(chest.q.clone().invert().multiply(qu))).applyMatrix4(chest.m), E = H('forearm' + s).clone().sub(H('upperarm' + s)).applyQuaternion(qu).add(S), Wr = H('hand' + s).clone().sub(H('forearm' + s)).applyQuaternion(qf).add(E);
  return { qu, qf, qh, S, E, W: Wr, c: MK[s].c.clone().applyQuaternion(qh).add(Wr), ax: MK[s].ax.clone().applyQuaternion(qh) };
}
const soft = (v, lo, hi, w) => (v < lo ? v - lo : v > hi ? v - hi : 0) / w;
// T: { c bar point (x is the grip spacing), ax, E? wanted elbow point; free: axes the bar may give in }
function residuals(s, p, chest, T, prev, h) {
  const a = arm(s, p, chest), r = [(a.c.x - T.c.x) / 0.0005, (a.c.y - T.c.y) / 0.0003, (a.c.z - T.c.z) / 0.0003], x = new V().crossVectors(a.ax, T.ax); const at = h.axisTol ?? 0.1; r.push(x.x / at / R, x.y / at / R, x.z / at / R, a.ax.dot(T.ax) < 0 ? 1000 : 0);
  const D = p.map(v => v / R), fl = h.flex ?? [-35, 35];
  r.push((D[5] - (h.wrist ?? 0)) / (h.flexW ?? 12), (D[6] - (h.sideAt ?? 3)) / (h.sideK ?? 8), soft(D[5], ...fl, 1), soft(D[6], ...(h.side ?? [-10, 22]), h.sideW ?? 1), (D[4] - (h.fore ?? 0)) / (h.foreW ?? 60), soft(D[4], ...(h.foreLim ?? [-75, 75]), h.foreLimW ?? 1.5), soft(D[3], h.bend?.[0] ?? 4, h.bend?.[1] ?? 145, 0.5), (D[2] - (h.turn ?? 0)) / (h.turnW ?? 45));
  if (h.elbow) { const k = s === 'L' ? 1 : -1, e = a.E.clone().sub(a.S).normalize(), g = h.elbowFrame === 'chest' ? new V(k * h.elbow[0], h.elbow[1], h.elbow[2]).applyQuaternion(chest.q).toArray().map((v, i) => i ? v : k * v) : h.elbow; r.push((e.x - k * g[0]) / (h.elbowW ?? 0.05), (e.y - g[1]) / (h.elbowW ?? 0.05) , (e.z - g[2]) / (h.elbowW ?? 0.05)); }
  if (h.twist) r.push(D[7] / 6, soft(D[7], -h.twist, h.twist, 0.12));
  if (prev) for (let i = 0; i < p.length; i++) r.push((p[i] - prev[i]) / R / (h.calm ?? 25));
  return r;
}
export function lsq(f, p0) {
  let p = p0.slice(), r = f(p), c = r.reduce((a, x) => a + x * x, 0), lam = 1e-2; const n = p.length;
  for (let it = 0; it < 150; it++) { const J = p.map((_, i) => { const q = p.slice(); q[i] += 1e-5; return f(q).map((x, k) => (x - r[k]) / 1e-5); }); let moved = false;
    for (let t = 0; t < 12; t++) { const A = J.map((a, i) => [...J.map((b, j) => { let v = 0; for (let k = 0; k < a.length; k++) v += a[k] * b[k]; return v * (i === j ? 1 + lam : 1); }), -a.reduce((x, y, k) => x + y * r[k], 0)]);
      for (let i = 0; i < n; i++) { let m = i; for (let j = i + 1; j < n; j++) if (Math.abs(A[j][i]) > Math.abs(A[m][i])) m = j; [A[i], A[m]] = [A[m], A[i]]; for (let j = 0; j < n; j++) if (j !== i) { const q = A[j][i] / A[i][i]; for (let k = i; k <= n; k++) A[j][k] -= q * A[i][k]; } }
      const q = p.map((x, i) => x + Math.max(-0.4, Math.min(0.4, A[i][n] / A[i][i]))), r2 = f(q), c2 = r2.reduce((a, x) => a + x * x, 0); if (c2 < c) { const g = c - c2; p = q; r = r2; c = c2; lam = Math.max(1e-9, lam / 5); moved = g > 1e-9 * c; break; } lam *= 4; }
    if (!moved) break; }
  return { p, c };
}
const STARTS = [[-0.1, 0, 0, 0.3, 0, 0, 0], [0.5, 0.4, -0.7, 1.6, -0.5, 0, 0], [0.5, 0.4, 0.7, 1.6, 0.5, 0, 0], [0, 0, 0.6, 0.3, 1, 0, 0], [0, 0, -0.6, 1.5, 1, 0, 0], [-0.8, 0.2, 0, 1, 0.5, 0, 0], [0.4, 0.5, 1.2, 2.2, 0.8, -0.3, 0], [0.4, 0.5, -1.2, 2.2, 0.8, -0.3, 0], [-0.5, 0.2, 0.5, 2.4, 0.9, -0.3, 0], [-0.5, 0.2, -0.5, 2.4, 0.9, 0, 0], [-0.3, 0.1, 0.3, 2.2, -1, 0, 0], [0, 0.1, 0.9, 0.3, -1.1, 0, 0], [0, 0.1, -0.9, 0.3, -1.1, 0, 0], [-2.6, 0.3, 0, 0.4, 0.6, 0, 0], [-2.6, 0.3, 1, 0.4, 0.6, 0, 0], [-2.6, 0.3, -1, 0.4, 0.6, 0, 0]];
export const solveArm = (s, chest, T, prev, h) => (prev ? [prev] : (h.starts ?? STARTS).map(p => h.twist ? [...p, 0] : p)).map(p => lsq(q => residuals(s, q, chest, T, prev, h), p)).sort((a, b) => a.c - b.c)[0];

// feet: standing width (ankle to ankle), toes turned out; sole on the floor
export function feet(cfg) {
  const F = {}; for (const s of ['L', 'R']) { const k = s === 'L' ? 1 : -1; F[s] = { q: new Q().setFromAxisAngle(Y, k * (cfg.toeOut ?? 0) * R), at: new V(k * cfg.stance / 2, H('foot' + s).y + (cfg.lift ?? 0), 0) }; }
  return F;
}
const footV = [...Array(rig.d.nv).keys()].filter(i => /^(foot|toes)L$/.test(rig.names[rig.dom[i]]));

// one pose: g = { lean, knee, hipsTilt?, spine?, chest?, neck?, head? } (degrees), swing = where the hips are (radians the hip-ankle line leans back)
export function body(g, swing, F, cfg, prev, arms = {}) {
  const pose = { hips: { x: (g.lean - (g.bend ?? 0)) * R }, spine: { x: (g.bend ?? 0) * R / 2 }, chest: { x: (g.bend ?? 0) * R / 2 }, neck: { x: (g.neck ?? 0) * R }, head: { x: (g.head ?? 0) * R }, ...(g.shoulders || g.blades ? { shoulders: { x: (g.shoulders ?? 0) * R, z: (g.blades ?? 0) * R } } : {}), ...arms };
  const qh = new Q().setFromAxisAngle(X, pose.hips.x), hipOff = s => H('thigh' + s).clone().sub(H('hips')).applyQuaternion(qh);
  const K = g.knee * R, L = Math.sqrt(L1 * L1 + L2 * L2 + 2 * L1 * L2 * Math.cos(K)), dx = Math.abs(F.L.at.x) - Math.abs(hipOff('L').x), Lf = Math.sqrt(L * L - dx * dx);
  const hy = F.L.at.y + Lf * Math.cos(swing), hz = F.L.at.z - Lf * Math.sin(swing), root = new V(0, hy, hz).sub(new V(0, hipOff('L').y, hipOff('L').z)); // where the pelvis bone sits
  const info = {};
  for (const s of ['L', 'R']) { const k = s === 'L' ? 1 : -1, Hp = hipOff(s).add(root), A = F[s].at, d = A.clone().sub(Hp), len = d.length(); d.normalize();
    const c = (L1 * L1 - L2 * L2 + len * len) / (2 * len), hgt = Math.sqrt(Math.max(0, L1 * L1 - c * c)), out = ((cfg.toeOut ?? 0) + (cfg.kneeOut ?? 0) * Math.min(1, g.knee / 90)) * R, pole = new V(k * Math.sin(out), 0, Math.cos(out)); pole.addScaledVector(d, -pole.dot(d)).normalize();
    const kn = Hp.clone().addScaledVector(d, c).addScaledVector(pole, hgt), hinge = new V().crossVectors(pole, d).normalize(), dt = kn.clone().sub(Hp).normalize(), ds = A.clone().sub(kn).normalize();
    const qT = turnTo(rig.restDir('thigh' + s), X, dt, hinge), qS = turnTo(rig.restDir('shin' + s), X, ds, hinge);
    pose['thigh' + s] = channels('thigh' + s, qT, qh, prev?.['thigh' + s]); pose['shin' + s] = channels('shin' + s, qS, qT, prev?.['shin' + s]); pose['foot' + s] = channels('foot' + s, F[s].q, qS, prev?.['foot' + s]);
    if (s === 'L') { info.shin = Math.atan2(kn.z - A.z, kn.y - A.y) / R; info.thigh = Math.atan2(kn.z - Hp.z, Hp.y - kn.y) / R; info.knee = kn; info.hip = Hp; } }
  place(pose, root); return { pose, root: rig.root.position.clone(), info };
}
export function place(pose, hipsAt) { rig.apply(pose, CURL, GRIP); const b = rig.bones[0].getWorldPosition(new V()); rig.root.position.copy(hipsAt).sub(b); rig.root.updateMatrixWorld(true); }
export const chestNow = () => ({ q: boneQ('chest').multiply(new Q()), m: skinM('chest') });
export const skinPoints = () => rig.skinned();
export const com = (P, bar, load) => { const c = centreOfMass(P, W); return bar ? c.addScaledVector(bar, load).divideScalar(1 + load) : c; };

// solve the whole table
export function build(cfg) {
  useGrip(cfg.grip ?? 'bar28'); cfg.prepareRig?.(rig);
  const F = feet(cfg), K = cfg.frames ?? 41, frames = [], log = [], prevArm = {}; let prev = null, swing = 0.02;
  { place({}, H('hips').clone()); const b = body({ lean: 0, knee: 5 }, 0, F, cfg); const P = skinPoints(); let lo = 9; for (const i of footV) lo = Math.min(lo, P[i * 3 + 1]); for (const s of ['L', 'R']) F[s].at.y -= lo - 0.0002; // sole on the floor
    body({ lean: 0, knee: 5 }, 0, F, cfg); const P2 = skinPoints(); let a = 9, z = -9; for (const i of footV) if (P2[i * 3 + 1] < 0.01) { a = Math.min(a, P2[i * 3 + 2]); z = Math.max(z, P2[i * 3 + 2]); } cfg.heel = a; cfg.toe = z; cfg.mid = (a + z) / 2; }
  const ctx = { F, cfg, H, rig };
  for (let k = 0; k < K; k++) {
    const p = k / (K - 1), g = cfg.pose(p, ctx); let arms = prev ? Object.fromEntries(['upperarmL', 'forearmL', 'handL', 'upperarmR', 'forearmR', 'handR'].map(n => [n, prev[n]])) : {}, out, bar, sol = {};
    const pass = sw => { out = body(g, sw, F, cfg, prev, arms); const ch = chestNow(), qc = ch.q; // chest.q maps modelled to world: strip the neutral
      const chest = { q: new Q().setFromRotationMatrix(ch.m), m: ch.m }; bar = cfg.bar(p, { ...ctx, chest, out, rig, g });
      for (const s of ['L', 'R']) { const kx = s === 'L' ? 1 : -1, h = typeof cfg.arms === 'function' ? cfg.arms(p, ctx) : cfg.arms, T = { c: new V(kx * cfg.gripX, bar.y, bar.z), ax: cfg.axis?.(p, kx) ?? X.clone().multiplyScalar(kx * (cfg.palmUp ? -1 : 1)) };
        sol[s] = solveArm(s, chest, T, sol[s]?.p ?? prevArm[s], h); const a = arm(s, sol[s].p, chest); sol[s].a = a; arms = { ...arms, ['upperarm' + s]: channels('upperarm' + s, a.qu, chest.q, prev?.['upperarm' + s]), ['forearm' + s]: channels('forearm' + s, a.qf, a.qu, prev?.['forearm' + s]), ['hand' + s]: channels('hand' + s, a.qh, a.qf, prev?.['hand' + s]) }; }
      out = body(g, sw, F, cfg, prev, arms); const P = skinPoints(); return com(P, bar, cfg.load).z - (cfg.mid + (cfg.over?.(p) ?? 0)); };
    let a = swing, fa = pass(a), b = a + 0.02, fb = pass(b); for (let i = 0; i < 8 && Math.abs(fb) > 1e-4; i++) { const n = b - fb * (b - a) / (fb - fa || 1e-9); a = b; fa = fb; b = n; fb = pass(b); }
    swing = b; prev = out.pose; for (const s of ['L', 'R']) prevArm[s] = sol[s].p;
    const an = armAngles(rig, 'L', AF.L), miss = Math.max(...['L', 'R'].map(s => sol[s].a.c.clone().sub(new V(sol[s].a.c.x, bar.y, bar.z)).length()));
    frames.push({ pose: out.pose, root: out.root.toArray(), bar: bar.toArray(), ...(cfg.turn ? { turn: [cfg.turn(p)] } : {}) }); log.push({ tw: an.wristTwist, p: +p.toFixed(3), lean: g.lean, knee: g.knee, shin: out.info.shin, thigh: out.info.thigh, hipY: out.info.hip.y, barY: bar.y, barZ: bar.z - cfg.mid, elbow: an.elbow, fore: an.forearm, wrist: an.wristFlex, side: an.wristSide, off: an.offHinge, miss: miss * 1000, com: fb * 1000 });
  }
  return { frames, log, cfg, F };
}
export const round = x => typeof x === 'number' ? +x.toFixed(5) : Array.isArray(x) ? x.map(round) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).filter(([k, v]) => !(['x', 'z', 'tw'].includes(k) && Math.abs(v) < 5e-6)).map(([k, v]) => [k, round(v)])) : x;
