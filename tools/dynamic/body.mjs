// Poses the whole body for one moment of a fast exercise (swing, walk, jump, burpee, mountain climber).
//   pose(f, prev) with f = {
//     hips: [x, y, z] of the hip bone, lean: trunk from upright, bend: extra bend of the back over spine and chest, neck, head (degrees)
//     strict: also report how far the hips were held back by legs that would lock (settle() then keeps clear of that)
//     feet: { L, R }: { at: ankle, pitch: heel up in degrees, flat: 1 = toes stay level, 0 = toes in line with the foot, out, on: height of the
//             surface the foot stands on (its lowest skin is put exactly there), up: raises or lowers the direction the knee points,
//             near: for a foot in the air, 1 just before it lands or after it leaves, 0 well clear }
//     arms: { L, R }: { fwd: degrees forward of hanging, out: degrees away from the side, bend: elbow, turn: forearm (+ = palm down), flex, side, spin: turn of the upper arm }  (in the room)
//        or { hand: [x, y, z] wrist, elbow: way it points, out: toe-out of the hand, on: floor height }   a flat hand on the floor
//        or { bar: Vector3, ax: Vector3, how }  a closed hand round a handle (solveArm in tools/standing/solve.mjs)
//        or { mix: [a, b, share of b] }  }
import * as THREE from 'three';
import { rig, X, H, channels, place, useGrip, solveArm, arm as gripArm, skinM, L1, L2 } from '../standing/solve.mjs';
import { leg, footQ } from '../squat-hinge/legs.mjs';
import { armFrame, armAngles } from '../../src/core/anatomy.js';
import { floorHand } from '../../src/exercises/push-up/hand.js';
import { FLOOR_HAND } from '../../src/exercises/push-up/hand-data.js';
const V = THREE.Vector3, Q = THREE.Quaternion, M4 = THREE.Matrix4, R = Math.PI / 180, SIDES = ['L', 'R'], Y = new V(0, 1, 0);
export { rig, H, useGrip };
export const AF = { L: armFrame(rig, 'L'), R: armFrame(rig, 'R') }, FLAT = { L: floorHand(rig, 'L', FLOOR_HAND), R: floorHand(rig, 'R', FLOOR_HAND) };
export const FOOT = H('footL').y + 0.005;             // ankle above a flat sole
const part = re => [...Array(rig.d.nv).keys()].filter(i => re.test(rig.names[rig.dom[i]])), ids = { footL: part(/^(foot|toes)L$/), footR: part(/^(foot|toes)R$/), handL: part(/^(hand|f\d\d)L$/), handR: part(/^(hand|f\d\d)R$/) };
const low = (P, a) => { let y = 9; for (const i of a) y = Math.min(y, P[i * 3 + 1]); return y; };
const LEG = 0.9985 * (L1 + L2);
const ball = H('toesL').clone().sub(H('footL')); ball.x = 0;
// ankle for a foot whose ball stays on the spot where it is when the foot stands flat at [x, z], heel raised by a degrees
export function onBall(s, x, z, a, out, y = 0) { const p = ball.clone().sub(ball.clone().applyAxisAngle(X, a * R)).applyAxisAngle(Y, (s === 'L' ? 1 : -1) * out * R); return [x + p.x, y + FOOT + p.y, z + p.z]; }
// the same with the toes up, turning about the back of the heel (a < 0)
export function onHeel(s, x, z, a, out, y = 0) { const h = new V(0, -FOOT, -0.05), p = h.clone().sub(h.clone().applyAxisAngle(X, a * R)).applyAxisAngle(Y, (s === 'L' ? 1 : -1) * out * R); return [x + p.x, y + FOOT + p.y, z + p.z]; }
const basis = (a, b) => { const x = a.clone().normalize(), y = b.clone().addScaledVector(x, -b.dot(x)).normalize(); return new M4().makeBasis(x, y, new V().crossVectors(x, y)); };
const turnTo = (a1, b1, a2, b2) => new Q().setFromRotationMatrix(basis(a2, b2).multiply(basis(a1, b1).transpose()));
const lu = H('forearmL').distanceTo(H('upperarmL')), lf = H('handL').distanceTo(H('forearmL')); export const ARM = lu + lf;
const setHips = at => { const b = rig.bones[0].getWorldPosition(new V()); rig.root.position.copy(at).sub(b); rig.root.updateMatrixWorld(true); };   // right after rig.apply
const about = (ax, a) => new Q().setFromAxisAngle(ax, a);
function solveOne(s, a, chest, mem) { // world turns of upper arm, forearm and hand
  const k = s === 'L' ? 1 : -1, F = AF[s];
  if (a.mix) { const A = solveOne(s, a.mix[0], chest, mem[0] ??= {}), B = solveOne(s, a.mix[1], chest, mem[1] ??= {}), w = a.mix[2], rel = (p, q) => p.clone().invert().multiply(q), qu = A.qu.clone().slerp(B.qu, w), qf = qu.clone().multiply(rel(A.qu, A.qf).slerp(rel(B.qu, B.qf), w)); return { qu, qf, qh: qf.clone().multiply(rel(A.qf, A.qh).slerp(rel(B.qf, B.qh), w)), over: w > .999 ? B.over : w < .001 ? A.over : 0 }; }
  if (a.bar) { const c = new V(a.bar.x, a.bar.y, a.bar.z), r = solveArm(s, chest, { c, ax: a.ax }, mem.p, a.how), g = gripArm(s, r.p, chest); mem.p = r.p; return { ...g, over: 0, miss: g.c.distanceTo(c) }; }
  if (a.hand) {
    const at = new V(...a.hand); at.x *= k; at.y += mem.lift ?? 0; const pole = new V(k * a.elbow[0], a.elbow[1], a.elbow[2]); let S = rig.shoulderAt(s, new V(0, -1, 0)).applyMatrix4(chest.m), u, f, over;
    for (let i = 0; i < 12; i++) { const d = at.clone().sub(S), full = d.length(), L = Math.min(full, ARM * 0.9995); over = full - L; d.normalize(); const c = (lu * lu - lf * lf + L * L) / (2 * L), h = Math.sqrt(Math.max(0, lu * lu - c * c)), e = pole.clone().addScaledVector(d, -pole.dot(d)).normalize(), E = S.clone().addScaledVector(d, c).addScaledVector(e, h); u = E.clone().sub(S).normalize(); f = at.clone().sub(E).normalize(); S = rig.shoulderAt(s, u.clone().applyQuaternion(chest.q.clone().invert())).applyMatrix4(chest.m); }
    const hinge = new V().crossVectors(u, f).normalize(), qu = turnTo(F.u, F.hinge, u, hinge), qf0 = qu.clone().multiply(about(F.hinge, u.angleTo(f) - F.bend0));
    const mirror = v => new V(k * v[0], v[1], v[2]), o = (a.out ?? 0) * R, dn = mirror(FLOOR_HAND.down), fw = mirror(FLOOR_HAND.forward), qh = turnTo(dn, fw, new V(0, -1, 0), new V(k * Math.sin(o), 0, Math.cos(o)));
    if (a.tilt) qh.premultiply(about(X, a.tilt * R)); // heel of the hand coming off the floor
    // turn the forearm so that the wrist isn't twisted
    let best = 9, t0 = 0; for (let t = -85; t <= 85; t += 0.5) { const rel = qf0.clone().multiply(about(F.f, t * R * F.pron)).invert().multiply(qh), v = Math.abs(2 * Math.atan2(rel.x * F.h.x + rel.y * F.h.y + rel.z * F.h.z, rel.w)), w = Math.min(v, 2 * Math.PI - v) + (mem.t === undefined ? 0 : Math.abs(t - mem.t) * R * 0.3); if (w < best) { best = w; t0 = t; } } mem.t = t0;
    return { qu, qf: qf0.multiply(about(F.f, t0 * R * F.pron)), qh, over };
  }
  const q = about(X, -a.fwd * R).multiply(about(new V(0, 0, 1), k * a.out * R)), u = new V(0, -1, 0).applyQuaternion(q), h0 = new V(-1, 0, 0).applyQuaternion(q).applyAxisAngle(u, k * (a.spin ?? 0) * R);   // hinge: the forearm bends forward and up; spin + turns it inward
  const qu = turnTo(F.u, F.hinge, u, h0), qf = qu.clone().multiply(about(F.hinge, (a.bend ?? 10) * R - F.bend0)).multiply(about(F.f, (a.turn ?? 0) * R * F.pron)), qh = qf.clone().multiply(about(F.flexAx, (a.flex ?? 0) * R)).multiply(about(F.sideAx, (a.side ?? 0) * R));
  return { qu, qf, qh, over: 0 };
}
// mem keeps what each arm and foot was doing in the frame before; pass the same object for every frame of a rep
export function pose(f, prev, mem, passes = 2) {
  const b = (f.bend ?? 0) * R, trunk = { hips: { x: f.lean * R }, spine: { x: b / 2 }, chest: { x: b / 2 }, neck: { x: (f.neck ?? 0) * R }, head: { x: (f.head ?? 0) * R } }, hips = new V(...f.hips), qh = about(X, f.lean * R), out = { over: {} }; let p;
  // a standing leg never locks: the hips come down smoothly before the knee is straighter than about 6 degrees
  for (const s of SIDES) { const g = f.feet[s]; if (g.on === undefined) continue; const j = H('thigh' + s).clone().sub(H('hips')).applyQuaternion(qh), top = g.at[1] + (mem['foot' + s]?.lift ?? 0) + Math.sqrt(Math.max(0.01, LEG * LEG - (hips.x + j.x - g.at[0]) ** 2 - (hips.z + j.z - g.at[2]) ** 2)) - j.y, w = 0.004, x = (hips.y - top) / w; const pull = w * (x > 30 ? x : Math.log(1 + Math.exp(x))); hips.y -= pull; if (f.strict && pull > .001) out.over['leg' + s] = pull; }
  out.hips = hips;
  for (let n = 0; n < passes; n++) {
    p = structuredClone(trunk);
    for (const s of SIDES) { const g = f.feet[s], m = (mem['foot' + s] ??= { lift: 0 }), at = new V(...g.at); at.y += m.lift * (g.on !== undefined ? 1 : g.near ?? 0); 
      // a leg in the air never pulls straight: the foot follows the hip instead (slack)
      if (g.slack && g.on === undefined) { const j = H('thigh' + s).clone().sub(H('hips')).applyQuaternion(qh).add(hips), d = at.clone().sub(j), full = d.length(), x = (full - LEG * 0.985) / 0.006; at.copy(j).addScaledVector(d.normalize(), full - 0.006 * (x > 30 ? x : Math.log(1 + Math.exp(x)))); }
      const o = g.out ?? 0, L = leg(s, hips, qh, { at, q: footQ(s, o, g.pitch ?? 0), toes: footQ(s, o, (g.pitch ?? 0) * (1 - (g.flat ?? 0))), out: g.knee ?? o, up: g.up }, prev); Object.assign(p, L.pose); out.over['leg' + s] = Math.max(f.strict ? out.over['leg' + s] ?? 0 : 0, (L.reach - 0.9995) * 0.928); out['leg' + s] = L; }
    rig.apply(trunk, 0.55); setHips(hips); const m = skinM('chest'), chest = { m, q: new Q().setFromRotationMatrix(m) };
    for (const s of SIDES) { const a = solveOne(s, f.arms[s], chest, mem['arm' + s] ??= {}); p['upperarm' + s] = channels('upperarm' + s, a.qu, chest.q, prev?.['upperarm' + s]); p['forearm' + s] = channels('forearm' + s, a.qf, a.qu, prev?.['forearm' + s]); p['hand' + s] = channels('hand' + s, a.qh, a.qf, prev?.['hand' + s]); out.over['arm' + s] = a.over; out['arm' + s] = a; }
    rig.apply(p, 0.55, f.grip ?? {}); setHips(hips); out.P = rig.skinned();
    // skin shifts a little as joints bend: put the lowest point of whatever stands on something exactly there
    for (const s of SIDES) { const g = f.feet[s]; if (g.on !== undefined) mem['foot' + s].lift += g.on + 0.0003 - low(out.P, ids['foot' + s]); const a = f.arms[s], h = a.mix ? [a.mix[1], mem['arm' + s][1]] : [a, mem['arm' + s]]; if (h[0].hand && h[0].on !== undefined && !(out.over['arm' + s] > 0.002) && (!a.mix || a.mix[2] > .999)) h[1].lift = (h[1].lift ?? 0) + h[0].on + 0.0003 - low(out.P, ids['hand' + s]); }
  }
  out.pose = p; out.root = rig.root.position.toArray(); return out;
}
export const angles = () => ({ L: armAngles(rig, 'L', AF.L), R: armAngles(rig, 'R', AF.R) });
