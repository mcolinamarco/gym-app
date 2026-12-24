// Makes table.js for incline-bench-press, close-grip-bench-press, skull-crusher, dumbbell-fly and dip.
// Usage: node tools/solve-chest-triceps.mjs [id]
// Angles read from the coach videos named at each entry (about +-5 to 10 degrees); what is judgement says so.
import fs from 'fs';
import { makeRig, solver, part, low, bisect, table, V, Q, R } from './press-solver.mjs';
import { through } from './pose-solver.mjs';
import { bodyMass, centreOfMass } from './contact.mjs';
import { handGrip } from '../src/core/hand-grip.js';
import '../src/core/press-grip.js';
import { blades } from '../src/core/shoulder-blades.js';
import { BAR } from '../src/core/props-barbell.js';
const K = 41, CURL = 0.55, REST = 0.0018, only = process.argv[2], HOW = 'tools/solve-chest-triceps.mjs';
const run = (id, f) => { if (only && only !== id) return; const t = f(id); fs.writeFileSync(`src/exercises/${id}/table.js`, table('T', HOW, t)); };
const rad = (a, b, t) => a + (b - a) * t;

// lying on a flat or inclined bench, feet flat on the floor (as in solve-dumbbell-presses.mjs)
function lie(C, gripName) {
  const rig = makeRig(); blades(rig); rig.blades = C.blades ?? 0; rig.smooth.from(...C.smooth);
  const S = solver(rig, gripName), grip = handGrip(gripName), root = [0, 0, 0];
  const ids = { but: part(rig, /^hips$/), back: part(rig, /^(chest|spine)$/), head: part(rig, /^head$/), foot: part(rig, /^(foot|toes)L$/) };
  const trunk = (sp, hd, tilt = 0) => ({ hips: { x: (C.hips + tilt) * R }, spine: { x: sp - C.hips * R }, chest: { x: C.chest * R - sp }, neck: { x: hd * .5 }, head: { x: hd * .5 } });
  const place = p => { rig.apply(p, CURL, grip); rig.root.position.set(...root); rig.root.updateMatrixWorld(true); };
  const flat = p => { rig.apply(p, CURL, grip); return rig.skinned(); }, pad = (P, l) => low(P, l.filter(i => Math.abs(P[i * 3]) < 0.15));
  const sp = bisect(x => { const P = flat(trunk(x, 0)); return pad(P, ids.but) - pad(P, ids.back); }, -100 * R, -40 * R), hd = bisect(h => { const P = flat(trunk(sp, h)); return pad(P, ids.head) - pad(P, ids.back); }, -0.9, 0.9);
  const lift = -Math.min(...['but', 'back', 'head'].map(k => pad(flat(trunk(sp, hd)), ids[k]))) + REST, base = trunk(sp, hd, C.tilt), hipsH = S.H('hips');
  const n = new V(0, Math.cos(C.tilt * R), Math.sin(C.tilt * R)); root.splice(0, 3, ...n.multiplyScalar(hipsH.y + lift).add(new V(0, C.top, 0)).sub(hipsH).toArray()); place(base);
  const bench = { seatTop: C.top, tilt: C.tilt };
  if (C.tilt) { const drop = C.top - (low(rig.skinned(), ids.but.filter(i => Math.abs(rig.d.pos[i * 3]) < 0.15)) - REST); root[1] += drop; bench.hinge = [0, C.top + drop, 0]; place(base); }
  const hip = S.H('thighL').clone().applyMatrix4(S.skin('hips')), foot0 = low(flat({}), ids.foot);
  const legs = () => { let u = 0; for (let j = 0; j < 5; j++) { place(base); for (const s of ['L', 'R']) { const m = s === 'L' ? 1 : -1; S.leg(s, base, new V(m * C.footX, S.H('footL').y - foot0 + u, hip.z + C.foot), new V(m * C.footX * 1.4, 0.9, hip.z + 1), new Q().setFromAxisAngle(new V(0, 1, 0), m * C.toes * R)); } place(base); u += 0.0005 - low(rig.skinned(), ids.foot); } };
  legs(); if (C.tilt) for (let k = 0; k < 3; k++) { place(base); const gap = low(rig.skinned(), ids.but.filter(i => Math.abs(rig.d.pos[i * 3]) < 0.13)) - REST * 0.5 - bench.seatTop; root[1] -= gap; bench.hinge[1] -= gap; legs(); }
  bench.seatFront = hip.z + (C.tilt ? 0.2 : 0.06); place(base);
  const chest = S.chestOf(), sh = rig.shoulderAt('L', new V(0.2, 0, 1)).applyMatrix4(chest.m);
  return { rig, S, base, root, bench, chest, sh, hip, place };
}
const say = (id, S, t, more = '') => { const a = S.armAngles('L'); console.log(id, t.toFixed(2), 'elbow', a.elbow.toFixed(0), 'forearm turn', a.forearm.toFixed(0), 'wrist', a.wristFlex.toFixed(0), a.wristSide.toFixed(0), 'arm from trunk', S.fromTrunk('L').toFixed(0), more); };
const legsNow = S => 'knee ' + S.legAngles('L').knee.toFixed(0);

