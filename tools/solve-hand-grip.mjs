// Fits the measured hand grasps (src/core/hand-ref.js) round a bar of a given radius, without the skin entering
// the bar or the thumb entering the fingers. For each measured grasp it searches:
//   the bar position and tilt in the hand, each finger's closing factor k (1 = as measured), and the thumb's
//   turn at its base (to wrap round a thinner bar), keeping all of them as close to the measurement as it can (skin kept 1.5 mm clear of the bar, room for the arm fit),
// with every finger's middle or end segment resting on the bar (0-1 mm), the palm or finger base against it,
// and the thumb pad on the bar or on the index finger. It keeps the grasp that needs the least change.
// Usage: node tools/solve-hand-grip.mjs   (writes src/core/hand-grip-data.js)
import * as THREE from 'three';
import { writeFileSync } from 'fs';
import { Rig, decode } from '../src/core/rig.js';
import { GRASPS } from '../src/core/hand-ref.js';
import { gripFromRef, handFrame } from '../src/core/hand-grip.js';
const { META, BODY } = await import('../src/core/body_c.js');
const rig = new Rig(META, decode(META, BODY));
const s = 'L', V = THREE.Vector3;
const F = handFrame(rig, s), Hh = rig.H[rig.bi['hand' + s]];
const hb = rig.bones[rig.bi['hand' + s]];

// hand vertices and the bone each mainly follows
const grp = {}; const all = [];
for (let i = 0; i < rig.d.nv; i++) {
  const n = rig.names[rig.d.si[i * 4]]; if (!/^(hand|f\d\d)L$/.test(n)) continue;
  const g = n.slice(0, -1); (grp[g] = grp[g] || []).push(i); all.push(i);
}
// palm vertices: hand bone, in front of the wrist crease, not on the thumb side ball
const v = new V();
const local = new Float32Array(rig.d.nv * 3);
function skinHand(q) {
  rig.apply({}, 0.55, { [s]: { q } }); rig.root.updateMatrixWorld(true);
  const inv = hb.matrixWorld.clone().invert();
  for (const i of all) {
    v.fromBufferAttribute(rig.geo.attributes.position, i); rig.mesh.applyBoneTransform(i, v);
    v.applyMatrix4(rig.mesh.matrixWorld).applyMatrix4(inv).add(Hh).sub(F.w);    // bind-space offset from the wrist
    local[i * 3] = v.dot(F.u); local[i * 3 + 1] = v.dot(F.a); local[i * 3 + 2] = v.dot(F.v);
  }
}
const L3 = i => [local[i * 3], local[i * 3 + 1], local[i * 3 + 2]];
// bind-frame joint positions (u, a, v) of the posed hand, for capsules
function joints() {
  const inv = hb.matrixWorld.clone().invert(), o = {};
  for (const n of ['f11', 'f12', 'f13', 'f21', 'f22', 'f23', 'f31', 'f32', 'f33', 'f41', 'f42', 'f43', 'f51', 'f52', 'f53']) {
    const i = rig.bi[n + s], b = rig.bones[i];
    const h = b.getWorldPosition(new V()).applyMatrix4(inv).add(Hh).sub(F.w);
    const t = rig.T[i].clone().sub(rig.H[i]).applyMatrix4(b.matrixWorld).applyMatrix4(inv).add(Hh).sub(F.w);
    o[n] = [[h.dot(F.u), h.dot(F.a), h.dot(F.v)], [t.dot(F.u), t.dot(F.a), t.dot(F.v)]];
  }
  return o;
}
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function segDist(p, a, b) { const ab = sub(b, a), t = Math.max(0, Math.min(1, dot(sub(p, a), ab) / dot(ab, ab))); const c = [a[0] + ab[0] * t, a[1] + ab[1] * t, a[2] + ab[2] * t]; return Math.hypot(...sub(p, c)); }

