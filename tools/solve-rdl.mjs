// Romanian deadlift (two legs, barbell) solver. For 41 points through the rep it:
//  - sets trunk pitch and shin angle from the Alan Thrall keyframes (poses.js KEYS),
//  - keeps both feet flat and planted (soles on the floor, feet where they are at the top),
//  - closes both hands on the bar (overhand, palms toward the body, elbows straight) with the bar
//    kept just in front of the legs (it slides down the thighs, as Alan cues),
//  - finds the thigh lean that puts the centre of mass of body + barbell over mid-foot.
// Writes src/exercises/romanian-deadlift/table.js. Usage: node tools/solve-rdl.mjs
import * as THREE from 'three';
import fs from 'fs';
import { Rig, decode } from '../src/core/rig.js';
import { BAR } from '../src/core/props-barbell.js';
import { rdl, paramsAt, GRIP, CURL, LOAD } from '../src/exercises/romanian-deadlift/poses.js';
const { META, BODY } = await import('../src/core/body_c.js');
const rig = new Rig(META, decode(META, BODY));
const E = (k, d) => process.env[k] !== undefined ? +process.env[k] : d;
const r2d = 180 / Math.PI, N = E('N', 61), nv = rig.d.nv;
const ABMIN = E('ABMIN', 20), GRIPX = E('GRIPX', 0.28), GAP = E('GAP', 0.008), ELB = E('ELB', 0.10), MIDFOOT = E('MIDFOOT', 0.076);
const Hb = n => rig.H[rig.bi[n]];
const W = n => { const v = new THREE.Vector3(); rig.bones[rig.bi[n]].getWorldPosition(v); return v; };
const byBone = re => { const o = []; for (let i = 0; i < nv; i++) if (re.test(rig.names[rig.dom[i]])) o.push(i); return o; };
const foot = byBone(/^(foot|toes)[LR]$/), hands = new Set(byBone(/^(hand|f\d\d)[LR]$/)), arms = new Set(byBone(/^(upperarm|forearm|hand|f\d\d)[LR]$/));
// mass per vertex: segment masses from de Leva (1996, male), spread over each segment's skin by surface area.
// (Surface area alone puts too much mass in the arms and trunk for a hinge, where balance is sensitive to it.)
const SEG = { hips: .4346, spine: .4346, chest: .4346, neck: .0694, head: .0694, upperarm: .0271, forearm: .0162, hand: .0061, thigh: .1416, shin: .0433, foot: .0137 };
const segOf = n => n.replace(/[LR]$/, '').replace(/^f\d\d$/, 'hand').replace(/^toes$/, 'foot').replace(/^(hips|spine|chest)$/, 'trunk').replace(/^(neck|head)$/, 'headneck');
const idx = rig.d.idx, B = rig.d.pos, area = new Float32Array(nv);
for (let t = 0; t < idx.length; t += 3) { const a = idx[t], b = idx[t + 1], c = idx[t + 2];
  const ab = [B[b*3]-B[a*3], B[b*3+1]-B[a*3+1], B[b*3+2]-B[a*3+2]], ac = [B[c*3]-B[a*3], B[c*3+1]-B[a*3+1], B[c*3+2]-B[a*3+2]];
  const ar = Math.hypot(ab[1]*ac[2]-ab[2]*ac[1], ab[2]*ac[0]-ab[0]*ac[2], ab[0]*ac[1]-ab[1]*ac[0]) / 6; area[a] += ar; area[b] += ar; area[c] += ar; }
