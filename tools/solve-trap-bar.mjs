// Trap bar deadlift solver (low handles, bumper plates). Writes src/exercises/trap-bar-deadlift/table.js.
// Every frame: feet flat and fixed on the floor, arms hang straight with the load line through the
// shoulder joints, hands closed on the handles (60 cm apart, handle axis fore-aft, palms in),
// and the centre of mass of body + bar over the mid-foot. Knee and trunk angles follow the curve
// measured from Alan Thrall's video; at the bottom the plates rest on the floor (handles 225 mm high).
// Usage: node tools/solve-trap-bar.mjs   (env: LOAD = bar mass / body mass, MF = mid-foot ahead of ankle)
import * as THREE from 'three';
import fs from 'fs';
import { Rig, decode } from '../src/core/rig.js';
import { TRAP } from '../src/core/props-trapbar.js';
const { META, BODY } = await import('../src/core/body_c.js');
const rig = new Rig(META, decode(META, BODY));
const GR = { L: true, R: true }, CURL = 0.55, d2r = Math.PI / 180, r2d = 180 / Math.PI;
const E = (k, d) => process.env[k] !== undefined ? +process.env[k] : d;
const LOAD = E('LOAD', 1.2), MF = E('MF', 0.05), ABMIN = E('ABMIN', 20.5), ABTOP = E('ABTOP', 19), GX = TRAP.gx, BAR_LOW = TRAP.plateR;
const nv = rig.d.nv, Hb = n => rig.H[rig.bi[n]];
const W = n => { const v = new THREE.Vector3(); rig.bones[rig.bi[n]].getWorldPosition(v); return v; };
const k = { L: 1, R: -1 };

// knee flexion -> trunk angle from vertical (degrees), from the video (MediaPipe 3D + 2D, side-front view, ±5-10°)
const KK = [5, 25, 50, 75, 200], TT = [3, 18, 38, 48, 48];
const trunkOf = K => { for (let i = 0; i < KK.length - 1; i++) if (K <= KK[i + 1]) { const u = (K - KK[i]) / (KK[i + 1] - KK[i]); return TT[i] + (TT[i + 1] - TT[i]) * Math.max(0, u); } return TT.at(-1); };

// surface-area weights (centre of mass), as in tools/check.mjs
const wA = new Float32Array(nv); let wS = 0;
{ const idx = rig.d.idx, B = rig.d.pos; for (let t = 0; t < idx.length; t += 3) { const a = idx[t], b = idx[t + 1], c = idx[t + 2];
  const ab = [B[b*3]-B[a*3], B[b*3+1]-B[a*3+1], B[b*3+2]-B[a*3+2]], ac = [B[c*3]-B[a*3], B[c*3+1]-B[a*3+1], B[c*3+2]-B[a*3+2]];
  const ar = Math.hypot(ab[1]*ac[2]-ab[2]*ac[1], ab[2]*ac[0]-ab[0]*ac[2], ab[0]*ac[1]-ab[1]*ac[0]) / 6; wA[a] += ar; wA[b] += ar; wA[c] += ar; wS += 3 * ar; } }

// grip centre in each closed hand (same placement as the barbell grip in the seated calf raise)
const grip = {};
for (const s of ['L', 'R']) {
  const hand = Hb('hand' + s), kn = Hb('f31' + s), pn = rig.palmNormal(s), ax = Hb('f51' + s).clone().sub(Hb('f21' + s)).normalize();
  const dir = kn.clone().sub(hand).normalize(), side = new THREE.Vector3().crossVectors(ax, pn).normalize();
  const o = new THREE.Object3D(); o.position.copy(hand.clone().lerp(kn, 0.95).add(pn.clone().multiplyScalar(0.0335)).add(dir.multiplyScalar(0.015)).add(side.multiplyScalar(k[s] * -0.005))).sub(hand);
  o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(ax, pn, new THREE.Vector3().crossVectors(ax, pn).normalize()));
  rig.bones[rig.bi['hand' + s]].add(o); grip[s] = o;
}

