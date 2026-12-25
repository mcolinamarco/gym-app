// Makes table.js for the calf raise machine, the bodyweight squat and the Nordic hamstring curl from angles measured in the coach videos
// (sources in each settings block). Usage: node tools/solve-legs-more.mjs [exercise id]
// Method: joint angles are given; the pelvis is placed so that the knee has the measured bend and the body (with its load) balances over
// the foot; feet, hands and pads are then lowered until the skin just touches. The leg press calf raise is made by tools/fit-machine.mjs.
import fs from 'fs';
import * as THREE from 'three';
import { solveRep, say, tableText, through, vec } from './pose-solver.mjs';
import { Rig, decode } from '../src/core/rig.js';
import { META, BODY } from '../src/core/body_c.js';
import { bodyMass, centreOfMass } from './contact.mjs';
import { handGrip, gripMarker, openHand } from '../src/core/hand-grip.js';
import { legAngles } from './legs.mjs';
import { floorHand } from '../src/exercises/push-up/hand.js';
import { FLOOR_HAND } from '../src/exercises/push-up/hand-data.js';
import { blades } from '../src/core/shoulder-blades.js';
import { HAND as REACH_HAND } from '../src/exercises/plank/hand.js';
const V = THREE.Vector3, Q = THREE.Quaternion, R = Math.PI / 180, D = 1 / R, X = new V(1, 0, 0), Y = new V(0, 1, 0), CLEAR = 0.0005, lerp = (a, b, t) => a + (b - a) * t, only = process.argv[2];
const rig0 = new Rig(META, decode(META, BODY)), nv = rig0.d.nv, H = n => rig0.H[rig0.bi[n]], W = bodyMass(rig0), name = i => rig0.names[rig0.dom[i]], part = re => [...Array(nv).keys()].filter(i => re.test(name(i)));
const L1 = H('shinL').distanceTo(H('thighL')), L2 = H('footL').distanceTo(H('shinL')), HIP = H('thighL').clone().sub(H('hips')), sides = f => ({ L: f(1, 'L'), R: f(-1, 'R') });
const write = (id, extra, frames) => { fs.mkdirSync(`src/exercises/${id}`, { recursive: true }); fs.writeFileSync(`src/exercises/${id}/table.js`, tableText('TABLE', extra, frames, 'Made by tools/solve-legs-more.mjs from angles measured in the coach video.')); };
// pelvis height that gives the knee its bend, the ankle being at A (left side) and the pelvis at depth z, leaning `lean` degrees
const pelvisY = (A, z, lean, knee) => { const h = HIP.clone().applyAxisAngle(X, lean * R), d2 = L1 * L1 + L2 * L2 + 2 * L1 * L2 * Math.cos(knee * R); return A.y + Math.sqrt(d2 - (A.x - h.x) ** 2 - (A.z - z - h.z) ** 2) - h.y; };
// ankle when the ball of the foot is at B and the heel is raised by `pitch` degrees
const ankleFrom = (B, pitch, out, m = 1) => H('footL').clone().sub(H('toesL')).setX(0).applyAxisAngle(X, pitch * R).applyAxisAngle(Y, out * R).multiply(new V(m, 1, 1)).add(new V(m * B.x, B.y, B.z));
const lowest = (P, ids, ok = () => true) => ids.reduce((m, i) => ok(P[i * 3], P[i * 3 + 2]) ? Math.min(m, P[i * 3 + 1]) : m, 9);
const FEET = part(/^(foot|toes)L$/), K = 41;