// ---- incline and close-grip press: the bar goes from the chest to over the shoulder joint
const PRESS = {
  // Barbell Logic: 30 deg bench (measured), hands 71 cm apart (measured against the bar), touch at the top of the chest under the collarbone, straight up, feet flat
  'incline-bench-press': { tilt: 30, chest: -101, hips: -81, top: 0.45, foot: 0.40, footX: 0.25, toes: 12, blades: 12, smooth: [15, 40], grip: 0.355, touch: 1.42, ahead: 0.0 },
  // Renaissance Periodization: hands about 38 cm apart; Barbell Logic: touch at the base of the breastbone, feet flat
  'close-grip-bench-press': { tilt: 0, chest: -107, hips: -75, top: 0.43, foot: 0.2, footX: 0.3, toes: 22, blades: 0, smooth: [45, 80], slow: 0.45, grip: 0.22, touch: 1.22, ahead: 0.04, out: 0.03 },
};
for (const [id, C] of Object.entries(PRESS)) run(id, () => {
  const { rig, S, base, root, bench, chest, sh, place } = lie(C, 'bar28press'), P = rig.skinned(), B = rig.d.pos;
  const mid = part(rig, /^(chest|spine)$/).filter(i => Math.abs(B[i * 3]) < 0.16), front = Math.max(...mid.filter(i => Math.abs(B[i * 3 + 1] - C.touch) < 0.02).map(i => B[i * 3 + 2]));
  const spot = new V(0, C.touch, front).applyMatrix4(chest.m).z, up = part(rig, /^(chest|spine|neck|head)$/); let yb = 1.4;
  while (!up.some(i => Math.abs(P[i * 3]) < 0.16 && Math.hypot(P[i * 3 + 1] - yb, P[i * 3 + 2] - spot) < BAR.r + 0.001)) yb -= 0.0002; yb += 0.0002;
  const Fl = S.H('handL').distanceTo(S.H('forearmL')), W = { wrist: [-35, -15], wristW: 20, way: true };
  const reach = y => S.solveArm('L', chest, { c: new V(C.grip, y, sh.z), ax: new V(1, 0, 0) }, null, W).p[3] / R - 12;
  const yt = bisect(reach, sh.y + 0.45, sh.y + 0.75, 16), bottom = new V(0, yb, spot), top = new V(0, yt, sh.z), prev = {}, frames = []; let last = null;
  for (let k = 0; k < K; k++) { const u = k / (K - 1), bar = bottom.clone().lerp(top, u * (1 + (C.slow ?? 0.3)) - (C.slow ?? 0.3) * u ** 3), pose = structuredClone(base); // the bar slows as the elbows straighten (judgement)
    for (const s of ['L', 'R']) { const m = s === 'L' ? 1 : -1, c = new V(m * C.grip, bar.y, bar.z);
      const a = S.solveArm(s, chest, { c, ax: new V(m, 0, 0), E: c.clone().add(new V(m * (C.out ?? 0), -Fl - 0.06, C.ahead)) }, prev[s], { ...W, elbowW: 0.03 + 0.1 * u }); prev[s] = a.p; S.setArm(s, pose, S.arm(s, a.p, chest), chest, last); }
    last = pose; place(pose); frames.unshift({ pose, root, bar: bar.toArray() }); if (k % 20 === 0) say(id, S, 1 - u, 'bar ' + bar.toArray().map(x => x.toFixed(3))); }
  console.log('  shoulder', sh.toArray().map(x => x.toFixed(3)), 'bar travel down', (yt - yb).toFixed(3), 'toward feet', (spot - sh.z).toFixed(3), legsNow(S));
  return { bench, gripX: C.grip, blades: rig.blades, smooth: C.smooth, frames };
});