// feet: left ankle fixed here; floor at y = 0 (feet flat in every frame, so ground is constant)
rig.apply({}, CURL, GR); const footRef = W('footL');
let P = rig.skinned(); let my = 1e9; for (let i = 1; i < P.length; i += 3) my = Math.min(my, P[i]);
const ground = -my;
function place(pose) { rig.apply(pose, CURL, GR); const f = W('footL'); rig.root.position.set(footRef.x - f.x, footRef.y - f.y + ground, footRef.z - f.z); rig.root.updateMatrixWorld(true); return rig.root.position.clone(); }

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

function basePose(K, T, S) {
  const t = T * d2r, th = (K - S) * d2r, s = S * d2r;
  const pose = { hips: { x: t }, spine: { x: 0 }, chest: { x: 0 }, neck: { x: -0.3 * t }, head: { x: -0.2 * t } };
  for (const sd of ['L', 'R']) { pose['thigh' + sd] = { x: -t - th }; pose['shin' + sd] = { x: th + s }; pose['foot' + sd] = { x: -s }; }
  return pose;
}
const gp = new THREE.Vector3(), q = new THREE.Quaternion(), ax = new THREE.Vector3(), pnv = new THREE.Vector3();
function setArm(pose, s, x, T) { pose['upperarm' + s] = { x: -T * d2r + x[0], z: k[s] * x[1] }; pose['forearm' + s] = { x: x[2], z: -k[s] * x[6], tw: k[s] * x[3] }; pose['hand' + s] = { x: x[4], z: k[s] * x[5] }; }
function armTerms(s) {
  grip[s].getWorldPosition(gp); grip[s].getWorldQuaternion(q); ax.set(1, 0, 0).applyQuaternion(q); pnv.set(0, 1, 0).applyQuaternion(q);
  const sh = W('upperarm' + s), el = W('forearm' + s), wr = W('hand' + s);
  const elbow = Math.acos(Math.max(-1, Math.min(1, el.clone().sub(sh).normalize().dot(wr.clone().sub(el).normalize())))) * r2d;
  const abd = Math.atan2(k[s] * (el.x - sh.x), Math.hypot(el.y - sh.y, el.z - sh.z)) * r2d;
  return { g: gp.clone(), ax: ax.clone(), pn: pnv.clone(), sh, elbow, abd };
}
function solveArms(pose, T, prev) {
  const out = {};
  for (const s of ['L', 'R']) {
    const f = x => { setArm(pose, s, x, T); rig.apply(pose, CURL, GR); const t = armTerms(s);
      let c = 1e4 * (t.g.z - t.sh.z) ** 2 + 1e4 * (Math.abs(t.g.x) - GX) ** 2;
      c += 3 * (1 - Math.abs(t.ax.z)) + 1 * (1 - t.pn.dot(new THREE.Vector3(-k[s], 0, 0)));
      c += 0.8 * (x[4] ** 2 + x[5] ** 2) + 0.2 * x[3] ** 2;
      if (t.elbow > 10) c += 0.01 * (t.elbow - 10) ** 2;      // arms long: elbows nearly straight
      if (x[2] > 0.2) c += 50 * (x[2] - 0.2) ** 2;             // no elbow hyperextension past straight
      const am = ABTOP + (ABMIN - ABTOP) * Math.min(1, Math.max(0, (T - 5) / 15)); if (t.abd < am) c += 0.05 * (am - t.abd) ** 2;     // upper arm just off the chest (model limit: it can't sit against the lats)
      return c; };
    const x0 = prev ? prev[s] : [0, 0.08, 0.12, 0, 0, 0, 0.1];
    let b = nelder(f, x0, [0.1, 0.05, 0.05, 0.2, 0.1, 0.1, 0.05], 600); b = nelder(f, b.x, [0.02, 0.02, 0.02, 0.05, 0.03, 0.03, 0.02], 400);
    setArm(pose, s, b.x, T); out[s] = b.x;
  }
  return out;
}
function barPos() { const a = new THREE.Vector3(), b = new THREE.Vector3(); grip.L.getWorldPosition(a); grip.R.getWorldPosition(b); return a.add(b).multiplyScalar(0.5); }
function comZ(bar) { P = rig.skinned(); let z = 0; for (let i = 0; i < nv; i++) z += P[i * 3 + 2] * wA[i]; return (z + bar.z * wS * LOAD) / (wS * (1 + LOAD)); }