// ---- calf raise machine. Technique and depth: Bodybuilding.com (Lqpb-IiSFC4, 1.4-5.4 s and the close-ups 10.4-13.4 s); side angles of the
// top position and the tempo: JoshHoff Coaching (SGRGfeRWO9M, 3.6-9.0 s)
if (!only || only === 'machine-calf-raise') {
  const C = { pitch: [32, -14], knee: 5, lean: 4, out: 5, x: 0.115, top: 0.14, edge: 0.012, load: 1, grip: 'handle29', pad: { x: 0.128, half: [0.05, 0.035, 0.09], tilt: 13 } };
  const B = [], ball = new V(C.x, C.top + 0.03, 0), lift = Array(K).fill(0), info = []; let pz = -0.03, padC = null, marks = null, frames, rep;
  const n = new V(-Math.sin(C.pad.tilt * R), -Math.cos(C.pad.tilt * R), 0), skin = part(/^(chest|neck|upperarmL|spine)$/); // the left pad pushes down and slightly inward
  for (let it = 0; it < 6; it++) {
    info.length = 0; rep = solveRep({ K, grip: handGrip(C.grip), prepareRig: r => r.smooth.from(45, 80), frame(p) {
      const k = Math.round(p * (K - 1)), pitch = lerp(...C.pitch, p), b = ball.clone().setY(ball.y + lift[k]), A = ankleFrom(b, pitch, C.out);
      return { trunk: { hips: { x: C.lean * R }, neck: { x: -C.lean * .5 * R }, head: { x: -C.lean * .5 * R } }, pelvis: [0, pelvisY(A, pz, C.lean, C.knee), pz],
        feet: sides(m => ({ at: ankleFrom(b, pitch, C.out, m), out: C.out, pitch, toes: -pitch })),
        arms: sides(() => ({ world: true, up: 57, fwd: 76, to: [-0.05, 1, 0.12], bend: 92, turn: 8, flex: -4 })),
        after(rig) { const P = rig.skinned(), com = centreOfMass(P, W), sh = rig.bones[rig.bi.upperarmL].getWorldPosition(new V());
          lift[k] += C.top + CLEAR - lowest(P, FEET, (x, z) => z > ball.z - C.edge);
          if (k === 0) { let lo = 9; const t = new V(-n.y, n.x, 0), o = new V(C.pad.x, sh.y, sh.z), v = new V(); // the pad is laid on the shoulder: lowered along its own direction until it touches
            for (const i of skin) { v.fromArray(P, i * 3).sub(o); if (Math.abs(v.dot(t)) > C.pad.half[0] || Math.abs(v.z) > C.pad.half[2]) continue; lo = Math.min(lo, v.dot(n)); }
            padC = o.addScaledVector(n, lo - CLEAR - C.pad.half[1]); padC.pel = rig.bones[0].getWorldPosition(new V());
            marks = sides((m, s) => { const g = gripMarker(rig, s, C.grip); g.updateWorldMatrix(true, false); const c = g.getWorldPosition(new V()), a = X.clone().applyQuaternion(g.getWorldQuaternion(new Q())); g.removeFromParent(); return { p: c.toArray(), a: a.toArray() }; }); }
          const s = marks && (com.z + padC.z * C.load) / (1 + C.load), l = legAngles(rig, 'L'); info.push({ pitch, com: s - ball.z, comBody: com.z - ball.z, rise: rig.bones[0].getWorldPosition(new V()).y, heel: lowest(P, FEET, (x, z) => z < ball.z - 0.13) - C.top, ankle: l.ankle, knee: l.knee, lift: lift[k] }); } }; } });
    const mean = info.reduce((a, x) => a + x.com, 0) / K; pz -= mean - 0.006; }
  frames = rep.frames.map((f, k) => ({ ...f, up: [info[k].rise - info[0].rise] })); say('machine-calf-raise', rep); console.table(info.filter((_, k) => k % 8 === 0).map(o => Object.fromEntries(Object.entries(o).map(([a, b]) => [a, +b.toFixed(3)]))));
  const mir = a => [-a[0], a[1], a[2]], x = [Math.cos(C.pad.tilt * R), -Math.sin(C.pad.tilt * R), 0];
  write('machine-calf-raise', { load: C.load, grip: C.grip, step: { top: C.top, edge: ball.z - C.edge }, pads: [{ name: 'shoulder pad L', c: padC.toArray(), half: C.pad.half, n: n.toArray(), x, t: [0, 0, 1] }, { name: 'shoulder pad R', c: mir(padC.toArray()), half: C.pad.half, n: mir(n.toArray()), x: [x[0], -x[1], 0], t: [0, 0, 1] }], handle: marks }, frames);
}

