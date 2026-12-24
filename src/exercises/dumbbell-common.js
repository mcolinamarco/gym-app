// What the five dumbbell exercises share: a dumbbell fixed in each gripping hand, the rep timing and the exercise object.
import * as THREE from 'three';
import { handGrip, gripMarker } from '../core/hand-grip.js';
import { makeDumbbell } from '../core/props.js';
import { repDepth, repLength, sampleRep } from '../core/motion.js';

const CURL = 0.55, UP = new THREE.Vector3(0, 1, 0);
export const FLOOR = { name: 'floor', plane: { p: [0, 0, 0], n: [0, 1, 0] }, parts: /^(foot|toes)/, need: true };

// the same pose with left and right swapped
export function mirrorPose(pose) {
  const out = {}, swap = n => n.replace(/[LR]$/, s => (s === 'L' ? 'R' : 'L')), neg = v => (v ? -v : 0);
  for (const [n, c] of Object.entries(pose)) out[/^(hips|spine|chest|neck|head)$/.test(n) ? n : swap(n)] = { x: c.x || 0, z: neg(c.z), tw: neg(c.tw) };
  return out;
}

// tempo: hold, lift, hold, lower. alternate: the right arm's rep, then its mirror image for the left arm.
// hands: which hands hold a dumbbell; load: each dumbbell in body weights; rest: open hand of the other side;
// props(material): { placed, supports } for a bench or seat.
export function dumbbellExercise({ table, tempo, alternate = false, grip = 'db32', hands = ['L', 'R'], load, rest = {}, props, prepareRig, palmsLoaded, ...about }) {
  const GRIP = { ...handGrip(grip, hands.join('')), ...rest }, one = repLength(tempo);
  return {
    ...about, tempo, curl: CURL, grip: GRIP, length: alternate ? 2 * one : one, prepareRig,
    create(rig, material) {
      const db = {}, extra = props?.(material) ?? { placed: [], supports: [] }, q = new THREE.Quaternion();
      for (const s of hands) { // the handle runs along the grip's axis
        const g = db[s] = makeDumbbell(material), m = gripMarker(rig, s, grip);
        g.position.copy(m.position); g.quaternion.copy(m.quaternion).multiply(q.setFromUnitVectors(UP, new THREE.Vector3(1, 0, 0)));
        m.removeFromParent(); rig.bones[rig.bi['hand' + s]].add(g);
      }
      const frameAt = t => {
        const at = ((t % (2 * one)) + 2 * one) % (2 * one), left = alternate && at >= one, d = repDepth(tempo, left ? at - one : t), f = sampleRep(table.frames, d.p);
        const phase = alternate && d.phase !== tempo[0][0] ? `${d.phase} (${left ? 'left' : 'right'})` : d.phase;
        return left ? { pose: mirrorPose(f.pose), root: [-f.root[0], f.root[1], f.root[2]], phase } : { ...f, phase };
      };
      return {
        attached: Object.values(db), placed: extra.placed, dumbbells: db, table, palmsLoaded, blocks: extra.supports,
        poseAt: t => frameAt(t).pose,
        supports: () => [...extra.supports, FLOOR],
        loads: () => hands.map(s => ({ name: 'dumbbell ' + s, p: db[s].getWorldPosition(new THREE.Vector3()).toArray(), f: [0, -load, 0] })),
        handles: s => db[s] ? { p: db[s].getWorldPosition(new THREE.Vector3()), a: UP.clone().applyQuaternion(db[s].getWorldQuaternion(q)), r: 0.016, half: 0.064, R: 0.027, grip } : null,
        update(t) {
          const fr = frameAt(t);
          rig.apply(fr.pose, CURL, GRIP); rig.root.position.set(...fr.root); rig.root.updateMatrixWorld(true);
          return fr.phase;
        },
      };
    },
  };
}
