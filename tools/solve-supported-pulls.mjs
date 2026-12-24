// Makes table.js for the machine row, the chest-supported dumbbell row and the assisted pull-up.
// Usage: node tools/solve-supported-pulls.mjs [exercise id]
// Numbers under `m` are measured from the coach clips: one camera and a left-right mirrored body fitted to MediaPipe landmarks
// (sources and error bars in the project's NOTES). Lists run from arms straight to fully pulled, in even steps of elbow bend.
// lean = hip-to-shoulder line forward of upright; thigh and shin = angle from straight down, + forward; elev and plane = upper arm
// from hanging and round the body (0 out to the side, 90 forward, negative behind); hand = [out, up the trunk, forward] of the
// shoulder joint to the wrist, metres. pelvis (how much of the lean the hips take), look (tilt of the head) and blade are judgement.
import fs from 'fs';
import { makeRig, solver, part, low, table, V, Q, R, D } from './press-solver.mjs';
import { solveRep, tableText, say } from './pose-solver.mjs';
import { handGrip } from '../src/core/hand-grip.js';
import { blades } from '../src/core/shoulder-blades.js';
import { shoulderLift } from '../src/core/shoulder-lift.js';
import '../src/core/press-grip.js';
const X = new V(1, 0, 0), Y = new V(0, 1, 0), K = 41, CURL = 0.55, cx = { L: 1, R: -1 }, mir = (s, v) => new V(cx[s] * v.x, v.y, v.z);
// smooth curve through evenly spaced values that never overshoots one (monotone cubic)
function through(ys) {
  if (!Array.isArray(ys)) return () => ys; const n = ys.length, h = 1 / (n - 1), d = ys.slice(1).map((y, i) => (y - ys[i]) / h), m = ys.map((_, i) => i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i]));
  return p => { const i = Math.min(n - 2, Math.floor(p / h)), t = p / h - i, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * m[i + 1]; };
}
const vec = l => { const f = [0, 1, 2].map(k => through(l.map(a => a[k]))); return p => new V(...f.map(g => g(p))); };
const blur = (a, w) => a.map((_, i) => { let s = 0, n = 0; for (let j = -w; j <= w; j++) { const k = i + j, e = a.length - 1, v = k < 0 ? 2 * a[0] - a[-k] : k > e ? 2 * a[e] - a[2 * e - k] : a[k], g = w + 1 - Math.abs(j); s += g * v; n += g; } return s / n; });
const smoothV = (l, w) => { const c = ['x', 'y', 'z'].map(k => blur(l.map(v => v[k]), w)); return l.map((_, i) => new V(c[0][i], c[1][i], c[2][i])); };
const dirZ = a => new V(0, -Math.cos(a * R), Math.sin(a * R)); // so far forward of straight down
// a pad for the front of the trunk, leaning `lean` forward: n toward the body, t up along it
const padFrame = lean => ({ n: new V(0, Math.sin(lean * R), -Math.cos(lean * R)), t: new V(0, Math.cos(lean * R), Math.sin(lean * R)) });
// lowest skin point over the pad, along n, measured from o
const over = (P, ids, { n, t }, o, w, span) => { let lo = 9; const q = new V(); for (const i of ids) { q.fromArray(P, i * 3).sub(o); const u = q.dot(t); if (Math.abs(q.x) < w / 2 + 0.004 && u > span[0] - 0.004 && u < span[1] + 0.004) lo = Math.min(lo, q.dot(n)); } return lo; };
const padBox = (name, { n, t }, o, lo, w, thick, span) => ({ name, c: o.clone().addScaledVector(t, (span[0] + span[1]) / 2).addScaledVector(n, lo - thick / 2).toArray(), half: [w / 2, thick / 2, (span[1] - span[0]) / 2], n: n.toArray(), t: t.toArray(), x: [-1, 0, 0] });

