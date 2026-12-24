// What the press, fly, abduction and hack squat machines share: tilted pads, bent levers and one create(). Each exercise
// folder has table.js (made by tools/solve-gym-machines.mjs from angles measured in the coach's video) and exercise.js.
// Frames follow the machine filmed; sizes are fitted to this body by eye (judgement), not taken from a drawing.
import * as THREE from 'three';
import { repDepth, repLength, sampleRep } from '../core/motion.js';
import { handGrip } from '../core/hand-grip.js';
import '../core/press-grip.js';
import { blades } from '../core/shoulder-blades.js';
import { beam, box, rod, stack } from './leg-machines.js';
export { beam, box, rod, stack };
export const V = THREE.Vector3, v = a => (a.isVector3 ? a.clone() : new V(...a));
const turnOf = p => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(v(p.x), v(p.n), new V().crossVectors(v(p.x), v(p.n))));
export function pad(g, mat, p) { const m = new THREE.Mesh(new THREE.BoxGeometry(...p.half.map(h => h * 2)), mat); m.position.set(...p.c); m.quaternion.copy(turnOf(p)); m.name = p.name; g.add(m); return m; }
export const padBox = (p, q = null, about = null, move = null) => { const c = v(p.c), r = turnOf(p); if (q) { c.sub(about).applyQuaternion(q).add(about); r.premultiply(q); } if (move) c.add(move); return { name: p.name, need: true, box: { c: c.toArray(), half: p.half, q: r.toArray() } }; };
// a point behind a pad: u metres up the pad from its middle, d behind its back face
export const behind = (p, u, d = 0.025, x = 0) => v(p.c).addScaledVector(v(p.n), -p.half[1] - d).addScaledVector(v(p.t), u).setX(x).toArray();
// a bent beam through several points, with round joints so the corners close
export function bent(g, mat, pts, w = 0.05) { pts.slice(1).forEach((p, i) => beam(g, mat, pts[i], p, w)); for (const p of pts.slice(1, -1)) { const m = new THREE.Mesh(new THREE.SphereGeometry(w * 0.62, 16, 12), mat); m.position.set(...p); g.add(m); } }
// the bar in the hand, named so the clipping check measures it with the hand
export function gripBar(g, mat, c, a, r, half, more = 0) { const m = rod(g, mat, v(c).addScaledVector(v(a), -half).toArray(), v(c).addScaledVector(v(a), half + more).toArray(), r); m.name = 'handle'; return m; }
export const RADIUS = { bar28press: 0.014, db32: 0.016, handle29: 0.0145 };

