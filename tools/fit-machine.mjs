// Makes table.js for an exercise done on a leg machine: the trunk stays put on the pads and the legs do the work.
//   node tools/fit-machine.mjs <exercise id>
// Reads src/exercises/<id>/measured.js (joint angles measured from the coach's video, plus where each pad and handle
// goes) and works out the rest from the body itself: pads are laid against the skin, the roller against the shin, a
// press keeps the feet planted on a plate that slides along its rail, and the arms are solved as real joints.
import * as THREE from 'three';
import fs from 'fs';
import { Rig, decode } from '../src/core/rig.js';
import { META, BODY } from '../src/core/body_c.js';
import { handGrip, gripMarker } from '../src/core/hand-grip.js';
import { armFrame, armAngles } from '../src/core/anatomy.js';
const V = THREE.Vector3, Q = THREE.Quaternion, M4 = THREE.Matrix4, R = Math.PI / 180, X = new V(1, 0, 0), Z = new V(0, 0, 1);
const id = process.argv[2], { M } = await import(`../src/exercises/${id}/measured.js`);
const rig = new Rig(META, decode(META, BODY)), N = rig.neutral, H = n => rig.H[rig.bi[n]], nv = rig.d.nv, name = i => rig.names[rig.dom[i]], K = 41;
const grip = handGrip(M.grip), par = n => rig.names[rig.parent[rig.bi[n]]], out = {};
const world = n => rig.bones[rig.bi[n]].getWorldPosition(new V());

// ---- trunk and legs: joint angles in degrees. trunk: lean of the pelvis from upright, + forward (90 = face down);
// hip: bend between trunk and thigh; knee: bend; ankle: + toes toward the shin; spine: extra bend shared by the back
const legPose = a => { const p = { hips: { x: a.trunk * R }, spine: { x: (a.spine ?? 0) * R / 2 }, chest: { x: (a.spine ?? 0) * R / 2 }, neck: { x: (a.neck ?? 0) * R / 2 }, head: { x: (a.neck ?? 0) * R / 2 } };
  for (const s of ['L', 'R']) { const k = s === 'L' ? 1 : -1; p['thigh' + s] = { x: -a.hip * R, z: k * (a.wide ?? 0) * R }; p['shin' + s] = { x: a.knee * R, z: -k * (a.shinIn ?? 0) * R }; p['foot' + s] = { x: -a.ankle * R }; if (a.toes) p['toes' + s] = { x: -a.toes * R }; } return p; };
const mix = (a, b, p) => Object.fromEntries(Object.keys({ ...a, ...b }).map(k => [k, (a[k] ?? 0) + ((b[k] ?? 0) - (a[k] ?? 0)) * p]));
const show = (pose, root) => { rig.apply(pose, 0.55, grip); rig.root.position.copy(root); rig.root.updateMatrixWorld(true); };