const SET = {
  'machine-row': { grip: 'bar28press', m: { lean: [36, 23, 17, 12, 5], thigh: 44, shin: -58, elev: [88, 64, 54, 42, 42], plane: [78, 54, 32, 5, -42], hand: [[.10, .01, .57], [.17, -.11, .48], [.19, -.11, .39], [.19, -.12, .29], [.19, -.13, .175]] },
    pelvis: [32, 24, 20, 17, 13], look: [22, 14, 8, 4, 0], blade: [-10, 4], axis: [1, 0, 0], grx: 0.33, pivotY: 0.1,
    feet: { x: 0.13, y: 0.36, knee: 0.21, out: 6, pitch: 38 }, pad: { lean: 33, w: 0.24, thick: 0.07, span: [0.07, 0.42] } },
  'assisted-pull-up': { grip: 'db32', m: { lean: [-2, -4, -6, -6, -6], thigh: [10, 11, 13, 15, 17], shin: -86, elev: [150, 131, 114, 91, 55], plane: [15, 15, 12, 6, -8], hand: [[.285, .525, .1], [.28, .475, .15], [.28, .385, .17], [.3, .29, .17], [.28, .07, .18]] },
    pelvis: [-1, -2, -3, -3, -3], look: [-12, -10, -6, -3, -2], blade: [0, 10], axis: [.94, -.25, -.2], grx: 0.48, hang: 2.3, knee: 0.14, elbowW: 0.08 },
};

