// T-bar row on a plate-loaded lever, no chest pad. Technique, joint angles and speed: Renaissance Periodization (three-quarter front
// view); trunk and knees cross-checked with the side view of Bodybuilding.com's landmine row, a different bar, so used for the angle only.
import * as THREE from 'three';
import { handGrip } from '../../core/hand-grip.js';
import { shoulderLift } from '../../core/shoulder-lift.js';
import { repDepth, repLength, sampleRep } from '../../core/motion.js';
import { makeMachine, HANDLE, PLATE, PLATFORM } from './machine.js';
import { ROW } from './table.js';
const V = THREE.Vector3, CURL = 0.55, GRIP = handGrip('bar28'), NONE = /^$/, TEMPO = [['Arms straight', 0.7], ['Pulling', 0.9], ['Top', 0.6], ['Lowering', 1.2]];
export default {
  id: 't-bar-row', name: 'T-bar row', style: 'Machine, no chest support', note: 'Video keyframes from Renaissance Periodization',
  aria: '3D figure for the T-bar row machine. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Lats', 1], ['Middle back', .9], ['Traps', .6], ['Rear shoulders', .6], ['Biceps', .5], ['Lower back', .4]],
  weights: { latL: 1, latR: 1, midbackL: .9, midbackR: .9, trapL: .6, trapR: .6, deltrL: .6, deltrR: .6, bicL: .5, bicR: .5, erecL: .4, erecR: .4 },
  curl: CURL, grip: GRIP, length: repLength(TEMPO), tempo: TEMPO, load: 'One plate on the lever',
  camera: { pos: [2.9, 1.7, 3.1], target: [0, 0.8, 0], minDistance: 0.8, orbit: { r: 4.4, y: 1.5, cz: 0 } },
  prepareRig: rig => { rig.smooth.from(45, 80); shoulderLift(rig); },
  create(rig, material) {
    const { base, arm } = makeMachine(material, ROW), bar = new V(), frameAt = t => { const d = repDepth(TEMPO, t); return { ...sampleRep(ROW.frames, d.p, ['bar', 'lever']), phase: d.phase }; };
    const on = z => arm.localToWorld(new V(0, 0, z)), dir = () => new V(0, 0, 1).applyQuaternion(arm.quaternion);
    return {
      attached: [], placed: [base, arm], table: ROW,
      poseAt: t => frameAt(t).pose,
      update(t) {
        const f = frameAt(t); rig.apply(f.pose, CURL, GRIP); rig.root.position.set(...f.root); rig.root.updateMatrixWorld(true);
        arm.rotation.x = arm.tilt - f.lever[0]; arm.updateMatrixWorld(true); bar.set(0, ROW.pivot[1] + ROW.lever * Math.sin(f.lever[0]), ROW.pivot[2] + ROW.lever * Math.cos(f.lever[0])); return f.phase;
      },
      supports: () => [
        { name: 'platform', box: { c: [0, PLATFORM.h / 2, PLATFORM.c[1]], half: [PLATFORM.w / 2, PLATFORM.h / 2, PLATFORM.d / 2] }, parts: /^(foot|toes)/, need: true },
        { name: 'handle', cyl: { p: bar, a: [1, 0, 0], r: 0.014, half: HANDLE }, parts: NONE },
        { name: 'lever', box: { c: on((arm.end - 0.13) / 2), half: [0.0275, 0.0275, (arm.end - 0.19) / 2], q: arm.quaternion.toArray() }, parts: NONE },
        { name: 'plate', cyl: { p: on(arm.end - 0.15 + PLATE.t / 2), a: dir(), r: PLATE.r, half: PLATE.t / 2 }, parts: NONE },
      ],
      // what the lever weighs in the hands, taken as pulling straight down
      loads: () => [{ name: 'lever', p: bar.clone(), f: [0, -ROW.load, 0] }],
      handles: s => ({ p: new V((s === 'L' ? 1 : -1) * ROW.gripX, 0, 0).add(bar), a: [1, 0, 0], r: 0.014, grip: 'bar28', length: 0.1 }),
    };
  },
};
