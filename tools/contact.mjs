// One contact and balance rule for every new exercise, whatever holds the body up: feet, a seat, a bench, a thigh pad,
// hands on the floor, or hands hanging from a bar, with free weights or cables pulling on it.
//
// An exercise's create() returns, next to update() and poseAt():
//   supports(): what the body can push against, in world space, for the pose shown now. Each is
//       { name, plane: { p, n, x?: [lo, hi], z?: [lo, hi] } }   a flat surface (the floor: p [0,0,0], n [0,1,0])
//       { name, box: { c, half, q? } }                          a block (bench pad, seat); q = quaternion [x,y,z,w]
//       { name, cyl: { p, a, r, half } }                        a round pad or roller: centre, axis, radius, half length
//     plus optional mu (friction, default 0.5), parts (RegExp of bone names that are meant to touch it),
//     need: true (some of those parts must touch it in every pose), solid: false (push only, no clipping check).
//   loads(): forces on the body in body weights: { name, p, f }. A free weight of 0.4 body weight: f [0,-0.4,0] at its
//     centre. A cable: the tension times the direction from the hand to the pulley, at the hand.
//   handles(side): what the hand holds (see hands.mjs); add fixed: true if it can't move (pull-up bar, machine
//     handle), so the hand may also hold the body with it.
//
// Balance: the body is in balance if pushes from what it touches (never pulls, and within friction) plus its fixed
// handles can cancel gravity and the loads, in force and in turning. Segment masses: de Leva 1996 (male).
// This treats each pose as still; it says nothing about speed or about how hard the effort is. A fast exercise (swing, walk,
// jump) returns moving: seconds from create(): then what it takes to speed up and slow every part of the body and the weights is
// added to the forces (moving.mjs). In the air, where nothing touches, that means the body has to
// follow a free fall. It is read at every frame of the table, and check.mjs looks at all of them.
import * as THREE from 'three';
import { gripMarker } from '../src/core/hand-grip.js';
import { inertia, MOVING_OFF } from './moving.mjs';
const V = THREE.Vector3, Q = THREE.Quaternion, vec = a => (a.isVector3 ? a.clone() : new V(...a));
export const TOUCH = 0.004, DEEP = 0.001, OFF = 0.01, STEPS = [0.005, 0.01, 0.02, 0.03];
const MASS = { trunk: .4346, headneck: .0694, upperarm: .0271, forearm: .0162, hand: .0061, thigh: .1416, shin: .0433, foot: .0137 };
const seg = n => n.replace(/[LR]$/, '').replace(/^f\d\d$/, 'hand').replace(/^toes$/, 'foot').replace(/^(hips|spine|chest)\d*$/, 'trunk').replace(/^(neck|head)$/, 'headneck');

// share of the body's mass carried by each skin point: each segment's mass spread over its skin area
export function bodyMass(rig) {
  const { nv, idx, pos: B } = rig.d, area = new Float64Array(nv), v = i => new V().fromArray(B, i * 3), sum = {}, key = i => { const n = rig.names[rig.dom[i]], s = seg(n); return MASS[s] && /^(trunk|headneck)$/.test(s) ? s : s + n.slice(-1); };
  for (let t = 0; t < idx.length; t += 3) { const [a, b, c] = [idx[t], idx[t + 1], idx[t + 2]], p = v(a), s = v(b).sub(p).cross(v(c).sub(p)).length() / 6; area[a] += s; area[b] += s; area[c] += s; }
  for (let i = 0; i < nv; i++) { const s = seg(rig.names[rig.dom[i]]); if (!MASS[s]) throw new Error('no segment mass for bone ' + rig.names[rig.dom[i]]); sum[key(i)] = (sum[key(i)] || 0) + area[i]; }
  const w = new Float64Array(nv); let tot = 0; for (let i = 0; i < nv; i++) tot += w[i] = MASS[seg(rig.names[rig.dom[i]])] * area[i] / sum[key(i)];
  return w.map(x => x / tot);
}
export const centreOfMass = (P, w) => { const c = new V(); for (let i = 0; i < w.length; i++) { c.x += P[i * 3] * w[i]; c.y += P[i * 3 + 1] * w[i]; c.z += P[i * 3 + 2] * w[i]; } return c; };