function solve(id) {
  const C = SET[id], rig = makeRig(); blades(rig); const S = solver(rig, C.grip), grip = handGrip(C.grip), H = S.H, f = Object.fromEntries(Object.entries(C.m).map(([k, v]) => [k, k === 'hand' ? vec(v) : through(v)])), all = [...Array(rig.d.nv).keys()];
  const mid = n => H(n + 'L').clone().add(H(n + 'R')).multiplyScalar(.5), hipJ = mid('thigh'), shJ = mid('upperarm'), l1 = H('shinL').distanceTo(H('thighL')), l2 = H('footL').distanceTo(H('shinL')), la = H('forearmL').distanceTo(H('upperarmL')), hx = H('thighL').x;
  const bl = p => C.blade[0] + (C.blade[1] - C.blade[0]) * p, pk = k => k / (K - 1), pelvis = through(C.pelvis), look = through(C.look);
  const place = (pose, root, b = 0) => { rig.blades = b; rig.apply(pose, CURL, grip); rig.root.position.copy(root); rig.root.updateMatrixWorld(true); }, hipNow = () => hipJ.clone().applyMatrix4(S.skin('hips')), wq = n => new V().setFromMatrixPosition(rig.bones[rig.bi[n]].matrixWorld);
  // 1. trunk: the hips take their share, the spine bends until the hip-to-shoulder line has the measured lean
  const poses = Array.from({ length: K }, (_, k) => { const p = pk(k), h = pelvis(p); let a = 0; const make = () => { const n = look(p) - h - a; return { hips: { x: h * R }, spine: { x: a * .55 * R }, chest: { x: a * .45 * R }, neck: { x: n * .5 * R }, head: { x: n * .5 * R } }; };
    for (let i = 0; i < 12; i++) { place(make(), new V()); const A = shJ.clone().applyMatrix4(S.skin('chest')), B = hipNow(); a += f.lean(p) - Math.atan2(A.z - B.z, A.y - B.y) * D; } return make(); });
  const roots = poses.map(p => { place(p, new V()); return hipNow().negate(); }), T = { floor: 0 }; // hips' middle at the origin
  const reach = S.mark.L.c.length() * 0.9;
  // the measured arm: shoulder, elbow, and the middle of the grip
  const armAt = k => { const p = pk(k), le = f.lean(p) * R, up = new V(0, Math.cos(le), Math.sin(le)), fw = new V(0, -up.z, up.y); place(poses[k], roots[k], bl(p)); const chest = S.chestOf(), el = f.elev(p) * R, pl = f.plane(p) * R, u = new V().addScaledVector(up, -Math.cos(el)).addScaledVector(fw, Math.sin(el) * Math.sin(pl)).addScaledVector(X, Math.sin(el) * Math.cos(pl));
    const sh = rig.shoulderAt('L', u.clone().applyQuaternion(chest.q.clone().invert())).applyMatrix4(chest.m), E = sh.clone().addScaledVector(u, la), w = f.hand(p), W = sh.clone().addScaledVector(X, w.x).addScaledVector(up, w.y).addScaledVector(fw, w.z); return { E, c: W.clone().addScaledVector(W.clone().sub(E).normalize(), reach) }; };
  const footQ = (s, out, pitch) => new Q().setFromAxisAngle(Y, cx[s] * out * R).multiply(new Q().setFromAxisAngle(X, pitch * R)); let hs, legs, go;
  const ax = new V(...C.axis).normalize(), axes = poses.map(() => ax);
  if (C.pad) { // 2a. machine row: feet planted, the hips slide along so the belly stays on the pad, hands on one lever's arc
    const F = C.feet, hip0 = new V(0, F.y - (dirZ(f.thigh(0)).y * l1 + dirZ(f.shin(0)).y * l2), 0), ank = dirZ(f.thigh(0)).multiplyScalar(l1).addScaledVector(dirZ(f.shin(0)), l2).add(hip0).setX(F.x); roots.forEach(r => r.add(hip0));
    legs = (k, prev) => { const h = (place(poses[k], roots[k]), hipNow()); for (const s of ['L', 'R']) S.leg(s, poses[k], mir(s, ank), new V(cx[s] * (F.knee + 0.12), h.y, h.z + 1), footQ(s, F.out, F.pitch), prev); };
    const pf = padFrame(C.pad.lean), ids = part(rig, /^(hips|spine|chest|neck|thigh)/), gap = k => { place(poses[k], roots[k], bl(pk(k))); return over(rig.skinned(), ids, pf, hip0, C.pad.w, C.pad.span); }; let lo;
    for (let it = 0; it < 4; it++) { poses.forEach((_, k) => legs(k, k ? poses[k - 1] : null)); const g = poses.map((_, k) => gap(k)); if (!it) lo = g[0]; if (it === 3) { console.log(id, 'hips moved to stay on the pad (cm)', roots[K - 1].clone().sub(roots[0]).length() * 100 | 0, 'gap spread mm', ((Math.max(...g) - Math.min(...g)) * 1000).toFixed(1)); lo = Math.min(...g); break; } const m = blur(g.map(x => lo - x), 2); roots.forEach((r, k) => r.addScaledVector(pf.n, m[k])); }
    T.pads = [padBox('chest pad', pf, hip0, lo - 0.0004, C.pad.w, C.pad.thick, C.pad.span)];
    const c = poses.map((_, k) => armAt(k).c), a = c[0], b = c[K - 1], py = C.pivotY, pz = (b.z ** 2 - a.z ** 2 + (b.y - py) ** 2 - (a.y - py) ** 2) / (2 * (b.z - a.z)), r = Math.hypot(a.y - py, a.z - pz), an = v => Math.atan2(v.z - pz, v.y - py);
    go = poses.map((_, k) => an(a) + (an(b) - an(a)) * pk(k)); hs = go.map(g => new V(C.grx, py + r * Math.cos(g), pz + r * Math.sin(g))); T.lever = { p: [0, py, pz], r }; go.forEach((g, k) => { axes[k] = ax; });
    console.log(id, 'pivot', py, pz.toFixed(2), 'lever', r.toFixed(2), 'turns', ((go[K - 1] - go[0]) * D).toFixed(0), '| measured middle off the arc (mm)', ((Math.hypot(c[20].y - py, c[20].z - pz) - r) * 1000).toFixed(0));
    const feet = part(rig, /^(foot|toes)/), n = new V(0, Math.cos(F.pitch * R), Math.sin(F.pitch * R)), t = new V(0, -n.z, n.y); place(poses[0], roots[0]); const P = rig.skinned(); let lw = 9, z0 = 9, z1 = -9; const q = new V(); for (const i of feet) { q.fromArray(P, i * 3); lw = Math.min(lw, q.dot(n)); z0 = Math.min(z0, q.dot(t)); z1 = Math.max(z1, q.dot(t)); }
    T.step = { name: 'foot plate', c: n.clone().multiplyScalar(lw - 0.0004 - 0.0125).addScaledVector(t, (z0 + z1) / 2).toArray(), half: [0.24, 0.0125, 0.15], n: n.toArray(), t: t.toArray(), x: [1, 0, 0] };
  } else { // 2b. assisted pull-up: the hands stay on the handles and the knees on a pad that rides straight up and down
    const c = poses.map((_, k) => armAt(k).c), h = new V(0, C.hang, 0); hs = poses.map(() => h.clone().setX(C.grx)); const mv = smoothV(c.map(v => new V(0, h.y - v.y, h.z - v.z)), 5); roots.forEach((r, k) => r.add(mv[k]));
    const hips = roots.map((r, k) => (place(poses[k], r), hipNow())), kz = hips.reduce((a, v, k) => a + v.z + l1 * Math.sin(f.thigh(pk(k)) * R), 0) / K, side = C.knee - hx;
    legs = (k, prev) => { const v = hips[k], th = Math.asin((kz - v.z) / l1), kn = new V(C.knee, v.y - Math.sqrt(l1 * l1 - (kz - v.z) ** 2 - side * side), kz), an = kn.clone().addScaledVector(dirZ(f.shin(0)), l2); if (k % 10 === 0) console.log('  thigh', (th * D).toFixed(0), 'of', f.thigh(pk(k)).toFixed(0)); an.x = C.knee - 0.01; for (const s of ['L', 'R']) S.leg(s, poses[k], mir(s, an), mir(s, kn).add(new V(0, 0, 0.3)), footQ(s, 0, 122), prev); };
    poses.forEach((_, k) => { place(poses[k], roots[k]); legs(k, k ? poses[k - 1] : null); }); const ids = part(rig, /^(thigh|shin)/), flat = { n: Y, t: new V(0, 0, 1) }, W = 0.44, span = [-0.27, 0.07], o = new V(0, 0, kz);
    go = blur(poses.map((_, k) => { place(poses[k], roots[k]); return over(rig.skinned(), ids, flat, o, W, span) - 0.0003; }), 1); T.knees = { name: 'knee pad', c: [0, -0.035, kz + (span[0] + span[1]) / 2], half: [W / 2, 0.035, (span[1] - span[0]) / 2], n: [0, 1, 0], t: [0, 0, 1], x: [1, 0, 0] }; T.pads = [];
  }
  // 3. arms as real joints: hand on its handle, elbow where it was measured; solved from both ends, then held close to their own smoothed run
  const Es = smoothV(poses.map((_, k) => armAt(k).E), 5), opt = { elbowW: C.elbowW ?? 0.04, wrist: C.wrist ?? [-35, 30], wristW: 14, sideW: 14, side: 26, way: true, calm: 25 }, ch = [];
  const one = (s, k, start, o) => S.solveArm(s, ch[k], { c: mir(s, hs[k]), ax: mir(s, axes[k]), E: mir(s, Es[k]) }, start, o);
  poses.forEach((p, k) => { place(p, roots[k], bl(pk(k))); ch[k] = S.chestOf(); }); const at = (k, fn) => { rig.blades = bl(pk(k)); return fn(); };
  const run = back => { const o = { L: [], R: [] }; let sum = 0; for (let i = 0; i < K; i++) { const k = back ? K - 1 - i : i; for (const s of ['L', 'R']) { o[s][k] = at(k, () => one(s, k, i ? o[s][back ? k + 1 : k - 1].p : null, opt)); sum += o[s][k].c; } } return { o, sum }; }, A = run(false), B = run(true), best = (A.sum <= B.sum ? A : B).o;
  for (let n = 0; n < 5; n++) for (const s of ['L', 'R']) { for (let k = 1; k < K; k++) best[s][k].p = best[s][k].p.map((a, i) => { const b = best[s][k - 1].p[i]; return b + Math.atan2(Math.sin(a - b), Math.cos(a - b)); }); const c = best[s][0].p.map((_, i) => blur(best[s].map(o => o.p[i]), 5)); for (let k = 0; k < K; k++) best[s][k] = at(k, () => one(s, k, c.map(a => a[k]), { ...opt, calm: 2 })); }
  T.frames = poses.map((pose, k) => { const fr = { pose, root: roots[k].toArray(), bl: [bl(pk(k))], go: [go[k]] }; rig.blades = fr.bl[0]; for (const s of ['L', 'R']) { S.setArm(s, pose, S.arm(s, best[s][k].p, ch[k], best[s][k].near), ch[k], k ? poses[k - 1] : null); fr['h' + s] = mir(s, hs[k]).toArray(); fr['a' + s] = mir(s, axes[k]).toArray(); } return fr; });
  for (const k of [0, 10, 20, 30, 40]) { place(poses[k], roots[k], bl(pk(k))); const p = pk(k), le = f.lean(p) * R, up = new V(0, Math.cos(le), Math.sin(le)), fw = new V(0, -up.z, up.y), sh = wq('upperarmL'), u = wq('forearmL').sub(sh).normalize(), g = S.legAngles('L'), a = S.armAngles('L'), h = hipNow(), sm = shJ.clone().applyMatrix4(S.skin('chest'));
    console.log(`  ${p.toFixed(2)} lean ${(Math.atan2(sm.z - h.z, sm.y - h.y) * D).toFixed(0)}/${f.lean(p).toFixed(0)} spine ${((poses[k].spine.x + poses[k].chest.x) * D).toFixed(0)} elev ${(Math.acos(-u.dot(up)) * D).toFixed(0)}/${f.elev(p).toFixed(0)} plane ${(Math.atan2(u.dot(fw), u.x) * D).toFixed(0)}/${f.plane(p).toFixed(0)} elbow ${(u.angleTo(wq('handL').sub(wq('forearmL'))) * D).toFixed(0)} forearm ${a.forearm.toFixed(0)} wrist ${a.wristFlex.toFixed(0)} ${a.wristSide.toFixed(0)} | hand ${T.frames[k].hL.map(x => x.toFixed(2))} hip ${h.y.toFixed(2)},${h.z.toFixed(2)} | knee ${g.knee.toFixed(0)} ankle ${g.ankle.toFixed(0)} go ${go[k].toFixed(3)} cost ${best.L[k].c.toFixed(0)}`); }
  fs.writeFileSync(`src/exercises/${id}/table.js`, table('T', 'tools/solve-supported-pulls.mjs', T).replace('from the top (frames[0]) to the bottom (last frame)', 'from arms straight (frames[0]) to fully pulled (last frame)'));
}

