// Standing single-leg calf raise solver (left leg on a flat bumper plate, dumbbell in the left hand, right hand on a wall).
// For 21 points through the rep it: poses the body from the measured keys (E3 Rehab video), keeps the ball of the
// stance foot fixed, rests the sole on the plate (no part inside it), solves forward lean at the ankle and stance-hip
// adduction so the centre of mass (dumbbell = 28% of body weight) sits over the middle of the contact patch, then
// solves the right arm so the palm stays flat on the same spot of the wall, arm out to the side with the fingers up and
// little forearm twist (the rig has no twist bones, so a big forearm twist shows as a twisted elbow). Writes src/exercises/standing-calf-raise/table.js.
import * as THREE from 'three';
import fs from 'fs';
import { Rig, decode } from '../src/core/rig.js';
import { attachGrip } from '../src/core/props.js';
import { BAR } from '../src/core/props-barbell.js';
import { makeBigDumbbell } from '../src/exercises/standing-calf-raise/props.js';
import { scr } from '../src/exercises/standing-calf-raise/poses.js';
const { META, BODY } = await import('../src/core/body_c.js');
const rig = new Rig(META, decode(META, BODY));
const CURL = +(process.env.CURL || 0.55), GRIP = { L: true };
const db = attachGrip(rig, makeBigDumbbell(new THREE.MeshBasicMaterial()), 'L');
const DBW = +(process.env.DBW || 0.28);
const nv = rig.d.nv, idx = rig.d.idx, B = rig.d.pos, wA = new Float32Array(nv); let wS = 0;
for (let t = 0; t < idx.length; t += 3) { const a = idx[t], b = idx[t + 1], c = idx[t + 2];
  const ab = [B[b*3]-B[a*3], B[b*3+1]-B[a*3+1], B[b*3+2]-B[a*3+2]], ac = [B[c*3]-B[a*3], B[c*3+1]-B[a*3+1], B[c*3+2]-B[a*3+2]];
  const ar = Math.hypot(ab[1]*ac[2]-ab[2]*ac[1], ab[2]*ac[0]-ab[0]*ac[2], ab[0]*ac[1]-ab[1]*ac[0]) / 6; wA[a] += ar; wA[b] += ar; wA[c] += ar; wS += 3 * ar; }
const stance = new Uint8Array(nv); for (let i = 0; i < nv; i++) if (/^(footL|toesL)$/.test(rig.names[rig.dom[i]])) stance[i] = 1;

