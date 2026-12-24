// What the flat and the incline dumbbell press share: dumbbells held in the palm, an adjustable bench, and the exercise object.
import * as THREE from 'three';
import { handGrip, gripMarker } from '../../core/hand-grip.js';
import '../../core/press-grip.js';
import { makeDumbbell } from '../../core/props.js';
import { makeBenchH } from '../../core/props-barbell.js';
import { repLength, repDepth, sampleRep } from '../../core/motion.js';

const GRIP = handGrip('db32press'), CURL = 0.55, LOAD = 0.3, PAD = 0.075, W = 0.14; // each dumbbell, in body weights (judgement)
export const BACK = 0.86, SEAT = 0.34, GAP = 0.02; // incline bench: backrest and seat length, gap between them, metres

// the flat pad, or the seat and the backrest, as blocks { name, c, half, q? }
export function benchBlocks({ seatTop, seatFront, tilt, hinge }) {
  if (!tilt) return [{ name: 'bench', c: [0, seatTop - PAD / 2, seatFront - 0.58], half: [W, PAD / 2, 0.58] }];
  const a = tilt * Math.PI / 180, up = [Math.sin(a), -Math.cos(a)], n = [Math.cos(a), Math.sin(a)]; // [y, z]: up the backrest, and square to it
  // the backrest starts where its surface meets the seat, plus the gap
  const s0 = (seatTop - hinge[1]) / up[0] + GAP, m = s0 + BACK / 2, z0 = hinge[2] + s0 * up[1];
  return [
    { name: 'seat', c: [0, seatTop - PAD / 2, seatFront - (seatFront - z0) / 2], half: [W, PAD / 2, (seatFront - z0) / 2] },
    { name: 'backrest', c: [0, hinge[1] + up[0] * m - n[0] * PAD / 2, hinge[2] + up[1] * m - n[1] * PAD / 2], half: [W, PAD / 2, BACK / 2], q: [Math.sin(a / 2), 0, 0, Math.cos(a / 2)] }];
}
function makeInclineBench(material, B) {
  const g = new THREE.Group(), blocks = benchBlocks(B);
  const box = (w, h, d, p, q) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material); m.position.set(...p); if (q) m.quaternion.set(...q); g.add(m); return m; };
  for (const b of blocks) box(b.half[0] * 2, b.half[1] * 2, b.half[2] * 2, b.c, b.q);
  const [seat, back] = blocks, a = B.tilt * Math.PI / 180, under = B.seatTop - PAD, zf = B.seatFront - 0.1, zb = back.c[2] - 0.22;
  const beam = (p, q, w = 0.05) => { const A = new THREE.Vector3(...p), C = new THREE.Vector3(...q), d = C.clone().sub(A), m = box(w, w, d.length(), A.clone().addScaledVector(d, .5).toArray()); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), d.normalize()); };
  beam([0, 0.07, zf], [0, 0.07, zb]);                                                            // floor rail
  beam([0, 0.07, zf - 0.03], [0, under, zf - 0.03]);                                             // front upright
  beam([0, under - 0.025, zf], [0, under - 0.025, seat.c[2] - seat.half[2]]);                    // seat rail
  const t = 0.12, y = back.c[1] + Math.sin(a) * t - Math.cos(a) * (PAD / 2 + 0.02), z = back.c[2] - Math.cos(a) * t - Math.sin(a) * (PAD / 2 + 0.02);
  beam([0, 0.07, z + 0.02], [0, y, z], 0.045);                                                   // backrest strut
  beam([0, 0.07, seat.c[2] - 0.05], [0, under, seat.c[2] - 0.05]);                               // hinge post
  box(0.4, 0.05, 0.07, [0, 0.025, zf]); box(0.5, 0.05, 0.07, [0, 0.025, zb]);                    // feet
  return g;
}
export function dumbbellPress({ table, tempo, camera, ...about }) {
  const { bench: B, frames } = table;
  return {
    ...about, tempo, camera, curl: CURL, grip: GRIP, length: repLength(tempo),
    prepareRig: rig => rig.smooth.from(45, 80),
    create(rig, material) {
      const db = {}, bench = B.tilt ? makeInclineBench(material, B) : makeBenchH(material, B.seatTop, 0, B.seatFront), blocks = benchBlocks(B), v = new THREE.Vector3(), q = new THREE.Quaternion();
      for (const s of ['L', 'R']) { const g = db[s] = makeDumbbell(material), m = gripMarker(rig, s, 'db32press'); // handle along the grip's axis
        g.position.copy(m.position); g.quaternion.copy(m.quaternion).multiply(q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(1, 0, 0))); m.removeFromParent(); rig.bones[rig.bi['hand' + s]].add(g); }
      const frameAt = t => { const d = repDepth(tempo, t); return { ...sampleRep(frames, d.p, []), phase: d.phase }; };
      return {
        attached: [db.L, db.R], placed: [bench], weights: db, table, poseAt: t => frameAt(t).pose,
        supports: () => [
          ...blocks.map(({ name, c, half, q }) => ({ name, box: { c, half, q }, parts: /^(hips|spine|chest|neck|head|thigh)/, need: true })),
          { name: 'floor', plane: { p: [0, 0, 0], n: [0, 1, 0] }, parts: /^(foot|toes)/, need: true }],
        loads: () => ['L', 'R'].map(s => ({ name: 'dumbbell ' + s, p: db[s].getWorldPosition(v).toArray(), f: [0, -LOAD, 0] })),
        handles: s => ({ p: db[s].getWorldPosition(new THREE.Vector3()), a: new THREE.Vector3(0, 1, 0).applyQuaternion(db[s].getWorldQuaternion(q)), r: 0.016, grip: 'db32press', half: 0.064, R: 0.027 }),
        update(t) { const fr = frameAt(t); rig.apply(fr.pose, CURL, GRIP); rig.root.position.set(...fr.root); rig.root.updateMatrixWorld(true); return fr.phase; },
      };
    },
  };
}
