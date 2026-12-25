// Makes inverted-row/table.js. Usage: node tools/solve-inverted-row.mjs
// Measured from E3 Rehab (youtube.com/watch?v=D14prheU1y0), one camera and a mirrored body fitted to the pose landmarks, about
// +-5 to 10 degrees: body slope, upper arm, elbow, grip width. The body is one straight piece that turns about the heels, so the
// bar's height and the lowest position follow from the top position, the arm's length and the elbow bend at the bottom.
import fs from 'fs';
import { makeRig, solver, part, bisect, table, V, R, D } from './press-solver.mjs';
import { handGrip } from '../src/core/hand-grip.js';
import { blades } from '../src/core/shoulder-blades.js';
import { through } from './pose-solver.mjs';
const K = 41, CURL = 0.55, X = new V(1, 0, 0), mix = (a, b, t) => a + (b - a) * t;
const TOP = 40, ELBOW0 = 19, GRIP = 0.45;                       // body above level at the top; elbow bend hanging; hand to the middle, metres
const ELEV = through([[0, 83], [0.5, 77], [1, 65]]), PLANE = through([[0, 53], [0.5, 27], [1, 0]]); // upper arm from hanging along the trunk, and round it (90 ahead, 0 to the side)
const BAR = { up: -0.03, gap: 0.015 };                         // at the top the bar meets the chest this far below the shoulder joints (judgement: E3 comes this close on the first rep and stops a few cm short on later ones)
const LEGS = { knee: 6, hip: -2, foot: 14, x: 0.02 }, BLADE = [-6, 3], NOD = [6, 2]; // knee and hip from the clip, the rest judgement
const rig = makeRig(); blades(rig); const S = solver(rig, 'bar28'), grip = handGrip('bar28'), feet = part(rig, /^(foot|toes)/), root = new V();
const bodyAt = (th, p) => { const n = mix(...NOD, p) * R, pose = { hips: { x: -(90 - th) * R }, neck: { x: n }, head: { x: n } }; for (const [s, m] of [['L', 1], ['R', -1]]) { pose['thigh' + s] = { x: (LEGS.hip * -1 - LEGS.knee / 2) * R, z: m * LEGS.x }; pose['shin' + s] = { x: LEGS.knee * R }; pose['foot' + s] = { x: LEGS.foot * R }; } return pose; };
let heel = null; // the skin point the body turns on: lowest halfway through
const place = (pose, p) => { rig.blades = mix(...BLADE, p); rig.apply(pose, CURL, grip); rig.root.position.set(0, 0, 0); rig.root.updateMatrixWorld(true); const P = rig.skinned(); let lo = feet[0]; for (const i of feet) if (P[i * 3 + 1] < P[lo * 3 + 1]) lo = i; heel ??= lo; root.set(0, 0.0003 - P[lo * 3 + 1], 0.9 - P[heel * 3 + 2]); rig.root.position.copy(root); rig.root.updateMatrixWorld(true); };
const trunk = () => { const j = n => S.H(n + 'L').clone().add(S.H(n + 'R')).multiplyScalar(.5).applyMatrix4(S.skin(n === 'thigh' ? 'hips' : 'chest')), u = j('upperarm').sub(j('thigh')).normalize(); return { up: u, fw: new V(0, -u.z, u.y).multiplyScalar(-1) }; };
place(bodyAt(30, 0.5), 0.5); const dirOf = p => { const { up, fw } = trunk(), f = fw.y > 0 ? fw : fw.clone().negate(), e = ELEV(p) * R, g = PLANE(p) * R; return { up, f, u: new V().addScaledVector(up, -Math.cos(e)).addScaledVector(f, Math.sin(e) * Math.sin(g)).addScaledVector(X, Math.sin(e) * Math.cos(g)) }; };
const shoulder = (u, chest) => rig.shoulderAt('L', u.clone().applyQuaternion(chest.q.clone().invert())).applyMatrix4(chest.m);
// 1. the bar: on the chest at the top
place(bodyAt(TOP, 1), 1); let d = dirOf(1), chest = S.chestOf(); const s1 = shoulder(d.u, chest).setX(0), P1 = rig.skinned(), ids = part(rig, /^(chest|spine|neck)/); let out = 0.3; const bar = new V();
for (; out > 0; out -= 0.0005) { bar.copy(s1).addScaledVector(d.up, BAR.up).addScaledVector(d.f, out); if (ids.some(i => Math.abs(P1[i * 3]) < 0.4 && Math.hypot(P1[i * 3 + 1] - bar.y, P1[i * 3 + 2] - bar.z) < 0.014 + BAR.gap)) break; }
// 2. the lowest position: arms almost straight
const la = S.H('forearmL').distanceTo(S.H('upperarmL')), lf = S.H('handL').distanceTo(S.H('forearmL')) + S.mark.L.c.length() * 0.95, b0 = ELBOW0 * R, reach = Math.sqrt(la * la + lf * lf + 2 * la * lf * Math.cos(b0));
const low = bisect(th => { place(bodyAt(th, 0), 0); const q = dirOf(0); return shoulder(q.u, S.chestOf()).distanceTo(bar.clone().setX(GRIP)) - reach; }, 5, TOP - 2, 20);
console.log('body slope', low.toFixed(1), 'to', TOP, '| bar height', bar.y.toFixed(3), 'in front of the shoulder joints at the top', out.toFixed(3));
// 3. arms: fixed hands, elbows toward the measured direction, solved both ways and held close to their own smoothed run
const cx = { L: 1, R: -1 }, mir = (s, v) => new V(cx[s] * v.x, v.y, v.z), pk = k => k / (K - 1), poses = [], roots = [], ch = [], Es = [];
for (let k = 0; k < K; k++) { const p = pk(k), pose = bodyAt(mix(low, TOP, p), p); place(pose, p); poses.push(pose); roots.push(root.clone()); ch.push(S.chestOf()); const q = dirOf(p); Es.push(shoulder(q.u, ch[k]).addScaledVector(q.u, la)); }
const blur = (a, w) => a.map((_, i) => { let s = 0, n = 0; for (let j = -w; j <= w; j++) { const k = i + j, e = a.length - 1, v = k < 0 ? 2 * a[0] - a[-k] : k > e ? 2 * a[e] - a[2 * e - k] : a[k], g = w + 1 - Math.abs(j); s += g * v; n += g; } return s / n; });
const opt = { elbowW: 0.05, wrist: [-35, 30], wristW: 14, sideW: 14, side: 26, way: true, calm: 25 }, one = (s, k, start, o) => { rig.blades = mix(...BLADE, pk(k)); return S.solveArm(s, ch[k], { c: mir(s, bar.clone().setX(GRIP)), ax: new V(cx[s], 0, 0), E: mir(s, Es[k]) }, start, o); };
const run = back => { const o = { L: [], R: [] }; let sum = 0; for (let i = 0; i < K; i++) { const k = back ? K - 1 - i : i; for (const s of ['L', 'R']) { o[s][k] = one(s, k, i ? o[s][back ? k + 1 : k - 1].p : null, opt); sum += o[s][k].c; } } return { o, sum }; }, A = run(false), B = run(true), best = (A.sum <= B.sum ? A : B).o;
for (let n = 0; n < 5; n++) for (const s of ['L', 'R']) { for (let k = 1; k < K; k++) best[s][k].p = best[s][k].p.map((a, i) => { const b = best[s][k - 1].p[i]; return b + Math.atan2(Math.sin(a - b), Math.cos(a - b)); }); const c = best[s][0].p.map((_, i) => blur(best[s].map(o => o.p[i]), 5)); for (let k = 0; k < K; k++) best[s][k] = one(s, k, c.map(a => a[k]), { ...opt, calm: 2 }); }
const T = { fixed: true, floor: true, frames: poses.map((pose, k) => { const fr = { pose, root: roots[k].toArray(), bl: [mix(...BLADE, pk(k))] }; rig.blades = fr.bl[0]; for (const s of ['L', 'R']) { S.setArm(s, pose, S.arm(s, best[s][k].p, ch[k]), ch[k], k ? poses[k - 1] : null); fr['h' + s] = mir(s, bar.clone().setX(GRIP)).toArray(); fr['a' + s] = [cx[s], 0, 0]; } return fr; }) };
for (const k of [0, 10, 20, 30, 40]) { const p = pk(k); place(poses[k], p); const j = n => rig.bones[rig.bi[n]].getWorldPosition(new V()), q = dirOf(p), u = j('forearmL').sub(j('upperarmL')).normalize(), a = S.armAngles('L'); console.log(p.toFixed(2), 'elev', (Math.acos(-u.dot(q.up)) * D).toFixed(0), '/', ELEV(p).toFixed(0), 'plane', (Math.atan2(u.dot(q.f), u.x) * D).toFixed(0), '/', PLANE(p).toFixed(0), 'elbow', a.elbow.toFixed(0), 'turn', a.forearm.toFixed(0), 'wrist', a.wristFlex.toFixed(0), a.wristSide.toFixed(0), 'cost', best.L[k].c.toFixed(1)); }
fs.writeFileSync('src/exercises/inverted-row/table.js', table('T', 'tools/solve-inverted-row.mjs', T).replace('from the top (frames[0]) to the bottom (last frame)', 'from arms straight (frames[0]) to the chest at the bar (last frame)'));