// measured keys (E3 Rehab "Single Leg Deficit Weighted Heel Raise", side-on; MediaPipe + foot close-ups)
const FREE = { freeKnee: +(process.env.FK || 0.8), freeHip: +(process.env.FH || 0.07), freeFoot: +(process.env.FF || 0.35) };
const KEYS = {
  top:    { trunk: 0.07, sigma: 0.19, knee: 0.21, psi: 0.61 },   // trunk 4°, shin 11°, knee 12°, foot +35°
  bottom: { trunk: 0.05, sigma: 0.245, knee: 0.23, psi: -0.07 }, // trunk 3°, shin 14°, knee 13°, foot -4°
};
const EDGE = +(process.env.EDGE || 0.03);   // plate back edge, metres behind the ball of the foot
const T = BAR.plateT, PR = BAR.plateR;
const mtp = new THREE.Vector3();
// MTP at the origin of x/z: plate centre at (0, -EDGE + PR)
const plate = { x: 0, z: -EDGE + PR };
const inDisc = (x, z) => Math.hypot(x - plate.x, z - plate.z) < PR;
function place(pose) {
  rig.root.position.set(0, 0, 0); rig.apply(pose, CURL, GRIP);
  rig.bones[rig.bi.toesL].getWorldPosition(mtp);
  rig.root.position.set(-mtp.x, 0, -mtp.z); rig.root.updateMatrixWorld(true);
  let P = rig.skinned(), my = 9;
  for (let i = 0; i < nv; i++) if (stance[i] && inDisc(P[i*3], P[i*3+2])) my = Math.min(my, P[i*3+1]);
  rig.root.position.y = T - my; rig.root.updateMatrixWorld(true);
  P = rig.skinned(); return P;
}
const dp = new THREE.Vector3();
function balance(P) {
  let x = 0, z = 0; for (let i = 0; i < nv; i++) { x += P[i*3] * wA[i]; z += P[i*3+2] * wA[i]; }
  db.getWorldPosition(dp); const cx = (x + dp.x * wS * DBW) / (wS * (1 + DBW)), cz = (z + dp.z * wS * DBW) / (wS * (1 + DBW));
  let n = 0, px = 0, pz = 0, z0 = 9, z1 = -9, x0 = 9, x1 = -9;
  for (let i = 0; i < nv; i++) if (stance[i] && inDisc(P[i*3], P[i*3+2]) && P[i*3+1] < T + 0.003) { n++; px += P[i*3]; pz += P[i*3+2]; z0 = Math.min(z0, P[i*3+2]); z1 = Math.max(z1, P[i*3+2]); x0 = Math.min(x0, P[i*3]); x1 = Math.max(x1, P[i*3]); }
  return { cx, cz, px: px / n, pz: pz / n, patch: [x0, x1, z0, z1], n };
}
const lerp = (a, b, u) => a + (b - a) * u;
function keysAt(p) { const o = { ...FREE }; for (const k in KEYS.top) o[k] = lerp(KEYS.top[k], KEYS.bottom[k], p); return o; }
const armArr = (pose, a) => a ? { ...pose, upperarmR: { x: a[0], z: a[1], tw: a[2] }, forearmR: { x: a[0] + a[3], z: a[1], tw: a[4] }, handR: { x: a[0] + a[3] + a[5], z: a[1] + a[6], tw: a[7] || 0 } } : pose;
function solveBody(p, arm) {
  const k = keysAt(p); let lean = 0, add = 0; const scr0 = scr, scr1 = o => armArr(scr0(o), arm);
  for (let outer = 0; outer < 4; outer++) {
    let lo = -0.15, hi = 0.15;
    for (let it = 0; it < 16; it++) { const m = (lo + hi) / 2; const b = balance(place(scr1({ ...k, sigma: k.sigma + m, knee: k.knee, add }))); if (b.cz > b.pz) hi = m; else lo = m; }
    lean = (lo + hi) / 2; lo = -0.25; hi = 0.25;
    const f = m => { const b = balance(place(scr1({ ...k, sigma: k.sigma + lean, add: m }))); return b.cx - b.px; };
    const s = Math.sign(f(0.05) - f(-0.05));
    for (let it = 0; it < 16; it++) { const m = (lo + hi) / 2; if (f(m) * s > 0) hi = m; else lo = m; }
    add = (lo + hi) / 2;
  }
  return { ...k, sigma: k.sigma + lean, add, lean };
}
const N = +(process.env.NF || 31), frames = [];
function buildFrames(ARMS) { frames.length = 0;
for (let s = 0; s < N; s++) {
  const p = s / (N - 1), prm = solveBody(p, ARMS && ARMS[s]), pose = scr(prm), P = place(armArr(pose, ARMS && ARMS[s])), b = balance(P);
  let fy = 9; for (let i = 0; i < nv; i++) if (/R$/.test(rig.names[rig.dom[i]]) && /^(thigh|shin|foot|toes)/.test(rig.names[rig.dom[i]])) fy = Math.min(fy, P[i*3+1]);
  prm.freeFootY = fy;
  frames.push({ prm, pose, root: rig.root.position.toArray().map(v => +v.toFixed(5)) });
  console.log(p.toFixed(2), 'lean', (prm.lean * 57.3).toFixed(1), 'shin', (prm.sigma * 57.3).toFixed(1), 'add', (prm.add * 57.3).toFixed(1), 'com-patch', ((b.cx - b.px) * 1000).toFixed(1), ((b.cz - b.pz) * 1000).toFixed(1), 'mm, patch z', b.patch.slice(2).map(v => (v * 100).toFixed(1)).join('..'), 'x', b.patch.slice(0,2).map(v => (v * 100).toFixed(1)).join('..'), 'rootY', rig.root.position.y.toFixed(3), 'free foot', (fy*100).toFixed(1), 'cm');
} }
buildFrames(null);