// signed distance to a support (negative = inside) and the direction it pushes in; null where it doesn't apply
export function surface(s) {
  if (s.plane) { const p = vec(s.plane.p), n = vec(s.plane.n).normalize(), { x, z } = s.plane; return q => (x && (q.x < x[0] || q.x > x[1])) || (z && (q.z < z[0] || q.z > z[1])) ? null : [q.clone().sub(p).dot(n), n]; }
  if (s.box) { const c = vec(s.box.c), h = vec(s.box.half), r = s.box.q ? new Q(...(s.box.q.isQuaternion ? s.box.q.toArray() : s.box.q)) : new Q(), inv = r.clone().invert();
    return q => { const l = q.clone().sub(c).applyQuaternion(inv), d = ['x', 'y', 'z'].map(k => Math.abs(l[k]) - h[k]), m = Math.max(...d);
      if (m <= 0) { const k = d.indexOf(m), n = new V(); n.setComponent(k, Math.sign(l.getComponent(k)) || 1); return [m, n.applyQuaternion(r)]; }
      const n = new V(...d.map((x, k) => Math.max(0, x) * Math.sign(l.getComponent(k)))), L = n.length(); return [L, n.divideScalar(L).applyQuaternion(r)]; }; }
  if (s.cyl) { const p = vec(s.cyl.p), a = vec(s.cyl.a).normalize(), { r, half } = s.cyl; return q => { const o = q.clone().sub(p), t = o.dot(a); if (Math.abs(t) > half) return null; o.addScaledVector(a, -t); const d = o.length(); return [d - r, d > 1e-9 ? o.divideScalar(d) : new V(0, 1, 0)]; }; }
  throw new Error(`support "${s.name}" needs a plane, box or cyl`);
}

// smallest |A x - b| with every x >= 0 (Lawson-Hanson); A is a list of columns
export function pushOnly(cols, b) {
  const m = b.length, x = new Float64Array(cols.length), set = [], dot = (u, v) => { let s = 0; for (let i = 0; i < m; i++) s += u[i] * v[i]; return s; }; let r = Float64Array.from(b);
  const lsq = S => { const n = S.length, M = S.map((i, a) => [...S.map((j, c) => dot(cols[i], cols[j]) + (a === c ? 1e-12 : 0)), dot(cols[i], b)]);
    for (let i = 0; i < n; i++) { let p = i; for (let j = i + 1; j < n; j++) if (Math.abs(M[j][i]) > Math.abs(M[p][i])) p = j; [M[i], M[p]] = [M[p], M[i]]; if (Math.abs(M[i][i]) < 1e-15) return null; for (let j = 0; j < n; j++) if (j !== i) { const f = M[j][i] / M[i][i]; for (let k = i; k <= n; k++) M[j][k] -= f * M[i][k]; } }
    return M.map((R, i) => R[n] / R[i]); };
  for (let it = 0; it < 200; it++) {
    let best = 1e-10, j = -1; for (let i = 0; i < cols.length; i++) { if (set.includes(i)) continue; const g = dot(cols[i], r); if (g > best) { best = g; j = i; } } if (j < 0) break; set.push(j);
    for (;;) { const z = lsq(set); if (!z) { set.pop(); break; } if (z.every(v => v > 1e-13)) { x.fill(0); set.forEach((i, k) => { x[i] = z[k]; }); break; }
      let a = 1; set.forEach((i, k) => { if (z[k] <= 1e-13) a = Math.min(a, x[i] / (x[i] - z[k] || 1e-30)); }); set.forEach((i, k) => { x[i] += a * (z[k] - x[i]); }); for (let k = set.length - 1; k >= 0; k--) if (x[set[k]] <= 1e-13) { x[set[k]] = 0; set.splice(k, 1); } if (!set.length) break; }
    r = Float64Array.from(b); set.forEach(i => { for (let k = 0; k < m; k++) r[k] -= x[i] * cols[i][k]; }); if (Math.sqrt(dot(r, r)) < 1e-7) break;
  }
  return { x, miss: Math.sqrt(dot(r, r)) };
}

