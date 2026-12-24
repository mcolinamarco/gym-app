// What the step-up and the reverse lunge share: a dumbbell in each hand, one foot that stays put and one that moves, and a rep
// that runs on its own clock (evenly spaced frames that end where they began) because the foot's path sets the timing.
import * as THREE from 'three';
import { sampleLoop } from '../core/motion.js';
import { handGrip, gripMarker } from '../core/hand-grip.js';
import { makeDumbbell } from '../core/props.js';
const CURL = 0.55, GRIP = handGrip('db32'), UP = new THREE.Vector3(0, 1, 0), mod = (a, b) => ((a % b) + b) % b;
// phases: [[until (seconds into the rep), label], ...]; a label may depend on the rep: (rep number) => text
// props(material): { placed, supports } for a box
export function steppingExercise({ table, phases, props, ...about }) {
  return {
    ...about, curl: CURL, grip: GRIP, length: table.seconds,
    create(rig, material) {
      const db = {}, q = new THREE.Quaternion(), extra = props?.(material) ?? { placed: [], supports: [] };
      for (const s of ['L', 'R']) { const g = db[s] = makeDumbbell(material), m = gripMarker(rig, s, 'db32'); g.position.copy(m.position); g.quaternion.copy(m.quaternion).multiply(q.setFromUnitVectors(UP, new THREE.Vector3(1, 0, 0))); m.removeFromParent(); rig.bones[rig.bi['hand' + s]].add(g); }
      const phase = t => { const at = mod(t, table.seconds), rep = Math.min(Math.floor(at / table.rep), Math.round(table.seconds / table.rep) - 1), l = (phases.find(([end]) => at - rep * table.rep <= end) ?? phases.at(-1))[1]; return typeof l === 'function' ? l(rep) : l; };
      return {
        attached: Object.values(db), placed: extra.placed, dumbbells: db, table,
        poseAt: t => sampleLoop(table.frames, table.seconds, t).pose,
        update(t) { const f = sampleLoop(table.frames, table.seconds, t); rig.apply(f.pose, CURL, GRIP); rig.root.position.set(...f.root); rig.root.updateMatrixWorld(true); return phase(t); },
        supports: () => [...extra.supports, { name: 'floor', plane: { p: [0, 0, 0], n: [0, 1, 0] }, parts: /^(foot|toes)/, need: !extra.supports.length }],
        loads: () => ['L', 'R'].map(s => ({ name: 'dumbbell ' + s, p: db[s].getWorldPosition(new THREE.Vector3()).toArray(), f: [0, -table.load, 0] })),
        handles: s => ({ p: db[s].getWorldPosition(new THREE.Vector3()), a: UP.clone().applyQuaternion(db[s].getWorldQuaternion(q)), r: 0.016, half: 0.064, R: 0.027, grip: 'db32' }),
      };
    },
  };
}
