// What the four leg machine exercises share: pads, rollers, frames and one create(). Each exercise folder has
// measured.js (angles from the coach's video), table.js (made by tools/fit-machine.mjs) and exercise.js.
// Machine sizes are ordinary gym sizes chosen to fit this body (judgement), not one brand's drawing.
import * as THREE from 'three';
import { repDepth, repLength, sampleRep } from '../core/motion.js';
import { handGrip } from '../core/hand-grip.js';
const V = THREE.Vector3, v = a => new V(...a), X = new V(1, 0, 0);

const add = (g, geo, mat, p) => { const m = new THREE.Mesh(geo, mat); if (p) m.position.copy(p); g.add(m); return m; };
export const box = (g, mat, [w, h, d], p) => add(g, new THREE.BoxGeometry(w, h, d), mat, v(p));
export function rod(g, mat, a, b, r = 0.022) { const A = v(a), B = v(b), m = add(g, new THREE.CylinderGeometry(r, r, A.distanceTo(B), 24), mat, A.clone().lerp(B, .5)); m.quaternion.setFromUnitVectors(new V(0, 1, 0), B.sub(A).normalize()); return m; }
// square beam between two points that share the same x
export function beam(g, mat, a, b, w = 0.05) { const A = v(a), B = v(b), d = B.clone().sub(A), m = add(g, new THREE.BoxGeometry(w, d.length(), w), mat, A.clone().lerp(B, .5)); m.quaternion.setFromUnitVectors(new V(0, 1, 0), d.normalize()); return m; }
const padTurn = p => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, v(p.n), new V().crossVectors(X, v(p.n))));
export function pad(g, mat, p) { const m = add(g, new THREE.BoxGeometry(p.half[0] * 2, p.half[1] * 2, p.half[2] * 2), mat, v(p.c)); m.quaternion.copy(padTurn(p)); return m; }
export function roller(mat, r, half) { const g = new THREE.Group(); const m = add(g, new THREE.CylinderGeometry(r, r, half * 2, 40), mat); m.rotation.z = Math.PI / 2; const c = add(g, new THREE.CylinderGeometry(0.018, 0.018, half * 2 + 0.03, 20), mat); c.rotation.z = Math.PI / 2; return g; }
// weight stack: two posts, a top and the plates that ride up as the leg works
export function stack(mat, x, z, h = 1.35) { const g = new THREE.Group(), lifted = new THREE.Group(); for (const s of [-1, 1]) box(g, mat, [0.05, h, 0.05], [x, h / 2, z + s * 0.16]); box(g, mat, [0.14, 0.06, 0.44], [x, h, z]); box(g, mat, [0.2, 0.05, 0.5], [x, 0.025, z]);
  for (let i = 0; i < 9; i++) box(i < 4 ? g : lifted, mat, [0.11, 0.032, 0.25], [x, 0.07 + i * 0.036, z]); rod(lifted, mat, [x, 0.36, z], [x, 0.75, z], 0.008); g.add(lifted); g.lifted = lifted; return g; }
// handles: a bar where each hand is, carried by a stem
export function handles(g, mat, T, stem, r = 0.0145, half = 0.075) { for (const s of ['L', 'R']) { const h = T.handle[s], p = v(h.p), a = v(h.a), k = s === 'L' ? 1 : -1; rod(g, mat, p.clone().addScaledVector(a, -half).toArray(), p.clone().addScaledVector(a, half).toArray(), r); stem?.(p, a, k); } }

// spec: { T, tempo, grip, build(material, T) -> { placed, move(frame, p) }, loads(frame) }
export function makeCreate(spec) {
  const grip = handGrip(spec.grip), T = spec.T, extra = [...Object.keys(T.rollers), 'leg', ...(T.sole ? ['slide'] : [])];
  return (rig, material) => {
    const parts = spec.build(material, T, rig), rolls = {}; let now = null;
    for (const k in T.rollers) { rolls[k] = roller(material, T.rollers[k].r, T.rollers[k].half); }
    const frameAt = t => { const d = repDepth(spec.tempo, t); return { ...sampleRep(T.frames, d.p, extra), phase: d.phase, p: d.p }; };
    return {
      attached: [], placed: [...parts.placed, ...Object.values(rolls)], table: T,
      poseAt: t => frameAt(t).pose,
      update(t) { const f = now = frameAt(t); rig.apply(f.pose, 0.55, grip); rig.root.position.set(...f.root); rig.root.updateMatrixWorld(true); for (const k in rolls) rolls[k].position.set(...f[k]); parts.move?.(f); return f.phase; },
      supports: () => [
        { name: 'floor', plane: { p: [0, 0, 0], n: [0, 1, 0] } },
        ...T.pads.map(p => ({ name: p.name, need: true, box: { c: p.c, half: p.half, q: padTurn(p).toArray() } })),
        ...Object.keys(T.rollers).map(k => ({ name: k, need: true, cyl: { p: now[k], a: [1, 0, 0], r: T.rollers[k].r, half: T.rollers[k].half } })),
        ...(T.sole?.box ? [{ name: 'foot plate', need: true, box: { ...T.sole.box, c: v(T.sole.box.c).addScaledVector(v(T.sole.dir), now.slide[0]).toArray() } }] : T.sole ? [{ name: 'foot plate', need: true, parts: /^(foot|toes)/, plane: { p: v(T.sole.c).addScaledVector(v(T.sole.dir), now.slide[0]).toArray(), n: T.sole.n } }] : []),
      ],
      loads: () => spec.loads ? spec.loads(now, T) : [],
      handles: s => ({ p: T.handle[s].p, a: T.handle[s].a, r: 0.0145, grip: spec.grip, fixed: true, length: 0.075 }),
    };
  };
}
// the machine's push on both shins: square to the shin, at the roller, against the way the leg is working
export const shinPush = (f, T, share, away) => { const k = v(T.knee), r = v(f.shin), d = r.clone().sub(k).normalize(), n = new V(0, d.z, -d.y).multiplyScalar(away); return [{ name: 'roller', p: r.toArray(), f: n.multiplyScalar(share).toArray() }]; };
export { repLength };
