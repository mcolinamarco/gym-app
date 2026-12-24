// Preacher curl, EZ bar, seated. Lead: Renaissance Periodization (EZ bar, grip, speed, elbows that stay on the pad); they stand behind
// the pad. Seated position and all side-on angles: Train With Cuz (side view, straight bar, used for the angles only).
import * as THREE from 'three';
import { handGrip } from '../../core/hand-grip.js';
import { repDepth, repLength, sampleRep } from '../../core/motion.js';
import { BAR_R, benchBlocks, GRIP_X, makeBench, makeEzBar, PLATE, SLOPE } from './bench.js';
import { PREACHER } from './table.js';
const V = THREE.Vector3, CURL = 0.55, GRIP = handGrip('bar28'), NONE = /^$/, TEMPO = [['Arms straight', 0.6], ['Curling', 0.9], ['Top', 0.4], ['Lowering', 1.5]];
export default {
  id: 'preacher-curl', name: 'Preacher curl', style: 'EZ bar, seated', note: 'Video keyframes from Renaissance Periodization and Train With Cuz',
  aria: '3D figure for the seated EZ-bar preacher curl. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Biceps', 1], ['Forearms', .5]], weights: { bicL: 1, bicR: 1, fflexL: .5, fflexR: .5 },
  curl: CURL, grip: GRIP, length: repLength(TEMPO), tempo: TEMPO, load: 'EZ bar, one small plate per side',
  camera: { pos: [2.8, 1.6, 2.9], target: [0, 0.75, 0.2], minDistance: 0.8, orbit: { r: 4, y: 1.4, cz: 0.2 } },
  prepareRig: rig => rig.smooth.from(45, 80),
  create(rig, material) {
    const bar = makeEzBar(material), bench = makeBench(material, PREACHER), B = benchBlocks(PREACHER), frameAt = t => { const d = repDepth(TEMPO, t); return { ...sampleRep(PREACHER.frames, d.p, ['bar', 'turn']), phase: d.phase }; };
    const on = (x, y = 0) => new V(x, y, 0).applyQuaternion(bar.quaternion).add(bar.position);
    return {
      attached: [], placed: [bar, bench], table: PREACHER,
      poseAt: t => frameAt(t).pose,
      update(t) { const f = frameAt(t); rig.apply(f.pose, CURL, GRIP); rig.root.position.set(...f.root); rig.root.updateMatrixWorld(true); bar.position.set(...f.bar); bar.rotation.x = f.turn[0]; bar.updateMatrixWorld(true); return f.phase; },
      supports: () => [
        { name: 'floor', plane: { p: [0, 0, 0], n: [0, 1, 0] }, parts: /^(foot|toes)/, need: true },
        { name: 'seat', box: B.seat, parts: /^(hips|thigh)/, need: true },
        { name: 'arm pad', box: B.pad, parts: /^(upperarm|forearm)/, need: true },
        { name: 'chest pad', box: B.chest, parts: /^(spine|chest)/, need: true },
        ...[1, -1].map(s => ({ name: 'plates', cyl: { p: on(s * (PLATE.x + PLATE.t / 2)), a: [1, 0, 0], r: PLATE.r, half: PLATE.t / 2 }, parts: NONE })),
      ],
      loads: () => [{ name: 'EZ bar', p: bar.position.clone(), f: [0, -PREACHER.load, 0] }],
      handles: s => { const k = s === 'L' ? 1 : -1; return { p: on(k * GRIP_X), a: new V(Math.cos(SLOPE), k * Math.sin(SLOPE), 0).applyQuaternion(bar.quaternion), r: BAR_R, grip: 'bar28', length: 0.08 }; },
    };
  },
};
