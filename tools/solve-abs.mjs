// Makes table.js for the cable crunch, crunch, hanging leg raise and cable glute kickback. Usage: node tools/solve-abs.mjs [exercise id]
// The numbers under `m` are measured from the coach clips (MediaPipe landmarks; sources and error bars in the project's
// NOTES), as five values from the start of the lift (p = 0) to its end (p = 1), in degrees. Everything else is judgement.
//   lean = hip-to-shoulder line, + forward; curl = turn of the upper chest from the pelvis (read by eye from the outline of
//   the back, MediaPipe has no points on the spine); thigh = forward of straight down; knee = bend; head = pitch, + = looking down
import fs from 'fs';
import { makeRig, solver, part, low, table, V, Q, M4, R, D } from './press-solver.mjs';
import { handGrip } from '../src/core/hand-grip.js';
import { spineCurl } from '../src/core/spine-curl.js';
import { blades } from '../src/core/shoulder-blades.js';
import { bodyMass, centreOfMass } from './contact.mjs';
import { restHand } from '../src/exercises/ab-common.js';
const K = 41, CURL = 0.55, GAP = 0.0004, X = new V(1, 0, 0), sg = { L: 1, R: -1 }, SIDES = ['L', 'R'];
function through(ys) { // smooth curve through evenly spaced values that never overshoots one (monotone cubic)
  if (typeof ys === 'number') return () => ys; const n = ys.length, h = 1 / (n - 1), d = ys.slice(1).map((y, i) => (y - ys[i]) / h), m = ys.map((_, i) => i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i]));
  return p => { const i = Math.min(n - 2, Math.floor(p / h)), t = p / h - i, a = t * t, b = a * t; return (2 * b - 3 * a + 1) * ys[i] + (b - 2 * a + t) * h * m[i] + (3 * a - 2 * b) * ys[i + 1] + (b - a) * h * m[i + 1]; };
}
const blur = (a, w) => a.map((_, i) => { let s = 0, n = 0; for (let j = -w; j <= w; j++) { const k = i + j, e = a.length - 1, v = k < 0 ? 2 * a[0] - a[-k] : k > e ? 2 * a[e] - a[2 * e - k] : a[k], g = w + 1 - Math.abs(j); s += g * v; n += g; } return s / n; });
const SET = {
  'cable-crunch': { name: 'CABLECRUNCH', grip: 'bar28', m: { lean: [11, 24, 38, 52, 64], curl: [-3, 10, 22, 34, 45], thigh: [-2, 6, 12, 16, 18], head: [8, 22, 38, 54, 66] },
    knee: 0.14, foot: 0.13, plantar: 48, hand: [0.082, 1.505, 0.235], axis: [-.12, -.3, .95], elbow: [0.285, 1.225, 0.125], pulley: [0, 2.25, -0.5], tension: 0.3 },
  crunch: { name: 'CRUNCH', m: { curl: [-5, 4, 13, 22, 30], head: [-4, 10, 24, 38, 50] },
    foot: [0.13, 0.54], out: 6, knee: 0.15, // arms crossed: each palm on the other side of the chest, the right arm over the left
    rest: { L: { at: [.03, 1.385, .172], fingers: [-.88,.44,-.17], palm: [.17, -.15, -1] }, R: { at: [-.03, 1.37, .232], fingers: [.85,.45,-.33], palm: [-.35, -.15, -.95] } }, elbow: [0.29, 1.25, 0.15] },
  'hanging-leg-raise': { name: 'LEGRAISE', grip: 'db32', m: { lean: [-5, -7, -10, -17, -24], curl: [-4, 2, 13, 28, 42], thigh: [6, 42, 82, 120, 152], knee: [18, 32, 32, 36, 44], head: [2, 4, 6, 8, 8] },
    together: 3.5, plantar: 32, bar: 2.35, x: 0.3, reach: 0.65 },
  'cable-glute-kickback': { name: 'KICKBACK', grip: 'db32', m: { lean: [7, 9, 11, 13, 15], thigh: [6, 0, -8, -16, -22], knee: [29, 31, 34, 37, 40], head: [22, 22, 22, 22, 22], toes: [-14, -11, -6, -4, -4] },
    stance: [0.07, 0], out: 6, bend: 20, post: [0.14, 1.41, 0.73], rest: { R: { at: [-.09, 1.105, .176], fingers: [.93, -.3, .1], palm: [0, 0, -1] } }, elbow: [.285, 1.185, .02], pulley: [-0.06, 0.27, 0.66], tension: 0.08 },
};
function solve(id) {
  const C = SET[id], rig = makeRig(); blades(rig); spineCurl(rig); const S = solver(rig, C.grip), H = S.H, f = Object.fromEntries(Object.entries(C.m).map(([k, v]) => [k, through(v)])), w = bodyMass(rig);
  const G = C.grip ? handGrip(C.grip) : {}; for (const s in C.rest) G[s] = restHand(rig, s);
  const mid = n => new V(0, H(n + 'L').y, H(n + 'L').z), hipJ = mid('thigh'), shJ = mid('upperarm'), line0 = Math.atan2(shJ.z - hipJ.z, shJ.y - hipJ.y) * D, l1 = H('thighL').distanceTo(H('shinL')), ids = Object.fromEntries(['foot|toes', 'shin|thigh', 'hips|spine|chest|upperarm', 'head|neck'].map(k => [k, part(rig, new RegExp(`^(${k})`))]));
  const place = (pose, root) => { rig.blades = 0; rig.apply(pose, CURL, G); rig.root.position.copy(root); rig.root.updateMatrixWorld(true); }, at0 = new V(), at = (p, bone) => p.clone().applyMatrix4(S.skin(bone));
  const line = () => { const a = at(shJ, 'chest'), b = at(hipJ, 'hips'); return Math.atan2(a.z - b.z, a.y - b.y) * D; }, joint = n => rig.bones[rig.bi[n]].getWorldPosition(new V());
  const trunk = (pelvis, curl, head) => { const n = (head - pelvis - curl) / 2 * R; return { hips: { x: pelvis * R }, curl: { x: curl * R }, neck: { x: n }, head: { x: n } }; };
  const leaning = (lean, curl, head) => { let a = lean - curl / 2 - line0; for (let i = 0; i < 6; i++) { place(trunk(a, curl, head), at0); a += lean - line(); } return trunk(a, curl, head); };
  const seat = (pose, hip) => { place(pose, at0); return hip.clone().sub(at(hipJ, 'hips')); };
  const footQ = (s, out, pitch) => new Q().setFromAxisAngle(new V(0, 1, 0), sg[s] * out * R).multiply(new Q().setFromAxisAngle(X, pitch * R));
  let ankL = H('footL').y; const left = part(rig, /^(foot|toes)L/); const frames = [], T = { fixed: false, floor: false }; let last = null, prev = {};
  // arms that ride on the chest: solved once in the chest's own frame, then carried along
  const ride = C.elbow && SIDES.map(s => { if (C.rest && !C.rest[s]) return null; place(trunk(0, 0, 0), at0); const m = (a, k = sg[s]) => new V(a[0] * k, a[1], a[2]), chest = S.chestOf();
    let t; if (C.hand) t = { c: m(C.hand), ax: m(C.axis).normalize(), E: m(C.elbow) }; else { const h = C.rest[s], u = new V(...h.fingers).normalize(), p = new V(...h.palm), b = (n, d) => { const y = d.clone().normalize(), x = n.clone().addScaledVector(y, -n.dot(y)).normalize(); return new M4().makeBasis(x, y, new V().crossVectors(x, y)); }; t = { W: new V(...h.at), E: m(C.elbow), q: new Q().setFromRotationMatrix(b(p, u).multiply(b(rig.palmNormal(s), rig.restDir('f31' + s)).transpose())) }; }
    const o = { elbowW: 0.03, wrist: [-35, 30], wristW: 25, sideW: 14, side: 28, twist: 9.5, way: true, calm: 1e6 }; let r = { c: 1e9 };
    for (const a of [-1.2, -0.6, 0]) for (const z of [0.1, 0.6]) for (const tw of [-1.5, -0.7, 0, 0.7, 1.5]) for (const fa of [-0.8, 0.3, 1]) { const g = S.solveArm(s, chest, t, [a, z, tw, 2, fa, 0, 0], o); if (g.c < r.c) r = g; } const pose = {}; S.setArm(s, pose, S.arm(s, r.p, chest), chest); const g = S.arm(s, r.p, chest); console.log(id, s, 'arm cost', r.c.toFixed(1), 'elbow off mm', (g.E.distanceTo(t.E) * 1000).toFixed(0)); return pose; });
  const arms = pose => ride?.forEach(p => p && Object.assign(pose, structuredClone(p)));
  const solved = (s, pose, t, opt) => { const chest = S.chestOf(), r = S.solveArm(s, chest, t, prev[s], { wrist: [-35, 30], wristW: 25, sideW: 14, side: 28, way: true, calm: 25, ...opt }); prev[s] = r.p; S.setArm(s, pose, S.arm(s, r.p, chest), chest, last); return r.c; };
  const hold = (fr, bone) => { for (const s of SIDES) { if (!S.mark[s] || C.rest?.[s]) continue; const m = rig.bones[rig.bi['hand' + s]], q = m.getWorldQuaternion(new Q()); fr['h' + s] = S.mark[s].c.clone().applyQuaternion(q).add(joint('hand' + s)).toArray(); fr['a' + s] = S.mark[s].ax.clone().applyQuaternion(q).toArray(); } };
  let kneeY = 0.06, ankY = 0.09, reach = C.reach, root = new V(); const flat = H('footL').y - low((place({}, at0), rig.skinned()), ids['foot|toes']) + GAP, notes = [];
  for (let k = 0; k < K; k++) { const p = k / (K - 1); let pose, extra = {};
    if (id === 'cable-crunch') { // shins stay on the floor, the hips swing back over the knees
      pose = leaning(f.lean(p), f.curl(p), f.head(p)); const b = f.thigh(p) * R; T.floor = true;
      for (let i = 0; i < (k ? 6 : 25); i++) { const up = Math.sqrt(l1 ** 2 - (C.knee - H('thighL').x) ** 2), hip = new V(0, kneeY + up * Math.cos(b), -up * Math.sin(b)); root = seat(pose, hip); place(pose, root); const l2 = H('footL').distanceTo(H('shinL')) * 0.9995;
        for (const s of SIDES) { const kn = new V(sg[s] * C.knee, kneeY, 0), dx = sg[s] * (C.foot - C.knee), dy = ankY - kneeY, an = new V(kn.x + dx, ankY, kn.z - Math.sqrt(l2 ** 2 - dx * dx - dy * dy)); S.leg(s, pose, an, kn.clone().add(new V(0, 0, 0.5)), footQ(s, 0, 90 + Math.asin(dy / l2) * D + C.plantar), last); }
        place(pose, root); const P = rig.skinned(), y = low(P, ids['shin|thigh']), t = low(P, ids['foot|toes']); kneeY += GAP - y; ankY += GAP - t; }
      arms(pose); }
    else if (id === 'crunch') { // the lower back takes the floor as the shoulders leave it: the pelvis tips back until the body rests stably on it
      const make = tilt => { pose = trunk(-90 - tilt, f.curl(p), -90 + f.head(p)); arms(pose); place(pose, at0); const P = rig.skinned(), hp = at(hipJ, 'hips'), y = low(P, ids['hips|spine|chest|upperarm']); root = new V(0, GAP - y, -hp.z); place(pose, root); return rig.skinned(); };
      const rear = P => { let z = 9; for (const i of ids['hips|spine|chest|upperarm']) if (P[i * 3 + 1] < 0.003) z = Math.min(z, P[i * 3 + 2]); return z; };
      let tilt = -12, P; for (; tilt < 30; tilt += 0.25) { P = make(tilt); if (rear(P) < centreOfMass(P, w).z - 0.035) break; } extra.tilt = tilt; }
    else if (id === 'hanging-leg-raise') { T.fixed = true; pose = leaning(f.lean(p), f.curl(p), f.head(p)); const pel = pose.hips.x / R;
      for (const s of SIDES) { pose['thigh' + s] = { x: (-f.thigh(p) - pel) * R, z: -sg[s] * C.together * R }; pose['shin' + s] = { x: f.knee(p) * R }; pose['foot' + s] = { x: C.plantar * R }; }
      for (let i = 0; i < 5; i++) { place(pose, root); const chest = S.chestOf(), sh = rig.shoulderAt('L', new V(0.25, 1, 0.1).normalize().applyQuaternion(chest.q.clone().invert())).applyMatrix4(chest.m); // hang at arm's length, the middle of the body straight under the bar
        const dx = C.x - sh.x, dz = i ? -centreOfMass(rig.skinned(), w).z : -sh.z; root.z += dz; root.y += C.bar - sh.y - Math.sqrt(C.reach ** 2 - dx * dx - (sh.z + dz) ** 2); place(pose, root); const c2 = S.chestOf(), q = rig.shoulderAt('L', new V(0.25, 1, 0.1).normalize().applyQuaternion(c2.q.clone().invert())).applyMatrix4(c2.m);
        for (const s of SIDES) { const c = new V(sg[s] * C.x, C.bar, 0), E = new V(sg[s] * q.x, q.y, q.z).lerp(c, 0.47).add(new V(sg[s] * 0.035, 0, 0.02)); extra.cost = solved(s, pose, { c, ax: new V(sg[s], 0, 0), E }, { elbowW: 0.04 }); } } }
    else { T.floor = true; pose = leaning(f.lean(p), 0, f.head(p)); const la = H('shinL').distanceTo(H('footL')), len = Math.sqrt(l1 * l1 + la * la + 2 * l1 * la * Math.cos(C.bend * R)), h = flat + Math.sqrt(len ** 2 - (H('thighL').x - C.stance[0]) ** 2), dz = C.sway ? through(C.sway)(p) : 0;
      root = seat(pose, new V(0, h, 0.02 + dz)); place(pose, root); const hp = at(H('thighL'), 'hips'); for (let i = 0; i < 3; i++) { S.leg('L', pose, new V(C.stance[0], ankL, C.stance[1]), new V(.12, .5, 3), footQ('L', C.out, 0), last); place(pose, root); ankL += GAP - low(rig.skinned(), left); }
      pose.thighR = { x: -f.thigh(p) * R - pose.hips.x, z: 2 * R }; pose.shinR = { x: f.knee(p) * R }; pose.footR = { x: f.toes(p) * R }; arms(pose); place(pose, root);
      const c = new V(...C.post); extra.cost = solved('L', pose, { c, ax: new V(0, -1, 0), E: at(H('upperarmL'), 'chest').lerp(c, 0.47).add(new V(.06, -.12, 0)) }, { elbowW: 0.05 }); }
    place(pose, root); const fr = { pose, root: root.toArray(), bl: [0] }; hold(fr); frames.push(fr); last = pose; notes.push(extra); }
  if (id === 'crunch') { // smooth the tilt, then settle on the floor again and plant the feet
    const tl = blur(blur(notes.map(n => n.tilt), 8), 5); last = null; frames.forEach((fr, k) => { fr.pose.hips.x = (-90 - tl[k]) * R; const n = (f.head(k / (K - 1)) + tl[k] - fr.pose.curl.x / R) / 2 * R; fr.pose.neck.x = fr.pose.head.x = n; place(fr.pose, at0); const z = at(hipJ, 'hips').z; place(fr.pose, root = new V(0, 0, -z)); const P = rig.skinned(), y = Math.min(low(P, ids['hips|spine|chest|upperarm']), low(P, ids['head|neck'])); root.y = GAP - y; place(fr.pose, root);
      for (let i = 0; i < 4; i++) { for (const s of SIDES) S.leg(s, fr.pose, new V(sg[s] * C.foot[0], ankY, C.foot[1]), new V(sg[s] * C.knee, 3, .3), footQ(s, C.out, 0), last); place(fr.pose, root); ankY += GAP - low(rig.skinned(), ids['foot|toes']); }
      last = fr.pose; fr.root = root.toArray(); hold(fr); notes[k].tilt = tl[k]; }); T.floor = true; }
  if (C.pulley) { T.pulley = C.pulley; T.tension = C.tension; }
  if (id === 'cable-glute-kickback') { // the ankle strap: a ring round the shin just above the ankle, in the shin's own (modelled) frame
    const c = H('footR').clone().lerp(H('shinR'), 0.17), ax = H('shinR').clone().sub(H('footR')).normalize(), B = rig.d.pos, u = new V(0, 0, 1).addScaledVector(ax, -ax.z).normalize(), v = new V().crossVectors(ax, u), n = 36, r = new Array(n).fill(0);
    for (const i of part(rig, /^(shin|foot)R/)) { const q = new V().fromArray(B, i * 3).sub(c), h = q.dot(ax); if (Math.abs(h) > 0.03) continue; const a = q.dot(u), b = q.dot(v), t = Math.atan2(b, a); for (let j = 0; j < n; j++) { const g = j / n * 2 * Math.PI - t, o = Math.cos(g) * Math.hypot(a, b); if (Math.cos(g) > 0.9) r[j] = Math.max(r[j], o); } }
    T.strap = { ax: ax.toArray(), ring: r.map((x, j) => { const a = j / n * 2 * Math.PI, o = x + 0.0105; return c.clone().addScaledVector(u, Math.cos(a) * o).addScaledVector(v, Math.sin(a) * o).toArray(); }) }; }
  for (const k of [0, 10, 20, 30, 40]) { const fr = frames[k]; place(fr.pose, new V(...fr.root)); const P = rig.skinned(), a = S.armAngles('L'), b = S.armAngles('R'), l = S.legAngles('L'), r = S.legAngles('R'), c = centreOfMass(P, w), th = s => { const d = joint('shin' + s).sub(joint('thigh' + s)); return (Math.atan2(d.z, -d.y) * D).toFixed(0); };
    console.log(`  p ${(k / 40).toFixed(2)} lean ${line().toFixed(0)} pelvis ${(fr.pose.hips.x * D).toFixed(0)} thigh ${th('L')}/${th('R')} knee ${l.knee.toFixed(0)}/${r.knee.toFixed(0)} ankle ${l.ankle.toFixed(0)}/${r.ankle.toFixed(0)} elbow ${a.elbow.toFixed(0)}/${b.elbow.toFixed(0)} forearm ${a.forearm.toFixed(0)}/${b.forearm.toFixed(0)} wrist ${a.wristFlex.toFixed(0)},${a.wristSide.toFixed(0)}/${b.wristFlex.toFixed(0)},${b.wristSide.toFixed(0)} | com z ${c.z.toFixed(3)} hip ${at(hipJ, 'hips').toArray().slice(1).map(x => x.toFixed(2))} shoulder ${joint('upperarmL').toArray().map(x => x.toFixed(2))} head low ${low(P, ids['head|neck']).toFixed(3)} feet ${low(P, part(rig, /^(foot|toes)L/)).toFixed(3)}/${low(P, part(rig, /^(foot|toes)R/)).toFixed(3)} ${JSON.stringify(notes[k])}`); }
  fs.writeFileSync(`src/exercises/${id}/table.js`, table('T', 'tools/solve-abs.mjs', { ...T, frames }).replace('from the top (frames[0]) to the bottom (last frame)', 'from the start of the lift (frames[0]) to its end (last frame)'));
}
for (const id of Object.keys(SET)) if (!process.argv[2] || process.argv[2] === id) solve(id);
