// Walking lunge. The view moves along with the body, so the floor (thin strips across the path) slides back underneath:
// a planted foot stays on its strip. One loop is two steps, left foot then right, and ends exactly where it began.
import * as THREE from 'three';
import { sampleLoop } from '../../core/motion.js';
import { handGrip, gripMarker } from '../../core/hand-grip.js';
import { makeDumbbell } from '../../core/props.js';
import { TABLE } from './table.js';
const CURL = 0.55, GRIP = handGrip('db32'), UP = new THREE.Vector3(0, 1, 0), LEN = TABLE.seconds, GAP = TABLE.step / 2, SPAN = 1.36, STRIP = 0.02, mod = (a, b) => ((a % b) + b) % b;
export default {
  id: 'walking-lunge', name: 'Walking lunge', style: 'Dumbbells at the sides', note: 'Measured from an RP video', aria: '3D figure doing walking lunges with dumbbells. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Quads', 1], ['Glute max', 1], ['Adductors', .5], ['Hamstrings', .4], ['Glute med', .4]],
  weights: { rf: .8, vl: 1, vm: 1, gmax: 1, add: .5, ham: .4, gmed: .4, fflex: .3 },
  curl: CURL, grip: GRIP, length: LEN, scrubLabel: 'Two steps', scrubAria: 'Scrub through two steps',
  camera: { pos: [3.6, 1.3, 2.7], target: [0, 0.85, 0], minDistance: 0.8, orbit: { r: 4.5, y: 1.1, cz: 0 } },
  create(rig, material) {
    const db = {}, q = new THREE.Quaternion(), F = TABLE.frames, n = F.length;
    for (const s of ['L', 'R']) { const g = db[s] = makeDumbbell(material), m = gripMarker(rig, s, 'db32'); g.position.copy(m.position); g.quaternion.copy(m.quaternion).multiply(q.setFromUnitVectors(UP, new THREE.Vector3(1, 0, 0))); m.removeFromParent(); rig.bones[rig.bi['hand' + s]].add(g); }
    const floor = new THREE.Group(), strips = []; for (let z = -SPAN; z < SPAN; z += GAP) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.004, STRIP), material); m.position.y = -0.002; strips.push(m); floor.add(m); }
    const walked = t => { const f = mod(t, LEN) / LEN * n, i = Math.floor(f) % n, a = F[i].walk[0], b = i + 1 < n ? F[i + 1].walk[0] : F[0].walk[0] + 2 * TABLE.step; return a + (b - a) * (f - Math.floor(f)); };
    const phase = t => { const u = mod(t, LEN) / LEN * 2, side = u < 1 ? 'left' : 'right', next = u < 1 ? 'right' : 'left', w = u % 1; return w < .08 || w > .92 ? `Bottom (${w > .5 ? next : side} foot in front)` : w < TABLE.off ? 'Rising' : w < TABLE.land ? `Stepping through (${next} foot)` : 'Lowering'; };
    return {
      attached: Object.values(db), placed: [floor], dumbbells: db, table: TABLE, walked, poseAt: t => sampleLoop(F, LEN, t).pose,
      update(t) {
        const f = sampleLoop(F, LEN, t); rig.apply(f.pose, CURL, GRIP); rig.root.position.set(...f.root); rig.root.updateMatrixWorld(true);
        const w = walked(t), total = strips.length * GAP; strips.forEach((m, i) => { m.position.z = mod(i * GAP - w, total) - total / 2; m.scale.z = Math.max(0.001, Math.min(1, (total / 2 - Math.abs(m.position.z)) / 0.1)); });   // strips shrink away at both ends of the path
        return phase(t);
      },
      supports: () => [{ name: 'floor', plane: { p: [0, 0, 0], n: [0, 1, 0] }, parts: /^(foot|toes)/, need: true }],
      loads: () => ['L', 'R'].map(s => ({ name: 'dumbbell ' + s, p: db[s].getWorldPosition(new THREE.Vector3()).toArray(), f: [0, -TABLE.load, 0] })),
      handles: s => ({ p: db[s].getWorldPosition(new THREE.Vector3()), a: UP.clone().applyQuaternion(db[s].getWorldQuaternion(q)), r: 0.016, half: 0.064, R: 0.027, grip: 'db32' }),
    };
  },
};