// ---- bodyweight squat. PureGym (l83R5PblSMA, 0.2-4.0 and 4.2-7 s, side); stance and toe angle: E3 Rehab (yzL1543i1-o, front three-quarter)
if (!only || only === 'bodyweight-squat') {
  const C = { x: 0.17, out: 14, lean: through([[0, 0], [.2, 9], [.42, 26], [.65, 35], [.88, 40], [1, 43]]), arm: through([[0, 0], [.2, 14], [.42, 40], [.65, 62], [.88, 80], [1, 87]]), knee: p => lerp(12, 104, p), mid: 0.055 };
  const ank = H('footL').y - rig0.d.pos.reduce((m, y, j) => j % 3 === 1 && /^(foot|toes)/.test(name((j - 1) / 3)) ? Math.min(m, y) : m, 9), pz = Array(K).fill(0), lift = Array(K).fill(0), info = []; let rep;
  const smooth = (f, p) => { let a = 0, n = 0; for (let i = -8; i <= 8; i++) { const q = p + i / 8 * .12, k = 9 - Math.abs(i); a += k * (q < 0 ? 2 * f(0) - f(-q) : q > 1 ? 2 * f(1) - f(2 - q) : f(q)); n += k; } return a / n; };
  for (let it = 0; it < 7; it++) { info.length = 0; rep = solveRep({ K, grip: { L: openHand(rig0, 'L', REACH_HAND), R: openHand(rig0, 'R', REACH_HAND) }, prepareRig: r => r.smooth.from(45, 80), frame(p) {
    const k = Math.round(p * (K - 1)), lean = smooth(C.lean, p), a = smooth(C.arm, p), A = new V(C.x, ank + CLEAR + lift[k], 0), b = lerp(9, 4, p) * R, u = new V(Math.sin(b), -Math.cos(a * R) * Math.cos(b), Math.sin(a * R) * Math.cos(b)), up = Math.acos(-u.y) * D, fwd = Math.atan2(u.z, u.x) * D;
    return { trunk: { hips: { x: lean * R }, neck: { x: -lean * .4 * R }, head: { x: -lean * .3 * R } }, pelvis: [0, pelvisY(A, pz[k], lean, C.knee(p)), pz[k]], feet: sides(m => ({ at: [m * A.x, A.y, 0], out: C.out, pitch: 0 })),
      arms: sides(() => ({ world: true, up, fwd, to: [-0.15, Math.sin(a * R), Math.cos(a * R)], bend: lerp(16, 12, p), turn: lerp(10, 45, p), flex: -3 })),
      after(rig) { const P = rig.skinned(), c = centreOfMass(P, W), l = legAngles(rig, 'L'), w = n => rig.bones[rig.bi[n]].getWorldPosition(new V()), h = w('thighL'), kn = w('shinL'), an = w('footL'); pz[k] -= c.z - C.mid; lift[k] += CLEAR - lowest(P, FEET);
        info.push({ knee: C.knee(p), lean, com: c.z - C.mid, thigh: Math.atan2(kn.z - h.z, h.y - kn.y) * D, thigh3d: Math.acos((h.y - kn.y) / L1) * D, shin: Math.atan2(kn.z - an.z, kn.y - an.y) * D, ankle: l.ankle, turn: l.hipTurn, side: l.kneeSide, kneeX: kn.x, reach: a }); } }; } }); }
  say('bodyweight-squat', rep); console.table(info.filter((_, k) => k % 8 === 0).map(o => Object.fromEntries(Object.entries(o).map(([a, b]) => [a, +b.toFixed(3)]))));
  write('bodyweight-squat', {}, rep.frames);
}

