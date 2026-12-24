// Standing cable glute kickback (hip extension): ankle strap on a low pulley, one hand on the machine, the right leg presses back.
// Angles and tempo measured from E3 Rehab (youtube.com/watch?v=puxhZ_PJjfU); see tools/solve-abs.mjs.
import * as THREE from 'three';
import { repLength, repDepth, sampleRep } from '../../core/motion.js';
import { blades } from '../../core/shoulder-blades.js';
import { spineCurl } from '../../core/spine-curl.js';
import { handGrip } from '../../core/hand-grip.js';
import { Tube, beam, box, cable, wheel, rod } from '../cable-common.js';
import { restHand } from '../ab-common.js';
import { T } from './table.js';
const V = THREE.Vector3, P = new V(...T.pulley), TEMPO = [['Start', 0.5], ['Press back', 0.8], ['Hold', 0.4], ['Return', 1.2]], CURL = 0.55, GRIP = { L: handGrip('db32').L };
const AX = new V(...T.strap.ax), RING = T.strap.ring.map(p => new V(...p)), HOOK = RING[0].clone().add(new V(0, 0, 0.012));
export default {
  id: 'cable-glute-kickback', name: 'Cable glute kickback', style: 'Ankle strap, right leg', note: 'Measured from E3 Rehab',
  aria: '3D figure for the standing cable glute kickback. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Glutes', 1], ['Hamstrings', .55], ['Standing hip', .4]],
  weights: { gmaxR: 1, hamR: .55, gmedL: .4, gmaxL: .3, erecL: .2, erecR: .2 },
  curl: CURL, grip: GRIP, length: repLength(TEMPO), tempo: TEMPO,
  camera: { pos: [-4.2, 1.4, -2.2], target: [0, 0.95, 0.1], minDistance: 0.8, orbit: { r: 5.0, y: 1.3, cz: 0.1 } },
  prepareRig: rig => { rig.smooth.from(45, 80); blades(rig); spineCurl(rig); GRIP.R = restHand(rig, 'R'); },
  create(rig, mat) {
    const g = new THREE.Group(), cuff = new THREE.Group(), line = cable(g, mat, T.pulley), [hx, hy, hz] = T.frames[0].hL, cz = P.z + 0.1; g.add(cuff);
    for (const h of [-0.018, -0.006, 0.006, 0.018]) { const pts = [...RING, RING[0]].map(p => p.clone().addScaledVector(AX, h)); const t = new Tube(mat, 0.009, pts.length, 10).set(pts); t.name = 'ankle strap'; cuff.add(t); }
    beam(g, mat, [0, 0, cz], [0, 2.1, cz], 0.06); box(g, mat, [0.5, 0.05, 0.4], [0, 0.025, cz + 0.12]); wheel(g, mat, [P.x, P.y - 0.045, P.z + 0.03]);
    rod(g, mat, [hx, hy - 0.2, hz], [hx, hy + 0.2, hz], 0.016); for (const y of [-0.19, 0.19]) rod(g, mat, [hx, hy + y, hz], [0, hy + y, cz], 0.012);
    const shin = () => { const i = rig.bi.shinR; return new THREE.Matrix4().multiplyMatrices(rig.bones[i].matrixWorld, rig.skeleton.boneInverses[i]); }; let now = null, hook = new V();
    const frameAt = t => { const d = repDepth(TEMPO, t); return { ...sampleRep(T.frames, d.p, ['hL', 'aL']), phase: d.phase }; };
    return {
      attached: [], placed: [g], table: T, poseAt: t => frameAt(t).pose,
      supports: () => [{ name: 'floor', plane: { p: [0, 0, 0], n: [0, 1, 0] }, parts: /^(foot|toes)L/, need: true }],
      loads: () => [{ name: 'cable', p: hook.toArray(), f: P.clone().sub(hook).normalize().multiplyScalar(T.tension).toArray() }],
      handles: s => s === 'L' ? { p: now.hL, a: now.aL, r: 0.016, grip: 'db32', fixed: true, length: 0.2 } : null,
      update(t) { const f = now = frameAt(t); rig.apply(f.pose, CURL, GRIP); rig.root.position.set(...f.root); rig.root.updateMatrixWorld(true);
        const M = shin(); cuff.matrixAutoUpdate = false; cuff.matrix.copy(M); cuff.updateMatrixWorld(true); hook.copy(HOOK).applyMatrix4(M); line.set(hook); return f.phase; },
    };
  },
};