// ---- arms (same joint model as tools/fit-body.mjs) ----
const AF = { L: armFrame(rig, 'L'), R: armFrame(rig, 'R') }, marks = {};
for (const s of ['L', 'R']) { const m = gripMarker(rig, s, M.grip); marks[s] = { c: m.position.clone(), ax: X.clone().applyQuaternion(m.quaternion) }; m.removeFromParent(); }
function channels(n, q, qp) {
  const Np = N[par(n)], W = Np.clone().multiply(qp.clone().invert()).multiply(q).multiply(N[n].clone().invert()), d = rig.restDir(n).applyQuaternion(N[n]), t = d.clone().applyQuaternion(W), r = Math.hypot(d.x, d.y), best = [];
  const a0 = Math.atan2(d.y, d.x), c = Math.acos(Math.max(-1, Math.min(1, t.x / r)));
  for (const k of [1, -1]) { let z = k * c - a0; z = Math.atan2(Math.sin(z), Math.cos(z)); const dz = d.clone().applyAxisAngle(Z, z); let x = Math.atan2(t.z, t.y) - Math.atan2(dz.z, dz.y); x = Math.atan2(Math.sin(x), Math.cos(x));
    const S = new Q().setFromAxisAngle(X, x).multiply(new Q().setFromAxisAngle(Z, z)), res = S.invert().multiply(W); let tw = 2 * Math.atan2(res.x * d.x + res.y * d.y + res.z * d.z, res.w); best.push({ x, z, tw: Math.atan2(Math.sin(tw), Math.cos(tw)) }); }
  return best.sort((a, b) => Math.abs(a.x) + Math.abs(a.z) - Math.abs(b.x) - Math.abs(b.z))[0];
}
function arm(s, p, chest) {
  const F = AF[s], k = s === 'L' ? 1 : -1, n = 'upperarm' + s;
  const qu = chest.q.clone().multiply(N.chest.clone().invert()).multiply(new Q().setFromAxisAngle(X, p[0])).multiply(new Q().setFromAxisAngle(Z, k * p[1])).multiply(N[n]).multiply(new Q().setFromAxisAngle(F.u, k * p[2]));
  const qf = qu.clone().multiply(new Q().setFromAxisAngle(F.hinge, p[3] - F.bend0)).multiply(new Q().setFromAxisAngle(F.f, k * p[4])), qh = qf.clone().multiply(new Q().setFromAxisAngle(F.flexAx, p[5])).multiply(new Q().setFromAxisAngle(F.sideAx, p[6]));
  const S = rig.shoulderAt(s, F.u.clone().applyQuaternion(chest.q.clone().invert().multiply(qu))).applyMatrix4(chest.m), E = H('forearm' + s).clone().sub(H('upperarm' + s)).applyQuaternion(qu).add(S), W = H('hand' + s).clone().sub(H('forearm' + s)).applyQuaternion(qf).add(E);
  return { qu, qf, qh, E, W };
}
const soft = (v, lo, hi, w) => (v < lo ? v - lo : v > hi ? v - hi : 0) / w;
function armCost(s, p, chest, T, h) {
  const a = arm(s, p, chest), r = [], d = (v, w) => r.push(v.x / w, v.y / w, v.z / w), k = s === 'L' ? 1 : -1;
  d(marks[s].c.clone().applyQuaternion(a.qh).add(a.W).sub(T.c), 0.0003); d(new V().crossVectors(marks[s].ax.clone().applyQuaternion(a.qh), T.a), 0.2 * R);
  if (T.palm) r.push(Math.min(0, rig.palmNormal(s).applyQuaternion(a.qh).dot(T.palm) - 0.5) / 0.05);
  r.push(p[5] / R / 12, (p[6] / R - 3) / 8, soft(p[5] / R, -45, 45, 1), soft(p[6] / R, -10, 22, 1), p[4] / R / 60, soft(p[4] / R, -70, 75, 1.5), soft(p[3] / R, 6, 140, 0.7), p[2] / R / 60, soft(p[2] / R, -70, 70, 2));
  if (h.elbow) d(a.E.clone().sub(new V(k * h.elbow[0], h.elbow[1], h.elbow[2])), 0.08); else r.push((a.E.x * k - 0.33) / 0.08);
  return r;
}
function solve(f, p0) {
  let p = p0.slice(), r = f(p), c = r.reduce((a, x) => a + x * x, 0), lam = 1e-2; const n = p.length;
  for (let it = 0; it < 250; it++) { const J = p.map((_, i) => { const q = p.slice(); q[i] += 1e-5; return f(q).map((x, k) => (x - r[k]) / 1e-5); }); let moved = false;
    for (let t = 0; t < 12; t++) { const A = J.map((a, i) => [...J.map((b, j) => a.reduce((x, y, k) => x + y * b[k], 0) * (i === j ? 1 + lam : 1)), -a.reduce((x, y, k) => x + y * r[k], 0)]);
      for (let i = 0; i < n; i++) { let m = i; for (let j = i + 1; j < n; j++) if (Math.abs(A[j][i]) > Math.abs(A[m][i])) m = j; [A[i], A[m]] = [A[m], A[i]]; for (let j = 0; j < n; j++) if (j !== i) { const q = A[j][i] / A[i][i]; for (let k = i; k <= n; k++) A[j][k] -= q * A[i][k]; } }
      const q = p.map((x, i) => x + Math.max(-0.4, Math.min(0.4, A[i][n] / A[i][i]))), r2 = f(q), c2 = r2.reduce((a, x) => a + x * x, 0);
      if (c2 < c) { const gain = c - c2; p = q; r = r2; c = c2; lam = Math.max(1e-9, lam / 5); moved = gain > 1e-9 * c; break; } lam *= 4; }
    if (!moved) break; }
  return { p, c };
}

