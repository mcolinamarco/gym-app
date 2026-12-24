// Makes the table.js of the incline dumbbell curl and the concentration curl from the angles measured in the coach videos.
// Usage: node tools/fit-bench-curls.mjs [exercise id]     p: 0 = arms straight, 1 = top. In both, only the elbow moves.
import { writeFileSync } from 'fs';
import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { solveRep, through, tableText, say } from './pose-solver.mjs';
import { handGrip } from '../src/core/hand-grip.js';
import { thighHand } from '../src/exercises/concentration-curl/hand.js';
import { BENCH } from '../src/core/props.js';
const V = THREE.Vector3, R = Math.PI / 180, only = process.argv[2];
// upper arm so many degrees ahead of straight down seen from the side, and out seen from the front, as solveRep wants it (up, fwd)
const raised = (ahead, out) => { const z = Math.tan(ahead * R), x = Math.tan(out * R); return [Math.atan(Math.hypot(x, z)) / R, Math.atan2(z, x) / R]; };
const armDir = (up, fwd) => new V(Math.sin(up * R) * Math.cos(fwd * R), -Math.cos(up * R), Math.sin(up * R) * Math.sin(fwd * R));
const bendAbout = (h, up, fwd) => new V(...h).cross(armDir(up, fwd)).normalize().toArray();
const pose = (r, k, grip) => { const f = r.frames[k]; r.rig.apply(f.pose, 0.55, grip); r.rig.root.position.set(...f.root); r.rig.root.updateMatrixWorld(true); return r.rig.skinned(); };
const skin = (r, grip, re, fn) => { const P = pose(r, 0, grip); for (let i = 0; i < r.rig.d.nv; i++) if (re.test(r.rig.names[r.rig.dom[i]])) fn(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); };
const save = (id, name, extra, r, grip) => { say(id, r); writeFileSync(new URL(`../src/exercises/${id}/table.js`, import.meta.url), tableText(name, extra, r.frames, 'Made by tools/fit-bench-curls.mjs from the measured angles; do not edit by hand.')); };

if (!only || only === 'incline-dumbbell-curl') {
  // measured (All Strength Training, side view, by hand): pad 47 deg from the floor, upper arm 2 to 6 deg behind vertical, elbow 8 to about 120
  const RECLINE = 43, bend = through([[0, 8], [1, 118]]), ahead = through([[0, -3], [1, -2]]), out = through([[0, 13], [1, 13]]), FLARE = 0.3, GRIP = handGrip('db32');
  const foot = { at: [0.2, 0.076, 0.43], out: 14 };
  const r = solveRep({ grip: GRIP, frame: p => { const [u, f] = raised(ahead(p), out(p)), arm = { world: true, up: u, fwd: f, to: bendAbout([-1, 0, FLARE], u, f), bend: bend(p), turn: -80 };
    return { trunk: { hips: { x: -RECLINE * R }, neck: { x: -10 * R }, head: { x: -2 * R } }, pelvis: [0, 0.545, 0], feet: { L: foot, R: { ...foot, at: [-foot.at[0], foot.at[1], foot.at[2]] } }, arms: { L: arm, R: arm } }; } });
  const a = RECLINE * R; let back = 9, seat = 9;
  skin(r, GRIP, /^(hips|spine|chest|neck|head)/, (x, y, z) => { if (Math.abs(x) < 0.145) back = Math.min(back, y * Math.sin(a) + z * Math.cos(a)); });
  skin(r, GRIP, /^(hips|thigh)/, (x, y, z) => { if (Math.abs(x) < 0.145 && z < 0.3) seat = Math.min(seat, y); });
  save('incline-dumbbell-curl', 'INCLINE_CURL', { recline: RECLINE, back, seatTop: seat }, r, GRIP);
}