let prevArms = null;
function solveFrame(K) {
  const T = trunkOf(K); let lo = -10, hi = Math.min(K, 45), pose, bar, root, arms;
  const ev = S => { pose = basePose(K, T, S); if (prevArms) for (const s of ['L', 'R']) setArm(pose, s, prevArms[s], T);
    arms = solveArms(pose, T, prevArms); root = place(pose); bar = barPos(); return comZ(bar) - (footRef.z + MF); };
  // more shin angle (knees forward) moves the hips and centre of mass forward
  for (let it = 0; it < 16; it++) { const m = (lo + hi) / 2; if (ev(m) > 0) hi = m; else lo = m; }
  const S = (lo + hi) / 2, err = ev(S); prevArms = arms;
  rig.apply(pose, CURL, GR); rig.root.position.copy(root); rig.root.updateMatrixWorld(true);
  const tL = armTerms('L');
  return { K, T, S, thigh: K - S, hipFlex: T + K - S, pose: JSON.parse(JSON.stringify(pose)), root: root.toArray(), bar: bar.toArray(), comErr: err, elbow: tL.elbow, abd: tL.abd, handleAx: Math.abs(tL.ax.z), armHang: (tL.g.z - tL.sh.z) * 100 };
}

// bottom: knee angle where the handles reach 225 mm (plates on the floor)
let kLo = 60, kHi = 140, bot;
for (let it = 0; it < 12; it++) { const m = (kLo + kHi) / 2; bot = solveFrame(m); if (bot.bar[1] > BAR_LOW) kLo = m; else kHi = m; }
const KB = (kLo + kHi) / 2; prevArms = null;
// coarse sweep top -> bottom, then frames evenly spaced in bar height
const sweep = []; for (let i = 0; i <= 24; i++) sweep.push(solveFrame(KK[0] + (KB - KK[0]) * i / 24));
const yTop = sweep[0].bar[1], N = 41, frames = [], rows = [];
for (let j = 0; j < N; j++) {
  const y = yTop + (BAR_LOW - yTop) * j / (N - 1); let i = 0; while (i < sweep.length - 2 && sweep[i + 1].bar[1] > y) i++;
  const u = (sweep[i].bar[1] - y) / (sweep[i].bar[1] - sweep[i + 1].bar[1]); const K = j === N - 1 ? KB : sweep[i].K + (sweep[i + 1].K - sweep[i].K) * Math.min(1, Math.max(0, u));
  const r = solveFrame(K); frames.push({ pose: r.pose, root: r.root.map(v => +v.toFixed(4)), bar: r.bar.map(v => +v.toFixed(4)) }); rows.push(r);
  if (j % 5 === 0 || j === N - 1) console.log(`p ${(j / (N - 1)).toFixed(3)} knee ${r.K.toFixed(0)}° trunk ${r.T.toFixed(0)}° shin ${r.S.toFixed(0)}° thigh ${r.thigh.toFixed(0)}° hip flex ${r.hipFlex.toFixed(0)}° | bar y ${(r.bar[1] * 100).toFixed(1)} z ${(r.bar[2] * 100).toFixed(1)} cm | COM err ${(r.comErr * 1000).toFixed(1)} mm | elbow ${r.elbow.toFixed(1)}° upper arm out ${r.abd.toFixed(1)}° handle axis ${r.handleAx.toFixed(3)} arm hang ${r.armHang.toFixed(1)} cm`);
}
fs.mkdirSync('src/exercises/trap-bar-deadlift', { recursive: true });
fs.writeFileSync('src/exercises/trap-bar-deadlift/table.js', '// Generated by tools/solve-trap-bar.mjs (LOAD ' + LOAD + ', MF ' + MF + '). Frame 0 = top, last = bottom (plates on the floor).\nexport const TRAPBAR = ' +
  JSON.stringify({ load: LOAD, midfoot: +(footRef.z + MF).toFixed(4), footRef: footRef.toArray().map(v => +v.toFixed(4)), frames }) + ';\n');
console.log('bottom knee', KB.toFixed(1), 'saved');
