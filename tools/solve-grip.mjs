// Closes the hand round a round handle the way a hand does it, for each handle size the exercises use.
//   Fingers: each joint is a hinge. Its direction comes from the skin: the flesh of a finger segment sits on the pad
//   side of its bone, so the joint bends toward the pad. Each finger curls until all three segments rest on the handle.
//   Thumb: opposes the fingers from the other side, pads toward the handle, tip over the index/middle finger.
// Everything stays inside normal joint ranges (LIM). Writes src/core/grip-data.js.   Usage: node tools/solve-grip.mjs [name]
// Sources: finger order and handle position from Starting Strength / StrengthLog (see two-leg-rdl-video/GRIP-TARGET.md);
// finger bends compared with measured 25-39 mm handle grips (Frontiers Rehab Sci 2026: about 65/72/43 deg). Thumb
// joint angles are judgement inside the normal ranges.
import * as THREE from 'three';
import { writeFileSync } from 'fs';
import { Rig, decode } from '../src/core/rig.js';
const { META, BODY } = await import('../src/core/body_c.js');
const rig = new Rig(META, decode(META, BODY)), V = THREE.Vector3, Q = THREE.Quaternion, D = Math.PI / 180, s = 'L';
export const LIM = { mcp: [-5, 90], pip: [0, 105], dip: [0, 70], tmcp: [5, 55], tip: [8, 70], cmc: 55, cmcTwist: 40 };
const H = n => rig.H[rig.bi[n + s]], T = n => rig.T[rig.bi[n + s]], P0 = rig.d.pos;
const { si, sw, nv } = rig.d;

// hand frame: u wrist->middle knuckle, a index->little, v out of the palm
const u = H('f31').clone().sub(H('hand')).normalize(), a = H('f51').clone().sub(H('f21')); a.sub(u.clone().multiplyScalar(a.dot(u))).normalize();
const v = new V().crossVectors(a, u); if (v.dot(rig.palmNormal(s)) < 0) v.negate();
const SEG = []; for (let f = 1; f <= 5; f++) for (let j = 1; j <= 3; j++) SEG.push(`f${f}${j}`);
const bone = n => ({ h: H(n), t: n[2] < 3 ? H(n[0] + n[1] + (+n[2] + 1)) : T(n) });
// pad direction of a segment from its own skin
function padDir(n) {
  const { h, t } = bone(n), ax = t.clone().sub(h), L = ax.length(); ax.normalize(); const c = new V(); let m = 0; const p = new V(), id = rig.bi[n + s];
  for (let i = 0; i < nv; i++) { if (si[i * 4] !== id) continue; p.fromArray(P0, i * 3).sub(h); const x = p.dot(ax) / L; if (x < .25 || x > .75) continue; c.add(p.sub(ax.clone().multiplyScalar(p.dot(ax)))); m++; }
  return c.divideScalar(m).normalize();
}
const PAD = Object.fromEntries(SEG.map(n => [n, padDir(n)]));
const HINGE = {}; // hinge axis (bind space): positive angle bends toward the pad
for (let f = 1; f <= 5; f++) { const pad = new V(); for (const j of f === 1 ? [2, 3] : [1, 2]) pad.add(PAD[`f${f}${j}`]);
  for (let j = 1; j <= 3; j++) { const n = `f${f}${j}`, { h, t } = bone(n), ax = t.clone().sub(h).normalize(); HINGE[n] = new V().crossVectors(ax, f === 1 ? PAD[n] : pad).normalize(); } }

// skin points of the hand with weights restricted to hand/finger bones
const pts = []; { const ok = new Map(SEG.map(n => [rig.bi[n + s], n])); ok.set(rig.bi['hand' + s], 'hand');
  for (let i = 0; i < nv; i++) { const g = ok.get(si[i * 4]); if (!g) continue; const w = []; let sum = 0; for (let k = 0; k < 4; k++) { const x = sw[i * 4 + k]; if (!x) continue; w.push([ok.get(si[i * 4 + k]) || 'hand', x]); sum += x; } w.forEach(x => x[1] /= sum); pts.push({ g, w, p: new V().fromArray(P0, i * 3), o: new V() }); } }
