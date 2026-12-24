// What the barbell lifts done lying on a bench share (incline bench press, close-grip bench press, skull crusher):
// the bar, a flat or adjustable bench, and the exercise object. The flat bench press has its own file.
import * as THREE from 'three';
import { handGrip } from '../core/hand-grip.js';
import '../core/press-grip.js';
import { blades } from '../core/shoulder-blades.js';
import { repLength, repDepth, sampleRep } from '../core/motion.js';
import { BAR, makeBenchH } from '../core/props-barbell.js';
import { benchBlocks } from './dumbbell-press/press.js';

const GRIP = handGrip('bar28press'), CURL = 0.55, PAD = 0.075;

// Olympic bar with one plate per side; plate { r, t } in metres
export function makeBar(material, plate) {
  const g = new THREE.Group(), cyl = (r, l, x) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, 40), material); m.rotation.z = Math.PI / 2; m.position.x = x; g.add(m); };
  cyl(BAR.r, 2 * BAR.inner, 0);
  for (const s of [-1, 1]) { const end = BAR.len / 2, on = BAR.inner + 0.03;
    cyl(BAR.collarR, 0.03, s * (BAR.inner + 0.015)); cyl(BAR.sleeveR, end - on, s * (on + end) / 2);
    cyl(plate.r, plate.t, s * (on + 0.002 + plate.t / 2)); cyl(0.05, 0.012, s * (on + 0.008 + plate.t)); }
  return g;
}
// is a point (relative to the bar's centre) inside the bar, its sleeves or its plates?
export function insideBar(l, plate, skipShaft = false) {
  const r = Math.hypot(l.y, l.z), x = Math.abs(l.x), on = BAR.inner + 0.032;
  if (x <= BAR.inner) return !skipShaft && r < BAR.r;
  return x <= BAR.len / 2 && r < (x >= on && x <= on + plate.t ? plate.r : BAR.collarR);
}
function makeInclineBench(material, B) {
  const g = new THREE.Group(), blocks = benchBlocks(B), [seat, back] = blocks, a = B.tilt * Math.PI / 180, under = B.seatTop - PAD, V = THREE.Vector3;
  const box = (w, h, d, p, q) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material); m.position.set(...p); if (q) m.quaternion.set(...q); g.add(m); return m; };
  const beam = (p, q, w = 0.05) => { const A = new V(...p), d = new V(...q).sub(A), m = box(w, w, d.length(), A.clone().addScaledVector(d, .5).toArray()); m.quaternion.setFromUnitVectors(new V(0, 0, 1), d.normalize()); };
  for (const b of blocks) box(b.half[0] * 2, b.half[1] * 2, b.half[2] * 2, b.c, b.q);
  const zf = B.seatFront - 0.1, zb = back.c[2] - 0.22, zs = seat.c[2], t = 0.12;
  beam([0, 0.07, zf], [0, 0.07, zb]); beam([0, 0.07, zf - 0.03], [0, under, zf - 0.03]); beam([0, under - 0.025, zf], [0, under - 0.025, zs - seat.half[2]]); beam([0, 0.07, zs - 0.05], [0, under, zs - 0.05]);
  const y = back.c[1] + Math.sin(a) * t - Math.cos(a) * (PAD / 2 + 0.02), z = back.c[2] - Math.cos(a) * t - Math.sin(a) * (PAD / 2 + 0.02);
  beam([0, 0.07, z + 0.02], [0, y, z], 0.045); box(0.4, 0.05, 0.07, [0, 0.025, zf]); box(0.5, 0.05, 0.07, [0, 0.025, zb]);
  return g;
}

// table: { bench, gripX, blades, smooth, frames: [{ pose, root, bar }] }; load: bar and plates in body weights
// props(material, table): { bar, placed, supports, pads } for another bench or a guided bar instead of the usual ones
export function lyingBarbell({ table: T, tempo, weight, plate, props, ...about }) {
  return {
    ...about, tempo, curl: CURL, grip: GRIP, length: repLength(tempo),
    prepareRig: rig => { rig.smooth.from(...T.smooth); blades(rig); rig.blades = T.blades; },
    create(rig, material) {
      const B = T.bench, own = props?.(material, T) ?? {}, bar = own.bar ?? makeBar(material, plate), blocks = own.pads ?? benchBlocks(B), bench = own.pads ? null : B.tilt ? makeInclineBench(material, B) : makeBenchH(material, B.seatTop, 0, B.seatFront);
      const frameAt = t => { const d = repDepth(tempo, t); return { ...sampleRep(T.frames, d.p, ['bar']), phase: d.phase }; };
      return {
        attached: [], placed: [bar, ...(bench ? [bench] : []), ...(own.placed ?? [])], bar, plate, table: T, poseAt: t => frameAt(t).pose,
        supports: () => [
          ...blocks.map(({ name, c, half, q }) => ({ name, box: { c, half, q }, parts: /^(hips|spine|chest|neck|head|thigh)/, need: true })),
          { name: 'floor', plane: { p: [0, 0, 0], n: [0, 1, 0] }, parts: /^(foot|toes)/, need: !own.feetUp }, ...(own.supports ?? [])],
        loads: () => [{ name: 'bar', p: bar.position.toArray(), f: [0, -weight, 0] }],
        handles: s => ({ p: new THREE.Vector3((s === 'L' ? 1 : -1) * T.gripX, 0, 0).add(bar.position), a: new THREE.Vector3(1, 0, 0), r: BAR.r, grip: 'bar28press' }),
        update(t) {
          const fr = frameAt(t);
          rig.apply(fr.pose, CURL, GRIP); rig.root.position.set(...fr.root); rig.root.updateMatrixWorld(true); bar.position.set(...fr.bar);
          return fr.phase;
        },
      };
    },
  };
}