// ---- right hand on the wall ----
// palm point and palm normal in world space for the current pose
const hp = new THREE.Vector3(), kn = new THREE.Vector3(), qh = new THREE.Quaternion();
const PN = rig.palmNormal('R');
function palm() {
  rig.bones[rig.bi.handR].getWorldPosition(hp); rig.bones[rig.bi.f31R].getWorldPosition(kn);
  rig.bones[rig.bi.handR].getWorldQuaternion(qh); const n = PN.clone().applyQuaternion(qh);
  const fd = kn.clone().sub(hp).normalize();
  return { p: hp.clone().lerp(kn, 0.55).add(n.clone().multiplyScalar(0.012)), n, fd };
}
const TIPS = ['f13R', 'f23R', 'f33R', 'f43R'].map(n => [rig.bi[n], rig.T[rig.bi[n]].clone().sub(rig.H[rig.bi[n]])]);
const tips = () => TIPS.map(([i, o]) => rig.bones[i].localToWorld(o.clone()));
const el = new THREE.Vector3(), wr = new THREE.Vector3();
const WEXT = +(process.env.WEXT || 1.1), WDEV = +(process.env.WDEV || 0.25);   // 63° extension, 14° deviation
function wristAngles(q) {
  const fa = new THREE.Vector3(), hd = new THREE.Vector3(); rig.bones[rig.bi.forearmR].getWorldPosition(fa); rig.bones[rig.bi.handR].getWorldPosition(hd);
  const fdir = hd.clone().sub(fa).normalize(), h = q.fd, n = q.n.clone().sub(fdir.clone().multiplyScalar(q.n.dot(fdir))).normalize(), a = new THREE.Vector3().crossVectors(n, fdir);
  const along = h.dot(fdir), pn = h.dot(n), pa = h.dot(a);
  return { flex: Math.max(0, Math.atan2(pn, along)), ext: Math.max(0, Math.atan2(-pn, along)), dev: Math.atan2(pa, along) };
}
const FTW = +(process.env.FTW || 0.02), HX = +(process.env.HX || 1.4), UTW = +(process.env.UTW || 1.0);
const UXM = +(process.env.UXM || 0.5), HTW = +(process.env.HTW || 0.02);
const AP = ['ux', 'uz', 'utw', 'fx', 'ftw', 'hx', 'hz', 'htw'];
function withArm(pose, a) {
  return { ...pose, upperarmR: { x: a.ux, z: a.uz, tw: a.utw }, forearmR: { x: a.ux + a.fx, z: a.uz, tw: a.ftw }, handR: { x: a.ux + a.fx + a.hx, z: a.uz + a.hz, tw: a.htw } };
}
function applyAt(fr, a) { rig.apply(withArm(fr.pose, a), CURL, GRIP); rig.root.position.fromArray(fr.root); rig.root.updateMatrixWorld(true); }
function cost(fr, a, target, nT, fdT, prev, mode = 1) {
  applyAt(fr, a); const q = palm(), tp = tips();
  // the model's thumb can't lie flat in the palm plane, so the hand touches the wall with the thumb and finger pads
  rig.bones[rig.bi.forearmR].getWorldPosition(el); rig.bones[rig.bi.handR].getWorldPosition(wr);
  // anatomical wrist range: flexion/extension about the across-palm axis, deviation within the palm plane
  const pen = Math.max(0, target.x + 0.055 - el.x) ** 2 + Math.max(0, target.x + 0.04 - wr.x) ** 2; // elbow and wrist stay off the wall
  let c = 2000 * pen;
  const w = wristAngles(q); c += 300 * ((w.ext > WEXT ? (w.ext - WEXT) ** 2 : 0) + (w.flex > 1.0 ? (w.flex - 1.0) ** 2 : 0) + (Math.abs(w.dev) > WDEV ? (Math.abs(w.dev) - WDEV) ** 2 : 0));
  c += mode ? tp[2].distanceToSquared(target) * 400 + tp.reduce((t, v) => t + Math.max(0, target.x - v.x) ** 2, 0) * 2000 + (1 - q.n.dot(nT)) * 0.3 + (1 - q.fd.dot(fdT)) * 0.5
               : q.p.distanceToSquared(target) * 400 + (1 - q.n.dot(nT)) * 2 + (1 - q.fd.dot(fdT)) * 0.5;
  c += 0.02 * (a.hx * a.hx + a.hz * a.hz) + (a.fx > -0.1 ? 50 * (a.fx + 0.1) ** 2 : 0); // elbow bends one way, keep it a little soft
  // joint ranges (right arm): shoulder no further across the body than neutral, rotation and forearm twist within
  // about +/-70° and +/-90°, wrist within normal flexion/extension and deviation
  const out = (v, lo, hi) => v < lo ? (lo - v) ** 2 : v > hi ? (v - hi) ** 2 : 0;
  c += 200 * (out(a.uz, -1.2, 0.0) + out(a.utw, -UTW, 1.2) + out(a.ftw, -FTW, FTW) + out(a.htw, -HTW, HTW) + out(a.hx, -HX, HX) + out(a.hz, -HX, HX) + out(a.ux, -1.6, UXM));
  if (prev) c += 0.3 * AP.reduce((t, k, i) => t + (a[k] - prev[i]) ** 2, 0); // smooth from frame to frame
  return c;
}
function nm(f, x0, step = 0.15, iters = 600) {
  const n = x0.length; let S = [x0.slice()]; for (let i = 0; i < n; i++) { const x = x0.slice(); x[i] += step; S.push(x); }
  let F = S.map(f);
  for (let it = 0; it < iters; it++) {
    const o = F.map((v, i) => i).sort((a, b) => F[a] - F[b]); S = o.map(i => S[i]); F = o.map(i => F[i]);
    const c = Array(n).fill(0); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) c[j] += S[i][j] / n;
    const xr = c.map((v, j) => v + (v - S[n][j])), fr = f(xr);
    if (fr < F[0]) { const xe = c.map((v, j) => v + 2 * (v - S[n][j])), fe = f(xe); if (fe < fr) { S[n] = xe; F[n] = fe; } else { S[n] = xr; F[n] = fr; } }
    else if (fr < F[n - 1]) { S[n] = xr; F[n] = fr; }
    else { const xc = c.map((v, j) => v + 0.5 * (S[n][j] - v)), fc = f(xc); if (fc < F[n]) { S[n] = xc; F[n] = fc; } else { for (let i = 1; i <= n; i++) { S[i] = S[i].map((v, j) => S[0][j] + 0.5 * (v - S[0][j])); F[i] = f(S[i]); } } }
  }
  const o = F.map((v, i) => i).sort((a, b) => F[a] - F[b]); return { x: S[o[0]], f: F[o[0]] };
}
const toA = x => Object.fromEntries(AP.map((k, i) => [k, x[i]]));
// target: from the video the palm is ~52 cm ahead of the shoulder and ~31 cm below it at the top (judgement: wall 20 cm
// outside the right shoulder; distances scaled so the arm is nearly straight at the top, as in the video)
const nT = new THREE.Vector3(-1, 0, 0), fdT = new THREE.Vector3(0, +(process.env.FDY ?? -0.4), 1).normalize();
const sh = new THREE.Vector3(); rig.apply(frames[0].pose, CURL, GRIP); rig.root.position.fromArray(frames[0].root); rig.root.updateMatrixWorld(true);
rig.bones[rig.bi.upperarmR].getWorldPosition(sh);
const LAT = +(process.env.LAT || 0.46), REACH = +(process.env.REACH || 0.6);
const dir = new THREE.Vector3(0, -31, 52).normalize();
const fwd = Math.sqrt(REACH * REACH - LAT * LAT);
const target = new THREE.Vector3(sh.x - LAT, sh.y + dir.y * fwd, sh.z + dir.z * fwd);
let x = null, bf = 1e9;
for (const utw of [-1.5, -1.0, -0.4, 0.4]) for (const ftw of [-0.5, 0, 0.5]) for (const uz of [-0.6, -0.2]) {
  const r = nm(v => cost(frames[0], toA(v), target, nT, fdT, null, 0), [-1.0, uz, utw, -0.2, ftw, 0, 0, ftw], 0.3, 2000); if (r.f < bf) { bf = r.f; x = r.x; } }
