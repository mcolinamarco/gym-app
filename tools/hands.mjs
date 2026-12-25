// Arm and hand checks: things that look wrong at once but that clipping checks never see.
//   joints       every arm and finger joint stays in the range a person has (standard range-of-motion tables)
//   through hand no fingertip comes out of the back of its own hand
//   thumb        its pad, not its nail, faces the handle
//   grip         the hand goes round the handle: fingers touch it, nothing sinks into it, dumbbell ends are clear
//   skin         the hand's skin isn't stretched out of shape
//   smooth       elbows, hands, knees and the trunk follow a smooth path through the rep (no kinks between keyframes)
import * as THREE from 'three';
import { armFrame, armAngles } from '../src/core/anatomy.js';
import { TRAP } from '../src/core/props-trapbar.js';
const V = THREE.Vector3, Q = THREE.Quaternion, D = 180 / Math.PI;
export const LIMITS = { // degrees
  elbow: [-5, 150], offHinge: [-15, 15],            // offHinge: an elbow is a hinge (15° covers the carrying angle)
  forearm: [-85, 85], wristFlex: [-70, 80], wristSide: [-20, 32], wristTwist: [-10, 10],
  finger: [-15, 115], thumb: [-15, 80],
};
const THUMB = 60, STRETCH = 1.6;         // degrees; times its modelled length

// a flat palm that carries weight on the floor with the forearm upright bends the wrist back about 90 deg, further than
// it goes unloaded; an exercise that does this says so with create() returning  palmsLoaded: true
// and the floor turns the hand on the forearm: living wrists allow about 16 to 24 deg each way when turned from outside (Univ. New Mexico Orthop. Res. J. vol 6)
const PALM_LOADED = [-95, 80], PALM_TWIST = [-16, 16];