// finger thickness: half the skin cross-section near the middle of each segment (rest pose), for the capsules
skinHand(gripFromRef(rig, s, GRASPS[0].joints));
const RAD = {};
{ const J = joints(); for (const n in J) { const ids = grp[n] || []; let sum = 0, c = 0; for (const i of ids) { sum += segDist(L3(i), J[n][0], J[n][1]); c++; } RAD[n] = c ? sum / c : 0.008; } }

// Sequential fit, the way a hand closes on a bar: the bar rests against the palm at the base of the fingers,
// each finger closes (all its joints together, measured proportions kept) until it touches the bar, then the
// thumb wraps round the bar from the other side until it touches the bar or the index finger.
function fit(ref, r, cu, tilt) {
  const ax = [Math.sin(tilt), Math.cos(tilt), 0];
  const dAx = (p, c) => { const d = sub(p, c), t = dot(d, ax); return Math.hypot(d[0] - ax[0] * t, d[1] - ax[1] * t, d[2] - ax[2] * t); };
  // 1) open hand at the measured shape but half closed, to find the palm surface under the bar
  skinHand(gripFromRef(rig, s, ref.joints, { 1: 1, 2: 0.2, 3: 0.2, 4: 0.2, 5: 0.2 }));
  let cv = -1;
  for (const i of grp.hand) { const p = L3(i); const d0 = sub(p, [cu, 0, 0]); const along = dot(d0, ax); const q = sub(d0, ax.map(x => x * along));
    if (Math.abs(q[0]) < r) cv = Math.max(cv, p[2] + Math.sqrt(r * r - q[0] * q[0])); }
  const c = [cu, 0, cv + 0.0005];
  const pen = (names) => { let m = 1e9; for (const g of names) for (const i of grp[g]) m = Math.min(m, dAx(L3(i), c) - r); return m; };
  // 2) fingers: bisection on k per finger (independent chains)
  const lo = { 2: 0.2, 3: 0.2, 4: 0.2, 5: 0.2 }, hi = { 2: 2.2, 3: 2.2, 4: 2.2, 5: 2.2 };
  for (let it = 0; it < 12; it++) {
    const k = { 1: 1 }; for (const f of [2, 3, 4, 5]) k[f] = (lo[f] + hi[f]) / 2;
    skinHand(gripFromRef(rig, s, ref.joints, k));
    for (const f of [2, 3, 4, 5]) { if (pen([`f${f}1`, `f${f}2`, `f${f}3`]) < 0.0015) hi[f] = k[f]; else lo[f] = k[f]; }
  }
  const k = { 1: 1 }; for (const f of [2, 3, 4, 5]) k[f] = lo[f];
  // 3) thumb: turn about the bar axis until it touches the bar or the fingers, then bend
  skinHand(gripFromRef(rig, s, ref.joints, k)); const J = joints();
  const thumbHit = () => { const J2 = joints(); let m = pen(['f11', 'f12', 'f13']), mf = 1e9;
    for (const g of ['f12', 'f13']) for (const i of grp[g]) for (const n of ['f21', 'f22', 'f23', 'f31', 'f32', 'f33']) mf = Math.min(mf, segDist(L3(i), J2[n][0], J2[n][1]) - RAD[n]);
    return Math.min(m, mf); };
  // direction that wraps: the one that brings the thumb tip toward the index finger's middle bone
  const tipD = () => { const J2 = joints(); return segDist(J2.f13[1], J2.f22[0], J2.f22[1]); };
  let sgn = 1; { skinHand(gripFromRef(rig, s, ref.joints, k, [ax, 0.1])); const a = tipD(); skinHand(gripFromRef(rig, s, ref.joints, k, [ax, -0.1])); sgn = tipD() < a ? -1 : 1; }
  let tl = -0.6, th = 0.9;
  skinHand(gripFromRef(rig, s, ref.joints, k, [ax, 0])); if (thumbHit() < 0.0015) { th = 0; } else tl = 0;
  for (let it = 0; it < 12; it++) { const m = (tl + th) / 2; skinHand(gripFromRef(rig, s, ref.joints, k, [ax, sgn * m])); if (thumbHit() < 0.0015) th = m; else tl = m; }
  const turn = sgn * tl;
  let bl = 0.3, bh = 2.2;
  for (let it = 0; it < 12; it++) { const m = (bl + bh) / 2; skinHand(gripFromRef(rig, s, ref.joints, { ...k, 1: m }, [ax, turn])); if (thumbHit() < 0.0015) bh = m; else bl = m; }
  k[1] = Math.min(bl, 1.6);
  const q = gripFromRef(rig, s, ref.joints, k, [ax, turn]); skinHand(q);
  const near = {}; for (const g in grp) near[g] = +((pen([g])) * 1000).toFixed(1);
  const dev = [1, 2, 3, 4, 5].reduce((a, f) => a + (k[f] - 1) ** 2, 0) + turn ** 2;
  return { k, turn, ax, c, q, dev, near, tipToIndexMm: +(tipD() * 1000).toFixed(1) };
}