// ---- 1. angles through the rep; a press gets them from the feet sliding along the rail ----
const l1 = H('shinL').distanceTo(H('thighL')), l2 = H('footL').distanceTo(H('shinL'));
let angles = [], root = new V(), rail = null, settle = Array.from({ length: K }, () => new V());
let ball = null;
if (M.calf) {
  // a calf raise on the sled: the balls of the feet stay on one spot of the plate, the heel turns about them and the sled slides by what that takes.
  // pitch: heel off the plate in degrees (- = below it); knee: bend at the start and the end; the hip follows from the feet staying on the rail's line
  const c = M.calf, flat = -(90 + c.plate), dir = new V(0, Math.sin(c.rail * R), Math.cos(c.rail * R)), n = new V(0, -Math.sin(c.plate * R), -Math.cos(c.plate * R)), lift = Array(K).fill(0), slides = [], at = (k, hip) => { const u = k / (K - 1), pitch = c.pitch[0] + (c.pitch[1] - c.pitch[0]) * u, knee = c.knee[0] + (c.knee[1] - c.knee[0]) * u; return { ...M.start, hip, knee, ankle: M.start.trunk - hip + knee - flat - pitch, toes: pitch }; };
  const joint = a => { show(legPose(a), root); return world('toesL'); }, B0 = joint(at(0, M.start.hip)), t = new V().crossVectors(X, n), foot = [...Array(nv).keys()].filter(i => /^(foot|toes)L$/.test(name(i))); let base = null;
  for (let it = 0; it < 4; it++) for (let k = 0; k < K; k++) { let p = [M.start.hip * R, slides[k] ?? 0];
    p = solve(q => { const e = joint(at(k, q[0] / R)).sub(B0).addScaledVector(dir, -q[1]).addScaledVector(n, -lift[k]); return [e.y * 1e4, e.z * 1e4]; }, p).p; angles[k] = at(k, p[0] / R); slides[k] = p[1];
    const j = joint(angles[k]), P = rig.skinned(); let lo = 9; for (const i of foot) { const q = new V(0, P[i * 3 + 1], P[i * 3 + 2]).sub(j); if (q.dot(t) > -c.edge) lo = Math.min(lo, q.dot(n)); } base ??= lo; lift[k] = base - lo; } // skin height under the ball changes a little as it rolls
  rail = { dir, travel: slides[0] - slides[K - 1], slides: slides.map(x => -x) }; ball = { at: B0, low: base, n, t };
} else if (M.press) {
  // the feet: hold the plate angle; the ankle joint slides in a straight line from the start to the bottom pose
  const at = a => { show(legPose(a), root); return { ank: world('footL'), hip: world('thighL'), q: rig.bones[rig.bi.footL].getWorldQuaternion(new Q()) }; };
  const A = at(M.start), dir = new V(0, Math.sin(M.press.rail * R), Math.cos(M.press.rail * R)); // away from the body, up the rail
  // travel that gives the measured knee bend at the bottom
  const legAt = u => { const foot = A.ank.clone().addScaledVector(dir, -u), g = a => { const pz = legPose({ ...M.start, ...a }); show(pz, root); return world('footL'); };
    const s = solve(p => { const e = g({ hip: p[0] / R, knee: p[1] / R }).sub(foot); return [e.y * 1e4, e.z * 1e4]; }, legAt.p); legAt.p = s.p; return { hip: s.p[0] / R, knee: s.p[1] / R }; };
  const reset = () => { legAt.p = [M.start.hip * R, M.start.knee * R]; };
  let lo = 0, hi = 0.02; reset(); while (legAt(hi).knee < M.end.knee) { lo = hi; hi += 0.02; } for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; legAt(m).knee < M.end.knee ? lo = m : hi = m; } const travel = hi;
  // even steps of knee bend: near a straight knee a little sled travel is a lot of bend, so even steps of travel would jerk
  const slides = [], through = () => { angles = []; slides.length = 0; reset();
    for (let k = 0; k < K; k++) { root = settle[k]; const want = M.start.knee + (M.end.knee - M.start.knee) * k / (K - 1); let a = -0.03, b = travel + 0.05; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; legAt(m).knee < want ? a = m : b = m; } slides.push(k ? b : 0); const g = legAt(slides[k]);
      angles.push({ ...M.start, ...g, ankle: M.start.ankle + (g.knee - g.hip) - (M.start.knee - M.start.hip) }); } root = new V(); }; // the foot keeps its angle on the plate, so the ankle takes up the difference
  through();
  // the hips settle into the seat: as the thighs fold up the seat side of the hips rounds off, so the trunk slides down the back pad by just enough to stay seated
  const seat = M.pads.find(p => p.settle), back = M.pads.find(p => p.name === 'back pad');
  if (seat) { const n = new V(0, Math.sin(seat.normal * R), Math.cos(seat.normal * R)), t = new V(0, Math.cos(seat.normal * R), -Math.sin(seat.normal * R)), down = new V(0, -Math.cos(back.normal * R), Math.sin(back.normal * R)), re = new RegExp(seat.skin); show(legPose(M.start), root); const o = world('thighL').setX(0);
    const low = k => { show(legPose(angles[k]), root); const P = rig.skinned(); let m = 9; for (let i = 0; i < nv; i++) { if (!re.test(name(i)) || Math.abs(P[i * 3]) > seat.w / 2) continue; const q = new V(0, P[i * 3 + 1], P[i * 3 + 2]).sub(o), u = q.dot(t); if (u > seat.span[0] && u < seat.span[1]) m = Math.min(m, q.dot(n)); } return m; };
    for (let turn = 0; turn < 3; turn++) { const base = low(0), d = angles.map((_, k) => (low(k) - base) / -down.dot(n)); settle = d.map((_, k) => { let a = 0, w = 0; for (let j = -4; j <= 4; j++) { const i = k + j < 0 ? -k - j : k + j > K - 1 ? 2 * (K - 1) - k - j : k + j, g = 5 - Math.abs(j); a += g * d[i]; w += g; } return down.clone().multiplyScalar(a / w); }); const s0 = settle[0].clone(); settle.forEach(v => v.sub(s0)); through(); }
    console.log('settles into the seat by', (settle[K - 1].length() * 1000).toFixed(1), 'mm'); }
  rail = { dir, travel, slides };
} else for (let k = 0; k < K; k++) angles.push(mix(M.start, M.end, k / (K - 1)));
const frames = angles.map(a => ({ pose: legPose(a) }));