// ---- Nordic hamstring curl. E3 Rehab (9TemDaazL8A, first rep 1.9-6.9 s, side); knee width and the low anchor: PureGym (Wo746janD2E)
// seconds from the start of the rep. thigh and trunk: lean forward from upright. plant: 0 = arm hanging, 1 = palm on the floor
if (!only || only === 'nordic-hamstring-curl') {
  const C = { T: 5, fps: 30, x: 0.113, knee: 0.165, ankle: 0.165, point: 52, blades: -6, // blades: spread a little, as when the hands push the floor away (judgement; without it the shoulder skin dents at full reach)
    thigh: [[0, 2], [.3, 3], [.7, 9], [1.2, 15], [1.45, 23], [1.7, 34], [1.95, 56], [2.2, 76], [2.4, 80], [2.72, 80], [2.95, 50], [3.2, 19], [3.45, -6], [3.7, -22], [3.95, -23], [4.2, -14], [4.5, -2], [4.75, 2], [5, 2]],
    trunk: [[0, 5], [.3, 6], [.7, 12], [1.2, 21], [1.45, 29], [1.7, 40], [1.95, 63], [2.2, 81], [2.4, 85], [2.72, 85], [2.95, 85], [3.2, 85], [3.45, 82], [3.7, 73], [3.95, 46], [4.2, 19], [4.5, 6], [4.75, 5], [5, 5]],
    plant: [[0, 0], [1.2, 0], [1.4, .2], [1.65, .6], [1.9, .92], [2.08, 1], [3.02, 1], [3.35, .82], [3.7, .52], [3.95, .24], [4.3, 0], [5, 0]], hand: { x: 0.30, back: 0.13 } };
  const loop = (keys, w) => { const f = through(keys), g = t => f(((t % C.T) + C.T) % C.T); return t => { let a = 0, n = 0; for (let i = -8; i <= 8; i++) { const k = 9 - Math.abs(i); a += k * g(t + i / 8 * w); n += k; } return a / n; }; };
  const F = { th: loop(C.thigh, .14), tr: loop(C.trunk, .14), pl: loop(C.plant, .06) }, N = Math.round(C.T * C.fps), ankleAt = m => new V(m * C.x, C.ankle, -L2);
  // the knee rolls on the pad as the thigh comes forward: the shin tips about the held ankle by as much as keeps the skin on the pad
  const top = 0.108, up = Array(N + 1).fill(0), pel = (th, tr, k) => { const y = C.knee - C.ankle + (up[k] ?? 0), hip = new V(C.x, C.ankle + y, Math.sqrt(L2 * L2 - y * y) - L2).add(new V(0, L1 * Math.cos(th * R), L1 * Math.sin(th * R))); return hip.sub(HIP.clone().applyAxisAngle(X, tr * R)).setX(0); };
  const shoulder = (th, tr, k) => H('upperarmL').clone().sub(H('hips')).applyAxisAngle(X, tr * R).add(pel(th, tr, k));
  const SOFT = 0.545, plantZ = shoulder(80, 85).z - C.hand.back, wristY = Array(N + 1).fill(0.05), hands = { L: floorHand(rig0, 'L', FLOOR_HAND), R: floorHand(rig0, 'R', FLOOR_HAND) }, hv = part(/^(hand|f\d\d)L$/), body = part(/^(chest|spine|hips|head|neck)$/), info = [], skins = [], shinV = part(/^(shin|thigh)L$/), heelV = part(/^(shin|foot)L$/), hipV = part(/^hips$/); let rep;
  for (let it = 0; it < 5; it++) { info.length = 0; skins.length = 0; rep = solveRep({ K: N + 1, grip: hands, prepareRig: r => { r.smooth.from(15, 40); blades(r); r.blades = C.blades; }, frame(p) {
    const k = Math.round(p * N), t = p * C.T, th = F.th(t), tr = F.tr(t), w = F.pl(t), S = shoulder(th, tr, k), hang = S.clone().add(new V(0.055, -0.545, 0.05)), at = hang.lerp(new V(C.hand.x, wristY[k], plantZ), w), d = at.clone().sub(S), far = d.length(); if (far > SOFT) at.copy(S).addScaledVector(d, (SOFT + 0.03 * (1 - Math.exp((SOFT - far) / 0.03))) / far); // the arm nears straight without snapping
    const down = new V(FLOOR_HAND.down[0], ...FLOOR_HAND.down.slice(1)), fw = new V(...FLOOR_HAND.forward), v = Math.min(1, w / .85), u = v * v * (3 - 2 * v), bent = Math.min(1, Math.max(0, (tr - 60) / 24));
    const arm = m => ({ hand: { at: [m * at.x, at.y, at.z], palm: vec([-1, 0, 0]).lerp(new V(0, -1, 0), u).toArray(), fingers: vec([0.02, -1, 0.12]).lerp(new V(0.08, 0, 1), u).toArray(), down: [m * down.x, down.y, down.z], forward: [m * fw.x, fw.y, fw.z] }, elbow: [lerp(.25, .4, bent), lerp(0, .5, bent), -1] });
    return { trunk: { hips: { x: tr * R }, neck: { x: -lerp(2, 12, bent) * R }, head: { x: -lerp(2, 14, bent) * R } }, pelvis: pel(th, tr, k).toArray(), feet: sides(m => ({ at: ankleAt(m).toArray(), out: 0, pitch: 90 + C.point, toes: 0, knee: [0, -0.7, 0.7] })), arms: sides(arm),
      after(rig) { const P = rig.skinned(); skins.push(heelV.map(i => [P[i * 3 + 1], P[i * 3 + 2]])); const shin = lowest(P, shinV, (x, z) => z > -0.3 && z < 0.13); up[k] += top + CLEAR - shin; const hl = lowest(P, hv); if (w > 0.999 || hl < CLEAR) wristY[k] += (CLEAR - hl) / Math.max(w, .3); const l = legAngles(rig, 'L'); info.push({ t, th, tr, w, knee: l.knee, ankle: l.ankle, far, hand: lowest(P, hv), body: lowest(P, body), shin, butt: hipV.reduce((m, i) => Math.min(m, P[i * 3 + 2]), 9) }); } }; } }); }
  say('nordic-hamstring-curl', rep); console.table(info.filter((_, k) => k % 5 === 0).map(o => Object.fromEntries(Object.entries(o).map(([a, b]) => [a, +b.toFixed(3)]))));
  const rz = ankleAt(1).z + 0.075, r = 0.05, hts = skins.map(S => S.reduce((m, [y, z]) => Math.abs(z - rz) < r ? Math.max(m, y + Math.sqrt(r * r - (z - rz) ** 2)) : m, 0)), ry = Math.max(...hts);
  write('nordic-hamstring-curl', { seconds: C.T, blades: C.blades, pad: { top, z: [-0.30, 0.13] }, roller: { p: [0, ry + 0.0003, rz], r, half: 0.27 } }, rep.frames.slice(0, -1));
  console.log('roller', ry.toFixed(3), rz.toFixed(3), 'gap under it up to', ((ry - Math.min(...hts)) * 1000).toFixed(1), 'mm, plantZ', plantZ.toFixed(3));
}