console.log('arm start', x.map(v => v.toFixed(2)).join(' '), bf.toFixed(4));
const x0 = x.slice(); let ARM = [];
for (let pass = 0; pass < 2; pass++) { if (pass) { buildFrames(ARM); x = ARM[0].slice(); ARM = []; }
for (let s = 0; s < N; s++) {
  const pv = s ? x.slice() : null; const r = nm(v => cost(frames[s], toA(v), target, nT, fdT, pv), x, s ? 0.05 : 0.3, s ? 400 : 1500); x = r.x; ARM.push(r.x.map(v => +v.toFixed(4)));
  applyAt(frames[s], toA(x)); const q = palm();
  const wa = wristAngles(palm()); const tq = tips(); console.log('arm', s, 'wrist ext/flex/dev', [wa.ext, wa.flex, wa.dev].map(v => (v * 57.3).toFixed(0)).join('/'), x.map(v => v.toFixed(2)).join(' '), 'tips x mm', tq.map(v => ((v.x - target.x) * 1000).toFixed(0)).join('/'), 'err mm', (tq[2].distanceTo(target) * 1000).toFixed(1), 'palm·n', q.n.dot(nT).toFixed(3), 'elbow', (-x[3] * 57.3).toFixed(0), 'cost', r.f.toFixed(4));
} }
// wall plane: the typical most-lateral point of the right hand; then each frame's shoulder abduction is nudged so the
// fingertips just touch it (0.5 mm), never pass it
const handIdx = []; for (let i = 0; i < nv; i++) if (/^(handR|f\d\dR)$/.test(rig.names[rig.dom[i]])) handIdx.push(i);
const handMinX = a => { applyAt(frames[cur], toA(a)); const P = rig.skinned(); let m = 9; for (const i of handIdx) m = Math.min(m, P[i * 3]); return m; };
// smooth path: fit every arm angle with a cubic over the rep so the arm moves in one smooth curve, not frame-by-frame jitter
function polyFit(ys, deg = 3) {
  const n = ys.length, X = ys.map((_, i) => { const t = i / (n - 1); return Array.from({ length: deg + 1 }, (_, k) => t ** k); });
  const A = Array.from({ length: deg + 1 }, (_, r) => Array.from({ length: deg + 1 }, (_, c) => X.reduce((t, x) => t + x[r] * x[c], 0)));
  const b = Array.from({ length: deg + 1 }, (_, r) => X.reduce((t, x, i) => t + x[r] * ys[i], 0));
  for (let i = 0; i <= deg; i++) { for (let j = i + 1; j <= deg; j++) { const f = A[j][i] / A[i][i]; for (let k = i; k <= deg; k++) A[j][k] -= f * A[i][k]; b[j] -= f * b[i]; } }
  const c = Array(deg + 1).fill(0); for (let i = deg; i >= 0; i--) { let v = b[i]; for (let k = i + 1; k <= deg; k++) v -= A[i][k] * c[k]; c[i] = v / A[i][i]; }
  return X.map(x => x.reduce((t, v, k) => t + v * c[k], 0));
}
const SM = +(process.env.SM ?? 3);
if (SM) for (let k = 0; k < AP.length; k++) { const f = polyFit(ARM.map(a => a[k]), SM); ARM.forEach((a, s) => { a[k] = f[s]; }); }
let cur = 0; const mins = ARM.map((a, s) => { cur = s; return handMinX(a); }).sort((a, b) => a - b);
const wx = mins[Math.floor(N / 2)] - 0.0005;
let pm = 0; const MS = Array(N).fill(0);
for (let s = 0; s < N; s++) { cur = s; const a0 = ARM[s].slice(); let best = null;
  // small search over shoulder abduction for the change that puts the fingertips ~1 mm off the wall, staying close
  // to the previous frame's change so the in-between poses stay on the wall too
  for (let m = -0.06; m <= 0.0601; m += 0.002) { const a = a0.slice(); a[1] += m;
    const g = handMinX(a) - wx, sc = Math.abs(g - 0.0011) * 1000 + 20 * Math.abs(m - pm); if (g >= 0.0006 && (!best || sc < best.sc)) best = { sc, a, g, m }; }
  if (best) { MS[s] = best.m; pm = best.m; }
  if (process.env.DBG) console.log('fit', s, best ? (best.g * 1000).toFixed(1) + ' ' + best.m.toFixed(3) : 'none'); }