// spec: { T, tempo, grip, fixed?, build(mat, T) -> { placed, move(frame) }, loads?(frame, T), smooth?, ...about }
export function gymMachine({ T, tempo, grip: name, fixed = false, build, loads, smooth = [45, 80], ...about }) {
  const grip = handGrip(name), Y = new V(0, 1, 0);
  return { ...about, tempo, curl: 0.55, grip, length: repLength(tempo),
    prepareRig: rig => { rig.smooth.from(...smooth); blades(rig); },
    create(rig, material) {
      const parts = build(material, T); let now = null;
      const frameAt = t => { const d = repDepth(tempo, t), f = { ...sampleRep(T.frames, d.p, ['hL', 'hR', 'aL', 'aR', 'bl', 'go']), phase: d.phase, p: d.p }; rig.blades = f.bl[0]; return f; };
      const slide = () => (T.railDir ? v(T.railDir).multiplyScalar(now.go[0]) : null);
      return { attached: [], placed: parts.placed, table: T,
        poseAt: t => frameAt(t).pose,
        update(t) { const f = now = frameAt(t); rig.apply(f.pose, 0.55, grip); rig.root.position.set(...f.root); rig.root.updateMatrixWorld(true); parts.move?.(f); return f.phase; },
        supports: () => [{ name: 'floor', plane: { p: [0, T.floor, 0], n: [0, 1, 0] }, parts: /^(foot|toes)/, need: !T.plate && !T.rest },
          ...T.pads.map(p => padBox(p, null, null, slide())),
          ...(T.plate ? [{ name: 'foot plate', need: true, parts: /^(foot|toes)/, box: plateBox(T) }] : []),
          ...(T.rest ? ['L', 'R'].flatMap(s => { const q = new THREE.Quaternion().setFromAxisAngle(Y, (s === 'L' ? 1 : -1) * now.go[0]); return [T.knee[s], T.rest[s]].map(p => padBox(p, q, v(T.pivot[s]))); }) : [])],
        loads: () => (loads ? loads(now, T) : []),
        handles: s => ({ p: now['h' + s], a: now['a' + s], r: RADIUS[name], grip: name, fixed, length: 0.075 }) };
    } };
}
// the hack squat's foot plate, wide enough for both feet
export const PLATE = { half: [0.36, 0.0125, 0.24], up: 0.02 };
export const plateBox = T => { const n = v(T.plate.n), t = v(T.plate.t); return { c: v(T.plate.p).addScaledVector(n, -PLATE.half[1]).addScaledVector(t, PLATE.up).toArray(), half: PLATE.half, q: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new V(1, 0, 0), n, new V().crossVectors(new V(1, 0, 0), n))).toArray() }; };
// the machine's push on both hands (body weights each)
export const onHands = (f, dir) => ['L', 'R'].map(s => ({ name: 'handle ' + s, p: f['h' + s], f: dir(s) }));

// The fly and rear-delt machine: two arms hang from above the head, each turning about a vertical line over its shoulder.
// mast: where the upright stands (behind the back for the fly, in front of the chest pad for the reverse).
export function flyMachine(mat, T, mast) {
  const g = new THREE.Group(), [seat, rest] = T.pads, S = T.swing, top = 1.78, k = Math.sign(mast), arms = {}, y = S.p[1];
  pad(g, mat, seat); pad(g, mat, rest); const st = stack(mat, 0, mast + k * 0.5, 1.5), s0 = behind(seat, 0, 0.02);
  beam(g, mat, [0, 0.03, mast], [0, top + 0.12, mast], 0.08); beam(g, mat, [0, top + 0.12, mast], [0, top + 0.12, S.p[2]], 0.07); box(g, mat, [S.p[0] * 2 + 0.1, 0.07, 0.09], [0, top + 0.12, S.p[2]]);
  beam(g, mat, s0, [0, 0.03, s0[2]], 0.07); beam(g, mat, [0, 0.03, s0[2] - k * 0.14], [0, 0.03, mast + k * 0.75], 0.06); for (const z of [mast, mast + k * 0.75]) box(g, mat, [0.8, 0.05, 0.07], [0, 0.025, z]);
  for (const u of [-0.12, 0.12]) { const b = behind(rest, u, 0); beam(g, mat, b, [0, b[1], mast], 0.05); }
  for (const s of ['L', 'R']) { const c = s === 'L' ? 1 : -1, a = arms[s] = new THREE.Group(); a.position.set(c * S.p[0], 0, S.p[2]); g.add(a); // built pointing out along +x
    rod(a, mat, [0, top - 0.04, 0], [0, top + 0.09, 0], 0.04); bent(a, mat, [[0, top, 0], [S.r - 0.1, top, 0], [S.r, top - 0.1, 0]], 0.05); rod(a, mat, [S.r, top - 0.1, 0], [S.r, y + 0.13, 0], 0.022); gripBar(a, mat, [S.r, y, 0], [0, 1, 0], RADIUS.db32, 0.14); }
  return { placed: [g, st], move(f) { arms.L.rotation.y = -f.go[0]; arms.R.rotation.y = f.go[0] + Math.PI; st.lifted.position.y = 0.11 * Math.abs(f.go[0] - T.frames[0].go[0]); } };
}