function solve(ref, r) {
  let best = null;
  // tilt of the bar across the palm (little-finger end toward the wrist): at most 17 deg. The measured grasps tilt
  // their objects 23-46 deg, but they had free wrists; a hanging bar at that tilt would need the wrist bent
  // toward the thumb past its normal range (about 20 deg), so the bar stays near the knuckle line (judgement).
  for (let cu = 0.080; cu <= 0.1401; cu += 0.005) for (let tilt = -0.3; tilt <= 0.001; tilt += 0.05) {
    const R = fit(ref, r, cu, tilt); if (!best || R.dev < best.dev) best = { ...R, cu, tilt };
  }
  return best;
}

const out = {};
for (const [name, r] of [['bar28', 0.014], ['handle29', 0.0145]]) {
  const res = GRASPS.map((g, gi) => { const t0 = Date.now(); const R = solve(g, r); console.log(name, gi, g.object, 'dev', R.dev.toFixed(3), 'cu', R.cu.toFixed(3), 'cv', R.c[2].toFixed(4), 'tilt', R.tilt.toFixed(2), 'k', JSON.stringify(R.k), 'turn', R.turn.toFixed(3), 'tip->index', R.tipToIndexMm, (Date.now() - t0) / 1000 + 's'); console.log('   near mm', JSON.stringify(R.near)); return { gi, ...R }; });
  const pick = res.sort((a, b) => a.dev - b.dev)[0];
  // bar centre and axis in the hand bone's own space (bind offsets from the hand bone head)
  const cB = F.w.clone().add(F.map(pick.c)).sub(Hh), aB = F.map(pick.ax).normalize();
  out[name] = { grasp: pick.gi, r, k: Object.fromEntries(Object.entries(pick.k).map(([f, x]) => [f, +x.toFixed(3)])), turn: [pick.ax.map(t => +t.toFixed(4)), +pick.turn.toFixed(4)],
    bar: { c: cB.toArray().map(t => +t.toFixed(5)), ax: aB.toArray().map(t => +t.toFixed(5)) }, gapsMm: pick.near, tipToIndexMm: pick.tipToIndexMm };
  // finished rotations per side, so exercises can use them without the rig (rig.apply grip.q)
  out[name].q = {}; for (const sd of ['L', 'R']) out[name].q[sd] = Object.fromEntries(Object.entries(gripFromRef(rig, sd, GRASPS[pick.gi].joints, pick.k, [pick.ax, pick.turn])).map(([b, q]) => [b, q.map(t => +t.toFixed(6))]));
  console.log('PICK', name, JSON.stringify(out[name]));
}
writeFileSync(new URL('../src/core/hand-grip-data.js', import.meta.url), `// Written by tools/solve-hand-grip.mjs: the measured grasp fitted round each bar (see that file).
// grasp: index in hand-ref.js GRASPS; k: closing factor per finger (1 = as measured); turn: thumb turn at its base;
// bar: centre and axis in the left hand bone's space (metres; mirror x for the right hand).
// q: the finished finger and thumb rotations per hand (rig.apply grip.q).
export const HAND_GRIPS = ${JSON.stringify(out, null, 1)};
`);