// the per-frame abduction nudge, smoothed the same way, then checked: fingertips never through the wall
const MF = SM ? polyFit(MS, SM) : MS; let lift = 0;
// where the smooth curve would bring the fingertips onto the wall, lift with a soft bump (spread over ~±4 frames) so it stays smooth
const gapAt = (s, m) => { cur = s; const a = ARM[s].slice(); a[1] += m; return handMinX(a) - wx; };
for (let it = 0; it < 60; it++) {
  const d = MF.map((m, s) => { const g = gapAt(s, m); if (g >= 0.0007 && g <= 0.0028) return 0; const dg = (gapAt(s, m + 0.004) - g) / 0.004; return Math.abs(dg) > 1e-4 ? (0.0012 - g) / dg : 0; });
  if (d.every(v => v === 0)) break;
  const bump = MF.map((_, s) => d.reduce((b, v, j) => { const w = v * Math.exp(-((s - j) ** 2) / (2 * 3 * 3)); return Math.abs(w) > Math.abs(b) ? w : b; }, 0));
  for (let s = 0; s < N; s++) MF[s] += bump[s];
}
console.log('fingertip gap mm', MF.map((m, s) => (gapAt(s, m) * 1000).toFixed(1)).join(' '));
for (let s = 0; s < N; s++) { cur = s; const a = ARM[s].slice(); a[1] += MF[s]; const g = handMinX(a) - wx; if (g < 0.0004) lift = Math.max(lift, 0.0004 - g); }
for (let s = 0; s < N; s++) { const a = ARM[s].slice(); a[1] += MF[s]; ARM[s] = a.map(v => +v.toFixed(4)); }
if (lift) console.log('warning: smoothed hand would touch the wall by', (lift * 1000).toFixed(2), 'mm');
const out = { curl: CURL, plateZ: plate.z, plateX: plate.x, wallX: +wx.toFixed(4), wallZ: +target.z.toFixed(3), handTarget: target.toArray().map(v => +v.toFixed(4)),
  frames: frames.map((f, s) => ({ pose: withArm(f.pose, toA(ARM[s])), root: f.root })) };
