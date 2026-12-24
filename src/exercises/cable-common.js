// What the cable exercises and the pull-up share: cables, ropes, handles, a pulley and one create().
// Each exercise folder has table.js (made by tools/solve-cable.mjs from angles measured in the coach's video) and
// exercise.js. Machine sizes are ordinary gym sizes chosen to fit this body (judgement), not one brand's drawing.
import * as THREE from 'three';
import { repDepth, repLength, sampleRep } from '../core/motion.js';
import { handGrip } from '../core/hand-grip.js';
import { blades } from '../core/shoulder-blades.js';
const V = THREE.Vector3, v = a => (a.isVector3 ? a.clone() : new V(...a)), Y = new V(0, 1, 0);
export const CURL = 0.55, CABLE = 0.003, EXTRA = ['hL', 'hR', 'aL', 'aR', 'bl'];

const add = (g, geo, mat, p) => { const m = new THREE.Mesh(geo, mat); if (p) m.position.copy(v(p)); g.add(m); return m; };
export const box = (g, mat, [w, h, d], p) => add(g, new THREE.BoxGeometry(w, h, d), mat, p);
export function rod(g, mat, a, b, r = 0.022) { const A = v(a), B = v(b), m = add(g, new THREE.CylinderGeometry(r, r, A.distanceTo(B), 24), mat, A.clone().lerp(B, .5)); m.quaternion.setFromUnitVectors(Y, B.sub(A).normalize()); return m; }
export function beam(g, mat, a, b, w = 0.06) { const A = v(a), B = v(b), d = B.clone().sub(A), m = add(g, new THREE.BoxGeometry(w, d.length(), w), mat, A.clone().lerp(B, .5)); m.quaternion.setFromUnitVectors(Y, d.normalize()); return m; }
export const ball = (g, mat, r, p) => add(g, new THREE.SphereGeometry(r, 20, 14), mat, p);

// A round tube through a list of points; set(points) bends it to a new shape (cables, ropes, bent bars).
export class Tube extends THREE.Mesh {
  constructor(mat, r, n, sides = 12) {
    const g = new THREE.BufferGeometry(), ix = []; super(g, mat); this.r = r; this.n = n; this.k = sides; this.frustumCulled = false;
    for (const a of ['position', 'normal']) g.setAttribute(a, new THREE.BufferAttribute(new Float32Array((n * sides + 2) * 3), 3));
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < sides; j++) { const a = i * sides + j, b = i * sides + (j + 1) % sides, c = a + sides, d = b + sides; ix.push(a, b, c, b, d, c); }
    for (let j = 0; j < sides; j++) { const e = (n - 1) * sides; ix.push(n * sides, (j + 1) % sides, j, n * sides + 1, e + j, e + (j + 1) % sides); }
    g.setIndex(ix);
  }
  set(pts) {
    const { n, k, r } = this, P = this.geometry.attributes.position, N = this.geometry.attributes.normal, t = new V(), o = new V(), b = new V(), x = new V(); let u = null;
    for (let i = 0; i < n; i++) { t.copy(pts[Math.min(n - 1, i + 1)]).sub(pts[Math.max(0, i - 1)]).normalize();
      if (!u) u = (Math.abs(t.y) < 0.9 ? new V(0, 1, 0) : new V(1, 0, 0)); u.addScaledVector(t, -u.dot(t)).normalize(); b.crossVectors(t, u);
      for (let j = 0; j < k; j++) { const a = j / k * 2 * Math.PI; o.copy(u).multiplyScalar(Math.cos(a)).addScaledVector(b, Math.sin(a)); N.setXYZ(i * k + j, o.x, o.y, o.z); x.copy(pts[i]).addScaledVector(o, r); P.setXYZ(i * k + j, x.x, x.y, x.z); }
      if (i === 0 || i === n - 1) { const e = n * k + (i ? 1 : 0); P.setXYZ(e, pts[i].x, pts[i].y, pts[i].z); N.setXYZ(e, i ? t.x : -t.x, i ? t.y : -t.y, i ? t.z : -t.z); } }
    P.needsUpdate = N.needsUpdate = true; this.pts = pts; return this;
  }
}
// points on a smooth curve from a (leaving along da) to b (arriving along db)
export function curve(a, da, b, db, n) { const c = new THREE.CubicBezierCurve3(v(a), v(a).add(da), v(b).sub(db), v(b)); return c.getPoints(n - 1); }

