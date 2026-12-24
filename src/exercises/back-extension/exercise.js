// Back extension on a 45-degree bench, body weight: legs still, back flat, the whole trunk hinging at the hips.
// Bench sizes are fitted to this body by eye after the one in E3 Rehab's video (judgement), not taken from a drawing.
import * as THREE from 'three';
import { repLength, repDepth, sampleRep } from '../../core/motion.js';
import { openHand } from '../../core/hand-grip.js';
import { beam, box, pad, rod, roller } from '../leg-machines.js';
import { HAND } from './arms.js';
import { TABLE as T } from './table.js';
const TEMPO = [['Top', .5], ['Lowering', 1.7], ['Bottom', .5], ['Lifting', 1.5]], CURL = .55, V = THREE.Vector3, v = a => new V(...a), X = new V(1, 0, 0), GRIP = { x: .43, len: .26 };
const turn = n => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, v(n), new V().crossVectors(X, v(n)))).toArray();
function bench(mat) {
  const g = new THREE.Group(), under = v(T.pad.c).addScaledVector(v(T.pad.n), -T.pad.half[1] - .03), foot = v(T.plate.c).addScaledVector(v(T.plate.n), -.035), at = k => under.clone().lerp(foot, k), roll = v(T.roller.p), bars = [];
  pad(g, mat, T.pad); pad(g, mat, T.plate); const ro = roller(mat, T.roller.r, T.roller.half); ro.position.copy(roll); g.add(ro);
  beam(g, mat, under.toArray(), foot.toArray(), .06); // the main beam, in front of the legs
  const post = foot.clone().sub(under).normalize(), near = under.clone().addScaledVector(post, roll.clone().sub(under).dot(post)); beam(g, mat, near.toArray(), roll.clone().lerp(near, T.roller.r * .6 / roll.distanceTo(near)).toArray(), .035);
  const z0 = foot.z - .16, z1 = under.z + .42, mid = at(.42); beam(g, mat, [0, .03, z0], [0, .03, z1], .06); beam(g, mat, foot.toArray(), [0, .03, foot.z - .02], .06); beam(g, mat, mid.toArray(), [0, .03, z1 - .06], .06);
  for (const [z, w] of [[z0, .5], [z1, .8]]) box(g, mat, [w, .06, .06], [0, .03, z]);
  rod(g, mat, [-GRIP.x, under.y, under.z], [GRIP.x, under.y, under.z], .016); for (const k of [-1, 1]) { const a = [k * GRIP.x, under.y, under.z - .02], b = [k * GRIP.x, under.y, under.z + GRIP.len]; rod(g, mat, a, b, .016); bars.push({ name: 'handle', cyl: { p: [a[0], a[1], (a[2] + b[2]) / 2], a: [0, 0, 1], r: .016, half: GRIP.len / 2 + .01 } }); }
  bars.push({ name: 'main beam', box: { c: at(.5).toArray(), half: [.03, under.distanceTo(foot) / 2, .03], q: new THREE.Quaternion().setFromUnitVectors(new V(0, 1, 0), post).toArray() } }, { name: 'roller post', box: { c: near.clone().lerp(roll, .5).toArray(), half: [.0175, near.distanceTo(roll) / 2, .0175], q: new THREE.Quaternion().setFromUnitVectors(new V(0, 1, 0), roll.clone().sub(near).normalize()).toArray() } });
  return { g, bars };
}
export default {
  id: 'back-extension', name: 'Back extension', style: '45-degree bench, body weight', note: 'Measured from an E3 Rehab video; the flat back is our judgement',
  aria: '3D figure for the back extension on a 45-degree bench. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Glute max', 1], ['Hamstrings', .8], ['Lower back', .8]], weights: { gmaxL: 1, gmaxR: 1, hamL: .8, hamR: .8, erecL: .8, erecR: .8 },
  curl: CURL, length: repLength(TEMPO), tempo: TEMPO, camera: { pos: [3.2, 1.4, 2.6], target: [0, .75, .75], minDistance: .8, orbit: { r: 4.2, y: 1.2, cz: .7 } }, load: 'Body weight',
  prepareRig(rig) { rig.smooth.from(45, 80); this.grip = { L: openHand(rig, 'L', HAND), R: openHand(rig, 'R', HAND) }; }, // the clipping check reads the hand's shape from grip
  create(rig, material) {
    const hands = { L: openHand(rig, 'L', HAND), R: openHand(rig, 'R', HAND) }, { g, bars } = bench(material), frameAt = t => { const d = repDepth(TEMPO, t); return { ...sampleRep(T.frames, d.p), phase: d.phase }; }, block = p => ({ name: p.name, need: true, box: { c: p.c, half: p.half, q: turn(p.n) } });
    return {
      attached: [], placed: [g], table: T, poseAt: t => frameAt(t).pose,
      supports: () => [{ name: 'floor', plane: { p: [0, 0, 0], n: [0, 1, 0] } }, { ...block(T.pad), parts: /^(hips|thigh.)$/ }, { ...block(T.plate), parts: /^(foot|toes)/ }, { name: 'ankle roller', need: true, parts: /^(shin|foot)/, cyl: { p: T.roller.p, a: [1, 0, 0], r: T.roller.r, half: T.roller.half } }, ...bars],
      loads: () => [], handles: () => null,
      update(t) { const f = frameAt(t); rig.apply(f.pose, CURL, hands); rig.root.position.set(...f.root); rig.root.updateMatrixWorld(true); return f.phase; },
    };
  },
};
