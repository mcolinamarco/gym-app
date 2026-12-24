// EZ-bar curl, standing, hands on the angled parts. Grip and tempo: Scott Herman "Inside-Grip Bicep Curl With E-Z Bar"; arm path: his
// close-grip side view, but with the upper arm moving less than he does (judgement: the elbow should stay by the side); feet: Horton Barbell.
import * as THREE from 'three';
import { handGrip } from '../../core/hand-grip.js';
import { repDepth, repLength, sampleRep } from '../../core/motion.js';
import { BAR_R, makeEzBar, PLATE, SLOPE } from '../preacher-curl/bench.js';
import { TABLE } from './table.js';
const V = THREE.Vector3, CURL = 0.55, GRIP = handGrip('bar28'), NONE = /^$/, TEMPO = [['Arms straight', 0.5], ['Curling', 1.5], ['Top', 0.5], ['Lowering', 2.2]];
export default {
  id: 'ez-bar-curl', name: 'EZ-bar curl', style: 'Standing', note: 'Measured from Scott Herman videos',
  aria: '3D figure for the standing EZ-bar curl. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Biceps', 1], ['Forearms', .5]], weights: { bicL: 1, bicR: 1, fflexL: .5, fflexR: .5 },
  curl: CURL, grip: GRIP, length: repLength(TEMPO), tempo: TEMPO, load: 'EZ bar, one small plate per side',
  camera: { pos: [2.9, 1.5, 3.4], target: [0, 0.95, 0.05], minDistance: 0.8, orbit: { r: 4.4, y: 1.3, cz: 0 } },
  prepareRig: rig => rig.smooth.from(45, 80),
  create(rig, material) {
    const bar = makeEzBar(material), frameAt = t => { const d = repDepth(TEMPO, t); return { ...sampleRep(TABLE.frames, d.p, ['bar', 'turn']), phase: d.phase }; };
    const on = x => new V(x, 0, 0).applyQuaternion(bar.quaternion).add(bar.position);
    return {
      attached: [], placed: [bar], table: TABLE,
      poseAt: t => frameAt(t).pose,
      update(t) { const f = frameAt(t); rig.apply(f.pose, CURL, GRIP); rig.root.position.set(...f.root); rig.root.updateMatrixWorld(true); bar.position.set(...f.bar); bar.rotation.x = f.turn[0]; bar.updateMatrixWorld(true); return f.phase; },
      supports: () => [
        { name: 'floor', plane: { p: [0, 0, 0], n: [0, 1, 0] }, parts: /^(foot|toes)/, need: true },
        ...[1, -1].map(s => ({ name: 'plates', cyl: { p: on(s * (PLATE.x + PLATE.t / 2)), a: [1, 0, 0], r: PLATE.r, half: PLATE.t / 2 }, parts: NONE })),
      ],
      loads: () => [{ name: 'EZ bar', p: bar.position.clone(), f: [0, -TABLE.load, 0] }],
      handles: s => { const k = s === 'L' ? 1 : -1; return { p: on(k * TABLE.gripX), a: new V(Math.cos(SLOPE), k * Math.sin(SLOPE), 0).applyQuaternion(bar.quaternion), r: BAR_R, grip: 'bar28', length: 0.08 }; },
    };
  },
};