// A cable from a fixed pulley to whatever it pulls: the line and the small ball stop above the attachment.
export function cable(g, mat, pulley) { const line = new Tube(mat, CABLE, 2, 8), stop = ball(g, mat, 0.016), clip = new Tube(mat, 0.006, 2, 8), from = v(pulley); g.add(line, clip);
  return { line, clip, set(to) { const d = from.clone().sub(to).normalize(); stop.position.copy(to).addScaledVector(d, 0.09); clip.set([v(to), v(to).addScaledVector(d, 0.08)]); line.set([v(to).addScaledVector(d, 0.09), from.clone()]); } }; }
export function wheel(g, mat, p, axis = [1, 0, 0], r = 0.05) { const m = add(g, new THREE.CylinderGeometry(r, r, 0.024, 32), mat, p); m.quaternion.setFromUnitVectors(Y, v(axis).normalize()); return m; }

// Rope attachment: two strands that leave one knot and bend into the hands, a stopper beyond each little finger.
export const ROPE = { r: 0.0135, stop: 0.026, half: 0.058 };
export function rope(g, mat) { const st = {}; for (const s of ['L', 'R']) st[s] = { tube: new Tube(mat, ROPE.r, 26, 14), end: add(g, new THREE.CylinderGeometry(ROPE.stop, ROPE.stop, 0.034, 24), mat) }; for (const s of ['L', 'R']) g.add(st[s].tube); const k = ball(g, mat, 0.021);
  return { strands: st, set(knot, f, up) { k.position.copy(knot); for (const s of ['L', 'R']) { const c = v(f['h' + s]), a = v(f['a' + s]).normalize(), i = c.clone().addScaledVector(a, -0.05), o = c.clone().addScaledVector(a, ROPE.half);
    st[s].tube.free = 20; st[s].tube.name = 'rope'; st[s].tube.set([...strand(knot, up, i, a, s, 20), ...[1, 2, 3, 4, 5, 6].map(n => i.clone().lerp(o, n / 6))]); st[s].end.position.copy(o).addScaledVector(a, 0.012); st[s].end.quaternion.setFromUnitVectors(Y, a); } } }; }
// one strand, from the knot to where the fist starts; with the fists close together it bends sooner, so it stays on its own side
export function strand(knot, up, i, a, s, n) { const L = i.distanceTo(knot), side = s === 'L' ? 1 : -1, room = Math.max(0.03, (side * i.x - 0.0135) / 0.44), t = 1 / Math.hypot(1 / (L * 0.35), 1 / room); return curve(v(knot).add(new V(side * 0.0142, 0, 0)), v(up).multiplyScalar(-L * 0.35).add(new V(side * L * 0.05, 0, 0)), i, v(a).multiplyScalar(t), n); }

// The exercise object. spec: { T (table), tempo, grip, r (handle radius), build(material, T) -> { placed, move(frame), tubes? } , ...about }
// T: { frames, pulley: [[x, y, z], ...] or null, tension (body weights, whole cable or per cable), pads, floor, fixed }
export function cableExercise({ T, tempo, grip: name, r, build, half, R, smooth = [45, 80], ...about }) {
  const grip = handGrip(name), h = s => 'h' + s;
  return {
    ...about, tempo, curl: CURL, grip, length: repLength(tempo),
    prepareRig: rig => { rig.smooth.from(...smooth); blades(rig); },
    create(rig, material) {
      const parts = build(material, T); let now = null;
      const frameAt = t => { const d = repDepth(tempo, t), f = { ...sampleRep(T.frames, d.p, [...EXTRA, ...(T.extra ?? [])]), phase: d.phase }; rig.blades = f.bl[0]; return f; };
      return {
        attached: [], placed: parts.placed, table: T, parts,
        poseAt: t => frameAt(t).pose,
        update(t) { const f = now = frameAt(t); rig.apply(f.pose, CURL, grip); rig.root.position.set(...f.root); rig.root.updateMatrixWorld(true); parts.move?.(f); return f.phase; },
        supports: () => supports(T), loads: () => loads(T, now),
        handles: s => ({ p: now[h(s)], a: now['a' + s], r, grip: name, half, R, fixed: !!T.fixed, length: 0.08 }),
      };
    },
  };
}
export const supports = T => [
  { name: 'floor', plane: { p: [0, 0, 0], n: [0, 1, 0] }, parts: /^(foot|toes)/, need: !!T.floor },
  ...(T.boxes ?? []).map(b => ({ name: b.name, box: { c: b.c, half: b.half }, need: true })),
  ...(T.rolls ?? []).map(b => ({ name: b.name, cyl: { p: b.p, a: [1, 0, 0], r: b.r, half: b.half }, need: true })),
  ...(T.plate ? [{ name: 'foot plate', plane: { p: T.plate.p, n: T.plate.n }, parts: /^(foot|toes)/, need: true }] : [])];