// The dumbbell row: nothing fixes the hands, so the arms follow the measured directions. arm, fore = [out, up, forward] in the room.
function dumbbells(id) {
  const M = { lean: through([71, 59, 52, 46, 37]), arm: vec([[.08, -.99, -.05], [.24, -.92, -.3], [.31, -.78, -.53], [.3, -.55, -.77], [.25, -.23, -.94]]), fore: vec([[-.03, -.99, .1], [-.01, -.99, .15], [0, -.94, .32], [.02, -.89, .45], [-.02, -.89, .45]]), bend: through([8, 32, 56, 80, 104]), pelvis: through([60, 58, 56, 54, 56]), blade: through([-8, -5, -2, 1, 3]) };
  const PAD = { lean: 60, w: 0.24, thick: 0.07, span: [0.04, 0.42] }, foot = { x: 0.17, out: 8, pitch: 30, y: 0.128 }, thigh = -44, shin = -59, G = handGrip('db32'), pf = padFrame(PAD.lean), rig = makeRig(); shoulderLift(rig); const S = solver(rig);
  const mid = n => S.H(n + 'L').clone().add(S.H(n + 'R')).multiplyScalar(.5), hipJ = mid('thigh'), shJ = mid('upperarm'), l1 = S.H('shinL').distanceTo(S.H('thighL')), l2 = S.H('footL').distanceTo(S.H('shinL'));
  const trunk = Array.from({ length: K }, (_, k) => { const p = k / (K - 1), h = M.pelvis(p); let a = 0; const make = () => { const n = 30 - 12 * p - h - a; return { hips: { x: h * R }, spine: { x: a * .55 * R }, chest: { x: a * .45 * R }, neck: { x: Math.max(n * .5, -30) * R }, head: { x: Math.max(n * .5, -30) * R } }; };
    for (let i = 0; i < 12; i++) { rig.root.position.set(0, 0, 0); rig.apply(make(), CURL, G); rig.root.updateMatrixWorld(true); const A = shJ.clone().applyMatrix4(S.skin('chest')), B = hipJ.clone().applyMatrix4(S.skin('hips')); a += M.lean(p) - Math.atan2(A.z - B.z, A.y - B.y) * D; } const t = make(); rig.apply(t, CURL, G); rig.root.updateMatrixWorld(true); return { t, off: rig.bones[0].getWorldPosition(new V()).sub(hipJ.clone().applyMatrix4(S.skin('hips'))) }; });
  const ank = new V(foot.x, foot.y, 0), hip0 = new V(0, foot.y - l1 * dirZ(thigh).y - l2 * dirZ(shin).y, -(l1 * dirZ(thigh).z + l2 * dirZ(shin).z)), hips = trunk.map(() => hip0.clone()), ids = part(rig, /^(hips|spine|chest|neck|thigh)/); let r, lo, lift = 0;
  for (let it = 0; it < 5; it++) {
    r = solveRep({ K, grip: G, prepareRig: g => { g.smooth.from(45, 80); shoulderLift(g); }, frame: p => { const k = Math.round(p * (K - 1)); const u = M.arm(p).normalize(), w = M.fore(p), up = Math.acos(-u.y) * D, fwd = Math.atan2(u.z, u.x) * D, arm = { world: true, up, fwd, to: w.addScaledVector(u, -w.dot(u)).normalize().toArray(), bend: M.bend(p), palm: [-.8, 0, -.6] };
      const F = s => ({ at: [cx[s] * ank.x, ank.y, ank.z], out: foot.out, pitch: foot.pitch, toes: -foot.pitch, knee: [cx[s] * 0.35, -0.2, 1] }); return { trunk: { ...trunk[k].t, shoulders: { z: M.blade(p) * R } }, pelvis: hips[k].clone().add(trunk[k].off).toArray(), feet: { L: F('L'), R: F('R') }, arms: { L: arm, R: arm } }; } });
    const g = r.frames.map((f, k) => { r.rig.apply(f.pose, CURL, G); r.rig.root.position.set(...f.root); r.rig.root.updateMatrixWorld(true); const P = r.rig.skinned(); if (!k) lift = low(P, part(r.rig, /^(foot|toes)/)); return over(P, ids, pf, hip0, PAD.w, PAD.span); });
    if (!it) lo = g[0]; if (it === 4) { console.log(id, 'gap spread mm', ((Math.max(...g) - Math.min(...g)) * 1000).toFixed(1), 'hips moved', hips[K - 1].clone().sub(hips[0]).toArray().map(x => x.toFixed(3)), 'sole', (lift * 1000).toFixed(1)); lo = Math.min(...g); break; }
    const m = blur(g.map(x => lo - x), 2); hips.forEach((h, k) => h.addScaledVector(pf.n, m[k])); if (Math.abs(lift) > 1e-5) { ank.y -= lift - 0.0003; }
  }
  say(id, r); fs.writeFileSync(`src/exercises/${id}/table.js`, tableText('ROW', { pad: padBox('bench', pf, hip0, lo - 0.0004, PAD.w, PAD.thick, PAD.span) }, r.frames, 'Made by tools/solve-supported-pulls.mjs from the measured angles; do not edit by hand.'));
}
const only = process.argv[2]; for (const id of Object.keys(SET)) if (!only || only === id) solve(id); if (!only || only === 'chest-supported-dumbbell-row') dumbbells('chest-supported-dumbbell-row');