export function handChecks(rig, inst, id) {
  const lim = inst.palmsLoaded ? { ...LIMITS, wristFlex: PALM_LOADED, wristTwist: PALM_TWIST } : LIMITS;
  const side = {}, nv = rig.d.nv, B = rig.d.pos, ix = rig.d.idx, name = i => rig.names[rig.dom[i]], H = n => rig.H[rig.bi[n]];
  for (const s of ['L', 'R']) {
    const own = [], back = [], tips = [], byBone = {}, edges = new Map();
    for (let i = 0; i < nv; i++) { const n = name(i); if (!n.endsWith(s) || !/^(hand|f\d\d)/.test(n)) continue; own.push(i); (byBone[n] ??= []).push(i); if (/^f[2-5]3/.test(n)) tips.push(i); }
    const isOwn = new Uint8Array(nv); own.forEach(i => { isOwn[i] = 1; });
    for (let t = 0; t < ix.length; t += 3) { const T = [ix[t], ix[t + 1], ix[t + 2]]; if (!T.every(i => isOwn[i])) continue; if (T.every(i => rig.dom[i] === rig.bi['hand' + s])) back.push(...T);
      for (let k = 0; k < 3; k++) { const a = T[k], b = T[(k + 1) % 3], l = Math.hypot(B[a * 3] - B[b * 3], B[a * 3 + 1] - B[b * 3 + 1], B[a * 3 + 2] - B[b * 3 + 2]); if (l > 0.002) edges.set(a < b ? a * nv + b : b * nv + a, [a, b, l]); } }
    // the pad side of each finger segment: its flesh sits on that side of the bone
    const pad = {}, dir = {}; for (let f = 1; f <= 5; f++) for (let j = 1; j <= 3; j++) { const n = `f${f}${j}${s}`, h = H(n), e = j < 3 ? H(`f${f}${j + 1}${s}`) : rig.T[rig.bi[n]], d = e.clone().sub(h).normalize(), c = new V(); for (const i of byBone[n]) c.add(new V(B[i * 3], B[i * 3 + 1], B[i * 3 + 2])); c.multiplyScalar(1 / byBone[n].length).sub(h); pad[n] = c.addScaledVector(d, -c.dot(d)).normalize(); dir[n] = d; }
    side[s] = { F: armFrame(rig, s), own, back, tips, byBone, edges: [...edges.values()], pad, dir };
  }
  // handles(side) of a newer exercise: { p, a, r, grip, half?, R?, length?, fixed? } = a point on the handle, its direction, its
  // radius, the solved grip's name; half and R for a handle with wide ends (dumbbell, rope stopper); length = half length
  const handle = s => { if (inst.handles) { const h = inst.handles(s); return h ? { ...h, p: new V().copy(h.p.isVector3 ? h.p : new V(...h.p)), a: (h.a.isVector3 ? h.a.clone() : new V(...h.a)).normalize() } : null; } // what this hand holds: a point on the handle, its direction, radius and (dumbbells) free length
    const db = inst.dumbbells?.[s] || (inst.bigDumbbell && inst.bigDumbbell.parent === rig.bones[rig.bi['hand' + s]] ? inst.bigDumbbell : null), k = s === 'L' ? 1 : -1;
    if (db) return { p: db.getWorldPosition(new V()), a: new V(0, 1, 0).applyQuaternion(db.getWorldQuaternion(new Q())), r: 0.016, half: inst.bigDumbbell ? 0.0615 : 0.064, R: 0.027 };
    if (!inst.bar) return null;
    return id === 'trap-bar-deadlift' ? { p: new V(k * TRAP.gx, 0, 0).add(inst.bar.position), a: new V(0, 0, 1), r: TRAP.hr } : { p: new V().copy(inst.bar.position), a: new V(1, 0, 0), r: 0.014 };
  };
  // call with the rig already posed; returns a list of faults
  return function (P) {
    const out = [];
    for (const s of ['L', 'R']) {
      const S = side[s], a = armAngles(rig, s, S.F), say = (k, v) => out.push([`${s} ${k}`, v]);
      for (const k of ['elbow', 'offHinge', 'forearm', 'wristFlex', 'wristSide', 'wristTwist']) if (a[k] < lim[k][0] || a[k] > lim[k][1]) say(k, a[k]);
      for (let f = 1; f <= 5; f++) for (let j = f === 1 ? 2 : 1; j <= 3; j++) { // bend of this joint, + toward the pad (thumb: from its relaxed shape)
        const n = `f${f}${j}${s}`, prev = j > 1 ? `f${f}${j - 1}${s}` : null, q = rig.bones[rig.bi[n]].quaternion, d = S.dir[n].clone().applyQuaternion(q), base = prev ? S.dir[prev] : rig.restDir('hand' + s), up = prev ? S.pad[prev] : rig.palmNormal(s), b = f === 1 ? Math.atan2(d.dot(S.pad[n]), d.dot(S.dir[n])) * D : Math.atan2(d.dot(up), d.dot(base)) * D, L = f === 1 ? LIMITS.thumb : LIMITS.finger;
        if (b < L[0] || b > L[1]) say(f === 1 ? 'thumb bend' : 'finger bend', b); }
      // fingertips beyond the back of the hand: looking toward the palm the ray meets the hand twice, looking away never
      const qh = rig.bones[rig.bi['hand' + s]].getWorldQuaternion(new Q()), pn = rig.palmNormal(s).applyQuaternion(qh); let n = 0; const o = new V(), A = new V(), Bb = new V(), C = new V(), hit = new V(), box = new THREE.Box3(); for (const i of S.back) box.expandByPoint(o.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]));
      const count = d => { const ray = new THREE.Ray(o, d); let c = 0; for (let t = 0; t < S.back.length; t += 3) { const [x, y, z] = [S.back[t], S.back[t + 1], S.back[t + 2]]; if (ray.intersectTriangle(A.fromArray(P, x * 3), Bb.fromArray(P, y * 3), C.fromArray(P, z * 3), false, hit)) c++; } return c; };
      for (const i of S.tips) { o.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); if (!new THREE.Ray(o, pn).intersectsBox(box)) continue; if (count(pn) >= 2 && count(pn.clone().negate()) === 0) n++; }
      if (n > 2) say('fingertips through the hand', n);
      const h = handle(s);
      if (h) {
        const off = i => { o.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]).sub(h.p); const t = o.dot(h.a); return [o.addScaledVector(h.a, -t).length() - h.r, t]; };
        const c = new V(), v = S.byBone['f13' + s]; for (const i of v) c.add(A.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2])); c.multiplyScalar(1 / v.length).sub(h.p); c.addScaledVector(h.a, -c.dot(h.a)).negate().normalize();
        const w = S.pad['f13' + s].clone().applyQuaternion(rig.bones[rig.bi['f13' + s]].getWorldQuaternion(new Q())), ang = w.angleTo(c) * D; if (ang > THUMB) say('thumb pad turned away from the handle', ang);
        let deep = 0, ends = 0; for (const i of S.own) { const [r, t] = off(i); deep = Math.min(deep, r); if (h.half && Math.abs(t) > h.half && r + h.r < h.R) ends++; } if (deep < -0.001) say('hand inside the handle (mm)', deep * 1000); if (ends) say('hand inside the dumbbell end', ends);
        const touch = [2, 3, 4, 5].filter(f => Math.min(...S.byBone[`f${f}3${s}`].map(i => off(i)[0])) < 0.005).length; if (touch < 3) say('fingers touching the handle', touch);
      }
      // skin: the worst 2% of edges
      const r = S.edges.map(([i, j, l]) => Math.hypot(P[i * 3] - P[j * 3], P[i * 3 + 1] - P[j * 3 + 1], P[i * 3 + 2] - P[j * 3 + 2]) / l).sort((x, y) => x - y)[Math.floor(S.edges.length * 0.98)]; if (r > STRETCH) say('hand skin stretched', r);
    }
    return out;
  };
}
// Kinks: how sharply each joint's path bends from one keyframe to the next, in metres per (whole rep)²; the limit
// (judgement) sits between the re-smoothed reps (at most 7.7) and the versions that looked clunky (13 to 22)
export const KINK = 8;
export function kinks(rig, inst, ex, pt = n => rig.bones[rig.bi[n]].getWorldPosition(new V())) {
  if (!ex.tempo) return []; const K = ex.sweep ? 81 : 41, // `sweep`: the phase runs from one side through the middle to the other, so it is two movements long
    out = [], path = {}, [a, b] = ex.tempo, ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  for (let k = 0; k < K; k++) { let lo = 0, hi = 1; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; ease(m) < k / (K - 1) ? lo = m : hi = m; } inst.update(a[1] + b[1] * Math.min(0.9999999, Math.max(1e-7, lo)));
    for (const n of ['chest', 'forearmL', 'forearmR', 'handL', 'handR', 'shinL', 'shinR']) (path[n] ??= []).push(new V().copy(pt(n))); }
  for (const [n, p] of Object.entries(path)) { let m = 0; for (let k = 2; k < K; k++) m = Math.max(m, p[k].clone().add(p[k - 2]).addScaledVector(p[k - 1], -2).length() * 1600); out.push([n, m]); }
  return out;
}
// "name worst value (n poses)" for a list of faults
export function summary(all) { const m = {}; for (const [k, v] of all) { const e = (m[k] ??= [0, 0]); e[0]++; if (Math.abs(v) > Math.abs(e[1])) e[1] = v; } return Object.entries(m).map(([k, [n, v]]) => `${k} ${+v.toFixed(1)} (${n} poses)`); }