// ---- 2. pads: each lies flat against the skin it carries, in every frame ----
const skins = frames.map((f, k) => { show(f.pose, settle[k]); return rig.skinned(); }), J0 = (show(frames[0].pose, root), { hip: world('thighL').setX(0), knee: world('shinL').setX(0), chest: world('chest'), neck: world('neck') });
const pads = M.pads.map(p => { const n = new V(0, Math.sin(p.normal * R), Math.cos(p.normal * R)), t = new V(0, Math.cos(p.normal * R), -Math.sin(p.normal * R)), o = J0[p.from ?? 'hip'], re = new RegExp(p.skin); let low = 9; // normal: direction the pad pushes, degrees up from forward
  for (const P of skins) for (let i = 0; i < nv; i++) { if (!re.test(name(i)) || Math.abs(P[i * 3]) > p.w / 2) continue; const q = new V(0, P[i * 3 + 1], P[i * 3 + 2]).sub(o), u = q.dot(t); if (u < p.span[0] || u > p.span[1]) continue; low = Math.min(low, q.dot(n)); }
  low += 0.0006; const mid = (p.span[0] + p.span[1]) / 2; const c = o.clone().addScaledVector(t, mid).addScaledVector(n, low - p.thick / 2);
  return { name: p.name, c, half: [p.w / 2, p.thick / 2, (p.span[1] - p.span[0]) / 2], n, t }; });