// ---- skull crusher (Barbell Logic, side view 10.9 to 19 s): upper arm tipped toward the head from upright, and elbow bend
const TIP = [0, -13, -7, 3, 27, 55], BEND = [10, 63, 98, 103, 105, 109];
run('skull-crusher', id => {
  const C = { tilt: 0, chest: -101, hips: -79, top: 0.43, foot: 0.40, footX: 0.3, toes: 12, blades: 0, smooth: [45, 80] }, G = 0.2, OUT = 10; // hands 40 cm apart (RP), elbows 10 deg out (judgement)
  const { rig, S, base, root, bench, chest, sh, place } = lie(C, 'bar28press'), la = S.H('forearmL').distanceTo(S.H('upperarmL')), lf = S.H('handL').distanceTo(S.H('forearmL')) + 0.06;
  bench.seatFront = sh.z - 0.05 + 1.16; // shoulders level with the end of the bench (cue on screen)
  const dir = (a, out) => new V(Math.sin(out * R), Math.cos(out * R) * Math.cos(a * R), -Math.cos(out * R) * Math.sin(a * R)); // a: from upright toward the head
  const PALM = 0.045, at = (tip, bend) => { const u = dir(tip, OUT * (1 - Math.cos(Math.min(1, bend / 110) * Math.PI)) / 2), Sj = rig.shoulderAt('L', u.clone().applyQuaternion(chest.q.clone().invert())).applyMatrix4(chest.m), E = Sj.addScaledVector(u, la), f = dir(tip + bend, 0), dx = G - E.x; return { E, c: E.clone().addScaledVector(f, Math.sqrt(lf * lf - dx * dx)).addScaledVector(dir(tip + bend - 90, 0), PALM).setX(G) /* the bar lies in the palm, 4.5 cm off the forearm's line */ }; };
  // spread the measured poses over the rep by how far the bar travels, so it moves evenly
  const key = TIP.map((t, i) => at(t, BEND[i]).c), d = [0]; for (let i = 1; i < key.length; i++) d.push(d[i - 1] + key[i].distanceTo(key[i - 1])); const ps = d.map(x => x / d.at(-1)), tip = through(ps.map((p, i) => [p, TIP[i]])), bend = through(ps.map((p, i) => [p, BEND[i]]));
  const soft = f => p => { let s = 0, w = 0; for (let j = -12; j <= 12; j++) { const q = p + j * 0.012, k = Math.exp(-((j / 6) ** 2)), v = q < 0 ? 2 * f(0) - f(-q) : q > 1 ? 2 * f(1) - f(2 - q) : f(q); s += k * v; w += k; } return s / w; }, tipS = soft(tip), bendS = soft(bend); // no corners between measured poses
  const prev = {}, frames = []; let last = null;
  for (let k = 0; k < K; k++) { const p = k / (K - 1), g = at(tipS(p), bendS(p)), pose = structuredClone(base);
    for (const s of ['L', 'R']) { const m = s === 'L' ? 1 : -1, mir = v => new V(m * v.x, v.y, v.z), a = S.solveArm(s, chest, { c: mir(g.c), ax: new V(m, 0, 0), E: mir(g.E) }, prev[s], { way: true, elbowW: 0.015, wrist: [-35, 10], wristW: 20 }); prev[s] = a.p; S.setArm(s, pose, S.arm(s, a.p, chest), chest, last); }
    last = pose; place(pose); frames.push({ pose, root, bar: [0, g.c.y, g.c.z] }); if (k % 8 === 0) say(id, S, p, `tip ${tipS(p).toFixed(0)} bend ${bendS(p).toFixed(0)} bar from shoulder y ${(g.c.y - sh.y).toFixed(3)} z ${(g.c.z - sh.z).toFixed(3)}, below bench top ${(0.43 - g.c.y).toFixed(3)}`); }
  console.log('  keys at', ps.map(x => x.toFixed(2)).join(' '), legsNow(S)); return { bench, gripX: G, blades: 0, smooth: C.smooth, frames };
});

