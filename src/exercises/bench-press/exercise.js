// Barbell bench press. Bar path, set-up and touch point from Jeff Nippard (side-on and overhead shots); see table.js.
import * as THREE from 'three';
import { handGrip } from '../../core/hand-grip.js';
import '../../core/press-grip.js';
import { blades } from '../../core/shoulder-blades.js';
import { repLength, repDepth, sampleRep } from '../../core/motion.js';
import { makeRdlBarbell } from '../romanian-deadlift/props.js';
import { makeBenchH } from '../../core/props-barbell.js';
import { PRESS } from './table.js';

// tempo: about 2 s down (Greg Nuckols: 2 to 3 s), about 1 s still on the chest (Nippard's cue), 1.2 s up (judgement)
const TEMPO = [['Top', 0.5], ['Lowering', 2.0], ['On the chest', 1.0], ['Pressing', 1.2]];
const GRIP = handGrip('bar28press'), CURL = 0.55, LOAD = 0.8; // bar and plates, in body weights (judgement)

export default {
  id: 'bench-press', name: 'Bench press', style: 'Barbell', note: 'Video keyframes from Jeff Nippard',
  aria: '3D figure for the barbell bench press. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Chest', 1], ['Triceps', .7], ['Front shoulder', .6]],
  weights: { pecL: 1, pecR: 1, triL: .7, triR: .7, deltfL: .6, deltfR: .6 },
  curl: CURL, grip: GRIP, length: repLength(TEMPO), tempo: TEMPO,
  camera: { pos: [2.9, 1.75, 2.3], target: [0, 0.6, -0.1], minDistance: 0.8, orbit: { r: 3.8, y: 1.6, cz: -0.1 } },
  load: 'Barbell, one 450 mm plate per side',
  prepareRig: rig => { rig.smooth.from(15, 40); blades(rig); rig.blades = PRESS.blades; },
  create(rig, material) {
    const bar = makeRdlBarbell(material), bench = makeBenchH(material, PRESS.benchTop, 0, PRESS.benchFront);
    const frameAt = t => { const d = repDepth(TEMPO, t); return { ...sampleRep(PRESS.frames, d.p, ['bar']), phase: d.phase }; };
    return {
      attached: [], placed: [bar, bench], bar, table: PRESS,
      poseAt: t => frameAt(t).pose,
      supports: () => [
        { name: 'bench', box: { c: [0, PRESS.benchTop - 0.0375, PRESS.benchFront - 0.58], half: [0.14, 0.0375, 0.58] }, parts: /^(hips|spine|chest|neck|head|thigh)/, need: true },
        { name: 'floor', plane: { p: [0, 0, 0], n: [0, 1, 0] }, parts: /^(foot|toes)/, need: true }],
      loads: () => [{ name: 'bar', p: bar.position.toArray(), f: [0, -LOAD, 0] }],
      handles: s => ({ p: new THREE.Vector3((s === 'L' ? 1 : -1) * PRESS.gripX, 0, 0).add(bar.position), a: new THREE.Vector3(1, 0, 0), r: 0.014, grip: 'bar28press' }),
      update(t) {
        const fr = frameAt(t);
        rig.apply(fr.pose, CURL, GRIP); rig.root.position.set(...fr.root); rig.root.updateMatrixWorld(true);
        bar.position.set(...fr.bar);
        return fr.phase;
      },
    };
  },
};