const by = {}; for (const p of pts) (by[p.g] ??= []).push(p);
const need = {}; for (let f = 1; f <= 5; f++) need[f] = pts.filter(p => p.g[1] == f && p.g !== 'hand');

const M = Object.fromEntries(['hand', ...SEG].map(n => [n, new THREE.Matrix4()])), tm = new THREE.Matrix4(), one = new V(1, 1, 1);
function chain(f, qs) { let par = null; for (let j = 1; j <= 3; j++) { const n = `f${f}${j}`, h = H(n); const loc = new THREE.Matrix4().compose(h.clone(), qs[j - 1], one).multiply(tm.makeTranslation(-h.x, -h.y, -h.z)); M[n].copy(par ? par.clone().multiply(loc) : loc); par = M[n]; } }
const tv = new V();
function skin(list) { for (const p of list) { p.o.set(0, 0, 0); for (const [n, w] of p.w) p.o.addScaledVector(tv.copy(p.p).applyMatrix4(M[n]), w); } }
const hq = (n, deg) => new Q().setFromAxisAngle(HINGE[n], deg * D);
// closed fingers lie side by side: swing each finger at the knuckle (at most 20 deg) until it is square to the handle
let SPREAD = { 2: new Q(), 3: new Q(), 4: new Q(), 5: new Q() };
function squareTo(ax) { for (let f = 2; f <= 5; f++) { const d = H(`f${f}3`).clone().sub(H(`f${f}1`)).normalize(), w = PADV; let x = Math.asin(Math.max(-1, Math.min(1, d.dot(ax)))); x = Math.max(-20 * D, Math.min(20 * D, x)); const A = new Q().setFromAxisAngle(w, x), B = new Q().setFromAxisAngle(w, -x); SPREAD[f] = Math.abs(d.clone().applyQuaternion(A).dot(ax)) < Math.abs(d.clone().applyQuaternion(B).dot(ax)) ? A : B;
  // every joint of the finger then bends in one plane, square to the handle
  const inv = SPREAD[f].clone().invert(); for (let j = 1; j <= 3; j++) { const n = `f${f}${j}`, { h, t } = bone(n), al = t.clone().sub(h).normalize(), e = ax.clone().applyQuaternion(inv); e.addScaledVector(al, -e.dot(al)).normalize(); HINGE[n] = al.clone().applyAxisAngle(e, .3).dot(v) > al.dot(v) ? e : e.negate(); } } }
const PADV = v.clone();
const fq = (f, x) => [SPREAD[f].clone().multiply(hq(`f${f}1`, x[0])), hq(`f${f}2`, x[1]), hq(`f${f}3`, x[2])];
const over = (x, [lo, hi]) => Math.max(0, lo - x, x - hi);
function nelder(f, x0, step, iters) { const n = x0.length; let S = [x0.slice()]; for (let i = 0; i < n; i++) { const x = x0.slice(); x[i] += step[i]; S.push(x); } let F = S.map(f);
  for (let it = 0; it < iters; it++) { const o = F.map((_, i) => i).sort((p, q) => F[p] - F[q]); S = o.map(i => S[i]); F = o.map(i => F[i]); const c = Array(n).fill(0); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) c[j] += S[i][j] / n;
    const at = k => c.map((x, j) => x + k * (x - S[n][j])), r = at(1), fr = f(r); if (fr < F[0]) { const e = at(2), fe = f(e); if (fe < fr) { S[n] = e; F[n] = fe; } else { S[n] = r; F[n] = fr; } } else if (fr < F[n - 1]) { S[n] = r; F[n] = fr; } else { const k = at(-.5), fk = f(k); if (fk < F[n]) { S[n] = k; F[n] = fk; } else for (let i = 1; i <= n; i++) { S[i] = S[i].map((x, j) => S[0][j] + .5 * (x - S[0][j])); F[i] = f(S[i]); } } }
  const b = F.indexOf(Math.min(...F)); return { x: S[b], f: F[b] }; }

