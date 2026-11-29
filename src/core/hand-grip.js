// Hand grip from measured data. The finger and thumb bones copy the bone directions of a real hand measured
// gripping a handle (hand-ref.js, DexYCB), mapped into this hand's own frame (wrist, knuckles, palm). The thumb
// also copies the twist of its first bone, from the direction its knuckle bends in, so its pad faces the
// handle the way the measured thumb does. Then each finger can close a little more or less (k) so it rests on
// the bar instead of entering it: k = 1 is the measured hand, and every joint of that finger is scaled
// together, so the measured proportions between knuckle, middle and end joints are kept.
import * as THREE from 'three';

const Q = THREE.Quaternion, V = THREE.Vector3;
// bone -> [parent joint, child joint] in the measured data (MANO order)
const CHAIN = {
  f11: [13, 14], f12: [14, 15], f13: [15, 16],
  f21: [1, 2], f22: [2, 3], f23: [3, 17],
  f31: [4, 5], f32: [5, 6], f33: [6, 18],
  f41: [10, 11], f42: [11, 12], f43: [12, 19],
  f51: [7, 8], f52: [8, 9], f53: [9, 20],
};
export const FINGERS = { 1: ['f11', 'f12', 'f13'], 2: ['f21', 'f22', 'f23'], 3: ['f31', 'f32', 'f33'], 4: ['f41', 'f42', 'f43'], 5: ['f51', 'f52', 'f53'] };

// Bind-pose hand frame of one side. The wrist is the hand bone head moved by the same offset as the finger
// joints (see META.handRef), so it sits where MakeHuman puts it.
export function handFrame(rig, s) {
  const H = n => rig.H[rig.bi[n + s]].clone();
  const fix = rig.meta.handRef ? H('f31').sub(new V().fromArray(rig.meta.handRef[s])) : new V();
  const w = H('hand').add(fix);
  const u = H('f31').sub(w).normalize();
  const a = H('f51').sub(H('f21')); a.sub(u.clone().multiplyScalar(a.dot(u))).normalize();
  const v = new V().crossVectors(a, u); if (v.dot(rig.palmNormal(s)) < 0) v.negate();
  return { w, u, a, v, map: p => u.clone().multiplyScalar(p[0]).add(a.clone().multiplyScalar(p[1])).add(v.clone().multiplyScalar(p[2])) };
}

// Bend axis of a finger bone from the skin: the cross-section of a finger or thumb segment is wider across the
// nail than it is thick, and the joint bends about that wide direction. Sign: positive bends toward `toward`.
function bendAxis(rig, bone, toward) {
  const i0 = rig.bi[bone], h = rig.H[i0], t = rig.child[bone] ? rig.H[rig.bi[rig.child[bone]]] : rig.T[i0];
  const ax = t.clone().sub(h); const L = ax.length(); ax.normalize();
  const P = rig.d.pos, si = rig.d.si, sw = rig.d.sw, pts = [], v = new V();
  for (let i = 0; i < rig.d.nv; i++) {
    if (si[i * 4] !== i0 || sw[i * 4] < 200) continue;
    v.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]).sub(h); const x = v.dot(ax) / L; if (x < 0.15 || x > 0.85) continue;
    pts.push(v.clone().sub(ax.clone().multiplyScalar(v.dot(ax))));
  }
  const c = pts.reduce((m, p) => m.add(p), new V()).divideScalar(pts.length);
  const C = new THREE.Matrix3().set(0, 0, 0, 0, 0, 0, 0, 0, 0).elements;
  for (const p of pts) { const d = p.clone().sub(c).toArray(); for (let r = 0; r < 3; r++) for (let k = 0; k < 3; k++) C[r * 3 + k] += d[r] * d[k]; }
  let e = new V(1, 0.3, 0.2);
  for (let it = 0; it < 200; it++) { const x = e.toArray(); e.set(C[0] * x[0] + C[1] * x[1] + C[2] * x[2], C[3] * x[0] + C[4] * x[1] + C[5] * x[2], C[6] * x[0] + C[7] * x[1] + C[8] * x[2]); e.sub(ax.clone().multiplyScalar(e.dot(ax))).normalize(); }
  if (ax.clone().applyAxisAngle(e, 0.3).dot(toward) < ax.dot(toward)) e.negate();
  return e;
}