const segMass = { trunk: .4346, headneck: .0694, upperarm: .0271, forearm: .0162, hand: .0061, thigh: .1416, shin: .0433, foot: .0137 };
const segArea = {}; const vseg = []; for (let i = 0; i < nv; i++) { const n = rig.names[rig.dom[i]], sg = segOf(n) + (/[LR]$/.test(n) ? n.slice(-1) : ''); vseg.push(sg); segArea[sg] = (segArea[sg] || 0) + area[i]; }
const wA = new Float32Array(nv); let wS = 0; for (let i = 0; i < nv; i++) { const base = vseg[i].replace(/[LR]$/, ''); wA[i] = segMass[base] * area[i] / segArea[vseg[i]]; wS += wA[i]; }
// grip markers: same placement as the seated calf raise bar grip (fitted so the 28 mm shaft sits in the closed fist)
const grip = {}, k = { L: 1, R: -1 };
for (const s of ['L', 'R']) {
  const hand = Hb('hand' + s), kn = Hb('f31' + s), pn = rig.palmNormal(s), ax = Hb('f51' + s).clone().sub(Hb('f21' + s)).normalize();
  const dir = kn.clone().sub(hand).normalize(), side = new THREE.Vector3().crossVectors(ax, pn).normalize();
  const o = new THREE.Object3D(); o.position.copy(hand.clone().lerp(kn, 0.95).add(pn.clone().multiplyScalar(0.0335)).add(dir.multiplyScalar(0.015)).add(side.multiplyScalar(-k[s] * 0.005))).sub(hand);
  o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(ax, pn, new THREE.Vector3().crossVectors(ax, pn).normalize()));
  rig.bones[rig.bi['hand' + s]].add(o); grip[s] = o;
}
// floor and planted feet: reference = feet at the top of the rep
rig.apply(rdl(paramsAt(0)), CURL, GRIP); let P = rig.skinned(); let my = 1e9; for (const i of foot) my = Math.min(my, P[i * 3 + 1]);
const FOOT0 = W('footL'), GROUND = -my, ANKLEZ = FOOT0.z;
let root = new THREE.Vector3();
function place(pose) { rig.root.position.set(0, 0, 0); rig.apply(pose, CURL, GRIP); const f = W('footL'); root = new THREE.Vector3(FOOT0.x - f.x, FOOT0.y - f.y + GROUND, FOOT0.z - f.z); rig.root.position.copy(root); rig.root.updateMatrixWorld(true); }
// ---- arms ----
function nelder(f, x0, step, iters = 400) {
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
const q = new THREE.Quaternion(), gp = new THREE.Vector3(), ax = new THREE.Vector3(), pnv = new THREE.Vector3();
const BACK = new THREE.Vector3(0, 0, -1);
function armTerms(pose, s) {
  rig.apply(pose, CURL, GRIP); rig.root.position.copy(root); rig.root.updateMatrixWorld(true);
  grip[s].getWorldPosition(gp); grip[s].getWorldQuaternion(q); ax.set(1, 0, 0).applyQuaternion(q); pnv.set(0, 1, 0).applyQuaternion(q);
  const sh = W('upperarm' + s), el = W('forearm' + s), wr = W('hand' + s), u = el.clone().sub(sh).normalize(), fo = wr.clone().sub(el).normalize();
  return { gp: gp.clone(), ax: ax.clone(), pn: pnv.clone(), elbow: Math.acos(Math.max(-1, Math.min(1, u.dot(fo)))), sh, el, wr };
}
// solve one arm: grip at x = ±GRIPX on the line z = zBar, bar axis along x, palm toward the body, elbow ~ELB, wrist near neutral
function solveArm(pose, s, zBar, x0) {
  const set = x => { pose['upperarm' + s] = { x: x[0], z: k[s] * x[1] }; pose['forearm' + s] = { x: x[2], z: k[s] * x[3], tw: k[s] * x[4] }; pose['hand' + s] = { x: x[5], z: k[s] * x[6] }; };
  const f = x => { set(x); const t = armTerms(pose, s);
    let c = ((t.gp.x - k[s] * GRIPX) ** 2 + (t.gp.z - zBar) ** 2) * 1e4 + 60 * (1 - t.ax.dot(new THREE.Vector3(k[s], 0, 0))) + 1.0 * (1 - t.pn.dot(BACK));
    c += 40 * (t.elbow - ELB) ** 2 + 1.5 * (x[5] ** 2 + x[6] ** 2);
    { const up = t.gp.y - (t.sh.y - 0.45); if (up > 0) c += 1e4 * up * up; }      // the bar hangs: hands well below the shoulders
    { const ua = t.el.clone().sub(t.sh); const ab = Math.asin(k[s] * ua.x / ua.length()) * r2d, lo = ABMIN - ab; if (lo > 0) c += 0.5 * lo * lo; }   // upper arm just off the chest (model limit)
    return c; };
  let best = nelder(f, x0, [0.15, 0.08, 0.15, 0.08, 0.3, 0.08, 0.08]);
  for (let r = 0; r < 2; r++) best = nelder(f, best.x, [0.04, 0.03, 0.04, 0.03, 0.08, 0.03, 0.03]);
  set(best.x); return best.x;
}
// how far forward the bar must be at height y to clear legs and trunk (bar radius + GAP), hands and arms excluded
function zClear(P, y) {
  const R = BAR.r + GAP; let z = -1e9;
  for (let i = 0; i < nv; i++) { if (arms.has(i)) continue; const x = P[i*3], vy = P[i*3+1], vz = P[i*3+2]; if (Math.abs(x) > GRIPX - 0.03) continue;
    const dy = vy - y; if (Math.abs(dy) >= R) continue; z = Math.max(z, vz + Math.sqrt(R * R - dy * dy)); }
  return z;
}
let A = { L: [-0.05, 0.08, 0.0, 0.0, 0.0, 0.0, 0.0], R: [-0.05, 0.08, 0.0, 0.0, 0.0, 0.0, 0.0] };
function arms2(pose, Pbody) {
  let zb = null, y = null;
  for (let it = 0; it < 6; it++) {
    if (y === null) { const t = armTerms(pose, 'L'); y = t.gp.y; }
    zb = zClear(Pbody, y);
    for (const s of ['L', 'R']) A[s] = solveArm(pose, s, zb, A[s]);
    const t = armTerms(pose, 'L'); const yn = t.gp.y; if (Math.abs(yn - y) < 0.0005 && it > 0) { y = yn; break; } y = 0.5 * (y + yn);
  }
  const tL = armTerms(pose, 'L'), tR = armTerms(pose, 'R');
  return { bar: tL.gp.clone().add(tR.gp).multiplyScalar(0.5).setX(0), tL, tR };
}
function com(barPos) { const P2 = rig.skinned(); let z = 0; for (let i = 0; i < nv; i++) z += P2[i * 3 + 2] * wA[i]; return (z + barPos.z * wS * LOAD) / (wS * (1 + LOAD)); }
// ---- frames ----
const frames = [], rows = [];
const armKeys = ['upperarmL', 'forearmL', 'handL', 'upperarmR', 'forearmR', 'handR'];
let armPose = {};
// bar position with the arm angles held fixed (no solving): midpoint of the two grip markers
function barWith(pose) { rig.apply(pose, CURL, GRIP); rig.root.position.copy(root); rig.root.updateMatrixWorld(true); const a = new THREE.Vector3(), b = new THREE.Vector3(); grip.L.getWorldPosition(a); grip.R.getWorldPosition(b); return a.add(b).multiplyScalar(0.5).setX(0); }
for (let s = 0; s < N; s++) {
  const p = s / (N - 1), base = paramsAt(p); let lean = frames.length ? frames[frames.length - 1].lean : 0, res = null, e = 0;
  for (let outer = 0; outer < 8 && (outer < 2 || Math.abs(e) > 0.0015); outer++) {
    // 1) balance with the current arm angles
    const err = l => { const pose = { ...rdl({ ...base, lean: l }), ...armPose }; place(pose); const bar = barWith(pose); return com(bar) - (ANKLEZ + MIDFOOT); };
    let lo = lean - 0.25, hi = lean + 0.25;
    for (let it = 0; it < 12; it++) { const m = (lo + hi) / 2; if (err(m) > 0) lo = m; else hi = m; }
    lean = (lo + hi) / 2;
    // 2) hands back on the bar, bar just clear of the legs
    const pose = { ...rdl({ ...base, lean }), ...armPose }; place(pose); const Pb = rig.skinned();
    res = arms2(pose, Pb); res.pose = pose; armPose = Object.fromEntries(armKeys.map(n => [n, { ...pose[n] }]));
    e = com(res.bar) - (ANKLEZ + MIDFOOT);
  }
  const { pose, bar, tL, tR } = res;
  frames.push({ pose: JSON.parse(JSON.stringify(pose)), root: root.toArray().map(v => +v.toFixed(4)), bar: bar.toArray().map(v => +v.toFixed(4)), lean: +lean.toFixed(4) });
  const gerr = Math.max(tL.gp.distanceTo(new THREE.Vector3(GRIPX, bar.y, bar.z)), tR.gp.distanceTo(new THREE.Vector3(-GRIPX, bar.y, bar.z))) * 100;
  const sh = W('upperarmL'), knee = (lean + base.shin) * r2d, armPitch = Math.atan2(bar.z - sh.z, sh.y - bar.y) * r2d;
  rows.push({ p, trunk: base.trunk * r2d, lean: lean * r2d, shin: base.shin * r2d, knee, barY: bar.y, barZ: bar.z, gerr, elbow: tL.elbow * r2d, armPitch, comErr: e });
  if (s % 5 === 0 || process.env.ALL) console.log(`p ${p.toFixed(3)} trunk ${(base.trunk*r2d).toFixed(0)} thigh ${(lean*r2d).toFixed(1)} shin ${(base.shin*r2d).toFixed(0)} knee ${knee.toFixed(0)} | bar y ${bar.y.toFixed(3)} z ${(bar.z - ANKLEZ).toFixed(3)} (vs ankle) | arm from vertical ${armPitch.toFixed(0)}° (+fwd) elbow ${(tL.elbow*r2d).toFixed(0)} grip err ${gerr.toFixed(2)}cm | COM err ${(e*1000).toFixed(1)}mm`);
}
fs.writeFileSync('src/exercises/romanian-deadlift/table.js', '// Generated by tools/solve-rdl.mjs. One rep from the top (frames[0]) to the bottom (last frame).\nexport const RDL = ' + JSON.stringify({ gripX: GRIPX, ankleZ: +ANKLEZ.toFixed(4), frames }) + ';\n');
console.log('saved', frames.length, 'frames; bar lowest y', Math.min(...rows.map(r => r.barY)).toFixed(3), 'plate radius', BAR.plateR);