if (!only || only === 'concentration-curl') {
  // measured (OPEX, three-quarter side view; Scott Herman, front): trunk about 40 to 45 deg forward with a rounded back, upper arm
  // hanging about straight down from the working shoulder, elbow 10 to about 125, knees about 90, feet wide
  const bend = through([[0, 10], [1, 125]]), HAND0 = { bend: { 2: [0, 0, 0], 3: [0, 0, 0], 4: [0, 0, 0], 5: [0, 0, 0] }, thumb: 6, lift: [10, 5, 0] };
  const T = { hips: 24, spine: 14, chest: 12, side: -5, turn: 20, ahead: 0, out: 0 };
  const trunk = { hips: { x: T.hips * R }, spine: { x: T.spine * R, z: -T.side / 2 * R, tw: T.turn / 2 * R }, chest: { x: T.chest * R, z: -T.side / 2 * R, tw: T.turn / 2 * R }, neck: { x: -4 * R, z: T.side / 2 * R }, head: { x: -2 * R, z: T.side / 2 * R } };
  const free = { up: 35, fwd: 30, to: [-1, 0, 0.4], bend: 60, turn: 0, world: true }, seat = { y: 0.53 };
  const legs = w => ({ L: { at: [0.36, 0.076, 0.42], out: 28 }, R: { at: [-w, 0.076, 0.38], out: 30 } });
  const solve = (K, w, grip, left = free) => solveRep({ K, grip, frame: p => { const [u, f] = raised(T.ahead, T.out), arm = { world: true, up: u, fwd: f, to: bendAbout([-1, 0, 0.15], u, f), bend: bend(p), turn: -80 }; return { trunk, pelvis: [0, seat.y, 0], feet: legs(w), arms: { L: left, R: arm } }; } });
  const mesh = (rig, P, re) => { const ix = rig.d.idx, t = []; for (let i = 0; i < ix.length; i += 3) if ([0, 1, 2].every(k => re.test(rig.names[rig.dom[ix[i + k]]]))) t.push(ix[i], ix[i + 1], ix[i + 2]); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setIndex(t); const b = new MeshBVH(g), a = g.attributes.position, i2 = g.index.array, A = new V(), B = new V(), C = new V(), n = new V(), tri = new THREE.Triangle();
    return v => { const h = b.closestPointToPoint(v, {}, 0, 0.3); if (!h) return 9; const f = h.faceIndex * 3; tri.set(A.fromBufferAttribute(a, i2[f]), B.fromBufferAttribute(a, i2[f + 1]), C.fromBufferAttribute(a, i2[f + 2])); tri.getNormal(n); const d = v.clone().sub(h.point); return Math.sign(d.dot(n)) * d.length(); }; };
  const least = (rig, P, re, d) => { let m = 9, at = null; for (let i = 0; i < rig.d.nv; i++) if (re.test(rig.names[rig.dom[i]])) { const v = new V().fromArray(P, i * 3), g = d(v); if (g < m) { m = g; at = v; } } return [m, at]; };
  const G0 = { ...handGrip('db32', 'R') };
  // sit on the bench
  const sit = w => { for (let k = 0; k < 3; k++) { const r = solve(2, w, G0); let low = 9; skin(r, G0, /^(hips|thigh)/, (x, y, z) => { if (Math.abs(z) < BENCH.w / 2 + 0.01) low = Math.min(low, y); }); seat.y += BENCH.top + 0.0003 - low; } }; sit(0.6);
  // open the right thigh until it just touches the arm, over the whole rep
  const gap = w => { const r = solve(9, w, G0); let m = [9]; for (let k = 0; k < 9; k++) { const P = pose(r, k, G0), g = least(r.rig, P, /^(upperarm|forearm)R/, mesh(r.rig, P, /^(thigh|shin)R/)); if (g[0] < m[0]) m = [...g, k]; } return m; };
  let W, touch; for (let i = 0; i < 2; i++) { let lo = 0.45, hi = 0.75; for (let k = 0; k < 11; k++) { const m = (lo + hi) / 2; gap(m)[0] < 0.0008 ? lo = m : hi = m; } W = hi; sit(W); touch = gap(W); }
  const r0 = solve(2, W, G0), P0 = pose(r0, 0, G0), J = n => r0.rig.bones[r0.rig.bi[n]].getWorldPosition(new V());
  console.log('right foot out', W.toFixed(3), 'gap mm', (touch[0] * 1000).toFixed(1), 'at', touch[1].toArray().map(x => x.toFixed(3)).join(' '), 'pose', touch[2]); for (const n of ['upperarmR', 'forearmR', 'handR', 'thighR', 'shinR', 'upperarmL', 'thighL', 'shinL', 'neck']) console.log(' ', n, J(n).toArray().map(x => x.toFixed(3)).join(' '));
  // the free hand on top of the left thigh
  const hip = J('thighL'), kn = J('shinL'), ax = kn.clone().sub(hip).normalize(), up = new V(0, 1, 0).addScaledVector(ax, -ax.y).normalize().applyAxisAngle(ax, 25 * R), side = new V().crossVectors(up, ax).normalize(); // side: body's left
  const fingers = ax.clone().multiplyScalar(0.2).addScaledVector(side, -0.8).normalize(), onThigh = mesh(r0.rig, P0, /^(thigh|shin|hips)/), spot = hip.clone().lerp(kn, 0.8).addScaledVector(fingers, -0.055);
  const ELB = [1, 0.3, -0.3];
  let h = 0.2, l = 0.05; const put = (h, H) => { const g = { ...G0, L: thighHand(r0.rig, 'L', H) }, r = solve(2, W, g, { world: true, hand: { at: spot.clone().addScaledVector(up, h).toArray(), palm: up.clone().negate().toArray(), fingers: fingers.toArray() }, elbow: ELB }); return [r, pose(r, 0, g), g]; };
  for (let k = 0; k < 11; k++) { const m = (h + l) / 2, [r, P] = put(m, HAND0); least(r.rig, P, /^(hand|f\d1)L/, onThigh)[0] < 0.0006 ? l = m : h = m; }
  const HAND = structuredClone(HAND0); for (let j = 0; j < 3; j++) for (const f of [2, 3, 4, 5]) { const max = [22, 32, 18][j]; let a = 0, b = max; for (let k = 0; k < 6; k++) { const m = (a + b) / 2; HAND.bend[f][j] = m; const [r, P] = put(h, HAND); least(r.rig, P, new RegExp(`^f${f}[${j + 1}-3]L`), onThigh)[0] < 0.0006 ? b = m : a = m; } HAND.bend[f][j] = +a.toFixed(1); }
  for (let a = 0; a <= 60; a += 4) { HAND.lift = [a, a / 6, 0]; const [r, P] = put(h, HAND); if (least(r.rig, P, /^f1[1-3]L/, onThigh)[0] > 0.0006) break; }
  const [, , GRIP] = put(h, HAND); console.log('hand', JSON.stringify(HAND), 'height', h.toFixed(3));
  const r = solve(41, W, GRIP, { world: true, hand: { at: spot.clone().addScaledVector(up, h).toArray(), palm: up.clone().negate().toArray(), fingers: fingers.toArray() }, elbow: ELB });
  save('concentration-curl', 'CONCENTRATION', { benchZ: 0, hand: HAND }, r);
}