// contacts: [{ p, n, mu, from }] pushes; holds: [{ p, from }] pull or push any way, on the handle's centre line: a hand
// can't be relied on to twist a round bar, so a hanging body has to hang straight under it. Forces in body weights, turning in body weights x metres.
export function balance({ com, loads = [], contacts, holds = [], push = [0, 0, 0], turn = [0, 0, 0], off = OFF }) { // push, turn: forces and turning that act on no particular point (moving.mjs)
  const cols = [], from = [], col = (f, p, name) => { const t = p.clone().sub(com).cross(f); cols.push([f.x, f.y, f.z, t.x, t.y, t.z]); from.push([name, f]); };
  for (const c of contacts) { const a = Math.abs(c.n.x) < 0.8 ? new V(1, 0, 0) : new V(0, 0, 1), t1 = a.cross(c.n).normalize(), t2 = c.n.clone().cross(t1); for (let k = 0; k < 6; k++) col(c.n.clone().addScaledVector(t1, c.mu * Math.cos(k * Math.PI / 3)).addScaledVector(t2, c.mu * Math.sin(k * Math.PI / 3)), c.p, c.from); }
  for (const h of holds) for (const d of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) col(new V(...d), h.p, h.from);
  const F = new V(0, -1, 0).add(vec(push)), T = vec(turn); for (const l of loads) { const f = vec(l.f); F.add(f); T.add(vec(l.p).sub(com).cross(f)); }
  const need = shift => { const t = T.clone().add(shift.clone().cross(new V(0, -1, 0))); return [-F.x, -F.y, -F.z, -t.x, -t.y, -t.z]; };
  const want = need(new V()), s = pushOnly(cols, want), carried = {}, missing = want.map((v, i) => v - s.x.reduce((a, x, j) => x ? a + x * cols[j][i] : a, 0)); s.x.forEach((v, i) => { if (v) { const c = (carried[from[i][0]] ??= new V()); c.addScaledVector(from[i][1], v); } });
  return { miss: s.miss, missing, carried, holds: s.miss < off, room: () => { let m = 0; for (const d of STEPS) { if (![[d, 0], [-d, 0], [0, d], [0, -d]].every(([x, z]) => pushOnly(cols, need(new V(x, 0, z))).miss < OFF * 0.1 + s.miss)) break; m = d; } return m; } };
}

// at most n points of a contact patch, spread out so its corners are always among them
function spread(list, n = 14) { if (list.length <= n) return list; const c = list.reduce((a, x) => a.add(x.p), new V()).divideScalar(list.length), far = list.map(x => x.p.distanceTo(c)), out = []; for (let k = 0; k < n; k++) { let j = 0; far.forEach((d, i) => { if (d > far[j]) j = i; }); out.push(list[j]); list.forEach((x, i) => { const d = x.p.distanceTo(list[j].p); far[i] = k ? Math.min(far[i], d) : d; }); } return out; }