// how: where the handle may lie. cu = ahead of the knuckle line (m), tilt = little-finger side toward the wrist, vtilt = little-finger
// side out of the palm, lift = how far off the palm it may hang
function solve(r, { cu: [c0, c1] = [-0.01, 0.036], tilts = [0, -0.12, -0.24], vtilt = 0, lift: liftMax = 0.024, off = 0 } = {}, clear = 0.0008) {
  let best = null;
  for (let cu = c0; cu <= c1 + 1e-4; cu += 0.003) for (const tilt of tilts) {   // handle centre ahead of the knuckle line (base of the fingers), little-finger side toward the wrist
    const ax = a.clone().addScaledVector(u, tilt).addScaledVector(v, vtilt).normalize();
    squareTo(ax);
    // rest it on the open palm / finger bases
    for (let f = 1; f <= 5; f++) chain(f, f === 1 ? [new Q(), new Q(), new Q()] : fq(f, [35, 20, 20]));
    skin(pts); const base = H('f31').clone().addScaledVector(u, cu); let cv = -1; const n2 = new V().crossVectors(ax, v).normalize(), v2 = new V().crossVectors(n2, ax); if (v2.dot(v) < 0) v2.negate();
    for (const p of by.hand) { tv.copy(p.o).sub(base); const x = tv.dot(n2); if (Math.abs(x) < r) cv = Math.max(cv, tv.dot(v2) + Math.sqrt(r * r - x * x)); }
    const cv0 = cv; for (let lift = 0; lift <= liftMax + 1e-4; lift += 0.003) {   // in a hanging grip the handle sits in the curled fingers, up to a little off the palm
    const c = base.clone().addScaledVector(v2, cv0 + clear + off + lift);
    const dist = q => { tv.copy(q).sub(c); const t = tv.dot(ax); return Math.sqrt(Math.max(0, tv.lengthSq() - t * t)) - r; };
    const ang = {}, gaps = {}; let score = 0.4 * (lift * 1000) ** 2;
    for (let f = 2; f <= 5; f++) { const L = need[f];
      // close it joint by joint until the skin touches: knuckle first, then the middle joint, then the end joint
      const x = [LIM.mcp[0], 0, 0], pose = () => { chain(f, fq(f, x)); skin(L); };
      const gap = from => { pose(); let m = 9; for (const p of L) if (+p.g[2] >= from) m = Math.min(m, dist(p.o)); return m; };
      const close = (j, lo, hi) => { let k = lo; x[j] = lo; if (gap(j + 1) < clear) return; while (k < hi) { x[j] = Math.min(hi, k + 6); if (gap(j + 1) < clear) { let p = k, q = x[j]; for (let i = 0; i < 6; i++) { x[j] = (p + q) / 2; if (gap(j + 1) < clear) q = x[j]; else p = x[j]; } x[j] = p; return; } k = x[j]; } };
      close(0, ...LIM.mcp); const m0 = x[0]; let R = null;
      for (const back of [0, 6, 12, 18, 24, 30]) {   // the knuckle may stop short so the middle joint can bend too
        x[0] = m0 - back; x[1] = x[2] = 0; if (x[0] < LIM.mcp[0]) break; close(1, ...LIM.pip); close(2, ...LIM.dip); pose();
        const g = [1, 2, 3].map(j => Math.min(...L.filter(p => +p.g[2] === j).map(p => dist(p.o))) * 1000);
        const F = g.reduce((t, d, j) => t + (d < 0.3 ? 200 * (0.3 - d) ** 2 + (d < -1 ? 500 : 0) : [.3, 1, 1][j] * Math.min(d, 25) ** 2), 0) + .02 * (x[2] - Math.max(20, .7 * x[1])) ** 2 + .03 * over(x[1], [35, 95]) ** 2;
        if (!R || F < R.f) R = { x: x.slice(), f: F }; }
      x.splice(0, 3, ...R.x); pose();
      ang[f] = R.x; score += R.f; gaps[f] = [1, 2, 3].map(j => +(Math.min(...by[`f${f}${j}`].map(p => dist(p.o))) * 1000).toFixed(1)); }
    if (!best || score < best.score) best = { score, cu, tilt, lift, ax, c, ang, dist, gaps };
    }
  }
  // thumb
  squareTo(best.ax); for (let f = 2; f <= 5; f++) chain(f, fq(f, best.ang[f])); skin(pts);
  const caps = []; for (const f of [2, 3, 4]) for (const j of [1, 2, 3]) { const n = `f${f}${j}`, { h, t } = bone(n); const A = h.clone().applyMatrix4(M[n]), B = t.clone().applyMatrix4(M[n]); const skinP = by[n].map(p => p.o.clone()); caps.push({ n, A, B, skinP }); }
  const thumb = need[1], dirT = bone('f11').t.clone().sub(bone('f11').h).normalize();
  const fingerPts = caps.flatMap(c => c.skinP);
  const segNear = (p, C) => { const ab = tv.copy(C.B).sub(C.A), t = Math.max(0, Math.min(1, p.clone().sub(C.A).dot(ab) / ab.lengthSq())); return C.A.clone().addScaledVector(C.B.clone().sub(C.A), t); };
  // finger thickness toward a point: nearest skin point's distance from the bone
  for (const C of caps) { C.r = C.skinP.reduce((m, p) => m + p.distanceTo(segNear(p, C)), 0) / C.skinP.length; }
  const qOf = x => { const t = new Q().setFromAxisAngle(dirT, x[2] * D), w = new V().addScaledVector(HINGE.f12, x[0] * D).addScaledVector(PAD.f12, x[1] * D), n = w.length(); return [(n ? new Q().setFromAxisAngle(w.divideScalar(n), n) : new Q()).multiply(t), hq('f12', x[3]), hq('f13', x[4])]; };
  const ix = caps.find(c => c.n === 'f22'), ix2 = caps.find(c => c.n === 'f32');
  let info = {};
  const cost = x => { chain(1, qOf(x)); skin(thumb); let F = 0; const pen = { b: 9, f: 9 }; let penSum = 0;
    for (const p of thumb) { const d = dist0(p.o); if (p.g !== 'f11' || true) pen.b = Math.min(pen.b, d); for (const C of caps) { const e = p.o.distanceTo(segNear(p.o, C)) - C.r; if (p.g !== 'f11') pen.f = Math.min(pen.f, e); } }
    const mmb = (pen.b - clear) * 1000, mmf = (pen.f - .0015) * 1000; F += mmb < 0 ? 40 * mmb * mmb : 1.5 * mmb * mmb; if (mmf < 0) F += 40 * mmf * mmf; else F += .15 * mmf * mmf;
    const pads = {}; for (const n of ['f12', 'f13']) { const { h, t } = bone(n), m = h.clone().lerp(t, .5).applyMatrix4(M[n]), d = PAD[n].clone().transformDirection(M[n]); const to = best.c.clone().sub(m); to.addScaledVector(best.ax, -to.dot(best.ax)).normalize(); const al = t.clone().sub(h).normalize().transformDirection(M[n]); to.addScaledVector(al, -to.dot(al)).normalize(); pads[n] = Math.acos(Math.max(-1, Math.min(1, d.dot(to)))) / D; F += .12 * Math.max(0, pads[n] - 15) ** 2; }
    // tip reaches over the index finger's middle segment
    const tip = T('f13').clone().applyMatrix4(M.f13), mid = ix.A.clone().lerp(ix.B, .6).lerp(ix2.A.clone().lerp(ix2.B, .6), .25); const dT = tip.distanceTo(mid) * 1000; F += .06 * Math.max(0, dT - 14) ** 2;
    F += 5 * (over(x[3], LIM.tmcp) ** 2 + over(x[4], LIM.tip) ** 2 + Math.max(0, Math.hypot(x[0], x[1]) - LIM.cmc) ** 2 + over(x[2], [-LIM.cmcTwist, LIM.cmcTwist]) ** 2);
    F += .002 * (x[0] ** 2 + x[1] ** 2) + .004 * x[2] ** 2 + .01 * ((x[3] - 25) ** 2 + (x[4] - 30) ** 2);
    info = { barGapMm: +(pen.b * 1000).toFixed(1), fingerGapMm: +(pen.f * 1000).toFixed(1), pads: { f12: +pads.f12.toFixed(0), f13: +pads.f13.toFixed(0) }, tipToIndexMm: +dT.toFixed(0) }; return F; };
  const dist0 = best.dist; let R = null;
  for (const a0 of [-30, 0, 30]) for (const b0 of [-35, 0, 35]) for (const t0 of [-25, 25]) { let q = nelder(cost, [a0, b0, t0, 25, 30], [12, 12, 12, 8, 8], 120); if (!R || q.f < R.f) R = q; }
  R = nelder(cost, R.x, [5, 5, 5, 5, 5], 200); R = nelder(cost, R.x, [2, 2, 2, 2, 2], 150); cost(R.x);
  const q = {}; qOf(R.x).forEach((x, j) => q[`f1${j + 1}`] = x); for (let f = 2; f <= 5; f++) fq(f, best.ang[f]).forEach((x, j) => q[`f${f}${j + 1}`] = x);
  return { best, thumb: R, info, q };
}
// pulling grips hang in the fingers; pressing grips lie across the palm, 27 mm behind the knuckles and over the forearm, so the palm
// carries the weight (ANSUR II puts the middle of a held dowel 13.6 cm from the fingertip, which is there); the palm-up curl holds the bar 13 degrees askew, which spares the forearm that much turn (judgement)
const PALM = { cu: [-0.027, -0.027], tilts: [0], lift: 0, off: 0.0006 };
const FILES = {
  '../src/core/grip-data.js': { bar28: [.014], handle29: [.0145], db32: [.016] },
  '../src/core/press-grip.js': { bar28press: [.014, PALM], db32press: [.016, PALM] },
  '../src/exercises/barbell-curl/grip.js': { bar28curl: [.014, { tilts: [0], vtilt: .24 }] },
};
const HEAD = `// Written by tools/solve-grip.mjs. fingers: knuckle/middle/end bend in degrees; thumb: base bend, base spread, base turn,
// knuckle, end joint. bar: handle centre and axis in the left hand bone's space (metres; mirror x for the right hand).
`;
const only = process.argv[2], rd = (x, k = 5) => +x.toFixed(k);
for (const [file, sizes] of Object.entries(FILES)) { const out = {};
  for (const [name, [r, how]] of Object.entries(sizes)) { if (only && only !== name) continue; const S = solve(r, how), B = S.best;
    const c = B.c.clone().sub(H('hand')).toArray().map(x => rd(x)), ax = B.ax.toArray().map(x => rd(x));
    const L = Object.fromEntries(Object.entries(S.q).map(([n, q]) => [n, q.toArray().map(x => rd(x, 6))])), Rr = Object.fromEntries(Object.entries(L).map(([n, q]) => [n, [q[0], -q[1], -q[2], q[3]]]));
    out[name] = { r, bar: { c, ax }, fingers: Object.fromEntries(Object.entries(B.ang).map(([f, x]) => [f, x.map(t => Math.round(t))])), thumb: S.thumb.x.map(t => Math.round(t)), q: { L, R: Rr } };
    console.log(name, 'score', B.score.toFixed(1), 'cu', B.cu.toFixed(3), 'tilt', B.tilt, 'lift', B.lift.toFixed(3), 'gaps', JSON.stringify(B.gaps), JSON.stringify(out[name].fingers), 'thumb', JSON.stringify(out[name].thumb), S.thumb.f.toFixed(1), JSON.stringify(S.info)); }
  if (only) continue; const main = file.endsWith('grip-data.js'), up = file.includes('exercises') ? '../../core/' : './';
  writeFileSync(new URL(file, import.meta.url), HEAD + (main ? `export const GRIPS = ${JSON.stringify(out)};\n` : `// Importing this file adds its grips to the others.\nimport { GRIPS } from '${up}grip-data.js';\nObject.assign(GRIPS, ${JSON.stringify(out)});\n`)); }