// ---- dumbbell fly (Renaissance Periodization; elbow bend also from Girls Gone Strong)
run('dumbbell-fly', id => {
  const C = { tilt: 0, chest: -101, hips: -79, top: 0.43, foot: 0.22, footX: 0.31, toes: 22, blades: 0, smooth: [45, 80] };
  const AWAY = 80, BELOW = 15, ELB = [15, 26], TOPX = 0.1; // upper arm from the trunk seen from above and below level at the bottom; elbow bend top, bottom; hand to midline at the top
  const { rig, S, base, root, bench, chest, place } = lie(C, 'db32press'), la = S.H('forearmL').distanceTo(S.H('upperarmL')), lf = S.H('handL').distanceTo(S.H('forearmL')) + 0.06, frames = [], prev = {}; let last = null;
  const Sj = u => rig.shoulderAt('L', u.clone().applyQuaternion(chest.q.clone().invert())).applyMatrix4(chest.m);
  // the arm sweeps in a plane through the shoulder: angle e from level at the side (0) to upright (90)
  const out = new V(Math.sin(AWAY * R), 0, Math.cos(AWAY * R)), upv = new V(0, 1, 0), ray = e => out.clone().multiplyScalar(Math.cos(e * R)).addScaledVector(upv, Math.sin(e * R));
  const arm = (e, b) => { const u = ray(e), E = Sj(u).addScaledVector(u, la); return { E, c: E.clone().addScaledVector(ray(e + b), lf).addScaledVector(ray(e + b + 90), 0.045) /* handle in the palm */ }; };
  const eT = bisect(e => arm(e, ELB[0]).c.x - TOPX, 60, 110);
  for (let k = 0; k < K; k++) { const p = k / (K - 1), g = arm(rad(eT, -BELOW, p), rad(ELB[0], ELB[1], p)), pose = structuredClone(base);
    for (const s of ['L', 'R']) { const m = s === 'L' ? 1 : -1, mir = v => new V(m * v.x, v.y, v.z), a = S.solveArm(s, chest, { c: mir(g.c), ax: new V(0, 0, 1), E: mir(g.E) }, prev[s], { way: true, elbowW: 0.015, wrist: [-35, 10], wristW: 20 }); prev[s] = a.p; S.setArm(s, pose, S.arm(s, a.p, chest), chest, last); }
    last = pose; place(pose); frames.push({ pose, root }); if (k % 10 === 0) say(id, S, p, `upper arm above level ${rad(eT, -BELOW, p).toFixed(0)} hand ${g.c.toArray().map(x => x.toFixed(3))}`); }
  console.log('  ', legsNow(S)); return { bench, frames };
});