// the cable's pull on the body: along the line from the handle to the pulley. One pulley: both hands share it.
export function loads(T, f) {
  if (!T.pulley) return []; const out = [];
  if (T.pulley.length === 1) { const m = v(f.hL).add(v(f.hR)).multiplyScalar(.5), d = v(T.pulley[0]).sub(m).normalize().multiplyScalar(T.tension / 2); for (const s of ['L', 'R']) out.push({ name: 'cable ' + s, p: f['h' + s], f: d.toArray() }); }
  else ['L', 'R'].forEach((s, k) => out.push({ name: 'cable ' + s, p: f['h' + s], f: v(T.pulley[k]).sub(v(f['h' + s])).normalize().multiplyScalar(T.tension).toArray() }));
  return out;
}

// The frame that carries a high pulley: two slim posts wide apart, so the body stays in view from the front, a top bar and an arm
export function gate(g, mat, top, z, wide = 0.62) {
  for (const s of [-1, 1]) { beam(g, mat, [s * wide, 0, z], [s * wide, top[1] + 0.1, z], 0.05); box(g, mat, [0.07, 0.05, 0.6], [s * wide, 0.025, z]); }
  box(g, mat, [wide * 2 + 0.05, 0.05, 0.05], [0, top[1] + 0.1, z]); beam(g, mat, [0, top[1] + 0.1, z], [0, top[1] + 0.1, top[2] - 0.05], 0.05); wheel(g, mat, [0, top[1] + 0.04, top[2] + 0.05]);
}
// a low pulley on a short post
export function lowPost(g, mat, p) { const z = p[2] + 0.2, y = p[1] - 0.045; beam(g, mat, [0, 0, z], [0, y + 0.12, z], 0.07); box(g, mat, [0.5, 0.05, 0.3], [0, 0.025, z]); beam(g, mat, [0, y, z], [0, y, p[2] + 0.06], 0.03); wheel(g, mat, [0, y, p[2] + 0.03]); }
// A closed handle for one hand: a grip along the hand's axis and a loop from both its ends to the point the cable pulls on.
export class Loop { constructor(g, mat, r, half) { this.half = half; this.grip = new Tube(mat, r, 2, 18); this.a = new Tube(mat, 0.0055, 16, 10); this.b = new Tube(mat, 0.0055, 16, 10); this.a.free = this.b.free = 15; this.a.name = this.b.name = 'handle strap'; this.grip.userData.grip = true; g.add(this.grip, this.a, this.b); }
  set(c, axis, apex, bulge) { const a = v(axis).normalize(), p = v(c).addScaledVector(a, -this.half), q = v(c).addScaledVector(a, this.half), d = v(apex).sub(v(c)); this.grip.set([p, q]);
    this.a.set(curve(p, a.clone().multiplyScalar(-bulge).addScaledVector(d, .55), apex, d.clone().multiplyScalar(.4), 16)); this.b.set(curve(q, a.clone().multiplyScalar(bulge).addScaledVector(d, .55), apex, d.clone().multiplyScalar(.4), 16)); } }
export const mean = f => v(f.hL).add(v(f.hR)).multiplyScalar(.5);
