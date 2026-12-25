// What the floor core exercises share: reps that alternate sides, open hands, and the drawn equipment.
import * as THREE from 'three';
import { repDepth, repLength, sampleRep } from '../core/motion.js';
import { openHand } from '../core/hand-grip.js';
// the same pose with left and right swapped; the body is symmetric, so what holds for one side holds for the other
export function mirrorPose(pose) {
  const out = {}; for (const [n, c] of Object.entries(pose)) out[/[LR]$/.test(n) ? n.slice(0, -1) + (n.endsWith('L') ? 'R' : 'L') : n] = { x: c.x || 0, z: -(c.z || 0), tw: -(c.tw || 0) }; return out;
}
export const mirrorFrame = f => ({ ...f, pose: mirrorPose(f.pose), root: [-f.root[0], f.root[1], f.root[2]] });
// one rep to the first side, then the same rep mirrored; tempo and frames describe one side
export const bothSides = tempo => { const half = repLength(tempo); return { length: 2 * half, at: (frames, t, extra) => { const u = ((t % (2 * half)) + 2 * half) % (2 * half), d = repDepth(tempo, u % half), f = sampleRep(frames, d.p, extra), second = u >= half; return { ...(second ? mirrorFrame(f) : f), phase: d.phase, second }; } }; };
// a relaxed open hand: fingers together and nearly straight
export const flatHands = rig => Object.fromEntries(['L', 'R'].map(s => [s, openHand(rig, s, { bend: { 2: 6, 3: 7, 4: 8, 5: 9 }, thumb: 4, lift: 0 })]));
// the hands at the temples in the sit-up: fingers together, a little bent
export const templeHands = rig => Object.fromEntries(['L', 'R'].map(s => [s, openHand(rig, s, { bend: { 2: 8, 3: 9, 4: 10, 5: 11 }, thumb: 2, lift: 4 })]));

// Weight plate with a handle at each side, about 5 kg (sizes are judgement, read off PureGym's plate): the middle and the top and
// bottom of the rim are solid, the sides are open round the handles. Local x runs from handle to handle, z through the plate.
export const PLATE = { R: 0.143, half: 0.013, x: 0.118, r: 0.016, open: 0.062, hub: 0.05 };
export const insidePlate = p => { const { R, half, x, open, hub, r } = PLATE, a = Math.abs(p.x), b = Math.abs(p.y); return Math.abs(p.z) < half && Math.hypot(a, b) < R && a < x + r && (a < hub || b > open) ? Math.min(half - Math.abs(p.z), R - Math.hypot(a, b)) : 0; };
export function makePlate(mat) {
  const { R, half, x, r, open, hub } = PLATE, g = new THREE.Group(), s = new THREE.Shape(), a0 = Math.atan2(open, x + r), top = Math.acos((x + r) / R);
  // outline: once round, dipping in to the hub at both sides
  s.moveTo(x + r, open); s.lineTo(x + r, R * Math.sin(top)); s.absarc(0, 0, R, top, Math.PI - top, false); s.lineTo(-x - r, open); s.lineTo(-hub, open); s.lineTo(-hub, -open); s.lineTo(-x - r, -open); s.lineTo(-x - r, -R * Math.sin(top)); s.absarc(0, 0, R, Math.PI + top, 2 * Math.PI - top, false); s.lineTo(x + r, -open); s.lineTo(hub, -open); s.lineTo(hub, open); s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: 2 * half, bevelEnabled: false, curveSegments: 40 }); geo.translate(0, 0, -half); g.add(new THREE.Mesh(geo, mat));
  for (const k of [-1, 1]) { const h = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 2 * open + 0.004, 20), mat); h.position.x = k * x; g.add(h); }
  const c = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2 * half + 0.008, 28), mat); c.rotation.x = Math.PI / 2; g.add(c);
  return g;
}
// Ab wheel: one wheel on an axle with a handle at each side (sizes are judgement; the wheel measures about 18 cm across in the video)
export const WHEEL = { R: 0.09, half: 0.02, r: 0.016, x: 0.092, end: 0.15 };
export function makeWheel(mat) {
  const { R, half, r, end } = WHEEL, g = new THREE.Group(), cyl = (rad, h, x = 0) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, h, rad > 0.05 ? 48 : 20), mat); m.rotation.z = Math.PI / 2; m.position.x = x; g.add(m); return m; };
  const s = new THREE.Shape(); s.absarc(0, 0, R, 0, 2 * Math.PI); for (let k = 0; k < 5; k++) { const h = new THREE.Path(), a = k * 2 * Math.PI / 5; h.absarc(0.052 * Math.cos(a), 0.052 * Math.sin(a), 0.017, 0, 2 * Math.PI); s.holes.push(h); }
  const geo = new THREE.ExtrudeGeometry(s, { depth: 2 * half, bevelEnabled: false, curveSegments: 48 }); geo.translate(0, 0, -half); const w = new THREE.Mesh(geo, mat); w.rotation.y = Math.PI / 2; g.add(w);
  cyl(0.024, 2 * half + 0.012); cyl(r, 2 * end); for (const k of [-1, 1]) cyl(0.021, 0.008, k * (end + 0.004));
  return g;
}