// ---- dip: lean, knees from the videos; the shoulder sits where the elbow bend asks and the body's weight is over the hands
run('dip', id => {
  const hand = [0.27, 1.3, 0], smooth = [45, 80], rig = makeRig(); blades(rig); rig.blades = 0; rig.smooth.from(...smooth);
  const S = solver(rig, 'db32press'), grip = handGrip('db32press'), w = bodyMass(rig), la = S.H('forearmL').distanceTo(S.H('upperarmL')), lf = S.H('handL').distanceTo(S.H('forearmL')) + 0.07, l1 = S.H('shinL').distanceTo(S.H('thighL')), l2 = S.H('footL').distanceTo(S.H('shinL'));
  const LEAN = [13, 30], ELB = [5, 92], KNEE = [70, 90], THIGH = [2, -3], BACK = [-1, 0]; // degrees, top and bottom; lean and elbow E3, knee and thigh RP
  const prev = {}, frames = []; let last = null, root = new V(0, 0, 0), z = 0;
  for (let k = 0; k < K; k++) { const p = k / (K - 1), lean = rad(...LEAN, p) * R, bend = rad(...ELB, p) * R, knee = rad(...KNEE, p), th = rad(...THIGH, p); let pose;
    const place = q => { rig.apply(q, CURL, grip); rig.root.position.copy(root); rig.root.updateMatrixWorld(true); };
    for (let it = 0; it < (k ? 4 : 10); it++) {
      pose = { hips: { x: lean * 0.9 }, spine: { x: lean * 0.1 }, chest: { x: lean * 0.1 }, neck: { x: 0 }, head: { x: 0 } }; place(pose);
      for (const s of ['L', 'R']) { const m = s === 'L' ? 1 : -1, hp = S.H('thigh' + s).clone().applyMatrix4(S.skin('hips')), dn = a => new V(0, -Math.cos(a * R), Math.sin(a * R)), kn = hp.clone().addScaledVector(dn(th), l1), an = kn.clone().addScaledVector(dn(th - knee), l2); // + = forward of straight down
        S.leg(s, pose, an, hp.clone().add(new V(m * 0.03, -l1, 1)), new Q().setFromAxisAngle(new V(1, 0, 0), (knee - th + 25) * R), last); }
      place(pose); const chest = S.chestOf(), nxt = {};
      const D2 = la * la + lf * lf + 2 * la * lf * Math.cos(bend), Sj = rig.shoulderAt('L', new V(0.2, -0.5, -0.8)).applyMatrix4(chest.m), dx = Sj.x - hand[0], dy = Math.sqrt(D2 - dx * dx - z * z);
      root.add(new V(0, hand[1] + dy - Sj.y, hand[2] + z - Sj.z)); place(pose); const ch = S.chestOf();
      for (const s of ['L', 'R']) { const m = s === 'L' ? 1 : -1, c = new V(m * hand[0], hand[1], hand[2]), Q0 = rig.shoulderAt(s, new V(m * 0.2, -0.5, -0.8)).applyMatrix4(ch.m), d = c.clone().sub(Q0), L = Math.min(d.length(), la + lf - 1e-4); d.normalize();
        const q = (la * la - lf * lf + L * L) / (2 * L), h = Math.sqrt(Math.max(0, la * la - q * q)), pole = new V(m * 0.25, 0, -1); pole.addScaledVector(d, -pole.dot(d)).normalize(); const E = Q0.clone().addScaledVector(d, q).addScaledVector(pole, h);
        const a = S.solveArm(s, ch, { c, ax: new V(0, 0, -1), E }, prev[s], { way: true, elbowW: 0.02, wrist: [-40, -20], wristW: 20 }); nxt[s] = a.p; S.setArm(s, pose, S.arm(s, a.p, ch), ch, last); }
      Object.assign(prev, nxt); place(pose); const com = centreOfMass(rig.skinned(), w); z -= (com.z - hand[2]) * 0.9; if (it === (k ? 3 : 9) && k % 10 === 0) { const pt = n => rig.bones[rig.bi[n]].getWorldPosition(new V()), u = pt('forearmL').sub(pt('upperarmL')), f = pt('handL').sub(pt('forearmL')); say(id, S, p, `upper arm below level ${(Math.asin(-u.y / u.length()) / R).toFixed(0)} forearm fore-aft ${(Math.atan2(f.z, -f.y) / R).toFixed(0)} shoulder ahead ${(pt('upperarmL').z).toFixed(3)} weight off ${com.z.toFixed(3)} ${legsNow(S)}`); }
    }
    last = pose; frames.push({ pose, root: root.toArray() }); }
  return { hand, smooth, blades: 0, frames };
});