// ---- 3. rollers: on the shin (moving) or across the thighs (fixed) ----
const rollers = {};
for (const [key, r] of Object.entries(M.rollers ?? {})) { const bone = r.on, J = J0; let need = -9; const spot = []; // place it along the limb, then push it out until it just touches
  const along = f => { show(frames[f].pose, root); const a = world(bone + 'L').setX(0), b = world(bone === 'shin' ? 'footL' : 'shinL').setX(0), ax = b.clone().sub(a).normalize(), side = new V(0, ax.z, -ax.y).multiplyScalar(r.side); return { o: a.clone().addScaledVector(ax, r.at * a.distanceTo(b)), side }; };
  for (const f of r.on === 'shin' ? [0, 10, 20, 30, 40] : [0, 20, 40]) { const { o, side } = along(f), P = skins[f], ok = d => { const c = o.clone().addScaledVector(side, d); for (let i = 0; i < nv; i++) { if (Math.abs(P[i * 3]) > r.half || !/^(hips|thigh|shin|foot|toes)/.test(name(i))) continue; if (Math.hypot(P[i * 3 + 1] - c.y, P[i * 3 + 2] - c.z) < r.r) return false; } return true; };
    let hi = 0.02; while (!ok(hi) && hi < 0.4) hi += 0.002; let lo = hi - 0.002; for (let i = 0; i < 12; i++) { const m = (lo + hi) / 2; ok(m) ? hi = m : lo = m; } if (hi > 0.2) throw new Error(key + ' has no room there'); spot.push(hi); }
  need = Math.max(...spot) - 0.0006; rollers[key] = { r: r.r, half: r.half, gapSpread: Math.max(...spot) - Math.min(...spot), path: frames.map((_, k) => { const { o, side } = along(k); return o.addScaledVector(side, need); }) }; }

// ---- 4. put everything on the floor ----
const lift = new V(0, M.height.y - (M.height.pad ? (() => { const p = pads.find(x => x.name === M.height.pad); return p.c.y + p.n.y * p.half[1]; })() : 0), 0), move = v => v.clone().add(lift);
root = lift.clone();
// ---- 5. arms: holding fixed handles ----
const cb = rig.bones[rig.bi.chest], handle = {}, last = {};
frames.forEach((f, n) => { if (n && !settle[n].length()) { for (const s of ['L', 'R']) for (const b of ['upperarm', 'forearm', 'hand']) f.pose[b + s] = frames[0].pose[b + s]; return; } // a still trunk keeps still arms
  show(f.pose, root.clone().add(settle[n])); const chest = { q: cb.getWorldQuaternion(new Q()), m: new M4().copy(cb.matrixWorld).multiply(rig.skeleton.boneInverses[rig.bi.chest]) };
  for (const s of ['L', 'R']) { const k = s === 'L' ? 1 : -1, h = M.handle, T = { c: new V(k * h.c[0], h.c[1], h.c[2]).add(move(J0.hip)), a: new V(k * h.a[0], h.a[1], h.a[2]).normalize(), palm: h.palm && new V(k * h.palm[0], h.palm[1], h.palm[2]).normalize() };
    let starts = last[s] ? [last[s]] : []; if (!n) for (const x of [0.6, 0, -0.6, -1.4, -2.4]) for (const e of [0.4, 1.4]) for (const g of [-0.8, 0.8]) starts.push([x, 0.1, 0, e, g, 0, 0]);
    const best = starts.map(p => solve(p => armCost(s, p, chest, T, h), p)).sort((a, b) => a.c - b.c)[0], a = arm(s, best.p, chest); last[s] = best.p;
    f.pose['upperarm' + s] = channels('upperarm' + s, a.qu, chest.q); f.pose['forearm' + s] = channels('forearm' + s, a.qf, a.qu); f.pose['hand' + s] = channels('hand' + s, a.qh, a.qf);
    if (!n) { handle[s] = { p: T.c, a: T.a }; console.log(s, 'arm cost', best.c.toFixed(2), 'hand off', (marks[s].c.clone().applyQuaternion(a.qh).add(a.W).distanceTo(T.c) * 1000).toFixed(2), 'mm'); } } });