// Rotations (bind space, relative to the parent bone as rig.apply composes them) that put this hand in the
// measured grasp. k: { 1..5: closing factor per finger (thumb = 1) } (default 1 = as measured).
// turn: [axis in the hand frame (u, a, v), angle]: turns the whole thumb at its base about that axis, used to
// wrap it further round a bar thinner than the measured handle.
export function gripFromRef(rig, s, joints, k = {}, turn = null, opt = {}) {
  const F = handFrame(rig, s), J = joints.map(p => new V(...p));
  const dir = b => F.map(J[CHAIN[b][1]].clone().sub(J[CHAIN[b][0]]).toArray()).normalize();
  const rest = b => rig.restDir(b + s);
  const out = {};
  for (const f of [1, 2, 3, 4, 5]) {
    let total = new Q();
    FINGERS[f].forEach((b, j) => {
      const cur = rest(b).applyQuaternion(total), t = dir(b);
      let next = new Q().setFromUnitVectors(cur, t).multiply(total);
      if (f === 1 && j === 0) {
        // thumb base: also match the twist, so the thumb's knuckle bends the way the measured one does
        const hRig = rig._thumbHinge?.[s] || (rig._thumbHinge = rig._thumbHinge || {}, rig._thumbHinge[s] = bendAxis(rig, 'f12' + s,
          rig.H[rig.bi['f31' + s]].clone().add(rig.palmNormal(s).multiplyScalar(0.03)).sub(rig.H[rig.bi['f12' + s]]).normalize()));
        const hRef = new V().crossVectors(dir('f11'), dir('f12'));
        if (hRef.length() > 0.05) {
          hRef.normalize();
          const h = hRig.clone().applyQuaternion(next); h.sub(t.clone().multiplyScalar(h.dot(t))).normalize();
          hRef.sub(t.clone().multiplyScalar(hRef.dot(t))).normalize();
          const c = new V().crossVectors(h, hRef);
          next = new Q().setFromAxisAngle(t, Math.atan2(c.dot(t), h.dot(hRef))).multiply(next);
        }
      }
      const rel = total.clone().invert().multiply(next);
      // closing factor: scale this joint's measured bend (the thumb base keeps its measured position)
      const kk = (k[f] ?? 1);
      if (kk !== 1 && !(f === 1 && j === 0)) { const ang = 2 * Math.acos(Math.min(1, Math.abs(rel.w))); if (ang > 1e-6) { const ax = new V(rel.x, rel.y, rel.z).normalize().multiplyScalar(Math.sign(rel.w) || 1); rel.setFromAxisAngle(ax, ang * kk); } }
      total = total.clone().multiply(rel);
      out[b] = rel.toArray();
    });
  }
  // thumb end joint (opt.thumbIP, radians): a clean hinge bend toward the pad, replacing the measured one. The
  // measured grasp holds the thumb tip bent backward (hyperextended); round a bar the thumb tip curls in.
  if (opt.thumbIP != null) {
    const key = 'ip' + s; rig._thumbHinge = rig._thumbHinge || {};
    const e = rig._thumbHinge[key] || (rig._thumbHinge[key] = bendAxis(rig, 'f13' + s,
      rig.H[rig.bi['f31' + s]].clone().add(rig.palmNormal(s).multiplyScalar(0.03)).sub(rig.H[rig.bi['f13' + s]]).normalize()));
    out.f13 = new Q().setFromAxisAngle(e, opt.thumbIP).toArray();
  }
  // the thumb turns as one piece at its base (its own joint bends are unchanged)
  // (angles are for the left hand; the right hand's frame is mirrored, so its turn goes the other way)
  if (turn) { const lh = new V().crossVectors(F.u, F.a).dot(F.v) < 0 ? 1 : -1;
    out.f11 = new Q().setFromAxisAngle(F.map(turn[0]).normalize(), turn[1] * lh).multiply(new Q().fromArray(out.f11)).toArray(); }
  return out;
}

// Ready-made grips fitted by tools/solve-hand-grip.mjs (hand-grip-data.js): 'bar28' (28 mm barbell),
// 'handle29' (29 mm trap bar handle). Pass the result as the grip argument of rig.apply.
import { HAND_GRIPS } from './hand-grip-data.js';
export function measuredGrip(name) {
  const G = HAND_GRIPS[name]; return { L: { q: G.q.L }, R: { q: G.q.R } };
}
// Marker on the hand bone at the bar centre: local x runs along the bar (index to little finger), local y is the
// palm normal made square to it. Fitted on the left hand; the right hand is its mirror image.
export function measuredGripMarker(rig, s, name) {
  const G = HAND_GRIPS[name], m = s === 'L' ? 1 : -1;
  const c = new V(G.bar.c[0] * m, G.bar.c[1], G.bar.c[2]), ax = new V(G.bar.ax[0] * m, G.bar.ax[1], G.bar.ax[2]).normalize();
  const pn = rig.palmNormal(s); pn.sub(ax.clone().multiplyScalar(pn.dot(ax))).normalize();
  const o = new THREE.Object3D(); o.position.copy(c);
  o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(ax, pn, new V().crossVectors(ax, pn)));
  rig.bones[rig.bi['hand' + s]].add(o);
  return o;
}