const r5 = (k, v) => typeof v === 'number' ? +v.toFixed(5) : v;
fs.writeFileSync('src/exercises/standing-calf-raise/table.js', '// Generated by tools/solve-standing-calf.mjs. Do not edit by hand.\nexport const SCR = ' + JSON.stringify(out, r5) + ';\n');
console.log('wall x', out.wallX, 'target', out.handTarget);
if (process.env.DBG) for (const s of [0, 10, 20]) { applyAt(frames[s], toA(ARM[s])); rig.bones[rig.bi.upperarmR].getWorldPosition(sh); const P = rig.skinned(); let m = 9, mb = '';
  for (let i = 0; i < nv; i++) if (/^(handR|f\d\dR)$/.test(rig.names[rig.dom[i]]) && P[i*3] < m) { m = P[i*3]; mb = rig.names[rig.dom[i]]; }
  console.log('dbg', s, 'shoulder', sh.toArray().map(v => v.toFixed(3)).join(','), 'dist', sh.distanceTo(target).toFixed(3), 'minx', m.toFixed(3), mb, 'palm', palm().p.toArray().map(v => v.toFixed(3)).join(',')); }
if (process.env.DBG) for (const s of [0, 10, 20]) { applyAt(frames[s], toA(ARM[s])); const P = rig.skinned(); const c = {};
  for (let i = 0; i < nv; i++) { const n = rig.names[rig.dom[i]]; if (/^(handR|f\d\dR)$/.test(n) && P[i*3] < out.wallX + 0.004) c[n] = (c[n] || 0) + 1; }
  console.log('contact', s, JSON.stringify(c)); }
