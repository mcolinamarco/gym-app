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
import { gripFromRef as gfr, handFrame } from '../src/core/hand-grip.js';
// thumb end joint bent 25 deg toward the pad: the mean of the measured grasps whose thumb tip curls round the object
// (0, 2, 4: 21-30 deg); the picked grasp holds it bent backward 37 deg, which looks wrong round a bar (Miguel, 2026-11-29)
const THUMB_IP = 0.14;   // rad about the rig's end-joint hinge = 25 deg from straight
const PADMAX = +(process.env.PADMAX ?? 35);
const ONLY = process.env.GRASP != null ? +process.env.GRASP : null;
const gripFromRef = (rig, s, j, k, turn) => gfr(rig, s, j, k, turn, { thumbIP: THUMB_IP });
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

function nelder(f, x0, step, iters) {
  const n = x0.length; let S = [x0.slice()]; for (let i = 0; i < n; i++) { const x = x0.slice(); x[i] += step[i]; S.push(x); }
  let F = S.map(f);
  for (let it = 0; it < iters; it++) {
    const o = F.map((v, i) => i).sort((a, b) => F[a] - F[b]); S = o.map(i => S[i]); F = o.map(i => F[i]);
    const c = Array(n).fill(0); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) c[j] += S[i][j] / n;
    const ref = c.map((v, j) => v + (v - S[n][j])), fr = f(ref);
    if (fr < F[0]) { const ex = c.map((v, j) => v + 2 * (v - S[n][j])), fe = f(ex); if (fe < fr) { S[n] = ex; F[n] = fe; } else { S[n] = ref; F[n] = fr; } }
    else if (fr < F[n - 1]) { S[n] = ref; F[n] = fr; }
    else { const co = c.map((v, j) => v + 0.5 * (S[n][j] - v)), fc = f(co); if (fc < F[n]) { S[n] = co; F[n] = fc; } else { for (let i = 1; i <= n; i++) { S[i] = S[i].map((v, j) => S[0][j] + 0.5 * (v - S[0][j])); F[i] = f(S[i]); } } }
  }
  const b = F.indexOf(Math.min(...F)); return { x: S[b], f: F[b] };
}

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
  const tipD = () => { const J2 = joints(); return segDist(J2.f13[1], J2.f22[0], J2.f22[1]); };
  // thumb: the smallest change from the measured thumb (a turn at its base, any axis, plus its knuckle bend k1) so
  // that it rests on the bar or the index finger without entering them, with its pad facing the bar. (Turning it
  // round the bar axis alone, as before, left the pad facing sideways: Miguel 2026-11-29, "thumb rotated".)
  const toTurn = x => { const n = Math.hypot(x[0], x[1], x[2]); return n < 1e-6 ? null : [[x[0] / n, x[1] / n, x[2] / n], n]; };
  // pad side of a thumb segment from the skin itself: the flesh of a finger segment sits on the pad side of its bone
  // (the bone runs close to the nail), so the cross-section's centre is offset toward the pad. Hinge conventions
  // can't flip this. Returns the worse of the two thumb segments' angles between pad and the way to the bar axis.
  const padNow = () => { const J2 = joints(); let worst = 0;
    for (const g of ['f12', 'f13']) { const [h, t] = J2[g], d = sub(t, h), L = Math.hypot(...d), ad = d.map(x => x / L); const cen = [0, 0, 0]; let n = 0;
      for (const i of grp[g]) { const v = sub(L3(i), h), x = dot(v, ad); if (x < 0.25 * L || x > 0.75 * L) continue; for (let j = 0; j < 3; j++) cen[j] += v[j] - ad[j] * x; n++; }
      const m = h.map((v, i) => v + d[i] * 0.5); let tb = sub(c, m); const al = dot(tb, ax); tb = tb.map((v, i) => v - ax[i] * al); const at = dot(tb, ad); tb = tb.map((v, i) => v - ad[i] * at);
      worst = Math.max(worst, Math.acos(Math.max(-1, Math.min(1, dot(cen, tb) / Math.hypot(...cen) / Math.hypot(...tb)))) * 180 / Math.PI); }
    return worst; };
  const padAng = x => { skinHand(gripFromRef(rig, s, ref.joints, { ...k, 1: x[3] }, toTurn(x))); return padNow(); };
  const cost = x => {
    if (x[3] < 0.3 || x[3] > 1.8) return 1e6;
    const pa = padAng(x); skinHand(gripFromRef(rig, s, ref.joints, { ...k, 1: x[3] }, toTurn(x))); const h = thumbHit() * 1000;
    let f = 30 * (x[0] ** 2 + x[1] ** 2 + x[2] ** 2) + 3 * (x[3] - 1) ** 2;
    if (h < 1.5) f += 20 * (1.5 - h) ** 2; if (h > 3) f += 2 * (h - 3) ** 2;
    if (pa > PADMAX) f += ((pa - PADMAX) / 2) ** 2;
    return f;
  };
  let best = { x: [0, 0, 0, 1], f: cost([0, 0, 0, 1]) };
  // starting points: as measured, turned round the bar, and twisted round the thumb's own length
  const Jm = joints(), tl = sub(Jm.f13[0], Jm.f11[0]), tn = Math.hypot(...tl), ta = tl.map(v => v / tn);
  const starts = [[0, 0, 0, 1]]; for (const g of [0.4, -0.4]) starts.push([ax[0] * g, ax[1] * g, ax[2] * g, 1]);
  for (const g of [0.8, -0.8, 1.6, -1.6, 2.6, -2.6]) starts.push([ta[0] * g, ta[1] * g, ta[2] * g, 1]);
  for (const x0 of starts) {
    let r = nelder(cost, x0, [0.15, 0.15, 0.15, 0.2], 150); r = nelder(cost, r.x, [0.04, 0.04, 0.04, 0.05], 100); if (r.f < best.f) best = r; }
  k[1] = best.x[3]; const turnT = toTurn(best.x), turn = turnT ? turnT[1] : 0, TA = turnT ? turnT[0] : ax;
  const padDeg = padAng(best.x); skinHand(gripFromRef(rig, s, ref.joints, k, turnT)); const thumbGap = thumbHit() * 1000;
  const q = gripFromRef(rig, s, ref.joints, k, turnT); skinHand(q);
  const near = {}; for (const g in grp) near[g] = +((pen([g])) * 1000).toFixed(1);
  const dev = [1, 2, 3, 4, 5].reduce((a, f) => a + (k[f] - 1) ** 2, 0) + turn ** 2 + (padDeg > PADMAX + 5 ? 1 : 0);
  return { k, turn, ax, TA, c, q, dev, near, padDeg: +padDeg.toFixed(0), thumbGap: +thumbGap.toFixed(1), tipToIndexMm: +(tipD() * 1000).toFixed(1) };
}