export function contactCheck(rig, inst) {
  if (!inst.supports) throw new Error('a new exercise needs supports() (see tools/contact.mjs)');
  const w = bodyMass(rig), nv = rig.d.nv, hand = Uint8Array.from({ length: nv }, (_, i) => +/^(hand|f\d\d)/.test(rig.names[rig.dom[i]])), marks = {};
  return (P, t) => {
    const out = { problems: 0, faults: [] }, say = (k, v) => { out.problems++; out.faults.push([k, v]); }, contacts = [], q = new V();
    for (const s of inst.supports()) { const d = surface(s), list = []; let deep = 0;
      for (let i = 0; i < nv; i++) { const r = d(q.fromArray(P, i * 3)); if (!r) continue; if (r[0] < -DEEP && s.solid !== false) deep = Math.min(deep, r[0]); if (r[0] < TOUCH && r[0] > -0.03 && (!s.parts || s.parts.test(rig.names[rig.dom[i]]))) list.push({ p: q.clone(), n: r[1].clone(), mu: s.mu ?? 0.5, from: s.name }); }
      if (deep) say(`body inside ${s.name} (mm)`, deep * 1000); if (s.need && !list.length) say(`nothing touches ${s.name}`, 0); contacts.push(...spread(list)); }
    const holds = [];
    if (inst.handles) for (const k of ['L', 'R']) { const h = inst.handles(k); if (!h) continue; const p = vec(h.p), a = vec(h.a).normalize(), at = v => { const o = v.clone().sub(p), t = o.dot(a); return [o.addScaledVector(a, -t).length(), t]; };
      if (h.grip) { const m = (marks[k + h.grip] ??= gripMarker(rig, k, h.grip)); m.updateWorldMatrix(true, false); const c = m.getWorldPosition(new V()), [off, t] = at(c), turn = Math.acos(Math.min(1, Math.abs(new V(1, 0, 0).applyQuaternion(m.getWorldQuaternion(new Q())).dot(a)))) * 180 / Math.PI; out.gripOff = Math.max(out.gripOff || 0, off); if (off > 0.002) say(`${k} hand off its handle (mm)`, off * 1000); if (turn > 5) say(`${k} hand turned on its handle (deg)`, turn); if (h.length && Math.abs(t) > h.length) say(`${k} hand past the end of its handle (mm)`, t * 1000);
        if (h.fixed) { const on = p.clone().addScaledVector(a, t); for (const z of [-0.035, 0.035]) holds.push({ p: on.clone().addScaledVector(a, z), from: `${k} hand` }); } }
      else if (h.fixed) throw new Error('a fixed handle needs its grip name');
      let deep = 0; for (let i = 0; i < nv; i++) { if (hand[i]) continue; const [r, t] = at(q.fromArray(P, i * 3)); if (r < h.r - DEEP && Math.abs(t) < (h.length ?? 0.09)) deep = Math.min(deep, r - h.r); } if (deep) say(`body inside the ${k} handle (mm)`, deep * 1000); }
    const com = centreOfMass(P, w), loads = inst.loads ? inst.loads() : [];
    if (inst.moving && Math.abs(t / inst.moving - Math.round(t / inst.moving)) > 0.01) return Object.assign(out, { com, miss: 0, carried: {}, room: 0, moving: true }); // between two frames there is no acceleration of its own to read
    const b = balance({ com, loads, contacts, holds, ...(inst.moving ? { ...inertia(rig, inst, P, t, w, com, loads), off: MOVING_OFF } : {}) });
    out.com = com; out.miss = b.miss; out.carried = b.carried; out.room = b.holds && !inst.moving ? b.room() : 0; out.moving = !!inst.moving; if (!b.holds) say('out of balance (% of body weight)', b.miss * 100);
    return out;
  };
}
// one line for the report
export function contactLine(S) {
  const m = {}; for (const x of S) for (const [k, v] of x.faults) { const e = (m[k] ??= [0, 0]); e[0]++; if (Math.abs(v) > Math.abs(e[1])) e[1] = v; }
  const f = Object.entries(m).map(([k, [n, v]]) => `${k} ${+v.toFixed(1)} (${n} poses)`), grip = Math.max(...S.map(x => x.gripOff || 0)), room = Math.min(...S.map(x => x.room));
  return [f.length ? f.join(', ') : 'contacts sound and balanced in every pose', S[0].moving ? `movement included: forces and turning fit what the body touches within ${(Math.max(...S.map(x => x.miss)) * 100).toFixed(1)}% of body weight` : `balance room at least ${(room * 1000).toFixed(0)}${room >= STEPS.at(-1) ? '+' : ''} mm`, ...(grip ? [`grip centre max ${(grip * 1000).toFixed(1)} mm off the handle axis`] : [])].join(' | ');
}