// ---- 6. write it ----
const round = x => typeof x === 'number' ? +x.toFixed(5) : x?.isVector3 ? round(x.toArray()) : Array.isArray(x) ? x.map(round) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, round(v)])) : x;
frames.forEach((f, k) => { f.root = root.clone().add(settle[k]); f.leg = [angles[k].hip, angles[k].knee, angles[k].ankle]; for (const key in rollers) f[key] = move(rollers[key].path[k]); if (rail) f.slide = [-rail.slides[k]]; });
show(frames[0].pose, root); let sole = null;
if (ball) { const { n, t } = ball, half = [0.31, 0.01, 0.23], c = move(ball.at).setX(0).addScaledVector(n, ball.low - 0.0006); // the plate starts just behind the balls of the feet, so the heels hang free
  sole = { c, n, dir: rail.dir, feet: half[2] - M.calf.edge, box: { c: c.clone().addScaledVector(n, -half[1]).addScaledVector(t, half[2] - M.calf.edge), half, q: new Q().setFromRotationMatrix(new M4().makeBasis(X, n, t)).toArray() } }; }
else if (rail) { // the plate lies against the soles
  const P = rig.skinned(), n = new V(0, -Math.sin(M.press.plate * R), -Math.cos(M.press.plate * R)); let lo = 9, pts = []; for (let i = 0; i < nv; i++) if (/^(foot|toes)/.test(name(i))) { const q = new V(0, P[i * 3 + 1], P[i * 3 + 2]); lo = Math.min(lo, q.dot(n)); pts.push(q); }
  const c = pts.filter(q => q.dot(n) < lo + 0.02).reduce((a, q) => a.add(q), new V()).divideScalar(pts.filter(q => q.dot(n) < lo + 0.02).length); c.addScaledVector(n, lo + 0.0006 - c.dot(n)); sole = { c, n, dir: rail.dir }; }
Object.assign(out, { pads: pads.map(p => ({ name: p.name, c: move(p.c), half: p.half, n: p.n, t: p.t })), rollers: Object.fromEntries(Object.entries(rollers).map(([k, r]) => [k, { r: r.r, half: r.half }])), knee: move(J0.knee), hip: move(J0.hip), handle, sole, frames });
fs.writeFileSync(`src/exercises/${id}/table.js`, `// Made by tools/fit-machine.mjs from measured.js. frames[0] is the start of the rep, the last frame is the turn.\nexport const T = ${JSON.stringify(round(out))};\n`);
show(frames[0].pose, root); for (const s of ['L']) console.log(Object.entries(armAngles(rig, s, AF[s])).map(([k, v]) => k + ' ' + v.toFixed(0)).join(', '));
console.log(id, 'hip', angles[0].hip.toFixed(0), '>', angles[40].hip.toFixed(0), 'knee', angles[0].knee.toFixed(0), '>', angles[40].knee.toFixed(0), 'ankle', angles[0].ankle.toFixed(0), '>', angles[40].ankle.toFixed(0), rail ? 'travel ' + rail.travel.toFixed(3) : '', Object.entries(rollers).map(([k, r]) => `${k} fit varies ${(r.gapSpread * 1000).toFixed(1)} mm`).join(' '));