function solve(ref, r) {
  let best = null;
  // tilt of the bar across the palm (little-finger end toward the wrist): at most 17 deg. The measured grasps tilt
  // their objects 23-46 deg, but they had free wrists; a hanging bar at that tilt would need the wrist bent
  // toward the thumb past its normal range (about 20 deg), so the bar stays near the knuckle line (judgement).
  for (let cu = (process.env.CU ? +process.env.CU : 0.080); cu <= (process.env.CU ? +process.env.CU + 0.001 : 0.1401); cu += 0.005) for (let tilt = (process.env.TILT ? +process.env.TILT : -0.3); tilt <= (process.env.TILT ? +process.env.TILT + 0.001 : 0.001); tilt += 0.05) {
    const R = fit(ref, r, cu, tilt); if (!best || R.dev < best.dev) best = { ...R, cu, tilt };
  }
  return best;
}

const out = {};
for (const [name, r] of [['bar28', 0.014], ['handle29', 0.0145]]) {
  const res = GRASPS.map((g, gi) => [g, gi]).filter(([g, gi]) => ONLY == null || gi === ONLY).map(([g, gi]) => { const t0 = Date.now(); const R = solve(g, r); console.log(name, gi, g.object, 'dev', R.dev.toFixed(3), 'cu', R.cu.toFixed(3), 'cv', R.c[2].toFixed(4), 'tilt', R.tilt.toFixed(2), 'k', JSON.stringify(R.k), 'turn', R.turn.toFixed(3), 'axis', R.TA.map(t => t.toFixed(2)).join(','), 'pad', R.padDeg, 'gap', R.thumbGap, 'tip->index', R.tipToIndexMm, (Date.now() - t0) / 1000 + 's'); console.log('   near mm', JSON.stringify(R.near)); return { gi, ...R }; });
  const pick = res.sort((a, b) => a.dev - b.dev)[0];
  // bar centre and axis in the hand bone's own space (bind offsets from the hand bone head)
  const cB = F.w.clone().add(F.map(pick.c)).sub(Hh), aB = F.map(pick.ax).normalize();
  out[name] = { grasp: pick.gi, r, k: Object.fromEntries(Object.entries(pick.k).map(([f, x]) => [f, +x.toFixed(3)])), turn: [pick.TA.map(t => +t.toFixed(4)), +pick.turn.toFixed(4)],
    bar: { c: cB.toArray().map(t => +t.toFixed(5)), ax: aB.toArray().map(t => +t.toFixed(5)) }, gapsMm: pick.near, tipToIndexMm: pick.tipToIndexMm };
  // finished rotations per side, so exercises can use them without the rig (rig.apply grip.q)
  out[name].q = {}; for (const sd of ['L', 'R']) out[name].q[sd] = Object.fromEntries(Object.entries(gripFromRef(rig, sd, GRASPS[pick.gi].joints, pick.k, [pick.TA, pick.turn])).map(([b, q]) => [b, q.map(t => +t.toFixed(6))]));
  console.log('PICK', name, JSON.stringify(out[name]));
}
writeFileSync(new URL('../src/core/hand-grip-data.js', import.meta.url), `// Written by tools/solve-hand-grip.mjs: the measured grasp fitted round each bar (see that file).
// grasp: index in hand-ref.js GRASPS; k: closing factor per finger (1 = as measured); turn: thumb turn at its base;
// bar: centre and axis in the left hand bone's space (metres; mirror x for the right hand).
// q: the finished finger and thumb rotations per hand (rig.apply grip.q).
export const HAND_GRIPS = ${JSON.stringify(out, null, 1)};
`);
